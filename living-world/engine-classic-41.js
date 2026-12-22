import {inspectionVector,inspectionScale} from './inspection-motion.js';
import * as THREE from './three.module.min.js';
import {bindLeaves,moveLeaf} from './leaf-motion.js';
import {live,initWorld,tickLive,liveGrade,liveLight,liveBg,heroPose,drawLive} from './portfolio-world-scene.js?v=2';
import {gradeKey,world} from './world.js?v=2';
const $=s=>document.querySelector(s);
const pause=$('#pause'),inspect=$('#inspect'),status=$('#status');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduce.matches, elapsed=0, previous=0, raf=0, backend=null;
const pointer={x:0,y:0},cursor={x:0,y:0};
let inspection=0,inspectionTarget=0,revision=0;
const cameraView={zoom:1,x:0,y:0};
const MAX_ZOOM=8;
const bg=[2/255,10/255,12/255];
const [meta,raw,glyphraw]=await Promise.all([
 fetch('./scene.json?v=44').then(r=>{if(!r.ok)throw Error('scene');return r.json()}),
 fetch('./cells.bin?v=44').then(r=>{if(!r.ok)throw Error('cells');return r.arrayBuffer()}),
 fetch('./glyphs.bin').then(r=>{if(!r.ok)throw Error('glyphs');return r.arrayBuffer()})
]).catch(err=>{status.textContent='Не удалось загрузить данные сцены';throw err});
const {width:W,height:H,cw,ch,quadW:qw,quadH:qh,glyphWidth:gw,glyphHeight:gh,count,stride}=meta;
if(raw.byteLength!==count*stride||glyphraw.byteLength!==meta.glyphs.length*gw*gh)throw Error('Invalid scene data');
const view=new DataView(raw),glyphs=new Uint8Array(glyphraw),cells=[];
for(let i=0;i<count;i++){
 const j=i*stride;cells.push({x:view.getUint16(j,true)/meta.coordinateScale,y:view.getUint16(j+2,true)/meta.coordinateScale,g:view.getUint8(j+4),r:view.getUint8(j+5),g2:view.getUint8(j+6),b:view.getUint8(j+7),layer:view.getUint8(j+8),seed:view.getUint8(j+9)/251,scale:view.getUint8(j+10)/100});
}
const movingLeaves=new URLSearchParams(location.search).get('leaves')==='1'?bindLeaves(cells):0;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)};
const atlasCols=16,atlasRows=Math.ceil(meta.glyphs.length/atlasCols);
const aw=gw*atlasCols,ah=gh*atlasRows,atlas=new Uint8Array(aw*ah);
for(let s=0;s<meta.glyphs.length;s++){
 const sx=s%atlasCols*gw,sy=Math.floor(s/atlasCols)*gh;
 for(let y=0;y<gh;y++)atlas.set(glyphs.subarray((s*gh+y)*gw,(s*gh+y+1)*gw),(sy+y)*aw+sx);
}
const VERT=`
attribute vec2 cell; attribute vec3 ink; attribute float glyph,layer,seed,sizeFactor;attribute vec4 leafData;attribute float leafDrop;
uniform float time,inspection,windStrength;uniform vec2 pose;uniform vec2 fit,mouse,quad,world,pan;varying vec3 vInk;varying vec2 vUV;varying float vGlyph,vAlpha;
void main(){
 vec2 p=cell;float t=time;float scale=sizeFactor;float alpha=1.;
 if(layer>0.5&&layer<1.5){
  float body=exp(-pow((cell.y-438.0)/50.0,2.0))*(1.-smoothstep(17.,35.,abs(cell.x-724.)));
  p.x+=(cell.x-724.0)*sin(t*1.35)*.032*body;
  p.y-=sin(t*1.35)*1.05*body;
  float head=exp(-pow((cell.y-398.)/16.,2.))*(1.-smoothstep(5.,26.,abs(cell.x-724.)));
  p.x+=pose.x*head*5.;p.y+=(527.-cell.y)*.25*pose.y;p.x+=(cell.x-724.)*.12*pose.y;
 }else if(layer>1.5&&layer<2.5){
  float depth=smoothstep(493.,588.,cell.y);
  p.x+=sin(t*1.54+cell.x*.026+cell.y*.055)*2.4*depth*windStrength+sin(t*.72+cell.x*.012)*.9*depth;
  p.y+=sin(t*1.7+cell.x*.038)*.65*depth;
 }else if(layer>2.5&&layer<3.5){
  float a=smoothstep(770.,840.,cell.x)*(1.-smoothstep(1390.,1448.,cell.x));
  p.x+=sin(t*.20+cell.y*.013)*9.0*a;
  p.y+=sin(t*.15+cell.x*.004)*1.0*a;
 }else if(layer>3.5&&layer<4.5){float a=1.-smoothstep(0.,220.,cell.y);p.x+=sin(t*.8+cell.x*.038+cell.y*.016)*1.8*a*windStrength;}
 else if(layer>4.5&&layer<5.5){p+=vec2(sin(t*.45+seed*19.)*13.,cos(t*.65+seed*19.)*8.);scale*=2.3+1.6*pow(.5+.5*sin(t*1.6+seed*23.),2.);alpha=.62+.38*sin(t*1.6+seed*23.);}
 else if(layer>6.5){
  float local=max(0.,t-leafData.z),u=fract(local/leafData.w),phase=leafData.x*.033;
  float rot=.20*(sin(u*11.+phase)-sin(phase));
  float flutter=1.-.23*(.5+.5*sin(u*24.+phase))*smoothstep(0.,.12,u);
  vec2 rel=cell-leafData.xy;rel.x*=flutter;
  float co=cos(rot),si=sin(rot);
  float wind=25.*(sin(u*9.+phase)-sin(phase))+22.*u;
  float fall=leafDrop*(.72*u+.28*u*u);
  p=leafData.xy+vec2(rel.x*co-rel.y*si,rel.x*si+rel.y*co)+vec2(wind,fall);
  alpha=(local<leafData.w?1.:smoothstep(0.,.085,u))*(1.-smoothstep(.79,1.,u));
 }
 else if(layer>5.5){alpha=.35+.55*pow(.5+.5*sin(t*.8+seed*27.),2.);scale*=1.2;}
 float angle=seed*6.28318+cell.x*.015+cell.y*.055;
 p+=inspection*(vec2(cos(angle),sin(angle))*(24.+seed*65.)+vec2(sin(t*.6+seed*17.)*12.,cos(t*.53+seed*13.)*12.));
 scale*=mix(1.,1.65,inspection);
 float d=layer==1.0||layer==2.0 ? 1.0 : .28;
 p+=mouse*d;
 vec2 pos=p+position.xy*vec2(quad.x,-quad.y)*scale;
 gl_Position=vec4((pos/world*2.-1.)*vec2(1.,-1.)*fit+pan,0.,1.);
 vUV=uv;vGlyph=glyph;vInk=ink;vAlpha=alpha;
}`;
const FRAG=`
uniform sampler2D atlas;uniform vec2 atlasGrid;uniform vec2 atlasSize;varying vec3 vInk;varying vec2 vUV;varying float vGlyph,vAlpha;
void main(){
 vec2 tile=vec2(mod(vGlyph,atlasGrid.x),floor(vGlyph/atlasGrid.x));
 vec2 dims=atlasSize/atlasGrid;
 vec2 tex=(tile*dims+vec2(.5)+(dims-1.)*vec2(vUV.x,1.-vUV.y))/atlasSize;
 float a=texture2D(atlas,tex).r;
 if(a<.018)discard;
 gl_FragColor=vec4(vInk,a*vAlpha);
}`;
function fit(w,h){
 const base=Math.min(w/W,h/H),s=base*cameraView.zoom;
 return {sx:W*s/w,sy:H*s/h,s,x:(w-W*s)/2+cameraView.x,y:(h-H*s)/2+cameraView.y};
}
function clampPan(){
 const canvas=$('#scene'),w=canvas.clientWidth,h=canvas.clientHeight;
 const scale=Math.min(w/W,h/H)*cameraView.zoom;
 const mx=Math.max(0,(W*scale-w)/2),my=Math.max(0,(H*scale-h)/2);
 cameraView.x=clamp(cameraView.x,-mx,mx);cameraView.y=clamp(cameraView.y,-my,my);
}
function viewChanged(){
 clampPan();revision++;const percent=Math.round(cameraView.zoom*100)+'%';
 $('#zoom-reset').textContent=percent;$('#zoom-reset').setAttribute('aria-label','Сбросить масштаб ('+percent+')');
 $('#zoom-out').disabled=cameraView.zoom<=1.001;
 $('#zoom-in').disabled=cameraView.zoom>=MAX_ZOOM-.001;
 document.querySelector('main').classList.toggle('zoomed',cameraView.zoom>1.001);
 pointer.x=pointer.y=cursor.x=cursor.y=0;
 request();
}
function zoomAt(z,x,y){
 const c=$('#scene'),w=c.clientWidth,h=c.clientHeight;
 z=clamp(z,1,MAX_ZOOM);const ratio=z/cameraView.zoom;
 if(x===undefined)x=w/2;if(y===undefined)y=h/2;
 cameraView.x=x-w/2-(x-w/2-cameraView.x)*ratio;
 cameraView.y=y-h/2-(y-h/2-cameraView.y)*ratio;cameraView.zoom=z;
 viewChanged();
}
function resetZoom(){cameraView.zoom=1;cameraView.x=cameraView.y=0;viewChanged()}
function gpu(canvas){
 const renderer=new THREE.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});
 renderer.setClearColor(new THREE.Color().setRGB(...bg,THREE.SRGBColorSpace),1);
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 // Shader writes sRGB ink directly (no tone mapping), atlas contains glyph masks only.
 const texture=new THREE.DataTexture(atlas,aw,ah,THREE.RedFormat,THREE.UnsignedByteType);
 texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;texture.needsUpdate=true;
 const scene=new THREE.Scene(),camera=new THREE.Camera();
 const geom=new THREE.InstancedBufferGeometry();
 const plane=new THREE.PlaneGeometry(1,1);geom.index=plane.index;geom.attributes.position=plane.attributes.position;geom.attributes.uv=plane.attributes.uv;
 const centers=new Float32Array(count*2),ink=new Float32Array(count*3),gl=new Float32Array(count),ly=new Float32Array(count),sd=new Float32Array(count),sz=new Float32Array(count),ld=new Float32Array(count*4),drop=new Float32Array(count);
 cells.forEach((c,i)=>{centers.set([c.x,c.y],i*2);ink.set([c.r/255,c.g2/255,c.b/255],i*3);gl[i]=c.g;ly[i]=c.layer;sd[i]=c.seed;sz[i]=c.scale;if(c.leaf){ld.set([c.leaf.x,c.leaf.y,c.leaf.delay,c.leaf.period],i*4);drop[i]=c.leaf.drop}});
 for(const [name,arr,n] of [['cell',centers,2],['ink',ink,3],['glyph',gl,1],['layer',ly,1],['seed',sd,1],['sizeFactor',sz,1],['leafData',ld,4],['leafDrop',drop,1]])geom.setAttribute(name,new THREE.InstancedBufferAttribute(arr,n));
 geom.instanceCount=count;
 const uniforms={pose:{value:new THREE.Vector2()},windStrength:{value:1},world:{value:new THREE.Vector2(W,H)},time:{value:0},inspection:{value:0},quad:{value:new THREE.Vector2(qw,qh)},fit:{value:new THREE.Vector2(1,1)},pan:{value:new THREE.Vector2()},mouse:{value:new THREE.Vector2()},atlas:{value:texture},atlasGrid:{value:new THREE.Vector2(atlasCols,atlasRows)},atlasSize:{value:new THREE.Vector2(aw,ah)}};
 const mat=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,uniforms,transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
 const mesh=new THREE.Mesh(geom,mat);mesh.frustumCulled=false;scene.add(mesh);
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(w,h,false);const f=fit(w,h);uniforms.fit.value.set(f.sx,f.sy)}
 canvas.glyphSnapshot=()=>renderer.render(scene,camera);
 resize();let key='';
 return {name:'Three.js / WebGL2 / GLSL',resize,draw(t){if(live){const k=gradeKey();if(k!==key){key=k;const l=liveLight();cells.forEach((c,i)=>ink.set(liveGrade(c,l).map(v=>v/255),i*3));geom.attributes.ink.needsUpdate=true;renderer.setClearColor(new THREE.Color().setRGB(...liveBg(l).map(v=>v/255),THREE.SRGBColorSpace),1)}uniforms.pose.value.set(...heroPose());uniforms.windStrength.value=world.wind}
 uniforms.time.value=t;uniforms.inspection.value=inspection;uniforms.mouse.value.set(cursor.x,cursor.y);const w=canvas.clientWidth,h=canvas.clientHeight,f=fit(w,h);uniforms.fit.value.set(f.sx,f.sy);uniforms.pan.value.set(2*cameraView.x/w,-2*cameraView.y/h);renderer.render(scene,camera)},dispose(){delete canvas.glyphSnapshot;renderer.dispose();geom.dispose();mat.dispose();texture.dispose()}};
}
function displacement(c,t){
 let x=c.x,y=c.y,d,scale=c.scale,alpha=1;
 switch(c.layer){
 case 1:d=Math.exp(-(((y-438)/50)**2))*(1-smooth(17,35,Math.abs(x-724)));x+=(x-724)*Math.sin(t*1.35)*.032*d;y-=1.05*Math.sin(t*1.35)*d;if(live){const [turn,sit]=heroPose(),head=Math.exp(-(((c.y-398)/16)**2))*(1-smooth(5,26,Math.abs(c.x-724)));x+=turn*head*5+(c.x-724)*.12*sit;y+=(527-c.y)*.25*sit}break;
 case 2:d=smooth(493,588,y);x+=(Math.sin(t*1.54+x*.026+y*.055)*2.4*(live?world.wind:1)+Math.sin(t*.72+x*.012)*.9)*d;y+=Math.sin(t*1.7+x*.038)*.65*d;break;
 case 3:d=smooth(770,840,x)*(1-smooth(1390,1448,x));x+=Math.sin(t*.20+y*.013)*9*d;y+=Math.sin(t*.15+c.x*.004)*1*d;break;
 case 4:d=1-smooth(0,220,y);x+=Math.sin(t*.8+x*.038+y*.016)*1.8*d*(live?world.wind:1);break;
 case 5:x+=Math.sin(t*.45+c.seed*19)*13;y+=Math.cos(t*.65+c.seed*19)*8;scale*=2.3+1.6*(.5+.5*Math.sin(t*1.6+c.seed*23))**2;alpha=.62+.38*Math.sin(t*1.6+c.seed*23);break;
 case 7:[x,y,scale,alpha]=moveLeaf(c,t);break;
 case 6:alpha=.35+.55*(.5+.5*Math.sin(t*.8+c.seed*27))**2;scale*=1.2;break;
 }
 const [dx,dy]=inspectionVector(c.x,c.y,c.seed,t);x+=inspection*dx;y+=inspection*dy;return [x,y,scale*inspectionScale(inspection),alpha];
}
function cpu(canvas){
 // WebGL-disabled fallback: cached glyph stamps only; source image is never loaded.
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)throw Error('Canvas2D unavailable');
 const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const stamps=new Map(),fixed=make(W*2,H*2),fx=fixed.getContext('2d');
 fx.scale(2,2);
 function stamp(c,l){
  // Quantize only fallback ink to limit cache size.
  const [r,g,b]=(l?liveGrade(c,l):[c.r,c.g2,c.b]).map(v=>Math.min(255,Math.round(v/17)*17));
  const k=[c.g,r,g,b].join(',');if(stamps.has(k))return stamps.get(k);
  const out=make(gw,gh),cx=out.getContext('2d'),im=cx.createImageData(gw,gh);
  for(let i=0;i<gw*gh;i++){im.data[i*4]=r;im.data[i*4+1]=g;im.data[i*4+2]=b;im.data[i*4+3]=glyphs[(c.g*gh*gw)+i]}
  cx.putImageData(im,0,0);if(stamps.size>6500)stamps.clear();stamps.set(k,out);return out;
 }
 const dynamic=[],all=[];let grade='',lastGrade=-Infinity;
 function rebuild(l){dynamic.length=all.length=0;fx.clearRect(0,0,W,H);for(const c of cells){const s=stamp(c,l);const item=[c,s];all.push(item);if(c.layer===0)fx.drawImage(s,c.x-qw*c.scale/2,c.y-qh*c.scale/2,qw*c.scale,qh*c.scale);else dynamic.push(item)}}
 rebuild();
 let w,h,f,prev=-Infinity,lastRev=-1;
 function resize(){w=canvas.clientWidth;h=canvas.clientHeight;const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));ctx.setTransform(d,0,0,d,0,0);f=fit(w,h);prev=-Infinity}
 resize();
 return {name:'Canvas2D / glyph fallback',resize,draw(t){
  if(lastRev===revision&&(!live&&t===prev||t-prev<1/24&&t>prev))return;prev=t;lastRev=revision;
  if(live){const k=gradeKey();if(k!==grade&&(t-lastGrade>.30||t===0)){grade=k;lastGrade=t;rebuild(liveLight())}}
  ctx.fillStyle=live?'rgb('+liveBg(liveLight()).join(',')+')':'#020a0c';ctx.fillRect(0,0,w,h);ctx.save();f=fit(w,h);ctx.translate(f.x,f.y);ctx.scale(f.s,f.s);
  // Native glyph stamps at high magnification; never upscale the cached landscape.
  const cached=inspection<.001&&f.s<=1.75;
  if(cached)ctx.drawImage(fixed,cursor.x*.28,cursor.y*.28,W,H);
  const x0=-f.x/f.s-110,x1=(w-f.x)/f.s+110,y0=-f.y/f.s-110,y1=(h-f.y)/f.s+110;
  for(const [c,s] of (cached?dynamic:all)){if(c.layer!==7&&(c.x<x0||c.x>x1||c.y<y0||c.y>y1))continue;const [x,y,sc,a]=displacement(c,t);const dep=c.layer===1||c.layer===2?1:.28;ctx.globalAlpha=a;ctx.drawImage(s,x-qw*sc/2+cursor.x*dep,y-qh*sc/2+cursor.y*dep,qw*sc,qh*sc)}
  ctx.globalAlpha=1;
  ctx.restore();
 },dispose(){}};
}
function glyphField(canvas){
 const f=fit(canvas.clientWidth,canvas.clientHeight),l=live?liveLight():null,out=[];
 for(const c of cells){
  const [x,y,scale,alpha]=displacement(c,elapsed),dep=c.layer===1||c.layer===2?1:.28;
  const xx=f.x+(x+cursor.x*dep)*f.s,yy=f.y+(y+cursor.y*dep)*f.s;
  if(xx<-12||yy<-12||xx>canvas.clientWidth+12||yy>canvas.clientHeight+12||alpha<.04)continue;
  const color=l?liveGrade(c,l):[c.r,c.g2,c.b],v=inspectionVector(c.x,c.y,c.seed,elapsed);
  out.push([xx,yy,meta.glyphs[c.g],color,qw*scale*f.s,alpha,v[0]*f.s,v[1]*f.s,true]);
 }return out;
}
function bindField(canvas){canvas.glyphField=()=>glyphField(canvas)}
function start(){
 let canvas=$('#scene');
 try{backend=gpu(canvas)}catch(err){console.warn('WebGL2 unavailable, using glyph renderer',err);const replacement=canvas.cloneNode();canvas.replaceWith(replacement);canvas=replacement;backend=cpu(canvas)}
 bindField(canvas);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();backend.dispose();const replacement=canvas.cloneNode();canvas.replaceWith(replacement);backend=cpu(replacement);bindField(replacement);document.documentElement.dataset.renderer=backend.name;backend.draw(elapsed)});
 document.documentElement.dataset.renderer=backend.name;document.documentElement.dataset.cellCount=String(count);document.documentElement.dataset.movingLeafGlyphs=String(movingLeaves);
 status.hidden=true;pause.hidden=false;inspect.hidden=false;$('#zoom-controls').hidden=false;updatePause();backend.draw(elapsed);
}
function tick(now){
 raf=0;if(document.hidden)return;
 if(!previous)previous=now;
 const dt=Math.min(.05,(now-previous)/1000);previous=now;
 if(!paused)elapsed+=dt; if(live)tickLive(dt,elapsed);
 if(Math.abs(inspection-inspectionTarget)>.001){inspection+=(inspectionTarget-inspection)*Math.min(1,dt*4.5);revision++;}else if(inspection!==inspectionTarget){inspection=inspectionTarget;revision++;}
 cursor.x+=(pointer.x-cursor.x)*.075;cursor.y+=(pointer.y-cursor.y)*.075;
 if(backend)backend.draw(elapsed);if(live)drawLive(elapsed);
 if(live||!paused||Math.abs(inspection-inspectionTarget)>.001)raf=requestAnimationFrame(tick);
}
function request(){if(!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
function updatePause(){pause.setAttribute('aria-pressed',String(paused));pause.textContent=paused?'▶ Движение':'Ⅱ Пауза'}
inspect.addEventListener('click',()=>{inspectionTarget=inspectionTarget?0:1;inspect.setAttribute('aria-pressed',String(!!inspectionTarget));inspect.textContent=inspectionTarget?'Собрать сцену':'Разобрать символы';previous=0;request()});
pause.addEventListener('click',()=>{paused=!paused;previous=0;updatePause();request()});
window.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target===document.body){e.preventDefault();pause.click()}});
window.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||paused||cameraView.zoom>1.001||activePointers.size)return;pointer.x=(e.clientX/innerWidth-.5)*5;pointer.y=(e.clientY/innerHeight-.5)*3},{passive:true});
window.addEventListener('pointerleave',()=>{pointer.x=pointer.y=0});
window.addEventListener('resize',()=>{clampPan();revision++;backend?.resize();backend?.draw(elapsed);request()},{passive:true});
document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(raf);raf=0;previous=0;if(!document.hidden)request()});
reduce.addEventListener('change',()=>{paused=reduce.matches;previous=0;updatePause();request()});
// Delegate to the stable scene container: works even after a WebGL fallback.
const stage=document.querySelector('main'),activePointers=new Map();
const local=e=>{const r=stage.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
const pair=()=>{const [a,b]=[...activePointers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}};
stage.addEventListener('wheel',e=>{if(e.target.id!=='scene')return;e.preventDefault();const p=local(e);zoomAt(cameraView.zoom*Math.exp(-e.deltaY*(e.deltaMode===1?.035:e.deltaMode===2?.35:.0018)),p.x,p.y)},{passive:false});
stage.addEventListener('pointerdown',e=>{
 if(e.target.id!=='scene'||(e.pointerType==='mouse'&&e.button!==0))return;
 activePointers.set(e.pointerId,local(e));stage.setPointerCapture(e.pointerId);
 if(cameraView.zoom>1||activePointers.size>1)stage.classList.add('dragging');
});
stage.addEventListener('pointermove',e=>{
 const old=activePointers.get(e.pointerId);if(!old)return;
 const before=activePointers.size===2?pair():null,p=local(e);activePointers.set(e.pointerId,p);
 if(before){const after=pair();if(before.d>5){zoomAt(cameraView.zoom*after.d/before.d,before.x,before.y);cameraView.x+=after.x-before.x;cameraView.y+=after.y-before.y;viewChanged()}}
 else if(activePointers.size===1&&cameraView.zoom>1.001){cameraView.x+=p.x-old.x;cameraView.y+=p.y-old.y;viewChanged()}
});
function endPointer(e){activePointers.delete(e.pointerId);if(!activePointers.size)stage.classList.remove('dragging')}
for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,endPointer);
stage.addEventListener('dblclick',e=>{if(e.target.id!=='scene'&&e.target!==stage)return;const p=local(e);cameraView.zoom>1.001?resetZoom():zoomAt(3,p.x,p.y)});
$('#zoom-in').onclick=()=>zoomAt(cameraView.zoom*1.5);
$('#zoom-out').onclick=()=>zoomAt(cameraView.zoom/1.5);
$('#zoom-reset').onclick=resetZoom;
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 if(['+','=','-','0'].includes(e.key)){e.preventDefault();if(e.key==='0')resetZoom();else zoomAt(cameraView.zoom*(e.key==='-'?1/1.5:1.5))}
 else if(cameraView.zoom>1&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)&&e.target.tagName!=='BUTTON'){e.preventDefault();cameraView.x+=e.key==='ArrowLeft'?60:e.key==='ArrowRight'?-60:0;cameraView.y+=e.key==='ArrowUp'?60:e.key==='ArrowDown'?-60:0;viewChanged()}
});
try{start();initWorld(cells,W,H,meta,glyphs,fit);request()}catch(err){console.error(err);status.hidden=false;status.textContent='Не удалось запустить рендерер'}
