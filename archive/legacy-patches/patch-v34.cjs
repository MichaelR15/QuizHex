const fs=require('node:fs');let s=fs.readFileSync('test-release.mjs','utf8').replace(/'V33'/g,"'V34'").replace(/,'33'\);w\.eval\('q30Open\(\)'\)/g,",'34');w.eval('q30Open()')");fs.writeFileSync('test-release.mjs',s);s=fs.readFileSync('test-brand.mjs','utf8').replace("version:'33'","version:'34'");fs.writeFileSync('test-brand.mjs',s);
// Keep the V33 split-screen regression suite as an explicit legacy-layout fixture.
// V34 has its own UI regression test against the actual production HTML.
const html=fs.readFileSync('public/index.html','utf8'),a=html.indexOf('/* Q34_GEO_START */'),b=html.lastIndexOf("document.addEventListener('visibilitychange',()=>");
if(a<0||b<=a)throw Error('Cannot construct V33 test fixture');
const legacy=(html.slice(0,a)+html.slice(b)).replace("const Q30_RELEASE={version:'34'","const Q30_RELEASE={version:'33'");
fs.mkdirSync('test-fixtures',{recursive:true});fs.writeFileSync('test-fixtures/conquest-v33.html',legacy);
const file='test-conquest-v33-ui.mjs';s=fs.readFileSync(file,'utf8');if(!s.includes('test-fixtures/conquest-v33.html')){if(!s.includes('public/index.html'))throw Error('Legacy test fixture reference missing');s=s.replaceAll('public/index.html','test-fixtures/conquest-v33.html');fs.writeFileSync(file,s)}
