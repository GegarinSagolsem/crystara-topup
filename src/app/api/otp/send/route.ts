import { z } from "zod";
import { fail, json, readJson } from "@/lib/api";
import { sendOtp } from "@/lib/otp";
import { clientIpHash } from "@/lib/request";
import { verifyTurnstile } from "@/lib/turnstile";
import { emailSchema } from "@/lib/validators";

const body = z.object({
  email: emailSchema,
  purpose: z.enum(["checkout", "track"]),
  turnstileToken: z.string().max(4096).optional(),
});

export async function POST(req: Request) {
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid request");

  if (!(await verifyTurnstile(parsed.data.turnstileToken))) return fail("Bot check failed. Please retry.", 403);

  const res = await sendOtp(parsed.data.email, parsed.data.purpose, await clientIpHash());
  if (!res.ok) return fail(res.error, 429, { retryAfterSec: res.retryAfterSec });
  return json({ ok: true, demoCode: res.demoCode });
}
