"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useSfx } from "@/components/sfx/sfx";
import { Coin3D } from "./coin";

/**
 * The scroll coin:
 *  - On the home page it starts big in the hero ([data-coin-anchor]) and, as
 *    you scroll, flips and flies into the right edge where it becomes the
 *    scrollbar thumb. On other pages it pops in on the first scroll.
 *  - On mouse devices the docked coin can be dragged to scroll.
 * Everything is driven by transforms in one rAF loop (no React re-renders).
 */

const BASE = 200; // px size Coin3D is rendered at; scaled per frame
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

declare global {
  interface Window {
    __lenis?: { scrollTo: (target: number, opts?: { immediate?: boolean }) => void };
  }
}

export function CoinScroll() {
  const coinRef = useRef<HTMLDivElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { play } = useSfx();
  const playRef = useRef(play);
  useEffect(() => {
    playRef.current = play;
  }, [play]);

  useEffect(() => {
    const coin = coinRef.current!;
    const spinner = spinRef.current!;
    const rail = railRef.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let raf = 0;
    let lastY = window.scrollY;
    let lastT = performance.now();
    let spin = 0;
    let wasDocked = false;
    let dragging = false;
    let anchor = document.querySelector<HTMLElement>("[data-coin-anchor]");

    const layout = () => {
      const vh = window.innerHeight;
      const vw = document.documentElement.clientWidth;
      const small = vw < 640;
      // Phones: keep the coin inside the 16px page gutter so it never covers content.
      const size = small ? 13 : 36;
      const top = small ? 80 : 92;
      const bottom = 20;
      const right = small ? 1.5 : 12;
      return { vh, vw, small, size, top, bottom, right, x: vw - right - size, range: vh - top - bottom - size };
    };

    // Layout reads are cached and refreshed only on resize — reading scrollHeight every
    // frame (right after GSAP writes styles) forces a synchronous layout per frame.
    let L = layout();
    let max = Math.max(1, document.documentElement.scrollHeight - L.vh);
    const placeRail = () => {
      rail.style.right = `${L.right + L.size / 2 - 1}px`;
      rail.style.top = `${L.top}px`;
      rail.style.bottom = `${L.bottom}px`;
    };
    placeRail();
    const measure = () => {
      L = layout();
      max = Math.max(1, document.documentElement.scrollHeight - L.vh);
      placeRail();
    };
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener("resize", measure);

    const frame = (now: number) => {
      const dt = Math.min(64, now - lastT);
      lastT = now;
      const y = window.scrollY;
      const progress = clamp(y / max);
      const railY = L.top + progress * L.range;

      let x = L.x;
      let top = railY;
      let size = L.size;
      let opacity = 1;
      let railOpacity = 1;
      let docked = true;

      if (anchor && anchor.isConnected) {
        const r = anchor.getBoundingClientRect();
        const fly = L.vh * 0.55;
        const t = ease(clamp(y / fly));
        x = lerp(r.left, L.x, t);
        top = lerp(r.top, railY, t);
        size = lerp(r.width, L.size, t);
        docked = t >= 0.999;
        railOpacity = clamp((y / fly - 0.6) / 0.4);
      } else {
        const t = clamp(y / 80);
        opacity = t;
        railOpacity = t;
        size = L.size * (0.3 + 0.7 * ease(t));
        x = L.x + (L.size - size) / 2;
        top = railY + (L.size - size) / 2;
      }

      const dy = y - lastY;
      if (!reduce) spin += dt * 0.05 + dy * 0.75;
      const s = size / BASE;
      const tx = x + size / 2 - BASE / 2;
      const ty = top + size / 2 - BASE / 2;
      coin.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${s})`;
      spinner.style.transform = `rotateX(10deg) rotateY(${spin}deg)`;
      coin.style.opacity = String(opacity);
      coin.style.pointerEvents = docked && finePointer && opacity > 0.9 ? "auto" : "none";
      rail.style.opacity = String(railOpacity);
      rail.style.setProperty("--p", String(progress));

      if (docked && !wasDocked && y > 10) playRef.current("dock");
      wasDocked = docked;

      lastY = y;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // Drag the docked coin to scroll (mouse / trackpad only).
    const scrollToClientY = (clientY: number) => {
      const L = layout();
      const p = clamp((clientY - L.top - L.size / 2) / L.range);
      const target = p * Math.max(0, document.documentElement.scrollHeight - L.vh);
      if (window.__lenis) window.__lenis.scrollTo(target, { immediate: true });
      else window.scrollTo(0, target);
    };
    const onDown = (e: PointerEvent) => {
      dragging = true;
      coin.setPointerCapture(e.pointerId);
      document.documentElement.style.userSelect = "none";
      playRef.current("click");
    };
    const onMove = (e: PointerEvent) => dragging && scrollToClientY(e.clientY);
    const onUp = () => {
      dragging = false;
      document.documentElement.style.userSelect = "";
    };
    coin.addEventListener("pointerdown", onDown);
    coin.addEventListener("pointermove", onMove);
    coin.addEventListener("pointerup", onUp);
    coin.addEventListener("pointercancel", onUp);

    // Re-find the hero anchor after client-side navigations render.
    const t = setTimeout(() => (anchor = document.querySelector<HTMLElement>("[data-coin-anchor]")), 50);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      ro.disconnect();
      window.removeEventListener("resize", measure);
      coin.removeEventListener("pointerdown", onDown);
      coin.removeEventListener("pointermove", onMove);
      coin.removeEventListener("pointerup", onUp);
      coin.removeEventListener("pointercancel", onUp);
    };
  }, [pathname]);

  return (
    <>
      <div ref={railRef} data-coin-rail aria-hidden className="coin-rail pointer-events-none fixed z-[46] w-[2px] opacity-0" />

      <div
        ref={coinRef}
        aria-hidden
        title="Drag to scroll"
        className="fixed left-0 top-0 z-[47] origin-center cursor-grab opacity-0 will-change-transform active:cursor-grabbing"
        style={{ width: BASE, height: BASE }}
      >
        {/* glow + shadow live outside the 3D context (filters/shadows would flatten it) */}
        <div className="absolute inset-[6%] rounded-full shadow-[0_24px_50px_rgba(0,0,0,.6),0_0_70px_rgba(245,179,1,.35)]" />
        <div className="size-full [perspective:900px]">
          <div ref={spinRef} className="size-full [transform-style:preserve-3d]">
            <Coin3D size={BASE} />
          </div>
        </div>
      </div>
    </>
  );
}
