// One transient glyph field for section and page navigation. No loading screen.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const ink='01·:░▒╱╲─+';
const key='living-glyph-arrival';
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const random=(x,y)=>{const a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a)};
let active=false,layer,ctx,grid=[],w=0,h=0,step=10;
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
function ensure(){
 if(layer?.isConnected)return;
 layer=document.createElement('canvas');layer.setAttribute('aria-hidden','true');layer.className='glyph-transition';
 layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2147483647;pointer-events:none;display:block;';
 document.body.append(layer);ctx=layer.getContext('2d',{alpha:true});
}
function capture(){
 ensure();w=innerWidth;h=innerHeight;step=w<650?8:11;
 // Render only the visible elements into a coarse, temporary color field. Canvas
 // artwork is sampled directly, and text is measured from the real DOM.
 const sample=document.createElement('canvas'),sw=Math.ceil(w/step),sh=Math.ceil(h/step);
 sample.width=sw*2;sample.height=sh*2;
 const s=sample.getContext('2d',{willReadFrequently:true});s.scale(2/step,2/step);
 s.fillStyle='#020a0c';s.fillRect(0,0,w,h);
 const visible=r=>r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<h&&r.left<w;
 function art(el,x=0,y=0,clip=null){
  const r=el.getBoundingClientRect();const rect={left:r.left+x,top:r.top+y,right:r.right+x,bottom:r.bottom+y,width:r.width,height:r.height};
  if(!visible(rect))return;
  try{s.save();if(clip){s.beginPath();s.rect(clip.left,clip.top,clip.width,clip.height);s.clip()}
   el.glyphSnapshot?.();s.drawImage(el,rect.left,rect.top,rect.width,rect.height);
  }catch{}finally{s.restore()}
 }
 for(const el of document.querySelectorAll('canvas,iframe,img')){
  if(el===layer||!visible(el.getBoundingClientRect())||getComputedStyle(el).visibility==='hidden')continue;
  if(el.tagName==='IFRAME'){try{const r=el.getBoundingClientRect(),c=el.contentDocument?.querySelector('#scene');if(c){const p=el.parentElement.getBoundingClientRect();art(c,r.left,r.top,p)}}catch{}}
  else if(el.tagName!=='IMG'||el.complete&&el.naturalWidth)art(el);
 }
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const range=document.createRange();let n,limit=0;
 while((n=walker.nextNode())&&limit<6500){
  const el=n.parentElement;if(!n.textContent.trim()||!el||el.closest('script,style,[hidden],.sr-only,dialog:not([open])'))continue;
  const r=el.getBoundingClientRect();if(!visible(r))continue;
  const css=getComputedStyle(el);if(css.visibility==='hidden'||css.display==='none'||+css.opacity===0)continue;
  s.fillStyle=css.color;s.font=css.fontSize+' '+css.fontFamily;s.textBaseline='middle';
  for(let i=0;i<n.length&&limit<6500;i++){
   const char=n.textContent[i];if(/\s/.test(char))continue;
   range.setStart(n,i);range.setEnd(n,i+1);const b=range.getBoundingClientRect();if(!visible(b))continue;
   s.fillText(char,b.left,b.top+b.height*.53);limit++;
  }
 }
 const pixels=s.getImageData(0,0,sample.width,sample.height).data;
 grid=[];for(let j=0;j<sh;j++)for(let i=0;i<sw;i++){
  const x=i*step,y=j*step,rnd=random(i,j),v=random(j+12,i+9);
  let rgb=[0,0,0],max=0;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
   const k=((j*2+dy)*sample.width+i*2+dx)*4;
   const val=Math.max(pixels[k],pixels[k+1],pixels[k+2]);if(val>max){max=val;rgb=[pixels[k],pixels[k+1],pixels[k+2]]}
  }
  const bright=max>27,shade=bright?Math.min(1,max/120):0;
  const color=bright?'rgb('+rgb.map(c=>Math.min(255,Math.round(c*1.35+18))).join(',')+')':'#528b63';
  // A soft diagonal wave with neighboring tiles breaking apart together.
  const delay=.50*(x/w*.53+y/h*.47)+rnd*.13;
  grid.push({x,y,delay,rnd,v,color,shade,show:bright||rnd>.93,dx:(rnd-.5)*88,dy:(v-.65)*105});
 }
 const d=Math.min(devicePixelRatio||1,1.5);layer.width=Math.round(w*d);layer.height=Math.round(h*d);
 ctx.setTransform(d,0,0,d,0,0);ctx.font=(step*1.08)+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
}
function paint(p){
 // p=0: native page. p=1: all cells are free glyphs, at the same
 // displacement for departure and arrival (no flashing or white noise).
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#020a0c';
 for(const c of grid){const q=smooth((p-c.delay)/.36);if(q>0){ctx.globalAlpha=q;ctx.fillRect(c.x,c.y,step+.35,step+.35)}}
 ctx.font=(step*1.08)+'px monospace';
 for(const c of grid){
  const q=smooth((p-c.delay)/.36);
  if(!c.show||q<=0)continue;
  const drift=q*q,alpha=q*(1-.64*smooth((p-.75)/.25))*(c.shade ? .42+c.shade*.58 : .24);
  ctx.globalAlpha=alpha;ctx.fillStyle=c.color;
  const ch=ink[Math.floor(c.rnd*ink.length)];
  ctx.fillText(ch,c.x+step*.5+c.dx*drift,c.y+step*.52+c.dy*drift);
 }ctx.globalAlpha=1;
}
function animate(from,to,duration){
 return new Promise(resolve=>{let start;function tick(now){start??=now;const t=clamp((now-start)/duration);paint(from+(to-from)*t);if(t<1)requestAnimationFrame(tick);else resolve()}requestAnimationFrame(tick)});
}
function clear(){layer?.remove();layer=null;grid=[];active=false}
export async function glyphSection(change){
 if(active)return;if(reduced.matches){change();return}
 active=true;
 try{capture();await animate(0,1,335);change();await frame();await frame();capture();paint(1);await animate(1,0,420)}
 catch(e){console.warn('Glyph transition:',e);change()}
 finally{clear()}
}
export async function glyphNavigate(url){
 if(active)return;
 if(reduced.matches){location.assign(url);return}
 active=true;
 try{capture();await animate(0,1,335);sessionStorage.setItem(key,JSON.stringify({url:new URL(url,location.href).href,time:Date.now()}))}
 catch(e){console.warn('Glyph departure:',e)}
 location.assign(url);
}
async function arrive(){
 let pending;try{pending=JSON.parse(sessionStorage.getItem(key));sessionStorage.removeItem(key)}catch{}
 if(!pending||pending.url!==location.href||Date.now()-pending.time>15000||reduced.matches)return;
 active=true;try{capture();paint(1);await frame();await frame();capture();paint(1);await animate(1,0,420)}catch(e){console.warn('Glyph arrival:',e)}finally{clear()}
}
// Limit the transition to the portfolio and its case pages. Games and downloads
// retain their own navigation and gestures, and modified clicks stay native.
function portfolioPath(path){return path==='/'||/^\/projects\/[^/]+\/?$/.test(path)}
document.addEventListener('click',e=>{
 const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.download||a.target&&a.target!=='_self')return;
 const url=new URL(a.href,location.href);
 if(url.origin!==location.origin||!portfolioPath(url.pathname)||url.pathname===location.pathname)return;
 e.preventDefault();e.stopImmediatePropagation();a.closest('dialog[open]')?.close();glyphNavigate(url.href);
},true);
addEventListener('pageshow',e=>{if(e.persisted)clear()});
arrive();
