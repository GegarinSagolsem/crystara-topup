import { z } from "zod";
import { fail, json, readJson } from "@/lib/api";
import { createCheckout } from "@/lib/orders";
import { getVerifiedEmail } from "@/lib/otp";
import { rateLimit } from "@/lib/ratelimit";
import { clientIpHash } from "@/lib/request";
import { getSettings } from "@/lib/settings";
import { slugSchema } from "@/lib/validators";

const body = z.object({
  gameSlug: slugSchema,
  packageId: z.uuid(),
  fields: z.record(z.string().max(40), z.string().max(64)),
});

export async function POST(req: Request) {
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid request");

  const settings = await getSettings();
  if (settings.maintenance) return fail("The store is under maintenance. Please check back soon.", 503);

  const email = await getVerifiedEmail();
  if (!email) return fail("Please verify your email first.", 401, { needsVerification: true });

  const ipHash = await clientIpHash();
  const limit = await rateLimit(`checkout:ip:${ipHash}`, 12, 10 * 60);
  if (!limit.ok) return fail("Too many checkout attempts. Please wait a few minutes.", 429);

  const result = await createCheckout({ ...parsed.data, email, ipHash });
  if (!result.ok) return fail(result.error, 400, { fieldErrors: result.fieldErrors });
  return json({ ...result, email });
}
