function mountSocialEditor(host,initialId,base="") {
 const get=id=>host.querySelector("#"+id);
function list(id,values,selected){
 const select=get(id);select.replaceChildren(...values.map(v=>Array.isArray(v)?new Option(v[1],v[0]):new Option(v,v)));
 if(selected!==undefined)select.value=selected;
}
const unique=arr=>[...new Set(arr)], platforms=unique(catalog.map(d=>d.platform));
function status(msg){get('status').textContent=msg}
let state,revision=0,uploadRevision=0;
function switches(){
 const d=state,identity=['Profile','Watermark','Highlight','Banner'].includes(d.kind)||d.layout==='closing';
 get("shiftField").hidden=get("roundProof").hidden=d.kind!=="Profile";
 if(d.kind==="Profile")get("shiftValue").textContent=d.profileShift ? "5% right for circular crops" : "Centred for square crops";
 const noText=identity||d.layout==='silent'&&d.expression==='Restrained';
 get('textFields').hidden=noText;
 get('body').parentElement.hidden=['challenge','silent','subtitle'].includes(d.layout)||d.layout==='edge'&&d.kind==='Thumbnail';
 get('styleFields').hidden=identity;get('scaleLabel').hidden=noText;
 const expressionMatters=['silent','editorial','compare','locator','stats','flow','route','timeline','chapter','statement','quote','text'].includes(d.layout)||d.kind!=='Thumbnail'&&!['Vertical'].includes(d.kind)&&['edge','technical'].includes(d.layout);
 get('expression').parentElement.hidden=!expressionMatters;
 get('align').parentElement.hidden=noText;
 get('iconField').hidden=!(['highlight','technical','stats','locator','quote'].includes(d.layout)||d.expression==='Expressive'&&['route','timeline','flow'].includes(d.layout));
 get('markField').hidden=identity;
 get('photos').hidden=(d.expression==='Expressive'&&!['Vertical'].includes(d.kind)&&['flow','route','timeline','stats','locator','chapter','quote','statement'].includes(d.layout))||d.layout==='text'||['avatar','watermark','highlight','closing','brand','passage-banner','subtitle-only'].includes(d.layout);
 get('secondPanel').hidden=d.layout!=='compare';get('alphaField').hidden=!(d.kind==='Vertical'&&['locator','stats','subtitle','frame'].includes(d.layout));
 if(d.transparent)get('photos').hidden=true;
 get('surface').classList.toggle('alpha',!!d.transparent||d.kind==='Watermark');
 get('jpg').disabled=d.kind==='Watermark'||!!d.transparent;
}
function guides(){
 const d=state,mode=get('guide').value,box=get('guideBox'),surface=get('surface'),view=get('view').value;
 const available=Math.max(160,host.querySelector('.viewport').clientWidth-24);
 surface.style.width=(view==='actual'?d.w:view==='small'?160:Math.min(available,Math.max(220,540*d.w/d.h)))+'px';
 box.hidden=mode==='off';let a=safeArea(d),caption='Guides stay out of the export.';
 box.style.borderRadius='0';
 if(mode!=='safe'&&mode!=='off'){
  const mobile=mode==='mobile';
  if(d.kind==='Profile'||d.kind==='Highlight'){
   const k=d.kind==='Highlight'?d.w/d.h:1;a=[0,(1-k)/2,1,k];box.style.borderRadius=d.platform==='LinkedIn'?'0':'50%';caption='Profile or highlight crop simulation.';
  }else if(d.kind==='Banner'){
   if(d.platform==='YouTube')a=mobile?[.199,.3535,.602,.293]:[0,.3535,1,.293];
   else if(d.platform==='Facebook'){const w=Math.min(1,(mobile?2.4:16/9)*d.h/d.w);a=[0,0,w,1]}
   else a=mobile?[.13,.06,.74,.88]:[0,0,1,1];
   caption='Device crop simulation. Actual display varies with viewport and profile overlap.';
  }else if(d.kind==='Vertical'){const ht=Math.min(1,d.w/(mobile?.75:1)*1/d.h);a=[0,(1-ht)/2,1,ht];caption='Centred profile-grid / discovery crop simulation.'}
  else if(d.kind==='Post'||d.kind==='Module'||d.kind==='Sequence'){a=mobile?[.031,0,.938,1]:[0,0,1,1]}
  else a=[0,0,1,1];
 }
 if(mode!=='off'){const [x,y,w,h]=a;Object.assign(box.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'})}
 get('sizeNote').textContent=d.platform+' · '+d.w+' × '+d.h+' px · '+caption;
}
async function refresh(){
 const id=++revision, d={...state};switches();guides();
 try{
  const canvas=await render(d,get('view').value==='actual'?d.w:Math.min(1000,d.w));
  if(d.kind==='Profile'){
   const centred=await render({...d,profileShift:0},256), current=await render(d,256);
   if(id===revision){get('centreProof').replaceChildren(centred);get('shiftProof').replaceChildren(current)}
  }
  if(id===revision){get('picture').replaceChildren(canvas);guides()}
 }catch(e){if(id===revision)status(e.message)}
}
function load(d){
 uploadRevision++;state={...d};
 list('platform',platforms,d.platform);
 const items=catalog.filter(i=>i.platform===d.platform);
 list('kind',unique(items.map(i=>i.kind)),d.kind);
 list('template',items.filter(i=>i.kind===d.kind).map(i=>[i.id,i.name]),d.id);
 for(const name of ['title','body','theme','align','expression','scale','icon','photo','second','x','y','zoom','x2','y2','zoom2'])get(name).value=d[name];
 get('mark').checked=d.mark;get('transparent').checked=!!d.transparent;get('upload').value='';get('upload2').value='';
 const stem=d.platform+'/'+d.kind+'/'+d.id+'-v1';
 const original=catalog.find(item=>item.id===d.id);
 const ext=original.transparent||['Watermark','Profile','Highlight'].includes(d.kind)||['brand','passage-banner','closing'].includes(d.layout)?'png':'jpg';
 const links=[['Original raster','Exports/'+stem+'.'+ext],['Editable preset','Templates/'+stem+'.json']];
 if(['Profile','Banner','Watermark','Highlight'].includes(d.kind))links.push(['Vector master','Templates/'+stem+'.svg']);
 get('originalFiles').replaceChildren(...links.map(([text,url])=>{const a=document.createElement('a');a.href=base+url;a.download='';a.textContent=text;return a}));
 status('');refresh();
}
get('platform').onchange=()=>load(catalog.find(d=>d.platform===get('platform').value));
get('kind').onchange=()=>load(catalog.find(d=>d.platform===get('platform').value&&d.kind===get('kind').value));
get('template').onchange=()=>load(catalog.find(d=>d.id===get('template').value));
list('theme',Object.keys(themes));list('icon',Object.keys(media.icons));for(const id of ['photo','second'])list(id,Object.keys(media.photos));
for(const key of ['title','body','theme','align','expression','scale','icon','photo','second','x','y','zoom','x2','y2','zoom2','mark','transparent']){
 const input=get(key);
 input.addEventListener('input',()=>{
  if(key==='photo'||key==='second')delete state[key==='photo'?'upload':'upload2'];
  state[key]=input.type==='range'?Number(input.value):input.type==='checkbox'?input.checked:input.value;
  refresh();
 });
}
get('view').onchange=refresh;get('guide').onchange=guides;window.addEventListener('resize',guides);
for(const key of ['upload','upload2'])get(key).onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 const stamp=uploadRevision;
 try{
  const url=await new Promise((res,rej)=>{const reader=new FileReader();reader.onerror=()=>rej(Error('File could not be read'));reader.onload=()=>res(reader.result);reader.readAsDataURL(file)});
  if(!/^data:image\/(jpeg|png|webp|gif|avif);base64,/i.test(url))throw Error('Use a JPEG, PNG, WebP, GIF or AVIF photograph.');
  await loadImage(url);if(stamp!==uploadRevision)return;state[key]=url;await refresh();status('Loaded '+file.name+' locally.');
 }catch(e){status(e.message)}
};
function saveBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)}
for(const ext of ['png','jpg'])get(ext).onclick=async()=>{
 const snapshot={...state};status('Rendering full resolution…');
 try{const blob=await encode(await render(snapshot),snapshot,ext);saveBlob(blob,snapshot.id+'-v1.'+ext);status('Exported '+snapshot.w+' × '+snapshot.h+' px · '+Math.ceil(blob.size/1024)+' KB.')}catch(e){status(e.message)}
};
get('save').onclick=()=>saveBlob(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),state.id+'-v1.json');
get('reset').onclick=()=>load(catalog.find(x=>x.id===state.id));
get('import').onchange=async e=>{
 try{
  const f=e.target.files[0];if(!f)return;
  const data=JSON.parse(await f.text()),base=catalog.find(x=>x.id===data.id);
  if(initialId && data.id!==initialId)throw Error('Choose an editable file for this template.');
  if(!base||data.version!==1)throw Error('Choose a Juliett Bravo v1 template JSON.');
  const next={...base};
  for(const [key,allowed] of Object.entries({theme:Object.keys(themes),photo:Object.keys(media.photos),second:Object.keys(media.photos),icon:Object.keys(media.icons),align:['left','center','right'],expression:['Restrained','Expressive']}))if(allowed.includes(data[key]))next[key]=data[key];
  for(const [key,min,max] of [['x',0,1],['y',0,1],['x2',0,1],['y2',0,1],['zoom',1,3],['zoom2',1,3],['scale',.76,1.2]])if(Number.isFinite(data[key]))next[key]=Math.max(min,Math.min(max,data[key]));
  for(const k of ['title','body'])if(typeof data[k]==='string')next[k]=data[k].slice(0,k==='title'?180:360);

  next.mark=data.mark===true;next.transparent=base.kind==='Vertical'&&['locator','stats','subtitle','frame'].includes(base.layout)&&data.transparent===true;
  for(const k of ['upload','upload2'])if(typeof data[k]==='string'&&/^data:image\/(jpeg|png|webp|gif|avif);base64,/i.test(data[k])){await loadImage(data[k]);next[k]=data[k]}
  load(next);status('Opened editable template.');
 }catch(err){status(err.message)}finally{e.target.value=''}
};

 if(initialId){
   const preset=catalog.find(d=>d.id===initialId);
   if(!preset)throw Error("Unknown social template");
   load(preset);
 }
 return {load,dispose(){revision++;uploadRevision++;window.removeEventListener("resize",guides)}};
}
