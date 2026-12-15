import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
const root=path.resolve('public'),exe=await chromium.executablePath();
for(const [width,lang,theme] of [[1440,'en','light'],[1024,'de','ocean'],[390,'en','light'],[320,'de','midnight']]){
 const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args});
 try{
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({lang,theme})=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA',language:lang,motion:'reduced',sound:false}));localStorage.setItem('kiez-lang',lang);localStorage.setItem('kiez-theme',theme);localStorage.setItem('qc:last-major-update','99')},{lang,theme});
 await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({json:{rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404,body:''})});
 await page.goto('https://quizhex.vercel.app/');await page.locator('.q55-classic').waitFor();await page.locator('.q55-launch .qc-home-grid>.panel').first().waitFor();
 const metrics=await page.locator('.q47-modes .q47-section-grid>:is(.q32-conquest-launch,.qh36a-launch,.q38-launch,.q55-classic)').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),b=e.querySelector('button').getBoundingClientRect();return {w:r.width,h:r.height,pad:parseFloat(s.paddingLeft),inside:b.left>=r.left+8&&b.right<=r.right-8&&b.bottom<=r.bottom-8}}));
 assert.equal(metrics.length,4);for(const m of metrics)assert.ok(m.pad>=(width>760?23:15)&&m.inside,JSON.stringify(m));if(width>=1200){assert.ok(Math.max(...metrics.map(m=>m.w))-Math.min(...metrics.map(m=>m.w))<3);assert.ok(Math.max(...metrics.map(m=>m.h))-Math.min(...metrics.map(m=>m.h))<3)}
 await page.locator('.q55-classic button').click();assert.equal(await page.locator('#roomPassword').evaluate(n=>n.closest('details').open),true);
 await page.locator('[data-qc-tab=discover]').click();await page.locator('.qc-pack').first().waitFor();assert.ok(await page.locator('.qc-pack-body').first().evaluate(n=>parseFloat(getComputedStyle(n).paddingLeft)>=16));
 await page.locator('[data-qc-tab=profile]').click();await page.locator('.q20-profile-hero').waitFor();
 await page.evaluate(()=>QuizHexProgress.open());await page.locator('#q54Page #q39Progress[open]').waitFor();await page.keyboard.press('Escape');
 await page.locator('.q30-footer-link').click();await page.locator('#q30Update[open]').waitFor();assert.ok(await page.locator('#q30Update .q30-feature').count()>=14);await page.locator('#q30Update .q30-close').click();
 assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));console.log(width+'px '+lang+' '+theme+': card spacing, containment, four modes, library, profile and announcement passed');
 }finally{await browser.close()}
}
