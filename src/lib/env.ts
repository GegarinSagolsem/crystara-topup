import { z } from "zod";

/**
 * Central, validated access to environment variables.
 *
 * Everything is optional at *build* time so `next build` works on a fresh
 * clone, but `assertProductionEnv()` refuses to run a production deployment
 * that is missing the secrets that keep the store safe.
 */

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

  /** Public origin, e.g. https://shop.example.com (used in emails). */
  APP_URL: z.string().url().optional(),

  /** Postgres connection string. Omit locally to use the embedded PGlite DB in ./.data */
  DATABASE_URL: z.string().optional(),

  /** Secret path segment for the admin panel, e.g. "vx7q-console-29fa". */
  ADMIN_PATH: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]{7,63}$/, "ADMIN_PATH must be 8-64 chars of a-z, 0-9 or '-'")
    .optional(),

  /** >= 32 random chars. Signs tokens + hashes IPs. */
  SESSION_SECRET: z.string().min(32).optional(),
  /** >= 32 random chars. Encrypts admin 2FA secrets at rest. */
  ENCRYPTION_KEY: z.string().min(32).optional(),

  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),

  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),

  BLOB_READ_WRITE_TOKEN: z.string().optional(),

  TURNSTILE_SITE_KEY: z.string().optional(),
  TURNSTILE_SECRET_KEY: z.string().optional(),

  /**
   * Demo mode (for showing the template to buyers): allows the mock payment
   * sheet when Razorpay keys are absent and shows OTP codes on screen when no
   * email provider is configured. NEVER enable on a real store.
   */
  DEMO_MODE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  cached = parsed.data;
  return cached;
}

export const isProd = () => env().NODE_ENV === "production";

const DEV_SECRET = "dev-only-secret-do-not-use-in-production-0000";

export function sessionSecret(): string {
  const s = env().SESSION_SECRET;
  if (s) return s;
  if (isProd()) throw new Error("SESSION_SECRET is required in production");
  return DEV_SECRET;
}

export function encryptionKey(): string {
  const s = env().ENCRYPTION_KEY;
  if (s) return s;
  if (isProd()) throw new Error("ENCRYPTION_KEY is required in production");
  return DEV_SECRET + "-enc";
}

export function adminPath(): string {
  const p = env().ADMIN_PATH;
  if (p) return p;
  if (isProd()) throw new Error("ADMIN_PATH is required in production");
  return "dev-console-local";
}

export function appUrl(): string {
  return (env().APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function paymentsMode(): "razorpay" | "mock" | "disabled" {
  const e = env();
  if (e.RAZORPAY_KEY_ID && e.RAZORPAY_KEY_SECRET) return "razorpay";
  if (e.DEMO_MODE || !isProd()) return "mock";
  return "disabled";
}

export function emailMode(): "resend" | "console" {
  return env().RESEND_API_KEY ? "resend" : "console";
}
