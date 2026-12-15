import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
const root=path.resolve('public'),exe=await chromium.executablePath();
for(const width of [1440,390,320]){
 const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args});
 try{
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA',language:'en',motion:'reduced',sound:false}));localStorage.setItem('qc:last-major-update','99')});
 await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({json:{rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404,body:''})});
 await page.goto('https://quizhex.vercel.app/');await page.locator('.q54-library-view').waitFor({state:'attached'});
 await page.locator('[data-qc-tab=discover]').click();
 await page.locator('.q54-library-view [data-view=list]').click();assert.ok(await page.locator('#landing>.qc-home-pane').nth(1).evaluate(n=>n.classList.contains('q54-list-mode')));
 await page.locator('.q54-library-view [data-view=grid]').click();
 await page.evaluate(()=>q18Catalog());await page.locator('#q54Page #q17Dialog[open]').waitFor();
 assert.equal(await page.locator('#q17Dialog').evaluate(d=>d.matches(':modal')),false);
 await page.locator('[data-qc-tab=play]').click();await page.locator('#q54Page').waitFor({state:'hidden'});
 await page.evaluate(()=>QuizHexStudioV42.open());await page.locator('#q54Page #q17Dialog[open]').waitFor();
 await page.evaluate(()=>q17Screen('QA active game'));assert.equal(await page.locator('#q17Dialog').evaluate(d=>d.matches(':modal')),true);
 await page.evaluate(()=>q17Close());await page.locator('#q54Page').waitFor({state:'hidden'});
 await page.evaluate(()=>QuizHexProgress.open());await page.locator('#q54Page #q39Progress[open]').waitFor();
 await page.keyboard.press('Escape');await page.locator('#q54Page').waitFor({state:'hidden'});
 await page.evaluate(()=>QuizHexCareer.open());await page.locator('#q54Page #q40Career[open]').waitFor();
 await page.keyboard.press('Escape');await page.locator('#q54Page').waitFor({state:'hidden'});
 await page.locator('.q30-footer-link').click();await page.locator('#q30Update[open]').waitFor();
 assert.equal(await page.locator('#q30Update').evaluate(d=>d.matches(':modal')),true);
 assert.ok(await page.locator('#q30Update .q30-feature').count()>=14);
 await page.locator('#q30Update .q30-close').click();
 assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));
 console.log(width+'px: library views, nonmodal browsing, modal game handoff, Escape, main navigation and cumulative release passed');
 }finally{await browser.close()}
}
