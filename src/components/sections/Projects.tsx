"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import { ArrowUpRight, Github, X, ArrowRight } from "lucide-react";
import Decipher from "@/components/Decipher";
import Diagram from "@/components/Diagram";
import Proof from "@/components/proof/Proof";
import { lenis } from "@/components/SmoothScroll";
import { projects, registers, type Project } from "@/content/site";
import { shapeIds, type ShapeId } from "@/lib/shapes";

const ease = [0.16, 1, 0.3, 1] as const;

const PROOF_HINT: Record<NonNullable<Project["proof"]>, string> = {
  erp: "includes a replay of all 20 benchmark runs",
  thesis: "includes ten real days of forecasts to scrub through",
  kalybr: "includes the live site, desktop and phone",
  pacyr: "includes an animated walkthrough of the game loop",
  eventsync: "includes a walkthrough of real screens by role",
  aot: "includes the original game engine, playable in 3D",
};

/** A looping clip of the preview that lives inside the case file; a still frame for reduced motion. */
function Thumb({ kind, className = "" }: { kind: NonNullable<Project["proof"]>; className?: string }) {
  return (
    <picture className={`block aspect-[16/10] overflow-hidden border-[1.5px] border-ink bg-ink ${className}`}>
      <source srcSet={`/proof/thumbs/${kind}-still.webp`} media="(prefers-reduced-motion: reduce)" />
      <img src={`/proof/thumbs/${kind}.webp`} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
    </picture>
  );
}

function Figures({ results, big }: { results: Project["results"]; big?: boolean }) {
  return (
    <dl className="grid grid-cols-3 gap-px bg-[var(--rule)]">
      {results.map((r) => (
        <div key={r.label} className="flex min-w-0 flex-col bg-[var(--ground-lift)] p-3 sm:p-4">
          <dt className="sr-only">{r.label}</dt>
          <dd className={`font-extrabold leading-none wide tabular ${big ? "text-[1.8rem] sm:text-[2.6rem]" : "text-[1.35rem] sm:text-[1.9rem]"}`}>{r.value}</dd>
          <dd className="mt-2 text-[0.85rem] leading-snug text-ink-soft">{r.label}</dd>
        </div>
      ))}
    </dl>
  );
}

function Bay({ p, side, onOpen }: { p: Project; side: "left" | "right"; onOpen: (p: Project, el: HTMLElement) => void }) {
  const shape: ShapeId = (shapeIds as string[]).includes(p.slug) ? (p.slug as ShapeId) : "lattice";
  // the cloud takes `side`; the text takes the other half
  const textLeft = side === "right";
  return (
    <section
      data-shape={shape}
      data-slot={side}
      data-label={`scanning  ${p.slug}`}
      aria-labelledby={`bay-${p.slug}`}
      className="relative flex min-h-[100svh] items-end pb-[8vh] pt-[50vh] md:items-center md:py-[12vh]"
    >
      <div className="mx-auto grid w-full max-w-bay px-6 sm:px-10 md:grid-cols-12">
        <motion.article
                    initial={{ y: 40 }}
          whileInView={{ y: 0 }}
          viewport={{ once: true, margin: "-10%" }}
          transition={{ duration: 1, ease }}
          className={`bay sheet p-6 sm:p-9 md:col-span-6 lg:col-span-5 ${textLeft ? "" : "md:col-start-7 lg:col-start-8"}`}
        >
          <h3 id={`bay-${p.slug}`} className="text-[clamp(1.8rem,3.6vw,3.3rem)] font-extrabold leading-[0.95] wide">
            <Decipher text={p.title} />
          </h3>
          <p className="readout mt-4 text-ink-soft">
            {p.role.toLowerCase()} <span className="text-laser-deep">/</span> {p.period}
          </p>
          <p className="mt-5 max-w-[48ch]">{p.summary}</p>
          <div className="mt-7">
            <Figures results={p.results} />
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button type="button" onClick={(e) => onOpen(p, e.currentTarget)} className="btn btn-laser">
              Open the case file <ArrowRight size={16} aria-hidden="true" />
            </button>
            {p.proof && (
              <button
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                onClick={(e) => onOpen(p, e.currentTarget)}
                className="group relative w-[9.5rem] shrink-0 sm:w-[11rem]"
              >
                <Thumb kind={p.proof} className="transition-[border-color,transform] duration-300 group-hover:-translate-y-0.5 group-hover:border-laser" />
                <span className="readout absolute bottom-1.5 left-1.5 flex items-center gap-1.5 bg-black/60 px-1.5 py-0.5 text-[0.62rem] text-white">
                  <span className="h-1.5 w-1.5 animate-pulse bg-laser" /> preview
                </span>
              </button>
            )}
          </div>
          {p.proof && <p className="readout mt-3 text-ink-soft">{PROOF_HINT[p.proof]}</p>}
        </motion.article>
      </div>
    </section>
  );
}

function Catalogue({ items, onOpen }: { items: Project[]; onOpen: (p: Project, el: HTMLElement) => void }) {
  return (
    <div data-shape="lattice" data-slot="left" data-label="scanning  archive" data-fade="0.3" className="relative py-[10vh]">
      <div className="mx-auto grid max-w-bay px-6 sm:px-10 md:grid-cols-12">
        <div className="md:col-span-8 md:col-start-5">
          <h3 className="readout mb-3 text-ink-soft">more in this register</h3>
          <ul className="sheet border-t-[1.5px] border-ink">
            {items.map((p, i) => (
              <motion.li
                key={p.slug}
                                initial={{ x: 24 }}
                whileInView={{ x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: i * 0.06, ease }}
                className="group relative grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 border-b border-[var(--rule)] px-4 py-5 transition-colors duration-300 hover:bg-[rgba(255,79,31,0.08)] sm:grid-cols-[1.4fr_1fr_auto_auto]"
              >
                <button
                  type="button"
                  onClick={(e) => onOpen(p, e.currentTarget)}
                  className="text-left text-xl font-bold wide after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
                >
                  {p.title}
                </button>
                <span className="col-span-2 text-[0.92rem] text-ink-soft sm:col-span-1">
                  {p.role}
                </span>
                <span className="readout hidden text-ink-soft sm:block">{p.period}</span>
                <span className="flex items-center justify-end gap-3">
                  {p.proof && <Thumb kind={p.proof} className="w-[5.5rem] transition-colors duration-300 group-hover:border-laser sm:w-[7rem]" />}
                  <span className="hidden text-right sm:block">
                    <span className="block font-extrabold leading-none wide tabular">{p.results[0]?.value}</span>
                  </span>
                  {p.links?.github && (
                    <a
                      href={p.links.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative z-10 flex h-9 w-9 items-center justify-center text-ink-soft transition-colors hover:bg-ink hover:text-ground"
                    >
                      <Github size={17} aria-hidden="true" />
                      <span className="sr-only">{p.title} on GitHub</span>
                    </a>
                  )}
                </span>
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function CaseFile({ p, onClose, onNext }: { p: Project; onClose: () => void; onNext: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    lenis?.stop();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && boxRef.current) {
        const f = boxRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      lenis?.start();
    };
  }, [onClose]);

  // Unmount the live proof the moment closing starts; its own nested animations can stall the exit.
  const present = useIsPresent();
  const register = registers.find((r) => r.id === p.register)!;
  const index = projects.findIndex((x) => x.slug === p.slug);

  return (
    <motion.div
      className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain"
      data-lenis-prevent
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onClick={onClose}
    >
      <div aria-hidden="true" className="fixed inset-0 bg-[rgba(232,234,236,0.72)] backdrop-blur-md" />
      <div className="relative flex min-h-full items-start justify-center px-3 py-6 sm:px-6 sm:py-14">
        <motion.div
          ref={boxRef}
          initial={{ opacity: 0, y: 30, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`case-${p.slug}-title`}
          onClick={(e) => e.stopPropagation()}
          transition={{ duration: 0.65, ease }}
          className="bay relative w-full max-w-6xl bg-[var(--ground-lift)] p-6 shadow-[0_40px_80px_-40px_rgba(21,23,26,0.45)] sm:p-12"
        >
          <div className="flex items-start justify-between gap-6 border-b-[1.5px] border-ink pb-4">
            <p className="readout text-ink-soft">
              case file {String(index + 1).padStart(2, "0")} of {String(projects.length).padStart(2, "0")}{" "}
              <span className="text-laser-deep">/</span> {register.title.toLowerCase()}
            </p>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="-mr-2 -mt-2 flex h-10 w-10 items-center justify-center transition-colors hover:bg-ink hover:text-ground"
            >
              <X size={20} aria-hidden="true" />
              <span className="sr-only">Close</span>
            </button>
          </div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6, ease }}>
            <h2 id={`case-${p.slug}-title`} className="mt-8 max-w-[16ch] text-[clamp(1.9rem,6vw,5rem)] font-extrabold leading-[0.92] wide">
              <Decipher text={p.title} start="mount" delay={120} stagger={26} />
            </h2>
            <p className="readout mt-4 text-ink-soft">
              {p.role.toLowerCase()} <span className="text-laser-deep">/</span> {p.period}
            </p>
            <p className="mt-6 max-w-[60ch] text-[1.15rem] leading-relaxed">{p.summary}</p>

            {p.proof && present && <Proof kind={p.proof} />}

            {p.built && (
              <section className="mt-12">
                <h3 className="text-xl font-bold wide">What I built</h3>
                <ul className="mt-4 grid gap-px bg-[var(--rule)] md:grid-cols-3">
                  {p.built.map((b) => (
                    <li key={b} className="bg-[var(--ground-lift)] p-5 text-[0.98rem] leading-snug">
                      <span className="mb-2 block h-[3px] w-6 bg-laser" aria-hidden="true" />
                      {b}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {p.diagram && (
              <figure className="mt-10 border-y border-[var(--rule)] py-8">
                <Diagram diagram={p.diagram} id={`c-${p.slug}`} />
                <figcaption className="readout mt-5 text-ink-soft">signal path, left to right</figcaption>
              </figure>
            )}

            <div className="mt-10 grid gap-10 md:grid-cols-2">
              <section>
                <h3 className="text-xl font-bold wide">The problem</h3>
                <p className="mt-3 max-w-[54ch] text-ink-soft">{p.problem}</p>
              </section>
              <section>
                <h3 className="text-xl font-bold wide">How it works</h3>
                <p className="mt-3 max-w-[54ch] text-ink-soft">{p.approach}</p>
              </section>
            </div>

            {p.decisions && (
              <section className="mt-12">
                <h3 className="text-xl font-bold wide">Decisions worth defending</h3>
                <div className="mt-4 grid gap-px bg-[var(--rule)] md:grid-cols-3">
                  {p.decisions.map((d) => (
                    <article key={d.title} className="bg-[var(--ground-lift)] p-5">
                      <h4 className="font-bold leading-snug">{d.title}</h4>
                      <p className="mt-2 text-[0.95rem] text-ink-soft">{d.body}</p>
                    </article>
                  ))}
                </div>
              </section>
            )}

            <section className="mt-10">
              <h3 className="sr-only">Results</h3>
              <Figures results={p.results} big />
            </section>

            {p.next && (
              <p className="mt-8 max-w-[70ch] border-l-[3px] border-laser pl-4">
                <span className="readout block text-ink-soft">next</span>
                {p.next}
              </p>
            )}

            <div className="mt-10 flex flex-wrap items-end justify-between gap-6 border-t border-[var(--rule)] pt-6">
              <div>
                <h3 className="readout text-ink-soft">built with</h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {p.stack.map((s) => (
                    <li key={s} className="border border-[var(--rule-strong)] px-2.5 py-1 text-sm">
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap gap-3">
                {p.links?.github && (
                  <a href={p.links.github} target="_blank" rel="noopener noreferrer" className="btn btn-line">
                    <Github size={17} aria-hidden="true" /> View the code
                  </a>
                )}
                {p.links?.live && (
                  <a href={p.links.live} target="_blank" rel="noopener noreferrer" className="btn btn-line">
                    Open it live <ArrowUpRight size={17} aria-hidden="true" />
                  </a>
                )}
                <button type="button" onClick={onNext} className="btn btn-laser">
                  Next case <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}

function RegisterHead({ r, count, shape }: { r: (typeof registers)[number]; count: number; shape: string }) {
  return (
    <header
      data-shape={shape}
      data-slot="right"
      data-label={`scanning  ${r.id}`}
      data-fade="0.3"
      className="relative mx-auto max-w-bay px-6 pt-[16vh] sm:px-10"
    >
      <div className="md:w-1/2">
        <h2 id={`${r.id}-title`} className="text-[clamp(3.4rem,10vw,6rem)] font-extrabold leading-[0.85] wide">
          {r.title}
        </h2>
        <div className="mt-6">
          <p className="max-w-[36ch] text-[1.1rem] leading-snug">
            <Decipher text={r.line} stagger={10} />
          </p>
          <p className="readout mt-3 text-ink-soft">
            {String(count).padStart(2, "0")} {count === 1 ? "scan" : "scans"} on file
          </p>
        </div>
      </div>
      <div className="ruler mt-8 md:w-1/2" aria-hidden="true" />
    </header>
  );
}

export default function Projects() {
  const [open, setOpen] = useState<Project | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const onOpen = (p: Project, el: HTMLElement) => {
    trigger.current = el;
    setOpen(p);
  };
  const onClose = () => {
    setOpen(null);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  };
  const onNext = () => {
    if (!open) return;
    const i = projects.findIndex((x) => x.slug === open.slug);
    setOpen(projects[(i + 1) % projects.length]);
  };

  return (
    <div id="work">
      {registers.map((r) => {
        const list = projects.filter((p) => p.register === r.id);
        const featured = list.filter((p) => p.featured);
        const rest = list.filter((p) => !p.featured);
        return (
          <section key={r.id} id={r.id} aria-labelledby={`${r.id}-title`} className="relative">
            <RegisterHead
              r={r}
              count={list.length}
              shape={featured[0] && (shapeIds as string[]).includes(featured[0].slug) ? featured[0].slug : "lattice"}
            />
            {featured.map((p, i) => (
              <Bay key={p.slug} p={p} side={i % 2 === 0 ? "right" : "left"} onOpen={onOpen} />
            ))}
            {rest.length > 0 && <Catalogue items={rest} onOpen={onOpen} />}
          </section>
        );
      })}

      {mounted &&
        createPortal(
          <AnimatePresence>{open && <CaseFile key={open.slug} p={open} onClose={onClose} onNext={onNext} />}</AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
