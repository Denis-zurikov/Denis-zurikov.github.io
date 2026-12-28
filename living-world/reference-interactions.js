const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],reduce=matchMedia('(prefers-reduced-motion: reduce)');
const environment={hour:19.7,weather:'clear',day:0,night:0},settings={auto:false,autoWeather:false,hour:19.7,weather:'clear'};
const names={clear:'ЯСНО',rain:'ДОЖДЬ',snow:'СНЕГ',fog:'ТУМАН',storm:'ГРОЗА'},icons={clear:'☁',rain:'☂',snow:'✳',fog:'≋',storm:'ϟ'};
let frame=null,autoStart=Date.now(),weatherStart=Date.now(),autoTouched=false,activeHero=false,raf=0,scrolling=false,lastScroll=0,stopScrollTimer,heroFrame=0;
function sendSettings(){frame?.contentWindow?.postMessage({type:'living:settings',...settings,hour:environment.hour,weather:environment.weather},location.origin)}
function grade(hour){let h=(hour+24)%24,night=h<5?1:h>=22?Math.min(1,(h-22)/2+.4):h<8?Math.max(0,(8-h)/3):0,day=h>=9&&h<=17?Math.min(1,(h-8)/3,(18-h)/3):0;return {night,day}}
function update(hour=environment.hour,weather=environment.weather){
 const h=((hour%24)+24)%24;Object.assign(environment,{hour:h,weather,...grade(h)});let hh=Math.floor(h),mm=Math.floor((h-hh)*60),clock=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');
 $('#world-time').textContent=clock;$('#time-output').textContent=clock;$('#day-label').textContent=h<5||h>=22?'НОЧЬ':h<9?'РАССВЕТ':h<17?'ДЕНЬ':'ВЕЧЕР';$('#day-icon').textContent=h<5||h>=22?'☾':'☼';$('#weather-label').textContent=names[weather]||'ЯСНО';$('#weather-icon').textContent=icons[weather]||'☁';if(document.activeElement!==$('#time-range'))$('#time-range').value=h;if(settings.autoWeather)$('#world-weather-mode').value=weather;
 if(!scrolling)applyGrade();schedule();
}
function applyGrade(){
 const {day,night,weather}=environment,brightness=(1+day*.20-night*.44)*(weather==='storm'?.75:weather==='fog'?.9:1);
 const hue=Math.round(night*33-day*12),sat=weather==='fog'?.64:1-night*.20;
 const filter=(Math.abs(brightness-1)<.01&&Math.abs(hue)<1&&Math.abs(sat-1)<.01)?'none':`brightness(${brightness.toFixed(2)}) saturate(${sat.toFixed(2)}) hue-rotate(${hue}deg)`;
 for(const el of [$('#reference-hero'),$('#water')])if(el.style.filter!==filter)el.style.filter=filter;
}
function setHour(h){autoTouched=true;settings.hour=h;settings.auto=false;$('#auto-time').checked=false;update(h);sendSettings()}
function setWeather(w){settings.weather=w;settings.autoWeather=false;$('#auto-weather').checked=false;$('#world-weather-mode').value=w;update(environment.hour,w);sendSettings()}
function setAuto(v){autoTouched=true;settings.hour=environment.hour;settings.auto=v;autoStart=Date.now();$('#auto-time').checked=v;sendSettings()}
function reset(){autoTouched=true;settings.auto=false;settings.autoWeather=false;settings.hour=19.7;settings.weather='clear';$('#auto-time').checked=false;$('#auto-weather').checked=false;$('#world-weather-mode').value='clear';update(19.7,'clear');sendSettings()}
$('#auto-time').checked=false;
$('#world-settings').onclick=()=>$('#world-dialog').showModal();$$('dialog [data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('#time-range').oninput=e=>setHour(+e.target.value);$$('[data-hour]').forEach(b=>b.onclick=()=>setHour(+b.dataset.hour));$('#auto-time').onchange=e=>setAuto(e.target.checked);
$('#auto-weather').onchange=e=>{settings.autoWeather=e.target.checked;weatherStart=Date.now();sendSettings()};
$('#world-weather-mode').onchange=e=>setWeather(e.target.value);$('#reset-world').onclick=reset;
function explorer(on){
 $('#world-dialog').close();$('#live-explorer').hidden=!on;document.body.classList.toggle('exploring-reference',on);
 if(on){frame=document.createElement('iframe');frame.src='/living-world/portfolio-scene.html?leaves=1&living=1&v=5';frame.title='Живой мир со сменой суток и погоды';$('#live-explorer .explorer-slot').replaceChildren(frame);$('#explorer-exit').focus()}
 else{frame?.remove();frame=null;$('#world-settings').focus({preventScroll:true});schedule()}
}
$('#explore-world').onclick=()=>explorer(true);$('#explorer-exit').onclick=()=>explorer(false);
addEventListener('message',e=>{if(e.origin!==location.origin||!frame||e.source!==frame.contentWindow)return;const d=e.data;if(d?.type==='living:ready')sendSettings();else if(d?.type==='living:state')update(d.hour,d.weather);else if(d?.type==='living:event'&&d.event==='signal'){explorer(false);dispatchEvent(new CustomEvent('world:signal'))}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#live-explorer').hidden)explorer(false)});
setInterval(()=>{if(document.hidden||frame)return;if(!autoTouched&&!reduce.matches&&Date.now()-autoStart>30000){autoTouched=true;settings.auto=true;settings.hour=environment.hour;autoStart=Date.now();$('#auto-time').checked=true}
 let hour=settings.auto?(settings.hour+(Date.now()-autoStart)/900000)%24:environment.hour,weather=environment.weather;
 if(settings.autoWeather){const seq=['clear','rain','clear','fog','snow','clear','storm'];weather=seq[Math.floor((Date.now()-weatherStart)/120000)%seq.length]}
 if(Math.abs(hour-environment.hour)>.015||weather!==environment.weather)update(hour,weather);
},10000);
// Sparse weather glyphs: never paint on scroll, while hidden, or outside the hero.
// The detailed base glyph scene is cached and is not redrawn by this animation.
const weatherCanvas=$('#hero-weather'),weatherCtx=weatherCanvas.getContext('2d',{alpha:true});weatherCanvas.width=724;weatherCanvas.height=288;
const hash=(x,y)=>{const a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a)};
const weatherParticles=Array.from({length:100},(_,i)=>({x:hash(i,1)*724,y:hash(i,2)*288,s:hash(i,3)}));
function schedule(){if(!raf&&activeHero&&!scrolling&&!document.hidden&&!frame&&!document.body.classList.contains('in-secret-world'))raf=requestAnimationFrame(draw)}
function draw(t){raf=0;if(!activeHero||scrolling||document.hidden||frame||document.body.classList.contains('in-secret-world'))return;
 const mode=environment.weather;if(reduce.matches&&heroFrame)return;
 if(t-heroFrame<100){schedule();return}heroFrame=t;
 const c=weatherCtx;c.clearRect(0,0,724,288);c.textAlign='center';c.textBaseline='middle';c.font='9px monospace';
 if(mode==='rain'||mode==='storm'||mode==='snow'){
  c.fillStyle=mode==='snow'?'#d9f6ec':'#81ced4';for(const p of weatherParticles){const s=p.s,x=(p.x+(mode==='snow'?Math.sin(t*.001+s*10)*12:-t*.021)+724*2000)%724,y=(p.y+t*(mode==='snow'?.014+s*.02:.07+s*.09))%288;c.globalAlpha=.22+s*.43;c.fillText(mode==='snow'?'·':'╱',x,y)}
 }else if(mode==='fog'){for(let i=0;i<32;i++){const p=weatherParticles[i];c.globalAlpha=.08+p.s*.10;c.fillStyle='#bad5c9';c.fillText('─', (p.x+t*.009)%724,120+p.y*.50)}}
 else{for(const [x,y,seed] of [[392,17,1],[506,31,2],[650,32,3],[190,68,4],[447,47,5],[687,236,6],[66,219,7]]){c.globalAlpha=.12+.33*(.5+.5*Math.sin(t*.002+seed));c.fillStyle='#e2f8bd';c.fillText('·',x,y)}}
 c.globalAlpha=1;if(!reduce.matches)schedule();
}
new IntersectionObserver(es=>{activeHero=es[0].isIntersecting;if(activeHero)schedule();else{cancelAnimationFrame(raf);raf=0}},{threshold:0}).observe($('.hero'));
addEventListener('scroll',()=>{lastScroll=performance.now();scrolling=true;cancelAnimationFrame(raf);raf=0;clearTimeout(stopScrollTimer);stopScrollTimer=setTimeout(()=>{scrolling=false;applyGrade();schedule()},130)},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0}else schedule()});
addEventListener('world:portal',()=>schedule());
addEventListener('world:visibility',()=>schedule());
update(19.7,'clear');
// Catalog, filters, and existing sound/fullscreen controls.
const cards=$$('.case-card');
$$('[data-filter]').forEach(btn=>btn.onclick=()=>{const category=btn.dataset.filter;$$('[data-filter]').forEach(b=>{const on=b===btn;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});cards.forEach(card=>card.hidden=category!=='all'&&card.dataset.category!==category)});
for(const card of cards.filter(c=>c.tagName==='A')){const a=document.createElement('a');a.href=card.href;const h=document.createElement('strong');h.textContent=card.querySelector('h3').textContent+' →';const d=document.createElement('small');d.textContent=card.dataset.description;a.append(h,d);$('#catalog-list').append(a)}
$('#all-projects').onclick=()=>$('#catalog-dialog').showModal();
let ac=null,master=null,on=false;
function createAmbience(ac,master){
 const buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),data=buffer.getChannelData(0);let v=0;for(let i=0;i<data.length;i++){v=(v+Math.random()*.045-.0225)*.985;data[i]=v*3}
 const noise=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();noise.buffer=buffer;noise.loop=true;filter.type='lowpass';filter.frequency.value=350;gain.gain.value=.12;noise.connect(filter).connect(gain).connect(master);noise.start();
 const timer=setInterval(()=>{const rain=['rain','storm'].includes(environment.weather);gain.gain.setTargetAtTime(rain?.27:.11,ac.currentTime,.7);filter.frequency.setTargetAtTime(rain?1800:350,ac.currentTime,.7)},600);addEventListener('pagehide',e=>{if(!e.persisted)clearInterval(timer)});
}
$('#sound').addEventListener('click',async()=>{try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=0;master.connect(ac.destination);createAmbience(ac,master);const chord=[65.406,98.0,130.81,164.81];for(let i=0;i<chord.length;i++){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=chord[i];g.gain.value=.055/(i+1);o.connect(g).connect(master);o.start();const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=.11+i*.057;lg.gain.value=.015/(i+1);lfo.connect(lg).connect(g.gain);lfo.start()}}await ac.resume();on=!on;master.gain.setTargetAtTime(on?.55:0,ac.currentTime,.25);$('#sound').setAttribute('aria-pressed',String(on));$('#sound').setAttribute('aria-label',on?'Выключить звуки мира':'Включить звуки мира')}catch(e){console.warn('Audio unavailable',e)}});
$('#fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();else $('#fullscreen').title='Полноэкранный режим недоступен в этом браузере'}catch(e){console.warn(e)}});
