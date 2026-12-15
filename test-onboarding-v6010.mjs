import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
const root=path.resolve('public'),exe=await chromium.executablePath();
const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args});
try{
 for(const [width,language,entry,oauth] of (process.env.QUIZHEX_SMOKE==='1'?[[320,'de','/v60.html',false],[390,'de','/v60.html',true]]:[[1440,'en','/v60.html',false],[390,'de','/',false],[320,'de','/v60.html',false],[390,'de','/v60.html',true]])){
  const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'}),errors=[],writes=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{localStorage.setItem('qc:last-major-update','99')});
  const account={displayName:'Discord QA',country:'GB',bio:'',public:false,publicId:'a'.repeat(32),created:Date.now(),stats:{},settings:null};
  await page.route('**/*',async r=>{
    const u=new URL(r.request().url());
    if(u.pathname==='/api/account'){if(r.request().method()==='POST'){writes.push(r.request().postDataJSON());return r.fulfill({json:{profile:account}})}return r.fulfill({json:{configured:true,profile:oauth?account:null}})}
    if(u.pathname.startsWith('/api/'))return r.fulfill({json:{configured:true,profile:null,rooms:[],quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});
    const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
    return file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''});
  });
  await page.goto('https://quizhex.vercel.app'+entry+(oauth?'?auth=ok&onboard=de-v60':''));
  const dialog=page.locator('#profileDialog');
  if(!oauth){
   await dialog.locator('[data-step=language]').waitFor();
   assert.equal(await dialog.locator('#profileName,.discord-login,.theme-grid').count(),0);
   await dialog.locator('[data-q610-lang='+language+']').click();
   await dialog.locator('[data-step=account]').waitFor();
   assert.equal(await dialog.locator('#q610-discord').textContent(),language==='de'?'Mit Discord anmelden':'Sign in with Discord');
   assert.equal(await dialog.locator('#q610-guest').textContent(),language==='de'?'Als Gast fortfahren':'Continue as guest');
   assert.ok((await dialog.locator('#q610-discord').getAttribute('href')).includes('onboard='+language));
   assert.equal(await dialog.locator('#profileName,.theme-grid').count(),0);
   await dialog.locator('#q610-guest').click();
  }
  await dialog.locator('#profileName').waitFor();
  assert.equal(await dialog.locator('.profile-lang,.discord-login').count(),0);
  assert.equal(await dialog.locator('#profileTitle').textContent(),language==='de'?'Dein Spielerprofil':'Set up your player');
  if(oauth)assert.equal(await dialog.locator('#profileName').inputValue(),'Discord QA');
  else await dialog.locator('#profileName').fill('Guest QA');
  await dialog.locator('[data-profile-theme=light]').click();
  await dialog.locator('#profileDuration').selectOption('30');
  await dialog.locator('#profileForm button[type=submit]').click();
  await dialog.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>document.documentElement.lang),language);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('kiez-profile')).duration),30);
  if(oauth){await page.waitForFunction(()=>!sessionStorage.getItem('qh:onboarding:discord'));assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('kiez-profile')).name),'Discord QA')}
  assert.deepEqual(errors,[]);
  console.log(width+'px '+language+' '+entry+': '+(oauth?'mocked Discord return':'guest onboarding')+' passed');
  await page.close();
 }
}finally{await browser.close()}
