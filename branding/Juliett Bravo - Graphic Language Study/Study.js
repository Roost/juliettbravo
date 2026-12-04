const names = ['Open Fold', 'Margin Notes', 'Crosscut', 'Selvedge'];
const get = id => document.getElementById(id);
const source = i => get('direction' + i).content;
const buttons = [];
// SVG paint servers and clipping paths resolve IDs throughout the document.
function scopedPreview(node, prefix) {
  for (const shape of node.querySelectorAll('[id]')) {
    const id = shape.id;
    shape.id = prefix + id;
    for (const element of node.querySelectorAll('[fill], [clip-path]')) {
      for (const attr of ['fill', 'clip-path']) {
        if (element.getAttribute(attr) === 'url(#' + id + ')') {
          element.setAttribute(attr, 'url(#' + shape.id + ')');
        }
      }
    }
  }
  return node;
}
function proof(i,j) {
  return scopedPreview(source(i).querySelectorAll('.enlarge')[j].cloneNode(true), 'compare-');
}
function compare() {
  get('comparison').replaceChildren();
  names.forEach((name,i) => {
    const card = document.createElement('article');
    card.className = 'routecard';
    card.innerHTML = '<div class="line"><h3></h3><button class="jump">Inspect direction</button></div><p></p>';
    card.querySelector('h3').textContent = name;
    card.querySelector('p').textContent = source(i).querySelector('h3').textContent;
    card.querySelector('.jump').onclick = () => { inspect(i); get('inspect').scrollIntoView(); };
    card.prepend(proof(i, get('app').value));
    get('comparison').append(card);
  });
}
function inspect(i) {
  get('detail').replaceChildren(source(i).cloneNode(true));
  buttons.forEach((b,n) => b.setAttribute('aria-pressed', String(n === i)));
}
names.forEach((name,i) => {
  const b=document.createElement('button');
  b.textContent=name; b.onclick=()=>inspect(i); buttons.push(b);
  document.querySelector('.tabs').append(b);
});
const dialog=document.querySelector('dialog');
document.addEventListener('click',event=>{
  const tile=event.target.closest('.enlarge');
  if(!tile)return;
  get('zoom').replaceChildren(scopedPreview(tile.querySelector('svg').cloneNode(true), 'zoom-'));
  dialog.setAttribute('aria-label',names[tile.dataset.i]+' · '+get('app').options[tile.dataset.j].text);
  dialog.showModal();
});
get('close').onclick=()=>dialog.close();
get('app').onchange=compare;
get('hide').onchange=()=>document.body.classList.toggle('no-logo',get('hide').checked);
const fields=['Layout','Graphic devices','Pattern','Icons'];
for(const field of fields){
  const label=document.createElement('label'), select=document.createElement('select');
  label.append(field,select);
  for(const name of ['Undecided',...names])select.add(new Option(name,name));
  get('mix').append(label);
}
function decision(){
  get('note').value=Array.from(get('mix').querySelectorAll('select'),(s,i)=>fields[i]+' — '+s.value).join('\n');
}
get('mix').onchange=decision;
compare(); inspect(0); decision();
