const fs=require('node:fs');
const bank=JSON.parse(fs.readFileSync('data/official-v44.json','utf8')),meta=JSON.parse(fs.readFileSync('data/official-v44-meta.json','utf8')),prev=JSON.parse(fs.readFileSync('data/official-v43-meta.json','utf8')),keys=Object.keys(bank),json=JSON.stringify,add=keys.map(k=>`,'${k}'`).join('');
const old=Object.keys(prev).map(k=>`,'${k}'`).join(''),base="'berlin','uk','norfolk','manchester','london','europe','world','german','culture','transport','general','mixed'";
const colours=['#a23235','#346aab','#4b458d','#287a71','#b44e39','#ad416b','#3d689b','#7c5cad','#137c72','#7445a1'];
const en=Object.values(prev).map(m=>json(m[1])).join(','),de=Object.values(prev).map(m=>json(m[2])).join(',');
const edits={
'api/game.js':[["const packKeys=['berlin','uk','norfolk','manchester',...Object.keys(expandedPacks),'mixed','custom'];",`/* Q44_OFFICIAL */ Object.assign(expandedPacks,${json(bank)});const packKeys=['berlin','uk','norfolk','manchester',...Object.keys(expandedPacks),'mixed','custom'];`]],
'lib/accounts.js':[[base+",'custom','f1'"+old,base+",'custom','f1'"+old+add]],
'lib/conquest-v33.js':[[base+",'f1'"+old,base+",'f1'"+old+add]],
'public/index.html':[
[base+",'f1'"+old+'],packName=',base+",'f1'"+old+add+'],packName='],
["'Mixed packs','Formula 1',"+en+"],single:","'Mixed packs','Formula 1',"+en+','+keys.map(k=>json(meta[k][1])).join(',')+"],single:"],
["'Gemischte Themen','Formel 1',"+de+"],single:","'Gemischte Themen','Formel 1',"+de+','+keys.map(k=>json(meta[k][2])).join(',')+"],single:"],
['const qcPacks={','const qcPacks={\n'+keys.map(k=>json(k)+':'+json(meta[k])+',').join('\n')+'\n'],
['const q20Pal={','const q20Pal={'+keys.map((k,i)=>json(k)+':'+json([colours[i],colours[i],meta[k][0]])+',').join('')],
['</head>','<!-- Q44_FLAGS --><style>.q44-flag-question .q25-flag{font-size:2.25em;vertical-align:middle;margin-inline:.15em}.q44-flag-question .q25-flag img{width:1.5em;height:1em;object-fit:contain}</style></head>'],
['<script src="/creator-v43.js"></script></body>','<script src="/creator-v43.js"></script><script src="/packs-v44.js"></script></body>']
]};
const reset=process.argv[2]==='reset';
for(const [f,changes] of Object.entries(edits)){let s=fs.readFileSync(f,'utf8');for(const [a,b] of reset?[...changes].reverse():changes){const from=reset?b:a,to=reset?a:b;if(reset){if(s.includes(from))s=s.replace(from,to)}else if(!s.includes(to)){if(!s.includes(from))throw Error('V44 missing anchor: '+f+' '+from.slice(0,130));s=s.replace(from,to)}}fs.writeFileSync(f,s)}
for(const f of ['lib/support.js','public/support-v35.js']){let s=fs.readFileSync(f,'utf8');const a=reset?'44':'43',b=reset?'43':'44';s=s.replaceAll(`VERSION='${a}.0.0'`,`VERSION='${b}.0.0'`).replaceAll(`'QuizHex V${a}'`,`'QuizHex V${b}'`);fs.writeFileSync(f,s)}
if(reset)process.exit(0);
const r=JSON.parse(fs.readFileSync('ROADMAP.json','utf8'));r.version='44.0.0';r.batch11={ids:[99,100,101,102,103,104,105,106,107,108],status:'integration candidate',questions:Object.fromEntries(keys.map(k=>[k,bank[k].length])),limitations:['Seven packs contain 40 questions each, below the original 100–200 target. Three geography packs contain 110 each.','Topic-level further reading links; not a per-question independent fact-check.','Standard shared question engine; flags rely on existing Twemoji build assets and text fallback.','Live authenticated play, full npm build and deployment outstanding.']};fs.writeFileSync('ROADMAP.json',JSON.stringify(r,null,2));console.log('V44: ten official packs integrated');
