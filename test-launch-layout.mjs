import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
const root=path.resolve('public'),selector='#landing .qc-home-pane:not([hidden]) :is(.qh36-launch,.qh36a-launch,.q38-launch)';
const executablePath=await chromium.executablePath();
 for(const [width,lang,theme] of [[1440,'en','light'],[1024,'en','light'],[768,'de','light'],[390,'en','light'],[320,'de','midnight'],[390,'de','ocean']]){
  const browser=await pw.launch({executablePath,headless:true,args:chromium.args});
  try{
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
   await page.addInitScript(({lang,theme})=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA',language:lang,motion:'reduced',sound:false}));localStorage.setItem('kiez-lang',lang);localStorage.setItem('kiez-theme',theme);localStorage.setItem('qc:last-major-update','99')},{lang,theme});
   await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({json:{rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404,body:''})});
   await page.goto('https://quizhex.vercel.app/');
   for(const s of ['.qh36-launch','.qh36a-launch','.q38-launch:not(.q39-launch):not(.q40-launch)'])await page.locator('#landing '+s).first().waitFor({state:'visible'});
   await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
   await page.waitForTimeout(200);
   const cards=await page.locator(selector).evaluateAll(es=>es.filter(e=>e.getBoundingClientRect().width>0).map(e=>{const c=e.getBoundingClientRect(),b=e.querySelector('button').getBoundingClientRect(),p=e.querySelector('p').getBoundingClientRect(),h=e.querySelector('h3').getBoundingClientRect();const intersects=(a,d)=>a.left<d.right&&a.right>d.left&&a.top<d.bottom&&a.bottom>d.top;return {name:e.className,textWidth:p.width,buttonHeight:b.height,overlap:intersects(b,p)||intersects(b,h),contained:b.left>=c.left-1&&b.right<=c.right+1&&b.top>=c.top-1&&b.bottom<=c.bottom+1}}));
   assert.ok(cards.length>=3,`Missing game launch cards at ${width}`);
   for(const card of cards)assert.ok(card.contained&&!card.overlap&&card.textWidth>=100&&card.buttonHeight>=43,`${width} ${theme} ${JSON.stringify(card)}`);
   for(const s of ['.qh36-launch','.qh36a-launch','.q38-launch:not(.q39-launch):not(.q40-launch)']){const button=page.locator('#landing '+s+' button').first();await button.scrollIntoViewIfNeeded();assert.ok(await button.evaluate(b=>{const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return b.contains(hit)}),`Covered action ${s} at ${width}`)}
   console.log(`${width}px ${lang} ${theme}: ${cards.length} card layouts and 3 click targets passed`);
  }finally{await browser.close()}
 }
