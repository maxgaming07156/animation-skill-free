// Shared by stills.mjs and render.mjs: bundles the project once and opens a browser.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const chromiumOptions = { gl: "angle" };
/** Uses CHROME_PATH or an installed Chrome. Without one, Remotion downloads its own browser once (about 140 MB). */
export const browserExecutable = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "/usr/bin/google-chrome",
].find((p) => p && fs.existsSync(p)) ?? null;
if (!browserExecutable) console.log("Chrome not found: downloading a browser the first time. This can take a few minutes.");

export const build = async () => {
  const outDir = path.join(ROOT, "out", ".bundle"); // always the same folder, so bundles never pile up
  await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), outDir });
  return outDir;
};
export const onBrowserLog = (l) => { if (l.type === "error" && !/favicon/.test(l.text)) console.log(l.text.slice(0, 300)); };
