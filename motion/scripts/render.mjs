import path from "node:path";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, rm, rename, mkdtemp } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { bundle } from "@remotion/bundler";
import {
  selectComposition,
  renderFrames,
  renderMedia,
} from "@remotion/renderer";
import { assets, publicDir, root } from "./assets.mjs";
import {
  directionIds,
  templateIds,
  formats,
  treatments,
  frameRates,
} from "../src/system.ts";
const exec = promisify(execFile);
let bundlePromise;
export const codecs = {
  mp4: { codec: "h264", pixelFormat: "yuv420p" },
  mov: { codec: "prores", proResProfile: "4444", pixelFormat: "yuva444p10le" },
  webm: { codec: "vp9", pixelFormat: "yuva420p" },
};
export function validate(p, format, icons) {
  if (!p || typeof p !== "object") throw Error("Missing composition settings");
  for (const [field, choices] of Object.entries({
    direction: directionIds,
    template: templateIds,
    icon: icons,
    treatment: Object.keys(treatments),
    format: Object.keys(formats),
    aspect: ["wide", "vertical"],
    position: ["top", "middle", "bottom"],
    align: ["left", "center", "right"],
    background: ["clear", "solid"],
    fps: frameRates,
  })) {
    if (!choices.includes(p[field])) throw Error("Invalid " + field);
  }
  for (const [field, min, max] of [
    ["seconds", 0.5, 30],
    ["enter", 0.04, 5],
    ["exit", 0.04, 5],
  ]) {
    if (!Number.isFinite(p[field]) || p[field] < min || p[field] > max)
      throw Error("Invalid " + field);
  }
  for (const key of ["primary", "secondary"])
    if (typeof p[key] !== "string" || p[key].length > 300)
      throw Error("Text must be at most 300 characters");
  if (!["mp4", "mov", "webm", "png"].includes(format))
    throw Error("Unknown output format");
  if (format === "mp4" && p.background === "clear")
    throw Error("Choose a solid background for MP4");
}
async function options(id, inputProps) {
  bundlePromise ??= (async () => {
    await assets();
    return bundle({
      entryPoint: path.join(root, "src/remotion.tsx"),
      publicDir,
    });
  })().catch((error) => {
    bundlePromise = undefined;
    throw error;
  });
  const macChrome =
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  const browserExecutable =
    process.env.CHROME_EXECUTABLE ||
    (existsSync(macChrome) ? macChrome : undefined);
  const opts = {
    serveUrl: await bundlePromise,
    browserExecutable,
    inputProps,
    logLevel: "error",
  };
  return {
    ...opts,
    composition: await selectComposition({ ...opts, id }),
    concurrency: 3,
  };
}
export async function render(id, props, format, dest, onProgress = () => {}) {
  await mkdir(path.dirname(dest), { recursive: true });
  const opts = await options(id, props);
  const work = await mkdtemp(path.join(path.dirname(dest), ".render-"));
  try {
    const ready = path.join(
      work,
      "ready." + (format === "png" ? "zip" : format)
    );
    if (format === "png") {
      const frames = path.join(work, "frames");
      await renderFrames({
        ...opts,
        imageFormat: "png",
        outputDir: frames,
        onFrameUpdate: (n) => onProgress(n / opts.composition.durationInFrames),
        onStart: () => {},
      });
      await exec("zip", ["-q", "-0", "-r", ready, "."], { cwd: frames });
    } else {
      await renderMedia({
        ...opts,
        ...codecs[format],
        imageFormat: "png",
        outputLocation: ready,
        onProgress: ({ progress }) => onProgress(progress),
      });
    }
    await rename(ready, dest);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
export function outputFor(p, format) {
  const name =
    p.direction +
    "-" +
    p.template +
    "-" +
    randomUUID() +
    "." +
    (format === "png" ? "zip" : format);
  return { name, path: path.join(root, "exports", name) };
}
