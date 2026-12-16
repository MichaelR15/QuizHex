import {random,redis,cookie,cookieHeader,equal,headers,makeSession} from './accounts.js';
export const HEX='https://quizhex.vercel.app',LEGACY='https://neukoelln-quiz-night.vercel.app';
export const NONCE='__Host-qh_browser',TRANSFER='__Host-qh_transfer';
export const validToken=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
export const isHex=req=>req.headers?.host==='quizhex.vercel.app';
export const isLegacy=req=>req.headers?.host==='neukoelln-quiz-night.vercel.app';
export function sameOrigin(req){const origin=req.headers?.origin;if(origin===LEGACY||origin===HEX)return true;if(typeof origin!=='string')return false;
 // Vercel provides exact deployment/branch hostnames at runtime. Never trust
 // an arbitrary *.vercel.app origin or a client-supplied forwarded hostname.
 if(process.env.VERCEL_ENV==='preview'){
  const host=req.headers?.host;
  const allowed=[process.env.VERCEL_URL,process.env.VERCEL_BRANCH_URL].filter(x=>typeof x==='string'&&/^[a-z0-9-]+\.vercel\.app$/.test(x));
  if(allowed.includes(host)&&origin==='https://'+host)return true;
 }
 return String(process.env.QUIZHEX_ALLOWED_ORIGINS||'').split(',').map(x=>x.trim()).some(x=>{try{const u=new URL(x);return u.protocol==='https:'&&u.origin===x&&x===origin}catch{return false}})}
export function beginHex(res){const nonce=random();res.setHeader('Set-Cookie',cookieHeader(NONCE,nonce,600));return res.redirect(302,LEGACY+'/api/auth/login?hexNonce='+nonce)}
export async function transferSession(res,profile,nonce){if(!validToken(nonce))throw Error('Invalid login transfer');const session=await makeSession(profile),ticket=random();await redis(['SET','qc:hex:ticket:'+ticket,JSON.stringify({nonce,session}),'EX',90]);return res.redirect(302,HEX+'/api/auth/finish?ticket='+ticket)}
const consumeLua="local raw=redis.call('GET',KEYS[1]); if not raw then return false end; local value=cjson.decode(raw); if value.nonce~=ARGV[1] then return false end; redis.call('DEL',KEYS[1]); return value.session";
export async function consumeTicket(ticket,nonce,store=redis){if(!validToken(ticket)||!validToken(nonce))return null;return await store(['EVAL',consumeLua,1,'qc:hex:ticket:'+ticket,nonce])}

