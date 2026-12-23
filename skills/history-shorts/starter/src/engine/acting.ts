// Small acting helpers: camera easing, stock poses, blinks, lip sync and putting props in hands.
import * as THREE from "three";
import { FACE0, MOUTHS, mixFace, type Face } from "../characters/face";
import { GRIPS, clamp, sstep, type V3 } from "../characters/parts";
import type { PPose } from "../characters/person";
import type { Officer } from "../characters/officer";
import type { Timeline } from "./types";

/** Camera move that starts fast and settles: 0 to 1 over `frames` (use 15-45), then holds. */
export const burst = (localFrame: number, frames: number) => 1 - Math.pow(1 - clamp(localFrame / frames), 3);
export const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const face = (o: Partial<Face>): Face => ({ ...FACE0, ...o });
/** 1 = eyes shut. Give each character its own seed so nobody blinks together. */
export const blink = (f: number, seed = 0) => Math.max(0, 1 - Math.abs(((f + seed * 37) % 96) - 5) / 3);

export const STAND: Partial<PPose> = { l: [-0.33, 0.86, 0.16], r: [0.33, 0.86, 0.16] };
export const HANDS_BACK: Partial<PPose> = { l: [-0.2, 0.98, -0.3], r: [0.2, 0.98, -0.3], gl: GRIPS.fist, gr: GRIPS.fist };
export const HAND_IN_COAT: Partial<PPose> = { l: [-0.2, 0.98, -0.3], r: [0.02, 1.13, 0.215], gl: GRIPS.fist, gr: GRIPS.fist, rollR: 1.7 };
/** Run cycle. Advance `phase` by about 15 per second for a panicked sprint. */
export const run = (phase: number, k = 1): Partial<PPose> => {
  const s = Math.sin(phase), c = Math.cos(phase);
  return {
    fl: [-0.11, 0.04 + Math.max(0, c) * 0.3 * k, s * 0.4 * k], fr: [0.11, 0.04 + Math.max(0, -c) * 0.3 * k, -s * 0.4 * k],
    l: [-0.4, 1.08 + 0.1 * Math.abs(s), 0.16 - s * 0.34], r: [0.4, 1.08 + 0.1 * Math.abs(s), 0.16 + s * 0.34],
    gl: GRIPS.fist, gr: GRIPS.fist, lean: 0.2 * k, bob: Math.abs(c) * 0.055, sway: s * 0.03, turn: s * 0.12,
  };
};

/** Mouth keys for one spoken line, derived from its words. */
export const lipKeys = (t: Timeline, line: { a: number; b: number }): [string, number][] => {
  const keys: [string, number][] = [["rest", line.a - 4]];
  for (const [text, a, e] of t.words) {
    if (a < line.a - 2 || a >= line.b) continue;
    const s = text.toLowerCase().replace(/[^a-z]/g, "").replace(/e$/, "");
    const m = [...s.matchAll(/[aeiouy]|[mbp]|[fv]|l/g)].map(([c]) => (c === "y" ? "i" : "bp".includes(c) ? "m" : c === "v" ? "f" : c));
    const shapes = m.length ? m : ["a"], step = Math.max(2.5, (e - a) / shapes.length);
    for (let i = 0; i * step < Math.max(1, e - a); i++) if (shapes[i]) keys.push([shapes[i], a + i * step]);
    keys.push(["rest", e]);
  }
  return keys.sort((p, q) => p[1] - q[1]);
};
/** Mouth shape for frame `f`. Spread it into a face: `face({ ...talk(keys, f), wideEye: 1 })`. */
export const talk = (keys: [string, number][], f: number): Partial<Face> => {
  let k = 0;
  while (k + 1 < keys.length && keys[k + 1][1] <= f) k++;
  const from = mixFace(FACE0, MOUTHS[keys[Math.max(0, k - 1)][0]], 1);
  const { open, wide, round } = mixFace(from, MOUTHS[keys[k][0]], sstep(0, 2.4, f - keys[k][1] + 0.6));
  return { open, wide, round };
};

export const show = <T extends THREE.Object3D>(o: T, p?: V3, r?: V3, s?: number) => {
  o.visible = true;
  if (p) o.position.set(...p);
  if (r) o.rotation.set(...r);
  if (s !== undefined) o.scale.setScalar(s);
  return o;
};
/** Place a character, then set body and face. `t` is seconds (drives cloth and hair). */
export const act = (who: Officer, p: V3, turn: number, pose: Partial<PPose>, f: Face, t: number) => {
  show(who.root, p, [0, turn, 0]);
  who.setPose({ ...(STAND as PPose), ...pose }, t);
  who.setFace(f);
};
/** Put a prop in a hand (0 = left, 1 = right). Call after `act`. */
export const inHand = (o: THREE.Object3D, who: Officer, hand: 0 | 1, offset: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) => {
  who.root.updateMatrixWorld(true);
  o.visible = true;
  o.position.copy(who.hands[hand].grip.localToWorld(new THREE.Vector3(...offset)));
  o.quaternion.copy(who.root.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)));
};
