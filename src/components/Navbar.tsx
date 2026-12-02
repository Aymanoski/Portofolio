"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { person } from "@/content/site";
import { lenis } from "./SmoothScroll";

const links = [
  { label: "Work", href: "#research", match: ["research", "systems", "product"] },
  { label: "Record", href: "#record", match: ["record"] },
  { label: "Stack", href: "#lexicon", match: ["lexicon"] },
  { label: "Contact", href: "#contact", match: ["contact"] },
];

export default function Navbar() {
  const [active, setActive] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ["research", "systems", "product", "record", "lexicon", "contact"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (open) lenis?.stop();
    else lenis?.start();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div
        className="sheet absolute inset-0 transition-opacity duration-500"
        style={{ opacity: scrolled ? 1 : 0, boxShadow: scrolled ? "0 1px 0 var(--rule)" : "none" }}
      />
      <nav className="relative mx-auto flex h-16 max-w-bay items-center justify-between px-6 sm:px-10">
        <a href="#top" className="group flex items-center gap-3 no-underline" aria-label={`${person.name}, back to top`}>
          <span className="bay flex h-9 w-9 items-center justify-center text-[0.8rem] font-extrabold wide [--tick:7px]">MA</span>
          <span className="hidden text-[0.95rem] font-semibold sm:inline">{person.name}</span>
        </a>

        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => {
            const on = l.match.includes(active);
            return (
              <li key={l.href}>
                <a
                  href={l.href}
                  aria-current={on ? "true" : undefined}
                  className={`relative block px-4 py-2 text-[0.95rem] no-underline transition-colors duration-300 ${on ? "text-ink" : "text-ink-soft hover:text-ink"}`}
                >
                  {l.label}
                  {on && (
                    <motion.span
                      layoutId="nav-mark"
                      className="absolute inset-x-4 -bottom-0.5 h-[2px] bg-laser"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                </a>
              </li>
            );
          })}
        </ul>

        <a href={`mailto:${person.email}`} className="btn btn-line hidden !min-h-[2.4rem] !px-4 text-sm md:inline-flex">
          Email me
        </a>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          className="relative z-50 flex h-11 w-11 items-center justify-center md:hidden"
        >
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          <span aria-hidden="true" className="relative block h-3 w-6">
            <span className={`absolute left-0 h-[1.5px] w-6 bg-ink transition-transform duration-500 ease-out-expo ${open ? "top-1/2 rotate-45" : "top-0"}`} />
            <span className={`absolute left-0 h-[1.5px] w-6 bg-ink transition-transform duration-500 ease-out-expo ${open ? "top-1/2 -rotate-45" : "top-full"}`} />
          </span>
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-40 flex flex-col justify-end bg-ground px-6 pb-12 md:hidden"
          >
            <ul>
              {links.map((l, i) => (
                <motion.li
                  key={l.href}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.12 + i * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="border-b border-[var(--rule)]"
                >
                  <a href={l.href} onClick={() => setOpen(false)} className="block py-4 text-5xl font-extrabold no-underline wide">
                    {l.label}
                  </a>
                </motion.li>
              ))}
            </ul>
            <a href={`mailto:${person.email}`} className="btn btn-laser mt-10 justify-center">
              Email me
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
