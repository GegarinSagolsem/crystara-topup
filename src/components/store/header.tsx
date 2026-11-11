"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import clsx from "clsx";
import { Logo } from "@/components/brand/logo";
import { SoundToggle } from "@/components/sfx/sfx";

export function Header({ brandName, logoUrl, announcement }: { brandName: string; logoUrl: string | null; announcement: string | null }) {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 24);
    setHidden(y > 400 && y > prev + 4);
    if (y < prev - 4) setHidden(false);
  });

  return (
    <motion.header
      initial={false}
      animate={{ y: hidden ? -88 : 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-x-0 top-0 z-50 px-4 pt-3 sm:px-6"
    >
      {announcement ? (
        <div
          className={clsx(
            "mx-auto max-w-7xl overflow-hidden text-center text-[11px] text-muted transition-all duration-500",
            scrolled ? "max-h-0 opacity-0" : "mb-2 max-h-10 opacity-100",
          )}
        >
          <span className="mr-2 inline-block size-1.5 -translate-y-px rounded-full bg-accent-2 align-middle" aria-hidden />
          {announcement}
        </div>
      ) : null}
      <div
        className={clsx(
          "mx-auto flex h-14 max-w-7xl items-center justify-between rounded-2xl border px-3 transition-[background-color,border-color] duration-500 sm:px-4",
          scrolled ? "border-line bg-ink/92 md:bg-ink/70 md:backdrop-blur-xl" : "border-transparent bg-transparent",
        )}
      >
        <Link href="/" className="rounded-lg" aria-label={`${brandName} home`} data-sfx="click">
          <Logo name={brandName} logoUrl={logoUrl} />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {[
            ["Games", "/#games"],
            ["Events", "/#events"],
            ["How it works", "/#how"],
            ["Track order", "/track"],
          ].map(([label, href]) => (
            <Link
              key={href}
              href={href}
              data-sfx-hover
              className="rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:text-fg"
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <SoundToggle />
          <Link
            href="/track"
            className="inline-flex h-9 items-center rounded-full border border-line px-3 text-xs text-muted transition-colors hover:text-fg md:hidden"
          >
            Track
          </Link>
          <Link
            href="/#games"
            data-sfx="click"
            className="clip-corner hidden h-9 items-center bg-fg px-4 text-sm font-medium whitespace-nowrap text-ink transition-opacity hover:opacity-90 min-[380px]:inline-flex"
            style={{ ["--cut" as string]: "8px" }}
          >
            Top up<span className="hidden sm:inline">&nbsp;now</span>
          </Link>
        </div>
      </div>
    </motion.header>
  );
}
