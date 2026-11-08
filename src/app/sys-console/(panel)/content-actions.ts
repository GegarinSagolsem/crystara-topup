"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { banners, events } from "@/db/schema";
import { adminAction, bool, int, optDate, optStr, str, type ActionState } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { safeUrl } from "@/lib/validators";

const optUuid = z.uuid().nullable();
const window = (startsAt: Date | null, endsAt: Date | null) => {
  if (startsAt && endsAt && endsAt <= startsAt) throw new z.ZodError([{ code: "custom", path: ["endsAt"], message: "End must be after start", input: endsAt }]);
};

// ---------------- Banners ----------------

const bannerSchema = z.object({
  title: z.string().trim().min(1).max(100),
  subtitle: z.string().trim().max(200).nullable(),
  imageUrl: safeUrl,
  ctaLabel: z.string().trim().max(30).nullable(),
  ctaHref: safeUrl.nullable(),
  gameId: optUuid,
  placement: z.enum(["home", "game"]),
  sortOrder: z.number().int().min(0).max(9999),
});

export async function saveBanner(_: ActionState, fd: FormData): Promise<ActionState> {
  return adminAction({ role: "owner" }, async (admin) => {
    const data = bannerSchema.parse({
      title: str(fd, "title"),
      subtitle: optStr(fd, "subtitle"),
      imageUrl: str(fd, "imageUrl"),
      ctaLabel: optStr(fd, "ctaLabel"),
      ctaHref: optStr(fd, "ctaHref"),
      gameId: optStr(fd, "gameId"),
      placement: str(fd, "placement") || "home",
      sortOrder: int(fd, "sortOrder"),
    });
    const startsAt = optDate(fd, "startsAt");
    const endsAt = optDate(fd, "endsAt");
    window(startsAt, endsAt);
    const values = { ...data, startsAt, endsAt, isActive: bool(fd, "isActive") };
    const db = await getDb();
    const id = optStr(fd, "id");
    if (id) {
      await db.update(banners).set(values).where(eq(banners.id, z.uuid().parse(id)));
      await audit(admin.id, "banner.update", "banner", id);
    } else {
      const [row] = await db.insert(banners).values(values).returning({ id: banners.id });
      await audit(admin.id, "banner.create", "banner", row.id);
    }
    return { ok: true, message: "Banner saved" };
  });
}

export async function deleteBanner(_: ActionState, fd: FormData): Promise<ActionState> {
  return adminAction({ role: "owner" }, async (admin) => {
    const id = z.uuid().parse(str(fd, "id"));
    const db = await getDb();
    await db.delete(banners).where(eq(banners.id, id));
    await audit(admin.id, "banner.delete", "banner", id);
    return { ok: true, message: "Banner deleted" };
  });
}

// ---------------- Events ----------------

const eventSchema = z.object({
  title: z.string().trim().min(1).max(100),
  summary: z.string().trim().max(240).nullable(),
  body: z.string().trim().max(3000).nullable(),
  imageUrl: safeUrl.nullable(),
  gameId: optUuid,
  sortOrder: z.number().int().min(0).max(9999),
});

export async function saveEvent(_: ActionState, fd: FormData): Promise<ActionState> {
  return adminAction({ role: "owner" }, async (admin) => {
    const data = eventSchema.parse({
      title: str(fd, "title"),
      summary: optStr(fd, "summary"),
      body: optStr(fd, "body"),
      imageUrl: optStr(fd, "imageUrl"),
      gameId: optStr(fd, "gameId"),
      sortOrder: int(fd, "sortOrder"),
    });
    const startsAt = optDate(fd, "startsAt");
    const endsAt = optDate(fd, "endsAt");
    window(startsAt, endsAt);
    const values = { ...data, startsAt, endsAt, isActive: bool(fd, "isActive") };
    const db = await getDb();
    const id = optStr(fd, "id");
    if (id) {
      await db.update(events).set(values).where(eq(events.id, z.uuid().parse(id)));
      await audit(admin.id, "event.update", "event", id);
    } else {
      const [row] = await db.insert(events).values(values).returning({ id: events.id });
      await audit(admin.id, "event.create", "event", row.id);
    }
    return { ok: true, message: "Event saved" };
  });
}

export async function deleteEvent(_: ActionState, fd: FormData): Promise<ActionState> {
  return adminAction({ role: "owner" }, async (admin) => {
    const id = z.uuid().parse(str(fd, "id"));
    const db = await getDb();
    await db.delete(events).where(eq(events.id, id));
    await audit(admin.id, "event.delete", "event", id);
    return { ok: true, message: "Event deleted" };
  });
}
