const get=id=>document.getElementById(id);
function list(id,values,selected){
 const select=get(id);select.replaceChildren(...values.map(v=>Array.isArray(v)?new Option(v[1],v[0]):new Option(v,v)));
 if(selected!==undefined)select.value=selected;
}
const unique=arr=>[...new Set(arr)], platforms=unique(catalog.map(d=>d.platform));
function imagePath(d){return 'Previews/'+d.platform+'/'+d.kind+'/'+d.id+'-v1.jpg'}
function status(msg){get('status').textContent=msg}
get('signature').innerHTML=media.vectors.Wordmark.replace(/<\?xml[^>]*>/,'');
document.querySelector('.heroimage').style.backgroundImage='url('+media.photos.coast+')';
const {load}=mountSocialEditor(document);
function jump(d){load(d);document.querySelector('#editor').scrollIntoView({block:'start'});}
function tile(d,label){
 const b=document.createElement('button');b.className='tile'+(d.kind==='Highlight'?' highlightTile':'');b.type='button';
 const im=new Image();im.loading='lazy';im.src=imagePath(d);im.alt=d.name+' preview';
 const name=document.createElement('span');name.textContent=label||d.name;b.append(im,name);b.onclick=()=>jump(d);return b;
}
const thumbs=catalog.filter(d=>d.kind==='Thumbnail');
get('films').replaceChildren(...thumbs.map(d=>tile(d,d.title)));
get('smallThumbs').onchange=e=>get('films').classList.toggle('mini',e.target.checked);
const sequences=catalog.filter(d=>d.sequence);
list('series',unique(sequences.map(d=>d.sequence)));
function showSequence(){get('sequenceGrid').replaceChildren(...sequences.filter(d=>d.sequence===get('series').value).map(d=>tile(d,d.folio+' · '+d.title)))}
get('series').onchange=showSequence;showSequence();
list('shelf',unique(catalog.map(d=>d.kind)),'Highlight');
function shelf(){get('shelfGrid').replaceChildren(...catalog.filter(d=>d.kind===get('shelf').value).map(d=>tile(d,d.platform+' · '+d.name)))}
get('shelf').onchange=shelf;shelf();
list('channel',platforms);let bannerIndex=0;
function channels(){
 const plat=get('channel').value,banners=catalog.filter(d=>d.platform===plat&&d.kind==='Banner'),avatar=catalog.find(d=>d.platform===plat&&d.kind==='Profile'),banner=banners[bannerIndex];
 get('channelControls').replaceChildren();
 if(banners.length){const row=document.createElement('div');row.className='toggles';banners.forEach((d,i)=>{const b=document.createElement('button');b.textContent=d.name;b.setAttribute('aria-pressed',String(i===bannerIndex));b.onclick=()=>{bannerIndex=i;channels()};row.append(b)});get('channelControls').append(row)}
 const frames=document.createElement('div');frames.className='channelFrames';
 for(const mobile of [false,true]){
  const f=document.createElement('div');f.className='platformPage '+(mobile?'mobileframe':'');
  const ratio=plat==='YouTube'?(mobile?1544/423:2560/423):plat==='Facebook'?(mobile?2.4:16/9):mobile?4.8:1512/256;
  const cards=plat==='Instagram'?catalog.filter(d=>d.kind==='Post'&&d.expression==='Restrained').slice(0,3):plat==='TikTok'?catalog.filter(d=>d.platform===plat&&d.kind==='Vertical').slice(0,3):thumbs.slice(0,3);
  f.innerHTML='<div class="appbar"><span>'+plat+'</span><span>'+(mobile?'Mobile':'Desktop')+'</span></div>'+(banner?'<div class="banner '+(plat==='Facebook'?'fb':'')+'" style="aspect-ratio:'+ratio+'"><img src="'+imagePath(banner)+'" alt="'+banner.name+' cover"></div>':'')+'<div class="profileRow"><img src="'+imagePath(avatar)+'" alt="JB"><div><b>Juliett Bravo</b><small>'+(plat==='LinkedIn'?'Company Page':'Channel preview')+'</small></div></div><div class="feedRow">'+cards.map(d=>'<img src="'+imagePath(d)+'" style="aspect-ratio:'+(plat==='TikTok'?'9/16':plat==='Instagram'?'3/4':'16/9')+'" alt="'+d.name+'">').join('')+'</div>';if(plat==='Instagram'){
   const highlights=document.createElement('div');highlights.className='highlights';
   for(const d of catalog.filter(x=>x.kind==='Highlight'&&x.theme==='Petrol').slice(0,mobile?4:6)){
    const b=tile(d,d.name.split(' — ')[0]);highlights.append(b)
   }
   f.querySelector('.feedRow').before(highlights)
  }
  frames.append(f)
 }
 get('channelProofs').replaceChildren(frames);
 get('channelNote').textContent=banner?'Device crops are review simulations. The full upload artwork is available in the Banner collection.':'Identity is carried by the profile image and content grid. No separate channel cover is proposed for this surface.';
}
get('channel').onchange=()=>{bannerIndex=0;channels()};channels();
function openRoundProfiles(){jump(catalog.find(d=>d.platform==='Instagram'&&d.kind==='Profile'))}
get('roundLink').onclick=e=>{e.preventDefault();openRoundProfiles()};
if(location.hash==='#round-profiles')openRoundProfiles();else load(thumbs[0]);
