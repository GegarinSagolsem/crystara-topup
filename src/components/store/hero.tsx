"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";

const EASE = [0.16, 1, 0.3, 1] as const;

export type HeroGame = { slug: string; name: string; coverUrl: string | null };

type Pose = [x: number, y: number, r: number];

// Card positions, as fractions of one card width. Each spread ends a shuffle.
const SPREADS: Pose[][] = [
  [[-0.56, 0.05, -16], [-0.19, -0.02, -5.5], [0.19, -0.02, 5.5], [0.56, 0.05, 16]], // fan
  [[0.38, -0.36, 22], [0.14, -0.13, 9], [-0.1, 0.1, -7], [-0.34, 0.34, -20]], // waterfall
  [[-0.4, -0.24, -24], [0.36, -0.3, 14], [-0.3, 0.3, 11], [0.34, 0.24, -13]], // pinwheel
];

/**
 * Holo Binder hero: headline on the left, and a deck of the store's real game
 * cards that gathers, riffles twice and springs out into a new spread on a loop.
 * Pauses on hover (so a card can be tapped), off-screen, in background tabs and
 * for reduced motion.
 */
export function Hero({ games }: { games: HeroGame[] }) {
  const deck = games.filter((g) => g.coverUrl).slice(0, 4);

  return (
    <section className="relative mx-auto grid max-w-7xl items-center gap-6 px-4 pb-10 pt-28 sm:px-6 sm:pt-36 lg:grid-cols-2 lg:pb-16">
      <div className="relative z-10 order-2 lg:order-1">
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} className="eyebrow">
          UPI · Instant · No sign-up
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.08 }}
          className="mt-4 font-display text-[clamp(3.25rem,9vw,7.75rem)] leading-[0.9]"
        >
          Top up.
          <span className="text-gradient block pb-[0.08em]">Instantly.</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.25 }}
          className="mt-5 max-w-[40ch] text-[16.5px] leading-relaxed text-muted"
        >
          Diamonds, UC and crystals for the games you play. Pay with any UPI app and get your receipt by email. No account needed.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.35 }}
          className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"
        >
          <Link href="#games" data-sfx="whoosh" className="holo-pill">
            Choose your game
            <span className="holo-orb">
              <Arrow className="!translate-x-0" />
            </span>
          </Link>
          <Link href="/track" data-sfx="click" className="border-b-2 border-line pb-0.5 text-[15px] font-semibold transition-colors hover:border-fg">
            Track an order
          </Link>
        </motion.div>
        <motion.dl
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.5 }}
          className="mt-10 flex gap-10"
        >
          {[
            [String(games.length).padStart(2, "0"), "Games live"],
            ["UPI", "Any UPI app"],
            ["0", "Sign-ups needed"],
          ].map(([v, l]) => (
            <div key={l}>
              <dt className="sr-only">{l}</dt>
              <dd className="font-dot text-3xl leading-none">{v}</dd>
              <dd className="mt-1.5 text-[12.5px] text-muted">{l}</dd>
            </div>
          ))}
        </motion.dl>
      </div>

      {deck.length ? <Deck games={deck} /> : null}
    </section>
  );
}

function Deck({ games }: { games: HeroGame[] }) {
  const box = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const cards = [...el.querySelectorAll<HTMLElement>("[data-card]")];
    const n = cards.length;
    const spreads = SPREADS.map((s) => s.slice(0, n));
    let order = cards.map((_, i) => i);
    let spread = 0;
    let timers: ReturnType<typeof setTimeout>[] = [];
    let on = false;
    let hover = false;
    let seen = true;

    const put = (slot: number, [x, y, r]: Pose, d: number, dl: number, e = "var(--spring)") => {
      const st = cards[order[slot]].style;
      st.setProperty("--x", String(x));
      st.setProperty("--y", String(y));
      st.setProperty("--r", String(r));
      st.setProperty("--d", `${d}s`);
      st.setProperty("--dl", `${dl}s`);
      st.setProperty("--e", e);
      st.zIndex = String(slot + 1);
    };
    const snap = "cubic-bezier(.5, 0, .2, 1)";
    const mid = (n - 1) / 2;
    const stack = (d: number) => order.forEach((_, i) => put(i, [(i - mid) * 0.014, (i - mid) * -0.014, (i - mid) * 1.4], d, i * 0.03, snap));
    const split = () => order.forEach((_, i) => put(i, [i < n / 2 ? -0.34 : 0.34, (i % 2) * -0.05, i < n / 2 ? -10 : 10], 0.22, 0, snap));
    const lay = () => spreads[spread].forEach((p, i) => put(i, p, 0.75, i * 0.07));
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    // Riffle: interleave the two halves of the deck.
    const riffle = () => {
      const a = order.slice(0, Math.ceil(n / 2));
      const b = order.slice(Math.ceil(n / 2));
      const next: number[] = [];
      for (let i = 0; i < a.length; i++) {
        if (b[i] !== undefined) next.push(b[i]);
        next.push(a[i]);
      }
      order = next;
    };
    const cycle = () => {
      stack(0.38);
      at(430, split);
      at(670, () => { riffle(); stack(0.22); });
      at(930, split);
      at(1170, () => { riffle(); stack(0.22); });
      at(1480, () => { spread = (spread + 1) % spreads.length; lay(); });
      at(1480 + 3400, () => { if (on) cycle(); });
    };
    const sync = () => {
      const want = !reduce && seen && !hover && !document.hidden && n > 1;
      if (want === on) return;
      on = want;
      timers.forEach(clearTimeout);
      timers = [];
      if (on) at(1600, cycle);
      else lay();
    };

    spreads[0].forEach((p, i) => put(i, p, 0, 0));
    const enter = () => { hover = true; sync(); };
    const leave = () => { hover = false; sync(); };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("focusin", enter);
    el.addEventListener("focusout", leave);
    document.addEventListener("visibilitychange", sync);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { threshold: 0.2 });
    io.observe(el);
    sync();

    return () => {
      timers.forEach(clearTimeout);
      io.disconnect();
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("focusin", enter);
      el.removeEventListener("focusout", leave);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [reduce, games.length]);

  return (
    <motion.div
      ref={box}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1, ease: EASE, delay: 0.1 }}
      className="relative order-1 mx-auto h-[300px] w-full max-w-[640px] [--w:132px] sm:h-[400px] sm:[--w:180px] lg:order-2 lg:h-[520px] lg:[--w:232px]"
      aria-label="Featured games"
    >
      {games.map((g, i) => (
        <Link
          key={g.slug}
          href={`/g/${g.slug}`}
          data-card
          data-sfx="select"
          aria-label={`Top up ${g.name}`}
          className="holo-card holo-deck-card"
          style={{ zIndex: i + 1 }}
        >
          <span className="relative block aspect-[3/3.8] overflow-hidden rounded-[13px] bg-[#222]">
            <Image src={g.coverUrl!} alt="" fill priority={i < 2} sizes="(min-width: 1024px) 232px, (min-width: 640px) 180px, 132px" className="object-cover" />
          </span>
        </Link>
      ))}
    </motion.div>
  );
}

export function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={"size-4 transition-transform duration-300 group-hover:translate-x-1 " + (className ?? "")} aria-hidden>
      <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
