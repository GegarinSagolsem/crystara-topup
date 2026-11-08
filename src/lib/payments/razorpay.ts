import "server-only";
import { createHmac } from "node:crypto";
import { env } from "@/lib/env";
import { safeEqual } from "@/lib/crypto";
import type { PaymentProvider } from "./provider";

const API = "https://api.razorpay.com/v1";

const hex = (key: string, data: string) => createHmac("sha256", key).update(data).digest("hex");

/** Pure helpers, exported for unit tests. */
export const razorpaySignature = (secret: string, orderId: string, paymentId: string) => hex(secret, `${orderId}|${paymentId}`);
export const razorpayWebhookSignature = (secret: string, rawBody: string) => hex(secret, rawBody);

export function razorpayProvider(): PaymentProvider {
  const { RAZORPAY_KEY_ID: keyId, RAZORPAY_KEY_SECRET: secret, RAZORPAY_WEBHOOK_SECRET: webhookSecret } = env();
  if (!keyId || !secret) throw new Error("Razorpay keys missing");
  const auth = "Basic " + Buffer.from(`${keyId}:${secret}`).toString("base64");

  return {
    name: "razorpay",
    publicKey: keyId,

    async createOrder({ amountPaise, receipt, notes }) {
      const res = await fetch(`${API}/orders`, {
        method: "POST",
        headers: { Authorization: auth, "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt, notes, payment_capture: 1 }),
        cache: "no-store",
      });
      if (!res.ok) {
        console.error("[razorpay] create order failed", res.status);
        throw new Error("Payment gateway error");
      }
      const data = (await res.json()) as { id: string; amount: number };
      if (data.amount !== amountPaise) throw new Error("Gateway amount mismatch");
      return { providerOrderId: data.id };
    },

    verifyClientPayment({ providerOrderId, paymentId, signature }) {
      return safeEqual(razorpaySignature(secret, providerOrderId, paymentId), signature);
    },

    verifyWebhook(rawBody, signature) {
      if (!webhookSecret || !signature) return false;
      return safeEqual(razorpayWebhookSignature(webhookSecret, rawBody), signature);
    },
  };
}
