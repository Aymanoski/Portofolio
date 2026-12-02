"use client";

import { useRef } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { record } from "@/content/site";

/**
 * The record as a scan log: one entry per chapter, oldest first, with the
 * scanner's progress line running down the margin as you read.
 */
export default function Experience() {
  const list = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: list, offset: ["start 0.7", "end 0.5"] });
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });

  return (
    <section
      id="record"
      data-shape="helix"
      data-slot="right"
      data-label="scanning  record"
      data-fade="0.3"
      aria-labelledby="record-title"
      className="relative px-6 py-[16vh] sm:px-10"
    >
      <div className="mx-auto max-w-bay">
        <h2 id="record-title" className="text-[clamp(3.4rem,10vw,6rem)] font-extrabold leading-[0.85] wide">
          Record
        </h2>
        <div className="ruler mt-8 md:w-1/2" aria-hidden="true" />

        <ol ref={list} className="relative mt-12 md:w-1/2">
          <span aria-hidden="true" className="absolute bottom-0 left-[7px] top-0 w-px bg-[var(--rule-strong)]" />
          <motion.span aria-hidden="true" style={{ scaleY: progress }} className="absolute bottom-0 left-[6px] top-0 w-[3px] origin-top bg-laser" />
          {record.map((e, i) => (
            <motion.li
              key={`${e.when}-${e.title}`}
              initial={{ x: 20 }}
              whileInView={{ x: 0 }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ duration: 0.8, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="relative grid grid-cols-[auto_1fr] gap-x-8 pb-12 pl-10"
            >
              <span aria-hidden="true" className="absolute left-0 top-2 h-[15px] w-[15px] border-[1.5px] border-ink bg-ground" />
              <p className="sheet col-span-2 -ml-2 inline-block w-fit px-2 text-[2.6rem] font-extrabold leading-none wide tabular">{e.when}</p>
              <div className="sheet col-span-2 mt-3 max-w-[42ch] px-2 py-1">
                <h3 className="text-xl font-bold">{e.title}</h3>
                <p className="readout mt-1 text-ink-soft">{e.where.toLowerCase()}</p>
                <p className="mt-2 text-ink-soft">{e.line}</p>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
