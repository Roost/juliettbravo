import React,{useEffect,useRef,useState} from "react";

export function SocialEditor({assetId,name}:{assetId:string,name:string}){
  const container=useRef<HTMLDivElement>(null);
  const [error,setError]=useState("");
  useEffect(()=>{
    const host=container.current!;
    const root=host.shadowRoot || host.attachShadow({mode:"open"});
    const abort=new AbortController();
    let editor:{dispose:()=>void}|undefined;
    async function mount(){
      const moduleURL="/studio/social-editor.js";
      const [builder,response]=await Promise.all([
        import(moduleURL),
        fetch("/branding/social/Social%20Studio.html?download=1",{signal:abort.signal}),
      ]);
      if(!response.ok)throw Error("Social template controls could not be loaded.");
      const doc=new DOMParser().parseFromString(await response.text(),"text/html");
      const controls=doc.querySelector<HTMLElement>("#editor");
      if(!controls)throw Error("Social template controls are missing.");
      if(abort.signal.aborted)return;
      const guide=controls.querySelector<HTMLAnchorElement>(".sectionHead a");
      if(guide)guide.href="/#/document/"+encodeURIComponent("/branding/social/Documentation/Studio%20guide.md");
      const heading=controls.querySelector("h2");
      if(heading)heading.textContent="Template settings";
      // Template selection and the return path are owned by the catalogue.
      controls.querySelector(".controlPanel .two")?.setAttribute("hidden","");
      controls.querySelector("#template")?.closest("label")?.setAttribute("hidden","");
      const css=document.createElement("link");
      css.rel="stylesheet";css.href="/branding/social/Source/studio.css";
      const style=document.createElement("style");
      style.textContent=":host{--ink:#192c2d;--paper:#f8f4ea;--green:#14575a;--mint:#96c9ba;--brass:#e2d4a7;--slate:#465d5c;display:block} [hidden]{display:none!important} #editor{margin-top:0}";
      root.replaceChildren(css,style,controls);
      const presetId=assetId.slice("social.".length).replace(/-v1$/,"");
      editor=builder.mountSocialEditor(controls,presetId,"/branding/social/");
    }
    mount().catch(e=>{if(!abort.signal.aborted)setError(String(e.message||e))});
    return ()=>{abort.abort();editor?.dispose();root.replaceChildren()};
  },[assetId]);
  return <><div className="page-heading"><h1>{name}</h1></div>{error&&<p role="alert">{error}</p>}<div ref={container}/></>;
}
