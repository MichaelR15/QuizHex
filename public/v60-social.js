/* V60.4: Friends & Requests workspace, using the established community API. */
(()=>{'use strict';
const D=document,q=(s,r=D)=>r?.querySelector(s),all=(s,r=D)=>[...(r?.querySelectorAll(s)||[])],T=(en,de)=>lang==='de'?de:en;
const el=(tag,cls='',txt)=>{const n=D.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n};
const box=(tag,cls,...children)=>{const n=el(tag,cls);n.append(...children);return n};
const button=(label,fn,cls='secondary',key)=>{const b=el('button',cls,label);b.type='button';b.onclick=fn;if(key){const i=qh343Icon(key);if(i)b.prepend(i)}return b};
const panel=(title,...children)=>box('section','ws-panel',el('h3','',title),...children);
const W=window.QuizHexV60Workspaces,original=q18Friends;
function openAccount(tab='overview'){cloudTab=tab;renderAccount();if(!accountDialog.open)accountDialog.showModal()}
function openFriends(){
 if(sess||q32Session||q17Round||q('dialog[open]'))return original();
 const m=W.mount('friends',T('Friends & requests','Freunde & Anfragen'),T('Manage friendships, daily challenges and invitations.','Verwalte Freundschaften, Tageschallenges und Einladungen.'));
 if(!m)return;
 const st={...m,account:cloudProfile,data:null,filter:'all',search:'',invite:'',busy:false};
 if(!st.account){st.body.append(panel(T('Play with your friends','Spiele mit deinen Freunden'),el('p','',T('Sign in to send friend requests and challenge other players. You can still join multiplayer rooms as a guest.','Melde dich an, um Freundesanfragen und Challenges zu senden. Gastspiele bleiben möglich.')),button(T('Sign in','Anmelden'),()=>{W.close();openAccount()},'','user')));return}
 load(st)
}
function valid(st){return st.valid()&&st.account===cloudProfile}
async function load(st,op=null){
 if(st.busy||!valid(st))return;st.busy=true;st.notice.textContent=T('Loading…','Wird geladen…');all('button[data-friend-write]',st.body).forEach(b=>b.disabled=true);
 try{if(op){await q18Api('',{},op);if(!valid(st))return}const d=await q18Api('me');if(!valid(st))return;if(!Array.isArray(d.friends))throw Error(T('Invalid friends response','Ungültige Freundesdaten'));st.data=d;if(op?.action==='request')st.invite='';st.busy=false;st.notice.textContent=op?.action==='challenge'?T('Challenge sent!','Challenge gesendet!'):op?.action==='request'?T('Friend request sent.','Freundesanfrage gesendet.'):'';draw(st)}
 catch(e){if(!valid(st))return;st.busy=false;st.notice.textContent=e.message;if(st.data)draw(st);else st.body.replaceChildren(panel(T('Friends unavailable','Freunde nicht verfügbar'),button(T('Retry','Erneut versuchen'),()=>load(st))))}
 finally{st.busy=false}
}
function writeButton(st,label,action,id,cls='secondary',icon){
 const b=button(label,()=>{if(action==='remove'&&!confirm(T('Remove this friendship or request?','Diese Freundschaft oder Anfrage entfernen?')))return;load(st,{action,id})},cls,icon);b.dataset.friendWrite='1';b.disabled=st.busy;return b
}
function publicId(raw){const s=raw.trim();if(/^[a-f0-9]{32}$/i.test(s))return s.toLowerCase();try{const u=new URL(s);if(!['http:','https:'].includes(u.protocol))return null;const id=u.searchParams.get('player');return /^[a-f0-9]{32}$/i.test(id||'')?id.toLowerCase():null}catch{return null}}
function draw(st){
 if(!valid(st)||!st.data)return;const d=st.data,accepted=d.friends.filter(f=>f.state==='accepted'),incoming=d.friends.filter(f=>f.state==='incoming'),outgoing=d.friends.filter(f=>f.state!=='accepted'&&f.state!=='incoming'),list=el('div','q604-friends'),tabs=el('div','ws-tabs');
 const counts=[['all',T('All','Alle'),d.friends.length],['accepted',T('Friends','Freunde'),accepted.length],['incoming',T('Incoming','Eingehend'),incoming.length],['outgoing',T('Sent','Gesendet'),outgoing.length],['challenges',T('Challenges','Challenges'),d.friends.filter(f=>f.challenge).length]];
 for(const [key,label,count] of counts){const b=button(label+' ('+count+')',()=>{st.filter=key;draw(st);q('[data-friend-filter="'+key+'"]',st.body)?.focus({preventScroll:true})});b.dataset.friendFilter=key;b.setAttribute('aria-pressed',String(st.filter===key));tabs.append(b)}
 const search=el('input');search.type='search';search.placeholder=T('Search friends…','Freunde suchen…');search.setAttribute('aria-label',search.placeholder);search.value=st.search;search.oninput=()=>{st.search=search.value;drawList()};
 const invite=el('input');invite.value=st.invite;invite.oninput=()=>{st.invite=invite.value};invite.autocomplete='off';invite.spellcheck=false;invite.placeholder=T('Public profile link or ID','Öffentlicher Profillink oder ID');invite.setAttribute('aria-label',invite.placeholder);const form=el('form','q604-invite');const send=button(T('Send request','Anfrage senden'),()=>{},'','plus');send.type='submit';send.dataset.friendWrite='1';send.disabled=!d.public||st.busy;invite.disabled=!d.public;form.append(invite,send);
 form.onsubmit=e=>{e.preventDefault();const id=publicId(invite.value);if(!id){st.notice.textContent=T('Enter a valid QuizHex profile link or ID.','Gib einen gültigen QuizHex-Profillink oder eine ID ein.');return}if(id===d.publicId){st.notice.textContent=T('You cannot add yourself.','Du kannst dich nicht selbst hinzufügen.');return}if(d.friends.some(f=>f.id===id)){st.notice.textContent=T('This player is already in your friends or requests.','Dieser Spieler ist bereits in deiner Freundes- oder Anfragenliste.');return}load(st,{action:'request',id})};
 const invitePanel=panel(T('Add a friend','Freund hinzufügen'),el('p','',T('Friend requests use public profile links.','Freundesanfragen nutzen öffentliche Profillinks.')),form);
 if(d.public)invitePanel.append(button(T('Copy my profile link','Meinen Profillink kopieren'),()=>copy(location.origin+'/?player='+d.publicId),'secondary','link'));
 else invitePanel.append(el('p','',T('Enable public profile sharing before adding friends.','Aktiviere die öffentliche Profilfreigabe, bevor du Freunde hinzufügst.')),button(T('Privacy settings','Privatsphäre'),()=>{W.close();openAccount('edit')},'secondary','settings'));
 const social=box('div','ws-grid two',invitePanel,panel(T('Play together','Zusammen spielen'),el('p','',T('Use a persistent party or join a public match.','Nutze eine feste Gruppe oder tritt einem öffentlichen Spiel bei.')),box('div','ws-actions',button(T('Open party','Gruppe öffnen'),()=>{W.close();QuizHexHub.open('party')},'','users'),button(T('Find a game','Spiel finden'),()=>{W.close();QuizHexHub.open('play')},'secondary','play'))));
 function drawList(){
 const found=d.friends.filter(f=>(st.filter==='all'||(st.filter==='challenges'?!!f.challenge:st.filter==='outgoing'?f.state!=='incoming'&&f.state!=='accepted':f.state===st.filter))&&String(f.name).toLowerCase().includes(st.search.trim().toLowerCase()));list.replaceChildren();
 for(const f of found){const state=f.state==='accepted'?T('Friend','Freund'):f.state==='incoming'?T('Incoming request','Eingehende Anfrage'):T('Request sent','Anfrage gesendet');const avatar=el('span','q604-avatar',f.avatar||'');if(!f.avatar){const i=qh343Icon('user');if(i)avatar.append(i)}const header=box('div','q604-friend-head',avatar,box('div','q604-friend-name',el('h3','',f.name),el('p','',state+(f.country?' · '+flag(f.country):''))));const card=box('article','ws-panel q604-friend',header);card.dataset.friendId=f.id;
 if(f.dailyScore!=null)card.append(el('p','',T('Today’s score: ','Heutiges Ergebnis: ')+f.dailyScore+'/10'));
 if(f.challenge)card.append(box('div','q604-challenge',el('strong','',T('Daily challenge','Tageschallenge')),el('p','',T('Beat ','Übertriff ')+f.challenge.score+'/10'),button(T('Play challenge','Challenge spielen'),()=>{W.close();q17Daily()},'','play')));
 const actions=el('div','q604-friend-actions');
 if(f.state==='incoming')actions.append(writeButton(st,T('Accept','Annehmen'),'accept',f.id,'','check'));
 if(f.state==='accepted')actions.append(writeButton(st,T('Challenge','Herausfordern'),'challenge',f.id,'','trophy'),button(T('Compare','Vergleichen'),()=>{W.close();q18Compare(f.id)}),button(T('Profile','Profil'),()=>{const url=new URL(location.href);url.search='';url.hash='social';url.searchParams.set('player',f.id);location.href=url.href}));
 actions.append(writeButton(st,f.state==='accepted'?T('Remove','Entfernen'):f.state==='incoming'?T('Decline','Ablehnen'):T('Cancel request','Anfrage zurückziehen'),'remove',f.id));card.append(actions);list.append(card)}
 if(!found.length)list.append(panel(T('Nothing to show here','Hier gibt es nichts anzuzeigen'),el('p','',st.search?T('Try a different name.','Versuche einen anderen Namen.'):T('New friends and requests will appear here.','Neue Freunde und Anfragen erscheinen hier.'))))}
 const refresh=button(T('Refresh','Aktualisieren'),()=>load(st),'secondary');refresh.disabled=st.busy;refresh.dataset.friendWrite='1';const intro=box('div','q616-social-heading',el('h2','',T('Your connections','Deine Kontakte')),refresh);st.body.replaceChildren(social,intro,tabs,search,list);drawList()
}
q18Friends=openFriends;
window.QuizHexV604=Object.freeze({openFriends,version:'60.4'});
})();
