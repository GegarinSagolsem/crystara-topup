/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { asc, count, eq } from "drizzle-orm";
import { Card, Empty, PageHeader } from "@/components/admin/page-header";
import { getDb } from "@/db";
import { games, packages } from "@/db/schema";
import { adminHref } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth/require-admin";

export default async function GamesPage() {
  await requireAdmin("owner");
  const db = await getDb();
  const rows = await db
    .select({ game: games, packs: count(packages.id) })
    .from(games)
    .leftJoin(packages, eq(packages.gameId, games.id))
    .groupBy(games.id)
    .orderBy(asc(games.sortOrder), asc(games.name));

  return (
    <>
      <PageHeader
        title="Games & packs"
        description="Add games, define which IDs customers must enter, and set pack prices."
        actions={
          <Link href={adminHref("/games/new")} className="inline-flex h-9 items-center rounded-lg bg-fg px-4 text-sm font-medium text-ink">
            New game
          </Link>
        }
      />
      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <Empty>No games yet.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map(({ game, packs }) => (
              <li key={game.id}>
                <Link href={adminHref(`/games/${game.id}`)} className="flex items-center gap-4 px-4 py-3 hover:bg-surface-2">
                  <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-md bg-ink">
                    {game.coverUrl ? <img src={game.coverUrl} alt="" className="absolute inset-0 size-full object-cover" /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{game.name}</span>
                    <span className="block truncate text-[11px] text-faint">
                      /g/{game.slug} · {game.inputFields.map((f) => f.label).join(" + ")}
                    </span>
                  </span>
                  <span className="hidden text-xs text-muted sm:block">{packs} packs</span>
                  <span className={"rounded-full border px-2 py-0.5 text-[11px] " + (game.isActive ? "border-success/40 text-success" : "border-line text-faint")}>
                    {game.isActive ? "Live" : "Hidden"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
