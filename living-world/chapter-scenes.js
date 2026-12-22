// Living World: reusable symbol layers; no photographic background or raster scene.
const W=960,H=510, reduce=matchMedia('(prefers-reduced-motion: reduce)');
const hash=(x,y)=>{let n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const colors=['#062b24','#124c3b','#27775a','#609849','#a8d768','#d9e8af','#f5b761','#e77c4a','#5cb6b2'];
let data;
const ax=x=>x*W/1448-122*Math.exp(-(((x-724)/330)**2));
function stamp(c,x,y,ch,ink,a=1,s=8){c.globalAlpha=clamp(a);c.fillStyle=ink;c.font='bold '+s+'px monospace';c.fillText(ch,x,y)}
function line(c,x,y,xx,yy,col,step=5,ch='·',a=1){let n=Math.max(1,Math.hypot(xx-x,yy-y)/step);for(let i=0;i<=n;i++)stamp(c,x+(xx-x)*i/n,y+(yy-y)*i/n,ch,col,a,8)}
function setup(c){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.textAlign='center';c.textBaseline='middle'}
const records=[];
async function load(){if(data)return data;const [m,b]=await Promise.all([fetch('/living-world/scene.json').then(r=>r.json()),fetch('/living-world/cells.bin').then(r=>r.arrayBuffer())]);const v=new DataView(b);data=[];for(let i=0;i<b.byteLength;i+=m.stride){let x=v.getUint16(i,true)/8,y=v.getUint16(i+2,true)/8,l=v.getUint8(i+8);data.push([x,y,m.glyphs[v.getUint8(i+4)]||'·','rgb('+[v.getUint8(i+5),v.getUint8(i+6),v.getUint8(i+7)].join(',')+')',l,v.getUint8(i+10)/100])}return data}
function hill(c,cx,cy,rx,ry){for(let y=cy-ry;y<cy+ry;y+=4)for(let x=cx-rx;x<cx+rx;x+=4){let dx=(x-cx)/rx,top=cy-ry*Math.sqrt(Math.max(0,1-dx*dx))+6*Math.sin(x*.09)+9*Math.sin(x*.034);if(y<top||Math.abs(dx)>1||hash(x,y)<.13)continue;let depth=(y-top)/ry,edge=depth<.13,light=clamp(.86-depth*.42+(cx-x)/rx*.22);stamp(c,x,y,edge?'·':hash(x,y)>.82?'░':'·',colors[edge?4:2],edge?.95:light*.85,8.2)}}
function observatory(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);
 // The dome is a symbol lattice with ribs, an open slit and a warmly lit telescope.
 const rx=104,ry=92;
 for(let yy=-ry;yy<1;yy+=4)for(let xx=-rx;xx<=rx;xx+=4){let q=(xx/rx)**2+(yy/ry)**2;if(q>1)continue;let rim=q>.91,rib=Math.abs(Math.sin(xx/(8+(-yy)*.12)))<.24;let slit=xx>-12&&xx<18&&yy<-22;if(slit){if(Math.abs(xx+12)<4||Math.abs(xx-18)<4)stamp(c,xx,yy,'•',colors[6],1,8);else stamp(c,xx,yy,'·','#030e11',1,8)}else stamp(c,xx,yy,rim?'•':rib?'│':'·',rim?colors[5]:xx<0?colors[4]:colors[8],rim?1:rib?.95:.43,9)}
 line(c,-21,-32,41,-67,colors[6],3,'•');line(c,-19,-25,44,-59,colors[6],3,'•');line(c,7,-46,-6,-5,colors[6],4,'╱');line(c,-112,1,112,1,colors[5],3,'─');line(c,-110,7,110,7,colors[4],4,'─');
 for(let yy=11;yy<63;yy+=4)for(let xx=-104;xx<105;xx+=4){let window=Math.abs((xx+104)%29-13)<6&&yy>23&&yy<47;stamp(c,xx,yy,window?'▪':yy%12<4?'─':'·',window?colors[6]:colors[2],window?1:.8,8.5)}
 line(c,-113,63,113,63,colors[5],4,'─');line(c,-125,69,125,69,colors[3],4,'─');
 for(let j=0;j<20;j++){let sx=-60-j*4.5,sy=72+j*4;line(c,sx,sy,sx+48,sy,colors[4],4,'─',.75);if(j%6===0){line(c,sx,sy-17,sx,sy,colors[5],4,'│');stamp(c,sx,sy-19,'✦',colors[6],1,11)}}
 c.restore()
}
function tower(c,x,y){for(let dy=0;dy<151;dy+=5){const r=4+dy*.18;stamp(c,x-r,y+dy,'╲',colors[6],.9,9);stamp(c,x+r,y+dy,'╱',colors[6],.9,9);if(dy%15===0){line(c,x-r,y+dy,x+r,y+dy,colors[4],4,'─');line(c,x-r,y+dy,x+r+3,y+dy+15,colors[3],4,'·')}}line(c,x,y-15,x,y,colors[6],4,'│');stamp(c,x,y-17,'✦','#ff8252',1,17)}
function bake(rec){const c=rec.base.getContext('2d');setup(c);const mode=rec.mode,contact=mode==='contact',about=mode==='about',wide=mode==='work'||mode==='case'||mode==='compile';const sx=W/1448,sy=(contact?350:about?490:380)/588;
 for(const [x,y,ch,col,l,size] of data){if(l===5||l===6||l===3||l===2||l===1&&(!about&&mode!=='radio'&&mode!=='storm')||contact&&l===0&&y>465)continue;
 let xx=x*sx,yy=y*sy+6;if(about||mode==='radio'||mode==='storm')xx=ax(x);if(contact)xx=W-xx;if(wide&&l===0)yy+=20;
 if(about&&l===1)continue;let ink=col;if(contact&&l===0&&Math.hypot(x-902,y-406)<70){const rgb=col.match(/\d+/g).map(Number);if(rgb[0]>170&&rgb[1]>100&&rgb[0]>rgb[2]*1.4){ink=hash(x,y)>.4?'#a45940':'#713b39'}}stamp(c,xx,yy,ch,ink,wide?.9:1,Math.max(7,size*10.4))}
 if(!about&&mode!=='radio'&&mode!=='storm'){for(const [x,y,ch,col,l,size] of data)if(l===0&&x>600&&x<681&&y>370&&y<520){const xx=(x+83)*sx;stamp(c,contact?W-xx:xx,y*sy+6,ch,col,.8,Math.max(7,size*10.4))}}
 if(about){hill(c,745,343,213,94);hill(c,868,371,125,90);hill(c,650,393,165,73);observatory(c,730,250,.94);for(const [x,y,ch,col,l,size] of data)if(l===1)stamp(c,ax(724)+(x-724)*sx*1.35,(527+(y-527)*1.35)*sy+6,ch,col,1,size*11.4)}
 if(contact){hill(c,715,314,260,70);hill(c,865,336,120,51);observatory(c,713,222,.67);for(let y=15;y<99;y+=4)for(let x=385;x<469;x+=4){let d=Math.hypot(x-426,y-57);if(d<36)stamp(c,x,y,hash(x,y)>.4?'•':'░',hash(x,y)>.25?'#ffd18a':'#d48245',1,9)}}
 if(mode==='radio'){hill(c,792,330,180,60);tower(c,800,125);for(let y=295;y<350;y+=4)for(let x=750;x<890;x+=4)stamp(c,x,y,'·',x%28<9?'#f0bd64':'#31543a',.9,7)}
 c.globalAlpha=1;
}
function draw(rec,t){const {canvas,mode,base}=rec,c=canvas.getContext('2d');setup(c);c.drawImage(base,0,0);const contact=mode==='contact',about=mode==='about',wide=mode==='work'||mode==='case'||mode==='compile',sy=(contact?350:about?490:380)/588;
 for(const [x,y,ch,col,l,size] of data){if(l!==3&&l!==2&&l!==5&&l!==6)continue;if(contact&&l===2)continue;let xx=x*W/1448,yy=y*sy+6;if(about||mode==='radio'||mode==='storm')xx=ax(x);if(contact)xx=W-xx;if(l===3)xx+=Math.sin(t*.16+y*.015)*8;if(l===2)xx+=Math.sin(t*1.25+x*.025+y*.08)*1.6;if(l===5||l===6){xx+=Math.sin(t*.5+x)*5;yy+=Math.cos(t*.32+x)*5}stamp(c,xx,yy,ch,col,l===5?.65+.32*Math.sin(t+x):wide?.7:.95,size*9.5)}
 if(contact||wide){let start=contact?350:355,rx=contact?426:600;for(let y=start;y<500;y+=5){let d=(y-start)/(500-start);for(let x=0;x<W;x+=6){let v=hash(x,y),wave=.5+.5*Math.sin(y*.34+x*.024-t*1.1),sun=Math.exp(-(((x-rx-Math.sin(y*.2+t)*10)/(17+45*d))**2));if(v>.17)stamp(c,x,y,v>.5?'─':'·',sun>.25?'#e7a35a':'#297972',(.19+.34*wave)*(1-d*.5)+sun*wave*.8,9)}}}
 for(let i=0;i<620;i++){let x=hash(i,6)*W,y=about?465+hash(i,7)*43:contact?458+hash(i,7)*52:477+hash(i,7)*33;if(contact&&x>170&&x<550)continue;let z=hash(i,8),col=z>.82?colors[4]:colors[3];stamp(c,x+Math.sin(t*1.2+x*.05)*2,y,z>.5?'╱':'∕',col,.35+z*.55,6+z*6)}
 if(mode==='storm'){for(let i=0;i<450;i++){let p=hash(i,2),x=hash(i,1)*W,y=(hash(i,5)*H+t*(65+p*110))%H;stamp(c,x-y*.24,y,'╱','#72cbce',.22+p*.35,10)}for(let y=40;y<348;y+=5){let r=105*(1-(y-40)/330)+8,center=745+Math.sin(y*.013+t*.8)*24;for(let a=0;a<6.28;a+=.1){let x=center+Math.cos(a+t*1.8+y*.03)*r;stamp(c,x,y+Math.sin(a)*8,'▒','#8adbce',.22+.42*(.5+.5*Math.cos(a)),7)}}}
 c.globalAlpha=1;
}
export async function mountScenes(root=document){await load();for(const canvas of root.querySelectorAll('canvas[data-world-scene]')){if(records.some(r=>r.canvas===canvas))continue;canvas.width=W;canvas.height=H;const base=document.createElement('canvas');base.width=W;base.height=H;const rec={canvas,base,mode:canvas.dataset.worldScene};bake(rec);draw(rec,0);records.push(rec)}}
let last=0;function frame(ms){if(!document.hidden&&!reduce.matches&&ms-last>100){last=ms;for(const r of records){if(!r.canvas.isConnected)continue;const b=r.canvas.getBoundingClientRect();if(b.bottom>0&&b.top<innerHeight&&b.width&&b.height)draw(r,ms/1000)}}requestAnimationFrame(frame)}
mountScenes().catch(console.warn);requestAnimationFrame(frame);

// Scroll journey: one persistent canvas, layered world, continuous camera coordinates.
// Each object is placed once; it is not recreated at chapter boundaries.
const continuum=document.getElementById('continuous-world');
const sm=(a,b,v)=>{let x=clamp((v-a)/(b-a));return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
if(continuum){
 const lower=document.getElementById('lower'),aboutEl=document.getElementById('about'),contactEl=document.getElementById('contact');
 const bg=document.createElement('canvas'),clouds=document.createElement('canvas'),traveler=document.createElement('canvas'),station=document.createElement('canvas'),grass=document.createElement('canvas');
 for(const layer of [bg,clouds,traveler,station,grass]){layer.width=W;layer.height=H}
 const c=continuum.getContext('2d',{alpha:true});let ready=false,phase=0,lastDraw=0,lastY=-1,dirty=true;
 function prep(){
  for(const layer of [bg,clouds,traveler,station,grass])setup(layer.getContext('2d'));
  const b=bg.getContext('2d'),cl=clouds.getContext('2d'),h=traveler.getContext('2d'),g=grass.getContext('2d');
  for(const [x,y,ch,col,l,size] of data){
   let xx=x*W/1448,yy=y*.66+46,ink=col;
   if(l===0){
    // Do not transplant the canopy/trunk or the original sun into the continuation.
    const treeFade=sm(0,200,x)*sm(160,270,y);
    const sunDist=Math.hypot(x-902,y-406);if(sunDist<70){const rgb=col.match(/\d+/g).map(Number);if(rgb[0]>170&&rgb[1]>100&&rgb[0]>rgb[2]*1.3)ink=hash(x,y)>.4?'#9c5145':'#693d42'}
    if(y<210&&x>300){stamp(b,xx,yy,ch,ink,.45,Math.max(7,size*9));continue}
    if(x<260&&y<260)continue;
    stamp(b,xx,yy,ch,ink,.72*treeFade+.12,Math.max(7,size*9.5));
   }else if(l===3)stamp(cl,xx,yy-5,ch,ink,.86,Math.max(7,size*9.5));
   else if(l===1)stamp(h,xx,yy,ch,ink,1,Math.max(7,size*10));
   else if(l===2)stamp(g,xx,yy+22,ch,ink,.82,Math.max(7,size*9.2));
  }
  // Recover the terrain behind the traveler's original mask with a quiet adjacent strip.
  for(const [x,y,ch,col,l,size] of data)if(l===0&&x>600&&x<681&&y>370&&y<520)stamp(b,(x+83)*W/1448,y*.66+46,ch,col,.60,Math.max(7,size*9));
  const o=station.getContext('2d');hill(o,490,354,215,100);hill(o,620,375,160,79);hill(o,350,380,155,67);observatory(o,490,247,.97);
  ready=true;dirty=true;
 }
 function resize(){const box=continuum.getBoundingClientRect();const d=Math.min(devicePixelRatio||1,1.5);if(!box.width||!box.height)return;const w=Math.round(box.width*d),h=Math.round(box.height*d);if(continuum.width!==w||continuum.height!==h){continuum.width=w;continuum.height=h;dirty=true}}
 function drawJourney(ms){
  requestAnimationFrame(drawJourney);
  if(!ready||document.hidden||lower.getClientRects().length===0)return;
  const r=lower.getBoundingClientRect(),vh=innerHeight;
  if(r.top>vh||r.bottom<0)return;
  if(!dirty&&ms-lastDraw<(reduce.matches?160:65))return;
  resize();if(!continuum.width||!continuum.height)return;
  const a=aboutEl.getBoundingClientRect(),n=contactEl.getBoundingClientRect(),anchor=vh*.53;
  // The anchors are real DOM positions, including any filter/detail expansion.
  const toAbout=sm(0,Math.max(1,a.top-r.top),anchor-r.top);
  const toNight=sm(0,Math.max(1,n.top-a.top),anchor-a.top);
  const goal=toAbout+toNight;
  if(reduce.matches)phase=goal;else phase+=(goal-phase)*.18;
  if(reduce.matches&&!dirty&&Math.abs(goal-lastY)<.001)return;
  lastY=goal;lastDraw=ms;dirty=false;
  const day=sm(0,.9,phase),night=sm(1,1.94,phase),t=reduce.matches?0:ms/1000;
  const mobile=continuum.clientWidth<851;
  const w=continuum.width,h=continuum.height;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
  if(mobile){
   const scale=Math.max(w/W,h/H*.78),cameraX=mix(mix(610,330,day),640,night);
   c.setTransform(scale,0,0,scale,w/2-cameraX*scale,(h-H*scale)/2);
  }else c.setTransform(w/W,0,0,h/H,0,0);
  c.textAlign='center';c.textBaseline='middle';
  // Wide, uninterrupted skyline and slowly moving cloud layer.
  c.globalAlpha=mix(.77,.48,night);c.drawImage(bg,mix(0,-29,night),mix(6,-30,night),W+29,H);
  c.globalAlpha=.72;c.drawImage(clouds,Math.sin(t*.12)*12-9,-6);
  // A single celestial body rises and cools from sunset to moonlight.
  const sx=mix(615,440,night),sy=mix(316,139,night),sr=mix(24,28,night);
  for(let y=-sr;y<=sr;y+=4)for(let x=-sr;x<=sr;x+=4){if(Math.hypot(x,y)>sr)continue;const lum=hash(x,y);stamp(c,sx+x,sy+y,lum>.28?'•':'░','rgb('+Math.round(mix(255,248,night))+','+Math.round(mix(196,223,night))+','+Math.round(mix(125,161,night))+')',.5+lum*.4,8.5)}
  // The same observatory slides across the landscape with the camera.
  const ox=mobile?mix(230,540,night):mix(75,735,night),oy=mix(35,-32,night);
  c.globalAlpha=day*.96;c.drawImage(station,ox-390,oy, W,H);
  c.globalAlpha=day*(1-night);c.drawImage(traveler,mobile?-155:-235,20);
  // The grass is one foreground band; it slowly recedes into the lake.
  c.globalAlpha=(.28+.57*day)*(1-night);c.drawImage(grass,Math.sin(t*.7)*2,45);
  // Lake surface: spatially continuous, changing from gentle dusk to moon reflection.
  const horizon=mix(402,345,night);
  for(let y=horizon;y<H;y+=5){const depth=(y-horizon)/(H-horizon);for(let x=10;x<W;x+=7){const q=hash(x,y),wave=.5+.5*Math.sin(y*.28+x*.019-t*.8),shine=Math.exp(-(((x-sx-Math.sin(y*.08+t)*9)/(12+depth*43))**2));if(q<.18)continue;stamp(c,x,y,q>.6?'─':'·',shine>.32?'#e7b679':'#2c776e',(.13+.25*wave)*(.6+night*.4)+shine*wave*.54,7.8)}}
  // Keep the text area readable while leaving scenery visible around it.
  let shade=c.createLinearGradient(0,0,W,0);
  if(mobile){shade.addColorStop(0,'#020a0c19');shade.addColorStop(.5,'#020a0c08');shade.addColorStop(1,'#020a0c19')}
  else {const lightSide=mix(.5,.18,day*(1-night));shade.addColorStop(0,'#020a0c15');shade.addColorStop(lightSide,'#020a0c06');shade.addColorStop(.5,'#020a0c19');shade.addColorStop(1,'#020a0c15')}
  c.globalAlpha=1;c.fillStyle=shade;c.fillRect(0,0,W,H);
 }
 load().then(prep).catch(console.warn);addEventListener('resize',()=>{dirty=true},{passive:true});addEventListener('scroll',()=>{dirty=true},{passive:true});requestAnimationFrame(drawJourney);
}
