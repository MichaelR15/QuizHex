/* V61 art palette for user-defined themes. Presets use CSS variables. */
(()=>{'use strict';
 const root=document.documentElement,body=document.body;
 if(!body.classList.contains('q61'))return;
 const styleKeys=['--q61-art-hue','--q61-art-sat','--q61-art-light'];
 let watched=null;
 const styleObserver=new MutationObserver(update);
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 function update(){
  const custom=document.getElementById('customThemeStyle');
  if(custom!==watched){styleObserver.disconnect();watched=custom;if(custom)styleObserver.observe(custom,{characterData:true,childList:true,subtree:true})}
  if(root.dataset.theme!=='custom'){for(const k of styleKeys)body.style.removeProperty(k);return}
  if(!ctx)return;
  ctx.fillStyle='#777777';ctx.fillStyle=getComputedStyle(root).getPropertyValue('--green').trim();
  const hex=ctx.fillStyle;
  if(!/^#[0-9a-f]{6}$/i.test(hex))return;
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
  let hue=15;if(delta){hue=60*(max===r?((g-b)/delta)%6:max===g?(b-r)/delta+2:(r-g)/delta+4);if(hue<0)hue+=360}
  const light=(max+min)/2,saturation=delta===0?0:delta/(1-Math.abs(2*light-1));
  body.style.setProperty('--q61-art-hue',(hue-15).toFixed(1)+'deg');
  body.style.setProperty('--q61-art-sat',Math.min(1.1,saturation*1.35).toFixed(2));
  body.style.setProperty('--q61-art-light',getComputedStyle(root).colorScheme.includes('dark')?'.92':'1');
 }
 new MutationObserver(update).observe(root,{attributes:true,attributeFilter:['data-theme']});
 new MutationObserver(update).observe(document.head,{childList:true});
 update();
})();
