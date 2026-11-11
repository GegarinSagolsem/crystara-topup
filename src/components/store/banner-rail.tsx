"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Arrow } from "./hero";

export type RailBanner = {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  ctaLabel: string | null;
  ctaHref: string | null;
};

const DURATION = 6500;
const EASE = [0.16, 1, 0.3, 1] as const;

export function BannerRail({ banners }: { banners: RailBanner[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const count = banners.length;

  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  useEffect(() => {
    if (count < 2 || paused || reduce) return;
    const t = setTimeout(() => go(index + 1), DURATION);
    return () => clearTimeout(t);
  }, [index, paused, count, go, reduce]);

  if (!count) return null;
  const b = banners[index];

  return (
    <section aria-roledescription="carousel" aria-label="Offers" className="mx-auto max-w-7xl px-4 sm:px-6">
      <div
        className="clip-corner relative aspect-[4/5] overflow-hidden bg-surface sm:aspect-[21/9]"
        style={{ ["--cut" as string]: "22px" }}
        onPointerEnter={() => setPaused(true)}
        onPointerLeave={() => setPaused(false)}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={b.id}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.08 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: EASE }}
            drag={count > 1 ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.12}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) go(index + 1);
              else if (info.offset.x > 60) go(index - 1);
            }}
          >
            <Image src={b.imageUrl} alt="" fill sizes="(min-width: 1280px) 1280px, 100vw" className="object-cover object-[70%_50%]" priority={index === 0} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent sm:bg-gradient-to-r sm:from-black/80 sm:via-black/35 sm:to-transparent" />
          </motion.div>
        </AnimatePresence>

        <div className="pointer-events-none relative flex h-full flex-col justify-end p-6 sm:max-w-[55%] sm:justify-center sm:p-12">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={b.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.6, ease: EASE }}
            >
              <p className="eyebrow !text-white/60">Offer {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</p>
              <h3 className="mt-3 font-display text-[clamp(1.5rem,3.4vw,2.75rem)] font-semibold uppercase leading-[0.98] tracking-[-0.02em] text-white">
                {b.title}
              </h3>
              {b.subtitle ? <p className="mt-3 max-w-sm text-sm text-white/70 sm:text-base">{b.subtitle}</p> : null}
              {b.ctaHref ? (
                <Link
                  href={b.ctaHref}
                  data-sfx="click"
                  className="group pointer-events-auto mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-medium text-black"
                >
                  {b.ctaLabel ?? "View"}
                  <Arrow />
                </Link>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>

        {count > 1 ? (
          <div className="absolute bottom-5 right-5 flex gap-1.5 sm:bottom-8 sm:right-8">
            {banners.map((x, i) => (
              <button
                key={x.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show offer ${i + 1}`}
                aria-current={i === index}
                className="relative h-1 w-8 overflow-hidden rounded-full bg-white/20 before:absolute before:-inset-x-1 before:-inset-y-5 before:content-[''] sm:w-12"
              >
                {i === index ? (
                  <motion.span
                    key={`${x.id}-${paused}`}
                    className="absolute inset-y-0 left-0 bg-white"
                    initial={{ width: paused || reduce ? "100%" : "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: paused || reduce ? 0 : DURATION / 1000, ease: "linear" }}
                  />
                ) : null}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
