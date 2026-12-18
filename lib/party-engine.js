import {newBallot,ballotView,ballotAction,ballotJoinAllowed,ballotGame,autoBotVotes} from './room-ballot.js';
import {randomBytes,randomInt,timingSafeEqual} from 'node:crypto';
export const VERSION='35.1.0',LEASE=180000,PARTY_TTL=86400,CHALLENGE_TTL=604800;
export const codeOK=x=>typeof x==='string'&&/^[A-Z2-9]{6}$/.test(x);
export const tokenOK=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
export const token=()=>randomBytes(32).toString('hex');
export const code=()=>Array.from({length:6},()=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return a[randomInt(a.length)]}).join('');
export function fail(message,status=400){throw Object.assign(Error(message),{status})}
export const clean=(v,n=24)=>typeof v==='string'?v.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,n):'';
export function parseCode(v){const s=String(v||'').trim().toUpperCase(),m=/^(?:(C|H|P|Q|A|I)-?)?([A-Z2-9]{6})$/.exec(s);if(!m)fail('Enter a valid room code');return {kind:{C:'classic',H:'conquest',P:'party',Q:'challenge',A:'arcade',I:'interactive'}[m[1]]||'auto',code:m[2]}}
const same=(a,b)=>tokenOK(a)&&tokenOK(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
export const REACTIONS=['🔥','😂','😱','👏','🎉','💀','👑','⚡'];
export function newParty(c,name,visibility,now=Date.now(),voting=false,avatar='😎'){const r={schema:1,code:c,visibility:visibility==='public'?'public':'private',host:null,players:[],chat:[],reactions:[],game:null,revision:0,created:now,updated:now};const p=addMember(r,name,now,avatar);r.host=p.id;if(voting)r.ballot=newBallot();return [r,p]}
export function addMember(r,name,now,avatar='😎',bot=false){name=clean(name);if(!name)fail('Enter your player name');if(r.ballot&&r.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))fail('Nickname already in use',409);if(r.players.length>=12)fail('Party is full',409);const av=clean(avatar,8)||'😎';const p={id:token(),name,avatar:av,bot:bot===true,joined:now,last:now};r.players.push(p);return p}
export function member(r,id){const p=r.players.find(p=>same(p.id,id));if(!p)fail('Party membership expired',403);return p}
export function elect(r,now){for(const x of r.players)if(x.bot)x.last=now;if(r.players.some(p=>!p.bot&&p.id===r.host&&now-p.last<=LEASE))return;const active=r.players.filter(p=>!p.bot&&now-p.last<=LEASE).sort((a,b)=>a.joined-b.joined||a.id.localeCompare(b.id));r.host=active[0]?.id||r.players.find(p=>!p.bot)?.id||r.players[0]?.id||null}
export function partyAction(r,b,now=Date.now()){
 let p;
 if(b.action==='partyJoin'){ballotJoinAllowed(r,now);p=addMember(r,b.name,now,b.avatar);elect(r,now)}
 else{p=member(r,b.token);p.last=now;elect(r,now);
  if(b.action==='partyLeave'){r.players=r.players.filter(x=>x!==p);elect(r,now);return {left:true}}
  if(b.action==='partyEnableVoting'){if(r.host!==p.id)fail('Only the party leader can enable voting',403);if(!r.ballot){r.ballot=newBallot();r.game=null;autoBotVotes(r,now)}}
  else if(b.action==='partyAddBot'){if(r.host!==p.id)fail('Only the party leader can add bots',403);ballotJoinAllowed(r,now);const max=r.ballot?.stage==='map'?4:r.ballot?8:12;if(r.players.length>=max)fail('No more bot seats available',409);const names=['Hex Bot','Nova Bot','Rune Bot','Pulse Bot','Spark Bot','Orbit Bot','Titan Bot'];let name=names.find(n=>!r.players.some(x=>x.name.toLowerCase()===n.toLowerCase()))||'Hex Bot '+(r.players.length+1);addMember(r,name,now,'🤖',true);autoBotVotes(r,now)}
  else if(['partyVote','partyBallotLock','partyBallotReset'].includes(b.action)){autoBotVotes(r,now);ballotAction(r,p,b,now)}
  else if(b.action==='partyChat'){const text=clean(b.text,200);if(!text)fail('Enter a message');if(!Array.isArray(r.chat))r.chat=[];r.chat.push({id:token().slice(0,12),playerId:p.id,name:p.name,avatar:p.avatar||'😎',text,at:now});if(r.chat.length>60)r.chat=r.chat.slice(-60)}
  else if(b.action==='partyReact'){const emoji=typeof b.emoji==='string'&&REACTIONS.includes(b.emoji)?b.emoji:'';if(!emoji)fail('Invalid reaction');if(!Array.isArray(r.reactions))r.reactions=[];r.reactions.push({id:token().slice(0,12),name:p.name,emoji,at:now});if(r.reactions.length>24)r.reactions=r.reactions.slice(-24)}
  else if(b.action==='partyGame'){if(r.host!==p.id)fail('Only the party leader can select the next game',403);if(b.game===null){if(r.ballot)fail('Start a new vote to clear the game',409);r.game=null}else{if(!['classic','conquest','arcade','interactive'].includes(b.game?.kind)||!codeOK(b.game?.code))fail('Invalid game link');ballotGame(r,b,now);r.game={kind:b.game.kind,code:b.game.code,changed:now,...(r.ballot?{mode:r.ballot.mode,map:r.ballot.map}:{})}}}
  else if(b.action==='partyVisibility'){if(r.host!==p.id)fail('Only the party leader can change visibility',403);r.visibility=b.visibility==='public'?'public':'private'}
  else if(b.action!=='partyState')fail('Unknown party action');
 }
 return {player:p};
}
export function partyView(r,p,now=Date.now()){for(const x of r.players)if(x.bot)x.last=now;return {code:r.code,visibility:r.visibility,revision:r.revision,game:r.game,...(r.ballot?{ballot:ballotView(r,p,now)}:{}),host:p.id===r.host,players:r.players.map(x=>({name:x.name,avatar:x.avatar||'😎',bot:!!x.bot,isMe:x.id===p.id,host:x.id===r.host,connected:x.bot||now-x.last<=LEASE})),chat:(r.chat||[]).map(m=>({id:m.id,name:m.name,avatar:m.avatar||'😎',text:m.text,at:m.at,isMe:m.playerId===p.id})),reactions:(r.reactions||[]).filter(x=>now-x.at<15000)}}
export function createChallenge(c,name,pack,questions,now=Date.now()){const safe=questions.filter(q=>['single','tf'].includes(q.kind)&&Array.isArray(q.options)&&q.options.length>=2&&q.options.length<=4&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<q.options.length&&q.de?.options?.length===q.options.length);const unique=[...new Map(safe.map(q=>[q.text,q])).values()].slice(0,10);if(unique.length!==10)fail('This pack does not have ten compatible questions',400);return {schema:1,code:c,creator:clean(name)||'QuizHex player',pack,questions:unique.map(q=>({text:q.text,options:q.options,de:{text:q.de.text,options:q.de.options},correct:q.correct})),attempts:[],created:now,updated:now,revision:0}}
export function challengeAction(r,b,now=Date.now()){
 if(now>=r.created+CHALLENGE_TTL*1000)fail('Challenge expired',410);
 if(b.action==='challengeJoin'){if(r.attempts.length>=30)fail('Challenge is full',409);const name=clean(b.name);if(!name)fail('Enter your player name');const p={id:token(),name,index:0,score:0,choices:[],started:now,finished:null};r.attempts.push(p);return p}
 const p=r.attempts.find(x=>same(x.id,b.token));if(!p)fail('Attempt expired',403);
 if(b.action==='challengeAnswer'){if(p.finished!==null||b.index!==p.index||!Number.isInteger(b.choice)||b.choice<0||b.choice>=r.questions[p.index].options.length)fail('This answer is no longer valid',409);(p.choices||(p.choices=[])).push(b.choice);if(r.questions[p.index].correct===b.choice)p.score++;p.index++;if(p.index===r.questions.length)p.finished=now}
 else if(b.action!=='challengeState')fail('Unknown challenge action');
 return p
}
export function challengeView(r,p=null){const q=p&&p.finished===null?r.questions[p.index]:null;const done=!!(p&&p.finished!==null);return {code:r.code,creator:r.creator,pack:r.pack,total:r.questions.length,expires:r.created+CHALLENGE_TTL*1000,me:p?{index:p.index,score:p.score,finished:done}:null,question:q?{text:q.text,options:q.options,de:q.de}:null,results:r.attempts.filter(x=>x.finished!==null).sort((a,b)=>b.score-a.score||(a.finished-a.started)-(b.finished-b.started)).map(x=>({name:x.name,score:x.score,seconds:Math.round((x.finished-x.started)/1000),isMe:x===p})),review:done?r.questions.map((item,i)=>({text:item.text,deText:item.de?.text||item.text,answer:item.options[item.correct]||'',deAnswer:item.de?.options?.[item.correct]||item.options[item.correct]||'',chosen:p.choices?.[i]!=null?(item.options[p.choices[i]]||'—'):'—',deChosen:p.choices?.[i]!=null?(item.de?.options?.[p.choices[i]]||item.options[p.choices[i]]||'—'):'—',correct:p.choices?.[i]===item.correct,points:p.choices?.[i]===item.correct?100:0})):undefined}}
export const CAS="local v=redis.call('GET',KEYS[1]); if not v or v~=ARGV[1] then return 0 end; redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1";
export const RATE="local n=tonumber(redis.call('GET',KEYS[1]) or '0'); if n>=tonumber(ARGV[1]) then return 0 end; redis.call('INCR',KEYS[1]); redis.call('EXPIRE',KEYS[1],60); return 1";
