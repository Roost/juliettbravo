import path from "node:path";
import fs from "node:fs/promises";
import { lib, assets, groups } from "../catalog.mjs";
const register = {
  version: "0.1.0",
  statuses: [
    "planned",
    "in development",
    "preview",
    "approved",
    "deprecated",
    "production-ready",
  ],
  components: groups,
  assets: assets.map((m) => ({
    id: m.id,
    name: m.name,
    category: m.category,
    status: m.status,
    component: m.component,
    aliases: m.aliases,
    preview: m.preview,
    ...(m.preset === "film" ? {directions:m.variants} : {}),
    inspect: "jb-motion inspect " + m.id,
  })),
};
const file = path.join(lib, "asset-index.json"),
  content = JSON.stringify(register, null, 2) + "\n";
if (process.argv.includes("--check")) {
  if ((await fs.readFile(file, "utf8")) !== content)
    throw Error("Regenerate the asset index with node library/tests/index.mjs");
} else await fs.writeFile(file, content);
