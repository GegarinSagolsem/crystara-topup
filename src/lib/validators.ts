import { z } from "zod";
import type { GameField } from "@/db/schema";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email({ message: "Enter a valid email address." }));

export const otpCodeSchema = z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code.");

export const hexColor = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #f5b301");

/** Only https URLs or site-relative paths — blocks javascript:, data:, etc. */
export const safeUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((v) => v.startsWith("/") ? !v.startsWith("//") : /^https:\/\/[^\s]+$/i.test(v), "Use https:// or a path starting with /");

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes only")
  .max(64);

export const gameFieldSchema = z.object({
  key: z.string().regex(/^[a-z][a-z0-9_]{0,31}$/, "key: lowercase, e.g. player_id"),
  label: z.string().trim().min(1).max(40),
  placeholder: z.string().trim().max(60).optional(),
  pattern: z
    .string()
    .max(120)
    .optional()
    .refine((p) => {
      if (!p) return true;
      try {
        new RegExp(p);
        return true;
      } catch {
        return false;
      }
    }, "Invalid regular expression"),
  options: z.array(z.string().trim().min(1).max(40)).max(40).optional(),
});

/** Validate the player-supplied values against the game's field definitions. */
export function validatePlayerFields(
  fields: GameField[],
  input: Record<string, unknown>,
): { ok: true; values: { key: string; label: string; value: string }[] } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const values: { key: string; label: string; value: string }[] = [];
  for (const f of fields) {
    const raw = typeof input[f.key] === "string" ? (input[f.key] as string).trim() : "";
    if (!raw) {
      errors[f.key] = `${f.label} is required.`;
      continue;
    }
    if (raw.length > 64) {
      errors[f.key] = `${f.label} is too long.`;
      continue;
    }
    if (f.options?.length && !f.options.includes(raw)) {
      errors[f.key] = `Choose a valid ${f.label}.`;
      continue;
    }
    if (f.pattern) {
      let ok = false;
      try {
        ok = new RegExp(`^(?:${f.pattern})$`).test(raw);
      } catch {
        ok = true; // a bad admin regex must not block sales
      }
      if (!ok) {
        errors[f.key] = `${f.label} doesn't look right.`;
        continue;
      }
    }
    values.push({ key: f.key, label: f.label, value: raw });
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, values };
}
