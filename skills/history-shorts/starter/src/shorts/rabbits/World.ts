// Example short: Napoleon and the rabbits (1807). Four shots that show a crane, a chase, a spoken close-up and an ending gag.
import * as THREE from "three";
import { CAST, Officer, napoleonHat } from "../../characters/officer";
import { GRIPS, clamp, rnd, sstep } from "../../characters/parts";
import { Herd } from "../../characters/rabbit";
import { HAND_IN_COAT, act, blink, burst, face, lipKeys, run, show, talk } from "../../engine/acting";
import type { Frame, ShotInfo, Timeline, World } from "../../engine/types";
import { Clouds } from "../../world/clouds";
import { Hutch, cabbage } from "../../world/hunt";
import { Meadow, groundY } from "../../world/meadow";

const DAY: Pick<Frame, "mode" | "sun" | "fog" | "air"> = {
  mode: "day",
  sun: [-0.55, 0.6, 0.58],
  fog: { color: "#c2d8ea", near: 40, far: 330 },
  air: { den: 0.01, top: 2, soft: 2.5, far: 80, sun: 1.1, amb: "#a8bccc", lit: "#ffe8c0" },
};

export class RabbitsWorld implements World {
  root = new THREE.Group();
  clouds = new Clouds(15);
  private meadow = new Meadow();
  private napoleon = new Officer(CAST.napoleon);
  private berthier = new Officer(CAST.berthier);
  private crowd = new Herd(700);
  private heroes = new Herd(90, true);
  private hat = napoleonHat();
  private hutches = [new Hutch(0), new Hutch(1), new Hutch(2)];
  private cabbages = [cabbage(0.75, 1), cabbage(0.8, 2)];
  private lips: [string, number][];

  constructor(timeline: Timeline) {
    this.lips = lipKeys(timeline, timeline.lines[0]);
    this.root.add(this.meadow.root, this.clouds.root, ...this.changing());
  }

  private changing(): THREE.Object3D[] {
    return [this.napoleon.root, this.berthier.root, this.crowd.root, this.heroes.root, this.hat, ...this.hutches.map((h) => h.root), ...this.cabbages];
  }

  /** Rabbits run the way the camera sees them coming. The nearest ones use the detailed model. */
  private stampede(t: number, count: number, leaderZ: number) {
    this.crowd.begin(t);
    this.heroes.begin(t);
    for (let i = 0; i < count; i++) {
      const depth = Math.pow(rnd(i * 1.7), 0.8);
      const x = (rnd(i + 0.3) - 0.5) * (4.5 + depth * 38) + 0.2 * Math.sin(t * 3 + i);
      const z = leaderZ - 0.85 - depth * 44 + 0.3 * Math.sin(t * 2 + i);
      const herd = z > leaderZ - 6.5 ? this.heroes : this.crowd;
      herd.add({ p: [x, groundY(x, z), z], yaw: 0.1 * Math.sin(t * 5 + i), s: 0.92 * (0.82 + rnd(i + 0.4) * 0.36), ph: t * 2.7 * (0.9 + rnd(i) * 0.2) + rnd(i * 2.2), amt: 1, coat: Math.floor(rnd(i * 4.4) * 7) });
    }
    this.crowd.end();
    this.heroes.end();
  }

  frame({ id, a }: ShotInfo, f: number): Frame {
    const lf = f - a, t = f / 30, breath = Math.sin(t * 2.3) * 0.004;
    const { napoleon: N, berthier: B } = this;
    this.changing().forEach((o) => (o.visible = false));
    N.hat.visible = true;

    switch (id) {
      case "proud": {
        const e = burst(lf, 36), z = 1.5, y = groundY(0, z), smirk = sstep(30, 42, lf);
        act(N, [0, y, z], 0.1, { ...HAND_IN_COAT, bob: breath, yaw: -0.28 + 0.22 * sstep(8, 30, lf), pitch: -0.1, brow: 0.35, browSkew: 0.35 * smirk }, face({ smile: 0.35 + 0.3 * smirk, lid: 0.3 + blink(f - 24) * 0.7, low: 0.22, lookX: -0.2 }), t);
        const by = groundY(-1.05, -0.9);
        act(B, [-1.05, by, -0.9], 0.35, { bob: -breath, yaw: 0.2, pitch: 0.05 }, face({ smile: 0.55, lid: 0.2 + blink(f, 2) * 0.7, lookX: 0.6 }), t);
        this.hutches.forEach((h, i) => show(h.root, [1.35 + (i % 2) * 0.12, groundY(1.3, -1.6) + (i === 2 ? 0.92 : 0), -1.4 - (i % 2) * 1.2], [0, -0.4, 0]));
        return { ...DAY, pos: [0, y + 1.05 + 0.09 * e, z + 6.6 - 1.2 * e], look: [-0.1, y + 1.2 + 0.05 * e, z], fov: 34, shadow: 9, focus: [0, 1, 0] };
      }
      case "chase": {
        const z = -4.4 + (lf / 30) * 1.9, x = 0.1 * Math.sin(t * 6), wave = 0.16 * Math.sin(t * 17);
        act(N, [x, groundY(x, z), z], 0, { ...run(t * 15), l: [-0.62, 1.55 + wave, 0.12], r: [0.62, 1.55 - wave, 0.12], gl: GRIPS.open, gr: GRIPS.open, yaw: 0.2 * Math.sin(t * 7), brow: 0.95, browTilt: -0.35 }, face({ open: 0.95, wide: 0.6, round: 0.3, wideEye: 1, lid: 0, smile: -0.4 }), t);
        this.stampede(t, 620, z);
        return { ...DAY, pos: [0, 1.45, 6.6], look: [0, 1.25, 0], fov: 40, shadow: 15, focus: [0, 0, z - 4] };
      }
      case "line": {
        const y = groundY(0, 0);
        act(N, [0, y, 0], 0.12, { bob: breath, lean: 0.04, yaw: 0.12 * Math.sin(t * 1.4), brow: 0.8, browTilt: -0.3 }, face({ ...talk(this.lips, f), smile: -0.25, wideEye: 0.7, lid: blink(f, 1) * 0.9 }), t);
        this.heroes.begin(t);
        for (let i = 0; i < 26; i++) {
          const x = (rnd(i) - 0.5) * 5, z = -1.2 - rnd(i + 9) * 5;
          this.heroes.add({ p: [x, groundY(x, z), z], yaw: Math.atan2(-x, -z), sit: 0.75, ear: 0.1 * Math.max(0, Math.sin(t * 2 + i)), coat: i % 7, s: 0.95 });
        }
        this.heroes.end();
        return { ...DAY, pos: [0.15, y + 1.66, 3.9], look: [0, y + 1.55, 0], fov: 38, shadow: 7, focus: [0, 1, 0] };
      }
      default: {
        // "end": the winner wears the hat while the loser leaves
        const e = burst(lf, 40), y = groundY(0, 1.6), z = -4 - (lf / 30) * 3.2;
        act(N, [1.15, groundY(1.15, z), z], Math.PI, run(t * 15), face({}), t);
        N.hat.visible = false;
        this.heroes.begin(t);
        this.heroes.add({ p: [0, y, 1.6], yaw: 0.1, s: 1.5, sit: 0.85, ear: 0.05, coat: 0 });
        for (let i = 0; i < 16; i++) {
          const s = i % 2 ? 1 : -1, x = s * (0.75 + rnd(i) * 1.8), rz = 1.2 - rnd(i + 5) * 4;
          this.heroes.add({ p: [x, groundY(x, rz), rz], yaw: rnd(i) - 0.5, sit: 0.75, ear: 0.1 * clamp(Math.sin(t * 2 + i)), coat: i % 7, s: 0.95 });
        }
        this.heroes.end();
        show(this.hat, [0, y + 1.1, 1.56], [-0.2, 0.1, 0.05 * Math.sin(t * 2)], 0.5);
        this.cabbages.forEach((c, i) => show(c, [i ? 0.62 : -0.6, groundY(0.6, 2) + 0.18, 2.1], [0, i, 0]));
        return { ...DAY, pos: [0, y + 0.72 + 0.22 * e, 4.3 + 0.7 * e], look: [0, y + 0.62 + 0.1 * e, 1.6], fov: 38, shadow: 10, focus: [0, 0, 0] };
      }
    }
  }
}
