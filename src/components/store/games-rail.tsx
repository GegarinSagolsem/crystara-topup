"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import clsx from "clsx";
import { formatINR } from "@/lib/money";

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
            <p className="eyebrow">The binder</p>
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
  const reduce = useReducedMotion();

  // Tilt and light follow the mouse. Touch screens get a slow automatic sheen from CSS.
  const onMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse" || reduce) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.classList.add("is-live");
    el.style.setProperty("--mx", (px * 100).toFixed(1));
    el.style.setProperty("--my", (py * 100).toFixed(1));
    el.style.setProperty("--ry", ((px - 0.5) * 16).toFixed(2) + "deg");
    el.style.setProperty("--rx", ((0.5 - py) * 14).toFixed(2) + "deg");
    el.style.setProperty("--shine", "1");
  };
  const onLeave = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const el = e.currentTarget;
    el.classList.remove("is-live");
    ["--rx", "--ry", "--shine"].forEach((p) => el.style.removeProperty(p));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: (index % 4) * 0.08 }}
      className={clsx(rail && "lg:w-[min(26vw,320px)] lg:shrink-0")}
    >
      <Link
        href={`/g/${game.slug}`}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        data-sfx-hover
        data-sfx="select"
        aria-label={`Top up ${game.name}`}
        className="holo-card grid gap-2 p-2 sm:gap-2.5 sm:p-2.5"
      >
        <span className="flex items-center justify-between gap-2 px-1.5 pt-0.5">
          <span className="font-dot text-[11px] tracking-[0.1em] text-[#9a9cab]">NO.{String(index + 1).padStart(2, "0")}</span>
          <span className="truncate rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-semibold sm:text-[10.5px]">{game.currencyName}</span>
        </span>
        <span className="relative block aspect-[3/3.7] overflow-hidden rounded-[13px] bg-[#222]">
          {game.coverUrl ? (
            <Image src={game.coverUrl} alt="" fill sizes="(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" className="object-cover" />
          ) : null}
          <span className="holo-light" aria-hidden />
        </span>
        <span className="flex items-end justify-between gap-2 px-1.5 pb-1">
          <span className="min-w-0 text-[14px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[17px]">{game.name.split(":")[0]}</span>
          <span className="shrink-0 text-right text-[10.5px] text-[#9a9cab]">
            {game.fromPaise != null ? (
              <>
                from
                <span className="font-dot block text-[17px] leading-none text-white sm:text-[20px]">{formatINR(game.fromPaise)}</span>
              </>
            ) : (
              "Soon"
            )}
          </span>
        </span>
      </Link>
    </motion.div>
  );
}
