const fs=require('node:fs');function edit(f,changes){let s=fs.readFileSync(f,'utf8');for(const [a,b] of changes){if(s.includes(b))continue;if(!s.includes(a))throw Error('V36 refinement anchor '+f+' '+a.slice(0,100));s=s.replace(a,b)}fs.writeFileSync(f,s)}
edit('lib/arcade-engine.js',[
["p.score=Math.max(0,p.score+points);p.stageScore+=points;","if(r.mode==='mix'){if(m==='royale'&&!ok)points=-30;if(m==='duel'&&ok)points+=Math.min(60,p.streak*10)}p.score=Math.max(0,p.score+points);p.stageScore+=points;"],
["r.choices=r.pool.map((q,i)=>({i,category:q.category,value:[100,200,300][i%3]})).filter(x=>!r.used.includes(x.i)).slice(0,3).map((x,i)=>({...x,value:[100,200,300][i]}));","const remaining=r.pool.map((q,i)=>({i,category:q.category})).filter(x=>!r.used.includes(x.i)),distinct=[...new Map(remaining.map(x=>[x.category,x])).values()].slice(0,3);r.choices=[...distinct,...remaining.filter(x=>!distinct.some(y=>x.i===y.i))].slice(0,3).map((x,i)=>({...x,value:[100,200,300][i]}));"],
["if(r.phase==='reveal'&&now>=r.deadline){","if(r.phase==='reveal'&&now>=r.deadline){"]
]);
edit('lib/party-engine.js',[
["(?:(C|H|P|Q)-?)?","(?:(C|H|P|Q|A)-?)?"],
["Q:'challenge'}[m[1]]","Q:'challenge',A:'arcade'}[m[1]]"],
["['classic','conquest'].includes(b.game?.kind)","['classic','conquest','arcade'].includes(b.game?.kind)"]
]);
edit('lib/party-api.js',[
["p.kind=h?'conquest':'classic'","p.kind=h?'conquest':await store(['GET','qh:arcade:v36:room:'+p.code])?'arcade':'classic'"]
]);
edit('public/hub-v351.js',[
["challenge:tr('Challenge','Herausforderung')}[k]","challenge:tr('Challenge','Herausforderung'),arcade:'QuizHex Arcade'}[k]"],
["challenge:'Q'}[k]","challenge:'Q',arcade:'A'}[k]"],
["if(k==='challenge')return inspectChallenge(c);","if(k==='challenge')return inspectChallenge(c);if(k==='arcade'){close();return window.QuizHexArcade.join(c)}"],
["P = party · Q = challenge.","P = party · Q = challenge · A = Arcade."],
["P = Gruppe · Q = Challenge.","P = Gruppe · Q = Challenge · A = Arcade."],
["/^[CHPQ]-[A-Z2-9]{6}$/i","/^[CHPQA]-[A-Z2-9]{6}$/i"],
["if(p.kind==='conquest'){await route('conquest',p.code);return}","if(['conquest','arcade'].includes(p.kind)){await route(p.kind,p.code);return}"]
]);
edit('public/arcade-v36.js',[
["r.winner.length>1?tr('Draw!','Unentschieden!')","r.mode==='ghost'?tr('Run complete','Lauf abgeschlossen'):r.winner.length>1?tr('Draw!','Unentschieden!')"],
["lobby.append(a);body.append(lobby)","const party=get('qh:hub:party');if(party&&r.me.host&&!r.ranked)a.append(btn(tr('Share with party','Mit Gruppe teilen'),()=>block(async()=>{const res=await fetch('/api/health?hub=1',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'partyGame',...party,game:{kind:'arcade',code:r.code}})});const j=await res.json();if(!res.ok)throw Error(j.error||'Party unavailable');setNotice(tr('Game shared with your party.','Spiel mit Gruppe geteilt.'))})));lobby.append(a);body.append(lobby)"]
]);
// Reflect the integration in the roadmap without claiming all arcade functionality is tested live.
const r='ROADMAP.json',j=JSON.parse(fs.readFileSync(r,'utf8'));j.batch3.limitations=j.batch3.limitations.filter(x=>!x.includes('separate from legacy party'));j.batch3.limitations.push('Arcade invitations can be shared with parties; Arcade directory remains separate');fs.writeFileSync(r,JSON.stringify(j,null,2));
console.log('V36 refinements: idempotent version patching, diverse Showdown choices, distinct Party Mix scoring, A-code routing and party game links');