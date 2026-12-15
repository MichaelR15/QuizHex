import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
import * as P from './lib/progression.js';
const root=path.resolve('public'),exe=await chromium.executablePath();
for(const width of process.env.QUIZHEX_SMOKE==='1'?[390]:[1440,1024,768,390,320]){
const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args});
try{const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[],ledger=P.fresh('test',Date.now());ledger.coins=100;
let dismissDiscard=false,discardPrompts=0;
page.on('pageerror',e=>errors.push(e.message));page.on('dialog',async d=>{if(d.type()==='confirm'&&/Discard your unapplied quiz edits/.test(d.message())){discardPrompts++;if(dismissDiscard){await d.dismiss();return}}await d.accept()});
await page.addInitScript(()=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA',language:'en',motion:'reduced',sound:false}));localStorage.setItem('kiez-lang','en');localStorage.setItem('kiez-theme','light');localStorage.setItem('qc:last-major-update','99')});
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname==='/api/health'&&u.searchParams.has('progression')){const b=r.request().postDataJSON();if(b.action==='buy')P.buy(ledger,b.id);if(b.action==='equip')P.equip(ledger,b.id);return r.fulfill({json:{progress:P.view(ledger,Date.now())}})}if(u.pathname.startsWith('/api/'))return r.fulfill({json:{rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404,body:''})});
await page.goto('https://quizhex.vercel.app/v60.html');await page.locator('#q60-view .hero').waitFor();await page.waitForFunction(()=>!!window.QuizHexV60Workspaces);
const ws=page.locator('#q601'),over=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));
await page.evaluate(()=>QuizHexV60Workspaces.openRewards('shop'));const fox=ws.locator('[data-item=avatar-fox]');await fox.waitFor();await ws.getByLabel('Filter cosmetics').selectOption('affordable');assert.equal(await ws.locator('[data-item=avatar-crown]').count(),0);assert.equal(await ws.locator('[data-item=avatar-fox]').count(),1);await ws.getByLabel('Filter cosmetics').selectOption('all');await fox.getByRole('button',{name:/Buy/}).click();await fox.getByRole('button',{name:'Equip',exact:true}).click();await fox.getByRole('button',{name:'Equipped',exact:true}).waitFor();assert.equal(ledger.coins,55);assert.equal(ledger.equipped.avatar,'avatar-fox');await ws.locator('[data-tab=collection]').click();assert.equal(await ws.locator('[data-item=avatar-fox]').count(),1);await ws.getByLabel('Filter cosmetics').selectOption('equipped');assert.equal(await ws.locator('[data-item=avatar-hex]').count(),0);assert.equal(await ws.locator('[data-item=avatar-fox][data-equipped=true]').count(),1);await over();
await page.locator('#q60-nav [data-route=library]').click();await page.locator('#q60-view button').filter({hasText:/^Create quiz$/}).click();await ws.getByText('Start from scratch',{exact:true}).waitFor();await ws.locator('.ws-panel').filter({hasText:'Start from scratch'}).getByRole('button',{name:'Start from scratch',exact:true}).click();
await ws.getByRole('textbox',{name:'English title',exact:true}).fill('Sample quiz');await ws.getByRole('textbox',{name:'German title',exact:true}).fill('Beispiel');await ws.getByRole('textbox',{name:'Question',exact:true}).fill('What is 2 + 2?');for(const [name,v] of [['Correct answer','4'],['Incorrect answer 1','3'],['Incorrect answer 2','5'],['Incorrect answer 3','6']])await ws.getByRole('textbox',{name,exact:true}).fill(v);
await ws.locator('[data-tab=de]').click();await ws.getByRole('textbox',{name:'Question',exact:true}).fill('Was ist 2 + 2?');for(const [name,v] of [['Correct answer','4'],['Incorrect answer 1','3'],['Incorrect answer 2','5'],['Incorrect answer 3','6']])await ws.getByRole('textbox',{name,exact:true}).fill(v);
await ws.locator('.ws-preview').getByText('Was ist 2 + 2?',{exact:true}).waitFor();assert.equal(await ws.locator('.ws-question[data-ready=true]').count(),1);assert.ok((await ws.locator('.q616-editor-status').textContent()).startsWith('1 / 1'));assert.equal(await ws.locator('.q616-file-tools').evaluate(e=>e.open),false);await ws.locator('.q616-file-tools summary').click();await ws.getByRole('button',{name:'Export JSON',exact:true}).waitFor();await ws.locator('.q616-file-tools summary').click();await over();
const editorCols=await ws.locator('.ws-editor').evaluate(e=>getComputedStyle(e).gridTemplateColumns.trim().split(/\s+/).length);
assert.equal(editorCols,width<=800?1:width<=1050?2:3,'editor columns must adapt to tablet and mobile widths');
const questionActions=await ws.locator('.ws-question button:not(:first-child)').evaluateAll(buttons=>buttons.map(b=>({width:b.getBoundingClientRect().width,height:b.getBoundingClientRect().height})));
assert.ok(questionActions.every(b=>b.width>=43&&b.height>=43),'question action targets must be at least 44px');
dismissDiscard=true;
await page.locator('#q60-nav [data-route=games]').click();
assert.equal(await ws.getByRole('textbox',{name:'English title',exact:true}).inputValue(),'Sample quiz');
assert.equal(await page.locator('#q60-nav [data-route=library]').getAttribute('aria-current'),'page');
await page.evaluate(()=>{location.hash='games'});
await page.waitForFunction(()=>location.hash==='#library');
assert.equal(await ws.getByRole('textbox',{name:'English title',exact:true}).inputValue(),'Sample quiz');
assert.equal(discardPrompts,2,'click and hash navigation each protect unapplied quiz edits');
dismissDiscard=false;
await ws.locator('#q601-apply').click();await page.waitForFunction(()=>q26Draft?.title==='Sample quiz');await page.evaluate(()=>q17Close());
await page.locator('#q60-nav [data-route=profile]').click();await page.locator('#q60-view .player').waitFor();await page.locator('#q60-view .player button').filter({hasText:/^Settings$/}).click();await ws.getByRole('heading',{name:'Settings',exact:true}).waitFor();await ws.locator('[data-theme=ocean]').click();assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'ocean');await ws.locator('[data-theme=custom]').click();await ws.getByLabel('Background colour').fill('#203040');await ws.getByLabel('Accent colour').fill('#f0a040');await ws.getByRole('button',{name:'Apply colours'}).click();assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'custom');assert.equal(await page.evaluate(()=>playerPrefs.customAccent),'#f0a040');await ws.locator('[data-theme=ocean]').click();await ws.locator('.q620-avatars [data-avatar="🦉"]').click();assert.equal(await page.evaluate(()=>playerPrefs.avatar),'🦉');await ws.getByRole('checkbox',{name:'Cursor effects'}).check();assert.equal(await page.evaluate(()=>playerPrefs.cursor),true);await ws.getByRole('combobox',{name:'Default question timer'}).selectOption('30');assert.equal(await page.evaluate(()=>profile.duration),30);await over();
if(width<=680){assert.equal(await ws.locator('.ws-grid.two').evaluate(e=>getComputedStyle(e).gridTemplateColumns.trim().split(/\s+/).length),1,'phone settings must be a single column')}

await ws.getByRole('button',{name:'Back',exact:true}).click();
await ws.waitFor({state:'hidden'});
assert.ok(await page.evaluate(()=>document.activeElement===Array.from(document.querySelectorAll('#q60-view .player button')).find(b=>b.textContent.trim()==='Settings')),'workspace Back restores focus to its trigger');
assert.deepEqual(errors,[]);console.log(width+'px: real reward purchase/equip, locker, manual bilingual editor, draft handoff and persisted settings passed');
}finally{await browser.close()}
}
