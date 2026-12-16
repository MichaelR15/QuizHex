import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
import * as C from './lib/conquest-v33.js';
import * as I from './lib/interactive-engine.js';
const root=path.resolve('public'),browser=await pw.launch({executablePath:await chromium.executablePath(),headless:true,args:chromium.args});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),errors=[],calls=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.addInitScript(()=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA',language:'en',motion:'reduced',sound:false}));localStorage.setItem('qc:last-major-update','99')});
 const now=Date.now(),conquest=C.newRoom('ABC234',{map:'kingdom',tempo:'round'},now),cp=C.addPlayer(conquest,'QA','🙂',false,now);
 C.addPlayer(conquest,'Other','🙂',false,now);C.start(conquest,()=>({kind:'single',text:'Lifecycle?',options:['A','B'],de:{text:'Lifecycle?',options:['A','B']},correct:0}),now);
 const arena=I.create('DEF234',{kind:'closest',count:5,solo:true},now),ip=I.add(arena,'QA',now);I.start(arena,ip,now);
 let failResume=false;
 await page.route('**/*',async route=>{const u=new URL(route.request().url()),method=route.request().method();
  if(u.pathname==='/api/conquest-v33'&&method==='POST'){const b=route.request().postDataJSON();calls.push(['conquest',b.action]);if(b.action==='create')return route.fulfill({json:{state:C.view(conquest,cp.id),token:cp.id}});if(b.action==='state'){if(failResume){failResume=false;return route.fulfill({status:503,json:{error:'Connection interrupted'}})}return route.fulfill({json:{state:C.view(conquest,cp.id)}})}if(b.action==='leave'){C.leavePlayer(conquest,cp);return route.fulfill({json:{left:true}})}}
  if(u.pathname==='/api/health'&&u.searchParams.has('interactive')){const b=route.request().postDataJSON();calls.push(['interactive',b.action]);if(b.action==='catalog')return route.fulfill({json:{counts:{mixed:{mixed:50,closest:50}}}});if(b.action==='create'||b.action==='state')return route.fulfill({json:{token:b.action==='create'?ip.id:undefined,state:I.view(arena,ip)}});if(b.action==='leave'){I.leave(arena,ip);return route.fulfill({json:{left:true}})}}
  if(u.pathname.startsWith('/api/'))return route.fulfill({json:{rooms:[],unavailable:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});
  const f=path.resolve(root,'.'+u.pathname);return f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?route.fulfill({path:f}):route.fulfill({status:404,body:''})
 });
 await page.goto('https://quizhex.vercel.app/v60.html');await page.waitForFunction(()=>!!window.QuizHexV602);
 await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());if(!profile.name)profile.name='QA';return q32Connect('create',{map:'kingdom'})});
 const dlg=page.locator('#q17Dialog');await dlg.getByText('Lifecycle?',{exact:true}).waitFor();await dlg.getByRole('button',{name:'Close & resume later'}).click();
 assert.equal(await dlg.evaluate(d=>d.open),false);assert.equal(calls.filter(x=>x[0]==='conquest'&&x[1]==='leave').length,0);
 assert.equal(await page.evaluate(()=>q33Resume.code),'ABC234');failResume=true;
 await page.evaluate(()=>QuizHexHub.open('play'));const hub=page.locator('#qh36Hub');await hub.getByRole('button',{name:'Resume saved Conquest battle'}).click();
 await dlg.getByText('Connection interrupted').waitFor();assert.equal(await page.evaluate(()=>q33Resume.code),'ABC234');await dlg.getByRole('button',{name:'Retry',exact:true}).click();
 await dlg.getByText('Lifecycle?',{exact:true}).waitFor();await dlg.getByRole('button',{name:'Leave battle',exact:true}).click();
 await hub.getByRole('button',{name:'Find a casual match'}).waitFor();assert.equal(calls.filter(x=>x[0]==='conquest'&&x[1]==='leave').length,1);assert.equal(await page.evaluate(()=>q33Resume),null);assert.equal(await page.evaluate(()=>localStorage.getItem('qh:hub:resume-conquest')),null);
 await page.keyboard.press('Escape');await page.evaluate(()=>QuizHexInteractive.open());const ia=page.locator('#q38Arena');await ia.getByRole('button',{name:'Play solo'}).click();
 await ia.getByRole('button',{name:'Close & resume later'}).click();assert.ok(await page.evaluate(()=>localStorage.getItem('qh:interactive:session:resume')));
 // Simulate closing the original tab and reopening without its session storage.
 await page.evaluate(()=>sessionStorage.removeItem('qh:interactive:session'));await page.reload();await page.waitForFunction(()=>!!window.QuizHexInteractive);await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());QuizHexInteractive.open()});
 await ia.getByRole('button',{name:'Resume I-DEF234'}).click();await ia.getByRole('button',{name:'Leave match',exact:true}).click();
 await ia.getByRole('button',{name:'Play solo'}).waitFor();assert.equal(calls.filter(x=>x[0]==='interactive'&&x[1]==='leave').length,1);assert.equal(await page.evaluate(()=>sessionStorage.getItem('qh:interactive:session')),null);assert.equal(await page.evaluate(()=>localStorage.getItem('qh:interactive:session:resume')),null);assert.deepEqual(errors,[]);
 console.log('V61 Chromium: Conquest suspension, transient resume failure, retry, authoritative leave and Interactive permanent departure passed');
}finally{await browser.close()}
