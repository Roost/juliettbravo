import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {catalogue} from "./catalogue.mjs";
const {assets,collections}=catalogue();
test("stable IDs and separate collections",()=>{
  assert.equal(new Set(assets.map(a=>a.id)).size,assets.length);
  for(const c of collections)assert(assets.some(a=>a.collection===c.id),c.id);
  for(const [c,count] of [["logos",4],["fonts",3],["motion",154],["apparel",7]])
    assert.equal(assets.filter(a=>a.collection===c).length,count,c);
  assert.equal(assets.filter(a=>a.id.startsWith("icon.")).length,113);
});
test("retired brand studies are absent from browsing and discovery",()=>{
  assert(!collections.some(c=>["archive","studies"].includes(c.id)));
  assert(!assets.some(a=>["archive","studies"].includes(a.collection) || /^(wip|typefaces|graphic-language|iconography)\//.test(a.id)));
});
test("asset files, previews, tools and variants resolve",()=>{
  for(const a of assets){
    for(const url of [...a.files.map(f=>f.url),...(a.variants||[]).map(v=>v.url),a.preview,a.video,a.tool].filter(Boolean)){
      const target=new URL(url,"http://localhost");
      let pathname=decodeURIComponent(target.pathname);
      if(target.hash.startsWith("#/tool/")){assert.equal(target.hash,"#/tool/globe");continue;}
      if(target.hash.startsWith("#/social-editor/")){assert.equal(decodeURIComponent(target.hash.slice("#/social-editor/".length)),a.id);continue;}
      if(target.hash.startsWith("#/edit/")){assert.equal(decodeURIComponent(target.hash.slice(7)),a.id);continue;}
      if(target.hash.startsWith("#/document/")){
        pathname=decodeURIComponent(new URL(decodeURIComponent(target.hash.slice(11)),target.origin).pathname);
      }
      let rel=pathname.slice(1);
      if(rel.startsWith("library/files/"))rel=rel.replace("library/files/","motion/exports/library/");
      else if(!rel.startsWith("branding/")&&!rel.startsWith("motion/"))rel="motion/"+rel;
      assert(fs.existsSync(new URL("../"+encodeURI(rel).replaceAll("#","%23"),import.meta.url)),a.id+" "+url);
    }
    if(a.status==="Planned")assert.equal(a.files.length,0);
    if(a.collection==="apparel")assert.equal(a.variants.length,9);
  }
});
