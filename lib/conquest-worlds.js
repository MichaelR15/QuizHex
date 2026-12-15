// Shared, bounded Conquest world rules. No user-supplied HTML or geometry.
export const EXTRA_MAPS=['france','spain','italy','ireland','netherlands','poland','japan','australia','brazil','usa','canada','africa','southamerica','northamerica','oceania'];
export const CAMPAIGNS=[
 {id:'frontier',map:'kingdom',size:2,mode:'classic',tempo:'round',rounds:5,bots:1,botSkill:'easy',difficulty:'mixed'},
 {id:'islands',map:'archipelago',size:3,mode:'domination',tempo:'round',rounds:10,bots:1,botSkill:'medium',difficulty:'mixed'},
 {id:'europe',map:'europe',size:3,mode:'capital',tempo:'turn',rounds:10,bots:2,botSkill:'medium',difficulty:'mixed'},
 {id:'world',map:'world',size:4,mode:'classic',tempo:'rush',duration:5,bots:3,botSkill:'hard',difficulty:'mixed'}
];
export const SPECIAL={city:3,port:2,airport:2,resource:3};
const hash=(q,r)=>((q+101)*73856093^(r+101)*19349663)>>>0;
const neighbors=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
export function validateCustom(input){
 if(!Array.isArray(input)||input.length<12||input.length>150)throw Object.assign(Error('Custom maps need 12–150 connected hexes'),{status:400});
 const cells=new Map();for(const x of input){if(!Array.isArray(x)||x.length!==2||!x.every(Number.isInteger)||Math.abs(x[0])>10||Math.abs(x[1])>10)throw Object.assign(Error('Invalid custom tile'),{status:400});const [q,r]=x,k=q+','+r;if(cells.has(k))throw Object.assign(Error('Duplicate custom tile'),{status:400});cells.set(k,{q,r,id:k})}
 const stack=[cells.values().next().value],seen=new Set();while(stack.length){const t=stack.pop();if(seen.has(t.id))continue;seen.add(t.id);for(const [q,r] of neighbors){const x=cells.get((t.q+q)+','+(t.r+r));if(x&&!seen.has(x.id))stack.push(x)}}if(seen.size!==cells.size)throw Object.assign(Error('Custom tiles must form one connected map'),{status:400});
 return [...cells.values()].map(t=>({...t,owner:null,capital:null,bonus:hash(t.q,t.r)%13===0,removed:false,coast:neighbors.some(([q,r])=>!cells.has((t.q+q)+','+(t.r+r))),biome:'grass',variant:hash(t.q,t.r)%6})).sort((a,b)=>a.r-b.r||a.q-b.q)
}
export function decorateTiles(tiles){for(const t of tiles){const h=hash(t.q,t.r);t.terrain=['grass','forest','grass','mountain','village','sand','grass'][h%7];t.special=t.bonus?(t.coast?'port':['city','resource','airport'][Math.floor(h/7)%3]):h%17===0?'airport':h%19===0?'city':null;if(t.special)t.bonus=true}return tiles}
export function points(t,enabled){return enabled&&t.special?SPECIAL[t.special]||1:t.bonus?3:1}
export function setupWorld(r,opts){r.worldRules=opts.worldRules===true;r.powers=opts.powers===true;r.campaign=CAMPAIGNS.some(x=>x.id===opts.campaign)&&opts.solo===true?opts.campaign:null;if(r.worldRules)decorateTiles(r.tiles);r.powerUsed={};r.reach={};r.replay=null;return r}
export function replayStart(r){r.replay={initial:r.tiles.map(t=>({id:t.id,owner:t.owner,capital:t.capital,removed:t.removed})),events:[],truncated:false};for(const t of r.tiles)if(t.capital!==null){t.special=null;t.bonus=false}}
export function replayEvent(r,event){if(!r.replay)return;if(r.replay.events.length>=3000){r.replay.truncated=true;return}r.replay.events.push(event)}
export function usePower(r,p,kind,qid,now){if(!r.powers||!r.players.includes(p)||p.bot||p.qid!==qid||now>=p.deadline||r.phase==='finished')throw Object.assign(Error('Power-up unavailable'),{status:409});const key=p.side+':'+kind;if(r.powerUsed?.[key])throw Object.assign(Error('Power-up already used'),{status:409});if(kind==='airlift'){if(p.status!=='claim'||!r.tiles.some(t=>t.owner===null&&!t.removed&&t.capital===null))throw Object.assign(Error('Airlift needs an available neutral tile'),{status:409});(r.reach??={})[p.side]=true}else if(kind==='scout'){const q=r.tempo==='rush'?p.question:r.shared;if(p.status!=='question'||!q||!Array.isArray(q.options)||q.options.length<3)throw Object.assign(Error('Scout needs at least three options'),{status:409});p.hint={qid:p.qid,index:q.options.findIndex((_,i)=>i!==q.correct)}}else throw Object.assign(Error('Unknown power-up'),{status:400});(r.powerUsed??={})[key]=true;r.seq++;return true}
export function powerView(r,p){return r.powers&&p?{airlift:!r.powerUsed?.[p.side+':airlift'],scout:!r.powerUsed?.[p.side+':scout'],active:!!r.reach?.[p.side],hint:p.hint?.qid===p.qid&&p.status==='question'?p.hint.index:null}:null}
export function tacticalWeight(r,p,t,distance,rng){const near=r.tiles.filter(o=>!o.removed&&distance(o,t)===1),friendly=near.filter(o=>o.owner===p.side).length,enemy=near.filter(o=>o.owner!==null&&o.owner!==p.side).length,free=near.filter(o=>o.owner===null).length,capital=r.tiles.filter(o=>o.capital!==null&&o.capital!==p.side&&!o.removed),dist=capital.length?Math.min(...capital.map(o=>distance(o,t))):10;
 const style=p.side%3,hard=r.botSkill==='hard';return (t.capital!==null&&t.capital!==p.side?(r.mode==='capital'?100:8):0)+(t.special?points(t,true)*2:t.bonus?4:0)+(t.owner!==null?style===1?9:4:0)+friendly*(style===2?3:1.5)+free*(style===0?2:1)-enemy*(style===2?2:0.5)+(r.mode==='capital'?Math.max(0,12-dist)*1.5:0)+rng()*(hard?1.3:r.botSkill==='easy'?10:4)}
