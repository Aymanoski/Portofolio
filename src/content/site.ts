/**
 * All portfolio content lives here. Layout components only read from this
 * file, so adding a project, a record entry or a skill never touches layout.
 */

export type RegisterId = "research" | "systems" | "product";

export type DiagramNode = { id: string; label: string; x: number; y: number };
export type Diagram = { nodes: DiagramNode[]; edges: [string, string][] };

export type Project = {
  slug: string;
  register: RegisterId;
  title: string;
  role: string;
  period: string;
  summary: string;
  problem: string;
  approach: string;
  results: { value: string; label: string }[];
  stack: string[];
  links?: { github?: string; live?: string };
  featured?: boolean;
  diagram?: Diagram;
  /** Which live proof the case file embeds. */
  proof?: "erp" | "thesis" | "kalybr" | "pacyr" | "eventsync" | "aot";
  /** What Mohamed personally built. */
  built?: string[];
  /** Decisions worth defending, with their trade-offs. */
  decisions?: { title: string; body: string }[];
  next?: string;
};

export const person = {
  name: "Mohamed Ayman",
  first: "Mohamed",
  last: "Ayman",
  fullName: "Mohamed Ayman Badr",
  role: "AI and full-stack engineer",
  intro:
    "AI and full-stack engineer in Cairo. I train the models and build the products around them.",
  statement:
    "Most engineers pick a side of the line: research or product. I work both. I've built a graph transformer that forecasts a city's air, an agent that answers from a company's own data, and the apps, APIs and real-time systems that put that kind of work in people's hands.",
  facts: [
    { label: "Based in", value: "New Cairo, Egypt" },
    { label: "Studying", value: "B.Sc. Computer Science & Engineering, German University in Cairo" },
    { label: "Now", value: "CTO at Pacyr" },
  ],
  email: "mohamedayman.dev1@gmail.com",
  phone: { display: "+20 109 557 4594", href: "tel:+201095574594" },
  github: "https://github.com/Aymanoski",
  linkedin: "https://linkedin.com/in/mohamed-aymanbadr",
};

export const registers: {
  id: RegisterId;
  title: string;
  line: string;
}[] = [
  {
    id: "research",
    title: "Research",
    line: "Models that read the world: forecasting, agents and honest evaluation.",
  },
  {
    id: "systems",
    title: "Systems",
    line: "Software that has to stay up: APIs, services and native tooling.",
  },
  {
    id: "product",
    title: "Product",
    line: "Things people use, taken from a blank repo to real users.",
  },
];

export const projects: Project[] = [
  // ── Research ────────────────────────────────────────────────
  {
    slug: "tf-gt-segmoe",
    proof: "thesis",
    built: [
      "The full research pipeline: preprocessing, windowing, the wind-aware graph builder, training and evaluation harness",
      "63+ architecture and training variants, each run against the same chronological 70/15/15 split",
      "A 65-page thesis with ablations, per-station and per-horizon analysis",
    ],
    decisions: [
      {
        title: "Rebuild the graph every window",
        body: "A fixed distance graph assumes pollution spreads the same way every hour. Mixing a distance prior with a wind-driven adjacency, recomputed per window with a learnable blend, cut MAE by 0.864 on its own.",
      },
      {
        title: "Anchor to the last reading",
        body: "A learnable persistence residual gate lets the model predict the change rather than the level. It was the largest single gain in the ablation (−0.562 MAE).",
      },
      {
        title: "Say no to what didn't hold up",
        body: "Huber loss, AdamW, learnable adjacency, RevIN, iTransformer and a dozen more were tried and dropped when they collapsed the wind weighting or overfit the validation season. Gains under ~0.1 MAE were treated as ties.",
      },
    ],
    next: "An oracle run with future weather shows about 2.1 MAE of headroom, mostly at 6 hours. Feeding a real weather forecast in is the next step.",
    register: "research",
    featured: true,
    title: "TF-GT-SegMoE",
    role: "Bachelor thesis, graded A+",
    period: "2026",
    summary:
      "A temporal-first graph transformer that forecasts PM2.5 six hours ahead across 12 Beijing monitoring stations, using a wind-aware graph rebuilt every window.",
    problem:
      "Pollution travels with the wind, so forecasting each station on its own misses how neighbouring stations push on one another.",
    approach:
      "Each station's 24-hour history is encoded by a Transformer, mixed spatially by a graph attention network over an adjacency recomputed from live wind speed and direction, then passed through a learnable persistence gate and a soft-routed two-expert head trained with an MSE + extreme-value loss.",
    results: [
      { value: "14%", label: "better than a GCN-LSTM baseline" },
      { value: "19.378", label: "test MAE in µg/m³" },
      { value: "6 h", label: "forecast horizon across 12 stations" },
    ],
    stack: ["Python", "PyTorch", "Graph attention", "Transformers", "Time series"],
    diagram: {
      nodes: [
        { id: "s", label: "12 stations", x: 8, y: 50 },
        { id: "t", label: "Temporal encoder", x: 30, y: 50 },
        { id: "w", label: "Wind graph", x: 52, y: 20 },
        { id: "g", label: "Graph attention", x: 52, y: 62 },
        { id: "m", label: "Expert head", x: 74, y: 50 },
        { id: "o", label: "PM2.5 +6h", x: 93, y: 50 },
      ],
      edges: [
        ["s", "t"],
        ["t", "g"],
        ["w", "g"],
        ["g", "m"],
        ["m", "o"],
      ],
    },
  },
  {
    slug: "erp-agent",
    proof: "erp",
    built: [
      "The agent loop and all three tools, from a synthetic ERP database with 14,600 days of sales",
      "A 20-question benchmark in four buckets, an LLM grader, and a fair rerun that gave plain chat every table",
      "A planted prompt injection in a supplier's notes, to prove the agent treats data as data",
    ],
    decisions: [
      {
        title: "SQL that cannot hurt anything",
        body: "The database opens read-only, only SELECT is allowed, every query gets a LIMIT and a 5-second timeout. The model can explore freely because it cannot write.",
      },
      {
        title: "Forecasts that admit doubt",
        body: "forecast_demand returns an 8-week backtest MAPE with every forecast, so the agent can say how much to trust a number instead of presenting a guess as fact.",
      },
      {
        title: "A benchmark that is fair to the other side",
        body: "The first comparison gave plain chat a CSV slice and it scored 2/20. That was not fair, so the rerun gave it the full tables and policies. The agent still won 20/20 to 14/20, at a fraction of the latency.",
      },
    ],
    next: "Postgres with pgvector, read-only database roles, permissions mirrored from the ERP, and a 4-week shadow-mode pilot next to real planners.",
    register: "research",
    featured: true,
    title: "ERP agent",
    role: "Tool-using LLM agent with an evaluation suite",
    period: "2026",
    summary:
      "An agent that answers business questions from an ERP's own data with three tools: read-only SQL, demand forecasting and policy search.",
    problem:
      "Chat models asked about company data either guess or need the whole database pasted in, and both produce confident wrong answers.",
    approach:
      "The model plans and calls tools: a SELECT-only SQL runner with limits and timeouts, Holt-Winters forecasting with a backtest, and retrieval over company policies. A planted prompt injection in the data tests that it holds up.",
    results: [
      { value: "20/20", label: "correct in a fair, equal-data benchmark" },
      { value: "14/20", label: "for plain chat on the same data" },
      { value: "0", label: "hallucinated numbers, against 9 for plain chat" },
    ],
    stack: ["Python", "SQLite", "statsmodels", "sentence-transformers", "LLM tool calling"],
    diagram: {
      nodes: [
        { id: "q", label: "Question", x: 8, y: 50 },
        { id: "a", label: "Agent", x: 32, y: 50 },
        { id: "sql", label: "run_sql", x: 60, y: 16 },
        { id: "fc", label: "forecast_demand", x: 60, y: 50 },
        { id: "rag", label: "search_policies", x: 60, y: 84 },
        { id: "r", label: "Answer", x: 92, y: 50 },
      ],
      edges: [
        ["q", "a"],
        ["a", "sql"],
        ["a", "fc"],
        ["a", "rag"],
        ["sql", "r"],
        ["fc", "r"],
        ["rag", "r"],
      ],
    },
  },

  // ── Systems ─────────────────────────────────────────────────
  {
    slug: "car-dealership",
    register: "systems",
    title: "Car dealership platform",
    role: "Cloud-native microservices",
    period: "2024",
    summary:
      "React, Django and Node.js services with three-role auth and a 500-listing inventory, containerised and deployed through CI/CD.",
    problem: "Dealerships need inventory and transactions in one affordable, multi-role system.",
    approach:
      "Independent services in Docker, orchestrated on Kubernetes and deployed to IBM Code Engine with a full CI/CD pipeline.",
    results: [
      { value: "~80%", label: "faster deployments" },
      { value: "500+", label: "listings managed" },
      { value: "3", label: "services on Kubernetes" },
    ],
    stack: ["React", "Django", "Node.js", "MongoDB", "Docker", "Kubernetes"],
    links: { github: "https://github.com/Aymanoski/xrwvm-fullstack_developer_capstone" },
  },
  {
    slug: "telecom-crm",
    register: "systems",
    title: "Telecom CRM",
    role: "Layered ASP.NET system",
    period: "2024",
    summary:
      "Subscriber lifecycle, plans, billing alerts and three-level access control over 1,000+ records.",
    problem: "Operators need one auditable place for subscribers, plans and payments.",
    approach: "ASP.NET 8 and MySQL in a clean layered architecture with an admin dashboard.",
    results: [
      { value: "1,000+", label: "subscriber records" },
      { value: "3", label: "permission levels" },
    ],
    stack: ["ASP.NET 8", "C#", "MySQL"],
    links: { github: "https://github.com/Aymanoski/Telecom_Database" },
  },

  // ── Product ─────────────────────────────────────────────────
  {
    slug: "pacyr",
    proof: "pacyr",
    built: [
      "The technical direction and architecture as CTO",
      "A pnpm and Turborepo monorepo: two Expo apps, a Next.js site, shared tokens, UI, domain logic and mock data",
      "The game systems in code: XP and levels, streaks with freezes, weekly tiers, crews and fantasy squads",
    ],
    decisions: [
      {
        title: "One codebase, three products",
        body: "Runner app, club-organiser app and landing site share design tokens, components and domain rules, so a change to how XP works lands everywhere at once.",
      },
      {
        title: "Arabic from the first screen",
        body: "Layouts use logical start and end instead of left and right from day one, so right-to-left is a setting, not a rewrite.",
      },
      {
        title: "Paying never buys points",
        body: "Pro adds tools and insight, never progress. A league only means something if everyone earned their place in it.",
      },
    ],
    register: "product",
    featured: true,
    title: "Pacyr",
    role: "CTO",
    period: "2026 to now",
    summary:
      "A gamified social running platform: XP, streaks, crews and weekly leagues, with runner and club-organiser apps built from one shared monorepo.",
    problem:
      "Running apps track you alone. Clubs and friends who run together have nothing that makes the week a shared game.",
    approach:
      "A pnpm and Turborepo monorepo shares tokens, UI, domain logic and data between two Expo apps and a Next.js site, with RTL-safe layouts from day one.",
    results: [
      { value: "2", label: "native apps from one codebase" },
      { value: "50", label: "levels in the core game" },
      { value: "RTL", label: "ready from the first screen" },
    ],
    stack: ["Expo", "React Native", "TypeScript", "Reanimated", "Skia", "Next.js"],
    diagram: {
      nodes: [
        { id: "t", label: "Tokens + UI", x: 10, y: 30 },
        { id: "d", label: "Domain + data", x: 10, y: 72 },
        { id: "rn", label: "Runner app", x: 62, y: 16 },
        { id: "or", label: "Organiser app", x: 62, y: 50 },
        { id: "l", label: "Landing site", x: 62, y: 84 },
        { id: "u", label: "Runners", x: 92, y: 50 },
      ],
      edges: [
        ["t", "rn"],
        ["t", "or"],
        ["t", "l"],
        ["d", "rn"],
        ["d", "or"],
        ["rn", "u"],
        ["or", "u"],
      ],
    },
  },
  {
    slug: "kalybr",
    proof: "kalybr",
    built: [
      "60+ REST endpoints in .NET with Clean Architecture and CQRS over PostgreSQL",
      "Real-time chat and notifications over two SignalR hubs",
      "The coach web app, the admin portal, and the client and coach mobile apps",
    ],
    decisions: [
      {
        title: "Create chats on the first message",
        body: "Chats used to be created eagerly on every client invite. Now the first message creates the chat and announces it over the notification hub, so empty chats never exist.",
      },
      {
        title: "Filter in memory when the database can't",
        body: "The Postgres driver could not translate recipe tag queries over jsonb. The handler projects just ids, names and tags, filters and paginates in memory, then fetches only the page it needs.",
      },
      {
        title: "Two portals, two sessions",
        body: "The admin portal uses its own auth cookies, routed by path, so an admin who is also a coach never has one session overwrite the other.",
      },
    ],
    register: "product",
    featured: true,
    title: "Kalybr",
    role: "Founding engineer",
    period: "2025 to 2026",
    summary:
      "A fitness coaching platform for coaches and clients on web and mobile, built from a blank repo to a live product on the web, App Store and Google Play.",
    problem:
      "Coaches and clients needed sessions, plans and live chat in one place across web and phone.",
    approach:
      "A .NET API over PostgreSQL with SignalR hubs for live sync, and parallel Next.js and Expo clients, shipped in one three-month sprint.",
    results: [
      { value: "60+", label: "REST endpoints" },
      { value: "3", label: "months to a live MVP" },
      { value: "4+", label: "iterations from beta feedback" },
    ],
    stack: [".NET 9", "ASP.NET Core", "PostgreSQL", "SignalR", "Next.js", "React Native", "Expo", "AWS"],
    diagram: {
      nodes: [
        { id: "w", label: "Next.js web", x: 10, y: 28 },
        { id: "m", label: "Expo mobile", x: 10, y: 72 },
        { id: "h", label: "SignalR hubs", x: 40, y: 50 },
        { id: "a", label: ".NET API", x: 66, y: 50 },
        { id: "p", label: "PostgreSQL", x: 92, y: 50 },
      ],
      edges: [
        ["w", "h"],
        ["m", "h"],
        ["h", "a"],
        ["a", "p"],
      ],
    },
  },
  {
    slug: "eventsync",
    proof: "eventsync",
    built: [
      "The events views, frontend and backend, including the event office's own view and privileges",
      "Polls and voting, role-based event restrictions and the professor filter",
      "The loyalty points system: earning on payment, a wallet, and redeeming points (about 1,150 lines across the stack)",
    ],
    register: "product",
    title: "EventSync",
    role: "Full-stack, 10-person team",
    period: "2025",
    summary:
      "A role-aware campus events hub for GUC: workshops, trips, bazaars and conferences with approvals, payments and loyalty points.",
    problem: "Students, staff, vendors and admins coordinated events across scattered tools.",
    approach: "Next.js 14, Express and MongoDB with JWT, role-based routing, Stripe and Cloudinary.",
    results: [
      { value: "6", label: "user roles" },
      { value: "4", label: "event types with approval flows" },
    ],
    stack: ["Next.js", "TypeScript", "Express", "MongoDB", "Stripe"],
    links: { github: "https://github.com/Advanced-Computer-Lab-2025/EventSync" },
  },
  {
    slug: "aot",
    register: "product",
    proof: "aot",
    title: "Attack on Titan: Utopia",
    role: "Turn-based tower defense, Java OOP",
    period: "2023",
    summary:
      "A turn-based lane defense in Java and JavaFX: titans march on the walls of Utopia District, and the player spends resources on four kinds of wall weapons to hold three lanes (five on Hard) through three escalating battle phases.",
    problem:
      "Model a game with many kinds of attackers, defenders and rules so that adding a titan or a weapon never means rewriting the battle loop, and prove it against a large hidden test suite.",
    approach:
      "Everything that fights speaks through small interfaces: Attacker, Attackee and Mobil, with default methods for attack, damage and movement. Abstract Titan and Weapon classes hold the shared state; each subclass overrides only the rule that makes it different. Stats live in CSV files read by a DataLoader into registries, and a WeaponFactory builds weapons from them. Lanes sit in a priority queue ordered by danger, so each turn's titans go to the least defended lane, and every lane keeps its titans in a priority queue by distance so weapons always see the nearest first.",
    built: [
      "The battle engine: the turn loop (move, weapons fire, titans strike, spawn, re-rank lanes), three phases and the doubling waves after turn 30",
      "Four titan classes with their own overrides: Abnormal strikes twice, Armored takes a quarter of every hit, Colossal gains speed every step",
      "Four weapons with distinct targeting: Anti Titan Shell pierces the five nearest, Long Range Spear picks off the closest, Wall Spread Cannon hits everything 20 to 50 away, Proximity Trap fires only at titans at the wall",
      "CSV-driven registries, a weapon factory, custom exceptions for bad lanes, short funds and malformed data, and the JavaFX screens for Easy and Hard",
    ],
    decisions: [
      {
        title: "Behaviour lives in overrides",
        body: "A new titan is one subclass that overrides one method. ArmoredTitan only overrides takeDamage, ColossalTitan only move, AbnormalTitan only attack. The battle loop never checks a type.",
      },
      {
        title: "Priority queues as the game's judgement",
        body: "Lanes are ranked by summed danger level and titans by distance. Spawning into the least dangerous lane and firing at the nearest titan both fall out of the data structures instead of extra logic.",
      },
      {
        title: "Data, not code, for balance",
        body: "Health, damage, height, speed, bounty and danger come from titans.csv and weapons.csv, so balancing the game is editing a spreadsheet, and the factory refuses purchases with typed exceptions instead of silent failures.",
      },
    ],
    results: [
      { value: "4", label: "titan classes, from 10 m Abnormals to 60 m Colossals" },
      { value: "4", label: "weapons, each with its own targeting rule" },
      { value: "3", label: "battle phases, ending in the Grumbling" },
    ],
    stack: ["Java", "JavaFX", "OOP", "Factory pattern", "Priority queues", "JUnit"],
    links: { github: "https://github.com/Aymanoski/AOT_game" },
    next: "The preview above reruns the original engine, ported line for line to TypeScript, inside a 3D scene; the 2023 JavaFX screens were simple image panes.",
  },
];

/** Chronological record, oldest first. */
export const record: {
  when: string;
  title: string;
  where: string;
  line: string;
}[] = [
  {
    when: "2022",
    title: "B.Sc. Computer Science & Engineering",
    where: "German University in Cairo",
    line: "GPA 3.6. Graduating 2027.",
  },
  {
    when: "2024",
    title: "IBM Full Stack Developer",
    where: "IBM, professional certificate",
    line: "Cloud-native apps, Docker, Kubernetes, CI/CD.",
  },
  {
    when: "2025",
    title: "Founding engineer",
    where: "Kalybr",
    line: "Blank repo to live MVP across web, mobile and API.",
  },
  {
    when: "2026",
    title: "Bachelor thesis, A+",
    where: "Supervised by Dr. Tamer Mostafa",
    line: "Wind-aware graph transformer for air quality.",
  },
  {
    when: "2026",
    title: "CTO",
    where: "Pacyr",
    line: "Leading the build of a social running platform.",
  },
];

/** Skills grouped into families; each sign notes where it was used. */
export const lexicon: { code: string; family: string; signs: { name: string; seen?: string }[] }[] = [
  {
    code: "A",
    family: "AI and data",
    signs: [
      { name: "LLM agents and tool calling", seen: "ERP agent" },
      { name: "Retrieval (RAG)", seen: "ERP agent" },
      { name: "Graph neural networks", seen: "Thesis" },
      { name: "Transformers", seen: "Thesis" },
      { name: "Time-series forecasting", seen: "Thesis, ERP agent" },
      { name: "Model evaluation", seen: "ERP agent" },
    ],
  },
  {
    code: "B",
    family: "Frontend",
    signs: [
      { name: "React", seen: "Kalybr, EventSync" },
      { name: "Next.js", seen: "Kalybr, Pacyr" },
      { name: "TypeScript", seen: "every project here" },
      { name: "Tailwind, MUI, shadcn/ui" },
    ],
  },
  {
    code: "C",
    family: "Mobile",
    signs: [
      { name: "React Native", seen: "Kalybr, Pacyr" },
      { name: "Expo", seen: "Pacyr" },
      { name: "Reanimated and Skia", seen: "Pacyr" },
    ],
  },
  {
    code: "D",
    family: "Backend",
    signs: [
      { name: "ASP.NET", seen: "Kalybr, Telecom CRM" },
      { name: "Node.js and Express", seen: "EventSync" },
      { name: "Django and Flask" },
      { name: "SignalR, WebSockets", seen: "Kalybr" },
    ],
  },
  {
    code: "E",
    family: "Data stores",
    signs: [
      { name: "PostgreSQL", seen: "Kalybr" },
      { name: "MySQL", seen: "Telecom CRM" },
      { name: "MongoDB", seen: "EventSync" },
      { name: "SQLite", seen: "ERP agent" },
    ],
  },
  {
    code: "F",
    family: "Cloud and delivery",
    signs: [
      { name: "Docker and Kubernetes", seen: "Car dealership" },
      { name: "CI/CD pipelines" },
      { name: "Vercel, Azure, IBM Cloud" },
    ],
  },
  {
    code: "G",
    family: "Languages",
    signs: [
      { name: "TypeScript and JavaScript" },
      { name: "Python" },
      { name: "C# and .NET" },
      { name: "Java and C++" },
    ],
  },
];

export const spoken = [
  { lang: "Arabic", level: "native" },
  { lang: "English", level: "fluent" },
  { lang: "German", level: "intermediate" },
];
