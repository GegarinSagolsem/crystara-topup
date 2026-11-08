import "server-only";
import { createElement } from "react";
import { cookies } from "next/headers";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { emailOtps } from "@/db/schema";
import { OtpEmail } from "@/emails/otp";
import { VERIFIED_EMAIL_COOKIE } from "./auth/constants";
import { hmac, randomDigits, safeEqual, signToken, verifyToken } from "./crypto";
import { emailBrand, sendEmail } from "./email";
import { emailMode, env } from "./env";
import { rateLimitAll } from "./ratelimit";

type Purpose = "checkout" | "track";
const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const VERIFIED_TTL_SEC = 30 * 60;

const codeHash = (email: string, purpose: Purpose, code: string) => hmac(`otp:${purpose}:${email}:${code}`);

export type SendOtpResult =
  | { ok: true; demoCode?: string }
  | { ok: false; error: string; retryAfterSec?: number };

export async function sendOtp(email: string, purpose: Purpose, ipHash: string): Promise<SendOtpResult> {
  const limit = await rateLimitAll([
    { key: `otp:cool:${email}`, limit: 1, windowSec: 45 },
    { key: `otp:email:${email}`, limit: 6, windowSec: 60 * 60 },
    { key: `otp:ip:${ipHash}`, limit: 20, windowSec: 60 * 60 },
  ]);
  if (!limit.ok) return { ok: false, error: "Please wait before requesting another code.", retryAfterSec: limit.retryAfterSec };

  const db = await getDb();
  const code = randomDigits(6);
  // Invalidate older outstanding codes for this email + purpose.
  await db
    .update(emailOtps)
    .set({ consumedAt: new Date() })
    .where(and(eq(emailOtps.email, email), eq(emailOtps.purpose, purpose), isNull(emailOtps.consumedAt)));
  await db.insert(emailOtps).values({
    email,
    purpose,
    codeHash: codeHash(email, purpose, code),
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
  });

  const sent = await sendEmail(
    email,
    `${code} is your verification code`,
    createElement(OtpEmail, { brand: await emailBrand(), code, purpose }),
  );
  if (!sent) return { ok: false, error: "We could not send the email. Please try again shortly." };

  // Demo builds with no mail provider show the code on screen so buyers can try the flow.
  if (env().DEMO_MODE && emailMode() === "console") return { ok: true, demoCode: code };
  return { ok: true };
}

export async function verifyOtp(email: string, purpose: Purpose, code: string): Promise<boolean> {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(emailOtps)
    .where(
      and(
        eq(emailOtps.email, email),
        eq(emailOtps.purpose, purpose),
        isNull(emailOtps.consumedAt),
        gt(emailOtps.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(emailOtps.createdAt))
    .limit(1);
  if (!row || row.attempts >= MAX_ATTEMPTS) return false;

  if (!safeEqual(row.codeHash, codeHash(email, purpose, code))) {
    await db.update(emailOtps).set({ attempts: sql`${emailOtps.attempts} + 1` }).where(eq(emailOtps.id, row.id));
    return false;
  }
  // Consume atomically so a code can only be used once.
  const consumed = await db
    .update(emailOtps)
    .set({ consumedAt: new Date() })
    .where(and(eq(emailOtps.id, row.id), isNull(emailOtps.consumedAt)))
    .returning({ id: emailOtps.id });
  return consumed.length === 1;
}

/** After a successful OTP, remember the verified email in a signed httpOnly cookie. */
export async function setVerifiedEmail(email: string): Promise<void> {
  (await cookies()).set(VERIFIED_EMAIL_COOKIE, signToken({ email }, VERIFIED_TTL_SEC, "vemail"), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: VERIFIED_TTL_SEC,
  });
}

export async function getVerifiedEmail(): Promise<string | null> {
  const token = (await cookies()).get(VERIFIED_EMAIL_COOKIE)?.value;
  return verifyToken<{ email: string }>(token, "vemail")?.email ?? null;
}
