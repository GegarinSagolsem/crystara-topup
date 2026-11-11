"use client";

/* eslint-disable @next/next/no-img-element */
import { useId } from "react";
import clsx from "clsx";

/** Brand mark: uploaded logo if set, otherwise the faceted-gem wordmark. */
export function Logo({ name, logoUrl, className }: { name: string; logoUrl?: string | null; className?: string }) {
  if (logoUrl) {
    return <img src={logoUrl} alt={name} className={clsx("h-8 w-auto", className)} />;
  }
  return (
    <span className={clsx("group inline-flex items-center gap-2", className)}>
      <GemMark className="size-6 transition-transform duration-700 group-hover:rotate-90" />
      <span className="text-[17px] font-extrabold tracking-[-0.03em] text-fg">{name}</span>
    </span>
  );
}

export function GemMark({ className }: { className?: string }) {
  // Foil tile: a rounded diamond in the Holo foil colours.
  // Unique per instance: duplicate gradient ids break when the first copy is display:none.
  const id = `gem-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff6fb1" />
          <stop offset=".3" stopColor="#ffd15c" />
          <stop offset=".55" stopColor="#6ff0a8" />
          <stop offset=".78" stopColor="#5fc4ff" />
          <stop offset="1" stopColor="#b184ff" />
        </linearGradient>
      </defs>
      <rect x="7" y="7" width="18" height="18" rx="5" transform="rotate(45 16 16)" fill={`url(#${id})`} />
      <rect x="7" y="7" width="18" height="9" rx="5" transform="rotate(45 16 16)" fill="#fff" fillOpacity=".22" />
    </svg>
  );
}
