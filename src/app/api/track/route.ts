import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { orderEvents, orders } from "@/db/schema";
import { fail, json, readJson } from "@/lib/api";
import { getVerifiedEmail } from "@/lib/otp";
import { rateLimit } from "@/lib/ratelimit";
import { clientIpHash } from "@/lib/request";

const body = z.object({ code: z.string().trim().toUpperCase().regex(/^TP-[A-Z0-9]{8}$/, "Enter a valid order code") });

/** Returns an order only to the verified owner of the email it was placed with. */
export async function POST(req: Request) {
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid request");

  const limit = await rateLimit(`track:ip:${await clientIpHash()}`, 40, 10 * 60);
  if (!limit.ok) return fail("Too many lookups. Try again later.", 429);

  const email = await getVerifiedEmail();
  if (!email) return fail("Verify your email to view orders.", 401, { needsVerification: true });

  const db = await getDb();
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.code, parsed.data.code), eq(orders.email, email)))
    .limit(1);
  // Same response for "doesn't exist" and "not yours" — no enumeration.
  if (!order) return fail("No order with that code for this email.", 404);

  const timeline = await db
    .select({ status: orderEvents.status, at: orderEvents.createdAt })
    .from(orderEvents)
    .where(eq(orderEvents.orderId, order.id))
    .orderBy(asc(orderEvents.createdAt));

  return json({
    ok: true,
    order: {
      code: order.code,
      status: order.status,
      gameName: order.gameName,
      packageName: order.packageName,
      amountPaise: order.amountPaise,
      playerFields: order.playerFields.map(({ label, value }) => ({ label, value })),
      createdAt: order.createdAt,
      paidAt: order.paidAt,
      completedAt: order.completedAt,
      note: order.status === "completed" || order.status === "refunded" ? order.adminNote : null,
    },
    timeline,
  });
}
