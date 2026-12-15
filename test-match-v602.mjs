import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
const root=path.resolve('public'),exe=await chromium.executablePath();
for(const [width,language,theme] of [[1440,'en','light'],[390,'en','light'],[320,'de','midnight']]){
const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args});
try{
const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(({language,theme})=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA',language,motion:'reduced',sound:false}));localStorage.setItem('kiez-lang',language);localStorage.setItem('kiez-theme',theme);localStorage.setItem('qc:last-major-update','99')},{language,theme});
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({json:{rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404,body:''})});
await page.goto('https://quizhex.vercel.app/v60.html');await page.waitForFunction(()=>!!window.QuizHexV602);
await page.evaluate(()=>q32Config());await page.locator('.q602-map-section').waitFor();const maps=page.locator('.q602-map-grid button');assert.ok(await maps.count()>=20);
await page.locator('.q602-map-grid [data-map=germany]').click();assert.equal(await page.evaluate(()=>q33Setup.map),'germany');
await page.locator('.q602-map-section input[type=search]').fill('zzzzzzzz');assert.equal(await page.locator('.q602-map-grid button:visible').count(),0);await page.locator('.q602-map-section input[type=search]').fill('');assert.ok(await page.locator('.q602-map-grid [data-map=germany]').isVisible());await page.evaluate(()=>q17Close());
const sample=await page.evaluate(()=>{const h=document.createElement('div'),score=document.createElement('div');score.className='qh36a-scoreboard';score.textContent='Players';const action=document.createElement('button');action.textContent='Answer';let clicked=false;action.onclick=()=>clicked=true;h.append(score,action);const r={code:'ABC234',phase:'question',round:2,rounds:10,pack:'mixed',players:[{name:'QA',isMe:true,slot:0,score:42,correct:3}],me:{slot:0}};QuizHexV602.match(h,r,'arcade');h.querySelector('.q602-match-primary button').click();const finished=QuizHexV602.result({...r,phase:'finished',winner:[0]},'arcade');return {clicked,scorePreserved:h.querySelector('.q602-match-side .qh36a-scoreboard')===score,progress:h.querySelector('progress').value,win:finished.dataset.outcome,metrics:[...finished.querySelectorAll('.q602-result-metrics strong')].map(n=>n.textContent)}});
assert.deepEqual(sample,{clicked:true,scorePreserved:true,progress:2,win:'win',metrics:['42','3','10']});
const party=await page.evaluate(()=>{const host=document.createElement('div'),roster=document.createElement('div'),people=document.createElement('div'),vote=document.createElement('div'),button=document.createElement('button');roster.className='qh36-box';people.className='qh36-members';vote.className='qh51-ballot';roster.append(people);vote.append(button);host.append(roster,vote);QuizHexV602.party(host,{players:[{name:'QA'}],visibility:'private',ballot:{stage:'mode'}});return {roster:host.querySelector('.q602-party-roster .qh36-members')===people,vote:host.querySelector('.q602-party-main button')===button}});assert.deepEqual(party,{roster:true,vote:true});
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));assert.deepEqual(errors,[]);console.log(width+'px '+language+': Conquest map selection and shared match, results and party component contracts passed');
}finally{await browser.close()}
}
