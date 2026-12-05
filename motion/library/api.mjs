import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { root, workspace, outputs, delivery, get } from "./catalog.mjs";
import { composition } from "./components/compose.mjs";
export { assets, search, get, configure, delivery } from "./catalog.mjs";
export const exec = promisify(execFile);
const env = {
  ...process.env,
  HYPERFRAMES_NO_TELEMETRY: "1",
  DO_NOT_TRACK: "1",
  HYPERFRAMES_NO_UPDATE_CHECK: "1",
  HYPERFRAMES_SKIP_SKILLS: "1",
};
const hf = path.join(root, "node_modules/hyperframes/bin/hyperframes.mjs");
export async function hfRun(args) {
  try {
    return await exec(process.execPath, [hf, ...args], {
      env,
      maxBuffer: 16e6,
      cwd: root,
    });
  } catch (e) {
    throw Error((e.stderr + "\n" + e.stdout).trim().slice(-4500) || e.message);
  }
}
async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}
export async function prepare(id, input = {}, opts = {}) {
  const m = get(id),
    size = opts.size ?? m.recommendedSize,
    fps = opts.fps ?? delivery.defaultFps;
  const { html, files, params } = composition(id, input, size, fps);
  const digest = createHash("sha256").update(
    id + m.version + delivery.framework + html
  );
  for (const [name, f] of Object.entries(files))
    digest.update(name).update(await fs.readFile(f));
  const key = digest.digest("hex"),
    base = path.join(workspace, "projects"),
    project = path.join(base, key);
  if (!(await exists(path.join(project, "index.html")))) {
    await fs.mkdir(base, { recursive: true });
    const tmp = await fs.mkdtemp(path.join(base, ".prepare-"));
    try {
      for (const [name, f] of Object.entries(files)) {
        const dest = path.join(tmp, "assets", name);
        await fs.mkdir(path.dirname(dest), { recursive: true });
        await fs.copyFile(f, dest);
      }
      await fs.writeFile(path.join(tmp, "index.html"), html);
      await fs.writeFile(
        path.join(tmp, "configuration.json"),
        JSON.stringify({ id, params, size, fps }, null, 2)
      );
      try {
        await fs.rename(tmp, project);
      } catch (e) {
        if (!(await exists(path.join(project, "index.html")))) throw e;
      }
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  }
  return { id, key, project, sourcePath: path.join(project, "index.html"), params, size, fps };
}
export async function render(id, input = {}, opts = {}) {
  const p = await prepare(id, input, opts),
    format = opts.format ?? (p.params.background === "clear" ? "mov" : "mp4");
  if (!delivery.formats.includes(format))
    throw Error("Unknown format " + format);
  if (p.params.background === "clear" && ["mp4", "gif"].includes(format))
    throw Error("Choose a solid background for " + format);
  const key = p.key + "-" + format,
    dir = path.join(outputs, key),
    receipt = path.join(dir, "manifest.json");
  if (await exists(receipt))
    return { ...JSON.parse(await fs.readFile(receipt)), cached: true };
  await fs.mkdir(outputs, { recursive: true });
  const tmp = await fs.mkdtemp(path.join(outputs, ".render-"));
  try {
    const seq = ["png-sequence", "still"].includes(format),
      name = seq
        ? format === "still"
          ? "still.png"
          : "frames.zip"
        : "asset." + format;
    const file = path.join(tmp, seq ? "frames" : name),
      start = performance.now();
    const args = [
      "render",
      p.project,
      "--format",
      seq ? "png-sequence" : format,
      "--fps",
      String(p.fps),
      "--workers",
      "1",
      "--quality",
      "looks",
      "--no-best-effort",
      "--output",
      file,
      "--json",
    ];
    if (format === "still")
      args.push(
        "--start",
        String(p.params.duration / 2),
        "--end",
        String(Math.min(p.params.duration, p.params.duration / 2 + 1 / p.fps))
      );
    await hfRun(args);
    if (seq) {
      const imgs = (await fs.readdir(file))
        .filter((f) => f.endsWith(".png"))
        .sort();
      if (!imgs.length) throw Error("No frames produced");
      if (format === "still")
        await fs.copyFile(path.join(file, imgs[0]), path.join(tmp, name));
      else
        await exec("zip", ["-q", "-0", path.join(tmp, name), ...imgs], {
          cwd: file,
        });
      await fs.rm(file, { recursive: true });
    }
    const payload = {
      ...p,
      version: get(id).version,
      framework: delivery.framework,
      format,
      cacheKey: key,
      secondsToRender: +((performance.now() - start) / 1000).toFixed(2),
      path: path.join(dir, name),
      manifest: receipt,
    };
    const testFile = path.join(tmp, name);
    if (!(await fs.stat(testFile)).size) throw Error("Empty render");
    if (format !== "png-sequence")
      payload.stream = JSON.parse(
        (
          await exec("ffprobe", [
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,nb_frames",
            "-of",
            "json",
            testFile,
          ])
        ).stdout
      ).streams[0];
    await fs.writeFile(
      path.join(tmp, "manifest.json"),
      JSON.stringify(payload, null, 2)
    );
    try {
      await fs.rename(tmp, dir);
    } catch (e) {
      if (!(await exists(receipt))) throw e;
    }
    return JSON.parse(await fs.readFile(receipt));
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
}
export async function history() {
  if (!(await exists(outputs))) return [];
  const names = await fs.readdir(outputs);
  return Promise.all(
    names
      .filter((n) => /^[a-f0-9]{64}-/.test(n))
      .map(async (n) =>
        JSON.parse(await fs.readFile(path.join(outputs, n, "manifest.json")))
      )
  );
}
export async function check(id, params, opts) {
  const p = await prepare(id, params, opts);
  return (await hfRun(["check", p.project, "--json"])).stdout;
}
