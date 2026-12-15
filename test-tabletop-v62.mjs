import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
const root=path.resolve('public'),exe=await chromium.executablePath();
for(const [width,language,theme] of (process.env.QUIZHEX_SMOKE==='1'?[[1440,'en','sunset'],[390,'de','sunset'],[320,'de','midnight']]:[[1440,'en','sunset'],[1024,'de','ocean'],[390,'de','sunset'],[320,'de','midnight'],[1440,'en','light'],[390,'en','dark']])){
const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args});
try{
const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(({language,theme})=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA',language,motion:'reduced',sound:false}));localStorage.setItem('kiez-lang',language);localStorage.setItem('kiez-theme',theme);localStorage.setItem('qc:last-major-update','99')},{language,theme});
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({json:{rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404,body:''})});
await page.goto('https://quizhex.vercel.app/v62.html');
await page.locator('#q60-view .hero').waitFor();
assert.ok(await page.locator('.q61-tabletop').isVisible(),'modern tabletop exists on V62');
await page.waitForFunction(()=>document.querySelector('.q61-board-art')?.naturalWidth>0);
assert.equal(await page.locator('.q61-featured .q61-illustration').count(),4);
assert.ok(await page.locator('.q61-daily-map button').isVisible());
const art=await page.locator('.q61-board-art').evaluate(el=>{const r=el.getBoundingClientRect();return {width:r.width,height:r.height}});assert.ok(art.width>100&&art.height>100);

// Verify six distinct, multicolour variants and live custom recolouring.
await page.waitForFunction(()=>document.querySelector('.q61-board-art')?.dataset.q62Palette===document.documentElement.dataset.theme);
if(width===1440&&language==='en'&&theme==='sunset'){
 const original=await page.locator('.q61-board-art').evaluate(e=>{window.__q62Board=e;return e.src});
 const variants=[];
 for(const id of ['light','dark','ocean','lavender','midnight','sunset']){
  await page.evaluate(id=>document.documentElement.dataset.theme=id,id);
  await page.waitForFunction(id=>{const b=document.querySelector('.q61-board-art');return b?.dataset.q62Palette===id&&b.complete&&b.naturalWidth>0},id);
  const check=await page.locator('.q61-board-art').evaluate(b=>({src:b.src.slice(0,3000),filter:getComputedStyle(b).filter,same:b===window.__q62Board}));
  assert.equal(check.filter,'none');assert.ok(check.same);variants.push(check.src);
 }
 assert.equal(new Set(variants).size,6,'all six themes have unique rendered artwork');
 await page.evaluate(()=>{document.documentElement.dataset.theme='custom';let c=document.getElementById('customThemeStyle');if(!c){c=document.createElement('style');c.id='customThemeStyle';document.head.append(c)}c.textContent=':root[data-theme=custom]{--green:#38cde0}'});
 await page.waitForFunction(()=>document.querySelector('.q61-board-art').dataset.q62Palette?.includes('#38cde0'));
 const first=await page.locator('.q61-board-art').getAttribute('src');
 await page.evaluate(()=>document.getElementById('customThemeStyle').textContent=':root[data-theme=custom]{--green:#bd39df}');
 await page.waitForFunction(()=>document.querySelector('.q61-board-art').dataset.q62Palette?.includes('#bd39df'));
 assert.notEqual(first,await page.locator('.q61-board-art').getAttribute('src'));
 await page.evaluate(()=>{document.documentElement.dataset.theme='sunset';document.getElementById('customThemeStyle')?.remove()});
 await page.waitForFunction(()=>document.querySelector('.q61-board-art').dataset.q62Palette==='sunset');
 assert.equal(await page.locator('.q61-board-art').getAttribute('src'),original);
}
const layout=await page.evaluate(()=>{const h=document.querySelector('.q61-join-panel').getBoundingClientRect(),b=document.querySelector('.q61-board-art').getBoundingClientRect(),d=document.querySelector('.q61-daily-map').getBoundingClientRect();return {panelBoard:!(h.left<b.right-1&&h.right>b.left+1&&h.top<b.bottom-1&&h.bottom>b.top+1),boardDaily:!(b.left<d.right-1&&b.right>d.left+1&&b.top<d.bottom-1&&b.bottom>d.top+1)}});
assert.ok(layout.panelBoard&&layout.boardDaily,'home board and interactive panels must not obscure one another');
const artGeometry=await page.evaluate(()=>[...document.querySelectorAll('.q61-art > .q61-illustration,.q61-art > .q61-map-preview')].map(n=>{const a=n.parentElement.getBoundingClientRect(),b=n.getBoundingClientRect();return b.top>=a.top-1&&b.left>=a.left-1&&b.bottom<=a.bottom+1&&b.right<=a.right+1&&b.width>0&&b.height>0}));assert.ok(artGeometry.length>=5&&artGeometry.every(Boolean),'illustrations and map thumbnails must fit within their art viewport');

const nav=k=>page.locator('#q60-nav [data-route='+k+']');
const overflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));
assert.equal(await page.locator('#q60-nav button').count(),5);await page.locator('#q60 .q624-skip').focus();await page.keyboard.press('Enter');assert.ok(await page.locator('#q60-view h1').evaluate(h=>document.activeElement===h));await overflow();const header=await page.locator('#q60>.head').evaluate(h=>{const a=h.getBoundingClientRect(),controls=[...h.querySelectorAll('.account>button:not(.q602-party-chip)')].map(b=>b.getBoundingClientRect());return {count:controls.length,inside:controls.every(b=>b.left>=a.left-1&&b.right<=a.right+1&&b.height>=43),overlap:controls.some((x,i)=>controls.slice(i+1).some(y=>x.left<y.right-1&&x.right>y.left+1&&x.top<y.bottom-1&&x.bottom>y.top+1))}});assert.equal(header.count,3);assert.ok(header.inside&&!header.overlap,'account controls must stay in the header without overlap');
await page.evaluate(()=>{window.__originalGamesNav=document.querySelector('#q60-nav [data-route=games]')});

await page.locator('#q60-view .hero button').filter({hasText:/Create room|Raum erstellen/}).click();await page.locator('#q60-room[open]').waitFor();assert.equal(await page.locator('#q60-room input[name=kind]:checked').inputValue(),'vote');await page.locator('#q60-room input[value=classic]').check();assert.ok(await page.locator('#q60-room details').isVisible());await page.keyboard.press('Escape');assert.ok(await page.locator('#q60-view .hero button').filter({hasText:/Create room|Raum erstellen/}).evaluate(b=>document.activeElement===b));
await nav('games').click();assert.equal(await page.locator('#q60-view [data-mode]').count(),17);
assert.ok(await page.evaluate(()=>document.activeElement===document.querySelector('#q60-view h1')),'route changes focus the page heading');
assert.ok(await page.evaluate(()=>window.__originalGamesNav===document.querySelector('#q60-nav [data-route=games]')),'navigation controls must not be recreated');

const cardGeometry=await page.locator('#q60-view [data-mode=duel]').evaluate(card=>{
  const primary=card.querySelector('.actions button:first-child').getBoundingClientRect(),star=card.querySelector('.favorite').getBoundingClientRect(),outer=card.getBoundingClientRect(),style=getComputedStyle(card);
  return {starWidth:star.width,sameRow:Math.abs(primary.top-star.top)<=2,noOverlap:primary.right<=star.left+1,inside:primary.left>=outer.left&&star.right<=outer.right,padding:parseFloat(style.paddingLeft)};
});
assert.ok(cardGeometry.starWidth>=43&&cardGeometry.starWidth<=45,'favourite must remain a compact 44px control');
assert.ok(cardGeometry.sameRow&&cardGeometry.noOverlap&&cardGeometry.inside,'game actions must fit side by side');
assert.ok(cardGeometry.padding>=(width<=680?16:18),'card spacing must not regress');
await page.locator('#q60-view [data-mode=duel] button[aria-pressed]').click();await page.locator('#q60-view [data-filter=favorites]').click();assert.equal(await page.locator('#q60-view [data-mode]').count(),1);assert.ok(await page.evaluate(()=>document.activeElement===document.querySelector('#q60-view [data-filter=favorites]')),'filter keyboard focus is preserved');await overflow();
await nav('library').click();await page.locator('#q60-library-grid [data-pack]').first().waitFor();assert.equal(await page.locator('#q60-library-grid [data-pack]').count(),12);await page.locator('.q612-pagination button').click();assert.equal(await page.locator('#q60-library-grid [data-pack]').count(),24);await page.locator('.q612-filter select').first().selectOption('transport');assert.equal(await page.locator('#q60-library-grid [data-pack]').count(),6);await page.locator('.q612-filter select').first().selectOption('all');await page.locator('#q60-view input[type=search]').fill('zzzzzzzzzzzz');assert.equal(await page.locator('#q60-library-grid [data-pack]').count(),0);await page.locator('#q60-view input[type=search]').fill('');await overflow();
if(width<=520){const cols=await page.locator('#q60-library-grid').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length);assert.equal(cols,1,'narrow library should use full-width readable cards')}

await nav('social').click();assert.equal(await page.locator('#q60-view article').count(),5);await overflow();
await nav('profile').click();await page.locator('#q60-view .player').waitFor();await overflow();
assert.equal(await page.locator('#q60-view .player .metric[data-metric=rank]').count(),1);assert.ok(await page.locator('#q60-view .player').evaluate(p=>{const a=p.getBoundingClientRect();return [...p.querySelectorAll('.metric,.actions button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=a.left-1&&r.right<=a.right+1})}),'profile metric and button containment');
await page.evaluate(()=>{window.__stablePlayer=document.querySelector('#q60-view .player');window.__stableProfileButton=window.__stablePlayer.querySelector('.actions button');window.__stableProfileButton.focus();window.dispatchEvent(new CustomEvent('quizhex:wallet',{detail:{profile:null,progress:{coins:50}}}));window.dispatchEvent(new CustomEvent('quizhex:career',{detail:{profile:null,career:{rank:{level:2}}}}))});await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));assert.ok(await page.evaluate(()=>window.__stablePlayer===document.querySelector('#q60-view .player')&&document.activeElement===window.__stableProfileButton),'wallet and career events must preserve the profile DOM and keyboard focus');
const optionsButton=page.locator('#q60 .q609-options');await optionsButton.click();
await page.locator('#q601 .ws-theme-grid').waitFor();
assert.ok(await page.locator('#q601 .ws-theme-grid button').count()>=6);
assert.ok(await page.locator('#q601').evaluate(e=>!e.closest('dialog')),'options is a full-page workspace');
await page.locator('#q601 .ws-head button').click();
await page.locator('#q601').waitFor({state:'hidden'});
await overflow();
await page.evaluate(()=>{location.hash='settings'});await page.locator('#q601 .ws-theme-grid').waitFor();assert.equal(await page.evaluate(()=>location.hash),'#profile');assert.equal(await page.locator('#landing').isVisible(),false);const languageSelect=page.locator('#q601 select[aria-label="'+(language==='de'?'Sprache':'Language')+'"]');await languageSelect.selectOption(language==='de'?'en':'de');const other=language==='de'?'en':'de';await page.waitForFunction(l=>document.documentElement.lang===l,other);assert.equal(await page.locator('#q601 .ws-head h1').textContent(),other==='de'?'Einstellungen':'Settings');await page.locator('#q601 select[aria-label="'+(other==='de'?'Sprache':'Language')+'"]').selectOption(language);await page.locator('#q601 .ws-head button').click();await page.locator('#q601').waitFor({state:'hidden'});await page.evaluate(()=>{location.hash='profile-details'});await page.locator('#q601 .q620-local-stats').waitFor();assert.equal(await page.evaluate(()=>location.hash),'#profile');await page.locator('#q601 .ws-head button').click();await page.locator('#q601').waitFor({state:'hidden'});

await nav('home').click();await page.locator('#q60-view .hero').waitFor();
await page.goBack();await page.locator('#q60-view .player').waitFor();
assert.equal(await nav('profile').getAttribute('aria-current'),'page');
await page.goForward();await page.locator('#q60-view .hero').waitFor();
assert.equal(await nav('home').getAttribute('aria-current'),'page');
assert.deepEqual(errors,[]);console.log(width+'px '+language+' '+theme+': V62 tabletop artwork, shell routes, room options, favourites and library passed');
}finally{await browser.close()}
}

{
const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args}),width=390,errors=[];try{
 // A new visitor must never see the normal rewards shortcut during onboarding.
 const fresh=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});fresh.on('pageerror',e=>errors.push(e.message));await fresh.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({json:{rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404,body:''})});await fresh.goto('https://quizhex.vercel.app/v62.html');
 await fresh.locator('#profileDialog[open] [data-q610-lang=de]').waitFor();
 assert.equal(await fresh.locator('#profileDialog .q39-profile-link:visible').count(),0);
 await fresh.locator('#profileDialog [data-q610-lang=de]').click();
 await fresh.locator('#q610-guest').waitFor();
 assert.equal(await fresh.locator('#profileDialog .q39-profile-link:visible').count(),0);
 await fresh.locator('#q610-guest').click();await fresh.locator('#profileName').fill('QA Guest');
 assert.equal(await fresh.locator('#profileDialog .q39-profile-link:visible').count(),0);
 assert.ok(await fresh.locator('#profileDialog .q610-step').isVisible());
 await fresh.locator('#profileForm button[type=submit]').click();await fresh.locator('#profileDialog').waitFor({state:'hidden'});
 assert.ok(await fresh.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));assert.deepEqual(errors,[]);console.log('390px V62 fresh guest: all onboarding stages and reward shortcut isolation passed');
}finally{await browser.close()}
}
