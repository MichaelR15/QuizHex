// Shared server-authoritative completion across game families. No client scores or account IDs accepted.
import {redis,accountKey,validId} from './accounts.js';
import * as C from './career.js';
import * as P from './progression.js';
export const ROOM_KEYS=Object.freeze({conquest:'qh:conquest:v33:',arcade:'qh:arcade:v36:room:',interactive:'qh:interactive:v38:'});
const CAS="local a=redis.call('GET',KEYS[2]); if not a or cjson.decode(a).generation~=ARGV[3] then return -1 end; local v=redis.call('GET',KEYS[1]); if (not v and ARGV[1]~='') or (v and v~=ARGV[1]) then return 0 end; redis.call('SET',KEYS[1],ARGV[2]); return 1";
const validProfile=a=>validId(a?.id)&&typeof a.generation==='string'&&a.generation.length>0;
export async function linkFor(store,mode,p,r){
 if(mode==='interactive'||mode==='classic')return validProfile({id:p.accountId,generation:p.accountGeneration})?{id:p.accountId,generation:p.accountGeneration,identity:C.identity({id:p.accountId,generation:p.accountGeneration})}:null;
 const t=C.playerToken(p);if(!t)return null;const x=C.parse(await store(['GET',C.linkKey(mode,t)]));return x?.code===r.code&&typeof x.identity==='string'?x:null;
}
export function addRivals(match,mode,r,p,links){match.rivals=[];const own=links.get(p)?.identity;if(!own)return match;
 for(const other of r.players){if(other===p||other.bot||other.spectator)continue;const id=links.get(other)?.identity,side=mode==='conquest'?other.side:other.slot;if(!id||id===own||side===match.slot||match.rivals.some(x=>x.key===id))continue;const win=Array.isArray(r.winner)&&r.winner.includes(side);let result=match.win&&!win?'win':!match.win&&win?'loss':null;if(result===null&&mode!=='conquest'&&Number.isFinite(p.score)&&Number.isFinite(other.score))result=p.score>other.score?'win':p.score<other.score?'loss':'tie';if(result!==null)match.rivals.push({key:id,name:other.name,result})}return match
}
async function modify(store,profile,key,fresh,mutate){for(let i=0;i<8;i++){const raw=await store(['GET',key]),old=C.parse(raw),p=old?.generation===profile.generation?old:fresh(),before=raw==null?'':typeof raw==='string'?raw:JSON.stringify(raw);const result=mutate(p);if(result===false)return false;const n=Number(await store(['EVAL',CAS,2,key,accountKey(profile.id),before,JSON.stringify(p),profile.generation]));if(n===1)return result;if(n===-1)return false}throw Error('Completion contention; retry')}
export async function grantVerified(store,profile,match,now){if(!validProfile(profile))return false;
 // Account existence and generation are checked atomically with the writes.
 if(match.mode!=='classic')await modify(store,profile,C.key(profile.id),()=>C.fresh(profile.generation),p=>C.update(p,match,now));
 if(!Number.isInteger(match.questions)||match.questions<5||!Number.isInteger(match.correct)||match.correct<0||match.correct>match.questions)return false;
 return modify(store,profile,P.key(profile.id),()=>P.fresh(profile.generation,now),p=>{P.rotate(p,now);const id=match.mode==='interactive'?match.id.replace(/^interactive:/,''):match.id;if(p.receipts.some(x=>x.id===id)||p.daily.matches>=5)return false;return P.grantMatch(p,id,match.correct,now)});
}
export async function finalizeRoom(mode,r,{store=redis,now=Date.now(),classicSummary}={}){if(!r||r.phase!=='finished'||!Array.isArray(r.players)||!Number.isFinite(r.created)||r.created>now||now-r.created>7*86400000)return false;
 const marker='qh:completion:v49:'+mode+':'+r.code+':'+r.created+':'+(mode==='classic'?(r.game||1):1);
 if(await store(['GET',marker]))return true;
 const links=new Map(await Promise.all(r.players.filter(p=>!p.bot&&!p.spectator).map(async p=>[p,await linkFor(store,mode,p,r)])));
 // Only current generation accounts are eligible. Old token links retain manual career claims.
 const jobs=[];for(const [p,link] of links){if(!validProfile(link)||link.identity!==C.identity(link))continue;let match;
  if(mode==='classic'){const m=classicSummary?.(r,p);if(!m)continue;match={...m,mode,id:'classic:'+m.id};}
  else{try{match=C.summarize(mode,r,p,now)}catch(e){if(e.status===409)continue;throw e}addRivals(match,mode,r,p,links)}
  jobs.push({link,match});
 }
 await Promise.all(jobs.map(({link,match})=>grantVerified(store,link,match,now)));
 await store(['SET',marker,'1','EX',86400]);return true;
}
export async function finalizeStored(mode,code,{store=redis,now=Date.now()}={}){if(!Object.hasOwn(ROOM_KEYS,mode)||typeof code!=='string'||!/^[A-Z2-9]{6}$/.test(code))return false;const r=C.parse(await store(['GET',ROOM_KEYS[mode]+code]));return finalizeRoom(mode,r,{store,now})}
