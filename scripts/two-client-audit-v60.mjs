// Two isolated browser clients exercising the actual party HTTP handler and engine.
// Redis is replaced by a local Map. No production data, secrets or external API calls.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
import {makeHub} from '../lib/party-api.js';
import * as E from '../lib/party-engine.js';
const db=new Map(),requests=[],errors=[],root=path.resolve('public');
const store=async([cmd,...a])=>{
 if(cmd==='GET')return db.get(a[0])??null;
 if(cmd==='SET'){if(a.includes('NX')&&db.has(a[0]))return null;db.set(a[0],a[1]);return 'OK'}
 if(cmd==='EVAL'){if(a[0]===E.RATE)return 1;if(a[0]===E.CAS){if(db.get(a[2])!==a[3])return 0;db.set(a[2],a[4]);return 1}}
 if(['ZADD','ZREM','ZREMRANGEBYSCORE'].includes(cmd))return 1;
 if(cmd==='ZREVRANGEBYSCORE')return [];
 if(cmd==='MGET')return a.map(k=>db.get(k)??null);
 throw Error('Unsupported local store command: '+cmd);
};
const handler=makeHub({store,classic:async(req,res)=>res.json({rooms:[]}),hex:async(req,res)=>res.json({rooms:[]})});
const exe=await chromium.executablePath(),browsers=[];
// Serverless Chromium uses single-process mode. A second browser context in the same process can terminate it. Use independent processes and let Playwright allocate separate temporary profiles.
try{
 async function client(name,language,width){
  console.log('Launching independent browser for '+name);
  const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args.filter(x=>!x.startsWith('--user-data-dir')&&!x.startsWith('--disk-cache-dir'))});browsers.push(browser);
  browser.on('disconnected',()=>console.log('Browser disconnected: '+name));
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});page.on('pageerror',e=>errors.push(name+': '+e.message));page.on('crash',()=>console.log('Page crashed: '+name));
  await page.addInitScript(({name,language})=>{localStorage.setItem('kiez-profile',JSON.stringify({name,language,duration:20,motion:'reduced',sound:false}));localStorage.setItem('kiez-lang',language);localStorage.setItem('qc:last-major-update','99')},{name,language});
  await page.route('**/*',async r=>{const u=new URL(r.request().url());
   if(u.pathname==='/api/health'&&u.searchParams.has('hub')){
    const body=r.request().postDataJSON();const res={code:200,status(n){this.code=n;return this},json(v){this.body=v;return this}};
    await handler({method:'POST',headers:{origin:u.origin},body},res);
    requests.push({name,action:body.action,status:res.code});
    return r.fulfill({status:res.code,json:res.body});
   }
   if(u.pathname.startsWith('/api/'))return r.fulfill({json:{configured:true,profile:null,rooms:[],quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});
   const f=path.resolve(root,'.'+u.pathname);return f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.fulfill({status:404,body:''});
  });
  await page.goto('https://quizhex.vercel.app/v60.html');await page.locator('#q60-view .hero').waitFor();console.log('Client ready: '+name);
  return page;
 }
 const a=await client('QA Host','en',1280),b=await client('QA Guest','de',390);
 const wait={timeout:20000},dialog=p=>p.locator('#qh36Hub');
 await a.bringToFront();await a.locator('#q60-view .hero button').filter({hasText:'Create room'}).click();await a.locator('#q60-room button[type=submit]').click();
 await dialog(a).locator('[data-ballot-stage=mode]').waitFor(wait);
 const code=(await dialog(a).locator('.qh36-code').textContent()).trim();
 assert.match(code,/^P-[A-Z2-9]{6}$/);console.log('Private room created');
 await b.bringToFront();await b.locator('#q60 .join input').fill(code);await b.locator('#q60 .join button').click();
 await dialog(b).locator('[data-ballot-stage=mode]').waitFor(wait);
 assert.equal(await dialog(b).locator('.qh36-member').count(),2);console.log('Both clients joined');
 const vote=(p,stage,id)=>dialog(p).locator('[data-party-focus=vote-'+stage+'-'+id+']');
 await vote(b,'mode','conquest').click();await dialog(b).locator('[data-party-focus=vote-mode-conquest][aria-pressed=true]').waitFor(wait);
 await a.bringToFront();await dialog(a).locator('.qh36-member').nth(1).waitFor(wait);
 await vote(a,'mode','conquest').click();await dialog(a).locator('[data-party-focus=confirm-mode]:enabled').waitFor(wait);
 await dialog(a).locator('[data-party-focus=confirm-mode]').click();await dialog(a).locator('[data-ballot-stage=map]').waitFor(wait);console.log('Mode ballot confirmed');
 await b.bringToFront();await dialog(b).locator('[data-ballot-stage=map]').waitFor(wait);
 await vote(b,'map','germany').click();await dialog(b).locator('[data-party-focus=vote-map-germany][aria-pressed=true]').waitFor(wait);
 await a.bringToFront();await vote(a,'map','germany').click();await dialog(a).locator('[data-party-focus=confirm-map]:enabled').waitFor(wait);
 await dialog(a).locator('[data-party-focus=confirm-map]').click();await dialog(a).locator('[data-ballot-stage=ready]').waitFor(wait);console.log('Map ballot confirmed');
 await b.bringToFront();await dialog(b).locator('[data-ballot-stage=ready]').waitFor(wait);
 assert.match(await dialog(b).locator('.qh51-ballot strong').textContent(),/Deutschland/);
 assert.equal(await dialog(b).getByRole('button',{name:'Gewähltes Spiel erstellen'}).count(),0);
 await a.bringToFront();await dialog(a).getByRole('button',{name:'Leave party',exact:true}).click();
 await b.bringToFront();await dialog(b).getByRole('button',{name:'Gewähltes Spiel erstellen',exact:true}).waitFor(wait);
 assert.equal(await dialog(b).locator('.qh36-member').count(),1);
 assert.equal(requests.filter(x=>x.action==='partyVote'&&x.status===200).length,4);
 assert.equal(requests.filter(x=>x.action==='partyBallotLock'&&x.status===200).length,2);
 assert.deepEqual(requests.filter(x=>x.status>=400),[]);assert.deepEqual(errors,[]);
 await dialog(b).getByRole('button',{name:'Gruppe verlassen',exact:true}).click();
 console.log('TWO CLIENTS PASSED: independent EN/DE sessions, private code join, actual server ballots, polling, selected map, host transfer and leave; isolated in-memory storage.');
}finally{await Promise.allSettled(browsers.map(browser=>browser.close()))}
