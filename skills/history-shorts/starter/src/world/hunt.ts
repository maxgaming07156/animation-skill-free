// Hunting-party props: flintlock, riding crop, vegetables, a snail and a rabbit hutch.
import * as THREE from "three";
import { merge, mesh, rnd, leather, sheet, type V3 } from "../characters/parts";
import { canvasTex, mat } from "./textures";
import * as P from "./props";
const PI = Math.PI,
  DS = THREE.DoubleSide;

const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) => {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  return o;
};

const grp = (...o: THREE.Object3D[]) => {
  const g = new THREE.Group();
  g.add(...o);
  return g;
};

const G = () => P.mats().gold;

export const musket = () => {
  const w = P.wood("#6a3c20", 1, 3),
    ir = P.mats().iron,
    st = new THREE.Shape();
  st.moveTo(-0.065, 0);
  st.lineTo(0.055, 0.0);
  st.quadraticCurveTo(0.03, 0.25, 0.035, 0.36);
  st.lineTo(0.028, 1.12);
  st.lineTo(-0.012, 1.12);
  st.lineTo(-0.014, 0.42);
  st.quadraticCurveTo(-0.03, 0.3, -0.065, 0);
  const g = grp(
    mesh(
      new THREE.ExtrudeGeometry(st, {
        depth: 0.042,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        bevelSegments: 2,
      }).translate(0, 0, -0.021),
      w,
      0.008,
    ),
    mesh(P.cyl(0.015, 0.02, 1.12, 14).translate(0.034, 0.96, 0), ir, 0.006),
    mesh(P.box(0.012, 0.13, 0.05).translate(0.012, 0.4, 0.032), P.mats().brass, 0.004),
    mesh(
      P.tube(
        [
          [0.03, 0.4, 0.05],
          [0.07, 0.43, 0.055],
          [0.085, 0.47, 0.05],
        ],
        0.011,
        10,
      ),
      ir,
      0.004,
    ),
    mesh(new THREE.TorusGeometry(0.035, 0.006, 6, 18).translate(-0.045, 0.36, 0), P.mats().brass, 0.003),
  );
  for (const y of [0.62, 0.86, 1.08])
    g.add(
      mesh(
        new THREE.TorusGeometry(0.03, 0.005, 6, 18)
          .scale(1.2, 1, 1)
          .rotateX(PI / 2)
          .translate(0.014, y, 0),
        P.mats().brass,
        0.002,
      ),
    );
  return g;
};

export const crop = () =>
  grp(
    mesh(P.cyl(0.01, 0.017, 0.62, 10).translate(0, 0.31, 0), leather("#3a2016", [1, 4]), 0.006),
    mesh(new THREE.SphereGeometry(0.026, 14, 10), G(), 0.005),
    mesh(P.box(0.05, 0.1, 0.01).translate(0, 0.66, 0), leather("#5a3220", [1, 1]), 0.005),
  );

export const cabbage = (s = 1, seed = 0) => {
  const g = new THREE.Group(),
    vein = (c: string, v: string) =>
      mat("#ffffff", 0.6, 0, {
        side: DS,
        map: canvasTex(128, 128, (x) => {
          x.fillStyle = c;
          x.fillRect(0, 0, 128, 128);
          x.strokeStyle = v;
          x.lineCap = "round";
          x.lineWidth = 7;
          x.beginPath();
          x.moveTo(64, 128);
          x.lineTo(64, 14);
          x.stroke();
          x.lineWidth = 2.6;
          for (let i = 0; i < 6; i++)
            for (const q of [-1, 1]) {
              x.beginPath();
              x.moveTo(64, 116 - i * 17);
              x.quadraticCurveTo(64 + q * 26, 104 - i * 17, 64 + q * 54, 82 - i * 17);
              x.stroke();
            }
        }),
      }),
    L = [
      vein("#4f9030", "#a8cc78"),
      vein("#6aa83e", "#b8d888"),
      vein("#8cc454", "#d0e8a0"),
      vein("#a8d46c", "#e0f0b8"),
    ],
    E = [0.3, 0.72, 1.12, 1.4],
    FL = [0.52, 0.26, 0.05, 0.0],
    RR = [0.27, 0.27, 0.26, 0.245];
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 6; i++) {
      const az = (i / 6) * 2 * PI + r * 0.55 + seed,
        lf = sheet(26, 14, (u, v) => {
          const a = (u - 0.5) * 1.9 * Math.sin(PI * (0.16 + 0.76 * v)),
            el = -1.0 + v * (1.0 + E[r]) - 0.35 * Math.pow(Math.abs(u - 0.5) * 2, 3) * v,
            w = 0.016 * Math.sin(a * 11 + r + i) * v * v * (r < 3 ? 1 : 0.3),
            out = RR[r] + FL[r] * 0.3 * Math.pow(v, 2.2) + w;
          return [
            Math.sin(a) * Math.cos(el) * out,
            Math.sin(el) * out * 0.92,
            Math.cos(a) * Math.cos(el) * out,
          ];
        }).rotateY(az);
      g.add(mesh(lf, L[r], 0.006));
    }
  g.add(mesh(new THREE.SphereGeometry(0.232, 22, 16), L[3], 0.006));
  g.scale.setScalar(s);
  return g;
};

export const carrot = () => {
  const g = grp(
    mesh(
      sheet(
        18,
        14,
        (u, v) => {
          const a = u * 2 * PI,
            r = 0.042 * Math.pow(v, 0.55) + 0.0015 * Math.sin(v * 50);
          return [Math.sin(a) * r, v * 0.26, Math.cos(a) * r];
        },
        true,
      ),
      mat("#e8782a", 0.6),
      0.006,
    ),
  );
  for (let i = 0; i < 6; i++)
    g.add(
      mesh(
        P.tube(
          [
            [0, 0.255, 0],
            [Math.cos(i) * 0.02, 0.33, Math.sin(i) * 0.02],
            [Math.cos(i) * 0.07, 0.4, Math.sin(i) * 0.07],
          ],
          0.007,
          8,
        ),
        mat("#4a8a30", 0.7),
        0.003,
      ),
    );
  return g;
};

export const snail = () =>
  grp(
    mesh(
      P.tube(
        [
          [-0.1, 0.018, 0],
          [0, 0.022, 0],
          [0.09, 0.024, 0],
          [0.13, 0.055, 0],
        ],
        0.02,
        20,
      ),
      mat("#c8a878", 0.4),
      0.005,
    ),
    mesh(
      new THREE.SphereGeometry(1, 14, 10).scale(0.05, 0.016, 0.022).translate(-0.11, 0.015, 0),
      mat("#c8a878", 0.4),
      0.005,
    ),
    mesh(new THREE.SphereGeometry(0.025, 14, 10).translate(0.133, 0.06, 0), mat("#c8a878", 0.4), 0.005),
    mesh(
      new THREE.SphereGeometry(1, 24, 18).scale(0.062, 0.062, 0.042).translate(-0.01, 0.085, 0),
      mat("#a8623a", 0.35),
      0.006,
    ),
    ...[0.045, 0.03, 0.015].map((r) =>
      mesh(new THREE.TorusGeometry(r, 0.006, 6, 22).translate(-0.01, 0.085, 0.04), mat("#6a3820", 0.4)),
    ),
    ...[-1, 1].map((s) =>
      mesh(
        P.tube(
          [
            [0.13, 0.06, s * 0.008],
            [0.145, 0.1, s * 0.018],
          ],
          0.004,
          6,
        ),
        mat("#c8a878", 0.4),
        0.003,
      ),
    ),
  );

export class Hutch {
  root = new THREE.Group();
  door = new THREE.Group();
  constructor(seed = 0) {
    const w = P.wood(["#a8794a", "#96683c", "#b48a58"][seed % 3], 2, 1),
      d = P.wood("#6a4428", 2, 1),
      W = 1.15,
      H = 0.86,
      D = 0.95;
    for (const [x, y, z, a, b, c] of [
      [0, 0.02, 0, W, 0.05, D],
      [0, H, 0, W, 0.05, D],
      [-W / 2, H / 2, 0, 0.05, H, D],
      [W / 2, H / 2, 0, 0.05, H, D],
      [0, H / 2, -D / 2, W, H, 0.04],
    ])
      this.root.add(mesh(P.box(a, b, c).translate(x, y, z), w, 0.01));
    for (const x of [-1, 1])
      this.root.add(mesh(P.box(0.08, H + 0.06, 0.07).translate(x * (W / 2 - 0.01), H / 2, D / 2), d, 0.008));
    for (let i = 0; i < 60; i++) {
      const s = mesh(
        P.cyl(0.005, 0.005, 0.24, 4)
          .rotateZ(PI / 2)
          .rotateY(rnd(i + seed) * 3)
          .translate((rnd(i) - 0.5) * 0.95, 0.055 + rnd(i + 4) * 0.02, (rnd(i + 8) - 0.5) * 0.8),
        mat("#dcb860", 0.9),
      );
      if (i < 26) this.root.add(s);
    }
    const bar: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++)
      bar.push(
        P.cyl(0.013, 0.013, H - 0.12, 8).translate(-W / 2 + 0.12 + (i * (W - 0.24)) / 8, H / 2 - 0.02, 0),
      );
    this.door.add(mesh(merge(bar), P.mats().iron, 0.005));
    for (const y of [0.03, H - 0.09])
      this.door.add(mesh(P.box(W - 0.1, 0.07, 0.05).translate(0, y, 0), d, 0.008));
    for (const x of [-1, 1])
      this.door.add(
        mesh(P.box(0.07, H - 0.06, 0.05).translate(x * (W / 2 - 0.09), H / 2 - 0.03, 0), d, 0.008),
      );
    this.door.add(mesh(P.box(0.1, 0.06, 0.03).translate(0, H - 0.09, 0.04), P.mats().brass, 0.005));
    this.door.position.set(0, 0.04, D / 2 + 0.02);
    this.root.add(this.door);
  }
}
