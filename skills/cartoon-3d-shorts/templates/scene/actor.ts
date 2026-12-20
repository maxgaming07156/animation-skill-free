// v3 3D Hybrid Character Rig: shaded 3D sphere head + capsule torso + articulated stick limbs + 2D line-art faces.
// Style targets: thick warm black-brown outlines (#2a2420), unlit cream face fill (#f4ecdc, faceFillMaterial),
// thick attitude eyebrows, big mouth with pink interior + tongue, head bob / squash on stressed syllables.
// 1930s Australian outfits: soldier khaki + slouch hat, Major (Sam Browne belt, peaked cap, walrus moustache),
// wheat farmer (shirt + braces + akubra), politician suit (+ bowler / slicked hair), official.
import * as THREE from "three";
import { faceFillMaterial } from "../../look";

export type Viseme = "closed" | "teeth_grid" | "open_d" | "narrow_open" | "shout_o" | "snarl" | "nervous" | "smile" | "frown" | "grin";
export type EyeStyle = "angry" | "shock" | "nervous" | "smug" | "squint" | "calm" | "happy" | "bored" | "sad" | "wink";
export type Outfit = "soldier" | "major" | "farmer" | "suit" | "suit_grey" | "official"
  | "peasant_w" | "peasant_w2" | "peasant_m" | "burgher" | "doctor" | "council" | "musician_a" | "musician_b" | "strongman"
  | "priest" | "guard" | "crier" | "bride" | "baker" | "carpenter"
  | "worker" | "overcoat" | "fireman" | "nurse" | "judge" | "newsboy" | "lady"
  | "infantry" | "hussar" | "officer" | "gunner" | "emperor" | "grenzer" | "trader_w" | "trader_m" | "janissary" | "historian"
  | "labcoat" | "scrubs" | "cardigan" | "pinstripe" | "gendarme" | "waiter";
export type Hat = "slouch" | "peaked" | "akubra" | "bowler" | "slick" | "bald" | "flatcap" | "none"
  | "coif" | "kerchief" | "bonnet" | "doctorcap" | "nightcap" | "hood" | "kettle" | "tonsure" | "wreath" | "bakercap" | "feathercap" | "curly"
  | "fedora" | "firehelmet" | "ladyhat" | "nursecap" | "wig"
  | "kaskett" | "bicorne" | "csako" | "kalpak" | "tricorne" | "bork" | "turban" | "fez" | "bun" | "ushanka" | "surgcap" | "headphones" | "kepi" | "homburg";

export type FaceSpec = {
  viseme: Viseme;
  eyes: EyeStyle;
  blink?: number;
  angerVein?: boolean;
  sweatDrop?: boolean;
  look?: number; // pupil offset -1..1 (left/right)
  zzz?: boolean;
  sparkle?: boolean;
  dust?: boolean; // dusty cheek smudges
  blush?: boolean; // rosy cheeks
  lashes?: boolean; // eyelashes (women)
  glasses?: boolean; // round spectacles
};

export type V3 = [number, number, number];
export type PoseSpec = {
  leanX?: number;
  leanZ?: number;
  turnY?: number;
  headYaw?: number;
  headPitch?: number;
  headRoll?: number;
  lElbow: V3;
  lHand: V3;
  rElbow: V3;
  rHand: V3;
  kneeBend?: number;
  hop?: number;
  lFoot?: V3; // explicit foot targets (dance kicks); knee is solved between hip and foot
  rFoot?: V3;
  skirtFlare?: number; // 0..1 extra skirt flare (spins / hops)
  walk?: number;
  walkAmp?: number;
  sit?: boolean; // seated (benches): legs forward, body lowered
};

export type ActorOpts = {
  outfit: Outfit;
  hat: Hat;
  mustache?: "walrus" | "thin" | "beard" | null;
  hair?: string;
  skirt?: string;      // long skirt / gown colour (women, doctors, council, priests)
  skirtLen?: number;   // hem height above the ground (default 0.12)
  lite?: boolean;      // 256 px face canvas (background extras)
  hose?: [string, string]; // particoloured hose (left, right) for musicians
  shoes?: string;
  bulk?: number;       // torso width scale (strongmen)
};

export const INK = "#2a2420";
const OUT = { torso: [1.13, 1.06, 1.13] as V3, head: [1.105, 1.06, 1.08] as V3 };

const BASE: Record<Outfit, string> = {
  soldier: "#8a7a52", major: "#7d6e48", farmer: "#5d7fa6", suit: "#2c2f3a", suit_grey: "#5a5c62", official: "#3d3a34",
  peasant_w: "#8a3a2e", peasant_w2: "#3e5a7a", peasant_m: "#7a6a4a", burgher: "#2e4a6a", doctor: "#1e1c22", council: "#9a1e22",
  musician_a: "#c8302a", musician_b: "#2a7a4a", strongman: "#6a4a2e", priest: "#1c1a1e", guard: "#8a8e94", crier: "#f0ece2",
  bride: "#4a6ab0", baker: "#efe8da", carpenter: "#8a6a3a",
  worker: "#e2dccb", overcoat: "#3a3632", fireman: "#1e2434", nurse: "#f4f2ec", judge: "#141216", newsboy: "#6a5e4e", lady: "#4a2e3a",
  infantry: "#ece8dc", hussar: "#2c4a8a", officer: "#f2eee4", gunner: "#6a5440", emperor: "#eef0ea", grenzer: "#6a4a32",
  trader_w: "#efe6d2", trader_m: "#e6dcc8", janissary: "#2a4a7a", historian: "#5a4a3e",
  labcoat: "#f4f4f0", scrubs: "#6aa894", cardigan: "#8a5a6a", pinstripe: "#2a2c36", gendarme: "#1e2848", waiter: "#1a1a1e",
};
const MEDIEVAL = new Set<Outfit>(["peasant_w", "peasant_w2", "peasant_m", "burgher", "doctor", "council", "musician_a", "musician_b", "strongman", "priest", "guard", "crier", "bride", "baker", "carpenter"]);

const outfitTex = (kind: Outfit) => {
  const cv = document.createElement("canvas");
  cv.width = 512; cv.height = 512;
  const g = cv.getContext("2d")!;
  const cx = 256;
  g.fillStyle = BASE[kind];
  g.fillRect(0, 0, 512, 512);
  // cloth weave + side shading
  for (let i = 0; i < 420; i++) { g.fillStyle = i % 2 ? "rgba(255,240,210,0.05)" : "rgba(0,0,0,0.06)"; g.fillRect((i * 97) % 512, (i * 61) % 512, 10, 4); }
  const fold = g.createLinearGradient(0, 0, 512, 0);
  fold.addColorStop(0, "rgba(0,0,0,0.22)"); fold.addColorStop(0.5, "rgba(255,235,200,0.08)"); fold.addColorStop(1, "rgba(0,0,0,0.22)");
  g.fillStyle = fold; g.fillRect(0, 0, 512, 512);
  g.lineJoin = "round"; g.lineCap = "round";
  g.strokeStyle = INK;
  const button = (x: number, y: number, r = 11, c = "#d8b45a") => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.lineWidth = 4; g.stroke(); };
  if (kind === "labcoat") {
    // 1960s lab coat: white, notched lapels open over a shirt + skinny tie, breast pocket with pens
    g.fillStyle = "#dfe6ea"; g.beginPath(); g.moveTo(cx - 70, 0); g.lineTo(cx, 200); g.lineTo(cx + 70, 0); g.closePath(); g.fill();
    g.fillStyle = "#2a3a5a"; g.beginPath(); g.moveTo(cx - 12, 20); g.lineTo(cx + 12, 20); g.lineTo(cx + 16, 190); g.lineTo(cx, 206); g.lineTo(cx - 16, 190); g.closePath(); g.fill(); g.lineWidth = 4; g.stroke();
    g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 100, 0); g.lineTo(cx - 8, 240); g.lineTo(cx - 8, 512); g.moveTo(cx + 100, 0); g.lineTo(cx + 8, 240); g.lineTo(cx + 8, 512); g.stroke();
    g.lineWidth = 5; g.strokeRect(cx - 190, 170, 80, 70); g.strokeRect(cx - 200, 340, 90, 80); g.strokeRect(cx + 110, 340, 90, 80);
    for (const [px, pc] of [[-178, "#2a5aa8"], [-160, "#c8302a"], [-142, "#1a1a1e"]] as const) { g.fillStyle = pc; g.fillRect(cx + px, 140, 9, 40); }
    for (let by = 280; by < 480; by += 70) button(cx + 30, by, 9, "#f8f8f6");
  } else if (kind === "scrubs") {
    // surgeon's scrubs: V-neck tunic, chest pocket
    g.fillStyle = "#4a8a76"; g.beginPath(); g.moveTo(cx - 60, 0); g.lineTo(cx, 120); g.lineTo(cx + 60, 0); g.closePath(); g.fill();
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 60, 0); g.lineTo(cx, 120); g.lineTo(cx + 60, 0); g.stroke();
    g.lineWidth = 5; g.strokeRect(cx - 180, 150, 80, 70);
  } else if (kind === "cardigan") {
    // grandma's cardigan over a floral blouse, big buttons
    g.fillStyle = "#f2e6d8"; g.beginPath(); g.moveTo(cx - 60, 0); g.lineTo(cx, 170); g.lineTo(cx + 60, 0); g.closePath(); g.fill();
    for (let i = 0; i < 14; i++) { g.fillStyle = ["#e87a8a", "#8ab8e0"][i % 2]; g.beginPath(); g.arc(cx - 40 + (i * 23) % 80, 20 + ((i * 37) % 120), 6, 0, 7); g.fill(); }
    g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 70, 0); g.lineTo(cx - 6, 200); g.lineTo(cx - 6, 512); g.moveTo(cx + 70, 0); g.lineTo(cx + 6, 200); g.lineTo(cx + 6, 512); g.stroke();
    g.strokeStyle = "rgba(60,30,40,0.35)"; g.lineWidth = 2; for (let y = 0; y < 512; y += 10) { g.beginPath(); g.moveTo(0, y); g.lineTo(cx - 70, y); g.moveTo(cx + 70, y); g.lineTo(512, y); g.stroke(); } g.strokeStyle = INK;
    for (let by = 230; by < 480; by += 70) button(cx + 26, by, 12, "#f2e2c0");
  } else if (kind === "gendarme") {
    // 1920s Paris gendarme: navy tunic, two rows of silver buttons, black belt, collar badge
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 50, 0); g.lineTo(cx, 60); g.lineTo(cx + 50, 0); g.stroke();
    for (const sx of [-1, 1]) for (let by = 120; by < 330; by += 60) button(cx + sx * 40, by, 10, "#d8dce4");
    g.fillStyle = "#141416"; g.fillRect(0, 340, 512, 34); g.strokeRect(-4, 340, 520, 34); button(cx, 357, 14, "#d8dce4");
    g.fillStyle = "#c8302a"; g.fillRect(cx - 120, 20, 30, 18); g.fillRect(cx + 90, 20, 30, 18);
  } else if (kind === "waiter") {
    // café waiter: black waistcoat over a white shirt, bow tie, long white apron
    g.fillStyle = "#f4f2ec"; g.beginPath(); g.moveTo(cx - 70, 0); g.lineTo(cx, 180); g.lineTo(cx + 70, 0); g.closePath(); g.fill();
    g.fillStyle = "#1a1a1e"; g.beginPath(); g.moveTo(cx - 30, 30); g.lineTo(cx, 44); g.lineTo(cx + 30, 30); g.lineTo(cx + 30, 62); g.lineTo(cx, 48); g.lineTo(cx - 30, 62); g.closePath(); g.fill();
    for (let by = 220; by < 330; by += 50) button(cx, by, 8, "#d8b45a");
    g.fillStyle = "#f4f2ec"; g.fillRect(cx - 170, 330, 340, 182); g.lineWidth = 5; g.strokeRect(cx - 170, 330, 340, 190);
  } else if (MEDIEVAL.has(kind)) {
    medievalOutfit(g, kind, cx, button);
  } else if (BOSTON.has(kind)) {
    bostonOutfit(g, kind, cx, button);
  } else if (ARMY.has(kind)) {
    armyOutfit(g, kind, cx, button);
  } else if (kind === "soldier" || kind === "major") {
    // 1930s khaki service tunic: open collar, four bellows pockets, brass buttons, belt (+ Sam Browne cross strap)
    g.fillStyle = "#6f633f";
    g.beginPath(); g.moveTo(cx - 95, 0); g.lineTo(cx, 120); g.lineTo(cx + 95, 0); g.closePath(); g.fill();
    g.fillStyle = kind === "major" ? "#c9b98a" : "#9a8a5e";
    g.beginPath(); g.moveTo(cx - 40, 0); g.lineTo(cx, 90); g.lineTo(cx + 40, 0); g.closePath(); g.fill();
    if (kind === "major") { g.fillStyle = "#3f4a2e"; g.beginPath(); g.moveTo(cx - 10, 10); g.lineTo(cx + 10, 10); g.lineTo(cx + 14, 95); g.lineTo(cx, 110); g.lineTo(cx - 14, 95); g.closePath(); g.fill(); }
    g.lineWidth = 7;
    g.beginPath(); g.moveTo(cx - 95, 0); g.lineTo(cx, 120); g.lineTo(cx + 95, 0); g.stroke();
    g.beginPath(); g.moveTo(cx, 120); g.lineTo(cx, 512); g.stroke();
    // red gorget patches (major) / rising-sun collar badges (soldier)
    for (const sx of [-1, 1]) {
      if (kind === "major") { g.fillStyle = "#b3261e"; g.fillRect(cx + sx * 66 - 18, 28, 36, 22); g.strokeRect(cx + sx * 66 - 18, 28, 36, 22); }
      else button(cx + sx * 66, 40, 10, "#c9a454");
    }
    for (const [px, py] of [[-110, 150], [110, 150], [-112, 380], [112, 380]]) {
      g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(cx + px - 52, py, 104, 84);
      g.lineWidth = 6; g.strokeRect(cx + px - 52, py, 104, 84);
      g.beginPath(); g.moveTo(cx + px - 56, py); g.lineTo(cx + px, py + 26); g.lineTo(cx + px + 56, py); g.stroke();
      button(cx + px, py + 16, 8);
    }
    for (const by of [150, 230, 440]) button(cx + 16, by);
    g.fillStyle = kind === "major" ? "#5a3a1e" : "#6b5a36"; g.fillRect(0, 312, 512, 40);
    g.lineWidth = 5; g.strokeRect(-4, 312, 520, 40);
    g.fillStyle = "#d8b45a"; g.fillRect(cx - 24, 314, 48, 36); g.strokeRect(cx - 24, 314, 48, 36);
    if (kind === "major") {
      g.strokeStyle = "#5a3a1e"; g.lineWidth = 26; g.beginPath(); g.moveTo(cx + 150, 0); g.lineTo(cx - 170, 320); g.stroke();
      g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + 163, 0); g.lineTo(cx - 157, 320); g.moveTo(cx + 137, 0); g.lineTo(cx - 183, 320); g.stroke();
      // medal ribbons
      ["#7a1f3a", "#2f6fb5", "#c9a454", "#2a7a3a"].forEach((c, i) => { g.fillStyle = c; g.fillRect(cx - 168 + i * 24, 112, 22, 16); });
    }
  } else if (kind === "farmer") {
    // faded blue work shirt, rolled collar, braces, patched pocket, dust
    g.fillStyle = "#e6dcc4"; g.beginPath(); g.moveTo(cx - 80, 0); g.lineTo(cx, 70); g.lineTo(cx + 80, 0); g.closePath(); g.fill();
    g.fillStyle = "#4a6a90";
    g.beginPath(); g.moveTo(cx - 90, 0); g.lineTo(cx - 20, 64); g.lineTo(cx - 70, 92); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(cx + 90, 0); g.lineTo(cx + 20, 64); g.lineTo(cx + 70, 92); g.closePath(); g.fill();
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx, 70); g.lineTo(cx, 512); g.stroke();
    for (const by of [120, 200, 280]) button(cx + 14, by, 8, "#efe6d2");
    g.strokeRect(cx - 160, 150, 90, 80); g.fillStyle = "#8a6a4a"; g.fillRect(cx - 150, 190, 40, 34);
    for (const sx of [-1, 1]) {
      g.fillStyle = "#6b3a22"; g.fillRect(cx + sx * 110 - 16, 0, 32, 512); g.lineWidth = 4; g.strokeRect(cx + sx * 110 - 16, -4, 32, 520);
      button(cx + sx * 110, 330, 10);
    }
    g.fillStyle = "#4a3a2a"; g.fillRect(0, 352, 512, 160);
    g.fillStyle = "rgba(150,90,50,0.25)"; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 131) % 512, 300 + ((i * 71) % 200), 12 + (i % 5) * 4, 0, Math.PI * 2); g.fill(); }
  } else {
    // suit: white shirt, tie, lapels, pocket square (MPs, official); pinstripe = Lustig's sharp 1920s suit
    if (kind === "pinstripe") { g.strokeStyle = "rgba(220,220,230,0.35)"; g.lineWidth = 2; for (let x = 6; x < 512; x += 22) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } g.strokeStyle = INK; }
    g.fillStyle = "#f2efe6"; g.beginPath(); g.moveTo(cx - 60, 0); g.lineTo(cx, 210); g.lineTo(cx + 60, 0); g.closePath(); g.fill();
    const tie = kind === "pinstripe" ? "#6a1a3a" : kind === "suit" ? "#8a1f2a" : kind === "suit_grey" ? "#2a4a8a" : "#3a6a3a";
    g.fillStyle = tie; g.beginPath(); g.moveTo(cx - 14, 22); g.lineTo(cx + 14, 22); g.lineTo(cx + 22, 190); g.lineTo(cx, 216); g.lineTo(cx - 22, 190); g.closePath(); g.fill(); g.lineWidth = 4; g.stroke();
    g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 92, 0); g.lineTo(cx - 6, 250); g.moveTo(cx + 92, 0); g.lineTo(cx + 6, 250); g.stroke();
    g.beginPath(); g.moveTo(cx, 250); g.lineTo(cx, 512); g.stroke();
    button(cx + 18, 300, 10, "#1a1a1e"); button(cx + 18, 380, 10, "#1a1a1e");
    g.strokeRect(cx - 170, 170, 80, 10); g.fillStyle = "#f2efe6"; g.beginPath(); g.moveTo(cx - 160, 170); g.lineTo(cx - 140, 148); g.lineTo(cx - 120, 170); g.fill();
    if (kind === "pinstripe") { g.fillStyle = "#d8202a"; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(cx + 130 + Math.cos(k) * 12, 120 + Math.sin(k) * 12, 13, 0, 7); g.fill(); } g.lineWidth = 3; g.beginPath(); g.arc(cx + 130, 120, 22, 0, 7); g.stroke(); }
    if (kind === "official") { g.strokeStyle = "#d8b45a"; g.lineWidth = 5; g.beginPath(); g.moveTo(cx + 60, 260); g.quadraticCurveTo(cx + 120, 300, cx + 170, 260); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};


const ARMY = new Set<Outfit>(["infantry", "hussar", "officer", "gunner", "emperor", "grenzer", "trader_w", "trader_m", "janissary", "historian"]);
const ARMY_HIP: Partial<Record<Outfit, string>> = {
  infantry: "#e8e4d8", hussar: "#b0282a", officer: "#ece8dc", gunner: "#8a8070", emperor: "#ece8dc", grenzer: "#3a5a8a",
  trader_w: "#3a2a26", trader_m: "#5a4632", janissary: "#e6dcc4", historian: "#2e2c30",
};
/** 1788 Habsburg army + Banat locals + Ottoman janissary + a modern historian, painted on the torso capsule */
const armyOutfit = (g: CanvasRenderingContext2D, kind: Outfit, cx: number, button: (x: number, y: number, r?: number, c?: string) => void) => {
  g.strokeStyle = INK; g.lineJoin = "round"; g.lineCap = "round";
  const weave = (a: string) => { for (let i = 0; i < 900; i++) { g.fillStyle = i % 3 ? a : "rgba(0,0,0,0.07)"; g.fillRect((i * 37) % 512, (i * 113) % 512, 3, 2); } };
  if (kind === "infantry" || kind === "officer" || kind === "emperor" || kind === "gunner" || kind === "grenzer") {
    // Habsburg coat: coloured lapels + collar (facings), white waistcoat, buttons, turnbacks; belts
    const facing = kind === "infantry" ? "#b8202a" : kind === "officer" ? "#b8202a" : kind === "emperor" ? "#a01a22" : kind === "gunner" ? "#b02a22" : "#b02a22";
    weave("rgba(255,250,235,0.06)");
    // waistcoat front panel
    g.fillStyle = kind === "gunner" || kind === "grenzer" ? "#d8ccb0" : "#f6f2e8"; g.fillRect(cx - 60, 0, 120, 512);
    g.lineWidth = 5; g.beginPath(); g.moveTo(cx, 40); g.lineTo(cx, 512); g.stroke();
    for (let by = 70; by < 470; by += 52) button(cx + 12, by, 7, kind === "infantry" || kind === "gunner" || kind === "grenzer" ? "#e8dcc0" : "#e8c050");
    // lapels
    for (const sx of [-1, 1]) {
      g.fillStyle = facing; g.beginPath(); g.moveTo(cx + sx * 60, 0); g.lineTo(cx + sx * 120, 0); g.lineTo(cx + sx * 112, 300); g.lineTo(cx + sx * 60, 320); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke();
      for (let by = 40; by < 300; by += 50) button(cx + sx * 90, by, 8, kind === "officer" || kind === "emperor" ? "#f0c850" : "#e8e0cc");
    }
    // collar
    g.fillStyle = facing; g.fillRect(cx - 130, 0, 260, 26); g.lineWidth = 5; g.strokeRect(cx - 130, -4, 260, 30);
    if (kind === "officer") {
      // gold-and-black waist sash + silver gorget
      g.fillStyle = "#e8c040"; g.fillRect(0, 330, 512, 46); for (let x = 0; x < 512; x += 30) { g.fillStyle = "#1a1612"; g.fillRect(x, 330, 12, 46); } g.lineWidth = 5; g.strokeRect(-4, 330, 520, 46);
      g.fillStyle = "#d8d8d0"; g.beginPath(); g.ellipse(cx, 40, 50, 22, 0, 0, Math.PI); g.fill(); g.lineWidth = 4; g.stroke();
    } else if (kind === "emperor") {
      // red-white-red sash over the shoulder + gold star of the order
      g.lineWidth = 34; g.strokeStyle = "#c8202a"; g.beginPath(); g.moveTo(cx + 170, 0); g.lineTo(cx - 170, 380); g.stroke();
      g.lineWidth = 10; g.strokeStyle = "#f4f2ea"; g.beginPath(); g.moveTo(cx + 170, 0); g.lineTo(cx - 170, 380); g.stroke(); g.strokeStyle = INK;
      g.fillStyle = "#f0c850"; g.beginPath(); for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, r = k % 2 ? 14 : 34; g.lineTo(cx - 150 + Math.cos(a) * r, 200 + Math.sin(a) * r); } g.closePath(); g.fill(); g.lineWidth = 4; g.stroke();
      g.fillStyle = "#e8c040"; g.fillRect(0, 340, 512, 40); g.strokeRect(-4, 340, 520, 40);
    } else {
      // white crossbelt (cartridge pouch) + waist belt
      g.strokeStyle = "#f4f0e6"; g.lineWidth = 30; g.beginPath(); g.moveTo(cx + 160, 0); g.lineTo(cx - 180, 420); g.stroke();
      g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + 175, 0); g.lineTo(cx - 165, 420); g.moveTo(cx + 145, 0); g.lineTo(cx - 195, 420); g.stroke();
      g.fillStyle = "#f4f0e6"; g.fillRect(0, 360, 512, 30); g.lineWidth = 4; g.strokeRect(-4, 360, 520, 30);
      g.fillStyle = "#d8b45a"; g.fillRect(cx - 18, 360, 36, 30); g.strokeRect(cx - 18, 360, 36, 30);
    }
  } else if (kind === "hussar") {
    // dolman: dark blue, yellow cord frogging across the chest, buttons, red-and-yellow barrel sash
    weave("rgba(255,255,255,0.05)");
    for (let k = 0; k < 9; k++) {
      const y = 40 + k * 32;
      g.strokeStyle = "#f0c040"; g.lineWidth = 8; g.beginPath(); g.moveTo(cx - 120, y); g.quadraticCurveTo(cx - 60, y - 10, cx, y); g.quadraticCurveTo(cx + 60, y - 10, cx + 120, y); g.stroke();
      for (const sx of [-1, 1]) { g.beginPath(); g.arc(cx + sx * 126, y, 9, 0, 7); g.stroke(); }
      for (const sx of [-1, 0, 1]) button(cx + sx * 50, y, 7, "#f0c040");
    }
    g.strokeStyle = INK; g.fillStyle = "#b0282a"; g.fillRect(0, 336, 512, 50);
    for (let x = 6; x < 512; x += 26) { g.fillStyle = "#f0c040"; g.fillRect(x, 336, 9, 50); } g.lineWidth = 5; g.strokeRect(-4, 336, 520, 50);
    g.fillStyle = "#f0c040"; g.fillRect(cx - 130, 0, 260, 20); g.strokeRect(cx - 130, -4, 260, 24);
    // pelisse cord over the left shoulder
    g.strokeStyle = "#f0c040"; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 200, 0); g.quadraticCurveTo(cx - 120, 120, cx - 30, 40); g.stroke(); g.strokeStyle = INK;
  } else if (kind === "trader_w") {
    // embroidered linen blouse + dark laced bodice (Banat folk dress)
    weave("rgba(140,110,80,0.05)");
    g.fillStyle = "#2e2422"; g.beginPath(); g.moveTo(cx - 140, 120); g.lineTo(cx + 140, 120); g.lineTo(cx + 150, 512); g.lineTo(cx - 150, 512); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke();
    for (let y = 150; y < 420; y += 34) { g.strokeStyle = "#c8a060"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 24, y); g.lineTo(cx + 24, y + 24); g.moveTo(cx + 24, y); g.lineTo(cx - 24, y + 24); g.stroke(); }
    // red/black cross-stitch bands on the blouse
    for (const y of [40, 80]) for (let x = 10; x < 512; x += 28) { g.fillStyle = (x / 28) % 2 < 1 ? "#b0202a" : "#1e1a18"; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-7, -7, 14, 14); g.restore(); }
    g.strokeStyle = INK; g.fillStyle = "#8a2a22"; g.fillRect(0, 440, 512, 72);
  } else if (kind === "trader_m") {
    // linen shirt + sheepskin vest with fleece trim + leather belt
    g.fillStyle = "#c89a5a"; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * 50, 0); g.lineTo(cx + sx * 220, 0); g.lineTo(cx + sx * 220, 440); g.lineTo(cx + sx * 40, 460); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke(); }
    for (const sx of [-1, 1]) { g.fillStyle = "#f2ead8"; g.beginPath(); g.moveTo(cx + sx * 46, 0); g.lineTo(cx + sx * 60, 0); g.lineTo(cx + sx * 54, 450); g.lineTo(cx + sx * 40, 450); g.fill(); for (let y = 0; y < 450; y += 16) { g.beginPath(); g.arc(cx + sx * 52, y, 9, 0, 7); g.fill(); } }
    for (let k = 0; k < 14; k++) { g.fillStyle = "#6a3a1a"; g.beginPath(); g.arc(cx + (k % 2 ? 1 : -1) * (100 + (k * 37) % 80), 80 + k * 26, 8, 0, 7); g.fill(); }
    g.fillStyle = "#4a2e1a"; g.fillRect(0, 430, 512, 40); g.lineWidth = 5; g.strokeRect(-4, 430, 520, 40);
  } else if (kind === "janissary") {
    // long blue kaftan with the front edges trimmed, wide orange sash, white shirt at the neck
    weave("rgba(255,255,255,0.05)");
    g.fillStyle = "#f2ead8"; g.beginPath(); g.moveTo(cx - 50, 0); g.lineTo(cx, 110); g.lineTo(cx + 50, 0); g.fill();
    for (const sx of [-1, 1]) { g.strokeStyle = "#e8b048"; g.lineWidth = 14; g.beginPath(); g.moveTo(cx + sx * 50, 0); g.lineTo(cx + sx * 8, 110); g.lineTo(cx + sx * 16, 512); g.stroke(); }
    g.strokeStyle = INK; g.fillStyle = "#d86a20"; g.fillRect(0, 300, 512, 90); for (let y = 310; y < 390; y += 16) { g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, y, 512, 4); } g.lineWidth = 6; g.strokeRect(-4, 300, 520, 90);
  } else if (kind === "historian") {
    // tweed blazer over a cream blouse, a teal scarf, a pen in the breast pocket
    weave("rgba(255,230,200,0.08)");
    g.fillStyle = "#efe6d4"; g.beginPath(); g.moveTo(cx - 70, 0); g.lineTo(cx, 200); g.lineTo(cx + 70, 0); g.fill();
    for (const sx of [-1, 1]) { g.fillStyle = "#4a3c32"; g.beginPath(); g.moveTo(cx + sx * 70, 0); g.lineTo(cx + sx * 140, 0); g.lineTo(cx + sx * 20, 260); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke(); }
    g.strokeStyle = "#2a7a7a"; g.lineWidth = 30; g.beginPath(); g.moveTo(cx - 70, 0); g.quadraticCurveTo(cx - 20, 60, cx - 30, 230); g.stroke(); g.strokeStyle = INK;
    g.lineWidth = 5; g.strokeRect(cx + 110, 150, 80, 10); g.fillStyle = "#1e2a5a"; g.fillRect(cx + 140, 120, 8, 36);
    button(cx + 14, 320, 10, "#2a2420"); button(cx + 14, 400, 10, "#2a2420");
  }
};

const BOSTON = new Set<Outfit>(["worker", "overcoat", "fireman", "nurse", "judge", "newsboy", "lady"]);
/** 1919 Boston clothing, painted on the torso capsule (front = centre of the canvas) */
const bostonOutfit = (g: CanvasRenderingContext2D, kind: Outfit, cx: number, button: (x: number, y: number, r?: number, c?: string) => void) => {
  g.strokeStyle = INK; g.lineJoin = "round"; g.lineCap = "round";
  const tweed = (a: string) => { for (let i = 0; i < 900; i++) { g.fillStyle = i % 3 ? a : "rgba(0,0,0,0.08)"; g.fillRect((i * 37) % 512, (i * 113) % 512, 3, 2); } };
  if (kind === "worker") {
    // collarless striped work shirt, sleeves rolled, waistcoat open, braces, sweat + grime
    for (let x = 0; x < 512; x += 22) { g.fillStyle = "rgba(60,80,120,0.35)"; g.fillRect(x, 0, 5, 512); }
    g.fillStyle = "#3a3a3e"; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * 60, 40); g.lineTo(cx + sx * 220, 30); g.lineTo(cx + sx * 220, 420); g.lineTo(cx + sx * 70, 440); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke(); }
    for (const by of [180, 260, 340]) button(cx - 76, by, 8, "#8a8a8e");
    g.lineWidth = 5; g.beginPath(); g.moveTo(cx, 30); g.lineTo(cx, 180); g.stroke(); for (const by of [60, 110, 160]) button(cx + 10, by, 7, "#f0ece2");
    g.fillStyle = "#e2dccb"; g.beginPath(); g.ellipse(cx, 18, 70, 24, 0, 0, Math.PI); g.fill(); g.lineWidth = 5; g.stroke();
    for (const sx of [-1, 1]) { g.fillStyle = "#6a2a22"; g.fillRect(cx + sx * 95 - 12, 0, 24, 512); g.lineWidth = 3; g.strokeRect(cx + sx * 95 - 12, -4, 24, 520); }
    g.fillStyle = "#2e2a28"; g.fillRect(0, 430, 512, 82); g.lineWidth = 5; g.beginPath(); g.moveTo(0, 430); g.lineTo(512, 430); g.stroke();
    g.fillStyle = "rgba(70,40,20,0.2)"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc((i * 131) % 512, 260 + (i * 59) % 180, 10 + (i % 4) * 6, 0, 7); g.fill(); }
  } else if (kind === "overcoat" || kind === "lady") {
    // double-breasted winter overcoat with wide lapels, velvet collar, two rows of buttons, flap pockets; scarf
    tweed(kind === "lady" ? "rgba(255,200,220,0.06)" : "rgba(255,240,210,0.07)");
    g.fillStyle = kind === "lady" ? "#e8dcc8" : "#f2efe6"; g.beginPath(); g.moveTo(cx - 44, 0); g.lineTo(cx, 120); g.lineTo(cx + 44, 0); g.fill();
    if (kind === "overcoat") { g.fillStyle = "#6a1e22"; g.beginPath(); g.moveTo(cx - 14, 14); g.lineTo(cx + 14, 14); g.lineTo(cx + 18, 110); g.lineTo(cx, 124); g.lineTo(cx - 18, 110); g.fill(); }
    g.fillStyle = kind === "lady" ? "#2a1a22" : "#1e1c1e";
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * 44, 0); g.lineTo(cx + sx * 130, 0); g.lineTo(cx + sx * 40, 200); g.lineTo(cx + sx * 10, 140); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke(); }
    for (const by of [230, 310, 390]) for (const sx of [-1, 1]) button(cx + sx * 46, by, 10, "#1a1614");
    for (const sx of [-1, 1]) { g.lineWidth = 5; g.strokeRect(cx + sx * 140 - 50, 380, 100, 14); }
    if (kind === "lady") { g.strokeStyle = "#c8a878"; g.lineWidth = 18; for (let x = 0; x < 512; x += 40) { g.beginPath(); g.moveTo(x, 480); g.lineTo(x + 20, 512); g.stroke(); } g.strokeStyle = INK; }
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx + 10, 140); g.lineTo(cx + 10, 512); g.stroke();
  } else if (kind === "fireman") {
    // Boston Fire Dept 1919: navy double-breasted coat, two rows of brass buttons, badge, belt
    tweed("rgba(255,255,255,0.04)");
    g.fillStyle = "#14182a"; g.fillRect(cx - 70, 0, 140, 60);
    for (const by of [90, 170, 250, 330]) for (const sx of [-1, 1]) button(cx + sx * 58, by, 11, "#e0b448");
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx + 20, 40); g.lineTo(cx + 20, 512); g.stroke();
    g.fillStyle = "#e0b448"; g.beginPath(); g.moveTo(cx - 150, 120); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 14 : 30; g.lineTo(cx - 150 + Math.cos(a) * r, 140 + Math.sin(a) * r); } g.closePath(); g.fill(); g.lineWidth = 4; g.stroke();
    g.fillStyle = "#2a1a10"; g.fillRect(0, 380, 512, 36); g.lineWidth = 5; g.strokeRect(-4, 380, 520, 36); g.fillStyle = "#c8c0b0"; g.fillRect(cx - 20, 382, 40, 32); g.strokeRect(cx - 20, 382, 40, 32);
  } else if (kind === "nurse") {
    // Red Cross nurse: white apron over a grey-blue dress, red cross on the bib
    g.fillStyle = "#6a7a92"; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#f6f4ee"; g.beginPath(); g.moveTo(cx - 110, 40); g.lineTo(cx + 110, 40); g.lineTo(cx + 140, 512); g.lineTo(cx - 140, 512); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke();
    g.fillStyle = "#c8201e"; g.fillRect(cx - 14, 90, 28, 84); g.fillRect(cx - 42, 118, 84, 28);
    g.fillStyle = "#f6f4ee"; g.beginPath(); g.ellipse(cx, 14, 80, 30, 0, 0, Math.PI); g.fill(); g.lineWidth = 5; g.stroke();
  } else if (kind === "judge") {
    // black judicial robe, white wing collar + bands, gathered yoke
    g.fillStyle = "#0e0d10"; g.fillRect(0, 0, 512, 512);
    for (let x = -220; x <= 220; x += 30) { g.strokeStyle = "rgba(255,255,255,0.06)"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + x * 0.5, 80); g.lineTo(cx + x, 512); g.stroke(); }
    g.fillStyle = "#f4f2ec"; g.beginPath(); g.moveTo(cx - 50, 0); g.lineTo(cx + 50, 0); g.lineTo(cx + 30, 40); g.lineTo(cx - 30, 40); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
    g.fillRect(cx - 18, 40, 14, 70); g.fillRect(cx + 4, 40, 14, 70); g.strokeRect(cx - 18, 40, 14, 70); g.strokeRect(cx + 4, 40, 14, 70);
    g.lineWidth = 6; g.beginPath(); g.moveTo(0, 110); g.quadraticCurveTo(cx, 150, 512, 110); g.stroke();
  } else if (kind === "newsboy") {
    // knickerbockers kid: tweed jacket, patched elbow, newspaper satchel strap
    tweed("rgba(255,230,190,0.08)");
    g.fillStyle = "#e8e2d4"; g.beginPath(); g.moveTo(cx - 40, 0); g.lineTo(cx, 90); g.lineTo(cx + 40, 0); g.fill();
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 70, 0); g.lineTo(cx, 120); g.lineTo(cx + 70, 0); g.stroke(); g.beginPath(); g.moveTo(cx, 120); g.lineTo(cx, 512); g.stroke();
    for (const by of [180, 260, 340]) button(cx + 14, by, 9, "#3a2a1a");
    g.strokeStyle = "#5a3a22"; g.lineWidth = 22; g.beginPath(); g.moveTo(cx + 130, 0); g.lineTo(cx - 160, 420); g.stroke(); g.strokeStyle = INK;
  }
};

/** 1518 Strasbourg clothing, painted on the torso capsule (front = centre of the canvas) */
const medievalOutfit = (g: CanvasRenderingContext2D, kind: Outfit, cx: number, button: (x: number, y: number, r?: number, c?: string) => void) => {
  g.strokeStyle = INK; g.lineJoin = "round"; g.lineCap = "round";
  const lace = (x: number, y0: number, y1: number, c = "#e8dcc0") => {
    g.strokeStyle = c; g.lineWidth = 5;
    for (let y = y0; y < y1; y += 26) { g.beginPath(); g.moveTo(x - 26, y); g.lineTo(x + 26, y + 20); g.moveTo(x + 26, y); g.lineTo(x - 26, y + 20); g.stroke(); }
    g.strokeStyle = INK; for (let y = y0; y <= y1; y += 26) for (const sx of [-1, 1]) { g.fillStyle = "#2a2420"; g.beginPath(); g.arc(x + sx * 28, y, 4, 0, 7); g.fill(); }
  };
  const chemise = (depth: number) => {
    g.fillStyle = "#f2ead8"; g.beginPath(); g.moveTo(cx - 120, 0); g.quadraticCurveTo(cx, depth, cx + 120, 0); g.closePath(); g.fill();
    g.strokeStyle = "rgba(120,100,80,0.5)"; g.lineWidth = 2; for (let x = -100; x <= 100; x += 14) { g.beginPath(); g.moveTo(cx + x, 0); g.lineTo(cx + x * 0.9, depth * 0.55 * (1 - Math.abs(x) / 140)); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 120, 0); g.quadraticCurveTo(cx, depth, cx + 120, 0); g.stroke();
  };
  const apron = (c: string, top = 300) => {
    g.fillStyle = c; g.beginPath(); g.moveTo(cx - 120, top); g.lineTo(cx + 120, top); g.lineTo(cx + 140, 512); g.lineTo(cx - 140, 512); g.closePath(); g.fill();
    g.lineWidth = 5; g.stroke();
    g.strokeStyle = "rgba(0,0,0,0.12)"; g.lineWidth = 3; for (let x = -100; x <= 100; x += 34) { g.beginPath(); g.moveTo(cx + x, top + 10); g.lineTo(cx + x * 1.15, 512); g.stroke(); }
    g.fillStyle = "rgba(120,80,50,0.18)"; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(cx - 90 + (i * 53) % 180, top + 60 + (i * 37) % 140, 8 + (i % 3) * 6, 0, 7); g.fill(); }
    g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(0, top); g.lineTo(512, top); g.stroke();
  };
  const fur = (y: number, h: number, c = "#e8dcc4", spots = "#2a2420") => {
    g.fillStyle = c; g.fillRect(0, y, 512, h);
    for (let i = 0; i < 260; i++) { g.strokeStyle = i % 2 ? "rgba(255,255,255,0.5)" : "rgba(90,70,50,0.35)"; g.lineWidth = 2; const x = (i * 53) % 512, yy = y + ((i * 29) % h); g.beginPath(); g.moveTo(x, yy); g.lineTo(x + 4, yy + 9); g.stroke(); }
    g.fillStyle = spots; for (let x = 20; x < 512; x += 60) { g.beginPath(); g.ellipse(x, y + h * 0.5, 5, 9, 0, 0, 7); g.fill(); }
  };
  const belt = (y: number, c = "#4a2e1a", buckle = "#c9a454") => {
    g.fillStyle = c; g.fillRect(0, y, 512, 34); g.lineWidth = 5; g.strokeRect(-4, y, 520, 34);
    g.fillStyle = buckle; g.fillRect(cx - 20, y + 2, 40, 30); g.strokeRect(cx - 20, y + 2, 40, 30);
    g.fillStyle = "#5a3a20"; g.fillRect(cx + 120, y + 30, 44, 60); g.strokeRect(cx + 120, y + 30, 44, 60); // purse
  };
  if (kind === "peasant_w" || kind === "peasant_w2" || kind === "bride") {
    chemise(120);
    // laced bodice
    const bod = kind === "peasant_w" ? "#5a2a22" : kind === "bride" ? "#2a3e78" : "#2a3a52";
    g.fillStyle = bod; g.beginPath(); g.moveTo(cx - 110, 56); g.lineTo(cx + 110, 56); g.lineTo(cx + 96, 330); g.lineTo(cx - 96, 330); g.closePath(); g.fill();
    g.lineWidth = 6; g.stroke();
    g.fillStyle = "#f2ead8"; g.beginPath(); g.moveTo(cx - 30, 56); g.lineTo(cx + 30, 56); g.lineTo(cx + 12, 300); g.lineTo(cx - 12, 300); g.closePath(); g.fill();
    lace(cx, 80, 290);
    // shoulder straps
    for (const sx of [-1, 1]) { g.fillStyle = bod; g.fillRect(cx + sx * 150 - 22, 0, 44, 70); g.strokeRect(cx + sx * 150 - 22, -4, 44, 74); }
    if (kind === "bride") {
      for (let i = 0; i < 14; i++) { const x = cx - 90 + (i * 47) % 180, y = 100 + (i * 61) % 220; g.fillStyle = ["#f2c84a", "#f2f0ea", "#e86a7a"][i % 3]; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 8, y + Math.sin(k * 1.26) * 8, 6, 0, 7); g.fill(); } }
    } else apron(kind === "peasant_w" ? "#e8e0cc" : "#d8cca8", 330);
  } else if (kind === "peasant_m" || kind === "carpenter") {
    // coarse linen tunic, rope belt, patched
    g.fillStyle = "#f0e6d0"; g.beginPath(); g.moveTo(cx - 60, 0); g.lineTo(cx, 120); g.lineTo(cx + 60, 0); g.fill();
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 60, 0); g.lineTo(cx, 120); g.lineTo(cx + 60, 0); g.stroke();
    for (let y = 30; y < 110; y += 22) { g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 18 - (110 - y) * 0.3, y); g.lineTo(cx + 18 + (110 - y) * 0.3, y + 8); g.stroke(); }
    g.fillStyle = "rgba(0,0,0,0.15)"; g.fillRect(cx - 170, 180, 70, 64); g.fillStyle = "#8a7a5a"; g.fillRect(cx + 90, 380, 60, 60); g.lineWidth = 4; g.setLineDash([8, 6]); g.strokeRect(cx + 90, 380, 60, 60); g.setLineDash([]);
    if (kind === "carpenter") { apron("#7a5a3a", 260); g.fillStyle = "#b8b8b0"; g.fillRect(cx - 90, 300, 14, 70); g.fillStyle = "#7a4a2a"; g.fillRect(cx - 94, 360, 22, 40); }
    else { g.strokeStyle = "#c8a870"; g.lineWidth = 16; g.beginPath(); g.moveTo(0, 330); g.lineTo(512, 336); g.stroke(); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 322); g.lineTo(512, 328); g.moveTo(0, 340); g.lineTo(512, 346); g.stroke(); }
  } else if (kind === "burgher") {
    // doublet: front buttons, slashed sleeves at the shoulders, white collar, gold chain
    g.fillStyle = "#f2ead8"; g.fillRect(cx - 50, 0, 100, 40); g.lineWidth = 5; g.strokeRect(cx - 50, -4, 100, 44);
    for (let y = 60; y < 460; y += 46) button(cx, y, 9, "#d8b45a");
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx, 40); g.lineTo(cx, 512); g.stroke();
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { g.fillStyle = "#e8c040"; g.fillRect(cx + sx * (150 + k * 22) - 6, 20, 12, 90); }
    g.strokeStyle = "#d8b45a"; g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 110, 10); g.quadraticCurveTo(cx, 170, cx + 110, 10); g.stroke(); g.strokeStyle = INK;
    belt(330);
  } else if (kind === "doctor") {
    // black scholar's gown with a white falling band collar and a red hood lining
    g.fillStyle = "#121014"; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#8a1e2a"; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * 40, 0); g.lineTo(cx + sx * 150, 0); g.lineTo(cx + sx * 70, 230); g.closePath(); g.fill(); }
    g.fillStyle = "#f2efe6"; g.beginPath(); g.moveTo(cx - 70, 0); g.lineTo(cx + 70, 0); g.lineTo(cx + 46, 90); g.lineTo(cx - 46, 90); g.closePath(); g.fill(); g.lineWidth = 5; g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx, 90); g.lineTo(cx, 512); g.stroke();
    for (let x = -200; x <= 200; x += 48) { g.strokeStyle = "rgba(255,255,255,0.07)"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + x, 200); g.lineTo(cx + x * 1.1, 512); g.stroke(); }
    g.strokeStyle = INK;
  } else if (kind === "council") {
    // crimson gown, fur collar, heavy gold chain of office with a medallion
    g.fillStyle = "#7e1418"; g.fillRect(cx - 40, 0, 80, 512);
    fur(0, 70);
    for (const sx of [-1, 1]) { g.fillStyle = "#e8dcc4"; g.fillRect(cx + sx * 56 - 18, 60, 36, 452); g.lineWidth = 4; g.strokeRect(cx + sx * 56 - 18, 60, 36, 452); }
    g.strokeStyle = "#e0b440"; g.lineWidth = 9; g.setLineDash([12, 6]); g.beginPath(); g.moveTo(cx - 130, 30); g.quadraticCurveTo(cx, 230, cx + 130, 30); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#e8c050"; g.beginPath(); g.arc(cx, 196, 26, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
    g.fillStyle = "#c8281e"; g.fillRect(cx - 4, 178, 8, 36);
  } else if (kind === "musician_a" || kind === "musician_b") {
    // particoloured jerkin (left half / right half), dagged hem, striped sleeves
    const [a, b] = kind === "musician_a" ? ["#c8302a", "#f0c040"] : ["#2a7a4a", "#f2ead8"];
    g.fillStyle = a; g.fillRect(0, 0, cx, 512); g.fillStyle = b; g.fillRect(cx, 0, cx, 512);
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, 512); g.stroke();
    for (let x = 0; x < 512; x += 40) { g.fillStyle = x < cx ? b : a; g.beginPath(); g.moveTo(x, 470); g.lineTo(x + 20, 512); g.lineTo(x + 40, 470); g.closePath(); g.fill(); g.lineWidth = 3; g.stroke(); }
    for (let y = 80; y < 300; y += 40) { g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, y, 70, 16); g.fillRect(442, y, 70, 16); }
    g.fillStyle = "#f2ead8"; g.beginPath(); g.moveTo(cx - 70, 0); g.quadraticCurveTo(cx, 70, cx + 70, 0); g.fill(); g.lineWidth = 5; g.stroke();
    belt(350, "#2a1a10");
  } else if (kind === "strongman") {
    // sleeveless leather jerkin, open over a hairy chest, wide belt with studs
    g.fillStyle = "#f0dcc0"; g.beginPath(); g.moveTo(cx - 80, 0); g.lineTo(cx + 80, 0); g.lineTo(cx + 30, 330); g.lineTo(cx - 30, 330); g.closePath(); g.fill();
    g.strokeStyle = "#5a3a22"; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = cx - 50 + (i * 37) % 100, y = 40 + (i * 53) % 200; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y + 4, x + 3, y + 10); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 80, 0); g.lineTo(cx - 30, 330); g.moveTo(cx + 80, 0); g.lineTo(cx + 30, 330); g.stroke();
    for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(0,0,0,0.12)"; g.beginPath(); g.ellipse((i * 97) % 512, (i * 71) % 512, 20, 8, 0.5, 0, 7); g.fill(); }
    g.fillStyle = "#2a1a10"; g.fillRect(0, 320, 512, 60); g.lineWidth = 5; g.strokeRect(-4, 320, 520, 60);
    for (let x = 16; x < 512; x += 36) { g.fillStyle = "#c8c0b0"; g.beginPath(); g.arc(x, 350, 6, 0, 7); g.fill(); }
  } else if (kind === "priest") {
    // black cassock + white surplice with lace hem + gold-embroidered stole
    g.fillStyle = "#f4f0e8"; g.fillRect(0, 60, 512, 452);
    for (let x = 0; x < 512; x += 30) { g.strokeStyle = "rgba(120,110,100,0.25)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 70); g.lineTo(x + 6, 512); g.stroke(); }
    g.fillStyle = "#16141a"; g.beginPath(); g.moveTo(cx - 90, 0); g.lineTo(cx + 90, 0); g.lineTo(cx + 60, 70); g.lineTo(cx - 60, 70); g.closePath(); g.fill();
    g.fillStyle = "#f4f0e8"; g.fillRect(cx - 16, 6, 32, 14);
    for (const sx of [-1, 1]) { g.fillStyle = "#a8201e"; g.fillRect(cx + sx * 70 - 18, 50, 36, 462); g.strokeStyle = "#e0b440"; g.lineWidth = 4; g.strokeRect(cx + sx * 70 - 14, 54, 28, 454); g.fillStyle = "#e0b440"; g.fillRect(cx + sx * 70 - 4, 380, 8, 40); g.fillRect(cx + sx * 70 - 16, 392, 32, 8); }
    g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 62); g.lineTo(512, 62); g.stroke();
  } else if (kind === "guard") {
    // steel breastplate over a red/white quartered tunic (Strasbourg colours), rivets
    g.fillStyle = "#c8281e"; g.fillRect(0, 0, cx, 512); g.fillStyle = "#f2ead8"; g.fillRect(cx, 0, cx, 512);
    const pl = g.createLinearGradient(cx - 150, 0, cx + 150, 0); pl.addColorStop(0, "#6a7078"); pl.addColorStop(0.45, "#d8dde2"); pl.addColorStop(0.55, "#aab0b8"); pl.addColorStop(1, "#5a6068");
    g.fillStyle = pl; g.beginPath(); g.moveTo(cx - 150, 20); g.quadraticCurveTo(cx, 0, cx + 150, 20); g.lineTo(cx + 130, 360); g.quadraticCurveTo(cx, 390, cx - 130, 360); g.closePath(); g.fill();
    g.lineWidth = 7; g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(cx, 10); g.lineTo(cx, 380); g.stroke();
    for (let y = 40; y < 360; y += 40) for (const sx of [-1, 1]) { g.fillStyle = "#3a3e44"; g.beginPath(); g.arc(cx + sx * 132, y, 6, 0, 7); g.fill(); }
  } else if (kind === "crier") {
    // tabard with Strasbourg's arms (red bend on white), bell-sleeve trim
    g.fillStyle = "#f2ead8"; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#c8281e"; g.beginPath(); g.moveTo(cx - 140, 60); g.lineTo(cx - 60, 60); g.lineTo(cx + 140, 400); g.lineTo(cx + 60, 400); g.closePath(); g.fill();
    g.lineWidth = 7; g.strokeRect(cx - 150, 50, 300, 360);
    g.fillStyle = "#2a3a6a"; g.fillRect(0, 0, 70, 512); g.fillRect(442, 0, 70, 512);
    belt(420, "#2a1a10");
  } else if (kind === "baker") {
    g.fillStyle = "#f2ead8"; g.beginPath(); g.moveTo(cx - 60, 0); g.lineTo(cx, 90); g.lineTo(cx + 60, 0); g.fill(); g.lineWidth = 6; g.stroke();
    apron("#f8f4ea", 150);
    g.fillStyle = "rgba(255,255,255,0.6)"; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * 83) % 512, 160 + (i * 59) % 340, 10 + (i % 4) * 5, 0, 7); g.fill(); }
    g.fillStyle = "rgba(160,120,70,0.25)"; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(cx - 80 + (i * 61) % 160, 300 + (i * 43) % 160, 12, 0, 7); g.fill(); }
  }
};

const MOUTH_IN = "#a8283e";
const TONGUE = "#ff7f96";
const CREAM = "#f4ecdc";

const drawFace = (g: CanvasRenderingContext2D, spec: FaceSpec & { mustache?: string | null }) => {
  g.clearRect(0, 0, 512, 512);
  if (spec.blush) { for (const x of [150, 362]) { const bg = g.createRadialGradient(x, 290, 2, x, 290, 44); bg.addColorStop(0, "rgba(240,110,120,0.55)"); bg.addColorStop(1, "rgba(240,110,120,0)"); g.fillStyle = bg; g.beginPath(); g.arc(x, 290, 44, 0, 7); g.fill(); } }
  if (spec.dust) {
    for (const [x, y, r] of [[150, 300, 46], [370, 286, 40], [300, 150, 30]] as const) {
      const sg = g.createRadialGradient(x, y, 2, x, y, r);
      sg.addColorStop(0, "rgba(150,90,50,0.45)"); sg.addColorStop(1, "rgba(150,90,50,0)");
      g.fillStyle = sg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  }
  g.lineCap = "round";
  g.lineJoin = "round";
  const bl = spec.blink ?? 0;
  const lk = (spec.look ?? 0) * 10;
  for (const [idx, ex] of [[0, 192], [1, 320]] as const) {
    const side = idx === 0 ? -1 : 1;
    g.strokeStyle = INK;
    const winkClosed = spec.eyes === "wink" && side > 0;
    if (bl > 0.5 || spec.eyes === "squint" || winkClosed) {
      g.lineWidth = 16;
      g.beginPath();
      if (winkClosed) { g.arc(ex, 236, 24, Math.PI * 1.1, Math.PI * 1.9); }
      else if (spec.eyes === "squint") { g.moveTo(ex - 26, 222); g.lineTo(ex + 26, 230); }
      else { g.moveTo(ex - 26, 228); g.lineTo(ex + 26, 228); }
      g.stroke();
    } else if (spec.eyes === "happy") {
      g.lineWidth = 15;
      g.beginPath(); g.arc(ex, 242, 24, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
    } else if (spec.eyes === "shock" || spec.eyes === "nervous") {
      g.fillStyle = "#ffffff"; g.lineWidth = 11;
      g.beginPath(); g.arc(ex, 224, 34, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = INK;
      g.beginPath(); g.arc(ex + (spec.eyes === "nervous" ? 9 : 0) + lk, 226, 11, 0, Math.PI * 2); g.fill();
    } else {
      g.fillStyle = INK;
      g.beginPath(); g.ellipse(ex + lk, 228, 17, 23, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(ex + lk + 5, 219, 5, 0, Math.PI * 2); g.fill();
      if (spec.eyes === "bored") {
        g.fillStyle = CREAM; g.fillRect(ex - 28 + lk, 198, 56, 28);
        g.lineWidth = 11; g.beginPath(); g.moveTo(ex - 26 + lk, 226); g.lineTo(ex + 26 + lk, 226); g.stroke();
      }
    }
    // thick attitude brows: filled tapered wedges
    const brow = (x0: number, y0: number, x1: number, y1: number, curve = 0) => {
      g.fillStyle = INK;
      const nx = -(y1 - y0), ny = x1 - x0, nl = Math.hypot(nx, ny) || 1;
      const w0 = 13, w1 = 7;
      g.beginPath();
      g.moveTo(x0 + (nx / nl) * w0, y0 + (ny / nl) * w0);
      g.quadraticCurveTo((x0 + x1) / 2 + (nx / nl) * 12, (y0 + y1) / 2 - curve + (ny / nl) * 12, x1 + (nx / nl) * w1, y1 + (ny / nl) * w1);
      g.lineTo(x1 - (nx / nl) * w1, y1 - (ny / nl) * w1);
      g.quadraticCurveTo((x0 + x1) / 2 - (nx / nl) * 12, (y0 + y1) / 2 - curve - (ny / nl) * 12, x0 - (nx / nl) * w0, y0 - (ny / nl) * w0);
      g.closePath(); g.fill();
    };
    // inner end first (thick), outer end thin
    const inner = ex - side * 38, outer = ex + side * 38;
    if (spec.eyes === "angry") brow(inner, 196, outer, 164);
    else if (spec.eyes === "nervous" || spec.eyes === "sad") brow(inner, 160, outer, 186);
    else if (spec.eyes === "shock") brow(inner, 160, outer, 158, 18);
    else if (spec.eyes === "smug" || spec.eyes === "wink") brow(inner, side < 0 ? 186 : 168, outer, side < 0 ? 176 : 156, 8);
    else if (spec.eyes === "happy") brow(inner, 170, outer, 172, 14);
    else if (spec.eyes === "bored") brow(inner, 190, outer, 192);
    else brow(inner, 180, outer, 174, 6);
    if (spec.lashes && bl < 0.5 && spec.eyes !== "squint" && spec.eyes !== "happy") {
      g.strokeStyle = INK; g.lineWidth = 6;
      for (const k of [0, 1]) { const lx = ex + side * (14 + k * 10), ly = 206 - k * 2; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + side * 14, ly - 12 + k * 4); g.stroke(); }
    }
  }

  if (spec.glasses) {
    g.strokeStyle = INK; g.lineWidth = 9;
    for (const ex of [192, 320]) { g.beginPath(); g.arc(ex, 228, 46, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.moveTo(238, 222); g.quadraticCurveTo(256, 210, 274, 222); g.stroke();
    g.fillStyle = "rgba(200,230,255,0.18)"; for (const ex of [192, 320]) { g.beginPath(); g.arc(ex, 228, 42, 0, Math.PI * 2); g.fill(); }
  }
  if (spec.mustache === "beard") {
    g.fillStyle = "#5a3a22"; g.strokeStyle = INK; g.lineWidth = 7;
    g.beginPath(); g.moveTo(128, 270); g.bezierCurveTo(130, 380, 200, 450, 256, 452); g.bezierCurveTo(312, 450, 382, 380, 384, 270);
    g.bezierCurveTo(360, 300, 330, 292, 300, 290); g.bezierCurveTo(280, 284, 232, 284, 212, 290); g.bezierCurveTo(182, 292, 152, 300, 128, 270); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = "rgba(30,20,12,0.5)"; g.lineWidth = 3; for (let k = 0; k < 14; k++) { const x = 160 + k * 14; g.beginPath(); g.moveTo(x, 330 + (k % 3) * 12); g.quadraticCurveTo(x + 4, 380, x + (k - 7) * 2, 420); g.stroke(); }
    g.fillStyle = "#f4ecdc"; g.beginPath(); g.ellipse(256, 334, 66, 40, 0, 0, Math.PI * 2); g.fill();
  } else if (spec.mustache) {
    g.fillStyle = "#4a3020"; g.strokeStyle = INK; g.lineWidth = 6;
    g.beginPath();
    if (spec.mustache === "walrus") {
      g.moveTo(256, 280); g.bezierCurveTo(210, 262, 160, 276, 146, 318); g.bezierCurveTo(176, 306, 226, 312, 256, 300);
      g.bezierCurveTo(286, 312, 336, 306, 366, 318); g.bezierCurveTo(352, 276, 302, 262, 256, 280);
    } else {
      g.moveTo(256, 288); g.bezierCurveTo(226, 278, 196, 286, 186, 300); g.bezierCurveTo(216, 300, 236, 302, 256, 296);
      g.bezierCurveTo(276, 302, 296, 300, 326, 300); g.bezierCurveTo(316, 286, 286, 278, 256, 288);
    }
    g.closePath(); g.fill(); g.stroke();
  }
  g.strokeStyle = INK;
  g.lineWidth = 12;
  const v = spec.viseme;
  const my = spec.mustache === "walrus" ? 12 : 0; // mouth sits a bit lower under a walrus moustache
  const inside = (draw: () => void, tongue: [number, number, number, number] | null, teeth: [number, number, number, number] | null) => {
    g.fillStyle = MOUTH_IN; g.beginPath(); draw(); g.fill();
    g.save(); g.beginPath(); draw(); g.clip();
    if (teeth) { g.fillStyle = "#ffffff"; g.fillRect(...teeth); }
    if (tongue) { g.fillStyle = TONGUE; g.beginPath(); g.ellipse(tongue[0], tongue[1], tongue[2], tongue[3], 0, 0, Math.PI * 2); g.fill(); }
    g.restore();
    g.beginPath(); draw(); g.stroke();
  };
  if (v === "closed") {
    g.beginPath(); g.moveTo(214, 334 + my); g.quadraticCurveTo(256, 326 + my, 298, 334 + my); g.stroke();
  } else if (v === "smile") {
    g.beginPath(); g.moveTo(198, 316 + my); g.quadraticCurveTo(256, 376 + my, 314, 316 + my); g.stroke();
  } else if (v === "grin") {
    inside(() => { g.moveTo(190, 312 + my); g.quadraticCurveTo(256, 410 + my, 322, 312 + my); g.quadraticCurveTo(256, 330 + my, 190, 312 + my); }, [256, 372 + my, 34, 16], [190, 300 + my, 140, 30]);
  } else if (v === "frown") {
    g.beginPath(); g.moveTo(212, 350 + my); g.quadraticCurveTo(256, 312 + my, 300, 350 + my); g.stroke();
  } else if (v === "snarl") {
    inside(() => { g.moveTo(198, 346 + my); g.quadraticCurveTo(256, 300 + my, 314, 346 + my); g.quadraticCurveTo(256, 336 + my, 198, 346 + my); }, null, [190, 300 + my, 140, 40]);
  } else if (v === "teeth_grid") {
    inside(() => { g.roundRect(192, 300 + my, 128, 58, 26); }, null, [190, 298 + my, 140, 60]);
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(196, 329 + my); g.lineTo(316, 329 + my); g.stroke();
    for (const tx of [224, 256, 288]) { g.beginPath(); g.moveTo(tx, 302 + my); g.lineTo(tx, 356 + my); g.stroke(); }
  } else if (v === "open_d") {
    inside(() => { g.roundRect(196, 296 + my, 120, 78, 30); }, [256, 362 + my, 40, 18], [200, 296 + my, 112, 18]);
  } else if (v === "narrow_open") {
    inside(() => { g.ellipse(256, 328 + my, 46, 24, 0, 0, Math.PI * 2); }, [256, 344 + my, 26, 10], [210, 302 + my, 92, 12]);
  } else if (v === "shout_o") {
    inside(() => { g.ellipse(256, 338 + my, 46, 60, 0, 0, Math.PI * 2); }, [256, 380 + my, 32, 16], [214, 276 + my, 84, 16]);
  } else if (v === "nervous") {
    g.beginPath(); g.moveTo(206, 334 + my);
    g.quadraticCurveTo(222, 320 + my, 238, 334 + my); g.quadraticCurveTo(256, 348 + my, 274, 334 + my); g.quadraticCurveTo(290, 320 + my, 306, 334 + my);
    g.stroke();
  }

  if (spec.angerVein) {
    const ax = 118, ay = 132;
    g.strokeStyle = "#e62e2e"; g.lineWidth = 13;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      g.beginPath(); g.moveTo(ax + dx * 28, ay + dy * 8); g.quadraticCurveTo(ax + dx * 10, ay + dy * 10, ax + dx * 8, ay + dy * 28); g.stroke();
    }
  }
  if (spec.sweatDrop) {
    const sx = 396, sy = 150;
    g.fillStyle = "#5bc5ff"; g.strokeStyle = INK; g.lineWidth = 8;
    g.beginPath(); g.moveTo(sx, sy - 40);
    g.bezierCurveTo(sx + 30, sy, sx + 28, sy + 34, sx, sy + 34); g.bezierCurveTo(sx - 28, sy + 34, sx - 30, sy, sx, sy - 40);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(sx - 6, sy + 8, 5, 10, -0.3, 0, Math.PI * 2); g.fill();
  }
  if (spec.sparkle) {
    g.strokeStyle = "#f5b400"; g.lineWidth = 11;
    for (const [x0, y0, x1, y1] of [[400, 120, 440, 80], [420, 170, 470, 160], [370, 90, 380, 40]]) {
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
  }
  if (spec.zzz) {
    g.fillStyle = INK; g.font = "bold 54px Arial Black, Arial"; g.fillText("z", 392, 150); g.font = "bold 38px Arial Black, Arial"; g.fillText("z", 432, 110);
  }
};

const orientSeg = (mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
  const len = Math.max(0.01, a.distanceTo(b));
  mesh.scale.set(1, len, 1);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
};

const std = (color: string, roughness = 0.6, metalness = 0.02) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

// ---------------------------------------------------------------- felt hats
const feltTexCache: Record<string, THREE.CanvasTexture> = {};
/** brushed felt: fine fibre speckle + soft mottling (tileable enough at hat scale) */
const feltTex = (base: string) => {
  if (feltTexCache[base]) return feltTexCache[base];
  const cv = document.createElement("canvas"); cv.width = cv.height = 256;
  const g = cv.getContext("2d")!;
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 40; i++) { g.fillStyle = rnd() > 0.5 ? "rgba(255,240,210,0.05)" : "rgba(40,30,20,0.06)"; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, 20 + rnd() * 40, 14 + rnd() * 30, rnd() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() > 0.5 ? "rgba(255,245,220,0.10)" : "rgba(30,22,14,0.12)"; const x = rnd() * 256, y = rnd() * 256, a = rnd() * 3; g.fillRect(x, y, 1 + Math.cos(a) * 3, 1 + Math.sin(a) * 3); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.anisotropy = 8;
  return (feltTexCache[base] = t);
};
const feltMat = (base: string) => new THREE.MeshStandardMaterial({ color: "#ffffff", map: feltTex(base), roughness: 0.95, metalness: 0 });
/** crown: lathe profile (rounded top) with a fore-and-aft centre crease and two front pinches */
const crownGeo = (rBase: number, rTop: number, h: number, crease: number, pinch: number) => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(rBase + (rTop - rBase) * t * t, h * t)); }
  for (let i = 1; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(rTop * Math.cos(a), h + Math.sin(a) * rTop * 0.28)); }
  const geo = new THREE.LatheGeometry(pts, 40);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = Math.max(0, (y - h * 0.55) / (h * 0.6));
    let dy = -crease * Math.exp(-((x / (rTop * 0.32)) ** 2)) * Math.min(1, k * 1.4);
    // front pinches: squeeze the sides near the front-top
    const front = Math.max(0, z / rTop);
    const sx = 1 - pinch * front * front * Math.min(1, k);
    p.setXYZ(i, x * sx, y + dy, z);
  }
  geo.computeVertexNormals();
  return geo;
};
/** brim ring from rIn to rOut; the left side (around angle `upAt`, x<0) folds 90 deg up against the crown */
const brimGeo = (rIn: number, rOut: number, thick: number, upSpan: number, droop: number) => {
  const seg = 72, rings = 6;
  const pos: number[] = [], idx: number[] = [], uv: number[] = [];
  const vert = (ang: number, d: number, top: boolean) => {
    // ang 0 = +Z front; x = sin, z = cos; left side = ang ~ -PI/2 (x<0)
    const dl = Math.abs(Math.atan2(Math.sin(ang + Math.PI / 2), Math.cos(ang + Math.PI / 2))); // angular distance to the left
    const w = Math.max(0, Math.min(1, (upSpan - dl) / (upSpan * 0.45)));
    const fold = w * w * (3 - 2 * w) * (Math.PI / 2) * 0.97;
    const r0 = rIn, rr = d; // radial distance from the centre
    const ext = rr - r0;
    const yDroop = -droop * (ext / (rOut - rIn)) ** 2 * (1 - w) * (0.6 + 0.4 * Math.abs(Math.cos(ang)));
    const rad = r0 + ext * Math.cos(fold);
    const y = ext * Math.sin(fold) + yDroop + (top ? thick / 2 : -thick / 2) * Math.cos(fold);
    const inset = (top ? -thick / 2 : thick / 2) * Math.sin(fold);
    return [Math.sin(ang) * (rad + inset), y, Math.cos(ang) * (rad + inset)];
  };
  for (const top of [true, false]) {
    for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
      const ang = (i / seg) * Math.PI * 2, d = rIn + ((rOut - rIn) * j) / rings;
      pos.push(...vert(ang, d, top)); uv.push(i / seg * 4, j / rings);
    }
  }
  const per = (rings + 1) * (seg + 1);
  for (let side = 0; side < 2; side++) for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = side * per + j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1;
    if (side === 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  // outer rim wall
  for (let i = 0; i < seg; i++) {
    const a = rings * (seg + 1) + i, b = a + 1, c = per + a, d = per + b;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
};
/** pleated puggaree band texture */
const puggareeTex = (base: string) => {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 64;
  const g = cv.getContext("2d")!;
  g.fillStyle = base; g.fillRect(0, 0, 512, 64);
  for (let k = 0; k < 7; k++) { const y = 4 + k * 8.6; g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(0, y, 512, 2); g.fillStyle = "rgba(255,250,230,0.18)"; g.fillRect(0, y + 3, 512, 2); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); t.anisotropy = 8;
  return t;
};
/** Rising Sun badge (bronze rays + crown), alpha card */
const risingSunTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const cv = document.createElement("canvas"); cv.width = cv.height = 256;
    const g = cv.getContext("2d")!;
    g.translate(128, 150);
    g.fillStyle = "#c8962e"; g.strokeStyle = "#5a3a10"; g.lineWidth = 4;
    for (let i = 0; i < 13; i++) {
      const a = Math.PI + (i / 12) * Math.PI;
      g.beginPath(); g.moveTo(Math.cos(a - 0.09) * 30, Math.sin(a - 0.09) * 30); g.lineTo(Math.cos(a) * (i % 2 ? 92 : 112), Math.sin(a) * (i % 2 ? 92 : 112)); g.lineTo(Math.cos(a + 0.09) * 30, Math.sin(a + 0.09) * 30); g.closePath(); g.fill(); g.stroke();
    }
    g.beginPath(); g.arc(0, 0, 40, Math.PI, 0); g.closePath(); g.fillStyle = "#e0b448"; g.fill(); g.stroke();
    g.fillStyle = "#e0b448"; g.fillRect(-70, 0, 140, 22); g.strokeRect(-70, 0, 140, 22);
    g.fillStyle = "#5a3a10"; g.font = "bold 16px serif"; g.textAlign = "center"; g.fillText("AUSTRALIA", 0, 17);
    g.beginPath(); g.moveTo(-18, -42); g.lineTo(-12, -62); g.lineTo(0, -50); g.lineTo(12, -62); g.lineTo(18, -42); g.closePath(); g.fillStyle = "#e0b448"; g.fill(); g.stroke();
    t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
})();
let _linen: THREE.CanvasTexture | null = null;
const linenTex = () => {
  if (_linen) return _linen;
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!; g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 3) { g.fillStyle = "rgba(0,0,0,0.05)"; g.fillRect(i, 0, 1, 128); g.fillRect(0, i, 128, 1); }
  for (let i = 0; i < 12; i++) { g.strokeStyle = "rgba(0,0,0,0.08)"; g.lineWidth = 3; g.beginPath(); g.moveTo((i * 37) % 128, 0); g.quadraticCurveTo(64, 64, (i * 53) % 128, 128); g.stroke(); }
  _linen = new THREE.CanvasTexture(cv); _linen.colorSpace = THREE.SRGBColorSpace; _linen.wrapS = _linen.wrapT = THREE.RepeatWrapping; _linen.repeat.set(2, 2);
  return _linen;
};
/** curved ostrich plume: a bent strip with a feathery alpha edge */
const featherGeo = () => {
  const g = new THREE.PlaneGeometry(0.16, 0.6, 2, 10);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.3; p.setZ(i, -y * y * 0.9); p.setX(i, p.getX(i) * (1 - y * 0.6)); p.setY(i, y); }
  g.computeVertexNormals();
  return g;
};
const outlineMaterial = () => {
  const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  m.userData.noTint = true;
  return m;
};
/** inverted-hull outline copy of a mesh (same geometry, scaled up, back faces only) */
const hull = (src: THREE.Mesh, s: number | V3, m: THREE.Material) => {
  const o = new THREE.Mesh(src.geometry, m);
  o.position.copy(src.position); o.rotation.copy(src.rotation);
  const sc = typeof s === "number" ? [s, s, s] : s;
  o.scale.set(src.scale.x * sc[0], src.scale.y * sc[1], src.scale.z * sc[2]);
  return o;
};

const skirtTex = (base: string, kind: Outfit) => {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256;
  const g = cv.getContext("2d")!;
  g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 28) { const gr = g.createLinearGradient(x, 0, x + 28, 0); gr.addColorStop(0, "rgba(0,0,0,0.18)"); gr.addColorStop(0.5, "rgba(255,240,220,0.08)"); gr.addColorStop(1, "rgba(0,0,0,0.18)"); g.fillStyle = gr; g.fillRect(x, 0, 28, 256); }
  for (let i = 0; i < 500; i++) { g.fillStyle = i % 2 ? "rgba(255,240,210,0.05)" : "rgba(0,0,0,0.07)"; g.fillRect((i * 97) % 512, (i * 61) % 256, 8, 3); }
  // hem band (+ apron front for peasant women)
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 226, 512, 30);
  if (kind === "peasant_w" || kind === "peasant_w2") { g.fillStyle = kind === "peasant_w" ? "#e8e0cc" : "#d8cca8"; g.fillRect(190, 0, 132, 236); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(190, -4, 132, 240); }
  if (kind === "bride") { for (let i = 0; i < 30; i++) { g.fillStyle = ["#f2c84a", "#f2f0ea", "#e86a7a"][i % 3]; g.beginPath(); g.arc((i * 71) % 512, 40 + (i * 37) % 180, 7, 0, 7); g.fill(); } g.fillStyle = "#f2c84a"; g.fillRect(0, 214, 512, 10); }
  if (kind === "council") { g.fillStyle = "#e8dcc4"; g.fillRect(0, 222, 512, 34); g.fillRect(238, 0, 36, 256); }
  if (kind === "priest") { g.fillStyle = "#f4f0e8"; g.fillRect(0, 0, 512, 150); g.strokeStyle = "rgba(120,110,100,0.4)"; for (let x = 0; x < 512; x += 16) { g.beginPath(); g.arc(x, 150, 8, 0, Math.PI); g.stroke(); } }
  if (kind === "doctor") { g.fillStyle = "rgba(255,255,255,0.06)"; for (let x = 0; x < 512; x += 40) g.fillRect(x, 0, 6, 256); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping;
  return t;
};

export class Actor {
  root = new THREE.Group();
  bodyPivot = new THREE.Group();
  headPivot = new THREE.Group();
  headSquash = new THREE.Group();
  handLAnchor = new THREE.Group();
  handRAnchor = new THREE.Group();

  private faceCtx: CanvasRenderingContext2D;
  private faceTex: THREE.CanvasTexture;
  private lastFaceKey = "";
  private limbMat = new THREE.MeshStandardMaterial({ color: "#2a2420", roughness: 0.8 });
  private arms: THREE.Mesh[] = [];
  private legs: THREE.Mesh[] = [];
  private mustache: string | null = null;
  private outline = outlineMaterial();
  skirt: THREE.Mesh | null = null;
  footMat: THREE.MeshStandardMaterial | null = null;
  skirtPivot = new THREE.Group();

  constructor(o: ActorOpts) {
    this.root.add(this.bodyPivot);
    this.mustache = o.mustache ?? null;

    const torsoGeo = new THREE.CapsuleGeometry(0.29, 0.44, 12, 24);
    const torso = new THREE.Mesh(torsoGeo, new THREE.MeshStandardMaterial({ map: outfitTex(o.outfit), roughness: 0.78, metalness: 0.02 }));
    torso.position.set(0, 1.0, 0);
    torso.rotation.y = Math.PI;
    if (o.bulk) torso.scale.set(o.bulk, 1, o.bulk * 0.92);
    torso.castShadow = true; torso.receiveShadow = true;
    this.bodyPivot.add(torso, hull(torso, OUT.torso, this.outline));
    // trousers: short capsule hips in a darker cloth
    const hipCol = o.outfit === "pinstripe" ? "#24262e" : o.outfit === "gendarme" ? "#2a3048" : o.outfit === "waiter" ? "#1a1a1e" : o.outfit === "labcoat" ? "#3a3c46" : o.outfit === "scrubs" ? "#4a8a76" : o.outfit === "cardigan" ? "#5a4a52" : o.hose ? o.hose[0] : ARMY.has(o.outfit) ? (ARMY_HIP[o.outfit] ?? "#4a3a2a") : BOSTON.has(o.outfit) ? (o.outfit === "worker" ? "#2e2a28" : o.outfit === "nurse" ? "#6a7a92" : o.outfit === "newsboy" ? "#5a4e40" : BASE[o.outfit]) : MEDIEVAL.has(o.outfit) ? (o.skirt ?? "#4a3a2a") : o.outfit === "farmer" ? "#4a3a2a" : o.outfit.startsWith("suit") || o.outfit === "official" ? BASE[o.outfit] : "#6f633f";
    const hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.06, 8, 18), std(hipCol, 0.85));
    hips.position.set(0, 0.72, 0); hips.scale.set(1, 0.9, 0.92); hips.castShadow = true;
    this.bodyPivot.add(hips, hull(hips, [1.1, 1.08, 1.1], this.outline));
    if (o.skirt) {
      // long skirt / gown: lathe bell from the waist to the hem, with fold ridges; flares on spins (setPose.skirtFlare)
      const hem = o.skirtLen ?? 0.12;
      const pts: THREE.Vector2[] = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(0.27 + t * 0.2 + t * t * 0.08, 0.86 - t * (0.86 - hem))); }
      const sg = new THREE.LatheGeometry(pts, 40);
      const sp = sg.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i); const a = Math.atan2(x, z); const k = 1 + Math.sin(a * 9) * 0.045 * (1 - (y - hem) / (0.86 - hem)); sp.setXYZ(i, x * k, y, z * k); }
      sg.computeVertexNormals();
      const sm = new THREE.MeshStandardMaterial({ color: "#ffffff", map: skirtTex(o.skirt, o.outfit), roughness: 0.85, side: THREE.DoubleSide });
      this.skirt = new THREE.Mesh(sg, sm); this.skirt.castShadow = true; this.skirt.receiveShadow = true;
      const sh = new THREE.Mesh(sg, this.outline); sh.scale.set(1.05, 1.0, 1.05); sh.position.y = -0.005; this.skirt.add(sh);
      this.skirtPivot.position.set(0, 0, 0); this.skirtPivot.add(this.skirt); this.bodyPivot.add(this.skirtPivot);
    }

    // head (cream, unlit) + thick outline; squash group for talk bounce
    this.headPivot.position.set(0, 1.84, 0);
    this.headPivot.add(this.headSquash);
    const headGeo = new THREE.SphereGeometry(0.42, 32, 24);
    const head = new THREE.Mesh(headGeo, faceFillMaterial());
    head.scale.set(1.04, 0.97, 0.98);
    head.castShadow = true;
    this.headSquash.add(head, hull(head, OUT.head, this.outline));
    // ears
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), faceFillMaterial());
      ear.position.set(sx * 0.43, -0.02, 0.02); ear.scale.set(0.6, 1, 0.8);
      this.headSquash.add(ear, hull(ear, 1.28, this.outline));
    }
    // no nose bump (user: faces as in the earlier shorts)
    const faceCv = document.createElement("canvas");
    const FS = o.lite ? 256 : 512;
    faceCv.width = FS; faceCv.height = FS;
    this.faceCtx = faceCv.getContext("2d")!;
    if (FS !== 512) this.faceCtx.scale(FS / 512, FS / 512);
    this.faceTex = new THREE.CanvasTexture(faceCv);
    this.faceTex.colorSpace = THREE.SRGBColorSpace;
    this.faceTex.anisotropy = 8;
    const faceGeo = new THREE.SphereGeometry(0.432, 24, 16, Math.PI * 0.16, Math.PI * 0.68, Math.PI * 0.22, Math.PI * 0.56);
    const faceMat = new THREE.MeshBasicMaterial({ map: this.faceTex, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });
    faceMat.userData.noTint = true;
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.scale.set(1.04, 0.97, 0.98);
    faceMesh.renderOrder = 2;
    this.headSquash.add(faceMesh);

    this.buildHat(o.hat, o.hair ?? "#4a3020");
    this.bodyPivot.add(this.headPivot);

    const segGeo = new THREE.CylinderGeometry(0.046, 0.046, 1, 10);
    const jointGeo = new THREE.SphereGeometry(0.05, 10, 8);
    const handGeo = new THREE.SphereGeometry(0.075, 12, 10);
    const mk = (geo: THREE.BufferGeometry, m: THREE.Material = this.limbMat) => { const ms = new THREE.Mesh(geo, m); ms.castShadow = true; return ms; };
    const handMat = faceFillMaterial();
    this.arms = [mk(segGeo), mk(segGeo), mk(jointGeo), mk(handGeo, handMat), mk(segGeo), mk(segGeo), mk(jointGeo), mk(handGeo, handMat)];
    const footGeo = new THREE.SphereGeometry(0.09, 12, 8);
    footGeo.scale(1, 0.55, 1.7);
    const bootMat = std(o.shoes ?? (o.outfit === "soldier" || o.outfit === "major" ? "#4a2e1a" : "#1e1a18"), 0.45);
    this.legs = [mk(segGeo), mk(segGeo), mk(jointGeo), mk(footGeo, bootMat), mk(segGeo), mk(segGeo), mk(jointGeo), mk(footGeo, bootMat)];
    // hand outlines (cream hands need an ink rim)
    for (const h of [this.arms[3], this.arms[7]]) h.add(hull(new THREE.Mesh(handGeo), 1.3, this.outline));
    this.bodyPivot.add(...this.arms, this.handLAnchor, this.handRAnchor);
    this.root.add(...this.legs);
    if (o.hose) { this.legs[0].material = std(o.hose[0], 0.8); this.legs[1].material = std(o.hose[0], 0.8); this.legs[4].material = std(o.hose[1], 0.8); this.legs[5].material = std(o.hose[1], 0.8); this.legs[2].material = std(o.hose[0], 0.8); this.legs[6].material = std(o.hose[1], 0.8); }
    this.footMat = bootMat;
    // puttees / leggings for soldiers
    if (o.outfit === "soldier" || o.outfit === "major") {
      this.legs[1].material = std("#6f633f", 0.9); this.legs[5].material = std("#6f633f", 0.9);
    }
  }

  private buildHat(hat: Hat, hairCol: string) {
    const hp = this.headSquash;
    const ol = this.outline;
    const add = (m: THREE.Mesh, s: number | V3 = 1.06) => { m.castShadow = true; hp.add(m, hull(m, s, ol)); return m; };
    const hair = std(hairCol, 0.6);
    const capOf = (m: THREE.Material, r = 0.452, cut = 0.42) => {
      const c = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, Math.PI * cut), m);
      c.position.set(0, 0.03, -0.02); return c;
    };
    const sideHair = () => {
      // side/back hair only (front 130 deg left clear for the face), sized off the head so it never z-fights
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 10, Math.PI * 0.86, Math.PI * 1.28, Math.PI * 0.16, Math.PI * 0.3), hair);
      h.scale.set(1.04 * 1.035, 0.97 * 1.035, 0.98 * 1.035); h.position.set(0, 0.0, -0.01); hp.add(h);
    };
    if (hat === "slouch") {
      // Australian slouch hat: khaki felt crown with a centre crease and front pinches, puggaree, brim pinned up on
      // the LEFT against the crown with a Rising Sun badge, slight droop front and back
      const felt = feltMat("#a08a5c");
      const crown = new THREE.Mesh(crownGeo(0.4, 0.35, 0.32, 0.075, 0.12), felt);
      crown.position.set(0, 0.3, -0.02); add(crown, [1.06, 1.05, 1.06]);
      const pug = new THREE.Mesh(new THREE.CylinderGeometry(0.398, 0.405, 0.11, 40, 1, true), new THREE.MeshStandardMaterial({ map: puggareeTex("#b8a274"), roughness: 0.9 }));
      pug.position.set(0, 0.37, -0.02); hp.add(pug);
      const brim = new THREE.Mesh(brimGeo(0.39, 0.74, 0.03, 0.95, 0.05), felt);
      brim.position.set(0, 0.32, -0.02); brim.scale.set(1, 1, 0.94); add(brim, [1.025, 1.05, 1.025]);
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshStandardMaterial({ map: risingSunTex(), transparent: true, alphaTest: 0.3, roughness: 0.35, metalness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }));
      badge.position.set(-0.43, 0.52, -0.02); badge.rotation.y = -Math.PI / 2; hp.add(badge);
      sideHair();
    } else if (hat === "peaked") {
      // officer's service cap: khaki top tilted slightly forward, scarlet band, curved leather peak, chin strap, badge
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.13, 36), std("#b3261e", 0.6));
      band.position.y = 0.31; add(band, [1.05, 1.08, 1.05]);
      const topGeo = new THREE.CylinderGeometry(0.55, 0.45, 0.16, 36);
      const top = new THREE.Mesh(topGeo, feltMat("#8a7a50"));
      top.position.set(0, 0.45, 0.02); top.rotation.x = 0.06; add(top, [1.04, 1.1, 1.04]);
      // front peak: half disc in front of the band, bent down at the tip
      const visorGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.03, 28, 1, false, -Math.PI / 2, Math.PI);
      const vp = visorGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < vp.count; i++) { const x = vp.getX(i), z = vp.getZ(i); vp.setY(i, vp.getY(i) - 0.55 * z * z - 0.12 * x * x); }
      visorGeo.computeVertexNormals();
      const visor = new THREE.Mesh(visorGeo, std("#22160e", 0.22, 0.25));
      visor.position.set(0, 0.27, 0.05); visor.scale.set(0.95, 1, 0.75); visor.rotation.x = 0.18; add(visor, [1.03, 1.3, 1.03]);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.445, 0.014, 6, 40, Math.PI * 0.9), std("#3a2414", 0.4, 0.3));
      strap.rotation.set(Math.PI / 2, 0, Math.PI * 0.05); strap.position.set(0, 0.255, 0.0); hp.add(strap);
      for (const sx of [-1, 1]) { const btn = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), std("#e1bc52", 0.3, 0.85)); btn.position.set(sx * 0.43, 0.26, 0.08); hp.add(btn); }
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), new THREE.MeshStandardMaterial({ map: risingSunTex(), transparent: true, alphaTest: 0.3, roughness: 0.3, metalness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
      badge.position.set(0, 0.35, 0.452); hp.add(badge);
      sideHair();
    } else if (hat === "akubra") {
      const felt = feltMat("#7a5a3a");
      const crown = new THREE.Mesh(crownGeo(0.39, 0.33, 0.3, 0.07, 0.16), felt);
      crown.position.set(0, 0.31, -0.02); add(crown, [1.06, 1.05, 1.06]);
      const brim = new THREE.Mesh(brimGeo(0.38, 0.76, 0.03, 0.0, 0.07), felt);
      brim.position.set(0, 0.33, -0.02); add(brim, [1.025, 1.05, 1.025]);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.392, 0.398, 0.07, 32, 1, true), std("#3a2618", 0.7));
      band.position.set(0, 0.37, -0.02); hp.add(band);
      sideHair();
    } else if (hat === "kepi") {
      // French gendarme kepi: navy drum, sloping forward, black visor, silver band + badge
      const navy = std("#1c2440", 0.55), blk = std("#121214", 0.3, 0.1), silver = std("#d8dce4", 0.3, 0.8);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.4, 0.36, 24), navy); drum.position.set(0, 0.42, -0.04); drum.rotation.x = -0.12; add(drum, [1.04, 1.03, 1.04]);
      const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.025, 24, 1, false, -0.9, 1.8), blk); visor.position.set(0, 0.26, 0.1); visor.rotation.x = 0.2; add(visor, [1.03, 1.5, 1.03]);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.404, 0.404, 0.06, 24, 1, true), silver); band.position.set(0, 0.3, -0.04); hp.add(band);
      const badge = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), silver); badge.scale.set(1, 1.2, 0.4); badge.position.set(0, 0.45, 0.34); hp.add(badge);
      sideHair();
    } else if (hat === "homburg") {
      // Lustig's homburg: dented crown, curled brim, ribbon
      const felt = std("#2a2a30", 0.5), rib = std("#121214", 0.4);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.34, 24), felt); crown.position.set(0, 0.46, -0.02); add(crown, [1.04, 1.03, 1.04]);
      const dent = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.34, 4, 8), std("#1e1e24", 0.5)); dent.rotation.x = Math.PI / 2; dent.position.set(0, 0.63, -0.02); hp.add(dent);
      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.04, 8, 28), felt); brim.rotation.x = Math.PI / 2; brim.position.set(0, 0.3, -0.02); add(brim, 1.03);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.02, 28), felt); disc.position.set(0, 0.3, -0.02); hp.add(disc);
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.382, 0.384, 0.07, 24, 1, true), rib); ribbon.position.set(0, 0.34, -0.02); hp.add(ribbon);
      sideHair();
    } else if (hat === "bowler") {
      const blk = std("#1c1b1f", 0.45);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), blk);
      dome.position.set(0, 0.3, -0.02); dome.scale.set(1, 0.85, 1); add(dome);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.03, 28), blk);
      brim.position.set(0, 0.3, -0.02); add(brim, [1.04, 1.6, 1.04]);
      sideHair();
    } else if (hat === "flatcap") {
      const cloth = std("#5e5a52", 0.9);
      const cap = capOf(cloth, 0.46, 0.33); cap.scale.set(1.04, 0.95, 1.06); add(cap);
      const peak = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.035, 20, 1, false, -Math.PI / 2, Math.PI), cloth);
      peak.position.set(0, 0.2, 0.36); peak.rotation.x = 0.14; add(peak, [1.05, 1.6, 1.05]);
      sideHair();
    } else if (hat === "slick") {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.452, 26, 14, Math.PI * 0.58, Math.PI * 1.84, 0, Math.PI * 0.5), std(hairCol, 0.35, 0.1));
      h.position.set(0, 0.03, -0.02); add(h, 1.05);
    } else if (hat === "coif" || hat === "kerchief") {
      // white linen coif (cap hugging the skull, frilled edge framing the face, lappets) / coloured kerchief knotted at the nape
      const linen = new THREE.MeshStandardMaterial({ color: hat === "coif" ? "#f6f1e6" : hairCol, roughness: 0.92, map: linenTex() });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.462, 32, 18, Math.PI * 0.72, Math.PI * 1.56, 0, Math.PI * 0.62), linen);
      cap.position.set(0, 0.02, -0.02); cap.scale.set(1.04, 1.0, 1.02); add(cap, 1.045);
      const frill = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 8, 36, Math.PI * 1.1), linen);
      frill.position.set(0, 0.06, 0.06); frill.rotation.set(-0.35, 0, Math.PI * -0.05 + Math.PI * 0.0); frill.rotation.z = -Math.PI * 0.05; frill.rotation.y = 0; frill.rotation.x = -0.3;
      frill.rotateZ(-Math.PI * 0.05); add(frill, 1.15);
      if (hat === "coif") for (const sx of [-1, 1]) { const lap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.03), linen); lap.position.set(sx * 0.4, -0.3, -0.04); lap.rotation.set(0.1, sx * 0.3, sx * 0.1); add(lap, 1.08); }
      else { const knot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), linen); knot.position.set(0, -0.12, -0.44); add(knot, 1.15); for (const sx of [-1, 1]) { const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 6), linen); tail.position.set(sx * 0.06, -0.26, -0.45); tail.rotation.z = sx * 0.3; add(tail, 1.1); } }
      // hair peeking at the temples
      for (const sx of [-1, 1]) { const lock = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), hair); lock.position.set(sx * 0.33, 0.12, 0.24); lock.scale.set(0.9, 0.6, 0.5); hp.add(lock); }
    } else if (hat === "bonnet" || hat === "feathercap") {
      // flat Renaissance bonnet (Barett): wide soft disc tilted to one side, band, ostrich feather
      const cloth = feltMat(hat === "bonnet" ? "#1e1c22" : "#8a1e2a");
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.44, 0.1, 32), cloth); band.position.set(0, 0.3, -0.01); add(band, [1.05, 1.1, 1.05]);
      const disc = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), cloth); disc.scale.set(1, 0.16, 1); disc.position.set(0.05, 0.34, -0.02); disc.rotation.z = -0.14; add(disc, [1.03, 1.3, 1.03]);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.035, 8, 40), cloth); rim.rotation.x = Math.PI / 2; rim.position.set(0.05, 0.34, -0.02); rim.rotation.y = 0; rim.rotateY(0); rim.rotation.z = 0; add(rim, 1.08);
      const fth = new THREE.Mesh(featherGeo(), new THREE.MeshStandardMaterial({ color: hat === "bonnet" ? "#f4f0e6" : "#f0c040", roughness: 0.8, side: THREE.DoubleSide }));
      fth.position.set(0.42, 0.42, 0.05); fth.rotation.set(0.2, 0.3, -0.5); hp.add(fth);
      sideHair();
    } else if (hat === "doctorcap") {
      // physician's round black pileus + red tassel button
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.43, 0.32, 32), feltMat("#141216")); cap.position.set(0, 0.36, -0.02); add(cap, [1.05, 1.08, 1.05]);
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), feltMat("#141216")); top.scale.set(1, 0.25, 1); top.position.set(0, 0.52, -0.02); add(top, 1.06);
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), std("#a8201e", 0.6)); btn.position.set(0, 0.63, -0.02); add(btn, 1.2);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 10, Math.PI * 0.86, Math.PI * 1.28, Math.PI * 0.3, Math.PI * 0.28), std("#d8d4cc", 0.7));
      h.scale.set(1.08, 1.0, 1.03); hp.add(h); // grey hair below the cap
    } else if (hat === "nightcap") {
      const cl = new THREE.MeshStandardMaterial({ color: "#f2ece0", roughness: 0.95, map: linenTex() });
      const cap = capOf(cl, 0.46, 0.4); add(cap);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 18), cl); cone.position.set(0.18, 0.6, -0.12); cone.rotation.set(-0.4, 0, -1.0); add(cone, 1.06);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), cl); pom.position.set(0.5, 0.62, -0.32); add(pom, 1.15);
      sideHair();
    } else if (hat === "hood") {
      // chaperon hood with a short shoulder cape (liripipe tail down the back)
      const wool = feltMat(hairCol === "#2a4a2a" ? "#3a5a3a" : "#6a3a2a");
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 18, Math.PI * 0.7, Math.PI * 1.6, 0, Math.PI * 0.75), wool);
      hd.position.set(0, 0.03, -0.04); add(hd, 1.04);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.09, 0.8, 8), wool); tail.position.set(0, -0.1, -0.58); tail.rotation.x = 0.35; add(tail, 1.1);
    } else if (hat === "kettle") {
      // kettle helmet: steel dome + wide flat brim + comb ridge
      const steel = std("#b8bcc2", 0.3, 0.85);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), steel); dome.position.set(0, 0.24, -0.02); dome.scale.set(1, 0.95, 1); add(dome, 1.05);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.03, 36), steel); brim.position.set(0, 0.24, -0.02); brim.rotation.x = 0.05; add(brim, [1.03, 1.5, 1.03]);
      const comb = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.025, 6, 30, Math.PI), steel); comb.rotation.y = Math.PI / 2; comb.position.set(0, 0.24, -0.02); add(comb, 1.1);
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; const r = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 4), std("#5a5e64", 0.4, 0.8)); r.position.set(Math.sin(a) * 0.45, 0.27, Math.cos(a) * 0.45 - 0.02); hp.add(r); }
      sideHair();
    } else if (hat === "tonsure") {
      // monk's tonsure: crown of hair around a bald top
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 10, 32), hair); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.2, -0.04); add(ring, 1.06);
      sideHair();
    } else if (hat === "wreath") {
      const leaf = std("#3a7a3a", 0.7);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 36), leaf); ring.rotation.x = Math.PI / 2 - 0.15; ring.position.set(0, 0.26, -0.02); add(ring, 1.1);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; const fl = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), std(["#f2c84a", "#f2f0ea", "#e86a7a"][k % 3], 0.6)); fl.position.set(Math.sin(a) * 0.43, 0.26 + Math.cos(a) * 0.06, Math.cos(a) * 0.43 - 0.02); hp.add(fl); }
      const h = capOf(hair, 0.452, 0.36); add(h, 1.04);
      const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.6, 6, 10), hair); braid.position.set(0, -0.32, -0.42); braid.rotation.x = 0.2; add(braid, 1.1);
    } else if (hat === "bakercap") {
      const cl = new THREE.MeshStandardMaterial({ color: "#f8f4ea", roughness: 0.9, map: linenTex() });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 14), cl); cap.scale.set(1, 0.55, 1); cap.position.set(0, 0.42, -0.04); add(cap);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.12, 30), cl); band.position.set(0, 0.32, -0.02); add(band, [1.05, 1.1, 1.05]);
      sideHair();
    } else if (hat === "curly") {
      const cap = capOf(hair, 0.452, 0.4); add(cap, 1.04);
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; if (Math.cos(a) > 0.55) continue; const c = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), hair); c.position.set(Math.sin(a) * 0.42, 0.18 + (k % 2) * 0.08, Math.cos(a) * 0.42 - 0.02); add(c, 1.12); }
      sideHair();
    } else if (hat === "bald") {
      sideHair();
    } else if (hat === "fedora") {
      const felt = feltMat("#4a4440");
      const crown = new THREE.Mesh(crownGeo(0.37, 0.32, 0.3, 0.06, 0.14), felt); crown.position.set(0, 0.3, -0.02); add(crown, [1.04, 1.03, 1.04]);
      const brim = new THREE.Mesh(brimGeo(0.36, 0.66, 0.025, 0.0, -0.05), felt); brim.position.set(0, 0.31, -0.02); add(brim, [1.025, 1.05, 1.025]);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.372, 0.378, 0.07, 32, 1, true), std("#1a1616", 0.6)); band.position.set(0, 0.35, -0.02); hp.add(band);
      sideHair();
    } else if (hat === "firehelmet") {
      // leather fire helmet: high comb, long rear brim, brass eagle + front shield
      const lea = std("#1a1a1e", 0.35, 0.1);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), lea); dome.position.set(0, 0.16, -0.02); dome.scale.set(1, 0.9, 1.08); add(dome);
      for (let k = -3; k <= 3; k++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.012, 4, 24, Math.PI), lea); rib.rotation.set(0, Math.PI / 2 + k * 0.22, 0); rib.position.set(0, 0.16, -0.02); rib.scale.set(1, 0.9, 1.08); hp.add(rib); }
      const brimShape = new THREE.Shape(); brimShape.absellipse(0, 0, 0.62, 0.78, 0, Math.PI * 2, false, 0);
      const bg = new THREE.ExtrudeGeometry(brimShape, { depth: 0.025, bevelEnabled: false }); bg.rotateX(-Math.PI / 2);
      const brim = new THREE.Mesh(bg, lea); brim.position.set(0, 0.16, -0.18); add(brim, [1.03, 1.5, 1.03]);
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.03), std("#e0b448", 0.3, 0.8)); shield.position.set(0, 0.42, 0.44); shield.rotation.x = -0.25; add(shield, 1.08);
      const eagle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), std("#e0b448", 0.3, 0.8)); eagle.position.set(0, 0.62, 0.34); hp.add(eagle);
    } else if (hat === "ladyhat") {
      const felt = feltMat(hairCol === "#3a2a1a" ? "#3a2a4a" : "#5a2a3a");
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), felt); crown.position.set(0, 0.08, -0.02); crown.scale.set(1.05, 1.1, 1.05); add(crown);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.76, 0.03, 32), felt); brim.position.set(0, 0.24, -0.02); brim.rotation.x = -0.12; add(brim, [1.03, 1.6, 1.03]);
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.48, 0.08, 32, 1, true), std("#c8a060", 0.6)); ribbon.position.set(0, 0.29, -0.02); hp.add(ribbon);
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), std("#e86a7a", 0.6)); flower.position.set(0.36, 0.33, 0.18); add(flower, 1.15);
      sideHair();
    } else if (hat === "nursecap") {
      const cap = capOf(std("#f6f4ee", 0.8), 0.46, 0.36); add(cap);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.04), std("#c8201e", 0.6)); band.position.set(0, 0.36, 0.34); band.rotation.x = -0.5; add(band, 1.1);
      sideHair();
    } else if (hat === "wig") {
      // short grey judge's peruke: rolled curls at the sides
      const w = std("#e8e4dc", 0.8);
      const cap = capOf(w, 0.46, 0.45); add(cap, 1.04);
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.04, 8, 14), w); c.rotation.y = Math.PI / 2; c.position.set(sx * 0.44, 0.0 - k * 0.12, -0.08); add(c, 1.12); }
    } else if (hat === "kaskett") {
      // Austrian 1769 infantry Kaskett: black leather skull cap, tall front plate with brass rim + cipher, brass comb
      const lea = std("#1c1a1c", 0.35, 0.1), brass = std("#d8a840", 0.3, 0.85);
      const cap = capOf(lea, 0.462, 0.46); add(cap);
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.44, 24, 1, true, -0.85, 1.7), lea); plate.position.set(0, 0.42, -0.02); add(plate, [1.04, 1.04, 1.04]);
      (plate.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.016, 4, 24, 1.7), brass); rim.rotation.set(-Math.PI / 2, 0, Math.PI / 2 - 0.85); rim.position.set(0, 0.64, -0.02); hp.add(rim);
      const badge = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), brass); badge.scale.set(1, 1.2, 0.3); badge.position.set(0, 0.42, 0.46); add(badge, 1.15);
      const comb = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.5, 4, 8), brass); comb.rotation.x = Math.PI / 2; comb.position.set(0, 0.5, -0.12); add(comb, 1.2);
      sideHair();
    } else if (hat === "bicorne" || hat === "tricorne") {
      // black felt cocked hat: bicorne worn side to side with gold lace + black-yellow cockade; tricorne = 3 upturned corners
      const felt = feltMat("#1c1a1e"), gold = std("#e0b448", 0.35, 0.8);
      if (hat === "bicorne") {
        const sh = new THREE.Shape(); sh.moveTo(-0.78, 0.02); sh.quadraticCurveTo(0, 0.78, 0.78, 0.02); sh.quadraticCurveTo(0, 0.12, -0.78, 0.02);
        const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 18 }); geo.translate(0, 0, -0.1);
        const hb = new THREE.Mesh(geo, felt); hb.position.set(0, 0.3, -0.02); add(hb, [1.03, 1.05, 1.15]);
        const lace = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.02, 4, 30, Math.PI * 0.86), gold); lace.position.set(0, 0.2, 0.12); lace.rotation.z = Math.PI * 0.07; lace.scale.set(1.18, 0.9, 1); hp.add(lace);
        const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16), std("#e8c040", 0.6)); ck.rotation.x = Math.PI / 2; ck.position.set(0.16, 0.62, 0.13); add(ck, 1.15);
        const ck2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 12), std("#141214", 0.6)); ck2.rotation.x = Math.PI / 2; ck2.position.set(0.16, 0.62, 0.15); hp.add(ck2);
      } else {
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.26, 24), felt); crown.position.set(0, 0.36, -0.02); add(crown);
        for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; const flap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.035), felt); flap.position.set(Math.sin(a) * 0.42, 0.42, Math.cos(a) * 0.42 - 0.02); flap.rotation.set(-0.35, a, 0); flap.rotation.order = "YXZ"; add(flap, 1.08); }
        const lace = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.016, 4, 3), gold); lace.rotation.x = Math.PI / 2; lace.position.set(0, 0.52, -0.02); hp.add(lace);
      }
      sideHair();
    } else if (hat === "ushanka") {
      // Soviet fur ushanka: fur crown, turned-up front flap with a red star, ear flaps
      const fur = std("#3a2c22", 0.97);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.45, 0.34, 28), fur); cyl.position.set(0, 0.42, -0.02); add(cyl);
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.43, 24, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), fur); top.scale.y = 0.35; top.position.set(0, 0.59, -0.02); add(top);
      const front = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.12), fur); front.position.set(0, 0.5, 0.38); front.rotation.x = -0.2; add(front, 1.05);
      for (const sx of [-1, 1]) { const flap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.3), fur); flap.position.set(sx * 0.46, 0.18, -0.02); flap.rotation.z = sx * 0.12; add(flap, 1.06); }
      const star = new THREE.Mesh(new THREE.CircleGeometry(0.06, 5), std("#d8262a", 0.4, 0.3)); star.position.set(0, 0.52, 0.45); star.rotation.x = -0.2; hp.add(star);
    } else if (hat === "surgcap") {
      const cap = capOf(std("#7ab8a4", 0.85), 0.47, 0.34); add(cap);
      sideHair();
    } else if (hat === "headphones") {
      const cap = capOf(hair, 0.452, 0.4); add(cap, 1.03);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.03, 6, 24, Math.PI), std("#2a2a2e", 0.4, 0.4)); band.position.set(0, 0.16, -0.02); band.rotation.y = Math.PI / 2; band.rotation.z = Math.PI / 2; band.rotation.set(0, Math.PI / 2, 0); hp.add(band);
      for (const sx of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 16), std("#1a1a1e", 0.4, 0.3)); cup.rotation.z = Math.PI / 2; cup.position.set(sx * 0.47, 0.12, -0.02); add(cup, 1.1); }
      sideHair();
    } else if (hat === "csako" || hat === "kalpak" || hat === "fez") {
      // hussar csako (red felt, yellow cords, black-yellow plume), fur kalpak with a red bag, or Grenzer red cap with a tassel
      const tall = hat === "csako" ? 0.56 : hat === "kalpak" ? 0.5 : 0.36;
      const body = hat === "kalpak" ? std("#2a1e18", 0.95) : feltMat(hat === "csako" ? "#a8222a" : "#b02626");
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(hat === "csako" ? 0.44 : 0.42, hat === "fez" ? 0.44 : 0.4, tall, 28), body); cyl.position.set(0, 0.26 + tall / 2, -0.02); add(cyl);
      if (hat === "kalpak") {
        for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2; const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), body); tuft.position.set(Math.sin(a) * 0.42, 0.3 + (k % 5) * 0.09, Math.cos(a) * 0.42 - 0.02); hp.add(tuft); }
        const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.3, 4, 8), std("#b0222a", 0.8)); bag.position.set(0.28, 0.66, -0.3); bag.rotation.z = -1.1; add(bag, 1.12);
      }
      if (hat === "csako") {
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 28), std("#141214", 0.4)); top.position.set(0, 0.26 + tall, -0.02); add(top, 1.05);
        const cord = std("#f0c040", 0.6);
        for (const y of [0.42, 0.58]) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.435, 0.02, 4, 28), cord); c.rotation.x = Math.PI / 2; c.position.set(0, y, -0.02); hp.add(c); }
        const plume = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.32, 4, 8), std("#141214", 0.9)); plume.position.set(0, 0.26 + tall + 0.2, 0.32); add(plume, 1.15);
        const plume2 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), std("#f0c040", 0.8)); plume2.position.set(0, 0.26 + tall + 0.02, 0.36); hp.add(plume2);
        const peak = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.03, 24, 1, false, -0.9, 1.8), std("#141214", 0.3)); peak.position.set(0, 0.28, 0.06); peak.rotation.x = 0.15; add(peak, 1.05);
      }
      if (hat === "fez") { const tas = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.22, 4, 6), std("#1a1412", 0.8)); tas.position.set(0.3, 0.56, -0.1); tas.rotation.z = -0.6; add(tas, 1.2); }
      sideHair();
    } else if (hat === "bork") {
      // janissary bork: tall white felt cap folding down the back, gilded spoon-holder plate at the front
      const felt = feltMat("#f2ece0");
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.3, 24), felt); base.position.set(0, 0.36, -0.02); add(base);
      const pts: THREE.Vector3[] = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(new THREE.Vector3(0, 0.5 + Math.sin(t * Math.PI * 0.6) * 0.5, -0.02 - t * t * 0.9)); }
      const fold = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.3, 14), felt); add(fold, 1.05);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.36, 0.05), std("#e0b448", 0.35, 0.8)); plate.position.set(0, 0.5, 0.42); plate.rotation.x = -0.12; add(plate, 1.1);
      sideHair();
    } else if (hat === "turban") {
      const cloth = std("#f4efe4", 0.9);
      const cap = capOf(std("#a8222a", 0.8), 0.45, 0.42); cap.scale.set(1, 1.25, 1); add(cap);
      for (let k = 0; k < 4; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.44 - k * 0.03, 0.09, 8, 24), cloth); t.rotation.set(Math.PI / 2 + (k % 2 ? 0.12 : -0.12), 0, 0); t.position.set(0, 0.24 + k * 0.1, -0.02); add(t, 1.06); }
      sideHair();
    } else if (hat === "bun") {
      const cap = capOf(hair, 0.452, 0.42); add(cap, 1.04);
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), hair); bun.position.set(0, 0.5, -0.3); add(bun, 1.1);
      sideHair();
    }
  }

  setFace(spec: FaceSpec) {
    const full = { ...spec, mustache: this.mustache };
    const key = JSON.stringify(full);
    if (key === this.lastFaceKey) return;
    this.lastFaceKey = key;
    drawFace(this.faceCtx, full);
    this.faceTex.needsUpdate = true;
  }

  /** v3 head bob + squash on stressed syllables: 0 = rest, 1 = full accent */
  setTalk(amount: number) {
    const a = Math.max(0, Math.min(1, amount));
    this.headSquash.scale.set(1 + a * 0.05, 1 - a * 0.06, 1 + a * 0.03);
    this.headSquash.position.y = -a * 0.03;
    this.headSquash.rotation.x = a * 0.08;
  }

  setPose(p: PoseSpec) {
    const bend = p.kneeBend ?? 0.08;
    const sit = !!p.sit;
    const dropY = sit ? 0.21 : bend * 0.42 - (p.hop ?? 0);
    const walk = p.walk ?? 0;
    const wa = p.walkAmp ?? (walk ? 1 : 0);
    const bob = wa ? Math.abs(Math.sin(walk)) * 0.06 * wa : 0;
    this.bodyPivot.position.set(0, -dropY + bob, 0);
    this.bodyPivot.rotation.set(p.leanX ?? 0, p.turnY ?? 0, p.leanZ ?? 0);
    this.headPivot.rotation.set(p.headPitch ?? 0, p.headYaw ?? 0, p.headRoll ?? 0);

    if (this.skirt) {
      const fl = p.skirtFlare ?? 0;
      this.skirt.scale.set(1 + fl * 0.35, 1 - fl * 0.12, 1 + fl * 0.35);
      this.skirt.position.y = fl * 0.06;
      // the skirt hangs from the waist: counter part of the body lean so the hem stays near the ground
      this.skirtPivot.rotation.set(-(p.leanX ?? 0) * 0.6, 0, -(p.leanZ ?? 0) * 0.6);
    }
    const sh = [new THREE.Vector3(-0.29, 1.24, 0), new THREE.Vector3(0.29, 1.24, 0)];
    const el = [new THREE.Vector3(...p.lElbow), new THREE.Vector3(...p.rElbow)];
    const ha = [new THREE.Vector3(...p.lHand), new THREE.Vector3(...p.rHand)];
    const anchors = [this.handLAnchor, this.handRAnchor];
    for (let s = 0; s < 2; s++) {
      const [a1, a2, ej, hj] = this.arms.slice(s * 4, s * 4 + 4);
      orientSeg(a1, sh[s], el[s]);
      orientSeg(a2, el[s], ha[s]);
      ej.position.copy(el[s]);
      hj.position.copy(ha[s]);
      anchors[s].position.copy(ha[s]);
    }
    const hipY = 0.68 - dropY + bob;
    for (let s = 0; s < 2; s++) {
      const side = s === 0 ? -1 : 1;
      const [l1, l2, kj, ft] = this.legs.slice(s * 4, s * 4 + 4);
      let hip: THREE.Vector3, knee: THREE.Vector3, foot: THREE.Vector3;
      if (sit) {
        hip = new THREE.Vector3(side * 0.14, hipY, 0);
        knee = new THREE.Vector3(side * 0.17, hipY + 0.02, 0.45);
        foot = new THREE.Vector3(side * 0.19, 0.0, 0.5);
      } else {
        const ph = walk + (s === 0 ? 0 : Math.PI);
        const stride = Math.sin(ph) * 0.3 * wa;
        const lift = Math.max(0, Math.cos(ph)) * 0.14 * wa;
        hip = new THREE.Vector3(side * 0.14, hipY, 0);
        foot = new THREE.Vector3(side * 0.2, lift, stride);
        knee = new THREE.Vector3(side * 0.18, (hipY + lift) * 0.5, stride * 0.5 + 0.1 + bend * 0.45 + lift * 0.6);
        const fo = s === 0 ? p.lFoot : p.rFoot;
        if (fo) {
          foot = new THREE.Vector3(...fo);
          // knee: midpoint pushed forward so the thigh+shin keep ~their length (0.34 + 0.34)
          const mid = hip.clone().add(foot).multiplyScalar(0.5);
          const d = hip.distanceTo(foot), L = 0.7;
          const out = Math.sqrt(Math.max(0, (L / 2) ** 2 - (d / 2) ** 2));
          knee = new THREE.Vector3(mid.x + side * 0.02, mid.y, mid.z + out);
        }
      }
      orientSeg(l1, hip, knee);
      orientSeg(l2, knee, foot);
      kj.position.copy(knee);
      ft.position.set(foot.x, foot.y + 0.04, foot.z + 0.06);
    }
  }
}
