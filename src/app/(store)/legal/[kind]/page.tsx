import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";
import type { SiteSettings } from "@/db/schema";

const PAGES = {
  terms: { title: "Terms of service", field: "termsText" },
  privacy: { title: "Privacy policy", field: "privacyText" },
  refunds: { title: "Refund & cancellation policy", field: "refundText" },
} as const satisfies Record<string, { title: string; field: keyof SiteSettings }>;

type Kind = keyof typeof PAGES;

export async function generateMetadata({ params }: { params: Promise<{ kind: string }> }): Promise<Metadata> {
  const { kind } = await params;
  return kind in PAGES ? { title: PAGES[kind as Kind].title } : {};
}

function defaults(kind: Kind, brand: string, email: string): string {
  const contact = email ? ` at ${email}` : "";
  switch (kind) {
    case "terms":
      return `${brand} sells digital top-ups (in-game currency and passes) for third-party games.

1. Orders. You are responsible for entering the correct game account details. Top-ups are delivered to the ID you provide.
2. Pricing. All prices are in Indian Rupees and include applicable charges. Prices may change without notice; the price shown at checkout is final.
3. Delivery. Orders are delivered manually by our team after payment is confirmed, usually within minutes during working hours and at most within 24 hours.
4. Trademarks. Game names and marks belong to their owners. ${brand} is an independent reseller and not affiliated with any publisher.
5. Misuse. We may cancel and refund orders we suspect are fraudulent.
6. Contact. Questions about these terms can be sent to us${contact}.`;
    case "privacy":
      return `We collect only what we need to deliver your order: your email address, the game account details you enter, and payment references from our payment partner Razorpay.

• We use your email to send verification codes, receipts and order updates. We do not send marketing without consent.
• We never see or store your UPI PIN, card or bank details — payments are handled entirely by Razorpay.
• IP addresses are stored only as one-way hashes for fraud prevention.
• Order records are kept as required for accounting and tax purposes.
• To request deletion of your data, contact us${contact}.`;
    case "refunds":
      return `• If payment succeeds but we cannot deliver your top-up, you will receive a full refund to the original payment method.
• Delivered top-ups cannot be cancelled or refunded, because digital currency cannot be returned once credited.
• If you entered an incorrect game ID, contact us immediately with your order code. If the order has not been delivered yet, we will correct it.
• If money was debited but your order shows as unpaid, it will be automatically reversed by your bank or Razorpay within 5–7 working days.
• Approved refunds are processed within 5–7 working days.
• For any refund request, contact us${contact} with your order code.`;
  }
}

export default async function LegalPage({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  if (!(kind in PAGES)) notFound();
  const page = PAGES[kind as Kind];
  const s = await getSettings();
  const body = (s[page.field] as string | null)?.trim() || defaults(kind as Kind, s.brandName, s.supportEmail ?? "");

  return (
    <article className="mx-auto max-w-2xl px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <p className="eyebrow">Legal</p>
      <h1 className="mt-4 font-display text-[clamp(1.75rem,5vw,2.75rem)] font-semibold uppercase leading-[1] tracking-[-0.02em]">{page.title}</h1>
      <p className="mt-3 text-xs text-faint">Last updated {s.updatedAt.toLocaleDateString("en-IN", { dateStyle: "long" })}</p>
      <div className="mt-10 whitespace-pre-line text-[15px] leading-relaxed text-muted">{body}</div>
    </article>
  );
}
