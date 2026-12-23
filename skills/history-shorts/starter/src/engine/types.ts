import type * as THREE from "three";
import type { V3 } from "../characters/parts";
import type { LookModeId } from "../look";
import type { Atmos } from "../world/air";
import type { Clouds } from "../world/clouds";

/** Everything one frame of a shot needs. Return this from `World.frame()`. */
export type Frame = {
  pos: V3;
  look: V3;
  fov: number;
  mode: LookModeId;
  /** Direction towards the sun. Keep it constant inside a shot. */
  sun: V3;
  sunI?: number;
  /** Half-size in metres of the shadowed area. Smaller = crisper shadows. */
  shadow?: number;
  /** Centre of the shadowed area. Defaults to `look`. */
  focus?: V3;
  /** Ambient-occlusion radius in metres. */
  ao?: number;
  fog?: { color: string; near: number; far: number };
  air: Atmos | null;
};

export type ShotInfo = { id: string; a: number; b: number };

export interface World {
  root: THREE.Group;
  clouds: Clouds;
  /** Pose the whole scene for global frame `f` and return its camera and light. Must depend on `f` only. */
  frame(shot: ShotInfo, f: number): Frame;
}

/** Written by tools/timeline.py. All times are frames at 30 fps. */
export type Timeline = {
  total: number;
  words: [text: string, start: number, end: number][];
  shots: [id: string, start: number, end: number][];
  lines: { who: string; a: number; b: number }[];
};
