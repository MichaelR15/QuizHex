import fs from 'node:fs';
export function currentHTML(){return fs.readFileSync('public/index.html','utf8').replace('<link rel="stylesheet" href="/core.css">',()=>'<style>'+fs.readFileSync('public/core.css','utf8')+'</style>').replace('<script src="/core.js"></script>',()=>'<script>'+fs.readFileSync('public/core.js','utf8')+'</script>')}
