"use client";

import { motion, useAnimationFrame, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from "motion/react";
import { useRef } from "react";

/**
 * Two branded tapes crossing like garment straps: a white tape and a black tape,
 * each repeating the brand and game names and running in opposite directions.
 * Speed picks up with scroll velocity.
 */
export function Marquee({ items, brand }: { items: string[]; brand: string }) {
  const reduce = useReducedMotion();
  const base = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const boost = useTransform(velocity, [-1500, 0, 1500], [4, 0, 4], { clamp: false });
  const a = useTransform(base, (v) => `${wrap(-50, 0, v)}%`);
  const b = useTransform(base, (v) => `${wrap(-50, 0, -50 - v)}%`);
  const visible = useRef(true);

  useAnimationFrame((_, delta) => {
    if (reduce || !visible.current) return;
    base.set(base.get() - 1.6 * (delta / 1000) * (1 + Math.abs(boost.get())));
  });

  const words = items.flatMap((g) => [brand, g]);

  return (
    <motion.div
      className="relative h-[150px] overflow-hidden sm:h-[190px]"
      aria-hidden
      onViewportEnter={() => (visible.current = true)}
      onViewportLeave={() => (visible.current = false)}
    >
      <Tape x={b} words={words} tone="dark" className="top-[34%] -rotate-[9deg] sm:-rotate-[5deg]" />
      <Tape x={a} words={words} tone="light" className="top-[34%] rotate-[8deg] sm:rotate-[4deg]" />
    </motion.div>
  );
}

function Tape({ x, words, tone, className }: { x: ReturnType<typeof useTransform<number, string>>; words: string[]; tone: "light" | "dark"; className: string }) {
  const dark = tone === "dark";
  return (
    <div
      className={
        "absolute -left-[10%] w-[120%] origin-center shadow-[0_10px_24px_-12px_rgba(12,12,16,.45)] " +
        (dark ? "bg-[#111116] text-white " : "bg-white text-[#111116] ring-1 ring-[#d6d9e1] ") +
        className
      }
    >
      <motion.div className="flex w-max whitespace-nowrap py-2.5 sm:py-3" style={{ x }}>
        {[0, 1].map((k) => (
          <div key={k} className="flex">
            {[...words, ...words].map((t, i) => (
              <span key={`${k}-${i}`} className="flex items-center px-5 text-[15px] font-extrabold tracking-[-0.02em] sm:px-7 sm:text-[19px]">
                {t}
                <span className={"ml-10 size-1.5 rounded-full sm:ml-14 " + (dark ? "bg-white/40" : "bg-[#111116]/30")} />
              </span>
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

function wrap(min: number, max: number, v: number) {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
}
