/* Shared environmental simulation and glyph-only effects for both renderers. */
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)};
const mix=(a,b,t)=>a+(b-a)*t;
const mod=(n,m)=>((n%m)+m)%m;
const $=s=>document.querySelector(s);
export const world={hour:19.7,targetHour:19.7,auto:false,weather:'clear',weatherMix:1,previousWeather:'clear',wind:1,windTarget:1,reflections:false,quality:'auto',gradient:0,gusts:false,particles:false,depth:false,adaptive:1,version:0};
export function lighting(hour=world.hour){
 const h=mod(hour,24),day=smooth(6,9,h)*(1-smooth(16,19.7,h)),night=clamp(1-smooth(4.5,6.8,h)+smooth(20,23,h),0,1);
 const morning=smooth(4,6,h)*(1-smooth(8,10,h)),phase=clamp((h-5)/15,0,1),moonPhase=clamp(mod(h-19.7,24)/11,0,1);
 return {day,night,h,dusk:1-Math.max(day,night),morning,
 sunX:world.portfolio?710+phase*155:1448*(.12+.76*phase),
 sunY:world.portfolio?55+7*Math.cos(phase*Math.PI):355-250*Math.sin(phase*Math.PI),
 moonX:world.portfolio?735+moonPhase*125:1448*(.26+.48*moonPhase),
 moonY:world.portfolio?41+5*Math.cos(moonPhase*Math.PI):100+45*Math.cos(moonPhase*Math.PI)};
}
export function gradeCell(c,light){
 let r=c.r,g=c.g2,b=c.b;const {day,night}=light;
 // Remove only the original sun's warm excess when another celestial body is active.
 // Preserve the neighboring sky palette and the dark skyline silhouette.
 const sunMask=(1-smooth(36,52,Math.hypot(c.x-902,c.y-394)))*smooth(155,205,g)*smooth(65,118,b)*smooth(120,220,r);
 const off=Math.max(day,night,light.morning)*sunMask;
 if(c.layer===0&&off>0){g=mix(g,143+14*Math.sin(c.y*.055),off);b=mix(b,67,off)}
 const lum=.25*r+.62*g+.13*b, warm=r>g*1.24&&r>b*1.25, sky=c.layer===0&&c.y<470&&warm&&(!world.portfolio||c.x>155);
 if(sky){r=mix(r,lum*.55,day);g=mix(g,lum*1.43,day);b=mix(b,lum*1.88,day);r=mix(r,r*.28,night);g=mix(g,lum*.57,night);b=mix(b,lum*.92,night)}
 else {r*=1+day*.07-night*.43;g*=1+day*.14-night*.24;b=b*(1+day*.18+night*.1)+lum*night*.13;}

 if(c.layer===1||c.layer===2||c.layer===4){const sunx=light.sunX,diff=Math.exp(-(((c.x-sunx)/750)**2));const factor=1+day*(diff*.20-.10)-night*.10;r*=factor;g*=factor;b*=factor;}
 // Directional shadow on actual ground glyphs, never a painted shape.
 if(c.layer===2&&(day>.001||night>.001)){
  const sx=day>night?light.sunX:light.moonX,sy=day>night?light.sunY:light.moonY;
  const dx=clamp((724-sx)*.31,-180,180),dy=30+sy*.09;
  const t=clamp(((c.x-724)*dx+(c.y-527)*dy)/(dx*dx+dy*dy),0,1);
  const dist=Math.hypot(c.x-724-t*dx,c.y-527-t*dy);
  const shade=(1-smooth(6,25+t*13,dist))*(1-t*.55)*(day*.38+night*.14);
  r*=1-shade;g*=1-shade;b*=1-shade;
 }
 if(c.layer===6){r*=1-day*.9;g*=1-day*.9;b*=1-day*.9}
 if(c.layer===5){r*=1-day*.66;g*=1-day*.66;b*=1-day*.66}
 const weight=type=>(world.weather===type?world.weatherMix:0)+(world.previousWeather===type?1-world.weatherMix:0);
 const mist=weight('fog'),shade=weight('storm')*.30+weight('rain')*.16;
 return [clamp(r*(1-shade)+mist*7,0,255),clamp(g*(1-shade)+mist*11,0,255),clamp(b*(1-shade)+mist*15,0,255)];
}
export function background(light){return [2+Math.round(light.day*5),10+Math.round(light.day*10+light.night*1),12+Math.round(light.day*17+light.night*6)]}
export function worldHeight(h){return h+(world.reflections?125:0)}
export function pixelRatio(){const d=devicePixelRatio||1;return Math.min(d,world.quality==='low'?1:world.quality==='high'?2.5:Math.min(innerWidth<650?1.5:2,2)*world.adaptive)}
export function qualityFactor(){return world.quality==='low'?.45:world.quality==='high'?1:(innerWidth<650?.65:.85)*world.adaptive}
export function gradeKey(){const l=lighting();return [Math.round(l.day*16),Math.round(l.night*16),Math.round(l.morning*10),world.weather,world.previousWeather,Math.round(world.weatherMix*12),Math.round(world.gradient*20),world.quality,Math.round((l.day+l.night)*l.sunX/30),Math.round(l.night*l.moonX/30)].join(':')}
export function tickWorld(dt,paused){
 if(world.auto&&!paused)world.targetHour=mod(world.targetHour+dt*24/240,24);
 const delta=mod(world.targetHour-world.hour+12,24)-12;
 world.hour=mod(world.hour+(Math.abs(delta)<.002?delta:delta*Math.min(1,dt*3.4)),24);
 world.wind+=(world.windTarget-world.wind)*Math.min(1,dt*2);
 world.weatherMix=Math.min(1,world.weatherMix+dt*.85);
 const label=$('#world-clock'); if(label){const h=Math.floor(world.hour),m=Math.floor((world.hour-h)*60);label.textContent=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');}
 if(world.auto&&$('#world-hour'))$('#world-hour').value=world.hour;
 return Math.abs(delta)>.004||Math.abs(world.wind-world.windTarget)>.004||world.weatherMix<1;
}
export function bindWorld(onChange){
 const panel=$('#world-panel'),toggle=$('#world-toggle');
 toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden))};
 $('#world-hour').oninput=e=>{world.targetHour=+e.target.value;world.auto=false;$('#world-auto').checked=false;onChange()};
 for(const b of document.querySelectorAll('[data-hour]'))b.onclick=()=>{world.targetHour=+b.dataset.hour;$('#world-hour').value=world.targetHour;world.auto=false;$('#world-auto').checked=false;onChange()};
 $('#world-auto').onchange=e=>{world.auto=e.target.checked;onChange()};
 $('#world-weather').onchange=e=>{world.previousWeather=world.weather;world.weather=e.target.value;world.weatherMix=0;onChange()};
 $('#world-wind').oninput=e=>{world.windTarget=+e.target.value;$('#wind-value').textContent=Math.round(world.windTarget*100)+'%';onChange()};
 $('#world-gradient').oninput=e=>{world.gradient=+e.target.value;$('#gradient-value').textContent=Math.round(world.gradient*100)+'%';onChange()};
 for(const key of ['gusts','particles','depth'])$('#world-'+key).onchange=e=>{world[key]=e.target.checked;onChange()};
 $('#world-water').onchange=e=>{world.reflections=e.target.checked;onChange(true)};
 $('#world-quality').onchange=e=>{world.quality=e.target.value;onChange(true)};
 $('#world-reset').onclick=()=>{world.targetHour=19.7;world.auto=false;world.windTarget=1;world.gradient=0;world.previousWeather='clear';world.weather='clear';world.weatherMix=1;world.gusts=world.particles=world.depth=false;for(const key of ['gusts','particles','depth'])$('#world-'+key).checked=false;world.reflections=false;world.quality='auto';$('#world-hour').value=19.7;$('#world-auto').checked=false;$('#world-weather').value='clear';$('#world-wind').value=1;$('#wind-value').textContent='100%';$('#world-gradient').value=0;$('#gradient-value').textContent='0%';$('#world-water').checked=false;$('#world-quality').value='auto';onChange(true)};
}
const rand=(i,s=0)=>{const n=Math.sin(i*127.1+s*311.7)*43758.5453;return n-Math.floor(n)};
export function createEffects(canvas,cells,W,H,meta,masks){
 const ctx=canvas.getContext('2d');let w=0,h=0,last=0;
 const reflectCells=cells.filter((c,i)=>c.layer===0&&c.y>220&&c.y<495&&i%2===0&&Math.max(c.r,c.g2,c.b)>65);
 function resize(){w=canvas.clientWidth;h=canvas.clientHeight;const d=pixelRatio();canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));ctx.setTransform(d,0,0,d,0,0)}
 const stamps=new Map(),sw=meta.glyphWidth,sh=meta.glyphHeight,area=sw*sh;
 const glyph=(x,y,ch,color,size,alpha)=>{
  if(alpha<.006)return;
  ch=ch==='⌁'?'╱':ch==='⌒'?'╭':ch;
  const i=Math.max(0,meta.glyphs.indexOf(ch)),key=i+':'+color;
  let stamp=stamps.get(key);
  if(!stamp){stamp=document.createElement('canvas');stamp.width=sw;stamp.height=sh;const sc=stamp.getContext('2d'),img=sc.createImageData(sw,sh);
   for(let j=0;j<area;j++){img.data[j*4]=255;img.data[j*4+1]=255;img.data[j*4+2]=255;img.data[j*4+3]=masks[i*area+j]}
   sc.putImageData(img,0,0);sc.globalCompositeOperation='source-in';sc.fillStyle=color;sc.fillRect(0,0,sw,sh);
   if(stamps.size>650)stamps.clear();stamps.set(key,stamp);
  }
  ctx.globalAlpha=clamp(alpha,0,1);ctx.drawImage(stamp,x-size*.72,y-size*.72,size*1.44,size*1.44);
 };
 function draw(t,f,inspection){
  if(w!==canvas.clientWidth||h!==canvas.clientHeight)resize();
  ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.s,f.s);ctx.textAlign='center';ctx.textBaseline='middle';
  const l=lighting(),qual=qualityFactor(),fade=1-inspection;
  if(fade<.005){ctx.restore();return}
  // New celestial bodies appear only outside the reference's original dusk.
  const dayBody=Math.max(l.day,l.morning),moon=l.night;let reflectedX=902,reflectedInk='#ffb446';
  if(dayBody>.025||moon>.025){
   const night=moon>dayBody,alpha=Math.max(dayBody,moon)*fade;
   const cx=night?l.moonX:l.sunX,cy=night?l.moonY:l.sunY;
   const rad=night?26:34,ink=night?'#b0def5':'#fff0a5';reflectedX=cx;reflectedInk=ink;
   for(let yy=-rad;yy<=rad;yy+=5.3)for(let xx=-rad;xx<=rad;xx+=5.3){
    if(xx*xx+yy*yy>rad*rad)continue;
    if(night&&(xx-10)**2+(yy+4)**2<rad*rad*.82)continue;
    const dist=Math.hypot(xx,yy)/rad,edge=world.portfolio?1-smooth(.70,1.05,dist):.8+.2*(1-dist);
    glyph(cx+xx,cy+yy,'•',night?ink:dist<.62?'#fff5ce':ink,9.5,alpha*edge);
   }
   for(let i=0;i<(world.portfolio?120:42);i++){const a=i*2.39996,r=rad+3+rand(i,9)*29;glyph(cx+Math.cos(a)*r,cy+Math.sin(a)*r,'·',ink,5,alpha*(world.portfolio?.32:.1)*(1-(r-rad)/46))}
  }
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
  if(l.night>.02)for(let i=0;i<Math.floor(85*qual);i++)glyph(250+rand(i,4)*(W-300),25+rand(i,8)*280,i%11===0?'✦':'·','#a4cbd8',i%11===0?8:5,l.night*fade*(.22+.58*(.5+.5*Math.sin(t*.7+i))));
  // Moving glyph particles, not sprite sheets or background textures.
  if(world.particles)for(let i=0;i<Math.floor(13*qual);i++){
   const x=mod(110+rand(i,3)*470+t*(3+world.wind*7)*(1+rand(i,2)),690),y=mod(rand(i,5)*220+t*(3+rand(i,6)*4),460);
   glyph(x+Math.sin(t*.8+i)*13,y,'⌁','#b7ed65',6+rand(i,12)*4,fade*.55*(1-l.night*.5));
  }
  if(world.particles)for(let i=0;i<Math.floor(18*qual);i++){const x=mod(rand(i,34)*W+Math.sin(t*.3+i)*20,W),y=490+rand(i,54)*65+Math.cos(t*.56+i)*9;glyph(x,y,'·','#c2ee74',7,fade*(.22+.48*(.5+.5*Math.sin(t*1.5+i))))}
  if(world.particles&&l.night>.35){const cycle=mod(t,26);if(cycle<1.6){const x=820+cycle*230,y=55+cycle*90;for(let i=0;i<9;i++)glyph(x-i*9,y-i*3,'·','#e3ffff',7,l.night*fade*(1-i/9)*(1-cycle/1.6))}}
  function weather(type,a){
   if(a<.01||type==='clear')return;
   if(type==='rain'||type==='storm'){
    for(let i=0;i<Math.floor((type==='storm'?430:265)*qual);i++){
     const v=90+rand(i,2)*150,x=mod(rand(i,8)*W+t*(world.wind*35+15),W),y=mod(rand(i,9)*H+t*v,H);
     glyph(x,y,'╱',i%4?'#6daac9':'#b0edff',7+rand(i,5)*9,a*(.18+rand(i,6)*.33));
     if(y>H-25&&i%7===0)glyph(x,H-8,'⌒','#91c9d2',6,a*.38);
    }
    if(type==='storm'){const q=mod(t,13);if(q<.7){const alpha=Math.sin(Math.PI*q/.7)*a*.6;for(let i=0;i<21;i++)glyph(1170+Math.sin(i*1.4)*12-i*5,10+i*13,'╲','#d6e8ff',15,alpha);}}
   }else if(type==='snow'){
    for(let i=0;i<Math.floor(220*qual);i++){const x=mod(rand(i,2)*W+t*(world.wind*10+4)+Math.sin(t*.5+i)*22,W),y=mod(rand(i,5)*H+t*(12+rand(i,7)*26),H);glyph(x,y,i%8===0?'✦':'•','#d8eaff',5+rand(i,4)*7,a*(.36+rand(i,6)*.55))}
   }else if(type==='fog'){
    for(let y=235;y<H;y+=10)for(let x=0;x<W;x+=13){const cloud=.5+.5*Math.sin(x*.006+y*.027+t*.15);const band=Math.exp(-(((y-450+Math.sin(x*.005+t*.1)*50)/96)**2));if(cloud>.20)glyph(x,y,'░','#9abcc1',11,a*band*cloud*.16)}
   }
  }
  weather(world.previousWeather,(1-world.weatherMix)*fade);weather(world.weather,world.weatherMix*fade);
  ctx.restore();
  if(world.reflections){
   const n=worldHeight(H);ctx.save();ctx.beginPath();ctx.rect(0,H,W,n-H);ctx.clip();
   for(const c of reflectCells){const depth=(495-c.y)/275;const y=H+depth*112, x=c.x+Math.sin(depth*34+t*.7+c.x*.012)*(2+depth*7);const [r,g,b]=gradeCell(c,l).map(n=>Math.round(n/24)*24);glyph(x,y,depth>.72?'·':'─','rgb('+Math.round(r*.68)+','+Math.round(g*.82)+','+Math.round(Math.min(255,b*.92+18))+')',7+depth*5,fade*(1-depth)*(.58+.23*Math.sin(t*1.5+c.x*.027+y*.19)))}
   // Reflected celestial light is a separate, horizontally broken glyph trail.
   for(let y=H+8;y<n-5;y+=5.5){const depth=(y-H)/125,spread=16+depth*68,wave=Math.sin(y*.19-t*1.35)*spread*.35;
    for(let x=-spread;x<spread;x+=7){const a=Math.exp(-(((x/spread)*1.8)**2))*(1-depth*.76)*(.55+.35*Math.sin(x*.15+y*.3+t*.9));
     glyph(reflectedX+x+wave,y,'─',reflectedInk,8+depth*4,fade*a*(.55+(.45*l.dusk)))}
   }
   // Fine moving water ripple lattice, with bright reflection of the active celestial light.
   for(let y=H+5;y<n;y+=6)for(let x=0;x<W;x+=9){const k=.5+.5*Math.sin(x*.035+y*.15-t*.8);if(k>.68)glyph(x+Math.sin(y*.2+t)*3,y,'─','#367c83',6,fade*k*(1-(y-H)/135)*.23)}
   ctx.restore();
  }
  ctx.globalAlpha=1;ctx.restore();
 }
 return {resize,draw};
}
