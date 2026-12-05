import assert from "node:assert/strict";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, rm, mkdir, readdir } from "node:fs/promises";
import { assets, cache, root } from "./assets.mjs";
import { render, validate } from "./render.mjs";
import {
  defaults,
  dimensions,
  directionIds,
  templateIds,
  timings,
} from "../src/system.ts";
const exec = promisify(execFile);
const icons = await assets();
for (const d of directionIds)
  for (const t of templateIds) {
    const p = defaults(d, t);
    validate(p, p.background === "clear" ? "mov" : "mp4", icons);
    const { entry, exit } = timings(p, 0.5);
    assert(entry + exit <= 0.375001);
  }
assert.throws(() => validate(defaults("seam", "location"), "mp4", icons));
async function probe(file) {
  const { stdout } = await exec("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_streams",
    "-of",
    "json",
    file,
  ]);
  return JSON.parse(stdout).streams[0];
}
async function alpha(file, decoder = [], frame = 0) {
  const { stdout } = await exec(
    "ffmpeg",
    [
      "-v",
      "error",
      ...decoder,
      "-i",
      file,
      "-vf",
      `select=eq(n\\,${frame}),alphaextract,scale=160:90:flags=neighbor,format=gray`,
      "-frames:v",
      "1",
      "-f",
      "rawvideo",
      "pipe:1",
    ],
    { encoding: "buffer" }
  );
  assert.equal(stdout.length, 160 * 90);
  return [Math.min(...stdout), Math.max(...stdout)];
}
for (const d of directionIds) {
  const s = await probe(path.join(root, "demos", d + ".mp4"));
  assert.equal(s.codec_name, "h264");
  assert.equal(+s.nb_frames, 480);
}
const work = await mkdtemp(path.join(cache, "verify-"));
try {
  for (const [format, size, aspect, fps] of [
    ["mov", "hd", "vertical", 25],
    ["webm", "review", "wide", 24],
    ["png", "review", "wide", 30],
    ["mp4", "uhd", "wide", 29.97],
  ]) {
    const p = {
      ...defaults("seam", "location"),
      seconds: 0.6,
      enter: 0.12,
      exit: 0.12,
      format: size,
      aspect,
      fps,
      background: format === "mp4" ? "solid" : "clear",
      primary: "Horta · 港の朝 · ميناء هورتا",
      secondary: "Observações da primeira vigia — vento e temperatura da água",
    };
    validate(p, format, icons);
    const file = path.join(
      work,
      "sample." + (format === "png" ? "zip" : format)
    );
    await render("seam-location", p, format, file);
    const { width, height, durationInFrames } = dimensions(p);
    let sample = file;
    if (format === "png") {
      const dir = path.join(work, "sequence");
      await mkdir(dir);
      await exec("unzip", ["-q", file, "-d", dir]);
      const frames = (await readdir(dir)).sort();
      assert.equal(frames.length, durationInFrames);
      sample = path.join(dir, frames[Math.floor(frames.length / 2)]);
    }
    const stream = await probe(sample);
    assert.equal(stream.width, width);
    assert.equal(stream.height, height);
    assert.equal(
      stream.codec_name,
      { mp4: "h264", mov: "prores", webm: "vp9", png: "png" }[format]
    );
    if (format === "mov") assert.match(stream.profile, /4444/);
    if (format !== "png") {
      const [n, d] = stream.avg_frame_rate.split("/").map(Number);
      assert(Math.abs(n / d - fps) < 0.001);
    }
    if (format !== "mp4") {
      const decoder = format === "webm" ? ["-c:v", "libvpx-vp9"] : [];
      const extrema = await alpha(
        sample,
        decoder,
        format === "png" ? 0 : Math.floor(durationInFrames / 2)
      );
      assert(
        extrema[0] <= 2 && extrema[1] >= 253,
        "Missing transparent or opaque pixels: " + extrema
      );
      console.log(format, width + "×" + height, "alpha", extrema);
    } else console.log(format, width + "×" + height, stream.avg_frame_rate);
  }
} finally {
  await rm(work, { recursive: true, force: true });
}
