from pathlib import Path
import json
root=Path(__file__).resolve().parent/'data'
meta={
'hamburg':['HAM','Hamburg','Hamburg','The port, city history, transport and landmarks.','Hafen, Stadtgeschichte, Verkehr und Sehenswürdigkeiten.'],
'scotland':['SCO','Scotland','Schottland','Landscapes, cities, history, islands and traditions.','Landschaften, Städte, Geschichte, Inseln und Traditionen.'],
'video-games':['GAME','Video games','Videospiele','Game history, characters, genres and mechanics.','Spielegeschichte, Figuren, Genres und Spielmechaniken.'],
'roblox':['RBX','Roblox','Roblox','Experiences, Studio, Luau and development concepts.','Erlebnisse, Studio, Luau und Entwicklungskonzepte.'],
'music':['MUS','Music','Musik','Artists, instruments, genres and music theory.','Künstler, Instrumente, Genres und Musiktheorie.'],
'films-television':['FILM','Films & television','Film und Fernsehen','Films, TV series, directors and screen production.','Filme, Serien, Regie und Filmproduktion.'],
'food-drink':['FOOD','Food & drink','Essen und Getränke','World cuisines, ingredients and cooking methods.','Küchen der Welt, Zutaten und Garmethoden.'],
'space-astronomy':['SPACE','Space & astronomy','Weltraum und Astronomie','Planets, stars, missions and astronomical concepts.','Planeten, Sterne, Raumfahrtmissionen und Astronomie.'],
'animals-nature':['NAT','Animals & nature','Tiere und Natur','Animals, plants, habitats and ecology.','Tiere, Pflanzen, Lebensräume und Ökologie.'],
'internet-culture':['WEB','Internet culture','Internetkultur','Memes, online communities, slang and web history.','Memes, Online-Communitys, Internetsprache und Webgeschichte.']}
refs={'hamburg':'https://www.hamburg.com/visitors/sights','scotland':'https://www.visitscotland.com/things-to-do/attractions','video-games':'https://www.moma.org/magazine/articles/798','roblox':'https://create.roblox.com/docs','music':'https://www.britannica.com/art/music','films-television':'https://www.bfi.org.uk/','food-drink':'https://www.britannica.com/topic/cooking','space-astronomy':'https://science.nasa.gov/','animals-nature':'https://www.nhm.ac.uk/discover.html','internet-culture':'https://knowyourmeme.com/memes/cultures/the-internet'}
def source(k,i):
    if k=='scotland' and i in [1,2,12,19,20,21,22,24,25,26,27,35,38]:return 'https://www.visitscotland.com/places-to-go/highlands' if i in [1,2,12,21,22,26,27] else 'https://www.visitscotland.com/'
    if k=='roblox' and i==38:return 'https://create.roblox.com/docs/studio/testing-modes'
    if k=='roblox' and i>=14:return 'https://create.roblox.com/docs/reference/engine'
    if k=='music' and i in [6,7,13,19,20,22,26,28,29,30,31,32,34,35,38,39]:return 'https://www.musictheory.net/lessons'
    if k=='films-television' and i==32:return 'https://www.oscars.org/oscars/ceremonies/2020'
    if k=='space-astronomy' and i in [0,1,2,3,4,7,8,9,15,16,17,18,19,23,24,25,33,37]:return 'https://science.nasa.gov/solar-system/'
    if k=='internet-culture' and i in [14,28,29,39]:return 'https://home.cern/science/computing/the-birth-of-the-web/short-history-web/'
    if k=='internet-culture' and i==30:return 'https://web.archive.org/'
    if k=='internet-culture' and i in [15,31,32,33,34,35]:return 'https://developer.mozilla.org/en-US/docs/Glossary'
    return refs[k]
bank={}
for k,m in meta.items():
    rows=[]
    for i,line in enumerate((root/'v45'/f'{k}.txt').read_text().splitlines()):
        e,d,*opts=line.split('|'); assert len(opts)==4,(k,i,line)
        pairs=[v.split('/',1) if '/' in v else [v,v] for v in opts]
        en,de=map(list,zip(*pairs))
        assert len(set(en))==len(set(de))==4 and all(en) and all(de) and e and d,(k,i,line)
        rows.append({'category':m[1],'difficulty':'easy' if i<14 else 'medium' if i<28 else 'hard','kind':'single','keys':[0],'text':e,'options':en,'de':{'text':d,'options':de,'explanation':de[0]},'explanation':en[0],'source':source(k,i)})
    assert len(rows)==40 and len({r['text'] for r in rows})==len({r['de']['text'] for r in rows})==40,k
    bank[k]=rows
for name,data in [('official-v45',bank),('official-v45-meta',meta)]: (root/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
print('V45: 400 bilingual questions generated')
