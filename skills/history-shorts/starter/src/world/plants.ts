// Cloud-forest planting: recursive (fractal) trees with alpha-masked leaf cards, ferns, tussock grass, frailejones, rocks;
// all scattered with Poisson-disk sampling and drawn instanced.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rnd, normalFrom, type V3 } from "../characters/parts";
import { leafMat } from "./materials";

/** Bridson Poisson-disk sampling on [0,w]x[0,h] */
export const poisson = (w: number, h: number, r: number, seed = 1, k = 14) => {
  const c = r / Math.SQRT2,
    gw = Math.ceil(w / c),
    gh = Math.ceil(h / c),
    grid = new Int32Array(gw * gh).fill(-1),
    pts: [number, number][] = [],
    act: number[] = [];
  let s = seed;
  const R = () => rnd(s++);
  const add = (x: number, y: number) => {
    grid[Math.floor(y / c) * gw + Math.floor(x / c)] = pts.length;
    act.push(pts.length);
    pts.push([x, y]);
  };
  add(R() * w, R() * h);
  while (act.length) {
    const i = Math.floor(R() * act.length),
      [px, py] = pts[act[i]];
    let ok = false;
    for (let q = 0; q < k && !ok; q++) {
      const a = R() * 6.2832,
        d = r * (1 + R()),
        x = px + Math.cos(a) * d,
        y = py + Math.sin(a) * d;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const gx = Math.floor(x / c),
        gy = Math.floor(y / c);
      let bad = false;
      for (let j = Math.max(0, gy - 2); j <= Math.min(gh - 1, gy + 2) && !bad; j++)
        for (let e = Math.max(0, gx - 2); e <= Math.min(gw - 1, gx + 2); e++) {
          const n = grid[j * gw + e];
          if (n >= 0 && (pts[n][0] - x) ** 2 + (pts[n][1] - y) ** 2 < r * r) {
            bad = true;
            break;
          }
        }
      if (!bad) {
        add(x, y);
        ok = true;
      }
    }
    if (!ok) {
      act[i] = act[act.length - 1];
      act.pop();
    }
  }
  return pts;
};
const tex = (w: number, h: number, d: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  d(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const leaf = (
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  a: number,
  l: number,
  w: number,
  c: string,
  vein: string,
) => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(w, -l * 0.45, 0, -l);
  g.quadraticCurveTo(-w, -l * 0.45, 0, 0);
  g.fill();
  g.strokeStyle = vein;
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, -l * 0.92);
  g.stroke();
  g.restore();
};
const clusterTex = () =>
  tex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 74; i++) {
      const a = rnd(i) * 6.3,
        r = Math.sqrt(rnd(i + 40)) * 84,
        k = i / 74;
      leaf(
        g,
        128 + Math.cos(a) * r,
        128 + Math.sin(a) * r,
        a + 1.57 + (rnd(i + 7) - 0.5),
        34 + rnd(i + 2) * 14,
        12,
        `hsl(${84 + rnd(i + 3) * 34},${40 + rnd(i) * 20}%,${16 + k * 22}%)`,
        "rgba(190,205,120,.5)",
      );
    }
  });
const frondTex = () =>
  tex(128, 512, (g) => {
    g.clearRect(0, 0, 128, 512);
    g.strokeStyle = "#5a6a26";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(64, 512);
    g.lineTo(64, 14);
    g.stroke();
    for (let i = 0; i < 34; i++) {
      const t = i / 34,
        y = 496 - t * 478,
        l = 60 * Math.sin(Math.PI * (0.12 + 0.86 * (1 - t))) ** 0.8;
      for (const s of [-1, 1])
        leaf(
          g,
          64,
          y,
          s * 1.15,
          l,
          9,
          `hsl(${88 + rnd(i) * 22},48%,${22 + rnd(i + s) * 14}%)`,
          "rgba(200,215,120,.45)",
        );
    }
  });
const bladeTex = () =>
  tex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 46; i++) {
      const x = 128 + (rnd(i) - 0.5) * 90,
        b = (rnd(i + 9) - 0.5) * 170,
        h = 130 + rnd(i + 4) * 118;
      g.fillStyle = `hsl(${50 + rnd(i + 2) * 36},${40 + rnd(i) * 16}%,${26 + rnd(i + 6) * 26}%)`;
      g.beginPath();
      g.moveTo(x - 3.4, 256);
      g.quadraticCurveTo(x + b * 0.2, 256 - h * 0.6, x + b, 256 - h);
      g.quadraticCurveTo(x + b * 0.2 + 7, 256 - h * 0.6, x + 3.4, 256);
      g.fill();
    }
  });
const sway = (g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => number) => {
  const p = g.attributes.position,
    a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) a[i] = f(p.getX(i), p.getY(i), p.getZ(i));
  g.setAttribute("aSway", new THREE.BufferAttribute(a, 1));
  return g;
};

/** L-system style recursion: each limb splits by the golden angle until `depth` runs out; tips carry leaf cards */
export const fractalTree = (seed: number, H: number, depth: number, cards: number, cs: number) => {
  const wood: THREE.BufferGeometry[] = [],
    tips: THREE.Vector3[] = [];
  let n = seed * 97;
  const limb = (p: THREE.Vector3, d: THREE.Vector3, len: number, r: number, lv: number) => {
    const mid = p
        .clone()
        .addScaledVector(d, len * 0.5)
        .add(new THREE.Vector3(rnd(n++) - 0.5, 0, rnd(n++) - 0.5).multiplyScalar(len * 0.16)),
      e = p
        .clone()
        .addScaledVector(d, len)
        .add(new THREE.Vector3(0, len * 0.05, 0));
    const c = new THREE.CatmullRomCurve3([p, mid, e]),
      sg = lv > 2 ? 5 : 2,
      rs = lv > 2 ? 8 : 4,
      g = new THREE.TubeGeometry(c, sg, 1, rs),
      q = g.attributes.position;
    for (let i = 0; i <= sg; i++) {
      const o = c.getPointAt(i / sg),
        k = r * (1 - (0.36 * i) / sg) * (lv === depth ? 1 + 0.7 * Math.pow(1 - i / sg, 5) : 1);
      for (let j = 0; j <= rs; j++) {
        const ix = i * (rs + 1) + j;
        q.setXYZ(
          ix,
          o.x + (q.getX(ix) - o.x) * k,
          o.y + (q.getY(ix) - o.y) * k,
          o.z + (q.getZ(ix) - o.z) * k,
        );
      }
    }
    wood.push(g);
    if (lv <= 1) {
      tips.push(e);
      return;
    }
    const kids = lv === depth ? 4 : 2 + (rnd(n++) > 0.55 ? 1 : 0);
    for (let k = 0; k < kids; k++) {
      const az = k * 2.39996 + rnd(n++) * 0.9 + lv,
        sp = 0.5 + rnd(n++) * 0.42,
        ax = new THREE.Vector3(Math.cos(az), 0, Math.sin(az));
      const nd = d.clone().multiplyScalar(Math.cos(sp)).addScaledVector(ax, Math.sin(sp)).normalize();
      limb(
        e.clone().addScaledVector(d, -len * 0.12 * k),
        nd,
        len * (0.68 + rnd(n++) * 0.14),
        r * 0.6,
        lv - 1,
      );
    }
    if (lv <= 2) tips.push(e);
  };
  limb(
    new THREE.Vector3(0, -0.4, 0),
    new THREE.Vector3((rnd(seed) - 0.5) * 0.24, 1, (rnd(seed + 3) - 0.5) * 0.24).normalize(),
    H * 0.36,
    H * 0.034,
    depth,
  );
  const ctr = tips.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(tips.length);
  const lf: THREE.BufferGeometry[] = [];
  for (const t of tips)
    for (let k = 0; k < cards; k++) {
      const g = new THREE.PlaneGeometry(cs, cs);
      const s = 0.75 + rnd(n++) * 0.55;
      g.scale(s, s, 1);
      g.rotateX((rnd(n++) - 0.5) * 2.2);
      g.rotateY(rnd(n++) * 6.3);
      g.translate(
        t.x + (rnd(n++) - 0.5) * cs * 0.8,
        t.y + (rnd(n++) - 0.5) * cs * 0.6,
        t.z + (rnd(n++) - 0.5) * cs * 0.8,
      );
      const N = g.attributes.normal,
        P = g.attributes.position;
      for (let i = 0; i < N.count; i++) {
        const v = new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i))
          .sub(ctr)
          .normalize()
          .add(new THREE.Vector3(0, 0.35, 0))
          .normalize();
        N.setXYZ(i, v.x, v.y, v.z);
      }
      lf.push(g);
    }
  const L = mergeGeometries(lf)!;
  sway(L, (_, y) => Math.max(0, y / H));
  return { wood: mergeGeometries(wood)!, leaves: L };
};
const fernGeo = (n: number, L: number) => {
  const gs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.PlaneGeometry(L * 0.34, L, 2, 8),
      p = g.attributes.position,
      up = 0.55 + rnd(i + 5) * 0.4,
      len = 0.75 + rnd(i) * 0.4;
    for (let j = 0; j < p.count; j++) {
      const t = p.getY(j) / L + 0.5,
        x = p.getX(j);
      p.setXYZ(j, x * len, Math.sin(t * 2.0) * L * 0.62 * up, t * L * 0.85 * len + Math.abs(x) * -0.1);
    }
    g.computeVertexNormals();
    g.rotateY((i / n) * 6.283 + rnd(i) * 0.4);
    gs.push(g);
  }
  return sway(mergeGeometries(gs)!, (_, y) => y * 1.2);
};
const tuftGeo = () => {
  const gs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) gs.push(new THREE.PlaneGeometry(1, 1).translate(0, 0.48, 0).rotateY(i * 0.785));
  const g = mergeGeometries(gs)!;
  const N = g.attributes.normal;
  for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0);
  return sway(g, (_, y) => y * 1.5);
};
/** frailejon: the furry rosette plant of the Andean paramo */
const frailejon = () => {
  const lv: THREE.BufferGeometry[] = [],
    tr: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.13, 0.17, 0.9, 10).translate(0, 0.42, 0)],
    fl: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 54; i++) {
    const t = i / 54,
      g = new THREE.PlaneGeometry(0.13, 0.72, 2, 4),
      p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const v = p.getY(j) / 0.72 + 0.5,
        x = p.getX(j) * (1 - Math.pow(Math.abs(v * 2 - 0.9), 3) * 0.7);
      p.setXYZ(j, x, -v * v * 0.16 + Math.abs(x) * 0.5, v * 0.72);
    }
    g.computeVertexNormals();
    g.rotateX(-(0.05 + t * 1.35));
    g.translate(0, 0.86 + t * 0.12, 0.02);
    g.rotateY(i * 2.39996);
    lv.push(g);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    fl.push(
      new THREE.CylinderGeometry(0.012, 0.014, 0.5, 5)
        .rotateZ(-0.35)
        .rotateY(a)
        .translate(Math.cos(a) * 0.1, 1.35, -Math.sin(a) * 0.1),
    );
    fl.push(
      new THREE.IcosahedronGeometry(0.06, 1)
        .scale(1, 0.7, 1)
        .translate(Math.cos(a) * 0.2, 1.62, -Math.sin(a) * 0.2),
    );
  }
  return {
    l: sway(mergeGeometries(lv)!, () => 0.2),
    t: mergeGeometries(tr)!,
    f: mergeGeometries(fl.map((g) => g.toNonIndexed()))!,
  };
};
const rockRaw = (seed: number, det: number) => {
  const g = new THREE.IcosahedronGeometry(1, det),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
    const n =
      Math.sin(v.x * 2.7 + seed) * Math.cos(v.y * 3.1 + seed * 2) * 0.16 +
      Math.sin(v.z * 5.3 + v.x * 4 + seed) * 0.08 +
      Math.sin(v.y * 11 + v.z * 9) * 0.03;
    const k = 1 + n;
    p.setXYZ(i, v.x * k * 1.15, Math.max(-0.55, v.y * k * 0.72), v.z * k);
  }
  g.computeVertexNormals();
  return g;
};
/** smooth-shaded boulder (shared normals, no facets) */
export const rockGeo = (seed: number, det = 4) => {
  const a = rockRaw(seed, Math.max(det, 3));
  a.deleteAttribute("normal");
  a.deleteAttribute("uv");
  const g = mergeVertices(a, 1e-4);
  const p = g.attributes.position,
    uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) + p.getZ(i) * 0.5;
    uv[i * 2 + 1] = p.getY(i) + p.getZ(i) * 0.3;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
};

export type Spot = { p: V3; s: number; r?: number; tilt?: number; tint?: number };
const tmp = new THREE.Object3D(),
  col = new THREE.Color();
export const scatter = (
  geo: THREE.BufferGeometry,
  m: THREE.Material,
  sp: Spot[],
  cast = true,
  vary = 0.3,
) => {
  const im = new THREE.InstancedMesh(geo, m, Math.max(1, sp.length));
  sp.forEach((q, i) => {
    tmp.position.set(...q.p);
    tmp.rotation.set(q.tilt ?? 0, q.r ?? rnd(i * 7.7) * 6.283, 0);
    tmp.scale.setScalar(q.s);
    tmp.updateMatrix();
    im.setMatrixAt(i, tmp.matrix);
    const k = 1 - vary / 2 + rnd(i * 3.3) * vary;
    im.setColorAt(
      i,
      col.setRGB(k * (1 + (rnd(i + 0.5) - 0.5) * vary * 0.6), k, k * (1 - rnd(i + 0.2) * vary * 0.5)),
    );
  });
  im.count = sp.length;
  im.castShadow = cast;
  im.receiveShadow = true;
  im.frustumCulled = false;
  return im;
};
let M: {
  leaf: THREE.Material;
  frond: THREE.Material;
  blade: THREE.Material;
  bark: THREE.Material;
  frail: THREE.Material;
  yel: THREE.Material;
} | null = null;
const mats = () => {
  if (M) return M;
  const h = document.createElement("canvas");
  h.width = h.height = 256;
  const g = h.getContext("2d")!;
  g.fillStyle = "#777";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    g.fillStyle = i % 2 ? "rgba(0,0,0,.4)" : "rgba(255,255,255,.35)";
    g.fillRect(rnd(i) * 256, rnd(i + 9) * 256, 3 + rnd(i) * 5, 30 + rnd(i + 4) * 70);
  }
  const bt = tex(256, 256, (q) => {
    q.fillStyle = "#5a4836";
    q.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) {
      q.fillStyle =
        i % 4 === 0 ? "rgba(110,124,56,.5)" : i % 2 ? "rgba(30,20,14,.4)" : "rgba(140,118,92,.35)";
      q.fillRect(rnd(i) * 256, rnd(i + 9) * 256, 3 + rnd(i) * 8, 16 + rnd(i + 4) * 60);
    }
  });
  return (M = {
    leaf: leafMat(clusterTex()),
    frond: leafMat(frondTex()),
    blade: leafMat(bladeTex(), "#ffffff", 0.7),
    bark: new THREE.MeshStandardMaterial({ map: bt, normalMap: normalFrom(h, 3, [1, 1]), roughness: 0.95 }),
    frail: new THREE.MeshStandardMaterial({ color: "#a9b48c", roughness: 0.95, side: THREE.DoubleSide }),
    yel: new THREE.MeshStandardMaterial({ color: "#e0b030", roughness: 0.8 }),
  });
};
const TREES: Record<string, ReturnType<typeof fractalTree>> = {};
/** kind: near (full recursion) or far (short recursion, bigger cards) */
export const forest = (sp: Spot[], near: boolean, variants = 3) => {
  const g = new THREE.Group(),
    m = mats();
  for (let v = 0; v < variants; v++) {
    const k = (near ? "n" : "f") + v;
    TREES[k] ??= near ? fractalTree(v + 2, 6.5, 5, 3, 1.05) : fractalTree(v + 12, 6.5, 3, 5, 2.1);
    const s = sp.filter((_, i) => i % variants === v);
    if (!s.length) continue;
    g.add(scatter(TREES[k].wood, m.bark, s, near), scatter(TREES[k].leaves, m.leaf, s, true, 0.45));
  }
  return g;
};
export const ferns = (sp: Spot[]) => scatter(fernGeo(9, 1), mats().frond, sp);
export const tufts = (sp: Spot[]) => scatter(tuftGeo(), mats().blade, sp, false);
export const frailejones = (sp: Spot[]) => {
  const g = new THREE.Group(),
    q = frailejon(),
    m = mats();
  g.add(scatter(q.l, m.frail, sp, true, 0.15), scatter(q.t, m.bark, sp), scatter(q.f, m.yel, sp, false, 0.1));
  return g;
};
export const rocks = (sp: Spot[], m: THREE.Material) => {
  const g = new THREE.Group();
  for (let v = 0; v < 3; v++)
    g.add(
      scatter(
        rockGeo(v * 3 + 1),
        m,
        sp.filter((_, i) => i % 3 === v),
        true,
        0.25,
      ),
    );
  return g;
};
