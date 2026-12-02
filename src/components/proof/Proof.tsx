"use client";

import dynamic from "next/dynamic";
import type { Project } from "@/content/site";

const loading = () => <div className="h-[24rem] animate-pulse bg-[var(--rule)]" />;

// Each proof ships only when its case file opens.
const proofs = {
  erp: { title: "Replay the benchmark", C: dynamic(() => import("./ErpReplay"), { ssr: false, loading }) },
  thesis: { title: "Scrub through ten real days", C: dynamic(() => import("./ForecastScrubber"), { ssr: false, loading }) },
  kalybr: { title: "The live product", C: dynamic(() => import("./LiveSite").then((m) => () => <m.default url="https://kalybr.io" label="Kalybr" />), { ssr: false, loading }) },
  pacyr: { title: "How it plays", C: dynamic(() => import("./PacyrConcept"), { ssr: false, loading }) },
  eventsync: { title: "Walk through it", C: dynamic(() => import("./EventSyncTour"), { ssr: false, loading }) },
  aot: { title: "Defend Utopia: the original engine, in 3D", C: dynamic(() => import("./TitanDefense"), { ssr: false, loading }) },
};

export default function Proof({ kind }: { kind: NonNullable<Project["proof"]> }) {
  const { title, C } = proofs[kind];
  return (
    <section aria-label={title} className="mt-10">
      <h3 className="mb-4 flex items-center gap-3 text-xl font-bold wide">
        <span className="h-2 w-2 animate-pulse bg-laser" aria-hidden="true" />
        {title}
      </h3>
      <C />
    </section>
  );
}
