import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
// Fail closed: unknown environments and production must run the full suite.
const preview=process.env.VERCEL_ENV==='preview'&&process.env.QUIZHEX_FULL_CHECK!=='1'&&!/^(release|rc)\//.test(process.env.VERCEL_GIT_COMMIT_REF||'');
function run(...args){const r=spawnSync(process.execPath,args,{stdio:'inherit',timeout:900000});if(r.error||r.status!==0){console.error('Build check failed:',args.join(' '),r.error?.message||r.status);process.exit(1)}}
const start=Date.now();
console.log(preview?'QuizHex fast preview: regenerate assets, check source syntax, run focused smoke tests.':'QuizHex full release validation.');
run('scripts/build.mjs');
if(preview){
 const files=[];
 function walk(dir,recursive){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory()&&recursive)walk(file,true);else if(entry.isFile()&&/\.(js|mjs|cjs)$/.test(entry.name))files.push(file)}}
 for(const dir of ['api','lib','scripts'])walk(dir,true);walk('public',false);
 for(const file of files)run('--check',file);
 console.log('Syntax checked '+files.length+' source files');
 // Design-only preview branch: the full legacy smoke suite passed on the initial
 // V62 build; focus subsequent design iterations on changed surfaces and the
 // previously intermittent interaction. Production/RC still run all tests.
 if(process.env.VERCEL_GIT_COMMIT_REF==='v62-designed-themes'){
  process.env.QUIZHEX_SMOKE='1';
  run('test-tabletop-v62.mjs');
  run('test-interactive-v6019.mjs');
  run('test-direct-oauth.mjs');
  delete process.env.QUIZHEX_SMOKE;
  console.log('V62 design preview checks passed; full regression suite is required for release.');
  console.log('QuizHex validation completed in '+Math.round((Date.now()-start)/1000)+'s');
  process.exit(0);
 }
 run('test-direct-oauth.mjs');
 run('test-theme-v6011.mjs');
 run('test-wiring-v6013.mjs');
 process.env.QUIZHEX_SMOKE='1';
 run('test-workspaces-v601.mjs');
 run('test-career-v603.mjs');
 run('test-social-v604.mjs');
 run('test-voting-v6017.mjs');
 run('test-map-preview-v605.mjs');
 run('test-interactive-v6019.mjs');
 run('test-onboarding-v6010.mjs');
 run('test-shell-v60.mjs');
 run('test-tabletop-v61.mjs');
 run('test-tabletop-v62.mjs');
 delete process.env.QUIZHEX_SMOKE;
 console.log('Fast preview checks passed; full regression suite is required for release.');
}else{delete process.env.QUIZHEX_SMOKE;run('scripts/test-all.mjs')}
console.log('QuizHex validation completed in '+Math.round((Date.now()-start)/1000)+'s');
