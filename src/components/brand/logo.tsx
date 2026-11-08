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
    <span className={clsx("inline-flex items-center gap-2.5", className)}>
      <GemMark className="size-7" />
      <span className="font-display text-[15px] font-semibold tracking-[-0.01em] text-fg">{name}</span>
    </span>
  );
}

export function GemMark({ className }: { className?: string }) {
  // Unique per instance: duplicate gradient ids break when the first copy is display:none.
  const id = `gem-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".95" />
          <stop offset=".45" stopColor="var(--brand-accent)" />
          <stop offset="1" stopColor="var(--brand-accent-2)" />
        </linearGradient>
      </defs>
      <path d="M16 2 28 12 16 30 4 12Z" fill={`url(#${id})`} />
      <path d="M4 12h24L16 2Z" fill="#fff" fillOpacity=".3" />
      <path d="M10 12 16 30 22 12M10 12l6-10 6 10" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth=".8" />
    </svg>
  );
}
