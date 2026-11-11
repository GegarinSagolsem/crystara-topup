import type { Metadata } from "next";
import { TrackOrder } from "@/components/store/track-order";
import { getVerifiedEmail } from "@/lib/otp";

export const metadata: Metadata = { title: "Track your order" };

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ code?: string; paid?: string }> }) {
  const { code, paid } = await searchParams;
  const safeCode = typeof code === "string" && /^TP-[A-Z0-9]{8}$/i.test(code) ? code.toUpperCase() : "";
  return (
    <div className="relative min-h-[80vh] overflow-hidden">
      <div className="hairline-grid pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <div className="mx-auto max-w-xl px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
        {safeCode && paid === "1" ? (
          <div role="status" className="mb-10 flex items-start gap-4 rounded-2xl border border-success/40 bg-success/10 p-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-success text-ink" aria-hidden>
              <svg viewBox="0 0 16 16" className="size-5">
                <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <div>
              <p className="font-display text-lg font-semibold uppercase tracking-[-0.01em]">Payment received</p>
              <p className="mt-1 text-sm text-muted">
                Order <span className="font-mono text-fg">{safeCode}</span> is in the delivery queue. Your receipt is on its way by email — keep
                this page to check progress.
              </p>
            </div>
          </div>
        ) : null}
        <p className="eyebrow">Order status</p>
        <h1 className="mt-4 font-display text-[clamp(2rem,6vw,3.25rem)] font-semibold uppercase leading-[0.95] tracking-[-0.03em]">Track your order</h1>
        <p className="mt-4 text-muted">Enter your order code and confirm the email you paid with. No account needed.</p>
        <TrackOrder initialCode={safeCode} verifiedEmail={await getVerifiedEmail()} />
      </div>
    </div>
  );
}
