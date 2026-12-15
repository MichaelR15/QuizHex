import fs from 'node:fs';import {spawnSync} from 'node:child_process';
const files=JSON.parse(fs.readFileSync(new URL('./test-list.json',import.meta.url)));let failed=0;
for(const file of files){console.log('\n=== '+file+' ===');const r=spawnSync(process.execPath,[file],{stdio:'inherit',timeout:120000});if(r.status!==0){failed++;console.error('FAILED: '+file)}}
console.log(`${files.length-failed}/${files.length} suites passed`);process.exitCode=failed?1:0;
