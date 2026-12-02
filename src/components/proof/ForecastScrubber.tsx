"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import data from "@/content/proof/thesis-window.json";

/**
 * Ten real days of the held-out test set (Beijing, 26 Dec 2016 – 5 Jan 2017,
 * which includes a severe smog episode). Values are the final TF-GT-SegMoE
 * checkpoint re-run on the test split; the full-test metrics reproduce the
 * thesis exactly (MAE 19.378, RMSE 36.910, R² 0.8406).
 */

type Station = (typeof data.stations)[number];

const W = 420;
const H = 360;

// Beijing AQI-style bands for PM2.5 (µg/m³)
function band(v: number) {
  if (v < 35) return "#56b870";
  if (v < 75) return "#e8c547";
  if (v < 115) return "#f08a3c";
  if (v < 150) return "#e2512d";
  if (v < 250) return "#9c2f5f";
  return "#5c1f3f";
}

function fmtTime(start: string, h: number) {
  const d = new Date(start.replace(" ", "T") + "Z");
  d.setUTCHours(d.getUTCHours() + h);
  return d.toISOString().slice(0, 13).replace("T", " ") + ":00";
}

export default function ForecastScrubber() {
  const [hour, setHour] = useState(150);
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState(3); // Dongsi, central
  const raf = useRef(0);

  const proj = useMemo(() => {
    const lats = data.stations.map((s) => s.lat);
    const lons = data.stations.map((s) => s.lon);
    const [la0, la1, lo0, lo1] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
    return (s: Station) => ({
      x: 40 + ((s.lon - lo0) / (lo1 - lo0)) * (W - 80),
      y: 30 + (1 - (s.lat - la0) / (la1 - la0)) * (H - 70),
    });
  }, []);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      if (now - last > 110) {
        last = now;
        setHour((h) => (h + 1) % data.hours);
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing]);

  const meanSeries = useMemo(() => data.actual.map((row) => row.reduce((a, b) => a + (b ?? 0), 0) / row.length), []);
  const maxMean = Math.max(...meanSeries);

  // station chart
  const CW = 520;
  const CH = 200;
  const series = (key: "actual" | "h1" | "h6") => data[key].map((row) => row[sel]);
  const all = [...series("actual"), ...series("h1")].filter((v): v is number => v != null);
  const vmax = Math.max(...all) * 1.08;
  const path = (vals: (number | null)[]) =>
    vals
      .map((v, i) => (v == null ? null : `${(i / (data.hours - 1)) * CW},${CH - (v / vmax) * CH}`))
      .filter(Boolean)
      .map((p, i) => (i ? "L" : "M") + p)
      .join(" ");

  const st = data.stations[sel];
  const a = data.actual[hour][sel] ?? 0;
  const p1 = data.h1[hour][sel];
  const p6 = data.h6[hour][sel];

  return (
    <div className="grid gap-px bg-[var(--rule-strong)] lg:grid-cols-[minmax(0,26rem)_1fr]">
      {/* map */}
      <div className="bg-[var(--ground-lift)] p-4">
        <p className="readout flex justify-between text-ink-soft">
          <span>beijing, 12 stations</span>
          <span className="text-ink">{fmtTime(data.start, hour)}</span>
        </p>
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" role="img" aria-label={`Station map at ${fmtTime(data.start, hour)}. Selected ${st.name}: actual ${a} µg/m³.`}>
          <defs>
            <marker id="wind-head" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0,0 L6,3 L0,6 z" fill="#15171a" />
            </marker>
          </defs>
          {data.stations.map((s, i) => {
            const { x, y } = proj(s);
            const v = data.actual[hour][i] ?? 0;
            const [deg, spd] = data.wind[hour][i];
            // wind direction is where it blows FROM; draw the arrow downwind
            const rad = ((deg + 180) * Math.PI) / 180;
            const len = 8 + spd * 6;
            const r = 4 + Math.sqrt(v) * 0.75;
            return (
              <g key={s.name} onClick={() => setSel(i)} className="cursor-pointer">
                <circle cx={x} cy={y} r={r} fill={band(v)} opacity={0.78} />
                <circle cx={x} cy={y} r={r} fill="none" stroke="#15171a" strokeWidth={i === sel ? 2 : 0.6} />
                <line
                  x1={x}
                  y1={y}
                  x2={x + Math.sin(rad) * len}
                  y2={y - Math.cos(rad) * len}
                  stroke="#15171a"
                  strokeWidth={1.2}
                  markerEnd="url(#wind-head)"
                />
                {(i === sel || !data.stations.some((o, j) => j < i && Math.hypot(proj(o).x - x, proj(o).y - y) < 34)) && (
                <text x={x} y={y + r + 11} textAnchor="middle" className="fill-ink" style={{ font: "500 9.5px var(--font-mono)" }}>
                  {s.name.toLowerCase()}
                </text>
                )}
              </g>
            );
          })}
        </svg>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
          {[
            ["<35", "#56b870"],
            ["75", "#e8c547"],
            ["115", "#f08a3c"],
            ["150", "#e2512d"],
            ["250", "#9c2f5f"],
            ["250+", "#5c1f3f"],
          ].map(([l, c]) => (
            <span key={l} className="readout flex items-center gap-1 text-ink-soft">
              <span className="h-2 w-2 rounded-full" style={{ background: c }} />
              {l}
            </span>
          ))}
          <span className="readout text-ink-soft">µg/m³, arrows show wind</span>
        </div>
      </div>

      {/* station detail */}
      <div className="min-w-0 bg-[var(--ground-lift)] p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h4 className="text-xl font-bold wide">{st.name}</h4>
          <p className="readout text-ink-soft">full-test MAE here {st.mae}</p>
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-px bg-[var(--rule)]">
          {[
            ["measured", a],
            ["forecast 1h ahead", p1],
            ["forecast 6h ahead", p6],
          ].map(([k, v]) => (
            <div key={k as string} className="bg-ground p-3">
              <dt className="readout text-ink-soft">{k}</dt>
              <dd className="mt-1 text-2xl font-extrabold wide tabular">{v == null ? "–" : Math.round(v as number)}</dd>
            </div>
          ))}
        </dl>

        <svg viewBox={`0 0 ${CW} ${CH + 4}`} className="mt-4 w-full overflow-visible" role="img" aria-label="Measured against forecast over ten days">
          <path d={path(series("actual"))} fill="none" stroke="#15171a" strokeWidth={1.6} />
          <path d={path(series("h6"))} fill="none" stroke="#5a6068" strokeWidth={1} strokeDasharray="2 3" />
          <path d={path(series("h1"))} fill="none" stroke="#ff4f1f" strokeWidth={1.4} />
          <line x1={(hour / (data.hours - 1)) * CW} x2={(hour / (data.hours - 1)) * CW} y1={0} y2={CH} stroke="#15171a" strokeWidth={1} />
        </svg>
        <p className="readout mt-2 flex flex-wrap gap-x-4 text-ink-soft">
          <span>
            <span className="text-ink">━</span> measured
          </span>
          <span>
            <span className="text-laser">━</span> 1h forecast
          </span>
          <span>┄ 6h forecast</span>
          <span>click a station to switch</span>
        </p>
      </div>

      {/* scrubber */}
      <div className="bg-[var(--ground-lift)] p-4 lg:col-span-2">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            className="flex h-10 w-10 shrink-0 items-center justify-center bg-ink text-ground hover:bg-laser hover:text-ink"
          >
            {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            <span className="sr-only">{playing ? "Pause" : "Play"} the ten days</span>
          </button>
          <div className="relative flex-1">
            <svg viewBox={`0 0 ${data.hours} 30`} preserveAspectRatio="none" className="absolute inset-x-0 bottom-3 h-8 w-full" aria-hidden="true">
              <path d={`M0,30 ${meanSeries.map((v, i) => `L${i},${30 - (v / maxMean) * 28}`).join(" ")} L${data.hours},30 Z`} fill="rgba(21,23,26,0.12)" />
            </svg>
            <input
              type="range"
              min={0}
              max={data.hours - 1}
              value={hour}
              onChange={(e) => {
                setPlaying(false);
                setHour(+e.target.value);
              }}
              aria-label="Hour of the ten-day window"
              className="relative h-12 w-full cursor-ew-resize accent-[#ff4f1f]"
            />
          </div>
        </div>
        <div className="mt-4 grid gap-px bg-[var(--rule)] sm:grid-cols-4">
          {[
            ["test MAE", data.metrics.mae],
            ["RMSE", data.metrics.rmse],
            ["R²", data.metrics.r2],
            ["test samples", data.metrics.samples.toLocaleString()],
          ].map(([k, v]) => (
            <div key={k as string} className="bg-ground p-3">
              <p className="readout text-ink-soft">{k}</p>
              <p className="text-xl font-extrabold wide tabular">{v}</p>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <p className="readout text-ink-soft">MAE by forecast horizon, hours ahead</p>
          <div className="mt-2 flex h-24 items-end gap-2">
            {data.metrics.horizon.map((m, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <span className="readout tabular">{m}</span>
                <div className="w-full bg-ink" style={{ height: `${(m / 30) * 64}px` }} />
                <span className="readout text-ink-soft">{i + 1}h</span>
              </div>
            ))}
          </div>
        </div>
        <p className="readout mt-4 text-ink-soft">
          re-run of the final checkpoint on the held-out test set; every number above matches the thesis.
        </p>
      </div>
    </div>
  );
}
