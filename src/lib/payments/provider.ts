import "server-only";
import { paymentsMode } from "@/lib/env";
import { mockProvider } from "./mock";
import { razorpayProvider } from "./razorpay";

export type CreatedPayment = { providerOrderId: string };

export interface PaymentProvider {
  readonly name: "razorpay" | "mock";
  /** Public key for the browser checkout (Razorpay key_id). */
  readonly publicKey: string | null;
  createOrder(input: { amountPaise: number; receipt: string; notes: Record<string, string> }): Promise<CreatedPayment>;
  /** Verify the signature the browser hands back after payment. */
  verifyClientPayment(input: { providerOrderId: string; paymentId: string; signature: string }): boolean;
  /** Verify a webhook body against its signature header. */
  verifyWebhook(rawBody: string, signature: string | null): boolean;
}

export function getPaymentProvider(): PaymentProvider | null {
  switch (paymentsMode()) {
    case "razorpay":
      return razorpayProvider();
    case "mock":
      return mockProvider;
    default:
      return null;
  }
}
