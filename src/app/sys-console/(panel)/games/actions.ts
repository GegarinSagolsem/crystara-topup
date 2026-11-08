"use server";

import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { games, packages } from "@/db/schema";
import { ActionError, adminAction, adminHref, bool, int, optStr, paise, str, type ActionState } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { gameFieldSchema, hexColor, safeUrl, slugSchema } from "@/lib/validators";

const optUrl = safeUrl.optional().or(z.literal("").transform(() => undefined));

const gameSchema = z.object({
  slug: slugSchema.min(2),
  name: z.string().trim().min(2).max(80),
  publisher: z.string().trim().max(60).optional(),
  tagline: z.string().trim().max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  currencyName: z.string().trim().min(1).max(40),
  coverUrl: optUrl,
  iconUrl: optUrl,
  accentColor: hexColor.optional().or(z.literal("").transform(() => undefined)),
  instructions: z.string().trim().max(1000).optional(),
  inputFields: z
    .array(gameFieldSchema)
    .min(1, "Add at least one field (e.g. Player ID)")
    .max(6)
    .refine((f) => new Set(f.map((x) => x.key)).size === f.length, "Field keys must be unique"),
  sortOrder: z.number().int().min(0).max(9999),
});

export async function saveGame(_: ActionState, fd: FormData): Promise<ActionState> {
  let createdId: string | null = null;
  const res = await adminAction({ role: "owner" }, async (admin) => {
    let fields: unknown;
    try {
      fields = JSON.parse(str(fd, "inputFields") || "[]");
    } catch {
      throw new ActionError("Invalid field definitions");
    }
    const data = gameSchema.parse({
      slug: str(fd, "slug"),
      name: str(fd, "name"),
      publisher: optStr(fd, "publisher") ?? undefined,
      tagline: optStr(fd, "tagline") ?? undefined,
      description: optStr(fd, "description") ?? undefined,
      currencyName: str(fd, "currencyName"),
      coverUrl: str(fd, "coverUrl"),
      iconUrl: str(fd, "iconUrl"),
      accentColor: str(fd, "accentColor"),
      instructions: optStr(fd, "instructions") ?? undefined,
      inputFields: fields,
      sortOrder: int(fd, "sortOrder"),
    });
    const values = {
      ...data,
      publisher: data.publisher ?? null,
      tagline: data.tagline ?? null,
      description: data.description ?? null,
      coverUrl: data.coverUrl ?? null,
      iconUrl: data.iconUrl ?? data.coverUrl ?? null,
      accentColor: data.accentColor ?? null,
      instructions: data.instructions ?? null,
      isActive: bool(fd, "isActive"),
      isFeatured: bool(fd, "isFeatured"),
    };
    const db = await getDb();
    const id = str(fd, "id");
    if (id) {
      z.uuid().parse(id);
      await db.update(games).set(values).where(eq(games.id, id));
      await audit(admin.id, "game.update", "game", id, { slug: data.slug });
    } else {
      const [row] = await db.insert(games).values(values).returning({ id: games.id });
      createdId = row.id;
      await audit(admin.id, "game.create", "game", row.id, { slug: data.slug });
    }
    return { ok: true, message: "Game saved" };
  });
  if (createdId) redirect(adminHref(`/games/${createdId}`));
  return res;
}

export async function deleteGame(_: ActionState, fd: FormData): Promise<ActionState> {
  let deleted = false;
  const res = await adminAction({ role: "owner" }, async (admin) => {
    const id = z.uuid().parse(str(fd, "id"));
    const db = await getDb();
    await db.delete(games).where(eq(games.id, id));
    await audit(admin.id, "game.delete", "game", id);
    deleted = true;
  });
  if (deleted) redirect(adminHref("/games"));
  return res;
}

const packSchema = z.object({
  gameId: z.uuid(),
  name: z.string().trim().min(1).max(80),
  quantity: z.number().int().min(0).max(10_000_000),
  bonus: z.number().int().min(0).max(10_000_000),
  pricePaise: z.number().int().min(100, "Minimum price is ₹1").max(100_000_00, "Maximum price is ₹1,00,000"),
  comparePaise: z.number().int().positive().nullable(),
  badge: z.string().trim().max(20).nullable(),
  sortOrder: z.number().int().min(0).max(9999),
});

export async function savePackage(_: ActionState, fd: FormData): Promise<ActionState> {
  return adminAction({ role: "owner" }, async (admin) => {
    const data = packSchema.parse({
      gameId: str(fd, "gameId"),
      name: str(fd, "name"),
      quantity: int(fd, "quantity"),
      bonus: int(fd, "bonus"),
      pricePaise: paise(fd, "price") ?? 0,
      comparePaise: paise(fd, "compare"),
      badge: optStr(fd, "badge"),
      sortOrder: int(fd, "sortOrder"),
    });
    if (data.comparePaise !== null && data.comparePaise <= data.pricePaise) data.comparePaise = null;
    const values = { ...data, isActive: bool(fd, "isActive") };
    const db = await getDb();
    const id = str(fd, "id");
    if (id) {
      z.uuid().parse(id);
      await db.update(packages).set(values).where(and(eq(packages.id, id), eq(packages.gameId, data.gameId)));
      await audit(admin.id, "package.update", "package", id, { price: data.pricePaise });
    } else {
      const [row] = await db.insert(packages).values(values).returning({ id: packages.id });
      await audit(admin.id, "package.create", "package", row.id, { price: data.pricePaise });
    }
    return { ok: true, message: "Pack saved" };
  });
}

export async function deletePackage(_: ActionState, fd: FormData): Promise<ActionState> {
  return adminAction({ role: "owner" }, async (admin) => {
    const id = z.uuid().parse(str(fd, "id"));
    const db = await getDb();
    await db.delete(packages).where(eq(packages.id, id));
    await audit(admin.id, "package.delete", "package", id);
    return { ok: true, message: "Pack removed" };
  });
}
