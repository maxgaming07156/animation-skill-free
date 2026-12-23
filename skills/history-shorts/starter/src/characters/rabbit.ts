// Rabbits: one modelled rabbit (smooth body, big eyes, lop-able ears) drawn as an instanced, outlined herd.
// Hopping legs, ears and sitting up are posed in the vertex shader, per rabbit.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { INK, keyed, rnd, sheet, type V3 } from "./parts";
const PI = Math.PI;
export const COATS = ["#f6f0e6", "#a9744a", "#8d8680", "#cf9a62", "#5a4a44", "#d8c4a4", "#7a5236"].map(
  (c) => new THREE.Color(c),
);
type K = [number, number][];
const geo = (hi: boolean) => {
  const S = (n: number) => Math.max(6, Math.round(n * (hi ? 1 : 0.42))),
    out: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, part: number, c?: string | ((p: THREE.Vector3) => number)) => {
    g = g.index ? g.toNonIndexed() : g;
    const n = g.attributes.position.count,
      C = new Float32Array(n * 3).fill(1),
      A = new Float32Array(n * 2),
      k = new THREE.Color(typeof c === "string" ? c : "#fff8ee"),
      p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(g.attributes.position, i);
      C.set([k.r, k.g, k.b], i * 3);
      A[i * 2] = part;
      A[i * 2 + 1] = typeof c === "string" ? 1 : c ? c(p) : 0;
    }
    g.setAttribute("aC", new THREE.BufferAttribute(C, 3));
    g.setAttribute("aP", new THREE.BufferAttribute(A, 2));
    g.deleteAttribute("uv");
    out.push(g);
  };
  const ell = (r: V3, at: V3, w = 18, h = 12, rot: V3 = [0, 0, 0]) =>
    new THREE.SphereGeometry(1, S(w), S(h))
      .scale(...r)
      .applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)))
      .translate(...at);
  // body: one smooth sweep from tail to neck
  const cy: K = [
      [0, 0.19],
      [0.25, 0.215],
      [0.55, 0.2],
      [0.8, 0.225],
      [1, 0.31],
    ],
    cz: K = [
      [0, -0.33],
      [0.25, -0.2],
      [0.55, 0.0],
      [0.8, 0.14],
      [1, 0.21],
    ],
    ry: K = [
      [0, 0.01],
      [0.1, 0.12],
      [0.3, 0.192],
      [0.55, 0.168],
      [0.8, 0.135],
      [1, 0.085],
    ],
    rx: K = [
      [0, 0.01],
      [0.1, 0.12],
      [0.3, 0.188],
      [0.55, 0.158],
      [0.8, 0.125],
      [1, 0.085],
    ];
  add(
    sheet(
      S(26),
      S(22),
      (u, v) => {
        const a = u * 2 * PI;
        return [-Math.sin(a) * keyed(rx, v), keyed(cy, v) + Math.cos(a) * keyed(ry, v), keyed(cz, v)];
      },
      true,
    ),
    0,
    (p) => THREE.MathUtils.smoothstep(0.13 - p.y + p.z * 0.25, 0, 0.09),
  );
  const hd = new THREE.SphereGeometry(1, S(30), S(22)),
    P = hd.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      f = Math.max(0, z);
    P.setXYZ(
      i,
      x * (0.142 - 0.045 * f * f + 0.018 * Math.max(0, -y) * (1 - f)),
      0.375 + y * (0.135 - 0.025 * f),
      0.27 + z * (0.142 + 0.028 * f),
    );
  }
  hd.computeVertexNormals();
  add(hd, 1, (p) =>
    THREE.MathUtils.smoothstep(
      p.z - 0.33 - Math.max(0, p.y - 0.36) * 0.9 + (Math.abs(p.x) < 0.02 ? 0.03 : 0),
      0,
      0.05,
    ),
  );
  for (const s of [-1, 1]) {
    add(ell([0.052, 0.045, 0.045], [s * 0.034, 0.325, 0.412], 16, 12), 1, "#fff8ee");
    add(ell([0.036, 0.05, 0.022], [s * 0.082, 0.402, 0.372], 20, 16, [-0.12, s * 0.62, 0]), 1, "#fffaf0");
    add(ell([0.03, 0.043, 0.022], [s * 0.083, 0.401, 0.378], 20, 16, [-0.12, s * 0.62, 0]), 1, "#1a100c");
    add(ell([0.0105, 0.013, 0.008], [s * 0.083 + 0.009, 0.418, 0.394], 10, 8), 1, "#ffffff");
    add(ell([0.0055, 0.0065, 0.005], [s * 0.083 - 0.008, 0.384, 0.397], 8, 6), 1, "#ffffff");
    add(
      sheet(
        S(14),
        S(14),
        (u, v) => {
          const a = u * 2 * PI,
            w = Math.pow(Math.sin(PI * (0.1 + 0.86 * v)), 0.75) * 0.052;
          return [
            s * (0.055 + 0.035 * v) + Math.sin(a) * w,
            0.475 + 0.27 * v,
            0.225 - 0.05 * v * v + Math.cos(a) * w * (Math.cos(a) > 0 ? 0.16 : 0.42),
          ];
        },
        true,
      ),
      4,
      undefined,
    );
    add(
      sheet(
        S(10),
        S(12),
        (u, v) => {
          const a = u * 2 * PI,
            w = Math.pow(Math.sin(PI * (0.08 + 0.86 * v)), 0.8) * 0.033;
          return [
            s * (0.055 + 0.035 * (0.1 + v * 0.8)) + Math.sin(a) * w,
            0.5 + 0.212 * v,
            0.2355 - 0.05 * Math.pow(0.1 + v * 0.8, 2) + Math.cos(a) * w * 0.1,
          ];
        },
        true,
      ),
      4,
      "#eaa69c",
    );
    add(ell([0.075, 0.12, 0.135], [s * 0.135, 0.135, -0.12], 20, 14, [0.35, 0, 0]), 3);
    add(ell([0.042, 0.03, 0.125], [s * 0.14, 0.028, -0.02], 14, 10), 3, "#fff8ee");
    add(ell([0.042, 0.1, 0.046], [s * 0.074, 0.115, 0.185], 14, 10, [-0.1, 0, 0]), 2);
    add(ell([0.04, 0.026, 0.056], [s * 0.074, 0.026, 0.215], 12, 8), 2, "#fff8ee");
  }
  add(ell([0.02, 0.014, 0.014], [0, 0.352, 0.455], 12, 8), 1, "#e88a88");
  add(ell([0.075, 0.072, 0.065], [0, 0.245, -0.345], 14, 10), 6, "#fff8ee");
  add(ell([0.018, 0.026, 0.008], [0, 0.288, 0.442], 8, 6), 1, "#fffdf4");
  if (hi)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        add(
          new THREE.CylinderGeometry(0.0016, 0.0008, 0.15, 4)
            .rotateZ(PI / 2)
            .translate(s * 0.075, 0, 0)
            .rotateZ(s * (0.18 - i * 0.18))
            .rotateY(-s * 0.35)
            .translate(s * 0.05, 0.33 - i * 0.006, 0.425),
          1,
          "#4a3c36",
        );
  return mergeGeometries(out)!;
};
const DEF = /* glsl */ `attribute vec3 aC; attribute vec2 aP; attribute vec4 iA; attribute vec3 iCol; varying vec3 vC; varying vec3 vO; uniform float uTm;
  void rx(inout vec3 p, inout vec3 n, vec2 c, float a){ float s = sin(a), k = cos(a); vec2 q = p.yz - c; p.yz = c + vec2(k*q.x - s*q.y, s*q.x + k*q.y); n.yz = vec2(k*n.y - s*n.z, s*n.y + k*n.z); }
  void hop(inout vec3 p, inout vec3 n){ float w = sin(iA.x*6.2831853)*iA.y, pt = aP.x;
    if (pt > 2.5 && pt < 3.5) rx(p, n, vec2(0.15,-0.16), w*0.95 + 0.15*iA.y); if (pt > 1.5 && pt < 2.5) rx(p, n, vec2(0.18,0.17), -w*1.0);
    if (pt > 3.5 && pt < 4.5) { float s = sign(p.x); rx(p, n, vec2(0.475,0.22), -(iA.z + 0.07*sin(uTm*3.0 + iCol.g*40.0 + s))*(0.7 + 0.6*smoothstep(0.5,0.75,p.y))); }
    if (pt > 0.5 && pt < 1.5 && p.z > 0.40) p.y += 0.004*sin(uTm*24.0 + iCol.r*50.0);
    if (iA.w > 0.001 && pt < 5.5 && !(pt > 2.5 && pt < 3.5)) { float a = -iA.w*0.95; vec2 c = vec2(0.10,-0.20); if (pt < 0.5) rx(p, n, c, a*smoothstep(-0.20,0.10,p.z)); else if (pt > 1.5 && pt < 2.5) { rx(p, n, c, a); } else { vec2 h = vec2(0.33,0.21) - c, r = c + vec2(cos(a)*h.x - sin(a)*h.y, sin(a)*h.x + cos(a)*h.y); p.yz += r - vec2(0.33,0.21); } } }`;
const uTm = { value: 0 };
const patch = (m: THREE.Material, kind: "fur" | "ink" | "depth", w = 0) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uTm = uTm;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + DEF);
    if (kind === "fur")
      s.vertexShader = s.vertexShader
        .replace(
          "#include <beginnormal_vertex>",
          "vec3 hP = position; vec3 objectNormal = normal; hop(hP, objectNormal); vC = mix(iCol, aC, aP.y); vO = position;",
        )
        .replace("#include <begin_vertex>", "vec3 transformed = hP;");
    else
      s.vertexShader = s.vertexShader.replace(
        "#include <begin_vertex>",
        `vec3 transformed = position; vec3 hN = normal; hop(transformed, hN); ${w ? `transformed += normalize(hN)*${w.toFixed(4)};` : ""}`,
      );
    if (kind === "fur")
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>\nvarying vec3 vC; varying vec3 vO;
      float rh(vec3 p){ p = fract(p*0.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); } float rn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f); return mix(mix(mix(rh(i),rh(i+vec3(1,0,0)),f.x),mix(rh(i+vec3(0,1,0)),rh(i+vec3(1,1,0)),f.x),f.y),mix(mix(rh(i+vec3(0,0,1)),rh(i+vec3(1,0,1)),f.x),mix(rh(i+vec3(0,1,1)),rh(i+vec3(1,1,1)),f.x),f.y),f.z); }`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
        { float dk = step(dot(vC, vec3(1.0)), 0.12); float st = rn(vO*vec3(150.0,120.0,34.0))*0.6 + rn(vO*vec3(60.0,60.0,18.0))*0.4; diffuseColor.rgb = vC*mix(0.80 + 0.36*st, 1.0, dk); }`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
        { float rim = pow(clamp(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 2.6); float fz = 0.6 + 0.8*rn(vO*110.0); totalEmissiveRadiance += vC*rim*fz*0.20; }`,
        );
  };
  m.customProgramCacheKey = () => "rab3" + kind + w;
  return m;
};
let G: { hi: THREE.BufferGeometry; lo: THREE.BufferGeometry } | null = null;
export type Rab = {
  p: V3;
  yaw: number;
  s?: number;
  ph?: number;
  amt?: number;
  ear?: number;
  sit?: number;
  pitch?: number;
  roll?: number;
  coat?: number;
};
const D = new THREE.Object3D();
D.rotation.order = "YXZ";
export class Herd {
  root = new THREE.Group();
  n = 0;
  private im: THREE.InstancedMesh;
  private ik: THREE.InstancedMesh;
  private a: THREE.InstancedBufferAttribute;
  private c: THREE.InstancedBufferAttribute;
  constructor(
    public max: number,
    hi = false,
  ) {
    G ??= { hi: geo(true), lo: geo(false) };
    const g = (hi ? G.hi : G.lo).clone();
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    this.c = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    g.setAttribute("iA", this.a);
    g.setAttribute("iCol", this.c);
    this.im = new THREE.InstancedMesh(
      g,
      patch(new THREE.MeshStandardMaterial({ roughness: 0.86 }), "fur"),
      max,
    );
    this.im.castShadow = this.im.receiveShadow = true;
    this.im.customDepthMaterial = patch(
      new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }),
      "depth",
    );
    const im = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
    im.userData.noTint = true;
    this.ik = new THREE.InstancedMesh(g, patch(im, "ink", hi ? 0.0075 : 0.01), max);
    this.ik.instanceMatrix = this.im.instanceMatrix;
    this.im.frustumCulled = this.ik.frustumCulled = false;
    this.ik.userData.ink = true;
    this.root.add(this.im, this.ik);
  }
  begin(t: number) {
    this.n = 0;
    uTm.value = t;
    this.root.visible = true;
  }
  add(r: Rab) {
    if (this.n >= this.max) return;
    const i = this.n++,
      amt = r.amt ?? 0,
      ph = (((r.ph ?? 0) % 1) + 1) % 1,
      s = r.s ?? 1,
      air = Math.max(0, Math.sin(ph * 2 * PI)) * amt;
    D.position.set(r.p[0], r.p[1] + air * 0.21 * s, r.p[2]);
    D.rotation.set(
      (r.pitch ?? 0) - Math.cos(ph * 2 * PI) * 0.3 * amt * (ph < 0.5 ? 1 : 0.35),
      r.yaw,
      r.roll ?? 0,
    );
    D.scale.setScalar(s);
    D.updateMatrix();
    this.im.setMatrixAt(i, D.matrix);
    this.a.setXYZW(i, ph, amt, (r.ear ?? 0.06) + amt * 0.65, r.sit ?? 0);
    const c = COATS[r.coat ?? Math.floor(rnd(i * 5.7 + 2) * COATS.length)],
      v = 0.94 + rnd(i * 3.1) * 0.12;
    this.c.setXYZ(i, c.r * v, c.g * v, c.b * v);
  }
  end() {
    this.im.count = this.ik.count = this.n;
    this.root.visible = this.n > 0;
    this.im.instanceMatrix.needsUpdate = this.a.needsUpdate = this.c.needsUpdate = true;
  }
}
