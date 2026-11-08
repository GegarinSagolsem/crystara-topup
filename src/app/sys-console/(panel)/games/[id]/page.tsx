import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { PageHeader } from "@/components/admin/page-header";
import { getDb } from "@/db";
import { games, packages } from "@/db/schema";
import { adminHref } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth/require-admin";
import { GameForm } from "../game-form";
import { PackagesEditor } from "../packages-editor";

export default async function EditGamePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("owner");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await getDb();
  const [game] = await db.select().from(games).where(eq(games.id, id)).limit(1);
  if (!game) notFound();
  const packs = await db.select().from(packages).where(eq(packages.gameId, id)).orderBy(asc(packages.sortOrder), asc(packages.pricePaise));

  return (
    <>
      <Link href={adminHref("/games")} className="mb-4 inline-block text-xs text-muted hover:text-fg">
        ← Games
      </Link>
      <PageHeader
        title={game.name}
        description={game.isActive ? "Live on the store" : "Hidden from the store"}
        actions={
          <a href={`/g/${game.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-lg border border-line px-3 text-xs text-muted hover:text-fg">
            View on store ↗
          </a>
        }
      />
      <div className="grid gap-8 xl:grid-cols-[1.1fr_1fr]">
        <GameForm game={game} />
        <PackagesEditor gameId={game.id} currency={game.currencyName} packs={packs} />
      </div>
    </>
  );
}
