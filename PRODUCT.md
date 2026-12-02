# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Two audiences, weighted equally:
- Hiring managers and engineering leads screening for AI / agent engineering roles (and adjacent full-stack roles). They skim fast, want proof of depth, and decide in under a minute whether to read further.
- Startup founders and clients looking for an engineer who can take a product from blank repo to real users, end to end.

## Product Purpose
Personal portfolio of Mohamed Ayman Badr, a Cairo-based engineer. It exists to make one person legible and memorable: what he builds, how deep he goes, and how to reach him. Success means a visitor leaves knowing he is an AI + full-stack engineer who ships, has seen at least one project in detail, and has a one-click way to contact him.

## Positioning
AI + full-stack engineer. He works both sides of the line most engineers stay on: research-grade ML (A+ thesis on a wind-aware graph transformer for air-quality forecasting; a tool-using ERP agent that beat plain chat 20/20 vs 14/20 in a fair benchmark) and production product engineering as a founding engineer (Kalybr) and CTO (Pacyr), across web, mobile and backend.

## Operating Context
Visitors arrive from a CV, LinkedIn, GitHub (Aymanoski) or a direct link, mostly on desktop during screening, often on mobile from a message. Deployed on Vercel at mohamedbadrportfolio.vercel.app.

## Capabilities and Constraints
- Existing stack: Next.js 14 App Router, React 18, TypeScript, Tailwind 3, Framer Motion, Lucide. The owner approved adding heavier front-end tooling (WebGL/three.js, GSAP, smooth scroll) with lazy loading and a reduced-motion fallback.
- This pass is UI-first: the layout must act as a durable placeholder that a later content pass fills. Content structures (projects, timeline, skills) must be data-driven so entries can be added without touching layout.
- Contact: email mohamedayman.dev1@gmail.com, LinkedIn linkedin.com/in/mohamed-aymanbadr, GitHub github.com/Aymanoski.

## Brand Commitments
- Name as displayed: Mohamed Ayman (full name Mohamed Ayman Badr).
- Professional deliverables in English.

## Evidence on Hand
Real, citable: Kalybr (founding engineer, 60+ .NET endpoints, SignalR real-time, Next.js + Expo clients, MVP live); Pacyr (CTO, gamified social running, Expo monorepo); ERP AI agent demo (3 tools, 20/20 vs plain chat); TF-GT-SegMoE thesis (A+, test MAE 19.378 µg/m³, 14% over GCN-LSTM, 12 Beijing stations); Lasso (native ARM64 Windows process manager in C#); EventSync, Car Dealership microservices, Telecom CRM, AOT tower defense; GUC B.Sc. CS&E, GPA 3.6; IBM Full Stack certificate.
Absent and not to be fabricated: testimonials, client logos, employer endorsements, live URLs for most projects, project screenshots (none in repo yet).

## Product Principles
1. Prove, don't claim: show the work doing its job (numbers, mechanisms, architecture) rather than adjectives.
2. Two depths at once: a 30-second skim must work for a recruiter; a 5-minute read must reward an engineer.
3. Every section is a container for more content later; nothing in the layout depends on a fixed number of items.
4. Spectacle serves legibility: motion and effects must never hide content or slow the first read.

## Accessibility & Inclusion
Respect prefers-reduced-motion with a fully static, complete page; keyboard-navigable; WCAG AA contrast.
