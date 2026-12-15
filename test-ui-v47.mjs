import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
const executablePath=await chromium.executablePath();
const root=path.resolve('public');
const mock={rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true};
for(const [width,height] of [[1440,900],[390,844],[320,700]]){
 const browser=await pw.launch({executablePath,headless:true,args:chromium.args});
 try{
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA Player',language:'en',motion:'reduced',sound:false}));localStorage.setItem('qc:last-major-update','99')});
  await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.pathname.startsWith('/api/'))return route.fulfill({json:mock});const f=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return route.fulfill({path:f});return route.fulfill({status:404,body:''})});
  await page.goto('https://quizhex.test/');await page.locator('.q47-home').waitFor();for(const selector of ['.q47-modes .q32-conquest-launch','.q47-account .q39-launch','.q47-account .q40-launch'])await page.locator(selector).waitFor({state:'attached'});
  await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  async function fit(name,sel='#landing'){const dimensions=await page.locator(sel).evaluate(e=>({overflow:Math.max(e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth-innerWidth)}));assert.ok(dimensions.overflow<=2,`${width} ${name} ${JSON.stringify(dimensions)}`)}
  assert.equal(await page.locator('.q47-modes .q32-conquest-launch').count(),1);assert.equal(await page.locator('.q47-account .q39-launch').count(),1);assert.equal(await page.locator('.q47-account .q40-launch').count(),1);assert.equal(await page.locator('#code').getAttribute('maxlength'),'8');await fit('Play');
  await page.locator('[data-qc-tab=discover]').click();await fit('Discover');assert.equal(await page.locator('.qc-pack:visible').count(),12);await page.getByRole('button',{name:'Show more',exact:true}).click();assert.equal(await page.locator('.qc-pack:visible').count(),24);await page.getByLabel('Topic category').selectOption('transport');assert.equal(await page.locator('.qc-pack:visible').count(),6);await page.locator('#qcDiscoverSearch').fill('railways');assert.equal(await page.locator('.qc-pack:visible').count(),2);await page.locator('#qcDiscoverSearch').fill('');await page.getByLabel('Topic category').selectOption('all');await page.locator('[data-pack-card=berlin] .qc-pack-actions button').first().click();assert.equal(await page.locator('[data-qc-tab=play]').getAttribute('aria-selected'),'true');await page.locator('[data-qc-tab=play]').focus();await page.keyboard.press('ArrowRight');assert.equal(await page.locator('[data-qc-tab=discover]').getAttribute('aria-selected'),'true');
  for(const tab of ['profile','settings']){await (tab==='settings'?page.locator('.q50-shortcuts button').last():page.locator(`[data-qc-tab=${tab}]`)).click();await fit(tab)}
  for(const [name,code] of [['player settings','openProfile(false)'],['conquest','q32Config()'],['arcade','QuizHexArcade.open()'],['interactive','QuizHexInteractive.open()'],['hub','QuizHexHub.open()'],['studio','QuizHexStudioV42.open()'],['career','QuizHexCareer.open()'],['rewards','QuizHexProgress.open()'],['support','QuizHexSupport.open()'],['map editor','QuizHexWorlds.editor()'],['presentation','QuizHexPresentation.openSettings()'],['free','Q46Free.open()']]){
   await page.evaluate(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());${code}`);await page.waitForTimeout(100);await fit(name,'dialog[open] >> nth=-1');
  }
  assert.deepEqual(errors,[],`Runtime errors at ${width}px`);
 }finally{await browser.close()}
}
console.log('V47 UI: 48 menu layouts and navigation/filter checks passed');
