import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const brand = path.join(root, "branding");
export const master = "Juliett Bravo - Approved Logo";
const social = "Juliett Bravo - Social Studio v1";
const apparel = "Juliett Bravo - Hoodie Study";
const imagery = "Juliett Bravo - Imagery Study";
const mount = rel => "/branding/" + rel.split("/").map(encodeURIComponent).join("/");
const file = (url, label) => ({url, label});
const json = rel => JSON.parse(fs.readFileSync(path.join(root, rel)));
const human = name => path.parse(name).name.replace(/[-_]+/g, " ");
const title = name => name.charAt(0).toUpperCase() + name.slice(1);
function walk(dir) {
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry => {
    if (entry.name.startsWith(".") || entry.isSymbolicLink()) return [];
    const target = path.join(dir,entry.name);
    return entry.isDirectory() ? walk(target) : [target];
  });
}
function csv(rel) {
  const lines = fs.readFileSync(path.join(brand,rel),"utf8").trim().split(/\r?\n/);
  function cells(line) {
    return [...(","+line).matchAll(/,(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(m=>(m[1]??m[2]).replaceAll('""','"'));
  }
  const keys = cells(lines.shift());
  return lines.map(line=>Object.fromEntries(cells(line).map((v,i)=>[keys[i],v])));
}

export const collections = [
  ["logos","Logos","Brand foundations","The JB mark, wordmarks and lockups.","bookmark"],
  ["colours","Colours","Brand foundations","The Soundings palette and Currant Pink.","sun"],
  ["fonts","Fonts","Brand foundations","Approved families, cuts and font files.","transcript"],
  ["icons","Icons","Brand foundations","The Soft Tool icon library.","compass"],
  ["layout","Graphic layout","Brand foundations","Patterns, dividers and layout studies.","diagram"],
  ["motion","Motion graphics","Media & templates","Configurable motion presets and planned assets.","film"],
  ["video","Video files","Media & templates","Rendered clips, review reels and footage.","behind-the-scenes"],
  ["photography","Photography","Media & templates","Photographs, treatments and visual references.","camera"],
  ["social","Social media","Media & templates","Channel artwork and editable social templates.","share"],
  ["apparel","Apparel","Media & templates","Garments, print colours and placement.","tools"],
  ["guides","Guidelines","Reference","Brand documentation, specifications and usage.","notebook"],
  ["studies","Design studies","Reference","Supporting explorations and design decisions.","learn"],
  ["archive","Historical archive","Reference","Earlier handovers and superseded artwork.","track-history"]
].map(([id,name,group,description,icon])=>({id,name,group,description,icon}));

export function catalogue() {
  const assets=[], claimed=new Set();
  const palette=json("branding/"+master+"/Colours/Soundings.json").palette;
  const all=walk(brand).map(p=>path.relative(brand,p)).sort();
  function take(rel,label) {
    claimed.add(rel);
    return file(mount(rel),label||path.basename(rel));
  }
  function add(collection,id,name,status,files,extra={}) {
    assets.push({collection,id,name,status,files,...extra});
  }
  for(const [key,name] of [["Mark","Standalone JB mark"],["Wordmark","Wordmark"],["Horizontal","Horizontal lockup"],["Stacked","Stacked wordmark"]]){
    const files=[];
    for(const colour of ["Black","White"])
      for(const [dir,ext] of [["Vectors","svg"],["Images","png"]])
        files.push(take(master+"/"+dir+"/Juliett-Bravo-"+key+"-"+colour+"."+ext, colour+" "+ext.toUpperCase()));
    add("logos","logo."+key.toLowerCase(),name,"Approved",files,{preview:files[0].url,tags:"logo identity monogram "+key,tool:mount(master+"/Start Here.html")+"#logos",toolName:"Open logo editor"});
  }
  for(const [name,hex] of Object.entries(palette))
    add("colours","colour."+name.toLowerCase().replaceAll(" ","-"),name,"Approved",[take(master+"/Colours/Soundings.json","Palette JSON")],{colour:hex,tags:hex,tool:mount(master+"/Colours/Soundings - Currant Pink.html"),toolName:"Explore palette"});
  for(const family of ["Juliett","Bravo","Inter"]){
    const files=all.filter(p=>p.startsWith(master+"/Fonts/"+family)||p.startsWith(master+"/Editable Sources/"+family)).map(p=>take(p));
    add("fonts","font."+family.toLowerCase(),family,"Approved",files,{family,tags:"typeface font typography "+files.map(f=>f.label).join(" "),tool:mount(master+"/Typography/Approved typography.html"),toolName:"Typography guide"});
  }
  for(const row of csv(master+"/Icons/Register.csv")){
    const f=take(master+"/Icons/"+row.file);
    add("icons","icon."+path.parse(row.file).name,row.name,"Approved",[f],{preview:f.url,group:row.category,description:row.meaning,tags:[row.file,row.use,row.variant].join(" ")});
  }
  const hoodieFiles=all.filter(p=>p.startsWith(apparel+"/")&&p.endsWith(".jpg"));
  const inks={...palette,Black:"#000000",White:"#FFFFFF"};
  const slug=s=>s.toLowerCase().replaceAll(" ","-");
  for(const [fabric,ink] of [["Black","Pale brass"],["White","Petrol"],["Petrol","Pale brass"],["Sea glass","Petrol"],["Carbon","Currant Pink"],["Pale brass","Carbon"],["Heather grey","Petrol"]]){
    const variants=Object.keys(inks).flatMap(name=>{
      const rel=hoodieFiles.find(p=>path.basename(p)===slug(fabric)+"--"+slug(name)+".jpg");
      return rel?[{name,hex:inks[name],...take(rel,name+" print")}]:[];
    });
    add("apparel","hoodie."+slug(fabric),fabric+" hoodie","Study",[],{variants,ink,preview:variants.find(v=>v.name===ink)?.url,tags:"garment sweatshirt clothing "+variants.map(v=>v.name).join(" "),tool:mount(apparel+"/Hoodie colour studies.html"),toolName:"Compare hoodies"});
  }
  for(const row of csv(social+"/Documentation/Export index.csv")){
    const files=[take(social+"/"+row.Raster,"Download artwork"),take(social+"/"+row["Editable source"],"Editable template"),take(social+"/"+row.Preview,"Preview JPG")];
    add("social","social."+path.parse(row.Raster).name,row.Template,"Library",files,{preview:files[2].url,group:row.Platform,description:row.Collection+" · "+row.Width+" × "+row.Height,tool:mount(social+"/Social Studio.html"),toolName:"Open Social Studio"});
  }
  const presets=json("motion/library/asset-index.json").assets;
  for(const m of presets){
    const url=m.preview?"/"+m.preview:null;
    if (m.directions) {
      const directions=m.directions.map(v=>({name:v.style,url:"/"+v.preview,poster:"/"+v.thumbnail}));
      add("motion",m.id,m.name,title(m.status),directions.map(d=>file(d.url,d.name+" MP4")),{
        directions,video:directions[0].url,preview:directions[0].poster,group:m.category,tags:m.aliases.join(" "),
        description:"Open from the JB mark into footage or close the shot through the J.",
        tool:"/motion/library/studio/index.html?asset="+encodeURIComponent(m.id),toolName:"Configure and render",
      });
      continue;
    }
    add("motion",m.id,m.name,title(m.status),url?[file(url,"Download preview MP4")]:[],{group:m.category,tags:m.aliases.join(" "),preview:url?.replace(/\.mp4$/,".jpg"),video:url,tool:m.component==="globe"?"/globe":url?"/motion/library/studio/index.html?asset="+encodeURIComponent(m.id):null,toolName:m.component==="globe"?"Open globe builder":"Configure and render"});
  }
  for(const [folder,prefix] of [["motion/library/previews","/library/previews/"],["motion/demos","/demos/"],["motion/exports","/exports/"]]){
    const dir=path.join(root,folder);
    if(!fs.existsSync(dir))continue;
    for(const name of fs.readdirSync(dir).filter(n=>/\.(mp4|mov|webm)$/i.test(n))){
      const url=prefix+encodeURIComponent(name), preview=name.replace(/\.[^.]+$/,".jpg");
      add("video",folder+"/"+name,title(human(name)),folder.endsWith("exports")?"Render":"Preview",[file(url,name)],{video:url,preview:fs.existsSync(path.join(dir,preview))?prefix+encodeURIComponent(preview):null,group:folder.split("/").pop()});
    }
  }
  const renderDir=path.join(root,"motion/exports/library");
  if(fs.existsSync(renderDir)) for(const key of fs.readdirSync(renderDir)){
    if(!/^[a-f0-9]{64}-[a-z0-9-]+$/.test(key))continue;
    const receipt=path.join(renderDir,key,"manifest.json");
    if(!fs.existsSync(receipt))continue;
    const r=JSON.parse(fs.readFileSync(receipt)), filename=path.basename(r.path);
    if(!fs.existsSync(path.join(renderDir,key,filename)))continue;
    const url="/library/files/"+key+"/"+encodeURIComponent(filename);
    const preset=presets.find(m=>m.id===r.id);
    add("video","render."+key,preset?.name||r.id,"Render",[file(url,"Download "+r.format.toUpperCase()),file("/library/files/"+key+"/manifest.json","Render manifest")],{group:"Local renders",description:[r.params?.title,r.size,r.fps+" fps",r.format.toUpperCase()].filter(Boolean).join(" · "),tags:r.id+" "+key,video:/\.(mp4|webm)$/i.test(filename)?url:null,preview:/\.(gif|png)$/i.test(filename)?url:null});
  }
  for(const rel of all){
    if(claimed.has(rel)||/\.(css|js|mjs|py)$/i.test(rel)||["README.md","AGENTS.md","index.html"].includes(rel))continue;
    const ext=path.extname(rel).slice(1).toLowerCase();
    const archive=rel.startsWith("wip/");
    let collection="studies",status="Study";
    if(archive){collection="archive";status="Historical";}
    else if(rel.startsWith(master+"/Layout")||rel.includes("Graphic Language Study/")){collection="layout";status="Provisional";}
    else if(ext==="webm"||ext==="mp4"){collection="video";}
    else if(rel.startsWith(imagery+"/References/")||rel.includes("/Source/Photography/")){collection="photography";status="Reference";}
    else if(rel.startsWith(master+"/Profile images/")||rel.startsWith(social+"/")&&!rel.includes("/Documentation/")||rel.startsWith(imagery+"/Social templates/")||rel.startsWith(imagery+"/Thumbnail templates/")){collection="social";status="Library";}
    else if(rel.startsWith(master+"/Icons/")&&!["html","md"].includes(ext)){collection="icons";status="Approved";}
    else if(rel.startsWith(master)||rel.includes("/Documentation/")||rel.startsWith(imagery+"/")||rel.startsWith(apparel+"/")){collection="guides";status="Reference";}
    const f=take(rel);
    add(collection,rel,title(human(rel)),status,[f],{group:rel.split("/").slice(0,-1).at(-1),tags:rel,preview:/^(jpg|jpeg|png|svg|webp)$/.test(ext)?f.url:null,video:/^(webm|mp4)$/.test(ext)?f.url:null,tool:ext==="html"?f.url:collection==="photography"?mount(imagery+"/Sources.md"):null,toolName:collection==="photography"?"Image source notes":"Open page",description:collection==="photography"?"Review reference. Consult the imagery source notes for publication rights.":undefined});
  }
  return {collections,assets,palette};
}
