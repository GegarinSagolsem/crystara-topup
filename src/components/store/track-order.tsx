"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import clsx from "clsx";
import { useSfx } from "@/components/sfx/sfx";
import { postJson } from "@/lib/client";
import { formatINR } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/order-status";
import type { OrderStatus } from "@/db/schema";
import { EmailVerify } from "./email-verify";

type TrackedOrder = {
  code: string;
  status: OrderStatus;
  gameName: string;
  packageName: string;
  amountPaise: number;
  playerFields: { label: string; value: string }[];
  createdAt: string;
  paidAt: string | null;
  completedAt: string | null;
  note: string | null;
};

const FLOW: OrderStatus[] = ["pending_payment", "paid", "processing", "completed"];

export function TrackOrder({ initialCode, verifiedEmail }: { initialCode: string; verifiedEmail: string | null }) {
  const [code, setCode] = useState(initialCode);
  const [email, setEmail] = useState<string | null>(verifiedEmail);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { play } = useSfx();

  const fetchOrder = (c: string) => postJson<{ order: TrackedOrder }>("/api/track", { code: c.trim() });

  function apply(res: Awaited<ReturnType<typeof fetchOrder>>) {
    setBusy(false);
    if (!res.ok) {
      setOrder(null);
      setError(res.error);
      if (res.needsVerification) setEmail(null);
      play("error");
      return;
    }
    setOrder(res.order);
    play("select");
  }

  function lookup(c = code) {
    setBusy(true);
    setError(null);
    void fetchOrder(c).then(apply);
  }

  // Returning visitor with a verified email + code in the URL: look it up straight away.
  useEffect(() => {
    if (verifiedEmail && /^TP-[A-Z0-9]{8}$/i.test(initialCode)) void fetchOrder(initialCode).then(apply);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onVerified = (e: string | null) => {
    setEmail(e);
    if (e && /^TP-[A-Z0-9]{8}$/i.test(code)) lookup(code);
  };

  return (
    <div className="mt-10 space-y-5">
      <div className="rounded-2xl border border-line bg-surface/70 p-5 backdrop-blur sm:p-6">
        <label htmlFor="order-code" className="mb-2 block text-sm text-muted">
          Order code
        </label>
        <input
          id="order-code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="TP-XXXXXXXX"
          spellCheck={false}
          autoComplete="off"
          className="h-12 w-full rounded-xl border border-line bg-surface px-4 font-mono text-base uppercase sm:text-[15px] tracking-wider outline-none placeholder:text-faint focus:border-accent"
        />
        <div className="mt-5">
          <EmailVerify purpose="track" verifiedEmail={verifiedEmail} onVerified={onVerified} />
        </div>
        <button
          type="button"
          onClick={() => lookup()}
          disabled={!email || busy || code.length < 11}
          data-sfx="click"
          className="clip-corner mt-5 inline-flex h-12 w-full items-center justify-center bg-fg text-sm font-semibold text-ink transition-opacity disabled:opacity-40"
          style={{ ["--cut" as string]: "10px" }}
        >
          {busy ? "Looking up…" : "Show status"}
        </button>
        {error ? (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        ) : null}
      </div>

      {order ? <OrderCard order={order} /> : null}
    </div>
  );
}

function OrderCard({ order }: { order: TrackedOrder }) {
  const terminalBad = ["failed", "refunded", "cancelled"].includes(order.status);
  const reached = FLOW.indexOf(order.status);
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="clip-corner border border-line-strong bg-surface-2 p-5 sm:p-6"
      style={{ ["--cut" as string]: "16px" }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-sm tracking-wider text-muted">{order.code}</p>
          <p className="mt-1 font-display text-lg font-semibold uppercase">{order.packageName}</p>
          <p className="text-sm text-muted">{order.gameName}</p>
        </div>
        <p className="font-mono text-lg tabular-nums">{formatINR(order.amountPaise)}</p>
      </div>

      {terminalBad ? (
        <p className="mt-6 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">{STATUS_LABEL[order.status]}</p>
      ) : (
        <ol className="mt-8 grid grid-cols-4 gap-2">
          {FLOW.map((s, i) => {
            const done = i <= reached;
            const current = i === reached;
            return (
              <li key={s} className="relative">
                <div className="h-1 overflow-hidden rounded-full bg-line">
                  <motion.div
                    className={clsx("h-full", s === "completed" && done ? "bg-success" : "bg-accent")}
                    initial={{ width: 0 }}
                    animate={{ width: done ? "100%" : "0%" }}
                    transition={{ duration: 0.6, delay: i * 0.15 }}
                  />
                </div>
                <p className={clsx("mt-2 text-[11px] leading-tight", current ? "text-fg" : done ? "text-muted" : "text-faint")}>
                  {STATUS_LABEL[s].replace(" — in queue", "")}
                </p>
              </li>
            );
          })}
        </ol>
      )}

      <dl className="mt-6 grid gap-2 border-t border-line pt-4 text-sm">
        {order.playerFields.map((f) => (
          <div key={f.label} className="flex justify-between gap-4">
            <dt className="text-muted">{f.label}</dt>
            <dd className="font-mono">{f.value}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Placed</dt>
          <dd>{new Date(order.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</dd>
        </div>
        {order.completedAt ? (
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Delivered</dt>
            <dd>{new Date(order.completedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</dd>
          </div>
        ) : null}
      </dl>
      {order.note ? <p className="mt-4 rounded-lg bg-surface p-3 text-sm text-muted">Note: {order.note}</p> : null}
    </motion.div>
  );
}
