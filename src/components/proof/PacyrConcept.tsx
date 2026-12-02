"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";

/**
 * A concept animation of how Pacyr plays, not a capture of the app: a run
 * turns into XP, XP keeps a streak alive, the crew pushes a shared goal, and
 * the week settles in a league table. Uses Pacyr's own palette.
 */

const NIGHT = "#0B0C10";
const COBALT = "#2F54FF";
const SUN = "#FFD23F";
const ease = [0.16, 1, 0.3, 1] as const;

const scenes = [
  { id: "run", label: "Run" },
  { id: "xp", label: "Level up" },
  { id: "crew", label: "Crew" },
  { id: "league", label: "League" },
] as const;
type SceneId = (typeof scenes)[number]["id"];

function useTicker(target: number, ms: number, run: boolean, decimals = 0) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return;
    let raf = 0;
    const t0 = performance.now();
    const f = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      setV(+(target * (1 - Math.pow(1 - p, 3))).toFixed(decimals));
      if (p < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, run, decimals]);
  return v;
}

function RunScene() {
  const km = useTicker(5.2, 3000, true, 2);
  const route =
    "M40,250 C60,200 40,170 80,150 S150,160 160,120 S210,60 250,80 S300,150 280,200 S220,250 180,240 S120,270 90,260";
  return (
    <div className="flex h-full flex-col">
      <p className="text-[11px] uppercase tracking-[0.12em] text-white/50">Morning run</p>
      <svg viewBox="0 0 320 300" className="mt-2 w-full">
        {Array.from({ length: 9 }).map((_, i) => (
          <path key={i} d={`M0,${40 + i * 32} Q160,${20 + i * 34} 320,${45 + i * 30}`} stroke="rgba(255,255,255,0.06)" fill="none" />
        ))}
        <motion.path d={route} fill="none" stroke={COBALT} strokeWidth={6} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 3, ease: "easeInOut" }} />
        <motion.circle r={8} fill={SUN} initial={{ offsetDistance: "0%" }} animate={{ offsetDistance: "100%" }} transition={{ duration: 3, ease: "easeInOut" }} style={{ offsetPath: `path("${route}")` }} />
      </svg>
      <div className="mt-auto grid grid-cols-3 gap-2 text-center">
        {[
          [km.toFixed(2), "km"],
          ["5:12", "pace /km"],
          ["27:04", "time"],
        ].map(([v, l]) => (
          <div key={l} className="rounded-xl bg-white/5 py-2">
            <p className="text-lg font-bold tabular-nums text-white">{v}</p>
            <p className="text-[10px] text-white/50">{l}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function XpScene() {
  const xp = useTicker(340, 1800, true);
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <div className="relative h-40 w-40">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
          <motion.circle cx="50" cy="50" r="44" fill="none" stroke={COBALT} strokeWidth="8" strokeLinecap="round" initial={{ pathLength: 0.55 }} animate={{ pathLength: 1 }} transition={{ duration: 1.8, ease }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.p key="lvl" initial={{ scale: 1 }} animate={{ scale: [1, 1, 1.25, 1] }} transition={{ duration: 2.2, times: [0, 0.8, 0.9, 1] }} className="text-4xl font-black text-white">
            <motion.span initial={{ opacity: 1 }} animate={{ opacity: 1 }}>
              {xp >= 330 ? 13 : 12}
            </motion.span>
          </motion.p>
          <p className="text-[10px] uppercase tracking-[0.12em] text-white/50">level</p>
        </div>
      </div>
      <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6, ease }} className="mt-5 text-3xl font-black tabular-nums" style={{ color: SUN }}>
        +{xp} XP
      </motion.p>
      <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.6, type: "spring", stiffness: 300, damping: 18 }} className="mt-4 flex items-center gap-2 rounded-full bg-white/5 px-4 py-2">
        <span aria-hidden="true">🔥</span>
        <span className="text-sm font-semibold text-white">8-day streak</span>
      </motion.div>
    </div>
  );
}

const crew = [
  { n: "You", c: COBALT, km: 18 },
  { n: "Sara", c: "#7C8CFF", km: 14 },
  { n: "Ziad", c: "#9AA6FF", km: 11 },
  { n: "Laila", c: "#BCC4FF", km: 9 },
];

function CrewScene() {
  const total = crew.reduce((a, b) => a + b.km, 0);
  return (
    <div className="flex h-full flex-col">
      <p className="text-[11px] uppercase tracking-[0.12em] text-white/50">Crew goal this week</p>
      <p className="mt-1 text-2xl font-black text-white">
        {total} <span className="text-white/40">/ 60 km</span>
      </p>
      <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-white/5">
        {crew.map((m, i) => (
          <motion.div key={m.n} initial={{ width: 0 }} animate={{ width: `${(m.km / 60) * 100}%` }} transition={{ delay: 0.2 + i * 0.35, duration: 0.9, ease }} style={{ background: m.c }} />
        ))}
      </div>
      <ul className="mt-5 space-y-3">
        {crew.map((m, i) => (
          <motion.li key={m.n} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.35, duration: 0.6, ease }} className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: m.c }}>
              {m.n[0]}
            </span>
            <span className="flex-1 text-sm text-white">{m.n}</span>
            <span className="text-sm tabular-nums text-white/60">{m.km} km</span>
          </motion.li>
        ))}
      </ul>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }} className="mt-auto rounded-xl px-3 py-2 text-center text-sm font-semibold" style={{ background: SUN, color: NIGHT }}>
        8 km to unlock the crew chest
      </motion.p>
    </div>
  );
}

const startTable = ["Nour", "Karim", "Hana", "Youssef", "You", "Mariam"];
const endTable = ["Nour", "You", "Karim", "Hana", "Youssef", "Mariam"];

function LeagueScene() {
  const [rows, setRows] = useState(startTable);
  useEffect(() => {
    const t = window.setTimeout(() => setRows(endTable), 1200);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className="flex h-full flex-col">
      <p className="text-[11px] uppercase tracking-[0.12em] text-white/50">Gold league, week 14</p>
      <LayoutGroup>
        <ul className="mt-3 space-y-2">
          {rows.map((n, i) => (
            <motion.li
              key={n}
              layout
              transition={{ type: "spring", stiffness: 260, damping: 26 }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5"
              style={{ background: n === "You" ? COBALT : "rgba(255,255,255,0.05)" }}
            >
              <span className="w-4 text-sm font-bold tabular-nums text-white/60">{i + 1}</span>
              <span className="flex-1 text-sm font-semibold text-white">{n}</span>
              <span className="text-xs tabular-nums text-white/70">{[2140, 1980, 1875, 1790, 1720, 1600][i]} SP</span>
            </motion.li>
          ))}
        </ul>
      </LayoutGroup>
      <p className="mt-auto text-center text-xs text-white/50">Top 3 promote on Sunday night</p>
    </div>
  );
}

export default function PacyrConcept() {
  const [scene, setScene] = useState<SceneId>("run");
  const [auto, setAuto] = useState(true);
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || reduce || !visible) return;
    const t = window.setTimeout(() => {
      const i = scenes.findIndex((s) => s.id === scene);
      setScene(scenes[(i + 1) % scenes.length].id);
    }, 4200);
    return () => window.clearTimeout(t);
  }, [scene, auto, reduce, visible]);

  return (
    <div ref={box} className="grid items-center gap-8 md:grid-cols-[1fr_17rem]">
      <div>
        <p className="max-w-[46ch] text-ink-soft">
          A concept animation of the game loop, drawn in Pacyr&apos;s palette. It shows the idea, not screens from the app.
        </p>
        <ol className="mt-6 border-t border-[var(--rule)]">
          {scenes.map((s, i) => (
            <li key={s.id} className="border-b border-[var(--rule)]">
              <button
                type="button"
                onClick={() => {
                  setAuto(false);
                  setScene(s.id);
                }}
                aria-pressed={scene === s.id}
                className={`flex w-full items-baseline gap-4 py-3 text-left transition-colors ${scene === s.id ? "text-ink" : "text-ink-soft hover:text-ink"}`}
              >
                <span className="readout">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-lg font-bold wide">{s.label}</span>
                {scene === s.id && <span className="ml-auto h-[3px] w-10 bg-laser" />}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="mx-auto w-full max-w-[17rem] rounded-[2.4rem] border-[1.5px] border-ink p-2" style={{ background: NIGHT }}>
        <div className="relative h-[30rem] overflow-hidden rounded-[2rem] p-5" style={{ background: NIGHT, fontFamily: "var(--font-sans)" }}>
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-black tracking-tight text-white">pacyr</span>
            <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: SUN, color: NIGHT }}>
              LVL 12
            </span>
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={scene}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.45, ease }}
              className="h-[25.5rem]"
            >
              {scene === "run" && <RunScene />}
              {scene === "xp" && <XpScene />}
              {scene === "crew" && <CrewScene />}
              {scene === "league" && <LeagueScene />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
