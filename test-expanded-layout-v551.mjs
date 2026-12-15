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
 await page.goto('https://quizhex.vercel.app/');await page.locator('.q55-classic').waitFor();
 const join=page.locator('.qc-join-card .qc-advanced'),host=page.locator('.qc-home-grid .panel').filter({has:page.locator('#create')}).locator('.qc-advanced');
 assert.equal(await host.count(),1);assert.equal(await join.count(),1);
 const height=()=>page.locator('.qc-join-card').evaluate(n=>n.getBoundingClientRect().height);
 await join.evaluate(d=>d.open=true);await page.locator('#joinPassword').fill('test-password');const before=await height();
 await host.evaluate(d=>d.open=true);await page.waitForTimeout(100);
 const after=await height();assert.ok(Math.abs(after-before)<3,'Join panel stretched '+before+' -> '+after);
 for(const id of ['joinPassword','roomPassword','duration','q29Approval','create']){
  const metrics=await page.locator('#'+id).evaluate(n=>{const r=n.getBoundingClientRect(),p=n.closest('details').getBoundingClientRect();return {w:r.width,h:r.height,left:r.left-p.left,right:p.right-r.right,bottom:p.bottom-r.bottom}});
  assert.ok(metrics.w>0&&metrics.h>=40&&metrics.left>=11&&metrics.right>=11&&metrics.bottom>=10,id+' '+JSON.stringify(metrics));
 }
 await page.locator('#roomPassword').focus();assert.ok(await page.locator('#roomPassword').evaluate(n=>parseFloat(getComputedStyle(n).outlineOffset)<=0),'Clipped focus indicator');
 await host.evaluate(d=>d.open=false);await join.evaluate(d=>d.open=false);await join.evaluate(d=>d.open=true);assert.equal(await page.locator('#joinPassword').inputValue(),'test-password');await join.evaluate(d=>d.open=false);
 const overflow=async(label)=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'Overflow: '+label);
 await overflow('expanded forms');
 await page.locator('[data-qc-tab=discover]').click();await page.locator('.q54-library-view [data-view=list]').click();await page.locator('.qc-pack').first().waitFor();
 const star=await page.locator('.qc-pack').first().evaluate(c=>{const a=c.querySelector('.qc-pack-art').getBoundingClientRect(),s=c.querySelector('.qc-star').getBoundingClientRect(),h=c.querySelector('h3').getBoundingClientRect();return {artOverlap:s.left<a.right&&s.right>a.left&&s.top<a.bottom&&s.bottom>a.top,headingSpace:parseFloat(getComputedStyle(c.querySelector('h3')).paddingRight),headingHeight:h.height}});
 assert.ok(!star.artOverlap&&star.headingSpace>=48,JSON.stringify(star));await overflow('library list');
 await page.locator('.q54-library-view [data-view=grid]').click();
 await page.evaluate(()=>q18Catalog());await page.locator('#q54Page #q17Dialog[open]').waitFor();await overflow('marketplace');await page.keyboard.press('Escape');
 await page.evaluate(()=>QuizHexStudioV42.open());await page.locator('#q54Page #q17Dialog[open]').waitFor();await overflow('studio');await page.keyboard.press('Escape');
 await page.locator('[data-qc-tab=profile]').click();await page.locator('.q20-profile-hero').waitFor();await overflow('profile');
 await page.evaluate(()=>q50HomeNavigate('settings'));await page.locator('#q50-settings').waitFor();await overflow('settings');
 await page.evaluate(()=>q50HomeNavigate('profile'));await page.evaluate(()=>QuizHexProgress.open());await page.locator('#q54Page #q39Progress[open]').waitFor();await overflow('rewards');await page.keyboard.press('Escape');
 await page.evaluate(()=>QuizHexCareer.open());await page.locator('#q54Page #q40Career[open]').waitFor();await overflow('career');await page.keyboard.press('Escape');
 await page.locator('[data-qc-tab=play]').click();await page.locator('.q30-footer-link').click();await page.locator('#q30Update[open]').waitFor();assert.ok(await page.locator('#q30Update .q30-feature').count()>=14);await page.locator('#q30Update .q30-close').click();
 assert.deepEqual(errors,[]);console.log(width+'px '+lang+' '+theme+': independent expanded cards, padded controls, focus, preserved values, list icon spacing, workspaces and announcement passed');
 }finally{await browser.close()}
}
