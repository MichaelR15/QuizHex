import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const dependencies=['world-atlas/countries-50m.json','world-atlas/countries-110m.json','topojson-client','d3-geo','three','pdfjs-dist'];
for(const name of dependencies){try{require.resolve(name)}catch{console.error('Missing build dependency: '+name+'. Run npm install first.');process.exit(1)}}
const copy=(from,to)=>{fs.mkdirSync(to,{recursive:true});for(const name of fs.readdirSync(from))if(name.endsWith('.js')||name==='LICENSE'||name.endsWith('.mjs'))fs.copyFileSync(from+'/'+name,to+'/'+name)};
copy('node_modules/three/build','public/three');copy('node_modules/pdfjs-dist/build','public/pdfjs');
for(const [file,args] of [['build-geography.mjs',[]],['build-question-maps.mjs',[]],['build-interactive-map.mjs',[]],['prepare-icons.cjs',[]]]){const r=spawnSync(process.execPath,[file,...args],{stdio:'inherit'});if(r.status!==0)process.exit(r.status||1)}
for(const f of ['lib/conquest-geography.generated.js','lib/question-maps.generated.js','public/interactive-map.svg','public/three/three.module.js','public/pdfjs/pdf.mjs','public/pdfjs/pdf.worker.mjs','public/icon-192.png','public/icon-512.png','public/emoji/1f1ec-1f1e7.svg'])if(!fs.statSync(f).size)throw Error('Missing asset '+f);
console.log('QuizHex assets built from current source; no historical patches replayed.');

/* V60.5 — catalogue thumbnails are derived from the authoritative board generator. */
const {MAPS,SIZES,makeMap}=await import('../lib/conquest-maps.js');
const previews=Object.fromEntries(MAPS.map(map=>[map,Object.fromEntries(SIZES.map(size=>[size,makeMap(map,size).map(t=>[t.q,t.r])]))]));
fs.writeFileSync('public/v60-map-previews.json',JSON.stringify(previews));
console.log('QuizHex map previews: '+MAPS.length+' maps, '+SIZES.length+' scales');
