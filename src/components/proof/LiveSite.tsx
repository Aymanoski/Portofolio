"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";

/**
 * The real, hosted site, embedded live at desktop and phone widths. Frames
 * render at true device size and are scaled down, so the page lays itself out
 * exactly as it would for a visitor.
 */

function Scaled({ url, width, height, title }: { url: string; width: number; height: number; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0.5);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setK(e.contentRect.width / width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={box} className="relative w-full overflow-hidden bg-white" style={{ height: height * k }}>
      <iframe
        src={url}
        title={title}
        loading="lazy"
        referrerPolicy="no-referrer"
        sandbox="allow-scripts allow-same-origin allow-popups"
        className="absolute left-0 top-0 origin-top-left border-0"
        style={{ width, height, transform: `scale(${k})` }}
      />
    </div>
  );
}

export default function LiveSite({ url, label }: { url: string; label: string }) {
  return (
    <div>
      <div className="grid items-end gap-6 md:grid-cols-[1fr_13rem]">
        <div className="border-[1.5px] border-ink bg-[var(--ground-lift)]">
          <div className="flex items-center gap-3 border-b-[1.5px] border-ink px-3 py-2">
            <span className="flex gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full border border-ink" />
              <span className="h-2.5 w-2.5 rounded-full border border-ink" />
              <span className="h-2.5 w-2.5 rounded-full bg-laser" />
            </span>
            <span className="readout flex-1 truncate bg-ground px-2 py-1 text-ink-soft">{url.replace("https://", "")}</span>
            <span className="readout text-laser-deep">live</span>
          </div>
          <Scaled url={url} width={1280} height={760} title={`${label}, desktop`} />
        </div>
        <div className="mx-auto w-full max-w-[13rem] rounded-[2rem] border-[1.5px] border-ink bg-ink p-2">
          <div className="overflow-hidden rounded-[1.5rem]">
            <Scaled url={url} width={390} height={800} title={`${label}, phone`} />
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <p className="readout text-ink-soft">both frames are the live production site, scroll inside them</p>
        <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-line">
          Open {url.replace("https://", "")} <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
