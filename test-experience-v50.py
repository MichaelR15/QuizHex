"""Browser interaction test using real engine-shaped fixtures, no external auth."""
from pathlib import Path
import json,re,subprocess
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent/'public'
fixture=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {fresh as pf,view as pv} from './lib/progression.js';import {fresh as cf,overview as cv} from './lib/career.js';const p=pf('test',Date.now());p.coins=1250;const c=cf('test');c.xp=4560;console.log(JSON.stringify({progress:pv(p,Date.now()),career:cv(c,{games:12,wins:5,questions:120,correct:90})}));"],cwd=root.parent))
html=(root/'index.html').read_text()
html=re.sub(r'<script src="([^"<>]+)"></script>',lambda m:'<script>'+(root/m.group(1).lstrip('/')).read_text().replace('</script','<\\/script')+'</script>',html)
html=re.sub(r'<link rel="stylesheet" href="([^"<>]+)">',lambda m:'<style>'+(root/m.group(1).lstrip('/')).read_text()+'</style>',html)
checks=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,lang,theme in [(1440,'en','midnight'),(390,'en','midnight'),(320,'de','light')]:
  page=browser.new_page(viewport={'width':width,'height':900},reduced_motion='reduce',has_touch=width<500,is_mobile=width<500)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_default_timeout(6000)
  # Signed-in identity and API fixtures are deliberately synthetic.
  profile={'publicId':'test-public-id','discordName':'test','displayName':'QA Player','created':1700000000000,'country':'GB','stats':{'games':12,'wins':5,'questions':120,'correct':90,'xp':500,'level':2,'byPack':{},'badges':[]},'history':[]}
  setup='<script>const mockStore=new Map(Object.entries('+json.dumps({'kiez-profile':json.dumps({'name':'QA Player','language':lang,'motion':'reduced','sound':False}),'kiez-lang':lang,'kiez-theme':theme,'qc:last-major-update':'99'})+'));const localStub={getItem:k=>mockStore.get(k)||null,setItem:(k,v)=>mockStore.set(k,String(v)),removeItem:k=>mockStore.delete(k)};Object.defineProperty(window,"localStorage",{value:localStub});Object.defineProperty(window,"sessionStorage",{value:{...localStub}});window.qaFixture='+json.dumps(fixture)+';window.qaAccount='+json.dumps(profile)+';window.qaCalls=[];window.fetch=async(u,o)=>{let url=String(u);qaCalls.push(url);let j=url.includes("progression=1")?{progress:qaFixture.progress}:url.includes("career=1")?{career:qaFixture.career}:url.startsWith("/api/account")?{profile:qaAccount,configured:true}:{rooms:[],quizzes:[],friends:[],entries:[],ok:true};return new Response(JSON.stringify(j),{headers:{"Content-Type":"application/json"}})};</script>'
  page.set_content(html.replace('<head>','<head>'+setup,1),wait_until='domcontentloaded');page.locator('#q50-wallet').wait_for(state='visible');page.wait_for_timeout(350);page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  assert page.locator('.qc-home-nav [role=tab]').count()==3
  assert page.locator('#q50-wallet .q50-wallet-amount').inner_text() in ('1,250','1.250')
  page.locator('#accountBtn').click();page.locator('.q50-overview').wait_for(state='visible')
  assert page.locator('[data-metric=level] strong').inner_text()=='23'
  assert page.locator('[data-metric=coins] strong').inner_text() in ('1,250','1.250')
  assert page.locator('.q25-xp-row').is_hidden()
  assert page.locator('.q25-win-stage strong').inner_text()=='5'
  assert page.locator('.q25-ring strong').inner_text()=='75%'
  assert page.locator('#landing').evaluate('(e)=>Math.max(e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth-innerWidth)')<=2
  page.screenshot(path=str(root.parent/f'qa-v50-profile-{width}.png'),full_page=True)
  page.locator('.q50-shortcuts button').last.click();page.locator('#q50-settings').wait_for(state='visible');assert page.locator('[data-qc-tab=profile]').get_attribute('aria-selected')=='true';assert page.locator('[data-qc-tab=profile]').get_attribute('aria-controls')=='q50-settings';page.locator('.q50-back').click();assert page.locator('.q50-overview').is_visible()
  page.locator('#q50-wallet').click();page.locator('#q39Progress').wait_for(state='visible');page.wait_for_timeout(150);assert page.locator('#q39Progress .q39-balance').is_visible();page.evaluate("document.querySelector('#q39Progress').close()")
  page.evaluate("qaFixture.progress.coins=1230; window.dispatchEvent(new CustomEvent('quizhex:wallet',{detail:{profile:cloudProfile,progress:qaFixture.progress}}))");page.wait_for_timeout(80);assert page.locator('[data-metric=coins] strong').inner_text() in ('1,230','1.230')
  page.locator('[data-qc-tab=discover]').click();assert page.locator('.q47-create-row > button').count()>=3;assert page.locator('.qc-pack:visible').count()==12
  assert page.locator('#landing').evaluate('(e)=>Math.max(e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth-innerWidth)')<=2
  page.evaluate("cloudProfile=null;accountButtonUpdate();window.dispatchEvent(new CustomEvent('quizhex:wallet',{detail:{profile:qaAccount,progress:qaFixture.progress}}))");page.wait_for_timeout(120);assert page.locator('#q50-wallet').is_hidden();assert not errors,errors
  checks.append({'width':width,'language':lang,'theme':theme,'navigation':True,'wallet':True,'career':True,'shop':True,'wallet_update':True,'logout_clears':True,'discover':True,'errors':errors});page.close()
 browser.close()
print(json.dumps(checks,indent=2))
