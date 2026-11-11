"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import clsx from "clsx";
import type { GameField } from "@/db/schema";
import { lockScroll, unlockScroll } from "@/components/motion/smooth-scroll";
import { useSfx } from "@/components/sfx/sfx";
import { loadRazorpay, postJson } from "@/lib/client";
import { discountPercent, formatINR } from "@/lib/money";
import { EmailVerify } from "./email-verify";

type Pack = {
  id: string;
  name: string;
  quantity: number;
  bonus: number;
  pricePaise: number;
  comparePaise: number | null;
  badge: string | null;
};

type CheckoutOk = {
  code: string;
  provider: "razorpay" | "mock";
  providerOrderId: string;
  keyId: string | null;
  amountPaise: number;
  description: string;
  email: string;
};

const EASE = [0.16, 1, 0.3, 1] as const;

export function TopupForm({
  brandName,
  game,
  packs,
  verifiedEmail,
  paymentsMode,
}: {
  brandName: string;
  game: { slug: string; name: string; currencyName: string; fields: GameField[]; instructions: string | null };
  packs: Pack[];
  verifiedEmail: string | null;
  paymentsMode: "razorpay" | "mock" | "disabled";
}) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(game.fields.map((f) => [f.key, ""])));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [packId, setPackId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(verifiedEmail);
  const [showHelp, setShowHelp] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mockOrder, setMockOrder] = useState<CheckoutOk | null>(null);
  const [success, setSuccess] = useState<{ code: string; email: string } | null>(null);
  const { play } = useSfx();

  const pack = useMemo(() => packs.find((p) => p.id === packId) ?? null, [packs, packId]);

  function validateLocal(): boolean {
    const errs: Record<string, string> = {};
    for (const f of game.fields) {
      const v = (values[f.key] ?? "").trim();
      if (!v) errs[f.key] = `${f.label} is required.`;
      else if (f.pattern) {
        try {
          if (!new RegExp(`^(?:${f.pattern})$`).test(v)) errs[f.key] = f.placeholder ? `${f.label} doesn't look right (${f.placeholder}).` : `${f.label} doesn't look right — please double-check it.`;
        } catch {
          /* ignore bad admin regex */
        }
      }
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  const ready = Boolean(pack && email && game.fields.every((f) => (values[f.key] ?? "").trim()));

  async function pay() {
    setError(null);
    if (!validateLocal()) {
      play("error");
      document.getElementById("step-account")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!pack) {
      setError("Choose a pack first.");
      play("error");
      return;
    }
    if (!email) {
      setError("Verify your email to continue.");
      play("error");
      document.getElementById("step-email")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setPaying(true);
    const res = await postJson<CheckoutOk>("/api/checkout", { gameSlug: game.slug, packageId: pack.id, fields: values });
    if (!res.ok) {
      setPaying(false);
      setError(res.error);
      if (res.fieldErrors && typeof res.fieldErrors === "object") setFieldErrors(res.fieldErrors as Record<string, string>);
      if (res.needsVerification) setEmail(null);
      play("error");
      return;
    }

    if (res.provider === "mock") {
      setMockOrder(res);
      lockScroll();
      play("open");
      return;
    }

    try {
      const Razorpay = await loadRazorpay();
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--brand-accent").trim() || "#f5b301";
      const rzp = new Razorpay({
        key: res.keyId,
        order_id: res.providerOrderId,
        amount: res.amountPaise,
        currency: "INR",
        name: brandName,
        description: res.description,
        prefill: { email: res.email },
        notes: { order_code: res.code },
        theme: { color: accent, backdrop_color: "#0a0907dd" },
        retry: { enabled: true, max_count: 3 },
        modal: {
          confirm_close: true,
          ondismiss: () => {
            setPaying(false);
            setError("Payment cancelled. Your order is saved — you can try again.");
          },
        },
        handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          await confirm(res, r.razorpay_order_id, r.razorpay_payment_id, r.razorpay_signature);
        },
      });
      rzp.on("payment.failed", () => {
        play("error");
      });
      rzp.open();
    } catch (e) {
      setPaying(false);
      setError((e as Error).message);
      play("error");
    }
  }

  async function confirm(order: CheckoutOk, providerOrderId: string, paymentId: string, signature: string) {
    const v = await postJson<{ code: string }>("/api/checkout/verify", { providerOrderId, paymentId, signature });
    setPaying(false);
    if (!v.ok) {
      // The webhook will still reconcile it; point the customer to tracking.
      setError(`We're confirming your payment. Track order ${order.code} in a minute — you'll also get an email.`);
      return;
    }
    play("success");
    lockScroll();
    setSuccess({ code: v.code, email: order.email });
    // While the confirmation is open, point the address bar at the order page so a
    // refresh, back-swipe or shared link still shows the confirmation.
    try {
      window.history.replaceState(window.history.state, "", `/track?code=${encodeURIComponent(v.code)}&paid=1`);
    } catch {
      /* ignore */
    }
  }

  async function mockApprove() {
    if (!mockOrder) return;
    const r = await postJson<{ paymentId: string; signature: string }>("/api/checkout/mock-pay", { providerOrderId: mockOrder.providerOrderId });
    if (!r.ok) {
      setError(r.error);
      setMockOrder(null);
      setPaying(false);
      unlockScroll();
      return;
    }
    const order = mockOrder;
    setMockOrder(null);
    await confirm(order, order.providerOrderId, r.paymentId, r.signature);
  }

  return (
    <div className="space-y-6">
      {paymentsMode === "disabled" ? (
        <div className="rounded-xl border border-warn/30 bg-warn/10 p-4 text-sm text-warn">Checkout is temporarily unavailable. Please check back soon.</div>
      ) : null}

      {/* Step 1 */}
      <Step n={1} title="Your game account" id="step-account">
        <div className={clsx("grid gap-4", game.fields.length > 1 && "sm:grid-cols-2")}>
          {game.fields.map((f) => (
            <div key={f.key}>
              <label htmlFor={`f-${f.key}`} className="mb-2 block text-sm text-muted">
                {f.label}
              </label>
              {f.options?.length ? (
                <select
                  id={`f-${f.key}`}
                  value={values[f.key] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                  className="h-12 w-full appearance-none rounded-xl border border-line bg-surface bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22><path d=%22M4 6l4 4 4-4%22 fill=%22none%22 stroke=%22%239494b0%22 stroke-width=%221.5%22/></svg>')] bg-[length:16px] bg-[right_14px_center] bg-no-repeat px-4 text-base outline-none focus:border-accent sm:text-[15px]"
                >
                  <option value="" disabled>
                    Select {f.label.toLowerCase()}
                  </option>
                  {f.options.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={`f-${f.key}`}
                  value={values[f.key] ?? ""}
                  onChange={(e) => {
                    setValues((v) => ({ ...v, [f.key]: e.target.value }));
                    if (fieldErrors[f.key]) setFieldErrors(({ [f.key]: _drop, ...rest }) => (void _drop, rest));
                  }}
                  placeholder={f.placeholder}
                  inputMode={f.pattern?.startsWith("\\d") ? "numeric" : "text"}
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={Boolean(fieldErrors[f.key])}
                  className={clsx(
                    "h-12 w-full rounded-xl border bg-surface px-4 font-mono text-base outline-none sm:text-[15px] transition-colors placeholder:font-sans placeholder:text-faint focus:border-accent",
                    fieldErrors[f.key] ? "border-danger" : "border-line",
                  )}
                />
              )}
              {fieldErrors[f.key] ? <p className="mt-1.5 text-xs text-danger">{fieldErrors[f.key]}</p> : null}
            </div>
          ))}
        </div>
        {game.instructions ? (
          <div className="mt-4">
            <button type="button" onClick={() => setShowHelp((s) => !s)} className="text-xs text-muted underline-offset-4 hover:text-fg hover:underline" aria-expanded={showHelp}>
              {showHelp ? "Hide help" : "Where do I find my ID?"}
            </button>
            <AnimatePresence initial={false}>
              {showHelp ? (
                <motion.p
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden text-sm leading-relaxed text-muted"
                >
                  <span className="mt-2 block rounded-lg border border-line bg-surface p-3">{game.instructions}</span>
                </motion.p>
              ) : null}
            </AnimatePresence>
          </div>
        ) : null}
      </Step>

      {/* Step 2 */}
      <Step n={2} title={`Choose ${game.currencyName.toLowerCase()} pack`} id="step-pack">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3" role="radiogroup" aria-label="Packs">
          {packs.map((p) => (
            <PackCard key={p.id} pack={p} currency={game.currencyName} selected={p.id === packId} onSelect={() => setPackId(p.id)} />
          ))}
        </div>
        {packs.length === 0 ? <p className="text-sm text-muted">No packs available right now.</p> : null}
      </Step>

      {/* Step 3 */}
      <Step n={3} title="Receipt email" id="step-email">
        <EmailVerify purpose="checkout" verifiedEmail={verifiedEmail} onVerified={setEmail} />
      </Step>

      {/* Summary + pay */}
      <div className={clsx(pack && "sticky bottom-3 z-30", "lg:static")}>
        <div className="clip-corner border border-line-strong bg-surface-2 p-4 shadow-2xl shadow-black/60 sm:p-5" style={{ ["--cut" as string]: "14px" }}>
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="eyebrow">Total</p>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.p
                  key={pack?.id ?? "none"}
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -12, opacity: 0 }}
                  transition={{ duration: 0.3, ease: EASE }}
                  className="mt-1 font-mono text-2xl font-medium tabular-nums sm:text-3xl"
                >
                  {pack ? formatINR(pack.pricePaise) : "₹0"}
                </motion.p>
              </AnimatePresence>
              <p className="mt-0.5 truncate text-xs text-muted">{pack ? `${pack.name} · ${game.name}` : "Select a pack"}</p>
            </div>
            <button
              type="button"
              onClick={pay}
              disabled={paying || paymentsMode === "disabled"}
              data-sfx="click"
              className={clsx(
                "clip-corner group relative inline-flex h-13 shrink-0 items-center gap-2 overflow-hidden px-6 text-[15px] font-semibold transition-all sm:px-8",
                ready ? "bg-accent text-ink" : "bg-surface-3 text-muted",
                "disabled:cursor-not-allowed disabled:opacity-60",
              )}
              style={{ ["--cut" as string]: "10px" }}
            >
              {ready && !paying ? (
                <span className="absolute inset-0 -translate-x-full animate-[shine_2.8s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-white/25 to-transparent" aria-hidden />
              ) : null}
              {paying ? <Spinner /> : <UpiGlyph />}
              {paying ? "Processing…" : "Pay with UPI"}
            </button>
          </div>
          {error ? (
            <p role="alert" className="mt-3 border-t border-line pt-3 text-sm text-danger">
              {error}
            </p>
          ) : null}
          <p className="mt-3 text-[11px] text-faint">
            By paying you confirm the game details are correct. Delivered top-ups can&apos;t be reversed.{" "}
            <Link href="/legal/refunds" className="underline underline-offset-2 hover:text-muted">
              Refund policy
            </Link>
          </p>
        </div>
      </div>

      <style>{`@keyframes shine{0%{transform:translateX(-100%)}60%,100%{transform:translateX(100%)}}`}</style>

      <AnimatePresence>
        {mockOrder ? (
          <MockPaySheet
            key="mock"
            order={mockOrder}
            onApprove={mockApprove}
            onCancel={() => {
              setMockOrder(null);
              setPaying(false);
              unlockScroll();
              setError("Payment cancelled. Your order is saved — you can try again.");
            }}
          />
        ) : null}
        {success ? (
          <SuccessDialog
            key="ok"
            code={success.code}
            email={success.email}
            onClose={() => {
              setSuccess(null);
              try {
                window.history.replaceState(window.history.state, "", `/g/${game.slug}`);
              } catch {
                /* ignore */
              }
              setPackId(null);
              unlockScroll();
            }}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function Step({ n, title, id, children }: { n: number; title: string; id: string; children: React.ReactNode }) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7, ease: EASE, delay: n * 0.05 }}
      className="scroll-mt-28 rounded-2xl border border-line bg-surface/85 p-5 sm:p-6"
    >
      <header className="mb-5 flex items-center gap-3">
        <span className="grid size-7 place-items-center rounded-full border border-line-strong font-mono text-xs text-muted">{n}</span>
        <h2 className="font-display text-sm font-semibold uppercase tracking-[0.02em]">{title}</h2>
      </header>
      {children}
    </motion.section>
  );
}

function PackCard({ pack, currency, selected, onSelect }: { pack: Pack; currency: string; selected: boolean; onSelect: () => void }) {
  const off = discountPercent(pack.pricePaise, pack.comparePaise);
  return (
    <motion.button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      whileTap={{ scale: 0.97 }}
      data-sfx="select"
      data-sfx-hover
      className={clsx(
        "clip-corner group relative flex flex-col items-start overflow-hidden border p-4 text-left transition-colors duration-300",
        selected ? "border-accent bg-accent/12" : "border-line bg-surface hover:border-line-strong hover:bg-surface-2",
      )}
      style={{ ["--cut" as string]: "10px" }}
    >
      {selected ? (
        <motion.span
          layoutId="pack-glow"
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(120% 80% at 50% 0%, color-mix(in oklab, var(--brand-accent) 30%, transparent), transparent 70%)" }}
          transition={{ duration: 0.4, ease: EASE }}
        />
      ) : null}
      <div className="relative flex w-full items-start justify-between gap-2">
        <span className="flex items-center gap-1.5">
          <GemIcon active={selected} />
          <span className="font-mono text-lg font-medium tabular-nums leading-none">{(pack.quantity + pack.bonus).toLocaleString("en-IN")}</span>
        </span>
        <span
          className={clsx(
            "grid size-5 place-items-center rounded-full border transition-colors",
            selected ? "border-accent bg-accent text-ink" : "border-line-strong text-transparent",
          )}
          aria-hidden
        >
          <svg viewBox="0 0 16 16" className="size-3">
            <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
      <p className="relative mt-2 line-clamp-2 text-xs text-muted">{pack.name}</p>
      {pack.bonus > 0 ? (
        <p className="relative mt-1 text-[11px] text-accent-2">
          {pack.quantity.toLocaleString("en-IN")} + {pack.bonus.toLocaleString("en-IN")} bonus
        </p>
      ) : (
        <p className="relative mt-1 text-[11px] text-faint">{currency}</p>
      )}
      <div className="relative mt-4 flex w-full items-baseline gap-2 border-t border-line pt-3">
        <span className="font-mono text-[15px] font-medium tabular-nums">{formatINR(pack.pricePaise)}</span>
        {off > 0 ? <span className="font-mono text-[11px] text-faint line-through">{formatINR(pack.comparePaise!)}</span> : null}
      </div>
      {pack.badge ? (
        <span className="relative mt-2 inline-flex rounded-full bg-fg px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink">{pack.badge}</span>
      ) : off > 0 ? (
        <span className="relative mt-2 inline-flex rounded-full border border-success/40 px-2 py-0.5 text-[10px] font-medium text-success">{off}% off</span>
      ) : null}
    </motion.button>
  );
}

function GemIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 20 32" className={clsx("h-4 w-2.5 transition-colors", active ? "text-accent-2" : "text-accent")} aria-hidden>
      <path d="M10 0 20 10 10 32 0 10Z" fill="currentColor" />
      <path d="M0 10h20L10 0Z" fill="#fff" fillOpacity=".35" />
    </svg>
  );
}

function UpiGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path d="M8 3 4 21h3.2L11.2 3Z" fill="currentColor" opacity=".55" />
      <path d="M14 3l-4 18h3.2L17.2 3Z" fill="currentColor" />
      <path d="M17.2 3 20 12l-4.6 9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function Spinner() {
  return <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />;
}

function Overlay({ children, onClose, label }: { children: React.ReactNode; onClose?: () => void; label: string }) {
  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
      data-lenis-prevent
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        initial={{ y: 60, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="w-full max-w-md rounded-t-3xl border border-line-strong bg-surface-2 p-6 sm:rounded-3xl"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

function MockPaySheet({ order, onApprove, onCancel }: { order: CheckoutOk; onApprove: () => Promise<void>; onCancel: () => void }) {
  const [app, setApp] = useState("GPay");
  const [busy, setBusy] = useState(false);
  return (
    <Overlay onClose={busy ? undefined : onCancel} label="Demo payment">
      <div className="flex items-center justify-between">
        <p className="eyebrow">Demo payment</p>
        <span className="rounded-full border border-warn/40 px-2 py-0.5 text-[10px] text-warn">TEST MODE</span>
      </div>
      <p className="mt-4 font-mono text-4xl tabular-nums">{formatINR(order.amountPaise)}</p>
      <p className="mt-1 text-sm text-muted">{order.description}</p>
      <p className="mt-1 font-mono text-xs text-faint">Order {order.code}</p>

      <p className="mt-6 text-sm text-muted">Pay using</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {["GPay", "PhonePe", "Paytm"].map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => setApp(a)}
            data-sfx="select"
            className={clsx("h-12 rounded-xl border text-sm transition-colors", app === a ? "border-accent bg-accent/15" : "border-line bg-surface hover:border-line-strong")}
          >
            {a}
          </button>
        ))}
      </div>
      <p className="mt-4 rounded-lg bg-surface p-3 text-xs leading-relaxed text-faint">
        This is a simulated UPI sheet for the demo. With Razorpay keys configured, customers see the real Razorpay checkout with UPI QR, intent and collect.
      </p>
      <div className="mt-6 flex gap-2">
        <button type="button" onClick={onCancel} disabled={busy} className="h-12 flex-1 rounded-xl border border-line text-sm text-muted hover:text-fg">
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await onApprove();
          }}
          className="inline-flex h-12 flex-[2] items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-ink"
        >
          {busy ? <Spinner /> : null}
          {busy ? "Confirming…" : `Approve in ${app}`}
        </button>
      </div>
    </Overlay>
  );
}

function SuccessDialog({ code, email, onClose }: { code: string; email: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <Overlay onClose={onClose} label="Payment received">
      <div className="relative text-center">
        <Burst />
        <motion.div
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.1 }}
          className="relative mx-auto grid size-16 place-items-center rounded-full bg-success text-ink"
        >
          <svg viewBox="0 0 16 16" className="size-8" aria-hidden>
            <motion.path
              d="M3 8.5 6.5 12 13 4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.5, delay: 0.35 }}
            />
          </svg>
        </motion.div>
        <h2 className="mt-6 font-display text-2xl font-semibold uppercase tracking-[-0.01em]">Payment received</h2>
        <p className="mt-2 text-sm text-muted">
          Your order is in the delivery queue. A receipt is on its way to <span className="text-fg">{email}</span>.
        </p>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {
              /* clipboard blocked */
            }
          }}
          className="mx-auto mt-6 flex items-center gap-3 rounded-xl border border-line-strong bg-surface px-4 py-3"
        >
          <span className="eyebrow">Order</span>
          <span className="font-mono text-lg tracking-wider">{code}</span>
          <span className="text-xs text-muted">{copied ? "Copied" : "Copy"}</span>
        </button>
        <div className="mt-6 flex gap-2">
          <button type="button" onClick={onClose} className="h-12 flex-1 rounded-xl border border-line text-sm text-muted hover:text-fg">
            Done
          </button>
          <Link href={`/track?code=${code}`} className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-fg text-sm font-semibold text-ink">
            Track order
          </Link>
        </div>
      </div>
    </Overlay>
  );
}

function Burst() {
  return (
    <div className="pointer-events-none absolute left-1/2 top-8 -translate-x-1/2" aria-hidden>
      {Array.from({ length: 14 }).map((_, i) => {
        const angle = (i / 14) * Math.PI * 2;
        const dist = 90 + (i % 3) * 30;
        return (
          <motion.span
            key={i}
            className="absolute block h-3 w-2"
            initial={{ x: 0, y: 0, opacity: 1, scale: 0.4, rotate: 0 }}
            animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, opacity: 0, scale: 1, rotate: 180 }}
            transition={{ duration: 1.1, ease: EASE, delay: 0.15 }}
          >
            <svg viewBox="0 0 20 32" className="size-full" style={{ color: i % 2 ? "var(--brand-accent)" : "var(--brand-accent-2)" }}>
              <path d="M10 0 20 10 10 32 0 10Z" fill="currentColor" />
            </svg>
          </motion.span>
        );
      })}
    </div>
  );
}
