import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { lib, delivery, workspace } from "../catalog.mjs";
import { render, exec } from "../api.mjs";
const results = [];
const specs = [
  ["jb.location.lower-third.v1", "hd", 25, "mov", "clear"],
  ["jb.location.lower-third.v1", "square", 30, "webm", "clear"],
  ["jb.annotation.arrow.v1", "portrait", 50, "png-sequence", "clear"],
  ["jb.story.title.v1", "uhd", 24, "mp4", "solid"],
  ["jb.social.vertical-title.v1", "vertical", 60, "mp4", "solid"],
  ["jb.brand.mark.v1", "review", 25, "gif", "solid"],
  ["jb.icon.reveal.v1", "review", 25, "still", "clear"],
];
const work = await fs.mkdtemp(path.join(workspace, "qa-"));
try {
  for (const [id, size, fps, format, background] of specs) {
    const p = { background, duration: 1.2, entry: 0.28, exit: 0.28 };
    const r = await render(id, p, { size, fps, format });
    let file = r.path,
      frame = Math.round(0.6 * fps);
    if (format === "png-sequence") {
      await exec("unzip", ["-q", r.path, "-d", work]);
      const imgs = (await fs.readdir(work))
        .filter((n) => n.endsWith(".png"))
        .sort();
      assert.equal(imgs.length, Math.round(p.duration * fps));
      file = path.join(work, imgs[frame]);
      frame = 0;
    }
    if (format === "still") frame = 0;
    const stream = JSON.parse(
      (
        await exec("ffprobe", [
          "-v",
          "error",
          "-select_streams",
          "v:0",
          "-show_streams",
          "-of",
          "json",
          file,
        ])
      ).stdout
    ).streams[0];
    assert.deepEqual([stream.width, stream.height], delivery.sizes[size]);
    if (format === "mov") assert.equal(stream.profile, "4444");
    if (["mov", "webm", "mp4"].includes(format)) {
      const [n, d] = stream.r_frame_rate.split("/").map(Number);
      assert.equal(n / d, fps);
    }
    const dec = format === "webm" ? ["-c:v", "libvpx-vp9"] : [];
    const ff = async (args) =>
      exec("ffmpeg", ["-v", "error", ...dec, "-i", file, ...args], {
        encoding: "buffer",
        maxBuffer: 8e6,
      });
    await ff(["-f", "null", "-"]);
    let alpha = null;
    if (background === "clear") {
      const { stdout } = await ff([
        "-vf",
        `select=eq(n\\,${frame}),alphaextract,scale=192:108:flags=neighbor,format=gray`,
        "-frames:v",
        "1",
        "-f",
        "rawvideo",
        "-",
      ]);
      assert.equal(stdout.length, 192 * 108);
      alpha = [Math.min(...stdout), Math.max(...stdout)];
      assert(
        alpha[0] <= 2 && alpha[1] >= 253,
        "Alpha missing " + id + " " + alpha
      );
      const plates = [];
      for (const color of ["black", "white"]) {
        const { stdout } = await ff([
          "-f",
          "lavfi",
          "-i",
          "color=" + color + ":s=192x108",
          "-filter_complex",
          `[0:v]select=eq(n\\,${frame}),setpts=PTS-STARTPTS,scale=192:108[fg];[1:v][fg]overlay=shortest=1,format=rgb24`,
          "-frames:v",
          "1",
          "-f",
          "rawvideo",
          "-",
        ]);
        plates.push(stdout);
      }
      assert(
        plates[1][0] - plates[0][0] > 240,
        "Transparent corner did not composite"
      );
    }
    results.push({
      id,
      size,
      fps,
      format,
      dimensions: [stream.width, stream.height],
      codec: stream.codec_name,
      alpha,
      seconds: r.secondsToRender,
    });
    console.log(results.at(-1));
  }
  await fs.writeFile(
    path.join(lib, "tests/verified-exports.json"),
    JSON.stringify(results, null, 2) + "\n"
  );
} finally {
  await fs.rm(work, { recursive: true, force: true });
}
