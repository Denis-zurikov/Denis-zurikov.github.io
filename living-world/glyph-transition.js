import {inspectionVector,inspectionScale} from './inspection-motion.js';
// A real glyph field: the same glyph disassembly as the engine inspection button.
// DOM letters are preserved; only regular project photographs are converted to dots.
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),key='living-glyph-arrival';
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const random=(x,y)=>{const a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a)};
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
let active=false,layer,ctx,w=0,h=0,atlasMeta,atlasBytes;
const atlasReady=Promise.all([fetch('/living-world/scene.json?v=44').then(r=>r.json()),fetch('/living-world/glyphs.bin').then(r=>r.arrayBuffer())]).then(([m,b])=>{atlasMeta=m;atlasBytes=new Uint8Array(b)}).catch(()=>{});
const stamps=new Map(),masks=new Map();
function stamp(ch,color,atlas){
 const id=atlasMeta?.glyphs.indexOf(ch)??-1,hasMask=atlas&&id>=0&&atlasBytes;
 const k=(hasMask?'a':'t')+ch+color;
 if(stamps.has(k))return stamps.get(k);
 const size=hasMask?atlasMeta.glyphWidth:32,c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');
 if(hasMask){
  let mask=masks.get(id);
  if(!mask){mask=document.createElement('canvas');mask.width=mask.height=size;const m=mask.getContext('2d'),im=m.createImageData(size,size);for(let n=0;n<size*size;n++){im.data[n*4]=im.data[n*4+1]=im.data[n*4+2]=255;im.data[n*4+3]=atlasBytes[id*size*size+n]}m.putImageData(im,0,0);masks.set(id,mask)}
  g.drawImage(mask,0,0);g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,size,size);
 }else{g.fillStyle=color;g.font='27px monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,size/2,size/2)}
 if(stamps.size>4500)stamps.clear();stamps.set(k,c);return c;
}
function ensure(){
 if(layer?.isConnected)return;
 layer=document.createElement('canvas');layer.setAttribute('aria-hidden','true');layer.className='glyph-transition';
 layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2147483647;pointer-events:none;display:block;';
 document.body.append(layer);ctx=layer.getContext('2d',{alpha:true});
 w=innerWidth;h=innerHeight;const d=Math.min(devicePixelRatio||1,1.5);layer.width=Math.round(w*d);layer.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);
}
function visible(r){return r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<h&&r.left<w}
function capture(){
 ensure();const art=[],letters=[],special=[],scope=document.querySelector('#hidden-world:not([hidden])')||document.body,t=performance.now()/1000;
 const occluders=[...scope.querySelectorAll('.topbar,.site-masthead,.living-dock,.mobile-dock,.case-card,.lab-item,.engine-lab,.portal-stage,.contact-links,.about-copy,.concept-layout,main .cover')].filter(e=>visible(e.getBoundingClientRect())).map(e=>e.getBoundingClientRect());
 const isBlocked=(x,y)=>occluders.some(r=>x>r.left&&x<r.right&&y>r.top&&y<r.bottom);
 function add(p,x0,y0,clip,background){
  let [x,y,ch,col,size,alpha=1,dx,dy,atlas=false]=p;x+=x0;y+=y0;
  if(x<-10||y<-10||x>w+10||y>h+10||clip&&(x<clip.left||x>clip.right||y<clip.top||y>clip.bottom)||background&&isBlocked(x,y)||alpha<.045||size<.8)return;
  // Keep the original cells and masks. The small color quantization only limits
  // the temporary stamp cache; the original renderer itself is unchanged.
  if(Array.isArray(col))col='rgb('+col.map(c=>Math.max(0,Math.min(255,Math.round(c/10)*10))).join(',')+')';
  if(dx==null){const v=inspectionVector(x,y,random(x,y),t);dx=v[0];dy=v[1]}
  art.push({x,y,dx,dy,size,alpha:clamp(alpha),stamp:stamp(ch,col,atlas)});
 }
 function readPhoto(el,r,background=false){
  const step=w<650?5:7,sw=Math.max(1,Math.ceil(r.width/step)),sh=Math.max(1,Math.ceil(r.height/step));
  const c=document.createElement('canvas');c.width=sw;c.height=sh;const s=c.getContext('2d',{willReadFrequently:true});
  try{s.drawImage(el,0,0,sw,sh);const data=s.getImageData(0,0,sw,sh).data;
   for(let j=0;j<sh;j++)for(let i=0;i<sw;i++){const k=(j*sw+i)*4,rgb=[data[k],data[k+1],data[k+2]],light=Math.max(...rgb);if(light<21||data[k+3]<25)continue;
    add([i*step+step/2,j*step+step/2,light>180?'▒':light>80?'·':'.',rgb,step*1.35,data[k+3]/255],r.left,r.top,r,background)}
  }catch{}
 }
 for(const el of scope.querySelectorAll('canvas,iframe,img')){
  const r=el.getBoundingClientRect();if(el===layer||!visible(r)||getComputedStyle(el).visibility==='hidden')continue;
  if(el.tagName==='IFRAME'){
   try{const c=el.contentDocument?.querySelector('#scene');if(!c?.glyphField)continue;const cr=c.getBoundingClientRect(),clip=el.parentElement.getBoundingClientRect();
    for(const p of c.glyphField())add(p,r.left+cr.left,r.top+cr.top,clip,true);
   }catch{}
  }else if(el.glyphTransition){
   special.push({render:el.glyphTransition,rect:r});
  }else if(el.glyphField){
   try{const background=el.id==='deep-world'||el.classList.contains('case-world')||el.classList.contains('concept-world');
    for(const p of el.glyphField())add(p,r.left,r.top,r,background);
   }catch(e){console.warn('Glyph field',e)}
  }else if(el.tagName==='IMG'&&el.complete&&el.naturalWidth)readPhoto(el,r);
 }
 const walker=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT),range=document.createRange();let n,limit=0;
 while((n=walker.nextNode())&&limit<6500){
  const el=n.parentElement;if(!n.textContent.trim()||!el||el.closest('script,style,[hidden],.sr-only,dialog:not([open])'))continue;
  if(!visible(el.getBoundingClientRect()))continue;const css=getComputedStyle(el);if(css.visibility==='hidden'||css.display==='none')continue;
  for(let i=0;i<n.length&&limit<6500;i++){
   const ch=n.textContent[i];if(/\s/.test(ch))continue;range.setStart(n,i);range.setEnd(n,i+1);const b=range.getBoundingClientRect();if(!visible(b))continue;
   const x=b.left+b.width/2,y=b.top+b.height/2,seed=random(x,y),v=inspectionVector(x,y,seed,t);
   letters.push({x,y,ch,dx:v[0]*.85,dy:v[1]*.85,size:parseFloat(css.fontSize)||12,weight:css.fontWeight,family:css.fontFamily,color:css.color});limit++;
  }
 }
 return {art,letters,special};
}
function draw(field,p,weight){
 if(!field||weight<.005)return;
 const scale=inspectionScale(p);
 for(const c of field.art){
  const d=c.size*scale;ctx.globalAlpha=c.alpha*weight;
  ctx.drawImage(c.stamp,c.x+c.dx*p-d/2,c.y+c.dy*p-d/2,d,d);
 }
 for(const s of field.special||[])s.render(ctx,p,s.rect,weight);
 ctx.textAlign='center';ctx.textBaseline='middle';
 for(const c of field.letters){
  ctx.globalAlpha=weight;ctx.fillStyle=c.color;const size=c.size+(Math.min(c.size,10.5)-c.size)*p;ctx.font=c.weight+' '+size+'px '+c.family;
  ctx.fillText(c.ch,c.x+c.dx*p,c.y+c.dy*p);
 }
 ctx.globalAlpha=1;
}
function paint(field,p,other=null,mix=0){
 ctx.clearRect(0,0,w,h);
 // No mosaics, directional wipes or blank loading screen: at full
 // disassembly the original colored glyphs are still visible.
 const cover=smooth(p/.24);
 ctx.globalAlpha=cover;ctx.fillStyle='#020a0c';ctx.fillRect(0,0,w,h);
 draw(field,p,cover*(1-mix));if(other)draw(other,p,cover*mix);
 ctx.globalAlpha=1;
}
function animate(duration,render){
 return new Promise(resolve=>{let start;function tick(now){start??=now;const t=clamp((now-start)/duration);render(smooth(t));if(t<1)requestAnimationFrame(tick);else resolve()}requestAnimationFrame(tick)});
}
function clear(){layer?.remove();layer=null;active=false}
async function ready(){await Promise.race([atlasReady,new Promise(r=>setTimeout(r,140))])}
export async function glyphSection(change){
 if(active)return;if(reduced.matches){change();return}
 active=true;let changed=false;
 try{
  await ready();const old=capture();await animate(430,p=>paint(old,p));
  change();changed=true;await frame();await frame();await frame();
  const next=capture();await animate(155,mix=>paint(old,1,next,mix));await animate(510,p=>paint(next,1-p));
 }catch(e){console.warn('Glyph transition:',e);if(!changed)change()}finally{clear()}
}
export async function glyphNavigate(url){
 if(active)return;if(reduced.matches){location.assign(url);return}active=true;
 try{await ready();const old=capture();await animate(430,p=>paint(old,p));sessionStorage.setItem(key,JSON.stringify({url:new URL(url,location.href).href,time:Date.now()}))}
 catch(e){console.warn('Glyph departure:',e)}
 location.assign(url);
}
async function arrive(){
 let pending;try{pending=JSON.parse(sessionStorage.getItem(key));sessionStorage.removeItem(key)}catch{}
 if(!pending||pending.url!==location.href||Date.now()-pending.time>15000||reduced.matches)return;
 active=true;try{await ready();await frame();const field=capture();paint(field,1);await animate(510,p=>paint(field,1-p))}catch(e){console.warn('Glyph arrival:',e)}finally{clear()}
}
function portfolioPath(path){return path==='/'||/^\/projects\/[^/]+\/?$/.test(path)}
document.addEventListener('click',e=>{
 const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.download||a.target&&a.target!=='_self')return;
 const url=new URL(a.href,location.href);
 if(url.origin!==location.origin||!portfolioPath(url.pathname)||url.pathname===location.pathname)return;
 e.preventDefault();e.stopImmediatePropagation();a.closest('dialog[open]')?.close();glyphNavigate(url.href);
},true);
addEventListener('pageshow',e=>{if(e.persisted)clear()});
arrive();
