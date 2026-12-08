import {libraryRoute} from "../library/studio/routes.mjs";
import http from "node:http";
import path from "node:path";
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { build } from "esbuild";
import { assets, cache, root, publicDir } from "./assets.mjs";
import { outputFor, render, validate } from "./render.mjs";
const icons = await assets();
await build({
  entryPoints: [path.join(root, "src/App.tsx")],
  bundle: true,
  outfile: path.join(cache, "app.js"),
  jsx: "automatic",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
});
const { palette } = JSON.parse(
  await readFile(
    path.resolve(
      root,
      "../branding/Juliett Bravo - Approved Logo/Colours/Soundings.json"
    ),
    "utf8"
  )
);
const vars = {
  paper: "Chalk",
  ink: "Carbon",
  slate: "Slate",
  petrol: "Petrol",
};
const css =
  ":root{" +
  Object.entries(vars)
    .map(([k, v]) => "--" + k + ":" + palette[v])
    .join(";") +
  "}" +
  (await readFile(path.join(cache, "app.css"), "utf8"));
const brandMode = process.argv.includes("--brand");
const brandRoutes = brandMode ? await (await import("../../studio/routes.mjs")).createRoutes(build, root, cache) : null;
const port = Number(process.env.PORT || (brandMode ? 4320 : 4317)),
  host = "127.0.0.1",
  jobs = new Map();
let active = false;
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".css": "text/css",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".zip": "application/zip",
  ".md": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".pdf": "application/pdf",
  ".jpeg": "image/jpeg",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};
async function sendFile(req, res, file) {
  const info = await stat(file);
  if (!info.isFile()) throw Error("Missing file");
  const headers = {
    "Content-Type": mime[path.extname(file)] || "application/octet-stream",
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
  };
  const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  const start = range ? Number(range[1]) : 0,
    end =
      range && range[2]
        ? Math.min(info.size - 1, Number(range[2]))
        : info.size - 1;
  if (start > end || start >= info.size) {
    res.writeHead(416);
    res.end();
    return;
  }
  if (range) headers["Content-Range"] = `bytes ${start}-${end}/${info.size}`;
  res.writeHead(range ? 206 : 200, {
    ...headers,
    "Content-Length": end - start + 1,
  });
  if (req.method === "HEAD") res.end();
  else
    createReadStream(file, { start, end })
      .on("error", () => res.destroy())
      .pipe(res);
}
const server = http.createServer(async (req, res) => {
  const json = (code, obj) => {
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(JSON.stringify(obj));
  };
  if (
    req.headers.host !== host + ":" + port &&
    req.headers.host !== "localhost:" + port
  )
    return json(403, { error: "Use the local studio address" });
  try {
    const url = new URL(req.url, "http://" + req.headers.host),
      route = decodeURIComponent(url.pathname);
    if (brandRoutes && await brandRoutes({req, res, route, json, sendFile})) return;
    if (await libraryRoute({req,res,url,route,json,sendFile})) return;
    if (req.method === "POST" && route === "/render") {
      if (
        req.headers.origin !== "http://" + req.headers.host ||
        req.headers["content-type"] !== "application/json"
      )
        return json(403, { error: "Use the local render form" });
      if (active)
        return json(409, { error: "Another local render is running" });
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 10000)
          return json(413, { error: "Settings too large" });
      }
      const { settings, format } = JSON.parse(body);
      validate(settings, format, icons);
      if (active)
        return json(409, { error: "Another local render is running" });
      const id = randomUUID(),
        out = outputFor(settings, format);
      const status = { id, stage: "Rendering 0%" };
      jobs.set(id, status);
      active = true;
      if (jobs.size > 100) jobs.delete(jobs.keys().next().value);
      render(
        settings.direction + "-" + settings.template,
        settings,
        format,
        out.path,
        (v) => (status.stage = "Rendering " + Math.round(v * 100) + "%")
      )
        .then(() =>
          jobs.set(id, {
            stage: "Render complete.",
            url: "/exports/" + out.name,
          })
        )
        .catch((error) =>
          jobs.set(id, { stage: "Render failed. " + error.message })
        )
        .finally(() => (active = false));
      return json(202, status);
    }
    if (!["GET", "HEAD"].includes(req.method))
      return json(405, { error: "Method unavailable" });
    if (route.startsWith("/jobs/")) {
      const j = jobs.get(route.slice(6));
      return json(j ? 200 : 404, j || { error: "Unknown render" });
    }
    if (route === "/app.css") {
      res.writeHead(200, { "Content-Type": "text/css" });
      res.end(css);
      return;
    }
    if (route === "/studies")
      return await sendFile(req, res, path.join(root, "index.html"));
    if (route === "/app.js")
      return await sendFile(req, res, path.join(cache, "app.js"));
    const dir =
      route.startsWith("/exports/") || route.startsWith("/demos/")
        ? root
        : publicDir;
    const file = path.resolve(dir, "." + route);
    if (
      !file.startsWith(dir + path.sep) ||
      route.split("/").some((s) => s.startsWith("."))
    )
      return json(404, { error: "Missing file" });
    await sendFile(req, res, file);
  } catch (error) {
    json(req.method === "POST" ? 400 : 404, {
      error: req.method === "POST" ? error.message : "Missing file",
    });
  }
});
server.listen(port, host, () =>
  console.log((brandMode ? "Brand Studio" : "Motion Studio") + " · http://" + host + ":" + port)
);
