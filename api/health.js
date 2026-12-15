import arcade from '../lib/arcade-api.js';
import hub from '../lib/party-api.js';
import career from '../lib/career-api.js';
import progression from '../lib/progression-api.js';
import interactive from '../lib/interactive-api.js';
import {headers,redis,configured,getAccount} from '../lib/accounts.js';
import {credential} from '../lib/ai-quiz.js';
import {freePlan} from '../lib/free-plan.js';
import {sameOrigin} from '../lib/hex-auth.js';
import {VERSION,normalizeReport,storeReport,isAdmin,getReports,withTimeout} from '../lib/support.js';
export function makeHandler({store=redis,authConfigured=configured,aiCredential=credential,account=getAccount}={}){
 return async function handler(req,res){
  headers(res);if(req.query?.career==='1')return career(req,res);if(req.query?.progression==='1')return progression(req,res);if(req.query?.interactive==='1')return interactive(req,res);if(req.query?.arcade==='1')return arcade(req,res);/* Q36_ARCADE */if(req.query?.hub==='1')return hub(req,res);/* Q351_HUB */
  try{
   if(req.method==='GET'){
    if(req.query?.plan==='1')return res.status(200).json(freePlan());
    if(req.query?.admin==='1'){const a=await account(req);if(!isAdmin(a))return res.status(403).json({error:'Administrator access required'});return res.json({reports:await getReports(store)})}
    const ready=!!((process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL)&&(process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN));
    if(req.query?.detail!=='1')return res.status(ready?200:503).json({backend:'redis',configured:ready,roomExpiryHours:24});
    const started=Date.now();let storage='unavailable';try{const pong=await withTimeout(()=>store(['PING']));if(pong==='PONG'||pong===true)storage='responding'}catch{}
    let ai=false;try{ai=!!aiCredential(req)}catch{}
    return res.status(200).json({version:VERSION,checkedAt:new Date().toISOString(),services:{website:'responding',roomStorage:storage,accountSetup:authConfigured()?'configured':'not-configured',aiSetup:ai?'configured':'not-configured'},storageProbeMs:Date.now()-started,note:'Storage probe only. Login, AI generation and complete games are not exercised.'})
   }
   if(req.method!=='POST')return res.status(405).json({error:'Use GET or POST'});
   if(!sameOrigin(req))return res.status(403).json({error:'Invalid origin'});
   const raw=typeof req.body==='string'?req.body:JSON.stringify(req.body||{});if(Buffer.byteLength(raw)>4000)return res.status(413).json({error:'Report too large'});
   let body;try{body=JSON.parse(raw)}catch{return res.status(400).json({error:'Invalid JSON'})}
   return res.status(201).json(await storeReport(store,req,normalizeReport(body)));
  }catch(e){if(!e.status)console.warn('QuizHex support service unavailable',e.name);return res.status(e.status||503).json({error:e.status?e.message:'Support service temporarily unavailable'})}
 }
}
export default makeHandler();

/* Q38_INTERACTIVE */

/* Q39_PROGRESS */

/* Q40_CAREER */
