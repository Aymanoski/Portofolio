/**
 * Procedural "scans". Each generator fills exactly N points (x,y,z) describing
 * one object the cloud can become. Shapes are normalised so x spans [-1, 1];
 * the scene fits and places them per layout slot.
 */

export type ShapeId =
  | "name"
  | "terrain"
  | "tf-gt-segmoe"
  | "erp-agent"
  | "pacyr"
  | "kalybr"
  | "lattice"
  | "helix"
  | "sphere"
  | "portal";

export type Shape = { pos: Float32Array; halfH: number };

type V3 = [number, number, number];
type Emit = (x: number, y: number, z: number) => void;

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ── value noise for terrain ─────────────────────────────── */
function hash2(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
export function fbm(x: number, y: number) {
  let v = 0;
  let amp = 0.5;
  for (let i = 0; i < 5; i++) {
    v += amp * vnoise(x, y);
    x = x * 2.02 + 5.3;
    y = y * 2.02 + 1.7;
    amp *= 0.5;
  }
  return v;
}

/* ── primitive samplers ──────────────────────────────────── */
function sphere(emit: Emit, n: number, c: V3, r: number, r01: () => number, shell = true) {
  for (let i = 0; i < n; i++) {
    const u = r01() * 2 - 1;
    const t = r01() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const rr = shell ? r * (0.97 + r01() * 0.03) : r * Math.cbrt(r01());
    emit(c[0] + rr * s * Math.cos(t), c[1] + rr * u, c[2] + rr * s * Math.sin(t));
  }
}

function box(emit: Emit, n: number, c: V3, s: V3, r01: () => number) {
  const [sx, sy, sz] = s;
  const areas = [sy * sz, sy * sz, sx * sz, sx * sz, sx * sy, sx * sy];
  const tot = areas.reduce((a, b) => a + b, 0);
  for (let i = 0; i < n; i++) {
    let pick = r01() * tot;
    let f = 0;
    while (pick > areas[f]) pick -= areas[f++];
    const a = r01() - 0.5;
    const b = r01() - 0.5;
    let x = 0,
      y = 0,
      z = 0;
    if (f < 2) {
      x = (f === 0 ? -0.5 : 0.5) * sx;
      y = a * sy;
      z = b * sz;
    } else if (f < 4) {
      y = (f === 2 ? -0.5 : 0.5) * sy;
      x = a * sx;
      z = b * sz;
    } else {
      z = (f === 4 ? -0.5 : 0.5) * sz;
      x = a * sx;
      y = b * sy;
    }
    emit(c[0] + x, c[1] + y, c[2] + z);
  }
}

function cylinder(emit: Emit, n: number, c: V3, r: number, h: number, r01: () => number) {
  for (let i = 0; i < n; i++) {
    const t = r01() * Math.PI * 2;
    const cap = r01() < 0.25;
    if (cap) {
      const rr = r * Math.sqrt(r01());
      emit(c[0] + rr * Math.cos(t), c[1] + (r01() < 0.5 ? -h / 2 : h / 2), c[2] + rr * Math.sin(t));
    } else {
      // banded rings, like a scanned disk stack
      const y = (Math.round(r01() * 6) / 6 - 0.5) * h + (r01() - 0.5) * 0.02;
      emit(c[0] + r * Math.cos(t), c[1] + y, c[2] + r * Math.sin(t));
    }
  }
}

function line(emit: Emit, n: number, a: V3, b: V3, r01: () => number, jitter = 0.006, arc = 0) {
  for (let i = 0; i < n; i++) {
    const t = r01();
    const lift = arc * Math.sin(t * Math.PI);
    emit(
      a[0] + (b[0] - a[0]) * t + (r01() - 0.5) * jitter,
      a[1] + (b[1] - a[1]) * t + lift + (r01() - 0.5) * jitter,
      a[2] + (b[2] - a[2]) * t + (r01() - 0.5) * jitter,
    );
  }
}

function terrainPlane(emit: Emit, n: number, c: V3, w: number, d: number, amp: number, r01: () => number, freq = 1.6) {
  for (let i = 0; i < n; i++) {
    // scanlines: lidar returns arrive in rows
    const row = Math.floor(r01() * 90) / 90;
    const x = (r01() - 0.5) * w;
    const z = (row - 0.5) * d + (r01() - 0.5) * 0.004;
    const y = (fbm(x * freq + 3, z * freq + 7) - 0.5) * amp * 2;
    emit(c[0] + x, c[1] + y, c[2] + z);
  }
}

function torus(emit: Emit, n: number, c: V3, R: number, r: number, r01: () => number) {
  for (let i = 0; i < n; i++) {
    const u = r01() * Math.PI * 2;
    const v = r01() * Math.PI * 2;
    emit(c[0] + (R + r * Math.cos(v)) * Math.cos(u), c[1] + (R + r * Math.cos(v)) * Math.sin(u), c[2] + r * Math.sin(v));
  }
}

/* ── text sampling ───────────────────────────────────────── */
function textPoints(lines: string[], font: string): { pts: [number, number][]; aspect: number } {
  const W = 2000;
  const lineH = 232;
  const H = lineH * lines.length + 60;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#000";
  ctx.font = font;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  // fit the longest line
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const k = Math.min(1, (W * 0.96) / widest);
  ctx.setTransform(k, 0, 0, k, (W * (1 - k)) / 2, (H * (1 - k)) / 2);
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 30 + lineH * (i + 0.5)));
  const data = ctx.getImageData(0, 0, W, H).data;
  const pts: [number, number][] = [];
  let minX = W,
    maxX = 0,
    minY = H,
    maxY = 0;
  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      if (data[(y * W + x) * 4 + 3] > 128) {
        pts.push([x, y]);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const s = 2 / (maxX - minX || 1);
  return {
    pts: pts.map(([x, y]) => [(x - cx) * s, -(y - cy) * s]),
    aspect: (maxY - minY) / (maxX - minX || 1),
  };
}

/* ── builder ─────────────────────────────────────────────── */
function build(n: number, seed: number, parts: [number, (emit: Emit, count: number, r01: () => number) => void][]): Float32Array {
  const out = new Float32Array(n * 3);
  const r01 = rng(seed);
  let k = 0;
  const emit: Emit = (x, y, z) => {
    if (k >= n) return;
    out[k * 3] = x;
    out[k * 3 + 1] = y;
    out[k * 3 + 2] = z;
    k++;
  };
  const total = parts.reduce((a, p) => a + p[0], 0);
  parts.forEach(([w, fn], i) => {
    const count = i === parts.length - 1 ? n - k : Math.round((w / total) * n);
    fn(emit, count, r01);
  });
  while (k < n) emit(0, 0, 0);
  return out;
}

function normalise(pos: Float32Array): Shape {
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity;
  for (let i = 0; i < pos.length; i += 3) {
    minX = Math.min(minX, pos[i]);
    maxX = Math.max(maxX, pos[i]);
    minY = Math.min(minY, pos[i + 1]);
    maxY = Math.max(maxY, pos[i + 1]);
    minZ = Math.min(minZ, pos[i + 2]);
    maxZ = Math.max(maxZ, pos[i + 2]);
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  const s = 2 / Math.max(maxX - minX, maxZ - minZ, 1e-6);
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = (pos[i] - cx) * s;
    pos[i + 1] = (pos[i + 1] - cy) * s;
    pos[i + 2] = (pos[i + 2] - cz) * s;
  }
  return { pos, halfH: ((maxY - minY) * s) / 2 };
}

export function makeShape(id: ShapeId, n: number, font: string): Shape {
  switch (id) {
    case "name": {
      const { pts } = textPoints(["MOHAMED", "AYMAN"], font);
      const pos = build(n, 11, [
        [
          70,
          (emit, c, r) => {
            for (let i = 0; i < c; i++) {
              const p = pts[Math.floor(r() * pts.length)];
              emit(p[0] + (r() - 0.5) * 0.004, p[1] + (r() - 0.5) * 0.004, (r() - 0.5) * 0.09);
            }
          },
        ],
        [26, (emit, c, r) => terrainPlane(emit, c, [0, -0.5, 0.1], 2.25, 0.8, 0.05, r, 2.2)],
      ]);
      return normalise(pos);
    }
    case "terrain": {
      const pos = build(n, 21, [
        [86, (emit, c, r) => terrainPlane(emit, c, [0, 0, 0], 2.4, 2.4, 0.32, r, 1.3)],
        [
          14,
          (emit, c, r) => {
            // survey stakes
            const stakes: V3[] = [
              [-0.7, 0, -0.5],
              [0.2, 0, 0.6],
              [0.8, 0, -0.2],
              [-0.3, 0, 0.1],
            ];
            stakes.forEach((s, i) => {
              const y0 = (fbm(s[0] * 1.3 + 3, s[2] * 1.3 + 7) - 0.5) * 0.64;
              line(emit, Math.floor(c / 4), [s[0], y0, s[2]], [s[0], y0 + 0.5 + i * 0.05, s[2]], r, 0.01);
            });
          },
        ],
      ]);
      return normalise(pos);
    }
    case "tf-gt-segmoe": {
      const st: V3[] = Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 + (i % 3) * 0.2;
        const rr = 0.55 + ((i * 37) % 10) / 22;
        return [Math.cos(a) * rr, 0.05 + ((i * 13) % 7) / 40, Math.sin(a) * rr * 0.75];
      });
      const pos = build(n, 31, [
        [26, (emit, c, r) => terrainPlane(emit, c, [0, -0.16, 0], 2.4, 1.8, 0.04, r, 2.5)],
        [30, (emit, c, r) => st.forEach((s) => sphere(emit, Math.floor(c / 12), s, 0.07, r, false))],
        [
          26,
          (emit, c, r) => {
            const edges: [number, number][] = [];
            st.forEach((_, i) => {
              edges.push([i, (i + 1) % 12]);
              edges.push([i, (i + 5) % 12]);
            });
            edges.forEach(([a, b]) => line(emit, Math.floor(c / edges.length), st[a], st[b], r, 0.005, 0.12));
          },
        ],
        [
          18,
          (emit, c, r) => {
            // wind streaks drifting across the city
            for (let k = 0; k < 9; k++) {
              const z = -0.6 + k * 0.15;
              for (let i = 0; i < c / 9; i++) {
                const t = r();
                const x = -1.1 + t * 2.2;
                emit(x, 0.35 + Math.sin(x * 2 + k) * 0.06, z + Math.sin(x * 3 + k * 2) * 0.04);
              }
            }
          },
        ],
      ]);
      return normalise(pos);
    }
    case "erp-agent": {
      const A: V3 = [0, 0.05, 0];
      const db: V3 = [-0.75, -0.05, 0.1];
      const fc: V3 = [0.7, 0.35, -0.1];
      const doc: V3 = [0.65, -0.4, 0.25];
      const pos = build(n, 41, [
        [24, (emit, c, r) => sphere(emit, c, A, 0.3, r)],
        [20, (emit, c, r) => cylinder(emit, c, db, 0.22, 0.5, r)],
        [
          18,
          (emit, c, r) => {
            for (let i = 0; i < c; i++) {
              const x = (r() - 0.5) * 0.6;
              const z = (r() - 0.5) * 0.4;
              emit(fc[0] + x, fc[1] + Math.sin(x * 14) * 0.05 + Math.sin(z * 9) * 0.02, fc[2] + z);
            }
          },
        ],
        [18, (emit, c, r) => [0, 1, 2, 3].forEach((k) => box(emit, Math.floor(c / 4), [doc[0] + k * 0.03, doc[1] + k * 0.06, doc[2]], [0.4, 0.005, 0.3], r))],
        [
          20,
          (emit, c, r) => {
            [db, fc, doc].forEach((t) => line(emit, Math.floor(c / 3), A, t, r, 0.008, 0.1));
          },
        ],
      ]);
      return normalise(pos);
    }
    case "pacyr": {
      const route = (t: number): V3 => {
        const a = t * Math.PI * 2;
        const x = Math.cos(a) * 0.85 + Math.cos(a * 3) * 0.12;
        const z = Math.sin(a) * 0.55 + Math.sin(a * 2) * 0.15;
        return [x, (fbm(x * 1.3 + 3, z * 1.3 + 7) - 0.5) * 0.4 + 0.05, z];
      };
      const pos = build(n, 61, [
        [44, (emit, c, r) => terrainPlane(emit, c, [0, 0, 0], 2.3, 1.7, 0.2, r, 1.3)],
        [
          36,
          (emit, c, r) => {
            for (let i = 0; i < c; i++) {
              const p = route(r());
              emit(p[0] + (r() - 0.5) * 0.03, p[1] + r() * 0.02, p[2] + (r() - 0.5) * 0.03);
            }
          },
        ],
        [
          20,
          (emit, c, r) => {
            [0.08, 0.11, 0.14, 0.5, 0.53].forEach((t) => {
              const p = route(t);
              sphere(emit, Math.floor(c / 5), [p[0], p[1] + 0.08, p[2]], 0.045, r, false);
            });
          },
        ],
      ]);
      return normalise(pos);
    }
    case "kalybr": {
      const hub: V3 = [0, 0.1, 0];
      const pos = build(n, 71, [
        [
          30,
          (emit, c, r) => {
            box(emit, Math.floor(c * 0.55), [-0.72, 0.18, -0.12], [0.62, 0.42, 0.02], r);
            box(emit, Math.floor(c * 0.45), [-0.72, -0.05, 0.08], [0.62, 0.02, 0.4], r);
          },
        ],
        [18, (emit, c, r) => box(emit, c, [0.72, 0.1, 0], [0.18, 0.38, 0.03], r)],
        [16, (emit, c, r) => sphere(emit, c, hub, 0.13, r)],
        [16, (emit, c, r) => cylinder(emit, c, [0, -0.5, 0.2], 0.16, 0.26, r)],
        [
          20,
          (emit, c, r) => {
            line(emit, Math.floor(c / 3), [-0.4, 0.18, -0.12], hub, r, 0.006, 0.05);
            line(emit, Math.floor(c / 3), [0.62, 0.1, 0], hub, r, 0.006, 0.05);
            line(emit, c - 2 * Math.floor(c / 3), hub, [0, -0.37, 0.2], r, 0.006);
          },
        ],
      ]);
      return normalise(pos);
    }
    case "helix": {
      const pos = build(n, 81, [
        [
          72,
          (emit, c, r) => {
            for (let i = 0; i < c; i++) {
              const t = r();
              const a = t * Math.PI * 6 + (r() < 0.5 ? 0 : Math.PI);
              emit(-1 + t * 2, Math.sin(a) * 0.28 + (r() - 0.5) * 0.02, Math.cos(a) * 0.28 + (r() - 0.5) * 0.02);
            }
          },
        ],
        [
          28,
          (emit, c, r) => {
            [0, 0.3, 0.5, 0.75, 0.92].forEach((t) => {
              const x = -1 + t * 2;
              for (let i = 0; i < c / 5; i++) {
                const a = r() * Math.PI * 2;
                emit(x + (r() - 0.5) * 0.01, Math.sin(a) * 0.42, Math.cos(a) * 0.42);
              }
            });
          },
        ],
      ]);
      return normalise(pos);
    }
    case "sphere": {
      const pos = build(n, 91, [
        [
          70,
          (emit, c) => {
            const g = Math.PI * (3 - Math.sqrt(5));
            for (let i = 0; i < c; i++) {
              const y = 1 - (i / (c - 1)) * 2;
              const rr = Math.sqrt(1 - y * y);
              const t = g * i;
              emit(Math.cos(t) * rr * 0.9, y * 0.9, Math.sin(t) * rr * 0.9);
            }
          },
        ],
        [
          30,
          (emit, c, r) => {
            for (let k = 0; k < 7; k++) {
              const a = (k / 7) * Math.PI * 2;
              sphere(emit, Math.floor(c / 7), [Math.cos(a) * 0.5, Math.sin(k * 1.7) * 0.4, Math.sin(a) * 0.5], 0.1, r, false);
            }
          },
        ],
      ]);
      return normalise(pos);
    }
    case "portal": {
      const pos = build(n, 101, [
        [62, (emit, c, r) => torus(emit, c, [0, 0, 0], 0.9, 0.05, r)],
        [
          38,
          (emit, c, r) => {
            for (let i = 0; i < c; i++) {
              const a = r() * Math.PI * 2;
              const rr = 0.95 + Math.pow(r(), 2) * 0.6;
              emit(Math.cos(a) * rr, Math.sin(a) * rr, (r() - 0.5) * 0.3);
            }
          },
        ],
      ]);
      return normalise(pos);
    }
    case "lattice":
    default: {
      const pos = build(n, 111, [
        [
          100,
          (emit, c, r) => {
            const g = 6;
            for (let i = 0; i < c; i++) {
              const ix = Math.floor(r() * g);
              const iy = Math.floor(r() * g);
              const iz = Math.floor(r() * g);
              const axis = Math.floor(r() * 3);
              const t = r();
              const p: V3 = [ix / (g - 1) - 0.5, iy / (g - 1) - 0.5, iz / (g - 1) - 0.5];
              p[axis] = t - 0.5;
              emit(p[0] * 1.4, p[1] * 1.4, p[2] * 1.4);
            }
          },
        ],
      ]);
      return normalise(pos);
    }
  }
}

export const shapeIds: ShapeId[] = [
  "name",
  "terrain",
  "tf-gt-segmoe",
  "erp-agent",
  "pacyr",
  "kalybr",
  "lattice",
  "helix",
  "sphere",
  "portal",
];
