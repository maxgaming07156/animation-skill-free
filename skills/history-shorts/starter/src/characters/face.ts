// face: drawn at 1024 px on the head decal, with every part a continuous value (no snapping between fixed mouth pictures).
import { INK, clamp } from "./parts";
export type Face = {
  open: number;
  wide: number;
  round: number;
  smile: number;
  teeth: number; // mouth
  lid: number;
  low: number;
  lookX: number;
  lookY: number;
  wideEye: number; // eyes: lid 0 open .. 1 shut, low = lower lid push (smirk)
};
export const FACE0: Face = {
  open: 0,
  wide: 0.5,
  round: 0,
  smile: 0.35,
  teeth: 0.6,
  lid: 0.2,
  low: 0.1,
  lookX: 0,
  lookY: 0,
  wideEye: 0,
};
export const mixFace = (a: Face, b: Partial<Face>, t: number): Face => {
  const o = { ...a };
  for (const k of Object.keys(b) as (keyof Face)[]) o[k] = a[k] + ((b[k] ?? a[k]) - a[k]) * t;
  return o;
};
export const MOUTHS: Record<string, Partial<Face>> = {
  rest: { open: 0, wide: 0.5, round: 0 },
  m: { open: 0, wide: 0.42, round: 0.1 },
  a: { open: 0.95, wide: 0.55, round: 0.1 },
  e: { open: 0.42, wide: 0.9, round: 0 },
  i: { open: 0.26, wide: 1, round: 0 },
  o: { open: 0.78, wide: 0.12, round: 1 },
  u: { open: 0.4, wide: 0.0, round: 1 },
  f: { open: 0.14, wide: 0.55, round: 0 },
  l: { open: 0.5, wide: 0.5, round: 0 },
};
export const drawFace = (
  g: CanvasRenderingContext2D,
  S: number,
  f: Face,
  iris = "#7a4a1e",
  young = false,
) => {
  g.setTransform(S / 512, 0, 0, S / 512, 0, 0);
  g.clearRect(0, 0, 512, 512);
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const x of [92, 420]) {
    const b = g.createRadialGradient(x, 326, 4, x, 326, 74);
    b.addColorStop(0, "rgba(232,104,76,.50)");
    b.addColorStop(1, "rgba(232,112,84,0)");
    g.fillStyle = b;
    g.fillRect(x - 76, 250, 152, 152);
  }
  // ---- eyes
  for (const q of [-1, 1]) {
    const cx = 256 + q * 76,
      cy = 236,
      rx = 55 + f.wideEye * 4,
      ry = 60 + f.wideEye * 9,
      top = cy - ry + 2 * ry * clamp(f.lid),
      bot = cy + ry - 2 * ry * clamp(f.low) * 0.6;
    if (f.lid > 0.86) {
      g.strokeStyle = INK;
      g.lineWidth = 15;
      g.beginPath();
      g.moveTo(cx - rx, cy + 12);
      g.quadraticCurveTo(cx, cy + 32, cx + rx, cy + 12);
      g.stroke();
      continue;
    }
    // eyeball
    g.save();
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, 7);
    g.clip();
    g.fillStyle = "#fffdf8";
    g.fillRect(cx - 60, cy - 60, 120, 120);
    const ix = cx + f.lookX * 21 - q * 5,
      iy = cy + 4 + f.lookY * 16,
      r = 32;
    const ig = g.createRadialGradient(ix, iy + 11, 4, ix, iy, r);
    ig.addColorStop(0, "#d99a4c");
    ig.addColorStop(0.65, iris);
    ig.addColorStop(1, "#3a1f0c");
    g.fillStyle = ig;
    g.beginPath();
    g.arc(ix, iy, r, 0, 7);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 6;
    g.stroke();
    g.fillStyle = "#140c08";
    g.beginPath();
    g.arc(ix, iy, 16.5 - f.wideEye * 4, 0, 7);
    g.fill();
    g.fillStyle = "rgba(90,50,30,.24)";
    g.fillRect(cx - 60, top - 4, 120, 17); // lid shadow on the eyeball
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(ix - 11, iy - 13, 9.5, 0, 7);
    g.fill();
    g.beginPath();
    g.arc(ix + 11, iy + 11, 4.5, 0, 7);
    g.fill();
    // lids: skin coloured, curved edge
    g.fillStyle = "#ecc8a4";
    g.beginPath();
    g.moveTo(cx - 70, cy - 80);
    g.lineTo(cx - 70, top + 9);
    g.quadraticCurveTo(cx, top - 13, cx + 70, top + 9);
    g.lineTo(cx + 70, cy - 80);
    g.fill();
    g.fillStyle = "#f2d6b6";
    g.beginPath();
    g.moveTo(cx - 70, cy + 80);
    g.lineTo(cx - 70, bot + 4);
    g.quadraticCurveTo(cx, bot + 4 - f.low * 16, cx + 70, bot + 4);
    g.lineTo(cx + 70, cy + 80);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 17;
    g.beginPath();
    g.moveTo(cx - 70, top + 9);
    g.quadraticCurveTo(cx, top - 13, cx + 70, top + 9);
    g.stroke();
    if (f.low > 0.2) {
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(cx - 70, bot + 4);
      g.quadraticCurveTo(cx, bot + 4 - f.low * 16, cx + 70, bot + 4);
      g.stroke();
    }
    g.restore();
    g.strokeStyle = INK;
    g.lineWidth = 12;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, 7);
    g.stroke();
    if (young) continue;
    g.strokeStyle = "rgba(150,92,62,.55)";
    g.lineWidth = 4; // bag + crow's feet
    g.beginPath();
    g.moveTo(cx - 24, cy + ry + 11);
    g.quadraticCurveTo(cx, cy + ry + 19, cx + 24, cy + ry + 11);
    g.stroke();
    for (const k of [0, 1]) {
      g.beginPath();
      g.moveTo(cx + q * (rx + 9), cy + 4 + k * 13);
      g.lineTo(cx + q * (rx + 23), cy + k * 20 - 2);
      g.stroke();
    }
  }
  // ---- mouth (the moustache mesh sits just above it)
  const mx = 256,
    my = 398,
    hw = 34 + 34 * f.wide * (1 - f.round * 0.6),
    oh = f.open * 58,
    sm = f.smile * 13;
  g.strokeStyle = INK;
  if (f.open < 0.07) {
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(mx - hw, my - sm);
    g.quadraticCurveTo(mx + 4, my + sm * 1.1, mx + hw + 4, my - sm * 1.6);
    g.stroke();
  } else {
    const P = () => {
      g.beginPath();
      g.moveTo(mx - hw, my - sm * 0.7);
      g.bezierCurveTo(
        mx - hw * 0.6,
        my - 9 - f.round * 11,
        mx + hw * 0.6,
        my - 9 - f.round * 11,
        mx + hw,
        my - sm * 0.7,
      );
      g.bezierCurveTo(mx + hw * 1.02, my + oh * 0.9, mx + hw * 0.5, my + oh + 5, mx, my + oh + 5);
      g.bezierCurveTo(mx - hw * 0.5, my + oh + 5, mx - hw * 1.02, my + oh * 0.9, mx - hw, my - sm * 0.7);
      g.closePath();
    };
    P();
    g.save();
    g.clip();
    const b = g.createLinearGradient(0, my - 14, 0, my + oh + 6);
    b.addColorStop(0, "#4a0f18");
    b.addColorStop(1, "#a8323e");
    g.fillStyle = b;
    g.fillRect(mx - 90, my - 40, 180, 130);
    g.fillStyle = "#f08a8c";
    g.beginPath();
    g.ellipse(mx, my + oh + 7, hw * 0.72, 9 + oh * 0.36, 0, 0, 7);
    g.fill();
    g.strokeStyle = "rgba(170,50,66,.6)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(mx, my + oh * 0.74);
    g.lineTo(mx, my + oh + 6);
    g.stroke();
    g.fillStyle = "#fffaf0";
    g.beginPath();
    g.roundRect(mx - hw, my - 30, hw * 2, 24 + 9 * f.teeth + Math.min(7, oh * 0.2), 6);
    g.fill();
    g.strokeStyle = "rgba(120,90,70,.35)";
    g.lineWidth = 2;
    for (let k = -3; k <= 3; k++) {
      g.beginPath();
      g.moveTo(mx + k * 13, my - 24);
      g.lineTo(mx + k * 13, my + 6);
      g.stroke();
    }
    g.restore();
    g.strokeStyle = INK;
    g.lineWidth = 8;
    P();
    g.stroke();
  }
};
