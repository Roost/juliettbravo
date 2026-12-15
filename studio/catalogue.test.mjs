import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {catalogue} from "./catalogue.mjs";
const {assets,collections}=catalogue();
test("stable IDs and separate collections",()=>{
  assert.equal(new Set(assets.map(a=>a.id)).size,assets.length);
  for(const c of collections)assert(assets.some(a=>a.collection===c.id),c.id);
  for(const [c,count] of [["logos",4],["fonts",3],["motion",153],["apparel",7]])
    assert.equal(assets.filter(a=>a.collection===c).length,count,c);
  assert.equal(assets.filter(a=>a.id.startsWith("icon.")).length,113);
});
test("asset files, previews, tools and variants resolve",()=>{
  for(const a of assets){
    for(const url of [...a.files.map(f=>f.url),...(a.variants||[]).map(v=>v.url),a.preview,a.video,a.tool].filter(Boolean)){
      const pathname=decodeURIComponent(new URL(url,"http://localhost").pathname);
      if(pathname==="/globe"){assert.equal(a.id,"jb.navigation.animated-globe-journey.v1");continue;}
      let rel=pathname.slice(1);
      if(rel.startsWith("library/files/"))rel=rel.replace("library/files/","motion/exports/library/");
      else if(!rel.startsWith("branding/")&&!rel.startsWith("motion/"))rel="motion/"+rel;
      assert(fs.existsSync(new URL("../"+encodeURI(rel).replaceAll("#","%23"),import.meta.url)),a.id+" "+url);
    }
    if(a.status==="Planned")assert.equal(a.files.length,0);
    if(a.collection==="apparel")assert.equal(a.variants.length,9);
  }
});
