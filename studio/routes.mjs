import path from "node:path";
import {fileURLToPath} from "node:url";
import {catalogue} from "./catalogue.mjs";

export async function createRoutes(build, motionRoot, cache) {
  const dir = fileURLToPath(new URL("./", import.meta.url));
  const bundle = path.join(cache, "brand-studio.js");
  await build({
    entryPoints:[path.join(dir,"App.tsx")], outfile:bundle,
    bundle:true, jsx:"automatic", nodePaths:[path.join(motionRoot,"node_modules")],
    define:{"process.env.NODE_ENV":'"production"'},
  });
  const routes = {"/":"index.html","/studio/":"index.html","/studio/theme.css":"theme.css"};
  return async ({req,res,route,json,sendFile}) => {
    if(req.method!=="GET" && req.method!=="HEAD")return false;
    if(route==="/studio/catalogue.json"){json(200,catalogue());return true;}
    if(route==="/studio/app.js"){await sendFile(req,res,bundle);return true;}
    if(Object.hasOwn(routes,route)){await sendFile(req,res,path.join(dir,routes[route]));return true;}
    return false;
  };
}
