import {createHash} from 'node:crypto';
import game from '../api/game.js';
import conquest from '../api/conquest-v33.js';
import {redis,packs} from './accounts.js';
import {sameOrigin} from './hex-auth.js';
import * as E from './party-engine.js';
const prefix='qh:hub:v1:',index=prefix+'public';
const partyKey=c=>prefix+'party:'+c,challengeKey=c=>prefix+'challenge:'+c;
function parse(raw){if(typeof raw!=='string')return raw;try{return JSON.parse(raw)}catch{return null}}
async function invoke(handler,req){let status=200,body;await handler(req,{setHeader(){},status(n){status=n;return this},json(v){body=v;return this},end(){return this}});if(status>=400)throw Object.assign(Error(body?.error||'Game service unavailable'),{status});return body}
export function makeHub({store=redis,classic=game,hex=conquest,bank=(p)=>game.experienceBank(p,40,'mixed'),now=Date.now}={}){
 const limited=async(req,action)=>{const ip=String(req.headers?.['x-real-ip']||req.headers?.['x-forwarded-for']||'unknown').split(',')[0].trim().slice(0,100),salt=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN||'test';const k=prefix+'rate:'+createHash('sha256').update(salt+':'+ip+':'+action).digest('hex');if(Number(await store(['EVAL',E.RATE,1,k,action==='create'?12:60]))!==1)E.fail('Too many requests; try again shortly',429)};
 async function indexParty(r){if(r.visibility==='public'&&E.retainedMembers(r,now()).length>0&&E.retainedMembers(r,now()).length<12&&r.players.some(p=>now()-p.last<=E.LEASE)&&(!r.ballot||r.ballot.stage==='mode'||r.ballot.stage==='map')){await store(['ZADD',index,r.updated,r.code]);await store(['ZREMRANGEBYSCORE',index,'-inf',r.updated-E.LEASE])}else await store(['ZREM',index,r.code])}
 async function create(kind,make){for(let i=0;i<8;i++){const c=E.code(),[r,p]=make(c);const key=kind==='party'?partyKey(c):challengeKey(c),ttl=kind==='party'?E.PARTY_TTL:E.CHALLENGE_TTL;if(await store(['SET',key,JSON.stringify(r),'EX',ttl,'NX'])){if(kind==='party')await indexParty(r).catch(()=>{});return {state:kind==='party'?E.partyView(r,p,now()):E.challengeView(r,p),token:p?.id}}}E.fail('Could not create room',503)}
 async function update(kind,b){if(!E.codeOK(b.code))E.fail('Invalid code');const key=kind==='party'?partyKey(b.code):challengeKey(b.code);for(let i=0;i<5;i++){const raw=await store(['GET',key]),r=parse(raw);if(!r)E.fail('Room not found or expired',404);const t=now(),priorVisibility=r.visibility;if(kind==='party'&&b.action==='partyState'){const p=E.member(r,b.token),host=r.players.find(x=>x.id===r.host);if(t-p.last<45000&&host&&t-host.last<=E.LEASE)return {state:E.partyView(r,p,t)}}let p,left=false;if(kind==='party'){if(r.ballot&&b.action==='partyGame'&&b.game){const g=b.game,keyPrefix={classic:'kiez-clash:v9:room:',conquest:'qh:conquest:v33:',arcade:'qh:arcade:v36:room:',interactive:'qh:interactive:v38:'}[g.kind];if(!keyPrefix||!E.codeOK(g.code))E.fail('Invalid game link');let room=parse(await store(['GET',keyPrefix+g.code]));if(g.kind==='classic')room=room?.room;if(!room||room.phase!=='lobby'||typeof b.gameToken!=='string'||room.host!==b.gameToken||(g.kind==='arcade'&&room.mode!==g.mode)||(g.kind==='conquest'&&room.map!==g.map))E.fail('Game does not match the selected lobby',409)}const action=E.partyAction(r,b,t);p=action.player;left=!!action.left}else p=E.challengeAction(r,b,t);
 if(kind==='challenge'&&b.action==='challengeState')return {state:E.challengeView(r,p)};
 r.updated=t;r.revision++;const ttl=kind==='party'?E.PARTY_TTL:Math.max(1,Math.ceil((r.created+E.CHALLENGE_TTL*1000-t)/1000));
 if(Number(await store(['EVAL',E.CAS,1,key,raw,JSON.stringify(r),ttl]))!==1)continue;
 if(kind==='party'&&(r.visibility==='public'||priorVisibility==='public'))await indexParty(r).catch(()=>{});
 return left?{left:true}:{state:kind==='party'?E.partyView(r,p,t):E.challengeView(r,p),...(b.action.endsWith('Join')?{token:p.id}:{})}
 }E.fail('Room changed; please retry',409)}
 async function directory(req){const results=await Promise.allSettled([invoke(classic,{...req,method:'POST',body:{action:'publicList'}}),invoke(hex,{...req,method:'GET',body:undefined}),store(['ZREVRANGEBYSCORE',index,'+inf',now()-E.LEASE,'LIMIT',0,30])]);const rows=[],unavailable=[];
 for(const [i,kind] of [[0,'classic'],[1,'conquest']]){const x=results[i];if(x.status!=='fulfilled'){unavailable.push(kind);continue}for(const r of Array.isArray(x.value?.rooms)?x.value.rooms:[]){if(!E.codeOK(r.code))continue;rows.push({kind,code:r.code,players:typeof r.players==='number'?r.players:0,pack:E.clean(r.pack,30),phase:E.clean(r.phase,20)||'lobby',approval:r.approval===true,passwordRequired:r.passwordRequired===true,locked:r.locked===true})}}
 const codes=results[2].status==='fulfilled'&&Array.isArray(results[2].value)?results[2].value.filter(E.codeOK):[];if(results[2].status!=='fulfilled')unavailable.push('party');if(codes.length){try{const data=await store(['MGET',...codes.map(partyKey)]);for(const raw of data||[]){const r=parse(raw);if(r?.visibility==='public'&&Array.isArray(r.players)&&E.retainedMembers(r,now()).length<12&&r.players.some(p=>now()-p.last<=E.LEASE)&&(!r.ballot||['mode','map'].includes(r.ballot.stage))&&now()-r.updated<=E.LEASE)rows.push({kind:'party',code:r.code,players:r.players.filter(p=>now()-p.last<=E.LEASE).length,phase:'lobby',pack:'',approval:false,passwordRequired:false,locked:false})}}catch{unavailable.push('party')}}
 return {rooms:rows,unavailable}}
 return async function handler(req,res){
 try{if(req.method==='GET'&&req.query?.action==='directory'){await limited(req,'browse');return res.json(await directory(req))}if(req.method!=='POST')return res.status(405).json({error:'Use POST'});if(!sameOrigin(req))return res.status(403).json({error:'Invalid origin'});const raw=typeof req.body==='string'?req.body:JSON.stringify(req.body||{});if(Buffer.byteLength(raw)>5000)E.fail('Request too large',413);let b;try{b=JSON.parse(raw)}catch{E.fail('Invalid JSON')}if(!b||typeof b!=='object'||Array.isArray(b))E.fail('Invalid request');
 const action=b.action;if(['partyCreate','challengeCreate','partyJoin','challengeJoin'].includes(action))await limited(req,'create');else if(['directory','resolve','challengeInfo'].includes(action))await limited(req,'browse');
 let result;if(action==='directory')result=await directory(req);
 else if(action==='resolve'){const p=E.parseCode(b.code);if(p.kind==='auto'){const h=await store(['GET','qh:conquest:v33:'+p.code]);p.kind=h?'conquest':await store(['GET','qh:arcade:v36:room:'+p.code])?'arcade':await store(['GET','qh:interactive:v38:'+p.code])?'interactive':await store(['GET',partyKey(p.code)])?'party':'classic'}result=p}
 else if(action==='partyCreate')result=await create('party',c=>E.newParty(c,b.name,b.visibility,now(),b.voting===true));
 else if(action==='challengeCreate'){if(!packs.includes(b.pack)||b.pack==='custom')E.fail('Choose a quiz pack');result=await create('challenge',c=>[E.createChallenge(c,b.name,b.pack,bank(b.pack),now()),null])}
 else if(action==='challengeInfo'){if(!E.codeOK(b.code))E.fail('Invalid code');const r=parse(await store(['GET',challengeKey(b.code)]));if(!r||now()>=r.created+E.CHALLENGE_TTL*1000)E.fail('Challenge expired',404);result={state:E.challengeView(r)}}
 else if(['partyJoin','partyState','partyLeave','partyGame','partyVisibility','partyVote','partyBallotLock','partyBallotReset','partyEnableVoting'].includes(action))result=await update('party',b);
 else if(['challengeJoin','challengeState','challengeAnswer'].includes(action))result=await update('challenge',b);
 else E.fail('Unknown hub action');return res.json(result)
 }catch(e){if(!e.status)console.warn('QuizHex hub unavailable',e.name);return res.status(e.status||503).json({error:e.status?e.message:'Multiplayer hub temporarily unavailable'})}
 }
}
export default makeHub();

