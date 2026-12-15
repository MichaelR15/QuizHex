import fs from 'node:fs';import {createRequire} from 'node:module';import {feature,merge} from 'topojson-client';import {geoPath,geoMercator,geoNaturalEarth1,geoConicConformal} from 'd3-geo';
const require=createRequire(import.meta.url),atlas=require('world-atlas/countries-50m.json'),low=require('world-atlas/countries-110m.json');
const ids=new Set(['008','020','040','056','070','100','112','191','196','203','208','233','246','250','276','300','348','352','372','380','428','438','440','442','470','492','498','499','528','578','616','620','642','643','674','688','703','705','724','752','756','792','804','807','826','336','983']);
const city={
 britain:[['Manchester',-2.2426,53.4808],['Norwich',1.2974,52.6309],['Edinburgh',-3.1883,55.9533],['London',-.1276,51.5072]],
 europe:[['Paris',2.3522,48.8566],['Berlin',13.4050,52.5200],['Madrid',-3.7038,40.4168],['Rome',12.4964,41.9028]],
 world:[['Tokyo',139.6917,35.6895],['Sydney',151.2093,-33.8688],['New York',-74.0060,40.7128],['London',-.1276,51.5072]]
};
const data={};
const uk=feature(atlas,atlas.objects.countries.geometries.find(g=>String(g.id).padStart(3,'0')==='826'));
const europe=feature(low,low.objects.countries).features.filter(f=>ids.has(String(f.id).padStart(3,'0')));
const world=merge(low,low.objects.countries.geometries.filter(g=>String(g.id).padStart(3,'0')!=='010'));
const round=x=>Math.round(x*10)/10;
for(const key of Object.keys(city)){
 let width=key==='world'?640:key==='europe'?520:400,height=key==='world'?350:390,projection,shapes;
 if(key==='britain'){projection=geoMercator().fitExtent([[20,17],[width-20,height-17]],uk);shapes=[uk]}
 else if(key==='europe'){projection=geoConicConformal().parallels([37,65]).rotate([-13,0]).center([0,52]).scale(385).translate([width/2,height/2]).clipExtent([[8,8],[width-8,height-8]]);shapes=europe}
 else{projection=geoNaturalEarth1().fitExtent([[12,12],[width-12,height-12]],world);shapes=[world]}
 const path=geoPath(projection).digits(1),paths=shapes.map(s=>path(s)).filter(Boolean);
 const points=city[key].map(([name,lon,lat],i)=>{const [x,y]=projection([lon,lat]);if(x<16||x>width-16||y<16||y>height-16)throw Error('Map marker outside view: '+key+' '+name);return {label:'ABCD'[i],x:round(x),y:round(y)}});
 for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)if(Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y)<29)throw Error('Overlapping markers '+key+' '+i+' '+j);
 data[key]={width,height,paths,points};
 console.log('Question map '+key+': '+points.map(p=>p.label+'('+p.x+','+p.y+')').join(' '));
}
fs.writeFileSync('lib/question-maps.generated.js','export const questionMaps='+JSON.stringify(data)+';\n');
let h=fs.readFileSync('public/core.js','utf8'),a='/* Q342_MAPDATA_START */',b='/* Q342_MAPDATA_END */',i=h.indexOf(a),j=h.indexOf(b,i);if(i<0||j<0)throw Error('Missing question map asset anchors');h=h.slice(0,i)+a+'const Q342_MAPS='+JSON.stringify(data)+';'+h.slice(j);fs.writeFileSync('public/core.js',h);
