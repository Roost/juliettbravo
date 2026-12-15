import path from "node:path";
import { active, lib } from "../catalog.mjs";
import { render, exec } from "../api.mjs";
for (const m of active) {
  if (m.preset === "film") continue; // Its source builder publishes both clips and posters.
  for (const [i, style] of m.schema.properties.style.enum.entries()) {
    const base = path.join(
      lib,
      "previews",
      m.id.slice(3, -3) + (i ? "-" + i : "")
    );
    const size = m.preset === "social" ? "vertical" : "review";
    const r = await render(
      m.id,
      { style, background: "solid" },
      { size, format: "mp4" }
    );
    await exec("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-i",
      r.path,
      "-vf",
      "scale=640:640:force_original_aspect_ratio=decrease:force_divisible_by=2",
      "-c:v",
      "libx264",
      "-crf",
      "21",
      "-movflags",
      "+faststart",
      base + ".mp4",
    ]);
    await exec("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-ss",
      String(r.params.duration / 2),
      "-i",
      r.path,
      "-frames:v",
      "1",
      "-vf",
      "scale=384:384:force_original_aspect_ratio=decrease",
      base + ".jpg",
    ]);
    console.log(m.name, style, r.secondsToRender);
  }
}
