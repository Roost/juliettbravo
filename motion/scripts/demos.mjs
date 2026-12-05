import path from "node:path";
import { render } from "./render.mjs";
import { root } from "./assets.mjs";
import { directionIds } from "../src/system.ts";
for (const direction of directionIds) {
  console.log("Rendering", direction);
  await render(
    "reel-" + direction,
    { direction },
    "mp4",
    path.join(root, "demos", direction + ".mp4")
  );
}
