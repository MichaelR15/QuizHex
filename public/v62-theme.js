/* V62: material-aware recolouring. Preserve source alpha and shading; tint
   terracotta, terrain, gold and stone separately instead of hue-rotating art. */
(()=>{'use strict';
const root=document.documentElement,body=document.body;if(!body.classList.contains('q62'))return;
const palettes={"sunset":{"bg":"#fbf2e8","panel":"#fffdf8","ink":"#392a25","muted":"#796256","line":"#ead8c8","accent":"#aa4935","soft":"#faeadc","button":"#ffffff","control":"#f6e7da","stage":["#84392b","#ad503a","#d77c56"],"edge":"#78362c","halo":"#f4c496","spark":"#ffd67e","material":[15,26,43],"sat":[0.7,0.78,0.85],"stone":36,"map":["#ba5941","#efad74","#f1d9a4"]},"light":{"bg":"#f1f5f4","panel":"#ffffff","ink":"#233740","muted":"#51676d","line":"#d8e3e0","accent":"#246f87","soft":"#e6f0ef","button":"#ffffff","control":"#e5eeed","stage":["#286178","#327d90","#67abb5"],"edge":"#255970","halo":"#c6ded9","spark":"#f4d18b","material":[197,148,42],"sat":[0.51,0.33,0.74],"stone":39,"map":["#44889d","#91b9a7","#e4c480"]},"dark":{"bg":"#12191b","panel":"#20292b","ink":"#f2f7f5","muted":"#b1c4bd","line":"#344442","accent":"#80d9b2","soft":"#2a3936","button":"#16362a","control":"#293b36","stage":["#1c4d3f","#26664f","#43876d"],"edge":"#285440","halo":"#35634d","spark":"#e7c18a","material":[155,186,42],"sat":[0.49,0.25,0.72],"stone":38,"map":["#6ab292","#8baca5","#e3c08a"]},"ocean":{"bg":"#111d2b","panel":"#1c2c3c","ink":"#eff7fd","muted":"#afc2d1","line":"#344a5b","accent":"#82d9ed","soft":"#273d4e","button":"#102d3e","control":"#263d50","stage":["#174a65","#25667f","#4e97ab"],"edge":"#244f65","halo":"#29576e","spark":"#efd196","material":[210,171,40],"sat":[0.65,0.43,0.73],"stone":38,"map":["#548db8","#80c6c4","#e9cb92"]},"lavender":{"bg":"#f8f3f8","panel":"#fffaff","ink":"#382e4b","muted":"#716580","line":"#e8ddeb","accent":"#8d4ba4","soft":"#f1e6f2","button":"#ffffff","control":"#efe5f2","stage":["#854b98","#a160b0","#c393ca"],"edge":"#774287","halo":"#e9d1eb","spark":"#f4d48c","material":[287,210,40],"sat":[0.47,0.42,0.71],"stone":38,"map":["#bb86c3","#87b8d8","#edcd90"]},"midnight":{"bg":"#161629","panel":"#24263a","ink":"#f6f4ff","muted":"#b9bcd4","line":"#393d56","accent":"#c6b2fc","soft":"#30334b","button":"#2b2148","control":"#31334d","stage":["#403472","#5a4998","#8774c8"],"edge":"#494279","halo":"#4a4374","spark":"#eac786","material":[266,219,40],"sat":[0.57,0.58,0.74],"stone":38,"map":["#977ccb","#719ddb","#e6c886"]}};
for(const [id,p] of Object.entries(palettes)){const t=themes.find(x=>x.id===id);if(t)for(const k of ['bg','panel','ink','muted','line','accent','soft','button','control'])t[k]=p[k]}
if(typeof refreshTheme==='function')refreshTheme();
const cache=new Map(),originals=new Map(),tables=new Map(),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const probe=document.createElement('canvas').getContext('2d');
function rgbToHsl(r,g,b){r/=255;g/=255;b/=255;const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo,l=(hi+lo)/2;let h=0;if(d)h=60*(hi===r?((g-b)/d)%6:hi===g?(b-r)/d+2:(r-g)/d+4);return [(h+360)%360,d?d/(1-Math.abs(2*l-1)):0,l]}
function hslToRgb(h,s,l){h=((h%360)+360)%360;s=clamp(s);l=clamp(l);const a=s*Math.min(l,1-l);const f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))};return [f(0),f(8),f(4)]}
const hex=rgb=>'#'+rgb.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
function colour(v){probe.fillStyle='#777777';probe.fillStyle=v;const m=probe.fillStyle.match(/^#([a-f0-9]{6})$/i);return m?[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)):[119,119,119]}
function current(){const id=root.dataset.theme||'sunset';if(palettes[id])return {key:id,p:palettes[id]};const v=getComputedStyle(root),accent=v.getPropertyValue('--green').trim(),bg=v.getPropertyValue('--paper').trim(),[h,s]=rgbToHsl(...colour(accent));const primary=s<.09?205:h,secondary=(primary+48)%360;return {key:'custom:'+accent+':'+bg,p:{material:[primary,secondary,42],sat:[clamp(s,.30,.74),.36,.67],stone:38,accent:hex(colour(accent)),stage:[hex(hslToRgb(primary,.45,.28)),hex(hslToRgb(primary,.55,.43)),hex(hslToRgb(primary,.60,.65))]}}}
function lookup(key,p){if(tables.has(key))return tables.get(key);const table=new Uint8ClampedArray(32768*3);
 for(let i=0;i<32768;i++){const r=((i>>10)&31)*255/31,g=((i>>5)&31)*255/31,b=(i&31)*255/31,[h,s,l]=rgbToHsl(r,g,b);
  const warm=h>315?h-360:h;
  const neutral=smooth((l-.73)/.24)*.83+smooth((.33-l)/.27)*.5;
  const mix1=smooth((warm-11)/17),mix2=smooth((warm-26)/15);
  const material=(index)=>hslToRgb(p.material[index],clamp(p.sat[index]*(.55+s*.60)*(1-neutral),.03,.85),clamp(l+(.59-l)*.035));
  const a=material(0),m=material(1),c=material(2),stone=hslToRgb(p.stone,.16+Math.min(s,.35)*.2,l);
  const neutralAmount=clamp(Math.max(neutral,smooth((.25-s)/.25)*.85));
  for(let j=0;j<3;j++)table[i*3+j]=Math.round(lerp(lerp(lerp(a[j],m[j],mix1),c[j],mix2),stone[j],neutralAmount));
 }
 tables.set(key,table);if(tables.size>12)tables.delete(tables.keys().next().value);return table;
}
function original(kind){if(originals.has(kind))return originals.get(kind);const task=new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{try{const scale=Math.min(1,(kind==='tabletop'?1440:640)/Math.max(im.naturalWidth,im.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(im.naturalWidth*scale));canvas.height=Math.max(1,Math.round(im.naturalHeight*scale));const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,canvas.width,canvas.height);const data=ctx.getImageData(0,0,canvas.width,canvas.height);
 // Crop transparent padding from individual illustrations, not the board.
 let left=canvas.width,top=canvas.height,right=-1,bottom=-1;
 if(kind!=='tabletop')for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(data.data[(y*canvas.width+x)*4+3]>48){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}
 if(right>=left){const pad=Math.max(5,Math.round(Math.max(right-left,bottom-top)*.045));left=Math.max(0,left-pad);top=Math.max(0,top-pad);right=Math.min(canvas.width-1,right+pad);bottom=Math.min(canvas.height-1,bottom+pad);resolve(ctx.getImageData(left,top,right-left+1,bottom-top+1))}
 else resolve(data);
 }catch(e){reject(e)}};im.onerror=reject;im.src='/art/v61/'+kind+'.webp'});originals.set(kind,task);return task}
function variant(kind,key,p){const id=key+'|'+kind;if(cache.has(id))return cache.get(id);const task=original(kind).then(data=>{const canvas=document.createElement('canvas');canvas.width=data.width;canvas.height=data.height;const ctx=canvas.getContext('2d'),copy=ctx.createImageData(data.width,data.height);copy.data.set(data.data);if(key!=='sunset'){const lut=lookup(key,p),d=copy.data;for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const idx=(((d[i]>>3)<<10)|((d[i+1]>>3)<<5)|(d[i+2]>>3))*3;d[i]=lut[idx];d[i+1]=lut[idx+1];d[i+2]=lut[idx+2]}}
 ctx.putImageData(copy,0,0);return canvas.toDataURL('image/webp',.91);
 }).catch(()=>'/art/v61/'+kind+'.webp');cache.set(id,task);if(cache.size>66)cache.delete(cache.keys().next().value);return task}
function logo(p){const [a,b,c]=p.stage;const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 3 58 18v28L32 61 6 46V18Z" fill="'+a+'"/><path d="M32 1 58 16v27L32 58 6 43V16Z" fill="'+b+'"/><path d="M32 1 58 16 32 22 6 16Z" fill="'+c+'"/><path d="M39.5 41 32 45 17 36.5V23.5L32 15 47 23.5v13" fill="none" stroke="#fff" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round"/><path d="m35 33 14 14" stroke="#ffda76" stroke-width="6" stroke-linecap="round"/></svg>';return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")'}
let lastKey='',queued=false,watch=null;const busy=new WeakMap();
const styleObserver=new MutationObserver(schedule);
function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;update()})}
function update(){const custom=document.getElementById('customThemeStyle');if(custom!==watch){styleObserver.disconnect();watch=custom;if(watch)styleObserver.observe(watch,{childList:true,characterData:true,subtree:true})}
 const {key,p}=current();
 if(lastKey!==key){lastKey=key;body.style.setProperty('--q62-logo',logo(p));for(const kind of ['creator','social','trophy'])variant(kind,key,p).then(src=>{if(current().key===key)body.style.setProperty('--q62-'+kind+'-art','url("'+src+'")')})}
 for(const im of document.querySelectorAll('img[data-q62-art]')){if(im.dataset.q62Palette===key||busy.get(im)===key)continue;busy.set(im,key);variant(im.dataset.q62Art,key,p).then(src=>{if(im.isConnected&&current().key===key){im.src=src;im.dataset.q62Palette=key}if(busy.get(im)===key)busy.delete(im)})}
}
new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-theme']});new MutationObserver(schedule).observe(document.head,{childList:true});new MutationObserver(schedule).observe(body,{childList:true,subtree:true});schedule();
})();