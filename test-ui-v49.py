from pathlib import Path
import json,mimetypes,re
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent/'public';checks=[]
mock={'rooms':[],'profile':None,'configured':True,'quizzes':[],'friends':[],'entries':[],'drafts':{},'collections':{},'ok':True}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height,lang,theme in [(1440,900,'en','midnight'),(390,844,'en','midnight'),(320,700,'en','midnight'),(390,844,'de','light')]:
  page=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce',has_touch=width<500,is_mobile=width<500)
  errors=[];loaded=set();page.on('pageerror',lambda e:errors.append(str(e)));page.set_default_timeout(5000)
  html=(root/'index.html').read_text()
  def script(m):
   file=root/m.group(1).lstrip('/');loaded.add(m.group(1));return '<script>'+file.read_text().replace('</script','<\\/script')+'</script>' if file.is_file() else ''
  def style(m):
   file=root/m.group(1).lstrip('/');loaded.add(m.group(1));return '<style>'+file.read_text()+'</style>' if file.is_file() else ''
  html=re.sub(r'<script src="([^"<>]+)"></script>',script,html);html=re.sub(r'<link rel="stylesheet" href="([^"<>]+)">',style,html)
  setup='<script>const mockStore=new Map(Object.entries('+json.dumps({'kiez-profile':json.dumps({'name':'QA Player','language':lang,'motion':'reduced','sound':False}),'kiez-lang':lang,'kiez-theme':theme,'qc:last-major-update':'99'})+'));const localStub={getItem:k=>mockStore.get(k)||null,setItem:(k,v)=>mockStore.set(k,String(v)),removeItem:k=>mockStore.delete(k)};Object.defineProperty(window,"localStorage",{value:localStub});Object.defineProperty(window,"sessionStorage",{value:{...localStub}});window.fetch=async()=>new Response(JSON.stringify('+json.dumps(mock)+'),{headers:{"Content-Type":"application/json"}});</script>'
  page.set_content(html.replace('<head>','<head>'+setup,1),wait_until='domcontentloaded');page.locator('.q47-home').wait_for();page.wait_for_timeout(200);page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  assert '/core.js' in loaded and '/core.css' in loaded, loaded
  def fit(name,selector):
   e=page.locator(selector).last;e.wait_for(state='visible');page.wait_for_timeout(60)
   overflow=e.evaluate('(e)=>Math.max(e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth-innerWidth)')
   checks.append({'width':width,'lang':lang,'theme':theme,'screen':name,'overflow':overflow});assert overflow<=2,checks[-1]
  fit('Play','#landing');assert page.locator('#code').get_attribute('maxlength')=='8'
  page.locator('[data-qc-tab=discover]').click();fit('Discover','#landing');assert page.locator('.qc-pack:visible').count()==12
  page.get_by_label('Topic category' if lang=='en' else 'Themenkategorie').select_option('transport');assert page.locator('.qc-pack:visible').count()==6
  for tab in ['profile','settings']:
   (page.locator('[data-qc-tab=profile]') if tab=='profile' else page.locator('.q50-shortcuts button').last).click();fit(tab,'#landing')
  for name,code in [('player settings','openProfile(false)'),('conquest','q32Config()'),('arcade','QuizHexArcade.open()'),('interactive','QuizHexInteractive.open()'),('hub','QuizHexHub.open()'),('studio','QuizHexStudioV42.open()'),('career','QuizHexCareer.open()'),('rewards','QuizHexProgress.open()'),('support','QuizHexSupport.open()'),('map editor','QuizHexWorlds.editor()'),('presentation','QuizHexPresentation.openSettings()'),('free','Q46Free.open()')]:
   page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close());"+code);fit(name,'dialog[open]')
  assert not errors,errors
  page.close()
 browser.close()
print(json.dumps({'checks':checks,'passed':len(checks),'uncaughtErrors':0},indent=2))
