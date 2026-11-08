import type { Metadata } from "next";
import { TrackOrder } from "@/components/store/track-order";
import { getVerifiedEmail } from "@/lib/otp";

export const metadata: Metadata = { title: "Track your order" };

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  const safeCode = typeof code === "string" && /^TP-[A-Z0-9]{8}$/i.test(code) ? code.toUpperCase() : "";
  return (
    <div className="relative min-h-[80vh] overflow-hidden">
      <div className="hairline-grid pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <div className="mx-auto max-w-xl px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
        <p className="eyebrow">Order status</p>
        <h1 className="mt-4 font-display text-[clamp(2rem,6vw,3.25rem)] font-semibold uppercase leading-[0.95] tracking-[-0.03em]">Track your order</h1>
        <p className="mt-4 text-muted">Enter your order code and confirm the email you paid with. No account needed.</p>
        <TrackOrder initialCode={safeCode} verifiedEmail={await getVerifiedEmail()} />
      </div>
    </div>
  );
}
