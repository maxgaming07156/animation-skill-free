// Painted canvas textures, soft smoke and additive fire.
import * as THREE from "three";
export type V3 = [number, number, number];

export const hash = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export const mat = (
  color: string,
  roughness = 0.75,
  metalness = 0.02,
  extra: THREE.MeshStandardMaterialParameters = {},
) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export const shadowed = <T extends THREE.Object3D>(o: T, cast = true, receive = true): T => {
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
  return o;
};

export const canvasTex = (
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D) => void,
  srgb = true,
  repeat?: [number, number],
) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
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

export const stoneBlockTex = (rx = 4, ry = 4) =>
  canvasTex(
    512,
    512,
    (g) => {
      g.fillStyle = "#c9bca4";
      g.fillRect(0, 0, 512, 512);
      for (let row = 0; row < 8; row++) {
        const off = (row % 2) * 64;
        for (let colI = -1; colI < 5; colI++) {
          const x = colI * 128 + off,
            y = row * 64;
          const v = (hash(row * 17 + colI * 31) - 0.5) * 18;
          g.fillStyle = `rgb(${Math.round(206 + v)},${Math.round(192 + v)},${Math.round(166 + v)})`;
          g.fillRect(x + 3, y + 3, 122, 58);
          g.strokeStyle = "rgba(80,68,52,0.35)";
          g.lineWidth = 3;
          g.strokeRect(x + 2, y + 2, 124, 60);
        }
      }
      for (let i = 0; i < 600; i++) {
        g.fillStyle = i % 2 ? "rgba(255,250,238,0.08)" : "rgba(60,48,36,0.08)";
        g.fillRect(hash(i) * 512, hash(i + 500) * 512, 4, 4);
      }
    },
    true,
    [rx, ry],
  );

export const brickTex = (rx = 3, ry = 3) =>
  canvasTex(
    512,
    512,
    (g) => {
      g.fillStyle = "#8a7a68";
      g.fillRect(0, 0, 512, 512);
      for (let row = 0; row < 16; row++) {
        const off = (row % 2) * 32;
        for (let c = -1; c < 9; c++) {
          const x = c * 64 + off,
            y = row * 32;
          const v = (hash(row * 29 + c * 13) - 0.5) * 28;
          g.fillStyle = `rgb(${Math.round(168 + v)},${Math.round(98 + v * 0.7)},${Math.round(68 + v * 0.5)})`;
          g.fillRect(x + 2, y + 2, 60, 28);
        }
      }
    },
    true,
    [rx, ry],
  );

export const woodPlankTex = (base = "#7a5232", rx = 2, ry = 2) =>
  canvasTex(
    512,
    512,
    (g) => {
      g.fillStyle = base;
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 8; i++) {
        const y = i * 64;
        g.fillStyle = i % 2 ? "rgba(255,235,205,0.06)" : "rgba(20,10,5,0.08)";
        g.fillRect(0, y, 512, 62);
        g.fillStyle = "rgba(25,14,8,0.45)";
        g.fillRect(0, y + 61, 512, 3);
        g.strokeStyle = "rgba(45,26,12,0.16)";
        g.lineWidth = 2;
        for (let k = 0; k < 6; k++) {
          g.beginPath();
          g.moveTo(0, y + 8 + k * 9);
          g.bezierCurveTo(170, y + 6 + k * 9 + (k % 2 ? 4 : -4), 340, y + 10 + k * 9, 512, y + 8 + k * 9);
          g.stroke();
        }
      }
    },
    true,
    [rx, ry],
  );

export const marbleTex = (rx = 2, ry = 2) =>
  canvasTex(
    512,
    512,
    (g) => {
      g.fillStyle = "#f2ecdf";
      g.fillRect(0, 0, 512, 512);
      g.strokeStyle = "rgba(165,152,130,0.22)";
      g.lineWidth = 3;
      for (let i = 0; i < 18; i++) {
        g.beginPath();
        let x = hash(i) * 512,
          y = 0;
        g.moveTo(x, y);
        for (let s = 1; s <= 6; s++) {
          x += (hash(i * 11 + s) - 0.5) * 90;
          y = s * 90;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    },
    true,
    [rx, ry],
  );

export const scrollParchmentTex = () =>
  canvasTex(256, 256, (g) => {
    g.fillStyle = "#efe0bc";
    g.fillRect(0, 0, 256, 256);
    const eg = g.createLinearGradient(0, 0, 0, 256);
    eg.addColorStop(0, "rgba(140,95,45,0.42)");
    eg.addColorStop(0.14, "rgba(140,95,45,0)");
    eg.addColorStop(0.86, "rgba(140,95,45,0)");
    eg.addColorStop(1, "rgba(140,95,45,0.42)");
    g.fillStyle = eg;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(95,62,28,0.35)";
    g.fillRect(0, 124, 256, 4);
    g.fillStyle = "#a8242a";
    g.fillRect(0, 114, 256, 20);
    g.fillStyle = "#e2b84a";
    g.fillRect(0, 121, 256, 6);
    g.strokeStyle = "rgba(70,48,28,0.22)";
    g.lineWidth = 2;
    for (let y = 30; y < 100; y += 14) {
      g.beginPath();
      g.moveTo(20, y);
      g.lineTo(236, y);
      g.stroke();
    }
  });

let _puffTex: THREE.CanvasTexture | null = null;

const getPuffTex = () => {
  if (_puffTex) return _puffTex;
  _puffTex = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 60);
    gr.addColorStop(0, "rgba(255,255,255,0.92)");
    gr.addColorStop(0.38, "rgba(255,255,255,0.52)");
    gr.addColorStop(0.72, "rgba(255,255,255,0.16)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });
  return _puffTex;
};

export class Puffs {
  group = new THREE.Group();
  private items: { s: THREE.Sprite; mt: THREE.SpriteMaterial }[] = [];
  constructor(
    n: number,
    color: string,
    private o: {
      rise: number;
      drift: V3;
      grow: number;
      size: number;
      life: number;
      spread: number;
      opacity: number;
      seed?: number;
    },
  ) {
    const tex = getPuffTex();
    for (let i = 0; i < n; i++) {
      const mt = new THREE.SpriteMaterial({
        map: tex,
        color,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      });
      const s = new THREE.Sprite(mt);
      this.group.add(s);
      this.items.push({ s, mt });
    }
  }
  update(f: number, on = 1) {
    const n = this.items.length;
    const seed = this.o.seed ?? 0;
    this.items.forEach(({ s, mt }, i) => {
      const age = (((f / this.o.life + i / n) % 1) + 1) % 1;
      const sp = this.o.spread;
      const jx = (hash(i + seed) - 0.5) * sp + Math.sin(age * 5 + i) * sp * 0.25;
      const jz = (hash(i * 3 + seed) - 0.5) * sp + Math.cos(age * 4 + i) * sp * 0.25;
      s.position.set(
        jx + this.o.drift[0] * age,
        this.o.rise * age + this.o.drift[1] * age,
        jz + this.o.drift[2] * age,
      );
      const sc = this.o.size * (0.55 + age * this.o.grow) * 2.1;
      s.scale.set(sc, sc * 0.92, 1);
      mt.rotation = i * 1.1 + age * 0.9;
      mt.opacity =
        this.o.opacity * on * Math.sin(Math.min(1, age * 1.08) * Math.PI) ** 0.85 * (1 - age * 0.35);
      s.visible = mt.opacity > 0.015;
    });
  }
}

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
  constructor(
    private scale = 1,
    lightI = 7,
    private seed = 0,
  ) {
    const tex = getFlameTex();
    const cols = ["#ff4a10", "#ff7c18", "#ffb830", "#fff4b8"];
    for (let i = 0; i < 12; i++) {
      const layer = i < 4 ? 0 : i < 8 ? 1 : i < 10 ? 2 : 3;
      const mt = new THREE.SpriteMaterial({
        map: tex,
        color: cols[layer],
        transparent: true,
        opacity: layer === 3 ? 0.95 : 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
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
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: pTex,
          color: "#ffda70",
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        }),
      );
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
      t.s.position.set(
        t.base[0] + lean * t.sc * 0.55 + Math.sin(f * 0.5 + i) * 0.08 * this.scale,
        t.base[1] * amount + h * 0.18,
        t.base[2],
      );
      t.s.scale.set(w, h, 1);
      t.s.material.rotation = -lean * 0.6 + Math.sin(f * 0.4 + i) * 0.12;
    });
    this.sparks.forEach((sp, i) => {
      const age = (((f * 0.032 + i / this.sparks.length + this.seed * 0.1) % 1) + 1) % 1;
      sp.position.set(
        (hash(i + this.seed) - 0.5) * 0.8 * this.scale +
          lean * age * 1.8 * this.scale +
          Math.sin(age * 9 + i) * 0.18 * this.scale,
        (0.4 + age * 2.4) * this.scale * amount,
        (hash(i * 5 + this.seed) - 0.5) * 0.8 * this.scale,
      );
      const sc = (0.12 + (1 - age) * 0.12) * this.scale * amount;
      sp.scale.set(sc, sc, 1);
      sp.material.opacity = (1 - age) * 0.9;
    });
    if (this.light.userData.base === undefined) this.light.userData.base = this.light.intensity;
    this.light.intensity =
      this.light.userData.base *
      amount *
      (0.86 + Math.sin(f * 0.9 + this.seed) * 0.1 + Math.cos(f * 1.7) * 0.06);
  }
}

export const scrollMesh = (len = 0.55, r = 0.065, color = "#efe0bc") => {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 16), mat(color, 0.78));
  body.rotation.z = Math.PI / 2;
  const ribbon = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 1.05, r * 1.05, len * 0.14, 16),
    mat("#b4242a", 0.6),
  );
  ribbon.rotation.z = Math.PI / 2;
  g.add(body, ribbon);
  const woodM = mat("#6b4222", 0.6);
  const goldM = mat("#dca93a", 0.35, 0.7);
  for (const s of [-1, 1]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.34, r * 0.34, 0.1, 10), woodM);
    rod.rotation.z = Math.PI / 2;
    rod.position.x = s * (len / 2 + 0.04);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(r * 0.52, 10, 8), goldM);
    knob.position.x = s * (len / 2 + 0.09);
    g.add(rod, knob);
  }
  return shadowed(g);
};

export const bannerTex = (bg: string, fg: string, text: string, eagle = true) =>
  canvasTex(512, 640, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 640);
    g.strokeStyle = fg;
    g.lineWidth = 18;
    g.strokeRect(20, 20, 472, 600);
    g.fillStyle = fg;
    if (eagle) {
      g.beginPath();
      g.moveTo(256, 120);
      g.lineTo(150, 200);
      g.lineTo(70, 160);
      g.lineTo(140, 260);
      g.lineTo(220, 270);
      g.lineTo(256, 330);
      g.lineTo(292, 270);
      g.lineTo(372, 260);
      g.lineTo(442, 160);
      g.lineTo(362, 200);
      g.closePath();
      g.fill();
      g.beginPath();
      g.arc(256, 140, 26, 0, Math.PI * 2);
      g.fill();
    }
    g.font = "bold 120px Georgia, serif";
    g.textAlign = "center";
    g.fillText(text, 256, eagle ? 480 : 360);
  });

export const plasterTex = (base = "#6f8f74", rx = 2, ry = 1) =>
  canvasTex(
    512,
    512,
    (g) => {
      g.fillStyle = base;
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 1600; i++) {
        g.fillStyle = hash(i) > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.04)";
        g.fillRect(hash(i + 7) * 512, hash(i + 77) * 512, 5, 5);
      }
    },
    true,
    [rx, ry],
  );
