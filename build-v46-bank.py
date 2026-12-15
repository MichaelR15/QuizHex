from pathlib import Path
import json
root=Path(__file__).resolve().parent/'data'
meta={
'everyday-practical':['LIFE','Everyday practical knowledge','Praktisches Alltagswissen','Shopping, measurements, travel, digital skills and household tools.','Einkaufen, Maße, Reisen, digitale Fähigkeiten und Haushaltswerkzeuge.'],
'extreme-general':['EXPERT','Extremely difficult general knowledge','Extrem schwieriges Allgemeinwissen','Challenging history, science, culture, geography and logic.','Anspruchsvolle Geschichte, Naturwissenschaften, Kultur, Geografie und Logik.']}
refs={
'math':'https://www.khanacademy.org/math/arithmetic', 'units':'https://www.nist.gov/pml/owm/metric-si/si-units', 'tools':'https://www.britannica.com/technology/hand-tool', 'fire':'https://www.gov.uk/government/publications/make-your-home-safe-from-fire/fire-safety-in-the-home-accessible-version', 'money':'https://www.moneyhelper.org.uk/en/everyday-money/budgeting', 'maps':'https://www.ordnancesurvey.co.uk/', 'home':'https://www.britannica.com/technology/home-appliance', 'digital':'https://edu.gcfglobal.org/en/topics/computers/', 'chem':'https://www.rsc.org/periodic-table', 'space':'https://science.nasa.gov/solar-system/', 'literature':'https://www.britannica.com/art/literature', 'geo':'https://www.britannica.com/science/geography', 'music':'https://www.britannica.com/art/music', 'bio':'https://openstax.org/details/books/biology-2e', 'history':'https://www.britannica.com/topic/history', 'language':'https://www.britannica.com/science/linguistics', 'art':'https://www.britannica.com/art/visual-arts', 'physics':'https://openstax.org/details/books/university-physics-volume-3', 'earth':'https://www.usgs.gov/', 'film':'https://www.bfi.org.uk/'}
# Narrower references for selected questions. Other links are further reading, not individual fact-check certificates.
specific={('extreme-general',1):'https://science.nasa.gov/neptune/moons/triton/',('extreme-general',10):'https://www.nationalgallery.org.uk/paintings/hans-holbein-the-younger-the-ambassadors',('extreme-general',24):'https://science.nasa.gov/saturn/moons/titan/',('extreme-general',20):'https://whc.unesco.org/en/list/18/',('extreme-general',8):'https://whc.unesco.org/en/list/377/',('extreme-general',37):'https://global.jaxa.jp/projects/sas/hayabusa2/',('extreme-general',42):'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions/Quantifiers',('everyday-practical',32):'https://developer.mozilla.org/en-US/docs/Glossary/HTTPS',('everyday-practical',38):'https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types'}
bank={}
for k,m in meta.items():
    rows=[]
    for i,line in enumerate((root/'v46'/f'{k}.txt').read_text().splitlines()):
        en,de,*rest=line.split('|');assert len(rest)==5,(k,i,line)
        *options,ref=rest
        pairs=[v.split('/',1) if '/' in v and 'km/h' not in v else [v,v] for v in options]
        eo,do=map(list,zip(*pairs));assert len(set(eo))==len(set(do))==4 and all(eo) and all(do),(k,i)
        source=specific.get((k,i),refs[ref]);rows.append({'category':m[1],'difficulty':'easy' if i<17 else 'medium' if i<34 else 'hard','kind':'single','keys':[0],'text':en,'options':eo,'de':{'text':de,'options':do,'explanation':do[0]},'explanation':eo[0],'source':source})
    assert len(rows)==50 and len({r['text'] for r in rows})==len({r['de']['text'] for r in rows})==50,k
    bank[k]=rows
for name,data in [('official-v46',bank),('official-v46-meta',meta)]: (root/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
print('V46: 100 bilingual questions generated')
