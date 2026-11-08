import "server-only";
import { hmac, randomToken, safeEqual } from "@/lib/crypto";
import type { PaymentProvider } from "./provider";

/**
 * Demo-only provider: lets buyers walk through checkout without a gateway.
 * Active only when Razorpay keys are absent AND (DEMO_MODE=true or local dev).
 */
export const mockSignature = (providerOrderId: string, paymentId: string) =>
  hmac(`mockpay:${providerOrderId}|${paymentId}`);

export const mockProvider: PaymentProvider = {
  name: "mock",
  publicKey: null,
  async createOrder() {
    return { providerOrderId: `mock_${randomToken(12)}` };
  },
  verifyClientPayment({ providerOrderId, paymentId, signature }) {
    return safeEqual(mockSignature(providerOrderId, paymentId), signature);
  },
  verifyWebhook() {
    return false;
  },
};
