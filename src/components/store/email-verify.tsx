"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useSfx } from "@/components/sfx/sfx";
import { postJson } from "@/lib/client";

type Stage = "enter" | "code" | "verified";

/**
 * Email + one-time-code verification. No password, no account:
 * proving the inbox is yours is enough to receive receipts and track orders.
 */
export function EmailVerify({
  purpose,
  verifiedEmail,
  onVerified,
}: {
  purpose: "checkout" | "track";
  verifiedEmail: string | null;
  onVerified: (email: string | null) => void;
}) {
  const [stage, setStage] = useState<Stage>(verifiedEmail ? "verified" : "enter");
  const [email, setEmail] = useState(verifiedEmail ?? "");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);
  const { play } = useSfx();

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function send() {
    setError(null);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      play("error");
      return;
    }
    setBusy(true);
    const res = await postJson<{ demoCode?: string }>("/api/otp/send", { email: email.trim(), purpose });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      if (typeof res.retryAfterSec === "number") setCooldown(res.retryAfterSec);
      play("error");
      return;
    }
    setDemoCode(res.demoCode ?? null);
    setStage("code");
    setCode("");
    setCooldown(45);
    play("open");
    setTimeout(() => codeRef.current?.focus(), 50);
  }

  async function verify(value: string) {
    if (value.length !== 6 || busy) return;
    setBusy(true);
    setError(null);
    const res = await postJson<{ email: string }>("/api/otp/verify", { email: email.trim(), purpose, code: value });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      setCode("");
      play("error");
      return;
    }
    setStage("verified");
    setEmail(res.email);
    play("success");
    onVerified(res.email);
  }

  const change = () => {
    setStage("enter");
    setCode("");
    setDemoCode(null);
    setError(null);
    onVerified(null);
  };

  return (
    <div>
      <AnimatePresence mode="wait" initial={false}>
        {stage === "enter" ? (
          <motion.div key="enter" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            <label htmlFor={`email-${purpose}`} className="mb-2 block text-sm text-muted">
              Email for your receipt
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id={`email-${purpose}`}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), send())}
                className="h-12 w-full rounded-xl border border-line bg-surface px-4 text-base sm:flex-1 sm:text-[15px] outline-none transition-colors placeholder:text-faint focus:border-accent"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `email-err-${purpose}` : undefined}
              />
              <button
                type="button"
                onClick={send}
                disabled={busy || cooldown > 0}
                data-sfx="click"
                className="h-12 rounded-xl border border-line-strong bg-surface-3 px-5 text-sm font-medium transition-colors hover:bg-line-strong disabled:opacity-50"
              >
                {busy ? "Sending…" : cooldown > 0 ? `Wait ${cooldown}s` : "Send code"}
              </button>
            </div>
          </motion.div>
        ) : stage === "code" ? (
          <motion.div key="code" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            <p className="text-sm text-muted">
              We sent a 6-digit code to <span className="text-fg">{email}</span>.{" "}
              <button type="button" onClick={change} className="text-accent-2 underline-offset-4 hover:underline">
                Change
              </button>
            </p>
            {demoCode ? (
              <p className="mt-3 rounded-lg border border-warn/30 bg-warn/10 px-3 py-2 text-xs text-warn">
                Demo mode — no email service connected. Your code is <span className="font-mono font-semibold">{demoCode}</span>
              </p>
            ) : null}
            <div className="relative mt-4">
              <input
                ref={codeRef}
                value={code}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setCode(v);
                  if (v.length === 6) void verify(v);
                }}
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-label="6-digit code"
                maxLength={6}
                className="absolute inset-0 z-10 w-full cursor-text opacity-0"
                disabled={busy}
              />
              <div className="grid grid-cols-6 gap-2" aria-hidden>
                {Array.from({ length: 6 }).map((_, i) => {
                  const active = i === Math.min(code.length, 5);
                  return (
                    <div
                      key={i}
                      className={
                        "flex h-14 items-center justify-center rounded-xl border bg-surface font-mono text-xl transition-colors " +
                        (active && !busy ? "border-accent" : "border-line")
                      }
                    >
                      {code[i] ?? (active && !busy ? <span className="h-5 w-px animate-pulse bg-fg" /> : "")}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-faint">
              <span>{busy ? "Checking…" : "Check spam if it hasn't arrived."}</span>
              <button type="button" onClick={send} disabled={cooldown > 0 || busy} className="text-muted hover:text-fg disabled:opacity-50">
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="verified"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="flex items-center justify-between gap-3 rounded-xl border border-success/30 bg-success/10 px-4 py-3"
          >
            <span className="flex min-w-0 items-center gap-3 text-sm">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-success text-ink">
                <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
                  <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="truncate">
                Verified · <span className="text-fg">{email}</span>
              </span>
            </span>
            <button type="button" onClick={change} className="shrink-0 text-xs text-muted hover:text-fg">
              Change
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      {error ? (
        <p id={`email-err-${purpose}`} role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
