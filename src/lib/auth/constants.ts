// Shared by proxy.ts (no DB access there) and the session module.
const secure = process.env.NODE_ENV === "production";

/** `__Host-` prefix forces Secure + Path=/ + no Domain in browsers. */
export const SESSION_COOKIE = secure ? "__Host-adm_sid" : "adm_sid";
export const CHALLENGE_COOKIE = secure ? "__Host-adm_ch" : "adm_ch";
/** Verified-customer-email token (set after OTP). */
export const VERIFIED_EMAIL_COOKIE = secure ? "__Host-vemail" : "vemail";

export const SESSION_ABSOLUTE_MS = 8 * 60 * 60 * 1000; // 8h
export const SESSION_IDLE_MS = 30 * 60 * 1000; // 30m

export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_MS = 15 * 60 * 1000;

/** Internal folder the secret admin path is rewritten to. Direct access 404s. */
export const ADMIN_INTERNAL_PREFIX = "/sys-console";
