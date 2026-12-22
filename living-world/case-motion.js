import './glyph-transition.js?v=2';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let last=0;
function frame(t){if(!document.hidden&&!reduced.matches&&t-last>130){last=t;const e=document.querySelector('[data-case-signal]');if(e){const a='·─╱01░▒';e.textContent=Array.from({length:220},(_,i)=>Math.sin(i*.27-t*.0014)>.15?a[(i+Math.floor(t/90))%a.length]:' ').join('')}}requestAnimationFrame(frame)}
requestAnimationFrame(frame);
import {mountScenes} from './chapter-scenes.js?v=6';
function landscape(){if(!document.body.classList.contains('living-case')||document.querySelector('.case-world'))return;const c=document.createElement('canvas');c.className='case-world';c.dataset.worldScene='case';c.setAttribute('aria-hidden','true');document.body.prepend(c);mountScenes().catch(console.warn)}
landscape();document.addEventListener('astro:page-load',landscape);
