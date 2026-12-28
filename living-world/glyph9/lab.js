import {inspectionVector} from '../inspection-motion.js';
const $=s=>document.querySelector(s),root=$('#engine-lab'),stage=$('#engine-stage');
if(root&&stage)mountLab();
function mountLab(){
 const W=960,H=480,FW=1536,FH=624,reduce=matchMedia('(prefers-reduced-motion: reduce)'),status=$('#engine-status'),scatterButton=$('#engine-scatter'),rotateButton=$('#engine-rotate'),shapeSelect=$('#engine-shape');
 const modeButtons=[...root.querySelectorAll('[data-engine-mode]')];let mode='model',gen=0,active=false,loading=false,visible=false,raf=0,angle=.24,rx=.96,rotating=false,scatter=0,target=0,drag=null,dirty=true,last=0,shown=0,intervals=[],lastMetric=0,adapter,canvas,frameStart=0,scrolling=false,scrollTimer=0;
 const settings={modelStyle:'ascii',modelPalette:'gradient',modelLight:1,glow:0,zoom:1,panX:0,panY:0,density:1,wipe:0};
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function schedule(){if(active&&visible&&!scrolling&&!document.hidden&&!raf&&!document.body.classList.contains('in-secret-world'))raf=requestAnimationFrame(frame)}
 function invalidate(){dirty=true;schedule()}
 function setControls(){root.dataset.mode=mode;$('#engine-count').textContent=mode==='model'?'3D → глифовая сетка · WebGL2':'190 308 независимых глифов · 3 360 шаблонов';for(const b of modeButtons)b.setAttribute('aria-pressed',String(b.dataset.engineMode===mode));rotateButton.hidden=shapeSelect.hidden=$('#engine-import-label').hidden=mode!=='model';rotateButton.setAttribute('aria-pressed',String(rotating));rotateButton.textContent=rotating?'Остановить':'Вращать';scatterButton.textContent=target?'✳ Собрать':'✳ Разобрать';scatterButton.disabled=loading;$('#engine-hint').textContent=mode==='model'?'Перетащите модель для вращения.':'Полное разрешение 1536 × 624 · те же 190 308 глифов.';}
 function install(c){canvas=c;stage.replaceChildren(c);c.setAttribute('role','img');c.setAttribute('aria-label',mode==='model'?'Объёмная модель из независимых символов':'Реконструкция исходной сцены настоящими глифами');c.style.touchAction='pan-y';
  c.onpointerdown=e=>{if(mode!=='model')return;drag=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId);if(e.pointerType==='mouse')c.style.cursor='grabbing';};
  c.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];angle+=dx*.009;rx=clamp(rx+dy*.009,-Math.PI,Math.PI);drag=[e.clientX,e.clientY];invalidate()};
  c.onpointerup=c.onpointercancel=()=>{drag=null;c.style.cursor='';};
 }
 async function start(next){mode=next;const id=++gen;cancelAnimationFrame(raf);raf=0;active=false;loading=true;adapter?.dispose?.();adapter=null;scatter=target=0;rotating=false;last=shown=0;intervals=[];setControls();status.textContent='Подготовка глифов…';stage.innerHTML='<div class="engine-wait" role="status">Подготовка сцены…</div>';
  try{
   if(next==='model'){
    const [{createModelGPU},{shape,flatten,cpuRaster}]=await Promise.all([import('./model-gpu.js'),import('./model-cpu.js')]);if(id!==gen)return;
    let cols=160,rows=80,cw=W/cols,ch=H/rows;const ramp='·-+×#@';let mesh,gpu=null,ctx,field=null,localCanvas,disposed=false;
    const color=(x,l)=>{const a=clamp(x/W*1.35-.16,0,1),p=.52+.48*l;return [176+5*a,115+140*a,255-146*a].map(v=>Math.round(v*p))};
    const hash=(x,y)=>{let v=Math.imul(x+19,374761393)^Math.imul(y+71,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967296};
    function cpu(){gpu?.dispose();gpu=null;localCanvas=document.createElement('canvas');localCanvas.width=W;localCanvas.height=H;ctx=localCanvas.getContext('2d',{alpha:false});install(localCanvas);if(adapter)adapter.backend='CPU · Z-buffer';invalidate()}
    gpu=createModelGPU(W,H,()=>{if(!disposed&&id===gen)cpu()});
    if(gpu)install(gpu.canvas);else cpu();
    function useModel(m){try{const next=flatten(m);mesh=next;gpu?.set(mesh)}finally{m.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const mat of Array.isArray(o.material)?o.material:[o.material]){if(mat){for(const v of Object.values(mat))if(v?.isTexture)v.dispose();mat.dispose()}}}})}invalidate()}
    function changeShape(){useModel(shape(shapeSelect.value))}
    async function importModel(file){const root=await window.loadLocalGlyphModel(file);if(disposed||id!==gen){root.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.()});return}useModel(root);status.textContent='Модель загружена · '+mesh.triangles.toLocaleString('ru-RU')+' треугольников'}
    // Capture a shaded cell only on actual navigation; GPU animation never reads back each frame.
    function getField(){if(gpu){const cap=gpu.capture();if(!cap)return new Float32Array(cols*rows);const out=new Float32Array(cols*rows);for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const j=((rows-1-y)*cols+x)*4;if(cap.pixels[j+3])out[y*cols+x]=clamp(.20+.80*Math.sqrt(cap.pixels[j]/255),.20,1)}return out}return field||new Float32Array(cols*rows)}
    function collect(){const data=getField(),out=[],r=canvas.getBoundingClientRect(),sx=Math.min(r.width/W,r.height/H),sy=sx,ox=(r.width-W*sx)/2,oy=(r.height-H*sy)/2;for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const lum=data[y*cols+x];if(lum<=0)continue;const seed=hash(x,y),a=seed*Math.PI*2,z=scatter*(30+seed*270),px=(x+.5)*cw+Math.cos(a)*z,py=(y+.5)*ch+Math.sin(a)*z,v=inspectionVector(px,py,seed,0);out.push([px*sx+ox,py*sy+oy,ramp[Math.min(5,Math.floor(lum*6))],color(px,lum),ch*Math.min(sx,sy),1,v[0]*sx,v[1]*sy])}return out}
    function draw(){cols=Math.round(160*settings.density);rows=Math.round(80*settings.density);cw=W/cols;ch=H/rows;try{if(gpu){gpu.draw(cols,rows,rx,angle,settings.zoom*1.35,1.3,0,0,settings,scatter);canvas.glyphField=collect;return}}catch(e){console.warn('3D GPU fallback',e);cpu()}
     field=cpuRaster(mesh,cols,rows,rx,angle,settings.zoom*1.35,1.3,0,0);ctx.fillStyle='#020a0c';ctx.fillRect(0,0,W,H);ctx.font=ch+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
     for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){let lum=field[y*cols+x];if(lum<=0)continue;let seed=hash(x,y),a=seed*Math.PI*2,z=scatter*(30+seed*270),px=(x+.5)*cw+Math.cos(a)*z,py=(y+.5)*ch+Math.sin(a)*z;ctx.fillStyle='rgb('+color(px,lum).join(',')+')';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=settings.glow*6;ctx.fillText(ramp[Math.min(5,Math.floor(lum*6))],px,py)}
     canvas.glyphField=collect;
    }
    adapter={backend:gpu?'WebGL2 · GPU':'CPU · Z-buffer',draw,changeShape,importModel,dispose(){disposed=true;gpu?.dispose()}};changeShape();
   }else{
    const [{loadFitted,drawFitted},{createFittedGPU}]=await Promise.all([import('./fitted.js'),import('./fitted-gpu.js')]);const data=await loadFitted();if(id!==gen)return;
    let gpu=null,ctx,c,worker,ready=false,busy=false,pending=null,alive=true,base;
    function cpu(){gpu?.dispose();gpu=null;c=document.createElement('canvas');c.width=FW;c.height=FH;ctx=c.getContext('2d',{alpha:false});install(c);drawFitted(ctx,data,{density:settings.density});if(adapter)adapter.backend='CPU · Worker';try{worker=new Worker(new URL('./fitted-worker.js',import.meta.url),{type:'module'});worker.onmessage=e=>{if(!alive)return;const m=e.data;if(m.kind==='ready'){ready=true;invalidate()}else if(m.kind==='frame'){busy=false;ctx.putImageData(new ImageData(new Uint8ClampedArray(m.buffer),FW,FH),0,0);base=m.buffer;if(pending!==null){const p=pending;pending=null;post(p)}}else if(m.kind==='error'){ready=false;worker.terminate();worker=null;invalidate()}};worker.onerror=()=>{ready=false;busy=false;worker?.terminate();worker=null;invalidate()};worker.postMessage({kind:'init',meta:data.meta,dict:data.dict,instances:data.instances})}catch{}invalidate()}
    function post(p){if(!ready||busy){pending=p;return}busy=true;const m={kind:'render',settings:{density:settings.density,scatter:p},buffer:base};worker.postMessage(m,base?[base]:[]);base=null}
    try{c=document.createElement('canvas');c.width=FW;c.height=FH;gpu=createFittedGPU(c,data,{onLost:()=>{if(alive&&id===gen){cpu();attachTransition()}}});install(c)}catch{cpu()}
    // This transition callback reconstructs the native glyph scene, never captured raster fragments.
    let transitionCanvas,transitionCtx;
    function attachTransition(){c.glyphTransition=(out,p,r,weight)=>{if(!transitionCanvas){transitionCanvas=document.createElement('canvas');transitionCanvas.width=FW;transitionCanvas.height=FH;transitionCtx=transitionCanvas.getContext('2d',{alpha:false})}drawFitted(transitionCtx,data,{density:settings.density,scatter:Math.max(p,scatter),inspection:p>0});const scale=Math.min(r.width/FW,r.height/FH);out.save();out.globalAlpha=weight;out.drawImage(transitionCanvas,r.left+(r.width-FW*scale)/2,r.top+(r.height-FH*scale)/2,FW*scale,FH*scale);out.restore()}}
    attachTransition();
    adapter={backend:gpu?'WebGL2 · '+(gpu.points?'Points':'Instanced'):'CPU · Worker',draw(){if(gpu){c.style.transform='';c.style.filter='';try{gpu.present({...settings,scatter},null)}catch{cpu();attachTransition()}}else{c.style.transform='scale('+settings.zoom+')';c.style.filter=settings.glow?'drop-shadow(0 0 '+(settings.glow*7)+'px #a9ed6c50)':'';if(ready){if(busy)pending=scatter;else post(scatter)}else drawFitted(ctx,data,{density:settings.density,scatter})}},dispose(){alive=false;worker?.terminate();gpu?.dispose()}};
   }
   if(id!==gen){adapter?.dispose?.();return}active=true;loading=false;setControls();status.textContent=adapter.backend+' · готово';invalidate();
  }catch(e){if(id!==gen)return;console.warn('Glyph Lab',e);loading=false;setControls();stage.innerHTML='<div class="engine-wait">Не удалось загрузить сцену. Выберите режим повторно.</div>';status.textContent='Ошибка инициализации'}
 }
 function frame(now){raf=0;if(!adapter||!active||!visible||scrolling||document.hidden||document.body.classList.contains('in-secret-world'))return;let dt=last?Math.min(.12,(now-last)/1000):1/60;last=now;
  let moving=Math.abs(target-scatter)>.002;let animate=moving||rotating&&!reduce.matches;
  const cap=adapter.backend.startsWith('CPU')?24:60;
  if(shown&&now-shown<1000/cap-2){if(animate||dirty)schedule();return}
  if(moving){scatter=reduce.matches?target:scatter+(target-scatter)*(1-Math.exp(-dt*7));if(Math.abs(target-scatter)<.002)scatter=target;dirty=true}
  if(rotating&&!reduce.matches&&!drag&&!target){angle+=dt*.48;dirty=true}
  if(dirty){adapter.draw();dirty=false;if(shown&&now-shown<250){intervals.push(now-shown);if(intervals.length>12)intervals.shift()}else intervals=[];shown=now;let fps=intervals.length?Math.round(1000/(intervals.reduce((a,b)=>a+b,0)/intervals.length)):0;if(now-lastMetric>300){status.textContent=adapter.backend+(animate&&fps&&!adapter.backend.includes('Worker')?' · '+fps+' FPS':' · готово');lastMetric=now}}
  if(animate)schedule();else{last=0;status.textContent=adapter.backend+' · покой'}
 }
 const ensureModel=async()=>{if(!active&&!loading)await start(mode);return active};
 for(const b of modeButtons)b.onclick=()=>{if(b.dataset.engineMode!==mode||!active&&!loading)start(b.dataset.engineMode)};
 $('#activate-3d')?.addEventListener('click',()=>ensureModel());
 stage.addEventListener('click',e=>{if(!active&&!loading&&e.target.tagName==='CANVAS')ensureModel()});
 async function chooseScatter(next){if(!await ensureModel())return;target=next;setControls();invalidate()}
 scatterButton.onclick=()=>chooseScatter(target?0:1);
 for(const b of root.querySelectorAll('[data-preview-step]'))b.onclick=()=>chooseScatter(b.dataset.previewStep==='scatter'?1:0);
 rotateButton.onclick=async()=>{if(!await ensureModel())return;rotating=!rotating;setControls();invalidate()};
 shapeSelect.onchange=async()=>{if(!active){await ensureModel()}else adapter?.changeShape?.()};$('#engine-import').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(!await ensureModel()||!adapter?.importModel)throw Error('Сначала дождитесь загрузки 3D-режима');await adapter.importModel(file)}catch(err){status.textContent=String(err.message||err);console.warn('3D import:',err)}finally{e.target.value=''}};
 for(const k of ['density','glow','zoom']){$('#engine-'+k).oninput=async e=>{settings[k]=+e.target.value/100;$('#'+k+'-value').textContent=e.target.value+'%';if(!active&&!loading)await ensureModel();invalidate()}}
 const watcher=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){if(active)invalidate()}else{cancelAnimationFrame(raf);raf=0;last=0}},{rootMargin:'0px'});watcher.observe(root);
 addEventListener('scroll',()=>{scrolling=true;cancelAnimationFrame(raf);raf=0;last=0;clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{scrolling=false;if(active)invalidate()},130)},{passive:true});
 addEventListener('world:visibility',()=>{if(!document.body.classList.contains('in-secret-world'))invalidate()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;last=0}else invalidate()});
 addEventListener('pagehide',e=>{if(!e.persisted){watcher.disconnect();adapter?.dispose?.()}});
}
