// Server-authoritative, non-purchasable game currency. All time windows UTC.
export const ITEMS=[
 {id:'avatar-hex',slot:'avatar',cost:0,name:['Hex Scout','Hex-Späher'],art:'hex'},
 {id:'avatar-fox',slot:'avatar',cost:45,name:['Copper Fox','Kupferfuchs'],art:'fox'},
 {id:'avatar-owl',slot:'avatar',cost:75,name:['Night Owl','Nachteule'],art:'owl'},
 {id:'avatar-rocket',slot:'avatar',cost:100,name:['Orbit Pilot','Orbitpilot'],art:'rocket'},
 {id:'avatar-crown',slot:'avatar',cost:150,name:['Hex Monarch','Hexmonarch'],art:'crown'},
 {id:'frame-none',slot:'frame',cost:0,name:['Classic','Klassisch'],art:'none'},
 {id:'frame-aurora',slot:'frame',cost:60,name:['Aurora','Aurora'],art:'aurora'},
 {id:'frame-solar',slot:'frame',cost:100,name:['Solar Flare','Sonneneruption'],art:'solar'},
 {id:'frame-ice',slot:'frame',cost:120,name:['Glacier','Gletscher'],art:'ice'},
 {id:'victory-none',slot:'victory',cost:0,name:['Standard','Standard'],art:'none'},
 {id:'victory-stars',slot:'victory',cost:70,name:['Starburst','Sternenregen'],art:'stars'},
 {id:'victory-orbit',slot:'victory',cost:120,name:['Hex Orbit','Hex-Orbit'],art:'orbit'},
 {id:'avatar-season',slot:'avatar',cost:null,name:['Season Explorer','Saison-Entdecker'],art:'compass'},
 {id:'frame-season',slot:'frame',cost:null,name:['Season Champion','Saisonmeister'],art:'season'}
];
export const TIERS=[{xp:0,name:['Rookie','Neuling']},{xp:100,name:['Explorer','Entdecker'],item:'avatar-season'},{xp:250,name:['Contender','Anwärter'],coins:25},{xp:500,name:['Champion','Champion'],item:'frame-season'},{xp:850,name:['Legend','Legende'],coins:50}];
export const WEEKLY=[{id:'matches',target:3,coins:30,name:['Complete 3 eligible matches','Beende 3 berechtigte Spiele']},{id:'hits',target:15,coins:40,name:['Get 15 correct answers','Gib 15 richtige Antworten']}];
export const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
export const day=now=>new Date(now).toISOString().slice(0,10);
export const season=now=>day(now).slice(0,7);
export function week(now){const d=new Date(now);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return day(d)}
export function fresh(generation,now){return {schema:39,generation,coins:0,owned:ITEMS.filter(x=>x.cost===0).map(x=>x.id),equipped:{avatar:'avatar-hex',frame:'frame-none',victory:'victory-none'},daily:{last:null,streak:0,day:day(now),matches:0},weekly:{id:week(now),matches:0,hits:0,claimed:[]},season:{id:season(now),xp:0,claimed:[]},history:[],lifetime:{matches:0,hits:0},receipts:[]}}
export function rotate(p,now){const d=day(now),w=week(now),s=season(now);if(p.daily.day!==d){p.daily.day=d;p.daily.matches=0}if(p.weekly.id!==w)p.weekly={id:w,matches:0,hits:0,claimed:[]};if(p.season.id!==s){p.history=[{id:p.season.id,xp:p.season.xp},...p.history].slice(0,12);p.season={id:s,xp:0,claimed:[]}}p.receipts=p.receipts.filter(x=>x.at>=now-8*86400000);return p}
const addCoins=(p,n)=>p.coins=Math.min(1000000,p.coins+n);
export function unlock(p,id){if(!p.owned.includes(id))p.owned.push(id)}
function seasonRewards(p){for(const [i,t] of TIERS.entries()){if(i===0||p.season.xp<t.xp||p.season.claimed.includes(i))continue;p.season.claimed.push(i);if(t.item)unlock(p,t.item);if(t.coins)addCoins(p,t.coins)}}
export function daily(p,now){rotate(p,now);const d=day(now);if(p.daily.last===d)fail('Daily reward already claimed',409);p.daily.streak=p.daily.last===day(now-86400000)?Math.min(365,p.daily.streak+1):1;p.daily.last=d;addCoins(p,10);return 10}
export function buy(p,id){const i=ITEMS.find(x=>x.id===id);if(!i||i.cost===null)fail('Item is not available for purchase',404);if(p.owned.includes(id))fail('Already owned',409);if(p.coins<i.cost)fail('Not enough Hex Coins',409);p.coins-=i.cost;unlock(p,id)}
export function equip(p,id){const i=ITEMS.find(x=>x.id===id);if(!i||!p.owned.includes(id))fail('Item is not owned',403);p.equipped[i.slot]=i.id}
export function weekly(p,id,now){rotate(p,now);const w=WEEKLY.find(x=>x.id===id);if(!w)fail('Unknown challenge');if(p.weekly.claimed.includes(id)||p.weekly[id]<w.target)fail('Challenge not ready or already claimed',409);p.weekly.claimed.push(id);addCoins(p,w.coins)}
export function rewardMatch(p,r,player,now){rotate(p,now);if(!r||r.schema!==38||r.phase!=='finished'||!Number.isInteger(r.count)||r.count<5||!player||!r.players.includes(player)||!Number.isInteger(player.hits)||player.hits<0||player.hits>r.count||(player.hits===0&&!(Number.isInteger(player.careerN)&&player.careerN>0&&player.careerN<=r.count))||now-r.created>86400000||r.created>now)fail('Complete an eligible Interactive Arena match first',409);return grantMatch(p,r.code+':'+r.created,player.hits,now)}
export function grantMatch(p,id,hits,now){rotate(p,now);if(typeof id!=='string'||id.length>160||!Number.isInteger(hits)||hits<0||hits>500)fail('Invalid verified reward');if(p.receipts.some(x=>x.id===id))fail('Match reward already claimed',409);if(p.daily.matches>=5)fail('Daily match reward limit reached',409);p.receipts.push({id,at:now});p.daily.matches++;p.weekly.matches++;p.weekly.hits+=hits;p.lifetime.matches++;p.lifetime.hits+=hits;const coins=5+hits,xp=10+hits*5;addCoins(p,coins);p.season.xp+=xp;seasonRewards(p);return {coins,xp}}
export function view(p,now){const d=day(now);return {coins:p.coins,owned:p.owned,equipped:p.equipped,daily:{available:p.daily.last!==d,streak:p.daily.streak,matches:p.daily.matches,limit:5},weekly:p.weekly,season:p.season,history:p.history,lifetime:p.lifetime,items:ITEMS,tiers:TIERS,challenges:WEEKLY}}
export const key=id=>'qh:progress:v39:'+id;
