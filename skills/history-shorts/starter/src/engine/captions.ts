// Word-by-word captions with no gaps and no flicker. The same rules live in tools/captions.py, which feeds the final burn.
import type { Timeline } from "./types";

export type Cue = { a: number; b: number; text: string; pop: boolean };
export const MIN_FRAMES = 6;
export const MAX_CHARS = 16;

const clean = (t: string) => t.replace(/[“”"]/g, "").replace(/[.,?!:;…]+$/g, "");

export const buildCaptions = ({ words, total }: Timeline): Cue[] => {
  const w = words.map(([t, a, e]) => ({ text: clean(t), a, e })).filter((x) => x.text);
  for (let i = 1; i < w.length; i++) if (w[i].a <= w[i - 1].a) w[i].a = w[i - 1].a + 1;
  const length = (k: number) => (k + 1 < w.length ? w[k + 1].a : total) - w[k].a;
  // merge anything too short to read into its neighbour
  for (let k = 0; k < w.length; ) {
    if (length(k) >= MIN_FRAMES || w.length === 1) { k++; continue; }
    const next = w[k + 1];
    if (next && `${w[k].text} ${next.text}`.length <= MAX_CHARS) w.splice(k, 2, { text: `${w[k].text} ${next.text}`, a: w[k].a, e: next.e });
    else if (k > 0) { w.splice(k - 1, 2, { text: `${w[k - 1].text} ${w[k].text}`, a: w[k - 1].a, e: w[k].e }); k--; }
    else w.splice(k, 2, { text: `${w[k].text} ${next.text}`, a: w[k].a, e: next.e });
  }
  return w.map((c, k) => ({
    text: c.text.toUpperCase(),
    a: k ? c.a : 0,
    b: k + 1 < w.length ? w[k + 1].a : total,
    pop: k === 0 || c.a - w[k - 1].e >= 10,
  }));
};
