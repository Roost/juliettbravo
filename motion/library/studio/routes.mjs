import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  lib,
  brand,
  approved,
  readJson,
  tokens,
  workspace,
  outputs,
  assets,
  groups,
  delivery,
  search,
} from "../catalog.mjs";
import { prepare, render, history } from "../api.mjs";
import { importMedia } from "../media.mjs";
const jobs = new Map();
let busy = false;
export async function libraryRoute({ req, res, url, route, json, sendFile }) {
  if (route === "/" || route === "/globe" || route === "/motion/library/studio/index.html") {
    await sendFile(req, res, path.join(lib, "studio/index.html"));
    return true;
  }
  const prefixes = {
    "/library/ui/": path.join(lib, "studio"),
    "/library/previews/": path.join(lib, "previews"),
    "/library/projects/": path.join(workspace, "projects"),
    "/library/files/": outputs,
    "/branding/": brand,
  };
  for (const [prefix, dir] of Object.entries(prefixes))
    if (route.startsWith(prefix)) {
      const tail = route.slice(prefix.length),
        target = path.resolve(dir, tail);
      if (
        !target.startsWith(dir + path.sep) ||
        tail.split("/").some((s) => s.startsWith("."))
      )
        throw Error("Unknown path");
      if (prefix === "/library/ui/" && !["app.js", "studio.css", "globe-picker.js"].includes(tail))
        throw Error("Unknown interface resource");
      if (
        prefix === "/library/projects/" &&
        !/^[a-f0-9]{64}\/(index\.html|configuration\.json|assets\/[\w./-]+)$/.test(
          tail
        )
      )
        throw Error("Unknown project resource");
      await sendFile(req, res, target);
      return true;
    }
  if (!route.startsWith("/library/api/")) return false;
  const op = route.slice(13);
  if (req.method === "GET") {
    if (op === "globe-places") await sendFile(req,res,path.join(lib,"components/globe/places.json"));
    else if (op === "index")
      json(200, {
        assets,
        groups,
        delivery,
        styles: tokens.styles,
        palette: readJson(path.join(approved, "Colours/Soundings.json"))
          .palette,
      });
    else if (op === "search")
      json(
        200,
        search(
          url.searchParams.get("q") || "",
          url.searchParams.get("category") || ""
        )
      );
    else if (op === "history") json(200, (await history()).map(publicReceipt));
    else if (op.startsWith("jobs/")) {
      const job = jobs.get(op.slice(5));
      json(job ? 200 : 404, job || { error: "Unknown job" });
    } else json(404, { error: "Unknown operation" });
    return true;
  }
  if (
    req.method !== "POST" ||
    req.headers.origin !== "http://" + req.headers.host ||
    req.headers["content-type"] !== "application/json"
  ) {
    json(403, { error: "Use the local studio" });
    return true;
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > (op === "import" ? 22e6 : 100000))
      throw Error("Input exceeds allowed size");
    chunks.push(chunk);
  }
  const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (op === "import")
    json(200, {
      media: importMedia(Buffer.from(value.data, "base64"), value.extension),
    });
  else if (op === "prepare") {
    const p = await prepare(value.id, value.params, value);
    json(200, {
      url: "/library/projects/" + p.key + "/index.html",
      params: p.params,
    });
  } else if (op === "render") {
    if (busy) {
      json(409, { error: "A library render is running" });
      return true;
    }
    busy = true;
    const id = randomUUID();
    jobs.set(id, { status: "Rendering", id });
    if (jobs.size > 150) jobs.delete(jobs.keys().next().value);
    render(value.id, value.params, value)
      .then((r) => jobs.set(id, { status: "Complete", ...publicReceipt(r) }))
      .catch((e) => jobs.set(id, { status: "Failed", error: e.message }))
      .finally(() => (busy = false));
    json(202, jobs.get(id));
  } else json(404, { error: "Unknown operation" });
  return true;
}
function publicReceipt(r) {
  return {
    asset: r.id,
    format: r.format,
    size: r.size,
    fps: r.fps,
    seconds: r.secondsToRender,
    file: "/library/files/" + r.cacheKey + "/" + path.basename(r.path),
    receipt: "/library/files/" + r.cacheKey + "/manifest.json",
  };
}
