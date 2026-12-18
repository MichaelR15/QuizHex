import {randomInt} from 'node:crypto';
// Ballots are stored inside the existing CAS-protected party record, never in the client.
export const MODES={classic:20,conquest:4,royale:4,duel:2,jackpot:4,showdown:4,auction:4,mix:4,interactive:8,tournament:8};
export const MAPS=['kingdom','archipelago','world','europe','uk','germany','norfolk','france','spain','italy','ireland','netherlands','poland','japan','australia','brazil','usa','canada','africa','southamerica','northamerica','oceania'];
const lease=180000, active=(r,t)=>r.players.filter(p=>t-p.last<=lease),fail=(message,status=409)=>{throw Object.assign(Error(message),{status})};
const modes=n=>Object.keys(MODES).filter(k=>n<=MODES[k]&&(k!=='tournament'||[4,8].includes(n))&&(k!=='duel'||n<=2));
export const newBallot=()=>({stage:'mode',votes:{},mode:null,map:null,round:0,lastTie:null,lastWinner:null});
export function ballotChoices(r,t){return r.ballot?.stage==='mode'?modes(active(r,t).length):r.ballot?.stage==='map'?MAPS:[]}
function choices(r,t){return ballotChoices(r,t)}
export function autoBotVotes(r,t){const b=r.ballot;if(!b||!['mode','map'].includes(b.stage))return;const opts=choices(r,t);if(!opts.length)return;for(const p of r.players){if(p.bot){p.last=t;if(!opts.includes(b.votes[p.id]))b.votes[p.id]=opts[randomInt(opts.length)]}}}
export function ballotView(r,p,t){const b=r.ballot;if(!b)return null;const people=active(r,t),opts=choices(r,t),eligible=people.filter(x=>opts.includes(b.votes[x.id]));return {stage:b.stage,round:b.round,mode:b.mode,map:b.map,lastTie:b.lastTie||null,lastWinner:b.lastWinner||null,options:opts.map(id=>{const voters=eligible.filter(x=>b.votes[x.id]===id);return {id,count:voters.length,voters:voters.map(x=>({name:x.name,avatar:x.avatar||'😎'}))}}),mine:eligible.some(x=>x.id===p.id)?b.votes[p.id]:null,cast:eligible.length,total:people.length,canLock:opts.length>0&&people.length>=2&&eligible.length===people.length};}
export function ballotAction(r,p,b,t){const v=r.ballot;if(!v)fail('This party has no voting lobby');
 if(b.action==='partyVote'){if(b.round!==v.round||!choices(r,t).includes(b.choice))fail('This vote is no longer available');v.votes[p.id]=b.choice;return}
 if(r.host!==p.id)fail('Only the party leader can do this',403);
 if(b.action==='partyBallotReset'){const round=v.round+1;r.ballot={...newBallot(),round};r.game=null;autoBotVotes(r,t);return}
 if(b.action==='partyBallotLock'){if(b.round!==v.round)fail('This vote has already changed');const result=ballotView(r,p,t);if(!result.canLock)fail('Wait for all connected players to vote');const max=Math.max(...result.options.map(x=>x.count)),tied=result.options.filter(x=>x.count===max),winner=tied[randomInt(tied.length)].id;v.lastTie=tied.length>1?tied.map(x=>x.id):null;v.lastWinner=winner;v.votes={};v.round++;if(v.stage==='mode'){v.mode=winner;v.stage=winner==='conquest'?'map':'ready';autoBotVotes(r,t)}else{v.map=winner;v.stage='ready'}return}
 fail('Unknown voting action',400);
}
export function ballotJoinAllowed(r,t){const b=r.ballot;if(!b)return;const n=active(r,t).length+1;if(b.stage==='map'&&n>4)fail('Conquest lobby is full');if(b.stage==='ready'||b.stage==='launched')fail('Voting has closed; join the next round');}
export function ballotGame(r,b,t){const v=r.ballot;if(!v)return;if(v.stage!=='ready'||b.round!==v.round)fail('Complete the vote first');const mode=v.mode,kind=['classic','conquest','interactive'].includes(mode)?mode:'arcade';if(b.game?.kind!==kind||b.game?.mode!==mode||(mode==='conquest'&&b.game?.map!==v.map))fail('The game must match the vote');const n=active(r,t).length;if(n<2||!modes(n).includes(mode))fail('Player count changed; start a new vote');v.stage='launched';}
