from pathlib import Path
from babel import Locale
import json, random
root=Path(__file__).resolve().parent/'data'; inp=root/'v44'
meta={
'german-railways':['DB','German railways','Deutsche Eisenbahnen','Train types, stations, railway terminology and systems.','Zuggattungen, Bahnhöfe, Begriffe und Bahntechnik.'],
'computer-science':['IT','Computer science & IT','Informatik und IT','Hardware, programming, networking and databases.','Hardware, Programmierung, Netzwerke und Datenbanken.'],
'cybersecurity':['SEC','Cybersecurity','Cybersicherheit','Defensive security, identity, privacy and incident response.','IT-Schutz, Identität, Datenschutz und Vorfallreaktion.'],
'science-technology':['SCI','Science & technology','Wissenschaft und Technik','Physics, chemistry, energy and engineering.','Physik, Chemie, Energie und Ingenieurwesen.'],
'emergency-services':['SOS','Emergency services','Einsatz- und Rettungsdienste','UK and German services, communications and equipment.','Britische und deutsche Einsatzdienste, Funk und Ausrüstung.'],
'medicine-biology':['MED','Medicine & human biology','Medizin und Humanbiologie','Anatomy, physiology, cells and immunity.','Anatomie, Physiologie, Zellen und Immunabwehr.'],
'world-flags':['FLAG','Flags of the world','Flaggen der Welt','Identify national flags from their appearance.','Nationalflaggen anhand ihres Aussehens erkennen.'],
'world-capitals':['CAP','World capitals','Hauptstädte der Welt','Match countries to their capitals.','Ländern ihre Hauptstädte zuordnen.'],
'guess-country':['GEO','Guess the country','Land erraten','Identify countries from landmark and geography clues.','Länder anhand von Sehenswürdigkeiten und geografischen Hinweisen erkennen.'],
'frankfurt':['FRA','Frankfurt','Frankfurt','Frankfurt am Main: sights, culture, transport and geography.','Frankfurt am Main: Sehenswürdigkeiten, Kultur, Verkehr und Geografie.']}
refs={
'german-railways':'https://int.bahn.de/en/trains/local-transport',
'computer-science':'https://www.ibm.com/think/topics',
'cybersecurity':'https://csrc.nist.gov/glossary',
'science-technology':'https://openstax.org/subjects/science',
'emergency-services':'https://www.jesip.org.uk/doctrine/',
'medicine-biology':'https://openstax.org/details/books/anatomy-and-physiology-2e',
'frankfurt':'https://frankfurt.de/english/discover-and-experience/sightseeing',
'world-flags':'https://www.crwflags.com/fotw/flags/',
'world-capitals':'https://unstats.un.org/unsd/demographic-social/products/dyb/',
'guess-country':'https://whc.unesco.org/en/list/'}
def bilingual(x):
    if '/' in x: return x.split('/',1)
    return [x,x]
def question(k, en, de, options, deopts, difficulty, source=None):
    assert len(options)==len(set(options))==len(deopts)==len(set(deopts))==4,(k,en,options,deopts)
    assert en and de and all(options) and all(deopts)
    return {'category':meta[k][1],'difficulty':difficulty,'kind':'single','keys':[0],'text':en,'options':options,'de':{'text':de,'options':deopts,'explanation':deopts[0]},'explanation':options[0],'source':source or refs[k]}
bank={k:[] for k in meta}
for k in meta:
    p=inp/(k+'.txt')
    if not p.exists():continue
    for i,line in enumerate(p.read_text().splitlines()):
        en,de,a,b,*d=line.split('|'); assert len(d)==3,(k,i,line)
        ds=[bilingual(x) for x in d]
        url=None
        if k=='emergency-services':
            if i<4 or i in [38,39]:url='https://www.gov.uk/guidance/999-and-112-the-uks-national-emergency-numbers' if i<2 else ('https://www.gov.uk/contact-police' if i==2 else ('https://111.nhs.uk/' if i==3 else 'https://www.bbk.bund.de/'))
            elif i==4:url='https://hmcoastguard.uk/'
            elif i in (5,20):url='https://rnli.org/'
            elif i==6:url='https://www.btp.police.uk/'
            elif i in (10,11,12,31,32):url='https://www.resus.org.uk/'
        if k=='german-railways' and i in (0,5):url='https://int.bahn.de/en/trains/long-distance-trains'
        if k=='cybersecurity' and i in (0,1,2,3,7,24,25,33):url='https://www.ncsc.gov.uk/collection/top-tips-for-staying-secure-online'
        bank[k].append(question(k,en,de,[a]+[x[0] for x in ds],[b]+[x[1] for x in ds], 'easy' if i<13 else 'medium' if i<27 else 'hard',url))
rows=[]; enloc=Locale('en'); deloc=Locale('de')
for line in (inp/'countries.txt').read_text().splitlines():
    code,cap,clue,declue,region=line.split('|'); name=[enloc.territories[code],deloc.territories[code]]; rows.append(dict(code=code,cap=bilingual(cap),clue=clue,declue=declue,region=region,name=name))
# Use local, deterministic distractors from the same geographical region. No external service needed at runtime.
rng=random.Random(4400)
for i,r in enumerate(rows):
    region=[v for v in rows if v['code']!=r['code'] and v['region']==r['region'] and v['cap'][0]!=r['cap'][0]]
    others=rng.sample(region,3); choices=[r]+others
    cn,dcn=r['name']; cap,dcap=r['cap']; code=r['code']; flag=''.join(chr(0x1F1E6+ord(c)-65) for c in code)
    diff='easy' if code in 'GB FR DE IT ES US CA BR JP CN IN AU NZ NO SE DK FI IE GR CH AT NL BE PT PL MX EG KR'.split() else 'hard' if code in 'BA ME MK GE AM AZ RW BW ZM MU GT BS GY PG WS BT BN KG UZ LA'.split() else 'medium'
    bank['world-flags'].append(question('world-flags',f'Which country uses this flag? {flag}',f'Welches Land verwendet diese Flagge? {flag}',[v['name'][0] for v in choices],[v['name'][1] for v in choices],diff,f'https://www.crwflags.com/fotw/flags/{code.lower()}.html'))
    if code=='ZA': e,d='What is the administrative capital of South Africa?','Wie heißt die Verwaltungshauptstadt Südafrikas?'
    elif code=='CH':e,d='Which city is Switzerland’s federal city (seat of government)?','Welche Stadt ist die Bundesstadt der Schweiz?'
    elif code=='NL':e,d='What is the constitutional capital of the Netherlands?','Wie heißt die verfassungsmäßige Hauptstadt der Niederlande?'
    elif code=='MY':e,d='What is Malaysia’s national capital (not its administrative centre)?','Wie heißt die nationale Hauptstadt Malaysias (nicht das Verwaltungszentrum)?'
    else:e,d=f'Which city is the capital of this country: {cn}?',f'Welche Stadt ist die Hauptstadt dieses Landes: {dcn}?'
    bank['world-capitals'].append(question('world-capitals',e,d,[v['cap'][0] for v in choices],[v['cap'][1] for v in choices],diff))
    bank['guess-country'].append(question('guess-country',f'In which country would you find {r["clue"]}?',f'In welchem Land befindet sich diese Sehenswürdigkeit: {r["declue"]}?',[v['name'][0] for v in choices],[v['name'][1] for v in choices],diff))
for k,rs in bank.items():
    assert len(rs)>=40 and len({r['text'] for r in rs})==len(rs) and len({r['de']['text'] for r in rs})==len(rs)
    print(k,len(rs))
(root/'official-v44.json').write_text(json.dumps(bank,ensure_ascii=False,indent=2)+'\n')
(root/'official-v44-meta.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
