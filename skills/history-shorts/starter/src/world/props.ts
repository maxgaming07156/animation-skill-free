// Hero props, all modelled: tools, licence, coins, steam pump, tunnel portal, reed raft, tiny gold raft, votive figures, lantern.
import * as THREE from "three";
import { mesh, merge, cloth, leather, gold, rnd, v3, sheet, type V3 } from "../characters/parts";
import { woodPlankTex, canvasTex, mat } from "./textures";
import { NOISE } from "./materials";
const PI = Math.PI,
  G = THREE.Group;
export const cyl = (a: number, b: number, h: number, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
export const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
export const tube = (p: V3[], r: number, n = 30, closed = false, rs = 8) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(v3), closed), n, r, rs, closed);
export const wood = (c = "#7a5232", rx = 1, ry = 1) => mat(c, 0.85, 0, { map: woodPlankTex(c, rx, ry) });
let I: Record<string, THREE.MeshStandardMaterial> | null = null;
export const mats = () =>
  (I ??= {
    iron: mat("#5a5c62", 0.55, 0.75),
    dark: mat("#26262c", 0.6, 0.6),
    brass: mat("#c8902e", 0.28, 1, { envMapIntensity: 2 }),
    pole: wood("#8a6238", 1, 3),
    rope: cloth("#b89a68", [1, 8]),
    gold: (() => {
      const g = gold(0.24);
      g.emissive.set("#6a3c06");
      g.emissiveIntensity = 0.5;
      return g;
    })(),
    linen: cloth("#efe6d2", [4, 4], 0.9, THREE.DoubleSide),
    red: mat("#7a2a22", 0.5, 0.2),
  });
const grp = (...o: THREE.Object3D[]) => {
  const g = new G();
  g.add(...o);
  return g;
};
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  return o;
};

/** shaft along +Y, blade at the bottom (y=0), handle at 1.55 */
export const shovel = () => {
  const m = mats();
  const bl = sheet(14, 16, (u, v) => {
    const x = (u - 0.5) * 0.3 * (v < 0.55 ? Math.sin(Math.min(1, v / 0.55) * PI * 0.5) ** 0.7 : 1),
      y = v * 0.4;
    return [x, y, 0.05 * Math.cos((u - 0.5) * PI) - 0.02 + 0.03 * (1 - v)];
  });
  const bm = m.iron.clone();
  bm.side = THREE.DoubleSide;
  const tip = new THREE.Shape();
  tip.moveTo(-0.15, 0.38);
  tip.lineTo(-0.15, 0.16);
  tip.quadraticCurveTo(-0.12, 0.03, 0, 0);
  tip.quadraticCurveTo(0.12, 0.03, 0.15, 0.16);
  tip.lineTo(0.15, 0.38);
  tip.closePath();
  void bl;
  return grp(
    mesh(
      new THREE.ExtrudeGeometry(tip, {
        depth: 0.018,
        bevelEnabled: true,
        bevelSize: 0.006,
        bevelThickness: 0.006,
        bevelSegments: 2,
      }).translate(0, 0, -0.009),
      bm,
      0.008,
    ),
    mesh(cyl(0.032, 0.045, 0.22, 14).translate(0, 0.44, 0), m.iron, 0.007),
    mesh(cyl(0.025, 0.027, 1.0, 12).translate(0, 1.0, 0), m.pole, 0.009),
    mesh(
      cyl(0.024, 0.024, 0.24, 12)
        .rotateZ(PI / 2)
        .translate(0, 1.52, 0),
      m.pole,
      0.009,
    ),
    mesh(new THREE.CapsuleGeometry(0.02, 0.16, 4, 8).rotateZ(0.5).translate(-0.05, 1.44, 0), m.pole, 0.007),
    mesh(new THREE.CapsuleGeometry(0.02, 0.16, 4, 8).rotateZ(-0.5).translate(0.05, 1.44, 0), m.pole, 0.007),
  );
};
export const pick = () => {
  const m = mats();
  return grp(
    mesh(cyl(0.026, 0.032, 1.2, 12).translate(0, 0.6, 0), m.pole, 0.009),
    mesh(
      tube(
        [
          [-0.42, 1.08, 0],
          [-0.2, 1.17, 0],
          [0, 1.2, 0],
          [0.2, 1.17, 0],
          [0.42, 1.08, 0],
        ],
        0.032,
        20,
      ),
      m.iron,
      0.009,
    ),
    mesh(cyl(0.05, 0.05, 0.1, 12).translate(0, 1.18, 0), m.iron, 0.008),
  );
};
export const parasol = () => {
  const g = new G(),
    m = mats();
  const cv = (k: string) => {
    const c = cloth(k, [3, 3], 0.85, THREE.DoubleSide);
    return c;
  };
  const A = cv("#c23a34"),
    B = cv("#f0e2c0"),
    n = 10;
  for (let i = 0; i < n; i++)
    g.add(
      mesh(
        sheet(8, 8, (u, v) => {
          const a = ((i + u) / n) * 2 * PI,
            r = v * 0.95 * (1 - 0.05 * Math.sin(u * PI) * v);
          return [Math.sin(a) * r, 2.1 - 0.42 * v * v + 0.02 * Math.sin(u * PI) * -v, Math.cos(a) * r];
        }),
        i % 2 ? A : B,
        0.008,
      ),
    );
  g.add(
    mesh(cyl(0.02, 0.02, 2.2, 10).translate(0, 1.05, 0), m.pole, 0.007),
    mesh(new THREE.SphereGeometry(0.035, 12, 8).translate(0, 2.13, 0), m.brass, 0.006),
  );
  return g;
};
/** royal licence: parchment with curled ends, script, wax seal on ribbons. Centre at origin, 0.62 x 0.72, faces +Z */
export const licence = () => {
  const g = new G();
  const t = canvasTex(768, 1024, (c) => {
    const gr = c.createLinearGradient(0, 0, 768, 1024);
    gr.addColorStop(0, "#efdcae");
    gr.addColorStop(0.5, "#f6e8c4");
    gr.addColorStop(1, "#dcc38c");
    c.fillStyle = gr;
    c.fillRect(0, 0, 768, 1024);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(140,96,44,${0.03 + rnd(i) * 0.07})`;
      c.beginPath();
      c.arc(rnd(i + 4) * 768, rnd(i + 8) * 1024, 10 + rnd(i) * 60, 0, 7);
      c.fill();
    }
    c.strokeStyle = "#8a2a22";
    c.lineWidth = 7;
    c.strokeRect(44, 44, 680, 936);
    c.lineWidth = 2;
    c.strokeRect(58, 58, 652, 908);
    c.fillStyle = "#2a1a12";
    c.textAlign = "center";
    c.font = "bold 92px 'Apple Chancery', 'Snell Roundhand', serif";
    c.fillText("LICENCIA", 384, 190);
    c.font = "bold 62px 'Apple Chancery', serif";
    c.fillText("REAL", 384, 270);
    c.font = "bold 72px 'Apple Chancery', serif";
    c.fillStyle = "#8a2a22";
    c.fillText("1562", 384, 370);
    c.strokeStyle = "#3a281c";
    c.lineWidth = 4;
    for (let r = 0; r < 9; r++) {
      c.beginPath();
      for (let x = 110; x < 658 - (r === 8 ? 240 : 0); x += 7) {
        const y =
          440 +
          r * 46 +
          Math.sin(x * 0.19 + r * 3) * 8 * rnd(Math.floor(x / 30) + r * 9) -
          (rnd(x + r) > 0.86 ? 12 : 0);
        if (x === 110) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    }
  });
  const pm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide });
  g.add(
    mesh(
      sheet(20, 30, (u, v) => [
        (u - 0.5) * 0.62,
        (v - 0.5) * 0.72,
        0.03 * Math.cos((v - 0.5) * PI * 1.6) + 0.012 * Math.sin(u * 5),
      ]),
      pm,
      0.006,
    ),
  );
  const rm = cloth("#e8d3a0", [3, 1], 0.85);
  for (const s of [-1, 1])
    g.add(
      mesh(
        cyl(0.032, 0.032, 0.62, 18)
          .rotateZ(PI / 2)
          .translate(0, s * 0.37, -0.012),
        rm,
        0.007,
      ),
      ...[-1, 1].map((q) =>
        mesh(
          new THREE.SphereGeometry(0.032, 12, 10).translate(q * 0.335, s * 0.37, -0.012),
          mats().pole,
          0.006,
        ),
      ),
    );
  for (const s of [-1, 1])
    g.add(
      mesh(
        box(0.035, 0.2, 0.006)
          .rotateZ(s * 0.18)
          .translate(0.17 + s * 0.03, -0.36, 0.05),
        mat("#8a1e26", 0.6),
        0.004,
      ),
    );
  g.add(
    mesh(
      cyl(0.068, 0.072, 0.024, 26)
        .rotateX(PI / 2)
        .translate(0.17, -0.25, 0.045),
      mat("#a81e28", 0.32),
      0.007,
    ),
    mesh(new THREE.TorusGeometry(0.043, 0.007, 8, 26).translate(0.17, -0.25, 0.06), mat("#c23038", 0.3)),
  );
  return g;
};
export const crate = (s = 0.7, c = "#9a6a3e") => {
  const g = new G(),
    w = wood(c, 1, 1),
    e = wood("#7a5030", 1, 1);
  g.add(mesh(box(s, s, s), w, 0.008));
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      g.add(mesh(box(0.08, s * 1.02, 0.08).translate(x * s * 0.47, 0, z * s * 0.47), e, 0.006));
  for (const y of [-1, 1])
    for (const z of [-1, 1])
      g.add(mesh(box(s * 1.02, 0.08, 0.05).translate(0, y * s * 0.46, z * s * 0.5), e, 0.005));
  return g;
};
export const barrel = () => {
  const g = new G();
  g.add(
    mesh(
      sheet(
        32,
        14,
        (u, v) => {
          const a = u * 2 * PI,
            r = 0.27 + 0.07 * Math.sin(v * PI);
          return [Math.sin(a) * r, v * 0.85, Math.cos(a) * r];
        },
        true,
        (u, v) => [u * 3, v],
      ),
      wood("#8a5c34", 1, 1),
      0.01,
    ),
    mesh(cyl(0.265, 0.265, 0.02, 28).translate(0, 0.83, 0), wood("#7a5030")),
  );
  for (const y of [0.1, 0.3, 0.56, 0.76])
    g.add(
      mesh(
        new THREE.TorusGeometry(0.275 + 0.07 * Math.sin((y / 0.85) * PI), 0.014, 6, 36)
          .scale(1, 1, 2)
          .rotateX(PI / 2)
          .translate(0, y, 0),
        mats().iron,
      ),
    );
  return g;
};
export const basket = () => {
  const g = new G(),
    m = cloth("#b08848", [6, 3], 0.95, THREE.DoubleSide);
  g.add(
    mesh(
      sheet(
        40,
        12,
        (u, v) => {
          const a = u * 2 * PI,
            r = 0.2 + 0.1 * v + 0.006 * Math.sin(a * 20 + v * 24);
          return [Math.sin(a) * r, v * 0.32, Math.cos(a) * r];
        },
        true,
      ),
      m,
      0.009,
    ),
    mesh(new THREE.TorusGeometry(0.305, 0.02, 8, 40).rotateX(PI / 2).translate(0, 0.32, 0), m, 0.008),
  );
  return g;
};
export const lantern = () => {
  const g = new G(),
    m = mats();
  const horn = new THREE.MeshPhysicalMaterial({
    color: "#ffc26a",
    emissive: "#ff9a34",
    emissiveIntensity: 1.9,
    roughness: 0.4,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });
  g.add(mesh(cyl(0.11, 0.11, 0.22, 20).translate(0, 0.15, 0), horn));
  (g.children[0] as THREE.Mesh).castShadow = false;
  g.add(
    mesh(cyl(0.13, 0.14, 0.05, 20).translate(0, 0.02, 0), m.dark, 0.008),
    mesh(new THREE.ConeGeometry(0.15, 0.12, 20).translate(0, 0.33, 0), m.dark, 0.008),
    mesh(new THREE.TorusGeometry(0.1, 0.01, 6, 24).translate(0, 0.44, 0), m.iron, 0.005),
  );
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + 0.4;
    g.add(mesh(cyl(0.009, 0.009, 0.24, 6).translate(Math.sin(a) * 0.118, 0.15, Math.cos(a) * 0.118), m.dark));
  }
  const fl = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 12, 10).scale(1, 1.9, 1).translate(0, 0.15, 0),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.2, 1.1) }),
  );
  g.add(fl);
  const l = new THREE.PointLight("#ff9a44", 9, 14, 1.6);
  l.position.y = 0.16;
  g.add(l);
  g.userData.light = l;
  return g;
};
export const candle = (h = 0.26) => {
  // wax glows from inside near the flame (subsurface)
  const g = new G(),
    w = new THREE.MeshStandardMaterial({ color: "#f0dcb0", roughness: 0.5 });
  w.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float wy;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nwy = position.y;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float wy;")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.5,0.55,0.12)*exp((wy-${h.toFixed(3)})*11.0);`,
      );
  };
  w.customProgramCacheKey = () => "wax" + h;
  g.add(mesh(cyl(0.036, 0.04, h, 18).translate(0, h / 2, 0), w, 0.006));
  for (let i = 0; i < 5; i++)
    g.add(
      mesh(
        new THREE.CapsuleGeometry(0.009, 0.05 + rnd(i) * 0.08, 4, 8).translate(
          Math.sin(i * 1.4) * 0.038,
          h - 0.05 - rnd(i) * 0.04,
          Math.cos(i * 1.4) * 0.038,
        ),
        w,
      ),
    );
  g.add(mesh(cyl(0.09, 0.1, 0.025, 24).translate(0, 0.01, 0), mats().brass, 0.006));
  const f = new THREE.Mesh(
    new THREE.SphereGeometry(0.02, 12, 10).scale(1, 2.3, 1).translate(0, h + 0.05, 0),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.3, 1.2) }),
  );
  g.add(f);
  const l = new THREE.PointLight("#ffa04a", 1.6, 5, 1.8);
  l.position.y = h + 0.08;
  g.add(l);
  g.userData.flame = f;
  g.userData.light = l;
  return g;
};
export const coins = (n: number, r = 0.055, spread = 0.1, seed = 1) => {
  const g: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const lv = Math.floor(i / 5);
    g.push(
      new THREE.CylinderGeometry(r, r, 0.014, 20)
        .rotateX((rnd(i + seed) - 0.5) * 0.35)
        .translate(
          (rnd(i * 3 + seed) - 0.5) * spread * 2 * (1 - lv * 0.12),
          0.01 + lv * 0.016,
          (rnd(i * 5 + seed) - 0.5) * spread * 1.6 * (1 - lv * 0.12),
        ),
    );
  }
  return mesh(merge(g), mats().gold, 0.005);
};
/** tunjo: flat Muisca votive figure with wire-thread details */
export const tunjo = (seed = 0) => {
  const s = new THREE.Shape();
  s.moveTo(-0.1, 0);
  s.lineTo(0.1, 0);
  s.lineTo(0.17, 0.42);
  s.lineTo(0.1, 0.46);
  s.quadraticCurveTo(0.16, 0.62, 0.09, 0.7);
  s.lineTo(-0.09, 0.7);
  s.quadraticCurveTo(-0.16, 0.62, -0.1, 0.46);
  s.lineTo(-0.17, 0.42);
  s.closePath();
  const m = mats().gold;
  const w: THREE.BufferGeometry[] = [];
  const z = 0.032;
  for (const q of [-1, 1]) {
    w.push(
      new THREE.TorusGeometry(0.022, 0.007, 6, 16).translate(q * 0.045, 0.61, z),
      tube(
        [
          [q * 0.15, 0.4, z],
          [q * 0.12, 0.24, z + 0.01],
          [q * 0.02, 0.27, z + 0.012],
        ],
        0.009,
        14,
      ),
      tube(
        [
          [q * 0.05, 0.14, z],
          [q * 0.06, 0.02, z],
        ],
        0.009,
        6,
      ),
      new THREE.TorusGeometry(0.03, 0.007, 6, 16).translate(q * 0.16, 0.57, 0.01),
    );
  }
  w.push(
    tube(
      [
        [0, 0.6, z],
        [0, 0.56, z + 0.012],
        [0.01, 0.55, z],
      ],
      0.008,
      6,
    ),
    tube(
      [
        [-0.035, 0.52, z],
        [0.035, 0.52, z],
      ],
      0.007,
      4,
    ),
    tube(
      [
        [-0.11, 0.4, z],
        [0, 0.35, z + 0.006],
        [0.11, 0.4, z],
      ],
      0.008,
      14,
    ),
    tube(
      [
        [-0.1, 0.68, z],
        [0, 0.7, z],
        [0.1, 0.68, z],
      ],
      0.01,
      10,
    ),
  );
  for (let i = 0; i < 5; i++)
    w.push(new THREE.TorusGeometry(0.014, 0.005, 5, 12).translate((i - 2) * 0.04, 0.735, 0.008));
  if (seed % 2)
    w.push(
      tube(
        [
          [0.02, 0.1, z + 0.02],
          [0.05, 0.5, z + 0.02],
        ],
        0.009,
        6,
      ),
    );
  return grp(
    mesh(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.02,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        bevelSegments: 2,
      }),
      m,
      0.008,
    ),
    mesh(merge(w), m),
  );
};
export const disc = (r = 0.2) => {
  const m = mats().gold,
    w: THREE.BufferGeometry[] = [
      new THREE.TorusGeometry(r * 0.94, r * 0.05, 8, 40),
      new THREE.TorusGeometry(r * 0.5, r * 0.035, 8, 32),
    ];
  for (let i = 0; i < 20; i++)
    w.push(
      new THREE.SphereGeometry(r * 0.05, 8, 6).translate(
        Math.cos((i * PI) / 10) * r * 0.72,
        Math.sin((i * PI) / 10) * r * 0.72,
        0.01,
      ),
    );
  w.push(new THREE.SphereGeometry(r * 0.2, 16, 10).scale(1, 1, 0.5));
  for (const q of [-1, 1])
    w.push(new THREE.SphereGeometry(r * 0.06, 8, 6).translate(q * r * 0.25, r * 0.16, 0.01));
  return grp(mesh(cyl(r, r, 0.022, 44).rotateX(PI / 2), m, 0.007), mesh(merge(w).translate(0, 0, 0.012), m));
};
export const snake = () => {
  const p: V3[] = Array.from({ length: 16 }, (_, i) => [
    i * 0.055 - 0.42,
    0.02 + 0.01 * Math.sin(i),
    Math.sin(i * 0.9) * 0.085,
  ]);
  return grp(
    mesh(tube(p, 0.017, 90), mats().gold, 0.006),
    mesh(
      new THREE.SphereGeometry(0.036, 14, 10).scale(1.5, 0.8, 1).translate(0.43, 0.03, 0.06),
      mats().gold,
      0.006,
    ),
  );
};
export const bowl = () => {
  const m = mats().gold.clone();
  m.side = THREE.DoubleSide;
  return grp(
    mesh(
      sheet(
        36,
        12,
        (u, v) => {
          const a = u * 2 * PI,
            r = 0.05 + 0.17 * Math.sin(v * PI * 0.55);
          return [Math.sin(a) * r, v * v * 0.17, Math.cos(a) * r];
        },
        true,
      ),
      m,
      0.007,
    ),
    mesh(new THREE.TorusGeometry(0.218, 0.012, 8, 40).rotateX(PI / 2).translate(0, 0.17, 0), m, 0.005),
  );
};

/** the Pasca-style golden raft (tiny in life: 19.5 cm). ~1 unit long here, scaled by the stage. */
export const goldRaft = () => {
  const m = (() => {
      const q = mats().gold.clone();
      q.metalness = 0.72;
      q.emissive.set("#a86408");
      q.emissiveIntensity = 0.55;
      q.envMapIntensity = 2.6;
      return q;
    })(),
    g = new G(),
    a: THREE.BufferGeometry[] = [],
    fine: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.058,
      L = 0.98 - Math.abs(i - 4) * 0.055;
    a.push(new THREE.CapsuleGeometry(0.027, L, 5, 12).rotateX(PI / 2).translate(x, 0.03, 0));
  }
  for (const z of [-0.38, -0.12, 0.14, 0.4])
    fine.push(
      tube(
        [
          [-0.27, 0.06, z],
          [0, 0.068, z],
          [0.27, 0.06, z],
        ],
        0.012,
        16,
      ),
    );
  for (const s of [-1, 1])
    fine.push(
      tube(
        Array.from(
          { length: 30 },
          (_, i) =>
            [
              s * (0.27 + 0.012 * Math.sin(i * 1.6)),
              0.075 + 0.012 * Math.cos(i * 1.6),
              -0.45 + i * 0.031,
            ] as V3,
        ),
        0.009,
        120,
        false,
        6,
      ),
    );
  const fig = (x: number, z: number, h: number, big = false) => {
    const s = h,
      y = 0.06;
    a.push(
      box(0.2 * s, 0.38 * s, 0.035).translate(x, y + 0.33 * s, z),
      box(0.2 * s, 0.24 * s, 0.04).translate(x, y + 0.64 * s, z),
    );
    for (const q of [-1, 1]) {
      fine.push(
        tube(
          [
            [x + q * 0.055 * s, y + 0.16 * s, z],
            [x + q * 0.06 * s, y + 0.07 * s, z + (big ? 0.1 : 0.0)],
            [x + q * 0.06 * s, y, z + (big ? 0.1 : 0.0)],
          ],
          0.017 * s + 0.004,
          10,
        ),
        tube(
          [
            [x + q * 0.1 * s, y + 0.48 * s, z],
            [x + q * 0.17 * s, y + 0.36 * s, z + 0.03],
            [x + q * 0.08 * s, y + 0.3 * s, z + 0.07],
          ],
          0.013 * s + 0.004,
          12,
        ),
        new THREE.TorusGeometry(0.02 * s, 0.006, 5, 14).translate(x + q * 0.045 * s, y + 0.67 * s, z + 0.024),
        cyl(0.035 * s, 0.035 * s, 0.008, 18)
          .rotateX(PI / 2)
          .translate(x + q * 0.125 * s, y + 0.62 * s, z),
      );
    }
    fine.push(
      tube(
        [
          [x, y + 0.66 * s, z + 0.022],
          [x, y + 0.61 * s, z + 0.04],
          [x, y + 0.6 * s, z + 0.022],
        ],
        0.008,
        6,
      ),
      tube(
        [
          [x - 0.03 * s, y + 0.56 * s, z + 0.024],
          [x + 0.03 * s, y + 0.56 * s, z + 0.024],
        ],
        0.006,
        4,
      ),
    );
    if (big) {
      for (let i = 0; i < 9; i++) {
        const t = (i - 4) / 4;
        fine.push(
          tube(
            [
              [x + t * 0.09, y + 0.76 * s, z],
              [x + t * 0.19, y + (0.98 - 0.12 * t * t) * s, z - 0.02],
            ],
            0.008,
            6,
          ),
          new THREE.SphereGeometry(0.016, 8, 6).translate(
            x + t * 0.19,
            y + (0.99 - 0.12 * t * t) * s,
            z - 0.02,
          ),
        );
      }
      a.push(
        cyl(0.085, 0.085, 0.012, 24)
          .rotateX(PI / 2)
          .translate(x, y + 0.4 * s, z + 0.024),
      );
    } else
      fine.push(
        tube(
          [
            [x + 0.12 * s, y, z + 0.06],
            [x + 0.13 * s, y + 0.8 * s, z + 0.05],
          ],
          0.007,
          8,
        ),
      );
  };
  fig(0, -0.02, 0.86, true);
  for (const [x, z] of [
    [-0.17, 0.32],
    [0.17, 0.32],
    [0, 0.4],
    [-0.21, 0.05],
    [0.21, 0.05],
    [-0.17, -0.28],
    [0.17, -0.28],
    [0, -0.36],
  ])
    fig(x, z, 0.36 + rnd(x * 9 + z) * 0.05);
  g.add(mesh(merge(a), m, 0.006), mesh(merge(fine), m));
  return g;
};
/** the ruler's raft: bundled reeds lashed with rope, woven rail, braziers. Deck top y = 0.32, 3.4 x 5 */
export const reedRaft = () => {
  const g = new G(),
    reed = cloth("#c2a258", [10, 2], 0.95),
    rp = mats().rope;
  const b: THREE.BufferGeometry[] = [],
    l: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.4;
    b.push(
      tube(
        [
          [x * 0.8, 0.5, -3.0],
          [x, 0.12, -2.2],
          [x, 0.06, 0],
          [x, 0.12, 2.2],
          [x * 0.8, 0.5, 3.0],
        ],
        0.215,
        40,
        false,
        14,
      ),
    );
    for (const z of [-2, -1, 0, 1, 2])
      l.push(new THREE.TorusGeometry(0.222, 0.02, 6, 24).translate(x, 0.07, z));
  }
  g.add(mesh(merge(b), reed, 0.02), mesh(merge(l), rp));
  g.add(mesh(box(3.2, 0.05, 4.4).translate(0, 0.29, 0), wood("#a8803e", 3, 4), 0.008));
  const p: THREE.BufferGeometry[] = [];
  for (const x of [-1.6, 1.6]) {
    for (let i = 0; i < 9; i++) p.push(cyl(0.03, 0.035, 0.46, 8).translate(x, 0.52, -2 + i * 0.5));
    for (const y of [0.55, 0.72])
      p.push(
        tube(
          Array.from({ length: 18 }, (_, i) => [x + Math.sin(i * 1.57) * 0.03, y, -2.05 + i * 0.241] as V3),
          0.024,
          60,
        ),
      );
  }
  g.add(mesh(merge(p), rp, 0.009));
  return g;
};
export const torchPole = (h = 1.9) =>
  grp(
    mesh(cyl(0.035, 0.045, h, 10).translate(0, h / 2, 0), mats().pole, 0.009),
    mesh(cyl(0.1, 0.055, 0.2, 14).translate(0, h, 0), mats().rope, 0.009),
    mesh(new THREE.TorusGeometry(0.09, 0.014, 6, 20).rotateX(PI / 2).translate(0, h + 0.07, 0), mats().gold),
  );

/** 1900s portable steam pump: riveted boiler, firebox, funnel, flywheel, piston, gauges, suction hose */
export class Pump {
  root = new G();
  private wheel = new G();
  private rod: THREE.Mesh;
  private needle = new G();
  glow: THREE.PointLight;
  stack = new THREE.Vector3(-1.05, 3.45, 0);
  constructor() {
    const m = mats(),
      g = this.root,
      red = m.red,
      b = m.brass;
    const riv = (R: number, x: number, n = 22) =>
      merge(
        Array.from({ length: n }, (_, i) =>
          new THREE.SphereGeometry(0.024, 6, 5).translate(
            x,
            1.25 + Math.sin((i / n) * 2 * PI) * R,
            Math.cos((i / n) * 2 * PI) * R,
          ),
        ),
      );
    g.add(
      mesh(
        cyl(0.62, 0.62, 2.3, 40)
          .rotateZ(PI / 2)
          .translate(0, 1.25, 0),
        m.dark,
        0.018,
      ),
      mesh(
        new THREE.SphereGeometry(0.62, 32, 16, 0, 2 * PI, 0, PI / 2)
          .scale(1, 0.35, 1)
          .rotateZ(-PI / 2)
          .translate(1.15, 1.25, 0),
        m.dark,
        0.016,
      ),
    );
    for (const x of [-1.05, -0.45, 0.2, 0.85])
      g.add(
        mesh(
          new THREE.TorusGeometry(0.628, 0.028, 8, 48)
            .scale(1, 1, 2.2)
            .rotateY(PI / 2)
            .translate(x, 1.25, 0),
          x === 0.2 ? b : m.iron,
          0.006,
        ),
        mesh(riv(0.64, x + 0.09), b),
      );
    g.add(
      mesh(box(0.75, 1.35, 1.15).translate(-1.2, 1.0, 0), red, 0.018),
      mesh(box(0.05, 0.42, 0.5).translate(-1.6, 0.8, 0), m.iron, 0.01),
    );
    const door = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.24).rotateY(-PI / 2).translate(-1.63, 0.8, 0),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.1, 0.25) }),
    );
    g.add(door);
    this.glow = new THREE.PointLight("#ff7a2a", 6, 6, 1.7);
    this.glow.position.set(-1.9, 0.8, 0);
    g.add(this.glow);
    g.add(
      mesh(cyl(0.16, 0.19, 1.5, 24).translate(-1.05, 2.5, 0), m.dark, 0.014),
      mesh(cyl(0.27, 0.16, 0.24, 24).translate(-1.05, 3.33, 0), b, 0.012),
      mesh(new THREE.SphereGeometry(0.2, 24, 14, 0, 2 * PI, 0, PI / 2).translate(0.35, 1.84, 0), b, 0.01),
      mesh(cyl(0.04, 0.04, 0.28, 12).translate(0.35, 2.12, 0), b, 0.006),
    );
    for (const [x, y] of [
      [-0.35, 2.02],
      [-0.02, 2.02],
    ]) {
      const t = canvasTex(256, 256, (c) => {
        c.fillStyle = "#f4ecd8";
        c.fillRect(0, 0, 256, 256);
        c.strokeStyle = "#1c1814";
        c.lineWidth = 8;
        for (let i = 0; i < 11; i++) {
          const a = PI * 0.75 + i * PI * 0.15;
          c.beginPath();
          c.moveTo(128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82);
          c.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106);
          c.stroke();
        }
        c.strokeStyle = "#c22c22";
        c.lineWidth = 14;
        c.beginPath();
        c.arc(128, 128, 94, PI * 1.95, PI * 2.25);
        c.stroke();
      });
      g.add(
        mesh(
          cyl(0.125, 0.125, 0.07, 28)
            .rotateX(PI / 2)
            .translate(x, y, 0.42),
          b,
          0.009,
        ),
      );
      const fc = new THREE.Mesh(
        new THREE.CircleGeometry(0.105, 28).translate(x, y, 0.458),
        new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }),
      );
      g.add(fc, mesh(cyl(0.025, 0.025, 0.3, 8).translate(x, y - 0.18, 0.4), b));
    }
    this.needle.position.set(-0.35, 2.02, 0.468);
    this.needle.add(new THREE.Mesh(box(0.012, 0.08, 0.004).translate(0, 0.036, 0), m.dark));
    g.add(this.needle);
    const wh = this.wheel;
    wh.position.set(0.35, 1.28, 0.95);
    wh.add(
      mesh(new THREE.TorusGeometry(0.82, 0.062, 10, 56), red, 0.014),
      mesh(cyl(0.12, 0.12, 0.18, 20).rotateX(PI / 2), b, 0.01),
    );
    for (let i = 0; i < 6; i++)
      wh.add(
        mesh(
          cyl(0.028, 0.045, 0.74, 10)
            .translate(0, 0.42, 0)
            .rotateZ((i * PI) / 3),
          red,
          0.008,
        ),
      );
    wh.add(
      mesh(
        cyl(0.04, 0.04, 0.2, 12)
          .rotateX(PI / 2)
          .translate(0, 0.32, 0.1),
        b,
        0.006,
      ),
    );
    g.add(
      wh,
      mesh(
        cyl(0.05, 0.05, 0.9, 14)
          .rotateX(PI / 2)
          .translate(0.35, 1.28, 0.6),
        m.iron,
      ),
    );
    this.rod = mesh(cyl(0.028, 0.028, 1, 10), m.iron, 0.007);
    g.add(
      this.rod,
      mesh(
        cyl(0.15, 0.15, 0.55, 24)
          .rotateZ(PI / 2)
          .translate(-0.95, 1.28, 1.05),
        b,
        0.011,
      ),
    );
    for (const x of [-1.0, 0.9])
      for (const z of [-0.42, 0.42]) g.add(mesh(box(0.16, 0.7, 0.14).translate(x, 0.45, z), m.iron, 0.009));
    for (const z of [-0.6, 0.6])
      g.add(mesh(box(4.0, 0.2, 0.24).translate(0, 0.12, z), wood("#7a5232", 3, 1), 0.012));
    for (const x of [-1.6, -0.5, 0.6, 1.7])
      g.add(mesh(box(0.22, 0.14, 1.7).translate(x, 0.27, 0), wood("#8a6238", 1, 1), 0.01));
    g.add(
      mesh(new THREE.SphereGeometry(0.3, 24, 18).scale(1, 1.1, 1).translate(1.55, 0.72, 0.1), m.iron, 0.012),
    );
  }
  update(t: number, run = 1) {
    const a = -t * 7;
    this.wheel.rotation.z = a;
    const px = 0.35 - Math.sin(a) * 0.32,
      py = 1.28 + Math.cos(a) * 0.32,
      A = new THREE.Vector3(px, py, 1.05),
      B = new THREE.Vector3(-0.72 - Math.sin(a) * 0.3 + 0.05, 1.28, 1.05);
    this.rod.position.copy(A).add(B).multiplyScalar(0.5);
    this.rod.scale.y = A.distanceTo(B);
    this.rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), A.sub(B).normalize());
    this.needle.rotation.z = -0.9 * run + Math.sin(t * 19) * 0.06;
    this.glow.intensity = 6 * run * (0.85 + 0.15 * Math.sin(t * 13));
  }
}
/** timbered tunnel mouth, facing +Z, opening 1.9 wide, 2.5 high */
export const portal = () => {
  const g = new G(),
    w = wood("#7a5636", 1, 3),
    d = new THREE.MeshBasicMaterial({ color: "#050406" });
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.7).translate(0, 1.3, -1.6), d));
  for (const [z, k] of [
    [0, 1],
    [-0.8, 0.96],
    [-1.5, 0.93],
  ] as const) {
    for (const s of [-1, 1])
      g.add(
        mesh(
          box(0.28, 2.6, 0.28)
            .rotateZ(s * 0.05)
            .translate(s * 1.1 * k, 1.3, z),
          w,
          0.014,
        ),
      );
    g.add(mesh(box(2.8 * k, 0.32, 0.32).translate(0, 2.7, z), w, 0.014));
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      g.add(
        mesh(box(0.05, 0.55, 1.6).translate(s * 1.22, 0.35 + i * 0.62, -0.8), wood("#5e4228", 1, 1), 0.006),
      );
  for (const s of [-1, 1]) g.add(mesh(box(0.07, 0.07, 3.6).translate(s * 0.42, 0.07, 0.4), mats().iron));
  for (let i = 0; i < 7; i++) g.add(mesh(box(1.3, 0.06, 0.16).translate(0, 0.03, 2 - i * 0.55), w, 0.006));
  return g;
};
export const mineCart = () => {
  const g = new G(),
    m = mats();
  const s = new THREE.Shape();
  s.moveTo(-0.38, 0);
  s.lineTo(0.38, 0);
  s.lineTo(0.58, 0.62);
  s.lineTo(-0.58, 0.62);
  s.closePath();
  g.add(
    mesh(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.95,
        bevelEnabled: true,
        bevelSize: 0.02,
        bevelThickness: 0.02,
      }).translate(0, 0.3, -0.48),
      m.iron,
      0.014,
    ),
  );
  for (const x of [-0.42, 0.42])
    for (const z of [-0.3, 0.3])
      g.add(
        mesh(
          cyl(0.17, 0.17, 0.06, 22)
            .rotateZ(PI / 2)
            .translate(x, 0.2, z),
          m.dark,
          0.01,
        ),
      );
  const lump: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 16; i++)
    lump.push(
      new THREE.IcosahedronGeometry(0.16 + rnd(i) * 0.1, 1).translate(
        (rnd(i + 3) - 0.5) * 0.8,
        0.93 + rnd(i) * 0.1,
        (rnd(i + 6) - 0.5) * 0.75,
      ),
    );
  g.add(mesh(merge(lump), new THREE.MeshStandardMaterial({ color: "#4a3524", roughness: 0.4 }), 0.009));
  return g;
};
export const watch = () => {
  const b = mats().brass;
  const t = canvasTex(256, 256, (c) => {
    c.fillStyle = "#fbf6ea";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#1c1814";
    c.textAlign = "center";
    c.font = "bold 40px Georgia";
    ["XII", "III", "VI", "IX"].forEach((s, i) =>
      c.fillText(s, 128 + Math.sin((i * PI) / 2) * 84, 142 - Math.cos((i * PI) / 2) * 84),
    );
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(128, 128);
    c.lineTo(166, 92);
    c.moveTo(128, 128);
    c.lineTo(110, 60);
    c.stroke();
  });
  return grp(
    mesh(cyl(0.085, 0.085, 0.028, 30).rotateX(PI / 2), b, 0.007),
    new THREE.Mesh(
      new THREE.CircleGeometry(0.072, 28).translate(0, 0, 0.0155),
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 }),
    ),
    mesh(new THREE.TorusGeometry(0.022, 0.007, 6, 16).translate(0, 0.11, 0), b),
  );
};

/** deterministic particle cloud: every particle is a pure function of time (no state, no flicker between frames) */
export class Specks {
  mesh: THREE.InstancedMesh;
  private o = new THREE.Object3D();
  constructor(
    private n: number,
    geo: THREE.BufferGeometry,
    m: THREE.Material,
  ) {
    this.mesh = new THREE.InstancedMesh(geo, m, n);
    this.mesh.frustumCulled = false;
  }
  set(f: (i: number, o: THREE.Object3D) => void) {
    for (let i = 0; i < this.n; i++) {
      this.o.position.set(0, -999, 0);
      this.o.rotation.set(0, 0, 0);
      this.o.scale.setScalar(1);
      f(i, this.o);
      this.o.updateMatrix();
      this.mesh.setMatrixAt(i, this.o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
export const glowMat = (c: THREE.Color) =>
  new THREE.MeshBasicMaterial({
    color: c,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
export { grp, at, NOISE };
/** extruded open profile (tents): polyline swept along -Z */
export const merge2 = (pts: V3[], len: number) =>
  sheet((pts.length - 1) * 8, 8, (u, v) => {
    const k = Math.min(pts.length - 2, Math.floor(u * (pts.length - 1))),
      f = u * (pts.length - 1) - k,
      a = pts[k],
      b = pts[k + 1];
    return [
      a[0] + (b[0] - a[0]) * f,
      a[1] + (b[1] - a[1]) * f - 0.12 * Math.sin(f * PI) * Math.sin(v * PI),
      a[2] - v * len,
    ];
  });
