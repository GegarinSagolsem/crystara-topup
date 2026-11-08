"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const FAQ: [string, string][] = [
  ["How long does delivery take?", "Most orders are delivered within a few minutes of payment during working hours. You'll get an email the moment it's done, and you can check live status on the Track page anytime."],
  ["Do I need to create an account?", "No. Just enter your game ID and your email. We send a one-time code to confirm the email is yours — that's where your receipt and updates go."],
  ["I entered the wrong player ID — what now?", "Contact support right away with your order code. If the order hasn't been delivered yet we can correct it. Delivered top-ups can't be reversed by us, so please double-check the ID before paying."],
  ["Is paying here safe?", "Payments are processed by Razorpay, a RBI-licensed payment aggregator. Your UPI PIN is entered only inside your own UPI app — we never see it."],
  ["What if my payment fails or I'm charged twice?", "If money left your account but the order shows unpaid, it's automatically reconciled or refunded by the bank/Razorpay within 5–7 working days. Write to us with the UPI reference and we'll help."],
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="border-t border-line">
      {FAQ.map(([q, a], i) => {
        const isOpen = open === i;
        return (
          <div key={q} className="border-b border-line">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
              data-sfx="click"
              className="group flex w-full items-center justify-between gap-6 py-6 text-left"
            >
              <span className="text-base font-medium transition-colors group-hover:text-fg sm:text-lg">{q}</span>
              <span className="relative size-4 shrink-0 text-muted" aria-hidden>
                <span className="absolute left-0 top-1/2 h-px w-4 bg-current" />
                <motion.span className="absolute left-1/2 top-0 h-4 w-px bg-current" animate={{ scaleY: isOpen ? 0 : 1 }} transition={{ duration: 0.3 }} />
              </span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <p className="max-w-2xl pb-6 text-[15px] leading-relaxed text-muted">{a}</p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
