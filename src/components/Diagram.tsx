"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { Diagram as D } from "@/content/site";

/**
 * A project's mechanism, incised as a schematic: components in cartouche
 * outlines, data flow as cut channels, and a bead of lapis travelling the
 * channels to show which way the work moves.
 *
 * Layout is automatic: nodes sharing an x value form a column, columns are
 * sized to their widest label, so labels never collide. Below ~560px the
 * whole diagram turns to read top to bottom.
 */

const NODE_H = 34;
const GAP = 30;
const PAD = 6;
const charW = 7.6;

function width(label: string) {
  return Math.max(70, Math.round(label.length * charW + 28));
}

type Placed = { id: string; label: string; cx: number; cy: number; w: number; h: number };

function layout(d: D, vertical: boolean) {
  const xs = Array.from(new Set(d.nodes.map((n) => n.x))).sort((a, b) => a - b);
  const cols = xs.map((x) => d.nodes.filter((n) => n.x === x));

  const placed: Record<string, Placed> = {};
  if (!vertical) {
    const colW = cols.map((c) => Math.max(...c.map((n) => width(n.label))));
    const VW = colW.reduce((a, b) => a + b, 0) + GAP * (cols.length - 1) + PAD * 2;
    const VH = 210;
    let x = PAD;
    cols.forEach((c, ci) => {
      c.forEach((n) => {
        placed[n.id] = {
          id: n.id,
          label: n.label,
          cx: x + colW[ci] / 2,
          cy: (n.y / 100) * (VH - NODE_H - 8) + NODE_H / 2 + 4,
          w: width(n.label),
          h: NODE_H,
        };
      });
      x += colW[ci] + GAP;
    });
    return { placed, VW, VH };
  }

  // Vertical: columns become rows; nodes in a row spread across the width.
  const VW = 340;
  const rowGap = 34;
  const VH = cols.length * NODE_H + (cols.length - 1) * rowGap + PAD * 2;
  cols.forEach((c, ri) => {
    const sorted = [...c].sort((a, b) => a.y - b.y);
    const totalW = sorted.reduce((a, n) => a + width(n.label), 0) + 10 * (sorted.length - 1);
    const scale = totalW > VW - 8 ? (VW - 8) / totalW : 1;
    let x = (VW - totalW * scale) / 2;
    sorted.forEach((n) => {
      const w = width(n.label) * scale;
      placed[n.id] = {
        id: n.id,
        label: n.label,
        cx: x + w / 2,
        cy: PAD + ri * (NODE_H + rowGap) + NODE_H / 2,
        w,
        h: NODE_H,
      };
      x += w + 10 * scale;
    });
  });
  return { placed, VW, VH };
}

export default function Diagram({ diagram, id }: { diagram: D; id: string; large?: boolean }) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [vertical, setVertical] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    setMounted(true);
    const ro = new ResizeObserver(([e]) => setVertical(e.contentRect.width < 560));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { placed, VW, VH } = layout(diagram, vertical);

  const paths = diagram.edges.map(([a, b]) => {
    const A = placed[a];
    const B = placed[b];
    if (vertical) {
      const y1 = A.cy + A.h / 2;
      const y2 = B.cy - B.h / 2;
      const mid = (y1 + y2) / 2;
      return `M ${A.cx} ${y1} C ${A.cx} ${mid}, ${B.cx} ${mid}, ${B.cx} ${y2}`;
    }
    const x1 = A.cx + A.w / 2;
    const x2 = B.cx - B.w / 2;
    const mid = (x1 + x2) / 2;
    return `M ${x1} ${A.cy} C ${mid} ${A.cy}, ${mid} ${B.cy}, ${x2} ${B.cy}`;
  });

  const key = vertical ? "v" : "h";

  return (
    <div ref={box} className="w-full">
      <svg
        key={key}
        viewBox={`0 0 ${VW} ${VH}`}
        className={`mx-auto h-auto w-full overflow-visible ${vertical ? "max-w-[22rem]" : "max-w-[46rem]"}`}
        role="img"
        aria-label={`How it works: ${diagram.nodes.map((n) => n.label).join(", ")}`}
      >
        <g>
          {paths.map((d, i) => (
            <motion.path
              key={i}
              id={`edge-${id}-${key}-${i}`}
              d={d}
              fill="none"
              stroke="rgba(21,23,26,0.45)"
              strokeWidth={1.4}
              initial={reduce ? false : { pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ duration: 1.2, delay: 0.25 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}

          {Object.values(placed).map((p, i) => (
            <motion.g
              key={p.id}
              initial={reduce ? false : { opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ duration: 0.8, delay: i * 0.08 }}
            >
              <rect
                x={p.cx - p.w / 2}
                y={p.cy - p.h / 2}
                width={p.w}
                height={p.h}
                rx={2}
                fill="#f2f3f5"
                stroke="#15171a"
                strokeWidth={1.2}
              />
              <text x={p.cx} y={p.cy + 4.8} textAnchor="middle" fill="#15171a" style={{ font: "500 12.5px var(--font-mono)" }}>
                {p.label}
              </text>
            </motion.g>
          ))}
        </g>

        {mounted &&
          !reduce &&
          paths.map((_, i) => {
            const dur = `${2.6 + (i % 3) * 0.5}s`;
            const begin = `${1.4 + i * 0.35}s`;
            return (
              <circle key={i} r={3.4} fill="#ff4f1f" opacity={0}>
                <animateMotion dur={dur} begin={begin} repeatCount="indefinite">
                  <mpath href={`#edge-${id}-${key}-${i}`} />
                </animateMotion>
                <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur={dur} begin={begin} repeatCount="indefinite" />
              </circle>
            );
          })}
      </svg>
    </div>
  );
}
