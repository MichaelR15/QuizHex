import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
import {MAPS,SIZES,makeMap} from './lib/conquest-maps.js';
const root=path.resolve('public'),exe=await chromium.executablePath(),preview=JSON.parse(fs.readFileSync(path.join(root,'v60-map-previews.json'),'utf8'));
assert.deepEqual(Object.keys(preview),MAPS);
for(const map of MAPS)for(const size of SIZES)assert.deepEqual(preview[map][size],makeMap(map,size).map(t=>[t.q,t.r]));
for(const [width,language,theme] of [[1440,'en','light'],[390,'en','light'],[320,'de','midnight']]){
const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args});
try{
const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(({language,theme})=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA',language,motion:'reduced',sound:false}));localStorage.setItem('kiez-lang',language);localStorage.setItem('kiez-theme',theme);localStorage.setItem('qc:last-major-update','99')},{language,theme});
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({json:{rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404,body:''})});
await page.goto('https://quizhex.vercel.app/v60.html');await page.waitForFunction(()=>!!window.QuizHexV602);
await page.evaluate(()=>q32Config());const germany=page.locator('.q602-map-grid [data-map=germany]');await germany.locator('.q605-map-art').waitFor();
const initial=await germany.getAttribute('data-preview-size');assert.equal(await germany.locator('polygon').count(),preview.germany[initial].length);
await page.evaluate(()=>{const s=[...document.querySelectorAll('#q17Dialog .q32-config select')].find(s=>[...s.options].map(o=>o.value).join(',')==='2,3,4,5');s.value='5';s.dispatchEvent(new Event('change',{bubbles:true}))});
assert.equal(await germany.getAttribute('data-preview-size'),'5');assert.equal(await germany.locator('polygon').count(),preview.germany[5].length);
await germany.click();assert.equal(await page.evaluate(()=>q33Setup.map),'germany');
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));
const sample=await page.evaluate(()=>{const h=document.createElement('div'),score=document.createElement('div'),old=document.createElement('section');score.className='qh36a-scoreboard';old.className='q41-results';old.textContent='Existing winner art';h.append(score,old);QuizHexV602.match(h,{code:'ABC234',phase:'finished',round:10,rounds:10,players:[{name:'QA',isMe:true,slot:0,score:42,correct:3}],winner:[0]},'arcade');return {art:h.querySelector('.q605-winner-details .q41-results')===old,outcome:h.querySelector('.q602-result').dataset.outcome}});
assert.deepEqual(sample,{art:true,outcome:'win'});assert.deepEqual(errors,[]);console.log(width+'px '+language+': accurate generated board previews, scale switching, map selection and preserved winner cards passed');
}finally{await browser.close()}
}
