from pathlib import Path
from playwright.sync_api import sync_playwright
import json, re
root=Path(__file__).resolve().parent/'public'
bank=json.loads((root.parent/'data/official-v44.json').read_text());meta=json.loads((root.parent/'data/official-v44-meta.json').read_text())
# Mock API fixture mirrors real shuffled-bank contract; validate flag DOM and image path, not generated SVG artwork.
fixture={k:[{**v[0],'correct':0}] for k,v in bank.items()}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'],headless=True)
    page=b.new_page(viewport={'width':390,'height':844},reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_default_timeout(5000)
    import base64
    html=(root/'index.html').read_text()
    def inline(m):
        f=root/m.group(1).lstrip('/')
        if not f.is_file():return ''
        data=f.read_text()
        for mod in ['studio-source-v42.mjs','creator-io-v43.mjs']:
            uri='data:text/javascript;base64,'+base64.b64encode((root/mod).read_bytes()).decode();data=data.replace("import('/"+mod+"')",'import('+json.dumps(uri)+')')
        return '<script>'+data.replace('</script','<\\/script')+'</script>'
    html=re.sub(r'<script src="([^"<>]+)"></script>',inline,html)
    html=re.sub(r'<link rel="stylesheet" href="([^"<>]+)">',lambda m:'<style>'+(root/m.group(1).lstrip('/')).read_text()+'</style>' if (root/m.group(1).lstrip('/')).is_file() else '',html)
    setup="""<script>const store=new Map([['kiez-profile',JSON.stringify({name:'QA',language:'en',motion:'reduced',sound:false})],['qc:last-major-update','44']]);const stub={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};Object.defineProperty(window,'localStorage',{value:stub});Object.defineProperty(window,'sessionStorage',{value:{...stub}});const testPacks=FIXTURE;window.fetch=async(url,opts={})=>{const path=String(url),qs=new URLSearchParams(path.split('?')[1]||''),k=qs.get('pack');let x={rooms:[],profile:null,configured:true,quizzes:[],friends:[],entries:[]};if(path.includes('/api/experience')&&testPacks[k])x={questions:testPacks[k]};return new Response(JSON.stringify(x),{headers:{'Content-Type':'application/json'}})};</script>""".replace('FIXTURE',json.dumps(fixture))
    html=html.replace('<head>','<head>'+setup,1)
    page.set_content(html,wait_until='domcontentloaded');page.wait_for_function('!!window.Q43Creator');page.wait_for_timeout(150)
    page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
    assert page.evaluate('(keys)=>packKeys.filter(k=>keys.includes(k))',list(meta))==list(meta)
    for lang in ['en','de']:
        page.evaluate('(l)=>{lang=l}',lang)
        for k,labels in meta.items():
            assert page.evaluate('(k)=>packName(k)',k)==labels[1 if lang=='en' else 2],(k,lang)
            assert page.evaluate('(k)=>qcPackTitle(k)',k)==labels[1 if lang=='en' else 2]
        page.evaluate("q17Start('world-flags','normal','mixed')")
        page.locator('.q17-dialog .qtext.q44-flag-question .q25-flag img').wait_for(state='attached')
        assert page.locator('.q17-dialog .qtext').inner_text().startswith('Which country' if lang=='en' else 'Welches Land')
        assert page.locator('.q17-dialog .qtext img').get_attribute('src')=='/emoji/1f1ec-1f1e7.svg'
        page.evaluate('q17Answer(0)');page.locator('.q17-dialog a[href="'+fixture['world-flags'][0]['source']+'"]').wait_for()
        assert page.locator('.q17-dialog').evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
        page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
    assert not errors,errors
    print('V44 mobile Chromium: ten English/German pack labels, flag question DOM and asset path (artwork not loaded), answer reveal/source link, no dialog overflow or uncaught page errors.')
    b.close()
