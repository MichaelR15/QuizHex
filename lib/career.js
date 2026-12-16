// Account-bound career data; never trust client scores.
import {createHash} from 'node:crypto';
export const hash=s=>createHash('sha256').update(String(s)).digest('hex'),identity=p=>hash(p.id+':'+p.generation),key=id=>'qh:career:v40:'+id,publicKey=id=>'qh:career:public:v40:'+id,linkKey=(mode,t)=>'qh:career:link:v40:'+mode+':'+hash(t);
export const parse=x=>typeof x==='string'?JSON.parse(x):x,fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
const integer=x=>Number.isInteger(x)&&x>=0?Math.min(x,1000000000):0,ratio=(a,b)=>b?Math.round(100*a/b):null;
export const RANKS=[['Recruit','Rekrut','#93a4be'],['Bronze','Bronze','#b8774e'],['Silver','Silber','#a8bed7'],['Gold','Gold','#e9b948'],['Platinum','Platin','#76c8c4'],['Diamond','Diamant','#7eaafc'],['Sapphire','Saphir','#7584e7'],['Master','Meister','#ad7aeb'],['Grandmaster','Großmeister','#e3879c'],['Hex Legend','Hex-Legende','#f4cf7c']];
export const ACHIEVEMENTS=[['first','First verified game','Erstes bestätigtes Spiel'],['ten','Ten verified games','Zehn bestätigte Spiele'],['hundred','100 correct answers','100 richtige Antworten'],['ace','95% accuracy (50+ measured questions)','95 % Genauigkeit (50+ Fragen)'],['versatile','Three game families','Drei Spielfamilien'],['master','Expert in one topic','Experte in einem Thema'],['prestige','Prestige unlocked','Prestige freigeschaltet'],['rival','Five head-to-head games','Fünf direkte Duelle']];
const stat=()=>({games:0,wins:0,questions:0,correct:0,unknownCorrect:0,points:0});
export function fresh(generation){return {schema:40,generation,prestige:0,xp:0,modes:{},topics:{},rivals:{},recent:[],receipts:[],showcase:[],publish:false,speedMs:0,speedN:0}}
function add(s,m){s.games++;s.wins+=m.win===true?1:0;s.points+=integer(m.points);if(m.questions!==null){s.questions+=integer(m.questions);s.correct+=Math.min(integer(m.correct),integer(m.questions))}else s.unknownCorrect+=integer(m.correct)}
function classic(s){return {games:integer(s?.games),wins:integer(s?.wins),questions:integer(s?.questions),correct:Math.min(integer(s?.correct),integer(s?.questions)),unknownCorrect:0,points:integer(s?.points)}}
function sum(a,b){return Object.fromEntries(Object.keys(stat()).map(k=>[k,integer(a?.[k])+integer(b?.[k])]))}
function mastery(s){const acc=ratio(s.correct,s.questions),n=s.questions;return {...s,accuracy:acc,tier:n>=200&&acc>=85?4:n>=100&&acc>=75?3:n>=50&&acc>=65?2:n>=20?1:0}}
export function rank(xp,prestige=0){const total=integer(xp),p=Math.min(integer(prestige),Math.floor(total/10000)),within=Math.max(0,total-p*10000),level=Math.min(50,Math.floor(within/200)+1),index=Math.min(9,Math.floor((level-1)/5));return {level,index,name:RANKS[index].slice(0,2),color:RANKS[index][2],prestige:p,xp:total,cycleXp:Math.min(10000,within),next:Math.min(10000,level*200),eligible:within>=10000}}
export function overview(p,base={}){
 const c=classic(base),modes={classic:c,...p.modes},totals=Object.values(modes).reduce(sum,stat()),topics={};
 for(const [k,v] of Object.entries(base.byPack||{}))topics[k]=classic(v);
 for(const [k,v] of Object.entries(p.topics))topics[k]=sum(topics[k]||stat(),v);
 for(const k in topics)topics[k]=mastery(topics[k]);
 const ranks=rank(integer(base.xp)+p.xp,p.prestige),accuracy=ratio(totals.correct,totals.questions),samples=p.recent.filter(x=>x.questions>0).map(x=>100*x.correct/x.questions),mean=samples.length?samples.reduce((a,b)=>a+b,0)/samples.length:0,consistency=samples.length>=3?Math.round(Math.max(0,100-2*Math.sqrt(samples.reduce((a,b)=>a+(b-mean)**2,0)/samples.length))):null,averageMs=p.speedN?Math.round(p.speedMs/p.speedN):null,expertise=Object.values(topics).length?Math.round(25*Object.values(topics).reduce((a,b)=>a+b.tier,0)/Object.values(topics).length):null;
 const measures=[[accuracy,55],[consistency,20],[averageMs===null?null:Math.round(Math.max(0,100-averageMs/300)),10],[expertise,15]].filter(([v])=>v!==null),skill=totals.questions>=20&&measures.length?Math.round(measures.reduce((n,[v,w])=>n+v*w,0)/measures.reduce((n,[v,w])=>n+w,0)):null;
 const achieved=[totals.games>=1,totals.games>=10,totals.correct+totals.unknownCorrect>=100,totals.questions>=50&&accuracy>=95,Object.values(modes).filter(v=>v.games>0).length>=3,Object.values(topics).some(v=>v.tier>=4),ranks.prestige>0,Object.values(p.rivals).some(v=>v.games>=5)];
 return {totals,modes,topics,rank:ranks,skill:{rating:skill,accuracy,consistency,averageMs,expertise,sample:totals.questions},achievements:ACHIEVEMENTS.map(([id,en,de],i)=>({id,name:[en,de],earned:achieved[i]})),rivals:Object.values(p.rivals).sort((a,b)=>b.games-a.games).slice(0,40),recent:p.recent.slice(0,25),showcase:p.showcase.filter(id=>ACHIEVEMENTS.some((a,i)=>a[0]===id&&achieved[i])),publish:p.publish};
}
export function update(p,m,now=Date.now()){
 if(p.receipts.some(x=>x.id===m.id))return false;
 p.receipts=p.receipts.filter(x=>x.at>now-10*86400000);if(p.receipts.length>=3000)fail('Career match limit reached',429);
 if(!['arcade','conquest','interactive'].includes(m.mode)||!Number.isInteger(m.correct)||m.correct<0||m.correct>500||m.questions!==null&&(!Number.isInteger(m.questions)||m.questions<m.correct||m.questions>500))fail('Invalid verified match',409);
 p.receipts.push({id:m.id,at:now});const topic=typeof m.pack==='string'&&/^[a-z0-9_-]{1,32}$/.test(m.pack)?m.pack:'mixed';add(p.modes[m.mode]??=stat(),m);add(p.topics[topic]??=stat(),m);
 p.xp+=20+Math.min(500,m.correct*10);if(Number.isFinite(m.speedMs)&&Number.isInteger(m.speedN)&&m.speedN>0&&m.speedN<=500&&m.speedMs>=0&&m.speedMs<=m.speedN*60000){p.speedMs+=m.speedMs;p.speedN+=m.speedN}
 p.recent=[{mode:m.mode,pack:topic,correct:m.correct,questions:m.questions,win:m.win,points:integer(m.points),date:now},...p.recent].slice(0,100);
 for(const rival of (m.rivals||[]).slice(0,7)){if(!/^[a-f0-9]{64}$/.test(rival.key))continue;if(!p.rivals[rival.key]&&Object.keys(p.rivals).length>=100)continue;const x=p.rivals[rival.key]??={name:String(rival.name).slice(0,24),games:0,wins:0,losses:0,ties:0};x.games++;x[rival.result==='win'?'wins':rival.result==='loss'?'losses':'ties']++}
 return true
}
export function prestige(p,base){if(!overview(p,base).rank.eligible)fail('Reach the maximum rank first',409);p.prestige++}
export function saveShowcase(p,base,ids,publish){if(!Array.isArray(ids)||ids.length>3||new Set(ids).size!==ids.length||ids.some(id=>!overview(p,base).achievements.some(a=>a.id===id&&a.earned)))fail('Choose up to three earned achievements');p.showcase=ids;p.publish=publish===true}
export function snapshot(v){return v.publish?{rank:v.rank,achievements:v.achievements.filter(a=>v.showcase.includes(a.id)&&a.earned)}:null}
export function playerToken(p){return typeof p?.id==='string'&&/^[a-f0-9]{48,64}$/.test(p.id)?p.id:typeof p?.token==='string'&&/^[a-f0-9]{48,64}$/.test(p.token)?p.token:null}
export function summarize(mode,r,p,now){
 if(!r||r.phase!=='finished'||!r.players?.includes(p)||p.bot||p.spectator||p.withdrawn||!Number.isFinite(r.created)||r.created>now||now-r.created>7*86400000)fail('Finish an eligible match first',409);
 const correct=mode==='interactive'?p.hits:p.correct;if(!Number.isInteger(correct)||correct<0)fail('Match statistics unavailable',409);
 // Only use measured attempts, not guessed round counts for early elimination.
 if(correct===0&&(p.careerN===0||p.careerAttempts===0))fail('Answer at least one question to earn career progress',409);let questions=mode==='interactive'?Math.min(r.count,r.round||r.count):mode==='arcade'&&Array.isArray(p.record)&&p.record.length>0?p.record.length:mode==='conquest'&&Number.isInteger(p.attempts)?p.attempts:Number.isInteger(p.careerAttempts)?p.careerAttempts:Number.isInteger(p.attempts)?p.attempts:Number.isInteger(p.answered)?p.answered:Number.isInteger(p.totalAnswers)?p.totalAnswers:null;
 if(questions!==null&&questions<correct)questions=null;
 const slot=mode==='conquest'?p.side:p.slot,win=!r.solo&&r.players.filter(x=>!x.bot&&!x.spectator).length>1&&Array.isArray(r.winner)&&r.winner.includes(slot);
 const points=mode==='conquest'?0:integer(p.score);
 return {id:mode+':'+r.code+':'+r.created,mode,pack:r.pack,correct,questions,win,points,speedMs:p.careerMs,speedN:p.careerN,slot}
}

/* Q40B_MEASURE */
