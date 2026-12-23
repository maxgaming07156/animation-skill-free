// hero: a 1580s Spanish merchant. All clothing is modelled: peascod doublet with buttons and braid, slashed sleeves,
// starched ruff, short cape, paned trunk hose, cuffed boots, plumed hat; jointed hands; sculpted hair, brows, moustache, goatee.
import * as THREE from "three";
import {
  type V3,
  v3,
  rnd,
  clamp,
  sstep,
  keyed,
  ink,
  mesh,
  skinMat,
  velvet,
  cloth,
  leather,
  gold,
  muddy,
  sheet,
  lock,
  merge,
  hairMat,
  Hand,
  GRIPS,
  type Grip,
} from "./parts";
import { drawFace, FACE0, type Face } from "./face";

const PI = Math.PI;
export type Pose = {
  l: V3;
  r: V3;
  gl?: Grip;
  gr?: Grip;
  rollL?: number;
  rollR?: number;
  lean?: number;
  sway?: number;
  turn?: number;
  yaw?: number;
  pitch?: number;
  roll?: number;
  bob?: number;
  squash?: number;
  brow?: number;
  browTilt?: number;
  browSkew?: number;
};
// ---- doublet surface: v 0 (waist) .. 1 (neck), a = angle from the front
const Y0 = 0.76,
  Y1 = 1.47;
const RX: [number, number][] = [
  [0, 0.225],
  [0.12, 0.222],
  [0.45, 0.285],
  [0.74, 0.318],
  [0.88, 0.292],
  [1, 0.13],
];
const RZ: [number, number][] = [
  [0, 0.195],
  [0.12, 0.2],
  [0.5, 0.232],
  [0.8, 0.222],
  [1, 0.12],
];
const body = (a: number, v: number, off = 0): V3 => {
  const front = Math.pow(Math.max(0, Math.cos(a)), 3);
  const belly = 0.075 * front * Math.exp(-Math.pow((v - 0.2) / 0.2, 2)),
    pull = 0.0045 * Math.sin(a * 9 + v * 13) * (1 - v) * (1 - front);
  const rx = keyed(RX, v) + off + pull,
    rz = keyed(RZ, v) + off + belly + pull;
  return [Math.sin(a) * rx, Y0 + (Y1 - Y0) * v, Math.cos(a) * rz];
};
// ---- head surface (lon 0 = front)
const HS: V3 = [1.05, 0.98, 1.0],
  HR = 0.42;
const head = (lon: number, lat: number, r = 1): V3 => [
  Math.sin(lon) * Math.cos(lat) * HR * r * HS[0],
  Math.sin(lat) * HR * r * HS[1],
  Math.cos(lon) * Math.cos(lat) * HR * r * HS[2],
];

const tube = (p: V3[], r: number, n = 40, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(v3), closed), n, r, 8, closed);
const place = (o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => {
  o.position.copy(a);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
};

export class Merchant {
  root = new THREE.Group();
  bodyG = new THREE.Group();
  headG = new THREE.Group();
  private headS = new THREE.Group();
  private brows: THREE.Group[] = [];
  private mous: THREE.Group[] = [];
  private goatee!: THREE.Object3D;
  private plume!: THREE.Object3D;
  private cape!: THREE.Object3D;
  private pouch!: THREE.Object3D;
  private up: THREE.Object3D[] = [];
  private fore: THREE.Object3D[] = [];
  hands: Hand[] = [];
  private ctx: CanvasRenderingContext2D;
  private ftex: THREE.CanvasTexture;
  private key = "";

  /** old: the broke, patched version (faded cloth, no plume, grey hair) */
  constructor(o: { old?: boolean } = {}) {
    const old = !!o.old;
    const red = old ? "#5a3a38" : "#6e1426",
      redHi = old ? "#6b4a44" : "#a8323c",
      dark = "#231a2a",
      linen = old ? "#c9bda2" : "#f3ecdc";
    const M = {
      vel: velvet(red, redHi, [5, 3]),
      velS: velvet(red, redHi, [2, 1.4]),
      silk: cloth(old ? "#8a7a5a" : "#e0a848", [3, 3], 0.5),
      dark: cloth(dark, [8, 5]),
      wool: cloth("#2c2536", [7, 5], 0.92, THREE.DoubleSide),
      linen: cloth(linen, [10, 2], 0.9, THREE.DoubleSide),
      boot: muddy(leather("#6b3f20"), 0.15),
      cuff: leather("#8a5630"),
      sole: muddy(cloth("#2a1a10"), 0.12),
      belt: leather("#4a2a16", [5, 0.6]),
      gold: old
        ? new THREE.MeshStandardMaterial({ color: "#6e5c3c", metalness: 0.4, roughness: 0.7 })
        : gold(),
      felt: cloth("#2b2230", [9, 5], 0.95, THREE.DoubleSide),
      hose: muddy(cloth("#d8c8a6", [4, 5]), 0.1, 0.8),
      skin: skinMat(),
      face: skinMat({ brim: true }),
      hair: hairMat(old ? "#9a948c" : "#4a2814"),
      gem: new THREE.MeshPhysicalMaterial({
        color: "#0c9a5a",
        roughness: 0.08,
        clearcoat: 1,
        envMapIntensity: 2.5,
      }),
      plume: new THREE.MeshStandardMaterial({
        color: "#f6efe0",
        roughness: 0.85,
        vertexColors: true,
        side: THREE.DoubleSide,
      }),
    };
    const B = this.bodyG;
    this.root.add(B);

    // ================= doublet
    B.add(
      mesh(
        sheet(72, 48, (u, v) => body((u - 0.5) * 2 * PI + PI * 0, v), true),
        M.vel,
        0.02,
      ),
    );
    // front opening: overlapped edge + 9 gold buttons with loops
    const front = Array.from({ length: 14 }, (_, i) => body(0.035, 0.03 + (0.93 * i) / 13, 0.004));
    B.add(mesh(tube(front, 0.0085), M.velS, 0.004));
    const loops: THREE.BufferGeometry[] = [],
      btn: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++) {
      const v = 0.08 + i * 0.098,
        p = body(-0.03, v, 0.012);
      btn.push(new THREE.SphereGeometry(0.0165, 14, 10).scale(1, 1, 0.75).translate(...p));
      loops.push(
        tube([body(0.12, v, 0.004), body(0.05, v + 0.008, 0.009), body(-0.03, v, 0.007)], 0.0045, 10),
      );
    }
    B.add(mesh(merge(btn), M.gold, 0.005), mesh(merge(loops), M.gold));
    // gold braid: two vertical curves each side + shoulder seam
    const braid: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1])
      for (const [a0, a1] of [
        [0.34, 0.62],
        [0.42, 0.72],
      ])
        braid.push(
          tube(
            Array.from({ length: 16 }, (_, i) => {
              const v = 0.05 + (0.86 * i) / 15;
              return body(
                s *
                  keyed(
                    [
                      [0, a0],
                      [0.75, a1],
                      [1, a1 * 0.8],
                    ],
                    v,
                  ),
                v,
                0.003,
              );
            }),
            0.0062,
            48,
          ),
        );
    B.add(mesh(merge(braid), M.gold, 0.003));
    // waist tabs (peplum), each lined with a gold edge
    const tabs: THREE.BufferGeometry[] = [],
      edge: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 12; i++) {
      const a0 = ((i + 0.04) / 12) * 2 * PI,
        a1 = ((i + 0.96) / 12) * 2 * PI;
      const f = (u: number, w: number, o = 0): V3 => {
        const a = a0 + (a1 - a0) * u,
          p = body(a, 0.03, 0.012 + w * 0.075 + o);
        return [p[0], p[1] - w * 0.105 * (1 - 0.18 * Math.pow(Math.abs(u - 0.5) * 2, 4)), p[2]];
      };
      const g = sheet(
        8,
        4,
        (u, w) => f(1 - u, w),
        false,
        (u, w) => [u * 0.4, w * 0.3],
      );
      tabs.push(g);
      edge.push(
        tube([f(0, 0), f(0, 0.6), f(0.03, 0.96), f(0.5, 1), f(0.97, 0.96), f(1, 0.6), f(1, 0)], 0.0052, 30),
      );
    }
    const tabM = M.velS.clone();
    tabM.side = THREE.DoubleSide;
    B.add(mesh(merge(tabs), tabM), mesh(merge(edge), M.gold, 0.004));
    // belt, buckle, pouch
    B.add(
      mesh(
        sheet(
          64,
          6,
          (u, w) => {
            const a = (u - 0.5) * 2 * PI,
              q = body(a, 0.035 + w * 0.075, 0.014 + 0.009 * Math.sin(w * PI));
            return q;
          },
          true,
        ),
        M.belt,
        0.007,
      ),
    );
    const bk = body(0, 0.072, 0.03),
      buckle = new THREE.Group();
    buckle.position.set(...bk);
    const ring = new THREE.Shape();
    ring.moveTo(-0.044, -0.036);
    ring.lineTo(0.044, -0.036);
    ring.lineTo(0.044, 0.036);
    ring.lineTo(-0.044, 0.036);
    const hole = new THREE.Path();
    hole.moveTo(-0.027, -0.02);
    hole.lineTo(-0.027, 0.02);
    hole.lineTo(0.027, 0.02);
    hole.lineTo(0.027, -0.02);
    ring.holes.push(hole);
    buckle.add(
      mesh(
        new THREE.ExtrudeGeometry(ring, {
          depth: 0.008,
          bevelEnabled: true,
          bevelSize: 0.004,
          bevelThickness: 0.004,
          bevelSegments: 2,
        }),
        M.gold,
        0.004,
      ),
      mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.07, 8).rotateZ(PI / 2).translate(0, 0, 0.014), M.gold),
    );
    buckle.rotation.x = -0.1;
    B.add(buckle);
    const po = new THREE.Group();
    po.position.set(...body(0.95, 0.04, 0.055));
    po.rotation.y = 0.95;
    po.add(
      mesh(
        new THREE.SphereGeometry(1, 24, 18).scale(0.07, 0.078, 0.042).translate(0, -0.085, 0),
        M.cuff,
        0.009,
      ),
      mesh(
        new THREE.SphereGeometry(1, 28, 14, 0, PI * 2, 0, PI * 0.52)
          .scale(0.077, 0.084, 0.05)
          .translate(0, -0.083, 0),
        M.belt,
        0.007,
      ),
      mesh(new THREE.SphereGeometry(0.012, 12, 8).translate(0, -0.088, 0.056), M.gold, 0.004),
      mesh(new THREE.TorusGeometry(0.018, 0.005, 8, 18).translate(-0.035, -0.005, 0.01), M.gold),
      mesh(new THREE.TorusGeometry(0.018, 0.005, 8, 18).translate(0.035, -0.005, 0.01), M.gold),
    );
    B.add(po);
    this.pouch = po;

    // ================= gold chain + emerald cross
    const links: THREE.BufferGeometry[] = [];
    const N = 34;
    const cp = (t: number) => {
      const s = t * 2 - 1;
      return body(s * 0.95, 0.9 - 0.4 * (1 - Math.pow(Math.abs(s), 2.2)), 0.017);
    };
    for (let i = 0; i <= N; i++) {
      const p = v3(cp(i / N)),
        q = v3(cp(Math.min(1, i / N + 0.01)))
          .sub(v3(cp(Math.max(0, i / N - 0.01))))
          .normalize();
      const g = new THREE.TorusGeometry(0.0145, 0.0052, 7, 14).scale(1.35, 1, 1);
      const nrm = new THREE.Vector3(p.x, 0, p.z).normalize(),
        up = new THREE.Vector3().crossVectors(nrm, q);
      const m = new THREE.Matrix4().makeBasis(q, up, nrm);
      if (i % 2) m.multiply(new THREE.Matrix4().makeRotationX(1.1));
      m.setPosition(p);
      links.push(g.applyMatrix4(m));
    }
    B.add(mesh(merge(links), M.gold, 0.0035));
    const cr = new THREE.Group();
    cr.position.set(...body(0, 0.43, 0.026));
    cr.rotation.x = 0.1;
    cr.add(
      mesh(
        merge([
          new THREE.BoxGeometry(0.024, 0.095, 0.014),
          new THREE.BoxGeometry(0.07, 0.024, 0.014).translate(0, 0.014, 0),
          ...(
            [
              [0, 0.052],
              [0, -0.052],
              [0.04, 0.014],
              [-0.04, 0.014],
            ] as const
          ).map(([x, y]) => new THREE.SphereGeometry(0.0145, 10, 8).translate(x, y, 0)),
        ]),
        M.gold,
        0.005,
      ),
      mesh(new THREE.OctahedronGeometry(0.015, 0).scale(1, 1.2, 0.7).translate(0, 0.014, 0.011), M.gem),
    );
    B.add(cr);

    // ================= ruff: two decks of starched figure-eight pleats with a lace edge
    const ruffG = new THREE.Group();
    ruffG.position.y = 1.475;
    ruffG.rotation.x = 0.1;
    const PL = 56;
    const deck =
      (r0: number, r1: number, y: number, amp: number, ph: number) =>
      (u: number, w: number): V3 => {
        const a = u * 2 * PI,
          k = (a * PL) / 2 + ph,
          r = r0 + (r1 - r0) * w + 0.008 * Math.cos(k * 2) * w;
        const b = a - Math.sin(k * 2) * 0.026 * w;
        return [
          Math.sin(b) * r,
          y + Math.sin(k) * amp * (0.35 + 0.65 * w) - 0.035 * w * w,
          Math.cos(b) * r * 0.95,
        ];
      };
    for (const [r0, r1, y, amp, ph] of [
      [0.12, 0.485, 0.018, 0.03, 0],
      [0.12, 0.455, -0.036, 0.028, 1.6],
    ] as const) {
      const f = deck(r0, r1, y, amp, ph);
      ruffG.add(mesh(sheet(PL * 12, 10, f, true), M.linen));
      const e = Array.from({ length: PL * 8 }, (_, i) => f(i / (PL * 8), 1));
      const lace = mesh(tube(e, 0.0058, PL * 12, true), M.linen, 0.0058);
      ruffG.add(lace);
    }
    ruffG.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m === M.linen) o.receiveShadow = true;
    });
    B.add(ruffG);

    // ================= cape: wool, gold silk lining, folds deepen to the hem
    const capeF =
      (o: number) =>
      (u: number, w: number): V3 => {
        const a = PI * (0.62 + 0.78 * u),
          d = 1 - w,
          fold = Math.sin(u * 26 + 1) * 0.026 * d + Math.sin(u * 11) * 0.02 * d;
        const p = body(a, 0.93, 0.034 + Math.pow(d, 0.45) * 0.15 + fold + o);
        return [p[0] * (1 + d * 0.1), p[1] - d * 0.64 + 0.015 * Math.sin(u * 9) * d, p[2] - d * 0.07];
      };
    const capeG = new THREE.Group(),
      lining = M.silk.clone();
    lining.side = THREE.BackSide;
    const woolF = M.wool.clone();
    woolF.side = THREE.FrontSide;
    capeG.add(mesh(sheet(80, 24, capeF(0)), woolF), mesh(sheet(80, 24, capeF(-0.008)), lining));
    const hem = [
      ...Array.from({ length: 12 }, (_, i) => capeF(0)(0, 1 - i / 11)),
      ...Array.from({ length: 60 }, (_, i) => capeF(0)((i + 1) / 60, 0)),
      ...Array.from({ length: 11 }, (_, i) => capeF(0)(1, (i + 1) / 11)),
    ];
    const hem2 = Array.from({ length: 60 }, (_, i) => capeF(0.003)(i / 59, 0.075));
    capeG.add(mesh(tube(hem, 0.0095, 260), M.gold, 0.0065), mesh(tube(hem2, 0.0055, 160), M.gold));
    B.add(capeG);
    this.cape = capeG;

    // ================= trunk hose (paned), stockings, boots
    for (const s of [-1, 1]) {
      const L = new THREE.Group();
      L.position.set(s * 0.125, 0, 0);
      this.root.add(L);
      const puff =
        (off: number) =>
        (u: number, w: number): V3 => {
          const a = (u - 0.5) * 2 * PI,
            pr = Math.pow(Math.sin(PI * (0.1 + 0.86 * w)), 0.62),
            r = (0.158 + off) * pr + 0.016 * Math.pow(Math.abs(Math.cos(a * 5)), 0.7) * pr;
          return [Math.sin(a) * r * 0.98 + s * 0.012, 0.485 + 0.29 * w, Math.cos(a) * r];
        };
      L.add(mesh(sheet(60, 18, puff(-0.008), true), M.silk, 0.02));
      const panes: THREE.BufferGeometry[] = [],
        pe: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 10; k++) {
        const u0 = (k + 0.14) / 10,
          u1 = (k + 0.86) / 10;
        panes.push(
          sheet(
            6,
            18,
            (u, w) => puff(0.006)(u0 + (u1 - u0) * u, w),
            false,
            (u, w) => [u * 0.3 + k * 0.17, w * 0.8],
          ),
        );
        for (const e of [u0, u1])
          pe.push(
            tube(
              Array.from({ length: 12 }, (_, i) => puff(0.007)(e, i / 11)),
              0.0042,
              20,
            ),
          );
      }
      L.add(mesh(merge(panes), M.velS), mesh(merge(pe), M.gold));
      L.add(
        mesh(
          sheet(
            24,
            10,
            (u, w) => {
              const a = (u - 0.5) * 2 * PI,
                r = 0.064 + 0.006 * w;
              return [Math.sin(a) * r, 0.33 + 0.18 * w, Math.cos(a) * r];
            },
            true,
          ),
          M.hose,
          0.014,
        ),
      );
      L.add(
        mesh(
          new THREE.TorusGeometry(0.071, 0.011, 8, 28)
            .scale(1, 1, 1.5)
            .rotateX(PI / 2)
            .translate(0, 0.455, 0),
          M.velS,
          0.006,
        ),
      );
      for (const q of [-1, 1])
        L.add(
          mesh(
            new THREE.SphereGeometry(1, 14, 10)
              .scale(0.034, 0.021, 0.013)
              .rotateZ(q * 0.35)
              .translate(s * 0.045 + q * 0.03, 0.458, 0.074),
            M.velS,
            0.006,
          ),
        );
      L.add(mesh(new THREE.SphereGeometry(0.013, 10, 8).translate(s * 0.045, 0.455, 0.084), M.gold, 0.004));
      const bt = new THREE.Group();
      bt.rotation.y = s * 0.3;
      L.add(bt);
      // boot shaft with slouch wrinkles, turned-down cuff, sculpted foot, sole, heel, strap
      bt.add(
        mesh(
          sheet(
            36,
            30,
            (u, w) => {
              const a = (u - 0.5) * 2 * PI,
                r =
                  keyed(
                    [
                      [0, 0.07],
                      [0.25, 0.064],
                      [1, 0.092],
                    ],
                    w,
                  ) +
                  0.0055 * Math.sin(w * 30 + Math.cos(a) * 1.6) * (1 - w * 0.6);
              return [Math.sin(a) * r, 0.085 + 0.285 * w, Math.cos(a) * r - 0.006];
            },
            true,
          ),
          M.boot,
          0.014,
        ),
      );
      bt.add(
        mesh(
          sheet(
            36,
            8,
            (u, w) => {
              const a = (u - 0.5) * 2 * PI,
                t = w * PI * 0.75,
                r = 0.094 + 0.034 * Math.sin(t) + 0.004 * Math.sin(a * 5) + 0.012;
              return [
                Math.sin(a) * r,
                0.3 + 0.085 * (1 - Math.cos(t)) * 0.62 + 0.006 * Math.sin(a * 3),
                Math.cos(a) * r - 0.006,
              ];
            },
            true,
          ),
          M.cuff,
          0.012,
        ),
      );
      const foot = new THREE.SphereGeometry(1, 32, 20),
        fp = foot.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < fp.count; i++) {
        let x = fp.getX(i),
          y = fp.getY(i);
        const z = fp.getZ(i),
          f = z * 0.5 + 0.5;
        x *= 0.068 + 0.022 * Math.sin(f * PI * 0.8);
        y =
          y < 0
            ? y * 0.03
            : y *
              keyed(
                [
                  [0, 0.05],
                  [0.4, 0.085],
                  [0.75, 0.056],
                  [1, 0.045],
                ],
                f,
              );
        fp.setXYZ(i, x, y + 0.05, z * 0.148 + 0.058);
      }
      foot.computeVertexNormals();
      bt.add(mesh(foot, M.boot, 0.013));
      const sh = new THREE.Shape();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * 2 * PI,
          x = Math.sin(a) * (0.078 + 0.017 * Math.cos(a)),
          y = Math.cos(a) * 0.158 + 0.058;
        if (i) sh.lineTo(x, y);
        else sh.moveTo(x, y);
      }
      bt.add(
        mesh(
          new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false })
            .rotateX(PI / 2)
            .scale(1, 1, 1)
            .translate(0, 0.038, 0),
          M.sole,
          0.008,
        ),
        mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.034, 20).translate(0, 0.017, -0.045), M.sole, 0.008),
      );
      bt.add(
        mesh(
          new THREE.TorusGeometry(0.077, 0.0095, 8, 32)
            .scale(1, 1.02, 1.5)
            .rotateX(PI / 2 - 0.35)
            .translate(0, 0.105, 0.01),
          M.belt,
          0.005,
        ),
        mesh(
          new THREE.TorusGeometry(0.017, 0.005, 8, 4)
            .rotateZ(PI / 4)
            .rotateY(s * 0.9)
            .translate(s * 0.066, 0.092, 0.047),
          M.gold,
          0.004,
        ),
      );
    }

    // ================= arms: puffed + slashed upper sleeve, fitted forearm with buttons, linen cuff frill
    for (const s of [-1, 1] as const) {
      const U = new THREE.Group(),
        F = new THREE.Group();
      const LU = 0.33,
        LF = 0.27;
      const pf =
        (off: number) =>
        (u: number, w: number): V3 => {
          const a = (u - 0.5) * 2 * PI,
            r =
              keyed(
                [
                  [0, 0.08],
                  [0.3, 0.112],
                  [0.72, 0.092],
                  [1, 0.062],
                ],
                w,
              ) +
              off +
              0.006 * Math.cos(a * 8) +
              0.004 * Math.sin(w * 22 + a * 2);
          return [Math.sin(a) * r, w * LU - 0.03, Math.cos(a) * r];
        };
      U.add(mesh(sheet(48, 24, pf(-0.006), true), M.silk, 0.02));
      const st: THREE.BufferGeometry[] = [],
        se: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 8; k++) {
        const c = (k + 0.5) / 8,
          wd = (w: number) => 0.056 - 0.024 * Math.sin(w * PI);
        st.push(
          sheet(
            6,
            24,
            (u, w) => pf(0.005)(c + (u - 0.5) * 2 * wd(w), w),
            false,
            (u, w) => [u * 0.3 + k * 0.2, w * 0.9],
          ),
        );
        for (const q of [-1, 1])
          se.push(
            tube(
              Array.from({ length: 14 }, (_, i) => pf(0.006)(c + q * wd(i / 13), i / 13)),
              0.0036,
              24,
            ),
          );
      }
      U.add(mesh(merge(st), M.velS), mesh(merge(se), M.gold));
      // shoulder wing: a roll of tabs
      const wing: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * 2 * PI;
        wing.push(
          new THREE.SphereGeometry(1, 12, 10)
            .scale(0.036, 0.04, 0.024)
            .rotateX(-0.5)
            .translate(0, 0, 0.098)
            .rotateY(a),
        );
      }
      U.add(mesh(merge(wing), M.vel, 0.01));
      F.add(
        mesh(
          sheet(
            32,
            20,
            (u, w) => {
              const a = (u - 0.5) * 2 * PI,
                r =
                  keyed(
                    [
                      [0, 0.066],
                      [0.3, 0.07],
                      [1, 0.049],
                    ],
                    w,
                  ) +
                  0.003 * Math.sin(w * 26 + Math.sin(a) * 2) * (1 - w);
              return [Math.sin(a) * r, w * LF - 0.01, Math.cos(a) * r];
            },
            true,
            (u, w) => [u * 0.7, w * 0.6],
          ),
          M.velS,
          0.016,
        ),
      );
      const fb: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 5; k++)
        fb.push(
          new THREE.SphereGeometry(0.0095, 10, 8).translate(0, 0.075 + k * 0.034, -(0.066 - k * 0.0028)),
        );
      F.add(mesh(merge(fb), M.gold, 0.003));
      F.add(
        mesh(
          sheet(
            32,
            4,
            (u, w) => {
              const a = (u - 0.5) * 2 * PI,
                r = 0.054 + 0.004 * Math.sin(w * PI);
              return [Math.sin(a) * r, LF - 0.045 + w * 0.02, Math.cos(a) * r];
            },
            true,
          ),
          M.gold,
          0.004,
        ),
      );
      const fr = (u: number, w: number): V3 => {
        const a = u * 2 * PI,
          r = 0.046 + w * 0.052 + 0.007 * Math.cos(a * 13) * w;
        return [Math.sin(a) * r, LF - 0.022 + 0.022 * w + 0.012 * Math.sin(a * 13) * w, Math.cos(a) * r];
      };
      F.add(
        mesh(sheet(156, 5, fr, true), M.linen),
        mesh(
          tube(
            Array.from({ length: 104 }, (_, i) => fr(i / 104, 1)),
            0.0045,
            156,
            true,
          ),
          M.linen,
          0.0055,
        ),
      );
      F.add(mesh(new THREE.SphereGeometry(0.068, 20, 14), M.velS, 0.014));
      const H = new Hand(s, M.skin);
      H.g.position.y = LF + 0.018;
      H.g.scale.setScalar(1.08);
      F.add(H.g);
      this.up.push(U);
      this.fore.push(F);
      this.hands.push(H);
      B.add(U, F);
    }

    // ================= head
    const hp = this.headG;
    hp.position.y = 1.9;
    hp.add(this.headS);
    B.add(hp);
    const HD = this.headS;
    const skull = mesh(new THREE.SphereGeometry(HR, 56, 40).scale(...HS), M.face, 0.026);
    skull.receiveShadow = false;
    HD.add(skull);
    for (const s of [-1, 1]) {
      const e = new THREE.Group();
      e.position.set(...head(s * 1.5, -0.06, 1.0));
      e.rotation.y = s * 0.25;
      e.add(mesh(new THREE.SphereGeometry(1, 24, 16).scale(0.046, 0.088, 0.058), M.skin, 0.018));
      e.add(
        mesh(
          new THREE.TorusGeometry(0.036, 0.006, 8, 20, PI * 1.35)
            .rotateZ(-0.4)
            .scale(1, 1.4, 1)
            .rotateY(s * 0.75)
            .translate(s * 0.026, 0.006, 0.04),
          new THREE.MeshBasicMaterial({ color: "#b8805c" }),
        ),
      );
      e.add(
        mesh(new THREE.TorusGeometry(0.017, 0.0045, 8, 18).translate(s * 0.012, -0.098, 0.01), M.gold, 0.003),
      );
      HD.add(e);
    }
    const cvs = document.createElement("canvas");
    cvs.width = cvs.height = 1024;
    this.ctx = cvs.getContext("2d")!;
    this.ftex = new THREE.CanvasTexture(cvs);
    this.ftex.colorSpace = THREE.SRGBColorSpace;
    this.ftex.anisotropy = 16;
    const fm = new THREE.MeshBasicMaterial({
      map: this.ftex,
      transparent: true,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    fm.userData.noTint = true;
    const decal = new THREE.Mesh(
      new THREE.SphereGeometry(HR * 1.008, 48, 32, PI * 0.16, PI * 0.68, PI * 0.22, PI * 0.56).scale(...HS),
      fm,
    );
    decal.renderOrder = 2;
    HD.add(decal);
    // hair: combed-back locks under the hat, sideburns, curls at the nape
    const locks: THREE.BufferGeometry[] = [];
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 17; i++) {
        const k = row * 40 + i,
          lon = PI * (0.455 + (1.09 * i) / 16) + (rnd(k) - 0.5) * 0.09,
          la = 0.52 - row * 0.3,
          end = la - 0.62 - rnd(k + 5) * 0.14 + (row === 2 ? 0.06 : 0),
          sw = (rnd(k + 9) - 0.5) * 0.22;
        locks.push(
          lock(
            [
              head(lon, la, 1.0),
              head(lon + sw * 0.4, la - 0.2, 1.075),
              head(lon + sw, (la + end) / 2 - 0.08, 1.085),
              head(lon + sw * 1.5, end, 1.05 + (row === 2 ? 0.1 : 0.035)),
            ],
            0.052 + rnd(k + 3) * 0.016,
            { shade: 0.72 + rnd(k + 1) * 0.55, tip: 2 },
          ),
        );
      }
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        locks.push(
          lock(
            [
              head(s * (1.17 + i * 0.05), 0.34 - i * 0.02, 1.0),
              head(s * (1.12 + i * 0.055), 0.12, 1.045),
              head(s * (1.1 + i * 0.05), -0.12 - i * 0.03 + rnd(i) * 0.05, 1.03),
            ],
            0.03,
            { shade: 0.8 + rnd(i + 20) * 0.45 },
          ),
        );
    const cap = new THREE.SphereGeometry(HR * 1.02, 40, 28, PI * 0.93, PI * 1.14, 0, PI * 0.7).scale(...HS);
    cap.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(new Float32Array(cap.attributes.position.count * 3).fill(0.55), 3),
    );
    HD.add(mesh(merge(locks), M.hair, 0.011), mesh(cap, M.hair));
    // brows, moustache, goatee
    for (const s of [-1, 1]) {
      const b = new THREE.Group(),
        bc = v3(head(s * 0.335, 0.335, 1.03));
      b.position.copy(bc);
      const rel = (p: V3): V3 => {
        const q = v3(p).sub(bc);
        return [q.x, q.y, q.z];
      };
      const outD = bc.clone().normalize();
      const bl: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 4; i++)
        bl.push(
          lock(
            [
              rel(head(s * (0.13 + i * 0.075), 0.285 + i * 0.012, 1.012)),
              rel(head(s * (0.24 + i * 0.075), 0.335 + i * 0.014, 1.04)),
              rel(head(s * (0.38 + i * 0.07), 0.345 - i * 0.012, 1.025)),
            ],
            0.029 - i * 0.003,
            { out: outD, shade: 0.75 + rnd(i + 60) * 0.4, root: 0.6 },
          ),
        );
      b.add(mesh(merge(bl), M.hair, 0.009));
      HD.add(b);
      this.brows.push(b);
      const mg = new THREE.Group(),
        mc = v3(head(0, -0.155, 1.03));
      mg.position.copy(mc);
      mg.position.y -= 0.052;
      mg.position.z -= 0.012;
      const rm = (p: V3): V3 => {
        const q = v3(p).sub(mc);
        return [q.x, q.y, q.z];
      };
      const ml: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 5; i++) {
        const d = i * 0.02;
        ml.push(
          lock(
            [
              rm(head(-s * 0.02, -0.125 - d * 0.9, 1.02)),
              rm(head(s * 0.15, -0.15 - d * 1.2, 1.075)),
              rm(head(s * 0.31, -0.205 - d * 0.6, 1.075)),
              rm(head(s * (0.46 - i * 0.02), -0.17 + d, 1.085)),
              rm(head(s * (0.525 - i * 0.045), -0.055 - d * 0.9, 1.1)),
            ],
            0.03 - i * 0.002,
            { out: new THREE.Vector3(0, 0, 1), shade: 0.72 + rnd(i + 80) * 0.5, tip: 1.7, seg: 18 },
          ),
        );
      }
      mg.add(mesh(merge(ml), M.hair, 0.009));
      HD.add(mg);
      this.mous.push(mg);
    }
    const gl: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 11; i++) {
      const t = (i - 5) / 5,
        k = i % 2;
      gl.push(
        lock(
          [
            [t * 0.075, -0.238 - Math.abs(t) * 0.03, 0.352 + k * 0.008 - Math.abs(t) * 0.012],
            [t * 0.112, -0.335, 0.352 + k * 0.018 - Math.abs(t) * 0.02],
            [t * 0.045, -0.45, 0.372 + k * 0.012],
            [t * 0.008, -0.535 + Math.abs(t) * 0.06, 0.385],
          ],
          0.029,
          { out: new THREE.Vector3(t * 0.5, 0, 1), shade: 0.7 + rnd(i + 100) * 0.5, tip: 2 },
        ),
      );
    }
    const gt = new THREE.Group();
    gt.add(mesh(merge(gl), M.hair, 0.009));
    HD.add(gt);
    this.goatee = gt;

    // ================= hat: blocked felt crown, wavy brim turned up on one side, jewelled band, ostrich plume
    const hat = new THREE.Group();
    hat.position.set(0, 0.235, -0.015);
    hat.rotation.set(-0.1, 0, -0.07);
    HD.add(hat);
    hat.add(
      mesh(
        sheet(
          64,
          60,
          (u, w) => {
            const a = (u - 0.5) * 2 * PI,
              r =
                keyed(
                  [
                    [0, 0.375],
                    [0.5, 0.33],
                    [0.62, 0.315],
                    [0.7, 0.285],
                    [0.8, 0.22],
                    [1, 0.001],
                  ],
                  w,
                ) *
                (1 + 0.02 * Math.sin(a * 2 + 1) * w),
              y = keyed(
                [
                  [0, 0],
                  [0.55, 0.235],
                  [0.7, 0.297],
                  [0.84, 0.3],
                  [1, 0.265],
                ],
                w,
              );
            return [
              Math.sin(a) * r * 1.03,
              y + 0.012 * Math.sin(a * 3 + w * 4) * w * (1 - w) * 3,
              Math.cos(a) * r,
            ];
          },
          true,
        ),
        M.felt,
        0.02,
      ),
    );
    const brim =
      (o: number) =>
      (u: number, w: number): V3 => {
        const a = (u - 0.5) * 2 * PI,
          r = 0.36 + 0.235 * w,
          sideUp = Math.exp(-Math.pow((a - 1.45) / 0.62, 2));
        return [
          Math.sin(a) * r * (1.03 - sideUp * w * 0.22),
          0.004 +
            o +
            (0.012 * Math.sin(a * 3) + 0.012 * Math.sin(a * 5 + 1)) * w +
            sideUp * 0.185 * w * w -
            0.03 * w * Math.max(0, Math.cos(a)),
          Math.cos(a) * r,
        ];
      };
    const bf = M.felt.clone();
    bf.side = THREE.DoubleSide;
    hat.add(
      mesh(
        sheet(80, 10, (u, w) => brim(0)(u, 1 - w), true),
        bf,
      ),
      mesh(
        tube(
          Array.from({ length: 90 }, (_, i) => brim(0)(i / 90, 1)),
          0.0135,
          200,
          true,
        ),
        M.felt,
        0.016,
      ),
      mesh(
        tube(
          Array.from({ length: 90 }, (_, i) => brim(0.011)(i / 90, 0.9)),
          0.006,
          200,
          true,
        ),
        M.gold,
      ),
    );
    hat.add(
      mesh(
        sheet(
          56,
          6,
          (u, w) => {
            const a = (u - 0.5) * 2 * PI,
              r = 0.378 - w * 0.012 + 0.008 * Math.sin(w * PI);
            return [Math.sin(a) * r * 1.03, 0.014 + w * 0.066, Math.cos(a) * r];
          },
          true,
          (u, w) => [u * 3, w * 0.25],
        ),
        M.vel,
        0.008,
      ),
    );
    const beads: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * 2 * PI;
      beads.push(
        new THREE.SphereGeometry(0.0105, 8, 6).translate(Math.sin(a) * 0.396, 0.046, Math.cos(a) * 0.384),
      );
    }
    hat.add(mesh(merge(beads), M.gold, 0.003));
    const jw = new THREE.Group();
    jw.position.set(Math.sin(0.75) * 0.4, 0.055, Math.cos(0.75) * 0.39);
    jw.rotation.y = 0.75;
    jw.add(
      mesh(new THREE.CylinderGeometry(0.042, 0.047, 0.016, 24).rotateX(PI / 2), M.gold, 0.006),
      mesh(new THREE.TorusGeometry(0.033, 0.006, 8, 24).translate(0, 0, 0.01), M.gold),
      mesh(new THREE.SphereGeometry(0.025, 18, 12).scale(1, 1, 0.6).translate(0, 0, 0.009), M.gem),
    );
    hat.add(jw);
    const plume = (base: V3[], n: number, len: number, seed: number) => {
      const c = new THREE.CatmullRomCurve3(base.map(v3)),
        gs: THREE.BufferGeometry[] = [lock(base, 0.01, { shade: 0.8, seg: 24, flat: 1 })];
      for (let i = 0; i < n; i++)
        for (const q of [-1, 1]) {
          const t = 0.04 + (0.95 * i) / n,
            p = c.getPoint(t),
            T = c.getTangent(t),
            side = new THREE.Vector3()
              .crossVectors(T, new THREE.Vector3(0.4, 0.3, 1))
              .normalize()
              .multiplyScalar(q),
            L = len * Math.pow(Math.sin(PI * (0.14 + 0.8 * t)), 0.7) * (0.82 + rnd(seed + i * 3 + q) * 0.36),
            z = (rnd(seed + i * 7 + q) - 0.5) * 0.05;
          const e1 = p
              .clone()
              .addScaledVector(side, L * 0.55)
              .addScaledVector(T, L * 0.35),
            e2 = p
              .clone()
              .addScaledVector(side, L * 0.95)
              .addScaledVector(T, L * 0.45)
              .add(new THREE.Vector3(0, -L * 0.28, z));
          gs.push(
            lock(
              [
                [p.x, p.y, p.z],
                [e1.x, e1.y, e1.z + z * 0.5],
                [e2.x, e2.y, e2.z],
              ],
              0.0125,
              {
                flat: 0.4,
                out: new THREE.Vector3(0.2, 0.2, 1),
                seg: 7,
                shade: 0.8 + rnd(seed + i + q * 5) * 0.2,
                tip: 1.6,
              },
            ),
          );
        }
      return merge(gs);
    };
    const pl = new THREE.Group();
    pl.position.set(0.29, 0.06, 0.27);
    pl.add(
      mesh(
        plume(
          [
            [0, 0, 0],
            [0.08, 0.17, -0.06],
            [0.1, 0.33, -0.22],
            [0.02, 0.43, -0.43],
            [-0.08, 0.38, -0.64],
          ],
          46,
          0.135,
          3,
        ),
        M.plume,
        0.0042,
      ),
    );
    const redP = M.plume.clone();
    redP.color.set("#c22c3a");
    pl.add(
      mesh(
        plume(
          [
            [0.01, 0, -0.02],
            [0.13, 0.11, -0.08],
            [0.21, 0.19, -0.22],
            [0.24, 0.19, -0.42],
          ],
          30,
          0.1,
          90,
        ),
        redP,
        0.0042,
      ),
    );
    hat.add(pl);
    this.plume = pl;
    pl.visible = !old;
    if (old) {
      // sewn-on patches with visible stitches
      const pm = [cloth("#8a7348", [2, 2]), cloth("#4f5a4a", [2, 2]), cloth("#7a4a34", [2, 2])],
        th = new THREE.MeshStandardMaterial({ color: "#d8c8a0", roughness: 0.9 });
      (
        [
          [0.45, 0.62, 0.13],
          [-0.55, 0.42, 0.15],
          [-0.35, 0.78, 0.1],
          [0.75, 0.3, 0.12],
        ] as const
      ).forEach(([a, v, w], i) => {
        const f = (u: number, k: number): V3 => body(a + (u - 0.5) * w * 3, v + (k - 0.5) * w * 1.3, 0.008);
        B.add(mesh(sheet(6, 6, f), pm[i % 3], 0.004));
        const st: THREE.BufferGeometry[] = [];
        for (let q = 0; q < 5; q++)
          for (const e of [0.04, 0.96]) {
            const t = (q + 0.5) / 5;
            st.push(
              tube(
                [
                  body(a + (t - 0.5) * w * 3, v + (e - 0.5 - 0.09) * w * 1.3, 0.012),
                  body(a + (t - 0.5) * w * 3, v + (e - 0.5 + 0.09) * w * 1.3, 0.012),
                ],
                0.003,
                3,
              ),
            );
          }
        B.add(mesh(merge(st), th));
      });
    }

    // cream skin never receives ambient occlusion (n8ao >= 1.10 imported directly)
    this.root.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m === M.skin || m === M.face) o.userData.cannotReceiveAO = true;
    });
    this.setFace(FACE0);
  }

  setFace(f: Face) {
    const k = Object.values(f)
      .map((x) => x.toFixed(2))
      .join();
    if (k === this.key) return;
    this.key = k;
    drawFace(this.ctx, 1024, f);
    this.ftex.needsUpdate = true;
    // moustache and goatee ride the mouth
    this.goatee.position.y = -f.open * 0.034;
    this.mous.forEach((m, i) => {
      m.rotation.z = (i ? 1 : -1) * (f.smile * 0.1 - f.round * 0.1);
      m.scale.x = 1 + f.wide * 0.05 - f.round * 0.1;
    });
  }

  setPose(p: Pose, t = 0) {
    const B = this.bodyG;
    B.position.y = p.bob ?? 0;
    B.rotation.set(p.lean ?? 0, p.turn ?? 0, p.sway ?? 0);
    this.headG.rotation.set(p.pitch ?? 0, p.yaw ?? 0, p.roll ?? 0, "YXZ");
    const q = p.squash ?? 0;
    this.headS.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5);
    this.brows.forEach((b, i) => {
      const s = i ? 1 : -1;
      b.position.y = 0.139 + (p.brow ?? 0) * 0.045 + s * (p.browSkew ?? 0) * 0.026;
      b.rotation.z = s * (p.browTilt ?? 0);
    });
    const L1 = 0.33,
      L2 = 0.295;
    (
      [
        [p.l, -1, p.gl, p.rollL],
        [p.r, 1, p.gr, p.rollR],
      ] as const
    ).forEach(([target, s, g, roll], i) => {
      const S = new THREE.Vector3(s * 0.318, 1.335, 0.0),
        T = v3(target),
        d = T.clone().sub(S);
      const len = clamp(d.length(), 0.12, L1 + L2 - 0.004);
      d.normalize();
      const a = (L1 * L1 - L2 * L2 + len * len) / (2 * len),
        h = Math.sqrt(Math.max(0, L1 * L1 - a * a)),
        pole = new THREE.Vector3(s * 0.75, -0.85, -0.45);
      pole.addScaledVector(d, -pole.dot(d)).normalize();
      const E = S.clone().addScaledVector(d, a).addScaledVector(pole, h),
        W = S.clone().addScaledVector(d, len);
      place(this.up[i], S, E);
      place(this.fore[i], E, W);
      this.fore[i].rotateY(roll ?? 0);
      this.hands[i].set(g ?? GRIPS.relaxed);
    });
    this.plume.rotation.set(Math.sin(t * 1.7) * 0.05, 0, Math.sin(t * 2.3 + 1) * 0.045);
    this.cape.rotation.x = Math.sin(t * 1.3) * 0.012;
    this.pouch.rotation.z = Math.sin(t * 2.1) * 0.05;
  }
}
