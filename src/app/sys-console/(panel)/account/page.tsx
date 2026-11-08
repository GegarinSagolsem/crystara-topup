import { count, eq } from "drizzle-orm";
import { PageHeader } from "@/components/admin/page-header";
import { getDb } from "@/db";
import { adminSessions } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/require-admin";
import { AccountForms } from "./account-forms";

export default async function AccountPage() {
  const admin = await requireAdmin();
  const db = await getDb();
  const [{ n }] = await db.select({ n: count() }).from(adminSessions).where(eq(adminSessions.adminId, admin.id));
  return (
    <>
      <PageHeader title="My account" description={`${admin.name} · ${admin.email}`} />
      <AccountForms sessions={Number(n)} />
    </>
  );
}
