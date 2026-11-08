import { z } from "zod";
import { fail, json, readJson } from "@/lib/api";
import { setVerifiedEmail, verifyOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/ratelimit";
import { clientIpHash } from "@/lib/request";
import { emailSchema, otpCodeSchema } from "@/lib/validators";

const body = z.object({ email: emailSchema, purpose: z.enum(["checkout", "track"]), code: otpCodeSchema });

export async function POST(req: Request) {
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid request");

  const limit = await rateLimit(`otpv:ip:${await clientIpHash()}`, 30, 15 * 60);
  if (!limit.ok) return fail("Too many attempts. Try again later.", 429);

  const ok = await verifyOtp(parsed.data.email, parsed.data.purpose, parsed.data.code);
  if (!ok) return fail("That code is incorrect or has expired.", 400);
  await setVerifiedEmail(parsed.data.email);
  return json({ ok: true, email: parsed.data.email });
}
