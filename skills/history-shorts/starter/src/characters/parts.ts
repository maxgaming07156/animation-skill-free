// character building blocks: smooth-normal ink outlines, soft-shaded skin, cloth/leather materials with real normal maps,
// tapered hair locks, jointed hands.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { untone } from "../look";

export type V3 = [number, number, number];
export const INK = "#2a2420";
export const v3 = (a: V3) => new THREE.Vector3(...a);
export const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** smooth interpolation through [t, value] keys */
export const keyed = (k: [number, number][], t: number) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++)
    if (t <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * sstep(k[i - 1][0], k[i][0], t);
  return k[k.length - 1][1];
};

// ------------------------------------------------------------------ ink
const inkMats = new Map<number, THREE.Material>();
const inkMat = (w: number) => {
  if (!inkMats.has(w)) {
    const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
    m.userData.noTint = true;
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace(
        "#include <begin_vertex>",
        `vec3 transformed = position + normalize(normal) * ${w.toFixed(4)};`,
      );
    };
    m.customProgramCacheKey = () => "ink" + w;
    inkMats.set(w, m);
  }
  return inkMats.get(w)!;
};
/** even-width outline: the shell is pushed out along smoothed normals, so it never splits at hard edges */
export const ink = (m: THREE.Mesh, w: number) => {
  const g = m.geometry.clone();
  for (const k of Object.keys(g.attributes)) if (k !== "position") g.deleteAttribute(k);
  const s = mergeVertices(g, 1e-4);
  s.computeVertexNormals();
  const o = new THREE.Mesh(s, inkMat(w));
  o.userData.ink = true;
  m.add(o);
  return m;
};
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, w = 0) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = true;
  o.receiveShadow = true;
  return w ? ink(o, w) : o;
};

// ------------------------------------------------------------------ skin: cream, unlit base + a soft WARM shadow side
export const SKIN = {
  uSun: { value: new THREE.Vector3(0.5, 0.6, 0.6) },
  uGold: { value: 0 },
  uDim: { value: new THREE.Color(1, 1, 1) },
};
export const skinMat = (o: { brim?: boolean; gilded?: boolean } = {}) => {
  const m = new THREE.MeshBasicMaterial({ color: untone("#f4ecdc"), fog: false });
  m.userData.noTint = true;
  const sh = untone("#e3b795") as unknown as THREE.Color;
  const shade = new THREE.Color(sh);
  m.onBeforeCompile = (s) => {
    s.uniforms.uSun = SKIN.uSun;
    s.uniforms.uGold = SKIN.uGold;
    s.uniforms.uDim = SKIN.uDim;
    s.uniforms.uShade = { value: shade };
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vN2; varying vec3 vL; varying vec3 vWP2;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvN2 = normalize(mat3(modelMatrix) * normal); vL = position; vWP2 = (modelMatrix * vec4(position, 1.0)).xyz;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec3 uSun; uniform vec3 uShade; uniform vec3 uDim; uniform float uGold; varying vec3 vN2; varying vec3 vL; varying vec3 vWP2;",
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float k = smoothstep(-0.35, 0.42, dot(normalize(vN2), normalize(uSun)));
        ${o.brim ? "k *= 1.0 - 0.75 * smoothstep(0.135, 0.20, vL.y + 0.03 * vL.x);" : ""}
        diffuseColor.rgb = mix(uShade, diffuseColor.rgb, 0.22 + 0.78 * k);
        { vec3 V = normalize(cameraPosition - vWP2); float rim = pow(clamp(1.0 - abs(dot(normalize(vN2), V)), 0.0, 1.0), 2.5);           // light bleeding through thin edges
          diffuseColor.rgb += vec3(0.42, 0.10, 0.03) * rim * max(0.0, dot(normalize(uSun), -V)) * 0.9; }
        diffuseColor.rgb *= uDim;`,
      );
  };
  m.customProgramCacheKey = () => "skin5" + (o.brim ? "b" : "");
  return m;
};

// ------------------------------------------------------------------ textures
const cv = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d", { willReadFrequently: true })!);
  return c;
};
const tex = (c: HTMLCanvasElement, srgb: boolean, r: [number, number]) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...r);
  t.anisotropy = 16;
  return t;
};
/** grey height canvas -> tangent-space normal map */
export const normalFrom = (c: HTMLCanvasElement, k: number, r: [number, number]) => {
  const w = c.width,
    h = c.height,
    s = c.getContext("2d")!.getImageData(0, 0, w, h).data;
  const H = (x: number, y: number) => s[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  return tex(
    cv(w, h, (g) => {
      const im = g.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const dx = (H(x - 1, y) - H(x + 1, y)) * k,
            dy = (H(x, y + 1) - H(x, y - 1)) * k,
            l = Math.hypot(dx, dy, 1),
            i = (y * w + x) * 4;
          im.data[i] = ((dx / l) * 0.5 + 0.5) * 255;
          im.data[i + 1] = ((dy / l) * 0.5 + 0.5) * 255;
          im.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
          im.data[i + 3] = 255;
        }
      g.putImageData(im, 0, 0);
    }),
    false,
    r,
  );
};
const damask = (g: CanvasRenderingContext2D, S: number) => {
  // pomegranate motif, half-drop repeat (the pattern of 16th-century Spanish velvets)
  const one = (x: number, y: number, s: number) => {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.beginPath();
    g.moveTo(0, -60);
    g.bezierCurveTo(52, -26, 46, 34, 0, 58);
    g.bezierCurveTo(-46, 34, -52, -26, 0, -60);
    g.lineWidth = 9;
    g.stroke();
    g.beginPath();
    g.moveTo(0, -34);
    g.bezierCurveTo(24, -12, 22, 18, 0, 32);
    g.bezierCurveTo(-22, 18, -24, -12, 0, -34);
    g.fill();
    for (const q of [-1, 1]) {
      g.beginPath();
      g.moveTo(0, 60);
      g.bezierCurveTo(q * 26, 74, q * 60, 62, q * 62, 30);
      g.lineWidth = 7;
      g.stroke();
      g.beginPath();
      g.ellipse(q * 60, 22, 8, 15, q * 0.4, 0, 7);
      g.fill();
    }
    g.restore();
  };
  for (let i = -1; i <= 2; i++)
    for (let j = -1; j <= 2; j++)
      one((i * S) / 2 + (j & 1 ? S / 4 : 0), ((j * S) / 2) * 0.98 + S / 4, (S / 256) * 0.86);
};
const weave = (g: CanvasRenderingContext2D, S: number, n: number, a: number) => {
  for (let y = 0; y < S; y += n)
    for (let x = 0; x < S; x += n) {
      g.fillStyle = ((x + y) / n) % 2 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
      g.fillRect(x, y, n, n);
    }
};

export const velvet = (base: string, motif: string, r: [number, number] = [4, 3]) => {
  const S = 512;
  const col = cv(S, S, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, S, S);
    g.strokeStyle = g.fillStyle = motif;
    damask(g, S);
    weave(g, S, 2, 0.05);
  });
  const h = cv(S, S, (g) => {
    g.fillStyle = "#606060";
    g.fillRect(0, 0, S, S);
    g.strokeStyle = g.fillStyle = "#c8c8c8";
    g.filter = "blur(2px)";
    damask(g, S);
    g.filter = "none";
    weave(g, S, 4, 0.1);
  });
  return new THREE.MeshPhysicalMaterial({
    map: tex(col, true, r),
    normalMap: normalFrom(h, 3.2, r),
    roughness: 0.72,
    metalness: 0,
    sheen: 0.7,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(motif),
  });
};
export const cloth = (
  base: string,
  r: [number, number] = [6, 6],
  rough = 0.88,
  side: THREE.Side = THREE.FrontSide,
) => {
  const h = cv(256, 256, (g) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, 256, 256);
    weave(g, 256, 8, 0.22);
  });
  const c = cv(256, 256, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    weave(g, 256, 8, 0.045);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = i % 2 ? "rgba(255,240,215,.05)" : "rgba(0,0,0,.06)";
      g.fillRect(rnd(i) * 256, rnd(i + 900) * 256, 16, 2);
    }
  });
  return new THREE.MeshStandardMaterial({
    map: tex(c, true, r),
    normalMap: normalFrom(h, 1.4, r),
    roughness: rough,
    side,
  });
};
export const leather = (base: string, r: [number, number] = [2, 2]) => {
  const S = 512;
  const h = cv(S, S, (g) => {
    g.fillStyle = "#909090";
    g.fillRect(0, 0, S, S);
    g.strokeStyle = "rgba(30,30,30,.55)";
    for (let i = 0; i < 420; i++) {
      const x = rnd(i) * S,
        y = rnd(i + 50) * S,
        a = rnd(i + 99) * 6.3;
      g.lineWidth = 1 + rnd(i + 7) * 2.4;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(
        x + Math.cos(a) * 14,
        y + Math.sin(a) * 14,
        x + Math.cos(a + 0.8) * 32,
        y + Math.sin(a + 0.8) * 32,
      );
      g.stroke();
    }
  });
  const c = cv(S, S, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) {
      const x = rnd(i + 3) * S,
        y = rnd(i + 31) * S,
        q = 20 + rnd(i) * 60,
        gr = g.createRadialGradient(x, y, 0, x, y, q);
      gr.addColorStop(0, i % 2 ? "rgba(255,205,150,.13)" : "rgba(20,8,0,.17)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr;
      g.fillRect(x - q, y - q, q * 2, q * 2);
    }
  });
  const ro = cv(S, S, (g) => {
    g.fillStyle = "#8c8c8c";
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 60; i++) {
      const x = rnd(i + 13) * S,
        y = rnd(i + 71) * S,
        q = 30 + rnd(i) * 70,
        gr = g.createRadialGradient(x, y, 0, x, y, q);
      gr.addColorStop(0, i % 2 ? "rgba(40,40,40,.5)" : "rgba(235,235,235,.5)");
      gr.addColorStop(1, "rgba(128,128,128,0)");
      g.fillStyle = gr;
      g.fillRect(x - q, y - q, q * 2, q * 2);
    }
  });
  return new THREE.MeshStandardMaterial({
    map: tex(c, true, r),
    normalMap: normalFrom(h, 2.0, r),
    roughnessMap: tex(ro, false, r),
    roughness: 0.95,
  });
};
export const gold = (rough = 0.28) =>
  new THREE.MeshStandardMaterial({ color: "#e2a93a", metalness: 1, roughness: rough, envMapIntensity: 2.2 });

/** splashed mud: a noisy tide line up from the ground (world height), matte and darker */
export const muddy = <T extends THREE.MeshStandardMaterial>(m: T, top: number, amt = 0.9): T => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMud;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvMud = (modelMatrix * vec4(position, 1.0)).xyz;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
      varying vec3 vMud; float mudA = 0.0;
      float mh(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float mn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(mix(mh(i),mh(i+vec3(1,0,0)),f.x),mix(mh(i+vec3(0,1,0)),mh(i+vec3(1,1,0)),f.x),f.y),mix(mix(mh(i+vec3(0,0,1)),mh(i+vec3(1,0,1)),f.x),mix(mh(i+vec3(0,1,1)),mh(i+vec3(1,1,1)),f.x),f.y),f.z); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        { float n = mn(vMud * 16.0) * 0.6 + mn(vMud * 46.0) * 0.4;
          mudA = smoothstep(0.0, 0.05, ${top.toFixed(3)} * (0.35 + n * 1.1) - vMud.y) * ${amt.toFixed(2)};
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.125, 0.065) * (0.7 + n * 0.6), mudA); }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.96, mudA);",
      );
  };
  m.customProgramCacheKey = () => "mud" + top + amt;
  return m;
};

// ------------------------------------------------------------------ parametric sheets and tubes
/** grid surface from f(u,v); closedU wraps the seam with shared normals */
export const sheet = (
  nu: number,
  nv: number,
  f: (u: number, v: number) => V3,
  closedU = false,
  uv?: (u: number, v: number) => [number, number],
) => {
  const p: number[] = [],
    t: number[] = [],
    ix: number[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        v = j / nv;
      p.push(...f(u, v));
      t.push(...(uv ? uv(u, v) : [u, v]));
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        b = a + 1,
        c = a + nu + 1,
        d = c + 1;
      ix.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(t, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  if (closedU) {
    const n = g.attributes.normal as THREE.BufferAttribute;
    for (let j = 0; j <= nv; j++) {
      const a = j * (nu + 1),
        b = a + nu;
      const q = new THREE.Vector3(
        n.getX(a) + n.getX(b),
        n.getY(a) + n.getY(b),
        n.getZ(a) + n.getZ(b),
      ).normalize();
      n.setXYZ(a, q.x, q.y, q.z);
      n.setXYZ(b, q.x, q.y, q.z);
    }
  }
  return g;
};
/** one chunky hair lock / feather barb: flattened tapered tube; `out` = which way its flat side faces */
export const lock = (
  pts: V3[],
  w: number,
  o: { flat?: number; tip?: number; out?: THREE.Vector3; shade?: number; seg?: number; root?: number } = {},
) => {
  const c = new THREE.CatmullRomCurve3(pts.map(v3)),
    N = o.seg ?? 12,
    R = 8,
    flat = o.flat ?? 0.55;
  const g = sheet(
    R,
    N,
    (u, v) => {
      const p = c.getPoint(v),
        t = c.getTangent(v),
        out = (o.out ?? p.clone()).clone().normalize();
      const s = new THREE.Vector3().crossVectors(t, out).normalize(),
        n = new THREE.Vector3().crossVectors(s, t).normalize();
      const r =
        w *
          ((o.root ?? 0.55) + (1 - (o.root ?? 0.55)) * sstep(0, 0.35, v)) *
          Math.pow(Math.max(0, 1 - Math.pow(v, o.tip ?? 2.2)), 0.8) +
        0.0006;
      const a = u * Math.PI * 2;
      p.addScaledVector(s, Math.cos(a) * r).addScaledVector(n, -Math.sin(a) * r * flat);
      return [p.x, p.y, p.z];
    },
    true,
  );
  const k = o.shade ?? 1,
    n = g.attributes.position.count;
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(k), 3));
  return g;
};
export const merge = (gs: THREE.BufferGeometry[]) =>
  mergeGeometries(
    gs.map((g) => (g.index ? g.toNonIndexed() : g)),
    false,
  )!;
export const hairMat = (c: string) => {
  const h = cv(128, 128, (g) => {
    for (let x = 0; x < 128; x++) {
      const q = 90 + rnd(x) * 120;
      g.fillStyle = `rgb(${q},${q},${q})`;
      g.fillRect(x, 0, 1, 128);
    }
  });
  return new THREE.MeshStandardMaterial({
    color: c,
    roughness: 0.5,
    vertexColors: true,
    normalMap: normalFrom(h, 0.8, [1, 1]),
  });
};

// ------------------------------------------------------------------ hands: palm, thumb, three fingers, two joints each
export type Grip = { thumb: number; index: number; mid: number; ring: number; spread?: number };
export const GRIPS: Record<string, Grip> = {
  relaxed: { thumb: 0.35, index: 0.3, mid: 0.42, ring: 0.52 },
  open: { thumb: 0, index: 0.03, mid: 0.0, ring: 0.05, spread: 1 },
  fist: { thumb: 0.95, index: 1, mid: 1, ring: 1 },
  point: { thumb: 0.9, index: 0, mid: 1, ring: 1 },
  hold: { thumb: 0.65, index: 0.66, mid: 0.7, ring: 0.74 },
};
export class Hand {
  g = new THREE.Group();
  grip = new THREE.Group();
  private f: { a: THREE.Group; b: THREE.Group }[] = [];
  private th: { a: THREE.Group; b: THREE.Group };
  constructor(
    private side: 1 | -1,
    skin: THREE.Material,
  ) {
    const W = 0.0135;
    const palm = mesh(new THREE.SphereGeometry(1, 20, 16).scale(0.074, 0.074, 0.05), skin, W);
    palm.position.y = 0.035;
    this.g.add(palm);
    const seg = (r: number, l: number) => {
      const m = mesh(new THREE.CapsuleGeometry(r, l, 5, 12), skin, W);
      m.position.y = l / 2;
      return m;
    };
    const finger = (r: number, l: number) => {
      const a = new THREE.Group(),
        b = new THREE.Group();
      a.add(seg(r, l), b);
      b.position.y = l;
      b.add(seg(r * 0.94, l * 0.82));
      this.g.add(a);
      return { a, b };
    };
    [
      [-0.05, 0.074, 0.056],
      [0, 0.088, 0.066],
      [0.05, 0.076, 0.054],
    ].forEach(([x, y, l]) => {
      const q = finger(0.0235, l);
      q.a.position.set(-x * side, y, 0);
      this.f.push(q);
    });
    this.th = finger(0.025, 0.05);
    this.th.a.position.set(side * -0.058, 0.02, 0.012);
    this.grip.position.set(0, 0.085, 0.05);
    this.g.add(this.grip);
  }
  set(p: Grip) {
    [p.index, p.mid, p.ring].forEach((c, i) => {
      this.f[i].a.rotation.set(c * 1.45, 0, (i - 1) * this.side * (0.1 + 0.2 * (p.spread ?? 0)));
      this.f[i].b.rotation.x = c * 1.7;
    });
    this.th.a.rotation.set(p.thumb * 0.95, 0, this.side * (0.95 - p.thumb * 0.75));
    this.th.b.rotation.set(p.thumb * 0.7, 0, -this.side * p.thumb * 0.9);
  }
}
