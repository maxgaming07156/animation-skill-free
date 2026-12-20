// Shared PBR kit for "Tsar Bomba" (forked from library-alexandria/kit.ts): procedural PBR textures, additive Fire,
// wispy Puffs, terrain, vegetation + new Cold-War textures (corrugated steel, concrete, ice, blueprint, gauges, Earth).
import * as THREE from "three";

export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const hash = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export const mat = (color: string, roughness = 0.75, metalness = 0.02, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export const shadowed = <T extends THREE.Object3D>(o: T, cast = true, receive = true): T => {
  o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = cast; c.receiveShadow = receive; } });
  return o;
};

export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true, repeat?: [number, number]) => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.anisotropy = 8;
  return t;
};

// ---------- Procedural PBR Textures ----------
export const stoneBlockTex = (rx = 4, ry = 4) => canvasTex(512, 512, (g) => {
  g.fillStyle = "#c9bca4"; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * 64;
    for (let colI = -1; colI < 5; colI++) {
      const x = colI * 128 + off, y = row * 64;
      const v = (hash(row * 17 + colI * 31) - 0.5) * 18;
      g.fillStyle = `rgb(${Math.round(206 + v)},${Math.round(192 + v)},${Math.round(166 + v)})`;
      g.fillRect(x + 3, y + 3, 122, 58);
      g.strokeStyle = "rgba(80,68,52,0.35)"; g.lineWidth = 3;
      g.strokeRect(x + 2, y + 2, 124, 60);
    }
  }
  for (let i = 0; i < 600; i++) {
    g.fillStyle = i % 2 ? "rgba(255,250,238,0.08)" : "rgba(60,48,36,0.08)";
    g.fillRect(hash(i) * 512, hash(i + 500) * 512, 4, 4);
  }
}, true, [rx, ry]);

export const brickTex = (rx = 3, ry = 3) => canvasTex(512, 512, (g) => {
  g.fillStyle = "#8a7a68"; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) {
    const off = (row % 2) * 32;
    for (let c = -1; c < 9; c++) {
      const x = c * 64 + off, y = row * 32;
      const v = (hash(row * 29 + c * 13) - 0.5) * 28;
      g.fillStyle = `rgb(${Math.round(168 + v)},${Math.round(98 + v * 0.7)},${Math.round(68 + v * 0.5)})`;
      g.fillRect(x + 2, y + 2, 60, 28);
    }
  }
}, true, [rx, ry]);

export const woodPlankTex = (base = "#7a5232", rx = 2, ry = 2) => canvasTex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    const y = i * 64;
    g.fillStyle = i % 2 ? "rgba(255,235,205,0.06)" : "rgba(20,10,5,0.08)";
    g.fillRect(0, y, 512, 62);
    g.fillStyle = "rgba(25,14,8,0.45)";
    g.fillRect(0, y + 61, 512, 3);
    g.strokeStyle = "rgba(45,26,12,0.16)"; g.lineWidth = 2;
    for (let k = 0; k < 6; k++) {
      g.beginPath(); g.moveTo(0, y + 8 + k * 9);
      g.bezierCurveTo(170, y + 6 + k * 9 + (k % 2 ? 4 : -4), 340, y + 10 + k * 9, 512, y + 8 + k * 9);
      g.stroke();
    }
  }
}, true, [rx, ry]);

export const marbleTex = (rx = 2, ry = 2) => canvasTex(512, 512, (g) => {
  g.fillStyle = "#f2ecdf"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(165,152,130,0.22)"; g.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    g.beginPath();
    let x = hash(i) * 512, y = 0;
    g.moveTo(x, y);
    for (let s = 1; s <= 6; s++) {
      x += (hash(i * 11 + s) - 0.5) * 90;
      y = s * 90;
      g.lineTo(x, y);
    }
    g.stroke();
  }
}, true, [rx, ry]);

export const copperRivetTex = (rx = 2, ry = 2) => canvasTex(512, 512, (g) => {
  g.fillStyle = "#d49b38"; g.fillRect(0, 0, 512, 512);
  const gr = g.createLinearGradient(0, 0, 512, 512);
  gr.addColorStop(0, "rgba(255,240,190,0.18)");
  gr.addColorStop(0.5, "rgba(80,45,10,0.12)");
  gr.addColorStop(1, "rgba(255,230,170,0.14)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(70,42,14,0.45)"; g.lineWidth = 4;
  for (let y = 0; y < 512; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  for (let x = 0; x < 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  for (let y = 14; y < 512; y += 128) {
    for (let x = 16; x < 512; x += 32) {
      g.fillStyle = "#8a5a18"; g.beginPath(); g.arc(x, y, 4.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffe6a0"; g.beginPath(); g.arc(x - 1, y - 1, 2, 0, Math.PI * 2); g.fill();
    }
  }
}, true, [rx, ry]);

export const scrollParchmentTex = () => canvasTex(256, 256, (g) => {
  g.fillStyle = "#efe0bc"; g.fillRect(0, 0, 256, 256);
  const eg = g.createLinearGradient(0, 0, 0, 256);
  eg.addColorStop(0, "rgba(140,95,45,0.42)"); eg.addColorStop(0.14, "rgba(140,95,45,0)");
  eg.addColorStop(0.86, "rgba(140,95,45,0)"); eg.addColorStop(1, "rgba(140,95,45,0.42)");
  g.fillStyle = eg; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(95,62,28,0.35)"; g.fillRect(0, 124, 256, 4);
  g.fillStyle = "#a8242a"; g.fillRect(0, 114, 256, 20);
  g.fillStyle = "#e2b84a"; g.fillRect(0, 121, 256, 6);
  g.strokeStyle = "rgba(70,48,28,0.22)"; g.lineWidth = 2;
  for (let y = 30; y < 100; y += 14) { g.beginPath(); g.moveTo(20, y); g.lineTo(236, y); g.stroke(); }
});

// ---------- Equirect painted skies (used as scene.background AND scene.environment for PBR reflections) ----------
export type SkySpec = {
  stops: [number, string][];
  ground: string;
  sun?: { az: number; el: number; r: number; color: string; glow: string };
  moon?: { az: number; el: number; r: number };
  clouds?: { n: number; color: string; alpha: number; seed: number; band?: [number, number] };
  stars?: number;
  milkyWay?: boolean;
};
export const paintSky = (s: SkySpec) => {
  const t = canvasTex(2048, 1024, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    for (const [v, c] of s.stops) gr.addColorStop(clamp01(v * 2), c);
    g.fillStyle = gr; g.fillRect(0, 0, 2048, 512);
    const gg = g.createLinearGradient(0, 512, 0, 1024);
    gg.addColorStop(0, s.stops[s.stops.length - 1][1]);
    gg.addColorStop(0.08, s.ground);
    gg.addColorStop(1, s.ground);
    g.fillStyle = gg; g.fillRect(0, 512, 2048, 512);
    if (s.milkyWay) {
      g.save();
      g.translate(1024, 260); g.rotate(-0.28);
      for (let i = 0; i < 45; i++) {
        const x = (hash(i + 200) - 0.5) * 2000, y = (hash(i + 300) - 0.5) * 140;
        const r = 60 + hash(i + 400) * 110;
        const ng = g.createRadialGradient(x, y, 4, x, y, r);
        ng.addColorStop(0, i % 2 ? "rgba(110,140,220,0.08)" : "rgba(180,140,220,0.06)");
        ng.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = ng; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
    if (s.stars) {
      for (let i = 0; i < s.stars; i++) {
        const x = hash(i) * 2048, y = hash(i + 999) * 510;
        const r = 0.45 + Math.pow(hash(i + 77), 3) * 1.65;
        const tint = i % 9 === 0 ? "200,220,255" : i % 13 === 0 ? "255,230,195" : "255,255,255";
        g.fillStyle = `rgba(${tint},${0.3 + hash(i + 5) * 0.7})`;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
    }
    const pos = (az: number, el: number) => [((az / (Math.PI * 2)) % 1 + 1) % 1 * 2048, 512 - (el / (Math.PI / 2)) * 512];
    if (s.sun) {
      const [x, y] = pos(s.sun.az, s.sun.el);
      for (const dx of [-2048, 0, 2048]) {
        const halo = g.createRadialGradient(x + dx, y, s.sun.r * 0.3, x + dx, y, s.sun.r * 9);
        halo.addColorStop(0, s.sun.glow); halo.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = halo; g.beginPath(); g.arc(x + dx, y, s.sun.r * 9, 0, Math.PI * 2); g.fill();
        g.fillStyle = s.sun.color; g.beginPath(); g.arc(x + dx, y, s.sun.r, 0, Math.PI * 2); g.fill();
      }
    }
    if (s.clouds) {
      const c = s.clouds;
      const [b0, b1] = c.band ?? [0.22, 0.47];
      for (let i = 0; i < c.n; i++) {
        const x = hash(i + c.seed) * 2048;
        const y = (b0 + hash(i * 3 + c.seed) * (b1 - b0)) * 1024;
        const w = 65 + hash(i * 7 + c.seed) * 185;
        for (let k = 0; k < 6; k++) {
          const ox = x + (k - 2.5) * w * 0.32, oy = y + Math.sin(k * 1.7 + i) * w * 0.05;
          const rr = w * (0.42 - Math.abs(k - 2.5) * 0.07);
          for (const dx of [-2048, 0, 2048]) {
            const cg = g.createRadialGradient(ox + dx, oy, 2, ox + dx, oy, rr);
            cg.addColorStop(0, c.color.replace("A", String(c.alpha)));
            cg.addColorStop(1, c.color.replace("A", "0"));
            g.fillStyle = cg;
            g.beginPath(); g.ellipse(ox + dx, oy, rr, rr * 0.36, 0, 0, Math.PI * 2); g.fill();
          }
        }
      }
    }
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
};

// ---------- Sculpted terrain with vertex colours ----------
export const terrain = (
  size: number, seg: number,
  height: (x: number, z: number) => number,
  color: (x: number, z: number, h: number) => THREE.Color,
  roughness = 0.95,
) => {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = height(x, z);
    pos.setY(i, h);
    const c = color(x, z, h);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0 }));
  m.receiveShadow = true;
  return m;
};
export const noise2 = (x: number, z: number) =>
  Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09 - 0.7) * 0.6 + Math.sin(x * 0.27 + z * 0.19) * 0.25 + Math.cos(x * 0.051 - z * 0.063 + 2.1) * 0.9;
export const col = (hex: string) => new THREE.Color(hex);
export const mixc = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, clamp01(t));

// ---------- Animated PBR water ----------
export const water = (w: number, d: number, seg: number, color: string, amp = 0.14) => {
  const geo = new THREE.PlaneGeometry(w, d, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const base = new Float32Array(geo.attributes.position.array as Float32Array);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.14, metalness: 0.12, envMapIntensity: 1.25 }));
  mesh.receiveShadow = true;
  const update = (t: number) => {
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2];
      p.setY(i, (Math.sin(x * 0.35 + t * 1.6) * 0.6 + Math.sin(z * 0.42 - t * 1.25 + x * 0.12) * 0.5 + Math.sin((x + z) * 0.9 + t * 2.6) * 0.18) * amp);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
  update(0);
  return { mesh, update };
};

// ---------- Soft wispy smoke / steam puffs (radial-gradient sprites — NEVER hard plastic spheres!) ----------
let _puffTex: THREE.CanvasTexture | null = null;
const getPuffTex = () => {
  if (_puffTex) return _puffTex;
  _puffTex = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 60);
    gr.addColorStop(0, "rgba(255,255,255,0.92)");
    gr.addColorStop(0.38, "rgba(255,255,255,0.52)");
    gr.addColorStop(0.72, "rgba(255,255,255,0.16)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  return _puffTex;
};

export class Puffs {
  group = new THREE.Group();
  private items: { s: THREE.Sprite; mt: THREE.SpriteMaterial }[] = [];
  constructor(n: number, color: string, private o: { rise: number; drift: V3; grow: number; size: number; life: number; spread: number; opacity: number; seed?: number }) {
    const tex = getPuffTex();
    for (let i = 0; i < n; i++) {
      const mt = new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity: 0.5, depthWrite: false });
      const s = new THREE.Sprite(mt);
      this.group.add(s);
      this.items.push({ s, mt });
    }
  }
  update(f: number, on = 1) {
    const n = this.items.length;
    const seed = this.o.seed ?? 0;
    this.items.forEach(({ s, mt }, i) => {
      const age = ((f / this.o.life + i / n) % 1 + 1) % 1;
      const sp = this.o.spread;
      const jx = (hash(i + seed) - 0.5) * sp + Math.sin(age * 5 + i) * sp * 0.25;
      const jz = (hash(i * 3 + seed) - 0.5) * sp + Math.cos(age * 4 + i) * sp * 0.25;
      s.position.set(jx + this.o.drift[0] * age, this.o.rise * age + this.o.drift[1] * age, jz + this.o.drift[2] * age);
      const sc = this.o.size * (0.55 + age * this.o.grow) * 2.1;
      s.scale.set(sc, sc * 0.92, 1);
      mt.rotation = i * 1.1 + age * 0.9;
      mt.opacity = this.o.opacity * on * Math.sin(Math.min(1, age * 1.08) * Math.PI) ** 0.85 * (1 - age * 0.35);
      s.visible = mt.opacity > 0.015;
    });
  }
}

// ---------- Rich multi-layer glowing Fire (soft additive flame tongues + rising glowing sparks + flicker light) ----------
let _flameTex: THREE.CanvasTexture | null = null;
const getFlameTex = () => {
  if (_flameTex) return _flameTex;
  _flameTex = canvasTex(128, 192, (g) => {
    g.clearRect(0, 0, 128, 192);
    const gr = g.createRadialGradient(64, 128, 6, 64, 112, 62);
    gr.addColorStop(0, "rgba(255,255,230,1)");
    gr.addColorStop(0.28, "rgba(255,190,65,0.92)");
    gr.addColorStop(0.62, "rgba(255,82,18,0.55)");
    gr.addColorStop(1, "rgba(180,20,0,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(64, 6);
    g.bezierCurveTo(106, 60, 120, 130, 96, 172);
    g.quadraticCurveTo(64, 190, 32, 172);
    g.bezierCurveTo(8, 130, 22, 60, 64, 6);
    g.closePath();
    g.fill();
  });
  return _flameTex;
};

export class Fire {
  group = new THREE.Group();
  light: THREE.PointLight;
  private tongues: { s: THREE.Sprite; base: V3; sc: number; spd: number; ph: number }[] = [];
  private sparks: THREE.Sprite[] = [];
  constructor(private scale = 1, lightI = 7, private seed = 0) {
    const tex = getFlameTex();
    const cols = ["#ff4a10", "#ff7c18", "#ffb830", "#fff4b8"];
    for (let i = 0; i < 12; i++) {
      const layer = i < 4 ? 0 : i < 8 ? 1 : i < 10 ? 2 : 3;
      const mt = new THREE.SpriteMaterial({
        map: tex, color: cols[layer], transparent: true, opacity: layer === 3 ? 0.95 : 0.78,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      });
      const s = new THREE.Sprite(mt);
      const rad = (0.34 - layer * 0.08) * scale;
      const a = (i / 12) * Math.PI * 2 + seed;
      const base: V3 = [Math.cos(a) * rad, (0.55 + layer * 0.08) * scale, Math.sin(a) * rad];
      const sc = (1.15 - layer * 0.22 + hash(i + seed) * 0.25) * scale;
      this.group.add(s);
      this.tongues.push({ s, base, sc, spd: 0.7 + hash(i * 3 + seed) * 0.6, ph: i * 1.4 + seed });
    }
    const pTex = getPuffTex();
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: pTex, color: "#ffda70", transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      }));
      this.group.add(sp);
      this.sparks.push(sp);
    }
    this.light = new THREE.PointLight("#ff8628", lightI, 20 * scale, 1.5);
    this.light.position.set(0, 1.1 * scale, 0);
    this.group.add(this.light);
  }
  update(f: number, amount = 1, lean = 0) {
    this.group.visible = amount > 0.01;
    if (!this.group.visible) return;
    this.tongues.forEach((t, i) => {
      const bob = Math.sin(f * t.spd + t.ph);
      const h = t.sc * (1.28 + bob * 0.24) * amount;
      const w = t.sc * (0.85 - bob * 0.08) * amount;
      t.s.position.set(t.base[0] + lean * t.sc * 0.55 + Math.sin(f * 0.5 + i) * 0.08 * this.scale, t.base[1] * amount + h * 0.18, t.base[2]);
      t.s.scale.set(w, h, 1);
      t.s.material.rotation = -lean * 0.6 + Math.sin(f * 0.4 + i) * 0.12;
    });
    this.sparks.forEach((sp, i) => {
      const age = ((f * 0.032 + i / this.sparks.length + this.seed * 0.1) % 1 + 1) % 1;
      sp.position.set(
        (hash(i + this.seed) - 0.5) * 0.8 * this.scale + lean * age * 1.8 * this.scale + Math.sin(age * 9 + i) * 0.18 * this.scale,
        (0.4 + age * 2.4) * this.scale * amount,
        (hash(i * 5 + this.seed) - 0.5) * 0.8 * this.scale,
      );
      const sc = (0.12 + (1 - age) * 0.12) * this.scale * amount;
      sp.scale.set(sc, sc, 1);
      sp.material.opacity = (1 - age) * 0.9;
    });
    if (this.light.userData.base === undefined) this.light.userData.base = this.light.intensity;
    this.light.intensity = this.light.userData.base * amount * (0.86 + Math.sin(f * 0.9 + this.seed) * 0.1 + Math.cos(f * 1.7) * 0.06);
  }
}

// ---------- Vegetation ----------
export const palm = (h = 6, seed = 0) => {
  const g = new THREE.Group();
  const trunkM = mat("#8a6642", 0.92);
  const segs = 10;
  const bend = (hash(seed) - 0.5) * 0.65;
  for (let i = 0; i < segs; i++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.15 - i * 0.005, 0.2 - i * 0.006, h / segs + 0.08, 9), trunkM);
    const u = i / segs;
    s.position.set(Math.sin(u * 1.5) * bend * h * 0.3, (i + 0.5) * (h / segs), 0);
    s.rotation.z = -bend * 0.42 * u;
    g.add(s);
  }
  const top = new THREE.Vector3(Math.sin(1.5) * bend * h * 0.3, h, 0);
  const cocoM = mat("#5a3b20", 0.85);
  for (let c = 0; c < 3; c++) {
    const co = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), cocoM);
    const ca = (c / 3) * Math.PI * 2;
    co.position.set(top.x + Math.cos(ca) * 0.16, top.y - 0.15, Math.sin(ca) * 0.16);
    g.add(co);
  }
  const leafM = mat("#3b8536", 0.72, 0, { side: THREE.DoubleSide });
  const leafM2 = mat("#4e9a42", 0.72, 0, { side: THREE.DoubleSide });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + seed;
    const tier = i % 2;
    const len = 2.5 + tier * 0.4;
    const lg = new THREE.PlaneGeometry(0.62, len, 2, 7);
    lg.translate(0, len / 2, 0);
    const p = lg.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k), u = y / len;
      p.setZ(k, -Math.pow(clamp01(u), 1.9) * 1.45 - Math.abs(p.getX(k)) * 0.22);
      p.setX(k, p.getX(k) * Math.pow(Math.max(0, Math.sin(clamp01(u) * Math.PI)), 0.7));
    }
    lg.computeVertexNormals();
    const leaf = new THREE.Mesh(lg, tier ? leafM2 : leafM);
    leaf.position.copy(top);
    leaf.rotation.set(0.85 + tier * 0.35, a, 0, "YXZ");
    g.add(leaf);
  }
  return shadowed(g);
};

export const cypress = (h = 5, color = "#2c5a32") => {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, h * 0.22, 7), mat("#5a4030", 0.9));
  trunk.position.y = h * 0.11;
  g.add(trunk);
  for (let i = 0; i < 5; i++) {
    const u = i / 4;
    const r = h * (0.14 - Math.abs(u - 0.35) * 0.08);
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(i % 2 ? color : "#34683a", 0.88, 0, { flatShading: true }));
    puff.scale.set(1, 1.55, 1);
    puff.position.y = h * (0.28 + u * 0.62);
    g.add(puff);
  }
  return shadowed(g);
};

export const roundTree = (h = 4, color = "#3f7a3a") => {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, h * 0.5, 7), mat("#5e4532", 0.9));
  trunk.position.y = h * 0.25;
  g.add(trunk);
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(h * (0.28 - i * 0.025), 1), mat(color, 0.85, 0, { flatShading: true }));
    b.position.set((hash(i + h) - 0.5) * h * 0.32, h * (0.6 + i * 0.09), (hash(i * 2 + h) - 0.5) * h * 0.32);
    g.add(b);
  }
  return shadowed(g);
};

export const pine = (h = 6, color = "#2c5a3a") => {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, h * 0.3, 6), mat("#5a4030", 0.9));
  trunk.position.y = h * 0.15;
  g.add(trunk);
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(h * (0.3 - i * 0.06), h * 0.36, 9), mat(color, 0.85));
    c.position.y = h * (0.38 + i * 0.16);
    g.add(c);
  }
  return shadowed(g);
};

export const rock = (s: number, color = "#8a8178", seed = 0) => {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 1), mat(color, 0.9, 0, { flatShading: true }));
  m.scale.set(1.2 + hash(seed) * 0.4, 0.55 + hash(seed + 1) * 0.3, 1 + hash(seed + 2) * 0.3);
  m.rotation.set(hash(seed + 3) * 3, hash(seed + 4) * 3, 0);
  return shadowed(m);
};

export const grassTuft = (color = "#5a8a3a", seed = 0) => {
  const g = new THREE.Group();
  const m = mat(color, 0.85);
  for (let b = 0; b < 5; b++) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.32 + hash(b + seed) * 0.2, 4), m);
    blade.position.set((hash(b * 3 + seed) - 0.5) * 0.2, 0.15, (hash(b * 5 + seed) - 0.5) * 0.2);
    blade.rotation.set((hash(b + 9 + seed) - 0.5) * 0.6, 0, (hash(b + 11 + seed) - 0.5) * 0.6);
    g.add(blade);
  }
  return g;
};

// ---------- Classical Fluted Column with Molded Base & Capital ----------
export const column = (h: number, r: number, m: THREE.Material) => {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r, h - r * 0.8, 16), m);
  shaft.position.y = h / 2;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(r * 2.7, r * 0.45, r * 2.7), m);
  plinth.position.y = r * 0.225;
  const torusB = new THREE.Mesh(new THREE.TorusGeometry(r * 1.04, r * 0.18, 8, 20), m);
  torusB.rotation.x = Math.PI / 2; torusB.position.y = r * 0.52;
  const neck = new THREE.Mesh(new THREE.TorusGeometry(r * 0.94, r * 0.12, 8, 20), m);
  neck.rotation.x = Math.PI / 2; neck.position.y = h - r * 0.55;
  const echinus = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.32, r * 0.92, r * 0.5, 16), m);
  echinus.position.y = h - r * 0.22;
  const abacus = new THREE.Mesh(new THREE.BoxGeometry(r * 2.8, r * 0.36, r * 2.8), m);
  abacus.position.y = h + r * 0.18;
  g.add(shaft, plinth, torusB, neck, echinus, abacus);
  return shadowed(g);
};

// Spoked iron-rimmed wooden wheel (axle = local Z)
export const wheel = (r: number, w: number, woodM: THREE.Material, brassM: THREE.Material) => {
  const g = new THREE.Group();
  const ironM = mat("#2c3038", 0.45, 0.78);
  const tire = new THREE.Mesh(new THREE.TorusGeometry(r + 0.03, w * 0.14, 8, 28), ironM);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r - 0.03, w * 0.32, 8, 28), woodM);
  g.add(tire, rim);
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.11, w * 0.13, r * 1.85, 6), woodM);
    sp.rotation.z = (i / 10) * Math.PI;
    g.add(sp);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.2, r * 0.22, w * 1.8, 14), brassM);
  hub.rotation.x = Math.PI / 2;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.14, 12, 8), ironM);
  cap.position.z = w * 0.9;
  g.add(hub, cap);
  return shadowed(g);
};

// Detailed Hero's Aeolipile: riveted cauldron with sealed bolted collar, glowing brazier coals,
// flanged brass riser pipes, riveted spinning sphere & tapered curved jet nozzles!
export const aeolipile = (brass: THREE.Material, iron: THREE.Material) => {
  const g = new THREE.Group();
  const copperM = new THREE.MeshStandardMaterial({ map: copperRivetTex(2, 1), roughness: 0.32, metalness: 0.78 });

  const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 0.14, 18), iron);
  brazier.position.y = 0.07;
  const coals = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshBasicMaterial({ color: "#ff5a14", toneMapped: false }));
  coals.scale.set(1, 0.28, 1); coals.position.y = 0.14;
  g.add(brazier, coals);

  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.46, 26, 18), copperM);
  pot.scale.set(1, 0.76, 1); pot.position.y = 0.62;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.41, 0.12, 22), iron);
  collar.position.y = 0.92;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.09, 22), brass);
  lid.position.y = 1.01;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rv = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), brass);
    rv.position.set(Math.cos(a) * 0.37, 0.97, Math.sin(a) * 0.37);
    g.add(rv);
  }
  const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 14), brass);
  gauge.rotation.x = Math.PI / 2; gauge.position.set(0, 0.72, 0.46);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.062, 14), mat("#f5f0e0", 0.4));
  dial.position.set(0, 0.72, 0.482);
  g.add(pot, collar, lid, gauge, dial);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.82, 8), iron);
    leg.position.set(Math.cos(a) * 0.36, 0.38, Math.sin(a) * 0.36);
    leg.rotation.set(Math.sin(a) * 0.24, 0, -Math.cos(a) * 0.24);
    g.add(leg);
  }

  for (const sx of [-1, 1]) {
    const baseFl = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.08, 12), brass);
    baseFl.position.set(sx * 0.32, 0.98, 0);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.78, 12), brass);
    pipe.position.set(sx * 0.44, 1.32, 0);
    const knee = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.16, 10), brass);
    knee.rotation.z = Math.PI / 2; knee.position.set(sx * 0.38, 0.96, 0);
    const bearing = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 8, 14), iron);
    bearing.rotation.y = Math.PI / 2; bearing.position.set(sx * 0.42, 1.66, 0);
    g.add(baseFl, pipe, knee, bearing);
  }

  const ball = new THREE.Group();
  ball.position.set(0, 1.66, 0);
  const sph = new THREE.Mesh(new THREE.SphereGeometry(0.32, 28, 20), copperM);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.322, 0.022, 8, 28), iron);
  band.rotation.y = Math.PI / 2;
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 10), brass);
  axle.rotation.z = Math.PI / 2;
  ball.add(sph, band, axle);
  for (const s of [-1, 1]) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.05, 12), iron);
    flange.position.set(0, s * 0.31, 0);
    const n1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.045, 0.24, 12), brass);
    n1.position.set(0, s * 0.4, 0);
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), brass);
    elbow.position.set(0, s * 0.51, 0);
    const n2 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.036, 0.18, 12), brass);
    n2.rotation.x = Math.PI / 2;
    n2.position.set(0, s * 0.51, s * 0.09);
    ball.add(flange, n1, elbow, n2);
  }
  g.add(ball);
  shadowed(g);
  return { group: g, ball };
};

// Detailed parchment scroll with tie ribbon + wooden end rollers
export const scrollMesh = (len = 0.55, r = 0.065, color = "#efe0bc") => {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 16), mat(color, 0.78));
  body.rotation.z = Math.PI / 2;
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, len * 0.14, 16), mat("#b4242a", 0.6));
  ribbon.rotation.z = Math.PI / 2;
  g.add(body, ribbon);
  const woodM = mat("#6b4222", 0.6);
  const goldM = mat("#dca93a", 0.35, 0.7);
  for (const s of [-1, 1]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.34, r * 0.34, 0.1, 10), woodM);
    rod.rotation.z = Math.PI / 2; rod.position.x = s * (len / 2 + 0.04);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(r * 0.52, 10, 8), goldM);
    knob.position.x = s * (len / 2 + 0.09);
    g.add(rod, knob);
  }
  return shadowed(g);
};

export const bannerTex = (bg: string, fg: string, text: string, eagle = true) =>
  canvasTex(512, 640, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 512, 640);
    g.strokeStyle = fg; g.lineWidth = 18; g.strokeRect(20, 20, 472, 600);
    g.fillStyle = fg;
    if (eagle) {
      g.beginPath();
      g.moveTo(256, 120); g.lineTo(150, 200); g.lineTo(70, 160); g.lineTo(140, 260); g.lineTo(220, 270);
      g.lineTo(256, 330); g.lineTo(292, 270); g.lineTo(372, 260); g.lineTo(442, 160); g.lineTo(362, 200); g.closePath(); g.fill();
      g.beginPath(); g.arc(256, 140, 26, 0, Math.PI * 2); g.fill();
    }
    g.font = "bold 120px Georgia, serif"; g.textAlign = "center";
    g.fillText(text, 256, eagle ? 480 : 360);
  });

// =====================================================================================================
// Tsar Bomba additions — Cold-War industrial textures & helpers
// =====================================================================================================
export const corrugatedTex = (base = "#8c949c", rx = 6, ry = 1) => canvasTex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) {
    const gr = g.createLinearGradient(x, 0, x + 32, 0);
    gr.addColorStop(0, "rgba(0,0,0,0.22)"); gr.addColorStop(0.35, "rgba(255,255,255,0.14)");
    gr.addColorStop(0.7, "rgba(0,0,0,0.05)"); gr.addColorStop(1, "rgba(0,0,0,0.22)");
    g.fillStyle = gr; g.fillRect(x, 0, 32, 512);
  }
  // overlapping sheet seams + rivet rows
  for (let y = 0; y < 512; y += 256) {
    g.fillStyle = "rgba(20,24,28,0.35)"; g.fillRect(0, y, 512, 4);
    for (let x = 8; x < 512; x += 32) { g.fillStyle = "rgba(30,30,30,0.5)"; g.beginPath(); g.arc(x, y + 10, 3, 0, Math.PI * 2); g.fill(); }
  }
  // rust streaks
  for (let i = 0; i < 26; i++) {
    const x = hash(i + 4) * 512, y = hash(i + 40) * 400;
    const gr = g.createLinearGradient(x, y, x, y + 120);
    gr.addColorStop(0, "rgba(120,62,30,0.28)"); gr.addColorStop(1, "rgba(120,62,30,0)");
    g.fillStyle = gr; g.fillRect(x, y, 5, 120);
  }
}, true, [rx, ry]);

export const concreteTex = (rx = 6, ry = 6, base = "#9a9890", lines = true) => canvasTex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    const v = hash(i * 7) > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)";
    g.fillStyle = v; g.fillRect(hash(i) * 512, hash(i + 3000) * 512, 3 + hash(i + 9) * 6, 3 + hash(i + 19) * 6);
  }
  for (let i = 0; i < 9; i++) {
    const x = hash(i + 70) * 512, y = hash(i + 90) * 512, r = 30 + hash(i + 110) * 70;
    const gr = g.createRadialGradient(x, y, 2, x, y, r);
    gr.addColorStop(0, "rgba(40,36,30,0.16)"); gr.addColorStop(1, "rgba(40,36,30,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "rgba(30,30,30,0.45)"; g.fillRect(0, 0, 512, 3); g.fillRect(0, 0, 3, 512);
  if (lines) { g.fillStyle = "rgba(226,184,40,0.85)"; g.fillRect(0, 240, 512, 14); }
}, true, [rx, ry]);

// Military grey-green painted steel with panel seams, rivets and stencilled designation
export const bombSkinTex = () => canvasTex(1024, 512, (g) => {
  g.fillStyle = "#8f9a8c"; g.fillRect(0, 0, 1024, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "rgba(255,255,255,0.08)"); gr.addColorStop(0.5, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,0.1)");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = hash(i) > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)"; g.fillRect(hash(i + 1) * 1024, hash(i + 2) * 512, 6, 3); }
  g.strokeStyle = "rgba(40,44,40,0.55)"; g.lineWidth = 3;
  for (let x = 0; x <= 1024; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  for (const y of [0, 128, 256, 384]) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.fillStyle = "rgba(40,44,40,0.6)";
  for (let x = 0; x <= 1024; x += 128) for (let y = 8; y < 512; y += 18) { g.beginPath(); g.arc(x + 7, y, 2.2, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(x - 7, y, 2.2, 0, Math.PI * 2); g.fill(); }
  // access hatch outlines
  g.strokeStyle = "rgba(30,32,30,0.7)"; g.lineWidth = 4;
  g.strokeRect(560, 300, 110, 70); g.strokeRect(300, 310, 70, 50);
  // stencil text runs ALONG the bomb (canvas x wraps around the hull, canvas y runs tail->nose); u=0.5 faces the camera
  g.fillStyle = "#b3261e"; g.fillRect(0, 120, 1024, 14); g.fillRect(0, 140, 1024, 5);
  for (const [cx, size] of [[512, 66], [0, 44], [1024, 44]] as const) {
    g.save(); g.translate(cx, 300); g.rotate(-Math.PI / 2);
    g.fillStyle = "#1d2420"; g.font = `bold ${size}px Arial Black, Arial`; g.textAlign = "center";
    g.fillText("АН602", 0, size * 0.36);
    g.font = `bold ${Math.round(size * 0.4)}px Arial`; g.fillText("ИЗДЕЛИЕ 202", 0, size * 0.36 + size * 0.62);
    g.restore();
  }
});

export const iceTex = (rx = 8, ry = 8) => canvasTex(1024, 1024, (g) => {
  g.fillStyle = "#e6eef5"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 70; i++) {
    const x = hash(i) * 1024, y = hash(i + 200) * 1024, r = 40 + hash(i + 400) * 160;
    const gr = g.createRadialGradient(x, y, 4, x, y, r);
    gr.addColorStop(0, hash(i + 9) > 0.5 ? "rgba(190,214,232,0.55)" : "rgba(255,255,255,0.6)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // cracks / dark open leads
  for (let i = 0; i < 22; i++) {
    let x = hash(i + 600) * 1024, y = hash(i + 700) * 1024;
    g.strokeStyle = i % 4 === 0 ? "rgba(36,72,110,0.65)" : "rgba(120,150,175,0.45)";
    g.lineWidth = i % 4 === 0 ? 7 : 2.5;
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 8; s++) { x += (hash(i * 13 + s) - 0.5) * 160; y += (hash(i * 17 + s) - 0.3) * 140; g.lineTo(x, y); }
    g.stroke();
  }
}, true, [rx, ry]);

export const gaugePanelTex = () => canvasTex(1024, 512, (g) => {
  g.fillStyle = "#2c3236"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 4; i++) { g.fillStyle = "rgba(255,255,255,0.04)"; g.fillRect(0, i * 128, 1024, 2); }
  let k = 0;
  for (let row = 0; row < 3; row++) for (let c = 0; c < 9; c++) {
    const x = 60 + c * 112 + (row % 2) * 20, y = 80 + row * 150, r = 40 + (k % 3) * 4;
    g.fillStyle = "#101214"; g.beginPath(); g.arc(x, y, r + 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = k % 5 === 0 ? "#f2e6c8" : "#15181a"; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = k % 5 === 0 ? "#222" : "#e8e4d8"; g.lineWidth = 2.5;
    for (let t = 0; t < 12; t++) { const a = t / 12 * Math.PI * 2; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); g.lineTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95); g.stroke(); }
    g.strokeStyle = k % 5 === 0 ? "#c0261e" : "#ffd24a"; g.lineWidth = 4;
    const na = hash(k + 3) * Math.PI * 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(na) * r * 0.75, y + Math.sin(na) * r * 0.75); g.stroke();
    k++;
  }
  for (let i = 0; i < 18; i++) { g.fillStyle = i % 3 === 0 ? "#d83a2a" : i % 3 === 1 ? "#4ad06a" : "#ffcf4a"; g.beginPath(); g.arc(60 + i * 54, 488, 7, 0, Math.PI * 2); g.fill(); }
});

export const blueprintTex = () => canvasTex(1024, 640, (g) => {
  g.fillStyle = "#1f4f8f"; g.fillRect(0, 0, 1024, 640);
  g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 1;
  for (let x = 0; x < 1024; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 640); g.stroke(); }
  for (let y = 0; y < 640; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.strokeStyle = "#eef4ff"; g.lineWidth = 5;
  g.strokeRect(24, 24, 976, 592);
  // bomb side elevation
  g.beginPath();
  g.moveTo(150, 330); g.bezierCurveTo(160, 230, 260, 220, 300, 220); g.lineTo(700, 220); g.lineTo(830, 260); g.lineTo(830, 400);
  g.lineTo(700, 440); g.lineTo(300, 440); g.bezierCurveTo(260, 440, 160, 430, 150, 330); g.closePath(); g.stroke();
  g.lineWidth = 3;
  for (const x of [300, 420, 540, 660]) { g.beginPath(); g.moveTo(x, 220); g.lineTo(x, 440); g.stroke(); }
  g.beginPath(); g.moveTo(830, 260); g.lineTo(900, 200); g.lineTo(900, 460); g.lineTo(830, 400); g.stroke();
  g.setLineDash([12, 8]); g.beginPath(); g.moveTo(120, 330); g.lineTo(940, 330); g.stroke(); g.setLineDash([]);
  // dimension line
  g.beginPath(); g.moveTo(150, 500); g.lineTo(900, 500); g.stroke();
  for (const x of [150, 900]) { g.beginPath(); g.moveTo(x, 485); g.lineTo(x, 515); g.stroke(); }
  g.fillStyle = "#eef4ff"; g.font = "bold 30px Arial"; g.textAlign = "center"; g.fillText("8 000 мм", 525, 545);
  g.textAlign = "left"; g.font = "bold 44px Arial Black, Arial"; g.fillText("АН602", 60, 100);
  g.font = "bold 26px Arial"; g.fillText("СОВ. СЕКРЕТНО", 60, 140);
  g.textAlign = "right"; g.font = "bold 96px Arial Black, Arial"; g.fillText("100 Мт", 980, 130);
  // title block
  g.strokeRect(700, 560, 300, 56); g.font = "bold 22px Arial"; g.fillText("КБ-11 · 1961", 985, 597);
});

export const radiationPosterTex = () => canvasTex(512, 640, (g) => {
  g.fillStyle = "#f2c81e"; g.fillRect(0, 0, 512, 640);
  g.strokeStyle = "#111"; g.lineWidth = 20; g.strokeRect(14, 14, 484, 612);
  const cx = 256, cy = 270;
  g.fillStyle = "#111";
  for (let i = 0; i < 3; i++) {
    const a0 = -Math.PI / 2 + i * (Math.PI * 2 / 3) - Math.PI / 6;
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 170, a0, a0 + Math.PI / 3); g.closePath(); g.fill();
  }
  g.fillStyle = "#f2c81e"; g.beginPath(); g.arc(cx, cy, 56, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#111"; g.beginPath(); g.arc(cx, cy, 40, 0, Math.PI * 2); g.fill();
  g.font = "bold 60px Arial Black, Arial"; g.textAlign = "center"; g.fillText("ОПАСНО!", 256, 540);
  g.font = "bold 34px Arial"; g.fillText("РАДИАЦИЯ", 256, 590);
});

export const sovietBannerTex = (text = "СЛАВА НАУКЕ!") => canvasTex(1024, 256, (g) => {
  g.fillStyle = "#b51d1d"; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = "rgba(0,0,0,0.12)"; for (let x = 0; x < 1024; x += 64) g.fillRect(x, 0, 24, 256);
  g.fillStyle = "#f3c63a";
  const star = (x: number, y: number, r: number) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fill();
  };
  star(110, 128, 72); star(914, 128, 72);
  g.font = "bold 92px Arial Black, Arial"; g.textAlign = "center"; g.fillText(text, 512, 162);
});

export const dialTex = (max = 30, label = "ТОНН") => canvasTex(512, 512, (g) => {
  g.fillStyle = "#f3efe2"; g.beginPath(); g.arc(256, 256, 250, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#1a1a1a"; g.lineWidth = 14; g.stroke();
  g.fillStyle = "#1a1a1a"; g.textAlign = "center"; g.font = "bold 40px Arial";
  for (let i = 0; i <= max; i += 5) {
    const a = Math.PI * 0.75 + (i / max) * Math.PI * 1.5;
    g.fillText(String(i), 256 + Math.cos(a) * 175, 256 + Math.sin(a) * 175 + 14);
  }
  g.lineWidth = 5;
  for (let i = 0; i <= max; i++) {
    const a = Math.PI * 0.75 + (i / max) * Math.PI * 1.5, r0 = i % 5 ? 214 : 200;
    g.beginPath(); g.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0); g.lineTo(256 + Math.cos(a) * 236, 256 + Math.sin(a) * 236); g.stroke();
  }
  g.fillStyle = "#b3261e"; g.font = "bold 46px Arial Black, Arial"; g.fillText(label, 256, 390);
});

export const labelTex = (text: string, fg = "#ffffff", bg = "rgba(12,14,22,0.82)") => canvasTex(512, 128, (g) => {
  g.fillStyle = bg; g.beginPath(); g.roundRect(6, 10, 500, 108, 30); g.fill();
  g.strokeStyle = fg; g.lineWidth = 6; g.stroke();
  g.fillStyle = fg; g.font = "bold 62px Arial Black, Arial"; g.textAlign = "center"; g.fillText(text, 256, 86);
});

// Stylised Earth: deep ocean, procedural continents, ice caps
export const earthTex = () => canvasTex(2048, 1024, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, "#1d4f8a"); gr.addColorStop(0.5, "#1a5fa0"); gr.addColorStop(1, "#1d4f8a");
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
  const land = (x: number, y: number) =>
    Math.sin(x * 0.0061 + 1.1) * Math.cos(y * 0.0093 - 0.4) + Math.sin(x * 0.0137 + y * 0.0071 + 2.3) * 0.55 + Math.cos(x * 0.0029 - y * 0.0117) * 0.7 + Math.sin(x * 0.031 + y * 0.027) * 0.18;
  const img = g.getImageData(0, 0, 2048, 1024);
  for (let y = 0; y < 1024; y += 2) for (let x = 0; x < 2048; x += 2) {
    const lat = Math.abs(y - 512) / 512;
    const v = land(x, y);
    let c: [number, number, number] | null = null;
    if (lat > 0.82) c = [238, 244, 250];
    else if (v > 0.62) {
      const dry = Math.max(0, 1 - Math.abs(lat - 0.28) * 4) * (hash(Math.floor(x / 40) + Math.floor(y / 40) * 97) * 0.6 + 0.4);
      c = lat > 0.62 ? [226, 234, 240] : dry > 0.55 ? [196, 168, 112] : [70 + v * 20, 128 - lat * 30, 62];
    } else if (v > 0.52) c = [70, 130, 170];
    if (c) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const i = ((y + dy) * 2048 + x + dx) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2];
    }
  }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 160; i++) {
    const x = hash(i + 5) * 2048, y = 100 + hash(i + 50) * 824, r = 30 + hash(i + 500) * 90;
    const cg = g.createRadialGradient(x, y, 2, x, y, r);
    cg.addColorStop(0, "rgba(255,255,255,0.55)"); cg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = cg; g.beginPath(); g.ellipse(x, y, r * 1.8, r * 0.5, 0, 0, Math.PI * 2); g.fill();
  }
});

export const plasterTex = (base = "#6f8f74", rx = 2, ry = 1) => canvasTex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) { g.fillStyle = hash(i) > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.04)"; g.fillRect(hash(i + 7) * 512, hash(i + 77) * 512, 5, 5); }
}, true, [rx, ry]);

export const sootTex = () => canvasTex(512, 256, (g) => {
  g.fillStyle = "#e9e6df"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 120; i++) {
    const x = hash(i) * 512, y = hash(i + 33) * 256, w = 40 + hash(i + 66) * 140;
    const gr = g.createLinearGradient(x, y, x + w, y);
    gr.addColorStop(0, "rgba(60,48,40,0)"); gr.addColorStop(0.5, `rgba(${50 + hash(i + 9) * 40},${40 + hash(i + 9) * 20},30,${0.18 + hash(i + 4) * 0.3})`); gr.addColorStop(1, "rgba(60,48,40,0)");
    g.fillStyle = gr; g.fillRect(x, y, w, 4 + hash(i + 2) * 10);
  }
});

// Big sky-label sprite (scale-comparison callouts)
export const labelSprite = (text: string, w: number, fg = "#ffffff", bg?: string) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(text, fg, bg), transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  s.scale.set(w, w / 4, 1);
  return s;
};
export const getPuffTexture = () => getPuffTex();
