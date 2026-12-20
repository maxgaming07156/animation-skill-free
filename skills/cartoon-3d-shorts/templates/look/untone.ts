// Tone-map inversion for the PBR-Neutral tone map (Khronos), ported from the Vasa short (shade.ts).
// The composer ends in Neutral tone mapping, so a colour written into the scene is NOT what lands on screen
// (toe: -0.04 linear offset, shoulder above 0.76). Self-lit things whose on-screen colour is authored (sky stops,
// fog, sun halo) are written as untone(hex): the linear value that the Neutral curve maps onto that hex.
import * as THREE from "three";

const neutral = (c: number[]) => {
  const x = Math.min(c[0], c[1], c[2]), off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  const v = c.map((k) => k - off), peak = Math.max(v[0], v[1], v[2]), S = 0.76;
  if (peak < S) return v;
  const d = 1 - S, np = 1 - (d * d) / (peak + d - S), g = 1 - 1 / (0.15 * (peak - np) + 1);
  return v.map((k) => ((k * np) / peak) * (1 - g) + np * g);
};

/** Forward Neutral tone map on a linear colour (for checks / tests). */
export const toneNeutral = (c: THREE.Color, out = new THREE.Color()) => {
  const y = neutral([c.r, c.g, c.b]);
  return out.setRGB(y[0], y[1], y[2]);
};

/** Linear scene value that the Neutral tone map (exposure 1) turns into the given on-screen colour (sRGB hex). */
export const untone = (target: THREE.ColorRepresentation, out = new THREE.Color()) => {
  const t = new THREE.Color(target); // linear working space
  const tt = [t.r, t.g, t.b].map((k) => Math.min(k, 0.985));
  let c = tt.slice();
  for (let i = 0; i < 60; i++) {
    const y = neutral(c);
    c = c.map((k, j) => Math.max(0, k + (tt[j] - y[j])));
  }
  return out.setRGB(c[0], c[1], c[2]);
};
