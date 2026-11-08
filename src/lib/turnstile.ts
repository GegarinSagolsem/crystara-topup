import "server-only";
import { env } from "./env";
import { clientIp } from "./request";

/** Cloudflare Turnstile check — a no-op (always true) unless TURNSTILE_SECRET_KEY is set. */
export async function verifyTurnstile(token: string | undefined): Promise<boolean> {
  const secret = env().TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, remoteip: await clientIp() }),
      cache: "no-store",
    });
    const data = (await res.json()) as { success: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
