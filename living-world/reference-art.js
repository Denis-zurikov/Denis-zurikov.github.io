/*
 * One shared glyph compositor. The only image payload is a stream of reusable glyph IDs,
 * coordinates and ink. The fixed masks are from Glyph Engine 9.0. Visible canvas backing
 * stores cache a completed draw; scrolling is native, and does not invoke this renderer.
 */
import {unpackFitted,drawFitted} from './glyph9/fitted.js';
const BASE=new URL('./reference-art/',import.meta.url),DICT=new URL('./glyph9/dictionary.bin',import.meta.url);
const BG=[1,12,12],reduce=matchMedia('(prefers-reduced-motion: reduce)');
const loadShared=Promise.all([fetch(new URL('manifest.json?v=3',BASE)).then(r=>{if(!r.ok)throw Error('Art manifest');return r.json()}),fetch(DICT).then(r=>r.arrayBuffer())]);
const loaded=new Map(),records=new Map(),idleQueue=[],pending=new Map();
let renderer,failed=false,worker,req=0,draining=false,lastScroll=0,scrollTimer=0,draws=0;
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
export const artStats={draws:0,transitionDraws:0,assets:0,mainDrawsDuringScroll:0,backend:'loading'};
window.glyphArtStats=artStats;
function compile(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const VS=`#version 300 es
precision highp float;precision highp int;
layout(location=0) in uvec3 posId;layout(location=1) in uvec4 inkSize;
uniform vec2 size;uniform float scatter;flat out ivec2 origin;flat out int n;flat out vec3 ink;
uint hashCell(uint id){uint h=(posId.x+19u)*374761393u ^ (posId.y+71u)*668265263u ^ (id+1u)*17431u;h=(h^(h>>13u))*1274126177u;return h^(h>>16u);}
void main(){n=int(inkSize.w);origin=ivec2(int(posId.z%64u)*12,int(posId.z/64u)*12);ink=vec3(inkSize.xyz)/255.;
float seed=float(hashCell(uint(gl_VertexID)))/4294967296.;vec2 p=vec2(posId.xy)+float(n)*.5;
float a=seed*6.28318+p.x*.015+p.y*.055;
vec2 d=vec2(cos(a),sin(a))*(24.+seed*65.)+vec2(sin(seed*17.),cos(seed*13.))*12.;
gl_PointSize=float(n)*(1.+.65*scatter);
gl_Position=vec4((p+d*scatter)/size*2.-1.,0.,1.);gl_Position.y=-gl_Position.y;
}`;
const FS=`#version 300 es
precision highp float;precision highp int;flat in ivec2 origin;flat in int n;flat in vec3 ink;uniform sampler2D atlas;out vec4 color;
void main(){ivec2 k=clamp(ivec2(floor(gl_PointCoord*float(n))),ivec2(0),ivec2(n-1));float a=texelFetch(atlas,origin+k,0).r;if(a<=0.)discard;color=vec4(ink,a);}`;
function makeRenderer(dict){
 const surface=document.createElement('canvas'),gl=surface.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power',depth:false,stencil:false});
 if(!gl)throw Error('WebGL2 unavailable');
 const bytes=new Uint8Array(dict),masks=[];for(let i=0;i<bytes.length;){const n=bytes[i++];masks.push([n,bytes.subarray(i,i+n*n)]);i+=n*n}
 const aw=64*12,ah=Math.ceil(masks.length/64)*12,atlas=new Uint8Array(aw*ah);
 masks.forEach(([n,m],i)=>{const x=i%64*12,y=Math.floor(i/64)*12;for(let j=0;j<n;j++)atlas.set(m.subarray(j*n,(j+1)*n),(y+j)*aw+x)});
 const p=gl.createProgram(),v=compile(gl,gl.VERTEX_SHADER,VS),f=compile(gl,gl.FRAGMENT_SHADER,FS);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const uSize=gl.getUniformLocation(p,'size'),uScatter=gl.getUniformLocation(p,'scatter'),uAtlas=gl.getUniformLocation(p,'atlas'),t=gl.createTexture();
 const buffers=new WeakMap();
 function bind(data){
  let vao=buffers.get(data);if(!vao){vao=gl.createVertexArray();const b=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data.instances,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribIPointer(0,3,gl.UNSIGNED_SHORT,10,0);gl.enableVertexAttribArray(1);gl.vertexAttribIPointer(1,4,gl.UNSIGNED_BYTE,10,6);buffers.set(data,vao)}
  else gl.bindVertexArray(vao);
 }
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,aw,ah,0,gl.RED,gl.UNSIGNED_BYTE,atlas);
 gl.disable(gl.DITHER);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 surface.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;renderer=null;artStats.backend='CPU worker'});
 return {surface,paint(data,scatter=0){if(gl.isContextLost())throw Error('Lost context');const {width:W,height:H,count}=data.meta;
 if(surface.width!==W||surface.height!==H){surface.width=W;surface.height=H;}
 gl.viewport(0,0,W,H);gl.useProgram(p);bind(data);
 gl.uniform2f(uSize,W,H);gl.uniform1f(uScatter,scatter);gl.uniform1i(uAtlas,0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);
 gl.clearColor(BG[0]/255,BG[1]/255,BG[2]/255,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.POINTS,0,count);
 return surface;
 }};
}
function getRenderer(dict){
 if(failed)return null;if(!renderer){try{renderer=makeRenderer(dict);artStats.backend='WebGL2 / shared glyph atlas'}catch(e){failed=true;artStats.backend='CPU worker';console.info('Glyph compositor fallback',e.message)}}return renderer;
}
async function load(key){
 if(loaded.has(key))return loaded.get(key);
 const promise=loadShared.then(async ([manifest,dict])=>{const meta=manifest[key];if(!meta)throw Error('Unknown glyph scene '+key);const f=await fetch(new URL(key+'.bin.gz?v=3',BASE));if(!f.ok)throw Error('Missing art '+key);const compressed=await f.arrayBuffer(),bytes=new Uint8Array(compressed);let buffer=compressed;if(bytes[0]===31&&bytes[1]===139){if('DecompressionStream'in window)buffer=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();else if(window.inflateGlyphs)buffer=(await window.inflateGlyphs(bytes)).buffer;else throw Error('Gzip decoder unavailable')}const data=unpackFitted(meta,dict,buffer);artStats.assets++;return data});
 loaded.set(key,promise);return promise;
}
function lockedVariant(data){
 if(data.closed)return data.closed;
 const buffer=data.instances.slice(0),v=new DataView(buffer);
 for(let i=0;i<buffer.byteLength;i+=10){
  const x=v.getUint16(i,true),y=v.getUint16(i+2,true),r=Math.hypot((x-837)/1.01,y-420);
  // A sealed portal has the same ruin geometry, but no visible alternate world.
  const k=clamp((r-208)/100,.04,1);if(k>=1)continue;
  for(let j=0;j<3;j++)v.setUint8(i+6+j,Math.round(BG[j]+(v.getUint8(i+6+j)-BG[j])*k));
 }
 data.closed={...data,instances:buffer,packed:new Uint8Array(buffer),words:new Uint16Array(buffer)};return data.closed;
}
let portalOpen=false;
try{portalOpen=+localStorage.getItem('zurikoff:lost-signal:v1')===3}catch{}
function activeData(rec){return rec.key==='portal'&&!portalOpen?lockedVariant(rec.data):rec.data}
function cpuWorker(){
 if(worker)return worker;try{worker=new Worker(new URL('./reference-art-worker.js',import.meta.url),{type:'module'});worker.onmessage=e=>{const f=pending.get(e.data.id);if(!f)return;pending.delete(e.data.id);if(e.data.error)f.reject(Error(e.data.error));else f.resolve(e.data.buffer)};worker.onerror=e=>{for(const f of pending.values())f.reject(e);pending.clear();worker.terminate();worker=null};return worker}catch{return null}
}
async function cpuDraw(data,ctx){
 const w=cpuWorker();
 if(w){const id=++req;try{const buffer=await new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});w.postMessage({id,meta:data.meta,dict:data.dict,instances:data.instances})});ctx.putImageData(new ImageData(new Uint8ClampedArray(buffer),data.meta.width,data.meta.height),0,0);return}catch{}}
 drawFitted(ctx,data);
}
async function render(rec){
 if(!rec.canvas.isConnected||rec.ready&&(rec.key!=='portal'||rec.drawnOpen===portalOpen))return;
 const c=rec.canvas,data=activeData(rec),{width:W,height:H}=data.meta,version=++rec.drawVersion;
 c.width=W;c.height=H;const ctx=c.getContext('2d',{alpha:false,desynchronized:true});const gpu=getRenderer(data.dict);
 if(gpu){try{ctx.drawImage(gpu.paint(data),0,0)}catch(e){failed=true;renderer=null;artStats.backend='CPU worker';await cpuDraw(data,ctx)}}else await cpuDraw(data,ctx);
 if(version!==rec.drawVersion)return;rec.ready=true;rec.drawnOpen=portalOpen;c.dataset.rendered='true';c.dataset.glyphs=String(data.meta.count);
 artStats.draws++;if(performance.now()-lastScroll<130)artStats.mainDrawsDuringScroll++;
 // Use genuine masks and original disassembly vectors on navigation, not a sampled image.
 c.glyphTransition=(out,p,r,weight)=>{
  if(weight<.005)return;
  const d=activeData(rec),gpu=getRenderer(d.dict);
  // Same box geometry used in CSS for canvas object-fit (hero is cover on mobile).
  const cover=getComputedStyle(c).objectFit==='cover',s=cover?Math.max(r.width/W,r.height/H):Math.min(r.width/W,r.height/H);
  const x=r.left+(r.width-W*s)/2,y=r.top+(r.height-H*s)/2;
  out.save();out.beginPath();out.rect(r.left,r.top,r.width,r.height);out.clip();out.globalAlpha=weight;
  if(gpu){try{out.drawImage(gpu.paint(d,p),x,y,W*s,H*s);artStats.transitionDraws++}catch{failed=true;renderer=null}}
  if(!gpu||failed){if(!rec.transitionCanvas){rec.transitionCanvas=document.createElement('canvas');rec.transitionCanvas.width=W;rec.transitionCanvas.height=H}
   // CPU path only for an intentional transition; never on a scroll event.
   const tc=rec.transitionCanvas.getContext('2d',{alpha:false});drawFitted(tc,d,{scatter:p,inspection:true});out.drawImage(rec.transitionCanvas,x,y,W*s,H*s)}
  out.restore();
 };
}
function drain(){
 if(draining||!idleQueue.length)return;draining=true;
 const run=async()=>{draining=false;if(document.hidden)return;
  if(lastScroll&&performance.now()-lastScroll<120){clearTimeout(scrollTimer);scrollTimer=setTimeout(drain,125);return;}
  const rec=idleQueue.shift();if(!rec)return;try{await render(rec)}catch(e){console.warn('Glyph art render',rec.key,e.message);rec.canvas.dataset.rendered='error'}finally{rec.queued=false;drain()}
 };
 if('requestIdleCallback'in window)requestIdleCallback(run,{timeout:160});else setTimeout(run,16);
}
async function enqueue(rec,immediate=false){if(rec.queued||rec.ready&&!rec.dirty)return;rec.queued=true;try{rec.data=await load(rec.key);rec.dirty=false;if(!rec.canvas.isConnected){rec.queued=false;return}if(immediate){await render(rec);rec.queued=false}else{idleQueue.push(rec);drain()}}catch(e){rec.queued=false;console.warn('Glyph art',rec.key,e.message)}}
const observer=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting&&e.target.getClientRects().length){const rec=records.get(e.target);if(rec){observer.unobserve(e.target);enqueue(rec)}}}},{rootMargin:'1100px 0px'});
for(const canvas of document.querySelectorAll('canvas[data-ref-art]')){
 const key=canvas.dataset.refArt,rec={canvas,key,ready:false,queued:false,drawVersion:0};records.set(canvas,rec);
 if(key==='hero')enqueue(rec,true);else observer.observe(canvas);
}
addEventListener('scroll',()=>{lastScroll=performance.now();clearTimeout(scrollTimer);scrollTimer=setTimeout(drain,125)},{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)drain()});
addEventListener('world:portal',e=>{portalOpen=e.detail.open;const rec=records.get(document.querySelector('#portal-art'));if(rec&&rec.ready){rec.dirty=true;rec.ready=false;enqueue(rec,true)}});
window.addEventListener('resize',()=>{for(const rec of records.values())if(!rec.ready&&!rec.queued&&rec.canvas.getClientRects().length)observer.observe(rec.canvas)},{passive:true});

// Prime only the destination artwork that can be visible after a chapter jump.
window.prepareGlyphDestination=async dest=>{
 const start=dest.getBoundingClientRect().top+scrollY;
 const bottom=start+innerHeight+120;
 const relevant=[...records.values()].filter(r=>{
  if(r.ready||!r.canvas.getClientRects().length)return false;
  const box=r.canvas.getBoundingClientRect(),top=box.top+scrollY;
  return top<bottom&&top+box.height>start-80;
 });
 await Promise.all(relevant.map(async r=>{
  try{r.data=await load(r.key);const i=idleQueue.indexOf(r);if(i>=0)idleQueue.splice(i,1);if(!r.ready)await render(r);r.queued=false}catch(e){console.warn('Destination glyphs',r.key,e.message)}
 }));
};
