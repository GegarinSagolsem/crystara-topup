import "server-only";
import { createElement } from "react";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { games, orderEvents, orders, packages, type Order, type OrderStatus } from "@/db/schema";
import { OrderEmail, type OrderEmailKind } from "@/emails/order";
import { orderCode } from "./crypto";
import { emailBrand, sendEmail } from "./email";
import { appUrl } from "./env";
import { formatINR } from "./money";
import { canAdminTransition, canTransition, NOTIFY_STATUSES } from "./order-status";
import { getPaymentProvider } from "./payments/provider";
import { validatePlayerFields } from "./validators";

export type CheckoutInput = {
  gameSlug: string;
  packageId: string;
  fields: Record<string, unknown>;
  email: string;
  ipHash: string;
};

export type CheckoutResult =
  | {
      ok: true;
      code: string;
      provider: "razorpay" | "mock";
      providerOrderId: string;
      keyId: string | null;
      amountPaise: number;
      description: string;
    }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/**
 * Creates an order. The price ALWAYS comes from the database — anything the
 * browser sends about amounts is ignored.
 */
export async function createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
  const provider = getPaymentProvider();
  if (!provider) return { ok: false, error: "Payments are not configured yet." };

  const db = await getDb();
  const [row] = await db
    .select({ game: games, pkg: packages })
    .from(packages)
    .innerJoin(games, eq(games.id, packages.gameId))
    .where(and(eq(packages.id, input.packageId), eq(games.slug, input.gameSlug)))
    .limit(1);
  if (!row || !row.game.isActive || !row.pkg.isActive) {
    return { ok: false, error: "This pack is no longer available. Please refresh." };
  }

  const fields = validatePlayerFields(row.game.inputFields, input.fields);
  if (!fields.ok) return { ok: false, error: "Please check your game details.", fieldErrors: fields.errors };

  const code = orderCode();
  const [order] = await db
    .insert(orders)
    .values({
      code,
      email: input.email,
      gameId: row.game.id,
      packageId: row.pkg.id,
      gameName: row.game.name,
      packageName: row.pkg.name,
      currencyName: row.game.currencyName,
      quantity: row.pkg.quantity + row.pkg.bonus,
      playerFields: fields.values,
      amountPaise: row.pkg.pricePaise,
      provider: provider.name,
      ipHash: input.ipHash,
    })
    .returning();
  await logEvent(order.id, "pending_payment", "customer", "Order created");

  try {
    const { providerOrderId } = await provider.createOrder({
      amountPaise: order.amountPaise,
      receipt: code,
      notes: { order_code: code, game: row.game.name, pack: row.pkg.name },
    });
    await db.update(orders).set({ providerOrderId }).where(eq(orders.id, order.id));
    return {
      ok: true,
      code,
      provider: provider.name,
      providerOrderId,
      keyId: provider.publicKey,
      amountPaise: order.amountPaise,
      description: `${row.pkg.name} · ${row.game.name}`,
    };
  } catch {
    await db.update(orders).set({ status: "failed" }).where(eq(orders.id, order.id));
    await logEvent(order.id, "failed", "system", "Could not create payment");
    return { ok: false, error: "The payment gateway is busy. Please try again." };
  }
}

/**
 * Idempotently mark an order paid. Safe to call from both the browser callback
 * and the webhook: only the first call flips the status and sends the receipt.
 */
export async function markOrderPaid(opts: {
  providerOrderId: string;
  paymentId: string;
  actor: "customer" | "webhook";
  amountPaise?: number;
}): Promise<Order | null> {
  const db = await getDb();
  const [current] = await db.select().from(orders).where(eq(orders.providerOrderId, opts.providerOrderId)).limit(1);
  if (!current) return null;
  if (opts.amountPaise !== undefined && opts.amountPaise !== current.amountPaise) {
    console.error("[orders] paid amount mismatch for", current.code);
    return null;
  }
  const [updated] = await db
    .update(orders)
    .set({ status: "paid", paidAt: new Date(), providerPaymentId: opts.paymentId })
    .where(and(eq(orders.id, current.id), inArray(orders.status, ["pending_payment", "failed"])))
    .returning();
  if (!updated) return current; // already processed
  await logEvent(updated.id, "paid", opts.actor, `Payment ${opts.paymentId}`);
  await sendOrderEmail(updated, "paid");
  return updated;
}

export async function markOrderFailed(providerOrderId: string, reason: string): Promise<void> {
  const db = await getDb();
  const [updated] = await db
    .update(orders)
    .set({ status: "failed" })
    .where(and(eq(orders.providerOrderId, providerOrderId), eq(orders.status, "pending_payment")))
    .returning({ id: orders.id });
  if (updated) await logEvent(updated.id, "failed", "webhook", reason.slice(0, 200));
}

export async function adminSetStatus(
  orderId: string,
  to: OrderStatus,
  adminId: string,
  note?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  const [current] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!current) return { ok: false, error: "Order not found" };
  if (!canAdminTransition(current.status, to)) return { ok: false, error: `Cannot move from ${current.status} to ${to}` };

  const [updated] = await db
    .update(orders)
    .set({
      status: to,
      ...(to === "completed" ? { completedAt: new Date(), fulfilledBy: adminId } : {}),
      ...(note ? { adminNote: note } : {}),
    })
    .where(and(eq(orders.id, orderId), eq(orders.status, current.status)))
    .returning();
  if (!updated) return { ok: false, error: "Order changed in the meantime — refresh and retry." };

  await logEvent(orderId, to, "admin", note ?? null, adminId);
  if (NOTIFY_STATUSES.includes(to) && to !== "paid") await sendOrderEmail(updated, to as OrderEmailKind, note);
  return { ok: true };
}

async function logEvent(orderId: string, status: OrderStatus, actor: string, note: string | null, adminId?: string) {
  const db = await getDb();
  await db.insert(orderEvents).values({ orderId, status, actor, note, adminId });
}

export async function sendOrderEmail(order: Order, kind: OrderEmailKind, note?: string | null): Promise<void> {
  const brand = await emailBrand();
  const subjects: Record<OrderEmailKind, string> = {
    paid: `Receipt for order ${order.code}`,
    processing: `Order ${order.code} is being processed`,
    completed: `Order ${order.code} delivered`,
    refunded: `Order ${order.code} refunded`,
  };
  await sendEmail(
    order.email,
    subjects[kind],
    createElement(OrderEmail, {
      brand,
      kind,
      note,
      trackUrl: `${appUrl()}/track?code=${encodeURIComponent(order.code)}`,
      order: {
        code: order.code,
        gameName: order.gameName,
        packageName: order.packageName,
        amount: formatINR(order.amountPaise),
        playerFields: order.playerFields,
        paymentId: order.providerPaymentId,
        date: (order.paidAt ?? order.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
      },
    }),
  );
}

export { canTransition };
