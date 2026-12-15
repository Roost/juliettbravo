import {readFileSync} from "node:fs";
import path from "node:path";
import {approved,palette} from "../catalog.mjs";

const source = readFileSync(path.join(approved,"Vectors/Juliett-Bravo-Mark-Black.svg"),"utf8");
const contours = source.match(/<path d="([^"]+)"/)?.[1].match(/M[^M]+/g);
if (contours?.length !== 2) throw Error("Review the approved outer and inner contours before rebuilding.");
const [outer, inner] = contours;

const location = "translate(448 168) scale(1.5)";
const {Chalk, Petrol} = palette;
const rect = colour => `<rect width="1280" height="720" fill="${colour}"/>`;
// The moving aperture supplies the only J, including on the settled frame.
const silhouette = rect(Chalk) + `<path transform="${location}" fill="${Petrol}" d="${outer}"/>`;

export function filmHTML({opening,width,height,duration,colour}) {
  const initialScale = opening ? 1 : 100;
  const finalScale = opening ? 100 : 1;
  const windowArt = `<defs><mask id="aperture">${rect("white")}
    <g transform="${location}"><g transform="translate(123 119)"><g id="lens" transform="scale(${initialScale})"><path transform="translate(-123 -119)" d="${inner}"/></g></g></g>
  </mask></defs><g id="settle" opacity="${opening ? 1 : 0}">${rect(Chalk)}</g><g mask="url(#aperture)">${silhouette}</g>`;
  const motionFrames = 14, fadeFrames = 4, closingFadeStart = 9;
  const fps = 25; // The approved timing is expressed in 25 fps edit frames.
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
    *{margin:0} #main{position:relative;width:${width}px;height:${height}px;overflow:hidden;background:${colour || Chalk}} video,svg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    </style></head><body><main id="main" data-composition-id="main" data-width="${width}" data-height="${height}" data-duration="${duration}" data-start="0">
    ${colour ? "" : `<video id="coast" class="clip" data-start="0" data-duration="${duration}" data-track-index="0" src="assets/coast.webm" muted playsinline></video>`}
    <svg id="signature" class="clip" data-start="${opening ? 0 : start}" data-duration="${opening ? start + motionFrames/fps : duration - start}" data-track-index="1" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${windowArt}</svg></main>
    <script>const fps=${fps};const tl=gsap.timeline({paused:true});tl.set("#signature",{opacity:${opening ? 1 : 0}},0);tl.set("#signature",{opacity:${opening ? 0 : 1}},${opening ? start + motionFrames/fps : start});
    ${motion}
    tl.to({},{duration:.8},2);window.__timelines??={};window.__timelines["main"]=tl;window.jbSeek=t=>tl.time(t,false);</script></body></html>`;
  return html;
}
