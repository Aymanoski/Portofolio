"use client";

import { motion } from "framer-motion";
import { lexicon, spoken } from "@/content/site";

/** The stack: each family a column, each tool with where it was actually used. */
export default function Skills() {
  return (
    <section
      id="lexicon"
      data-shape="sphere"
      data-slot="left"
      data-label="scanning  stack"
      data-fade="0.25"
      aria-labelledby="lexicon-title"
      className="relative px-6 py-[16vh] sm:px-10"
    >
      <div className="mx-auto grid max-w-bay md:grid-cols-12">
        <div className="md:col-span-8 md:col-start-5">
          <h2 id="lexicon-title" className="text-[clamp(3.4rem,10vw,6rem)] font-extrabold leading-[0.85] wide">
            Stack
          </h2>
          <p className="mt-5 max-w-[40ch] text-[1.1rem]">The tools I build with, grouped by family, each with where it was used.</p>
          <div className="ruler mt-8" aria-hidden="true" />

          <div className="mt-10 grid gap-px bg-[var(--rule)] sm:grid-cols-2">
            {lexicon.map((fam, fi) => (
              <motion.section
                key={fam.code}
                aria-labelledby={`fam-${fam.code}`}
                initial={{ y: 16 }}
                whileInView={{ y: 0 }}
                viewport={{ once: true, margin: "-5%" }}
                transition={{ duration: 0.7, delay: (fi % 2) * 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="sheet p-6 !shadow-none"
              >
                <h3 id={`fam-${fam.code}`} className="flex items-baseline justify-between gap-4">
                  <span className="text-xl font-bold wide">{fam.family}</span>
                  <span className="readout text-ink-soft">{String(fam.signs.length).padStart(2, "0")}</span>
                </h3>
                <ul className="mt-4">
                  {fam.signs.map((s) => (
                    <li key={s.name} className="group flex items-baseline justify-between gap-4 border-t border-[var(--rule)] py-2.5">
                      <span className="font-medium transition-colors group-hover:text-laser-deep">{s.name}</span>
                      {s.seen && <span className="readout shrink-0 text-right text-ink-soft">{s.seen.toLowerCase()}</span>}
                    </li>
                  ))}
                </ul>
              </motion.section>
            ))}
            <section aria-labelledby="spoken" className="sheet p-6 !shadow-none">
              <h3 id="spoken" className="text-xl font-bold wide">
                Spoken
              </h3>
              <ul className="mt-4">
                {spoken.map((l) => (
                  <li key={l.lang} className="flex items-baseline justify-between border-t border-[var(--rule)] py-2.5">
                    <span className="font-medium">{l.lang}</span>
                    <span className="readout text-ink-soft">{l.level}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </section>
  );
}
