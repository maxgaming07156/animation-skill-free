// Light + colour modes for the shared look (v2 PBR rules + the Vasa colour ideas).
// All sky / fog / halo colours are ON-SCREEN targets: LookRig writes them through untone() so they land as authored
// under the Neutral tone map. Light colours/intensities are physical inputs (not inverted).
import type { GradeParams } from "./grade";

type C3 = [number, number, number];
export type LookModeId = "day" | "sunset" | "dawn" | "interior" | "night";

export type LookMode = {
  /** sun: "world" = fixed az/el in world space (deg, az 0 = +Z, 90 = +X); "camera" = az measured from the shot
   *  camera's forward axis (0 = straight ahead = backlight), frozen per shot */
  sun: { frame: "world" | "camera"; az: number; el: number; color: string; intensity: number };
  sunDisc: boolean;                 // HDR disc sprite + additive halo in the sky (and in the reflections)
  discColor: C3;                    // linear HDR (> 1 so bloom picks it up)
  haloColor: string;                // on-screen tint of the 24 deg halo
  ambient: { color: string; intensity: number };              // v2: 0.18-0.32
  hemi: { sky: string; ground: string; intensity: number };    // v2: 0.28-0.40
  shadeTint: C3;                    // coloured-shadow strength per channel (linear)
  shadeMix: number;                 // 0..1: how far the sky fill in shade is pulled to the tint hue (keeps brightness)
  sky: { c: string[]; e: number[] } | null;                    // 5 stops by elevation (deg); null = interior (no dome)
  fog: { color: string; near: number; far: number } | null;    // colour = horizon stop
  envIntensity: number;             // v2: 0.45-0.52
  grade: GradeParams;
};

// ---- grade presets (after tone mapping). Curve knots at x = 0,.1,.25,.5,.75,.9,1; tints are (Cb, Cr) offsets ----
// cool shadows = +Cb (towards blue), warm highlights = -Cb / +Cr (towards orange)
const GRADE_DAY: GradeParams = {
  ky: [0, 0.1, 0.28, 0.6, 0.835, 0.945, 1], sat: [1.0, 1.05, 1.0],
  tintS: [0.01, 0.002], tintM: [0, 0], tintH: [-0.006, 0.003], vig: [0.12, 0.45],
};
const GRADE_SUNSET: GradeParams = {
  ky: [0, 0.09, 0.245, 0.54, 0.8, 0.93, 1], sat: [1.0, 1.12, 1.15],
  tintS: [0.02, 0.002], tintM: [0, 0], tintH: [-0.012, 0.006], vig: [0.2, 0.4],
};
const GRADE_INTERIOR: GradeParams = {
  ky: [0, 0.095, 0.265, 0.57, 0.82, 0.94, 1], sat: [1.0, 1.06, 1.05],
  tintS: [0.008, 0.002], tintM: [0, 0], tintH: [-0.008, 0.004], vig: [0.16, 0.42],
};
const GRADE_NIGHT: GradeParams = {
  ky: [0, 0.08, 0.23, 0.52, 0.8, 0.93, 1], sat: [0.95, 1.0, 1.05],
  tintS: [0.02, -0.004], tintM: [0.006, 0], tintH: [-0.01, 0.006], vig: [0.22, 0.38],
};

export const LOOK_MODES: Record<LookModeId, LookMode> = {
  day: {
    sun: { frame: "world", az: 135, el: 48, color: "#fff3e0", intensity: 3.0 },
    sunDisc: false, discColor: [6, 5.6, 5], haloColor: "#fff4e0",
    ambient: { color: "#9fb8ff", intensity: 0.22 },
    hemi: { sky: "#9fb8ff", ground: "#6c5c8c", intensity: 0.34 },
    shadeTint: [0.1, 0.11, 0.2],
    shadeMix: 0.3,
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    fog: { color: "#b8d0ec", near: 25, far: 300 },
    envIntensity: 0.5,
    grade: GRADE_DAY,
  },
  sunset: {
    sun: { frame: "camera", az: 6, el: 7, color: "#ff9a50", intensity: 3.3 },
    sunDisc: true, discColor: [6, 4.4, 2.4], haloColor: "#ffcf9e",
    ambient: { color: "#d8b0b8", intensity: 0.24 },
    hemi: { sky: "#d8b0b8", ground: "#6a4a70", intensity: 0.34 },
    shadeTint: [0.06, 0.05, 0.16],
    shadeMix: 0.5,
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    fog: { color: "#ffc47c", near: 50, far: 380 },
    envIntensity: 0.5,
    grade: GRADE_SUNSET,
  },
  dawn: {
    sun: { frame: "camera", az: 6, el: 7, color: "#ffc890", intensity: 3.0 },
    sunDisc: true, discColor: [6, 5.0, 3.4], haloColor: "#ffe0bc",
    ambient: { color: "#b8c0e0", intensity: 0.24 },
    hemi: { sky: "#b8c0e0", ground: "#5e5878", intensity: 0.34 },
    shadeTint: [0.06, 0.06, 0.16],
    shadeMix: 0.45,
    sky: { c: ["#ffd29a", "#f4c09a", "#d8a8a8", "#a894b4", "#6f7fae"], e: [0, 4, 10, 20, 40] },
    fog: { color: "#ffd29a", near: 50, far: 380 },
    envIntensity: 0.48,
    grade: GRADE_SUNSET,
  },
  interior: {
    sun: { frame: "world", az: 150, el: 40, color: "#ffe6c4", intensity: 2.9 },
    sunDisc: false, discColor: [5, 4.4, 3.6], haloColor: "#ffe6c4",
    ambient: { color: "#c8b8a8", intensity: 0.26 },
    hemi: { sky: "#e8d8c4", ground: "#5a4a40", intensity: 0.32 },
    shadeTint: [0.08, 0.07, 0.09],
    shadeMix: 0.15,
    sky: null, fog: null,
    envIntensity: 0.46,
    grade: GRADE_INTERIOR,
  },
  night: {
    sun: { frame: "world", az: 210, el: 35, color: "#a8c0ff", intensity: 2.8 },
    sunDisc: false, discColor: [3, 3.4, 4.4], haloColor: "#a8c0ff",
    ambient: { color: "#4a5a8a", intensity: 0.2 },
    hemi: { sky: "#5a6ea8", ground: "#1c1a2a", intensity: 0.3 },
    shadeTint: [0.04, 0.06, 0.14],
    shadeMix: 0.45,
    sky: { c: ["#2a3a6a", "#22305a", "#1a2448", "#121a36", "#0a1024"], e: [0, 4, 10, 20, 40] },
    fog: { color: "#2a3a6a", near: 30, far: 300 },
    envIntensity: 0.45,
    grade: GRADE_NIGHT,
  },
};

