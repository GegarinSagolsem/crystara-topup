import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { Card, CardHeader, PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { getDb } from "@/db";
import { admins, orderEvents, orders } from "@/db/schema";
import { adminHref } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth/require-admin";
import { formatINR } from "@/lib/money";
import { ADMIN_TRANSITIONS, STATUS_LABEL } from "@/lib/order-status";
import { CopyValue, StatusActions } from "./client";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) notFound();
  const timeline = await db
    .select({ id: orderEvents.id, status: orderEvents.status, note: orderEvents.note, actor: orderEvents.actor, at: orderEvents.createdAt, adminName: admins.name })
    .from(orderEvents)
    .leftJoin(admins, eq(admins.id, orderEvents.adminId))
    .where(eq(orderEvents.orderId, id))
    .orderBy(asc(orderEvents.createdAt));

  const next = ADMIN_TRANSITIONS[order.status] ?? [];
  const fmt = (d: Date | null) => (d ? d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) : "—");

  return (
    <>
      <Link href={adminHref("/orders")} className="mb-4 inline-block text-xs text-muted hover:text-fg">
        ← Orders
      </Link>
      <PageHeader title={order.code} description={`${order.packageName} · ${order.gameName}`} actions={<StatusBadge status={order.status} />} />

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Deliver to" />
            <dl className="divide-y divide-line">
              {order.playerFields.map((f) => (
                <div key={f.key} className="flex items-center justify-between gap-4 px-4 py-3">
                  <dt className="text-xs text-muted">{f.label}</dt>
                  <dd>
                    <CopyValue value={f.value} />
                  </dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="text-xs text-muted">Pack</dt>
                <dd className="text-right text-[13px]">
                  {order.packageName}
                  <span className="block text-[11px] text-faint">
                    {order.quantity.toLocaleString("en-IN")} {order.currencyName}
                  </span>
                </dd>
              </div>
            </dl>
          </Card>

          {next.length ? (
            <Card>
              <CardHeader title="Update status" />
              <StatusActions orderId={order.id} options={next.map((s) => ({ value: s, label: STATUS_LABEL[s] }))} />
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Timeline" />
            <ol className="space-y-0 px-4 py-4">
              {timeline.map((e, i) => (
                <li key={e.id} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < timeline.length - 1 ? <span className="absolute left-[5px] top-4 h-full w-px bg-line" aria-hidden /> : null}
                  <span className="mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-accent bg-ink" aria-hidden />
                  <div className="min-w-0">
                    <p className="text-[13px]">
                      {STATUS_LABEL[e.status]}{" "}
                      <span className="text-faint">· {e.adminName ?? e.actor}</span>
                    </p>
                    {e.note ? <p className="mt-0.5 break-words text-xs text-muted">{e.note}</p> : null}
                    <p className="mt-0.5 text-[11px] text-faint">{fmt(e.at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <Card className="self-start">
          <CardHeader title="Payment" />
          <dl className="divide-y divide-line text-[13px]">
            {[
              ["Amount", <span key="a" className="font-mono">{formatINR(order.amountPaise)}</span>],
              ["Customer", <CopyValue key="e" value={order.email} />],
              ["Gateway", order.provider],
              ["Gateway order", order.providerOrderId ? <CopyValue key="g" value={order.providerOrderId} /> : "—"],
              ["Payment ID", order.providerPaymentId ? <CopyValue key="p" value={order.providerPaymentId} /> : "—"],
              ["Created", fmt(order.createdAt)],
              ["Paid", fmt(order.paidAt)],
              ["Delivered", fmt(order.completedAt)],
            ].map(([k, v]) => (
              <div key={k as string} className="flex items-center justify-between gap-4 px-4 py-2.5">
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="min-w-0 truncate text-right">{v}</dd>
              </div>
            ))}
          </dl>
          {order.adminNote ? <p className="border-t border-line px-4 py-3 text-xs text-muted">Note: {order.adminNote}</p> : null}
          {order.provider === "razorpay" && order.status === "refunded" ? (
            <p className="border-t border-line px-4 py-3 text-[11px] text-faint">Issue the actual refund in Razorpay Dashboard → Payments.</p>
          ) : null}
        </Card>
      </div>
    </>
  );
}
