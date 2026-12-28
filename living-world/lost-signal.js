import {glyphSection} from './glyph-transition.js?v=4';
import {inspectionVector} from './inspection-motion.js';
const $=s=>document.querySelector(s),key='zurikoff:lost-signal:v1';
const dialog=$('#quest-dialog'),body=$('#quest-body'),intro=$('#quest-intro'),feedback=$('#quest-feedback'),confirm=$('#quest-confirm'),title=$('#quest-title');
const beacons=['#shore-beacon','#observatory-beacon','#depth-beacon'],symbols=['✦','◈','∆'];
let progress=0,previousFocus=null,returnScroll=0,opening=false;
try{progress=Math.max(0,Math.min(3,Number(localStorage.getItem(key))||0))|0}catch{}
const hints=['У берега что-то передаёт сигнал.','Сигнал расшифрован: ✦ → ◈ → ∆. Ищи обсерваторию.','Ключ из обсерватории: ◈ → ∆ → ✦. Ищи затонувшие руины.','Три фрагмента восстановлены. Открыт переход.'];
function update(){
 $('#signal-chapter').hidden=false;$('#portal-reveal').hidden=false;$('#portal-enter').hidden=progress!==3;$('#signal-progress').textContent=progress+'/3';$('#signal-clue').textContent=hints[progress];
 [...$('#signal-fragments').querySelectorAll('b')].forEach((el,i)=>{el.textContent=progress>i?symbols[i]:'◌';el.classList.toggle('found',progress>i)});
 beacons.forEach((s,i)=>{$(s).dataset.found=String(progress>i)});
 window.dispatchEvent(new CustomEvent('world:portal',{detail:{open:progress===3}}));
}
function save(){try{localStorage.setItem(key,String(progress))}catch{}update()}
function complete(i){
 if(progress!==i)return;progress++;save();feedback.textContent='Фрагмент восстановлен. '+hints[progress];confirm.hidden=false;confirm.disabled=false;confirm.textContent='Продолжить исследование';confirm.onclick=()=>dialog.close();
}
function show(i){
 if(dialog.open||opening||!$('#hidden-world').hidden)return;
 previousFocus=document.activeElement;body.replaceChildren();feedback.textContent='';confirm.onclick=null;confirm.hidden=true;confirm.disabled=false;title.textContent=['01 / СИГНАЛ С БЕРЕГА','02 / ОБСЕРВАТОРИЯ','03 / ЗАТОНУВШИЕ РУИНЫ'][i];
 if(progress<i){intro.textContent=hints[progress];feedback.textContent='Сначала восстанови предыдущий фрагмент.'}
 else if(progress>i){intro.textContent='Этот фрагмент уже восстановлен.';feedback.textContent=hints[progress]}
 else [radio,stars,rings][i]();
 dialog.showModal();
}
function radio(){
 intro.textContent='Антенна передаёт повторяющийся импульс. Совмести частоту и фазу своей волны с контуром сигнала.';
 body.innerHTML='<canvas class="quest-wave" width="480" height="150" aria-label="Сравнение двух волн"></canvas><label>Частота <output id="freq-value"></output><input aria-label="Частота" id="quest-frequency" type="range" min="0" max="100" value="24"></label><label>Фаза <output id="phase-value"></output><input aria-label="Фаза" id="quest-phase" type="range" min="0" max="100" value="76"></label>';
 const canvas=body.querySelector('canvas'),ctx=canvas.getContext('2d'),f=$('#quest-frequency'),p=$('#quest-phase');
 function wave(freq,phase,col,dashed){ctx.strokeStyle=col;ctx.lineWidth=dashed?1.5:2;ctx.setLineDash(dashed?[4,4]:[]);ctx.beginPath();for(let x=0;x<480;x++){const y=75+Math.sin(x/480*Math.PI*2*(1+freq/17)+phase/100*Math.PI*2)*49*(.68+.32*Math.sin(x/480*Math.PI));if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.stroke();ctx.setLineDash([])}
 function draw(){ctx.fillStyle='#030e10';ctx.fillRect(0,0,480,150);ctx.strokeStyle='#1f3836';for(let x=0;x<480;x+=24){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,150);ctx.stroke()}for(let y=15;y<150;y+=30){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(480,y);ctx.stroke()}
  wave(67,38,'#8d77e6',true);wave(+f.value,+p.value,'#b8ff86',false);
  $('#freq-value').textContent=f.value;$('#phase-value').textContent=p.value;const d=Math.abs(+f.value-67)+Math.abs(+p.value-38);const match=Math.max(0,100-Math.round(d*1.1));feedback.textContent='Совпадение: '+match+'% · '+(d<9?'Сигнал устойчив.':d<25?'Почти совпало.':'Настрой волну.');confirm.disabled=Math.abs(+f.value-67)>4||Math.abs(+p.value-38)>4;
 }
 f.oninput=p.oninput=draw;confirm.hidden=false;confirm.textContent='Расшифровать сигнал';confirm.onclick=()=>complete(0);draw();
}
function stars(){
 intro.textContent='Обсерватория приняла тот же сигнал. Восстанови созвездие в порядке, который передала антенна: ✦ → ◈ → ∆.';
 const positions=[['✧',18,22],['◈',52,30],['✦',77,18],['∆',74,73],['☉',23,72],['+',45,82],['◇',36,46]];
 const chart=document.createElement('div');chart.className='star-chart';chart.innerHTML='<canvas width="480" height="230" aria-hidden="true"></canvas>';body.append(chart);
 let chosen=[];const ctx=chart.querySelector('canvas').getContext('2d');
 function draw(){ctx.clearRect(0,0,480,230);ctx.strokeStyle='#9eea9b';ctx.lineWidth=1.5;ctx.beginPath();for(let i=0;i<chosen.length;i++){const pos=positions.find(p=>p[0]===chosen[i]);if(i===0)ctx.moveTo(pos[1]*4.8,pos[2]*2.3);else ctx.lineTo(pos[1]*4.8,pos[2]*2.3)}ctx.stroke()}
 positions.forEach(([s,x,y])=>{const b=document.createElement('button');b.textContent=s;b.dataset.star=s;b.style.left=x+'%';b.style.top=y+'%';b.setAttribute('aria-label','Звезда '+s);b.setAttribute('aria-pressed','false');chart.append(b);b.onclick=()=>{if(progress!==1)return;if(s!==symbols[chosen.length]){chosen=[];chart.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed','false'));draw();feedback.textContent='Связь прервана. Сверь порядок с сигналом.';return}chosen.push(s);b.setAttribute('aria-pressed','true');draw();feedback.textContent='Связано '+chosen.length+'/3';if(chosen.length===3)complete(1)}});
}
function rings(){
 const values=['✦','◈','∆','◇','+','☉','✧','○'],wanted=['◈','∆','✦'],offset=[4,5,3],c=document.createElement('canvas');c.width=c.height=300;c.className='ruin-lock';c.setAttribute('aria-label','Три кольца древнего замка');body.append(c);
 intro.textContent='В руинах найден круговой замок. Поверни три кольца так, чтобы сверху, от внешнего к внутреннему, получился ключ обсерватории: ◈ → ∆ → ✦.';
 const actions=document.createElement('div');actions.className='ring-actions';body.append(actions);const ctx=c.getContext('2d');
 const buttons=offset.map((_,i)=>{const b=document.createElement('button');b.dataset.ring=i;actions.append(b);b.onclick=()=>{if(progress!==2)return;offset[i]=(offset[i]+1)%values.length;draw()};return b});
 function draw(){ctx.fillStyle='#061617';ctx.fillRect(0,0,300,300);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='20px monospace';offset.forEach((o,i)=>{const r=126-i*39;ctx.strokeStyle='#42695d';ctx.beginPath();ctx.arc(150,150,r,0,Math.PI*2);ctx.stroke();for(let k=0;k<8;k++){const a=k*Math.PI/4-Math.PI/2,s=values[(k+o)%8];ctx.fillStyle=k===0?(s===wanted[i]?'#d1ffa4':'#c6a9ff'):'#709587';ctx.fillText(s,150+Math.cos(a)*r,150+Math.sin(a)*r)}buttons[i].textContent=['Внешнее','Среднее','Внутреннее'][i]+' ↻ '+values[o];buttons[i].setAttribute('aria-label',buttons[i].textContent)});
 ctx.fillStyle='#a1e8a7';ctx.fillText('⌁',150,150);const ok=offset.filter((o,i)=>values[o]===wanted[i]).length;feedback.textContent='Совмещено '+ok+'/3';confirm.disabled=ok!==3}
 confirm.hidden=false;confirm.textContent='Открыть замок';confirm.onclick=()=>complete(2);draw();
}
const rand=(x,y)=>{const a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a)};
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
function paintArt(c,portal){
 if(c.glyphField)return;
 const W=portal?960:1440,H=portal?440:800; c.width=W;c.height=H;
 const ctx=c.getContext('2d',{alpha:portal}),out=[],cx=W/2,cy=H*.49,radius=H*.43;
 ctx.fillStyle='#020a0c';if(portal){ctx.beginPath();ctx.arc(cx,cy,radius-4,0,Math.PI*2);ctx.fill()}else ctx.fillRect(0,0,W,H);ctx.textAlign='center';ctx.textBaseline='middle';
 function glyph(x,y,ch,col,size=7,alpha=1){ctx.fillStyle='rgb('+col.join(',')+')';ctx.font=size+'px monospace';ctx.globalAlpha=alpha;ctx.fillText(ch,x,y);const v=inspectionVector(x,y,rand(x,y),0);out.push([x,y,ch,col,size,alpha,v[0],v[1]])}
 for(let y=4;y<H;y+=5)for(let x=4;x<W;x+=5){
  const n=rand(x,y),dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
  const border=Math.abs(d-radius),halo=Math.exp(-((border/25)**2));
  if(portal&&d>radius-8){
   if(border<13+12*Math.sin(a*7)**2&&n>.08){const col=mix([119,191,255],[215,255,143],.5+.5*Math.sin(a*2));glyph(x,y,n>.6?'─':n>.25?'∙':'✦',col,10+3*n,.75+.25*n)}
   else if(n<.025+halo*.34)glyph(x,y,n>.75?'✧':'·',mix([26,55,67],[126,221,193],halo),8,.7);
   continue;
  }
  const rel=y/H, skyline=H*.46+H*.09*(Math.sin(x*.012)*.6+Math.sin(x*.024+2)*.35+Math.sin(x*.055)*.14);
  const tower=Math.floor(x/28),tw=rand(tower,1),base=H*.64,top=base-(.04+tw**2*.28)*H;
  const isTower=Math.abs(x%28-14)<(3+rand(tower,2)*9)&&y>top&&y<base;
  if(rel<.64){
   if(isTower&&y>H*.29){glyph(x,y,(Math.floor(y/5)+Math.floor(x/5))%4?'·':'▪',mix([69,87,139],[255,214,145],n>.57?.93:.25),9);continue}
   if(y>skyline){if(n<.48)glyph(x,y,n>.6?'░':'·',mix([41,56,95],[135,102,174],Math.max(0,1-(y-skyline)/(H*.2))),7);continue}
   const neb=Math.exp(-(((y-H*.24-Math.sin(x*.008)*H*.09)/(H*.075))**2));
   if(n<.024+neb*.19)glyph(x,y,n<.009?'✦':'·',mix([62,95,119],[200,166,224],neb*.8+n),n<.009?10:6);
  }else{
   const z=(y-base)/(H-base),line=.5+.5*Math.sin(y*.35+x*.016+Math.sin(x*.06)),shine=Math.exp(-(((x-cx)/(32+z*W*.24))**2));
   if(n<.32+shine*.31)glyph(x,y,n<.16?'─':'·',mix([26,87,99],[221,162,242],shine*(1-z)*line),9,.9);
  }
 }
 // Constellation and crescent: actual individually positioned symbols.
 const points=[[cx-radius*.63,cy-radius*.19],[cx-radius*.40,cy-radius*.43],[cx-radius*.10,cy-radius*.34],[cx+radius*.12,cy-radius*.65],[cx+radius*.36,cy-radius*.74]];
 for(let i=0;i<points.length-1;i++){const [x,y]=points[i],[X,Y]=points[i+1],n=Math.ceil(Math.hypot(X-x,Y-y)/5);for(let j=1;j<n;j++)glyph(x+(X-x)*j/n,y+(Y-y)*j/n,'·',[132,163,221],8,.8)}
 for(const [x,y] of points)glyph(x,y,'✦',[242,234,255],13,1);
 for(let a=.7;a<5.55;a+=.17){const mx=cx+radius*.52,my=cy-radius*.32,r=radius*.11;glyph(mx+Math.cos(a)*r,my+Math.sin(a)*r,'∙',[207,199,244],10,.95)}
 ctx.globalAlpha=1;
 c.glyphField=()=>{const r=c.getBoundingClientRect(),cover=!portal,scale=cover?Math.max(r.width/W,r.height/H):Math.min(r.width/W,r.height/H),sx=portal?r.width/W:scale,sy=portal?r.height/H:scale,ox=cover?(r.width-W*scale)/2:0,oy=cover?(r.height-H*scale)/2:0;return out.map(([x,y,ch,col,size,a,dx,dy])=>[x*sx+ox,y*sy+oy,ch,col,size*Math.min(sx,sy),a,dx*sx,dy*sy])};
}
function scrollInstant(y){const html=document.documentElement,prev=html.style.scrollBehavior;html.style.scrollBehavior='auto';window.scrollTo(0,y);html.style.scrollBehavior=prev}
async function enter(){if(progress!==3||opening||!$('#hidden-world').hidden)return;opening=true;returnScroll=window.scrollY;paintArt($('#hidden-world-art'),false);
 await glyphSection(()=>{$('#hidden-world').hidden=false;document.body.classList.add('in-secret-world');for(const el of $('#portfolio').children)if(el.id!=='hidden-world'&&el.tagName!=='SCRIPT')el.inert=true;$('#portal-exit').focus({preventScroll:true});window.dispatchEvent(new CustomEvent('world:visibility'))});opening=false}
async function leave(reset=false){if(opening||$('#hidden-world').hidden)return;opening=true;await glyphSection(()=>{$('#hidden-world').hidden=true;document.body.classList.remove('in-secret-world');for(const el of $('#portfolio').children)el.inert=false;if(reset){progress=0;save();scrollInstant(0);$('#shore-beacon').focus({preventScroll:true})}else{scrollInstant(returnScroll);$('#portal-enter').focus({preventScroll:true});window.dispatchEvent(new CustomEvent('world:visibility'))}});opening=false}
beacons.forEach((s,i)=>$(s).addEventListener('click',()=>show(i)));
addEventListener('world:signal',()=>show(0));$('#quest-close').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>previousFocus?.focus?.({preventScroll:true}));dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
$('#portal-enter').onclick=enter;$('#portal-exit').onclick=()=>leave();$('#quest-reset').onclick=()=>leave(true);addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#hidden-world').hidden)leave()});update();
