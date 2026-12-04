const el=id=>document.getElementById(id);
const {names,families,subjects,rules}=study;
el('sprite').innerHTML='<defs>'+study.sprite+'</defs>';
const sizes=[16,24,32,48,64];
const groups=[['All subjects',0,24],['Navigation',0,4],['Marine engineering',4,10],['Weather',10,14],['Adventure and lifestyle',14,20],['Information and interface',20,24]];
const colours=[['Petrol on Chalk','#14575a','#f8f4ea'],['Black on white','#000','#fff'],['White on black','#fff','#000'],['Sea glass on Carbon','#96c9ba','#192c2d'],['Currant Pink on Carbon','#ff4291','#192c2d'],['Pale brass on Petrol','#e2d4a7','#14575a']];
const apps=['Website navigation','Mobile interface','Video technical overlay','Passage map','Weather information','Engineering diagram','Documentary graphic','Social carousel','Onboard equipment label','Merchandise patch'];
function options(id,items){items.forEach(([val,label])=>el(id).add(new Option(label,val)))}
options('group',groups.map((g,i)=>[i,g[0]]));options('size',sizes.map(n=>[n,n+' px']));el('size').value=32;
options('colour',colours.map((c,i)=>[i,c[0]]));options('subject',subjects);el('subject').value='propeller';options('expressive',[['coffee','Coffee'],['camera','Photography'],['propeller','Propeller']]);options('application',apps.map((a,i)=>[i,a]));
function glyph(k,s,size,cl=''){const dim=size?' style="width:'+size+'px;height:'+size+'px"':'';return '<svg class="glyph '+cl+'" aria-hidden="true"'+dim+'><use href="#'+k+'-'+s+'"/></svg>'}
const local=(k,s)=>'Artwork/'+k+'/'+s+'.svg';
el('keyart').innerHTML=families.map(k=>glyph(k,'propeller')).join('');
function matrix(){
 const [,lo,hi]=groups[+el('group').value], [,fg,bg]=colours[+el('colour').value];
 document.documentElement.style.setProperty('--fg',fg);document.documentElement.style.setProperty('--bg',bg);
 el('matrix').innerHTML='<thead><tr><th>Subject</th>'+names.map(n=>'<th>'+n+'</th>').join('')+'</tr></thead><tbody>'+subjects.slice(lo,hi).map(([s,label])=>'<tr><th scope="row">'+label+'</th>'+families.map((k,i)=>'<td><a href="'+local(k,s)+'" aria-label="'+names[i]+' '+label+' SVG">'+glyph(k,s,el('size').value)+'</a></td>').join('')+'</tr>').join('')+'</tbody>';
}
function bench(){
 const s=el('subject').value,e=el('expressive').value;
 el('families').innerHTML=families.map((k,i)=>{
 const [idea,stroke,cap,radius,gap,min,weight,strong,limit,motion]=rules[i];
 const spec=[['Grid','32 × 32 viewBox, 2-unit construction grid. Allow 1-unit optical adjustments.'],['Stroke',stroke==='0'?'Filled editable paths with open counters.':stroke+' units. '+cap+'.'],['Corners',radius+' units on constructed corners.'],['Openings','Target '+gap+' units for adjacent elements; increase counters before adding detail.'],['Alignment','Centre visual mass near (16, 16). Let round forms overshoot flat edges by up to 1 unit.'],['Weight',weight],['Size','Proposed minimum '+min+' px. At 16 px use a visible label for complex equipment.'],['Detail','Keep one identifying feature at interface sizes. Add context beyond the basic footprint at 48 px and above.'],['Strength',strong],['Limit',limit],['Motion',motion]];
 return '<article class="card"><h3>'+names[i]+'</h3><p>'+idea+'</p><div class="gridtest"><div class="gridbox">'+glyph(k,s)+'</div><div class="ladder">'+sizes.map(n=>'<span>'+glyph(k,s,n)+n+'</span>').join('')+'</div></div><p class="hint">Actual pixels beside an enlarged construction grid.</p><div class="pair"><a href="'+local(k,e)+'">'+glyph(k,e,24)+'<small>Functional</small></a><a href="'+local(k,e+'-expressive')+'">'+glyph(k,e+'-expressive',64)+'<small>Expressive</small></a></div><details><summary>Construction and evaluation</summary><dl>'+spec.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl></details></article>'}).join('');
}
let localMovie=null;
function scene(k,j){
 const g=(s,sz)=>glyph(k,s,sz), item=(s,label)=>'<span class="unit">'+g(s)+label+'</span>', header='<span class="tag">JULIETT BRAVO   /   FIELD JOURNAL</span>';
 switch(j){
 case 0:return '<div class="scene light">'+header+'<h4>Ashore for the day</h4><nav class="items">'+item('passage','Passages')+item('camera','Films')+item('learn','Field notes')+'</nav></div>';
 case 1:return '<div class="scene"><div class="screen"><span class="tag">PORT GUIDE</span><h4>Horta</h4><div class="items">'+item('location','Map')+item('coffee','Stops')+item('hiking','Trails')+'</div></div></div>';
 case 2:return '<div class="scene photo"><video muted playsinline loop preload="auto" poster="../Juliett Bravo - Graphic Language Study/Coastal study.jpg" src="'+(localMovie||'Coastal motion test.webm')+'"></video><div class="plate"><span class="tag">ENGINE WATCH</span>'+item('engine','1,460 rpm')+item('temperature','78 °C')+item('fuel','18.6 L/h')+'</div></div>';
 case 3:return '<div class="scene map"><span class="tag">PASSAGE SKETCH</span><svg class="route" viewBox="0 0 360 95" role="img" aria-label="Illustrative route from a fix to an anchorage"><path d="M266 0h94v95h-60l-15-20 7-20-20-20Z" fill="#e2d4a7"/><path d="M43 73l101-28q12-4 26-5l96-14" stroke="#14575a" fill="none" stroke-width="3"/><use href="#'+k+'-location" x="30" y="48" width="27" height="27"/><use href="#'+k+'-anchor" x="255" y="9" width="31" height="31"/></svg><div class="items">Last fix → Horta anchorage</div></div>';
 case 4:return '<div class="scene light"><span class="tag">MORNING FORECAST</span><h4>Horta, Faial</h4><div class="items">'+item('sun','Clear')+item('wind','12 kn')+item('swell','1.2 m')+'</div></div>';
 case 5:return '<div class="scene"><span class="tag">DRIVE SYSTEM   /   SIMPLIFIED</span><h4>Power to the water</h4><div class="steps"><span class="step">'+g('engine')+'Engine</span><span>→ Shaft →</span><span class="step">'+g('propeller')+'Propeller</span></div></div>';
 case 6:return '<div class="scene photo"><div class="plate"><span class="tag">JULIETT BRAVO FILMS</span><h4>The Refit Story</h4><div class="items">'+item('time','18 min')+item('tools','Workshop')+'</div></div></div>';
 case 7:return '<div class="scene"><span class="tag">THREE STOPS ASHORE</span>'+[['location','Landfall'],['hiking','Walk inland'],['coffee','Coffee stop']].map(([s,t],n)=>'<div class="slide"><small>0'+(n+1)+'</small>'+g(s)+'<b>'+t+'</b></div>').join('')+'</div>';
 case 8:return '<div class="scene light"><div class="sign">'+g('watermaker',60)+'<div><span class="tag">ENGINE ROOM    /    FW-02</span><h4>Watermaker</h4><small>Fresh water system</small></div></div></div>';
 default:return '<div class="scene light"><div class="patch">'+g('propeller-expressive',75)+'<small>PASSAGE CREW</small></div></div>';
 }}
function applications(){const j=+el('application').value;el('applications').innerHTML=families.map((k,i)=>'<article class="mock"><h3>'+names[i]+'</h3>'+scene(k,j)+'</article>').join('');document.querySelectorAll('.videoctrl,#videoNote').forEach(c=>c.hidden=j!==2);el('play').textContent='Play motion test'}
el('play').onclick=async()=>{const vs=[...document.querySelectorAll('video')];if(vs.every(v=>v.paused)){try{await Promise.all(vs.map(v=>v.play()));el('play').textContent='Pause motion test'}catch{vs.forEach(v=>v.pause());el('videoNote').textContent='The browser could not play this file. Choose a browser-compatible video.'}}else{vs.forEach(v=>v.pause());el('play').textContent='Play motion test'}};
el('file').onchange=()=>{if(!el('file').files.length)return;if(localMovie)URL.revokeObjectURL(localMovie);localMovie=URL.createObjectURL(el('file').files[0]);applications();el('videoNote').textContent='Overlay on '+el('file').files[0].name+' · Local preview'};
el('inventory').innerHTML='<thead><tr>'+['Category','Subject','Meaning','Primary placement','Development','Status'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+study.register.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody>';
for(const id of ['group','size','colour'])el(id).onchange=matrix;
for(const id of ['subject','expressive'])el(id).onchange=bench;
el('application').onchange=applications;
matrix();bench();applications();
