import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {legacyPage,home,handover,currentBrandPath} from "./navigation.mjs";
import {catalogue} from "./catalogue.mjs";

export async function createRoutes(build, motionRoot, cache) {
  const dir = fileURLToPath(new URL("./", import.meta.url));
  const bundle = path.join(cache, "brand-studio.js");
  await build({
    entryPoints:[path.join(dir,"App.tsx")], outfile:bundle,
    bundle:true, loader:{".html":"text"}, jsx:"automatic", nodePaths:[path.join(motionRoot,"node_modules")],
    define:{"process.env.NODE_ENV":'"production"'},
  });
  // Share the offline builder's scripts without loading its gallery or navigation.
  const socialSource=path.join(dir,"../branding/social/Source");
  const editorScripts=await Promise.all(["assets","catalog","render","editor"].map(name=>readFile(path.join(socialSource,name+".js"),"utf8")));
  const socialModule=editorScripts.join("\n")+"\nexport {mountSocialEditor};";
  const routes = {"/studio/motion.css":"tools/motion/styles.css","/studio/studies.css":"tools/remotion/styles.css","/":"index.html","/studio/theme.css":"theme.css"};
  return async ({req,res,route,url,json,sendFile}) => {
    if(req.method!=="GET" && req.method!=="HEAD")return false;
    if(route==="/studio/social-editor.js"){
      res.writeHead(200,{"Content-Type":"text/javascript; charset=utf-8"});
      res.end(req.method==="HEAD"?undefined:socialModule);return true;
    }
    const canonical=route.startsWith("/branding/") ? currentBrandPath(route) : route;
    if(canonical!==route){
      const destination=new URL(url); destination.pathname=canonical;
      res.writeHead(302,{Location:destination.pathname+destination.search});res.end();return true;
    }
    const isHomeAlias=route===handover || route==="/branding/index.html";
    const brandSource=route.startsWith("/branding/") && (!isHomeAlias || url.searchParams.get("view")==="logos");
    const needsPage=route==="/branding/iconography/Coastal motion test.webm" || !brandSource || req.headers["sec-fetch-dest"]==="document";
    const redirect=route==="/studio/" ? home : legacyPage(url);
    if(redirect && needsPage && !url.searchParams.has("download")){
      res.writeHead(302,{Location:redirect});res.end();return true;
    }
    if(route==="/studio/catalogue.json"){res.setHeader("Cache-Control","no-store");json(200,catalogue());return true;}
    if(route==="/studio/app.js"){await sendFile(req,res,bundle);return true;}
    if(Object.hasOwn(routes,route)){await sendFile(req,res,path.join(dir,routes[route]));return true;}
    return false;
  };
}
