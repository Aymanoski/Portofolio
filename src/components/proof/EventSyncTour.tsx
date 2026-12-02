"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";

/** Real screens from the EventSync build, walked through one role at a time. */

const roles = {
  student: {
    label: "Student",
    steps: [
      ["home", "Home: campus life at a glance"],
      ["home2", "Courts, active students and monthly events"],
      ["events", "Every upcoming event, filterable by type"],
      ["events2", "Search, date and sort filters over event cards"],
      ["workshop", "A workshop page with venue and schedule"],
      ["workshop2", "Register, see professors and price"],
      ["workshop3", "Day-by-day agenda"],
      ["workshop4", "Venue, facilities and ratings"],
      ["courts", "Booking a sports court"],
      ["gym", "Gym classes"],
      ["home3", "Polls and the loyalty program"],
    ],
  },
  vendor: {
    label: "Vendor",
    steps: [
      ["booth", "Applying for a booth"],
      ["booth2", "Picking a spot on the interactive bazaar map"],
      ["booth3", "Registering the people who will staff it"],
    ],
  },
  office: {
    label: "Events office",
    steps: [
      ["analytics", "Revenue by event type"],
      ["analytics2", "Filtering the revenue report"],
    ],
  },
} as const;
type Role = keyof typeof roles;

export default function EventSyncTour() {
  const [role, setRole] = useState<Role>("student");
  const [i, setI] = useState(0);
  const steps = roles[role].steps;
  const [file, caption] = steps[i];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Choose a role">
        {(Object.keys(roles) as Role[]).map((r) => (
          <button
            key={r}
            type="button"
            role="tab"
            aria-selected={r === role}
            onClick={() => {
              setRole(r);
              setI(0);
            }}
            className={`btn !min-h-[2.4rem] !px-4 text-sm ${r === role ? "bg-ink text-ground" : "btn-line"}`}
          >
            {roles[r].label}
          </button>
        ))}
      </div>

      <div className="mt-4 border-[1.5px] border-ink bg-white">
        <div className="flex items-center gap-3 border-b-[1.5px] border-ink bg-[var(--ground-lift)] px-3 py-2">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full border border-ink" />
            <span className="h-2.5 w-2.5 rounded-full border border-ink" />
            <span className="h-2.5 w-2.5 rounded-full border border-ink" />
          </span>
          <span className="readout flex-1 truncate text-ink-soft">eventsync / {roles[role].label.toLowerCase()}</span>
          <span className="readout text-ink-soft">
            {String(i + 1).padStart(2, "0")} of {String(steps.length).padStart(2, "0")}
          </span>
        </div>
        <div className="relative aspect-[1400/680] overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.img
              key={file}
              src={`/proof/eventsync/${file}.webp`}
              alt={caption}
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <p className="min-h-[1.5em] font-medium">{caption}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setI((v) => (v - 1 + steps.length) % steps.length)} className="flex h-10 w-10 items-center justify-center border-[1.5px] border-ink hover:bg-ink hover:text-ground">
            <ArrowLeft size={16} aria-hidden="true" />
            <span className="sr-only">Previous screen</span>
          </button>
          <button type="button" onClick={() => setI((v) => (v + 1) % steps.length)} className="flex h-10 w-10 items-center justify-center bg-laser hover:bg-[#ff6a3e]">
            <ArrowRight size={16} aria-hidden="true" />
            <span className="sr-only">Next screen</span>
          </button>
        </div>
      </div>
      <div className="mt-3 flex gap-1" aria-hidden="true">
        {steps.map((_, k) => (
          <span key={k} className={`h-[3px] flex-1 transition-colors ${k === i ? "bg-laser" : "bg-[var(--rule-strong)]"}`} />
        ))}
      </div>
    </div>
  );
}
