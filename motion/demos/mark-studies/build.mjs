// Run from any directory with the motion workspace dependencies installed.
import {mkdir, copyFile, writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {brand, root} from "../../library/catalog.mjs";
import {exec,hfRun} from "../../library/api.mjs";

import {filmHTML} from "../../library/components/film.mjs";

const out = path.dirname(fileURLToPath(import.meta.url));
const fps=25;
async function renderDirection(opening) {
  const basename = opening ? "mark-to-video" : "window";
  const dir = path.join(root,".cache","mark-studies",basename);
  await mkdir(path.join(dir,"assets"),{recursive:true});
  await copyFile(path.join(root,"node_modules/gsap/dist/gsap.min.js"),path.join(dir,"assets/gsap.js"));
  await copyFile(path.join(brand,"imagery/Coastal motion test.webm"),path.join(dir,"assets/coast.webm"));
  const html=filmHTML({opening,width:1280,height:720,duration:2.8});
  await writeFile(path.join(dir,"index.html"),html);
  await hfRun(["render",dir,"--format","mp4","--fps",String(fps),"--workers","1","--quality","looks","--no-best-effort","--output",path.join(out,basename+".mp4"),"--json"]);
  await exec("ffmpeg",["-v","error","-y","-ss","1.4","-i",path.join(out,basename+".mp4"),"-frames:v","1","-vf","scale=640:360",path.join(out,basename+".jpg")]);
  console.log(basename+" rendered");
}

await renderDirection(false);
await renderDirection(true);
