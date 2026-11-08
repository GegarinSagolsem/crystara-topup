import "server-only";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import type { AdminRole } from "@/db/schema";
import { requireAdmin } from "./auth/require-admin";
import type { CurrentAdmin } from "./auth/session";
import { getDb } from "@/db";
import { admins } from "@/db/schema";
import { eq } from "drizzle-orm";
import { adminPath } from "./env";

export type ActionState = {
  ok: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  data?: Record<string, unknown>;
} | null;

/** Public URL of an admin page, e.g. adminHref("/orders"). */
export const adminHref = (path = "") => `/${adminPath()}${path}`;

export class ActionError extends Error {}

/**
 * Wraps every admin server action:
 *   - authentication + role check (404 for outsiders)
 *   - demo accounts are read-only unless `demo: true`
 *   - Zod errors -> field errors; ActionError -> friendly message
 *   - revalidates the whole app so the storefront reflects changes immediately
 */
export async function adminAction(
  opts: { role?: AdminRole | "any"; demo?: boolean },
  fn: (admin: CurrentAdmin) => Promise<ActionState | void>,
): Promise<ActionState> {
  try {
    const admin = await requireAdmin(opts.role ?? "any");
    if (!opts.demo) {
      const db = await getDb();
      const [row] = await db.select({ isDemo: admins.isDemo }).from(admins).where(eq(admins.id, admin.id)).limit(1);
      if (row?.isDemo) return { ok: false, error: "The demo account is read-only here. You can still update order statuses." };
    }
    const res = await fn(admin);
    revalidatePath("/", "layout");
    return res ?? { ok: true, message: "Saved" };
  } catch (err) {
    unstable_rethrow(err); // let redirect()/notFound() through
    if (err instanceof z.ZodError) {
      const fieldErrors: Record<string, string> = {};
      for (const i of err.issues) fieldErrors[i.path.join(".") || "_"] ??= i.message;
      return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
    }
    if (err instanceof ActionError) return { ok: false, error: err.message };
    if ((err as { code?: string })?.code === "23505" || /unique/i.test((err as Error)?.message ?? "")) {
      return { ok: false, error: "That value is already in use (must be unique)." };
    }
    console.error("[admin action]", err);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

// ---------- FormData helpers ----------

export const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
};
export const optStr = (fd: FormData, k: string) => str(fd, k) || null;
export const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
export const int = (fd: FormData, k: string, fallback = 0) => {
  const n = Number.parseInt(str(fd, k), 10);
  return Number.isFinite(n) ? n : fallback;
};
/** Parse rupees ("199.50") into integer paise. */
export const paise = (fd: FormData, k: string) => {
  const raw = str(fd, k).replace(/[,₹\s]/g, "");
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) throw new ActionError(`Invalid amount for ${k}`);
  return Math.round(n * 100);
};
/** <input type="datetime-local"> values are interpreted as India time (IST, UTC+5:30). */
export const optDate = (fd: FormData, k: string) => {
  const v = str(fd, k);
  if (!v) return null;
  const d = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? new Date(`${v}:00+05:30`) : new Date(v);
  if (Number.isNaN(d.getTime())) throw new ActionError(`Invalid date for ${k}`);
  return d;
};
