"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { TITANS, WEAPONS, commanderTurn, easyBattle, type Battle, type Ev, type Phase, type TitanCode, type WeaponCode } from "./aot/engine";

/**
 * Utopia District, rebuilt in 3D. The battle is the original Java engine,
 * ported faithfully (./aot/engine.ts): Easy mode's three lanes, 10,000 HP wall
 * segments, the CSV stats, phase waves, Abnormal double strikes, Armored /4
 * damage, Colossal acceleration, and the four weapons' targeting rules. The
 * renderer only animates what the engine decides. Titan designs are original,
 * built from each class's stats.
 */

type LaneHud = { wall: number; danger: number; weapons: Record<WeaponCode, number>; titans: number; lost: boolean };
type Hud = { turn: number; phase: Phase; resources: number; score: number; perTurn: number; lanes: LaneHud[]; log: string[]; over: string | null };

const PHASE_COPY: Record<Phase, [string, string]> = {
  EARLY: ["Early phase", "Pure titans, the odd Abnormal, Armored and Colossal"],
  INTENSE: ["Intense phase", "Turn 15: Abnormal titans lead every wave"],
  GRUMBLING: ["The Grumbling", "Turn 30: only Colossal titans, doubling every five turns"],
};

function snapshot(b: Battle, log: string[], over: string | null): Hud {
  return {
    turn: b.turn,
    phase: b.phase,
    resources: b.resources,
    score: b.score,
    perTurn: b.perTurn,
    log,
    over,
    lanes: b.lanes.map((l) => ({
      wall: l.wall,
      danger: l.danger,
      titans: l.titans.length,
      lost: l.lost,
      weapons: { 1: 0, 2: 0, 3: 0, 4: 0, ...l.weapons.reduce((a, w) => ({ ...a, [w.code]: (a[w.code] ?? 0) + 1 }), {} as Record<number, number>) } as Record<WeaponCode, number>,
    })),
  };
}

export default function TitanDefense() {
  const mount = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const ctl = useRef<{ act: (code: WeaponCode | 0, lane: number) => void; auto: (on: boolean) => void; restart: () => void; speed: (s: number) => void } | null>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [auto, setAuto] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [lane, setLane] = useState(0);
  const [banner, setBanner] = useState<{ title: string; sub: string; key: number } | null>(null);

  useEffect(() => {
    const host = mount.current!;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      const { EffectComposer } = await import("three/examples/jsm/postprocessing/EffectComposer.js");
      const { RenderPass } = await import("three/examples/jsm/postprocessing/RenderPass.js");
      const { UnrealBloomPass } = await import("three/examples/jsm/postprocessing/UnrealBloomPass.js");
      const { OutputPass } = await import("three/examples/jsm/postprocessing/OutputPass.js");
      if (disposed) return;

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const small = window.innerWidth < 768;
      const CAP = small ? 6 : 12; // titans drawn per lane; the engine keeps counting the rest
      const V = THREE.Vector3;

      /* ── renderer ─────────────────────────────────────────── */
      const renderer = new THREE.WebGLRenderer({ antialias: !small, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.25 : 1.75));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.95;
      renderer.shadowMap.enabled = !small;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      host.appendChild(renderer.domElement);
      renderer.domElement.style.display = "block";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(46, 2, 1, 3000);
      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(512, 256), 0.75, 0.6, 0.82);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());

      const resize = () => {
        const w = host.clientWidth;
        const h = host.clientHeight;
        renderer.setSize(w, h, false);
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        composer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      /* ── world constants ──────────────────────────────────── */
      const K = 3.6; // metres per engine distance unit
      const WALL_H = 50;
      const LANE_Z = [-62, 0, 62];
      const xOf = (d: number) => 9 + d * K;

      /* ── sky, light, fog ──────────────────────────────────── */
      const skyUniforms = { top: { value: new THREE.Color("#253150") }, mid: { value: new THREE.Color("#8d6a77") }, hor: { value: new THREE.Color("#f6b487") } };
      const sky = new THREE.Mesh(
        new THREE.SphereGeometry(2400, 32, 16),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          depthWrite: false,
          uniforms: skyUniforms,
          vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
          fragmentShader:
            "uniform vec3 top; uniform vec3 mid; uniform vec3 hor; varying vec3 vP; void main(){ float h = vP.y; vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, h)); c = mix(c, top, smoothstep(0.18, 0.6, h)); float sun = pow(max(dot(vP, normalize(vec3(1.0,0.06,0.18))),0.0), 600.0); c += vec3(1.0,0.75,0.45)*sun*3.0 + vec3(1.0,0.5,0.25)*pow(max(dot(vP, normalize(vec3(1.0,0.06,0.18))),0.0), 12.0)*0.35; gl_FragColor = vec4(c,1.0);} ",
        }),
      );
      scene.add(sky);
      scene.fog = new THREE.Fog("#d9a68c", 320, 1700);

      scene.add(new THREE.HemisphereLight("#c4cfe3", "#4a3f2e", 1.25));
      const sun = new THREE.DirectionalLight("#ffd0a0", 2.7);
      sun.position.set(420, 150, 220);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 200, bottom: -200, near: 50, far: 900 });
      sun.shadow.bias = -0.0004;
      scene.add(sun);
      const fill = new THREE.DirectionalLight("#7f95c8", 0.55);
      fill.position.set(-300, 200, -100);
      scene.add(fill);

      /* ── procedural textures ──────────────────────────────── */
      const canvasTex = (size: number, draw: (c: CanvasRenderingContext2D) => void) => {
        const cv = document.createElement("canvas");
        cv.width = cv.height = size;
        draw(cv.getContext("2d")!);
        const t = new THREE.CanvasTexture(cv);
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        return t;
      };
      const noise = canvasTex(256, (c) => {
        const img = c.createImageData(256, 256);
        for (let i = 0; i < img.data.length; i += 4) {
          const v = 200 + Math.random() * 55;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
          img.data[i + 3] = 255;
        }
        c.putImageData(img, 0, 0);
      });
      const stone = canvasTex(256, (c) => {
        c.fillStyle = "#b8aea2";
        c.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 32)
          for (let x = (y / 32) % 2 ? -32 : 0; x < 256; x += 64) {
            const v = 150 + Math.random() * 60;
            c.fillStyle = `rgb(${v},${v - 6},${v - 14})`;
            c.fillRect(x + 2, y + 2, 60, 28);
          }
      });
      stone.repeat.set(4, 3);
      const cracks = canvasTex(256, (c) => {
        c.fillStyle = "#000";
        c.fillRect(0, 0, 256, 256);
        c.strokeStyle = "#fff";
        c.lineCap = "round";
        const branch = (x: number, y: number, a: number, len: number, w: number, depth: number) => {
          for (let s = 0; s < len; s++) {
            const nx = x + Math.cos(a) * 6;
            const ny = y + Math.sin(a) * 6;
            c.lineWidth = w;
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(nx, ny);
            c.stroke();
            x = nx;
            y = ny;
            a += (Math.random() - 0.5) * 0.9;
            if (depth < 3 && Math.random() < 0.12) branch(x, y, a + (Math.random() < 0.5 ? 0.9 : -0.9), len * 0.5, w * 0.6, depth + 1);
          }
        };
        for (let i = 0; i < 26; i++) branch(Math.random() * 256, Math.random() * 256, Math.random() * 6.28, 12, 0.9, 0);
      });
      cracks.repeat.set(2, 2);

      /* ── ground, trees, mountains ─────────────────────────── */
      const groundGeo = new THREE.PlaneGeometry(2400, 2400, 160, 160);
      groundGeo.rotateX(-Math.PI / 2);
      const gp = groundGeo.attributes.position as import("three").BufferAttribute;
      const colors: number[] = [];
      const cGrass = new THREE.Color("#4f5a2e");
      const cGrass2 = new THREE.Color("#7d7a42");
      const cDirt = new THREE.Color("#6e5a45");
      for (let i = 0; i < gp.count; i++) {
        const x = gp.getX(i);
        const z = gp.getZ(i);
        const far = Math.max(0, x - 240) / 600 + Math.max(0, Math.abs(z) - 200) / 500;
        gp.setY(i, x < -20 ? 0 : (Math.sin(x * 0.012) * Math.cos(z * 0.01) * 6 + Math.sin(x * 0.03 + z * 0.02) * 2) * Math.min(1, far * 1.5));
        const road = LANE_Z.some((lz) => Math.abs(z - lz) < 6) && x > 0 && x < 230;
        const c = cGrass.clone().lerp(cGrass2, (Math.sin(x * 0.05) * Math.cos(z * 0.07) + 1) / 2);
        if (road) c.lerp(cDirt, 0.7);
        colors.push(c.r, c.g, c.b);
      }
      groundGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      groundGeo.computeVertexNormals();
      const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: noise }));
      ground.receiveShadow = true;
      scene.add(ground);

      const treeN = small ? 180 : 420;
      const treeGeo = new THREE.IcosahedronGeometry(5.5, 1);
      treeGeo.scale(1, 1.25, 1);
      treeGeo.translate(0, 12, 0);
      const trees = new THREE.InstancedMesh(treeGeo, new THREE.MeshStandardMaterial({ color: "#3b4a26", roughness: 0.95, flatShading: true }), treeN);
      const trunkGeo = new THREE.CylinderGeometry(0.6, 0.9, 8, 6);
      trunkGeo.translate(0, 4, 0);
      const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: "#4a3626", roughness: 1 }), treeN);
      const m4 = new THREE.Matrix4();
      for (let i = 0, n = 0; n < treeN && i < 5000; i++) {
        const x = 40 + Math.random() * 900;
        const z = (Math.random() - 0.5) * 1400;
        if ((LANE_Z.some((lz) => Math.abs(z - lz) < 26) && x < 260) || (x < 170 && Math.abs(z) < 150)) continue;
        const s = 0.6 + Math.random() * 0.9;
        m4.compose(new V(x, 0, z), new THREE.Quaternion(), new V(s, s * (0.8 + Math.random() * 0.6), s));
        trees.setMatrixAt(n, m4);
        trunks.setMatrixAt(n++, m4);
      }
      trees.castShadow = true;
      scene.add(trees, trunks);

      const mountMat = new THREE.MeshStandardMaterial({ color: "#5a3f3c", roughness: 1, flatShading: true });
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(new THREE.ConeGeometry(120 + Math.random() * 160, 140 + Math.random() * 200, 5), mountMat);
        m.position.set(1050 + Math.random() * 300, 50, -900 + i * 140 + Math.random() * 60);
        scene.add(m);
      }

      /* ── the wall ─────────────────────────────────────────── */
      const stoneMat = new THREE.MeshStandardMaterial({ color: "#a79c90", map: stone, roughness: 0.95 });
      const darkStone = new THREE.MeshStandardMaterial({ color: "#6f665d", map: stone, roughness: 1 });
      for (const side of [-1, 1]) {
        const long = new THREE.Mesh(new THREE.BoxGeometry(14, WALL_H, 700), stoneMat);
        long.position.set(-7, WALL_H / 2, side * (93 + 350));
        long.castShadow = long.receiveShadow = true;
        scene.add(long);
      }
      type Block = { m: import("three").Mesh; v: import("three").Vector3; w: import("three").Vector3 };
      const segments: Block[][] = LANE_Z.map((lz) => {
        const blocks: Block[] = [];
        for (let r = 0; r < 3; r++)
          for (let c = 0; c < 3; c++) {
            const m = new THREE.Mesh(new THREE.BoxGeometry(14, WALL_H / 3 - 0.3, 62 / 3 - 0.3), r === 0 ? darkStone : stoneMat);
            m.position.set(-7, (WALL_H / 3) * (r + 0.5), lz - 62 / 3 + c * (62 / 3));
            m.castShadow = m.receiveShadow = true;
            scene.add(m);
            blocks.push({ m, v: new V(), w: new V() });
          }
        return blocks;
      });
      for (const z of [-93, -31, 31, 93]) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(16, WALL_H + 3, 4), darkStone);
        tower.position.set(-7, (WALL_H + 3) / 2, z);
        tower.castShadow = true;
        scene.add(tower);
      }
      const merlonGeo = new THREE.BoxGeometry(1.6, 2.2, 2.4);
      for (let z = -440; z < 440; z += 6) {
        const mm = new THREE.Mesh(merlonGeo, stoneMat);
        mm.position.set(0, WALL_H + 1.1, z);
        scene.add(mm);
      }
      const collapsing: Block[] = [];

      /* ── particles ────────────────────────────────────────── */
      const makeParticles = (n: number, additive: boolean) => {
        const geo = new THREE.BufferGeometry();
        const pos = new Float32Array(n * 3);
        const col = new Float32Array(n * 3);
        const size = new Float32Array(n);
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
        geo.setAttribute("size", new THREE.BufferAttribute(size, 1));
        const mat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
          vertexColors: true,
          uniforms: { scale: { value: 600 } },
          vertexShader:
            "attribute float size; varying vec3 vC; varying float vA; uniform float scale; void main(){ vC = color; vA = clamp(size,0.0,1.0); vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = abs(size)*scale/-mv.z; gl_Position = projectionMatrix*mv; }",
          fragmentShader: `varying vec3 vC; void main(){ vec2 c = gl_PointCoord-0.5; float d = dot(c,c); if(d>0.25) discard; float a = smoothstep(0.25,0.0,d); gl_FragColor = vec4(vC, a*${additive ? "1.0" : "0.55"}); }`,
        });
        const pts = new THREE.Points(geo, mat);
        pts.frustumCulled = false;
        scene.add(pts);
        const life = new Float32Array(n);
        const max = new Float32Array(n);
        const vel = new Float32Array(n * 3);
        const base = new Float32Array(n);
        const g = new Float32Array(n);
        let head = 0;
        return {
          emit(p: import("three").Vector3, count: number, color: string, speed: number, sz: number, lifeS: number, grav = -30, up = 0) {
            const c = new THREE.Color(color);
            for (let k = 0; k < count; k++) {
              const i = head;
              head = (head + 1) % n;
              pos[i * 3] = p.x;
              pos[i * 3 + 1] = p.y;
              pos[i * 3 + 2] = p.z;
              const a = Math.random() * Math.PI * 2;
              const e = Math.random() * 2 - 1;
              const s = speed * (0.3 + Math.random() * 0.7);
              vel[i * 3] = Math.cos(a) * Math.sqrt(1 - e * e) * s;
              vel[i * 3 + 1] = Math.abs(e) * s + up;
              vel[i * 3 + 2] = Math.sin(a) * Math.sqrt(1 - e * e) * s;
              col[i * 3] = c.r;
              col[i * 3 + 1] = c.g;
              col[i * 3 + 2] = c.b;
              base[i] = sz * (0.6 + Math.random() * 0.8);
              life[i] = 0;
              max[i] = lifeS * (0.6 + Math.random() * 0.8);
              g[i] = grav;
            }
          },
          step(dt: number) {
            for (let i = 0; i < n; i++) {
              if (max[i] <= 0) continue;
              life[i] += dt;
              const t = life[i] / max[i];
              if (t >= 1) {
                max[i] = 0;
                size[i] = 0;
                continue;
              }
              vel[i * 3 + 1] += g[i] * dt;
              vel[i * 3] *= 0.985;
              vel[i * 3 + 2] *= 0.985;
              pos[i * 3] += vel[i * 3] * dt;
              pos[i * 3 + 1] = Math.max(0.3, pos[i * 3 + 1] + vel[i * 3 + 1] * dt);
              pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
              size[i] = additive ? base[i] * (1 - t) : base[i] * (0.5 + t * 1.5) * (1 - t * t);
            }
            geo.attributes.position.needsUpdate = true;
            geo.attributes.size.needsUpdate = true;
            geo.attributes.color.needsUpdate = true;
          },
        };
      };
      const sparks = makeParticles(small ? 1500 : 4000, true);
      const dust = makeParticles(small ? 1200 : 3000, false);

      /* ── titans: original designs from each class's stats ─── */
      const capsule = new THREE.CapsuleGeometry(0.5, 1, 4, 10);
      const ball = new THREE.SphereGeometry(1, 18, 12);
      const cube = new THREE.BoxGeometry(1, 1, 1);
      const armorMat = new THREE.MeshStandardMaterial({ color: "#3a3f47", metalness: 0.55, roughness: 0.38 });
      const eyeMat = new THREE.MeshStandardMaterial({ color: "#111", emissive: "#ffb98a", emissiveIntensity: 1.6 });
      const SKIN = ["#d9b39a", "#c99f86", "#e3c1a8", "#b98f77", "#cfa58c"];

      type Rig = {
        root: import("three").Group;
        body: import("three").Group;
        spine: import("three").Group;
        armL: import("three").Group;
        armR: import("three").Group;
        elbowL: import("three").Group;
        elbowR: import("three").Group;
        legL: import("three").Group;
        legR: import("three").Group;
        kneeL: import("three").Group;
        kneeR: import("three").Group;
        skin: import("three").MeshStandardMaterial;
      };

      const part = (parent: import("three").Object3D, geo: import("three").BufferGeometry, mat: import("three").Material, p: [number, number, number], s: [number, number, number]) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(...p);
        m.scale.set(...s);
        m.castShadow = true;
        parent.add(m);
        return m;
      };
      const pivot = (parent: import("three").Object3D, p: [number, number, number]) => {
        const g = new THREE.Group();
        g.position.set(...p);
        parent.add(g);
        return g;
      };

      // geometry cache: ellipsoids share one sphere; tapered limbs are cached by shape
      const limbCache = new Map<string, import("three").BufferGeometry>();
      const limbGeo = (len: number, r1: number, r2: number) => {
        const key = `${len.toFixed(3)}|${r1.toFixed(3)}|${r2.toFixed(3)}`;
        let g = limbCache.get(key);
        if (!g) {
          g = new THREE.CylinderGeometry(r1, r2, len, 16, 1);
          g.translate(0, -len / 2, 0);
          limbCache.set(key, g);
        }
        return g;
      };
      const ell = (parent: import("three").Object3D, mat: import("three").Material, p: [number, number, number], r: [number, number, number]) => part(parent, ball, mat, p, r);
      const limb = (parent: import("three").Object3D, mat: import("three").Material, len: number, r1: number, r2: number) => {
        const m = new THREE.Mesh(limbGeo(len, r1, r2), mat);
        m.castShadow = true;
        parent.add(m);
        ell(parent, mat, [0, 0, 0], [r1, r1, r1]);
        ell(parent, mat, [0, -len, 0], [r2 * 1.02, r2 * 1.02, r2 * 1.02]);
        return m;
      };

      const buildTitan = (code: TitanCode): Rig => {
        const colossal = code === 4;
        const f = code === 1 ? 0.88 + Math.random() * 0.45 : code === 2 ? 0.72 : code === 3 ? 1.28 : 1.15; // girth
        const armL = code === 2 ? 1.42 : 1;
        const legL = code === 2 ? 1.12 : 1;
        const hs = code === 1 ? 1.18 + Math.random() * 0.35 : code === 2 ? 1.12 : 0.95; // head size
        const skin = colossal
          ? new THREE.MeshStandardMaterial({ color: "#2e2724", roughness: 0.7, emissive: "#ff7a30", emissiveMap: cracks, emissiveIntensity: 2.6 })
          : new THREE.MeshStandardMaterial({
              color: code === 2 ? "#c2ab9c" : code === 3 ? "#a88b78" : SKIN[Math.floor(Math.random() * SKIN.length)],
              map: noise,
              roughness: 0.62,
              emissive: "#3a1408",
              emissiveIntensity: 0.25, // a warm under-glow standing in for subsurface light
            });
        const dark = new THREE.MeshStandardMaterial({ color: colossal ? "#ffb070" : "#1d1410", emissive: colossal ? "#ffb070" : "#000", emissiveIntensity: colossal ? 2.2 : 0 });
        const hair = new THREE.MeshStandardMaterial({ color: ["#2a1d16", "#4a3324", "#6b5a3e", "#1a1a1a"][Math.floor(Math.random() * 4)], roughness: 0.9 });

        const root = new THREE.Group();
        root.rotation.order = "YXZ"; // yaw in the world, tilt (for falling) in the body's own frame
        const body = pivot(root, [0, 0.5 * legL, 0]);
        ell(body, skin, [0, 0, 0], [0.13 * f, 0.075, 0.09 * f]);
        const spine = pivot(body, [0, 0.03, 0]);
        ell(spine, skin, [0, 0.09, 0], [0.12 * f, 0.1, 0.085 * f]); // abdomen
        if (code === 1 && f > 1.05) ell(spine, skin, [0, 0.08, 0.035], [0.12 * f, 0.1, 0.1 * f]); // belly
        ell(spine, skin, [0, 0.245, 0.005], [0.165 * f, 0.125, 0.1 * f]); // ribcage
        ell(spine, skin, [0.06 * f, 0.27, 0.07 * f], [0.07 * f, 0.05, 0.04]); // pecs
        ell(spine, skin, [-0.06 * f, 0.27, 0.07 * f], [0.07 * f, 0.05, 0.04]);
        ell(spine, skin, [0, 0.33, -0.01], [0.13 * f, 0.045, 0.07 * f]); // trapezius
        const neck = pivot(spine, [0, 0.34, 0.005]);
        limb(neck, skin, 0.07, 0.04 * Math.min(f, 1.2), 0.045 * Math.min(f, 1.2)).rotation.x = Math.PI; // points up
        const head = pivot(neck, [0, 0.07, 0.01]);
        ell(head, skin, [0, 0.07 * hs, 0], [0.07 * hs, 0.085 * hs, 0.08 * hs]); // cranium
        ell(head, skin, [0, 0.025 * hs, 0.018 * hs], [0.056 * hs, 0.04 * hs, 0.06 * hs]); // jaw
        ell(head, skin, [0, 0.062 * hs, 0.078 * hs], [0.013 * hs, 0.022 * hs, 0.016 * hs]); // nose
        ell(head, skin, [0, 0.088 * hs, 0.064 * hs], [0.06 * hs, 0.013 * hs, 0.022 * hs]); // brow
        ell(head, skin, [0.07 * hs, 0.065 * hs, 0], [0.012 * hs, 0.024 * hs, 0.016 * hs]); // ears
        ell(head, skin, [-0.07 * hs, 0.065 * hs, 0], [0.012 * hs, 0.024 * hs, 0.016 * hs]);
        ell(head, dark, [0.026 * hs, 0.074 * hs, 0.07 * hs], [0.011 * hs, 0.008 * hs, 0.006 * hs]); // eyes
        ell(head, dark, [-0.026 * hs, 0.074 * hs, 0.07 * hs], [0.011 * hs, 0.008 * hs, 0.006 * hs]);
        ell(head, colossal ? dark : new THREE.MeshStandardMaterial({ color: "#3b201a" }), [0, 0.03 * hs, 0.074 * hs], [(code === 2 ? 0.045 : 0.034) * hs, 0.006 * hs, 0.008 * hs]); // the grin
        if (code === 1 && Math.random() < 0.6) ell(head, hair, [0, 0.1 * hs, -0.012 * hs], [0.076 * hs, 0.06 * hs, 0.084 * hs]);

        const arm = (sgn: number) => {
          const sh = pivot(spine, [sgn * 0.175 * Math.min(f, 1.25), 0.315, 0]);
          ell(sh, skin, [sgn * 0.012, 0.005, 0], [0.06 * f, 0.055, 0.06 * f]); // deltoid
          limb(sh, skin, 0.19 * armL, 0.046 * f, 0.034 * f);
          ell(sh, skin, [0, -0.08 * armL, 0.018], [0.035 * f, 0.06 * armL, 0.033 * f]); // bicep
          const el = pivot(sh, [0, -0.19 * armL, 0]);
          limb(el, skin, 0.18 * armL, 0.038 * f, 0.026 * f);
          ell(el, skin, [0, -0.205 * armL, 0.006], [0.028 * f, 0.045, 0.016]); // hand
          if (code === 3) {
            ell(sh, armorMat, [sgn * 0.02, 0.02, 0], [0.075, 0.06, 0.075]);
            ell(el, armorMat, [0, -0.09 * armL, 0.008], [0.048, 0.1, 0.045]);
          }
          return { sh, el };
        };
        const leg = (sgn: number) => {
          const hip = pivot(body, [sgn * 0.072 * f, -0.01, 0]);
          limb(hip, skin, 0.235 * legL, 0.068 * f, 0.044 * f);
          const kn = pivot(hip, [0, -0.235 * legL, 0]);
          limb(kn, skin, 0.225 * legL, 0.046 * f, 0.03 * f);
          ell(kn, skin, [0, -0.07 * legL, -0.02], [0.04 * f, 0.07 * legL, 0.035 * f]); // calf
          ell(kn, skin, [0, -0.232 * legL, 0.03], [0.036, 0.02, 0.07]); // foot
          if (code === 3) ell(kn, armorMat, [0, -0.09 * legL, 0.02], [0.05, 0.11, 0.045]);
          return { hip, kn };
        };
        const L = arm(1);
        const R = arm(-1);
        const LL = leg(1);
        const RL = leg(-1);
        if (code === 3) {
          ell(spine, armorMat, [0, 0.25, 0.045], [0.17, 0.13, 0.08]); // breastplate
          ell(spine, armorMat, [0, 0.24, -0.04], [0.16, 0.12, 0.07]);
          ell(spine, armorMat, [0, 0.1, 0.035], [0.12, 0.08, 0.06]);
          ell(head, armorMat, [0, 0.085, -0.004], [0.077, 0.07, 0.085]); // helm
        }
        if (code === 2) spine.rotation.x = 0.42; // hunched runner
        return { root, body, spine, armL: L.sh, armR: R.sh, elbowL: L.el, elbowR: R.el, legL: LL.hip, legR: RL.hip, kneeL: LL.kn, kneeR: RL.kn, skin };
      };

      type TV = {
        id: number;
        code: TitanCode;
        lane: number;
        rig: Rig;
        h: number;
        z: number;
        x: number;
        fromX: number;
        toX: number;
        moveT: number;
        stride: number;
        phase: number;
        hit: number;
        punch: number;
        dead: number;
        grow: number;
        breach: boolean;
      };
      const titans = new Map<number, TV>();

      const addTitan = (id: number, code: TitanCode, lane: number, dist: number) => {
        if (Array.from(titans.values()).filter((t) => t.lane === lane && !t.dead).length >= CAP) return;
        const rig = buildTitan(code);
        const h = TITANS[code].height * (code === 4 ? 1 : 1.5);
        rig.root.scale.setScalar(0.001);
        rig.root.rotation.y = -Math.PI / 2;
        const z = LANE_Z[lane] + (code === 4 ? (Math.random() - 0.5) * 10 : (Math.random() - 0.5) * 34);
        const x = xOf(dist) + h * 0.15;
        rig.root.position.set(x, 0, z);
        scene.add(rig.root);
        dust.emit(new V(x, 1, z), code === 4 ? 40 : 14, "#8b7865", h * 0.4, h * 0.5, 1.6, 2, 3);
        titans.set(id, { id, code, lane, rig, h, z, x, fromX: x, toX: x, moveT: 1, stride: h * (code === 2 ? 1.4 : 0.9), phase: Math.random() * 6, hit: 0, punch: 0, dead: 0, grow: 0, breach: false });
      };

      const pose = (t: TV, dt: number, moving: boolean) => {
        const r = t.rig;
        const fast = t.code === 2;
        const amp = moving ? (fast ? 0.95 : t.code === 4 ? 0.45 : 0.6) : 0.06;
        const p = t.phase;
        r.legL.rotation.x = Math.sin(p) * amp;
        r.legR.rotation.x = -Math.sin(p) * amp;
        r.kneeL.rotation.x = Math.max(0, -Math.sin(p - 0.6)) * amp * 1.3;
        r.kneeR.rotation.x = Math.max(0, Math.sin(p - 0.6)) * amp * 1.3;
        r.body.position.y = (t.code === 2 ? 0.56 : 0.5) + (moving ? Math.abs(Math.cos(p)) * 0.02 : Math.sin(p * 0.5) * 0.004);
        const armAmp = fast ? 0 : amp * 0.8;
        r.armL.rotation.x = fast ? 1.2 + Math.sin(p) * 0.25 : -Math.sin(p) * armAmp;
        r.armR.rotation.x = fast ? 1.2 - Math.sin(p) * 0.25 : Math.sin(p) * armAmp;
        r.elbowL.rotation.x = fast ? 0.6 : -0.3 - Math.max(0, Math.sin(p)) * 0.3;
        r.elbowR.rotation.x = fast ? 0.6 : -0.3 - Math.max(0, -Math.sin(p)) * 0.3;
        r.spine.rotation.z = Math.sin(p) * (t.code === 1 ? 0.06 : 0.03);
        if (t.punch > 0) {
          // overhead slam into the wall
          const k = Math.sin((1 - t.punch) * Math.PI);
          r.armR.rotation.x = -2.6 * k;
          r.armL.rotation.x = t.code === 2 ? -2.6 * Math.sin((1 - t.punch) * Math.PI * 2) : -1.4 * k;
          r.spine.rotation.x = (t.code === 2 ? 0.42 : 0) + 0.35 * k;
          t.punch = Math.max(0, t.punch - dt * 1.8);
        } else if (t.code !== 2) r.spine.rotation.x = 0.04;
        if (t.hit > 0) {
          r.skin.emissive?.setRGB(t.code === 4 ? 1 : t.hit, t.code === 4 ? 0.35 : t.hit * 0.6, t.code === 4 ? 0.12 : t.hit * 0.4);
          t.hit = Math.max(0, t.hit - dt * 4);
          if (t.hit === 0 && t.code !== 4) r.skin.emissive.setRGB(0, 0, 0);
        }
      };

      /* ── weapons on the wall ──────────────────────────────── */
      const iron = new THREE.MeshStandardMaterial({ color: "#2b2d31", metalness: 0.75, roughness: 0.35 });
      const brass = new THREE.MeshStandardMaterial({ color: "#a07a3e", metalness: 0.8, roughness: 0.3 });
      type WV = { code: WeaponCode; lane: number; g: import("three").Group; turret: import("three").Group; muzzle: import("three").Object3D; pop: number; recoil: number; spikes?: import("three").Group };
      const weapons = new Map<number, WV>();
      const slotCount = [0, 0, 0];
      const trapCount = [0, 0, 0];

      const addWeapon = (id: number, code: WeaponCode, lane: number) => {
        const g = new THREE.Group();
        const turret = new THREE.Group();
        g.add(turret);
        const muzzle = new THREE.Object3D();
        let spikes: import("three").Group | undefined;
        if (code === 4) {
          const k = trapCount[lane]++;
          g.position.set(4, 0, LANE_Z[lane] - 22 + (k % 6) * 9);
          part(g, cube, iron, [0, 0.3, 0], [6, 0.6, 7]);
          spikes = new THREE.Group();
          g.add(spikes);
          for (let i = 0; i < 9; i++) {
            const s = new THREE.Mesh(new THREE.ConeGeometry(0.5, 6, 6), brass);
            s.position.set(-2 + (i % 3) * 2, 3, -2.4 + Math.floor(i / 3) * 2.4);
            s.rotation.z = -0.35;
            spikes.add(s);
          }
          spikes.scale.y = 0.08;
          muzzle.position.set(0, 2, 0);
          g.add(muzzle);
        } else {
          const k = slotCount[lane]++;
          g.position.set(-3 - Math.floor(k / 8) * 4, WALL_H, LANE_Z[lane] - 24 + (k % 8) * 6.8);
          part(g, new THREE.CylinderGeometry(1.4, 1.8, 1.2, 10), iron, [0, 0.6, 0], [1, 1, 1]);
          turret.position.y = 1.6;
          if (code === 1) {
            const b = part(turret, new THREE.CylinderGeometry(0.75, 1.0, 6, 12), iron, [2.6, 0.4, 0], [1, 1, 1]);
            b.rotation.z = -Math.PI / 2;
            part(turret, new THREE.TorusGeometry(0.85, 0.22, 6, 14), brass, [5.6, 0.4, 0], [1, 1, 1]).rotation.y = Math.PI / 2;
            muzzle.position.set(6, 0.4, 0);
          } else if (code === 2) {
            const b = part(turret, new THREE.CylinderGeometry(0.32, 0.45, 11, 10), iron, [5, 0.5, 0], [1, 1, 1]);
            b.rotation.z = -Math.PI / 2;
            part(turret, cube, brass, [0.5, 0.5, 0], [2.2, 1.1, 1.2]);
            muzzle.position.set(10.5, 0.5, 0);
          } else {
            const box = new THREE.Group();
            box.position.set(1.4, 0.8, 0);
            box.rotation.z = 0.6;
            turret.add(box);
            part(box, cube, iron, [0, 0, 0], [3.4, 2.6, 2.6]);
            for (let i = 0; i < 9; i++) {
              const t = part(box, new THREE.CylinderGeometry(0.32, 0.32, 3.2, 8), brass, [1.8, -0.75 + (i % 3) * 0.75, -0.75 + Math.floor(i / 3) * 0.75], [1, 1, 1]);
              t.rotation.z = -Math.PI / 2;
            }
            box.add(muzzle);
            muzzle.position.set(3.4, 0, 0);
          }
          turret.add(muzzle);
        }
        g.scale.setScalar(0.001);
        scene.add(g);
        weapons.set(id, { code, lane, g, turret, muzzle, pop: 0, recoil: 0, spikes });
        sparks.emit(g.position.clone().add(new V(0, 2, 0)), 30, "#ffd08a", 18, 1.4, 0.7, -20);
      };

      /* ── projectiles ──────────────────────────────────────── */
      type Shot = { mesh: import("three").Mesh; path: import("three").Vector3[]; t: number; dur: number; arc: number; onHit: ((i: number) => void) | null; hitIdx: number; trail: string };
      const shots: Shot[] = [];
      const glow = (c: string, s: [number, number, number]) => {
        const m = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
        m.scale.set(...s);
        scene.add(m);
        return m;
      };
      const pointOn = (path: import("three").Vector3[], t: number, arc: number) => {
        const seg = Math.min(path.length - 2, Math.floor(t * (path.length - 1)));
        const lt = t * (path.length - 1) - seg;
        const p = path[seg].clone().lerp(path[seg + 1], lt);
        p.y += Math.sin(t * Math.PI) * arc;
        return p;
      };
      const chest = (tv: TV) => new V(tv.x, tv.h * 0.62, tv.z);
      const nape = (tv: TV) => new V(tv.x + tv.h * 0.03, tv.h * 0.9, tv.z);

      /* ── damage labels (DOM) ──────────────────────────────── */
      const labelsEl = labels.current!;
      type Lab = { el: HTMLSpanElement; p: import("three").Vector3; t: number };
      const labs: Lab[] = [];
      const label = (p: import("three").Vector3, text: string, kind: "dmg" | "kill" | "armor" | "wall") => {
        // in a crowded late game, routine hit numbers would stack into noise; keep kills and wall hits
        if ((kind === "dmg" || kind === "armor") && labs.length > 14) return;
        if (labs.length > 40) return;
        const el = document.createElement("span");
        el.textContent = text;
        el.className = `absolute whitespace-nowrap font-mono text-[11px] font-bold ${kind === "kill" ? "text-[#ffd25a]" : kind === "armor" ? "text-[#9ec1ff]" : kind === "wall" ? "text-[#ff6a3e]" : "text-white"}`;
        el.style.textShadow = "0 1px 3px rgba(0,0,0,.9)";
        labelsEl.appendChild(el);
        labs.push({ el, p: p.clone(), t: 0 });
      };

      /* ── battle loop ──────────────────────────────────────── */
      let battle = easyBattle();
      let auto = !reduced;
      let speedMul = 1;
      let queue: { at: number; fn: () => void }[] = [];
      let clock = 0;
      let turnStart = 0;
      let busy = false;
      let shake = 0;
      let log: string[] = [];
      let over: string | null = null;
      let restartAt = 0;
      const T = () => 1.25 / speedMul;
      const at = (dt: number, fn: () => void) => queue.push({ at: clock + dt, fn });
      const publish = () => setHud(snapshot(battle, log.slice(0, 4), over));
      const note = (s: string) => {
        log = [s, ...log].slice(0, 6);
      };

      const killTitan = (tv: TV) => {
        if (tv.dead) return;
        tv.dead = 0.0001;
        const top = new V(tv.x, tv.h * 0.7, tv.z);
        sparks.emit(top, tv.code === 4 ? 160 : 50, "#ffb35c", tv.h * 0.9, tv.h * 0.07, 1.2, -25);
        dust.emit(new V(tv.x, 2, tv.z), tv.code === 4 ? 90 : 30, "#9a8573", tv.h * 0.5, tv.h * 0.5, 2.4, 2, 2);
        shake = Math.max(shake, tv.code === 4 ? 2.2 : 0.6);
      };

      const animateTurn = (events: Ev[]) => {
        const dur = T();
        for (const e of events) {
          if (e.k === "buy") {
            addWeapon(e.weapon.id, e.weapon.code, e.weapon.lane);
            note(`Turn ${battle.turn - 1}: bought ${WEAPONS[e.weapon.code].name} for lane ${e.weapon.lane + 1} (−${WEAPONS[e.weapon.code].price})`);
          } else if (e.k === "move") {
            const tv = titans.get(e.id);
            if (tv) {
              tv.fromX = tv.x;
              tv.toX = xOf(e.to) + tv.h * 0.15;
              tv.moveT = 0;
            }
          }
        }
        // weapons fire once the titans have closed in
        let shotIdx = 0;
        for (const e of events) {
          if (e.k !== "shot") continue;
          const w = weapons.get(e.weapon.id);
          const delay = dur * 0.45 + (shotIdx++ % 12) * dur * 0.025;
          at(delay, () => {
            const targets = e.hits.map((h) => ({ h, tv: titans.get(h.id) })).filter((x) => x.tv && !x.tv.dead) as { h: (typeof e.hits)[number]; tv: TV }[];
            const apply = (k: number) => {
              const { h, tv } = targets[k];
              tv.hit = 1;
              const p = e.weapon.code === 2 ? nape(tv) : chest(tv);
              sparks.emit(p, e.weapon.code === 4 ? 40 : 18, e.weapon.code === 2 ? "#ffe9b0" : "#ffa64d", 26, 1.5, 0.6, -30);
              label(p.clone().add(new V(0, 4, 0)), tv.code === 3 ? `−${h.dmg} ÷4` : `−${h.dmg}`, tv.code === 3 ? "armor" : "dmg");
              if (h.killed) {
                label(p.clone().add(new V(0, 9, 0)), `+${TITANS[tv.code].res}`, "kill");
                killTitan(tv);
              }
            };
            if (!w || !targets.length) {
              targets.forEach((_, k) => apply(k));
              return;
            }
            w.recoil = 1;
            const from = w.muzzle.getWorldPosition(new V());
            const aim = targets[targets.length - 1].tv;
            if (w.code !== 4) w.turret.rotation.y = -Math.atan2(aim.z - w.g.position.z, aim.x - w.g.position.x);
            sparks.emit(from, 16, "#ffd28a", 20, 1.6, 0.35, 0);
            dust.emit(from, 6, "#6e655c", 8, 3, 1, 4);
            if (w.code === 4) {
              w.spikes!.scale.y = 1;
              targets.forEach((_, k) => apply(k));
              shake = Math.max(shake, 0.8);
              return;
            }
            if (w.code === 3) {
              // Wall Spread Cannon: a volley across the 20–50 band
              band(w.lane);
              targets.forEach((tg, k) => {
                const m = glow("#ffcf85", [0.7, 0.7, 0.7]);
                shots.push({ mesh: m, path: [from, chest(tg.tv)], t: -k * 0.04, dur: 0.55, arc: 40, onHit: () => apply(k), hitIdx: 0, trail: "#ff9a4d" });
              });
              for (let k = 0; k < 5; k++) {
                const m = glow("#ffcf85", [0.6, 0.6, 0.6]);
                const x = xOf(WEAPONS[3].min + Math.random() * (WEAPONS[3].max - WEAPONS[3].min));
                shots.push({ mesh: m, path: [from, new V(x, 1, LANE_Z[w.lane] + (Math.random() - 0.5) * 40)], t: -0.05 * k, dur: 0.6, arc: 40, onHit: null, hitIdx: 0, trail: "#ff9a4d" });
              }
              return;
            }
            const path = [from, ...targets.map((tg) => (w.code === 2 ? nape(tg.tv) : chest(tg.tv)))];
            if (w.code === 1) {
              // Anti Titan Shell pierces through the five nearest, in order
              const ord = targets.map((_, k) => k).sort((a, b) => targets[a].tv.x - targets[b].tv.x);
              const m = glow("#ffd9a0", [0.9, 0.9, 2.6]);
              shots.push({ mesh: m, path: [from, ...ord.map((k) => chest(targets[k].tv))], t: 0, dur: 0.32 + ord.length * 0.04, arc: 0, onHit: (i) => apply(ord[i]), hitIdx: 0, trail: "#ffb066" });
            } else {
              const m = glow("#fff1c4", [0.35, 0.35, 4.5]);
              shots.push({ mesh: m, path, t: 0, dur: 0.22, arc: 0, onHit: () => apply(0), hitIdx: 0, trail: "#fff1c4" });
            }
          });
        }
        for (const e of events) {
          if (e.k === "wall") {
            const tv = titans.get(e.id);
            at(dur * 0.62, () => {
              if (tv && !tv.dead) tv.punch = 1;
            });
            at(dur * 0.78, () => {
              const p = new V(1, Math.min(WALL_H - 4, (tv?.h ?? 15) * 0.8), tv?.z ?? LANE_Z[e.lane]);
              dust.emit(p, 14 * e.times, "#a39484", 14, 6, 1.5, -6);
              sparks.emit(p, 8 * e.times, "#ffcf9a", 14, 1, 0.4);
              label(p.clone().add(new V(6, 6, 0)), e.times === 2 ? `−${e.dmg}×2` : `−${e.dmg}`, "wall");
              shake = Math.max(shake, e.dmg >= 85 ? 1.2 : 0.35);
            });
          } else if (e.k === "lost") {
            at(dur * 0.85, () => {
              collapse(e.lane);
              note(`Turn ${battle.turn - 1}: lane ${e.lane + 1}'s wall has fallen`);
            });
          } else if (e.k === "spawn") {
            at(dur * 0.9, () => addTitan(e.titan.id, e.titan.code, e.titan.lane, e.titan.dist));
          } else if (e.k === "phase") {
            at(dur * 0.95, () => {
              setBanner({ title: PHASE_COPY[e.phase][0], sub: PHASE_COPY[e.phase][1], key: Date.now() });
              const tint = e.phase === "GRUMBLING" ? ["#160f14", "#6b2a24", "#e2683c"] : ["#1f2742", "#80565f", "#f19a6c"];
              skyUniforms.top.value.set(tint[0]);
              skyUniforms.mid.value.set(tint[1]);
              skyUniforms.hor.value.set(tint[2]);
              (scene.fog as import("three").Fog).color.set(e.phase === "GRUMBLING" ? "#a8543c" : "#cf9378");
            });
          }
        }
        // titans the engine still tracks but we haven't drawn yet (beyond the cap)
        at(dur * 0.92, () => {
          for (const l of battle.lanes) {
            if (l.lost) continue;
            for (const t of [...l.titans].sort((a, b) => a.dist - b.dist)) if (!titans.has(t.id)) addTitan(t.id, t.code, l.index, t.dist);
          }
        });
      };

      const band = (laneI: number) => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(xOf(WEAPONS[3].max) - xOf(WEAPONS[3].min), 52),
          new THREE.MeshBasicMaterial({ color: "#ffd2a0", transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }),
        );
        m.rotation.x = -Math.PI / 2;
        m.position.set((xOf(WEAPONS[3].min) + xOf(WEAPONS[3].max)) / 2, 0.6, LANE_Z[laneI]);
        scene.add(m);
        fades.push({ m, t: 0, dur: 0.5 });
      };
      const fades: { m: import("three").Mesh; t: number; dur: number }[] = [];

      const collapse = (laneI: number) => {
        for (const b of segments[laneI]) {
          b.v.set(Math.random() * 14 + 4, Math.random() * 10, (Math.random() - 0.5) * 14);
          b.w.set((Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.5);
          collapsing.push(b);
        }
        dust.emit(new V(0, 25, LANE_Z[laneI]), 260, "#a59684", 40, 26, 3.5, 3, 4);
        shake = 3;
        weapons.forEach((w) => {
          if (w.lane === laneI && w.code !== 4) w.pop = -1;
        });
        titans.forEach((t) => {
          if (t.lane === laneI && !t.dead) {
            t.breach = true;
            t.fromX = t.x;
            t.toX = -120;
            t.moveT = 0;
          }
        });
      };

      const step = () => {
        if (over) return;
        busy = true;
        turnStart = clock;
        const events = auto ? commanderTurn(battle) : pendingAction ? pendingAction() : battle.passTurn();
        pendingAction = null;
        animateTurn(events);
        if (battle.isGameOver()) {
          over = `All walls breached at turn ${battle.turn}. Score ${battle.score}.`;
          restartAt = clock + 6;
        }
        publish();
      };
      let pendingAction: (() => Ev[]) | null = null;

      const restart = () => {
        titans.forEach((t) => scene.remove(t.rig.root));
        titans.clear();
        weapons.forEach((w) => scene.remove(w.g));
        weapons.clear();
        slotCount.fill(0);
        trapCount.fill(0);
        segments.forEach((seg, li) =>
          seg.forEach((b, i) => {
            const r = Math.floor(i / 3);
            const c = i % 3;
            b.m.position.set(-7, (WALL_H / 3) * (r + 0.5), LANE_Z[li] - 62 / 3 + c * (62 / 3));
            b.m.rotation.set(0, 0, 0);
            b.m.visible = true;
          }),
        );
        collapsing.length = 0;
        queue = [];
        battle = easyBattle();
        log = [];
        over = null;
        skyUniforms.top.value.set("#253150");
        skyUniforms.mid.value.set("#8d6a77");
        skyUniforms.hor.value.set("#f6b487");
        (scene.fog as import("three").Fog).color.set("#d9a68c");
        setBanner({ title: "Utopia District", sub: "Three lanes, 10,000 HP of wall each, 750 resources", key: Date.now() });
        publish();
        busy = false;
      };

      ctl.current = {
        act: (code, laneI) => {
          if (busy || over) return;
          const l = battle.lanes[laneI];
          if (code && (l.lost || battle.resources < WEAPONS[code].price)) return;
          pendingAction = () => (code ? battle.purchaseWeapon(code, laneI) : battle.passTurn());
          step();
        },
        auto: (on) => {
          auto = on;
        },
        restart,
        speed: (s) => {
          speedMul = s;
        },
      };

      /* ── camera ───────────────────────────────────────────── */
      const camBase = new V(-10, 64, -118);
      const look = new V(150, 26, 30);

      /* ── frame loop ───────────────────────────────────────── */
      let visible = true;
      const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
      io.observe(host);
      let last = performance.now();
      let raf = 0;
      const tmp = new V();

      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (!visible) {
          last = now;
          return;
        }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        clock += dt;

        // run due events
        if (queue.length) {
          const due = queue.filter((q) => q.at <= clock);
          queue = queue.filter((q) => q.at > clock);
          due.forEach((q) => q.fn());
        }
        if (busy && clock - turnStart >= T()) {
          busy = false;
          publish();
        }
        if (!busy && !over && auto) step();
        if (over && auto && clock > restartAt) restart();

        // titans
        titans.forEach((tv, id) => {
          tv.grow = Math.min(1, tv.grow + dt * 2.5);
          let moving = false;
          if (tv.moveT < 1) {
            tv.moveT = Math.min(1, tv.moveT + dt / (T() * (tv.breach ? 3 : 0.85)));
            const nx = tv.fromX + (tv.toX - tv.fromX) * tv.moveT;
            tv.phase += (Math.abs(nx - tv.x) / tv.stride) * Math.PI;
            tv.x = nx;
            moving = true;
          } else tv.phase += dt * 1.5;
          if (tv.dead) {
            tv.dead += dt;
            const k = Math.min(1, tv.dead / 1.1);
            tv.rig.root.rotation.x = -k * 1.45;
            tv.rig.root.position.y = -k * tv.h * 0.08 - Math.max(0, tv.dead - 1.4) * tv.h * 0.4;
            if (tv.dead > 1.0 && tv.dead < 1.1) dust.emit(new V(tv.x + tv.h * 0.5, 2, tv.z), tv.code === 4 ? 120 : 24, "#9a8573", tv.h * 0.4, tv.h * 0.45, 2, 2, 2);
            if (tv.dead > 2.6) {
              scene.remove(tv.rig.root);
              titans.delete(id);
            }
          } else pose(tv, dt, moving);
          if (tv.breach && tv.x < -60) {
            scene.remove(tv.rig.root);
            titans.delete(id);
          }
          tv.rig.root.position.x = tv.x;
          tv.rig.root.scale.setScalar(tv.h * (0.001 + tv.grow * 0.999) * (tv.code === 4 ? 1 : 1));
          if (tv.code === 4 && moving && !tv.dead && Math.sin(tv.phase) * Math.sin(tv.phase - dt * 3) < 0) {
            dust.emit(new V(tv.x, 1, tv.z), 18, "#8f7c69", 16, 12, 1.6, 2, 3);
            shake = Math.max(shake, 0.5);
          }
        });

        // weapons
        weapons.forEach((w) => {
          if (w.pop >= 0) w.pop = Math.min(1, w.pop + dt * 3);
          else {
            w.g.position.y -= dt * 30;
            w.g.rotation.z += dt;
          }
          const s = w.pop >= 0 ? 1 - Math.pow(1 - w.pop, 3) * (1 - w.pop * 0.3) : 1;
          w.g.scale.setScalar(Math.max(0.001, s));
          if (w.recoil > 0) {
            w.turret.position.x = -w.recoil * 0.8;
            w.recoil = Math.max(0, w.recoil - dt * 4);
          }
          if (w.spikes && w.spikes.scale.y > 0.08) w.spikes.scale.y = Math.max(0.08, w.spikes.scale.y - dt * 1.2);
        });

        // projectiles
        for (let i = shots.length - 1; i >= 0; i--) {
          const s = shots[i];
          s.t += dt / (s.dur / Math.max(1, speedMul * 0.7));
          if (s.t < 0) {
            s.mesh.visible = false;
            continue;
          }
          s.mesh.visible = true;
          const t = Math.min(1, s.t);
          const p = pointOn(s.path, t, s.arc);
          const ahead = pointOn(s.path, Math.min(1, t + 0.02), s.arc);
          s.mesh.position.copy(p);
          s.mesh.lookAt(ahead);
          sparks.emit(p, 2, s.trail, 2, 1.2, 0.3, 0);
          const segs = s.path.length - 1;
          while (s.onHit && s.hitIdx < segs && t >= (s.hitIdx + 1) / segs - 1e-6) s.onHit(s.hitIdx++);
          if (t >= 1) {
            if (!s.onHit) dust.emit(p, 10, "#7d6a58", 10, 6, 1.2, 2, 2);
            scene.remove(s.mesh);
            shots.splice(i, 1);
          }
        }

        // wall rubble
        for (const b of collapsing) {
          if (!b.m.visible) continue;
          b.v.y -= 40 * dt;
          b.m.position.addScaledVector(b.v, dt);
          b.m.rotation.x += b.w.x * dt;
          b.m.rotation.z += b.w.z * dt;
          if (b.m.position.y < -10) b.m.visible = false;
          if (b.m.position.y < 6 && b.v.y < -5) {
            b.v.multiplyScalar(0.3);
            b.v.y = Math.abs(b.v.y) * 0.2;
            dust.emit(b.m.position.clone(), 10, "#a39484", 12, 10, 2, 2, 2);
          }
        }
        for (let i = fades.length - 1; i >= 0; i--) {
          const f = fades[i];
          f.t += dt / f.dur;
          (f.m.material as import("three").MeshBasicMaterial).opacity = 0.16 * (1 - f.t);
          if (f.t >= 1) {
            scene.remove(f.m);
            fades.splice(i, 1);
          }
        }

        sparks.step(dt);
        dust.step(dt);

        // camera: slow drift along the wall, with impact shake
        const drift = reduced ? 0 : Math.sin(clock * 0.06);
        camera.position.set(camBase.x + (reduced ? 0 : Math.sin(clock * 0.11) * 3), camBase.y + (reduced ? 0 : Math.sin(clock * 0.08) * 2), camBase.z + drift * 14);
        tmp.set(look.x, look.y, look.z + drift * 30);
        if (shake > 0.01 && !reduced) {
          camera.position.x += (Math.random() - 0.5) * shake;
          camera.position.y += (Math.random() - 0.5) * shake;
          shake *= Math.pow(0.02, dt);
        }
        camera.lookAt(tmp);

        // labels
        const w = host.clientWidth;
        const h = host.clientHeight;
        for (let i = labs.length - 1; i >= 0; i--) {
          const lb = labs[i];
          lb.t += dt;
          lb.p.y += dt * 9;
          const v = lb.p.clone().project(camera);
          lb.el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%,-50%)`;
          lb.el.style.opacity = String(Math.max(0, 1 - lb.t / 1.1));
          if (lb.t > 1.1 || v.z > 1) {
            lb.el.remove();
            labs.splice(i, 1);
          }
        }

        composer.render();
      };

      // opening: a few turns already played, so the field is busy from the first frame
      // __aotPrewarm lets a test jump ahead to the late game
      const pre = (window as unknown as { __aotPrewarm?: number }).__aotPrewarm ?? (reduced ? 22 : 7);
      for (let i = 0; i < pre; i++) commanderTurn(battle);
      battle.lanes.forEach((l) => {
        l.weapons.forEach((w) => addWeapon(w.id, w.code, w.lane));
        l.titans.forEach((t) => addTitan(t.id, t.code, l.index, t.dist));
      });
      titans.forEach((t) => (t.grow = 1));
      weapons.forEach((w) => (w.pop = 1));
      setBanner({ title: "Utopia District", sub: "Three lanes, 10,000 HP of wall each, 750 resources", key: Date.now() });
      publish();
      raf = requestAnimationFrame(frame);

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        labs.forEach((l) => l.el.remove());
        renderer.dispose();
        composer.dispose?.();
        renderer.domElement.remove();
        ctl.current = null;
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (!banner) return;
    const t = window.setTimeout(() => setBanner(null), 2600);
    return () => window.clearTimeout(t);
  }, [banner]);

  const toggleAuto = (on: boolean) => {
    setAuto(on);
    ctl.current?.auto(on);
  };
  const act = (code: WeaponCode | 0) => {
    if (auto) toggleAuto(false);
    ctl.current?.act(code, lane);
  };

  return (
    <div className="select-none">
      <div className="relative overflow-hidden border-[1.5px] border-ink bg-[#1b2233]">
        <div ref={mount} className="aspect-[4/3] w-full sm:aspect-[16/9]" />
        <div ref={labels} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true" />

        {/* HUD */}
        {hud && (
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-2 font-mono text-[9.5px] text-white sm:p-4 sm:text-[11px]">
            <div className="flex items-start justify-between gap-3">
              <div className="rounded bg-black/45 px-2 py-1 backdrop-blur-sm sm:px-2.5 sm:py-1.5">
                <p>
                  turn <b>{hud.turn}</b> &nbsp; <b className="text-[#ffb27a]">{hud.phase}</b>
                  <span className="hidden sm:inline"> &nbsp; titans/turn <b>{hud.perTurn}</b></span>
                </p>
              </div>
              <div className="rounded bg-black/45 px-2 py-1 text-right backdrop-blur-sm sm:px-2.5 sm:py-1.5">
                <p>
                  res <b className="text-[#ffd25a]">{hud.resources}</b> &nbsp; score <b>{hud.score}</b>
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1 sm:gap-2">
              {hud.lanes.map((l, i) => (
                <div key={i} className={`rounded bg-black/50 px-1.5 py-1 backdrop-blur-sm sm:px-2 sm:py-1.5 ${l.lost ? "opacity-50" : ""}`}>
                  <p className="flex justify-between">
                    <span>L{i + 1}</span>
                    <span className="text-white/70">{l.lost ? "breached" : <><span className="hidden sm:inline">danger </span>{l.danger}</>}</span>
                  </p>
                  <div className="mt-1 h-1.5 bg-white/15">
                    <div className="h-full bg-[#ff4f1f] transition-[width] duration-300" style={{ width: `${(l.wall / 10000) * 100}%` }} />
                  </div>
                  <p className="mt-1 hidden justify-between text-white/75 sm:flex">
                    <span>wall {l.wall.toLocaleString()}</span>
                    <span>
                      ⚙{l.weapons[1] + l.weapons[2] + l.weapons[3]} ⌇{l.weapons[4]} · {l.titans} titans
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {banner && (
          <div key={banner.key} className="pointer-events-none absolute inset-x-0 top-[30%] text-center text-white [animation:fadeBanner_2.6s_ease-out_both]">
            <p className="text-3xl font-extrabold uppercase tracking-tight wide sm:text-5xl" style={{ textShadow: "0 4px 24px rgba(0,0,0,.6)" }}>
              {banner.title}
            </p>
            <p className="mt-2 font-mono text-xs text-white/85 sm:text-sm">{banner.sub}</p>
          </div>
        )}
        {hud?.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-center text-white">
            <p className="text-3xl font-extrabold uppercase wide sm:text-5xl">The walls have fallen</p>
            <p className="mt-2 font-mono text-sm text-white/85">{hud.over}</p>
            <button type="button" onClick={() => ctl.current?.restart()} className="btn btn-laser mt-5">
              <RotateCcw size={16} aria-hidden="true" /> Defend again
            </button>
          </div>
        )}
      </div>

      {/* command deck: the original game's shop and turn controls */}
      <div className="mt-3 grid gap-3 lg:grid-cols-[auto_1fr_auto]">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => toggleAuto(!auto)} className={`btn !min-h-[2.5rem] !px-3 text-sm ${auto ? "bg-ink text-ground" : "btn-line"}`}>
            {auto ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            {auto ? "Auto-commander on" : "Auto-commander off"}
          </button>
          {[1, 2].map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={speed === s}
              onClick={() => {
                setSpeed(s);
                ctl.current?.speed(s);
              }}
              className={`readout h-10 w-10 border-[1.5px] border-ink ${speed === s ? "bg-ink text-ground" : ""}`}
            >
              {s}×
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="readout text-ink-soft">lane</span>
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              type="button"
              aria-pressed={lane === i}
              disabled={hud?.lanes[i]?.lost}
              onClick={() => setLane(i)}
              className={`readout h-10 w-10 border-[1.5px] border-ink disabled:opacity-30 ${lane === i ? "bg-laser" : ""}`}
            >
              {i + 1}
            </button>
          ))}
          {([1, 2, 3, 4] as WeaponCode[]).map((c) => (
            <button
              key={c}
              type="button"
              disabled={!hud || hud.resources < WEAPONS[c].price || hud.lanes[lane]?.lost || !!hud.over}
              onClick={() => act(c)}
              className="border-[1.5px] border-ink px-2.5 py-1.5 text-left text-[0.8rem] leading-tight transition-colors hover:bg-ink hover:text-ground disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-ink"
            >
              <span className="block font-semibold">{WEAPONS[c].name}</span>
              <span className="readout text-[0.68rem] opacity-75">
                {WEAPONS[c].price} res · dmg {WEAPONS[c].dmg}
              </span>
            </button>
          ))}
        </div>
        <button type="button" disabled={!!hud?.over} onClick={() => act(0)} className="btn btn-line !min-h-[2.5rem] text-sm disabled:opacity-40">
          Pass turn
        </button>
      </div>
      {hud && hud.log.length > 0 && (
        <ul className="readout mt-2 space-y-0.5 text-ink-soft">
          {hud.log.slice(0, 3).map((l, i) => (
            <li key={i} className={i === 0 ? "text-ink" : ""}>
              {l}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
