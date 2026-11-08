"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/** Lenis smooth scrolling, synced to GSAP ScrollTrigger. Disabled for reduced motion. */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, anchors: { offset: -80 } });
    lenis.on("scroll", ScrollTrigger.update);
    window.__lenis = lenis; // used by the scroll coin's drag-to-scroll
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const stop = () => lenis.stop();
    const start = () => lenis.start();
    window.addEventListener("scroll-lock", stop);
    window.addEventListener("scroll-unlock", start);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("scroll-lock", stop);
      window.removeEventListener("scroll-unlock", start);
      lenis.destroy();
      window.__lenis = undefined;
    };
  }, []);
  return null;
}

export const lockScroll = () => {
  window.dispatchEvent(new Event("scroll-lock"));
  document.documentElement.style.overflow = "hidden";
};
export const unlockScroll = () => {
  window.dispatchEvent(new Event("scroll-unlock"));
  document.documentElement.style.overflow = "";
};
