"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const EASE = [0.16, 1, 0.3, 1] as const;

// Shards that fly outward as the hero scrolls away. [x%, y%, size, rotate, dx, dy]
const SHARDS: [number, number, number, number, number, number][] = [
  [18, 22, 34, -20, -260, -160],
  [78, 18, 22, 35, 240, -200],
  [86, 62, 40, 12, 300, 120],
  [12, 70, 26, -40, -280, 160],
  [55, 8, 18, 60, 60, -260],
  [40, 88, 30, -10, -80, 240],
];

export function Hero({ gameCount }: { gameCount: number }) {
  const root = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  // Mouse parallax on the crystal
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [10, -10]), { stiffness: 120, damping: 20 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-14, 14]), { stiffness: 120, damping: 20 });
  const gx = useSpring(useTransform(mx, [-0.5, 0.5], [-40, 40]), { stiffness: 60, damping: 20 });
  const gy = useSpring(useTransform(my, [-0.5, 0.5], [-30, 30]), { stiffness: 60, damping: 20 });

  useEffect(() => {
    if (reduce || !root.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 0.6 },
      });
      tl.to("[data-crystal]", { scale: 1.35, rotate: 18, yPercent: 18, opacity: 0.15, ease: "none" }, 0)
        .to("[data-hero-copy]", { yPercent: -30, opacity: 0, ease: "none" }, 0)
        .to("[data-glow]", { scale: 1.6, opacity: 0, ease: "none" }, 0);
      gsap.utils.toArray<HTMLElement>("[data-shard]").forEach((el) => {
        tl.to(el, { x: Number(el.dataset.dx), y: Number(el.dataset.dy), rotate: "+=120", opacity: 0, ease: "none" }, 0);
      });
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
              className="clip-corner group relative inline-flex h-13 items-center gap-3 overflow-hidden bg-accent px-7 text-[15px] font-semibold text-white"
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

        {/* Crystal */}
        <div className="relative mx-auto aspect-square w-full max-w-[520px] [perspective:1200px] lg:absolute lg:right-[-6%] lg:top-1/2 lg:z-0 lg:w-[min(52vw,760px)] lg:max-w-none lg:-translate-y-1/2">
          <motion.div
            data-crystal
            initial={{ opacity: 0, scale: 0.85, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 1.4, ease: EASE, delay: 0.2 }}
            style={{ rotateX: rx, rotateY: ry }}
            className="relative size-full"
          >
            <div className="animate-float size-full">
              <Image
                src="/images/hero-crystal.webp"
                alt=""
                fill
                priority
                sizes="(min-width: 1024px) 45vw, 90vw"
                className="object-contain mix-blend-screen [mask-image:radial-gradient(closest-side,#000_72%,transparent)]"
              />
            </div>
          </motion.div>
          {SHARDS.map(([x, y, size, rot, dx, dy], i) => (
            <motion.span
              key={i}
              data-shard
              data-dx={dx}
              data-dy={dy}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, ease: EASE, delay: 0.6 + i * 0.07 }}
              className="pointer-events-none absolute"
              style={{ left: `${x}%`, top: `${y}%`, width: size, height: size * 1.6, rotate: rot }}
              aria-hidden
            >
              <Shard />
            </motion.span>
          ))}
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

function Shard() {
  const id = `shard-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 20 32" className="size-full drop-shadow-[0_0_12px_color-mix(in_oklab,var(--brand-accent)_60%,transparent)]">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".9" />
          <stop offset=".5" stopColor="var(--brand-accent)" stopOpacity=".8" />
          <stop offset="1" stopColor="var(--brand-accent-2)" stopOpacity=".7" />
        </linearGradient>
      </defs>
      <path d="M10 0 20 10 10 32 0 10Z" fill={`url(#${id})`} />
      <path d="M0 10h20L10 0Z" fill="#fff" fillOpacity=".35" />
    </svg>
  );
}

export function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={"size-4 transition-transform duration-300 group-hover:translate-x-1 " + (className ?? "")} aria-hidden>
      <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
