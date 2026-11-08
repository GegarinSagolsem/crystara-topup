import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { base32Decode, base32Encode, currentStep, generateTotpSecret, totpAt, verifyTotp } from "./auth/totp";
import { decrypt, encrypt, orderCode, randomDigits, signToken, tryDecrypt, verifyToken } from "./crypto";
import { discountPercent, formatINR } from "./money";
import { canAdminTransition, canTransition } from "./order-status";
import { razorpaySignature, razorpayWebhookSignature } from "./payments/razorpay";
import { safeUrl, validatePlayerFields } from "./validators";

describe("TOTP (RFC 6238)", () => {
  it("matches the RFC 6238 SHA-1 test vector", () => {
    // RFC secret "12345678901234567890", T=59s -> step 1 -> 94287082 (8 digits) -> last 6: 287082
    const secret = base32Encode(Buffer.from("12345678901234567890"));
    expect(totpAt(secret, 1)).toBe("287082");
    expect(totpAt(secret, Math.floor(1111111109 / 30))).toBe("081804");
  });

  it("base32 round-trips", () => {
    const buf = Buffer.from("any random bytes \x00\xff");
    expect(base32Decode(base32Encode(buf)).equals(buf)).toBe(true);
  });

  it("accepts ±1 step drift and blocks replay", () => {
    const secret = generateTotpSecret();
    const now = Date.now();
    const step = currentStep(now);
    expect(verifyTotp(secret, totpAt(secret, step), 0, now)).toBe(step);
    expect(verifyTotp(secret, totpAt(secret, step - 1), 0, now)).toBe(step - 1);
    expect(verifyTotp(secret, totpAt(secret, step - 3), 0, now)).toBeNull();
    // already used this step -> rejected
    expect(verifyTotp(secret, totpAt(secret, step), step, now)).toBeNull();
    expect(verifyTotp(secret, "abc123", 0, now)).toBeNull();
  });
});

describe("crypto", () => {
  it("encrypts with authentication", () => {
    const c = encrypt("JBSWY3DPEHPK3PXP");
    expect(c).not.toContain("JBSWY3DP");
    expect(decrypt(c)).toBe("JBSWY3DPEHPK3PXP");
    const tampered = c.slice(0, -2) + (c.endsWith("A") ? "BB" : "AA");
    expect(tryDecrypt(tampered)).toBeNull();
  });

  it("signed tokens reject tampering, wrong purpose and expiry", () => {
    const t = signToken({ email: "a@b.co" }, 60, "vemail");
    expect(verifyToken<{ email: string }>(t, "vemail")?.email).toBe("a@b.co");
    expect(verifyToken(t, "admin-challenge")).toBeNull();
    const [body, sig] = t.split(".");
    const forged = Buffer.from(JSON.stringify({ email: "evil@x.co", p: "vemail", exp: 9e9 })).toString("base64url");
    expect(verifyToken(`${forged}.${sig}`, "vemail")).toBeNull();
    expect(verifyToken(`${body}.x${sig.slice(1)}`, "vemail")).toBeNull();
    expect(verifyToken(signToken({ a: 1 }, -1, "vemail"), "vemail")).toBeNull();
  });

  it("generates well-formed codes", () => {
    expect(randomDigits(6)).toMatch(/^\d{6}$/);
    expect(orderCode()).toMatch(/^TP-[2-9A-HJ-NP-Z]{8}$/);
  });
});

describe("Razorpay signatures", () => {
  it("matches Razorpay's documented HMAC scheme", () => {
    const secret = "rzp_secret";
    const expected = createHmac("sha256", secret).update("order_123|pay_456").digest("hex");
    expect(razorpaySignature(secret, "order_123", "pay_456")).toBe(expected);
    const body = JSON.stringify({ event: "payment.captured" });
    expect(razorpayWebhookSignature("wh", body)).toBe(createHmac("sha256", "wh").update(body).digest("hex"));
  });
});

describe("order state machine", () => {
  it("only allows legal transitions", () => {
    expect(canTransition("pending_payment", "paid")).toBe(true);
    expect(canTransition("failed", "paid")).toBe(true);
    expect(canTransition("completed", "paid")).toBe(false);
    expect(canTransition("refunded", "completed")).toBe(false);
  });
  it("admins cannot mark unpaid orders as paid/delivered", () => {
    expect(canAdminTransition("pending_payment", "paid")).toBe(false);
    expect(canAdminTransition("pending_payment", "completed")).toBe(false);
    expect(canAdminTransition("paid", "completed")).toBe(true);
    expect(canAdminTransition("completed", "refunded")).toBe(true);
  });
});

describe("validation", () => {
  const fields = [
    { key: "player_id", label: "Player ID", pattern: "\\d{5,12}" },
    { key: "server", label: "Server", options: ["Asia", "Europe"] },
  ];

  it("validates game fields with anchored patterns", () => {
    expect(validatePlayerFields(fields, { player_id: "123456", server: "Asia" }).ok).toBe(true);
    const bad = validatePlayerFields(fields, { player_id: "123456; DROP", server: "Mars" });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.errors.player_id).toBeDefined();
      expect(bad.errors.server).toBeDefined();
    }
    expect(validatePlayerFields(fields, {}).ok).toBe(false);
  });

  it("blocks dangerous URLs", () => {
    expect(safeUrl.safeParse("javascript:alert(1)").success).toBe(false);
    expect(safeUrl.safeParse("data:text/html,x").success).toBe(false);
    expect(safeUrl.safeParse("//evil.com").success).toBe(false);
    expect(safeUrl.safeParse("http://insecure.com").success).toBe(false);
    expect(safeUrl.safeParse("https://ok.com/x.png").success).toBe(true);
    expect(safeUrl.safeParse("/g/free-fire").success).toBe(true);
  });

  it("formats money from paise", () => {
    expect(formatINR(24000)).toBe("₹240");
    expect(formatINR(19950)).toBe("₹199.50");
    expect(discountPercent(15900, 19900)).toBe(20);
    expect(discountPercent(15900, null)).toBe(0);
  });
});
