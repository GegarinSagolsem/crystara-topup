import Link from "next/link";
import { and, count, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import clsx from "clsx";
import { Card, Empty, PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { getDb } from "@/db";
import { orders, orderStatus, type OrderStatus } from "@/db/schema";
import { adminHref } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth/require-admin";
import { formatINR } from "@/lib/money";

const PAGE = 25;
const TABS: { key: OrderStatus | "all"; label: string }[] = [
  { key: "paid", label: "To deliver" },
  { key: "processing", label: "Processing" },
  { key: "completed", label: "Delivered" },
  { key: "pending_payment", label: "Unpaid" },
  { key: "all", label: "All" },
];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = (orderStatus.enumValues as readonly string[]).includes(sp.status ?? "") ? (sp.status as OrderStatus) : sp.status === "all" ? "all" : "paid";
  const q = (sp.q ?? "").trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const where: SQL[] = [];
  if (status !== "all") where.push(eq(orders.status, status));
  if (q) {
    const like = `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    where.push(or(ilike(orders.code, like), ilike(orders.email, like), sql`${orders.playerFields}::text ILIKE ${like}`)!);
  }

  const db = await getDb();
  const filter = where.length ? and(...where) : undefined;
  const [rows, [{ n }], counts] = await Promise.all([
    db
      .select()
      .from(orders)
      .where(filter)
      .orderBy(status === "paid" ? orders.paidAt : desc(orders.createdAt))
      .limit(PAGE)
      .offset((page - 1) * PAGE),
    db.select({ n: count() }).from(orders).where(filter),
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
  ]);
  const countOf = (k: string) => (k === "all" ? counts.reduce((a, c) => a + Number(c.n), 0) : Number(counts.find((c) => c.status === k)?.n ?? 0));
  const pages = Math.max(1, Math.ceil(Number(n) / PAGE));
  const href = (p: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    const merged = { status, q, page: 1, ...p };
    for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== "" && !(k === "page" && v === 1)) params.set(k, String(v));
    return `${adminHref("/orders")}?${params}`;
  };

  return (
    <>
      <PageHeader title="Orders" description="Deliver paid orders, then mark them delivered — the customer is emailed automatically." />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg border border-line p-1">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={href({ status: t.key, page: 1 })}
              className={clsx("flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs transition-colors", status === t.key ? "bg-surface-3 text-fg" : "text-muted hover:text-fg")}
            >
              {t.label}
              <span className="font-mono text-[10px] text-faint">{countOf(t.key)}</span>
            </Link>
          ))}
        </div>
        <form className="flex gap-2" action={adminHref("/orders")}>
          <input type="hidden" name="status" value={status} />
          <input
            name="q"
            defaultValue={q}
            placeholder="Code, email or player ID"
            className="h-9 w-56 rounded-lg border border-line bg-ink px-3 text-sm outline-none placeholder:text-faint focus:border-accent"
          />
          <button className="h-9 rounded-lg border border-line px-3 text-xs text-muted hover:text-fg">Search</button>
        </form>
      </div>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <Empty>No orders match.</Empty>
        ) : (
          <>
          {/* Phone: compact cards */}
          <ul className="divide-y divide-line sm:hidden">
            {rows.map((o) => (
              <li key={o.id}>
                <Link href={adminHref(`/orders/${o.id}`)} className="block px-4 py-3 active:bg-surface-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs">{o.code}</span>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="mt-1.5 text-[13px]">
                    {o.packageName} <span className="text-faint">· {o.gameName}</span>
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-3 text-xs text-muted">
                    <span className="truncate font-mono">{o.playerFields.map((f) => f.value).join(" · ")}</span>
                    <span className="shrink-0 font-mono text-fg">{formatINR(o.amountPaise)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <thead className="border-b border-line text-[11px] uppercase tracking-wider text-faint">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Order</th>
                  <th className="px-4 py-2.5 font-medium">Pack</th>
                  <th className="px-4 py-2.5 font-medium">Player</th>
                  <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((o) => (
                  <tr key={o.id} className="group hover:bg-surface-2">
                    <td className="px-4 py-3">
                      <Link href={adminHref(`/orders/${o.id}`)} className="font-mono text-xs text-fg group-hover:underline">
                        {o.code}
                      </Link>
                      <p className="mt-0.5 max-w-[180px] truncate text-[11px] text-faint">{o.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{o.packageName}</p>
                      <p className="text-[11px] text-faint">{o.gameName}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted">{o.playerFields.map((f) => f.value).join(" · ")}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs">{formatINR(o.amountPaise)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{ago(o.paidAt ?? o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Card>

      {pages > 1 ? (
        <div className="mt-4 flex items-center justify-between text-xs text-muted">
          <span>
            Page {page} of {pages}
          </span>
          <div className="flex gap-2">
            {page > 1 ? <Link className="rounded-lg border border-line px-3 py-1.5 hover:text-fg" href={href({ page: page - 1 })}>Previous</Link> : null}
            {page < pages ? <Link className="rounded-lg border border-line px-3 py-1.5 hover:text-fg" href={href({ page: page + 1 })}>Next</Link> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}

function ago(d: Date) {
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
