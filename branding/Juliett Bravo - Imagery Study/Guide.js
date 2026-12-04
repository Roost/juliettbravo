const get=id=>document.getElementById(id);
function bindChoice(control,container){
 const choices=Array.from(get(container).children);
 function update(){choices.forEach((choice,i)=>choice.hidden=i!==Number(get(control).value));}
 get(control).addEventListener('change',update);update();
}
bindChoice('cat','cats');
bindChoice('env','grades');
get('overlaytoggle').onchange=e=>document.querySelector('.overlaylabel').hidden=!e.target.checked;
document.querySelectorAll('[name="width"]').forEach(r=>r.onchange=()=>document.querySelector('.covers').classList.toggle('small',r.value==='small'));
function crop(){
 const [w,h]=get('ratio').value.split(':').map(Number);
 const box=get('cropbox');
 box.style.aspectRatio=w+'/'+h;
 box.style.width='min(100%,'+Math.min(380,380*w/h)+'px)';
 box.querySelector('img').style.objectPosition=get('focus').value+'% 50%';
}
get('ratio').onchange=crop;get('focus').oninput=crop;crop();
