import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
const root=path.resolve('public'),exe=await chromium.executablePath();
for(const [width,language,theme] of [[1440,'en','light'],[1024,'de','ocean'],[390,'en','light'],[320,'de','midnight']]){
const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args});
try{
const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(({language,theme})=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA',language,motion:'reduced',sound:false}));localStorage.setItem('kiez-lang',language);localStorage.setItem('kiez-theme',theme);localStorage.setItem('qc:last-major-update','99')},{language,theme});
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({json:{rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404,body:''})});
await page.goto('https://quizhex.vercel.app/');await page.locator('.q57-play .q573-streak').waitFor();
assert.ok(await page.locator('.q57-play').evaluate(n=>{const a=n.querySelector('.q55-launch'),b=n.querySelector('.q47-modes'),c=n.querySelector('.q47-together');return a.nextElementSibling===b&&b.nextElementSibling===c}));
const cards=await page.locator('.q47-modes .q47-section-grid > :is(.q55-classic,.q32-conquest-launch,.qh36a-launch,.q38-launch)').evaluateAll(es=>es.map(e=>{const i=e.querySelector('.q55-mode-icon')?.getBoundingClientRect(),h=e.querySelector('h2,h3').getBoundingClientRect(),b=e.querySelector('button').getBoundingClientRect();return {iconAbove:!!i&&i.bottom<=h.top+2,buttonBelow:b.top>=h.bottom,display:getComputedStyle(e).display}}));
assert.equal(cards.length,4);for(const c of cards)assert.ok(c.iconAbove&&c.buttonBelow&&c.display==='flex',JSON.stringify(c));
if(width>=1200){const hs=await page.locator('.q55-launch .qc-home-grid>.panel').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().height));assert.ok(Math.abs(hs[0]-hs[1])<3,JSON.stringify(hs))}
assert.equal(await page.locator('.q57-multiplayer>.q47-live').count(),1);await page.locator('.q57-multiplayer>.q47-live>summary').click();assert.ok(await page.locator('.q57-multiplayer>.q47-live').evaluate(e=>e.open));await page.locator('.q57-multiplayer>.q47-live>summary').click();
assert.equal(await page.locator('.q20-mode-card.daily .q573-streak').count(),1);assert.equal(await page.locator('#foot .q573-build').textContent(),'V57.3');
for(const id of ['join','create','q51VotingRoom'])assert.equal(await page.locator('#'+id).count(),1);
await page.locator('.q30-footer-link').click();await page.locator('#q30Update[open]').waitFor();assert.ok(await page.locator('#q30Update .q30-feature').count()>=14);await page.locator('#q30Update .q30-close').click();
assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));console.log(width+'px '+language+' '+theme+': section order, card icon alignment, room panel geometry, public room browser, streak and release announcement passed');
}finally{await browser.close()}
}
