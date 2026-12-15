// Coordinates below use a 1000-unit canvas width. A single scale produces both proofs and native rasters.
const themes={
 Petrol:['#14575A','#F8F4EA','#96C9BA','#E2D4A7'],Chalk:['#F8F4EA','#192C2D','#14575A','#E2D4A7'],
 Carbon:['#192C2D','#F8F4EA','#FF4291','#96C9BA'],Brass:['#E2D4A7','#192C2D','#14575A','#F8F4EA'],
 'Sea glass':['#96C9BA','#192C2D','#14575A','#E2D4A7'],Monochrome:['#000000','#ffffff','#ffffff','#000000']
};
const loadedFonts=Promise.all(media.fonts.map(async ([family,weight,url])=>{
 const face=new FontFace(family,'url('+url+')',{weight:String(weight)});await face.load();document.fonts.add(face);
}));
const imageCache=new Map();
function loadImage(src){
 if(!imageCache.has(src)){
   const image=new Image();image.src=src;
   imageCache.set(src,image.decode().then(()=>image).catch(e=>{imageCache.delete(src);throw e}));
 }
 return imageCache.get(src);
}
function vector(src,colour){
 const xml=src.replace(/#000(?:000)?\b|currentColor/g,colour);
 return loadImage('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml));
}
function safeArea(d){
 if(d.kind==='Banner' && d.platform==='YouTube')return [.199,.3535,.602,.293];
 if(d.kind==='Banner' && d.platform==='Facebook')return [.25,.20,.48,.56];
 if(d.kind==='Banner')return [.25,.16,.5,.65];
 if(d.kind==='Vertical')return d.platform==='TikTok'?[.085,.16,.70,.50]:d.platform==='YouTube'?[.08,.16,.72,.53]:[.08,.16,.77,.49];
 if(d.kind==='Profile')return [.16,.16,.68,.68];
 if(d.kind==='Highlight')return [.22,.34,.56,.32];
 return [.06,.06,.88,.84];
}
async function render(d,width=d.w){
 await loadedFonts;
 const [bg,fg,accent,alt]=themes[d.theme], image=await loadImage(d.upload||media.photos[d.photo]),second=await loadImage(d.upload2||media.photos[d.second]);
 const [mark,word,ic]=await Promise.all([vector(media.vectors.Mark,fg),vector(media.vectors.Wordmark,fg),vector(media.icons[d.icon]||media.icons.passage,fg)]);
 const c=document.createElement('canvas');c.width=width;c.height=Math.round(width*d.h/d.w);
 const ctx=c.getContext('2d');ctx.scale(width/1000,width/1000);
 const H=1000*d.h/d.w, tall=H>1400, wide=H<700, ink='#192C2D',paper='#F8F4EA',v=d.kind==='Vertical',ex=d.expression==='Expressive';
 function rect(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
 function pic(x,y,w,h,other=false){
  const im=other?second:image,z=other?d.zoom2:d.zoom,px=other?d.x2:d.x,py=other?d.y2:d.y;
  const k=Math.max(w/im.width,h/im.height)*z,sw=w/k,sh=h/k;
  ctx.drawImage(im,(im.width-sw)*px,(im.height-sh)*py,sw,sh,x,y,w,h);
 }
 function draw(img,x,y,w,h){ctx.drawImage(img,x,y,w,h)}
 function rule(x,y,x2,y2,col,w=3){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()}
 function line(x,y,x2,y2,col,w=4){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(x2-x)*.43,y+(y2-y)*.35);ctx.quadraticCurveTo(x+(x2-x)*.5,y+(y2-y)*.39,x+(x2-x)*.6,y+(y2-y)*.53);ctx.lineTo(x2,y2);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();
 }
 function dot(x,y,r,col){ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=col;ctx.fill()}
 function text(value,x,y,w,h,size,face='Inter',col=fg,align=d.align){
  if(!value || w<=0||h<=0)return;
  const weight=face==='Bravo'?700:500;let s=size*d.scale,lines=[];
  for(let attempt=0;attempt<85;attempt++){
   ctx.font=weight+' '+s+'px '+face;lines=[];
   for(const para of String(value).split('\n')){
    let row='';for(const token of para.split(/\s+/)){
     const trial=row?row+' '+token:token;
     if(row && ctx.measureText(trial).width>w){lines.push(row);row=token}else row=trial;
    }lines.push(row)
   }
   if(lines.length*s*1.14<=h && lines.every(l=>ctx.measureText(l).width<=w))break;
   s*=.94;
  }
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=col;
  const tx=align==='center'?x+w/2:align==='right'?x+w:x;
  lines.forEach((l,i)=>ctx.fillText(l,tx,y+s*.90+i*s*1.14));ctx.restore();
 }
 function title(x,y,w,h,sz,face='Bravo'){text(face==='Bravo'?d.title.toUpperCase():d.title,x,y,w,h,sz,face)}
 function body(x,y,w,h,sz=27){text(d.body,x,y,w,h,sz)}
 function monogram(x,y,w){draw(mark,x,y,w,w)}
 function lockup(x,y,w){draw(word,x,y,w,w*143.2276/880.2914)}
 function symbol(x,y,w){draw(ic,x,y,w,w)}
 function panel(x,y,w,h,col){ctx.save();ctx.translate(x,y);ctx.scale(h/310,h/310);const end=w*310/h;ctx.translate(end-100,0);ctx.fillStyle=col;ctx.fill(new Path2D('M-2000 -8H81L48 89C41 109 43 121 52 138C59 151 59 161 54 175L4 320H-2000Z'));ctx.fillStyle=accent;ctx.fill(new Path2D('M81 -8H100L67 89C61 107 63 118 71 132C79 146 79 158 72 178L24 320H4L54 175C59 161 59 151 52 138C43 121 41 109 48 89Z'));ctx.restore()}
 function index(){if(d.folio)text(d.folio,65,42,840,48,22,'Inter',fg,'left')}
 function columns(parts){return d.body.split('|').map(s=>s.trim())[parts]||''}
 const safe=safeArea(d), y0=v?H*safe[1]:H*.08, usable=v?H*safe[3]:H*.83;
 if(d.layout!=='watermark' && !d.transparent)rect(0,0,1000,H,bg);
 switch(d.layout){
 case 'avatar':monogram(58+10*(d.profileShift||0),58,884);break;
 case 'watermark':monogram(0,0,1000);break;
 case 'highlight':symbol(250,H/2-250,500);break;
 case 'brand':case 'passage-banner':case 'photo-banner':{
  const isYT=d.platform==='YouTube',isFB=d.platform==='Facebook';
  const cx=isFB?447:500, ww=isYT?416:isFB?345:335;
  if(d.layout==='photo-banner'){pic(0,0,1000,H);rect(cx-ww*.62,H*.5-ww*.145,ww*1.24,ww*.29,bg)}
  if(d.layout==='passage-banner'){
   line(-25,H*.77,1000,H*.24,accent,Math.max(3,H*.015));rect(cx-ww*.65,H/2-ww*.15,ww*1.3,ww*.30,bg)
  }
  lockup(cx-ww/2,H*.50-ww*.0813,ww);break}
 case 'closing':lockup(175,H*.49-53,650);break;
 case 'silent':
  pic(0,0,1000,H);
  if(ex){rect(0,H*.74,1000,H*.26,bg);title(58,H*.78,860,H*.18,73)}
  break;
 case 'edge':{
  pic(0,0,1000,H);
  if(wide){rect(0,H*.62,840,H*.38,bg);title(30,H*.65,765,H*.29,87)}
  else if(v){rect(0,H*.40,805,H*.25,bg);title(80,H*.423,675,H*.145,91);body(80,H*.575,655,H*.058,29)}
  else if(ex){panel(0,0,760,H,bg);title(60,H*.28,475,H*.36,86);body(60,H*.65,405,H*.18)}
  else{rect(0,H*.66,1000,H*.34,bg);title(53,H*.685,890,H*.19,82,'Juliett');body(55,H*.89,860,H*.07)}
  break}
 case 'technical':{
  if(wide){pic(440,0,560,H);panel(0,0,580,H,bg);symbol(38,35,56);body(112,45,348,50,28);title(38,H*.28,408,H*.62,88)}
  else{pic(0,0,1000,H*.53);rect(0,H*.53,1000,H*.47,bg);symbol(62,H*.565,68);title(60,H*.65,850,H*.16,81,ex?'Bravo':'Juliett');body(62,H*.835,820,H*.12,34)}
  break}
 case 'challenge':pic(0,0,587,H);rect(578,0,12,H,accent);title(620,H*.26,335,H*.54,97);break;
 case 'editorial':{
  const cut=wide?.68:ex?.48:.65;pic(0,0,1000,H*cut);title(53,H*(cut+.022),865,H*(1-cut)*.60,wide?83:80,ex?'Bravo':'Juliett');body(56,H*(cut+(1-cut)*.69),860,H*(1-cut)*.24,wide?20:31);break}
 case 'compare':{
  const bottom=wide?.73:.67;pic(0,0,495,H*bottom);pic(505,0,495,H*bottom,true);
  for(const [x,k] of [[0,0],[505,1]]){rect(x+18,H*bottom-52,180,40,bg);text(columns(k),x+24,H*bottom-49,167,34,22,'Inter',fg,'center')}
  title(48,H*(bottom+.02),850,H*(1-bottom)*.82,80,ex?'Bravo':'Juliett');break}
 case 'locator':case 'stats':{
  if(!d.transparent)pic(0,0,1000,H);const yy=v?H*.39:H*.62,hh=v?H*.245:H*.32;
  if(ex && !v)rect(0,0,1000,H,bg);
  rect(0,yy,v?795:915,hh,bg);symbol(68,yy+hh*.16,65);
  const metric=d.layout==='stats';text(metric?columns(0):d.title,165,yy+hh*.12,v?595:685,hh*.42,86,metric?'Bravo':'Juliett');
  text(metric?[columns(1),d.title].filter(Boolean).join(' · '):d.body,165,yy+hh*.57,v?580:665,hh*.31,29);
  break}
 case 'route':case 'timeline':case 'flow':{
  if(!ex)pic(0,0,1000,H*.30);else{symbol(65,H*.12,100);rule(65,H*.26,920,H*.26,accent)}
  title(60,H*.36,865,H*.16,77,'Juliett');
  const yy=H*.68,parts=d.body.split('|').map(v=>v.trim()).filter(Boolean),count=Math.min(parts.length,4);
  if(d.layout==='route'){line(95,yy+45,870,yy-52,accent,9);dot(95,yy+45,16,fg);dot(870,yy-52,16,fg);text(parts[0],55,yy+80,370,115,36);text(parts[1],590,yy-175,320,102,36,'Inter',fg,'right')}
  else for(let j=0;j<count;j++){const w=875/count,x=55+j*w;rule(x,yy,x+w-22,yy,accent,6);if(d.layout==='flow' && j<count-1){rule(x+w-45,yy-15,x+w-21,yy,accent,5);rule(x+w-21,yy,x+w-45,yy+15,accent,5)}dot(x+9,yy,9,fg);text(String(j+1).padStart(2,'0'),x,yy-62,w-20,45,26);text(parts[j],x,yy+35,w-26,H*.16,46, d.layout==='flow'?'Bravo':'Juliett')}
  break}
 case 'chapter':case 'statement':case 'quote':case 'text':{
  const quote=d.layout==='quote', pure=d.layout==='text', y=v?y0:60;
  if(!v && !ex && !pure)pic(0,H*.68,1000,H*.32);
  if(v && !ex){pic(0,0,1000,H);rect(0,H*.23,820,H*.40,bg)}
  const x=v?84:64, yy=v?H*.30:Math.max(y,H*.13);
  if(quote)symbol(x,yy,59);else rule(x,yy+15,x+130,yy+15,accent,8);
  title(x,yy+86,v?665:850,v?H*.16:H*.27,quote?88:100,quote||pure?'Juliett':'Bravo');
  body(x,yy+90+(v?H*.17:H*.28),v?660:830,v?H*.07:H*.15,pure?46:32);break}
 case 'subtitle':if(!d.transparent)pic(0,0,1000,H);rect(65,H*.52,713,H*.12,bg);text(d.title,90,H*.54,663,H*.088,52,'Inter',fg,'center');break;
 case 'frame':if(d.transparent){rect(0,0,1000,H,bg);ctx.clearRect(70,H*.19,720,H*.33)}else pic(70,H*.19,720,H*.33);title(80,H*.54,680,H*.07,65,'Juliett');body(80,H*.61,680,H*.04,28);break;
 default:throw Error('Unknown layout '+d.layout)
 }
 index();if(d.mark && !['avatar','closing','watermark','brand','passage-banner','photo-banner'].includes(d.layout)){const y=v?H*.18:30;rect(47,y,84,84,bg);monogram(45,y-2,88)}
 return c;
}
function blobOf(canvas,type,quality){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Image export failed')),type,quality))}
function capBytes(d){
 if(d.kind==='Watermark')return 999999;
 if(d.platform==='Facebook' && d.kind==='Banner')return 100000;
 if(d.platform==='LinkedIn')return 3000000;
 if(d.platform==='YouTube')return d.kind==='Banner'?6000000:d.kind==='Thumbnail'?2000000:15000000;
 return 8000000;
}
async function encode(canvas,d,ext){
 const jpg=ext==='jpg',limit=capBytes(d);let out=await blobOf(canvas,jpg?'image/jpeg':'image/png',.91);
 if(jpg){for(let q=.82;out.size>limit && q>=.24;q-=.08)out=await blobOf(canvas,'image/jpeg',q)}
 if(out.size>limit)throw Error('This image exceeds the upload budget. Try JPEG or a simpler image.');
 return out;
}
