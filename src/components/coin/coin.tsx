"use client";

import { useId } from "react";

/**
 * Gold coin artwork (pure SVG, resolution independent).
 * <CoinFace> is the flat face; <Coin3D> stacks two faces and an edge so it
 * reads as a real coin with thickness when it flips.
 */
export function CoinFace({ className, back = false }: { className?: string; back?: boolean }) {
  const raw = useId().replace(/:/g, "");
  const id = (s: string) => `${s}-${raw}`;
  const reeds = Array.from({ length: 72 }, (_, i) => i * 5);
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <radialGradient id={id("body")} cx="34%" cy="28%" r="80%">
          <stop offset="0" stopColor="#fff6cf" />
          <stop offset=".22" stopColor="#ffd75a" />
          <stop offset=".55" stopColor="#f0a800" />
          <stop offset=".85" stopColor="#b36f00" />
          <stop offset="1" stopColor="#7a4a00" />
        </radialGradient>
        <linearGradient id={id("rim")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff1a8" />
          <stop offset=".3" stopColor="#d99400" />
          <stop offset=".55" stopColor="#ffe07a" />
          <stop offset=".8" stopColor="#9a5d00" />
          <stop offset="1" stopColor="#f5c84a" />
        </linearGradient>
        <linearGradient id={id("gem")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset=".5" stopColor="#e8a400" />
          <stop offset="1" stopColor="#8f5800" />
        </linearGradient>
        <linearGradient id={id("sheen")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={id("clip")}>
          <circle cx="50" cy="50" r="41" />
        </clipPath>
      </defs>

      {/* rim + reeded edge */}
      <circle cx="50" cy="50" r="49.5" fill={`url(#${id("rim")})`} />
      <g stroke="#7a4a00" strokeOpacity=".55" strokeWidth=".9">
        {reeds.map((deg) => (
          <line key={deg} x1="50" y1="1.5" x2="50" y2="6" transform={`rotate(${deg} 50 50)`} />
        ))}
      </g>
      <circle cx="50" cy="50" r="44" fill="#8a5300" />
      <circle cx="50" cy="50" r="43" fill={`url(#${id("rim")})`} />

      {/* face */}
      <circle cx="50" cy="50" r="41" fill={`url(#${id("body")})`} />
      <circle cx="50" cy="50" r="35.5" fill="none" stroke="#8f5800" strokeOpacity=".45" strokeWidth=".8" />
      <circle cx="50" cy="50" r="34.6" fill="none" stroke="#fff3c4" strokeOpacity=".45" strokeWidth=".5" />
      {Array.from({ length: 24 }, (_, i) => (
        <circle key={i} cx="50" cy="12.5" r=".9" fill="#8f5800" fillOpacity=".5" transform={`rotate(${i * 15} 50 50)`} />
      ))}

      {/* embossed gem (or star on the back) */}
      {back ? (
        <g transform="translate(50 50)">
          <path d="M0-18 5-6 18-5 8 3 11 16 0 9-11 16-8 3-18-5-5-6Z" fill="#7a4a00" fillOpacity=".35" transform="translate(1 1.4)" />
          <path d="M0-18 5-6 18-5 8 3 11 16 0 9-11 16-8 3-18-5-5-6Z" fill={`url(#${id("gem")})`} stroke="#fff3c4" strokeOpacity=".6" strokeWidth=".6" />
        </g>
      ) : (
        <g transform="translate(50 51)">
          <path d="M0-20 15-7 0 21-15-7Z" fill="#7a4a00" fillOpacity=".35" transform="translate(1 1.4)" />
          <path d="M0-20 15-7 0 21-15-7Z" fill={`url(#${id("gem")})`} />
          <path d="M-15-7h30L0-20Z" fill="#fff6cf" fillOpacity=".55" />
          <path d="M-7-7 0 21 7-7M-7-7 0-20 7-7" fill="none" stroke="#fff3c4" strokeOpacity=".7" strokeWidth=".7" />
          <path d="M-15-7 0 21 15-7" fill="none" stroke="#7a4a00" strokeOpacity=".5" strokeWidth=".6" />
        </g>
      )}

      {/* moving sheen */}
      <g clipPath={`url(#${id("clip")})`}>
        <rect x="-60" y="-10" width="40" height="120" fill={`url(#${id("sheen")})`} transform="rotate(25 50 50)" opacity=".7">
          <animate attributeName="x" values="-60;120;120" dur="4.5s" repeatCount="indefinite" />
        </rect>
      </g>
    </svg>
  );
}

/** Coin with real thickness for 3D rotation, rendered at `size` px (scale the parent to resize). */
export function Coin3D({ size = 200 }: { size?: number }) {
  const slices = 10;
  const depth = size * 0.07; // total edge thickness
  const step = depth / slices;
  return (
    <div className="relative [transform-style:preserve-3d]" style={{ width: size, height: size }}>
      {Array.from({ length: slices }, (_, i) => (
        <div
          key={i}
          className="absolute inset-[1%] rounded-full"
          style={{ transform: `translateZ(${(i - slices / 2) * step}px)`, background: i % 2 ? "#a86a00" : "#c98600" }}
        />
      ))}
      <div className="absolute inset-0 [backface-visibility:hidden]" style={{ transform: `translateZ(${depth / 2 + 0.3}px)` }}>
        <CoinFace className="size-full" />
      </div>
      <div className="absolute inset-0 [backface-visibility:hidden]" style={{ transform: `rotateY(180deg) translateZ(${depth / 2 + 0.3}px)` }}>
        <CoinFace className="size-full" back />
      </div>
    </div>
  );
}
