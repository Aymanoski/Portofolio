"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Text that resolves like a scan return: each character starts as noise from
 * the scanner's glyph set and locks to its letter in reading order. Server
 * HTML carries the plain text; with JS the noise is swapped in before paint.
 * Every character keeps its final width, so lines never reflow.
 */

const NOISE = "░▒▓█▚▞▖▗▘▝0123456789#+=/\\<>";

function rand(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Props = {
  text: string;
  start?: "mount" | "view";
  delay?: number;
  stagger?: number;
  className?: string;
  /** keep each word on one line (default); off lets long tokens like emails break */
  nowrap?: boolean;
};

export default function Decipher({ text, start = "view", delay = 0, stagger = 22, className, nowrap = true }: Props) {
  const chars = useMemo(() => Array.from(text), [text]);
  const [shown, setShown] = useState<string[]>(chars);
  const [done, setDone] = useState<boolean[]>(() => chars.map(() => true));
  const ref = useRef<HTMLSpanElement>(null);

  useIso(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = rand(text.length * 7919);
    setShown(chars.map((c) => (c === " " ? " " : NOISE[Math.floor(r() * NOISE.length)])));
    setDone(chars.map((c) => c === " "));

    let raf = 0;
    let t0 = 0;
    let cancelled = false;
    const at = chars.map((_, i) => delay + i * stagger + Math.random() * stagger * 3);
    const last = Math.max(...at);
    let lastSwap = 0;

    const run = (now: number) => {
      if (cancelled) return;
      if (!t0) t0 = now;
      const t = now - t0;
      const swap = now - lastSwap > 55;
      if (swap) lastSwap = now;
      setShown((prev) =>
        chars.map((ch, i) => {
          if (ch === " " || t >= at[i]) return ch;
          return swap ? NOISE[Math.floor(Math.random() * NOISE.length)] : prev[i];
        }),
      );
      setDone(chars.map((ch, i) => ch === " " || t >= at[i]));
      if (t < last + 16) raf = requestAnimationFrame(run);
    };

    if (start === "mount") {
      raf = requestAnimationFrame(run);
      return () => {
        cancelled = true;
        cancelAnimationFrame(raf);
      };
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          raf = requestAnimationFrame(run);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [text]);

  const words: { ch: string; i: number }[][] = [];
  let cur: { ch: string; i: number }[] = [];
  chars.forEach((ch, i) => {
    if (ch === " ") {
      if (cur.length) words.push(cur);
      cur = [];
    } else cur.push({ ch, i });
  });
  if (cur.length) words.push(cur);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, wi) => (
          <span key={wi}>
            <span className={nowrap ? "inline-block whitespace-nowrap" : undefined}>
              {w.map(({ ch, i }) => (
                <span key={i} className="relative inline-block">
                  <span style={{ visibility: done[i] ? "visible" : "hidden" }}>{ch}</span>
                  {!done[i] && (
                    <span className="absolute inset-0 flex items-center justify-center font-mono text-[0.8em] text-laser-deep">
                      {shown[i]}
                    </span>
                  )}
                </span>
              ))}
            </span>
            {wi < words.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </span>
  );
}
