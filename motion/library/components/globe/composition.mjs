import path from "node:path";
import {fileURLToPath} from "node:url";
import {buildSync} from "esbuild";
import {approved, root, palette} from "../../catalog.mjs";

let runtime;
export function globeComposition(params, width, height, fps) {
  runtime ??= buildSync({
    entryPoints:[fileURLToPath(new URL("./draw.js", import.meta.url))],
    bundle:true, write:false, minify:true, format:"iife", legalComments:"inline",
  }).outputFiles[0].text;
  const config = JSON.stringify({params, width, height, fps, palette}).replaceAll("<","\\u003c");
  const variables=JSON.stringify([{id:"title",type:"string",label:"Destination label",default:params.title}])
    .replaceAll("&","&amp;").replaceAll("'","&#39;").replaceAll("<","&lt;");
  const files={"gsap.js":path.join(root,"node_modules/gsap/dist/gsap.min.js")};
  for(const name of ["brand.css","BravoDisplay-Bold.ttf","Inter/Inter-Italic-Latin.woff2","Juliett-Medium.otf","Inter/Inter-Upright-Latin.woff2"])
    files["fonts/"+name]=path.join(approved,"Fonts",name);

  const html=`<!doctype html><html lang="en" data-composition-variables='${variables}'><head>
<meta charset="utf-8"><link rel="stylesheet" href="assets/fonts/brand.css"><script src="assets/gsap.js"></script>
<style>*{box-sizing:border-box}body{margin:0}#root{position:relative;overflow:hidden;background:${palette.Carbon};color:${palette.Chalk};font-family:Inter,sans-serif;font-size:${Math.min(width,height)/540}px}
canvas{display:block;width:100%;height:100%}.caption{position:absolute;left:7%;bottom:8%;max-width:84%;text-shadow:0 1px 4px rgba(0,0,0,.25)}
.coordinates{font-size:14em;letter-spacing:.12em;font-variant-numeric:tabular-nums;color:${palette["Pale brass"]}}
.destination{font:500 33em/1.05 Juliett,Inter,sans-serif;overflow-wrap:anywhere;margin-top:.18em}</style></head><body>
<main id="root" data-composition-id="main" data-width="${width}" data-height="${height}" data-start="0" data-duration="${params.duration}" data-fps="${fps}" style="width:${width}px;height:${height}px">
<section id="globe-scene" class="clip" data-start="0" data-duration="${params.duration}" data-track-index="1" data-track-kind="graphics">
<canvas data-layout-allow-overflow width="${width}" height="${height}" aria-label="Globe rotating towards the destination"></canvas>
<div class="caption"><div class="coordinates"></div><div class="destination" dir="auto" data-var-text="title"></div></div>
</section></main><script>window.globeConfig=${config};</script><script>${runtime}</script></body></html>`;
  return {html,files,params};
}
