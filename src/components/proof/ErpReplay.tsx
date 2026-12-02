"use client";

import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import runs from "@/content/proof/erp-runs.json";

/**
 * Replays the real benchmark runs from the ERP agent's fair evaluation:
 * every tool call, every SQL query and result, the final answer, the grader's
 * verdict, and what plain chat said to the same question. Nothing is mocked;
 * timings are the recorded latencies, sped up so a replay fits in ~6 seconds.
 */

type Run = (typeof runs)[number];

const TOOL_LABEL: Record<string, string> = {
  run_sql: "run_sql",
  forecast_demand: "forecast_demand",
  search_policies: "search_policies",
};

function Verdict({ pass }: { pass: boolean }) {
  return (
    <span className={`readout px-1.5 py-0.5 ${pass ? "bg-ink text-ground" : "bg-laser text-ink"}`}>{pass ? "pass" : "fail"}</span>
  );
}

export default function ErpReplay() {
  const [sel, setSel] = useState<Run>(runs.find((r) => r.id === 20) ?? runs[0]);
  const [step, setStep] = useState(0); // 0 = question, 1..n = tool calls, n+1 = answer, n+2 = verdicts
  const [playing, setPlaying] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const total = sel.calls.length + 2;
  const speed = Math.max(1, sel.agent.ms / 6000);

  // autoplay the first time the console scrolls into view
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started.current) {
        started.current = true;
        setPlaying(true);
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStep(total);
      setPlaying(false);
      return;
    }
    if (step >= total) {
      setPlaying(false);
      return;
    }
    const per = Math.max(450, sel.agent.ms / speed / (sel.calls.length + 1));
    const t = window.setTimeout(() => setStep((s) => s + 1), step === 0 ? 500 : per);
    return () => window.clearTimeout(t);
  }, [playing, step, total, sel, speed]);

  useEffect(() => {
    const el = box.current?.querySelector("[data-log]");
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [step]);

  const choose = (r: Run) => {
    setSel(r);
    setStep(0);
    setPlaying(true);
  };

  const shownCalls = sel.calls.slice(0, Math.max(0, step));
  const answered = step > sel.calls.length;
  const graded = step > sel.calls.length + 1 || step >= total;

  const buckets = Array.from(new Set(runs.map((r) => r.bucket)));

  return (
    <div ref={box} className="grid gap-px bg-[var(--rule-strong)] lg:grid-cols-[17rem_1fr]">
      {/* question picker */}
      <div className="bg-[var(--ground-lift)]">
        <div className="grid grid-cols-2 gap-px bg-[var(--rule)] text-center">
          <div className="bg-[var(--ground-lift)] p-3">
            <p className="text-2xl font-extrabold wide tabular">20/20</p>
            <p className="readout text-ink-soft">agent</p>
          </div>
          <div className="bg-[var(--ground-lift)] p-3">
            <p className="text-2xl font-extrabold wide tabular">14/20</p>
            <p className="readout text-ink-soft">plain chat, full data</p>
          </div>
        </div>
        <div className="max-h-[22rem] overflow-y-auto lg:max-h-[34rem]" data-lenis-prevent>
          {buckets.map((b) => (
            <div key={b}>
              <p className="readout sticky top-0 bg-ground-deep px-3 py-1.5 text-ink-soft">{b.toLowerCase()}</p>
              <ul>
                {runs
                  .filter((r) => r.bucket === b)
                  .map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => choose(r)}
                        aria-pressed={r.id === sel.id}
                        className={`flex w-full items-start gap-2 border-b border-[var(--rule)] px-3 py-2.5 text-left text-[0.85rem] leading-snug transition-colors ${
                          r.id === sel.id ? "bg-ink text-ground" : "hover:bg-[rgba(255,79,31,0.08)]"
                        }`}
                      >
                        <span className="readout mt-0.5 shrink-0 opacity-60">{String(r.id).padStart(2, "0")}</span>
                        <span className="flex-1">{r.question}</span>
                        {!r.plain.pass && <span aria-label="plain chat failed" title="Plain chat failed this one" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-laser" />}
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* console */}
      <div className="flex min-w-0 flex-col bg-ink text-[#e8eaec]">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-2.5">
          <p className="readout text-white/60">
            replay of recorded run <span className="text-white">q{String(sel.id).padStart(2, "0")}</span>  /  real latency {(sel.agent.ms / 1000).toFixed(1)}s  /  {sel.agent.tokens.toLocaleString()} input tokens
          </p>
          <button
            type="button"
            onClick={() => {
              setStep(0);
              setPlaying(true);
            }}
            className="readout flex items-center gap-1.5 px-2 py-1 text-white/80 hover:bg-white/10"
          >
            {step >= total ? <RotateCcw size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
            {step >= total ? "replay" : "play"}
          </button>
        </div>

        <div data-log data-lenis-prevent className="h-[26rem] overflow-y-auto px-4 py-4 font-mono text-[0.78rem] leading-relaxed lg:h-[32rem]" aria-live="polite">
          <p>
            <span className="text-laser">user ›</span> {sel.question}
          </p>

          {shownCalls.map((c, i) => (
            <div key={i} className="mt-4 border-l-2 border-laser/70 pl-3">
              <p className="text-white/50">
                tool call {i + 1} <span className="text-laser">{TOOL_LABEL[c.tool] ?? c.tool}</span>
              </p>
              <pre className="mt-1 whitespace-pre-wrap break-words text-[#9ec1ff]">{c.input}</pre>
              <pre className="mt-2 max-h-40 overflow-hidden whitespace-pre-wrap break-words text-white/55 [mask-image:linear-gradient(to_bottom,#000_70%,transparent)]">{c.output}</pre>
            </div>
          ))}

          {step > 0 && !answered && (
            <p className="mt-4 text-white/50">
              <span className="inline-block animate-pulse">▍</span> thinking
            </p>
          )}

          {answered && (
            <div className="mt-5">
              <p className="text-laser">agent ›</p>
              <pre className="mt-1 overflow-x-auto whitespace-pre-wrap font-mono text-[0.8rem] leading-relaxed text-white">{sel.agent.answer.replace(/【[^】]*】/g, "").replace(/\*\*/g, "").replace(/\\(?=\S)/g, "")}</pre>
            </div>
          )}

          {graded && (
            <div className="mt-6 grid gap-px bg-white/15 sm:grid-cols-2">
              <div className="bg-ink p-3">
                <p className="flex items-center justify-between">
                  <span className="text-white/60">agent</span> <Verdict pass={sel.agent.pass} />
                </p>
                <p className="mt-2 font-sans text-[0.85rem] text-white/80">{sel.agent.why}</p>
              </div>
              <div className="bg-ink p-3">
                <p className="flex items-center justify-between">
                  <span className="text-white/60">plain chat  /  {(sel.plain.ms / 1000).toFixed(1)}s</span> <Verdict pass={sel.plain.pass} />
                </p>
                <p className="mt-2 font-sans text-[0.85rem] text-white/80">{sel.plain.why}</p>
                <details className="mt-2">
                  <summary className="cursor-pointer text-white/50 hover:text-white">what plain chat answered</summary>
                  <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-[0.82rem] text-white/70">{sel.plain.answer.replace(/\*\*/g, "")}</pre>
                </details>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
