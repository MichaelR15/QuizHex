import fs from 'node:fs';import {createRequire} from 'node:module';import {feature,merge} from 'topojson-client';import {geoPath,geoMercator,geoNaturalEarth1,geoProjection,geoArea,geoCentroid} from 'd3-geo';
const require=createRequire(import.meta.url),atlas=require('world-atlas/countries-50m.json'),countries=feature(atlas,atlas.objects.countries).features;
const source=JSON.parse(fs.readFileSync('data/norfolk.geojson','utf8'));
source.geometry.coordinates=source.geometry.coordinates.map(p=>geoArea({type:'Polygon',coordinates:p})>2*Math.PI?p.map(r=>[...r].reverse()):p);
const ids=new Set(['008','020','040','056','070','100','112','191','196','203','208','233','246','250','276','300','348','352','372','380','428','438','440','442','470','492','498','499','528','578','616','620','642','643','674','688','703','705','724','752','756','792','804','807','826','336','983']);
const byId=id=>countries.find(f=>String(f.id).padStart(3,'0')===id);
const world=merge(atlas,atlas.objects.countries.geometries.filter(g=>String(g.id)!=='010'));
const europe=merge(atlas,atlas.objects.countries.geometries.filter(g=>ids.has(String(g.id).padStart(3,'0'))));
const geo={world,europe,uk:byId('826'),germany:byId('276'),norfolk:source};

// Extra Natural Earth country and regional silhouettes. Keep each board made of full hexes.
const region=ids=>merge(atlas,atlas.objects.countries.geometries.filter(g=>ids.split(' ').includes(String(g.id).padStart(3,'0'))));
const mainland=(f,keep)=>{if(!f)return f;const g=f.geometry||f,polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;const selected=polys.filter(p=>keep(geoCentroid({type:'Polygon',coordinates:p})));return {type:'MultiPolygon',coordinates:selected}};
Object.assign(geo,{
 france:mainland(byId('250'),([x,y])=>x>-8&&x<11&&y>41&&y<52),spain:mainland(byId('724'),([x,y])=>x>-11&&x<5&&y>35&&y<45),italy:byId('380'),ireland:byId('372'),netherlands:mainland(byId('528'),([x,y])=>x>2&&x<8&&y>50&&y<54),poland:byId('616'),japan:byId('392'),australia:byId('036'),brazil:byId('076'),usa:mainland(byId('840'),([x,y])=>x>-130&&x<-60&&y>23&&y<51),canada:byId('124'),
 africa:region('012 024 204 072 854 108 120 132 140 148 174 178 180 262 818 226 232 231 266 270 288 324 624 384 404 426 430 434 450 454 466 478 480 504 508 516 562 566 646 678 686 690 694 706 710 728 729 748 834 768 788 800 894 716 732'),
 southamerica:region('032 068 076 152 170 218 238 328 600 604 740 858 862'),
 northamerica:region('084 124 188 192 212 214 222 304 308 320 332 340 388 484 558 591 630 659 662 670 780 840 044 028 052'),
 oceania:region('036 242 296 584 583 520 554 585 598 882 090 776 798 548 540')
});

const target=[0,0,66,100,142,178],data={};
const rnd=n=>Math.round(n*10)/10;
function contains(x,y,rings){let hit=false;for(const r of rings){if(x<r.box[0]||x>r.box[2]||y<r.box[1]||y>r.box[3])continue;const p=r.p;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit}}return hit}
function collect(proj,obj){let rings=[],ring;const ctx={moveTo(x,y){ring=[[x,y]]},lineTo(x,y){ring.push([x,y])},closePath(){if(ring?.length>2){const p=ring.map(([x,y])=>[rnd(x),rnd(y)]);const box=[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];if((box[2]-box[0])*(box[3]-box[1])>.6)rings.push({p,box})}ring=null},arc(){}};geoPath(proj,ctx)(obj);return rings}
for(const [key,obj] of Object.entries(geo)){if(!obj)throw Error('Missing geographic source '+key);let proj;if(key==='world')proj=geoNaturalEarth1().fitExtent([[10,10],[990,590]],obj);else if(['africa','southamerica','northamerica','oceania'].includes(key)){proj=geoNaturalEarth1().rotate(key==='northamerica'?[100,0]:key==='oceania'?[-160,0]:[0,0]).fitExtent([[10,10],[990,790]],obj)}else if(key==='europe'){const raw=(l,p)=>[l*.65,p];raw.invert=(x,y)=>[x/.65,y];proj=geoProjection(raw).center([17.5,53]).scale(1000/(85*Math.PI/180*.65)).translate([500,345]).clipExtent([[0,0],[1000,690]])}else proj=geoMercator().fitExtent([[10,10],[990,990]],obj);
const rings=collect(proj,obj);if(!rings.length)throw Error('Empty '+key);const bounds=[Math.min(...rings.map(r=>r.box[0])),Math.min(...rings.map(r=>r.box[1])),Math.max(...rings.map(r=>r.box[2])),Math.max(...rings.map(r=>r.box[3]))],w=bounds[2]-bounds[0],height=bounds[3]-bounds[1],ox=(bounds[0]+bounds[2])/2,oy=(bounds[1]+bounds[3])/2,path=rings.map(r=>'M'+r.p.map(p=>p.join(',')).join('L')+'Z').join('');let area=0;for(let y=bounds[1];y<=bounds[3];y+=8)for(let x=bounds[0];x<=bounds[2];x+=8)if(contains(x,y,rings))area+=64;
const scales={};for(const size of [2,3,4,5]){let radius=Math.sqrt(area/(target[size]*2.598)),tiles=[];function grid(R){const W=Math.sqrt(3)*R,limitR=Math.ceil(height/(3*R))+2,limitQ=Math.ceil(w/(2*W)+limitR/2)+2,out=[];for(let r=-limitR;r<=limitR;r++)for(let q=-limitQ;q<=limitQ;q++){const x=ox+(q+r/2)*W,y=oy+r*R*1.5;let hits=contains(x,y,rings)?2:0;for(let j=0;j<6;j++){const a=Math.PI*j/3-Math.PI/2;if(contains(x+R*.72*Math.cos(a),y+R*.72*Math.sin(a),rings))hits++}if(hits>=3)out.push({q,r})}return out}for(let i=0;i<12;i++){tiles=grid(radius);if(tiles.length<=Math.min(195,target[size]+15)&&tiles.length>=target[size]-12)break;radius*=Math.sqrt(Math.max(1,tiles.length)/target[size]);radius*=tiles.length>195?1.02:1}if(tiles.length>200){while(tiles.length>195){radius*=1.04;tiles=grid(radius)}}if(tiles.length<30)throw Error('Too few hexes '+key+' '+size);scales[size]={tiles,scale:25/radius,ox,oy};}
data[key]={path,bounds,scales};console.log('Geography '+key+': '+Object.values(scales).map(x=>x.tiles.length).join(', ')+' tiles, '+rings.length+' rings');}
const ui={};
fs.writeFileSync('lib/conquest-geography.generated.js','export const geography='+JSON.stringify(data)+';\n');
const file='public/core.js';let html=fs.readFileSync(file,'utf8');const a='/* Q34_GEO_START */',b='/* Q34_GEO_END */',i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error('Geography injection anchors missing');html=html.slice(0,i)+a+'const Q34_GEOGRAPHY='+JSON.stringify(ui)+';'+html.slice(j);fs.writeFileSync(file,html);

/* Q37_GEOGRAPHY */
