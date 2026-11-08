import { asc } from "drizzle-orm";
import { PageHeader } from "@/components/admin/page-header";
import { getDb } from "@/db";
import { events, games } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/require-admin";
import { isLiveWindow, toISTInput } from "@/lib/datetime";
import { EventManager } from "../content-editors";

export default async function EventsPage() {
  await requireAdmin("owner");
  const db = await getDb();
  const [rows, gameRows] = await Promise.all([
    db.select().from(events).orderBy(asc(events.sortOrder)),
    db.select({ id: games.id, name: games.name }).from(games).orderBy(asc(games.name)),
  ]);
  return (
    <>
      <PageHeader title="Events" description="Limited-time promos shown on the home page and on the linked game's page." />
      <EventManager
        games={gameRows}
        rows={rows.map((e) => ({
          ...e,
          startsAt: toISTInput(e.startsAt),
          endsAt: toISTInput(e.endsAt),
          live: isLiveWindow(e.startsAt, e.endsAt),
        }))}
      />
    </>
  );
}
