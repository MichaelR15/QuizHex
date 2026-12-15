import {EXTRA_MAPS} from './conquest-worlds.js';
// Fictional/custom boards and non-map APIs remain testable without generated geographic assets.
let geography={};try{({geography}=await import('./conquest-geography.generated.js'))}catch(e){if(e.code!=='ERR_MODULE_NOT_FOUND'||!String(e.message).includes('conquest-geography.generated.js'))throw e}
export const MAPS=['kingdom','archipelago','world','europe','uk','germany','norfolk',...EXTRA_MAPS],SIZES=[2,3,4,5];
export const distance=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r));
const hash=(q,r)=>((q+101)*73856093^(r+101)*19349663)>>>0;
const islands=[[-2,-1,1],[2,-2,1],[-1,3,1],[3,2,1]];
export function makeMap(map='kingdom',size=3){map=MAPS.includes(map)?map:'kingdom';size=SIZES.includes(size)?size:3;const geographic=geography[map];if(!geographic&&!['kingdom','archipelago'].includes(map))throw Object.assign(Error('Geographic map assets unavailable; rebuild QuizHex'),{status:503});let tiles=[];if(geographic)tiles=geographic.scales[size].tiles.map(x=>({...x}));else if(map==='kingdom'){for(let r=-size;r<=size;r++)for(let q=-size;q<=size;q++)if(Math.abs(q+r)<=size)tiles.push({q,r})}else{const scale=size/3;for(let r=-size*2;r<=size*2;r++)for(let q=-size*2;q<=size*2;q++)if(islands.some(([x,y,z])=>distance({q,r},{q:Math.round(x*scale),r:Math.round(y*scale)})<=Math.max(1,Math.round(z*scale))))tiles.push({q,r})}
return tiles.map(t=>{const n=hash(t.q,t.r);return {...t,id:t.q+','+t.r,owner:null,capital:null,bonus:n%13===0,removed:false,coast:tiles.filter(o=>distance(t,o)===1).length<6,biome:'grass',variant:n%6,...(geographic?{geo:34}:{})}})}
export function capitals(tiles,count){const a=tiles.filter(t=>!t.removed),chosen=[a.slice().sort((x,y)=>x.q+x.r*.3-y.q-y.r*.3)[0]];while(chosen.length<count){const next=a.filter(t=>!chosen.includes(t)).sort((x,y)=>Math.min(...chosen.map(c=>distance(y,c)))-Math.min(...chosen.map(c=>distance(x,c))))[0];if(!next)break;chosen.push(next)}return chosen}

/* Q37_MAPS */
