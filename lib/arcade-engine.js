import {randomInt,randomBytes,timingSafeEqual} from 'node:crypto';
export const VERSION='36.0.0', MODES=['royale','duel','jackpot','showdown','auction','mix','ghost','tournament'], MIX=['royale','duel','jackpot','showdown','auction'], TTL=691200;
export const validCode=x=>typeof x==='string'&&/^[A-Z2-9]{6}$/.test(x), validToken=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
export const token=()=>randomBytes(32).toString('hex'),code=()=>Array.from({length:6},()=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return a[randomInt(a.length)]}).join('');
export const clean=(x,n=24)=>typeof x==='string'?x.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,n):'';
export function fail(message,status=400){throw Object.assign(Error(message),{status})}
export const CAS="local v=redis.call('GET',KEYS[1]); if not v or v~=ARGV[1] then return 0 end; redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1";
export const RATE="local n=tonumber(redis.call('GET',KEYS[1]) or '0'); if n>=tonumber(ARGV[1]) then return 0 end; redis.call('INCR',KEYS[1]); redis.call('EXPIRE',KEYS[1],60); return 1";
export const RANK="local seen=redis.call('GET',KEYS[1]); if seen then return seen end; local a=tonumber(redis.call('GET',KEYS[2]) or '1000'); local b=tonumber(redis.call('GET',KEYS[3]) or '1000'); local count=tonumber(redis.call('GET',KEYS[4]) or '0'); local na=a; local nb=b; if count<3 then local expected=1/(1+10^((b-a)/400)); local d=math.floor(24*(tonumber(ARGV[1])-expected)+0.5); na=math.max(100,a+d); nb=math.max(100,b-d); redis.call('SET',KEYS[2],na,'EX',31536000); redis.call('SET',KEYS[3],nb,'EX',31536000); redis.call('INCR',KEYS[4]); redis.call('EXPIRE',KEYS[4],172800); end; local result=cjson.encode({na,nb,na-a,nb-b}); redis.call('SET',KEYS[1],result,'EX',691200); return result";
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), pick=(v,list,d)=>list.includes(v)?v:d;
export function normalizeQuestions(pool){const out=[],seen=new Set();for(const q of pool||[]){if(!q||!['single','tf'].includes(q.kind)||typeof q.text!=='string'||!q.text.trim()||seen.has(q.text)||!Array.isArray(q.options)||q.options.length<2||q.options.length>4||!Number.isInteger(q.correct)||q.correct<0||q.correct>=q.options.length||!q.de?.text||q.de.options?.length!==q.options.length)continue;seen.add(q.text);out.push({text:clean(q.text,450),options:q.options.map(x=>clean(x,180)),de:{text:clean(q.de.text,450),options:q.de.options.map(x=>clean(x,180))},category:clean(q.category,70)||'General knowledge',correct:q.correct});if(out.length>=40)break}return out}
export function newRoom(c,b,questions,now=Date.now(),ghost=null){
 const mode=pick(b.mode,MODES,'royale'),ranked=b.ranked===true&&mode==='duel',size=mode==='tournament'?pick(Number(b.size),[4,8],4):mode==='duel'?2:mode==='ghost'?1:4;
 const rounds=mode==='tournament'?(size===8?9:6):mode==='ghost'?10:pick(Number(b.rounds),[5,8,10],10);
 const scheduled=Number(b.scheduledAt)||0;if(scheduled&&(scheduled<now+30000||scheduled>now+7*86400000||mode==='ghost'||ranked))fail('Schedule between 30 seconds and seven days ahead');
 const pool=ghost?.questions||normalizeQuestions(questions);if(pool.length<Math.max(rounds,mode==='showdown'?rounds+2:rounds+2*(mode==='mix'?Math.ceil(rounds/5):0)))fail('Not enough compatible questions in this quiz pack',409);
 return {schema:36,code:c,matchId:token(),mode,ranked,size,rounds,pack:b.pack,visibility:ranked?'public':b.visibility==='public'?'public':'private',scheduledAt:scheduled,created:now,updated:now,rev:0,phase:'lobby',round:0,players:[],host:null,pool,used:[],current:null,choices:[],chooser:null,deadline:0,started:0,answers:{},bids:{},last:[],winner:[],history:[],bracket:[],stage:0,ghost:ghost?{scores:ghost.scores}:null,rating:null};
}
// Lobby seats are resumable for 15 minutes. Scheduled competitions retain entries
// until 15 minutes after the planned start, even if players join days in advance.
export const retainedLobbyPlayers=(r,now)=>r.players.filter(p=>p.bot||now-Math.max(p.seen,r.scheduledAt||0)<=900000);
export function addPlayer(r,name,now=Date.now(),{bot=false,account=null,rating=1000}={}){
 if(r.phase!=='lobby')fail('Match already started',409);r.players=retainedLobbyPlayers(r,now);elect(r,now);if(r.players.length>=r.size)fail('Room is full',409);
 name=clean(name);if(!name)fail('Enter a name');if(bot){const base=name;let i=2;while(r.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))name=base.slice(0,20)+' '+i++}else if(r.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))fail('Nickname already in use',409);if(r.ranked&&(!account||bot||r.players.some(p=>p.account===account)))fail('Ranked duels require two different signed-in players',403);
 const p={id:token(),slot:r.players.length?Math.max(...r.players.map(x=>x.slot))+1:0,name,bot,account:r.ranked?account:null,rating:r.ranked?rating:null,score:r.mode==='auction'||r.mode==='mix'?100:0,lives:3,hp:100,shield:false,streak:0,correct:0,elapsed:0,eliminated:false,joined:now,seen:now,stageScore:0,stageTime:0,record:[],careerN:0,careerMs:0,careerAttempts:0};
 r.players.push(p);elect(r,now);return p;
}
export function member(r,id){const p=validToken(id)&&r.players.find(x=>timingSafeEqual(Buffer.from(id),Buffer.from(x.id)));if(!p||p.bot||p.withdrawn)fail('Session expired',403);return p}
export function rule(r){return r.mode==='mix'?MIX[(Math.max(1,r.round)-1)%MIX.length]:r.mode==='tournament'?'duel':r.mode}
export function active(r){return r.players.filter(p=>!p.eliminated&&(r.mode==='tournament'||!p.withdrawn))}
const competing=r=>active(r).filter(p=>!p.withdrawn);
export function elect(r,now){const h=r.players.find(p=>p.id===r.host);if(h&&!h.withdrawn&&now-h.seen<180000)return;const p=r.players.filter(p=>!p.bot&&!p.withdrawn&&now-p.seen<180000).sort((a,b)=>a.joined-b.joined)[0];r.host=p?.id||r.players.find(x=>!x.bot&&!x.withdrawn)?.id||null}
export function start(r,p,now=Date.now()){if(r.phase!=='lobby')fail('Match already started',409);if(p&&p.id!==r.host)fail('Only the host can start',403);if(r.scheduledAt&&now<r.scheduledAt)fail('Scheduled start has not arrived',409);if(r.players.length<(r.mode==='ghost'?1:2)||((r.mode==='tournament'||r.ranked)&&r.players.length!==r.size))fail('Waiting for more players',409);if(r.mode==='tournament')pairStage(r);r.round=1;begin(r,now)}
function pairStage(r){const players=active(r);r.stage++;for(const p of players){p.stageScore=0;p.stageTime=0}r.bracket.push({stage:r.stage,pairs:Array.from({length:players.length/2},(_,i)=>({a:players[i*2].slot,b:players[i*2+1].slot,winner:null}))})}
function take(r){const i=r.pool.findIndex((_,i)=>!r.used.includes(i));if(i<0)fail('Question pool exhausted',503);return i}
function begin(r,now){r.answers={};r.bids={};r.choices=[];r.current=null;r.last=[];r.started=now;const mode=rule(r);
 if(mode==='showdown'){const remaining=r.pool.map((q,i)=>({i,category:q.category})).filter(x=>!r.used.includes(x.i)),distinct=[...new Map(remaining.map(x=>[x.category,x])).values()].slice(0,3);r.choices=[...distinct,...remaining.filter(x=>!distinct.some(y=>x.i===y.i))].slice(0,3).map((x,i)=>({...x,value:[100,200,300][i]}));const players=active(r);r.chooser=players[(r.round-1)%players.length].slot;r.phase='choose';r.deadline=now+12000}
 else if(mode==='auction'){r.current=take(r);r.phase='bid';r.deadline=now+12000}
 else question(r,take(r),now,100);
}
function question(r,i,now,value){if(!r.used.includes(i))r.used.push(i);r.current=i;r.value=value;r.started=now;r.deadline=now+20000;r.phase='question';r.choices=[]}
export function choose(r,p,index,now){if(p.withdrawn||r.phase!=='choose'||r.chooser!==p.slot||now>=r.deadline||!Number.isInteger(index)||!r.choices[index])fail('Selection expired',409);const c=r.choices[index];question(r,c.i,now,c.value)}
export function bid(r,p,value,now){if(p.withdrawn||r.phase!=='bid'||p.eliminated||now>=r.deadline||r.bids[p.slot]!==undefined||![0,10,25,50].includes(value)||value>p.score)fail('Invalid bid',409);r.bids[p.slot]=value;if(competing(r).every(x=>r.bids[x.slot]!==undefined))question(r,r.current,now,100)}
function q40Originalanswer(r,p,choice,round,now){if(p.withdrawn||r.phase!=='question'||p.eliminated||round!==r.round||now>=r.deadline||now-r.started<200||r.answers[p.slot]!==undefined||!Number.isInteger(choice)||choice<0||choice>=r.pool[r.current].options.length)fail('Answer no longer valid',409);r.answers[p.slot]={choice,ms:clamp(now-r.started,200,20000)};if(competing(r).every(x=>r.answers[x.slot]!==undefined))settle(r,now)}
export function settle(r,now,random=randomInt){const m=rule(r),q=r.pool[r.current],players=active(r),hit=new Map();r.last=[];
 for(const p of players){if(p.withdrawn)continue;const a=r.answers[p.slot],ok=a?.choice===q.correct,ms=a?.ms??20000;let points=0,reward='',damage=0;p.elapsed+=ms;p.stageTime+=ms;p.correct+=ok?1:0;p.streak=ok?p.streak+1:0;
 if(m==='auction'){const stake=r.bids[p.slot]||0;points=ok?stake+10:-stake;reward=(ok?'+':'−')+stake}
 else if(m==='jackpot'){if(ok){const roll=random(100);if(roll<10){p.shield=true;points=100;reward='shield'}else if(roll<25){points=300;reward='triple'}else if(roll<50){points=200;reward='double'}else{points=100;reward='standard'}}else if(p.shield){p.shield=false;reward='blocked'}else points=-30}
 else if(m==='showdown'){points=ok?r.value:0}
 else if(m==='royale'){points=ok?100+Math.floor((20000-ms)/400):0;if(!ok&&r.mode==='royale')p.lives=Math.max(0,p.lives-1)}
 else if(m==='duel'){points=ok?100+Math.floor((20000-ms)/400):0;damage=ok?20+Math.min(10,(p.streak-1)*5):0;hit.set(p.slot,damage)}
 else {points=ok?100+Math.floor((20000-ms)/400):0}
 if(r.mode==='mix'){if(m==='royale'&&!ok)points=-30;if(m==='duel'&&ok)points+=Math.min(60,p.streak*10)}p.score=Math.max(0,p.score+points);p.stageScore+=points;p.record.push({points:Math.max(0,points),ms});r.last.push({slot:p.slot,ok,choice:a?.choice??null,points,reward,damage,bid:r.bids[p.slot]??0});
 }
 if(m==='duel'&&r.mode==='duel'&&players.length===2){for(const p of players){const other=players.find(x=>x!==p);p.hp=Math.max(0,p.hp-(hit.get(other.slot)||0))}}
 if(r.mode==='royale')for(const p of players)if(p.lives===0)p.eliminated=true;
 if(r.mode==='tournament'&&r.round%3===0){const stage=r.bracket.at(-1);for(const pair of stage.pairs){const a=players.find(p=>p.slot===pair.a),b=players.find(p=>p.slot===pair.b);const winner=[a,b].sort((x,y)=>Number(!!x.withdrawn)-Number(!!y.withdrawn)||y.stageScore-x.stageScore||x.stageTime-y.stageTime||x.slot-y.slot)[0];pair.winner=winner.slot;(winner===a?b:a).eliminated=true}}
 r.history.push({round:r.round,question:r.current,rule:m});r.phase='reveal';r.deadline=now+2400;
}
function winners(r){let p=r.players.filter(x=>!x.withdrawn);if(r.mode==='tournament')return competing(r).map(x=>x.slot);if(r.mode==='duel'){const max=Math.max(...p.map(x=>x.hp));p=p.filter(x=>x.hp===max)}if(r.mode==='royale'){const max=Math.max(...p.map(x=>x.lives));p=p.filter(x=>x.lives===max)}const top=Math.max(...p.map(x=>x.score));return p.filter(x=>x.score===top).map(x=>x.slot)}
function finish(r,now){r.phase='finished';r.deadline=0;r.finishedAt=now;r.winner=winners(r)}
export function leave(r,p,now=Date.now()){
 if(r.phase==='lobby'){r.players=r.players.filter(x=>x!==p);elect(r,now);return}
 if(r.phase==='finished')return;
 p.withdrawn=true;delete r.answers[p.slot];delete r.bids[p.slot];elect(r,now);
 const remaining=competing(r);
 if(!r.players.some(x=>!x.bot&&!x.withdrawn)||remaining.length<=1){
  finish(r,now);r.winner=remaining.filter(x=>!x.bot||r.ranked).map(x=>x.slot);return
 }
 if(r.phase==='choose'&&p.slot===r.chooser){const c=r.choices[0];question(r,c.i,now,c.value)}
 else if(r.phase==='bid'&&remaining.every(x=>r.bids[x.slot]!==undefined))question(r,r.current,now,100);
 else if(r.phase==='question'&&remaining.every(x=>r.answers[x.slot]!==undefined))settle(r,now);
}
export function tick(r,now=Date.now(),rng=randomInt){
 if(r.phase==='lobby'){if(r.scheduledAt&&now>=r.scheduledAt&&r.players.length>=(r.mode==='tournament'?r.size:2))start(r,null,now);return}
 if(r.phase==='finished')return;
 const players=active(r);
 if(r.phase==='choose'){const p=players.find(p=>p.slot===r.chooser);if(now>=r.deadline||p?.bot&&now>=r.started+1400){const c=r.choices[rng(r.choices.length)];question(r,c.i,now,c.value)}return}
 if(r.phase==='bid'){for(const p of players)if(p.bot&&r.bids[p.slot]===undefined&&now>=r.started+1000)r.bids[p.slot]=[0,10,25,50].filter(n=>n<=p.score).at(-1);if(now>=r.deadline||competing(r).every(p=>r.bids[p.slot]!==undefined)){for(const p of players)if(r.bids[p.slot]===undefined)r.bids[p.slot]=0;question(r,r.current,now,100)}return}
 if(r.phase==='question'){for(const p of players)if(p.bot&&r.answers[p.slot]===undefined&&now-r.started>=3000+(p.slot%3)*1000){const q=r.pool[r.current];r.answers[p.slot]={choice:rng(100)<65?q.correct:rng(q.options.length),ms:3000+(p.slot%3)*1000}}if(now>=r.deadline||competing(r).every(p=>r.answers[p.slot]!==undefined))settle(r,now,rng);return}
 if(r.phase==='reveal'&&now>=r.deadline){if(r.round>=r.rounds||r.mode==='royale'&&active(r).length<=1||r.mode==='duel'&&r.players.some(p=>p.hp<=0)||r.mode==='tournament'&&competing(r).length<=1){finish(r,now);return}if(r.mode==='tournament'&&r.round%3===0)pairStage(r);r.round++;begin(r,now)}
}
export function view(r,p,now=Date.now()){const q=r.current!==null?r.pool[r.current]:null,canSee=r.phase==='question'&&!p.eliminated||r.phase==='reveal';const ghostScores=r.ghost?.scores||[];const ghostCount=r.phase==='question'?r.round-1:r.phase==='lobby'?0:r.round;
 return {schema:36,code:r.code,mode:r.mode,rule:rule(r),pack:r.pack,ranked:r.ranked,visibility:r.visibility,scheduledAt:r.scheduledAt,phase:r.phase,round:r.round,rounds:r.rounds,size:r.size,deadline:r.deadline,serverNow:now,rev:r.rev,stage:r.stage,bracket:r.bracket,players:r.players.map(x=>({slot:x.slot,name:x.name,bot:x.bot,host:x.id===r.host,isMe:x.id===p.id,score:x.score,lives:x.lives,hp:x.hp,shield:x.shield,streak:x.streak,correct:x.correct,eliminated:x.eliminated||!!x.withdrawn,withdrawn:!!x.withdrawn,connected:!x.withdrawn&&(x.bot||now-x.seen<180000),stageScore:x.stageScore,rating:x.rating})),me:{slot:p.slot,host:r.host===p.id,answered:r.answers[p.slot]!==undefined,bid:r.bids[p.slot]??null,eliminated:p.eliminated},answered:competing(r).filter(x=>r.answers[x.slot]!==undefined).length,bidCount:competing(r).filter(x=>r.bids[x.slot]!==undefined).length,chooser:r.chooser,choices:r.phase==='choose'?r.choices.map((x,i)=>({index:i,category:x.category,value:x.value})):[],value:r.value||100,question:q&&canSee?{text:q.text,options:q.options,de:q.de,...(r.phase==='reveal'?{correct:q.correct}:{})}:null,last:r.phase==='reveal'?r.last:[],winner:r.phase==='finished'?r.winner:[],ghost:r.ghost?{score:ghostScores.slice(0,ghostCount).reduce((a,b)=>a+b,0),finished:r.phase==='finished',label:'Recorded ghost'}:null,rating:r.rating&&p.account?{rating:r.rating[r.players.indexOf(p)],change:r.rating[r.players.indexOf(p)+2]}:null}
}
export function ghostRecord(r,p){if(r.mode!=='ghost'||r.phase!=='finished'||p.record.length!==10)fail('Complete a ten-question ghost run first',409);return {questions:r.history.map(x=>r.pool[x.question]),scores:p.record.map(x=>x.points),at:r.finishedAt}}

export function answer(...args){const [r,p,choice,round,now=Date.now()]=args,start=r.started,result=q40Originalanswer(...args);if(result!==false){p.careerAttempts=(p.careerAttempts||0)+1;if(Number.isFinite(start)&&now>=start&&now-start<=60000){p.careerN=(p.careerN||0)+1;p.careerMs=(p.careerMs||0)+now-start}}return result}
/* Q40B_MEASURE_answer */

