const $=s=>document.querySelector(s),frame=$('.landscape iframe'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
export const environment={hour:19.7,weather:'clear',day:0,night:0,sunX:902};
let override=false,ready=false,toastTimer,autoTimer,settings={auto:false,autoWeather:false,weather:'clear',hour:19.7};
const names={clear:'ЯСНО',rain:'ДОЖДЬ',snow:'СНЕГ',fog:'ТУМАН',storm:'ГРОЗА'},icons={clear:'☁',rain:'☂',snow:'✳',fog:'≋',storm:'ϟ'};
function send(type,data={}){frame.contentWindow?.postMessage({type:'living:'+type,...data},location.origin)}
function toast(text){const e=$('#world-toast');e.textContent=text;e.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.hidden=true,3200)}
function sync(){if(ready)send('settings',{...settings,weather:settings.autoWeather?environment.weather:settings.weather})}
function setHour(h){override=true;clearTimeout(autoTimer);settings.hour=h;settings.auto=false;$('#auto-time').checked=false;$('#time-range').value=h;sync()}
function setWeather(w){settings.hour=environment.hour;settings.weather=w;settings.autoWeather=false;$('#auto-weather').checked=false;$('#world-weather-mode').value=w;sync()}
function setAuto(v){override=true;clearTimeout(autoTimer);settings.hour=environment.hour;settings.auto=v;$('#auto-time').checked=v;sync()}
function show(d){if(!d.open)d.showModal()}
function explorer(v){$('#world-dialog').close();$('#terminal-dialog').close();$('#portfolio').classList.toggle('explorer',v);$('#explorer-exit').hidden=!v;if(v){scrollTo(0,0);$('#explorer-exit').focus()}else $('#world-settings').focus()}
function reset(){clearTimeout(autoTimer);override=true;settings={auto:false,autoWeather:false,weather:'clear',hour:19.7};$('#auto-time').checked=false;$('#auto-weather').checked=false;$('#world-weather-mode').value='clear';$('#time-range').value=19.7;send('settings',{...settings,reset:true})}
$('#world-settings').onclick=()=>show($('#world-dialog'));
$('#section-status').onclick=()=>show($('#terminal-dialog'));
for(const b of document.querySelectorAll('dialog [data-close]'))b.onclick=()=>b.closest('dialog').close();
$('#time-range').oninput=e=>setHour(+e.target.value);
document.querySelectorAll('[data-hour]').forEach(b=>b.onclick=()=>setHour(+b.dataset.hour));
$('#auto-time').onchange=e=>setAuto(e.target.checked);
$('#auto-weather').onchange=e=>{settings.autoWeather=e.target.checked;settings.weather=environment.weather;settings.hour=environment.hour;sync()};
$('#world-weather-mode').onchange=e=>setWeather(e.target.value);
$('#explore-world').onclick=()=>explorer(true);$('#explorer-exit').onclick=()=>explorer(false);$('#reset-world').onclick=reset;
$('.hero').addEventListener('click',e=>{if(e.target.closest('button,a'))return;const r=frame.getBoundingClientRect(),s=Math.min(r.width/1448,r.height/588),x=(e.clientX-r.left-(r.width-1448*s)/2)/s,y=(e.clientY-r.top-(r.height-588*s)/2)/s;send('tap',{x,y})});
function update(d){Object.assign(environment,d);const h=((d.hour%24)+24)%24,hh=Math.floor(h),mm=Math.floor((h-hh)*60),clock=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');
 $('#world-time').textContent=clock;$('#time-output').textContent=clock;$('#day-label').textContent=h<5||h>=22?'НОЧЬ':h<9?'РАССВЕТ':h<17?'ДЕНЬ':'ВЕЧЕР';$('#day-icon').textContent=h<5||h>=22?'☾':'☼';$('#weather-label').textContent=names[d.weather]||'ЯСНО';$('#weather-icon').textContent=icons[d.weather]||'☁';if(document.activeElement!==$('#time-range'))$('#time-range').value=h;if(settings.autoWeather)$('#world-weather-mode').value=d.weather;
}
addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==frame.contentWindow)return;const d=e.data;if(d?.type==='living:ready'){ready=true;sync();if(!override&&!reduced.matches){clearTimeout(autoTimer);autoTimer=setTimeout(()=>{if(!override){settings.auto=true;settings.hour=environment.hour;sync()}},30000)}}else if(d?.type==='living:state')update(d);else if(d?.type==='living:event'){if(d.event==='cat')toast('ASCII CAT / Друг найден');if(d.event==='star')toast('FALLING STAR / Желание сохранено');if(d.event==='hero')toast('Путешественник заметил тебя');if(d.event==='signal')openSignal()}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#portfolio').classList.contains('explorer')&&!document.querySelector('dialog[open]'))explorer(false);if((e.key==='~'||e.code==='Backquote')&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){e.preventDefault();show($('#terminal-dialog'))}});
const log=$('#terminal-log');function line(s){const div=document.createElement('div');div.textContent=s;log.append(div);log.scrollTop=log.scrollHeight}
$('#terminal-form').onsubmit=e=>{e.preventDefault();const inp=$('#terminal-input'),raw=inp.value.trim().toLowerCase(),[cmd,arg]=raw.split(/\s+/);if(!raw)return;inp.value='';line('> '+raw);
 if(cmd==='help')line('help · whoami · time [dawn/day/dusk/night/auto] · weather [clear/rain/snow/fog/storm] · cat · signal · storm · explore · reset · clear');
 else if(cmd==='whoami')line('Denis Zurikov / Designer & Full-stack Developer');
 else if(cmd==='time'){if(arg==='auto'){setAuto(true);line('Автоматическое время включено.')}else if(Object.hasOwn({dawn:6.2,day:13,dusk:19.7,night:0},arg)){setHour({dawn:6.2,day:13,dusk:19.7,night:0}[arg]);line('Время изменено.')}else line('time dawn / day / dusk / night / auto')}
 else if(cmd==='weather'&&Object.hasOwn(names,arg)){setWeather(arg);line('Погода изменена.')}
 else if(cmd==='cat'){send('settings',{cat:true});$('#terminal-dialog').close();toast('Кто-то откликнулся…')}
 else if(cmd==='signal'){setHour(0);$('#terminal-dialog').close();openSignal()}
 else if(cmd==='storm'){setWeather('storm');$('#terminal-dialog').close();show($('#storm-scene'))}
 else if(cmd==='explore')explorer(true);
 else if(cmd==='reset'){reset();line('Исходный закат восстановлен.')}
 else if(cmd==='clear')log.textContent='';
 else line('Команда не найдена. Введите help.');
};
let sequence=[],progress=0,signalTimer,signalActive=false;
const alphabet=['◈','∆','○','✦'];
function openSignal(){const radio=$('#radio-scene');if(radio){show(radio);return}show($('#signal-dialog'));newSignal()}
function newSignal(){clearTimeout(signalTimer);sequence=Array.from({length:5},()=>alphabet[Math.floor(Math.random()*4)]);progress=0;signalActive=false;$('#signal-code').textContent=sequence.join(' ');$('#signal-result').textContent='Запомни сигнал…';$('#signal-keys').replaceChildren();for(const ch of alphabet){const b=document.createElement('button');b.textContent=ch;b.disabled=true;b.onclick=()=>{if(!signalActive)return;if(ch!==sequence[progress]){signalActive=false;$('#signal-result').textContent='Сигнал потерян. Попробуй снова.';return}progress++;$('#signal-code').textContent='● '.repeat(progress)+'○ '.repeat(sequence.length-progress);if(progress===sequence.length){signalActive=false;$('#signal-result').textContent='СИГНАЛ РАСШИФРОВАН / Привет, путешественник!';toast('ALIEN SIGNAL / Контакт установлен')}};$('#signal-keys').append(b)}
 signalTimer=setTimeout(()=>{if(!$('#signal-dialog').open)return;$('#signal-code').textContent='○ '.repeat(sequence.length);$('#signal-result').textContent='Повтори сигнал';signalActive=true;for(const b of $('#signal-keys').children)b.disabled=false},3200)
}
$('#signal-retry').onclick=newSignal;$('#signal-dialog').addEventListener('close',()=>{clearTimeout(signalTimer);signalActive=false});
export function createAmbience(ac,master){
 const buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),data=buffer.getChannelData(0);let v=0;for(let i=0;i<data.length;i++){v=(v+Math.random()*.045-.0225)*.985;data[i]=v*3}
 const noise=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();noise.buffer=buffer;noise.loop=true;filter.type='lowpass';filter.frequency.value=350;gain.gain.value=.12;noise.connect(filter).connect(gain).connect(master);noise.start();
 const timer=setInterval(()=>{const rain=['rain','storm'].includes(environment.weather);gain.gain.setTargetAtTime(rain?.27:.11,ac.currentTime,.7);filter.frequency.setTargetAtTime(rain?1800:350,ac.currentTime,.7)},600);addEventListener('pagehide',e=>{if(!e.persisted)clearInterval(timer)});
}
