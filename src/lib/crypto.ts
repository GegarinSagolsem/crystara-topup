import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { encryptionKey, sessionSecret } from "./env";

export const sha256 = (input: string) => createHash("sha256").update(input).digest("hex");

export const hmac = (input: string, key = sessionSecret()) =>
  createHmac("sha256", key).update(input).digest("base64url");

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");

/** Uniform random numeric code, e.g. 6-digit OTP. */
export function randomDigits(length = 6): string {
  let out = "";
  for (let i = 0; i < length; i++) out += randomInt(0, 10).toString();
  return out;
}

/** Human-friendly order code without ambiguous chars (no 0/O/1/I). */
export function orderCode(): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let out = "";
  for (let i = 0; i < 8; i++) out += alphabet[randomInt(0, alphabet.length)];
  return `TP-${out}`;
}

/** Keyed hash for storing IPs / user agents without keeping the raw value. */
export const fingerprint = (value: string) => hmac(`fp:${value}`).slice(0, 32);

// ---------- AES-256-GCM for secrets at rest ----------

function aesKey(): Buffer {
  return Buffer.from(hkdfSync("sha256", encryptionKey(), "topup-salt", "aes-256-gcm/v1", 32));
}

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", aesKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${enc.toString("base64url")}`;
}

export function decrypt(payload: string): string {
  const [v, iv, tag, enc] = payload.split(".");
  if (v !== "v1" || !iv || !tag || !enc) throw new Error("Bad ciphertext");
  const decipher = createDecipheriv("aes-256-gcm", aesKey(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(enc, "base64url")), decipher.final()]).toString("utf8");
}

/** decrypt() that returns null instead of throwing (e.g. after an ENCRYPTION_KEY rotation). */
export function tryDecrypt(payload: string | null | undefined): string | null {
  if (!payload) return null;
  try {
    return decrypt(payload);
  } catch {
    return null;
  }
}

// ---------- Signed, expiring tokens (stateless) ----------

export function signToken<T extends object>(payload: T, ttlSeconds: number, purpose: string): string {
  const body = Buffer.from(
    JSON.stringify({ ...payload, p: purpose, exp: Math.floor(Date.now() / 1000) + ttlSeconds }),
  ).toString("base64url");
  return `${body}.${hmac(`${purpose}.${body}`)}`;
}

export function verifyToken<T extends object>(token: string | undefined | null, purpose: string): T | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  if (!safeEqual(sig, hmac(`${purpose}.${body}`))) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (data.p !== purpose || typeof data.exp !== "number" || data.exp < Date.now() / 1000) return null;
    return data as T;
  } catch {
    return null;
  }
}
