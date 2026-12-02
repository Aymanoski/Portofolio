# Mohamed Ayman: portfolio

Single-page portfolio built as a **live lidar scan**: one point cloud sits
behind the whole site, swept by a scanner beam, and re-forms into a scan of
each project as you scroll.

## Stack

- Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS 3
- Framer Motion for UI motion, Lenis for smooth scrolling
- three.js (lazy-loaded) for the point cloud: `src/components/PointCloud.tsx`
- Self-hosted fonts via Fontsource: Archivo Variable (width axis) and JetBrains Mono

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Where things live

```
src/
├── content/site.ts          # ALL content: person, projects, record, stack
├── lib/
│   ├── shapes.ts            # procedural point-cloud "scans", one per object
│   └── scan.ts              # tiny store: cloud → HUD readouts
├── app/
│   ├── layout.tsx           # fonts, metadata, smooth scroll
│   ├── page.tsx             # section order, cloud, HUD
│   ├── globals.css          # tokens, survey ground, .wide, .readout, .bay, .sheet
│   └── icon.svg
├── components/
│   ├── PointCloud.tsx       # the scanner (three.js shader points, morphs, beam)
│   ├── Hud.tsx              # crop marks + live readouts
│   ├── Decipher.tsx         # text that resolves from scanner noise
│   ├── Diagram.tsx          # auto-laid-out signal paths for case files
│   ├── SmoothScroll.tsx     # Lenis
│   ├── Navbar.tsx, Footer.tsx
│   └── sections/            # Hero, About, Projects (bays + case file),
│                            # Experience (record), Skills (stack), Contact
```

## Adding content

Everything is data-driven from `src/content/site.ts`.

- **New project:** add an entry to `projects` with `register` set to
  `research`, `systems` or `product`. `featured: true` gives it a full scan bay;
  add a `diagram` (nodes with `x`/`y` in 0–100, plus edges) for its case file.
  Nodes that share an `x` form one column.
- **Its own scan shape:** add a generator in `src/lib/shapes.ts` under the same
  id as the project `slug` and add the id to `shapeIds`. Without one, the bay
  uses the shared lattice.
- **New chapter:** add to `record` (oldest first).
- **New skill:** add to a family in `lexicon`, with `seen` naming where you used it.

## Accessibility and motion

`prefers-reduced-motion` gets a complete static page: the cloud holds still with
no sweep, morphs are instant, text doesn't resolve and smooth scroll is off.
The hero name is real DOM text; it shows until the cloud has formed, and stays
if WebGL is unavailable.
