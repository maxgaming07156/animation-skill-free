// A lush lawn with flowers, stones, near trees and a hazy forest. Good first location for any outdoor story.
import * as THREE from "three";
import { merge, rnd, type V3 } from "../characters/parts";
import { canvasTex, mat } from "./textures";
import { groundMat, groundU, leafMat } from "./materials";
import { forest, poisson, rocks, scatter, type Spot } from "./plants";

const PI = Math.PI;

const blades = (n: number, h: number, spread: number, seed: number) => {
  const gs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const a = rnd(seed + i) * 6.3,
      r = Math.sqrt(rnd(seed + i + 50)) * spread,
      hh = h * (0.6 + rnd(seed + i + 90) * 0.6),
      b = (rnd(seed + i + 130) - 0.5) * hh * 0.9,
      w = 0.011;
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [-w, 0, 0, w, 0, 0, -w * 0.7 + b * 0.3, hh * 0.55, 0, w * 0.7 + b * 0.3, hh * 0.55, 0, b, hh, 0],
        3,
      ),
    );
    g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    const k = 0.8 + rnd(seed + i + 7) * 0.4;
    g.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(
        [
          0.4 * k,
          0.4 * k,
          0.4 * k,
          0.4 * k,
          0.4 * k,
          0.4 * k,
          0.8 * k,
          0.8 * k,
          0.8 * k,
          0.8 * k,
          0.8 * k,
          0.8 * k,
          1.15 * k,
          1.15 * k,
          1.05 * k,
        ],
        3,
      ),
    );
    g.setAttribute(
      "normal",
      new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3),
    );
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(10).fill(0.5), 2));
    g.setAttribute("aSway", new THREE.Float32BufferAttribute([0, 0, 0.5, 0.5, 1.3], 1));
    g.rotateY(a);
    g.translate(Math.cos(a) * r, 0, Math.sin(a) * r);
    gs.push(g);
  }
  return merge(gs);
};

const flower = (c: string, n: number) => {
  const gs: THREE.BufferGeometry[] = [];
  const col = (g: THREE.BufferGeometry, k: string) => {
    const q = g.index ? g.toNonIndexed() : g,
      m = new THREE.Color(k),
      N = q.attributes.position.count;
    q.setAttribute(
      "color",
      new THREE.BufferAttribute(
        new Float32Array(N * 3).map((_, i) => [m.r, m.g, m.b][i % 3]),
        3,
      ),
    );
    q.setAttribute("aSway", new THREE.BufferAttribute(new Float32Array(N).fill(0.7), 1));
    return q;
  };
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI;
    gs.push(
      col(
        new THREE.SphereGeometry(1, 6, 4)
          .scale(0.01, 0.004, 0.022)
          .translate(0, 0, 0.024)
          .rotateX(-0.35)
          .rotateY(a)
          .translate(0, 0.17, 0),
        c,
      ),
    );
  }
  gs.push(
    col(
      new THREE.SphereGeometry(0.011, 8, 6).translate(0, 0.172, 0),
      c === "#c8302a" ? "#1c1418" : "#f0b428",
    ),
    col(new THREE.CylinderGeometry(0.003, 0.004, 0.17, 4).translate(0, 0.085, 0), "#4a7a2c"),
  );
  return merge(gs);
};


/** Ground height at (x, z). Put every foot and prop on this. */
export const groundY = (x: number, z: number) => {
  const r = Math.hypot(x, z), ss = THREE.MathUtils.smoothstep;
  const near = 0.1 * Math.sin(x * 0.21 + 1) * Math.cos(z * 0.17) * ss(r, 4, 14);
  const mid = 0.5 * Math.sin(x * 0.06) * Math.sin(z * 0.05 + 1) * ss(r, 14, 40);
  const hills = ss(r, 110, 330) * (16 + 14 * Math.sin(x * 0.013 + 2) * Math.cos(z * 0.011));
  return near + mid + hills;
};

const discGeometry = () => {
  const rings = [0];
  for (let r = 0.8; r < 460; r += r < 30 ? 0.9 : r < 90 ? 2.5 : 12) rings.push(r);
  const n = 200, pos: number[] = [], index: number[] = [];
  for (const r of rings) for (let a = 0; a <= n; a++) {
    const t = (a / n) * 2 * PI, x = Math.cos(t) * r, z = Math.sin(t) * r;
    pos.push(x, groundY(x, z), z);
  }
  for (let i = 0; i < rings.length - 1; i++) for (let a = 0; a < n; a++) {
    const k = i * (n + 1) + a;
    index.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
};

export class Meadow {
  root = new THREE.Group();
  constructor() {
    const ground = new THREE.Mesh(discGeometry(), groundMat(groundU({ uScale: 0.34 }), "#dcffb4"));
    ground.receiveShadow = true;
    const white = canvasTex(4, 4, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 4, 4); });
    const plant = (color: string, back: number) => { const m = leafMat(white, color, back); m.vertexColors = true; m.alphaTest = 0; return m; };
    const grass: Spot[] = [], daisies: Spot[] = [], poppies: Spot[] = [], cornflowers: Spot[] = [];
    poisson(44, 44, 0.3, 5, 10).forEach(([a, b], i) => {
      const x = a - 22, z = b - 24;
      if (Math.hypot(x, z) > 13 && rnd(i) > 0.5) return;
      const y = groundY(x, z), q = rnd(i * 1.3 + 4);
      grass.push({ p: [x, y - 0.01, z], s: 0.75 + rnd(i + 2) * 0.7 });
      if (q < 0.06) daisies.push({ p: [x + 0.1, y, z], s: 0.9 + rnd(i) * 0.7 });
      else if (q < 0.085) poppies.push({ p: [x - 0.1, y, z + 0.1], s: 1.1 + rnd(i) * 0.8 });
      else if (q < 0.1) cornflowers.push({ p: [x, y, z - 0.1], s: 1 + rnd(i) * 0.6 });
    });
    const petals = plant("#ffffff", 0.4);
    const stones: Spot[] = poisson(34, 34, 1.1, 41).map(([a, b], i) => ({ p: [a - 17, groundY(a - 17, b - 17) + 0.005, b - 17] as V3, s: 0.015 + rnd(i) ** 3 * 0.075 }));
    const near: Spot[] = [], far: Spot[] = [];
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
      const z = -16 - i * 7;
      near.push({ p: [s * (17.5 + rnd(i) * 1.2), groundY(s * 17.5, z) - 0.1, z], s: 1.35 + rnd(i + 4) * 0.3 });
    }
    poisson(360, 360, 9.5, 15).forEach(([a, b], i) => {
      const x = a - 180, z = b - 180, r = Math.hypot(x, z);
      if (r < 40 || (Math.abs(x) < 30 && z < 0 && r < 100) || (r < 62 && z > 0 && rnd(i) > 0.55)) return;
      far.push({ p: [x, groundY(x, z) - 0.2, z], s: 1.5 + rnd(i + 3) * 1.1 });
    });
    this.root.add(
      ground,
      scatter(blades(15, 0.125, 0.17, 3), plant("#6fa63a", 0.8), grass, false, 0.35),
      scatter(flower("#fffaf0", 9), petals, daisies, false, 0.05),
      scatter(flower("#c8302a", 5), petals, poppies, false, 0.1),
      scatter(flower("#5a78d8", 7), petals, cornflowers, false, 0.1),
      rocks(stones, mat("#a89c86", 0.85)),
      forest(near, true),
      forest(far, false, 4),
    );
  }
}
