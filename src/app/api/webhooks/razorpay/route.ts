import { NextResponse } from "next/server";
import { paymentsMode } from "@/lib/env";
import { markOrderFailed, markOrderPaid } from "@/lib/orders";
import { razorpayProvider } from "@/lib/payments/razorpay";

type PaymentEntity = { id: string; order_id: string | null; amount: number; status: string; error_description?: string };
type WebhookBody = { event: string; payload?: { payment?: { entity: PaymentEntity } } };

/**
 * Razorpay webhook — the source of truth for payment state.
 * Configure in Razorpay Dashboard > Webhooks with events:
 *   payment.captured, order.paid, payment.failed
 */
export async function POST(req: Request) {
  if (paymentsMode() !== "razorpay") return new NextResponse(null, { status: 404 });
  const raw = await req.text();
  if (raw.length > 256_000) return new NextResponse(null, { status: 413 });

  if (!razorpayProvider().verifyWebhook(raw, req.headers.get("x-razorpay-signature"))) {
    return new NextResponse(null, { status: 401 });
  }

  let body: WebhookBody;
  try {
    body = JSON.parse(raw);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const payment = body.payload?.payment?.entity;

  if ((body.event === "payment.captured" || body.event === "order.paid") && payment?.order_id) {
    await markOrderPaid({
      providerOrderId: payment.order_id,
      paymentId: payment.id,
      actor: "webhook",
      amountPaise: payment.amount,
    });
  } else if (body.event === "payment.failed" && payment?.order_id) {
    await markOrderFailed(payment.order_id, payment.error_description ?? "Payment failed");
  }
  return NextResponse.json({ ok: true });
}
