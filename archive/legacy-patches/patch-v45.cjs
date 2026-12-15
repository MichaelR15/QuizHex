const fs=require('node:fs');
const bank=JSON.parse(fs.readFileSync('data/official-v45.json','utf8')),meta=JSON.parse(fs.readFileSync('data/official-v45-meta.json','utf8')),prev=Object.assign({},...['43','44'].map(v=>JSON.parse(fs.readFileSync(`data/official-v${v}-meta.json`,'utf8')))),keys=Object.keys(bank),json=JSON.stringify,add=keys.map(k=>`,'${k}'`).join('');
const old=Object.keys(prev).map(k=>`,'${k}'`).join(''),base="'berlin','uk','norfolk','manchester','london','europe','world','german','culture','transport','general','mixed'";
const colours=['#ab383c','#3576b0','#624caf','#147b8e','#94438d','#ae7531','#a9582e','#455bb7','#38845d','#5c5a99'];
const en=Object.values(prev).map(m=>json(m[1])).join(','),de=Object.values(prev).map(m=>json(m[2])).join(',');
const edits={
'api/game.js':[["const packKeys=['berlin','uk','norfolk','manchester',...Object.keys(expandedPacks),'mixed','custom'];",`/* Q45_OFFICIAL */ Object.assign(expandedPacks,${json(bank)});const packKeys=['berlin','uk','norfolk','manchester',...Object.keys(expandedPacks),'mixed','custom'];`]],
'lib/accounts.js':[[base+",'custom','f1'"+old,base+",'custom','f1'"+old+add]],
'lib/conquest-v33.js':[[base+",'f1'"+old,base+",'f1'"+old+add]],
'public/index.html':[
[base+",'f1'"+old+'],packName=',base+",'f1'"+old+add+'],packName='],
["'Mixed packs','Formula 1',"+en+"],single:","'Mixed packs','Formula 1',"+en+','+keys.map(k=>json(meta[k][1])).join(',')+"],single:"],
["'Gemischte Themen','Formel 1',"+de+"],single:","'Gemischte Themen','Formel 1',"+de+','+keys.map(k=>json(meta[k][2])).join(',')+"],single:"],
['const qcPacks={','const qcPacks={\n'+keys.map(k=>json(k)+':'+json(meta[k])+',').join('\n')+'\n'],
['const q20Pal={','const q20Pal={'+keys.map((k,i)=>json(k)+':'+json([colours[i],colours[i],meta[k][0]])+',').join('')]
]};
const reset=process.argv[2]==='reset';
for(const [f,changes] of Object.entries(edits)){let s=fs.readFileSync(f,'utf8');for(const [a,b] of reset?[...changes].reverse():changes){const from=reset?b:a,to=reset?a:b;if(reset){if(s.includes(from))s=s.replace(from,to)}else if(!s.includes(to)){if(!s.includes(from))throw Error('V45 missing anchor: '+f+' '+from.slice(0,130));s=s.replace(from,to)}}fs.writeFileSync(f,s)}
for(const f of ['lib/support.js','public/support-v35.js']){let s=fs.readFileSync(f,'utf8');const a=reset?'45':'44',b=reset?'44':'45';s=s.replaceAll(`VERSION='${a}.0.0'`,`VERSION='${b}.0.0'`).replaceAll(`'QuizHex V${a}'`,`'QuizHex V${b}'`);fs.writeFileSync(f,s)}
if(reset)process.exit(0);
const r=JSON.parse(fs.readFileSync('ROADMAP.json','utf8'));r.version='45.0.0';r.batch12={ids:[109,110,111,112,113,114,115,116,117,118],status:'integration candidate',questions:Object.fromEntries(keys.map(k=>[k,bank[k].length])),limitations:['40 starter questions per pack, below the original 100–200 target.','Further-reading links may be topic-level rather than exact evidence. No independent audit of every question.','Standard shared question engine; Interactive Arena remains separate.','Live authenticated play, full npm build and deployment outstanding.']};fs.writeFileSync('ROADMAP.json',JSON.stringify(r,null,2));console.log('V45: ten official packs integrated');
