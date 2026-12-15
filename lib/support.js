import {randomBytes,createHash} from 'node:crypto';
export const VERSION='51.0.0';
export const categories=['bug','question','accessibility','connection','suggestion','diagnostic'];
export const surfaces=['home','classic','conquest','practice','other'];
export const REPORT_KEY='qh:support:v35:reports';
export const RATE_LUA="local u=tonumber(redis.call('GET',KEYS[1]) or '0'); local g=tonumber(redis.call('GET',KEYS[2]) or '0'); if u>=tonumber(ARGV[1]) or g>=250 then return 0 end; redis.call('INCR',KEYS[1]); redis.call('EXPIRE',KEYS[1],86400); redis.call('INCR',KEYS[2]); redis.call('EXPIRE',KEYS[2],86400); redis.call('ZADD',KEYS[3],ARGV[2],ARGV[3]); redis.call('ZREMRANGEBYSCORE',KEYS[3],'-inf',ARGV[4]); local n=redis.call('ZCARD',KEYS[3]); if n>500 then redis.call('ZREMRANGEBYRANK',KEYS[3],0,n-501) end; redis.call('EXPIRE',KEYS[3],2592000); return 1";
const hash=s=>createHash('sha256').update(s).digest('hex');
function problem(message,status=400){throw Object.assign(Error(message),{status})}
export function normalizeReport(b,now=Date.now()){
 if(!b||typeof b!=='object'||Array.isArray(b)||!categories.includes(b.category))problem('Choose a report category');
 const diagnostic=b.category==='diagnostic';if(diagnostic&&b.consent!==true)problem('Diagnostic consent required');
 const message=typeof b.message==='string'?b.message.replace(/[\x00-\x1f\x7f]/g,' ').trim():'';
 if(!diagnostic&&(message.length<5||message.length>1000))problem('Enter 5–1000 characters');
 const d=b.details&&typeof b.details==='object'?b.details:{};
 const details={surface:surfaces.includes(d.surface)?d.surface:'other',language:d.language==='de'?'de':'en',viewport:['small','medium','large'].includes(d.viewport)?d.viewport:'unknown',online:d.online===true};
 if(diagnostic){if(!['script-error','unhandled-rejection'].includes(d.event))problem('Unknown diagnostic event');details.event=d.event}
 return {id:randomBytes(10).toString('hex'),version:VERSION,at:now,category:b.category,message:diagnostic?'':message,details};
}
export async function storeReport(store,req,report){
 const day=new Date(report.at).toISOString().slice(0,10);
 const address=String(req.headers?.['x-real-ip']||req.headers?.['x-forwarded-for']||'unknown').split(',')[0].trim().slice(0,100);
 const salt=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN||'support-test';
 const key='qh:support:v35:rate:'+hash(salt+':'+day+':'+address);
 const result=await store(['EVAL',RATE_LUA,3,key,'qh:support:v35:daily:'+day,REPORT_KEY,report.category==='diagnostic'?2:8,report.at,JSON.stringify(report),report.at-30*86400000]);
 if(Number(result)!==1)problem('Report limit reached. Please try again tomorrow.',429);
 return {ok:true,id:report.id};
}
export function isAdmin(account,allow=process.env.QUIZHEX_ADMIN_IDS||''){
 const id=account?.profile?.id;
 return typeof id==='string'&&/^\d{15,25}$/.test(id)&&allow.split(',').map(s=>s.trim()).filter(s=>/^\d{15,25}$/.test(s)).includes(id);
}
export async function getReports(store,now=Date.now()){
 const values=await store(['ZREVRANGEBYSCORE',REPORT_KEY,'+inf',now-30*86400000,'LIMIT',0,100]);
 return (Array.isArray(values)?values:[]).map(s=>{try{return typeof s==='string'?JSON.parse(s):s}catch{return null}}).filter(r=>r&&categories.includes(r.category)&&typeof r.id==='string');
}
export function withTimeout(task,ms=2000){let timer;return Promise.race([Promise.resolve().then(task),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),ms)})]).finally(()=>clearTimeout(timer))}
