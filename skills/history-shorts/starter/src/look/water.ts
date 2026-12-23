// Look water: MeshPhysicalMaterial (roughness ~0.1, metalness 0) + slowly scrolling ripple normal map. The real sky
// reflection comes from scene.environment (LookRig's PMREM sky), so at sunset it reflects orange/violet with the
// physical Fresnel rise at grazing angles. Sparse crest/glint marks scroll on top for a readable surface
// (smooth fades only: no flicker).
import * as THREE from "three";
import type { LookModeId } from "./modes";
import { untone } from "./untone";

export const WATER_COLORS: Record<LookModeId, { base: string; glint: string; glintK: number }> = {
  day: { base: "#167fb2", glint: "#ffffff", glintK: 0.9 },
  sunset: { base: "#1e3a6e", glint: "#ffe2b0", glintK: 1.4 },
  dawn: { base: "#24406e", glint: "#fff0d0", glintK: 1.2 },
  interior: { base: "#2a4a5a", glint: "#ffffff", glintK: 0.6 },
  night: { base: "#0e1a36", glint: "#c8d8ff", glintK: 0.7 },
};

/** tileable ripple normal map: many waves in random directions with integer frequency vectors (=> seamless, no grid) */
const rippleNormalTex = (size = 512) => {
  const h = new Float32Array(size * size);
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const waves: [number, number, number, number][] = [];
  while (waves.length < 18) {
    const fx = Math.round((rnd() - 0.5) * 28),
      fy = Math.round((rnd() - 0.5) * 28),
      k = Math.hypot(fx, fy);
    if (k < 3 || k > 15) continue;
    waves.push([fx, fy, 1 / k, rnd() * Math.PI * 2]);
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let v = 0;
      for (const [fx, fy, a, p] of waves) v += a * Math.sin((2 * Math.PI * (fx * x + fy * y)) / size + p);
      h[y * size + x] = v;
    }
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d")!;
  const img = g.createImageData(size, size);
  const k = 3.0;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const xl = h[y * size + ((x - 1 + size) % size)],
        xr = h[y * size + ((x + 1) % size)];
      const yu = h[((y - 1 + size) % size) * size + x],
        yd = h[((y + 1) % size) * size + x];
      const n = new THREE.Vector3((xl - xr) * k, (yu - yd) * k, 1).normalize();
      const i = (y * size + x) * 4;
      img.data[i] = (n.x * 0.5 + 0.5) * 255;
      img.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
      img.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};

const glintTex = () => {
  const cv = document.createElement("canvas");
  cv.width = 128;
  cv.height = 32;
  const g = cv.getContext("2d")!;
  const gr = g.createRadialGradient(64, 16, 0, 64, 16, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.35, "rgba(255,255,255,0.6)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.save();
  g.scale(1, 0.25);
  g.fillRect(0, 0, 128, 128);
  g.restore();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export class LookWater {
  group = new THREE.Group();
  mat: THREE.MeshPhysicalMaterial;
  private normal = rippleNormalTex();
  private glints: THREE.InstancedMesh;
  private seeds: { x: number; z: number; s: number; ph: number }[] = [];
  private tmp = new THREE.Object3D();

  constructor(w: number, d: number, nGlints = 220) {
    this.normal.repeat.set(w / 9, d / 9);
    this.normal.rotation = 0.47; // off-axis: ripples never line up with piers or the frame
    this.mat = new THREE.MeshPhysicalMaterial({
      color: "#1e3a6e",
      roughness: 0.1,
      metalness: 0,
      normalMap: this.normal,
      normalScale: new THREE.Vector2(0.25, 0.25),
      envMapIntensity: 1.0,
      clearcoat: 0,
      ior: 1.33,
      specularIntensity: 1,
    });
    // shadeTint.ts: inside cast shadow the sky REFLECTION is cooled too (shadowed water reads blue-violet, not mauve)
    this.mat.defines = { ...(this.mat.defines ?? {}), LOOK_TINT_SPEC: "" };
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 1, 1), this.mat);
    plane.rotation.x = -Math.PI / 2;
    plane.receiveShadow = true;
    this.group.add(plane);
    const gm = new THREE.MeshBasicMaterial({
      map: glintTex(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: true,
      toneMapped: true,
    });
    this.glints = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.25), gm, nGlints);
    this.glints.frustumCulled = false;
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < nGlints; i++)
      this.seeds.push({
        x: (rnd() - 0.5) * w,
        z: (rnd() - 0.5) * d,
        s: 0.5 + rnd() * 1.4,
        ph: rnd() * Math.PI * 2,
      });
    this.group.add(this.glints);
  }

  /** t = seconds; colours per mode (glints are additive HDR so the brightest ones touch the bloom) */
  update(t: number, mode: LookModeId, cam: THREE.Camera) {
    const C = WATER_COLORS[mode];
    this.mat.color.set(C.base);
    this.normal.offset.set(t * 0.012, t * 0.02);
    const gm = this.glints.material as THREE.MeshBasicMaterial;
    untone(C.glint, gm.color).multiplyScalar(C.glintK);
    const yaw = Math.atan2(cam.position.x - this.group.position.x, cam.position.z - this.group.position.z);
    for (let i = 0; i < this.seeds.length; i++) {
      const g = this.seeds[i];
      const a = 0.5 + 0.5 * Math.sin(t * 0.9 + g.ph); // slow swell, never a hard blink
      const sc = g.s * (0.35 + 0.65 * a * a);
      this.tmp.position.set(g.x + Math.sin(t * 0.3 + g.ph) * 0.6, 0.02, g.z + t * 0.25);
      this.tmp.rotation.set(-Math.PI / 2, 0, yaw + Math.PI / 2);
      this.tmp.scale.set(sc, sc, sc);
      this.tmp.updateMatrix();
      this.glints.setMatrixAt(i, this.tmp.matrix);
    }
    this.glints.instanceMatrix.needsUpdate = true;
  }
}
