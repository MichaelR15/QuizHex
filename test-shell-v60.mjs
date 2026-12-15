import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
const root=path.resolve('public'),exe=await chromium.executablePath();
for(const [width,language,theme] of [[1440,'en','light'],[1024,'de','ocean'],[390,'en','light'],[320,'de','midnight']]){
const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args});
try{
const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(({language,theme})=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA',language,motion:'reduced',sound:false}));localStorage.setItem('kiez-lang',language);localStorage.setItem('kiez-theme',theme);localStorage.setItem('qc:last-major-update','99')},{language,theme});
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({json:{rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404,body:''})});
await page.goto('https://quizhex.vercel.app/v60.html');
await page.locator('#q60-view .hero').waitFor();
const nav=k=>page.locator('#q60-nav [data-route='+k+']');
const overflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));
assert.equal(await page.locator('#q60-nav button').count(),5);await overflow();
await page.locator('#q60-view .hero button').filter({hasText:/Create room|Raum erstellen/}).click();await page.locator('#q60-room[open]').waitFor();assert.equal(await page.locator('#q60-room input[name=kind]:checked').inputValue(),'vote');await page.locator('#q60-room input[value=classic]').check();assert.ok(await page.locator('#q60-room details').isVisible());await page.keyboard.press('Escape');
await nav('games').click();assert.equal(await page.locator('#q60-view [data-mode]').count(),17);await page.locator('#q60-view [data-mode=duel] button[aria-pressed]').click();await page.locator('#q60-view [data-filter=favorites]').click();assert.equal(await page.locator('#q60-view [data-mode]').count(),1);await overflow();
await nav('library').click();await page.locator('#q60-library-grid [data-pack]').first().waitFor();assert.ok(await page.locator('#q60-library-grid [data-pack]').count()>10);await page.locator('#q60-view input[type=search]').fill('zzzzzzzzzzzz');assert.equal(await page.locator('#q60-library-grid [data-pack]').count(),0);await page.locator('#q60-view input[type=search]').fill('');await overflow();
await nav('social').click();assert.equal(await page.locator('#q60-view article').count(),5);await overflow();
await nav('profile').click();await page.locator('#q60-view .player').waitFor();await overflow();
await nav('home').click();await page.locator('#q60-view .hero').waitFor();assert.deepEqual(errors,[]);console.log(width+'px '+language+' '+theme+': V60 shell routes, room options, favourites and library passed');
}finally{await browser.close()}
}
