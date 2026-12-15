// Synthetic UI snapshots only. Never run against real user data or production.
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
const root=path.resolve('public'),dest=path.join(root,'qa-v60-visual'),exe=await chromium.executablePath();
fs.mkdirSync(dest,{recursive:true});
const report={source:'6707e6e482c6d952244d0af071799106d032bad3',synthetic:true,captures:[]};
for(const [width,height,language,theme] of [[1440,900,'en','midnight'],[1024,768,'de','sunset'],[390,844,'en','ocean'],[320,780,'de','midnight']]){
 const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args});
 try{
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({language,theme})=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA Player',language,motion:'reduced',sound:false,duration:20}));localStorage.setItem('kiez-lang',language);localStorage.setItem('kiez-theme',theme);localStorage.setItem('qc:last-major-update','99')},{language,theme});
 await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({json:{rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));return file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''})});
 await page.goto('https://quizhex.vercel.app/v60.html');await page.locator('#q60-view .hero').waitFor();
 async function capture(name){await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0)});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);const id=width+'-'+name;const jpg=await page.screenshot({type:'jpeg',quality:60,animations:'disabled'});fs.writeFileSync(path.join(dest,id+'.jpg'),jpg);const b64=jpg.toString('base64'),parts=b64.match(/.{1,12000}/g);parts.forEach((part,i)=>fs.writeFileSync(path.join(dest,id+'-'+i+'.txt'),part));
 const data=await page.evaluate(()=>{const elements=[...document.querySelectorAll('#q60 button,#q60 a,#q60 input,#q60 select,#q60-room[open] button')].filter(x=>x.getClientRects().length&&getComputedStyle(x).visibility==='visible');const unnamed=elements.filter(x=>!x.getAttribute('aria-label')&&!x.textContent.trim()&&!x.getAttribute('title')&&!x.getAttribute('placeholder')&&!x.closest('label')).map(x=>x.outerHTML.slice(0,200));const out=elements.filter(x=>{const r=x.getBoundingClientRect();return r.left<-2||r.right>innerWidth+2}).map(x=>x.textContent.trim().slice(0,60));return {overflow:document.documentElement.scrollWidth-innerWidth,unnamed,out}});
 report.captures.push({id,width,height,language,theme,parts:parts.length,bytes:jpg.length,...data,errors:[...errors]});console.log('VISUAL '+id+' '+JSON.stringify(data)+' errors='+errors.length);
 }
 await capture('home');
 if(width===1440||width===390){for(const route of ['games','library','social','profile']){await page.locator('#q60-nav [data-route='+route+']').click();await capture(route)}}
 await page.locator('#q60 .q609-options').click();await page.locator('#q601 .ws-theme-grid').waitFor();await capture('settings');
 await page.locator('#q601 .ws-head button').click();await page.locator('#q60-nav [data-route=home]').click();await page.locator('#q60-view .hero button').filter({hasText:/Create room|Raum erstellen/}).click();await page.locator('#q60-room[open]').waitFor();await capture('room');
 }finally{await browser.close()}
}
fs.writeFileSync(path.join(dest,'report.json'),JSON.stringify(report,null,2));console.log('VISUAL AUDIT: '+report.captures.length+' snapshots; synthetic data only');
