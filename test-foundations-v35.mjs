import assert from 'node:assert/strict';
import {makeHandler} from './api/health.js';
import {normalizeReport,isAdmin,REPORT_KEY} from './lib/support.js';
import * as E from './lib/conquest-v33.js';
import {performance} from 'node:perf_hooks';
const calls=[],store=async args=>{calls.push(args);return args[0]==='PING'?'PONG':args[0]==='EVAL'?1:[]};
const handler=makeHandler({store,authConfigured:()=>true,aiCredential:()=>false,account:async()=>null});
function res(){return{code:200,setHeader(){},status(n){this.code=n;return this},json(body){this.body=body;return this}}}
let r=res();await handler({method:'GET',query:{detail:'1'},headers:{}},r);assert.equal(r.code,200);assert.equal(r.body.services.roomStorage,'responding');assert.equal(r.body.services.aiSetup,'not-configured');assert.equal(r.body.services.accountSetup,'configured');
r=res();await handler({method:'POST',headers:{origin:'https://untrusted.example'},body:{category:'bug',message:'Example error'}},r);assert.equal(r.code,403);
r=res();await handler({method:'POST',headers:{origin:'https://quizhex.vercel.app'},body:{category:'bug',message:'Example error',details:{surface:'classic',token:'secret',roomCode:'ABC234',url:'https://test.invalid',language:'en'}}},r);assert.equal(r.code,201);const report=JSON.parse(calls.at(-1)[8]);assert.equal(report.details.surface,'classic');assert.ok(!JSON.stringify(report).includes('secret'));assert.ok(!JSON.stringify(report).includes('ABC234'));assert.equal(calls.at(-1)[5],REPORT_KEY);
r=res();await handler({method:'POST',headers:{origin:'https://quizhex.vercel.app'},body:{category:'diagnostic',details:{event:'script-error'}}},r);assert.equal(r.code,400);
const d=normalizeReport({category:'diagnostic',consent:true,message:'raw stack',details:{event:'script-error',surface:'conquest',stack:'private'}});assert.equal(d.message,'');assert.equal(d.details.event,'script-error');assert.ok(!JSON.stringify(d).includes('private'));
r=res();await handler({method:'GET',query:{admin:'1'},headers:{}},r);assert.equal(r.code,403);assert.equal(isAdmin({profile:{id:'123456789012345678'}},'123456789012345678'),true);assert.equal(isAdmin({profile:{id:'123456789012345679'}},'123456789012345678'),false);
const limited=makeHandler({store:async()=>0});r=res();await limited({method:'POST',headers:{origin:'https://quizhex.vercel.app'},body:{category:'bug',message:'Example error'}},r);assert.equal(r.code,429);
let n=0;const fake=()=>({kind:'single',text:'Q'+(++n),options:['A','B'],de:{text:'Frage',options:['A','B'],correct:0,explanation:'ANSWER_SECRET'},correct:0});
const room=E.newRoom('ABC234',{tempo:'round',map:'kingdom'},1000),a=E.addPlayer(room,'A','',false,1000),b=E.addPlayer(room,'B','',false,1000);E.start(room,fake,1000);
assert.equal(E.view(room,a.id).question.de.correct,undefined);assert.ok(!JSON.stringify(E.view(room,a.id)).includes('ANSWER_SECRET'));assert.ok(!JSON.stringify(E.view(room,a.id)).includes(b.id));
const stale=a.qid;assert.equal(E.submit(room,{...a},0,stale,fake,1300),false);assert.equal(E.submit(room,a,0,'stale',fake,1300),false);assert.equal(E.submit(room,a,0,stale,fake,1050),false);
assert.equal(E.submit(room,a,0,stale,fake,1300),true);assert.equal(E.submit(room,a,0,stale,fake,1400),false);assert.equal(E.submit(room,b,0,b.qid,fake,1500),true);
const shared=E.legal(room,a.side).find(t=>E.legal(room,b.side).some(o=>o.id===t.id));const tile=shared||E.legal(room,a.side)[0];assert.ok(E.capture(room,a,tile.id,stale,fake,1600));assert.equal(E.capture(room,a,tile.id,stale,fake,1700),false);if(shared)assert.equal(E.capture(room,b,tile.id,b.qid,fake,1700),false);
const rush=E.newRoom('ABC235',{tempo:'rush'},1000),p=E.addPlayer(rush,'P','',false,1000),o=E.addPlayer(rush,'O','',false,1000);E.start(rush,fake,1000);assert.equal(E.submit(rush,p,0,p.qid,fake,p.deadline),false);E.tick(rush,fake,p.deadline+1);assert.equal(p.attempts,1);assert.equal(o.attempts,1);
const begin=performance.now();let captures=0,actions=0;
for(let i=0;i<150;i++){const x=E.newRoom('ABC234',{tempo:'rush',map:'kingdom',size:3},1000);for(let k=0;k<4;k++)E.addPlayer(x,'Bot '+k,'',true,1000);E.start(x,fake,1000);for(let now=5000;now<=x.endAt+1&&x.phase!=='finished';now+=4000){E.tick(x,fake,now,()=>.2);actions++}if(x.phase!=='finished')E.tick(x,fake,x.endAt+1,()=>.2);assert.equal(x.phase,'finished');captures+=x.players.reduce((a,b)=>a+b.captures,0)}
console.log('V35 support privacy, origin, rate-limiting, admin denial, answer privacy, stale/duplicate/expired answers and capture validation passed');
console.log('V35 in-process simulation: '+JSON.stringify({rooms:150,players:600,ticks:actions,captures,elapsedMs:Math.round(performance.now()-begin),scope:'engine only; not Redis or production capacity'}));
