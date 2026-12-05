import fs from "node:fs/promises";
import path from "node:path";
import { active, lib } from "../catalog.mjs";
import { prepare, hfRun } from "../api.mjs";
const report = [];
for (const m of active) {
  const p = await prepare(
    m.id,
    {},
    { size: m.preset === "social" ? "vertical" : "review" }
  );
  try {
    await hfRun(["check", p.project, "--json"]);
  } catch {}
  const dir = path.join(p.project, ".hyperframes/artifacts/checks");
  const names = (await fs.readdir(dir)).filter((x) => x.endsWith(".json"));
  const dated = await Promise.all(
    names.map(async (name) => ({
      name,
      time: (await fs.stat(path.join(dir, name))).mtimeMs,
    }))
  );
  const file = dated.sort((a, b) => b.time - a.time)[0];
  const r = JSON.parse(await fs.readFile(path.join(dir, file.name)));
  const findings = ["lint", "runtime", "layout", "contrast", "craft"].flatMap(
    (group) =>
      (r[group]?.findings || [])
        .filter((f) => f.severity !== "info")
        .map((f) => ({
          group,
          code: f.code,
          severity: f.severity,
          message: f.message,
        }))
  );
  report.push({
    id: m.id,
    ok: r.ok,
    layoutSamples: r.layout?.samples?.length,
    findings,
  });
  console.log(
    m.id,
    r.ok,
    findings.filter((f) => f.severity === "error").map((f) => f.code)
  );
}
await fs.writeFile(
  path.join(lib, "tests/hyperframes-audit.json"),
  JSON.stringify(report, null, 2) + "\n"
);
if (report.some((r) => !r.ok)) process.exitCode = 1;
