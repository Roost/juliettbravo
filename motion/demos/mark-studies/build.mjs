// Run from any directory with the motion workspace dependencies installed.
import {readFile, mkdir, copyFile, writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {approved, brand, palette, root} from "../../library/catalog.mjs";
import {exec,hfRun} from "../../library/api.mjs";

const out = path.dirname(fileURLToPath(import.meta.url));
const source = await readFile(path.join(approved,"Vectors/Juliett-Bravo-Mark-Black.svg"),"utf8");
const contours = source.match(/<path d="([^"]+)"/)?.[1].match(/M[^M]+/g);
if (contours?.length !== 2) throw Error("Review the approved outer and inner contours before rebuilding.");
const [outer, inner] = contours;
const fps = 25, width = 1280, height = 720, duration = 2.8;
const location = "translate(448 168) scale(1.5)";
const {Chalk, Petrol} = palette;
const rect = colour => `<rect width="1280" height="720" fill="${colour}"/>`;
const finish = rect(Chalk) + `<path transform="${location}" fill="${Petrol}" fill-rule="evenodd" d="${outer+inner}"/>`;
// The reveal masks move. Both contours of the final artwork stay exactly as supplied.
async function renderDirection(opening) {
  const basename = opening ? "mark-to-video" : "window";
  const dir = path.join(root,".cache","mark-studies",basename);
  await mkdir(path.join(dir,"assets"),{recursive:true});
  await copyFile(path.join(root,"node_modules/gsap/dist/gsap.min.js"),path.join(dir,"assets/gsap.js"));
  await copyFile(path.join(brand,"Juliett Bravo - Iconography Study/Coastal motion test.webm"),path.join(dir,"assets/coast.webm"));
  const initialScale = opening ? 1 : 100;
  const finalScale = opening ? 100 : 1;
  const windowArt = `<defs><mask id="aperture">${rect("white")}
    <g transform="${location}"><g transform="translate(123 119)"><g id="lens" transform="scale(${initialScale})"><path transform="translate(-123 -119)" d="${inner}"/></g></g></g>
  </mask></defs><g id="settle" opacity="${opening ? 1 : 0}">${rect(Chalk)}</g><g mask="url(#aperture)">${finish}</g>`;
  const motionFrames = 14, fadeFrames = 4, closingFadeStart = 9;
  const start = opening ? duration - 1 - motionFrames/fps : 1;
  const fadeStart = opening ? motionFrames - closingFadeStart - fadeFrames : closingFadeStart;
  const motion = `
    const aperture={logScale:Math.log(${initialScale})};
    const contraction={duration:${motionFrames}/fps,ease:"sine.inOut"};
    tl.to(aperture,{logScale:Math.log(${finalScale}),...contraction,onUpdate:()=>{
      document.querySelector("#lens").setAttribute("transform","scale("+Math.exp(aperture.logScale)+")");
    }},${start});
    // At contraction frame 11 the aperture is about as tall as the outer B.
    tl.to("#settle",{attr:{opacity:${opening ? 0 : 1}},duration:${fadeFrames}/fps,ease:"sine.inOut"},${start}+${fadeStart}/fps);`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><script src="assets/gsap.js"></script><style>
    *{margin:0} #main{position:relative;width:1280px;height:720px;overflow:hidden} video,svg{position:absolute;inset:0;width:100%;height:100%}
    </style></head><body><main id="main" data-composition-id="main" data-width="${width}" data-height="${height}" data-duration="${duration}" data-start="0">
    <video id="coast" class="clip" data-start="0" data-duration="${duration}" data-track-index="0" src="assets/coast.webm" muted playsinline></video>
    <svg id="signature" class="clip" data-start="${opening ? 0 : start}" data-duration="${opening ? start + motionFrames/fps : duration - start}" data-track-index="1" viewBox="0 0 1280 720" xmlns="http://www.w3.org/2000/svg">${windowArt}</svg></main>
    <script>const fps=${fps};const tl=gsap.timeline({paused:true});tl.set("#signature",{opacity:${opening ? 1 : 0}},0);tl.set("#signature",{opacity:${opening ? 0 : 1}},${opening ? start + motionFrames/fps : start});
    ${motion}
    tl.to({},{duration:.8},2);window.__timelines??={};window.__timelines["main"]=tl;</script></body></html>`;
  await writeFile(path.join(dir,"index.html"),html);
  await hfRun(["render",dir,"--format","mp4","--fps",String(fps),"--workers","1","--quality","looks","--no-best-effort","--output",path.join(out,basename+".mp4"),"--json"]);
  await exec("ffmpeg",["-v","error","-y","-ss","1.4","-i",path.join(out,basename+".mp4"),"-frames:v","1","-vf","scale=640:360",path.join(out,basename+".jpg")]);
  console.log(basename+" rendered");
}

await renderDirection(false);
await renderDirection(true);
