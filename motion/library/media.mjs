import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { root, brand } from "./catalog.mjs";
export const mediaDir = path.join(root, "exports/library-media");
const refs = path.join(brand, "Juliett Bravo - Imagery Study/References");
export function mediaFile(key) {
  if (
    ["builtin:coast", "builtin:coast-treatment", "builtin:harbour"].includes(
      key
    )
  )
    return path.join(refs, key.split(":")[1] + ".jpg");
  if (!/^[a-f0-9]{64}\.(jpg|png|geojson|gpx)$/.test(key))
    throw Error("Unknown media ID");
  const file = path.join(mediaDir, key);
  if (!fs.existsSync(file))
    throw Error("Import the local media before rendering: " + key);
  return file;
}
const array = (x) => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
export function parseTrack(data, ext) {
  let lines = [];
  if (ext === "gpx") {
    if (
      /<!DOCTYPE|<!ENTITY/i.test(data) ||
      XMLValidator.validate(data) !== true
    )
      throw Error("Invalid GPX document");
    const g = new XMLParser({
      ignoreAttributes: false,
      processEntities: false,
    }).parse(data).gpx;
    const points = (pts) =>
      array(pts).map((p) => [Number(p["@_lon"]), Number(p["@_lat"])]);
    for (const tr of array(g?.trk))
      for (const seg of array(tr.trkseg)) lines.push(points(seg.trkpt));
    for (const r of array(g?.rte)) lines.push(points(r.rtept));
  } else {
    const visit = (obj) => {
      switch (obj?.type) {
        case "FeatureCollection":
          obj.features.forEach(visit);
          break;
        case "Feature":
          visit(obj.geometry);
          break;
        case "LineString":
          lines.push(obj.coordinates);
          break;
        case "MultiLineString":
          lines.push(...obj.coordinates);
          break;
        default:
          throw Error("Expected GeoJSON LineString or MultiLineString");
      }
    };
    visit(JSON.parse(data));
  }
  if (!lines.length || lines.some((l) => !Array.isArray(l) || l.length < 2))
    throw Error("A track needs at least two points per segment");
  if (lines.reduce((n, l) => n + l.length, 0) > 50000)
    throw Error("Simplify the track to 50,000 points or fewer");
  let previous;
  const unwrapped = lines.map((line) =>
    line.map((pt) => {
      if (
        !Array.isArray(pt) ||
        !Number.isFinite(pt[0]) ||
        !Number.isFinite(pt[1]) ||
        Math.abs(pt[0]) > 180 ||
        Math.abs(pt[1]) > 90
      )
        throw Error("Invalid longitude or latitude");
      let [lon, lat] = pt;
      if (previous !== undefined)
        lon += 360 * Math.round((previous - lon) / 360);
      previous = lon;
      return [lon, lat];
    })
  );
  return unwrapped;
}
export function geometry(key) {
  const lines =
    key === "illustrative"
      ? [
          [
            [0, 0],
            [0.3, 0.1],
            [0.55, 0.4],
            [0.9, 0.46],
            [1.2, 0.7],
          ],
        ]
      : parseTrack(
          fs.readFileSync(mediaFile(key), "utf8"),
          key.split(".").pop()
        );
  const points = lines.flat(),
    lats = points.map((p) => p[1]),
    factor = Math.max(
      0.01,
      Math.cos(((Math.min(...lats) + Math.max(...lats)) * Math.PI) / 360)
    );
  const xs = points.map((p) => p[0] * factor),
    minX = Math.min(...xs),
    maxX = Math.max(...xs),
    minY = Math.min(...lats),
    maxY = Math.max(...lats);
  const scale = Math.min(
    800 / Math.max(1e-6, maxX - minX),
    280 / Math.max(1e-6, maxY - minY)
  );
  const mapped = lines.map((line) =>
    line.map(([x, y]) => [
      (500 + (x * factor - (maxX + minX) / 2) * scale).toFixed(2),
      (190 - (y - (maxY + minY) / 2) * scale).toFixed(2),
    ])
  );
  const label = ([x, y]) =>
    Math.abs(y).toFixed(2) +
    "°" +
    (y < 0 ? "S" : "N") +
    " · " +
    Math.abs(((x + 540) % 360) - 180).toFixed(2) +
    "°" +
    (((x + 540) % 360) - 180 < 0 ? "W" : "E");
  return {
    startLabel: key === "illustrative" ? "Departure" : label(lines[0][0]),
    endLabel: key === "illustrative" ? "Arrival" : label(lines.at(-1).at(-1)),
    path: mapped
      .map((l) => "M" + l.map((p) => p.join(" ")).join(" L"))
      .join(" "),
    start: mapped[0][0],
    end: mapped.at(-1).at(-1),
  };
}
export function importMedia(buffer, ext) {
  ext = ext
    .toLowerCase()
    .replace(/^\./, "")
    .replace(/^jpeg$/, "jpg");
  if (!buffer.length || buffer.length > 16e6)
    throw Error("File must be 1 byte to 16 MB");
  if (ext === "gpx" || ext === "geojson")
    parseTrack(buffer.toString("utf8"), ext);
  else if (ext === "png") {
    if (!buffer.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")))
      throw Error("Invalid PNG");
  } else if (ext === "jpg") {
    if (buffer[0] !== 255 || buffer[1] !== 216) throw Error("Invalid JPEG");
  } else throw Error("Choose a JPG, PNG, GeoJSON or GPX file");
  const id = createHash("sha256").update(buffer).digest("hex") + "." + ext;
  fs.mkdirSync(mediaDir, { recursive: true });
  fs.writeFileSync(path.join(mediaDir, id), buffer);
  return id;
}
