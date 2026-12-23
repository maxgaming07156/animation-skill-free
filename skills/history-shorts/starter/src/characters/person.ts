// supporting cast: one flexible rig (two-bone arms AND legs, jointed hands, sculpted hair) with six modelled outfits.
import * as THREE from "three";
import {
  type V3,
  v3,
  rnd,
  clamp,
  sstep,
  keyed,
  mesh,
  skinMat,
  cloth,
  leather,
  gold,
  muddy,
  sheet,
  lock,
  merge,
  hairMat,
  normalFrom,
  Hand,
  GRIPS,
  SKIN,
} from "./parts";
import { drawFace, FACE0, type Face } from "./face";
import type { Pose } from "./merchant";
const PI = Math.PI;
export type Role = "worker" | "attendant" | "ruler" | "clerk" | "digger" | "labourer";
export type PPose = Pose & { fl?: V3; fr?: V3; drop?: number }; // foot targets, hip drop
const HS: V3 = [1.05, 0.98, 1.0],
  HR = 0.42;
const head = (lon: number, lat: number, r = 1): V3 => [
  Math.sin(lon) * Math.cos(lat) * HR * r * HS[0],
  Math.sin(lat) * HR * r * HS[1],
  Math.cos(lon) * Math.cos(lat) * HR * r * HS[2],
];
const tube = (p: V3[], r: number, n = 30, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(v3), closed), n, r, 7, closed);
const Y0 = 0.76,
  Y1 = 1.47;
const place = (o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => {
  o.position.copy(a);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
};

/** woven cloth with a painted/woven band pattern: stepped frets and diamonds, or tweed checks */
const patterned = (base: string, cols: string[], kind: "fret" | "tweed" | "stripe", r: [number, number]) => {
  const S = 512,
    c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);
  if (kind === "fret")
    for (const [y, h] of [
      [70, 96],
      [330, 96],
    ]) {
      g.fillStyle = cols[0];
      g.fillRect(0, y - 14, S, 8);
      g.fillRect(0, y + h + 6, S, 8);
      for (let x = 0; x < S; x += 64) {
        g.fillStyle = cols[0];
        for (let k = 0; k < 4; k++) g.fillRect(x + k * 8, y + k * 12, 64 - k * 16, 12);
        g.fillStyle = cols[1];
        g.beginPath();
        g.moveTo(x + 32, y + 52);
        g.lineTo(x + 50, y + 74);
        g.lineTo(x + 32, y + 96);
        g.lineTo(x + 14, y + 74);
        g.fill();
      }
    }
  if (kind === "tweed") {
    for (let y = 0; y < S; y += 8)
      for (let x = 0; x < S; x += 8) {
        g.fillStyle = cols[(x / 8 + Math.floor(y / 8) * (Math.floor(x / 32) % 2 ? 1 : 3)) % 4 < 2 ? 0 : 1];
        g.fillRect(x, y, 6, 6);
      }
    g.strokeStyle = cols[2];
    g.lineWidth = 3;
    for (let k = 0; k < S; k += 128) {
      g.strokeRect(k, -5, 0.1, S + 10);
      g.strokeRect(-5, k, S + 10, 0.1);
    }
  }
  if (kind === "stripe")
    cols.forEach((q, i) => {
      g.fillStyle = q;
      for (const [x, w] of [
        [40, 26],
        [200, 10],
        [300, 44],
        [440, 12],
      ])
        g.fillRect(x + i * 22, 0, w * (i ? 0.4 : 1), S);
    });
  for (let y = 0; y < S; y += 4)
    for (let x = 0; x < S; x += 4) {
      g.fillStyle = ((x + y) / 4) % 2 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.07)";
      g.fillRect(x, y, 4, 4);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...r);
  t.anisotropy = 16;
  const h = document.createElement("canvas");
  h.width = h.height = 256;
  const q = h.getContext("2d")!;
  for (let y = 0; y < 256; y += 8)
    for (let x = 0; x < 256; x += 8) {
      q.fillStyle = ((x + y) / 8) % 2 ? "#9a9a9a" : "#666";
      q.fillRect(x, y, 8, 8);
    }
  return new THREE.MeshStandardMaterial({
    map: t,
    normalMap: normalFrom(h, 1.3, [r[0] * 3, r[1] * 3]),
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
};
/** straw: visible plait */
const straw = (c: string) => {
  const m = patterned(c, ["#b88a48", "#e8cc88", "#a87838"], "tweed", [5, 5]);
  return m;
};
/** skin that gilds itself: gold dust creeps over the body, noise-edged, driven by SKIN.uGold (0..1) */
const gildSkin = () => {
  const m = new THREE.MeshStandardMaterial({
    color: "#f0e2cc",
    roughness: 0.62,
    metalness: 0,
    envMapIntensity: 1.7,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.uGold = SKIN.uGold;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vG;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvG = position * 3.0 + vec3(modelMatrix[3]) * 0.0;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
      varying vec3 vG; uniform float uGold; float gA = 0.0;
      float gh(vec3 p){ p = fract(p*0.3183+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float gn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f); return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        { float n = gn(vG*2.2)*0.55 + gn(vG*9.0)*0.3 + gn(vG*40.0)*0.15; gA = smoothstep(n-0.10, n+0.06, uGold*1.15);
          float fl = gn(vG*70.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0,0.60,0.13)*(0.8+0.4*fl), gA); }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.34, gA);",
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "#include <metalnessmap_fragment>\nmetalnessFactor = gA * 0.82;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.42,0.22,0.035) * gA;",
      );
  };
  m.customProgramCacheKey = () => "gild1";
  return m;
};

export class Person {
  root = new THREE.Group();
  bodyG = new THREE.Group();
  headG = new THREE.Group();
  private headS = new THREE.Group();
  hands: Hand[] = [];
  private up: THREE.Object3D[] = [];
  private fore: THREE.Object3D[] = [];
  private th: THREE.Object3D[] = [];
  private sh: THREE.Object3D[] = [];
  private ft: THREE.Object3D[] = [];
  private brows: THREE.Group[] = [];
  private beard = new THREE.Group();
  private mous = new THREE.Group();
  private skirt?: THREE.Object3D;
  private ctx: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  private key = "";
  constructor(
    public role: Role,
    private seed = 0,
  ) {
    const B = this.bodyG;
    this.root.add(B);
    const k = (i: number) => rnd(seed * 31 + i);
    const gild = role === "ruler",
      skin: THREE.Material = gild ? gildSkin() : skinMat(),
      G = gold(0.25);
    G.emissive.set("#7a4a08");
    G.emissiveIntensity = 0.55;
    const hc = {
      worker: "#1c1614",
      attendant: "#1c1614",
      ruler: "#1c1614",
      clerk: "#8c867e",
      digger: "#b8b0a4",
      labourer: ["#1c1614", "#2e211a", "#5a5450"][seed % 3],
    }[role];
    const hair = hairMat(hc);
    const tops: Record<Role, () => THREE.MeshStandardMaterial> = {
      worker: () =>
        muddy(
          cloth(["#c9b48e", "#a88a62", "#d4c6a6", "#b59a78"][seed % 4], [7, 5], 0.94, THREE.DoubleSide),
          0.52,
          0.35,
        ),
      attendant: () => patterned("#efe4cc", ["#a8372a", "#2c2622"], "fret", [3, 2]),
      ruler: () => gildSkin(),
      clerk: () => cloth("#25222c", [8, 6], 0.93, THREE.DoubleSide),
      digger: () => patterned("#8a7350", ["#7a6444", "#988260", "#5a3a2a"], "tweed", [5, 4]),
      labourer: () =>
        patterned(
          ["#7a3a30", "#3c4a5e", "#5c4a3a", "#4a5a40"][seed % 4],
          [["#d8b070", "#c8c0b0", "#b85a3a", "#d8c890"][seed % 4], "#1e1a1c"],
          "stripe",
          [2, 1],
        ),
    };
    const top = tops[role]();
    const fat = role === "digger" ? 1.12 : role === "clerk" ? 0.94 : 0.93 + k(1) * 0.1;
    const RX: [number, number][] = [
        [0, 0.215],
        [0.15, 0.215],
        [0.5, 0.265],
        [0.78, 0.305],
        [0.9, 0.28],
        [1, 0.12],
      ],
      RZ: [number, number][] = [
        [0, 0.19],
        [0.5, 0.212],
        [0.8, 0.205],
        [1, 0.11],
      ];
    const belly = role === "digger" ? 0.115 : role === "clerk" ? 0.03 : 0.015;
    const body = (a: number, v: number, off = 0): V3 => {
      const f = Math.pow(Math.max(0, Math.cos(a)), 2.4);
      return [
        Math.sin(a) * (keyed(RX, v) * fat + off),
        Y0 + (Y1 - Y0) * v,
        Math.cos(a) * (keyed(RZ, v) * fat + off + belly * f * Math.exp(-Math.pow((v - 0.24) / 0.24, 2))),
      ];
    };
    const ring = (v0: number, v1: number, off: number, m: THREE.Material, w = 0) =>
      B.add(
        mesh(
          sheet(
            48,
            4,
            (u, q) => body((u - 0.5) * 2 * PI, v0 + (v1 - v0) * q, off + 0.004 * Math.sin(q * PI)),
            true,
            (u, q) => [u * 4, q * 0.5],
          ),
          m,
          w,
        ),
      );
    B.add(
      mesh(
        sheet(
          56,
          32,
          (u, v) => {
            const a = (u - 0.5) * 2 * PI,
              p = body(a, v);
            const w = gild ? 0 : 0.006 * Math.sin(a * 7 + v * 9) * (1 - v);
            return [p[0] * (1 + w), p[1], p[2] * (1 + w)];
          },
          true,
        ),
        top,
        0.02,
      ),
    );
    // ---- lower garment (closed cone with real folds)
    const cone = (
      len: number,
      r0: number,
      r1: number,
      folds: number,
      m: THREE.Material,
      y = 0.8,
      amp = 0.02,
      w = 0.018,
    ) => {
      const g = mesh(
        sheet(
          96,
          16,
          (u, q) => {
            const a = (u - 0.5) * 2 * PI,
              d = 1 - q,
              r = r0 + (r1 - r0) * d + amp * d * Math.sin(a * folds + seed);
            return [Math.sin(a) * r * 1.08, y - len * d + 0.008 * Math.sin(a * 5) * d, Math.cos(a) * r];
          },
          true,
          (u, q) => [u * 1, q * 0.5],
        ),
        m,
        w,
      );
      B.add(g);
      return g;
    };
    const linen = cloth("#efe6d2", [8, 4], 0.9, THREE.DoubleSide);
    const pants: Partial<Record<Role, THREE.MeshStandardMaterial>> = {
      digger: top,
      labourer: muddy(cloth("#d9cfb8", [4, 5]), 0.45, 0.7),
    };
    if (role === "worker") {
      this.skirt = cone(0.33, 0.225, 0.29, 9, top);
      ring(0.03, 0.1, 0.012, leather("#5a3a22", [5, 0.6]), 0.008);
      const kn = tube([body(0.3, 0.06, 0.03), body(0.36, -0.06, 0.05), body(0.4, -0.2, 0.05)], 0.013, 12);
      B.add(mesh(kn, leather("#5a3a22"), 0.006));
    }
    if (role === "attendant" || gild) {
      const sk = patterned(
        gild ? "#f2e8d0" : "#e8dcc0",
        gild ? ["#c22c3a", "#d89a2c"] : ["#7a2a2a", "#2c2622"],
        "fret",
        [3, 1],
      );
      this.skirt = cone(0.4, 0.225, 0.3, 8, sk);
      ring(0.0, 0.09, 0.014, gild ? G : cloth("#a8372a", [8, 1]), 0.008);
    }
    if (role === "attendant") {
      // painted cotton mantle knotted on one shoulder
      const mt = patterned("#f3ead4", ["#a8372a", "#2c2622"], "fret", [2, 2]);
      B.add(
        mesh(
          sheet(60, 20, (u, q) => {
            const a = PI * (0.35 + 1.25 * u),
              d = 1 - q,
              p = body(a, 0.97 - d * 0.1, 0.03 + 0.1 * Math.pow(d, 0.6) + 0.018 * Math.sin(u * 30) * d);
            return [p[0], p[1] - d * 0.62, p[2]];
          }),
          mt,
          0.012,
        ),
      );
      const kp = body(0.75, 0.9, 0.05);
      B.add(mesh(new THREE.IcosahedronGeometry(0.052, 2).scale(1.2, 0.8, 1).translate(...kp), mt, 0.012));
      B.add(
        mesh(
          new THREE.CylinderGeometry(0.075, 0.075, 0.01, 28)
            .rotateX(PI / 2)
            .translate(...body(0, 0.72, 0.022)),
          G,
          0.006,
        ),
      );
    }
    if (gild) {
      // hammered crescent breastplate with embossed bird, bead collar, arm bands
      const cr = new THREE.Shape();
      cr.absarc(0, 0, 0.175, PI * 1.02, PI * 1.98, false);
      cr.absarc(0, 0.055, 0.125, PI * 1.92, PI * 1.08, true);
      const bp = body(0, 0.7, 0.03);
      const pl = mesh(
        new THREE.ExtrudeGeometry(cr, {
          depth: 0.012,
          bevelEnabled: true,
          bevelSize: 0.006,
          bevelThickness: 0.006,
          bevelSegments: 2,
          curveSegments: 40,
        }),
        G,
        0.008,
      );
      pl.position.set(bp[0], bp[1] + 0.05, bp[2]);
      pl.rotation.x = -0.12;
      B.add(pl);
      const bs: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 15; i++) {
        const a = PI * (1.08 + (0.84 * i) / 14);
        bs.push(
          new THREE.SphereGeometry(0.0095, 8, 6).translate(Math.cos(a) * 0.153, Math.sin(a) * 0.153, 0.02),
        );
      }
      pl.add(mesh(merge(bs), G));
      for (const [v, r, c] of [
        [0.93, 0.024, "#c22c3a"],
        [0.88, 0.022, "#0c9a6a"],
        [0.83, 0.024, ""],
      ] as const) {
        const q: THREE.BufferGeometry[] = [];
        for (let i = 0; i < 40; i++)
          q.push(new THREE.SphereGeometry(r, 10, 8).translate(...body((i / 40) * 2 * PI, v, 0.018)));
        B.add(mesh(merge(q), c ? new THREE.MeshStandardMaterial({ color: c, roughness: 0.25 }) : G, 0.006));
      }
    }
    if (role === "clerk") {
      this.skirt = cone(0.7, 0.225, 0.33, 7, top, 0.8, 0.026);
      const c = linen;
      B.add(
        mesh(
          sheet(
            60,
            6,
            (u, q) => {
              const a = (u - 0.5) * 2 * PI,
                r = 0.13 + 0.16 * (1 - q);
              return [
                Math.sin(a) * r,
                1.47 - 0.06 * (1 - q) + 0.01 * Math.cos(a * 2),
                Math.cos(a) * r * 0.92,
              ];
            },
            true,
          ),
          c,
          0.009,
        ),
      );
      const b: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 9; i++)
        b.push(new THREE.SphereGeometry(0.014, 10, 8).translate(...body(0, 0.1 + i * 0.085, 0.01)));
      B.add(mesh(merge(b), new THREE.MeshStandardMaterial({ color: "#0e0c12", roughness: 0.4 }), 0.004));
      ring(0.02, 0.08, 0.012, leather("#3a2416", [5, 0.6]), 0.007);
    }
    if (role === "digger") {
      // waistcoat front, jacket lapels, wing collar, tie, watch chain, jacket skirts
      const wc = cloth("#d8b878", [6, 6], 0.8, THREE.DoubleSide);
      B.add(
        mesh(
          sheet(18, 24, (u, v) => {
            const w = 0.62 * (0.35 + 0.65 * sstep(0, 0.12, v)) * (1 - 0.72 * sstep(0.72, 1, v));
            return body((u - 0.5) * 2 * w * 0.72, 0.02 + v * 0.9, 0.009);
          }),
          wc,
          0.006,
        ),
      );
      for (const s of [-1, 1]) {
        B.add(
          mesh(
            sheet(8, 14, (u, v) => {
              const e = 0.1 + 0.34 * (1 - v),
                p = body(s * (e + u * 0.3 * Math.sin(PI * (0.12 + 0.82 * v))), 0.34 + 0.6 * v, 0.028);
              return p;
            }),
            top,
            0.008,
          ),
        );
      }
      const bt: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 6; i++)
        bt.push(new THREE.SphereGeometry(0.0125, 10, 8).translate(...body(0, 0.12 + i * 0.1, 0.02)));
      B.add(mesh(merge(bt), new THREE.MeshStandardMaterial({ color: "#4a2c18", roughness: 0.35 }), 0.004));
      const ch: V3[] = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        return body(-0.42 + 0.84 * t, 0.36 - 0.13 * Math.sin(PI * t), 0.024);
      });
      B.add(mesh(tube(ch, 0.0065, 50), G, 0.003));
      this.skirt = cone(0.22, 0.25, 0.31, 3, top, 0.82, 0.008);
      ring(0.93, 1.03, 0.022, linen, 0.008);
      const tie = mesh(
        new THREE.OctahedronGeometry(0.05, 1).scale(0.8, 2.0, 0.42).translate(...body(0, 0.8, 0.03)),
        cloth("#7a1e2a", [3, 3], 0.55),
        0.008,
      );
      B.add(
        tie,
        mesh(
          new THREE.IcosahedronGeometry(0.03, 1).translate(...body(0, 0.93, 0.05)),
          cloth("#7a1e2a", [3, 3], 0.55),
          0.007,
        ),
      );
      const hk = body(0.62, 0.72, 0.012);
      B.add(
        mesh(
          new THREE.ConeGeometry(0.04, 0.07, 4)
            .rotateX(PI)
            .rotateY(0.62)
            .translate(hk[0], hk[1] + 0.02, hk[2]),
          linen,
          0.006,
        ),
      );
    }
    if (role === "labourer") {
      // ruana: a heavy wool square with a neck slit, hanging to the hips
      this.skirt = undefined;
      const rf = (u: number, q: number): V3 => {
        const a = (u - 0.5) * 2 * PI,
          d = 1 - q,
          sq = Math.pow(
            Math.pow(Math.abs(Math.sin(a)), 3.2) + Math.pow(Math.abs(Math.cos(a)), 3.2),
            -1 / 3.2,
          ),
          r = 0.115 + (0.4 * sq - 0.115) * Math.pow(d, 0.62) + 0.014 * Math.sin(a * 11) * d;
        return [
          Math.sin(a) * r * 1.12,
          1.49 - 0.09 * Math.pow(d, 0.8) - 0.56 * Math.pow(d, 2.0),
          Math.cos(a) * r * 0.86,
        ];
      };
      B.add(
        mesh(
          sheet(96, 26, rf, true, (u, q) => [u * 2, q]),
          top,
          0.018,
        ),
      );
      const fr: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 84; i++) {
        const p = rf(i / 84, 0);
        fr.push(new THREE.ConeGeometry(0.0085, 0.055, 5).rotateX(PI).translate(p[0], p[1] - 0.025, p[2]));
      }
      B.add(mesh(merge(fr), top, 0.003));
      B.add(
        mesh(
          sheet(
            40,
            4,
            (u, q) => {
              const a = (u - 0.5) * 2 * PI,
                r = 0.12 + 0.05 * (1 - q);
              return [Math.sin(a) * r, 1.46 + 0.05 * q, Math.cos(a) * r * 0.9];
            },
            true,
          ),
          linen,
          0.008,
        ),
      );
    }
    // ---- arms and legs
    const sleeve =
      role === "ruler"
        ? skin
        : role === "worker" || role === "attendant"
          ? null
          : role === "labourer"
            ? linen
            : top;
    for (const s of [-1, 1] as const) {
      const U = new THREE.Group(),
        F = new THREE.Group(),
        LU = 0.33,
        LF = 0.27;
      const limb = (rs: [number, number][], L: number, m: THREE.Material, wr = 0.004) =>
        mesh(
          sheet(
            24,
            18,
            (u, w) => {
              const a = (u - 0.5) * 2 * PI,
                r = keyed(rs, w) + wr * Math.sin(w * 24 + Math.sin(a) * 2);
              return [Math.sin(a) * r, w * L, Math.cos(a) * r];
            },
            true,
          ),
          m,
          0.016,
        );
      const thin = !sleeve || gild;
      const am = sleeve ?? skin;
      U.add(
        limb(
          thin
            ? [
                [0, 0.075],
                [0.3, 0.07],
                [1, 0.05],
              ]
            : [
                [0, 0.095],
                [0.4, 0.088],
                [1, 0.068],
              ],
          LU,
          am,
          thin ? 0 : 0.004,
        ),
        mesh(
          new THREE.SphereGeometry(thin ? 0.078 : 0.098, 20, 14),
          role === "worker" || role === "attendant" ? top : am,
          0.016,
        ),
      );
      if (!sleeve)
        U.add(
          limb(
            [
              [0, 0.092],
              [0.8, 0.098],
              [1, 0.1],
            ],
            0.15,
            top,
          ),
        );
      F.add(
        limb(
          thin
            ? [
                [0, 0.05],
                [0.35, 0.053],
                [1, 0.038],
              ]
            : [
                [0, 0.07],
                [0.4, 0.068],
                [1, 0.058],
              ],
          LF,
          am,
          thin ? 0 : 0.003,
        ),
        mesh(new THREE.SphereGeometry(thin ? 0.051 : 0.069, 16, 12), am, 0.015),
      );
      if (role === "digger" || role === "clerk")
        F.add(mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.035, 24).translate(0, LF, 0), linen, 0.007));
      if (gild) {
        F.add(mesh(new THREE.CylinderGeometry(0.047, 0.05, 0.075, 24).translate(0, LF - 0.05, 0), G, 0.009));
        U.add(mesh(new THREE.CylinderGeometry(0.072, 0.074, 0.045, 24).translate(0, 0.17, 0), G, 0.009));
      }
      if (role === "attendant")
        F.add(
          mesh(
            new THREE.TorusGeometry(0.045, 0.012, 8, 24).rotateX(PI / 2).translate(0, LF - 0.04, 0),
            G,
            0.006,
          ),
        );
      const H = new Hand(s, skin);
      H.g.position.y = LF + 0.018;
      H.g.scale.setScalar(1.08);
      F.add(H.g);
      this.up.push(U);
      this.fore.push(F);
      this.hands.push(H);
      B.add(U, F);
      // legs
      const T = new THREE.Group(),
        S = new THREE.Group(),
        ft = new THREE.Group(),
        pm = pants[role];
      const bare = !pm;
      T.add(
        limb(
          bare
            ? [
                [0, 0.088],
                [1, 0.06],
              ]
            : [
                [0, 0.115],
                [1, 0.082],
              ],
          0.35,
          pm ?? skin,
          bare ? 0 : 0.004,
        ),
      );
      const lm = role === "clerk" ? cloth("#1c1a22", [4, 4]) : (pm ?? skin);
      S.add(
        limb(
          bare
            ? [
                [0, 0.06],
                [0.3, 0.063],
                [1, 0.042],
              ]
            : role === "digger"
              ? [
                  [0, 0.082],
                  [1, 0.07],
                ]
              : [
                  [0, 0.082],
                  [0.72, 0.078],
                  [1, 0.07],
                ],
          role === "labourer" ? 0.24 : 0.34,
          lm,
          bare ? 0 : 0.005,
        ),
        mesh(new THREE.SphereGeometry(bare ? 0.061 : 0.083, 16, 12), lm, 0.015),
      );
      if (role === "labourer")
        S.add(
          limb(
            [
              [0, 0.045],
              [1, 0.038],
            ],
            0.34,
            skin,
            0,
          ),
        );
      const boot =
        role === "digger"
          ? leather("#4a2a16")
          : role === "clerk"
            ? leather("#1e1a1c")
            : role === "labourer"
              ? muddy(cloth("#cbb98c"), 0.12)
              : skin;
      if (role === "digger")
        S.add(
          limb(
            [
              [0, 0.076],
              [0.4, 0.082],
              [1, 0.066],
            ],
            0.24,
            leather("#8a5630"),
            0.003,
          ).translateY(0.11),
        );
      const fg = new THREE.SphereGeometry(1, 26, 16),
        fp = fg.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < fp.count; i++) {
        const x = fp.getX(i),
          y = fp.getY(i),
          z = fp.getZ(i),
          f = z * 0.5 + 0.5;
        fp.setXYZ(
          i,
          x * (0.056 + 0.02 * Math.sin(f * PI * 0.8)),
          (y < 0
            ? y * 0.02
            : y *
              keyed(
                [
                  [0, 0.05],
                  [0.4, 0.075],
                  [0.8, 0.045],
                  [1, 0.034],
                ],
                f,
              )) + 0.022,
          z * 0.13 + 0.05,
        );
      }
      fg.computeVertexNormals();
      ft.add(mesh(fg, boot, 0.013));
      if (role === "digger" || role === "clerk")
        ft.add(
          mesh(new THREE.BoxGeometry(0.13, 0.022, 0.27).translate(0, 0.011, 0.05), leather("#1a1210"), 0.007),
        );
      if (role === "worker" || role === "labourer")
        ft.add(
          mesh(
            new THREE.TorusGeometry(0.056, 0.009, 6, 20)
              .scale(1, 0.95, 1)
              .rotateX(0.35)
              .translate(0, 0.045, 0.06),
            leather("#5a3a22"),
            0.004,
          ),
        );
      this.th.push(T);
      this.sh.push(S);
      this.ft.push(ft);
      this.root.add(T, S, ft);
    }
    B.add(mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.14, 20).translate(0, 1.49, 0), skin, 0.014));
    // ---- head
    const hp = this.headG;
    hp.position.y = 1.9;
    hp.add(this.headS);
    B.add(hp);
    const D = this.headS;
    D.add(
      mesh(
        new THREE.SphereGeometry(HR, 48, 34).scale(...HS),
        gild ? skin : skinMat({ brim: role === "labourer" || role === "digger" }),
        0.026,
      ),
    );
    for (const s of [-1, 1]) {
      const e = new THREE.Group();
      e.position.set(...head(s * 1.5, -0.06));
      e.rotation.y = s * 0.25;
      e.add(
        mesh(new THREE.SphereGeometry(1, 20, 14).scale(0.046, 0.088, 0.058), skin, 0.018),
        mesh(
          new THREE.TorusGeometry(0.036, 0.006, 8, 18, PI * 1.35)
            .rotateZ(-0.4)
            .scale(1, 1.4, 1)
            .rotateY(s * 0.75)
            .translate(s * 0.026, 0.006, 0.04),
          new THREE.MeshBasicMaterial({ color: "#b8805c" }),
        ),
      );
      if (role === "attendant" || gild)
        e.add(
          mesh(
            new THREE.CylinderGeometry(gild ? 0.05 : 0.034, gild ? 0.05 : 0.034, 0.012, 24)
              .rotateX(PI / 2)
              .translate(s * 0.02, -0.11, 0.02),
            G,
            0.007,
          ),
        );
      D.add(e);
    }
    const cv = document.createElement("canvas");
    cv.width = cv.height = 1024;
    this.ctx = cv.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 16;
    const fm = new THREE.MeshBasicMaterial({
      map: this.tex,
      transparent: true,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    fm.userData.noTint = true;
    const dc = new THREE.Mesh(
      new THREE.SphereGeometry(HR * 1.008, 48, 32, PI * 0.16, PI * 0.68, PI * 0.22, PI * 0.56).scale(...HS),
      fm,
    );
    dc.renderOrder = 2;
    D.add(dc);
    // hair
    const L: THREE.BufferGeometry[] = [],
      bowl = role === "worker" || role === "attendant" || gild;
    if (bowl)
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 30; i++) {
          const lon = (i / 30) * 2 * PI + (k(r * 40 + i) - 0.5) * 0.1,
            fr = Math.max(0, Math.cos(lon)),
            la = 1.35 - r * 0.28,
            end = fr > 0.45 ? 0.6 - 0.05 * k(i) : -0.28 - 0.18 * (1 - fr) - k(i + 9) * 0.1;
          if (r > 2 && fr > 0.45) continue;
          L.push(
            lock(
              [
                head(lon, la, 1.02),
                head(lon, (la + end) / 2 + 0.18, 1.075),
                head(lon + 0.05, (la + end) / 2 - 0.12, 1.085),
                head(lon + 0.06, end, 1.05),
              ],
              0.062,
              { shade: 0.75 + k(r * 50 + i) * 0.6, tip: 3 },
            ),
          );
        }
    else
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < 17; i++) {
          const lon = PI * (0.46 + (1.08 * i) / 16) + (k(r * 40 + i) - 0.5) * 0.09,
            la = 0.55 - r * 0.28,
            end = la - 0.55 - k(r * 20 + i) * 0.12;
          L.push(
            lock([head(lon, la), head(lon, la - 0.2, 1.06), head(lon + 0.05, end, 1.04)], 0.055, {
              shade: 0.75 + k(r * 60 + i) * 0.5,
              tip: 2,
            }),
          );
        }
    const cap = new THREE.SphereGeometry(HR * 1.02, 36, 24, PI * 0.93, PI * 1.14, 0, PI * 0.68).scale(...HS);
    cap.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(new Float32Array(cap.attributes.position.count * 3).fill(0.6), 3),
    );
    D.add(mesh(merge(L), hair, 0.011), mesh(cap, hair));
    for (const s of [-1, 1]) {
      const b = new THREE.Group(),
        bc = v3(head(s * 0.335, 0.335, 1.03));
      b.position.copy(bc);
      const rel = (p: V3): V3 => {
        const q = v3(p).sub(bc);
        return [q.x, q.y, q.z];
      };
      const bl: THREE.BufferGeometry[] = [],
        th = role === "digger" || role === "clerk" ? 1.25 : 1;
      for (let i = 0; i < 4; i++)
        bl.push(
          lock(
            [
              rel(head(s * (0.13 + i * 0.075), 0.285 + i * 0.012, 1.012)),
              rel(head(s * (0.24 + i * 0.075), 0.335 + i * 0.014, 1.04)),
              rel(head(s * (0.38 + i * 0.07), 0.345 - i * 0.012, 1.025)),
            ],
            (0.027 - i * 0.003) * th,
            { out: bc.clone().normalize(), shade: 0.8, root: 0.6 },
          ),
        );
      b.add(mesh(merge(bl), hair, 0.009));
      D.add(b);
      this.brows.push(b);
    }
    if (role === "digger" || (role === "labourer" && seed % 2 === 0)) {
      const m: THREE.BufferGeometry[] = [],
        big = role === "digger";
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++)
          m.push(
            lock(
              [
                head(s * i * 0.055, -0.13, 1.03),
                head(s * (0.05 + i * 0.07), -0.2, big ? 1.13 : 1.07),
                head(
                  s * (0.1 + i * (big ? 0.085 : 0.06)),
                  (big ? -0.335 : -0.27) + i * 0.012,
                  big ? 1.12 : 1.05,
                ),
              ],
              big ? 0.045 : 0.03,
              { out: new THREE.Vector3(0, 0, 1), shade: 0.75 + k(i + 70) * 0.5, tip: 2.4 },
            ),
          );
      this.mous.add(mesh(merge(m), hair, 0.01));
      D.add(this.mous);
    }
    if (role === "clerk") {
      const m: THREE.BufferGeometry[] = [];
      for (let r = 0; r < 2; r++)
        for (let i = 0; i < 15; i++) {
          const t = (i - 7) / 7;
          m.push(
            lock(
              [
                head(t * 1.15, -0.42 - 0.12 * (1 - Math.abs(t)) + Math.abs(t) * 0.25, 1.02),
                head(t * 0.95, -0.72, 1.12 + r * 0.03),
                [t * 0.12, -0.52 - 0.1 * (1 - Math.abs(t)) - r * 0.02, 0.33 + r * 0.03],
              ],
              0.045,
              { out: new THREE.Vector3(t, 0, 1), shade: 0.75 + k(i + r * 20) * 0.5 },
            ),
          );
        }
      this.beard.add(mesh(merge(m), hair, 0.01));
      D.add(this.beard); // spectacles
      const sp: THREE.BufferGeometry[] = [];
      for (const s of [-1, 1])
        sp.push(
          new THREE.TorusGeometry(0.088, 0.009, 8, 32).rotateY(s * 0.32).translate(s * 0.135, 0.02, 0.415),
        );
      sp.push(
        tube(
          [
            [-0.05, 0.03, 0.435],
            [0, 0.055, 0.45],
            [0.05, 0.03, 0.435],
          ],
          0.009,
          10,
        ),
      );
      D.add(mesh(merge(sp), G, 0.005));
    }
    // hats
    const hat = new THREE.Group();
    hat.position.set(0, 0.235, -0.015);
    D.add(hat);
    const crown = (rs: [number, number][], ys: [number, number][], m: THREE.Material) =>
      mesh(
        sheet(
          56,
          40,
          (u, w) => {
            const a = (u - 0.5) * 2 * PI,
              r = keyed(rs, w),
              y = keyed(ys, w);
            return [Math.sin(a) * r * 1.03, y, Math.cos(a) * r];
          },
          true,
          (u, w) => [u * 3, w],
        ),
        m,
        0.018,
      );
    const brim = (m: THREE.Material, r0: number, w0: number, f: (a: number, w: number) => number) => {
      const q = (u: number, w: number): V3 => {
        const a = (u - 0.5) * 2 * PI,
          r = r0 + w0 * w;
        return [Math.sin(a) * r * 1.03, f(a, w), Math.cos(a) * r];
      };
      hat.add(
        mesh(
          sheet(
            72,
            8,
            (u, w) => q(u, 1 - w),
            true,
            (u, w) => [u * 4, w * 0.5],
          ),
          m,
        ),
        mesh(
          tube(
            Array.from({ length: 72 }, (_, i) => q(i / 72, 1)),
            0.012,
            144,
            true,
          ),
          m,
          0.014,
        ),
      );
    };
    if (role === "labourer") {
      const st = straw("#d8b870");
      st.side = THREE.DoubleSide;
      hat.rotation.set(-0.06 + (k(5) - 0.5) * 0.1, 0, (k(6) - 0.5) * 0.14);
      hat.add(
        crown(
          [
            [0, 0.375],
            [0.5, 0.33],
            [0.7, 0.28],
            [1, 0.001],
          ],
          [
            [0, 0],
            [0.6, 0.22],
            [0.8, 0.25],
            [1, 0.22],
          ],
          st,
        ),
      );
      brim(
        st,
        0.36,
        0.21,
        (a, w) =>
          0.02 * Math.sin(a * 2 + seed) * w -
          0.045 * w * Math.max(0, Math.cos(a)) +
          0.05 * w * Math.abs(Math.sin(a)),
      );
      hat.add(
        mesh(
          new THREE.CylinderGeometry(0.372, 0.385, 0.055, 48, 1, true).translate(0, 0.035, 0),
          cloth("#1e1a1c", [8, 1], 0.7),
          0.006,
        ),
      );
    }
    if (role === "digger") {
      const pm = cloth("#e6dab8", [9, 6], 0.9, THREE.DoubleSide);
      hat.rotation.x = -0.05;
      hat.add(
        crown(
          [
            [0, 0.4],
            [0.4, 0.375],
            [0.7, 0.27],
            [0.9, 0.11],
            [1, 0.001],
          ],
          [
            [0, 0],
            [0.45, 0.2],
            [0.75, 0.315],
            [1, 0.35],
          ],
          pm,
        ),
      );
      brim(pm, 0.39, 0.13, (a, w) => -0.055 * w - 0.07 * w * Math.pow(Math.abs(Math.cos(a)), 2));
      hat.add(
        mesh(
          sheet(
            56,
            6,
            (u, w) => {
              const a = (u - 0.5) * 2 * PI,
                r = 0.412 - w * 0.018 + 0.008 * Math.sin(w * PI * 3);
              return [Math.sin(a) * r * 1.03, 0.006 + w * 0.09, Math.cos(a) * r];
            },
            true,
          ),
          cloth("#b89a62", [10, 2]),
          0.008,
        ),
        mesh(new THREE.SphereGeometry(0.03, 14, 10).translate(0, 0.355, 0), pm, 0.009),
      );
    }
    if (role === "clerk") {
      const fm2 = cloth("#1e1c26", [8, 6], 0.95, THREE.DoubleSide);
      hat.add(
        crown(
          [
            [0, 0.37],
            [0.3, 0.43],
            [0.65, 0.4],
            [1, 0.001],
          ],
          [
            [0, 0.02],
            [0.35, 0.09],
            [0.7, 0.15],
            [1, 0.16],
          ],
          fm2,
        ),
      );
    }
    if (role === "worker" && seed % 2) {
      const w = cloth(["#a8372a", "#4a5a6a"][(seed >> 1) % 2], [9, 6], 0.95, THREE.DoubleSide);
      hat.add(
        crown(
          [
            [0, 0.405],
            [0.5, 0.36],
            [0.8, 0.2],
            [1, 0.001],
          ],
          [
            [0, -0.05],
            [0.5, 0.16],
            [0.8, 0.255],
            [1, 0.27],
          ],
          w,
        ),
        mesh(
          new THREE.TorusGeometry(0.405, 0.026, 8, 48)
            .scale(1.03, 1, 1)
            .rotateX(PI / 2)
            .translate(0, -0.04, 0),
          w,
          0.01,
        ),
      );
    }
    if (role === "attendant") {
      hat.add(
        mesh(
          new THREE.TorusGeometry(0.4, 0.03, 8, 48)
            .scale(1.04, 1, 1.4)
            .rotateX(PI / 2)
            .translate(0, -0.03, 0),
          cloth("#a8372a", [12, 1]),
          0.012,
        ),
      );
    }
    const feather = (base: V3, tip: V3, w: number, m: THREE.Material) => {
      const g: THREE.BufferGeometry[] = [],
        c = new THREE.CatmullRomCurve3([
          v3(base),
          v3(base)
            .lerp(v3(tip), 0.5)
            .add(new THREE.Vector3(0, 0, 0.03)),
          v3(tip),
        ]);
      g.push(
        lock([base, [c.getPoint(0.5).x, c.getPoint(0.5).y, c.getPoint(0.5).z], tip], 0.008, {
          flat: 1,
          shade: 0.7,
        }),
      );
      for (let i = 0; i < 16; i++)
        for (const q of [-1, 1]) {
          const t = 0.12 + (0.86 * i) / 16,
            p = c.getPoint(t),
            T = c.getTangent(t),
            sd = new THREE.Vector3()
              .crossVectors(T, new THREE.Vector3(0, 0, 1))
              .normalize()
              .multiplyScalar(q * w * Math.pow(Math.sin(PI * (0.12 + 0.8 * t)), 0.6));
          const e = p
            .clone()
            .add(sd)
            .addScaledVector(T, w * 0.9);
          g.push(
            lock(
              [
                [p.x, p.y, p.z],
                [(p.x + e.x) / 2, (p.y + e.y) / 2 - 0.004, (p.z + e.z) / 2],
                [e.x, e.y, e.z],
              ],
              0.013,
              { flat: 0.35, out: new THREE.Vector3(0, 0, 1), seg: 5, shade: 0.8 + rnd(i) * 0.3 },
            ),
          );
        }
      return mesh(merge(g), m, 0.004);
    };
    if (gild) {
      // tall gold diadem with raised bosses, fan of scarlet, green and blue feathers
      const df = (u: number, w: number): V3 => {
        const a = (u - 0.5) * 2 * PI,
          h = 0.13 + 0.13 * Math.pow(Math.max(0, Math.cos(a)), 2);
        return [Math.sin(a) * (0.425 + 0.02 * w) * 1.03, -0.055 + h * w, Math.cos(a) * (0.425 + 0.02 * w)];
      };
      const dg = G.clone();
      dg.side = THREE.DoubleSide;
      hat.add(
        mesh(sheet(72, 6, df, true), dg, 0.012),
        mesh(
          tube(
            Array.from({ length: 72 }, (_, i) => df(i / 72, 1)),
            0.0115,
            144,
            true,
          ),
          G,
          0.006,
        ),
      );
      const bs: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 26; i++) {
        const p = df(i / 26, 0.32);
        bs.push(new THREE.SphereGeometry(0.0155, 10, 8).translate(...p));
      }
      const c0 = df(0.5, 0.66);
      bs.push(new THREE.SphereGeometry(0.045, 20, 14).scale(1, 1, 0.5).translate(...c0));
      hat.add(mesh(merge(bs), G, 0.004));
      const cm = ["#d0252f", "#0f9a5e", "#1f62c8"].map(
        (c) =>
          new THREE.MeshStandardMaterial({
            color: c,
            roughness: 0.6,
            vertexColors: true,
            side: THREE.DoubleSide,
          }),
      );
      for (let i = 0; i < 13; i++) {
        const t = (i - 6) / 6,
          a = t * 1.25;
        hat.add(
          feather(
            [Math.sin(a) * 0.4, 0.06, -0.02 + 0.1 * (1 - Math.abs(t))],
            [Math.sin(a) * 0.8, 0.3 + 0.45 * Math.cos(a), -0.12],
            0.062,
            cm[i % 3],
          ),
        );
      }
    }
    this.root.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material;
      if (m && (m === skin || m.customProgramCacheKey().startsWith("skin4")))
        o.userData.cannotReceiveAO = true;
    });
    this.setFace(FACE0);
    this.setPose({ l: [-0.33, 0.85, 0.1], r: [0.33, 0.85, 0.1] });
  }
  setFace(f: Face) {
    const k = Object.values(f)
      .map((x) => x.toFixed(2))
      .join();
    if (k === this.key) return;
    this.key = k;
    const y = this.role === "worker" || this.role === "attendant" || this.role === "ruler";
    drawFace(this.ctx, 1024, f, y ? "#4a2a14" : this.role === "digger" ? "#4a7a9a" : "#6a4420", y);
    this.tex.needsUpdate = true;
    this.beard.position.y = -f.open * 0.03;
    this.mous.position.y = -0.012 + f.smile * 0.008;
    this.mous.scale.x = 1 + f.wide * 0.05 - f.round * 0.08;
  }
  setPose(p: PPose, t = 0) {
    const B = this.bodyG,
      drop = p.drop ?? 0;
    B.position.y = (p.bob ?? 0) - drop; // lean pivots at the hips
    const le = p.lean ?? 0;
    B.rotation.set(le, p.turn ?? 0, p.sway ?? 0);
    B.position.z = -Math.sin(le) * 0.76;
    B.position.y += 0.76 * (1 - Math.cos(le));
    this.headG.rotation.set(p.pitch ?? 0, p.yaw ?? 0, p.roll ?? 0, "YXZ");
    const q = p.squash ?? 0;
    this.headS.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5);
    this.brows.forEach((b, i) => {
      const s = i ? 1 : -1;
      b.position.y = 0.139 + (p.brow ?? 0) * 0.045 + s * (p.browSkew ?? 0) * 0.026;
      b.rotation.z = s * (p.browTilt ?? 0);
    });
    const two = (S: THREE.Vector3, T: THREE.Vector3, L1: number, L2: number, pole: THREE.Vector3) => {
      const d = T.clone().sub(S),
        len = clamp(d.length(), 0.12, L1 + L2 - 0.004);
      d.normalize();
      const a = (L1 * L1 - L2 * L2 + len * len) / (2 * len),
        h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      pole.addScaledVector(d, -pole.dot(d)).normalize();
      return [S.clone().addScaledVector(d, a).addScaledVector(pole, h), S.clone().addScaledVector(d, len)];
    };
    (
      [
        [p.l, -1, p.gl, p.rollL],
        [p.r, 1, p.gr, p.rollR],
      ] as const
    ).forEach(([tg, s, g, roll], i) => {
      const S = new THREE.Vector3(s * 0.298, 1.335, 0);
      const [E, W] = two(S, v3(tg), 0.33, 0.295, new THREE.Vector3(s * 0.75, -0.85, -0.45));
      place(this.up[i], S, E);
      place(this.fore[i], E, W);
      this.fore[i].rotateY(roll ?? 0);
      this.hands[i].set(g ?? GRIPS.relaxed);
    });
    (
      [
        [p.fl ?? [-0.14, 0, 0.02], -1],
        [p.fr ?? [0.14, 0, 0.02], 1],
      ] as const
    ).forEach(([f, s], i) => {
      const H = new THREE.Vector3(s * 0.115, 0.765 - drop, 0),
        A = new THREE.Vector3(f[0], f[1] + 0.07, f[2]);
      const [K, W] = two(H, A, 0.35, 0.355, new THREE.Vector3(s * 0.15, 0, 1));
      place(this.th[i], H, K);
      place(this.sh[i], K, W);
      this.ft[i].position.set(W.x, W.y - 0.07, W.z);
      this.ft[i].rotation.y = s * 0.22;
    });
    if (this.skirt) this.skirt.rotation.x = Math.sin(t * 1.6 + this.seed) * 0.012 - le * 0.5;
  }
}
