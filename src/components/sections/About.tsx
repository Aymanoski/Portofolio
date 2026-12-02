"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, useReducedMotion, type MotionValue } from "framer-motion";
import { person } from "@/content/site";

/** The statement, resolved word by word as it passes the reading line. */
function Word({ word, i, total, progress, still }: { word: string; i: number; total: number; progress: MotionValue<number>; still: boolean }) {
  const start = i / total;
  const end = start + 1.5 / total;
  const opacity = useTransform(progress, [start, end], [0.28, 1]);
  return (
    <motion.span style={still ? undefined : { opacity }} className="inline-block">
      {word}&nbsp;
    </motion.span>
  );
}

export default function About() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.5"] });
  const words = person.statement.split(" ");

  return (
    <section
      id="about"
      data-shape="terrain"
      data-slot="left"
      data-label="scanning  terrain, new cairo"
      data-fade="0.35"
      aria-labelledby="about-title"
      className="relative px-6 py-[20vh] sm:px-10"
    >
      <div className="mx-auto grid max-w-bay md:grid-cols-12">
        <div className="md:col-span-7 md:col-start-6">
          <h2 id="about-title" className="sr-only">
            About
          </h2>
          <div ref={ref}>
            <p className="text-[clamp(1.6rem,3vw,2.5rem)] font-semibold leading-[1.18] tracking-[-0.015em]">
              {words.map((w, i) => (
                <Word key={i} word={w} i={i} total={words.length} progress={scrollYProgress} still={!!reduce} />
              ))}
            </p>
          </div>

          <dl className="mt-16 grid gap-px bg-[var(--rule)] sm:grid-cols-3">
            {person.facts.map((f) => (
              <div key={f.label} className="bg-ground p-5">
                <dt className="readout text-ink-soft">{f.label.toLowerCase()}</dt>
                <dd className="mt-2 font-medium leading-snug">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
