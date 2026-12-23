// Soft painted clouds that drift around the camera.
import * as THREE from "three";
import { hash, canvasTex } from "./textures";
import { untone, type LookModeId } from "../look";
const rng = (seed: number) => {
  let s = (Math.floor(seed * 9301) % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

const cloudTex = (seed: number) =>
  canvasTex(512, 256, (c) => {
    const r = rng(seed);
    c.clearRect(0, 0, 512, 256);
    const lobes: [number, number, number][] = [];
    const n = 9 + Math.floor(r() * 6);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      lobes.push([
        60 + t * 392 + (r() - 0.5) * 30,
        175 - Math.sin(t * Math.PI) * (50 + r() * 50) - r() * 20,
        36 + Math.sin(t * Math.PI) * 50 + r() * 22,
      ]);
    }
    // shadow side first (grey-blue base), then sunlit tops
    for (const [x, y, rr] of lobes) {
      const g = c.createRadialGradient(x, y + rr * 0.25, 0, x, y + rr * 0.25, rr);
      g.addColorStop(0, "rgba(196,206,222,0.95)");
      g.addColorStop(0.7, "rgba(196,206,222,0.85)");
      g.addColorStop(1, "rgba(196,206,222,0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y + rr * 0.25, rr, 0, Math.PI * 2);
      c.fill();
    }
    for (const [x, y, rr] of lobes) {
      const g = c.createRadialGradient(x - rr * 0.2, y - rr * 0.3, 0, x, y, rr * 0.95);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.6, "rgba(250,250,252,0.9)");
      g.addColorStop(1, "rgba(240,244,250,0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, rr * 0.95, 0, Math.PI * 2);
      c.fill();
    }
    // flat base fade
    const fade = c.createLinearGradient(0, 180, 0, 230);
    fade.addColorStop(0, "rgba(0,0,0,0)");
    fade.addColorStop(1, "rgba(0,0,0,1)");
    c.globalCompositeOperation = "destination-out";
    c.fillStyle = fade;
    c.fillRect(0, 180, 512, 76);
    c.globalCompositeOperation = "source-over";
  });

const CLOUD_TINT: Record<LookModeId, string> = {
  day: "#ffffff",
  sunset: "#ffc8a8",
  dawn: "#ffe0d0",
  interior: "#ffffff",
  night: "#5a6a90",
};

export class Clouds {
  root = new THREE.Group();
  private items: { s: THREE.Sprite; az: number; el: number; w: number; spd: number }[] = [];
  constructor(n = 16) {
    const texs = [1, 2, 3, 4].map((k) => cloudTex(k * 7));
    for (let i = 0; i < n; i++) {
      const m = new THREE.SpriteMaterial({
        map: texs[i % 4],
        transparent: true,
        depthWrite: false,
        fog: false,
        color: "#ffffff",
      });
      const s = new THREE.Sprite(m);
      s.renderOrder = -7;
      s.frustumCulled = false;
      this.root.add(s);
      this.items.push({
        s,
        az: (i / n) * Math.PI * 2 + hash(i) * 0.4,
        el: 0.05 + hash(i + 3) * 0.32,
        w: 0.35 + hash(i + 5) * 0.45,
        spd: 0.0006 + hash(i + 7) * 0.0006,
      });
    }
  }
  update(cam: THREE.Camera, f: number, mode: LookModeId) {
    this.root.visible = mode !== "interior";
    const c = untone(CLOUD_TINT[mode]);
    const R = 800;
    for (const it of this.items) {
      const az = it.az + f * it.spd,
        el = it.el;
      it.s.position.set(
        cam.position.x + Math.sin(az) * Math.cos(el) * R,
        cam.position.y + Math.sin(el) * R,
        cam.position.z + Math.cos(az) * Math.cos(el) * R,
      );
      const w = 2 * R * Math.tan(it.w / 2);
      it.s.scale.set(w, w * 0.5, 1);
      (it.s.material as THREE.SpriteMaterial).color.copy(c);
      (it.s.material as THREE.SpriteMaterial).opacity = mode === "sunset" || mode === "dawn" ? 0.85 : 0.95;
    }
  }
}
