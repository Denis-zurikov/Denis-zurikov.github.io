import {environment,createAmbience} from './portfolio-world-ui.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const pat={D:['11110','10001','10001','10001','10001','10001','11110'],E:['11111','10000','10000','11110','10000','10000','11111'],N:['10001','11001','11001','10101','10011','10011','10001'],I:['11111','00100','00100','00100','00100','00100','11111'],S:['01111','10000','10000','01110','00001','00001','11110'],Z:['11111','00001','00010','00100','01000','10000','11111'],U:['10001','10001','10001','10001','10001','10001','01110'],R:['11110','10001','10001','11110','10100','10010','10001'],K:['10001','10010','10100','11000','10100','10010','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','01010','01010','00100']};
const marks='88%#90&';
function asciiWord(w){return Array.from({length:7},(_,y)=>[...w].map((c,k)=>[...pat[c][y]].map((v,x)=>v==='1'?marks[(x*3+y*5+k*7)%marks.length]+marks[(x*7+y*2+k*3+1)%marks.length]:'  ').join('')).join('  '));}
function matrixTitle(element,words){
 const rows=words.map(asciiWord),width=Math.max(...rows.map(r=>r[0].length));
 const original=rows.map(r=>r.map(line=>' '.repeat(Math.round((width-line.length)/2))+line).join('\n')).join('\n\n');
 const chars=Array.from(original),slots=chars.map((v,i)=>v===' '||v==='\n'?-1:i).filter(i=>i>=0);
 element.textContent=original;
 // A stable stencil: only occupied positions mutate, never the spacing, baseline or letter outline.
 const tick=()=>{if(document.hidden||reduced.matches)return;const amount=Math.max(1,Math.round(slots.length*.055));for(let k=0;k<amount;k++){const i=slots[(Math.random()*slots.length)|0];chars[i]=marks[(Math.random()*marks.length)|0]}element.textContent=chars.join('')};
 const timer=setInterval(tick,105);window.addEventListener('pagehide',e=>{if(!e.persisted)clearInterval(timer)},{once:true});
}
matrixTitle($('#ascii-title'),['DENIS','ZURIKOV']);

const reducedMotion=()=>reduced.matches;
let pending=0;
function showTab(next,animate=true){
 const dest=({projects:'home',catalog:'work',about:'about',contact:'contact'})[next];
 if(!dest)return;clearTimeout(pending);
 const wrap=$('#compile');wrap.classList.remove('on');
 const apply=()=>{const el=document.getElementById(dest);if(!el)return;el.scrollIntoView({block:'start',behavior:reducedMotion()?'auto':'smooth'});$$('.main-nav [data-tab]').forEach(b=>{const on=b.dataset.tab===(next==='catalog'?'projects':next);b.classList.toggle('active',on);b.toggleAttribute('aria-current',on)})};
 if(!animate||reducedMotion()||window.scrollY>100){apply();return}
 void wrap.offsetWidth;wrap.classList.add('on');paintCompile();
 pending=setTimeout(()=>{apply();pending=setTimeout(()=>wrap.classList.remove('on'),430)},300);
}
$$('[data-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.tab)));
$$('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{
 const category=btn.dataset.filter;$$('[data-filter]').forEach(b=>{const on=b===btn;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});
 $$('.case-card').forEach(card=>card.hidden=category!=='all'&&card.dataset.category!==category);
 drawAll(reduced.matches?0:performance.now()/1000);
}));
const legacyMusic=$('#legacy-music'),vibe=$('#vibe-audio');
legacyMusic?.addEventListener('click',async()=>{try{if(vibe.paused)await vibe.play();else vibe.pause()}catch(e){legacyMusic.textContent='Не удалось включить';}});
for(const event of ['play','pause'])vibe?.addEventListener(event,()=>{legacyMusic.setAttribute('aria-pressed',String(!vibe.paused));legacyMusic.textContent=vibe.paused?'▶ Воспроизвести':'Ⅱ Пауза'});
let ac=null,master=null,on=false;
$('#sound').addEventListener('click',async()=>{try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=0;master.connect(ac.destination);createAmbience(ac,master);const chord=[65.406,98.0,130.81,164.81];for(let i=0;i<chord.length;i++){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=chord[i];g.gain.value=.055/(i+1);o.connect(g).connect(master);o.start();const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=.11+i*.057;lg.gain.value=.015/(i+1);lfo.connect(lg).connect(g.gain);lfo.start()}}await ac.resume();on=!on;master.gain.setTargetAtTime(on?.55:0,ac.currentTime,.25);$('#sound').setAttribute('aria-pressed',String(on));$('#sound').setAttribute('aria-label',on?'Выключить звуки мира':'Включить звуки мира')}catch(e){console.warn('Audio unavailable',e)}});
$('#fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();else $('#fullscreen').title='Полноэкранный режим недоступен в этом браузере'}catch(e){console.warn(e)}});
const fract=x=>x-Math.floor(x),rnd=(x,y)=>fract(Math.sin(x*127.1+y*311.7)*43758.5453),clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const canvases=$$('canvas[data-art]');
function context(c,w,h){const d=Math.min(devicePixelRatio||1,2),cw=c.clientWidth,ch=c.clientHeight;if(!cw||!ch)return null;const bw=Math.round(cw*d),bh=Math.round(ch*d);if(c.width!==bw||c.height!==bh){c.width=bw;c.height=bh}const x=c.getContext('2d');x.setTransform(bw/w,0,0,bh/h,0,0);x.clearRect(0,0,w,h);x.textAlign='center';x.textBaseline='middle';return x}
let atlasInfo=null,atlasMask=null;const stamps=new Map();
async function loadGlyphs(){try{const [m,r]=await Promise.all([fetch('./scene.json?v=44').then(r=>r.json()),fetch('./glyphs.bin').then(r=>r.arrayBuffer())]);atlasInfo=m;atlasMask=new Uint8Array(r);drawAll(reduced.matches?0:performance.now()/1000)}catch(e){console.warn(e)}}
loadGlyphs();
function glyph(ctx,x,y,ch,c,a,size=6){if(a<=.01)return;ctx.globalAlpha=clamp(a);if(atlasInfo&&atlasMask){
 const i=atlasInfo.glyphs.indexOf(ch),g=i<0?atlasInfo.glyphs.indexOf('·'):i,key=g+':'+c;
 let stamp=stamps.get(key);
 if(!stamp){const w=atlasInfo.glyphWidth,h=atlasInfo.glyphHeight,area=w*h;stamp=document.createElement('canvas');stamp.width=w;stamp.height=h;const sc=stamp.getContext('2d'),im=sc.createImageData(w,h);for(let n=0;n<area;n++){im.data[n*4]=im.data[n*4+1]=im.data[n*4+2]=255;im.data[n*4+3]=atlasMask[g*area+n]}sc.putImageData(im,0,0);sc.globalCompositeOperation='source-in';sc.fillStyle=c;sc.fillRect(0,0,w,h);if(stamps.size>520)stamps.clear();stamps.set(key,stamp)}
 ctx.drawImage(stamp,x-size*.64,y-size*.64,size*1.28,size*1.28);
 }else{ctx.fillStyle=c;ctx.font=size+'px monospace';ctx.fillText(ch,x,y)}
}

// The card illustrations use stable glyph grids: motion is in light, weather and data,
// rather than randomizing the whole image. Each scene keeps its original silhouette.
const smooth=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const mountain=x=>[ {c:100,w:75,h:68},{c:185,w:70,h:56},{c:34,w:60,h:31} ].reduce((m,p)=>Math.max(m,p.h*Math.max(0,1-Math.abs(x-p.c)/p.w)),0);
function art(c,t){const bounds=c.getBoundingClientRect();if(bounds.bottom<-100||bounds.top>innerHeight+100||!bounds.width)return;const ctx=context(c,300,116);if(!ctx)return;let mode=c.dataset.art;
 for(let y=5;y<114;y+=5)for(let x=3;x<299;x+=5){
 const u=rnd(x,y),v=rnd(y,x),fade=Math.sin(Math.PI*x/300)**.42*Math.sin(Math.PI*y/119)**.33;
 let a=.19+u*.15,col='#2c8e82',ch='·',fs=8;
 if(mode==='mountains'){
  const ridge=103-mountain(x)+Math.sin(x*.19)*3,dist=y-ridge;
  if(dist>=-2&&dist<70){a=(.35+.40*u)*Math.exp(-dist/46);col=u>.8?'#d8f6c0':'#63bd96';ch=u>.7?'∙':'·';fs=8.5;
   if(dist<8){a=.8+.2*u;col='#e4f2d0';ch=u>.68?'╱':'•';fs=7.5}
   const strata=dist>12&&Math.abs(Math.sin(dist*.21+x*.012))>.95;
   if(strata){a=.54;col='#a0da83';ch='·'}
  }if(Math.abs(dist)<3){a=1;col='#f0f3db';ch='•'}
  // A slow rolling band of illumination follows the mountain slopes.
  const wave=.5+.5*Math.sin(x*.027-dist*.035-t*.95);
  if(dist>=-2&&dist<70){a*=.62+.38*wave; if(dist<8)a=Math.min(1,a+.18*wave)}
  // Thin, wind-driven cloud glyphs cross the valleys and peaks.
  const cloudX=fract((x-t*12)/335)*335;
  const cloudY=23+5*Math.sin(cloudX*.035)+4*Math.cos(cloudX*.061);
  const cloudShape=Math.exp(-(((cloudX-145)/48)**2))*Math.exp(-(((y-cloudY)/5.5)**2))
    +.66*Math.exp(-(((cloudX-278)/34)**2))*Math.exp(-(((y-cloudY-9)/4)**2));
  if(dist<-4&&cloudShape>.08){a=Math.max(a,.84*cloudShape);col='#a0dac2';ch=v>.5?'─':'·';fs=8.5}
  // A second moving mist ribbon along the foothills stays inside the landscape.
  const mist=.5+.5*Math.sin(x*.05-t*1.1+Math.sin(y*.08)*2);
  if(dist>23&&dist<54&&mist>.68){const soft=Math.sin((dist-23)/31*Math.PI);a=Math.max(a,.25+.36*mist*soft);col='#78c5a5'}
 }
 if(mode==='vortex'){
  const dx=(x-150)/1.9,dy=y-58,r=Math.hypot(dx,dy),theta=Math.atan2(dy,dx);
  const ridge=37+5*Math.sin(theta*4+r*.16-t*.45);
  const ring=Math.exp(-(((r-ridge)/15)**2));
  const spiral=.5+.5*Math.sin(r*.38+theta*5-t*.65);
  a=(r>16?ring*(.46+spiral*.54):0)+.07;col=spiral>.66?'#e1f4d6':'#62c6ab';ch=spiral>.78?'╱':spiral>.48?'·':'∙';fs=10;
 }
 if(mode==='code'){
  const row=Math.floor(y/5),speed=8+(row%5)*3,dir=row%4===0?-1:1;
  const lane=x-t*speed*dir;
  const n=Math.sin(lane*.063+row*2.7)+Math.cos(lane*.035-row*.9);
  const ink=smooth(-.62,.12,n),pulse=.5+.5*Math.sin(lane*.11+row*1.9);
  a=.095+ink*(.26+.54*pulse);col=u>.78?'#e0f6b8':'#95cd74';ch=['─','-','·','·'][Math.floor(v*4)];fs=9;
  // Illuminated data packets travel along selected code lines with soft tails.
  const head=fract((x-dir*t*(speed+19)+row*37)/340)*340;
  const trail=dir>0?340-head:head;
  const packet=Math.exp(-((trail/27)**2));
  if(row%4===1||row%5===3){a=Math.min(1,a+packet*.66);if(packet>.4){col='#e0f6b8';ch='─'}}
  if(row%6===1&&x<55){a=Math.max(a,.5+.28*Math.sin(t*.8+row));col='#b4ef86';ch='─'}
 }
 if(mode==='city'){
  const buildings=[[28,23,48],[58,29,60],[98,22,44],[124,27,83],[153,32,93],[189,21,50],[218,18,65],[245,28,40],[277,14,30]];
  for(const [bx,bw,bh] of buildings){if(x>=bx&&x<=bx+bw&&y>=108-bh){
   const border=Math.abs(x-bx)<5||Math.abs(x-bx-bw)<5||Math.abs(y-(108-bh))<5;
   a=border?.98:.32+u*.45;col=border?'#edf6d9':'#8cbd9b';ch=border?'•':(v>.65?'░':'·');fs=8;
   if(!border){
    // Individual windows breathe at different rates; light moves up each tower.
    const windowPhase=rnd(bx,Math.floor(y/10))*6.283+rnd(Math.floor(x/10),bx)*2;
    const occupancy=smooth(-.45,.65,Math.sin(t*.72+windowPhase));
    const lift=smooth(.2,.94,.5+.5*Math.cos(y*.14+t*1.8+bx*.085));
    a=.17+.65*occupancy+.15*lift;col=occupancy>.75?'#d9efbf':'#8cbd9b';
    if(occupancy>.75)ch=v>.4?'•':'░';
   }else{
    const signal=Math.exp(-(((y-(108-bh)-(1-fract(t*.27+bx*.019))*bh)/8)**2));
    a=.68+.32*signal;
   }
   break}}
 }
 if(['phone','cube','chart','network','terminal','orbit','observatory','moonlake'].includes(mode)){
  const dx=x-150,dy=y-58,dist=Math.hypot(dx,dy),wave=.5+.5*Math.sin(t*.85+x*.035+y*.08);
  a=.06+.10*u;col='#398a79';
  if(mode==='phone'){
   const outer=Math.max(Math.abs(dx)/43,Math.abs(dy)/51),inner=Math.max(Math.abs(dx)/34,Math.abs(dy)/42);
   if(Math.abs(outer-1)<.10){a=.8;col='#cdefbc';ch='•'}
   else if(inner<1){const scan=Math.exp(-(((y-(12+(t*12)%92))/10)**2));a=.22+.47*wave+.3*scan;ch=v>.5?'─':'·';col='#7bd999';if(y<24&&Math.abs(dx)<15){a=.9;ch='─'}}
  }else if(mode==='cube'){
   const line=(ax,ay,bx,by)=>{const vx=bx-ax,vy=by-ay,k=clamp(((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy));return Math.hypot(x-ax-k*vx,y-ay-k*vy)};
   const q=[[150,13],[219,40],[219,79],[150,108],[81,79],[81,40],[150,66]],edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[1,6],[5,6],[6,3],[0,6]];
   const m=Math.min(...edges.map(([i,j])=>line(...q[i],...q[j])));
   if(m<5){a=.65+.35*wave;col='#b4f2aa';ch=u>.6?'╱':'•'}else if(Math.abs(dx)/71+Math.abs(dy)/51<1){a=.10+.22*wave;col='#65ab83'}
  }else if(mode==='chart'){
   const column=Math.floor((x-30)/26),height=20+column*4+10*Math.sin(column*1.9+t*.5);
   if(column>=0&&column<10&&((x-30)%26)<17&&y>104-height&&y<105){a=.45+.45*wave;col=y<104-height+6?'#ebf3cf':'#89d28a';ch='░'}
   const ridge=81-0.18*x+10*Math.sin(x*.045+t*.25);
   if(Math.abs(y-ridge)<3&&x>30&&x<278){a=.97;col='#d3f6b6';ch='•'}
  }else if(mode==='network'){
   const nodes=[[52,32],[85,89],[130,18],[150,60],[210,25],[250,77],[204,100]];
   const metric=Math.min(...nodes.map(([nx,ny])=>Math.hypot(x-nx,y-ny)));
   if(metric<11){a=.5+.5*wave;col='#d6f5c5';ch='•'}
   else for(const [nx,ny] of nodes){const vx=nx-150,vy=ny-60,k=clamp(((x-150)*vx+(y-60)*vy)/(vx*vx+vy*vy||1));if(Math.hypot(x-150-k*vx,y-60-k*vy)<2.8){a=.22+.66*(.5+.5*Math.sin(k*14-t*2));col='#6ecc9b';ch='·';break}}
  }else if(mode==='terminal'){
   const row=Math.floor(y/5),inside=x>56&&x<254&&y>17&&y<104,border=inside&&(x<62||x>248||y<23||y>98);
   if(border){a=.77;col='#b2dab0';ch='•'}else if(inside&&y>30&&y<94){const pass=.5+.5*Math.sin(x*.16-row*2+t*.8);a=.12+.74*pass;ch=['0','1','─','·'][Math.floor(v*4)];col='#a0e48a'}
  }else if(mode==='orbit'){
   const r=Math.hypot(dx/1.5,dy),angle=Math.atan2(dy,dx/1.5),ring=Math.exp(-(((r-37-4*Math.sin(angle*3+t*.3))/3.5)**2));
   a=Math.max(a,ring*(.35+.65*wave));col='#c1e6af';ch='·';
   const ex=150+Math.cos(t*.56)*55,ey=58+Math.sin(t*.56)*37;
   if(Math.hypot(x-ex,y-ey)<8){a=.95;col='#f3ffd0';ch='✦'}
  }else if(mode==='observatory'||mode==='moonlake'){
   const h=78+8*Math.sin(x*.035)+4*Math.cos(x*.072),moonX=mode==='moonlake'?188:72,moonY=23,r=Math.hypot(x-moonX,y-moonY);
   if(y<h&&u>.93){a=.48+.35*wave;col='#b5e0d4';ch='·'}
   if(r<17){a=(1-smooth(13,17,r))*.98;col='#ffb970';ch='•'}
   if(mode==='observatory'){
    const domeY=64-Math.sqrt(Math.max(0,1-(dx/55)**2))*43;
    if(Math.abs(dx)<55&&y>domeY&&y<89){a=.22+.3*wave;col='#9eb68f';ch='░';if(Math.abs(y-domeY)<5||Math.abs(dx)<3){a=.95;col='#e8f4bc';ch='╱'}}
   }
   if(y>=h){a=Math.max(a,.16+.55*wave);col=mode==='moonlake'?'#327f75':'#7fbc66';ch=mode==='moonlake'?'─':u>.45?'╱':'·'}
   if(mode==='moonlake'&&y>h){const refl=Math.exp(-(((x-moonX-Math.sin(y*.22-t)*8)/(6+(y-h)*.8))**2));a=Math.max(a,refl*.91*wave);if(refl>.22)col='#e3ad6f'}
  }
 }
 if(['layers','head','cart','slanted'].includes(mode)){
  const line=(ax,ay,bx,by)=>{const vx=bx-ax,vy=by-ay,k=clamp(((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy||1));return Math.hypot(x-ax-k*vx,y-ay-k*vy)};
  const edges=[];let d=999,fill=0;
  if(mode==='layers'){for(let j=0;j<3;j++){const cy=28+j*27,q=[[150,cy-17],[235,cy],[150,cy+18],[65,cy]];for(let k=0;k<4;k++)edges.push([...q[k],...q[(k+1)%4]]);if(Math.abs(x-150)/85+Math.abs(y-cy)/18<1)fill=.25}}
  if(mode==='head'){const q=[[112,100],[113,79],[94,58],[91,35],[114,13],[156,9],[185,27],[185,42],[201,55],[188,62],[192,72],[180,80],[162,83],[162,100],[112,100]];for(let k=0;k<q.length-1;k++)edges.push([...q[k],...q[k+1]]);d=Math.min(Math.abs(Math.hypot(x-139,y-48)-21),Math.abs(Math.hypot(x-139,y-48)-12));if(x>95&&x<181&&y>20&&y<80)fill=.18}
  if(mode==='cart'){const q=[[62,15],[87,15],[111,78],[210,78],[230,29],[95,29]];for(let k=0;k<q.length-1;k++)edges.push([...q[k],...q[k+1]]);for(let z=117;z<211;z+=20)edges.push([z,31,z+3,77]);edges.push([101,52,220,52]);d=Math.min(Math.abs(Math.hypot(x-123,y-94)-8),Math.abs(Math.hypot(x-199,y-94)-8))}
  if(mode==='slanted'){const q=[[66,76],[168,15],[238,35],[136,100],[66,76],[66,84],[136,108],[238,43],[238,35]];for(let k=0;k<q.length-1;k++)edges.push([...q[k],...q[k+1]]);if(y>40&&y<81&&x>97&&x<210)fill=.12}
  d=Math.min(d,...edges.map(q=>line(...q)));const wave=.5+.5*Math.sin(t*.9+x*.04+y*.1);a=d<4?.75+.25*wave:fill*wave+.07;ch=d<4?'•':u>.7?'░':'·';col=d<4?'#d7f6a9':'#69bb95';fs=8;
 }
 glyph(ctx,x,y,ch,col,a*fade,fs*1.07)
 }ctx.globalAlpha=1;
}
const blendInk=(base,dayInk,nightInk,day,night)=>{const a=Math.round(day*12)/12,b=Math.round(night*12)/12;const rgb=base.map((v,i)=>Math.round(v+(dayInk[i]-v)*a+(nightInk[i]-v)*b));return 'rgb('+rgb.join(',')+')'};
const water=$('#water');let reflection=[];
async function getReflection(){try{const [m,r]=await Promise.all([fetch('./scene.json?v=44').then(r=>r.json()),fetch('./cells.bin?v=44').then(r=>r.arrayBuffer())]);const v=new DataView(r);for(let j=0;j<r.byteLength;j+=m.stride){const x=v.getUint16(j,true)/8,y=v.getUint16(j+2,true)/8,layer=v.getUint8(j+8),r1=v.getUint8(j+5),g=v.getUint8(j+6),b=v.getUint8(j+7);if(layer===0&&y>250&&y<490&&Math.max(r1,g,b)>112&&j%24===0){reflection.push([x,y,r1,g,b])}}}catch(e){console.warn(e)}}
getReflection();
function drawWater(t){const bounds=water.getBoundingClientRect();if(bounds.bottom<-100||bounds.top>innerHeight+100||!bounds.width)return;const ctx=context(water,1448,160);if(!ctx)return;const {day,night,sunX}=environment;
 const warmReflect=blendInk([224,154,86],[135,201,212],[130,170,206],day,night),brightReflect=blendInk([255,210,125],[226,245,206],[216,241,255],day,night),dimReflect=blendInk([226,141,67],[162,198,199],[131,177,201],day,night);
 for(let y=7;y<158;y+=5)for(let x=5;x<1448;x+=8){const k=rnd(x,y),f=1-y/165, ripple=.5+.5*Math.sin(x*.045+y*.26-t*.75);glyph(ctx,x+Math.sin(y*.28+t*.6)*4,y,k>.45?'─':'·','#317b76',(.07+.22*ripple)*f,9)}
 for(const [x,y,r,g,b] of reflection){const depth=(490-y)/240,yy=8+depth*141,xx=x+Math.sin(yy*.34-t*.8+x*.016)*(3+depth*6),warm=r>g*1.1;const a=(1-depth)*(.29+.45*(.5+.5*Math.sin(xx*.027+yy*.43+t*.9)));glyph(ctx,xx,yy,'─',warm?warmReflect:'#8fc9a4',a*(1-night*.3),10)}
 for(let y=9;y<150;y+=5){const d=y/150,spread=18+d*75;for(let x=-spread;x<spread;x+=7){const a=Math.exp(-(((x/spread)*1.8)**2))*(1-d*.68)*(.66+.34*Math.sin(y*.42+x*.17+t*.9));glyph(ctx,sunX+x+Math.sin(y*.18-t*.9)*spread*.3,y,'─',a>.42?brightReflect:dimReflect,a*1.35,16)}}
 // Foreground tufts at the sides, constructed from slender, coherent slash glyphs.
 for(let i=0;i<115;i++){const side=i%2===0;const x=side?rnd(i,6)*190:1448-rnd(i,6)*190,y=105+rnd(i,7)*55;glyph(ctx,x+Math.sin(t*.8+x*.03)*1.8,y,'╱','#80be51',.4+rnd(i,9)*.45,11)}
 ctx.globalAlpha=1;
}
function paintCompile(t=performance.now()/1000){const c=$('#compile-canvas'),ctx=context(c,1200,200);if(!ctx)return;const phase=Math.floor(t*14);for(let y=8;y<200;y+=11)for(let x=10;x<1200;x+=10){const v=rnd(x,y),pulse=.5+.5*Math.sin(x*.014-y*.033-t*12),symbol=rnd(x+phase,y);if(v>.24)glyph(ctx,x,y,['0','1','░','·','▓'][Math.floor(symbol*5)],pulse>.75?'#d9f9b9':'#a5f585',v*(.18+.65*pulse),9)}}
function drawAll(t){for(const c of canvases)art(c,t);drawWater(t)}
// Keep card motion smooth without increasing the cost of the large water canvas.
let last=0,lastWater=0,still=false;
function frame(now){
 if(!document.hidden){
  if(reduced.matches){if(!still){drawAll(0);still=true}}
  else {still=false;const t=now/1000;if(now-last>=50){last=now;for(const c of canvases)art(c,t);if($('#compile').classList.contains('on'))paintCompile(t)}if(now-lastWater>=100){lastWater=now;drawWater(t)}}
 }
 requestAnimationFrame(frame)
}requestAnimationFrame(frame);window.addEventListener('scroll',()=>{if(reduced.matches)drawAll(0)},{passive:true});window.addEventListener('resize',()=>drawAll(reduced.matches?0:performance.now()/1000),{passive:true});
