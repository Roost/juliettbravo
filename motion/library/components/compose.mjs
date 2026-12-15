import qrcode from "qrcode-generator";
import path from "node:path";
import fs from "node:fs";
import {
  lib,
  root,
  approved,
  palette,
  readJson,
  tokens,
  delivery,
  configure,
  get,
} from "../catalog.mjs";
import { contourFor, strokeArt } from "./contour.mjs";
import {filmHTML} from "./film.mjs";
import { globeComposition } from "./globe/composition.mjs";
import { geometry, mediaFile } from "../media.mjs";
const escape = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[
        c
      ])
  );
const json = (v) => JSON.stringify(v).replace(/</g, "\\u003c");
const text = (key, p, cls = "") =>
  `<div dir="auto" class="${cls}" data-var-text="${key}">${escape(
    p[key] ?? ""
  )}</div>`;
const ink = (file, cls) =>
  `<span class="ink ${cls}" style="--mask:url('assets/${file}')"></span>`;
const brandInk = (preset) =>
  ink(
    preset === "mark" || preset === "sting" ? "mark.svg" : "wordmark.svg",
    preset === "mark" || preset === "sting" ? "mark" : "wordmark"
  );
const icon = () => ink("icon.svg", "icon");
const eye = (p) => text("subtitle", p, "eyebrow");
function signature(p, m) {
  if (m.preset === "qr-corner") {
    let tile = '<span class="qr-placeholder">QR<br>pending</span>';
    if (p.qrImage) {
      tile = `<img src="assets/qrImage${path.extname(p.qrImage)}" alt="Supplied QR code">`;
    } else if (p.destination) {
      const code = qrcode(0, "M");
      code.addData(new URL(p.destination).href);
      code.make();
      tile = code.createSvgTag({cellSize: 1, margin: 4, scalable: true});
    }
    return `<div class="qr-card"><div class="qr-tile">${tile}</div>${text("title",p,"qr-title")}</div>`;
  }
  if (m.preset === "subscribe") {
    const thumb = "M3 10h3v10H3z M9 10l4-6c.8-1.2 2.5-.7 2.3 1L14.7 9H19a2 2 0 0 1 2 2.4l-1.4 6.8a2 2 0 0 1-2 1.6H9z";
    const bell = "M5 17c2-2 2-3.6 2-6a5 5 0 0 1 10 0c0 2.4 0 4 2 6z M10 20q2 2 4 0";
    return `<div class="subscribe-strip">${ink("mark.svg","channel-mark")}<div class="subscribe-copy">${text("title",p,"prompt")}${text("subtitle",p,"confirmed")}</div>
      <svg viewBox="0 0 24 24" aria-label="Like"><path d="${thumb}"/><path class="active-thumb" d="${thumb}"/></svg>
      <svg viewBox="0 0 24 24" aria-label="Notifications"><path d="${bell}"/><g class="active-bell"><path d="${bell}"/><path d="M4.5 5.5Q2.5 8 3 11 M19.5 5.5Q21.5 8 21 11"/></g></svg></div>`;
  }
  const signature = m.preset === "icon" ? icon() : brandInk(m.preset);
  return `<div class="signature">${signature}${
    ["close", "icon", "sting"].includes(m.preset)
      ? text("title", p, "serif second")
      : ""
  }</div>`;
}
function editorial(p, m) {
  const isLabel = m.component === "label";
  return `<div class="${isLabel ? "panel" : "editorial"}">${
    isLabel ? icon() : ""
  }<div class="copy">${eye(p)}${text(
    "title",
    p,
    "headline second"
  )}</div></div>`;
}
function metrics(p) {
  const cells = p.measurements
    .map(
      (v, i) =>
        `<div class="reading"><div class="eyebrow">${escape(
          v.label
        )}</div><div class="numeral"><span data-reading="${i}">${escape(
          v.value
        )}</span> <small>${escape(v.unit)}</small></div></div>`
    )
    .join("");
  return `<div class="instrument"><div class="instrument-head">${icon()}${text(
    "title",
    p,
    "eyebrow"
  )}</div><div class="readings second">${cells}</div>${text(
    "source",
    p,
    "source"
  )}</div>`;
}
function route(p) {
  const g = geometry(p.track);
  return `<div class="route"><div class="eyebrow">${
    p.trackKind === "Recorded" ? "Recorded GPS track" : "Illustrative route"
  } · Storytelling map</div>${text(
    "title",
    p,
    "serif"
  )}<svg viewBox="0 0 1000 380" aria-label="Route diagram"><path class="graticule" d="M100 90 H900 M100 190 H900 M100 290 H900 M200 50 V330 M400 50 V330 M600 50 V330 M800 50 V330"/><path class="reference" d="${
    g.path
  }"/><path id="track" pathLength="1" stroke-dasharray="1" d="${
    g.path
  }"/><circle cx="${g.start[0]}" cy="${g.start[1]}" r="6"/><circle cx="${
    g.end[0]
  }" cy="${g.end[1]}" r="8"/></svg><div class="route-ends"><span>${escape(
    g.startLabel
  )}</span><span>${escape(g.endLabel)}</span></div>${text(
    "attribution",
    p,
    "source"
  )}</div>`;
}
function comparison(p) {
  return `<div class="media-slot" data-slot="before"><img src="assets/before.${path
    .extname(mediaFile(p.before))
    .slice(
      1
    )}"></div><div class="media-slot after" data-slot="after"><img src="assets/after.${path
    .extname(mediaFile(p.after))
    .slice(1)}"></div><svg class="comparison-line" aria-hidden="true"><path id="split-edge"/></svg><div class="captions">${text(
    "subtitle",
    p,
    "chip"
  )}${text("title", p, "chip")}</div>`;
}
function annotation(p, m, curve, w, h) {
  const shaft = `M${.16*w} ${.70*h} C${(.22+curve.index*.03)*w} ${(.64+curve.index*.02)*h}, ${(p.targetX-.15)*w} ${(p.targetY+curve.lean*.65)*h}, ${p.targetX*w} ${p.targetY*h}`;
  return `<svg class="pointer" viewBox="0 0 ${w} ${h}"><defs><marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><polygon points="0,0 10,5 0,10" fill="currentColor"/></marker></defs><path marker-end="url(#tip)" id="pointer" pathLength="1" stroke-dasharray="1" d="${shaft}"/></svg><div class="pointer-label">${text(
    "title",
    p,
    "chip"
  )}</div>`;
}
function endcard(p) {
  return `<div class="endcard">${brandInk("wordmark")}${text(
    "title",
    p,
    "serif"
  )}<div class="slots" data-hold><div class="video-slot">${text(
    "subtitle",
    p,
    "eyebrow"
  )}</div><div class="channel-slot">${brandInk("mark")}</div></div></div>`;
}
export const components = {
  identity: signature,
  title: editorial,
  label: editorial,
  metrics,
  transition: () => '<div class="shutter"></div><svg class="comparison-line transition-line" aria-hidden="true"><path id="transition-edge"/></svg>',
  annotation,
  comparison,
  route,
  endcard,
};
export function composition(id, input, size = "hd", fps = 25) {
  const p = configure(id, input),
    m = get(id);
  if (!Object.hasOwn(delivery.sizes, size) || !delivery.fps.includes(fps))
    throw Error("Unsupported size or frame rate");
  const [w, h] = delivery.sizes[size];
  if (m.preset === "film") {
    if (p.sourceMode === "Solid colour") {
      const html = filmHTML({opening:p.style==="Mark to video",width:w,height:h,duration:p.duration,colour:palette[p.solidColour]});
      return {html,files:{"gsap.js":path.join(root,"node_modules/gsap/dist/gsap.min.js")},params:p};
    }
    const clip = m.variants.find(v => v.style === p.style);
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>*{margin:0}video{width:100%;height:100%;object-fit:cover}</style></head><body>
      <main id="main" data-composition-id="main" data-width="${w}" data-height="${h}" data-start="0" data-duration="${p.duration}" style="width:${w}px;height:${h}px">
      <video id="film" class="clip" data-start="0" data-duration="${p.duration}" data-track-index="0" src="assets/film.mp4" muted playsinline preload="auto"></video></main>
      <script>window.jbSeek=t=>{document.querySelector("video").currentTime=t};</script></body></html>`;
    return {html,files:{"film.mp4":path.join(root,clip.preview)},params:p};
  }
  if (m.component === "globe") return globeComposition(p,w,h,fps);
  const layout = readJson(
    path.join(approved, "Layout - provisional/Layout tokens.json")
  );
  const [bg, fg, accent] = tokens.treatments[p.treatment].map((k) => palette[k]);
  const variables = Object.keys(p)
    .filter((k) => ["title", "subtitle", "source", "attribution"].includes(k))
    .map((k) => ({ id: k, type: "string", label: k, default: p[k] }));
  const curve = contourFor(id, p.curveVariation ?? 0, p.lineWeight ?? "Preset", tokens.contour);
  const content = components[m.component](p, m, curve, w, h);
  const [vert, side] = (p.position || "centre").split(" "),
    horizontal = side || "centre";
  const full = ["transition", "comparison", "annotation"].includes(m.component);
  const css = fs.readFileSync(path.join(lib, "components/frame.css"), "utf8");
  const js = fs.readFileSync(path.join(lib, "components/timeline.js"), "utf8");
  const style = tokens.styles[p.style];
  const compact = ["label","metrics","route"].includes(m.component);
  const options = {
    curve,
    ...p,
    preset: m.preset,
    component: m.component,
    styleToken: style,
    engagement: tokens.engagement,
    exitEase: tokens.exitEase,
    w,
    h,
    fps,
  };
  const g = path.join(root, "node_modules/gsap/dist/gsap.min.js");
  const files = {
    "gsap.js": g,
    "mark.svg": path.join(approved, "Vectors/Juliett-Bravo-Mark-Black.svg"),
    "wordmark.svg": path.join(
      approved,
      "Vectors/Juliett-Bravo-Wordmark-Black.svg"
    ),
  };
  for (const font of [
    "brand.css",
    "Inter/Inter-Upright-Latin.woff2",
    "Inter/Inter-Italic-Latin.woff2",
    "Juliett-Medium.otf",
    "BravoDisplay-Bold.ttf",
  ])
    files["fonts/" + font] = path.join(approved, "Fonts", font);
  if (p.icon)
    files["icon.svg"] = path.join(approved, "Icons/SVG", p.icon + ".svg");
  for (const key of ["before", "after", "qrImage"])
    if (p[key])
      files[key + path.extname(mediaFile(p[key]))] = mediaFile(p[key]);
  const scale = Math.min(w, h) / 540;
  const html = `<!doctype html><html lang="en" data-composition-variables='${escape(
    JSON.stringify(variables)
  )}'><head><meta charset="utf-8"><link rel="stylesheet" href="assets/fonts/brand.css"><script src="assets/gsap.js"></script><style>
 :root{font-size:${scale}px;--bg:${palette[p.backgroundColour] ?? bg};--panel:${palette[p.panelColour] ?? bg};--fg:${fg};--text:${palette[p.textColour] ?? fg};--secondary:${palette[p.secondaryColour] ?? fg};--icon:${palette[p.iconColour] ?? accent};--accent:${palette[p.accentColour] ?? accent};--safe:${
    tokens.safe.title * 100
  }%;--unit:${layout.spacingUnitPx}rem;--align:${p.alignment};--justify:${
    { left: "flex-start", centre: "center", right: "flex-end" }[horizontal]
  };--vertical:${
    { top: "flex-start", centre: "center", bottom: "flex-end" }[vert]
  };--line-weight:${curve.thickness};--jb-title-size:${
    layout.type.find((r) => r.role === "Documentary title").sizePx
  }rem}
 ${css}</style></head><body><main id="root" data-composition-id="main" data-width="${w}" data-height="${h}" data-start="0" data-duration="${
    p.duration
  }" data-fps="${fps}" style="width:${w}px;height:${h}px;background:${
    p.background === "solid" ? "var(--bg)" : "transparent"
  }"><section id="asset" class="clip" data-start="0" data-duration="${
    p.duration
  }" data-track-index="1" data-track-kind="graphics">${!full && !compact && !["subscribe","qr-corner"].includes(m.preset) ? strokeArt(curve) : ""}<div id="stage" class="${
    full ? "full" : "safe"
  } component-${m.component} preset-${m.preset} ${w < h ? "vertical" : ""}">
 <div id="object" class="${
   full ? "fill" : "object"
 }">${content}${compact ? strokeArt(curve,true) : ""}</div></div></section></main><script>const config=${json(
    options
  )};\n${js}</script></body></html>`;
  return { html, files, params: p };
}
