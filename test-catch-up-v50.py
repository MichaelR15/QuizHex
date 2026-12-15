"""Check the cumulative update announcement with the actual assembled frontend."""
from pathlib import Path
import json,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent/'public'
html=(root/'index.html').read_text()
html=re.sub(r'<script src="([^"<>]+)"></script>',lambda m:'<script>'+(root/m.group(1).lstrip('/')).read_text().replace('</script','<\\/script')+'</script>',html)
html=re.sub(r'<link rel="stylesheet" href="([^"<>]+)">',lambda m:'<style>'+(root/m.group(1).lstrip('/')).read_text()+'</style>',html)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,lang,theme in [(1440,'en','midnight'),(390,'en','midnight'),(320,'de','light')]:
  page=b.new_page(viewport={'width':width,'height':900},reduced_motion='reduce',has_touch=width<500,is_mobile=width<500)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_default_timeout(5000)
  storage={'kiez-profile':json.dumps({'name':'QA Player','language':lang,'motion':'reduced','sound':False}),'kiez-lang':lang,'kiez-theme':theme,'qc:last-major-update':'10'}
  setup='<script>const mockStore=new Map(Object.entries('+json.dumps(storage)+'));const stub={getItem:k=>mockStore.get(k)||null,setItem:(k,v)=>mockStore.set(k,String(v)),removeItem:k=>mockStore.delete(k)};Object.defineProperty(window,"localStorage",{value:stub});Object.defineProperty(window,"sessionStorage",{value:{...stub}});window.fetch=async()=>new Response(JSON.stringify({rooms:[],quizzes:[],profile:null,configured:true,ok:true}),{headers:{"Content-Type":"application/json"}});</script>'
  page.set_content(html.replace('<head>','<head>'+setup,1),wait_until='domcontentloaded');page.wait_for_timeout(400)
  dialog=page.locator('#q30Update');assert not dialog.is_visible();page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  link=page.locator('.q30-footer-link');assert link.count()==1 and 'V50' in link.inner_text();link.click();assert dialog.is_visible();assert dialog.locator('.q30-feature').count()==14;assert dialog.locator('.q30-history').count()==2;assert dialog.locator('.q30-history-list dt').count()==18;assert not dialog.locator('.discord-login').count()
  assert ('das große Update' if lang=='de' else 'the big catch-up') in dialog.locator('.q30-title').inner_text()
  for i in range(2):
   item=dialog.locator('.q30-history').nth(i);item.locator('summary').click();assert item.get_attribute('open') is not None
  assert dialog.evaluate('(el)=>el.scrollWidth-el.clientWidth')<=2
  assert dialog.locator('.q30-history-list dd').last.inner_text()
  dialog.locator('.q30-close').click();assert not dialog.is_visible();assert page.evaluate("localStorage.getItem('qc:last-major-update')")=='50';link.click();assert dialog.is_visible();assert not errors,errors
  print(f'{width}px / {lang} / {theme}: 14 highlights, 14 history groups, 4 pack batches, open/close/reopen passed')
  page.close()
 b.close()
