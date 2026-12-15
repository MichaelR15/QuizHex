const fs=require('node:fs'),cp=require('node:child_process');
const bank=JSON.parse(fs.readFileSync('data/official-v43.json','utf8')),meta=JSON.parse(fs.readFileSync('data/official-v43-meta.json','utf8')),keys=Object.keys(bank),add=keys.map(k=>`,'${k}'`).join(''),json=x=>JSON.stringify(x);
const base="'berlin','uk','norfolk','manchester','london','europe','world','german','culture','transport','general','mixed'";
const palette=['#25694a','#6038a3','#225c8b','#175d76','#795039','#8c3448'];
const edits={
 'api/game.js':[
 ["const packKeys=['berlin','uk','norfolk','manchester',...Object.keys(expandedPacks),'mixed','custom'];",`/* Q43_OFFICIAL */ Object.assign(expandedPacks,${json(bank)});const packKeys=['berlin','uk','norfolk','manchester',...Object.keys(expandedPacks),'mixed','custom'];`],
 ['explanation:q.explanation||null}})}\nconst specialQuestions=', 'explanation:q.explanation||null,deExplanation:q.de.explanation||null,source:q.source||null}})}\nconst specialQuestions='],
 ['correct:ord.indexOf(0),double:false,explanation:q.explanation||null}})', 'correct:ord.indexOf(0),double:false,explanation:q.explanation||null,deExplanation:q.de.explanation||null,source:q.source||null}})'],
 ['options:q.options,de:q.de,double:q.double,mystery:', 'options:q.options,de:rev?q.de:{text:q.de.text,options:q.de.options,prompts:q.de.prompts},double:q.double,mystery:'],
 ['...(rev?{correct:q.correct,display:q.display||null,explanation:q.explanation||null,counts:', '...(rev?{correct:q.correct,display:q.display||null,explanation:q.explanation||null,deExplanation:q.deExplanation||null,source:q.source||null,counts:'],
 ['points:me.answers[i]?.points||0,explanation:q.explanation||null}', 'points:me.answers[i]?.points||0,explanation:q.explanation||null,source:q.source||null}'],
 ["explanation:typeof q.explanation==='string'?q.explanation.trim().slice(0,240):null,kind:'single',keys:[0]", "explanation:typeof q.explanation==='string'?q.explanation.trim().slice(0,240):null,source:q43Source(q.source),kind:'single',keys:[0]"],
 ['import {getAccount,recordFinishedRoom}',"import {sourceURL as q43Source} from '../lib/source-reference-v43.js';\nimport {getAccount,recordFinishedRoom}"]],
 'lib/accounts.js':[[base+",'custom','f1'",base+",'custom','f1'"+add]],
 'lib/conquest-v33.js':[[base+",'f1'",base+",'f1'"+add]],
 'api/experience.js':[
 ['correct:ord.indexOf(q.keys[0]),explanation:q.explanation||null','correct:ord.indexOf(q.keys[0]),explanation:q.explanation||null,source:q.source||null'],
 ['map(({correct,explanation,...q})=>q)','map(({correct,explanation,source,...q})=>q)'],
 ['explanation:v.explanation}))','explanation:v.explanation,source:v.source}))']],
 'public/index.html':[
 [base+",'f1'],packName=",base+",'f1'"+add+"],packName="],
 ["'Mixed packs','Formula 1'],single:","'Mixed packs','Formula 1',"+keys.map(k=>json(meta[k][1])).join(',')+"],single:"],
 ["'Gemischte Themen','Formel 1'],single:","'Gemischte Themen','Formel 1',"+keys.map(k=>json(meta[k][2])).join(',')+"],single:"],
 ['const qcPacks={','const qcPacks={\n'+keys.map(k=>json(k)+':'+json(meta[k])+',').join('\n')+'\n'],
 ['const q20Pal={','const q20Pal={'+keys.map((k,i)=>json(k)+':'+json([palette[i],palette[i],meta[k][0]])+',').join('')],
 ["if(q.aiBilingual&&lang==='de')return q.de.options[q.correct]||'';","if((q.aiBilingual||q.source)&&lang==='de'&&Number.isInteger(q.correct)&&q.de?.options)return q.de.options[q.correct]||'';"],
 ["if(q.explanation)f.prepend(qcEl('p','small',lang==='de'&&q.deExplanation?q.deExplanation:q.explanation))}","if(q.explanation)f.prepend(qcEl('p','small',lang==='de'&&q.deExplanation?q.deExplanation:q.explanation));window.Q43Creator?.link(f,q.source)}"],
 ["qcEl('p','',x.chosen+' → '+x.answer));root.append(row)","qcEl('p','',x.chosen+' → '+x.answer));window.Q43Creator?.link(row,x.source);root.append(row)"],
 ["root.classList.toggle('qc-game-focus',qcFocus);\n}","root.classList.toggle('qc-game-focus',qcFocus);if(s.phase==='reveal')window.Q43Creator?.link(root,s.question?.source);\n}"],
 ["rows.forEach((row,i)=>row.dataset.correct=String(!!s.review[i]?.correct));", "rows.forEach((row,i)=>{row.dataset.correct=String(!!s.review[i]?.correct);window.Q43Creator?.link(row,s.review[i]?.source)});"],
 ["deExplanation:p.deExplanation,aiBilingual:true", "deExplanation:p.deExplanation,source:p.source,aiBilingual:true"],
 ["aiBilingual:!!p.deOptions,explanation:p.explanation,deExplanation:p.deExplanation}}", "aiBilingual:!!p.deOptions,explanation:p.explanation,deExplanation:p.deExplanation,source:p.source}}"],
 ["explanation:p.explanation,deExplanation:p.deExplanation}:{})", "explanation:p.explanation,deExplanation:p.deExplanation,source:p.source}:{})"],
 ["explanation:x.explanation,deExplanation:x.deExplanation}))", "explanation:x.explanation,deExplanation:x.deExplanation,source:x.source}))"],
 ["</head>","<!-- Q43_CREATOR --><link rel=\"stylesheet\" href=\"/creator-v43.css\"></head>"],
 ['<script src="/studio-v42.js"></script></body>','<script src="/studio-v42.js"></script><script src="/creator-v43.js"></script></body>']]
};
// Preserve original legacy anchor text on reset so earlier build patches/tests can run.
const reset=process.argv[2]==='reset';for(const [file,list] of Object.entries(edits)){let s=fs.readFileSync(file,'utf8');for(const [old,nw] of reset?[...list].reverse():list){const a=reset?nw:old,b=reset?old:nw;if(reset){if(s.includes(a))s=s.replaceAll(a,b)}else if(!s.includes(b)){if(!s.includes(a))throw Error('V43 anchor missing '+file+' '+a.slice(0,110));s=s.replaceAll(a,b)}}fs.writeFileSync(file,s)}
for(const f of ['lib/support.js','public/support-v35.js']){let s=fs.readFileSync(f,'utf8');const a=reset?'43':'42',b=reset?'42':'43';s=s.replaceAll(`VERSION='${a}.0.0'`,`VERSION='${b}.0.0'`).replaceAll(`'QuizHex V${a}'`,`'QuizHex V${b}'`);fs.writeFileSync(f,s)}
if(reset)process.exit(0);
for(const f of fs.readdirSync('v43-assets'))fs.copyFileSync('v43-assets/'+f,'public/'+f);
for(const f of ['api/game.js','api/experience.js','lib/accounts.js','lib/conquest-v33.js','lib/studio-v42.js','api/community.js','public/creator-v43.js','public/creator-io-v43.mjs'])cp.execFileSync(process.execPath,['--check',f],{stdio:'inherit'});
const path='ROADMAP.json',r=JSON.parse(fs.readFileSync(path,'utf8'));r.version='43.0.0';r.batch10={ids:[89,90,91,92,93,94,95,96,97,98],status:'integration candidate',limitations:['Cloud history only: up to five snapshots and 300 KB per draft, owner-only restore','Advanced editor supports drag/reorder, keyboard moves, add/delete, batch append/import, bilingual preview','JSON and CSV (40-character titles, max 200 questions) only','Source links appear in Classic/practice/daily reviews; not universal in other modes; topic-level references, not independently checked per question','40 bilingual questions per new pack, below 100–200 target','Full regression build and live multiplayer/deployment outstanding']};fs.writeFileSync(path,JSON.stringify(r,null,2));console.log('V43 creator & six official packs integrated');
