"use client";

import { useEffect, useRef } from "react";
import { makeShape, type Shape, type ShapeId } from "@/lib/shapes";
import { publish } from "@/lib/scan";

/**
 * The scanner. One persistent point cloud lives behind the whole page. Every
 * section declares which object it wants scanned (data-shape) and where it
 * sits (data-slot); as the visitor scrolls, the cloud flies apart and
 * re-forms into that object. A scan beam sweeps it continuously: points under
 * the beam light up in a lidar elevation ramp and cool back to graphite.
 */

const VERT = /* glsl */ `
uniform float uMix;
uniform float uTime;
uniform float uScan;
uniform float uReveal;
uniform float uSize;
uniform float uPixel;
uniform float uFade;
uniform float uAspect;
uniform vec2 uMouse;
uniform float uMouseOn;
attribute vec3 aFrom;
attribute vec3 aTo;
attribute float aRand;
varying float vBand;
varying float vTrail;
varying float vT;
varying float vAlpha;
varying float vCursor;

void main() {
  float m = clamp(uMix * 1.6 - aRand * 0.6, 0.0, 1.0);
  m = m < 0.5 ? 4.0 * m * m * m : 1.0 - pow(-2.0 * m + 2.0, 3.0) / 2.0;
  vec3 sd = normalize(vec3(sin(aRand * 91.0), cos(aRand * 53.0), sin(aRand * 17.0)) + 1e-4);
  vec3 p = mix(aFrom, aTo, m) + sd * sin(m * 3.14159) * 0.18;
  p.y += sin(uTime * 0.8 + aRand * 40.0) * 0.004;

  float d = p.x - uScan;
  vBand = exp(-d * d * 220.0);
  vTrail = d < 0.0 ? exp(d * 4.0) : 0.0;
  vT = clamp(p.y * 0.55 + 0.5 + p.z * 0.18, 0.0, 1.0);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  vec2 ndc = gl_Position.xy / gl_Position.w;
  vec2 dm = ndc - uMouse;
  dm.x *= uAspect;
  float cur = smoothstep(0.2, 0.0, length(dm)) * uMouseOn;
  gl_Position.xy += normalize(dm + 1e-5) * cur * 0.04 * gl_Position.w;
  vCursor = cur;

  vAlpha = step(p.x, uReveal) * uFade;
  gl_PointSize = uSize * uPixel * (1.0 + vBand * 1.5 + cur * 0.9) * (6.0 / -mv.z);
}
`;

const FRAG = /* glsl */ `
precision highp float;
varying float vBand;
varying float vTrail;
varying float vT;
varying float vAlpha;
varying float vCursor;

vec3 turbo(float x) {
  const vec4 kR = vec4(0.13572138, 4.61539260, -42.66032258, 132.13108234);
  const vec4 kG = vec4(0.09140261, 2.19418839, 4.84296658, -14.18503333);
  const vec4 kB = vec4(0.10667330, 12.64194608, -60.58204836, 110.36276771);
  const vec2 kR2 = vec2(-152.94239396, 59.28637943);
  const vec2 kG2 = vec2(4.27729857, 2.82956604);
  const vec2 kB2 = vec2(-89.90310912, 27.34824973);
  x = clamp(x, 0.0, 1.0);
  vec4 v4 = vec4(1.0, x, x * x, x * x * x);
  vec2 v2 = v4.zw * v4.z;
  return vec3(dot(v4, kR) + dot(v2, kR2), dot(v4, kG) + dot(v2, kG2), dot(v4, kB) + dot(v2, kB2));
}

void main() {
  vec2 c = gl_PointCoord - 0.5;
  if (dot(c, c) > 0.25) discard;
  float heat = max(vBand, max(vTrail * 0.7, vCursor));
  vec3 graphite = vec3(0.085, 0.092, 0.105);
  vec3 col = mix(graphite, turbo(vT * 0.82 + 0.12), heat);
  float a = vAlpha * mix(0.46, 1.0, heat);
  gl_FragColor = vec4(col, a);
}
`;

const TILT: Partial<Record<ShapeId, number>> = {
  name: 0.06,
  terrain: 0.55,
  "tf-gt-segmoe": 0.5,
  pacyr: 0.55,
  "erp-agent": 0.2,
  kalybr: 0.18,
  helix: 0.1,
  sphere: 0.2,
  lattice: 0.35,
  portal: 0.0,
};

const SPIN: Partial<Record<ShapeId, number>> = { name: 0.25, portal: 0.4 };

type Slot = "hero" | "left" | "right" | "center";

export default function PointCloud() {
  const holder = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      try {
        await document.fonts.load("800 200px 'Archivo Variable'", "MOHAMED AYMAN");
      } catch {
        /* fall back to whatever face is ready */
      }
      if (disposed) return;

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      const small = window.innerWidth < 768;
      const N = small ? 16000 : 44000;
      const font = "800 220px 'Archivo Variable', 'Arial Black', sans-serif";

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
      } catch {
        document.documentElement.classList.add("no-webgl");
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
      renderer.setPixelRatio(dpr);
      renderer.setClearColor(0x000000, 0);
      el.appendChild(renderer.domElement);
      renderer.domElement.setAttribute("aria-hidden", "true");

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(0, 0, 6);
      const group = new THREE.Group();
      scene.add(group);

      const cache = new Map<ShapeId, Shape>();
      const getShape = (id: ShapeId) => {
        let s = cache.get(id);
        if (!s) {
          s = makeShape(id, N, font);
          cache.set(id, s);
        }
        return s;
      };

      const first = getShape("name");
      const aFrom = new Float32Array(first.pos);
      const aTo = new Float32Array(first.pos);
      const aRand = new Float32Array(N);
      for (let i = 0; i < N; i++) aRand[i] = Math.random();
      // the opening: points start as a flat scatter and are scanned into place
      for (let i = 0; i < N; i++) {
        aFrom[i * 3] = (Math.random() - 0.5) * 2.4;
        aFrom[i * 3 + 1] = (Math.random() - 0.5) * 0.02 - 0.7;
        aFrom[i * 3 + 2] = (Math.random() - 0.5) * 1.6;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(aTo), 3));
      geo.setAttribute("aFrom", new THREE.BufferAttribute(aFrom, 3));
      geo.setAttribute("aTo", new THREE.BufferAttribute(aTo, 3));
      geo.setAttribute("aRand", new THREE.BufferAttribute(aRand, 1));
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);

      const uniforms = {
        uMix: { value: reduced ? 1 : 0 },
        uTime: { value: 0 },
        uScan: { value: -9 },
        uReveal: { value: reduced ? 9 : -1.3 },
        uSize: { value: small ? 2.3 : 2.0 },
        uPixel: { value: dpr },
        uFade: { value: 1 },
        uAspect: { value: 1 },
        uMouse: { value: new THREE.Vector2(9, 9) },
        uMouseOn: { value: 0 },
      };
      const mat = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms,
        transparent: true,
        depthWrite: false,
      });
      const points = new THREE.Points(geo, mat);
      group.add(points);

      // the beam itself: a thin vertical laser line riding the sweep
      const beamGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1.2, 0), new THREE.Vector3(0, 1.2, 0)]);
      const beam = new THREE.Line(beamGeo, new THREE.LineBasicMaterial({ color: 0xff4f1f, transparent: true, opacity: 0.0 }));
      group.add(beam);

      publish({ points: N, ready: true });
      document.documentElement.classList.add("cloud-ready");

      /* ── layout & targets ─────────────────────────── */
      let W = 0,
        H = 0,
        vw = 1,
        vh = 1;
      const resize = () => {
        W = window.innerWidth;
        H = window.innerHeight;
        renderer.setSize(W, H, false);
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
        uniforms.uAspect.value = W / H;
        vh = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
        vw = vh * camera.aspect;
      };
      resize();

      let current: ShapeId = "name";
      let slot: Slot = "hero";
      let fadeTarget = 1;
      const place = { s: 1, x: 0, y: 0, tilt: TILT.name ?? 0 };
      const want = { ...place };

      const computeWant = () => {
        const shape = getShape(current);
        const mobile = W < 768;
        let frac = 0.55;
        let x = 0;
        let y = 0;
        let maxH = 0.36;
        if (slot === "hero") {
          frac = mobile ? 0.9 : 0.74;
          y = mobile ? vh * 0.16 : vh * 0.12;
          maxH = mobile ? 0.2 : 0.24;
        } else if (mobile) {
          frac = 0.78;
          y = vh * 0.2;
          maxH = 0.2;
        } else if (slot === "left" || slot === "right") {
          frac = 0.4;
          x = (slot === "left" ? -1 : 1) * vw * 0.24;
        }
        let s = (frac * vw) / 2;
        s = Math.min(s, (maxH * vh) / Math.max(shape.halfH, 0.25));
        want.s = s;
        want.x = x;
        want.y = y;
        want.tilt = TILT[current] ?? 0.2;
      };

      let mix = reduced ? 1 : 0;
      let mixFrom = 0;
      let mixStart = performance.now() + 250;
      const MIX_MS = reduced ? 1 : 1700;
      const ease = (m: number) => (m < 0.5 ? 4 * m * m * m : 1 - Math.pow(-2 * m + 2, 3) / 2);

      const snapshot = () => {
        // current visible positions, so a retarget mid-flight never jumps
        for (let i = 0; i < N; i++) {
          const r = aRand[i];
          let m = Math.min(1, Math.max(0, mix * 1.6 - r * 0.6));
          m = ease(m);
          let sx = Math.sin(r * 91),
            sy = Math.cos(r * 53),
            sz = Math.sin(r * 17);
          const len = Math.hypot(sx, sy, sz) || 1;
          sx /= len;
          sy /= len;
          sz /= len;
          const bulge = Math.sin(m * Math.PI) * 0.18;
          for (let k = 0; k < 3; k++) {
            const j = i * 3 + k;
            aFrom[j] = aFrom[j] + (aTo[j] - aFrom[j]) * m + (k === 0 ? sx : k === 1 ? sy : sz) * bulge;
          }
        }
      };

      const retarget = (id: ShapeId) => {
        if (id === current) return;
        snapshot();
        const s = getShape(id);
        aTo.set(s.pos);
        (geo.getAttribute("aFrom") as import("three").BufferAttribute).needsUpdate = true;
        (geo.getAttribute("aTo") as import("three").BufferAttribute).needsUpdate = true;
        current = id;
        mix = 0;
        mixFrom = 0;
        mixStart = performance.now();
        computeWant();
      };

      /* ── which section is in front of the scanner ──── */
      const pickSection = () => {
        const nodes = document.querySelectorAll<HTMLElement>("[data-shape]");
        const mid = H * 0.5;
        let best: HTMLElement | null = null;
        nodes.forEach((n) => {
          const r = n.getBoundingClientRect();
          if (r.top <= mid && r.bottom >= mid) best = n;
        });
        if (!best) return;
        const b = best as HTMLElement;
        const id = (b.dataset.shape || "lattice") as ShapeId;
        const nextSlot = (b.dataset.slot || "center") as Slot;
        const label = b.dataset.label || "";
        const mobile = W < 768;
        fadeTarget = mobile && b.dataset.fade ? parseFloat(b.dataset.fade) : nextSlot === "center" ? 0.55 : 1;
        if (nextSlot !== slot) {
          slot = nextSlot;
          computeWant();
        }
        retarget(id);
        publish({ target: label });
      };

      // warm the cache during idle time so later morphs never hitch
      const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback || ((cb: () => void) => window.setTimeout(cb, 200));
      const queue: ShapeId[] = ["terrain", "tf-gt-segmoe", "erp-agent", "pacyr", "kalybr", "lattice", "helix", "sphere", "portal"];
      const warm = () => {
        const id = queue.shift();
        if (!id || disposed) return;
        getShape(id);
        idle(warm);
      };
      idle(warm);

      computeWant();
      Object.assign(place, want);
      pickSection();

      /* ── input ─────────────────────────────────────── */
      let mx = 9,
        my = 9,
        lastMove = 0;
      const onMove = (e: PointerEvent) => {
        mx = (e.clientX / W) * 2 - 1;
        my = -((e.clientY / H) * 2 - 1);
        lastMove = performance.now();
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      let scrollQueued = false;
      const onScroll = () => {
        if (scrollQueued) return;
        scrollQueued = true;
        requestAnimationFrame(() => {
          scrollQueued = false;
          pickSection();
        });
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      const onResize = () => {
        resize();
        computeWant();
        pickSection();
      };
      window.addEventListener("resize", onResize);

      /* ── loop ──────────────────────────────────────── */
      const t0 = performance.now();
      let raf = 0;
      let introDone = reduced;
      let lastPub = 0;
      const PERIOD = 5600;
      const SWEEP = 3400;
      let rmx = 0,
        rmy = 0;

      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        const t = (now - t0) / 1000;
        uniforms.uTime.value = t;

        // morph
        if (mix < 1) {
          mix = Math.min(1, Math.max(0, (now - mixStart) / MIX_MS));
          uniforms.uMix.value = mixFrom + (1 - mixFrom) * mix;
        }

        // sweep
        let scan = -9;
        let pct = 0;
        if (!reduced) {
          const ph = (now - t0) % PERIOD;
          if (ph < SWEEP) {
            pct = ph / SWEEP;
            scan = -1.25 + 2.5 * pct;
          } else pct = 1;
          if (!introDone) {
            uniforms.uReveal.value = now - t0 < SWEEP ? scan + 0.02 : 9;
            if (now - t0 >= SWEEP) introDone = true;
          }
        }
        uniforms.uScan.value = scan;
        beam.position.x = scan;
        (beam.material as import("three").LineBasicMaterial).opacity = scan > -2 ? 0.75 : 0;

        // placement easing
        const k = reduced ? 1 : 0.06;
        place.s += (want.s - place.s) * k;
        place.x += (want.x - place.x) * k;
        place.y += (want.y - place.y) * k;
        place.tilt += (want.tilt - place.tilt) * k;
        uniforms.uFade.value += (fadeTarget - uniforms.uFade.value) * 0.08;
        group.scale.setScalar(place.s);
        group.position.set(place.x, place.y, 0);
        beam.scale.y = (getShape(current).halfH * 1.25) / 1.2;

        // drift + parallax
        const active = fine && now - lastMove < 4000;
        rmx += ((active ? mx : 0) - rmx) * 0.05;
        rmy += ((active ? my : 0) - rmy) * 0.05;
        const spin = SPIN[current] ?? 1;
        group.rotation.y = reduced ? 0 : (Math.sin(t * 0.12) * 0.35 + rmx * 0.35) * spin;
        group.rotation.x = place.tilt - (reduced ? 0 : rmy * 0.12 * spin);
        uniforms.uMouse.value.set(mx, my);
        uniforms.uMouseOn.value += ((active ? 1 : 0) - uniforms.uMouseOn.value) * 0.1;

        renderer.render(scene, camera);

        if (now - lastPub > 90) {
          lastPub = now;
          publish({ scan: pct, x: mx * (vw / 2), y: my * (vh / 2) });
        }
      };
      raf = requestAnimationFrame(frame);

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onResize);
        geo.dispose();
        mat.dispose();
        beamGeo.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return <div ref={holder} className="pointer-events-none fixed inset-0 z-0" />;
}
