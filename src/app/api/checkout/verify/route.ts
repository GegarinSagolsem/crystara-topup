import { z } from "zod";
import { fail, json, readJson } from "@/lib/api";
import { markOrderPaid } from "@/lib/orders";
import { getPaymentProvider } from "@/lib/payments/provider";
import { rateLimit } from "@/lib/ratelimit";
import { clientIpHash } from "@/lib/request";

const body = z.object({
  providerOrderId: z.string().min(1).max(64),
  paymentId: z.string().min(1).max(64),
  signature: z.string().min(1).max(256),
});

/** Browser callback after payment. The webhook remains the source of truth. */
export async function POST(req: Request) {
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid request");

  const limit = await rateLimit(`pverify:ip:${await clientIpHash()}`, 30, 10 * 60);
  if (!limit.ok) return fail("Too many requests", 429);

  const provider = getPaymentProvider();
  if (!provider || !provider.verifyClientPayment(parsed.data)) return fail("Payment could not be verified.", 400);

  const order = await markOrderPaid({ ...parsed.data, actor: "customer" });
  if (!order) return fail("Order not found.", 404);
  return json({ ok: true, code: order.code, status: order.status });
}
