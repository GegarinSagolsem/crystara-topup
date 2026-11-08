import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Card, Empty, PageHeader } from "@/components/admin/page-header";
import { getDb } from "@/db";
import { admins, auditLog } from "@/db/schema";
import { adminHref } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth/require-admin";
import { formatIST } from "@/lib/datetime";

const PAGE = 50;

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin("owner");
  const page = Math.max(1, Number.parseInt((await searchParams).page ?? "1", 10) || 1);
  const db = await getDb();
  const rows = await db
    .select({ id: auditLog.id, action: auditLog.action, entity: auditLog.entity, entityId: auditLog.entityId, meta: auditLog.meta, at: auditLog.createdAt, who: admins.email })
    .from(auditLog)
    .leftJoin(admins, eq(admins.id, auditLog.adminId))
    .orderBy(desc(auditLog.createdAt))
    .limit(PAGE + 1)
    .offset((page - 1) * PAGE);
  const hasMore = rows.length > PAGE;

  return (
    <>
      <PageHeader title="Audit log" description="Every sign-in, failed attempt and change made in this console." />
      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <Empty>Nothing logged yet.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead className="border-b border-line text-[11px] uppercase tracking-wider text-faint">
                <tr>
                  <th className="px-4 py-2.5 font-medium">When</th>
                  <th className="px-4 py-2.5 font-medium">Who</th>
                  <th className="px-4 py-2.5 font-medium">Action</th>
                  <th className="px-4 py-2.5 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.slice(0, PAGE).map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted">{formatIST(r.at)}</td>
                    <td className="px-4 py-2.5 text-xs">{r.who ?? "—"}</td>
                    <td className="px-4 py-2.5">
                      <span className={"font-mono text-xs " + (r.action.startsWith("login.failed") || r.action === "login.locked" ? "text-danger" : "")}>{r.action}</span>
                    </td>
                    <td className="max-w-[320px] truncate px-4 py-2.5 font-mono text-[11px] text-faint">
                      {[r.entity, r.entityId?.slice(0, 8), r.meta ? JSON.stringify(r.meta) : null].filter(Boolean).join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <div className="mt-4 flex justify-end gap-2 text-xs">
        {page > 1 ? <Link className="rounded-lg border border-line px-3 py-1.5 text-muted hover:text-fg" href={`${adminHref("/audit")}?page=${page - 1}`}>Newer</Link> : null}
        {hasMore ? <Link className="rounded-lg border border-line px-3 py-1.5 text-muted hover:text-fg" href={`${adminHref("/audit")}?page=${page + 1}`}>Older</Link> : null}
      </div>
    </>
  );
}
