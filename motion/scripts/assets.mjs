import { cp, mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
export const root = path.resolve(
  fileURLToPath(new URL("../", import.meta.url))
);
export const cache = path.join(root, ".cache");
export const publicDir = path.join(cache, "public");
const branding = path.resolve(root, "../branding");
const approved = path.join(branding, "Juliett Bravo - Approved Logo");
export async function assets() {
  await mkdir(publicDir, { recursive: true });
  // Transient render inputs. The approved repository is the only editable source.
  for (const [source, dest] of [
    ["Fonts", "fonts"],
    ["Icons/SVG", "icons"],
    ["Vectors", "vectors"],
    ["Layout - provisional/Artwork/waist-cut.svg", "waist.svg"],
  ])
    await cp(path.join(approved, source), path.join(publicDir, dest), {
      recursive: true,
      force: true,
    });
  await cp(
    path.join(
      branding,
      "Juliett Bravo - Iconography Study/Coastal motion test.webm"
    ),
    path.join(publicDir, "coast.webm")
  );
  const icons = (await readdir(path.join(publicDir, "icons")))
    .filter((n) => n.endsWith(".svg"))
    .map((n) => n.slice(0, -4))
    .sort();
  await writeFile(path.join(publicDir, "icons.json"), JSON.stringify(icons));
  return icons;
}
