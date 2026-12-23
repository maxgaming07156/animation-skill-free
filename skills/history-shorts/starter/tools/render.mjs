// Full picture without captions.  node tools/render.mjs <short> [--draft]
//   final: 1440x2560 in out/<short>/picture.mp4       --draft: small, every 3rd frame, out/<short>/draft.mp4
import fs from "node:fs";
import path from "node:path";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { ROOT, browserExecutable, build, chromiumOptions, onBrowserLog } from "./bundle.mjs";

const args = process.argv.slice(2), draft = args.includes("--draft"), id = args.find((a) => !a.startsWith("--"));
if (!id) throw new Error("usage: node tools/render.mjs <short> [--draft]");
const dir = path.join(ROOT, "out", id), outputLocation = path.join(dir, draft ? "draft.mp4" : "picture.mp4");
fs.mkdirSync(dir, { recursive: true });

const serveUrl = await build(), inputProps = { captions: false };
const composition = await selectComposition({ serveUrl, id, inputProps, browserExecutable, chromiumOptions });
let shown = -1;
await renderMedia({
  composition, serveUrl, inputProps, outputLocation, codec: "h264", muted: true, imageFormat: "jpeg", jpegQuality: 95,
  crf: draft ? 24 : 16, scale: draft ? 1 / 3 : 4 / 3, everyNthFrame: draft ? 3 : 1, concurrency: 2,
  browserExecutable, chromiumOptions, onBrowserLog, timeoutInMilliseconds: 180000,
  onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p !== shown) { shown = p; console.log(`${p * 10}%`); } },
});
console.log(path.relative(ROOT, outputLocation));
process.exit(0);
