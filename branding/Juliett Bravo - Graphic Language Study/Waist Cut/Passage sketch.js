const pad = document.querySelector('#routepad');
const thread = document.querySelector('#thread');
const bend = document.querySelector('#bend');
const handles = [...pad.querySelectorAll('.handle')];
const modes = {horizontal:[[62,131],[578,131]], vertical:[[320,33],[320,228]], diagonal:[[81,213],[563,48]]};
let points, mode, moving = null;
function pathBetween([ax,ay],[bx,by],amount,where=.52){
  const dx=bx-ax, dy=by-ay;
  const cx=ax+where*dx-amount*dy, cy=ay+where*dy+amount*dx;
  const along=(from,to,f)=>from+(to-from)*f;
  // Replace the vertex of a two-leg route with one soft quadratic join.
  const join=(x,y)=>x.toFixed(2)+' '+y.toFixed(2);
  return 'M'+join(ax,ay)+' L'+join(along(ax,cx,.68),along(ay,cy,.68))+' Q'+join(cx,cy)+' '+join(along(cx,bx,.32),along(cy,by,.32))+' L'+join(bx,by);
}
function render(){
  thread.setAttribute('d',pathBetween(...points,Number(bend.value)/100));
  handles.forEach((h,i)=>h.setAttribute('transform','translate('+points[i].join(' ')+')'));
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
}
function preset(name){mode=name;points=modes[name].map(p=>p.slice());render();}
function move(i,x,y){
  const next=[Math.min(606,Math.max(34,x)),Math.min(231,Math.max(34,y))];
  const other=points[1-i];
  if(Math.hypot(next[0]-other[0],next[1]-other[1])<64)return;
  points[i]=next;mode=null;render();
}
handles.forEach((h,i)=>{
  h.onpointerdown=e=>{moving=i;h.setPointerCapture(e.pointerId)};
  h.onpointermove=e=>{if(moving!==i)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(pad.getScreenCTM().inverse());move(i,p.x,p.y)};
  h.onlostpointercapture=()=>moving=null;
  h.onkeydown=e=>{const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!dir)return;e.preventDefault();move(i,points[i][0]+dir[0]*5,points[i][1]+dir[1]*5)};
});
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>preset(b.dataset.mode));
bend.oninput=render;preset('diagonal');
const ink='#192C2D',paper='#F8F4EA',teal='#14575A',brass='#E2D4A7',glass='#96C9BA';
const text=(x,y,s,size=15,face='Inter',c=ink)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-family="'+face+'" font-weight="'+(face==='Bravo'?700:500)+'" font-size="'+size+'">'+s+'</text>';
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
const line=(a,b,amp,col,width)=>'<path d="'+pathBetween(a,b,amp)+'" fill="none" stroke="'+col+'" stroke-width="'+width+'" stroke-linecap="round"/>';
const dot=(x,y,c)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+c+'"/>';
const photo=(x,y,w,h)=>'<image href="../Coastal study.jpg" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid slice"/>';
const cases=[
 ['Passage log','Across the page, the line links two moments on the same watch.',rect(0,0,420,270,paper)+text(20,36,'PASSAGE LOG   /   03',13)+text(20,89,'The morning watch',34,'Juliett')+line([26,166],[390,166],-.065,teal,4)+dot(26,166,ink)+dot(390,166,ink)+text(20,209,'05:40 UTC',17)+text(305,209,'08:10 UTC',17)+text(20,234,'Cast off',14)+text(305,234,'Land in sight',14)],
 ['Film chapter','Down the frame, the line takes the eye from the opening time to the chapter title.',photo(178,0,242,270)+rect(0,0,199,270,teal)+text(22,35,'05:40 UTC',14,'Inter',glass)+line([32,53],[32,152],.1,glass,5)+text(21,195,'FIRST',40,'Bravo',paper)+text(21,239,'LIGHT',40,'Bravo',paper)],
 ['Passage map','Across open water, the two dots have a literal meaning. This sketch links the last fix to landfall.',rect(0,0,420,270,glass)+'<path d="M305 0h115v270H370l-27-44 7-48-28-36 18-31-48-50Z" fill="'+brass+'"/>'+text(18,34,'WEST TO HORTA',22,'Bravo')+line([46,219],[310,117],-.075,teal,4)+dot(46,219,ink)+dot(310,117,ink)+text(27,249,'Last fix',15)+text(319,114,'Horta',17)+text(244,248,'PASSAGE SKETCH',12)]
];
document.querySelector('#examples').innerHTML=cases.map(([name,note,art])=>'<figure><svg role="img" aria-label="'+name+'" viewBox="0 0 420 270">'+art+'</svg><figcaption><strong>'+name+'</strong>'+note+'</figcaption></figure>').join('');
document.querySelector('#save').onclick=()=>{
  const xml='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 260"><title>Juliett Bravo passage</title><path d="'+thread.getAttribute('d')+'" fill="none" stroke="'+teal+'" stroke-width="5" stroke-linecap="round"/></svg>';
  const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}));
  const a=document.createElement('a');a.href=url;a.download='Juliett Bravo passage.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
};
