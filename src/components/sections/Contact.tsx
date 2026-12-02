"use client";

import { useState } from "react";
import { Check, Copy, Github, Linkedin, Phone } from "lucide-react";
import Decipher from "@/components/Decipher";
import { person } from "@/content/site";

/** Closing: the cloud becomes a ring, and the address sits inside it. */
export default function Contact() {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(person.email);
      setFailed(false);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setFailed(true);
    }
  };

  return (
    <section
      id="contact"
      data-shape="portal"
      data-slot="center"
      data-label="scanning  open channel"
      data-fade="0.35"
      aria-labelledby="contact-title"
      className="relative flex min-h-[100svh] items-center px-6 py-[12vh] sm:px-10"
    >
      <div className="mx-auto w-full max-w-2xl text-center">
        <h2 id="contact-title" className="text-[clamp(3.4rem,10vw,6rem)] font-extrabold leading-[0.85] wide">
          Write to me
        </h2>
        <p className="mx-auto mt-6 max-w-[42ch] text-[1.1rem]">
          Open to AI and full-stack roles, and to founders who need something built from the first commit.
        </p>
        <a
          href={`mailto:${person.email}`}
          className="mt-10 inline-block break-all text-[clamp(1.3rem,3.6vw,2.4rem)] font-bold no-underline decoration-laser decoration-[3px] underline-offset-[0.25em] wide hover:underline"
        >
          <Decipher text={person.email} stagger={14} nowrap={false} />
        </a>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <a href={`mailto:${person.email}`} className="btn btn-laser">
            Email me
          </a>
          <button type="button" onClick={copy} className="btn btn-line" aria-live="polite">
            {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
            {copied ? "Copied" : failed ? "Copy failed, select the address above" : "Copy address"}
          </button>
        </div>
        <ul className="mt-12 flex flex-wrap justify-center gap-x-8 gap-y-3">
          <li>
            <a href={person.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 no-underline hover:text-laser-deep">
              <Linkedin size={17} aria-hidden="true" /> LinkedIn
            </a>
          </li>
          <li>
            <a href={person.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 no-underline hover:text-laser-deep">
              <Github size={17} aria-hidden="true" /> GitHub
            </a>
          </li>
          <li>
            <a href={person.phone.href} className="inline-flex items-center gap-2 no-underline hover:text-laser-deep">
              <Phone size={17} aria-hidden="true" /> <span className="tabular">{person.phone.display}</span>
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
