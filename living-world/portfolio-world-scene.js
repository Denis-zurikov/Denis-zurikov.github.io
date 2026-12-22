import {world,lighting,gradeCell,background,tickWorld,createEffects,smooth,clamp} from './world.js?v=2';
export const live=new URLSearchParams(location.search).has('living');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let time=0,sceneFx=null,overlay=null,ctx=null,fitScene=null,last=0,catX=166,catCalled=false,catVisible=false,star=null,heroUntil=-1,heroDir=1,starCaught=false;
let lastReport=-1,lastState='',autoWeather=false,weatherClock=0,lastWeather='clear';
const mod=(n,m)=>((n%m)+m)%m;
const send=(kind,data={})=>parent.postMessage({type:'living:'+kind,...data},location.origin);
export function initWorld(cells,W,H,meta,glyphs,fit){
 if(!live)return;
 fitScene=fit; overlay=document.createElement('canvas');overlay.id='world-effects';overlay.setAttribute('aria-hidden','true');
 Object.assign(overlay.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});
 document.querySelector('main').append(overlay);sceneFx=createEffects(overlay,cells,W,H,meta,glyphs);ctx=overlay.getContext('2d');sceneFx.resize();
 // Original evening remains the initial state, settings are explicitly selected or accelerated.
 world.auto=false;world.portfolio=true;
 addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==parent||!e.data||typeof e.data.type!=='string')return;
  const d=e.data;
  if(d.type==='living:settings'){
   if(Number.isFinite(d.hour))world.targetHour=mod(d.hour,24);
   if(typeof d.auto==='boolean')world.auto=d.auto;
   if(typeof d.autoWeather==='boolean')autoWeather=d.autoWeather;
   if(['clear','rain','snow','fog','storm'].includes(d.weather)&&world.weather!==d.weather){world.previousWeather=world.weather;world.weather=d.weather;world.weatherMix=0;world.windTarget=d.weather==='storm'?1.8:d.weather==='rain'?1.35:1}
   if(d.reset){catCalled=false;starCaught=false;heroUntil=-1;catX=166;world.hour=19.7;world.targetHour=19.7;world.previousWeather=world.weather='clear';world.weatherMix=1}
   if(d.cat){catCalled=true;catX=Math.max(catX,166)}
  }
  if(d.type==='living:tap'&&Number.isFinite(d.x)&&Number.isFinite(d.y)){
   const {x,y}=d;
   if(star&&Math.hypot(x-star.x,y-star.y)<42){starCaught=true;send('event',{event:'star'});return}
   if(catVisible&&Math.hypot(x-catX,y-510)<42){catCalled=true;send('event',{event:'cat'});return}
   if(x>665&&x<790&&y>360&&y<540){heroUntil=time+5.5;heroDir=x<724?-1:1;send('event',{event:'hero'});return}
   if(x>1180&&x<1310&&y>435&&y<522&&lighting().night>.30)send('event',{event:'signal'});
  }
 });
 send('ready');
}
export function tickLive(dt,elapsed){
 if(!live)return false;
 time=elapsed;
 if(!reduced.matches&&mod(time,112)>79&&mod(time,112)<79.08&&heroUntil<time){heroUntil=time+5.5;heroDir=1}
 if(reduced.matches){world.hour=world.targetHour;world.weatherMix=1;return false}
 if(autoWeather){weatherClock+=dt;if(weatherClock>85){weatherClock=0;const modes=['clear','fog','rain','clear','snow','storm'];const i=modes.indexOf(lastWeather);lastWeather=modes[(i+1+ modes.length)%modes.length];world.previousWeather=world.weather;world.weather=lastWeather;world.weatherMix=0}}
 if(world.auto){world.targetHour=mod(world.targetHour+dt*24/480,24);world.auto=false;const changed=tickWorld(dt,false);world.auto=true;return changed}return tickWorld(dt,false);
}
export function liveGrade(c,l){
 if(!live)return [c.r,c.g2,c.b];
 const rgb=gradeCell(c,l);
 const power=Math.max(l.day,l.night,l.morning);
 // Remove the authored sunset disk only when a different celestial body is active.
 // Keep the surrounding skyline and horizon intact.
 if(c.layer===0&&c.r>185&&c.g2>142&&Math.hypot(c.x-902,c.y-394)<46){
  const mask=power*(1-smooth(25,46,Math.hypot(c.x-902,c.y-394)))*smooth(142,195,c.g2);
  const target=l.night>l.day?[32,57,85]:[62,150,185];
  return rgb.map((v,i)=>v+(target[i]-v)*mask*.96)
 }
 return rgb
}
export function liveLight(){return lighting()}
export function liveBg(l){return live?background(l):[2,10,12]}
export function heroPose(){if(!live||heroUntil<time)return [0,0];const age=5.5-(heroUntil-time);return [heroDir*Math.sin(Math.PI*clamp(age/1.3,0,1))*0.85,smooth(1.0,2.1,age)*(1-smooth(4.0,5.5,age))]}
export function drawLive(elapsed){
 if(!live||!sceneFx)return;
 const t=reduced.matches?0:elapsed;
 if(t-last<.05&&t!==0)return;last=t;
 const f=fitScene(overlay.clientWidth,overlay.clientHeight),l=lighting();
 sceneFx.draw(t,f,0);
 const d=overlay.width/Math.max(1,overlay.clientWidth);ctx.setTransform(d,0,0,d,0,0);ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.s,f.s);ctx.textAlign='center';ctx.textBaseline='middle';
 const glyph=(x,y,ch,color,size=8,a=1)=>{ctx.globalAlpha=a;ctx.font=size+'px monospace';ctx.fillStyle=color;ctx.fillText(ch,x,y)};
 // Night streets, individual vehicle headlights and windows. Never alter the base glyph map.
 if(l.night>.02){
  for(let i=0;i<32;i++){const x=190+(i*83%1090),y=445-(i*29%112),a=l.night*(.11+.45*(.5+.5*Math.sin(t*.62+i*2.7)));glyph(x,y,'·','#c2eaa1',8,a)}
  for(let i=0;i<6;i++){const x=mod(t*(11+i*2)+i*263,1400),y=480+(i%2)*5;glyph(x,y,'·',i%2?'#fbba77':'#a0d8c6',8,l.night*.65)}
  const beacon=.25+.75*(.5+.5*Math.sin(t*2.3));glyph(1230,462,'✦','#d0f58a',15,l.night*beacon);
  for(let i=1;i<=3;i++)glyph(1230,462-i*12,'⌁','#b1e6af',13,l.night*(1-i*.25)*beacon);
 }
 // An original tiny cat made only from character strokes; no image asset.
 const cycle=mod(t,94),target=catCalled?670:166+Math.max(0,cycle-18)*10;
 catVisible=(catCalled||cycle>18&&cycle<48);
 if(catVisible){catX+=(Math.min(target,670)-catX)*.045;const a=catCalled?1:smooth(18,21,cycle)*(1-smooth(45,48,cycle));
  const step=Math.sin(t*7)*1.5,tail=Math.sin(t*3)*2;
  const cat=[' /\\_/\\ ','( ·.· )',' /|_|\\  '];
  cat.forEach((row,i)=>Array.from(row).forEach((ch,j)=>{if(ch!==' ')glyph(catX+(j-3.5)*5.5,496+i*7+(catCalled&&Math.abs(catX-670)<8?0:step),ch,i===1?'#e7eac5':'#b6d685',9,a)}));
  glyph(catX+19,511+tail,'~','#c8e3a8',10,a);
 }else catX=166;
 // Rare shootable meteor; clicking the trail is intentionally generous.
 const starCycle=mod(t+7,53);
 star=null;
 if(starCycle<3.6&&!starCaught){
  const u=starCycle/3.6,x=670+u*340,y=22+u*55,a=Math.sin(Math.PI*u)*(.4+.6*l.night);
  star={x,y};for(let i=12;i>=0;i--)glyph(x-i*9,y-i*3,i===0?'✦':'·','#e3ffff',i===0?13:7,a*(1-i/13))
 }else if(starCycle>5)starCaught=false;
 ctx.restore();ctx.globalAlpha=1;
 const stateKey=Math.round(world.hour*60)+':'+world.weather;if(t-lastReport>.35||lastReport<0||reduced.matches&&stateKey!==lastState){lastReport=t;lastState=stateKey;send('state',{hour:world.hour,weather:world.weather,day:l.day,night:l.night,sunX:l.night>l.day?l.moonX:l.day>.02?l.sunX:902,cat:catVisible})}
}
