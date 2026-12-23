// Napoleonic cast: one tailored-coat rig (cutaway tail coat, waistcoat, lapels, stand collar, epaulettes, sash, tall boots)
// with bicornes, tricorns and felt hats. Same skeleton and pose format as Person.
import * as THREE from "three";
import {
  type V3,
  v3,
  rnd,
  keyed,
  sstep,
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
  Hand,
} from "./parts";
import { drawFace, FACE0, type Face } from "./face";
import { Person, type PPose } from "./person";
const PI = Math.PI,
  HS: V3 = [1.05, 0.98, 1.0],
  HR = 0.42,
  Y0 = 0.76,
  Y1 = 1.47;
const head = (lon: number, lat: number, r = 1): V3 => [
  Math.sin(lon) * Math.cos(lat) * HR * r * HS[0],
  Math.sin(lat) * HR * r * HS[1],
  Math.cos(lon) * Math.cos(lat) * HR * r * HS[2],
];
const tube = (p: V3[], r: number, n = 30, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(v3), closed), n, r, 7, closed);
export type Uniform = {
  coat: string;
  facing: string;
  waist: string;
  breech: string;
  boots: "tall" | "stock" | "work";
  epaul?: boolean;
  lace?: boolean;
  sash?: string;
  star?: boolean;
  hat: "bicorne" | "tricorn" | "felt" | "none";
  plume?: string;
  hair: string;
  style: "crop" | "side" | "bald";
  mous?: boolean;
  burns?: boolean;
  fat?: number;
  seed?: number;
  iris?: string;
  scale?: number;
  apron?: string;
  young?: boolean;
};
export const CAST: Record<string, Uniform> = {
  napoleon: {
    coat: "#24523c",
    facing: "#b02a30",
    waist: "#f4ecd8",
    breech: "#f2ead6",
    boots: "tall",
    epaul: true,
    star: true,
    hat: "bicorne",
    hair: "#2c1c14",
    style: "crop",
    fat: 1.1,
    seed: 3,
    iris: "#4a6a86",
  },
  berthier: {
    coat: "#22366e",
    facing: "#22366e",
    waist: "#f4ecd8",
    breech: "#f2ead6",
    boots: "tall",
    epaul: true,
    lace: true,
    sash: "#b8242e",
    star: true,
    hat: "bicorne",
    plume: "#f8f4ea",
    hair: "#6e655c",
    style: "side",
    burns: true,
    seed: 8,
    iris: "#6a4420",
  },
  marshalA: {
    coat: "#22366e",
    facing: "#b02a30",
    waist: "#f4ecd8",
    breech: "#f2ead6",
    boots: "tall",
    epaul: true,
    lace: true,
    hat: "bicorne",
    plume: "#c22c34",
    hair: "#3a2416",
    style: "side",
    mous: true,
    burns: true,
    fat: 1.16,
    seed: 12,
    iris: "#5a3a1a",
  },
  marshalB: {
    coat: "#6a2030",
    facing: "#e8c25a",
    waist: "#e8c25a",
    breech: "#f2ead6",
    boots: "tall",
    epaul: true,
    lace: true,
    hat: "bicorne",
    plume: "#2c62a8",
    hair: "#8a4a22",
    style: "side",
    burns: true,
    fat: 0.95,
    seed: 21,
    iris: "#3a6a4a",
  },
  marshalC: {
    coat: "#22366e",
    facing: "#e8dcc0",
    waist: "#b8242e",
    breech: "#f2ead6",
    boots: "tall",
    epaul: true,
    hat: "bicorne",
    plume: "#e0b040",
    hair: "#c8c0b4",
    style: "side",
    mous: true,
    fat: 1.05,
    seed: 30,
    iris: "#4a6a86",
  },
  coachA: {
    coat: "#2c6a4a",
    facing: "#d8a83a",
    waist: "#b8242e",
    breech: "#e8dcc0",
    boots: "tall",
    hat: "tricorn",
    hair: "#2a1c14",
    style: "crop",
    mous: true,
    fat: 1.12,
    seed: 41,
  },
  coachB: {
    coat: "#2c6a4a",
    facing: "#d8a83a",
    waist: "#b8242e",
    breech: "#e8dcc0",
    boots: "tall",
    hat: "tricorn",
    hair: "#a85a26",
    style: "crop",
    burns: true,
    seed: 47,
  },
  farmer: {
    coat: "#8a6a48",
    facing: "#6a4a30",
    waist: "#c8b48c",
    breech: "#5a6a7a",
    boots: "work",
    hat: "felt",
    hair: "#8a7a68",
    style: "side",
    mous: true,
    fat: 1.1,
    seed: 55,
    apron: "#4a6a8a",
  },
  general: {
    coat: "#2a3350",
    facing: "#8a2030",
    waist: "#e8dcc0",
    breech: "#e0d6c0",
    boots: "stock",
    epaul: true,
    lace: true,
    star: true,
    hat: "none",
    hair: "#ece6da",
    style: "side",
    burns: true,
    fat: 1.04,
    seed: 63,
    iris: "#4a6a86",
  },
};
/** two raised flaps meeting at the side points; opens around the head */
const bicorne = (felt: THREE.Material, G: THREE.Material, lace: boolean, plume?: string) => {
  const g = new THREE.Group();
  const flap = (s: number, hc: number) => {
    const f = (u: number, v: number): V3 => {
      const q = (u - 0.5) * 2,
        a = Math.abs(q),
        h = hc * (1 - Math.pow(a, 2.3)) + 0.07,
        z = Math.pow(Math.max(0, 1 - a * a), 0.62) * (0.475 - 0.13 * v);
      return [q * (0.71 - 0.05 * v), -0.03 - 0.085 * a * a + v * h, s * z];
    };
    g.add(
      mesh(
        sheet(
          64,
          14,
          (u, v) => f(s > 0 ? u : 1 - u, v),
          false,
          (u, v) => [u * 4, v],
        ),
        felt,
        0.02,
      ),
      mesh(
        tube(
          Array.from({ length: 41 }, (_, i) => f(i / 40, 1)),
          lace ? 0.019 : 0.013,
          90,
        ),
        lace ? G : felt,
        0.008,
      ),
    );
    return f;
  };
  const F = flap(1, 0.37);
  flap(-1, 0.46);
  g.add(mesh(new THREE.SphereGeometry(0.415, 32, 16, 0, PI * 2, 0, PI * 0.5).scale(1.04, 0.78, 1), felt));
  const c = new THREE.Group(),
    p = F(0.74, 0.62);
  c.position.set(p[0], p[1], p[2] + 0.015);
  c.rotation.set(-0.12, 0.42, 0); // cockade
  [
    ["#1f3f8a", 0.078, 0],
    ["#f4eee0", 0.055, 0.008],
    ["#c22c34", 0.031, 0.016],
  ].forEach(([k, r, z]) =>
    c.add(
      mesh(
        new THREE.CylinderGeometry(r as number, r as number, 0.014, 28)
          .rotateX(PI / 2)
          .translate(0, 0, z as number),
        cloth(k as string, [2, 2]),
        0.005,
      ),
    ),
  );
  c.add(
    mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 8).translate(0.0, -0.09, 0.02), G, 0.004),
    mesh(new THREE.SphereGeometry(0.022, 12, 8).translate(0, -0.19, 0.022), G, 0.004),
  );
  g.add(c);
  if (plume) {
    const L: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 74; i++) {
      const u = 0.07 + (0.86 * i) / 73,
        q = (u - 0.5) * 2,
        a = Math.abs(q),
        y = -0.03 - 0.085 * a * a + 0.4 * (1 - Math.pow(a, 2.3)) + 0.06;
      for (const s of [-1, 1])
        L.push(
          lock(
            [
              [q * 0.66, y, 0],
              [q * 0.7, y + 0.055 + rnd(i) * 0.03, s * 0.05],
              [q * 0.74 + (rnd(i + 5) - 0.5) * 0.04, y + 0.03, s * (0.1 + rnd(i + 9) * 0.03)],
            ],
            0.024,
            { shade: 0.86 + rnd(i + s) * 0.2, seg: 6, flat: 0.4 },
          ),
        );
    }
    g.add(
      mesh(
        merge(L),
        new THREE.MeshStandardMaterial({
          color: plume,
          roughness: 0.85,
          vertexColors: true,
          side: THREE.DoubleSide,
        }),
        0.007,
      ),
    );
  }
  return g;
};
export const napoleonHat = () => bicorne(cloth("#1d1a20", [8, 6], 0.93, THREE.DoubleSide), gold(0.3), false);

export class Officer {
  root = new THREE.Group();
  bodyG = new THREE.Group();
  headG = new THREE.Group();
  headS = new THREE.Group();
  hands: Hand[] = [];
  hat = new THREE.Group();
  up: THREE.Object3D[] = [];
  fore: THREE.Object3D[] = [];
  th: THREE.Object3D[] = [];
  sh: THREE.Object3D[] = [];
  ft: THREE.Object3D[] = [];
  brows: THREE.Group[] = [];
  mous = new THREE.Group();
  skirt?: THREE.Object3D;
  seed: number;
  private ctx: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  private key = "";
  constructor(public u: Uniform) {
    const seed = (this.seed = u.seed ?? 1),
      k = (i: number) => rnd(seed * 31 + i),
      B = this.bodyG,
      fat = u.fat ?? 1;
    this.root.add(B);
    const skin = skinMat(),
      G = gold(0.27);
    G.emissive.set("#7a4a08");
    G.emissiveIntensity = 0.45;
    const DS = THREE.DoubleSide;
    const coat = cloth(u.coat, [9, 6], 0.82, DS),
      face = cloth(u.facing, [9, 3], 0.8, DS),
      waist = cloth(u.waist, [7, 6], 0.78, DS),
      br =
        u.boots === "tall" ? muddy(cloth(u.breech, [5, 5], 0.85), 0.3, 0.25) : cloth(u.breech, [5, 5], 0.85),
      linen = cloth("#fbf6ea", [8, 4], 0.85, DS),
      hair = hairMat(u.hair);
    const RX: [number, number][] = [
        [0, 0.222],
        [0.15, 0.226],
        [0.5, 0.272],
        [0.78, 0.312],
        [0.9, 0.285],
        [1, 0.125],
      ],
      RZ: [number, number][] = [
        [0, 0.195],
        [0.5, 0.222],
        [0.8, 0.212],
        [1, 0.115],
      ],
      belly = 0.02 + (fat - 0.95) * 0.5;
    const body = (a: number, v: number, off = 0): V3 => {
      const f = Math.pow(Math.max(0, Math.cos(a)), 2.4);
      return [
        Math.sin(a) * (keyed(RX, v) * (0.6 + 0.4 * fat) + off),
        Y0 + (Y1 - Y0) * v,
        Math.cos(a) *
          (keyed(RZ, v) * (0.6 + 0.4 * fat) + off + belly * f * Math.exp(-Math.pow((v - 0.26) / 0.26, 2))),
      ];
    };
    B.add(
      mesh(
        sheet(
          56,
          32,
          (q, v) => {
            const a = (q - 0.5) * 2 * PI,
              p = body(a, v),
              w = 0.006 * Math.sin(a * 7 + v * 9) * (1 - v);
            return [p[0] * (1 + w), p[1], p[2] * (1 + w)];
          },
          true,
        ),
        coat,
        0.02,
      ),
    );
    // breeches seat, waistcoat with two points, buttons, watch seal
    B.add(
      mesh(
        sheet(
          48,
          8,
          (q, v) => {
            const a = (q - 0.5) * 2 * PI,
              r = 0.222 * (0.6 + 0.4 * fat) - 0.03 * (1 - v);
            return [Math.sin(a) * r * 1.02, 0.66 + v * 0.13, Math.cos(a) * r * 0.9];
          },
          true,
        ),
        br,
        0.014,
      ),
    );
    const open = (v: number) => 0.6 - 0.36 * sstep(0.2, 0.86, v);
    B.add(
      mesh(
        sheet(26, 26, (q, v) => {
          const s = (q - 0.5) * 2,
            p = body(s * (open(v) + 0.1), -0.1 + v * 1.02, 0.011);
          p[1] -= (1 - v) ** 8 * 0.05 * (1 - Math.abs(Math.abs(s) - 0.4) * 1.6);
          return p;
        }),
        waist,
        0.008,
      ),
    );
    const bt: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 8; i++)
      bt.push(new THREE.SphereGeometry(0.0115, 10, 8).translate(...body(0, 0.02 + i * 0.092, 0.018)));
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++)
        bt.push(
          new THREE.SphereGeometry(0.0145, 10, 8)
            .scale(1, 1, 0.7)
            .translate(...body(s * (open(0.32 + i * 0.105) + 0.23 - i * 0.012), 0.32 + i * 0.105, 0.034)),
        );
    // lapels in the facing colour, piped
    for (const s of [-1, 1]) {
      const lp = (q: number, v: number): V3 => {
        const y = 0.26 + 0.68 * v,
          w = 0.12 + 0.27 * Math.sin(PI * (0.1 + 0.72 * v));
        return body(s * (open(y) + q * w), y, 0.026 + 0.01 * Math.sin(q * PI));
      };
      B.add(
        mesh(sheet(10, 22, lp), face, 0.009),
        mesh(
          tube(
            Array.from({ length: 18 }, (_, i) => lp(1, i / 17)),
            u.lace ? 0.011 : 0.006,
            40,
          ),
          u.lace ? G : linen,
          0.004,
        ),
        mesh(
          tube(
            Array.from({ length: 18 }, (_, i) => lp(0, i / 17)),
            u.lace ? 0.011 : 0.006,
            40,
          ),
          u.lace ? G : linen,
          0.004,
        ),
      );
      if (u.lace) {
        const lv: THREE.BufferGeometry[] = [];
        for (let i = 0; i < 8; i++)
          for (const d of [0.32, 0.66]) {
            const p = lp(d, 0.06 + i * 0.118);
            lv.push(
              new THREE.SphereGeometry(1, 8, 6)
                .scale(0.011, 0.026, 0.006)
                .rotateZ((d < 0.5 ? 0.7 : -0.7) * s)
                .translate(p[0], p[1], p[2] + 0.006),
            );
          }
        B.add(mesh(merge(lv), G));
      }
    }
    B.add(mesh(merge(bt), G, 0.004));
    // cutaway tails: closed at the back, swept away from the front, turnbacks showing the facing colour
    const tl = (q: number, d: number): V3 => {
      const ca = 0.62 + 1.45 * Math.pow(d, 0.62),
        a = PI + (q - 0.5) * 2 * (PI - ca),
        r = 0.232 * (0.6 + 0.4 * fat) + 0.075 * d + 0.012 * Math.sin(a * 6) * d;
      return [Math.sin(a) * r * 1.06, 0.83 - 0.52 * d, Math.cos(a) * r * 0.98];
    };
    const sk = new THREE.Group();
    this.skirt = sk;
    sk.add(
      mesh(
        sheet(
          72,
          18,
          (q, v) => tl(q, 1 - v),
          false,
          (q, v) => [q * 1.3, v * 0.5],
        ),
        coat,
        0.016,
      ),
    );
    for (const e of [0, 1])
      sk.add(
        mesh(
          sheet(6, 16, (q, v) => {
            const p = tl(Math.abs(e - q * 0.1 * (0.3 + 0.7 * (1 - v))), 1 - v);
            return [p[0] * 1.03, p[1], p[2] * 1.03 + 0.004];
          }),
          face,
          0.006,
        ),
        mesh(
          tube(
            Array.from({ length: 14 }, (_, i) => {
              const p = tl(e, i / 13);
              return [p[0] * 1.03, p[1], p[2] * 1.03 + 0.005] as V3;
            }),
            u.lace ? 0.01 : 0.006,
            30,
          ),
          u.lace ? G : linen,
          0.003,
        ),
      );
    sk.add(
      mesh(
        tube(
          Array.from({ length: 30 }, (_, i) => tl(i / 29, 1)),
          u.lace ? 0.01 : 0.007,
          60,
        ),
        u.lace ? G : coat,
        0.004,
      ),
    );
    B.add(sk);
    // stand collar, cravat
    B.add(
      mesh(
        sheet(48, 5, (q, v) => {
          const a = PI + (q - 0.5) * 2 * (PI - 0.42),
            r = 0.142 + 0.022 * v;
          return [Math.sin(a) * r, 1.435 + 0.105 * v, Math.cos(a) * r * 0.95];
        }),
        face,
        0.01,
      ),
      mesh(
        tube(
          Array.from({ length: 24 }, (_, i) => {
            const a = PI + (i / 23 - 0.5) * 2 * (PI - 0.42),
              r = 0.166;
            return [Math.sin(a) * r, 1.54, Math.cos(a) * r * 0.95] as V3;
          }),
          u.lace ? 0.01 : 0.006,
          50,
        ),
        u.lace || u.epaul ? G : face,
        0.004,
      ),
      mesh(
        new THREE.CylinderGeometry(0.118, 0.135, 0.13, 30).translate(0, 1.485, 0),
        u.apron ? cloth("#c23a34", [6, 2]) : linen,
        0.012,
      ),
    );
    for (const [x, y, r] of [
      [0, 1.435, 0],
      [-0.03, 1.4, 0.35],
      [0.03, 1.4, -0.35],
    ])
      B.add(
        mesh(
          new THREE.IcosahedronGeometry(0.038, 2)
            .scale(x ? 0.7 : 1, x ? 1.4 : 0.8, 0.5)
            .rotateZ(r)
            .translate(x, y, 0.158 + belly * 0.05),
          u.apron ? cloth("#c23a34", [2, 2]) : linen,
          0.006,
        ),
      );
    if (u.sash) {
      const sm = cloth(u.sash, [2, 14], 0.45, DS);
      const sf = (q: number, v: number): V3 => {
        const a = q * 2 * PI;
        return body(a, 0.5 + 0.4 * Math.sin(a) + (v - 0.5) * 0.115, 0.04);
      };
      B.add(
        mesh(
          sheet(90, 5, sf, true, (q, v) => [v, q * 5]),
          sm,
          0.008,
        ),
      );
    }
    if (u.star) {
      const s = new THREE.Shape();
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * 2 * PI,
          r = i % 2 ? 0.026 : 0.056;
        s[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
      }
      const p = body(0.8, 0.6, 0.05),
        o = mesh(
          new THREE.ExtrudeGeometry(s, {
            depth: 0.008,
            bevelEnabled: true,
            bevelSize: 0.003,
            bevelThickness: 0.003,
            bevelSegments: 1,
          }),
          new THREE.MeshStandardMaterial({ color: "#f0ece4", metalness: 0.7, roughness: 0.25 }),
          0.004,
        );
      o.position.set(...p);
      o.rotation.y = 0.75;
      o.add(mesh(new THREE.SphereGeometry(0.02, 14, 10).scale(1, 1, 0.5).translate(0, 0, 0.014), G, 0.003));
      B.add(o);
      const m = body(0.62, 0.74, 0.044);
      B.add(
        mesh(
          new THREE.BoxGeometry(0.03, 0.05, 0.008).rotateY(0.6).translate(...m),
          cloth("#c22c34", [1, 1]),
          0.004,
        ),
        mesh(
          new THREE.OctahedronGeometry(0.022, 0).scale(1, 1, 0.4).translate(m[0], m[1] - 0.04, m[2] + 0.004),
          G,
          0.003,
        ),
      );
    }
    if (u.apron) {
      const am = cloth(u.apron, [6, 8], 0.92, DS);
      B.add(
        mesh(
          sheet(26, 22, (q, v) => {
            const a = (q - 0.5) * 2 * (1.0 - 0.3 * v),
              y = 1.12 - 0.66 * (1 - v),
              p = body(
                a,
                Math.max(0, (y - Y0) / (Y1 - Y0)),
                0.045 + 0.03 * (1 - v) + 0.01 * Math.sin(a * 9) * (1 - v),
              );
            return [p[0], y, p[2]];
          }),
          am,
          0.01,
        ),
      );
    }
    for (const s of [-1, 1] as const) {
      const limb = (rs: [number, number][], L: number, m: THREE.Material, wr = 0.004) =>
        mesh(
          sheet(
            24,
            18,
            (q, w) => {
              const a = (q - 0.5) * 2 * PI,
                r = keyed(rs, w) + wr * Math.sin(w * 24 + Math.sin(a) * 2);
              return [Math.sin(a) * r, w * L, Math.cos(a) * r];
            },
            true,
          ),
          m,
          0.016,
        );
      const U = new THREE.Group(),
        F = new THREE.Group(),
        LF = 0.27;
      U.add(
        limb(
          [
            [0, 0.1],
            [0.4, 0.092],
            [1, 0.07],
          ],
          0.33,
          coat,
        ),
        mesh(new THREE.SphereGeometry(0.103, 22, 16), coat, 0.016),
      );
      F.add(
        limb(
          [
            [0, 0.071],
            [0.5, 0.066],
            [1, 0.062],
          ],
          LF,
          coat,
          0.003,
        ),
        mesh(new THREE.SphereGeometry(0.07, 16, 12), coat, 0.015),
      );
      F.add(
        mesh(
          sheet(
            28,
            4,
            (q, w) => {
              const a = q * 2 * PI,
                r = 0.079 + 0.004 * Math.sin(w * PI);
              return [Math.sin(a) * r, LF - 0.115 + w * 0.1, Math.cos(a) * r];
            },
            true,
          ),
          face,
          0.009,
        ),
        mesh(
          new THREE.TorusGeometry(0.08, u.lace ? 0.01 : 0.005, 8, 28)
            .rotateX(PI / 2)
            .translate(0, LF - 0.115, 0),
          u.lace ? G : linen,
          0.004,
        ),
        mesh(new THREE.CylinderGeometry(0.058, 0.055, 0.035, 24).translate(0, LF + 0.002, 0), linen, 0.007),
      );
      if (u.epaul) {
        const e = new THREE.Group();
        e.add(
          mesh(new THREE.SphereGeometry(1, 26, 14).scale(0.112, 0.026, 0.1).translate(0, 0.108, 0), G, 0.008),
          mesh(
            new THREE.TorusGeometry(0.095, 0.015, 8, 30)
              .scale(1.12, 1, 1)
              .rotateX(PI / 2)
              .translate(0, 0.102, 0),
            G,
            0.004,
          ),
        );
        const fr: THREE.BufferGeometry[] = [];
        for (let i = 0; i < 30; i++) {
          const a = (i / 30) * 2 * PI;
          if (Math.sin(a) * s < -0.55) continue;
          fr.push(
            new THREE.CapsuleGeometry(0.0085, 0.062, 3, 6)
              .rotateZ(-Math.sin(a) * 0.32)
              .rotateX(Math.cos(a) * 0.32)
              .translate(Math.sin(a) * 0.116, 0.062, Math.cos(a) * 0.105),
          );
        }
        e.add(mesh(merge(fr), G, 0.003));
        e.position.set(s * 0.292, 1.335, 0);
        e.rotation.z = -s * 0.22;
        B.add(e);
      }
      const H = new Hand(s, skin);
      H.g.position.y = LF + 0.018;
      H.g.scale.setScalar(1.08);
      F.add(H.g);
      this.up.push(U);
      this.fore.push(F);
      this.hands.push(H);
      B.add(U, F);
      const T = new THREE.Group(),
        S = new THREE.Group(),
        ft = new THREE.Group(),
        bl = u.boots === "tall" ? leather("#1c181a") : leather(u.boots === "work" ? "#5a3a22" : "#1c181a");
      if (u.boots === "tall") {
        bl.roughness = 0.42;
        bl.envMapIntensity = 1.4;
      }
      T.add(
        limb(
          [
            [0, 0.118],
            [0.6, 0.098],
            [1, 0.082],
          ],
          0.35,
          br,
        ),
      );
      S.add(mesh(new THREE.SphereGeometry(0.083, 16, 12), br, 0.015));
      if (u.boots === "tall")
        S.add(
          limb(
            [
              [0, 0.098],
              [0.1, 0.094],
              [0.45, 0.086],
              [0.85, 0.066],
              [1, 0.068],
            ],
            0.345,
            bl,
            0.0025,
          ).translateY(-0.02),
          mesh(
            new THREE.TorusGeometry(0.096, 0.01, 8, 30).rotateX(PI / 2 + 0.15).translate(0, -0.012, 0.004),
            leather("#8a5630"),
            0.005,
          ),
        );
      else if (u.boots === "stock")
        S.add(
          limb(
            [
              [0, 0.078],
              [0.35, 0.074],
              [1, 0.045],
            ],
            0.34,
            linen,
            0.001,
          ),
        );
      else
        S.add(
          limb(
            [
              [0, 0.088],
              [0.6, 0.086],
              [1, 0.078],
            ],
            0.32,
            br,
            0.006,
          ),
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
          x * (0.058 + 0.02 * Math.sin(f * PI * 0.8)),
          (y < 0
            ? y * 0.02
            : y *
              keyed(
                [
                  [0, 0.055],
                  [0.4, 0.08],
                  [0.8, 0.048],
                  [1, 0.036],
                ],
                f,
              )) + 0.024,
          z * 0.135 + 0.05,
        );
      }
      fg.computeVertexNormals();
      ft.add(
        mesh(fg, bl, 0.013),
        mesh(new THREE.BoxGeometry(0.13, 0.024, 0.27).translate(0, 0.012, 0.05), leather("#120e0e"), 0.007),
      );
      this.th.push(T);
      this.sh.push(S);
      this.ft.push(ft);
      this.root.add(T, S, ft);
    }
    // ---- head
    B.add(mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.14, 20).translate(0, 1.52, 0), skin, 0.012));
    const hp = this.headG;
    hp.position.y = 1.9;
    hp.add(this.headS);
    B.add(hp);
    const D = this.headS;
    D.add(
      mesh(
        new THREE.SphereGeometry(HR, 48, 34).scale(...HS),
        skinMat({ brim: u.hat === "bicorne" || u.hat === "tricorn" || u.hat === "felt" }),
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
    const L: THREE.BufferGeometry[] = [];
    if (u.style === "crop") {
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 28; i++) {
          const lon = (i / 28) * 2 * PI + (k(r * 40 + i) - 0.5) * 0.1,
            fr = Math.max(0, Math.cos(lon)),
            la = 1.35 - r * 0.28,
            end = fr > 0.35 ? 0.66 - 0.05 * k(i) : -0.12 - 0.14 * (1 - fr) - k(i + 9) * 0.08;
          if (r > 2 && fr > 0.35) continue;
          L.push(
            lock(
              [
                head(lon, la, 1.02),
                head(lon, (la + end) / 2 + 0.18, 1.07),
                head(lon + 0.05, (la + end) / 2 - 0.1, 1.08),
                head(lon + 0.06, end, 1.05),
              ],
              0.06,
              { shade: 0.75 + k(r * 50 + i) * 0.6, tip: 3 },
            ),
          );
        }
      L.push(
        lock(
          [head(-0.05, 1.0, 1.04), head(0.1, 0.74, 1.1), head(0.16, 0.56, 1.075), head(0.02, 0.47, 1.045)],
          0.04,
          { shade: 1.1, tip: 2.2 },
        ),
        lock(
          [head(-0.3, 1.0, 1.04), head(-0.12, 0.78, 1.09), head(-0.1, 0.62, 1.07), head(-0.2, 0.55, 1.045)],
          0.034,
          { shade: 0.9, tip: 2.2 },
        ),
      );
    } else if (u.style === "side")
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 22; i++) {
          const lon = PI * (0.34 + (1.32 * i) / 21) + (k(r * 40 + i) - 0.5) * 0.09,
            la = 0.72 - r * 0.24,
            end = la - 0.5 - k(r * 20 + i) * 0.14;
          L.push(
            lock([head(lon, la, 1.02), head(lon, la - 0.2, 1.085), head(lon + 0.05, end, 1.05)], 0.056, {
              shade: 0.75 + k(r * 60 + i) * 0.5,
              tip: 2,
            }),
          );
        }
    if (u.burns)
      for (const s of [-1, 1])
        for (let i = 0; i < 5; i++)
          L.push(
            lock(
              [
                head(s * (1.12 + i * 0.05), 0.18 - i * 0.09, 1.03),
                head(s * (1.04 + i * 0.03), 0.02 - i * 0.09, 1.075),
                head(s * (0.94 + i * 0.02), -0.12 - i * 0.08, 1.04),
              ],
              0.04,
              { shade: 0.8 + k(i + 80) * 0.4, tip: 2 },
            ),
          );
    const cap = new THREE.SphereGeometry(HR * 1.02, 36, 24, PI * 0.93, PI * 1.14, 0, PI * 0.68).scale(...HS);
    cap.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(new Float32Array(cap.attributes.position.count * 3).fill(0.6), 3),
    );
    if (L.length) D.add(mesh(merge(L), hair, 0.011));
    if (u.hat !== "none") D.add(mesh(cap, hair));
    for (const s of [-1, 1]) {
      const b = new THREE.Group(),
        bc = v3(head(s * 0.335, 0.335, 1.03));
      b.position.copy(bc);
      const rel = (p: V3): V3 => {
          const q = v3(p).sub(bc);
          return [q.x, q.y, q.z];
        },
        bl: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 4; i++)
        bl.push(
          lock(
            [
              rel(head(s * (0.13 + i * 0.075), 0.285 + i * 0.012, 1.012)),
              rel(head(s * (0.24 + i * 0.075), 0.335 + i * 0.014, 1.04)),
              rel(head(s * (0.38 + i * 0.07), 0.345 - i * 0.012, 1.025)),
            ],
            (0.03 - i * 0.003) * 1.15,
            { out: bc.clone().normalize(), shade: 0.8, root: 0.6 },
          ),
        );
      b.add(mesh(merge(bl), hair, 0.009));
      D.add(b);
      this.brows.push(b);
    }
    if (u.mous) {
      const m: THREE.BufferGeometry[] = [];
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++)
          m.push(
            lock(
              [
                head(s * i * 0.055, -0.13, 1.03),
                head(s * (0.05 + i * 0.07), -0.2, 1.1),
                head(s * (0.1 + i * 0.08), -0.25 + i * 0.022, 1.09),
              ],
              0.038,
              { out: new THREE.Vector3(0, 0, 1), shade: 0.75 + k(i + 70) * 0.5, tip: 2.4 },
            ),
          );
      this.mous.add(mesh(merge(m), hair, 0.01));
      D.add(this.mous);
    }
    const hat = this.hat;
    hat.position.set(0, 0.215, -0.01);
    D.add(hat);
    const felt = cloth(u.hat === "felt" ? "#6a5238" : "#1d1a20", [8, 6], 0.93, DS);
    if (u.hat === "bicorne") {
      hat.add(bicorne(felt, G, !!u.lace, u.plume));
      hat.rotation.set(-0.05, u.lace ? 0.1 * (k(3) > 0.5 ? 1 : -1) : 0, 0);
    }
    if (u.hat === "tricorn" || u.hat === "felt") {
      const tri = u.hat === "tricorn",
        rim = (q: number, v: number): V3 => {
          const a = q * 2 * PI,
            up = tri ? Math.pow(Math.abs(Math.sin(a * 1.5)), 1.1) : 0,
            w = tri ? 0.27 : 0.23,
            c = 0.385 + v * w * (1 - 0.72 * up);
          return [
            Math.sin(a) * c * 1.04,
            tri
              ? v * (0.23 * up - 0.02)
              : -0.05 * v * Math.max(0, Math.cos(a)) + 0.03 * Math.sin(a * 3 + seed) * v,
            Math.cos(a) * c,
          ];
        };
      hat.add(
        mesh(
          sheet(96, 8, (q, v) => rim(q, 1 - v), true),
          felt,
          0.012,
        ),
        mesh(
          tube(
            Array.from({ length: 96 }, (_, i) => rim(i / 96, 1)),
            tri ? 0.014 : 0.011,
            180,
            true,
          ),
          tri ? G : felt,
          0.008,
        ),
        mesh(
          sheet(
            48,
            16,
            (q, v) => {
              const a = q * 2 * PI,
                r = keyed(
                  [
                    [0, 0.392],
                    [0.55, 0.35],
                    [0.8, 0.26],
                    [1, 0.002],
                  ],
                  v,
                );
              return [
                Math.sin(a) * r * 1.04,
                keyed(
                  [
                    [0, 0],
                    [0.6, 0.21],
                    [0.85, 0.255],
                    [1, 0.26],
                  ],
                  v,
                ),
                Math.cos(a) * r,
              ];
            },
            true,
          ),
          felt,
          0.014,
        ),
      );
      if (!tri)
        hat.add(
          mesh(
            new THREE.CylinderGeometry(0.388, 0.402, 0.05, 48, 1, true)
              .scale(1.04, 1, 1)
              .translate(0, 0.03, 0),
            cloth("#c23a34", [8, 1]),
            0.006,
          ),
        );
    }
    this.root.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material;
      if (m && m.customProgramCacheKey().startsWith("skin")) o.userData.cannotReceiveAO = true;
    });
    if (u.scale) B.parent!.scale.setScalar(u.scale);
    this.setFace(FACE0);
    this.setPose({ l: [-0.33, 0.85, 0.1], r: [0.33, 0.85, 0.1] });
  }
  setFace(f: Face) {
    const q = Object.values(f)
      .map((x) => x.toFixed(2))
      .join();
    if (q === this.key) return;
    this.key = q;
    drawFace(this.ctx, 1024, f, this.u.iris ?? "#6a4420", this.u.style === "crop");
    this.tex.needsUpdate = true;
    this.mous.position.y = -0.012 + f.smile * 0.008;
    this.mous.scale.x = 1 + f.wide * 0.05 - f.round * 0.08;
  }
  setPose(p: PPose, t = 0) {
    (Person.prototype.setPose as (this: unknown, p: PPose, t: number) => void).call(this, p, t);
  }
}
