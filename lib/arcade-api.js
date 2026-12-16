import {commandBody} from './request-body.js';
import {track} from './career-api.js';
import {createHash} from 'node:crypto';
import game from '../api/game.js';
import {redis,packs,getAccount} from './accounts.js';
import {sameOrigin} from './hex-auth.js';
import * as E from './arcade-engine.js';
const root='qh:arcade:v36:',index=root+'public',rankIndex=root+'ranked',roomKey=c=>root+'room:'+c,ghostKey=p=>root+'ghost:'+p,rankKey=a=>root+'rank:'+a;
const hash=s=>createHash('sha256').update(s).digest('hex'),parse=v=>{try{return typeof v==='string'?JSON.parse(v):v}catch{return null}};
export function makeArcade({store=redis,account=getAccount,bank=p=>game.experienceBank(p,40,'mixed'),clock=Date.now}={}){
 async function rate(req,group){const ip=String(req.headers?.['x-real-ip']||req.headers?.['x-forwarded-for']||'unknown').split(',')[0].slice(0,100),salt=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN||'test';if(Number(await store(['EVAL',E.RATE,1,root+'rate:'+hash(salt+ip+group),group==='mutate'?15:60]))!==1)E.fail('Too many requests',429)}
 async function identity(req){const a=await account(req),p=a?.profile;if(!p?.id)E.fail('Sign in with Discord for ranked play',401);const key=hash(String(p.id)+':'+String(p.generation||'0'));return {key,name:E.clean(p.displayName)||'Player',rating:Number(await store(['GET',rankKey(key)]))||1000}}
 async function directory(r){const keys=[index,rankIndex];for(const k of keys){const enabled=r.phase==='lobby'&&E.retainedLobbyPlayers(r,clock()).some(p=>!p.bot)&&E.retainedLobbyPlayers(r,clock()).length<r.size&&r.visibility==='public'&&(k===rankIndex?r.ranked:!r.ranked);if(enabled)await store(['ZADD',k,r.scheduledAt||r.updated,r.code]);else await store(['ZREM',k,r.code]);await store(['ZREMRANGEBYSCORE',k,'-inf',clock()-86400000]);await store(['EXPIRE',k,E.TTL])}}
 async function listings(k){const codes=await store(['ZREVRANGEBYSCORE',k,clock()+7*86400000,clock()-86400000,'LIMIT',0,30]);if(!Array.isArray(codes)||!codes.length)return [];const rs=await store(['MGET',...codes.filter(E.validCode).map(roomKey)]);return (rs||[]).map(parse).filter(r=>r?.phase==='lobby'&&r.visibility==='public'&&r.players.some(p=>!p.bot&&(r.scheduledAt>clock()||clock()-p.seen<180000))&&E.retainedLobbyPlayers(r,clock()).length<r.size)}
 async function create(b,auth=null){if(!packs.includes(b.pack)||b.pack==='custom')E.fail('Choose a normal quiz pack');let replay=null;if(b.mode==='ghost'&&b.race===true){replay=parse(await store(['GET',ghostKey(b.pack)]));if(!replay)E.fail('No recorded ghost for this pack yet. Record one first.',404)}
 for(let i=0;i<8;i++){const c=E.code(),now=clock(),r=E.newRoom(c,b,bank(b.pack),now,replay),p=E.addPlayer(r,auth?.name||b.name,now,{account:auth?.key,rating:auth?.rating});if(b.solo===true&&!r.ranked&&r.mode!=='tournament'&&r.mode!=='ghost')E.addPlayer(r,'QuizHex Bot',now,{bot:true});if(r.mode==='ghost'||b.solo===true&&r.players.length===2)E.start(r,p,now);if(await store(['SET',roomKey(c),JSON.stringify(r),'EX',E.TTL,'NX'])){await directory(r).catch(()=>{});return {token:p.id,state:E.view(r,p,now)}}}E.fail('Could not create game',503)}
 async function rank(r){if(!r.ranked||r.phase!=='finished'||r.rating||r.players.length!==2)return;const [a,b]=r.players;if(!a.account||!b.account||a.account===b.account)return;const result=r.winner.length===2?.5:r.winner.includes(a.slot)?1:0,day=new Date(r.finishedAt).toISOString().slice(0,10),pair=[a.account,b.account].sort().join(':');r.rating=parse(await store(['EVAL',E.RANK,4,root+'rank-result:'+r.matchId,rankKey(a.account),rankKey(b.account),root+'pair:'+hash(pair+day),result]));if(!Array.isArray(r.rating)||r.rating.length!==4)throw Error('Invalid rating result')}
 async function update(b,auth=null){if(!E.validCode(b.code))E.fail('Invalid room code');const k=roomKey(b.code);
 for(let tries=0;tries<6;tries++){const raw=await store(['GET',k]),r=parse(raw);if(!r)E.fail('Room expired or not found',404);const now=clock(),before=JSON.stringify(r);let p,joined=false,left=false;const oldPhase=r.phase;
 if(b.action==='join'){if(r.ranked&&!auth)E.fail('Use ranked matchmaking to join this room',403);if(r.ranked&&!r.players.some(p=>!p.bot&&now-p.seen<180000))E.fail('Ranked lobby expired',409);if(r.ranked&&r.players[0]?.account===auth.key)E.fail('Already waiting in this room',409);if(r.ranked&&Math.abs(r.players[0].rating-auth.rating)>250)E.fail('Rating range mismatch',409);p=E.addPlayer(r,auth?.name||b.name,now,{account:auth?.key,rating:auth?.rating});joined=true;if(r.ranked)E.start(r,null,now)}
 else{p=E.member(r,b.token);if(r.ranked&&p.account&&b.action!=='state'&&auth?.key!==p.account)E.fail('Sign in to your ranked account',403);if(now-p.seen>=45000)p.seen=now;E.elect(r,now);E.tick(r,now);
 if(b.action==='start')E.start(r,p,now);
 else if(b.action==='answer')E.answer(r,p,b.choice,b.round,now);
 else if(b.action==='choose'){if(b.round!==r.round)E.fail('Selection expired',409);E.choose(r,p,b.index,now)}
 else if(b.action==='bid'){if(b.round!==r.round)E.fail('Bid expired',409);E.bid(r,p,b.value,now)}
 else if(b.action==='leave'){E.leave(r,p,now);left=true}
 else if(b.action==='publishGhost'){const record=E.ghostRecord(r,p);await store(['SET',ghostKey(r.pack),JSON.stringify(record),'EX',604800]);return {published:true}}
 else if(b.action!=='state')E.fail('Unknown action');
 }
 if(r.ranked&&r.phase==='finished'&&!r.rating){ // Persist the authoritative final result before applying rating.
 if(JSON.stringify(r)!==before){r.rev++;r.updated=now;if(Number(await store(['EVAL',E.CAS,1,k,raw,JSON.stringify(r),E.TTL]))!==1)continue;await directory(r).catch(()=>{});if(left){ // A ranked forfeit is authoritative even if the opponent never polls again.
 const committed=JSON.stringify(r);try{await rank(r);r.rev++;await store(['EVAL',E.CAS,1,k,committed,JSON.stringify(r),E.TTL])}catch(e){console.warn('Ranked forfeit rating retry required',e.name)}
 return {left:true,state:E.view(r,p,now)}
 }continue}
 await rank(r)
 }
 if(JSON.stringify(r)===before)return left?{left:true}:{state:E.view(r,p,now)};
 r.rev++;r.updated=now;if(Number(await store(['EVAL',E.CAS,1,k,raw,JSON.stringify(r),E.TTL]))!==1)continue;
 if(oldPhase==='lobby'||r.phase==='lobby')await directory(r).catch(()=>{});
 return left?{left:true,...(r.phase==='finished'?{state:E.view(r,p,now)}:{})}:{...(joined?{token:p.id}:{}),state:E.view(r,p,now)}
 }E.fail('Room changed; please retry',409)}
 return async function handler(req,res){try{
 if(req.method!=='POST')return res.status(405).json({error:'Use POST'});if(!sameOrigin(req))return res.status(403).json({error:'Invalid origin'});const b=commandBody(req,4000);
 let result;if(['create','join','ranked','publishGhost'].includes(b.action))await rate(req,'mutate');else if(['list','ghostInfo','rating'].includes(b.action))await rate(req,'browse');
 if(b.action==='list'){result={rooms:(await listings(index)).map(r=>({code:r.code,mode:r.mode,pack:r.pack,players:E.retainedLobbyPlayers(r,clock()).length,size:r.size,scheduledAt:r.scheduledAt}))}}
 else if(b.action==='ghostInfo'){if(!packs.includes(b.pack))E.fail('Invalid pack');const g=parse(await store(['GET',ghostKey(b.pack)]));result={available:!!g,score:g?.scores?.reduce((a,b)=>a+b,0)||0}}
 else if(b.action==='rating'){const a=await identity(req);result={rating:a.rating}}
 else if(b.action==='ranked'){const a=await identity(req);if(!packs.includes(b.pack)||b.pack==='custom')E.fail('Choose a quiz pack');const existing=await listings(rankIndex);const mine=existing.find(r=>r.players[0]?.account===a.key);if(mine)result={token:mine.players[0].id,state:E.view(mine,mine.players[0],clock())};else{const candidate=existing.filter(r=>r.pack===b.pack&&r.players.length===1&&Math.abs(r.players[0].rating-a.rating)<=250).sort((x,y)=>Math.abs(x.players[0].rating-a.rating)-Math.abs(y.players[0].rating-a.rating)||x.created-y.created)[0];if(candidate){try{result=await update({action:'join',code:candidate.code},a)}catch(e){if(e.status!==409)throw e}}if(!result)result=await create({mode:'duel',pack:b.pack,ranked:true,rounds:10},a)}}
 else if(b.action==='create')result=await create({...b,ranked:false});
 else if(b.action==='join'){const r=parse(await store(['GET',roomKey(b.code)]));if(r?.ranked)E.fail('Use ranked matchmaking',403);result=await update(b)}
 else if(['state','start','answer','choose','bid','leave','publishGhost'].includes(b.action)){const r=parse(await store(['GET',roomKey(b.code)]));const auth=r?.ranked&&b.action!=='state'?await identity(req):null;result=await update(b,auth)}
 else E.fail('Unknown arcade action');return res.json(result)
 }catch(e){if(!e.status)console.warn('QuizHex arcade unavailable',e.name);return res.status(e.status||503).json({error:e.status?e.message:'Arcade temporarily unavailable'})}}
}
export default track(makeArcade(),'arcade');

/* Q40_TRACK */

