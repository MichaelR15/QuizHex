(function(){'use strict';
// Existing Twemoji rendering supplies the artwork. Enlarge only flag question prompts.
const pattern=/^(Which country uses this flag\?|Welches Land verwendet diese Flagge\?)/;
function mark(el){if(!el||el.nodeType!==1||el.closest('.q25-emoji'))return;const text=el.textContent.trim();const isQuestion=text.length<100&&pattern.test(text)&&![...el.children].some(c=>!c.classList.contains('q25-emoji')&&pattern.test(c.textContent.trim()));el.classList.toggle('q44-flag-question',isQuestion);}
const selectors='h1,h2,h3,h4,p,.qtext,.q33-question,.q36-question,.q38-question';
function scan(node){const el=node.nodeType===3?node.parentElement:node;if(!el||el.nodeType!==1)return;const parent=el.closest(selectors);if(parent)mark(parent);if(el.matches(selectors))mark(el);el.querySelectorAll(selectors).forEach(mark);}
const observer=new MutationObserver(changes=>{for(const m of changes){if(m.type==='characterData')scan(m.target);else {const parent=m.target.nodeType===1?m.target.closest(selectors):null;if(parent)mark(parent);for(const n of m.addedNodes)scan(n);}}});observer.observe(document.body,{childList:true,subtree:true,characterData:true});scan(document.body);
})();
