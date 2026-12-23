// Quick test frames.  node tools/stills.mjs <short> [frames|all] [scale]
//   node tools/stills.mjs rabbits 30,150,240        chosen frames
//   node tools/stills.mjs rabbits                   first, middle and last frame of every shot
import fs from "node:fs";
import path from "node:path";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { ROOT, browserExecutable, build, chromiumOptions, onBrowserLog } from "./bundle.mjs";

const [id, list = "all", scale = "0.35"] = process.argv.slice(2);
if (!id) throw new Error("usage: node tools/stills.mjs <short> [frames|all] [scale]");
const { shots } = JSON.parse(fs.readFileSync(path.join(ROOT, `src/shorts/${id}/timeline.json`), "utf8"));
const frames = list === "all" ? shots.flatMap(([, a, b]) => [a + 2, Math.floor((a + b) / 2), b - 2]) : list.split(",").map(Number);
const dir = path.join(ROOT, "out", id, "stills");
fs.mkdirSync(dir, { recursive: true });

const serveUrl = await build();
const queue = [...frames];
const worker = async () => {
  const puppeteerInstance = await openBrowser("chrome", { browserExecutable, chromiumOptions });
  const composition = await selectComposition({ serveUrl, id, puppeteerInstance, browserExecutable, chromiumOptions });
  for (let frame = queue.shift(); frame !== undefined; frame = queue.shift()) {
    const output = path.join(dir, `${String(frame).padStart(5, "0")}.jpg`);
    await renderStill({ composition, serveUrl, frame, output, imageFormat: "jpeg", jpegQuality: 88, scale: Number(scale), puppeteerInstance, browserExecutable, chromiumOptions, onBrowserLog, timeoutInMilliseconds: 180000 });
  }
  await puppeteerInstance.close({ silent: true });
};
await Promise.all(Array.from({ length: Math.min(3, frames.length) }, worker));
console.log(`${frames.length} stills in ${path.relative(ROOT, dir)}`);
process.exit(0);
