"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const EASE = [0.16, 1, 0.3, 1] as const;

export function Hero({ gameCount }: { gameCount: number }) {
  const root = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  // Mouse parallax on the glow
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const gx = useSpring(useTransform(mx, [-0.5, 0.5], [-40, 40]), { stiffness: 60, damping: 20 });
  const gy = useSpring(useTransform(my, [-0.5, 0.5], [-30, 30]), { stiffness: 60, damping: 20 });

  useEffect(() => {
    if (reduce || !root.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 0.6 },
      });
      tl.to("[data-hero-copy]", { yPercent: -30, opacity: 0, ease: "none" }, 0)
        .to("[data-coin-stage]", { scale: 0.6, opacity: 0, ease: "none" }, 0)
        .to("[data-glow]", { scale: 1.6, opacity: 0, ease: "none" }, 0);
    }, root);
    return () => ctx.revert();
  }, [reduce]);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  return (
    <section
      ref={root}
      onPointerMove={onMove}
      className="noise relative isolate flex min-h-[100svh] items-center overflow-hidden pt-28 pb-16"
    >
      {/* Atmosphere */}
      <div className="hairline-grid pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <motion.div
        data-glow
        style={{ x: gx, y: gy }}
        className="pointer-events-none absolute right-[-10%] top-[10%] -z-10 size-[70vmax] rounded-full opacity-60 blur-3xl md:right-[-5%]"
        aria-hidden
      >
        <div className="size-full rounded-full" style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--brand-accent) 45%, transparent), transparent 70%)" }} />
      </motion.div>
      <div
        className="pointer-events-none absolute bottom-[-30%] left-[-20%] -z-10 size-[60vmax] rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--brand-accent-2) 30%, transparent), transparent 70%)" }}
        aria-hidden
      />

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-4 sm:px-6">
        {/* Copy */}
        <div data-hero-copy className="relative z-10">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
            className="eyebrow flex items-center gap-3"
          >
            <span className="h-px w-8 bg-line-strong" aria-hidden />
            UPI · Instant · No sign-up
          </motion.p>

          <h1 className="mt-6 font-display text-[clamp(3rem,9.6vw,8.25rem)] font-bold uppercase leading-[0.86] tracking-[-0.045em]">
            <HeroLine delay={0.15}>Top up.</HeroLine>
            <HeroLine delay={0.27} className="text-gradient">
              Instantly.
            </HeroLine>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: EASE, delay: 0.5 }}
            className="mt-8 max-w-md text-[15px] leading-relaxed text-muted sm:text-base"
          >
            Diamonds, UC and crystals for the games you play. Pay with any UPI app, get your receipt by email — no account,
            no waiting around.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: EASE, delay: 0.62 }}
            className="mt-10 flex flex-wrap items-center gap-3"
          >
            <Link
              href="#games"
              data-sfx="whoosh"
              className="clip-corner group relative inline-flex h-13 items-center gap-3 overflow-hidden bg-accent px-7 text-[15px] font-semibold text-ink"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" aria-hidden />
              Choose your game
              <Arrow />
            </Link>
            <Link
              href="/track"
              data-sfx="click"
              className="inline-flex h-13 items-center px-4 text-[15px] text-muted underline-offset-8 transition-colors hover:text-fg hover:underline"
            >
              Track an order
            </Link>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.85 }}
            className="mt-14 grid max-w-md grid-cols-3 border-t border-line pt-5"
          >
            {[
              [String(gameCount).padStart(2, "0"), "Games live"],
              ["UPI", "Any UPI app"],
              ["0", "Sign-ups needed"],
            ].map(([v, l]) => (
              <div key={l}>
                <dt className="sr-only">{l}</dt>
                <dd className="font-mono text-lg text-fg">{v}</dd>
                <dd className="mt-1 text-[11px] leading-snug text-faint">{l}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        {/* Coin stage: the fixed scroll-coin sits on [data-coin-anchor] until you scroll */}
        <div className="relative mx-auto aspect-square w-full max-w-[460px] lg:absolute lg:right-[-3%] lg:top-1/2 lg:z-0 lg:w-[min(38vw,580px)] lg:max-w-none lg:-translate-y-1/2">
          <motion.div
            data-coin-stage
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.4, ease: EASE, delay: 0.15 }}
            className="absolute inset-0"
            aria-hidden
          >
            {/* orbit rings */}
            <div className="absolute inset-0 rounded-full border border-accent/15" />
            <div className="absolute inset-[9%] animate-[spin_40s_linear_infinite] rounded-full border border-dashed border-accent/25" />
            <div className="absolute inset-[18%] rounded-full border border-accent/10" />
            <span className="absolute left-1/2 top-0 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow-[0_0_14px_var(--brand-accent)]" />
            <span className="absolute bottom-[9%] right-[9%] size-1.5 rounded-full bg-accent-2 shadow-[0_0_12px_var(--brand-accent-2)]" />
            <div className="absolute inset-[22%] rounded-full blur-3xl" style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--brand-accent) 55%, transparent), transparent)" }} />
            {/* floor reflection */}
            <div className="absolute inset-x-[24%] bottom-[2%] h-[8%] rounded-[50%] bg-accent/25 blur-2xl" />
          </motion.div>
          <div data-coin-anchor className="absolute inset-[24%]" />
        </div>
      </div>

      {/* Scroll cue */}
      <div className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 md:flex" aria-hidden>
        <span className="eyebrow">Scroll</span>
        <span className="relative h-10 w-px overflow-hidden bg-line">
          <motion.span
            className="absolute inset-x-0 top-0 h-1/2 bg-fg"
            animate={{ y: ["-100%", "200%"] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          />
        </span>
      </div>
    </section>
  );
}

function HeroLine({ children, delay, className }: { children: React.ReactNode; delay: number; className?: string }) {
  return (
    <span className="block overflow-hidden pb-[0.06em]">
      <motion.span
        className={"block " + (className ?? "")}
        initial={{ y: "110%", rotate: 4 }}
        animate={{ y: "0%", rotate: 0 }}
        transition={{ duration: 1.1, ease: EASE, delay }}
      >
        {children}
      </motion.span>
    </span>
  );
}

export function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={"size-4 transition-transform duration-300 group-hover:translate-x-1 " + (className ?? "")} aria-hidden>
      <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
