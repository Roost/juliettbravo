import assert from "node:assert/strict";
import { defaults } from "../src/system.ts";
const origin = "http://127.0.0.1:" + (process.env.PORT || 4320);
for (const path of [
  "/",
  "/studio/app.js",
  "/studio/studies.css",
  "/fonts/brand.css",
  "/icons.json",
  "/coast.webm",
  "/demos/seam.mp4",
  "/demos/tide.mp4",
  "/demos/bearing.mp4",
]) {
  const response = await fetch(origin + path, { method: "HEAD" });
  assert.equal(response.status, 200, path);
}
const settings = {
  ...defaults("bearing", "location"),
  seconds: 0.8,
  format: "review",
  fps: 24,
};
const response = await fetch(origin + "/render", {
  method: "POST",
  headers: { origin, "content-type": "application/json" },
  body: JSON.stringify({ settings, format: "webm" }),
});
assert.equal(response.status, 202);
const { id } = await response.json();
const deadline = Date.now() + 120000;
while (true) {
  assert.ok(Date.now() < deadline, "Render timed out");
  await new Promise((done) => setTimeout(done, 500));
  const job = await (await fetch(origin + "/jobs/" + id)).json();
  if (job.id) continue;
  assert.ok(job.url, job.stage);
  const download = await fetch(origin + job.url);
  assert.equal(download.status, 200);
  assert.ok((await download.arrayBuffer()).byteLength > 0);
  console.log("Studio routes, render progress and WebM download verified.");
  break;
}
