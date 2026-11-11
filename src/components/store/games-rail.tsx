"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import clsx from "clsx";
import { formatINR } from "@/lib/money";
import { Arrow } from "./hero";

gsap.registerPlugin(ScrollTrigger);

export type RailGame = {
  slug: string;
  name: string;
  publisher: string | null;
  tagline: string | null;
  currencyName: string;
  coverUrl: string | null;
  accentColor: string | null;
  fromPaise: number | null;
};

/**
 * Desktop with many games: the section pins and the cards travel horizontally
 * as you scroll. With only a few games (or reduced motion / mobile) it is a
 * plain grid — pinning 4 cards just makes people scroll to see them.
 */
const RAIL_MIN_GAMES = 6;

export function GamesRail({ games }: { games: RailGame[] }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const rail = games.length >= RAIL_MIN_GAMES;

  useEffect(() => {
    if (!rail || reduce || !section.current || !track.current) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      const el = track.current!;
      const distance = () => Math.max(0, el.scrollWidth - window.innerWidth + 48);
      if (distance() < 80) return;
      const tween = gsap.to(el, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: section.current,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });
      gsap.to("[data-rail-progress]", {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { trigger: section.current, start: "top top", end: () => `+=${distance()}`, scrub: true },
      });
      return () => tween.kill();
    });
    return () => mm.revert();
  }, [rail, reduce, games.length]);

  return (
    // GSAP's pin wraps <section> in a "pin-spacer" div. Keeping that inside a
    // React-owned wrapper lets React unmount the page cleanly on navigation.
    <div>
    <section ref={section} id="games" className={clsx("relative overflow-hidden py-24", rail && "lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center lg:py-16")}>
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="eyebrow">01 — Catalogue</p>
            <h2 className="mt-4 font-display text-[clamp(2rem,5vw,3.75rem)] font-semibold uppercase leading-[0.95] tracking-[-0.03em]">
              Pick your game
            </h2>
          </div>
          <div className={clsx("hidden w-48", rail && "lg:block")} aria-hidden>
            <div className="h-px w-full bg-line">
              <div data-rail-progress className="h-px origin-left scale-x-0 bg-fg" />
            </div>
            <p className="eyebrow mt-3 text-right">Scroll to browse</p>
          </div>
        </div>
      </div>

      <div
        ref={track}
        className={clsx(
          "mx-auto mt-12 grid max-w-7xl grid-cols-2 gap-3 px-4 sm:gap-4 sm:px-6 md:grid-cols-3",
          rail
            ? "lg:mx-0 lg:flex lg:w-max lg:max-w-none lg:gap-6 lg:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:pr-24"
            : "lg:grid-cols-4 lg:gap-6",
        )}
      >
        {games.map((g, i) => (
          <GameCard key={g.slug} game={g} index={i} rail={rail} />
        ))}
        {games.length === 0 ? <p className="col-span-full text-muted">No games are live yet — check back soon.</p> : null}
      </div>
    </section>
    </div>
  );
}

function GameCard({ game, index, rail }: { game: RailGame; index: number; rail: boolean }) {
  const mx = useMotionValue(50);
  const my = useMotionValue(50);
  const rx = useSpring(0, { stiffness: 200, damping: 20 });
  const ry = useSpring(0, { stiffness: 200, damping: 20 });
  const glow = useMotionTemplate`radial-gradient(400px circle at ${mx}% ${my}%, color-mix(in oklab, ${game.accentColor ?? "var(--brand-accent)"} 35%, transparent), transparent 60%)`;

  const onMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    mx.set(px * 100);
    my.set(py * 100);
    ry.set((px - 0.5) * 10);
    rx.set((0.5 - py) * 10);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: (index % 4) * 0.08 }}
      className={clsx("[perspective:1000px]", rail && "lg:w-[min(26vw,380px)] lg:shrink-0")}
    >
      <motion.div style={{ rotateX: rx, rotateY: ry }} className="will-change-transform">
        <Link
          href={`/g/${game.slug}`}
          onPointerMove={onMove}
          onPointerLeave={onLeave}
          data-sfx-hover
          data-sfx="select"
          className="clip-corner group relative block aspect-[3/4] overflow-hidden bg-surface-2"
          style={{ ["--cut" as string]: "18px" }}
        >
          {game.coverUrl ? (
            <Image
              src={game.coverUrl}
              alt=""
              fill
              sizes="(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
              className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.08]"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
          <motion.div className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={{ background: glow }} />
          <div className="absolute inset-0 ring-1 ring-inset ring-white/10 transition-colors group-hover:ring-white/25" />

          <div className="absolute left-3 top-3 font-mono text-[10px] tracking-widest text-white/60 sm:left-4 sm:top-4">
            {String(index + 1).padStart(2, "0")}
          </div>
          <div className="absolute right-3 top-3 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[10px] text-white/80 sm:right-4 sm:top-4">
            {game.currencyName}
          </div>

          <div className="absolute inset-x-0 bottom-0 p-3 sm:p-5">
            {game.publisher ? <p className="eyebrow !text-white/50 hidden sm:block">{game.publisher}</p> : null}
            <h3 className="mt-1 font-display text-[15px] font-semibold uppercase leading-tight tracking-[-0.01em] text-white sm:mt-2 sm:text-xl">
              {game.name}
            </h3>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3 sm:mt-4">
              <span className="text-xs text-white/60 sm:text-sm">
                {game.fromPaise != null ? (
                  <>
                    from <span className="font-mono text-white">{formatINR(game.fromPaise)}</span>
                  </>
                ) : (
                  "Coming soon"
                )}
              </span>
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-white text-ink transition-transform duration-500 group-hover:rotate-[-45deg] sm:size-9">
                <Arrow className="!translate-x-0" />
              </span>
            </div>
          </div>
        </Link>
      </motion.div>
    </motion.div>
  );
}
