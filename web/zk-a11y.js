/* Zaker a11y enhancer: labels placeholder-only fields, makes click-only cards keyboard-operable. Non-invasive: touches attributes only. */
(function(){'use strict';
var app=document.getElementById('app');if(!app||!window.MutationObserver)return;
var SEL='[data-go],[data-href],[data-open],.card,.tile,.scard,.sess,.subj';
function fix(root){
 var i,n,els;
 els=root.querySelectorAll?root.querySelectorAll('input:not([aria-label]):not([type=hidden]),textarea:not([aria-label]),select:not([aria-label])'):[];
 for(i=0;i<els.length;i++){n=els[i];if(n.id&&document.querySelector('label[for="'+n.id+'"]'))continue;if(n.closest&&n.closest('label'))continue;var l=n.getAttribute('placeholder')||n.getAttribute('title');if(l)n.setAttribute('aria-label',l)}
 els=root.querySelectorAll?root.querySelectorAll(SEL):[];
 for(i=0;i<els.length;i++){n=els[i];var t=n.tagName;if(t==='BUTTON'||t==='A'||n.getAttribute('role'))continue;n.setAttribute('role','button');if(!n.hasAttribute('tabindex'))n.setAttribute('tabindex','0')}
 els=root.querySelectorAll?root.querySelectorAll('button:not([aria-label])'):[];
 for(i=0;i<els.length;i++){n=els[i];if(!n.textContent.trim()&&n.getAttribute('title'))n.setAttribute('aria-label',n.getAttribute('title'))}
}
var q=false;function sched(){if(q)return;q=true;(window.requestIdleCallback||function(f){setTimeout(f,60)})(function(){q=false;fix(app);var nv=document.getElementById('nav');if(nv)fix(nv)})}
new MutationObserver(sched).observe(app,{childList:true,subtree:true});sched();
document.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.getAttribute&&e.target.getAttribute('role')==='button'&&e.target.tagName!=='BUTTON'){e.preventDefault();e.target.click()}});
})();
