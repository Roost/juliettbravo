const dialog=document.querySelector('dialog');
const zoom=document.querySelector('#zoom');
document.querySelectorAll('.proof button').forEach(button=>{
  button.addEventListener('click',()=>{
    const preview=button.querySelector('svg').cloneNode(true);
    for(const shape of preview.querySelectorAll('[id]')){
      const old=shape.id;
      shape.id='zoom-'+old;
      for(const node of preview.querySelectorAll('[fill], [clip-path]')){
        for(const key of ['fill','clip-path']){
          if(node.getAttribute(key)==='url(#'+old+')') node.setAttribute(key,'url(#'+shape.id+')');
        }
      }
    }
    zoom.replaceChildren(preview);
    dialog.setAttribute('aria-label',button.getAttribute('aria-label').replace('Enlarge ',''));
    dialog.showModal();
  });
});
document.querySelector('#close').onclick=()=>dialog.close();
document.querySelector('#hide').onchange=e=>document.body.classList.toggle('hide',e.target.checked);
