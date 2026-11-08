import "server-only";
import { cache } from "react";
import { and, asc, eq, gt, isNull, lte, min, or } from "drizzle-orm";
import { getDb } from "@/db";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { banners, events, games, packages } from "@/db/schema";

/** Rows active "now" given optional start/end columns. */
const live = (starts: AnyPgColumn, ends: AnyPgColumn) =>
  and(or(isNull(starts), lte(starts, new Date())), or(isNull(ends), gt(ends, new Date())));

export const getActiveGames = cache(async () => {
  const db = await getDb();
  return db
    .select({
      id: games.id,
      slug: games.slug,
      name: games.name,
      publisher: games.publisher,
      tagline: games.tagline,
      currencyName: games.currencyName,
      coverUrl: games.coverUrl,
      accentColor: games.accentColor,
      isFeatured: games.isFeatured,
      fromPaise: min(packages.pricePaise),
    })
    .from(games)
    .leftJoin(packages, and(eq(packages.gameId, games.id), eq(packages.isActive, true)))
    .where(eq(games.isActive, true))
    .groupBy(games.id)
    .orderBy(asc(games.sortOrder), asc(games.name));
});

export type StoreGame = Awaited<ReturnType<typeof getActiveGames>>[number];

export const getGameBySlug = cache(async (slug: string) => {
  const db = await getDb();
  const [game] = await db
    .select()
    .from(games)
    .where(and(eq(games.slug, slug), eq(games.isActive, true)))
    .limit(1);
  if (!game) return null;
  const packs = await db
    .select()
    .from(packages)
    .where(and(eq(packages.gameId, game.id), eq(packages.isActive, true)))
    .orderBy(asc(packages.sortOrder), asc(packages.pricePaise));
  return { game, packs };
});

export const getHomeBanners = cache(async () => {
  const db = await getDb();
  return db
    .select()
    .from(banners)
    .where(and(eq(banners.isActive, true), eq(banners.placement, "home"), live(banners.startsAt, banners.endsAt)))
    .orderBy(asc(banners.sortOrder));
});

export const getGameBanners = cache(async (gameId: string) => {
  const db = await getDb();
  return db
    .select()
    .from(banners)
    .where(and(eq(banners.isActive, true), eq(banners.gameId, gameId), eq(banners.placement, "game"), live(banners.startsAt, banners.endsAt)))
    .orderBy(asc(banners.sortOrder));
});

export const getLiveEvents = cache(async (gameId?: string) => {
  const db = await getDb();
  return db
    .select()
    .from(events)
    .where(and(eq(events.isActive, true), live(events.startsAt, events.endsAt), gameId ? eq(events.gameId, gameId) : undefined))
    .orderBy(asc(events.sortOrder));
});
