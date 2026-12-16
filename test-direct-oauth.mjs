import assert from 'node:assert/strict';import login from './api/auth/login.js';import callback from './api/auth/callback.js';process.env.DISCORD_CLIENT_ID='test-id';process.env.DISCORD_CLIENT_SECRET='test-secret';function response(){return {headers:{},setHeader(n,v){this.headers[n]=v},redirect(n,u){this.statusCode=n;this.location=u;return this},status(n){this.statusCode=n;return this},end(){return this},json(v){this.body=v;return this}}}for(const host of ['quizhex.vercel.app','neukoelln-quiz-night.vercel.app']){let res=response();await login({method:'GET',headers:{host},query:{}},res);assert.equal(res.statusCode,302);const url=new URL(res.location);assert.equal(url.origin,'https://discord.com');assert.equal(url.searchParams.get('redirect_uri'),'https://'+host+'/api/auth/callback');assert.equal(url.searchParams.get('scope'),'identify');const state=url.searchParams.get('state');assert.ok(/^[a-f0-9]{64}$/.test(state));assert.ok(res.headers['Set-Cookie'].some(x=>x.includes('__Host-qc_oauth='+state)));res=response();await callback({method:'GET',headers:{host},query:{state:'bad'}},res);assert.equal(res.location,'https://'+host+'/?auth=state');res=response();await callback({method:'GET',headers:{host,cookie:'__Host-qc_oauth='+state},query:{state,error:'access_denied'}},res);assert.equal(res.location,'https://'+host+'/?auth=cancelled')}let res=response();await callback({method:'GET',headers:{host:'untrusted.example'},query:{}},res);assert.equal(res.statusCode,400);console.log('V31.1 direct per-host OAuth redirects and callback state validation passed');
for(const onboard of ['de-v60','en']){
 const host='quizhex.vercel.app',req={method:'GET',headers:{host},query:{onboard}};let res=response();
 await login(req,res);const state=new URL(res.location).searchParams.get('state');
 assert.ok(res.headers['Set-Cookie'].some(x=>x.startsWith('__Host-qh_onboard='+onboard+';')));
 res=response();await callback({method:'GET',headers:{host,cookie:'__Host-qc_oauth='+state+'; __Host-qh_onboard='+onboard},query:{state,error:'access_denied'}},res);
 assert.equal(res.location,'https://'+host+(onboard.endsWith('-v60')?'/v60.html':'/')+'?auth=cancelled&onboard='+onboard);
 assert.ok(res.headers['Set-Cookie'].some(x=>x.startsWith('__Host-qh_onboard=;')&&x.includes('Max-Age=0')));
}
let invalid=response();await login({method:'GET',headers:{host:'preview.vercel.app'},query:{onboard:'https://evil.example/'}},invalid);assert.equal(invalid.location,'https://quizhex.vercel.app/api/auth/login');
let allowed=response();await login({method:'GET',headers:{host:'preview.vercel.app'},query:{onboard:'de-v60'}},allowed);assert.equal(allowed.location,'https://quizhex.vercel.app/api/auth/login?onboard=de-v60');
console.log('Onboarding language and fixed-path OAuth return, cancellation and redirect allowlist passed');

const {sameOrigin}=await import('./lib/hex-auth.js');
const envKeys=['VERCEL_ENV','VERCEL_URL','VERCEL_BRANCH_URL','QUIZHEX_ALLOWED_ORIGINS'],previous=Object.fromEntries(envKeys.map(k=>[k,process.env[k]]));
try{
 process.env.VERCEL_ENV='preview';process.env.VERCEL_URL='quizhex-preview-123.vercel.app';process.env.VERCEL_BRANCH_URL='quizhex-branch.vercel.app';delete process.env.QUIZHEX_ALLOWED_ORIGINS;
 const request=(origin,host,extra={})=>({headers:{origin,host,...extra}});
 assert.equal(sameOrigin(request('https://quizhex-preview-123.vercel.app','quizhex-preview-123.vercel.app')),true);
 assert.equal(sameOrigin(request('https://quizhex-branch.vercel.app','quizhex-branch.vercel.app')),true);
 assert.equal(sameOrigin(request('https://evil.vercel.app','evil.vercel.app')),false);
 assert.equal(sameOrigin(request('https://quizhex-preview-123.vercel.app','evil.vercel.app',{'x-forwarded-host':'quizhex-preview-123.vercel.app'})),false);
 assert.equal(sameOrigin(request('http://quizhex-preview-123.vercel.app','quizhex-preview-123.vercel.app')),false);
 assert.equal(sameOrigin(request('https://quizhex-preview-123.vercel.app.evil.example','quizhex-preview-123.vercel.app')),false);
 process.env.VERCEL_ENV='production';assert.equal(sameOrigin(request('https://quizhex-preview-123.vercel.app','quizhex-preview-123.vercel.app')),false);
 assert.equal(sameOrigin(request('https://quizhex.vercel.app','quizhex.vercel.app')),true);
 console.log('V61 exact preview same-origin and production/cross-origin isolation passed');
}finally{for(const k of envKeys){if(previous[k]===undefined)delete process.env[k];else process.env[k]=previous[k]}}
