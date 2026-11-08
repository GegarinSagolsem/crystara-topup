import { count, eq } from "drizzle-orm";
import { Sidebar } from "@/components/admin/sidebar";
import { getDb } from "@/db";
import { admins, orders } from "@/db/schema";
import { adminHref } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth/require-admin";
import { logout } from "../auth-actions";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const db = await getDb();
  const [[queue], [me]] = await Promise.all([
    db.select({ n: count() }).from(orders).where(eq(orders.status, "paid")),
    db.select({ isDemo: admins.isDemo }).from(admins).where(eq(admins.id, admin.id)),
  ]);

  const owner = admin.role === "owner";
  const items = [
    { href: "/dashboard", label: "Dashboard", icon: "dashboard" as const },
    { href: "/orders", label: "Orders", icon: "orders" as const, badge: queue.n || undefined },
    ...(owner
      ? [
          { href: "/games", label: "Games & packs", icon: "games" as const },
          { href: "/banners", label: "Banners", icon: "banners" as const },
          { href: "/events", label: "Events", icon: "events" as const },
          { href: "/settings", label: "Site settings", icon: "settings" as const },
          { href: "/staff", label: "Staff", icon: "staff" as const },
          { href: "/audit", label: "Audit log", icon: "audit" as const },
        ]
      : []),
    { href: "/account", label: "My account", icon: "account" as const },
  ];

  return (
    <div className="lg:flex">
      <Sidebar base={adminHref()} items={items} admin={admin} isDemo={Boolean(me?.isDemo)} logout={logout} />
      <div className="min-w-0 flex-1">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">{children}</div>
      </div>
    </div>
  );
}
