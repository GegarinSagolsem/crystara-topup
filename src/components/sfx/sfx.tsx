"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

/**
 * Tiny synthesized sound-effects engine (Web Audio, no audio files, no licensing).
 * On by default (browsers only allow audio after the first click/tap/key);
 * the visitor's choice is remembered per browser.
 *
 * Declarative use: add data-sfx="hover" | "select" | "click" | "whoosh" to any element.
 * Imperative use: const { play } = useSfx(); play("success").
 */

export type SfxName = "hover" | "click" | "select" | "success" | "error" | "whoosh" | "open" | "coin" | "dock";

type Ctx = { enabled: boolean; toggle: () => void; play: (name: SfxName) => void };
const SfxContext = createContext<Ctx>({ enabled: false, toggle: () => {}, play: () => {} });
export const useSfx = () => useContext(SfxContext);

const STORAGE_KEY = "sfx-enabled";

function readPref(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1"; // default OFF — opt in
  } catch {
    return false;
  }
}

class Engine {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  tone(freq: number, start: number, dur: number, type: OscillatorType, peak: number, glideTo?: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g).connect(this.master!);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  noise(start: number, dur: number, from: number, to: number, peak: number) {
    const ctx = this.ctx!;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter).connect(g).connect(this.master!);
    src.start(start);
  }

  /** Sounds only play once the context is running — never queue them while browsers block audio. */
  play(name: SfxName) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime + 0.005;
    switch (name) {
      case "hover":
        this.tone(2600, t, 0.035, "sine", 0.025);
        break;
      case "click":
        this.tone(1400, t, 0.05, "triangle", 0.06, 900);
        break;
      case "select":
        this.tone(988, t, 0.09, "sine", 0.08);
        this.tone(1480, t + 0.055, 0.14, "sine", 0.07);
        break;
      case "open":
        this.noise(t, 0.28, 600, 3200, 0.05);
        this.tone(660, t + 0.04, 0.18, "sine", 0.04, 990);
        break;
      case "whoosh":
        this.noise(t, 0.45, 300, 2400, 0.06);
        break;
      case "success":
        [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, t + i * 0.075, 0.32, "sine", 0.07));
        this.tone(2093 * 1.5, t + 0.3, 0.5, "triangle", 0.02);
        break;
      case "coin": {
        const p = 0.92 + Math.random() * 0.16;
        this.tone(2637 * p, t, 0.09, "sine", 0.035);
        this.tone(3951 * p, t + 0.012, 0.16, "sine", 0.025);
        this.tone(5274 * p, t + 0.02, 0.07, "triangle", 0.01);
        break;
      }
      case "dock":
        this.tone(1568, t, 0.12, "sine", 0.05);
        this.tone(2093, t + 0.06, 0.18, "sine", 0.045);
        this.tone(3136, t + 0.12, 0.3, "sine", 0.03);
        break;
      case "error":
        this.tone(320, t, 0.12, "square", 0.03, 220);
        this.tone(240, t + 0.11, 0.16, "square", 0.03, 160);
        break;
    }
  }
}

export function SfxProvider({ children }: { children: React.ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const engine = useRef<Engine | null>(null);
  const enabledRef = useRef(false);

  useEffect(() => {
    const pref = readPref();
    enabledRef.current = pref;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate the stored preference after mount
    setEnabled(pref);
  }, []);

  // Browsers require a user gesture before audio can start: unlock on the first one.
  useEffect(() => {
    const unlock = () => {
      if (!enabledRef.current) return;
      engine.current ??= new Engine();
      engine.current.ensure();
    };
    const opts = { capture: true, passive: true } as const;
    window.addEventListener("pointerdown", unlock, opts);
    window.addEventListener("keydown", unlock, opts);
    window.addEventListener("touchend", unlock, opts);
    return () => {
      window.removeEventListener("pointerdown", unlock, opts);
      window.removeEventListener("keydown", unlock, opts);
      window.removeEventListener("touchend", unlock, opts);
    };
  }, []);

  const play = useCallback((name: SfxName) => {
    if (!enabledRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches && name === "hover") return;
    engine.current?.play(name);
  }, []);

  const toggle = useCallback(() => {
    const next = !enabledRef.current;
    enabledRef.current = next;
    setEnabled(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      /* storage blocked — preference just won't persist */
    }
    if (next) {
      engine.current ??= new Engine();
      engine.current.ensure();
      setTimeout(() => engine.current?.play("select"), 30);
    }
  }, []);

  // Declarative data-sfx attributes via event delegation.
  useEffect(() => {
    const canHover = window.matchMedia("(hover: hover)").matches;
    let lastHover: Element | null = null;
    const onOver = (e: PointerEvent) => {
      if (!canHover || e.pointerType !== "mouse") return;
      const el = (e.target as Element | null)?.closest?.("[data-sfx-hover]");
      if (el && el !== lastHover) play("hover");
      lastHover = el ?? null;
    };
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("[data-sfx]");
      const name = el?.getAttribute("data-sfx") as SfxName | null;
      if (name) play(name);
    };
    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("click", onClick, { passive: true });
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("click", onClick);
    };
  }, [play]);

  const value = useMemo(() => ({ enabled, toggle, play }), [enabled, toggle, play]);
  return <SfxContext.Provider value={value}>{children}</SfxContext.Provider>;
}

export function SoundToggle({ className }: { className?: string }) {
  const { enabled, toggle } = useSfx();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? "Turn sound effects off" : "Turn sound effects on"}
      title={enabled ? "Sound on" : "Sound off"}
      className={
        "group inline-flex h-9 items-center gap-2 rounded-full border border-line px-3 text-xs text-muted transition-colors hover:border-line-strong hover:text-fg " +
        (className ?? "")
      }
    >
      <span className="flex h-3.5 items-end gap-[2px]" aria-hidden>
        {[0.55, 1, 0.7, 0.9].map((h, i) => (
          <span
            key={i}
            className="w-[2px] rounded-full bg-current transition-all duration-300"
            style={{
              height: enabled ? `${h * 100}%` : `${30 + i * 8}%`,
              animation: enabled ? `eq 0.${7 + i}s ease-in-out ${i * 0.1}s infinite alternate` : "none",
              color: enabled ? "var(--brand-accent-2)" : undefined,
            }}
          />
        ))}
      </span>
      <span className="hidden sm:inline">{enabled ? "SFX on" : "SFX off"}</span>
      <style>{`@keyframes eq{from{transform:scaleY(.35)}to{transform:scaleY(1)}} [aria-pressed] span span{transform-origin:bottom}`}</style>
    </button>
  );
}
