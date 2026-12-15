/* V60.2 presentation-only adapters. The existing controllers remain authoritative. */
(()=>{'use strict';
const D=document,T=(en,de)=>lang==='de'?de:en,q=(s,r=D)=>r?.querySelector(s),all=(s,r=D)=>[...(r?.querySelectorAll(s)||[])];
const el=(tag,cls='',txt)=>{const n=D.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const box=(tag,cls,...children)=>{const n=el(tag,cls);n.append(...children);return n};
const ico=k=>qh343Icon(k)||qh343Icon('hex'),btn=(text,fn,k)=>{const b=el('button','secondary',text);b.type='button';if(k)b.prepend(ico(k));b.onclick=fn;return b};
const fmt=v=>Number.isFinite(v)?v.toLocaleString(lang==='de'?'de-DE':'en-GB'):'—';
const phaseName=p=>({lobby:T('Lobby','Lobby'),question:T('Answer question','Frage beantworten'),reveal:T('Answer revealed','Antwort aufgedeckt'),choose:T('Choose category','Kategorie wählen'),bid:T('Place your bid','Gebot abgeben'),finished:T('Match complete','Spiel beendet'),claim:T('Capture territory','Gebiet erobern'),hold:T('Territory captured','Gebiet erobert'),wait:T('Waiting for players','Warte auf Spieler')}[p]||T('Match in progress','Spiel läuft'));
function party(host,r){
 if(!host||!r||!r.ballot||host.classList.contains('q602-party-layout'))return;
 const kids=[...host.children],roster=kids.find(n=>n.querySelector('.qh36-members')),ballot=kids.find(n=>n.classList.contains('qh51-ballot'));
 if(!roster||!ballot)return;
 roster.prepend(box('div','q602-party-meta',el('span','',r.players.length+' '+T('players','Spieler')),el('span','',r.visibility==='public'?T('Public room','Öffentlicher Raum'):T('Private room','Privater Raum'))));
 const left=box('aside','q602-party-roster',roster),right=box('section','q602-party-main',...kids.filter(n=>n!==roster));host.replaceChildren(right,left);host.classList.add('q602-party-layout');
}
function head(r,family,phase=r.phase){
 const name=family==='conquest'?'Hex Conquest':family==='interactive'?'Interactive Arena':family==='classic'?'Classic':'QuizHex Arcade';
 const code=({classic:'C',conquest:'H',arcade:'A',interactive:'I'}[family]||'C')+'-'+r.code;
 const index=family==='classic'?(Number.isFinite(r.index)?r.index+1:0):r.round,limit=family==='classic'?r.total:family==='conquest'?r.roundLimit:family==='interactive'?r.count:r.rounds;
 const left=box('div','',el('strong','',name+' · '+code),el('small','',r.pack?qcPackTitle(r.pack):''));
 if(phase!=='lobby'&&phase!=='finished'&&Number.isFinite(index)&&Number.isFinite(limit)&&limit>0){const p=el('progress');p.max=limit;p.value=Math.max(0,Math.min(index,limit));p.setAttribute('aria-label',T('Match progress','Spielfortschritt'));left.append(el('small','',T('Round ','Runde ')+Math.min(index,limit)+' / '+limit),p)}
 return box('div','q602-match-head',left,box('span','q602-phase',ico(phase==='finished'?'trophy':phase==='lobby'?'users':phase==='claim'?'conquest':'play'),el('span','',phaseName(phase))));
}
function result(r,family){
 const players=(r.players||[]).filter(p=>!p.spectator),self=players.find(p=>p.isMe),me={...(r.me||{}),...(self||{})},spectating=(r.players||[]).some(p=>p.isMe&&p.spectator)||r.me?.spectator===true;let winner=Array.isArray(r.winner)?r.winner:Array.isArray(r.winners)?r.winners:[];if(family==='classic'&&!winner.length&&players.length){const top=Math.max(...players.map(p=>Number.isFinite(p.score)?p.score:-Infinity));if(Number.isFinite(top))winner=players.filter(p=>p.score===top).map(p=>p.name)}
 const victors=players.filter(p=>family==='classic'?winner.includes(p.name):family==='conquest'?winner.includes(p.side):winner.includes(p.slot));
 let outcome='complete',title=T('Match complete','Spiel beendet');if(r.solo)title=T('Practice complete','Übung abgeschlossen');else if(family==='arcade'&&r.ghost){title=me.score>r.ghost.score?T('Ghost beaten!','Aufzeichnung geschlagen!'):me.score===r.ghost.score?T('Tied with ghost','Gleichstand'):T('Ghost wins','Aufzeichnung gewinnt');outcome=me.score>r.ghost.score?'win':'complete'}else if(family==='arcade'&&r.mode==='ghost'){title=T('Run complete','Lauf abgeschlossen')}else if(!spectating&&family==='arcade'&&winner.length>1){outcome='draw';title=T('Draw','Unentschieden')}else if(!spectating&&(victors.some(p=>p.isMe)||(family==='conquest'&&winner.includes(r.me?.side)))){outcome='win';title=victors.length>1?T('Joint victory','Gemeinsamer Sieg'):T('Victory!','Sieg!')}if(spectating){outcome='complete';title=T('Match complete','Spiel beendet')}
 const summary=box('section','q602-result',box('div','q602-result-title',ico('trophy'),el('h2','',title)));summary.dataset.outcome=outcome;
 if(victors.length&&!r.solo)summary.append(el('p','q602-winners',T('Winner: ','Sieger: ')+victors.map(p=>p.name).join(' · ')));
 const score=family==='conquest'?r.scores?.find(p=>p.side===r.me?.side)?.points:me.score,correct=family==='conquest'?r.me?.correct:family==='interactive'?me.hits:me.correct,third=family==='conquest'?r.me?.captures:family==='interactive'?r.count:family==='classic'?r.total:r.rounds;
 const metrics=el('div','q602-result-metrics');for(const [v,l] of [[score,T('Points','Punkte')],[correct,family==='interactive'?T('Correct / in tolerance','Richtig / in Toleranz'):T('Correct','Richtig')],[third,family==='conquest'?T('Captures','Eroberungen'):T('Questions / rounds','Fragen / Runden')]])metrics.append(box('div','',el('strong','',fmt(v)),el('small','',l)));if(!spectating)summary.append(metrics);else summary.append(el('p','',T('You watched this match as a spectator.','Du hast dieses Spiel als Zuschauer verfolgt.')));if(family==='arcade'&&Number.isFinite(r.rating?.rating)){const change=r.rating.change;summary.append(el('p','q619-rating',T('New rating: ','Neue Wertung: ')+fmt(r.rating.rating)+(Number.isFinite(change)?' ('+(change>=0?'+':'')+fmt(change)+')':'')))}return summary
}
function winnerDetails(card){const d=el('details','q605-winner-details');d.append(el('summary','',T('Winner cards','Siegerkarten')),card);return d}
function match(host,r,family){
 if(!host||!r||host.classList.contains('q602-match-layout'))return;
 const score=q(family==='arcade'?'.qh36a-scoreboard':'.q38-players',host);if(!score)return;
 const children=[...host.children],left=box('section','q602-match-primary'),right=box('aside','q602-match-side',el('h3','',T('Players & standings','Spieler & Rangliste')),score);
 if(r.phase==='finished')left.append(result(r,family));
 for(const child of children){if(child===score)continue;if(r.phase==='finished'&&child.classList.contains('q41-results')){left.append(winnerDetails(child));continue;}if(r.phase==='finished'&&(child.classList.contains('qh36a-stage')||child.classList.contains('q619-arena-result'))){const details=el('details','q605-winner-details');details.append(el('summary','',T('Detailed results','Detaillierte Ergebnisse')),child);left.append(details);continue;}if(r.phase==='lobby'&&child.classList.contains('q41-lobby'))continue;left.append(child)}
 host.replaceChildren(head(r,family),left,right);host.classList.add('q602-match-layout');
}
let previewRequest=null;
function previews(){if(!previewRequest)previewRequest=fetch('/v60-map-previews.json',{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('Map previews unavailable');return r.json()}).catch(()=>{previewRequest=null;return null});return previewRequest}
function thumbnail(cells){
 const points=cells.map(([q,r])=>[Math.sqrt(3)*(q+r/2),1.5*r]);
 if(!points.length)return null;
 const x=points.map(p=>p[0]),y=points.map(p=>p[1]),minX=Math.min(...x)-1,minY=Math.min(...y)-1,w=Math.max(...x)-minX+1,h=Math.max(...y)-minY+1;
 const svg=q33Svg('svg',{viewBox:[minX,minY,w,h].join(' '),class:'q605-map-art','aria-hidden':'true',focusable:'false'});
 for(const [cx,cy] of points){const pts=Array.from({length:6},(_,i)=>{const a=(60*i-30)*Math.PI/180;return (cx+.91*Math.cos(a)).toFixed(3)+','+(cy+.91*Math.sin(a)).toFixed(3)}).join(' ');q33Svg('polygon',{points:pts},svg)}
 return svg
}
function mapChooser(root){
 if(!root||!q('.q33-config-hero',root)||q('.q602-map-section',root))return;
 const select=all('.q32-config select',root).find(s=>s.querySelector('option[value=kingdom]')&&s.querySelector('option[value=world]'));
 if(!select)return;root.classList.add('q602-conquest-config');
 const original=select.closest('label'),section=el('section','q602-map-section'),search=el('input'),grid=el('div','q602-map-grid'),summary=el('p','q602-map-selected'),native=el('details','q602-map-list'),category=el('select'),empty=el('p','q618-map-empty',T('No matching maps. Try another search or category.','Keine passenden Karten. Ändere Suche oder Kategorie.')),count=el('p','q618-map-count');const group=k=>['kingdom','archipelago'].includes(k)?'fictional':k==='custom'?'custom':['world','europe','africa','southamerica','northamerica','oceania'].includes(k)?'regions':'countries';for(const [k,label] of [['all',T('All maps','Alle Karten')],['fictional',T('Fictional','Fiktiv')],['regions',T('World & continents','Welt & Kontinente')],['countries',T('Countries & counties','Länder & Regionen')],['custom',T('Custom','Eigene Karten')]]){const o=el('option','',label);o.value=k;category.append(o)}category.setAttribute('aria-label',T('Map category','Kartenkategorie'));count.setAttribute('role','status');
 search.type='search';search.placeholder=T('Search maps…','Karten suchen…');search.setAttribute('aria-label',search.placeholder);grid.setAttribute('role','group');grid.setAttribute('aria-label',T('Map catalogue','Kartenkatalog'));
 function sync(){const o=select.selectedOptions[0];summary.textContent=T('Selected: ','Ausgewählt: ')+(o?.textContent||'');let n=0;for(const b of all('button',grid)){b.setAttribute('aria-pressed',String(b.dataset.map===select.value));b.hidden=!(category.value==='all'||group(b.dataset.map)===category.value)||!b.dataset.mapName.toLowerCase().includes(search.value.trim().toLowerCase());if(!b.hidden)n++}count.textContent=n+' / '+select.options.length+' '+T('maps','Karten');empty.hidden=n>0}
 for(const o of select.options){const b=btn(o.textContent,()=>{select.value=o.value;select.dispatchEvent(new Event('change',{bubbles:true}));sync()},o.value==='custom'?'layers':o.value==='kingdom'||o.value==='archipelago'?'conquest':'map');b.dataset.map=o.value;b.dataset.mapName=o.textContent;b.disabled=o.disabled;grid.append(b)}
 original.before(section);native.append(el('summary','',T('Dropdown selection','Dropdown-Auswahl')),original);section.append(el('h3','',T('Choose a battlefield','Wähle ein Schlachtfeld')),el('p','',T('Geographic and fictional maps. The actual map is shown in the lobby.','Geografische und fiktive Karten. Die eigentliche Karte erscheint in der Lobby.')),box('div','q618-map-filters',search,category),box('div','q618-map-meta',summary,count),grid,empty,native);search.oninput=sync;category.onchange=sync;select.addEventListener('change',sync);sync();
 const scale=all('.q32-config select',root).find(s=>s.options.length===4&&[...s.options].map(o=>o.value).join(',')==='2,3,4,5');
 let data=null;const paint=()=>{if(!data||!grid.isConnected)return;const size=String(scale?.value||q33Setup.size||3);
 for(const b of all('button',grid)){const cells=data[b.dataset.map]?.[size];if(!Array.isArray(cells))continue;const svg=thumbnail(cells);if(!svg)continue;const previous=q('svg',b);if(previous)previous.replaceWith(svg);else b.prepend(svg);let count=q('.q605-count',b);if(!count){count=el('small','q605-count');b.append(count)}count.textContent=cells.length+' '+T('tiles','Felder');b.dataset.previewSize=size;b.dataset.tiles=String(cells.length)}
 };scale?.addEventListener('change',paint);previews().then(d=>{data=d;paint()})
}
const configBase=q32Config;q32Config=function(...args){const value=configBase(...args);mapChooser(q17Dialog);return value};
const drawBase=q32Draw;q32Draw=function(...args){const value=drawBase(...args),r=q32State;if(!r||r.schema!==33||!q17Dialog.open)return value;q17Dialog.classList.remove('q602-conquest-config');const wrap=q('.q34-wrap',q17Dialog);if(!wrap)return value;const phase=r.phase==='lobby'||r.phase==='finished'?r.phase:Date.now()<q34HoldUntil?'hold':r.me.status==='claim'?'claim':r.me.status==='question'?'question':'wait';const old=q(':scope > .q602-match-head',wrap),next=head(r,'conquest',phase);if(old)old.replaceWith(next);else wrap.prepend(next);wrap.dataset.q605Phase=phase;const pane=q('.q34-capture-screen',wrap);if(pane){let guide=q('.q618-capture-hint',pane);if(!guide){guide=el('p','q618-capture-hint');guide.setAttribute('role','status');q('.q34-capture-head',pane)?.after(guide)}const available=(r.legal||[]).filter(id=>r.tiles.some(t=>t.id===id&&!t.removed)).length;guide.hidden=phase!=='claim';const hint=T(available+' available capture tiles · Tap, click, or use Tab and Enter.',available+' eroberbare Felder · Tippen, klicken oder Tab und Enter nutzen.');if(guide.textContent!==hint)guide.textContent=hint}const oldResult=q(':scope > .q602-result',wrap);if(r.phase==='finished'&&!oldResult){const card=q(':scope > .q41-results',q17Dialog);wrap.prepend(result(r,'conquest'));if(card)wrap.append(winnerDetails(card))}else if(r.phase!=='finished')oldResult?.remove();return value};
const renderBase=render;render=function(...args){const value=renderBase(...args);const host=q('#game');if(!s||!host||host.classList.contains('hidden'))return value;const n=head(s,'classic'),old=q(':scope > .q602-match-head',host);if(old)old.replaceWith(n);else host.prepend(n);const previous=q(':scope > .q602-result',host);if(s.phase==='finished'&&!previous){const cards=q(':scope > .q41-results',host);host.prepend(result(s,'classic'));if(cards)host.append(winnerDetails(cards))}else if(s.phase!=='finished'){previous?.remove();q(':scope > .q605-winner-details',host)?.remove()}return value};
function partyChip(){const account=q('#q60 .account'),info=QuizHexHub.partyInfo?.();if(!account)return;let chip=q('.q602-party-chip',account);if(!info){chip?.remove();return}const label='P-'+info.code+(info.count===null?'':' · '+info.count);if(!chip){chip=btn(label,()=>QuizHexHub.open('party'),'users');chip.className='q602-party-chip';account.prepend(chip)}else if(chip.dataset.label!==label){chip.replaceChildren(ico('users'),D.createTextNode(label))}chip.dataset.label=label;chip.setAttribute('aria-label',T('Open current party ','Aktuelle Gruppe öffnen ')+label)}
setInterval(partyChip,1000);partyChip();
window.QuizHexV602=Object.freeze({party,match,mapChooser,result,version:'60.2'});
})();
