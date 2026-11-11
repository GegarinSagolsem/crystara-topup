"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const EASE = [0.16, 1, 0.3, 1] as const;

const CRYSTAL_SRC = "/images/hero-crystal-cut.webp";

/**
 * The crystal is cut into radial fragments (clip-path polygons over the same
 * image). At rest they line up into the whole crystal; on scroll they blow apart.
 * Seeded RNG so server and client render identical markup.
 */
type Piece = {
  /** Bounding box of the fragment, in % of the crystal box. Each piece is only this big, so the GPU layers stay small. */
  box: { left: string; top: string; width: string; height: string };
  /** The full image, positioned inside the piece so it lines up with the whole crystal. */
  img: { left: string; top: string; width: string; height: string };
  clip: string;
  /** Flight, in % of the piece's own size (xPercent/yPercent) and px (z). */
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  s: number;
};

function buildPieces(): Piece[] {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const cx = 50;
  const cy = 52;
  const SLICES = 8;
  const RINGS = [0, 14, 34, 100]; // radii in % of the box; last ring is off-canvas so the edge is covered
  const angles = Array.from({ length: SLICES }, (_, i) => ((i + (rnd() - 0.5) * 0.6) / SLICES) * Math.PI * 2);
  const ring = RINGS.map((r) => angles.map(() => (r === 0 || r === 100 ? r : r * (0.8 + rnd() * 0.4))));
  const pt = (ri: number, ai: number) => {
    const a = angles[ai % SLICES];
    const r = ring[ri][ai % SLICES];
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  };
  const f = (n: number) => n.toFixed(2);
  const pieces: Piece[] = [];
  for (let ri = 0; ri < RINGS.length - 1; ri++) {
    for (let ai = 0; ai < SLICES; ai++) {
      const poly = ri === 0 ? [pt(0, 0), pt(1, ai), pt(1, ai + 1)] : [pt(ri, ai), pt(ri, ai + 1), pt(ri + 1, ai + 1), pt(ri + 1, ai)];
      const mx = poly.reduce((s, p) => s + p[0], 0) / poly.length - cx;
      const my = poly.reduce((s, p) => s + p[1], 0) / poly.length - cy;
      const len = Math.hypot(mx, my) || 1;
      const dist = 70 + ri * 35 + rnd() * 50; // % of the crystal box
      const sign = () => (rnd() > 0.5 ? 1 : -1);
      // Bounding box, clamped to the image (outside it is transparent anyway).
      const xs = poly.map((p) => Math.min(100, Math.max(0, p[0])));
      const ys = poly.map((p) => Math.min(100, Math.max(0, p[1])));
      const bx = Math.min(...xs);
      const by = Math.min(...ys);
      const bw = Math.max(1, Math.max(...xs) - bx);
      const bh = Math.max(1, Math.max(...ys) - by);
      const pct = (n: number) => `${f(n)}%`;
      pieces.push({
        box: { left: pct(bx), top: pct(by), width: pct(bw), height: pct(bh) },
        img: { left: pct((-bx / bw) * 100), top: pct((-by / bh) * 100), width: pct((100 / bw) * 100), height: pct((100 / bh) * 100) },
        clip: `polygon(${poly.map(([x, y]) => `${f(((x - bx) / bw) * 100)}% ${f(((y - by) / bh) * 100)}%`).join(",")})`,
        x: +f(((mx / len) * dist * 100) / bw),
        y: +f((((my / len) * dist + 10 + rnd() * 20) * 100) / bh), // a little gravity
        z: +f(rnd() * 260 - 60),
        rx: +f(sign() * (40 + rnd() * 120)),
        ry: +f(sign() * (40 + rnd() * 120)),
        rz: +f(sign() * (30 + rnd() * 160)),
        s: +f(0.85 + rnd() * 0.4),
      });
    }
  }
  return pieces;
}

const PIECES = buildPieces();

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
        // Lenis already smooths the scroll; a long scrub on top of it reads as lag.
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 0.15 },
      });
      // Whole crystal is swapped for its fragments the instant scrolling starts.
      tl.set("[data-crystal-whole]", { autoAlpha: 0 }, 0.001)
        .set("[data-piece]", { autoAlpha: 1 }, 0.001)
        // Impact: a quick swell before it breaks.
        .to("[data-crystal]", { scale: 1.06, duration: 0.05, ease: "power2.out" }, 0)
        .fromTo("[data-flash]", { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.06, ease: "power2.out" }, 0.01)
        .to("[data-flash]", { opacity: 0, scale: 1.8, duration: 0.25, ease: "power1.out" }, 0.07)
        .to("[data-hero-copy]", { yPercent: -18, opacity: 0, duration: 0.8, ease: "none" }, 0.1)
        .to("[data-glow]", { opacity: 0, duration: 1, ease: "none" }, 0);
      // Phones: the crystal sits in a narrow column, so keep fragments on screen longer.
      const k = window.matchMedia("(max-width: 639px)").matches ? 0.6 : 1;
      gsap.utils.toArray<HTMLElement>("[data-piece]").forEach((el, i) => {
        const p = PIECES[i];
        gsap.set(el, { transformPerspective: 800, force3D: true });
        tl.to(
          el,
          {
            xPercent: p.x * k,
            yPercent: p.y * k,
            z: p.z * k,
            rotationX: p.rx,
            rotationY: p.ry,
            rotationZ: p.rz,
            scale: p.s,
            duration: 0.95,
            ease: "power3.out",
          },
          0.04,
        ).to(el, { autoAlpha: 0, duration: 0.3, ease: "none" }, 0.7);
      });
      gsap.utils.toArray<HTMLElement>("[data-shard]").forEach((el) => {
        tl.to(el, { x: Number(el.dataset.dx), y: Number(el.dataset.dy), rotate: "+=120", opacity: 0, duration: 1, ease: "power2.out" }, 0.04);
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
      className="noise relative isolate flex min-h-[100svh] items-center overflow-hidden pt-20 pb-12 sm:pt-28 sm:pb-16"
    >
      {/* Atmosphere */}
      <div className="hairline-grid pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <motion.div
        data-glow
        style={{ x: gx, y: gy }}
        className="pointer-events-none absolute right-[-10%] top-[10%] -z-10 size-[70vmax] opacity-60 md:right-[-5%]"
        aria-hidden
      >
        {/* Soft falloff comes from the gradient itself — no blur filter (blurs re-render every scroll frame). */}
        <div className="size-full" style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--brand-accent) 40%, transparent), color-mix(in oklab, var(--brand-accent) 12%, transparent) 45%, transparent)" }} />
      </motion.div>
      <div
        className="pointer-events-none absolute bottom-[-30%] left-[-20%] -z-10 size-[60vmax] opacity-40"
        style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--brand-accent-2) 28%, transparent), color-mix(in oklab, var(--brand-accent-2) 8%, transparent) 45%, transparent)" }}
        aria-hidden
      />

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-6 px-4 sm:gap-10 sm:px-6">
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

          <h1 className="mt-4 font-display text-[clamp(2.9rem,9.6vw,8.25rem)] sm:mt-6 lg:text-[clamp(4rem,7.2vw,7rem)] font-bold uppercase leading-[0.86] tracking-[-0.045em]">
            <HeroLine delay={0.15}>Top up.</HeroLine>
            <HeroLine delay={0.27} className="text-gradient">
              Instantly.
            </HeroLine>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: EASE, delay: 0.5 }}
            className="mt-5 max-w-md text-[15px] sm:mt-8 leading-relaxed text-muted sm:text-base"
          >
            Diamonds, UC and crystals for the games you play. Pay with any UPI app, get your receipt by email — no account,
            no waiting around.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: EASE, delay: 0.62 }}
            className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1 sm:mt-10"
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
            className="mt-8 grid max-w-md grid-cols-3 border-t border-line pt-5 sm:mt-14"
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

        {/* Crystal — on phones it sits above the headline so it's in the first screen */}
        <div className="relative order-first mx-auto -mb-4 -mt-4 aspect-square w-[min(78vw,340px)] [perspective:900px] sm:w-full sm:max-w-[460px] lg:absolute lg:right-[-6%] lg:top-1/2 lg:z-0 lg:order-none lg:m-0 lg:w-[min(52vw,760px)] lg:max-w-none lg:-translate-y-1/2">
          {/* Back-light so the glass reads bright against the dark page */}
          <div
            className="pointer-events-none absolute -inset-[5%]"
            style={{ background: "radial-gradient(closest-side, color-mix(in oklab, #a78bfa 42%, transparent), color-mix(in oklab, var(--brand-accent) 16%, transparent) 50%, transparent)" }}
            aria-hidden
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 1.4, ease: EASE, delay: 0.2 }}
            style={{ rotateX: rx, rotateY: ry }}
            className="relative size-full"
          >
            <div data-crystal className="relative size-full">
              <div className="animate-float relative size-full">
                <div data-crystal-whole className="absolute inset-0">
                  <Image src={CRYSTAL_SRC} alt="" fill priority unoptimized className="object-contain" />
                </div>
                {PIECES.map((p, i) => (
                  <div key={i} data-piece className="invisible absolute overflow-hidden" style={{ ...p.box, clipPath: p.clip }} aria-hidden>
                    <div
                      className="absolute bg-contain bg-center bg-no-repeat"
                      style={{ ...p.img, backgroundImage: `url(${CRYSTAL_SRC})` }}
                    />
                  </div>
                ))}
                <div
                  data-flash
                  className="pointer-events-none absolute inset-[18%] opacity-0"
                  style={{ background: "radial-gradient(closest-side, rgba(255,255,255,.9), color-mix(in oklab, var(--brand-accent) 55%, transparent) 40%, transparent 72%)" }}
                  aria-hidden
                />
              </div>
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
