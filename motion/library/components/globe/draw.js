import {geoOrthographic,geoPath,geoGraticule10,geoInterpolate,geoDistance} from "d3-geo";
import {feature,mesh} from "topojson-client";
import topology from "world-atlas/countries-50m.json";

async function initialise() {
  const {params:p, width:w, height:h, palette} = window.globeConfig;
  const canvas=document.querySelector("canvas"), ctx=canvas.getContext("2d");
  const caption=document.querySelector(".caption"), label=document.querySelector(".destination");
  label.textContent=window.__hyperframes?.getVariables?.()?.title ?? p.title;
  const coordinate=(n,positive,negative)=>Math.abs(n).toFixed(2)+"° "+(n<0?negative:positive);
  document.querySelector(".coordinates").textContent=coordinate(p.latitude,"N","S")+"   /   "+coordinate(p.longitude,"E","W");
  await Promise.all([document.fonts.load("500 32px Juliett"),document.fonts.load("500 16px Inter")]);
  let font=parseFloat(getComputedStyle(label).fontSize);
  while(caption.offsetHeight>h*.27 && font>10){font*=.9;label.style.fontSize=font+"px"}

  const land=feature(topology,topology.objects.land);
  const borders=mesh(topology,topology.objects.countries,(a,b)=>a!==b);
  const sphere={type:"Sphere"}, grid=geoGraticule10();
  const projection=geoOrthographic().precision(.45).clipExtent([[0,0],[w,h]]);
  const path=geoPath(projection,ctx);
  const unit=Math.min(w,h)/540, startRadius=Math.min(w,h)*.39;
  const markerUnit=2*unit;
  const destination=[p.longitude,p.latitude];
  // A relative opening longitude guarantees a visible turn for every destination.
  const travel=geoInterpolate([p.longitude-82,12],destination);
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>x*x*(3-2*x);
  function shape(geometry,fill,stroke,lineWidth){
    ctx.beginPath();path(geometry);
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth;ctx.stroke()}
  }
  function draw(seconds){
    const u=ease(clamp((seconds-p.entry)/p.hold));
    // Lead with the turn so the destination stays in view during the closer approach.
    const centre=travel(1-Math.pow(1-u,2.7)), radius=startRadius*Math.pow(p.zoom,u);
    const cx=w*(.5+.06*(1-u)), cy=h*(.46+.01*u);
    projection.rotate([-centre[0],-centre[1]]).translate([cx,cy]).scale(radius);
    ctx.fillStyle=palette.Carbon;ctx.fillRect(0,0,w,h);
    shape(sphere,palette.Petrol,null,0);
    shape(land,palette["Sea glass"],null,0);
    shape(borders,null,"rgba(25,44,45,.35)",unit*.55);
    shape(grid,null,"rgba(248,244,234,.20)",unit*.38);
    ctx.save();
    ctx.beginPath();path(sphere);ctx.clip();
    const shade=ctx.createLinearGradient(cx-radius,cy-radius,cx+radius,cy+radius);
    shade.addColorStop(0,"rgba(248,244,234,.10)");
    shade.addColorStop(.55,"rgba(25,44,45,0)");
    shade.addColorStop(1,"rgba(13,29,30,.54)");
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);ctx.restore();
    const wash=ctx.createLinearGradient(0,h*.54,0,h);
    wash.addColorStop(0,"rgba(25,44,45,0)");wash.addColorStop(1,"rgba(17,34,35,.91)");
    ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
    if(geoDistance(centre,destination)<Math.PI/2){
      const [x,y]=projection(destination);
      ctx.save();ctx.globalAlpha=ease(clamp((u-.12)/.35));
      ctx.beginPath();ctx.arc(x,y,8*markerUnit,0,2*Math.PI);ctx.strokeStyle=palette.Chalk;ctx.lineWidth=1.1*markerUnit;ctx.stroke();
      ctx.beginPath();ctx.arc(x,y,3.6*markerUnit,0,2*Math.PI);ctx.fillStyle=palette["Currant Pink"];ctx.fill();ctx.restore();
    }
    caption.style.opacity=String(ease(clamp((u-.48)/.42)));
  }
  const clock={seconds:0};
  const tl=gsap.timeline({paused:true});
  tl.to(clock,{seconds:p.duration,duration:p.duration,ease:"none",onUpdate:()=>draw(clock.seconds)});
  draw(0);
  window.__timelines ??= {};
  window.__timelines["main"] = tl;
  window.jbSeek=t=>{tl.time(Math.min(p.duration,Math.max(0,t)),false);draw(clock.seconds)};
}
initialise().catch(error=>{document.body.dataset.error=String(error);console.error(error)});
