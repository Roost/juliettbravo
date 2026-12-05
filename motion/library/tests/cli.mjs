import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { root } from "../catalog.mjs";
const call = (...args) =>
  execFileSync("./jb-motion", args, { cwd: root, encoding: "utf8" });
const help = call();
assert.equal(help, call("--help"));
const commands = help
  .split("\n")
  .filter((l) => l.includes(" — "))
  .map((l) => l.split(/[ \t]/)[0]);
assert.deepEqual(commands, [...commands].sort());
for (const c of commands) assert(call(c, "--help").includes("jb-motion " + c));
assert.equal(
  JSON.parse(call("search", "destination label"))[0].id,
  "jb.location.lower-third.v1"
);
assert.equal(JSON.parse(call("list", "--status", "preview")).length, 20);
assert.equal(
  JSON.parse(
    call(
      "validate",
      "jb.location.lower-third.v1",
      "--params",
      "library/examples/location.json"
    )
  ).icon,
  "harbour-entrance"
);
assert.notEqual(spawnSync("./jb-motion", ["inspect"], { cwd: root }).status, 0);
console.log(
  "CLI discovery, help order, parameter example and error status passed"
);
