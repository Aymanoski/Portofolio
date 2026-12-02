---
name: Mohamed Ayman portfolio
description: Lidar Scan — one living point cloud, swept by a scanner, re-forming into each piece of work.
colors:
  survey-ground: "#e8eaec"
  survey-ground-deep: "#dde0e3"
  survey-ground-lift: "#f2f3f5"
  graphite: "#15171a"
  graphite-soft: "#5a6068"
  laser: "#ff4f1f"
  laser-deep: "#c8330b"
typography:
  display:
    fontFamily: "Archivo Variable, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(3.4rem, 10vw, 6rem)"
    fontWeight: 800
    lineHeight: 0.85
    letterSpacing: "-0.025em"
    fontVariation: "\"wdth\" 125"
  title:
    fontFamily: "Archivo Variable, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.8rem, 4.6vw, 4rem)"
    fontWeight: 800
    lineHeight: 0.95
    fontVariation: "\"wdth\" 125"
  body:
    fontFamily: "Archivo Variable, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
    fontVariation: "\"wdth\" 100"
  readout:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "\"tnum\""
rounded:
  none: "0px"
  control: "2px"
spacing:
  gutter-sm: "24px"
  gutter-lg: "40px"
  section: "16vh"
  container: "88rem"
components:
  button-primary:
    backgroundColor: "{colors.laser}"
    textColor: "{colors.graphite}"
    rounded: "{rounded.control}"
    height: "48px"
    padding: "0 20px"
  button-primary-hover:
    backgroundColor: "#ff6a3e"
  button-line:
    textColor: "{colors.graphite}"
    rounded: "{rounded.control}"
    height: "48px"
    padding: "0 20px"
  button-line-hover:
    backgroundColor: "{colors.graphite}"
    textColor: "{colors.survey-ground}"
  sheet:
    backgroundColor: "rgba(232,234,236,0.82)"
    rounded: "{rounded.none}"
---

# Design System: Mohamed Ayman portfolio

## Overview

**Creative North Star: "Lidar Scan"**

The page is a survey in progress. One point cloud of about 44,000 points on desktop and 16,000 on phones sits behind the whole site (`PointCloud.tsx`). Each section declares the object it wants scanned (`data-shape`) and where that object sits (`data-slot`). As the visitor scrolls, the cloud flies apart and re-forms into that object.

A scan beam sweeps the cloud every 5.6 seconds. Points under the beam light up in the lidar elevation ramp (turbo) and cool back to graphite behind it. The cursor is a handheld scanner: points near it push away and heat up.

The future here is light and scientific, not neon. The ground is pale survey paper, the ink is graphite, and the only colour comes from scanning. It is laser orange in the interface and the elevation ramp inside the cloud.

**Key characteristics:**
- One persistent cloud; sections change what it is, never add a second visual.
- Expanded heavy grotesk for anything named; monospace only for real readouts (counts, coordinates, IDs, dates).
- Crop marks frame anything under inspection: the viewport, scan bays, the case file, the logo.
- Colour means "being scanned". Nothing else is coloured.

## Colors

- **Survey ground #e8eaec** is the page, carrying faint registration crosses every 80px.
- **Graphite #15171a** is text and points. It has 14.9:1 contrast on the ground.
- **Graphite soft #5a6068** is secondary text, at 5.3:1.
- **Laser #ff4f1f** is a fill only. It is used for the primary button (graphite text on it is 5.5:1), the beam, progress bars and the active nav mark. It never appears as text on the ground. For small accents in text, use **laser deep #c8330b**.
- **The turbo elevation ramp** exists only inside the WebGL cloud.

## Typography

- **Archivo Variable** carries everything.
  - At `wdth 125` and weight 800 (`.wide`) it sets display and titles, with tight tracking. Display stays at or under 6rem.
  - At `wdth 100` and weight 400–600 it sets body and UI.
- **JetBrains Mono** (`.readout`) is used in lowercase for measurements and metadata: HUD readouts, scan counts, roles and periods under titles, and "used in" notes.

## Layout

- The container is 88rem.
- Each featured project is a full-viewport **scan bay**. The cloud takes one half (`data-slot` left or right) and the text sheet takes the other.
  - Every register starts with its cloud on the right, then alternates.
  - On phones the cloud rises into the top half and the sheet sits below it, at `pt-[50vh]`.
- Non-scan sections fade the cloud on phones (`data-fade`) so text stays primary.
- Register headers carry a `.ruler` scale bar under the title.

## Elevation & Depth

Depth lives in the cloud. Interface surfaces are flat paper:
- **`.sheet`:** frosted ground at 82% with a 14px blur and one soft drop. It is used where text crosses the cloud.
- **Case file:** a single long shadow.

There are no rounded cards and no stacked shadows.

## Shapes

Corners are square, and controls have a 2px radius. `.bay` draws crop-mark corners with background gradients. Diagram nodes are square-cornered boxes in monospace. The Record uses square markers on a vertical scan line.

## Components

- **PointCloud:** the shapes are generated in `src/lib/shapes.ts` and are deterministic. A morph eases each point with its own delay and a mid-flight bulge, and a retarget mid-morph snapshots the current positions, so nothing jumps. The cloud fits itself per slot. Reduced motion keeps the cloud static: no sweep and instant morphs.
- **Hud:** fixed viewport crop marks, plus live `pts`, `scan` and cursor `x`/`y` readouts and the current scan target. It is written to the DOM outside React.
- **Decipher:** text resolves from scanner noise (`░▒▓█` and digits) into its letters. The server renders plain text.
- **Diagram:** an auto-laid-out signal path that turns vertical below 560px. A laser bead travels along each edge.
- **Case file:** a portal-mounted dialog that shares a `layoutId` with its trigger. It traps focus and has "Next case".

## Do's and Don'ts

- **Do** route every new visual through the cloud: add a generator to `shapes.ts` and point a section at it.
- **Do** keep monospace for measured or catalogued values only.
- **Don't** colour anything that isn't being scanned. That rules out gradients, gradient text and extra accents.
- **Don't** put a label above a heading. Readout captions go under titles.
- **Don't** use a dark neon theme, glass panels as decoration, or glowing outlines. The future here is daylight and precise.
