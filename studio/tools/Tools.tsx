import React,{useEffect,useRef} from "react";
import {mountEditor} from "./motion/editor.js";
import {legacyPage} from "../navigation.mjs";

export function MotionEditor({id,direction}:{id:string,direction:string|null}) {
  const host=useRef<HTMLDivElement>(null);
  useEffect(()=>mountEditor(host.current!,id,direction),[id,direction]);
  return <div ref={host} className="motion-editor"/>;
}

// Keep interactive handover documents in the catalogue, with their original relative assets.
export function ReferenceDocument({source}:{source:string}) {
  if(!source.startsWith("/branding/"))return <p>Document unavailable.</p>;
  const url=new URL(source,location.origin);
  if(url.origin!==location.origin || !url.pathname.startsWith("/branding/") || !/\.(html|md)$/i.test(url.pathname))
    return <p>Document unavailable.</p>;
  const logoDownloads=url.searchParams.get("view")==="logos";
  return <iframe className="reference-document" title={logoDownloads?"Logo downloads":"Brand reference"} src={url.href} onLoad={event=>{
    const frame=event.currentTarget;
    const doc=frame.contentDocument;
    if(!doc)return;
    if(logoDownloads){
      const gallery=doc.querySelector("#logos");
      if(gallery)doc.body.replaceChildren(gallery);
    }
    doc.addEventListener("click",e=>{
      const anchor=(e.target as Element).closest<HTMLAnchorElement>("a[href]");
      if(!anchor||anchor.hasAttribute("download"))return;
      const dest=new URL(anchor.href);
      if(dest.origin!==location.origin){
        if(dest.hostname==="127.0.0.1" && dest.port==="4317"){
          const target=legacyPage(dest)||"/#/collection/motion";
          e.preventDefault();location.assign(target);
        }else{anchor.target="_blank";anchor.rel="noopener";}
        return;
      }
      if(dest.pathname===url.pathname&&dest.hash)return;
      const target=legacyPage(dest);
      if(target){e.preventDefault();location.assign(target);}
    });
  }}/>;
}
