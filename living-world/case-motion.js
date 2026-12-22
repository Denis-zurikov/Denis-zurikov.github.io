const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let last=0;
function frame(t){if(!document.hidden&&!reduced.matches&&t-last>130){last=t;const e=document.querySelector('[data-case-signal]');if(e){const a='·─╱01░▒';e.textContent=Array.from({length:220},(_,i)=>Math.sin(i*.27-t*.0014)>.15?a[(i+Math.floor(t/90))%a.length]:' ').join('')}}requestAnimationFrame(frame)}
requestAnimationFrame(frame);
