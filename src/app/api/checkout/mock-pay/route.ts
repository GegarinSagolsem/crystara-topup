import { z } from "zod";
import { fail, json, readJson } from "@/lib/api";
import { randomToken } from "@/lib/crypto";
import { paymentsMode } from "@/lib/env";
import { mockSignature } from "@/lib/payments/mock";

const body = z.object({ providerOrderId: z.string().startsWith("mock_").max(64) });

/** Demo-only: simulates the gateway approving a payment. Disabled whenever real keys exist. */
export async function POST(req: Request) {
  if (paymentsMode() !== "mock") return fail("Not found", 404);
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid request");
  const paymentId = `pay_demo_${randomToken(9)}`;
  return json({ ok: true, paymentId, signature: mockSignature(parsed.data.providerOrderId, paymentId) });
}
