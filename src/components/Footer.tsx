import { person } from "@/content/site";

export default function Footer() {
  return (
    <footer className="relative px-6 pb-12 sm:px-10">
      <div className="readout mx-auto flex max-w-bay flex-col items-center justify-between gap-3 border-t border-[var(--rule)] pt-5 text-ink-soft sm:flex-row">
        <p>
          © {new Date().getFullYear()} {person.fullName.toLowerCase()}
        </p>
        <a href="#top" className="no-underline hover:text-ink">
          back to the top
        </a>
      </div>
    </footer>
  );
}
