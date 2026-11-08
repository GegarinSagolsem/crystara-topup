"use server";

import { randomBytes } from "node:crypto";
import { and, count, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { admins, siteSettings } from "@/db/schema";
import { ActionError, adminAction, bool, optStr, str, type ActionState } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { hashPassword, passwordProblems, verifyPassword } from "@/lib/auth/password";
import { revokeAllSessions } from "@/lib/auth/session";
import { emailSchema, hexColor, safeUrl } from "@/lib/validators";

// ---------------- Site settings (white-label) ----------------

const optText = (max: number) => z.string().trim().max(max).nullable();
const settingsSchema = z.object({
  brandName: z.string().trim().min(1).max(40),
  tagline: z.string().trim().min(1).max(120),
  logoUrl: safeUrl.nullable(),
  accentColor: hexColor,
  accentColor2: hexColor,
  supportEmail: emailSchema.nullable(),
  whatsapp: z.string().trim().regex(/^\+?[0-9 ]{8,16}$/, "Digits only, with country code").nullable(),
  instagram: safeUrl.nullable(),
  discord: safeUrl.nullable(),
  telegram: safeUrl.nullable(),
  announcement: optText(160),
  termsText: optText(20000),
  privacyText: optText(20000),
  refundText: optText(20000),
});

export async function saveSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  return adminAction({ role: "owner" }, async (admin) => {
    const keys = Object.keys(settingsSchema.shape) as (keyof typeof settingsSchema.shape)[];
    const raw = Object.fromEntries(keys.map((k) => [k, k === "brandName" || k === "tagline" || k.startsWith("accent") ? str(fd, k) : optStr(fd, k)]));
    const data = settingsSchema.parse(raw);
    const db = await getDb();
    await db
      .insert(siteSettings)
      .values({ id: 1, ...data, maintenance: bool(fd, "maintenance") })
      .onConflictDoUpdate({ target: siteSettings.id, set: { ...data, maintenance: bool(fd, "maintenance") } });
    await audit(admin.id, "settings.update", "settings", "1");
    return { ok: true, message: "Settings saved — live on the store now" };
  });
}

// ---------------- Staff ----------------

function tempPassword() {
  return randomBytes(12).toString("base64url") + "-A9";
}

async function ownerCount(excludeId?: string) {
  const db = await getDb();
  const [{ n }] = await db
    .select({ n: count() })
    .from(admins)
    .where(and(eq(admins.role, "owner"), eq(admins.isActive, true), eq(admins.isDemo, false), excludeId ? ne(admins.id, excludeId) : undefined));
  return Number(n);
}

export async function createStaff(_: ActionState, fd: FormData): Promise<ActionState> {
  return adminAction({ role: "owner" }, async (admin) => {
    const data = z
      .object({ email: emailSchema, name: z.string().trim().min(1).max(60), role: z.enum(["owner", "staff"]) })
      .parse({ email: str(fd, "email"), name: str(fd, "name"), role: str(fd, "role") || "staff" });
    const password = tempPassword();
    const db = await getDb();
    const [row] = await db
      .insert(admins)
      .values({ ...data, passwordHash: await hashPassword(password) })
      .returning({ id: admins.id });
    await audit(admin.id, "staff.create", "admin", row.id, { email: data.email, role: data.role });
    return {
      ok: true,
      message: "Account created",
      data: { email: data.email, password, note: "Share this once, privately. They'll set up 2-step verification on first sign-in." },
    };
  });
}

export async function staffAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return adminAction({ role: "owner" }, async (admin) => {
    const id = z.uuid().parse(str(fd, "id"));
    const op = z.enum(["deactivate", "activate", "reset2fa", "resetPassword", "makeOwner", "makeStaff", "unlock"]).parse(str(fd, "op"));
    if (id === admin.id && op !== "unlock") throw new ActionError("Use “My account” to change your own access.");
    const db = await getDb();
    const [target] = await db.select().from(admins).where(eq(admins.id, id)).limit(1);
    if (!target) throw new ActionError("Account not found");
    if ((op === "deactivate" || op === "makeStaff") && target.role === "owner" && (await ownerCount(id)) < 1) {
      throw new ActionError("There must always be at least one active owner.");
    }

    let data: Record<string, unknown> | undefined;
    switch (op) {
      case "deactivate":
        await db.update(admins).set({ isActive: false }).where(eq(admins.id, id));
        await revokeAllSessions(id);
        break;
      case "activate":
        await db.update(admins).set({ isActive: true }).where(eq(admins.id, id));
        break;
      case "unlock":
        await db.update(admins).set({ failedAttempts: 0, lockedUntil: null }).where(eq(admins.id, id));
        break;
      case "reset2fa":
        await db.update(admins).set({ totpSecretEnc: null, totpEnabledAt: null, lastTotpStep: 0 }).where(eq(admins.id, id));
        await revokeAllSessions(id);
        break;
      case "resetPassword": {
        const password = tempPassword();
        await db.update(admins).set({ passwordHash: await hashPassword(password), failedAttempts: 0, lockedUntil: null }).where(eq(admins.id, id));
        await revokeAllSessions(id);
        data = { email: target.email, password, note: "New temporary password — share it privately." };
        break;
      }
      case "makeOwner":
        await db.update(admins).set({ role: "owner" }).where(eq(admins.id, id));
        break;
      case "makeStaff":
        await db.update(admins).set({ role: "staff" }).where(eq(admins.id, id));
        await revokeAllSessions(id);
        break;
    }
    await audit(admin.id, `staff.${op}`, "admin", id);
    return { ok: true, message: "Done", data };
  });
}

// ---------------- My account ----------------

export async function changePassword(_: ActionState, fd: FormData): Promise<ActionState> {
  return adminAction({ role: "any" }, async (admin): Promise<ActionState> => {
    const current = str(fd, "current");
    const next = str(fd, "next");
    if (next !== str(fd, "confirm")) return { ok: false, fieldErrors: { confirm: "Passwords don't match" }, error: "Passwords don't match" };
    const problem = passwordProblems(next);
    if (problem) return { ok: false, fieldErrors: { next: problem }, error: problem };
    const db = await getDb();
    const [row] = await db.select({ hash: admins.passwordHash }).from(admins).where(eq(admins.id, admin.id)).limit(1);
    if (!row || !(await verifyPassword(row.hash, current))) return { ok: false, fieldErrors: { current: "Incorrect password" }, error: "Incorrect password" };
    await db.update(admins).set({ passwordHash: await hashPassword(next) }).where(eq(admins.id, admin.id));
    await revokeAllSessions(admin.id, true);
    await audit(admin.id, "account.password");
    return { ok: true, message: "Password changed. Other sessions were signed out." };
  });
}

export async function signOutOthers(_: ActionState): Promise<ActionState> {
  return adminAction({ role: "any", demo: true }, async (admin) => {
    await revokeAllSessions(admin.id, true);
    await audit(admin.id, "account.signout_others");
    return { ok: true, message: "Signed out everywhere else." };
  });
}
