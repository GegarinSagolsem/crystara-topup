"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";

export type SwitcherEvent = {
  id: string;
  title: string;
  summary: string | null;
  imageUrl: string | null;
  left: string | null;
  game: string | null;
  href: string | null;
};

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Phone layout for live events: one large card plus a column of pill thumbnails
 * on its right edge. Tapping a thumbnail swaps the card, so four events take the
 * space of one.
 */
export function EventSwitcher({ events }: { events: SwitcherEvent[] }) {
  const [i, setI] = useState(0);
  const e = events[i];
  const card = (
    <div className="relative aspect-square overflow-hidden rounded-[24px] bg-[#111116] text-white shadow-[0_24px_40px_-20px_rgba(12,12,16,.5)]">
      <AnimatePresence initial={false}>
        <motion.div
          key={e.id}
          className="absolute inset-0"
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          {e.imageUrl ? <Image src={e.imageUrl} alt="" fill sizes="100vw" className="object-cover" /> : null}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-x-4 top-4 flex flex-wrap items-center gap-2 pr-16">
        {e.left ? <span className="font-dot rounded-full bg-white px-3 py-1 text-[12px] tracking-[0.06em] text-black">{e.left}</span> : null}
        {e.game ? <span className="rounded-full bg-black/55 px-3 py-1 text-[11.5px] font-semibold backdrop-blur-sm">{e.game}</span> : null}
      </div>
      <div className="absolute inset-x-0 bottom-0 p-5 pr-20">
        <h3 className="text-[22px] font-extrabold leading-[1.05] tracking-[-0.03em]">{e.title}</h3>
        {e.summary ? <p className="mt-1.5 line-clamp-2 text-[13.5px] text-white/80">{e.summary}</p> : null}
      </div>
    </div>
  );

  return (
    <div className="relative mt-8">
      {e.href ? (
        <Link href={e.href} aria-label={`${e.title}: top up ${e.game ?? ""}`} className="block rounded-[24px]">
          {card}
        </Link>
      ) : (
        card
      )}
      {events.length > 1 ? (
        <div className="absolute right-3 top-1/2 flex -translate-y-1/2 flex-col gap-2.5" role="tablist" aria-label="Live events">
          {events.map((x, k) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={k === i}
              aria-label={x.title}
              data-sfx="select"
              onClick={() => setI(k)}
              className={
                "relative h-[68px] w-12 overflow-hidden rounded-full bg-[#222] transition-all duration-300 " +
                (k === i ? "ring-2 ring-white ring-offset-2 ring-offset-transparent" : "scale-90 ring-1 ring-white/60 brightness-75")
              }
            >
              {x.imageUrl ? <Image src={x.imageUrl} alt="" fill sizes="48px" className="object-cover" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
