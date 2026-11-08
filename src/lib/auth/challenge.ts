import "server-only";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import QRCode from "qrcode";
import { getDb } from "@/db";
import { admins } from "@/db/schema";
import { encrypt, signToken, tryDecrypt, verifyToken } from "@/lib/crypto";
import { getSettings } from "@/lib/settings";
import { CHALLENGE_COOKIE } from "./constants";
import { generateTotpSecret, otpauthUri } from "./totp";

/** Short-lived signed cookie carrying "password OK, now do 2FA" between login steps. */
export type Challenge = { aid: string; stage: "totp" | "enroll" };
const secure = process.env.NODE_ENV === "production";

export async function setChallenge(c: Challenge) {
  (await cookies()).set(CHALLENGE_COOKIE, signToken(c, 5 * 60, "admin-challenge"), {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: 5 * 60,
  });
}

export async function readChallenge(): Promise<Challenge | null> {
  return verifyToken<Challenge>((await cookies()).get(CHALLENGE_COOKIE)?.value, "admin-challenge");
}

/** First login without 2FA: produce (or reuse) a pending secret and its QR code. */
export async function getEnrollment(): Promise<{ qr: string; secret: string } | null> {
  const challenge = await readChallenge();
  if (!challenge || challenge.stage !== "enroll") return null;
  const db = await getDb();
  const [admin] = await db.select().from(admins).where(eq(admins.id, challenge.aid)).limit(1);
  if (!admin || admin.totpEnabledAt) return null;
  let secret = tryDecrypt(admin.totpSecretEnc);
  if (!secret) {
    secret = generateTotpSecret();
    await db.update(admins).set({ totpSecretEnc: encrypt(secret) }).where(eq(admins.id, admin.id));
  }
  const s = await getSettings();
  const qr = await QRCode.toDataURL(otpauthUri(secret, admin.email, `${s.brandName} Admin`), { margin: 1, width: 220, color: { dark: "#07070c", light: "#ffffff" } });
  return { qr, secret };
}

