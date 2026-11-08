import { asc } from "drizzle-orm";
import { PageHeader } from "@/components/admin/page-header";
import { getDb } from "@/db";
import { banners, games } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/require-admin";
import { isLiveWindow, toISTInput } from "@/lib/datetime";
import { BannerManager } from "../content-editors";

export default async function BannersPage() {
  await requireAdmin("owner");
  const db = await getDb();
  const [rows, gameRows] = await Promise.all([
    db.select().from(banners).orderBy(asc(banners.placement), asc(banners.sortOrder)),
    db.select({ id: games.id, name: games.name }).from(games).orderBy(asc(games.name)),
  ]);
  return (
    <>
      <PageHeader title="Banners" description="Home page carousel and per-game promo banners. Schedule them to start and end automatically." />
      <BannerManager
        games={gameRows}
        rows={rows.map((b) => ({
          ...b,
          startsAt: toISTInput(b.startsAt),
          endsAt: toISTInput(b.endsAt),
          live: isLiveWindow(b.startsAt, b.endsAt),
        }))}
      />
    </>
  );
}
