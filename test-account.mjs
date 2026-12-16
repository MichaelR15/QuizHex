import {freshProfile,privateView,publicView,sanitizeProfile,matchSummary,equal,cookieHeader} from './lib/accounts.js';import assert from 'node:assert/strict';const p=freshProfile({id:'123456789012345678',username:'test',global_name:'Test',avatar:'abc'});assert.equal(p.public,false);assert.equal(publicView(p).id,undefined);assert.equal(publicView(p).discordName,undefined);assert.equal(privateView(p).discordName,'test');assert.equal(sanitizeProfile({displayName:' test ',country:'GB',bio:'hello',public:true}).country,'GB');assert.equal(sanitizeProfile({displayName:'Test',country:'XX'}).country,'');assert.equal(equal('abc','abc'),true);assert.equal(equal('abc','abd'),false);assert.match(cookieHeader('__Host-qc_session','token',1),/HttpOnly; Secure; SameSite=Lax/);const player={name:'test',accountId:p.id,accountGeneration:p.generation,answers:{0:{choice:0,correct:true,points:500},1:{choice:2,correct:false,points:0}},activeFrom:0};const r={code:'ABC234',created:10,game:1,phase:'finished',pack:'uk',index:1,questions:[{},{}],players:[player],winners:['test']};const m=matchSummary(r,player);assert.equal(m.correct,1);assert.equal(m.points,500);assert.equal(m.questions,2);assert.equal(m.win,true);assert.equal(m.xp,125);assert.equal(matchSummary(r,{...player,spectator:true}),null);assert.equal(matchSummary({...r,phase:'question'},player),null);console.log('V15 account privacy, settings and verified match summary tests passed');
// V61: a ranked quitter remains a participant in the Elo transaction but is
// ordered below every non-forfeiting player, even after banking a large score.
const {recordRanked}=await import('./lib/accounts.js');
const oldFetch=globalThis.fetch,oldURL=process.env.UPSTASH_REDIS_REST_URL,oldToken=process.env.UPSTASH_REDIS_REST_TOKEN;
try{
 process.env.UPSTASH_REDIS_REST_URL='https://redis.example.invalid';process.env.UPSTASH_REDIS_REST_TOKEN='test';
 let payload;
 globalThis.fetch=async(url,opts)=>{payload=JSON.parse(opts.body);return {ok:true,json:async()=>({result:1})}};
 const forfeiter={...player,withdrawn:true},winner={...player,name:'winner',accountId:'123456789012345679',answers:{}};
 assert.equal(matchSummary({...r,players:[forfeiter,winner],winners:['winner']},forfeiter),null);
 await recordRanked({...r,config:{ranked:true},players:[forfeiter,winner]});
 assert.equal(payload[0],'EVAL');const rated=JSON.parse(payload[4]);assert.deepEqual(rated.map(x=>x.score),[-1,0]);assert.equal(rated.length,2);
 console.log('V61 Classic ranked forfeits cannot evade rating or claim rewards');
}finally{globalThis.fetch=oldFetch;if(oldURL===undefined)delete process.env.UPSTASH_REDIS_REST_URL;else process.env.UPSTASH_REDIS_REST_URL=oldURL;if(oldToken===undefined)delete process.env.UPSTASH_REDIS_REST_TOKEN;else process.env.UPSTASH_REDIS_REST_TOKEN=oldToken}
