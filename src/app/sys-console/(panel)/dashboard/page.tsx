import Link from "next/link";
import { and, count, desc, gte, inArray, sql, sum } from "drizzle-orm";
import { Card, CardHeader, Empty, PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { adminHref } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth/require-admin";
import { paymentsMode, emailMode, env } from "@/lib/env";
import { formatINR } from "@/lib/money";

const PAID = ["paid", "processing", "completed"] as const;

function startOfDayIST(offsetDays = 0) {
  // India has no DST: IST = UTC+5:30.
  const now = new Date(Date.now() + 5.5 * 3600_000);
  now.setUTCHours(0, 0, 0, 0);
  return new Date(now.getTime() - 5.5 * 3600_000 - offsetDays * 86_400_000);
}

export default async function Dashboard() {
  const admin = await requireAdmin();
  const db = await getDb();
  const today = startOfDayIST();
  const weekAgo = startOfDayIST(13);

  const [[todayStats], [queue], [processing], daily, recent] = await Promise.all([
    db
      .select({ n: count(), revenue: sum(orders.amountPaise) })
      .from(orders)
      .where(and(inArray(orders.status, [...PAID]), gte(orders.paidAt, today))),
    db.select({ n: count() }).from(orders).where(inArray(orders.status, ["paid"])),
    db.select({ n: count() }).from(orders).where(inArray(orders.status, ["processing"])),
    db
      .select({
        day: sql<string>`to_char(${orders.paidAt} AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD')`,
        revenue: sum(orders.amountPaise),
        n: count(),
      })
      .from(orders)
      .where(and(inArray(orders.status, [...PAID]), gte(orders.paidAt, weekAgo)))
      .groupBy(sql`1`)
      .orderBy(sql`1`),
    db
      .select()
      .from(orders)
      .where(inArray(orders.status, ["paid", "processing"]))
      .orderBy(orders.paidAt)
      .limit(8),
  ]);

  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(startOfDayIST(13 - i).getTime() + 5.5 * 3600_000);
    const key = d.toISOString().slice(0, 10);
    const row = daily.find((r) => r.day === key);
    return { key, label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }), revenue: Number(row?.revenue ?? 0), n: Number(row?.n ?? 0) };
  });
  const max = Math.max(1, ...days.map((d) => d.revenue));
  const twoWeekRevenue = days.reduce((a, d) => a + d.revenue, 0);

  const warnings = [
    paymentsMode() !== "razorpay" && (env().DEMO_MODE ? "Payments are in DEMO mode (simulated). Add Razorpay keys to take real payments." : "Payments are disabled — add Razorpay keys."),
    paymentsMode() === "razorpay" && !env().RAZORPAY_WEBHOOK_SECRET && "RAZORPAY_WEBHOOK_SECRET is missing — payments rely only on the browser callback.",
    emailMode() === "console" && "No email provider — set RESEND_API_KEY so customers get codes and receipts.",
  ].filter(Boolean) as string[];

  return (
    <>
      <PageHeader
        title={`Hi, ${admin.name.split(" ")[0]}`}
        description="Here's what needs attention today."
        actions={
          <Link href={adminHref("/orders?status=paid")} className="inline-flex h-9 items-center rounded-lg bg-fg px-4 text-sm font-medium text-ink">
            Open queue ({queue.n})
          </Link>
        }
      />

      {warnings.length ? (
        <div className="mb-6 space-y-2">
          {warnings.map((w) => (
            <p key={w} className="rounded-lg border border-warn/30 bg-warn/10 px-4 py-2.5 text-[13px] text-warn">
              {w}
            </p>
          ))}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Revenue today" value={formatINR(Number(todayStats.revenue ?? 0))} />
        <Stat label="Orders today" value={String(todayStats.n)} />
        <Stat label="Waiting to deliver" value={String(queue.n)} tone={queue.n > 0 ? "warn" : undefined} />
        <Stat label="Processing" value={String(processing.n)} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Revenue · last 14 days" actions={<span className="font-mono text-xs text-muted">{formatINR(twoWeekRevenue)}</span>} />
          <div className="flex h-48 items-end gap-1.5 px-4 pb-3 pt-6">
            {days.map((d) => (
              <div key={d.key} className="group relative flex h-full flex-1 flex-col justify-end">
                <div
                  className="rounded-t bg-accent/70 transition-colors group-hover:bg-accent"
                  style={{ height: `${Math.max(2, (d.revenue / max) * 100)}%` }}
                />
                <span className="pointer-events-none absolute -top-1 left-1/2 z-10 hidden -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border border-line bg-surface-3 px-2 py-1 text-[11px] group-hover:block">
                  {d.label}: {formatINR(d.revenue)} · {d.n} orders
                </span>
              </div>
            ))}
          </div>
          <div className="flex justify-between px-4 pb-3 text-[10px] text-faint">
            <span>{days[0].label}</span>
            <span>Today</span>
          </div>
        </Card>

        <Card>
          <CardHeader title="Delivery queue" actions={<Link href={adminHref("/orders?status=paid")} className="text-xs text-muted hover:text-fg">View all</Link>} />
          {recent.length === 0 ? (
            <Empty>Queue is clear. Nice.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link href={adminHref(`/orders/${o.id}`)} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px]">{o.packageName}</p>
                      <p className="truncate text-[11px] text-faint">
                        {o.gameName} · <span className="font-mono">{o.code}</span>
                      </p>
                    </div>
                    <StatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <RecentActivity />
    </>
  );
}

async function RecentActivity() {
  const db = await getDb();
  const latest = await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(6);
  return (
    <Card className="mt-6">
      <CardHeader title="Latest orders" />
      {latest.length === 0 ? (
        <Empty>No orders yet. Try a test purchase from the storefront.</Empty>
      ) : (
        <ul className="divide-y divide-line">
          {latest.map((o) => (
            <li key={o.id}>
              <Link href={adminHref(`/orders/${o.id}`)} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5 hover:bg-surface-2 sm:grid-cols-[8rem_1fr_6rem_auto]">
                <span className="hidden font-mono text-xs text-muted sm:block">{o.code}</span>
                <span className="truncate text-[13px]">
                  {o.packageName} <span className="text-faint">· {o.gameName}</span>
                </span>
                <span className="hidden text-right font-mono text-xs sm:block">{formatINR(o.amountPaise)}</span>
                <StatusBadge status={o.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "warn" }) {
  return (
    <Card className="p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={"mt-2 font-mono text-2xl tabular-nums " + (tone === "warn" ? "text-warn" : "")}>{value}</p>
    </Card>
  );
}
