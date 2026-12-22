import {glyphSection} from './glyph-transition.js?v=1';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],reduced=matchMedia('(prefers-reduced-motion: reduce)');
let navTimer;
const map={projects:'home',catalog:'work',about:'about',contact:'contact'};
// Navigation is a glyph disassembly/reassembly; normal scrolling remains native.
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-tab],a[href="#home"],.topbar .brand');if(!b)return;
 const route=b.dataset.tab||'projects',dest=document.getElementById(map[route]);if(!dest)return;
 e.stopImmediatePropagation();e.preventDefault();
 if(Math.abs(dest.getBoundingClientRect().top)<70&&b.classList.contains('active'))return;
 glyphSection(()=>{const html=document.documentElement,old=html.style.scrollBehavior;html.style.scrollBehavior='auto';dest.scrollIntoView({behavior:'instant',block:'start'});html.style.scrollBehavior=old;setActive(route);history.replaceState(null,'',route==='projects'?location.pathname:'#'+map[route])});
},true);
function setActive(route){$$('.living-dock button,.head-nav button,.main-nav button').forEach(b=>{const on=b.dataset.tab===route||(route==='catalog'&&b.closest('.main-nav')&&b.dataset.tab==='projects');b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current')})}
function syncScroll(){const points=['contact','about','work','home'];const id=points.find(id=>document.getElementById(id).getBoundingClientRect().top<=innerHeight*.43)||'home';setActive({home:'projects',work:'catalog',about:'about',contact:'contact'}[id]);for(const x of $$('[data-world-clock]'))x.textContent=($('#day-icon')?.textContent||'☼')+' '+($('#day-label')?.textContent||'ВЕЧЕР')+' '+($('#world-time')?.textContent||'19:42')}
addEventListener('scroll',()=>{clearTimeout(navTimer);navTimer=setTimeout(syncScroll,70)},{passive:true});setInterval(syncScroll,1200);syncScroll();
$$('[data-secret]').forEach(b=>b.onclick=()=>$('#'+b.dataset.secret+'-scene').showModal());
$$('[data-secret-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
const sliders=$$('[data-frequency]');function tune(){let n=0;for(const s of sliders){let d=Math.abs(+s.value-+s.dataset.frequency);s.nextElementSibling.textContent=d<=3?'✓':d<=12?'~':'·';s.setAttribute('aria-valuetext',d<=3?'Сигнал настроен':d<=12?'Близко к частоте':'Ищем частоту');if(d<=3)n++}$('#radio-count').textContent=n+'/3';return n}sliders.forEach(s=>s.oninput=tune);tune();
$('#decode-radio').onclick=()=>{$('#radio-result').textContent=tune()===3?'СИГНАЛ РАСШИФРОВАН — Ты не один в этом мире.':'Сигнал нестабилен. Настрой все три частоты.'};
const wave=$('#radio-wave'),ctx=wave.getContext('2d');function paint(t){if($('#radio-scene').open){ctx.clearRect(0,0,wave.width,45);ctx.fillStyle='#a5fa83';for(let x=2;x<360;x+=5){const h=4+Math.abs(Math.sin(x*.087+t*.004)*Math.sin(x*.38-t*.002))*35;ctx.fillRect(x,22-h/2,2,h)}}if(!reduced.matches)requestAnimationFrame(paint)}requestAnimationFrame(paint);$('#radio-scene').addEventListener('toggle',()=>paint(0));
