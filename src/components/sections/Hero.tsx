"use client";

import { ArrowDown } from "lucide-react";
import { person, registers, projects } from "@/content/site";

export default function Hero() {
  const rise = (delay: number) => ({ style: { animationDelay: `${delay}s` } });

  return (
    <section
      id="top"
      data-shape="name"
      data-slot="hero"
      data-label="scanning  name"
      aria-label="Introduction"
      className="relative flex min-h-[100svh] flex-col"
    >
      <div className="mx-auto flex w-full max-w-bay flex-1 flex-col px-6 pb-14 pt-28 sm:px-10">
        {/* The cloud draws the name; this copy shows until it does, or without WebGL. */}
        <h1 className="hero-name flex flex-1 items-center justify-center text-center text-[clamp(3rem,11vw,6rem)] font-extrabold uppercase leading-[0.9] wide">
          <span>
            {person.first}
            <br />
            {person.last}
          </span>
        </h1>

        <div className="grid items-end gap-10 md:grid-cols-12">
          <div className="md:col-span-7">
            <p {...rise(1.9)} className="rise max-w-[30ch] text-[clamp(1.25rem,2.2vw,1.7rem)] font-medium leading-[1.2] tracking-[-0.01em]">
              {person.intro}
            </p>
            <div {...rise(2.1)} className="rise mt-8 flex flex-wrap gap-3">
              <a href="#research" className="btn btn-laser">
                See the work
                <ArrowDown size={17} aria-hidden="true" />
              </a>
              <a href={`mailto:${person.email}`} className="btn btn-line">
                Email me
              </a>
            </div>
          </div>

          <nav {...rise(2.3)} aria-label="Sections of work" className="rise md:col-span-5 md:justify-self-end">
            <ul className="w-full border-t-[1.5px] border-ink md:w-[22rem]">
              {registers.map((r) => {
                const count = projects.filter((p) => p.register === r.id).length;
                return (
                  <li key={r.id} className="border-b border-[var(--rule)]">
                    <a href={`#${r.id}`} className="group flex items-baseline justify-between py-3 no-underline">
                      <span className="text-lg font-bold wide transition-colors group-hover:text-laser-deep">{r.title}</span>
                      <span className="readout text-ink-soft">
                        {String(count).padStart(2, "0")} {count === 1 ? "scan" : "scans"}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <p aria-hidden="true" className="readout mt-10 hidden text-center text-ink-soft md:block">
          move your cursor over the cloud to scan it
        </p>
      </div>
    </section>
  );
}
