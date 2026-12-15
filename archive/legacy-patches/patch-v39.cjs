const fs=require('node:fs');function edit(f,marker,changes){let s=fs.readFileSync(f,'utf8');if(s.includes(marker))return;for(const [a,b] of changes){if(!s.includes(a))throw Error('V39 anchor '+f+' '+a.slice(0,110));s=s.replace(a,b)}fs.writeFileSync(f,s+'\n/* '+marker+' */\n')}
edit('lib/interactive-engine.js','Q39_PUZZLES',[
["import {randomInt,randomBytes}","import {PUZZLES,routeCorrect} from './interactive-puzzles.js';\nimport {randomInt,randomBytes}"],
["'higher','odd','mistake','closest'],PACKS=['mixed','geography','f1','science','logic']","'higher','odd','mistake','closest','route','diagram'],PACKS=['mixed','geography','f1','science','logic','transport']"],
["export const BANK=Object.freeze(q);","export const BANK=Object.freeze([...q,...PUZZLES]);"],
["export function validate(q,v){if(q.kind==='pin')","export function validate(q,v){if(q.kind==='route'){if(!Array.isArray(v)||v.length<2||v.length>q.network.nodes.length||new Set(v).size!==v.length||v.some(n=>typeof n!=='string'||!q.network.nodes.some(x=>x[0]===n)))fail('Invalid route');return v}if(q.kind==='pin')"],
["function err(q,v){return q.kind==='pin'?","function err(q,v){return q.kind==='route'?(routeCorrect(q,v)?0:1):q.kind==='pin'?"],
["reference:q.reference,marker:q.marker","reference:q.reference,network:q.network,from:q.from,to:q.to,diagram:q.diagram,marker:q.marker"]
]);
edit('lib/interactive-api.js','Q39_ACCOUNT_LINK',[
["import {redis,headers}","import {redis,headers,getAccount,validId}"],
["makeInteractive({store=redis,clock=Date.now}={})","makeInteractive({store=redis,clock=Date.now,account=getAccount}={})"],
["if(['create','join'].includes(b.action))await limit(req);","let identity=null;if(['create','join'].includes(b.action)){await limit(req);if(req.headers?.cookie){const a=await account(req);if(validId(a?.profile?.id)&&typeof a.profile.generation==='string')identity={accountId:a.profile.id,accountGeneration:a.profile.generation}}}"],
["p=E.add(r,b.name,clock());if(r.solo)","p=E.add(r,b.name,clock());if(identity)Object.assign(p,identity);if(r.solo)"],
["p=E.add(r,b.name,now)}else","p=E.add(r,b.name,now);if(identity)Object.assign(p,identity)}else"]
]);
edit('api/health.js','Q39_PROGRESS',[["import interactive from '../lib/interactive-api.js';","import progression from '../lib/progression-api.js';\nimport interactive from '../lib/interactive-api.js';"],["headers(res);if(req.query?.interactive==='1')","headers(res);if(req.query?.progression==='1')return progression(req,res);if(req.query?.interactive==='1')"]]);
edit('api/account.js','Q39_DELETE',[["await deleteAccount(a);await logout(req);","await redis(['DEL','qh:progress:v39:'+a.profile.id]);await deleteAccount(a);await logout(req);"]]);
edit('public/interactive-v38.js','Q39_PUZZLE_UI',[
["const types={mixed:","const types={route:['Route builder','Routenplaner','Connect stations by the shortest valid route','Verbinde Stationen über den kürzesten gültigen Weg'],diagram:['Interactive diagrams','Interaktive Diagramme','Select the labelled component','Wähle die markierte Komponente'],mixed:"],
["packs={mixed:","packs={transport:['Transport networks','Verkehrsnetze'],mixed:"],
["if(q.kind==='pin'||q.kind==='location')body.append(map(q,reveal,r));if(reveal)return;","if(q.kind==='pin'||q.kind==='location')body.append(map(q,reveal,r));if(q.kind==='route'){body.append(window.Q39Puzzles.route(q,reveal,r,{tr,L,el,button,svg,selected,onSelect:v=>selected=v,answer}));return}if(q.kind==='diagram'){body.append(window.Q39Puzzles.diagram(q,reveal,{tr,L,el,button,svg,answer}));return}if(reveal)return;"],
["answerText=q.kind==='pin'?q.answer:q.kind==='closest'?","answerText=q.kind==='route'?q.correct.map(id=>{const n=q.network.nodes.find(x=>x[0]===id);return n?L([n[1],n[2]]):id}).join(' → '):q.kind==='diagram'?L(q.explanation):q.kind==='pin'?q.answer:q.kind==='closest'?"],
["else if(r.phase==='finished'){const p=r.players.find(p=>p.isMe);","else if(r.phase==='finished'){const p=r.players.find(p=>p.isMe);"],
["}if(r.phase!=='finished')body.append(button(tr('Close & resume later'","if(r.phase==='finished'&&window.QuizHexProgress){window.QuizHexProgress.result(body,r,session)} }if(r.phase!=='finished')body.append(button(tr('Close & resume later'"]
].filter(([a,b])=>a!==b));
const f='public/index.html';let h=fs.readFileSync(f,'utf8');if(!h.includes('/progress-v39.js')){h=h.replace('</head>','<link rel="stylesheet" href="/progress-v39.css"></head>');h=h.replace('</body>','<script src="/puzzles-v39.js"></script><script src="/progress-v39.js"></script></body>');fs.writeFileSync(f,h)}
for(const f of ['lib/support.js','public/support-v35.js']){let s=fs.readFileSync(f,'utf8');s=s.replaceAll("VERSION='38.0.0'","VERSION='39.0.0'").replaceAll("'QuizHex V38'","'QuizHex V39'");fs.writeFileSync(f,s)}
const rf='ROADMAP.json',r=JSON.parse(fs.readFileSync(rf,'utf8'));r.version='39.0.0';r.batch6={ids:[37,38,51,52,53,54,55,56,57,58],status:'initial implementation',limitations:['Route builder uses fictional schematic networks and shortest legs, not real timetables','Diagrams are original educational schematics with labelled clickable components','Coins are earned, non-transferable and non-purchasable','Account-linked verified Interactive Arena matches only; max 5 rewarded matches per UTC day','Cosmetics on personal showcase and Interactive Arena victory; not yet all legacy player cards','Monthly UTC seasons, weekly UTC Monday challenges, daily manual claim','No full rank or prestige system yet']};fs.writeFileSync(rf,JSON.stringify(r,null,2));
console.log('V39 transport diagrams, account-linked rewards, cosmetic inventory and seasonal progression installed');