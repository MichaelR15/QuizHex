/* V57.1: retain a real full-width text wrapper as the second child of each launch card. */
(()=>{'use strict';
const D=document,q=(s,r=D)=>r?.querySelector(s),all=(s,r=D)=>[...(r?.querySelectorAll(s)||[])],T=(en,de)=>lang==='de'?de:en;
const el=(tag,cls,txt)=>{const n=D.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const icon=(key,cls)=>{const n=el('span',cls);n.setAttribute('aria-hidden','true');const svg=qh343Icon(key);if(svg)n.append(svg);return n};
function mode(c){if(!c||c.classList.contains('q57-mode'))return;const m=q(':scope > .q55-mode-icon',c),h=q('h2,h3',c),p=q('p',c),b=q('button',c);if(!m||!h||!p||!b)return;const copy=el('div','q57-copy');copy.append(h,p);c.replaceChildren(m,copy,b);c.classList.add('q57-mode')}
function social(c,key){if(!c||c.classList.contains('q57-social'))return;const h=q('h2,h3',c),p=q('p',c),b=q('button',c);if(!h||!p||!b)return;const copy=el('div','q57-copy');copy.append(h,p);c.replaceChildren(icon(key,'q57-social-icon'),copy,b);c.classList.add('q57-social')}
function daily(play,discover){const solo=q('.q20-mode-grid',play);if(!solo)return;let group=q('.q57-daily',play);if(!group){const heading=solo.previousElementSibling;group=el('section','q57-daily');solo.before(group);if(heading?.classList.contains('q47-heading'))group.append(heading);else group.append(el('h2','q47-heading',T('Solo & daily challenges','Solo & tägliche Challenges')));group.append(solo)}
const event=all('.q33-event',play).find(e=>!e.querySelector('button.full')&&/Daily Conquest|Conquest-Fokus/i.test(q('b',e)?.textContent||''));if(event&&!event.classList.contains('q57-daily-conquest')){const h=q('b',event),p=q('.q32-caption',event),b=q('button',event);if(h&&p&&b){event.replaceChildren(icon('conquest','q20-mode-art'),h,p,b);event.classList.add('q57-daily-conquest');solo.append(event)}}
const bar=q('.q47-quickbar',play);if(bar){if(bar.parentElement!==group)group.append(bar);for(const chip of all('.qc-chip',bar)){if(chip.classList.contains('q57-streak')||!/^🔥/.test(chip.textContent.trim()))continue;const txt=chip.textContent.trim().replace(/^🔥\s*/,'');chip.replaceChildren(icon('flame','q57-streak-icon'),D.createTextNode(txt));chip.classList.add('q57-streak')}
const buttons=all(':scope > button',bar);if(buttons.length){let extras=q('.q57-discover-extras',discover);if(!extras){extras=el('div','q57-discover-extras');q('.qc-filterbar',discover)?.after(extras)}if(extras.isConnected)for(const b of buttons)extras.append(b)}}}
function refine(launch,play,together){
 const host=q('#create',launch)?.closest('.panel'),vis=q('.q29-visibility',host),hint=q('.q20-host-hint',host),note=q('#q29AccessNote',host),help=q('.q51-host-hint',host),advanced=q('#roomPassword',host)?.closest('details');
 if(hint&&vis&&!hint.dataset.q573){hint.dataset.q573='1';hint.textContent=T('Room visibility','Raumsichtbarkeit');vis.setAttribute('role','group');vis.setAttribute('aria-label',hint.textContent);if(note){note.classList.add('q573-sr');vis.setAttribute('aria-describedby',note.id)}}
 if(help&&advanced&&help.parentElement!==advanced)advanced.querySelector('summary')?.after(help);
 const quick=q('.q32-quick-launch p',together),friends=q('.qh36-launch p',together);if(quick&&!quick.dataset.q573){quick.dataset.q573='1';quick.textContent=T('Find a public game or play against bots.','Finde ein öffentliches Spiel oder spiele gegen Bots.')}if(friends&&!friends.dataset.q573){friends.dataset.q573='1';friends.textContent=T('Create parties and challenge friends.','Erstelle Gruppen und fordere Freunde heraus.')}
 const event=q('.q57-daily-conquest',play);if(event&&!q('.q573-daily-tag',event)){const tag=el('span','q573-daily-tag',T('CONQUEST','CONQUEST'));q('b',event)?.before(tag)}
 const solo=q('.q20-mode-card.daily',play),bar=q('.q47-quickbar',play),chip=q('.qc-chip',bar);
 if(solo&&chip){chip.classList.add('q573-streak');if(!q('.qh-icon',chip)&&/^🔥/.test(chip.textContent.trim())){const raw=chip.textContent.trim().replace(/^🔥\s*/,'');chip.replaceChildren(icon('flame','q57-streak-icon'),D.createTextNode(raw))}const action=q('button',solo);if(action)action.before(chip)}
}
function layout(){const panes=all('#landing > .qc-home-pane');if(panes.length!==4)return;const [play,discover]=panes,launch=q('.q55-launch',play),modes=q('.q47-modes',play),together=q('.q47-together',play);if(!launch||!modes||!together||!q('.q55-classic',modes))return;
play.classList.add('q57-play');together.classList.add('q57-multiplayer');if(launch.nextElementSibling!==modes)launch.after(modes);if(modes.nextElementSibling!==together)modes.after(together);
for(const c of all('.q47-modes .q47-section-grid > :is(.q55-classic,.q32-conquest-launch,.qh36a-launch,.q38-launch)',play))mode(c);
social(q('.q32-quick-launch',together),'bolt');social(q('.qh36-launch',together),'users');daily(play,discover);refine(launch,play,together);
const foot=q('#foot'),support=q('#qh35SupportBar');if(foot&&support&&support.parentElement!==foot)foot.append(support);if(foot){const release=q('.q30-footer-link',foot);if(release)release.title=T('Major update V51 — full feature announcement','Großes Update V51 — alle Neuerungen');if(!q('.q573-build',foot))foot.append(el('small','q573-build','V57.3'))}}
let queued=false;function schedule(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;layout()})}}
new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1)))schedule()}).observe(D.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open']});
D.addEventListener('quizhex:home-nav',schedule);window.addEventListener('quizhex:wallet',schedule);schedule();
})();
