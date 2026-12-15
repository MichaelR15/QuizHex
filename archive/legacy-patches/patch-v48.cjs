const fs=require('node:fs');
const reset=process.argv[2]==='reset',edits=JSON.parse(fs.readFileSync('v48-edits.json','utf8'));
// Restore old patch anchors before running the historical release chain. Keep the
// corrected regression fixture and canonical UI assets in place.
for(const [file,changes] of Object.entries(edits)){
 if(file.startsWith('v47-assets/')||file.startsWith('test-'))continue;
 let s=fs.readFileSync(file,'utf8');
 for(const [old,next] of reset?[...changes].reverse():changes){
  const from=reset?next:old,to=reset?old:next;
  if(from.includes(to)?s.includes(from):!s.includes(to)&&s.includes(from))s=s.replaceAll(from,to);
  else if(!s.includes(to)&&!reset)throw Error('V48 patch anchor missing: '+file+' '+from.slice(0,80));
 }
 fs.writeFileSync(file,s);
}
for(const file of ['lib/support.js','public/support-v35.js']){
 let s=fs.readFileSync(file,'utf8');const [a,b]=reset?['48','47']:['47','48'];s=s.replaceAll(`VERSION='${a}.0.0'`,`VERSION='${b}.0.0'`).replaceAll(`'QuizHex V${a}'`,`'QuizHex V${b}'`);fs.writeFileSync(file,s);
}
if(!reset){
 for(const f of ['ui-v47.js','ui-v47.css'])fs.copyFileSync('v47-assets/'+f,'public/'+f);
 const r=JSON.parse(fs.readFileSync('ROADMAP.json','utf8'));r.version='48.0.0';r.qualitySweep={status:'integration candidate',limitations:['Full dependency-enabled build, live authenticated tests and deployment pending']};fs.writeFileSync('ROADMAP.json',JSON.stringify(r,null,2)+'\n');
}
