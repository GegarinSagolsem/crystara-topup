import { headers } from "next/headers";
import { fingerprint } from "./crypto";

/** Best-effort client IP (Vercel sets x-real-ip / x-forwarded-for). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "0.0.0.0";
}

export async function clientIpHash(): Promise<string> {
  return fingerprint(`ip:${await clientIp()}`);
}

export async function userAgentHash(): Promise<string> {
  const h = await headers();
  return fingerprint(`ua:${h.get("user-agent") ?? ""}`);
}

/**
 * CSRF defence for JSON route handlers: the Origin header must match the host.
 * (Server Actions already enforce this inside Next.js.)
 */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
