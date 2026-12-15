/* V55: compose the existing controls into a spacious dashboard; no state or API changes. */
(()=>{'use strict';
const D=document,q=(s,r=D)=>r?.querySelector(s),all=(s,r=D)=>[...(r?.querySelectorAll(s)||[])],T=(en,de)=>lang==='de'?de:en;
const el=(tag,cls,txt)=>{const n=D.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const set=(n,s)=>{if(n&&n.textContent!==s)n.textContent=s};
function icon(key){return qh343Icon(key)}
function mark(n,key){if(!n||q(':scope > .qh-icon',n))return;const i=icon(key);if(i)n.prepend(i)}
function titleIcon(n,key){if(!n||n.classList.contains('q55-section-heading'))return;n.classList.add('q55-section-heading');mark(n,key)}
function modeIcon(card,key){if(!card||q(':scope > .q55-mode-icon',card))return;const n=el('span','q55-mode-icon');n.setAttribute('aria-hidden','true');mark(n,key);card.prepend(n);card.classList.add('q55-decorated')}
function openClassic(){const host=q('#create'),details=host?.closest('details')||q('#roomPassword')?.closest('details');if(details){details.open=true;details.scrollIntoView({block:'center',behavior:'auto'});host?.focus({preventScroll:true})}else host?.focus()}
function classicCard(grid){if(!grid||q('.q55-classic',grid))return;const c=el('article','q55-classic'),b=el('button','full',T('Classic options','Classic-Optionen'));b.type='button';b.onclick=openClassic;c.append(el('h3','',T('Classic','Classic')),el('p','',T('Traditional multiplayer trivia with timed questions and a live scoreboard.','Klassisches Multiplayer-Quiz mit Zeitlimit und Live-Rangliste.')),b);modeIcon(c,'book');grid.prepend(c)}
function fitHeader(){const main=q('main'),nav=q('#landing > .qc-home-nav'),head=q('main > header'),brand=q('.brand',head),controls=q('.header-controls',head);if(!main||!nav||!head||!brand||!controls)return;if(innerWidth<1180||q('#landing').classList.contains('hidden')){nav.classList.remove('q55-in-header');return}const b=brand.getBoundingClientRect(),c=controls.getBoundingClientRect(),m=main.getBoundingClientRect(),w=nav.getBoundingClientRect().width,gap=c.left-b.right;if(gap<w+48||w<100){nav.classList.remove('q55-in-header');return}main.style.setProperty('--q55-nav-left',Math.round(b.right-m.left+(gap-w)/2)+'px');main.style.setProperty('--q55-nav-top',Math.round(b.top-m.top+(b.height-nav.getBoundingClientRect().height)/2)+'px');nav.classList.add('q55-in-header')}
function home(){const panes=all('#landing > .qc-home-pane');if(panes.length!==4)return;const [play,discover,prof,prefs]=panes,launch=q('.q47-launch',play),hero=q('.qc-hero',launch);if(launch&&hero){launch.classList.add('q55-launch');if(!q('.q55-hero-emblem',hero)){const n=el('span','q55-hero-emblem');n.setAttribute('aria-hidden','true');mark(n,'conquest');hero.append(n)}const join=q('.qc-join-card h3',launch),host=q('#create',launch)?.closest('.panel')?.querySelector('h3');mark(join,'users');mark(host,'plus')}
const grid=q('.q47-modes .q47-section-grid',play);classicCard(grid);modeIcon(q('.q32-conquest-launch',grid),'conquest');modeIcon(q('.qh36a-launch',grid),'controller');modeIcon(q('.q38-launch:not(.q39-launch):not(.q40-launch)',grid),'target');
const title=q('.q47-modes .q47-heading',play);if(title&&!title.classList.contains('q55-section-heading'))titleIcon(title,'controller');
const solo=q('.q20-mode-grid',play);if(solo){const heading=solo.previousElementSibling;if(heading?.classList.contains('q47-heading'))titleIcon(heading,'target')}
const quick=q('.q47-quickbar',play);if(quick){for(const n of all('span,b,strong',quick)){if(n.childElementCount>0||!/^🔥\s*\d+\s/.test(n.textContent.trim()))continue;const s=n.textContent.replace(/^🔥\s*/,'');n.textContent=s;mark(n,'flame');n.classList.add('q55-section-label')}}
for(const pane of [discover,prof,prefs])pane.classList.add('q55-surface');
fitHeader();
}
let queued=false;function schedule(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;home()})}}new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1)))schedule()}).observe(D.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open','hidden']});
window.addEventListener('resize',schedule);D.addEventListener('quizhex:home-nav',schedule);window.addEventListener('quizhex:wallet',schedule);window.addEventListener('quizhex:career',schedule);schedule();
})();
