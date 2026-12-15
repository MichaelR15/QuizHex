import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
const root=path.resolve('public'),exe=await chromium.executablePath();
for(const width of process.env.QUIZHEX_SMOKE==='1'?[390]:[1440,390,320]){
const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args});
try{
const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[],writes=[];
page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA',language:'en',motion:'reduced',sound:false}));localStorage.setItem('kiez-lang','en');localStorage.setItem('kiez-theme','light');localStorage.setItem('qc:last-major-update','99')});
const career={rank:{name:['Gold','Gold'],color:'#e9b948',index:3,level:16,prestige:0,xp:3100,cycleXp:3100,eligible:false},totals:{games:12,wins:5,correct:60,unknownCorrect:0,questions:100},skill:{rating:65,accuracy:60,consistency:70,averageMs:3200,expertise:40,sample:100},modes:{classic:{games:12,wins:5,questions:100,correct:60}},topics:{science:{tier:2,questions:50,accuracy:70}},rivals:[{name:'Tester',games:2,wins:1,losses:1,ties:0}],achievements:[{id:'first',name:['First win','Erster Sieg'],earned:true}],showcase:[],publish:false};
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname==='/api/health'&&u.searchParams.has('career')){const b=r.request().postDataJSON();if(b.action==='showcase'){writes.push(b);career.showcase=b.ids;career.publish=b.publish}return r.fulfill({json:{career}})}if(u.pathname.startsWith('/api/'))return r.fulfill({json:{rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404,body:''})});
await page.goto('https://quizhex.vercel.app/v60.html');await page.waitForFunction(()=>!!window.QuizHexV603);await page.locator('.q603-home-tools').waitFor();
await page.locator('.q603-home-tools button').filter({hasText:'What’s new'}).click();await page.locator('#q30Update[open]').waitFor();assert.ok(await page.locator('#q30Update .q30-feature').count()>=14);await page.locator('#q30Update .q30-close').click();
await page.locator('#q60-nav [data-route=profile]').click();await page.locator('#q60-view .player').waitFor();assert.equal(await page.locator('.q603-profile-tools').count(),0);await page.locator('#q60-view').getByRole('button',{name:'View progress',exact:true}).click();await page.locator('#q601 .q620-local-stats').waitFor();assert.equal(await page.locator('#q601 .q620-stat').count(),4);assert.equal(await page.locator('#q601').getByRole('button',{name:/Bookmarks/}).count(),1);await page.locator('#q601').getByRole('button',{name:'Back',exact:true}).click();
await page.evaluate(()=>QuizHexV603.openCareer());await page.locator('#q601').getByText('Your verified career',{exact:true}).waitFor();await page.evaluate(()=>QuizHexV60Workspaces.close());
await page.evaluate(()=>{cloudProfile={displayName:'QA Signed In',publicId:'0123456789abcdef0123456789abcdef'};window.dispatchEvent(new CustomEvent('quizhex:career',{detail:{profile:cloudProfile,career:null}}))});await page.locator('#q60-view .identity h2').getByText('QA Signed In',{exact:true}).waitFor();await page.evaluate(()=>QuizHexV603.openCareer());
await page.locator('#q601 .q603-rank-hero').waitFor();await page.locator('[data-career-tab=ranks]').click();assert.equal(await page.locator('.q603-rank-tile').count(),10);assert.equal(await page.locator('.q603-rank-tile[data-current=true]').getAttribute('data-rank'),'3');
await page.locator('[data-career-tab=mastery]').click();await page.locator('#q601').getByText('Skilled',{exact:true}).waitFor();await page.locator('[data-career-tab=rivals]').click();await page.locator('#q601').getByText('Tester',{exact:true}).waitFor();
await page.locator('[data-career-tab=badges]').click();await page.locator('#q601').getByRole('checkbox',{name:'First win'}).check();await page.locator('[data-career-tab=ranks]').click();assert.equal(await page.locator('.q603-rank-tile[data-unlocked=true]').count(),4);await page.locator('[data-career-tab=badges]').click();assert.ok(await page.locator('#q601').getByRole('checkbox',{name:'First win'}).isChecked());await page.locator('#q601').getByRole('button',{name:'Save showcase'}).click();await page.waitForTimeout(100);assert.deepEqual(writes.at(-1),{action:'showcase',ids:['first'],publish:false});
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));assert.deepEqual(errors,[]);console.log(width+'px: announcement, profile tools, career rank gallery, mastery, rivals and showcase API contract passed');
}finally{await browser.close()}
}
