import React,{useEffect,useState} from "react";
import {SocialEditor} from "./tools/SocialEditor";
import Studies from "./tools/remotion/Studies";
import {MotionEditor,ReferenceDocument} from "./tools/Tools";
import {globeId,view,currentBrandPath} from "./navigation.mjs";
import {createRoot} from "react-dom/client";

type Download={url:string,label:string};
type Variant={name:string,hex:string,url:string};
type Asset={id:string,name:string,collection:string,status:string,files:Download[],preview?:string,video?:string,group?:string,description?:string,tags?:string,colour?:string,family?:string,tool?:string,toolName?:string,directions?:{name:string,url:string,poster:string}[],variants?:Variant[],ink?:string};
type Collection={id:string,name:string,group:string,description:string,icon:string};
type Catalogue={assets:Asset[],collections:Collection[],palette:Record<string,string>};
const library="#/";
const route=(kind:string,id:string)=>"#/"+kind+"/"+encodeURIComponent(id);
const icons="/branding/logo/Icons/SVG/";
const coast="/branding/imagery/References/coast.jpg";

const icon=(name:string)=><img className="glyph" src={icons+name+".svg"} alt=""/>;
function currentHash(){
  const hash=location.hash;
  let path=hash.split("?")[0];
  try { path=decodeURIComponent(path); } catch { return hash; }
  if(path==="#/document//branding/social/Social Studio.html" || path==="#/document//branding/social/Social%20Studio.html"){
    history.replaceState(null,"","#/collection/social");return "#/collection/social";
  }
  if(!hash || path==="#/collection/archive" || path==="#/collection/studies" || path.startsWith("#/asset/wip/") || path.startsWith("#/document//branding/wip/")){
    history.replaceState(null,"",library);
    return library;
  }
  return hash;
}
function useRoute(){
  const [hash,setHash]=useState(location.hash || library);
  useEffect(()=>{const update=()=>{setHash(currentHash());window.scrollTo(0,0)};window.addEventListener("hashchange",update);return()=>window.removeEventListener("hashchange",update)},[]);
  const [pathname,query=""]=hash.split("?",2);
  const [,kind="",...parts]=pathname.split("/");
  try{return [kind,kind==="asset"?currentBrandPath(decodeURIComponent(parts.join("/"))):decodeURIComponent(parts.join("/")),query]}catch{return ["missing",""]}
}
function Preview({a,large=false}:{a:Asset,large?:boolean}){
  const cls="preview "+a.collection+(large?" large":"");
  if(large && a.video)return <div className={cls}><video controls preload="metadata" poster={a.preview} src={a.video}/></div>;
  if(a.family)return <div className={cls} style={{fontFamily:a.family}}>Aa<span>Juliett Bravo</span></div>;
  if(a.colour)return <div className={cls} style={{background:a.colour}}/>;
  if(a.preview)return <div className={cls}><img src={a.preview} alt={large?a.name:""} loading={large?"eager":"lazy"}/></div>;
  return <div className={cls+" placeholder"}>{icon(a.collection==="motion"||a.collection==="video"?"film":"notebook")}<span>{a.status==="Planned"?"Planned template":a.files[0]?.url.split(".").pop()?.toUpperCase()||a.status}</span></div>;
}
function CollectionArt({c,data}:{c:Collection,data:Catalogue}){
  const assets=data.assets.filter(a=>a.collection===c.id);
  switch(c.id){
    case "logos":return <div className="cover mark"><img src="/vectors/Juliett-Bravo-Mark-White.svg" alt=""/></div>;
    case "colours":return <div className="cover palette">{Object.values(data.palette).map(v=><i key={v} style={{background:v}}/>)}</div>;
    case "fonts":return <div className="cover type"><b>Aa</b><span>Aa</span><em>Aa</em></div>;
    case "icons":return <div className="cover symbols">{["compass","island","camera","anchor","sun","binoculars","kayak","film"].map(n=><span key={n}>{icon(n)}</span>)}</div>;
    case "layout":return <div className="cover layout-art"><img src="/waist.svg" alt=""/></div>;
    case "motion":return <div className="cover motion-art"><img src="/library/previews/story.title.jpg" alt=""/><span>▶</span></div>;
    case "photography":return <div className="cover"><img src={coast} alt=""/></div>;
    case "apparel":return <div className="cover garment"><img src={assets.find(a=>a.id==="hoodie.petrol")?.preview} alt=""/></div>;
    case "social":return <div className="cover"><img src={assets.find(a=>a.description?.startsWith("Thumbnail"))?.preview} alt=""/></div>;
    default:return <div className={"cover graphic "+c.id}>{icon(c.icon)}</div>;
  }
}
function Home({data}:{data:Catalogue}){
  return <><div className="hero"><div className="hero-content"><div className="eyebrow"><i/>JULIETT BRAVO STUDIO</div><h1>Brand library</h1><p>Find the artwork, tools and guidelines for every Juliett Bravo story.</p><a className="light-button" href={route("collection","logos")}>Browse logos <span>↗</span></a></div><a className="hero-caption" href={route("collection","photography")}>{icon("camera")} Coastal study</a></div>
  {["Brand foundations","Media & templates","Reference"].map(g=><section key={g} className="collection-section"><h2>{g}</h2><div className="collection-grid">{data.collections.filter(c=>c.group===g).map(c=><a className="collection-card" key={c.id} href={route("collection",c.id)}><CollectionArt c={c} data={data}/><div className="card-foot"><div><h3>{c.name}</h3><small>{data.assets.filter(a=>a.collection===c.id).length} entries</small></div><span aria-hidden="true">↗</span></div></a>)}</div></section>)}</>;
}
function AssetCard({a}:{a:Asset}){
  return <a className="asset-card" href={route("asset",a.id)}><Preview a={a}/><div className="card-foot"><div><h3>{a.name}</h3><small>{[a.status,a.group].filter(Boolean).join(" · ")}</small></div></div></a>;
}
function SearchBox({value,change,label}:{value:string,change:(s:string)=>void,label:string}){
  return <label className="search-box">{icon("search")}<input type="search" aria-label={label} placeholder={label} value={value} onChange={e=>change(e.target.value)}/></label>;
}
function matches(a:Asset,q:string){const text=[a.name,a.id,a.tags,a.description,a.group,a.family,a.status,a.collection].join(" ").toLowerCase();return q.trim().toLowerCase().split(/\s+/).every(t=>text.includes(t))}
function Listing({data,c,query}:{data:Catalogue,c?:Collection,query:string}){
  const [local,setLocal]=useState(""),[status,setStatus]=useState(c?.id==="motion"?"Preview":""),[group,setGroup]=useState(""),[limit,setLimit]=useState(36);
  const pool=c?data.assets.filter(a=>a.collection===c.id):data.assets;
  const found=pool.filter(a=>matches(a,c?local:query)&&(!status||a.status===status)&&(!group||a.group===group));
  const sections=c?[c]:data.collections;
  const statuses=[...new Set(pool.map(a=>a.status))].sort();
  const groups=[...new Set(pool.map(a=>a.group).filter(Boolean))].sort();
  return <><div className="page-heading"><div className="eyebrow">{c?.group||"Library search"}</div><h1>{c?.name||"Search results"}</h1><p>{c?.description||'Results for “'+query+'” across collections.'}</p></div>
  <div className="filters">{c&&<SearchBox value={local} change={v=>{setLocal(v);setLimit(36)}} label={"Search "+c.name.toLowerCase()}/>}<select value={status} aria-label="Filter by status" onChange={e=>{setStatus(e.target.value);setLimit(36)}}><option value="">All statuses</option>{statuses.map(s=><option key={s}>{s}</option>)}</select>
  {c&&groups.length>1&&<select value={group} aria-label="Filter by group" onChange={e=>{setGroup(e.target.value);setLimit(36)}}><option value="">All groups</option>{groups.map(s=><option key={s}>{s}</option>)}</select>}<small>{found.length} entries</small></div>
  {sections.map(section=>{const rows=found.filter(a=>a.collection===section.id);if(!rows.length)return null;
    return <section className="results" key={section.id}>{!c&&<h2>{section.name} <small>{rows.length}</small></h2>}<div className="asset-grid">{rows.slice(0,limit).map(a=><AssetCard key={a.id} a={a}/>)}</div></section>})}
  {!found.length&&<p className="notice">No matching assets. Try a different search or filter.</p>}
  {sections.some(s=>found.filter(a=>a.collection===s.id).length>limit)&&<button className="more" onClick={()=>setLimit(limit+60)}>Show more results</button>}</>;
}

// Render from the approved master, retaining all original path data and transparent space.
function usePrintSVG(source:string|undefined,hex:string){
  const [svg,setSVG]=useState({source:"",hex:"",url:""});
  useEffect(()=>{if(!source)return;const controller=new AbortController();let url="";
    fetch(source,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error("Artwork unavailable");return r.text()}).then(text=>{
      const doc=new DOMParser().parseFromString(text,"image/svg+xml");
      for(const node of [doc.documentElement,...doc.querySelectorAll("[fill]")])if(node.getAttribute("fill")!=="none")node.setAttribute("fill",hex);
      url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)],{type:"image/svg+xml"}));
      setSVG({source,hex,url});
    }).catch(e=>{if(e.name!=="AbortError")setSVG({source,hex,url:""})});
    return()=>{controller.abort();if(url)URL.revokeObjectURL(url)};
  },[source,hex]);
  return svg.source===source && svg.hex===hex?svg.url:"";
}
function AssetPage({a,data}:{a:Asset,data:Catalogue}){
  const inks:Record<string,string>={...data.palette,Black:"#000000",White:"#FFFFFF"};
  const [ink,setInk]=useState(a.ink||"Black");
  const [directionIndex,setDirectionIndex]=useState(0);
  const direction=a.directions?.[directionIndex];
  const [pngState,setPngState]=useState("");
  async function downloadPNG(){
    setPngState("Preparing PNG…");
    try {
      const dimensions=new Image(), artwork=new Image();
      dimensions.src=a.files.find(f=>f.label==="Black PNG")!.url;
      artwork.src=svg;
      await Promise.all([dimensions.decode(),artwork.decode()]);
      const canvas=document.createElement("canvas");
      canvas.width=dimensions.naturalWidth;canvas.height=dimensions.naturalHeight;
      canvas.getContext("2d")!.drawImage(artwork,0,0,canvas.width,canvas.height);
      const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error()),"image/png"));
      const link=document.createElement("a");
      link.href=URL.createObjectURL(blob);link.download=a.name+"-"+ink+".png";link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),60000);
      setPngState("");
    }catch{setPngState("PNG export failed. Try again.")}
  }
  const configurable=a.collection==="logos"||!!a.variants;
  const mark=data.assets.find(item=>item.id==="logo.mark");
  const source=configurable?(a.variants?mark?.preview:a.preview):undefined;
  const svg=usePrintSVG(source,inks[ink]);
  const variant=a.variants?.find(v=>v.name===ink);
  const preview={...a,video:direction?.url||a.video,preview:direction?.poster||variant?.url||(a.collection==="logos"?svg||a.preview:a.preview)};
  return <><div className="page-heading"><div className="eyebrow">{a.status}</div><h1>{a.name}</h1>{a.description&&<p>{a.description}</p>}</div><div className="detail"><div className={direction?"film-player":a.collection==="logos" && ["White","Chalk","Pale brass","Sea glass"].includes(ink)?"dark-preview":""}><Preview a={preview} large/></div><div className="inspector">
  <h2>{configurable?"Artwork options":"Asset details"}</h2>{a.group&&<p>{a.group}</p>}
  {configurable&&<label>Mark colour<select value={ink} onChange={e=>setInk(e.target.value)}>{Object.keys(inks).map(k=><option key={k}>{k}</option>)}</select></label>}
  {(configurable||a.colour)&&<p className="swatch"><i style={{background:a.colour||inks[ink]}}/>{a.colour||inks[ink]}</p>}
  {variant&&<a className="action" href={variant.url} download>Download mockup</a>}
  {svg&&<a className="action" href={svg} download={(a.variants?"Juliett-Bravo-Mark":a.name)+"-"+ink+".svg"}>{a.variants?"Download print artwork":"Download selected SVG"}</a>}
  {a.collection==="logos"&&<><button className="action png" disabled={!svg||pngState==="Preparing PNG…"} onClick={downloadPNG}>Download transparent PNG</button><span role="status">{pngState}</span></>}
  {direction&&<><label>Direction<select value={directionIndex} onChange={e=>setDirectionIndex(Number(e.target.value))}>{a.directions?.map((d,i)=><option key={d.name} value={i}>{d.name}</option>)}</select></label><a className="action" href={direction.url} download={"Juliett-Bravo-"+direction.name.toLowerCase().replaceAll(" ","-")+".mp4"}>Download {direction.name.toLowerCase()} MP4</a></>}
  {a.tool&&<a className="action secondary" href={direction?a.tool+"?direction="+encodeURIComponent(direction.name):a.tool}>{a.toolName} ↗</a>}
  {!direction&&a.files.length>0&&<><h3>Files</h3><ul>{a.files.map(f=><li key={f.url}><a href={f.url.endsWith(".html")?f.url+"?download=1":f.url} download>{f.label}</a></li>)}</ul></>}
  {a.status==="Planned"&&<p>This template is registered for future development.</p>}</div></div></>;
}
function App({data}:{data:Catalogue}){
  const [kind,id,query]=useRoute(),[term,setTerm]=useState(""),[menu,setMenu]=useState(false);
  const assetId=id==="jb.brand.mark.v1"?"jb.brand.film-through-j.v1":id;
  const asset=kind==="asset"?data.assets.find(a=>a.id===assetId):undefined;
  const globe=kind==="tool" && id==="globe", studies=kind==="tool" && id==="remotion";
  const socialEditor=kind==="social-editor";
  const editing=socialEditor?data.assets.find(a=>a.id===id && a.tool===view("social-editor",id)):kind==="edit"?data.assets.find(a=>a.id===assetId && a.collection==="motion" && a.tool):undefined;
  const documentView=kind==="document";
  const documentAsset=documentView?data.assets.find(a=>a.tool===view("document",id)):undefined;
  const col=data.collections.find(c=>c.id===(asset?.collection||editing?.collection||(globe?"motion":studies?"motion":documentAsset?.collection)||(kind==="collection"?id:"")));
  const name=globe?"Globe builder":studies?"Remotion studies":editing?editing.name:documentView?(documentAsset?.name||"Brand reference"):asset?.name||col?.name||(kind==="search"?"Search":"Library");
  useEffect(()=>{setMenu(false);setTerm(kind==="search"?id:"");document.title=name+" · Juliett Bravo Studio"},[kind,id,name]);
  return <div className="shell"><a className="skip" href="#content" onClick={e=>{e.preventDefault();document.getElementById("content")?.focus()}}>Skip to content</a>
  <aside className={menu?"side open":"side"}><a href={library} className="brand" onClick={()=>setMenu(false)}><img src="/vectors/Juliett-Bravo-Wordmark-Black.svg" alt="Juliett Bravo"/><span>Brand Studio</span></a><nav aria-label="Collections"><a href={library} className={"nav-item home-link "+(!kind?"active":"")}>{icon("bookmark")}Library overview</a><a className="nav-item" href="#/tool/globe" aria-current={globe?"page":undefined}>{icon("compass")}Globe builder</a><a className="nav-item" href="#/tool/remotion" aria-current={studies?"page":undefined}>{icon("film")}Remotion studies</a>{["Brand foundations","Media & templates","Reference"].map(g=><div className="nav-group" key={g}><div>{g}</div>{data.collections.filter(c=>c.group===g).map(c=><a key={c.id} className={"nav-item "+(col?.id===c.id?"active":"")} aria-current={col?.id===c.id?"page":undefined} href={route("collection",c.id)}>{icon(c.icon)}{c.name}</a>)}</div>)}</nav></aside>
  <div className="workspace"><header className="top"><button className="menu" aria-expanded={menu} onClick={()=>setMenu(!menu)}>Collections</button><div className="crumb"><a href={library}>Studio</a><b>/</b>{col&&(asset||editing||globe||studies||documentView)?<><a href={route("collection",col.id)}>{col.name}</a><b>/</b>{editing?<a href={route("asset",editing.id)}>{editing.name}</a>:name}{editing&&" / Editor"}</>:name}</div><form onSubmit={e=>{e.preventDefault();if(term.trim())location.hash=route("search",term.trim())}}><SearchBox value={term} change={setTerm} label="Search all assets"/><button type="submit" aria-label="Search library">↵</button></form></header>
  <main id="content" tabIndex={-1}>{!kind?<Home data={data}/>:socialEditor&&editing?<SocialEditor key={id} assetId={id} name={editing.name}/>:globe||editing?<MotionEditor key={kind+id+query} id={globe?globeId:editing!.id} direction={new URLSearchParams(query).get("direction")}/>:studies?<Studies/>:documentView?<ReferenceDocument key={id} source={id}/>:asset?<AssetPage key={asset.id} a={asset} data={data}/>:col||kind==="search"?<Listing key={kind+id} data={data} c={col} query={id}/>:<p>Asset or collection unavailable. <a href={library}>Return to library</a></p>}</main></div></div>;
}
currentHash();
const root=createRoot(document.getElementById("studio")!);
fetch("/studio/catalogue.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
  for(const [k,v] of Object.entries(data.palette))document.documentElement.style.setProperty("--"+k.toLowerCase().replaceAll(" ","-"),String(v));
  root.render(<App data={data}/>);
}).catch(()=>root.render(<p className="notice">The catalogue could not be loaded. Refresh to try again.</p>));
