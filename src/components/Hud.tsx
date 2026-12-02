"use client";

import { useEffect, useRef } from "react";
import { subscribe } from "@/lib/scan";

/**
 * Scanner HUD: viewport crop marks plus live readouts from the point cloud.
 * Text is written straight to the DOM at ~10 fps so React never re-renders.
 */

function fmt(n: number) {
  const s = n >= 0 ? "+" : "−";
  return s + Math.abs(n).toFixed(3);
}

export default function Hud() {
  const pts = useRef<HTMLSpanElement>(null);
  const scan = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const xy = useRef<HTMLSpanElement>(null);
  const target = useRef<HTMLSpanElement>(null);

  useEffect(
    () =>
      subscribe((r) => {
        if (pts.current) pts.current.textContent = r.points.toLocaleString("en-US");
        if (scan.current) scan.current.textContent = `${Math.round(r.scan * 100)}%`.padStart(4, " ");
        if (bar.current) bar.current.style.transform = `scaleX(${r.scan})`;
        if (xy.current) xy.current.textContent = `x ${fmt(r.x)}  y ${fmt(r.y)}`;
        if (target.current && target.current.textContent !== r.target) target.current.textContent = r.target;
      }),
    [],
  );

  const mark = "absolute h-4 w-4 border-ink";
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-3 z-30 sm:inset-5">
      <span className={`${mark} left-0 top-0 border-l-[1.5px] border-t-[1.5px]`} />
      <span className={`${mark} right-0 top-0 border-r-[1.5px] border-t-[1.5px]`} />
      <span className={`${mark} bottom-0 left-0 border-b-[1.5px] border-l-[1.5px]`} />
      <span className={`${mark} bottom-0 right-0 border-b-[1.5px] border-r-[1.5px]`} />

      <div className="readout sheet absolute bottom-2 left-6 hidden items-center gap-5 px-3 py-1.5 text-ink-soft md:flex">
        <span>
          pts <span ref={pts} className="text-ink">0</span>
        </span>
        <span className="flex items-center gap-2">
          scan
          <span className="relative block h-[3px] w-16 bg-[rgba(21,23,26,0.12)]">
            <span ref={bar} className="absolute inset-0 origin-left bg-laser" style={{ transform: "scaleX(0)" }} />
          </span>
          <span ref={scan} className="w-9 whitespace-pre text-ink">
            0%
          </span>
        </span>
        <span ref={xy} className="hidden text-ink lg:inline">
          x +0.000 y +0.000
        </span>
      </div>

      <div className="readout sheet absolute bottom-2 right-6 flex items-center gap-2 px-3 py-1.5 text-ink-soft">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-laser" />
        <span ref={target} className="text-ink" />
      </div>
    </div>
  );
}
