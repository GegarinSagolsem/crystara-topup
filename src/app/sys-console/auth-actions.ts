"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { admins } from "@/db/schema";
import { adminHref, type ActionState } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { CHALLENGE_COOKIE, LOCKOUT_MS, MAX_FAILED_LOGINS } from "@/lib/auth/constants";
import { burnPasswordCheck, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession, getCurrentAdmin } from "@/lib/auth/session";
import { readChallenge, setChallenge } from "@/lib/auth/challenge";
import { currentStep, totpAt, verifyTotp } from "@/lib/auth/totp";
import { tryDecrypt } from "@/lib/crypto";
import { env } from "@/lib/env";
import { rateLimitAll } from "@/lib/ratelimit";
import { clientIpHash } from "@/lib/request";
import { emailSchema, otpCodeSchema } from "@/lib/validators";

const GENERIC = "Invalid email or password, or the account is temporarily locked.";

async function registerFailure(adminId: string, current: number) {
  const db = await getDb();
  const next = current + 1;
  await db
    .update(admins)
    .set({
      failedAttempts: next,
      lockedUntil: next >= MAX_FAILED_LOGINS ? new Date(Date.now() + LOCKOUT_MS) : null,
    })
    .where(eq(admins.id, adminId));
  await audit(adminId, next >= MAX_FAILED_LOGINS ? "login.locked" : "login.failed");
}

const isLocked = (a: { lockedUntil: Date | null }) => Boolean(a.lockedUntil && a.lockedUntil.getTime() > Date.now());

/** Step 1 — email + password. */
export async function passwordStep(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = emailSchema.safeParse(fd.get("email"));
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string) : "";
  if (!email.success || !password || password.length > 256) return { ok: false, error: GENERIC };

  const ip = await clientIpHash();
  const limit = await rateLimitAll([
    { key: `adm:ip:${ip}`, limit: 20, windowSec: 15 * 60 },
    { key: `adm:email:${email.data}`, limit: 10, windowSec: 15 * 60 },
  ]);
  if (!limit.ok) return { ok: false, error: "Too many attempts. Try again in a few minutes." };

  const db = await getDb();
  const [admin] = await db.select().from(admins).where(eq(admins.email, email.data)).limit(1);
  if (!admin || !admin.isActive) {
    await burnPasswordCheck(password);
    return { ok: false, error: GENERIC };
  }
  if (isLocked(admin)) {
    await burnPasswordCheck(password);
    return { ok: false, error: GENERIC };
  }
  if (!(await verifyPassword(admin.passwordHash, password))) {
    await registerFailure(admin.id, admin.failedAttempts);
    return { ok: false, error: GENERIC };
  }

  const stage = admin.totpEnabledAt && admin.totpSecretEnc ? "totp" : "enroll";
  await setChallenge({ aid: admin.id, stage });
  return { ok: true, data: { stage } };
}

/** Step 2 — authenticator code. */
export async function totpStep(_: ActionState, fd: FormData): Promise<ActionState> {
  const challenge = await readChallenge();
  if (!challenge || challenge.stage !== "totp") return { ok: false, error: "Session expired — sign in again.", data: { restart: true } };
  const code = otpCodeSchema.safeParse(fd.get("code"));
  if (!code.success) return { ok: false, error: "Enter the 6-digit code from your authenticator app." };

  const limit = await rateLimitAll([{ key: `adm:totp:${challenge.aid}`, limit: 10, windowSec: 15 * 60 }]);
  if (!limit.ok) return { ok: false, error: "Too many attempts. Try again in a few minutes." };

  const db = await getDb();
  const [admin] = await db.select().from(admins).where(eq(admins.id, challenge.aid)).limit(1);
  if (!admin || !admin.isActive || !admin.totpSecretEnc || isLocked(admin)) return { ok: false, error: GENERIC, data: { restart: true } };

  const secret = tryDecrypt(admin.totpSecretEnc);
  if (!secret) {
    console.error("[auth] could not decrypt 2FA secret — was ENCRYPTION_KEY changed? Reset this admin with npm run admin:create.");
    return { ok: false, error: "2-step verification is misconfigured for this account. Ask an owner to reset it." };
  }
  const step = verifyTotp(secret, code.data, admin.lastTotpStep);
  if (step === null) {
    await registerFailure(admin.id, admin.failedAttempts);
    return { ok: false, error: "That code didn't work. Check your device clock and try again." };
  }

  // Atomic replay guard: only one request may consume this time-step.
  const updated = await db
    .update(admins)
    .set({ lastTotpStep: step, failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() })
    .where(sql`${admins.id} = ${admin.id} AND ${admins.lastTotpStep} < ${step}`)
    .returning({ id: admins.id });
  if (!updated.length) return { ok: false, error: "That code was already used. Wait for the next one." };

  (await cookies()).delete(CHALLENGE_COOKIE);
  await createSession(admin.id);
  await audit(admin.id, "login.success");
  redirect(adminHref("/dashboard"));
}

export async function enrollStep(_: ActionState, fd: FormData): Promise<ActionState> {
  const challenge = await readChallenge();
  if (!challenge || challenge.stage !== "enroll") return { ok: false, error: "Session expired — sign in again.", data: { restart: true } };
  const code = otpCodeSchema.safeParse(fd.get("code"));
  if (!code.success) return { ok: false, error: "Enter the 6-digit code from your authenticator app." };

  const limit = await rateLimitAll([{ key: `adm:enroll:${challenge.aid}`, limit: 10, windowSec: 15 * 60 }]);
  if (!limit.ok) return { ok: false, error: "Too many attempts. Try again in a few minutes." };

  const db = await getDb();
  const [admin] = await db.select().from(admins).where(eq(admins.id, challenge.aid)).limit(1);
  if (!admin?.totpSecretEnc || admin.totpEnabledAt) return { ok: false, error: GENERIC, data: { restart: true } };
  const secret = tryDecrypt(admin.totpSecretEnc);
  if (!secret) return { ok: false, error: GENERIC, data: { restart: true } };
  const step = verifyTotp(secret, code.data, 0);
  if (step === null) return { ok: false, error: "That code didn't match. Scan the QR again and retry." };

  await db
    .update(admins)
    .set({ totpEnabledAt: new Date(), lastTotpStep: step, failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() })
    .where(eq(admins.id, admin.id));
  (await cookies()).delete(CHALLENGE_COOKIE);
  await createSession(admin.id);
  await audit(admin.id, "2fa.enrolled");
  redirect(adminHref("/dashboard"));
}

/** Demo only: reveals the current 2FA code for the shared demo account so buyers can log in. */
export async function demoTotpCode(): Promise<string | null> {
  if (!env().DEMO_MODE) return null;
  const challenge = await readChallenge();
  if (!challenge) return null;
  const db = await getDb();
  const [admin] = await db.select().from(admins).where(eq(admins.id, challenge.aid)).limit(1);
  if (!admin?.isDemo || !admin.totpSecretEnc) return null;
  const secret = tryDecrypt(admin.totpSecretEnc);
  return secret ? totpAt(secret, currentStep()) : null;
}

export async function cancelLogin(): Promise<void> {
  (await cookies()).delete(CHALLENGE_COOKIE);
  redirect(adminHref());
}

export async function logout(): Promise<void> {
  const admin = await getCurrentAdmin();
  if (admin) await audit(admin.id, "logout");
  await destroySession();
  redirect("/");
}
