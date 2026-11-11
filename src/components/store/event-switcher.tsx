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

// A rounded tile whose four corners are scooped inward, like a ticket.
const notch = (r: number): React.CSSProperties => {
  const g = (at: string) => `radial-gradient(circle at ${at}, transparent ${r}px, #000 ${r + 0.5}px)`;
  const m = [g("top left"), g("top right"), g("bottom left"), g("bottom right")].join(", ");
  const pos = { maskImage: m, WebkitMaskImage: m, maskSize: "51% 51%", WebkitMaskSize: "51% 51%", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat" };
  return { ...pos, maskPosition: "top left, top right, bottom left, bottom right", WebkitMaskPosition: "top left, top right, bottom left, bottom right" };
};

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
              className={"relative h-[76px] w-[54px] transition-all duration-300 " + (k === i ? "" : "scale-90 brightness-75")}
            >
              {/* Ticket frame: outer line, a dark gap, then the picture, each with notched corners. */}
              <span className={"absolute inset-0 " + (k === i ? "bg-[linear-gradient(160deg,#fff6d8,#d9b56a_55%,#fff1c4)]" : "bg-white/55")} style={notch(13)} />
              <span className="absolute inset-[1.5px] bg-[#16161c]" style={notch(12)} />
              <span className="absolute inset-[3.5px] overflow-hidden bg-[#222]" style={notch(10.5)}>
                {x.imageUrl ? <Image src={x.imageUrl} alt="" fill sizes="54px" className="object-cover" /> : null}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
