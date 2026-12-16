import assert from 'node:assert/strict';import * as E from './lib/interactive-engine.js';import * as C from './lib/conquest-v33.js';import {customVictory,goalSide} from './lib/conquest-victory.js';import {makeInteractive} from './lib/interactive-api.js';
assert.ok(E.BANK.length>=250);assert.equal(new Set(E.BANK.map(q=>q.id)).size,E.BANK.length);for(const k of E.TYPES){const q=E.pool('mixed',k,5);assert.equal(q.length,5);assert.ok(q.every(x=>x.kind===k))}for(const q of E.BANK){assert.ok(q.title.length===2);if(q.options)assert.ok(q.options.every(o=>o.length===2)&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<q.options.length);if(q.points)assert.ok(q.points.length>10&&q.points.every(p=>p.every(Number.isFinite)));if(q.target&&q.kind==='pin')assert.ok(Math.abs(q.target[0])<=180&&Math.abs(q.target[1])<=90)}
assert.ok(Math.abs(E.distance([0,0],[1,0])-111.2)<.2);assert.ok(E.distance([179,0],[-179,0])<225);assert.equal(E.distance([0,90],[120,90])<.001,true);
const r=E.create('ABC234',{kind:'pin',count:5},1000),a=E.add(r,'A',1000),b=E.add(r,'B',1000);E.start(r,a,1000);const target=E.current(r).target;assert.equal(E.view(r,a,1000).question.target,undefined);assert.throws(()=>E.answer(r,a,[181,0],1,1500));assert.throws(()=>E.answer(r,a,target,0,1500));E.answer(r,a,target,1,1500);assert.throws(()=>E.answer(r,a,target,1,1600));E.answer(r,b,[0,0],1,1600);assert.equal(r.phase,'reveal');assert.equal(r.last[0].points,1000);assert.ok(r.last[1].error>0);assert.deepEqual(E.view(r,a,1600).question.target,target);assert.ok(!JSON.stringify(E.view(r,a,1600)).includes(b.id));
const n=E.create('ABC234',{kind:'closest',count:5},1000),x=E.add(n,'X',1000),y=E.add(n,'Y',1000);E.start(n,x,1000);const nq=E.current(n);E.answer(n,x,nq.target,1,1500);E.answer(n,y,nq.target,1,1700);assert.ok(n.last.every(x=>x.closest&&x.points===1000));
const clue=E.create('ABC234',{kind:'clues',count:5,solo:true},1000),p=E.add(clue,'P',1000);E.start(clue,p,1000);assert.equal(E.view(clue,p,1000).question.clues.length,1);assert.equal(E.view(clue,p,22000).question.clues.length,3);assert.equal(E.view(clue,p,22000).question.correct,undefined);E.answer(clue,p,E.current(clue).correct,1,22000);assert.equal(clue.last[0].points,400);E.next(clue,p,22001);assert.equal(clue.round,2);
for(const kind of E.TYPES){const m=E.create('ABC234',{kind,count:5,solo:true},1000),p=E.add(m,'Solo',1000);E.start(m,p,1000);for(let i=1;i<=5;i++){const q=E.current(m),v=q.kind==='pin'||q.kind==='closest'?q.target:q.correct;E.answer(m,p,v,i,m.started+500);E.next(m,p,m.started+501)}assert.equal(m.phase,'finished');assert.equal(p.hits,5)}
assert.deepEqual(customVictory({kind:'tiles',value:10}),{kind:'tiles',value:10});assert.throws(()=>customVictory({kind:'points',value:-1}));assert.equal(goalSide({victory:{kind:'percent',value:60},tiles:Array.from({length:10},()=>({removed:false}))},[{side:0,tiles:6},{side:1,tiles:4}]),0);
const v=C.newRoom('ABC234',{map:'kingdom',size:2,victory:{kind:'tiles',value:2}},1000),va=C.addPlayer(v,'A','A',false,1000),vb=C.addPlayer(v,'B','B',false,1000),source=()=>({kind:'single',text:'Q',de:{text:'F',options:['A','B']},options:['A','B'],correct:0});C.start(v,source,1000);C.submit(v,va,0,va.qid,source,1500);C.submit(v,vb,1,vb.qid,source,1600);C.capture(v,va,C.legal(v,va.side)[0].id,va.qid,source,1700);assert.equal(v.phase,'finished');assert.deepEqual(v.winner,[va.side]);assert.equal(C.view(v,va.id).victory.value,2);
const db=new Map();let now=1000,conflict=0;const store=async([cmd,...a])=>{if(cmd==='GET')return db.get(a[0])??null;if(cmd==='SET'){if(a.includes('NX')&&db.has(a[0]))return null;db.set(a[0],a[1]);return 'OK'}if(cmd==='EVAL'){const [script,,k,...args]=a;if(script.includes('INCR'))return 1;if(conflict){conflict--;return 0}if(db.get(k)!==args[0])return 0;db.set(k,args[1]);return 1}throw Error(cmd)};
const h=makeInteractive({store,clock:()=>now});async function call(action,b={},status=200,origin='https://quizhex.vercel.app'){const res={code:200,setHeader(){},status(n){this.code=n;return this},json(v){this.body=v;return this}};await h({method:'POST',headers:{origin},body:{action,...b}},res);assert.equal(res.code,status,JSON.stringify(res.body));return res.body}
const cat=await call('catalog');assert.ok(cat.counts.mixed.mixed>=250);const aa=await call('create',{name:'A',kind:'closest',count:5}),sa={code:aa.state.code,token:aa.token};const bb=await call('join',{name:'B',code:sa.code}),sb={code:sa.code,token:bb.token};assert.equal(bb.state.players.length,2);await call('start',sb,403);conflict=1;await call('start',sa);now+=500;const st=await call('state',sa);assert.equal(st.state.question.target,undefined);const privateRoom=JSON.parse(db.get('qh:interactive:v38:'+sa.code)),correct=E.current(privateRoom).target;await call('answer',{...sa,round:1,value:correct});await call('answer',{...sa,round:1,value:correct},409);const rev=await call('answer',{...sb,round:1,value:correct});assert.equal(rev.state.phase,'reveal');assert.ok(rev.state.last.every(x=>x.points===1000));await call('state',{...sa,token:'a'.repeat(64)},403);await call('catalog',{},403,'https://evil.invalid');console.log('V38 all nine formats, geographic distance, correct-answer privacy, ties, timed clues, full solo sessions, custom victory and mocked Redis CAS passed; question bank '+E.BANK.length);

const im=E.create('ABC234',{kind:'image',count:5,solo:true},1000),ip=E.add(im,'Image',1000);E.start(im,ip,1000);const iv=E.view(im,ip,1000).question;assert.equal(iv.points,undefined);assert.equal(iv.correct,undefined);assert.ok(iv.paths.flat().every(([x])=>x<=48.00001));const full=E.view(im,ip,26000).question;assert.ok(full.paths.flat().some(([x])=>x>48));console.log('V38 staged image privacy and clip geometry passed');

 // A delayed manual advance racing the automatic reveal deadline is idempotent.
 const solo=await call('create',{name:'Solo',kind:'closest',count:5,solo:true}),ss={code:solo.state.code,token:solo.token};
 now+=500;
 const sq=E.current(JSON.parse(db.get('qh:interactive:v38:'+ss.code)));
 const sr=await call('answer',{...ss,round:1,value:sq.target});
 assert.equal(sr.state.phase,'reveal');
 now=sr.state.deadline+1;
 const advanced=await call('next',{...ss,round:1});
 assert.equal(advanced.state.round,2);
 assert.equal(advanced.state.phase,'question');
 const retry=await call('next',{...ss,round:1});
 assert.equal(retry.state.round,2);
 await call('next',{...ss,round:2},409);
 assert.equal(E.validate({kind:'closest',min:3,max:13,step:2},5),5);
 assert.throws(()=>E.validate({kind:'closest',min:3,max:13,step:2},6));
 console.log('V61 delayed manual advance, duplicate retries and step-relative validation passed');

// V61: host takeover, heartbeat, and voluntary departure while another player is answering.
const ha=await call('create',{name:'Old host',kind:'closest',count:5}),hsa={code:ha.state.code,token:ha.token};
const hb=await call('join',{name:'New host',code:hsa.code}),hsb={code:hsa.code,token:hb.token};
now+=180001;let hostState=await call('state',hsb);assert.equal(hostState.state.me.host,true);assert.equal(hostState.state.players.find(p=>p.name==='Old host').connected,false);
hostState=await call('state',hsa);assert.equal(hostState.state.me.host,false);assert.equal(hostState.state.players.find(p=>p.name==='Old host').connected,true);
await call('start',hsb);now+=500;conflict=1;await call('leave',hsa);const survivor=await call('state',hsb);assert.equal(survivor.state.phase,'finished');assert.deepEqual(survivor.state.winner,[survivor.state.me.slot]);await call('state',hsa,403);
const m1=await call('create',{name:'A',kind:'closest',count:5}),m2=await call('join',{name:'B',code:m1.state.code}),m3=await call('join',{name:'C',code:m1.state.code});
const mt=[m1,m2,m3].map(x=>({code:x.state.code,token:x.token}));await call('start',mt[0]);now+=500;const q3=E.current(JSON.parse(db.get('qh:interactive:v38:'+mt[0].code)));
await call('answer',{...mt[0],round:1,value:q3.target});await call('answer',{...mt[1],round:1,value:q3.target});await call('leave',mt[2]);const revealed=await call('state',mt[0]);assert.equal(revealed.state.phase,'reveal');assert.equal(revealed.state.last.length,2);assert.equal(revealed.state.answered,2);
console.log('V61 Interactive heartbeat, host recovery, permanent departure, CAS retry and early reveal passed');
// V61 Conquest: unlike Arcade, leaving delegates the faction to AI without losing the board.
const cr=C.newRoom('ABC234',{map:'kingdom',tempo:'turn'},1000),ca=C.addPlayer(cr,'Captain','A',false,1000),cb=C.addPlayer(cr,'Crew','B',false,1000);
cb.lastSeen=181001;assert.equal(C.electHost(cr,181001),true);assert.equal(cr.host,cb.id);
ca.lastSeen=181002;assert.equal(C.electHost(cr,181002),false);
C.start(cr,source,181002);const side=cb.side,tiles=cr.tiles.map(t=>t.owner);C.leavePlayer(cr,cb,181500);assert.equal(cb.bot,true);assert.equal(cb.withdrawn,true);assert.equal(cr.host,ca.id);assert.equal(cb.side,side);assert.deepEqual(cr.tiles.map(t=>t.owner),tiles);assert.equal(cr.phase,'answer');
C.leavePlayer(cr,ca,181600);assert.equal(cr.phase,'finished');assert.equal(cr.host,null);
console.log('V61 Conquest host election and deliberate AI takeover passed');
const seatsI=E.create('ABC234',{kind:'closest'},1000),oldI=E.add(seatsI,'Old host',1000);
for(let i=0;i<7;i++)E.add(seatsI,'Guest '+i,1000);
assert.throws(()=>E.add(seatsI,'New guest',181000),e=>e.status===409);
const freshI=E.add(seatsI,'Old host',901001);assert.notEqual(freshI.id,oldI.id);assert.equal(seatsI.players.length,1);assert.equal(seatsI.host,freshI.id);
const seatsC=C.newRoom('ABC234',{map:'kingdom'},1000),oldC=C.addPlayer(seatsC,'Old host','A',false,1000);
for(let i=0;i<3;i++)C.addPlayer(seatsC,'Crew '+i,'B',false,1000);
assert.throws(()=>C.addPlayer(seatsC,'New guest','C',false,181000),e=>e.status===409);
const freshC=C.addPlayer(seatsC,'Old host','A',false,901001);assert.notEqual(freshC.id,oldC.id);assert.equal(seatsC.players.length,1);assert.equal(seatsC.host,freshC.id);
console.log('V61 Interactive and Conquest lobby capacity recovery passed');
