"use client";

/* eslint-disable @next/next/no-img-element */
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { inputCls } from "@/components/admin/ui";
import { cancelLogin, demoTotpCode, enrollStep, passwordStep, totpStep } from "./auth-actions";

type Stage = "password" | "totp" | "enroll";

export function LoginFlow({
  initialStage,
  enrollment,
  demo,
}: {
  initialStage: Stage;
  enrollment: { qr: string; secret: string } | null;
  demo: boolean;
}) {
  const router = useRouter();
  const [pwState, pwAction, pwPending] = useActionState(passwordStep, null);
  const [stage, setStage] = useState<Stage>(initialStage);

  useEffect(() => {
    if (!pwState?.ok) return;
    const next = pwState.data?.stage as Stage | undefined;
    if (next === "enroll") router.refresh(); // server renders the QR
    // eslint-disable-next-line react-hooks/set-state-in-effect -- advance after the action resolves
    if (next) setStage(next);
  }, [pwState, router]);

  return (
    <div className="mt-8 rounded-2xl border border-line bg-surface/80 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl">
      <AnimatePresence mode="wait" initial={false}>
        {stage === "password" ? (
          <motion.form key="pw" action={pwAction} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-4">
            <h1 className="text-base font-semibold">Sign in</h1>
            {demo ? (
              <div className="rounded-lg border border-warn/30 bg-warn/10 p-3 text-xs leading-relaxed text-warn">
                Demo login — <span className="font-mono">demo@crystara.demo</span> / <span className="font-mono">Demo-Store-2026!</span>
              </div>
            ) : null}
            <label className="block">
              <span className="mb-1.5 block text-xs text-muted">Email</span>
              <input name="email" type="email" autoComplete="username" required className={inputCls} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs text-muted">Password</span>
              <input name="password" type="password" autoComplete="current-password" required className={inputCls} />
            </label>
            {pwState && !pwState.ok ? <p role="alert" className="text-sm text-danger">{pwState.error}</p> : null}
            <button disabled={pwPending} className="h-10 w-full rounded-lg bg-fg text-sm font-semibold text-ink disabled:opacity-60">
              {pwPending ? "Checking…" : "Continue"}
            </button>
          </motion.form>
        ) : stage === "totp" ? (
          <CodeForm key="totp" title="2-step verification" hint="Enter the 6-digit code from your authenticator app." action={totpStep} demo={demo} />
        ) : (
          <motion.div key="enroll" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-base font-semibold">Set up 2-step verification</h1>
            <p className="mt-1 text-xs leading-relaxed text-muted">Required for every admin. Scan with Google Authenticator, Authy or 1Password, then enter the code.</p>
            {enrollment ? (
              <div className="mt-4 flex flex-col items-center gap-3">
                <img src={enrollment.qr} alt="Authenticator QR code" className="size-44 rounded-lg bg-white p-2" />
                <code className="break-all rounded bg-ink px-2 py-1 text-center text-[11px] text-muted">{enrollment.secret}</code>
              </div>
            ) : (
              <p className="mt-4 text-xs text-faint">Loading…</p>
            )}
            <CodeForm title="" hint="" action={enrollStep} demo={false} compact />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CodeForm({
  title,
  hint,
  action,
  demo,
  compact,
}: {
  title: string;
  hint: string;
  action: typeof totpStep;
  demo: boolean;
  compact?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const [code, setCode] = useState("");
  return (
    <motion.form action={formAction} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className={compact ? "mt-4 space-y-3" : "space-y-4"}>
      {title ? <h1 className="text-base font-semibold">{title}</h1> : null}
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
      <input
        name="code"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        placeholder="000000"
        className={inputCls + " h-12 text-center font-mono text-xl tracking-[0.5em]"}
        aria-label="6-digit code"
      />
      {demo ? (
        <button
          type="button"
          onClick={async () => {
            const c = await demoTotpCode();
            if (c) setCode(c);
          }}
          className="w-full rounded-lg border border-warn/30 bg-warn/10 py-2 text-xs text-warn"
        >
          Demo: fill the current code
        </button>
      ) : null}
      {state && !state.ok ? <p role="alert" className="text-sm text-danger">{state.error}</p> : null}
      <button disabled={pending || code.length !== 6} className="h-10 w-full rounded-lg bg-fg text-sm font-semibold text-ink disabled:opacity-50">
        {pending ? "Verifying…" : "Verify"}
      </button>
      <button type="button" onClick={() => cancelLogin()} className="w-full text-xs text-faint hover:text-muted">
        Use a different account
      </button>
    </motion.form>
  );
}
