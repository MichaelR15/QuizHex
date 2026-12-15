import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
const root=path.resolve('public'),exe=await chromium.executablePath();
for(const [width,language,theme] of [[1440,'en','light'],[1024,'de','ocean'],[390,'en','light'],[320,'de','midnight']]){
const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args});
try{
const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
await page.addInitScript(({language,theme})=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA',language,motion:'reduced',sound:false}));localStorage.setItem('kiez-lang',language);localStorage.setItem('kiez-theme',theme);localStorage.setItem('qc:last-major-update','99')},{language,theme});
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({json:{rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404,body:''})});
await page.goto('https://quizhex.vercel.app/');await page.locator('.q57-play .qc-hero').waitFor();
const results=await page.evaluate(()=>{const root=document.querySelector('#landing'),hero=root.querySelector('.q57-play .qc-hero'),launch=hero.parentElement,original=root.classList.contains('q53-signed');
const read=()=>{const r=hero.getBoundingClientRect(),p=hero.querySelector('p'),ps=getComputedStyle(p);return {height:r.height,paragraph:p.getBoundingClientRect().height,paragraphLine:parseFloat(ps.lineHeight),scrollWidth:hero.scrollWidth,clientWidth:hero.clientWidth}};
root.classList.remove('q53-signed');const guest=read();root.classList.add('q53-signed');launch.style.setProperty('--q30-rest-height','400px');const signed=read();root.classList.toggle('q53-signed',original);return {guest,signed}});
for(const m of Object.values(results)){assert.ok(m.paragraph<=m.paragraphLine*5+2,JSON.stringify(m));assert.ok(m.scrollWidth<=m.clientWidth+2,JSON.stringify(m))}
assert.ok(results.signed.height<(width>=761?145:185),JSON.stringify(results));
await page.locator('.qc-join-card .qc-advanced').evaluate(d=>d.open=true);
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));
console.log(width+'px '+language+' '+theme+': intrinsic banner sizing, signed-in/guest layouts and expanded join passed');
}finally{await browser.close()}
}
