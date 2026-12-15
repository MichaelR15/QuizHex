import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright-core';
const root=path.resolve('public'),exe=await chromium.executablePath();
for(const width of [1440,390,320]){
const browser=await pw.launch({executablePath:exe,headless:true,args:chromium.args});
try{
const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[],writes=[];
page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
await page.addInitScript(()=>{localStorage.setItem('kiez-profile',JSON.stringify({name:'QA',language:'en',motion:'reduced',sound:false}));localStorage.setItem('kiez-lang','en');localStorage.setItem('kiez-theme','light');localStorage.setItem('qc:last-major-update','99')});
const id='1234567890abcdef1234567890abcdef',other='aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',myId='bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const social={public:true,publicId:myId,friends:[{id,name:'Alice',avatar:'A',state:'incoming',dailyScore:null},{id:other,name:'Bob',avatar:'B',state:'accepted',dailyScore:8,challenge:{score:7}}]};
await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.pathname==='/api/community'){if(r.request().method()==='POST'){const b=r.request().postDataJSON();writes.push(b);if(b.action==='accept')social.friends.find(f=>f.id===b.id).state='accepted';if(b.action==='remove')social.friends=social.friends.filter(f=>f.id!==b.id);if(b.action==='request')social.friends.push({id:b.id,name:'New friend',state:'outgoing'})}return r.fulfill({json:social})}if(u.pathname.startsWith('/api/'))return r.fulfill({json:{rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[],drafts:{},collections:{},ok:true}});const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404,body:''})});
await page.goto('https://quizhex.vercel.app/v60.html');await page.waitForFunction(()=>!!window.QuizHexV604);
await page.locator('#q60-view .hero button').filter({hasText:'Create room'}).click();await page.locator('#q60-room[open]').waitFor();assert.equal(await page.locator('#q60-room details').isVisible(),false);await page.locator('#q60-room input[value=classic]').check();await page.locator('#q60-room summary').click();const duration=page.locator('#q60-room select');assert.ok(await duration.locator('option').count()>1);await page.keyboard.press('Escape');
await page.locator('#q60-nav [data-route=social]').click();await page.locator('#q60-view button').filter({hasText:'Manage friends'}).click();await page.locator('#q601').getByText('Play with your friends',{exact:true}).waitFor();await page.evaluate(()=>QuizHexV60Workspaces.close());
await page.evaluate(()=>{cloudProfile={displayName:'QA',publicId:'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'};QuizHexV604.openFriends()});
await page.locator('.q604-friends [data-friend-id]').first().waitFor();await page.locator('[data-friend-filter=incoming]').click();assert.equal(await page.locator('.q604-friends [data-friend-id]').count(),1);await page.locator('.q604-friends button').filter({hasText:'Accept'}).click();await page.waitForFunction(()=>document.querySelector('[data-friend-filter=incoming]')?.textContent.includes('(0)'));assert.deepEqual(writes.at(-1),{action:'accept',id});
await page.locator('[data-friend-filter=accepted]').click();await page.locator('#q601 input[type=search]').fill('Bob');assert.equal(await page.locator('.q604-friends [data-friend-id]').count(),1);await page.locator('.q604-friend-actions button').filter({hasText:'Challenge'}).click();await page.locator('#q601 .ws-message').getByText('Challenge sent!',{exact:true}).waitFor();assert.deepEqual(writes.at(-1),{action:'challenge',id:other});
await page.locator('#q601 input[aria-label="Public profile link or ID"]').fill('cccccccccccccccccccccccccccccccc');await page.locator('#q601 button').filter({hasText:'Send request'}).click();await page.waitForFunction(()=>document.querySelector('[data-friend-filter=outgoing]')?.textContent.includes('(1)'));assert.equal(writes.at(-1).action,'request');
await page.locator('#q60-nav [data-route=home]').click();await page.locator('#q60-view .hero').waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));assert.deepEqual(errors,[]);console.log(width+'px: room timer controls, guest and signed-in friend workflows, filters, accept/challenge/request and navigation passed');
}finally{await browser.close()}
}
