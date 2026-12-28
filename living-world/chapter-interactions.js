import {glyphSection} from './glyph-transition.js?v=4';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],reduced=matchMedia('(prefers-reduced-motion: reduce)');
let navTimer,navigating=false;
const map={projects:'home',catalog:'work',about:'about',contact:'contact'};
// Navigation is a glyph disassembly/reassembly; normal scrolling remains native.
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-tab],a[href="#home"],.topbar .brand');if(!b)return;
 const route=b.dataset.tab||'projects',dest=document.getElementById(map[route]);if(!dest)return;
 e.stopImmediatePropagation();e.preventDefault();
 if(Math.abs(dest.getBoundingClientRect().top)<70&&b.classList.contains('active'))return;
 if(navigating)return;navigating=true;
 try{await window.prepareGlyphDestination?.(dest);await glyphSection(()=>{const html=document.documentElement,old=html.style.scrollBehavior;html.style.scrollBehavior='auto';dest.scrollIntoView({behavior:'instant',block:'start'});html.style.scrollBehavior=old;setActive(route);history.replaceState(null,'',route==='projects'?location.pathname:'#'+map[route])})}finally{navigating=false}
},true);
function setActive(route){$$('.living-dock button,.head-nav button,.main-nav button').forEach(b=>{const on=b.dataset.tab===route||(route==='catalog'&&b.closest('.main-nav')&&b.dataset.tab==='projects');b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current')})}
function syncScroll(){const points=['contact','about','work','home'];const id=points.find(id=>document.getElementById(id).getBoundingClientRect().top<=innerHeight*.43)||'home';setActive({home:'projects',work:'catalog',about:'about',contact:'contact'}[id]);for(const x of $$('[data-world-clock]'))x.textContent=($('#day-icon')?.textContent||'☼')+' '+($('#day-label')?.textContent||'ВЕЧЕР')+' '+($('#world-time')?.textContent||'19:42')}
addEventListener('scroll',()=>{clearTimeout(navTimer);navTimer=setTimeout(syncScroll,70)},{passive:true});setInterval(syncScroll,1200);syncScroll();
