import assert from 'node:assert/strict';
import * as E from './lib/party-engine.js';
import {makeHub} from './lib/party-api.js';
import {MAPS} from './lib/room-ballot.js';
import {MAPS as CONQUEST_MAPS} from './lib/conquest-maps.js';
assert.deepEqual(MAPS,CONQUEST_MAPS);
const db=new Map();let t=1000000,conflict=0;
const store=async([cmd,...a])=>{if(cmd==='GET')return db.get(a[0])??null;if(cmd==='SET'){if(a.includes('NX')&&db.has(a[0]))return null;db.set(a[0],a[1]);return 'OK'}if(cmd==='EVAL'){if(a[0]===E.RATE)return 1;if(a[0]===E.CAS){if(conflict){conflict--;return 0}if(db.get(a[2])!==a[3])return 0;db.set(a[2],a[4]);return 1}}if(['ZADD','ZREM','ZREMRANGEBYSCORE'].includes(cmd))return 1;throw Error(cmd)};
const h=makeHub({store,now:()=>t});async function call(action,b={},status=200){const res={code:200,status(n){this.code=n;return this},json(body){this.body=body;return this}};await h({method:'POST',headers:{origin:'https://quizhex.vercel.app'},body:{action,...b}},res);assert.equal(res.code,status,JSON.stringify(res.body));return res.body}
const x=await call('partyCreate',{name:'Alice',voting:true}),a={code:x.state.code,token:x.token};assert.equal(x.state.ballot.stage,'mode');assert.equal(x.state.ballot.canLock,false);const y=await call('partyJoin',{code:a.code,name:'Bob'}),b={code:a.code,token:y.token};assert.equal((await call('resolve',{code:a.code})).kind,'party');assert.equal(y.state.ballot.total,2);
await call('partyJoin',{code:a.code,name:'bob'},409);await call('partyBallotLock',{...a,round:0},409);await call('partyVote',{...a,round:0,choice:'invalid'},409);await call('partyVote',{...a,round:0,choice:'conquest'});conflict=1;await call('partyVote',{...b,round:0,choice:'classic'});await call('partyVote',{...b,round:0,choice:'conquest'});const state=(await call('partyState',a)).state;assert.equal(state.ballot.cast,2);assert.equal(state.ballot.options.find(o=>o.id==='conquest').count,2);assert.ok(!JSON.stringify(state).includes(b.token));await call('partyBallotLock',{...b,round:0},403);let r=(await call('partyBallotLock',{...a,round:0})).state;assert.equal(r.ballot.stage,'map');assert.equal(r.ballot.options.length,22);await call('partyVote',{...a,round:0,choice:'world'},409);await call('partyVote',{...a,round:1,choice:'world'});await call('partyVote',{...b,round:1,choice:'world'});r=(await call('partyBallotLock',{...a,round:1})).state;assert.equal(r.ballot.stage,'ready');assert.equal(r.ballot.map,'world');await call('partyJoin',{code:a.code,name:'Late'},409);const token='d'.repeat(48);db.set('qh:conquest:v33:DEF234',JSON.stringify({host:token,phase:'lobby',map:'kingdom'}));await call('partyGame',{...a,round:2,game:{kind:'conquest',mode:'conquest',map:'world',code:'DEF234'},gameToken:token},409);db.set('qh:conquest:v33:DEF234',JSON.stringify({host:token,phase:'lobby',map:'world'}));await call('partyGame',{...a,round:2,game:{kind:'conquest',mode:'conquest',map:'world',code:'DEF234'},gameToken:'bad'},409);r=(await call('partyGame',{...a,round:2,game:{kind:'conquest',mode:'conquest',map:'world',code:'DEF234'},gameToken:token})).state;assert.equal(r.ballot.stage,'launched');assert.equal(r.game.code,'DEF234');assert.ok(!JSON.stringify(r).includes(token));await call('partyBallotReset',b,403);r=(await call('partyBallotReset',a)).state;assert.equal(r.game,null);assert.equal(r.ballot.stage,'mode');
// A larger group cannot select a game without enough seats; a stale ballot cannot be replayed.
for(let i=0;i<3;i++)await call('partyJoin',{code:a.code,name:'Player '+i});r=(await call('partyState',a)).state;assert.equal(r.ballot.total,5);assert.deepEqual(r.ballot.options.map(x=>x.id),['classic','interactive']);await call('partyVote',{...a,round:r.ballot.round,choice:'conquest'},409);
// Ties use server randomness, and neither host nor joining order is given a special vote.
const [room,p]=E.newParty('ABC234','Host','private',t,true),q=E.addMember(room,'Friend',t);E.partyAction(room,{action:'partyVote',token:p.id,round:0,choice:'classic'},t);E.partyAction(room,{action:'partyVote',token:q.id,round:0,choice:'interactive'},t);E.partyAction(room,{action:'partyBallotLock',token:p.id,round:0},t);assert.ok(['classic','interactive'].includes(room.ballot.mode));assert.equal(room.ballot.stage,'ready');
console.log('V51 mode and map ballots: membership, changed votes, CAS retry, stale round guards, capacity, ties, actual host room verification, token privacy and reset passed');
// The other families use the same verified handoff, not a new game engine.
for(const [mode,kind,key,raw] of [
 ['classic','classic','kiez-clash:v9:room:',{room:{host:'h',phase:'lobby'}}],
 ['duel','arcade','qh:arcade:v36:room:',{host:'h',phase:'lobby',mode:'duel'}],
 ['interactive','interactive','qh:interactive:v38:',{host:'h',phase:'lobby'}]
]){const a1=await call('partyCreate',{name:'Host',voting:true}),a2=await call('partyJoin',{code:a1.state.code,name:'Friend'}),one={code:a1.state.code,token:a1.token},two={code:a1.state.code,token:a2.token};await call('partyVote',{...one,round:0,choice:mode});await call('partyVote',{...two,round:0,choice:mode});assert.equal((await call('partyBallotLock',{...one,round:0})).state.ballot.stage,'ready');db.set(key+'GHI234',JSON.stringify(raw));const result=(await call('partyGame',{...one,round:1,game:{kind,mode,code:'GHI234'},gameToken:'h'})).state;assert.equal(result.game.mode,mode);assert.equal(result.ballot.stage,'launched');}
const legacy=await call('partyCreate',{name:'Legacy host'});assert.equal(legacy.state.ballot,undefined);assert.equal((await call('partyEnableVoting',{code:legacy.state.code,token:legacy.token})).state.ballot.stage,'mode');
console.log('Classic, Arcade and Interactive handoff and legacy party upgrade passed');

 // A disconnected member is not evicted during the grace period, but an expired
 // seat must not permanently block a public or private party from accepting players.
 const [crowded,leader]=E.newParty('ABC234','Leader','private',t,true);
 for(let i=0;i<11;i++)E.addMember(crowded,'Guest '+i,t);
 const expired=crowded.players[1];crowded.ballot.votes[expired.id]='classic';
 assert.throws(()=>E.addMember(crowded,'New guest',t+E.LEASE+1),e=>e.status===409);
 const later=t+E.REJOIN_GRACE+1;leader.last=later;
 const returning=E.partyAction(crowded,{action:'partyJoin',name:'Guest 0'},later).player;
 assert.notEqual(returning.id,expired.id);
 assert.equal(crowded.players.length,2);
 assert.equal(crowded.host,leader.id);
 assert.equal(crowded.ballot.votes[expired.id],undefined);
 assert.throws(()=>E.member(crowded,expired.id),e=>e.status===403);
 console.log('V61 party membership grace, capacity recovery and stale vote cleanup passed');

const [leavingRoom,leavingHost]=E.newParty('ABC234','Host','public',t,true),leavingGuest=E.addMember(leavingRoom,'Guest',t);
E.partyAction(leavingRoom,{action:'partyVote',token:leavingHost.id,round:0,choice:'classic'},t);
E.partyAction(leavingRoom,{action:'partyLeave',token:leavingHost.id},t);
assert.equal(leavingRoom.host,leavingGuest.id);assert.equal(leavingRoom.ballot.votes[leavingHost.id],undefined);
console.log('V61 explicit party departure clears ballot and transfers host');
