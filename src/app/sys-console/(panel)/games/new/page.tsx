import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { adminHref } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth/require-admin";
import { GameForm } from "../game-form";

export default async function NewGamePage() {
  await requireAdmin("owner");
  return (
    <>
      <Link href={adminHref("/games")} className="mb-4 inline-block text-xs text-muted hover:text-fg">
        ← Games
      </Link>
      <PageHeader title="New game" description="Create the game first, then add its packs." />
      <GameForm />
    </>
  );
}
