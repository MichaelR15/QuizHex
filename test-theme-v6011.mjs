import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
const root=path.resolve('public'),browser=await pw.launch({executablePath:await chromium.executablePath(),headless:true,args:chromium.args});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA',duration:20,motion:'reduced',sound:false}));localStorage.setItem('kiez-lang','en');localStorage.setItem('qc:last-major-update','99')});
 await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith('/api/'))return r.fulfill({json:{configured:true,profile:null,rooms:[],quizzes:[],friends:[],entries:[],collections:{},drafts:{},ok:true}});const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));return f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.fulfill({status:404,body:''})});
 await page.goto('https://quizhex.vercel.app/v60.html');
 await page.locator('#q60-view .hero').waitFor();
 const themes=['light','dark','ocean','lavender','sunset','midnight'];
 async function check(theme,selectors){
  const data=await page.evaluate(({theme,selectors})=>{document.documentElement.dataset.theme=theme;const root=getComputedStyle(document.documentElement);const rgb=hex=>'rgb('+hex.slice(1).match(/../g).map(v=>parseInt(v,16)).join(', ')+')';return {a:rgb(root.getPropertyValue('--q22-stage-a').trim()),b:rgb(root.getPropertyValue('--q22-stage-b').trim()),cards:selectors.map(s=>{const el=document.querySelector(s);return el?getComputedStyle(el).backgroundImage:null})}},{theme,selectors});
  for(const [i,bg] of data.cards.entries())assert.ok(bg&&bg.includes(data.a)&&bg.includes(data.b),theme+' '+selectors[i]+' must use theme stage tokens: '+bg);
 }
 for(const theme of themes){await check(theme,['#q60 .hero','#q60 .feature','#q60 .daily','#q60 .daily.map']);const ratios=await page.evaluate(()=>{const cs=getComputedStyle(document.documentElement),v=k=>cs.getPropertyValue(k).trim();const lum=hex=>{const x=hex.slice(1).match(/../g).map(a=>parseInt(a,16)/255).map(a=>a<=.04045?a/12.92:((a+.055)/1.055)**2.4);return .2126*x[0]+.7152*x[1]+.0722*x[2]};const ratio=(a,b)=>{const l=[lum(a),lum(b)].sort((a,b)=>b-a);return (l[0]+.05)/(l[1]+.05)};return [ratio(v('--ink'),v('--white')),ratio(v('--button-text'),v('--green')),ratio('#ffffff',v('--q22-stage-a')),ratio('#ffffff',v('--q22-stage-b'))]});assert.ok(ratios.every(x=>x>=4.5),theme+' contrast: '+ratios.join(', '))}
 await page.locator('#q60-nav [data-route=library]').click();
 await page.locator('#q60-library-grid .pack-art').first().waitFor();
 for(const theme of themes)await check(theme,['#q60 .pack-art']);
 assert.equal(await page.locator('#q60-library-grid [data-pack]').count(),12);
 await page.locator('.q612-pagination button').click();assert.equal(await page.locator('#q60-library-grid [data-pack]').count(),24);
 await page.locator('.q612-filter select').first().selectOption('transport');assert.equal(await page.locator('#q60-library-grid [data-pack]').count(),6);
 await page.locator('#q60-nav [data-route=home]').click();await page.locator('#q60 .join input').fill('bad');await page.locator('#q60 .join button').click();assert.equal(await page.locator('#q60 .join input').getAttribute('aria-invalid'),'true');
 console.log('Catalogue pagination, category filter and inline join validation passed');
 assert.deepEqual(errors,[]);
 console.log('All six themes: home, featured games, daily challenges and library artwork use theme colours');
}finally{await browser.close()}
