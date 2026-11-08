import { asc } from "drizzle-orm";
import { PageHeader } from "@/components/admin/page-header";
import { getDb } from "@/db";
import { admins } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/require-admin";
import { formatIST, isFuture } from "@/lib/datetime";
import { StaffManager } from "./staff-manager";

export default async function StaffPage() {
  const me = await requireAdmin("owner");
  const db = await getDb();
  const rows = await db
    .select({
      id: admins.id,
      email: admins.email,
      name: admins.name,
      role: admins.role,
      isActive: admins.isActive,
      isDemo: admins.isDemo,
      totp: admins.totpEnabledAt,
      lockedUntil: admins.lockedUntil,
      lastLoginAt: admins.lastLoginAt,
    })
    .from(admins)
    .orderBy(asc(admins.createdAt));

  return (
    <>
      <PageHeader title="Staff" description="Owners manage everything. Staff can only see and fulfil orders. Every account must use 2-step verification." />
      <StaffManager
        meId={me.id}
        rows={rows.map((r) => ({
          ...r,
          totp: Boolean(r.totp),
          locked: isFuture(r.lockedUntil),
          lastLogin: r.lastLoginAt ? formatIST(r.lastLoginAt) : "Never",
        }))}
      />
    </>
  );
}
