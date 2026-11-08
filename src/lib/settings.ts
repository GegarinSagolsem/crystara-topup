import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { siteSettings, type SiteSettings } from "@/db/schema";

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const db = await getDb();
  const [row] = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
  if (row) return row;
  const [created] = await db.insert(siteSettings).values({ id: 1 }).onConflictDoNothing().returning();
  if (created) return created;
  const [again] = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
  return again;
});
