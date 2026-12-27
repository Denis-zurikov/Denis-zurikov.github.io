import {inspectionVector} from './inspection-motion.js';
import * as THREE from './three.module.min.js';
import {environment} from './portfolio-world-ui.js?v=2';
import {buildLand} from './land-world.js?v=2';

const canvas=document.getElementById('deep-world');
if(canvas)start().catch(e=>console.warn('Living lake:',e));
async function start(){
 const root=document.querySelector('#lower'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const [meta,atlasRaw]=await Promise.all([
  fetch('/living-world/scene.json?v=44').then(r=>r.json()),
  fetch('/living-world/glyphs.bin').then(r=>r.arrayBuffer())]);
 const W=1448,shore=1090,waterDepth=1770,D=shore+waterDepth, G=meta.glyphs, gw=meta.glyphWidth,gh=meta.glyphHeight, ac=16,ar=Math.ceil(G.length/ac),aw=gw*ac,ah=gh*ar;
 const atlas=new Uint8Array(aw*ah),glyphData=new Uint8Array(atlasRaw);
 for(let i=0;i<G.length;i++)for(let y=0;y<gh;y++)atlas.set(glyphData.subarray((i*gh+y)*gw,(i*gh+y+1)*gw),(Math.floor(i/ac)*gh+y)*aw+(i%ac)*gw);
 const cells=[];
 const rnd=(x,y)=>{const a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a)};
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
 const mix=(a,b,t)=>a+(b-a)*t;
 const mixNum=(a,b,t)=>{const u=clamp(t);return mix(a,b,u*.64+(u*u*(3-2*u))*.36)};
 const smooth=(a,b,v)=>{const x=clamp((v-a)/(b-a));return x*x*(3-2*x)};
 const color=(a,b,t)=>a.map((v,i)=>Math.round(mix(v,b[i],t)));
 const addWorld=(x,y,g,c,sz=1,kind=0,cx=0,cy=0,seed=0,aux=0)=>{if(x<-100||x>W+100||y<-40||y>D+70)return;cells.push([x,y,typeof g==='number'?g:Math.max(0,G.indexOf(g)),...c.map(v=>clamp(v,0,255)),sz,kind,cx,cy,seed,aux])};
 // The land and lake now occupy different heights in the same world map.
 buildLand(addWorld,W,shore);
 const landCells=cells.slice();
 const add=(x,y,g,c,sz=1,kind=0,cx=0,cy=0,seed=0,aux=0)=>{
  if(y<-20||y>waterDepth+40)return;
  addWorld(x,y+shore,g,c,sz,kind,cx,cy+shore,seed,aux);
 };
 // Surface: coherent reflected skyline glyphs, not a second skyline or tree.
 for(let y=3;y<325;y+=5.4)for(let x=3;x<W;x+=6.6){
  const n=rnd(x,y),z=y/325,band=.5+.5*Math.sin(y*.17+Math.sin(x*.006)*2);
  const gold=Math.exp(-Math.pow((x-1125-Math.sin(y*.035)*11)/(24+y*.19),2));
  const shine=gold*(1-z*.68)*(.58+.42*band);
  const a=(.66+.34*n)*(1-z*.48);
  const cc=color([20+32*band,83+49*band,83+58*band],[255,205,105],clamp(shine));
  if(n>.24) add(x,y,shine>.3||n>.60?'─':'·',cc.map(v=>v*a),.84+shine*1.05,1,0,0,n);
 }
 // Reflect the actual new landscape, including the observatory windows,
 // rather than reusing the city reflection. All copies are still glyphs.
 for(const c of landCells){
  const [x,y,g,r,gg,b]=c;if(y<390||y>shore-12||Math.max(r,gg,b)<92||rnd(x,y)>.35)continue;
  const depth=clamp((shore-y)/700),n=rnd(x,2*y),k=(1-depth*.60)*(.49+.43*n);
  add(x+(rnd(x,y)-.5)*7,9+depth*278,'─',[r*k,gg*k,b*k],.68+n*.46,1,0,0,n);
 }
 // Descending sunlight, caustics and the quiet depth. Structured fields avoid noisy,
 // independent random characters: light is spatially continuous across the grid.
 for(let y=245;y<waterDepth;y+=7)for(let x=3;x<W;x+=7){
  const n=rnd(x,y),d=smooth(280,waterDepth,y);
  const ray1=Math.exp(-Math.pow((x-(880-(y-245)*.20))/(100+y*.08),2));
  const ray2=Math.exp(-Math.pow((x-(310+(y-245)*.11))/(80+y*.06),2));
  const caustic=Math.pow(.5+.5*Math.sin(x*.024+y*.016+Math.sin(x*.013-y*.015)*1.6),5);
  const light=(ray1*.86+ray2*.55)*(1-d*.57),density=.13+light*.72+caustic*.23;
  if(n>density)continue;
  let cc=color([8,36,45],[55,151,151],clamp(light*.88+caustic*.32));
  cc=color(cc,[10,43,60],d*.28);
  if(n<.025)cc=color(cc,[136,221,173],.38);
  add(x,y,n>.88?'░':n>.68?'∙':'·',cc,.67+n*.30,2,0,0,n);
 }
 // Rock outcrops are distinct silhouettes on the banks, never horizontal seams.
 function rock(cx,cy,rx,ry,seed){
  for(let y=cy-ry;y<cy+ry*.58;y+=5.5)for(let x=cx-rx;x<=cx+rx;x+=5.5){
   const u=(x-cx)/rx,w=(y-cy)/ry,q=u*u+w*w;
   const ridge=1+.09*Math.sin(x*.081+seed)+.10*Math.sin(x*.027+y*.027);
   if(q>ridge||rnd(x,y)<.10)continue;
   const rim=(1-smooth(.64,1.08,q))*.48,top=clamp((1-w)*.5),edge=q>.79&&w<.07;
   const f=.24+top*.57+rim*.20;
   const vein=.5+.5*Math.sin(x*.08+y*.026+Math.sin(y*.038)*1.8);const cc=edge?[103,181,139]:color([17,46,57],[73,140,126],clamp(f*.86+.16*vein));
   add(x,y,edge?'∙':rnd(x,y)>.81?'░':'·',cc,edge?1.09:.86,0);
  }
 }
 rock(2,660,182,154,1);rock(1440,940,255,170,2);
 rock(65,1470,220,180,3);rock(1400,1660,261,175,4);
 rock(10,1690,300,220,5);rock(1290,1720,220,185,6);
 rock(790,1760,270,120,7);rock(335,1770,240,110,8);
 // Individual aquatic stems with tapered leaves. Every stem has a shared anchor
 // so wind bends the plant, rather than randomly shuffling its characters.
 function kelp(x,y,h,seed){
  const bend=(rnd(seed,5)-.5)*.8,steps=Math.round(h/5);
  for(let i=0;i<steps;i++){
   const k=i/steps,yy=y-h*k,xx=x+bend*h*k*k+Math.sin(k*7+seed)*9*k;
   const cc=color([32,113,84],[163,224,110],k*.64+.18);
   add(xx,yy,k<.2?'│':bend<0?'╱':'╲',cc,.80+k*.20,3,x,y,seed,h);
   if(i%5===1&&k>.12){
    const sign=i%2?1:-1,len=(20+18*rnd(i,seed))*(.9-k*.36);
    for(let j=2;j<len;j+=4){
     const u=j/len,px=xx+sign*j,py=yy-j*.58+Math.sin(u*Math.PI)*4;
     add(px,py,sign>0?'╱':'╲',color([43,128,92],[160,216,112],(1-u)*.7),.68,3,x,y,seed,h);
    }
   }
  }
 }
 for(const [x,y,a,count] of [[35,700,110,6],[1390,1010,190,8],[110,1560,165,8],[1330,1980,150,9],[30,2540,215,12],[1350,2700,200,9],[650,2850,210,8],[1040,2855,140,6]]){
  for(let i=0;i<count;i++)kelp(x+(rnd(i,y)-.5)*a,y+(rnd(i,x)-.5)*45,70+rnd(i,y+2)*165,i+y*.01);
 }
 // Real fish silhouettes: scaled body, cheek, eye, dorsal/ventral fins and tail.
 // Every glyph of a fish is animated as one creature, with secondary tail motion.
 function fish(cx,cy,len,dir,seed,palette){
  const half=len*.5,ry=len*.175,step=len>125?5.3:4.7;
  const body=color(palette,[9,38,49],.10);
  for(let y=-ry*1.55;y<=ry*1.4;y+=step)for(let x=-half*1.63;x<=half*1.02;x+=step){
   const u=x/half,v=y/ry;
   const q=((u+.03)/.96)**2+v*v;
   const tail=u<-.72&&u> -1.64+.35*(1-clamp(Math.abs(v)))&&Math.abs(v)<(-u-.69)*1.29+.08;
   const fin=u>-.5&&u<.22&&v<-.65&&v>-(1.26-.65*Math.abs(u+.1));
   const vent=u>-.23&&u<.35&&v>.66&&v<1.17-.7*Math.abs(u-.08);
   if(q>1&&!tail&&!fin&&!vent)continue;
   let ink=body,g='·',sz=.94;
   const border=q>.74&&q<=1;
   if(tail||fin||vent){ink=color(palette,[49,105,110],.33);g=tail?(rnd(x,y)>.37?(y<0?'╱':'╲'):'∙'):'∕'}
   else if(border){ink=color(palette,[238,246,183],y<0?.78:.38);g='∙';sz=1.14}
   else {
    const stripe=.5+.5*Math.sin(x*.16+y*.22+seed),lit=.42+.42*(1-(v+1)*.5)+.20*stripe;
    ink=color([19,64,76],palette,clamp(lit));g=stripe>.82?'░':stripe>.38?'∙':'·'; if(Math.abs(u-.27+v*v*.15)<.045){ink=color(palette,[213,235,191],.55);g='╲'}
   }
   if(Math.hypot(u-.56,v+.18)<.18){ink=[235,236,170];g='•';sz=1.05}
   if(Math.hypot(u-.58,v+.18)<.07){ink=[14,31,34];g='•';sz=1.04}
   add(cx+x*dir,cy+y,g,ink,sz,4,cx,cy,seed,len*dir);
  }
 }
 const aqua=[79,209,187],gold=[235,186,91],green=[121,207,129],blue=[90,176,223];
 fish(374,465,130,1,1,aqua);fish(975,580,105,-1,2,gold);
 fish(1180,800,195,-1,3,aqua);fish(468,1035,176,1,4,green);fish(395,1320,258,1,11,gold);
 fish(850,1530,180,-1,5,blue);fish(390,1480,205,1,6,gold);
 fish(1055,1630,245,-1,7,aqua);fish(680,1690,110,1,8,green);
 for(let j=0;j<3;j++){
  const cy=370+j*480,cx=j%2?520:1010;
  for(let i=0;i<7;i++){
   const x=cx+(rnd(i,j+13)-.5)*300,y=cy+(rnd(i,j+21)-.5)*150;
   fish(x,y,36+rnd(i,j)*41,j%2?1:-1,j*10+i+15,j%2?aqua:gold);
  }
 }
 // Quiet bioluminescent jellyfish: dome rings and streamed tentacles.
 function jelly(cx,cy,r,seed){
  for(let y=-r*.76;y<=r*.18;y+=5)for(let x=-r;x<=r;x+=5){
   const q=(x/r)**2+(y/(r*.77))**2;if(q>1||y>r*.12)continue;
   const edge=q>.79||y>0, rib=Math.abs(Math.sin(x*.20))<.22;
   const cc=edge?[160,231,214]:rib?[75,173,179]:[39,104,121];
   add(cx+x,cy+y,edge?'∙':'·',cc,edge?1.06:.86,6,cx,cy,seed,r);
  }
  for(let j=0;j<7;j++){
   const off=(j-3)*r*.23,len=r*(1.3+rnd(j,seed)*.9);
   for(let y=3;y<len;y+=5){
    const x=off+Math.sin(y*.037+j*.9)*(.10*y+3);
    const cc=color([114,207,194],[25,88,117],y/len);
    add(cx+x,cy+y,j%2?'∕':'·',cc,.83,6,cx,cy,seed,r);
   }
  }
 }
 jelly(1050,1210,59,12);jelly(560,1520,81,18);jelly(1120,1660,53,22);
 // Sun shafts contain coherent glowing streaks, with no jittering noise.
 for(let k=0;k<8;k++){
  const origin=275+k*121, slope=(k-4)*.045;
  for(let y=230;y<1540;y+=6){
   const f=(1-smooth(500,1540,y))*(.48+.52*Math.sin(y*.021+k)**2);
   if(rnd(k,y)>.68)continue;
   const x=origin+slope*(y-230)+Math.sin(y*.012+k)*13;
   add(x,y,'·',[22+31*f,55+71*f,69+71*f],.72,2,0,0,rnd(k,y));
  }
 }
 // Sparse rising bubbles and plankton. Depth controls brightness.
 for(let i=0;i<140;i++){
  const x=rnd(i,12)*W,y=340+rnd(i,14)*1370, n=rnd(i,15);
  add(x,y,n>.83?'∙':'·',color([25,93,105],[146,220,185],n*.68),.85+n*.7,5,x,y,n,0);
 }


 // Submerged architectural remains. Their surfaces, columns and arch are individual atlas glyphs.
 for(let y=1240;y<1770;y+=6)for(let x=650;x<1360;x+=6){
  const n=rnd(x,y),z=y-1500,arch=Math.hypot((x-1040)*.95,(y-1480)*1.12);
  const pier=[768,892,1188,1312].find(px=>Math.abs(x-px)<(y>1695?39:19+4*Math.sin(y*.04)));
  const lintel=y>1400&&y<1437&&x>742&&x<1335&&n>.13;
  const wall=y>1470&&y<1740&&x>950&&x<1130&&n>.81;
  const curved=y<1480&&arch>151&&arch<185&&x>850&&x<1230;
  if((pier!==undefined&&y>1390+55*rnd(pier,4)||lintel||curved||wall)&&n>.12){
    const edge=pier!==undefined&&Math.abs(x-pier)>13;
    add(x,y,edge?'│':n>.75?'░':'·',color([29,64,69],[113,167,137],.28+.57*n),.86,0);
  }
  if(y>1715&&y<1740&&x>710&&x<1360&&n>.32)add(x,y,'─',[76,120,106],.9,0);
 }
 // Embedded lock, with bands of glyph marks.
 for(let a=0;a<Math.PI*2;a+=.075)for(const r of [20,36,55]){
   const x=1040+Math.cos(a)*r,y=1575+Math.sin(a)*r;
   add(x,y,r===20?'·':'∙',r===36?[150,215,154]:[83,141,137],.94,0);
 }

 const size=cells.length;
 const clock=performance.now();
 const geom=new THREE.InstancedBufferGeometry(),quad=new THREE.PlaneGeometry(1,1);
 geom.index=quad.index;geom.attributes.position=quad.attributes.position;geom.attributes.uv=quad.attributes.uv;
 const centers=new Float32Array(size*2),ink=new Float32Array(size*3),extra=new Float32Array(size*4),motion=new Float32Array(size*4);
 cells.forEach((c,i)=>{centers.set(c.slice(0,2),i*2);ink.set(c.slice(3,6).map(x=>x/255),i*3);extra.set([c[2],c[6],c[7],c[10]],i*4);motion.set([c[8],c[9],c[11],0],i*4)});
 for(const [name,value,n] of [['cell',centers,2],['ink',ink,3],['extra',extra,4],['motion',motion,4]])geom.setAttribute(name,new THREE.InstancedBufferAttribute(value,n));
 geom.instanceCount=size;
 const tex=new THREE.DataTexture(atlas,aw,ah,THREE.RedFormat,THREE.UnsignedByteType);tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
 const uni={t:{value:0},view:{value:new THREE.Vector2(W,900)},cameraAt:{value:new THREE.Vector2(W/2,0)},atlas:{value:tex},grid:{value:new THREE.Vector2(ac,ar)},atlasSize:{value:new THREE.Vector2(aw,ah)},night:{value:0},day:{value:0}};
 const material=new THREE.ShaderMaterial({uniforms:uni,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:`
 attribute vec2 cell;attribute vec3 ink;attribute vec4 extra,motion;
 uniform float t,night,day;uniform vec2 view,cameraAt;
 varying vec2 vUV;varying float vGlyph,vAlpha;varying vec3 vInk;
 void main(){
  vec2 p=cell;float kind=extra.z,seed=extra.w,sz=extra.y,a=1.;
  if(kind==1.){p.x+=sin(p.y*.085-t*.9+cell.x*.011)*6.;p.y+=sin(cell.x*.018+t*.56)*1.2;a=.73+.27*sin(cell.y*.19+t*.9+cell.x*.015);}
  else if(kind==2.){a=.69+.31*sin(cell.x*.016+cell.y*.009-t*.36);p.x+=sin(t*.19+cell.y*.007)*2.;}
  else if(kind==3.){float r=clamp((motion.y-cell.y)/max(1.,motion.z),0.,1.);p.x+=sin(t*.82+seed+cell.y*.008)*r*r*13.;}
  else if(kind==4.){float dir=sign(motion.z),len=abs(motion.z);vec2 rel=p-motion.xy;
   float drift=sin(t*.17+seed*.83)*min(95.,len*.72);float tail=smoothstep(.22,.75,-rel.x*dir/max(1.,len));
   p.x+=drift+sin(t*3.1+seed)*tail*4.;p.y+=sin(t*.62+seed)*10.+sin(t*4.1-rel.x*.05+seed)*tail*len*.055;
  }else if(kind==6.){float relY=max(0.,cell.y-motion.y);p.x+=sin(t*.72+seed+relY*.045)*min(15.,relY*.14);p.y+=sin(t*.44+seed)*9.;a=.77+.23*sin(t*.9+seed);}
  else if(kind==7.){p.x+=sin(t*.12+seed*.8)*17.;a=.86+.14*sin(t*.2+seed);}
  else if(kind==8.){a=.64+.36*sin(t*.7+seed*3.1);p.y+=sin(t*.35+seed)*1.3;}
  else if(kind==5.){p.y-=mod(t*(5.+seed*13.)+seed*170.,170.);p.x+=sin(t*.55+seed*33.)*5.;a=.25+.65*sin(3.14159*fract((t*(5.+seed*13.)+seed*170.)/170.));}
  vec2 pos=p+position.xy*vec2(9.8,-9.8)*sz;
  gl_Position=vec4((pos.x-cameraAt.x)/view.x*2.,1.-(pos.y-cameraAt.y)/view.y*2.,0.,1.);
  vUV=uv;vGlyph=extra.x;vAlpha=a;
  vec3 cool=mix(ink,ink*vec3(.68,.92,1.15),night*.8);
  vInk=pow(clamp(mix(cool,cool*vec3(1.09,1.04,1.02),day*.5),0.,1.),vec3(.76));
 }`,
 fragmentShader:`
 uniform sampler2D atlas;uniform vec2 grid,atlasSize;
 varying vec2 vUV;varying float vGlyph,vAlpha;varying vec3 vInk;
 void main(){vec2 tile=vec2(mod(vGlyph,grid.x),floor(vGlyph/grid.x));vec2 dims=atlasSize/grid;
  vec2 texel=(tile*dims+vec2(.5)+(dims-1.)*vec2(vUV.x,1.-vUV.y))/atlasSize;
  float a=texture2D(atlas,texel).r;
  if(a<.018)discard;gl_FragColor=vec4(vInk,a*vAlpha);
 }`});
 let renderer,scene,camera,ctx,drawn=false;
 try{
  renderer=new THREE.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'low-power'});
  renderer.setClearColor(0x020a0c,1);renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene=new THREE.Scene();camera=new THREE.Camera();
  const lightmat=new THREE.ShaderMaterial({uniforms:uni,depthTest:false,depthWrite:false,
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.9,1.);}`,
   fragmentShader:`uniform float t;uniform vec2 view,cameraAt;varying vec2 v;void main(){
    float y=cameraAt.y+(1.-v.y)*view.y;float x=cameraAt.x+(v.x-.5)*view.x;
    float depth=smoothstep(1330.,2860.,y);
    float beam=exp(-pow((x-1125.+(y-1340.)*.16)/(120.+y*.08),2.));
    float b=beam*(1.-depth*.76)*smoothstep(1090.,1490.,y);
    float ray=pow(.5+.5*sin(x*.016+y*.010+sin(y*.006)*.6-t*.09),8.);
    vec3 sky=vec3(.008,.037,.048)+vec3(.025,.010,.005)*exp(-pow((y-460.)/220.,2.));
    vec3 col=mix(sky,mix(vec3(.008,.04,.047),vec3(.011,.026,.043),depth),smoothstep(1010.,1220.,y));
    col+=vec3(.012,.036,.034)*(b+.23*ray*(1.-depth));
    gl_FragColor=vec4(col,1.);}`});
  const lightmesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),lightmat);lightmesh.frustumCulled=false;lightmesh.renderOrder=-10;scene.add(lightmesh);
  let mesh=new THREE.Mesh(geom,material);mesh.frustumCulled=false;scene.add(mesh);
  canvas.glyphSnapshot=()=>renderer.render(scene,camera);
  canvas.dataset.renderer='Three.js / instanced glyphs';canvas.dataset.glyphs=String(size);
 }catch(e){const replacement=canvas.cloneNode();canvas.replaceWith(replacement);renderer=null;ctx=replacement.getContext('2d');replacement.dataset.renderer='Canvas2D fallback';replacement.dataset.glyphs=String(size);}
 let vw=W,vh=900,lastW=0,lastH=0,last=0,cached,prevX=NaN,prevY=NaN,prevW=0,prevGrade=NaN;
 if(ctx){
   cached=document.createElement('canvas');cached.width=W;cached.height=D;const g=cached.getContext('2d');g.fillStyle='#020a0c';g.fillRect(0,0,W,D);g.textAlign='center';g.textBaseline='middle';
   for(const c of cells){g.fillStyle='rgb('+c.slice(3,6).map(Math.round).join(',')+')';g.font=(8*c[6])+'px monospace';g.fillText(G[c[2]],c[0],c[1])}
 }
 let cameraX=W/2,cameraY=0,lastTime=0;
 const fieldCanvas=renderer?canvas:ctx?.canvas;
 if(fieldCanvas)fieldCanvas.glyphField=()=>{
  const s=fieldCanvas.clientWidth/vw,out=[],t=lastTime;
  for(const c of cells){
   let [x,y,g,r,b1,b2,sz,kind,cx,cy,seed,aux]=c;
   if(x<cameraX-vw/2-35||x>cameraX+vw/2+35||y<cameraY-35||y>cameraY+vh+35)continue;
   let a=1;
   if(!renderer){}else if(kind===1){x+=Math.sin(y*.085-t*.9+c[0]*.011)*6;y+=Math.sin(c[0]*.018+t*.56)*1.2;a=.73+.27*Math.sin(c[1]*.19+t*.9+c[0]*.015)}
   else if(kind===2){a=.69+.31*Math.sin(c[0]*.016+c[1]*.009-t*.36);x+=Math.sin(t*.19+c[1]*.007)*2}
   else if(kind===3){let k=clamp((cy-y)/Math.max(1,aux));x+=Math.sin(t*.82+seed+y*.008)*k*k*13}
   else if(kind===4){const dir=Math.sign(aux),len=Math.abs(aux),rx=x-cx,tail=smooth(.22,.75,-rx*dir/Math.max(1,len));x+=Math.sin(t*.17+seed*.83)*Math.min(95,len*.72)+Math.sin(t*3.1+seed)*tail*4;y+=Math.sin(t*.62+seed)*10+Math.sin(t*4.1-rx*.05+seed)*tail*len*.055}
   else if(kind===6){let rel=Math.max(0,y-cy);x+=Math.sin(t*.72+seed+rel*.045)*Math.min(15,rel*.14);y+=Math.sin(t*.44+seed)*9;a=.77+.23*Math.sin(t*.9+seed)}
   else if(kind===7){x+=Math.sin(t*.12+seed*.8)*17;a=.86+.14*Math.sin(t*.2+seed)}
   else if(kind===8){a=.64+.36*Math.sin(t*.7+seed*3.1);y+=Math.sin(t*.35+seed)*1.3}
   else if(kind===5){const v=(t*(5+seed*13)+seed*170)/170;y-=(v%1)*170;x+=Math.sin(t*.55+seed*33)*5;a=.25+.65*Math.sin(Math.PI*(v%1))}
   const night=environment.night||0,day=environment.day||0;
   const color=renderer?[r,b1,b2].map((v,i)=>255*Math.pow(clamp(v/255*(1+([.68,.92,1.15][i]-1)*night*.8)*(1+([1.09,1.04,1.02][i]-1)*day*.5)),.76)):[r,b1,b2];
   const v=inspectionVector(c[0],c[1],seed||rnd(c[0],c[1]),t);
   out.push([(x-cameraX+vw/2)*s,(y-cameraY)*s,G[g],color,9.8*sz*s,a,v[0]*s,v[1]*s,true]);
  }return out;
 };

 function draw(ms){
  requestAnimationFrame(draw);
  if(document.hidden||document.body.classList.contains('in-secret-world')||root.getClientRects().length===0)return;
  const b=root.getBoundingClientRect(),h=innerHeight;
  if(b.top>h||b.bottom<0)return;
  if(ms-last<33)return;last=ms;
  const el=renderer?canvas:ctx?.canvas;if(!el)return;
  const w=el.clientWidth,hh=el.clientHeight;if(!w||!hh)return;
  const mobile=w<700,newVW=mobile?Math.max(650,w*1.6):W;
  vw=newVW;vh=vw*hh/w;
  const room=Math.max(1,b.height-hh);
  const p=clamp(-b.top/room),travel=Math.max(0,D-vh);
  const scroll=clamp(-b.top,0,room);
  const a=document.querySelector('#about').getBoundingClientRect(),l=document.querySelector('#lab').getBoundingClientRect();
  const aScroll=clamp(a.top-b.top-65,1,room*.84),lScroll=clamp(l.top-b.top-65,aScroll+1,room*.96);
  const aY=Math.min(shore*.265,travel*.42),lY=Math.min(shore+180,travel*.76);
  let y=scroll<aScroll?mixNum(0,aY,scroll/aScroll):scroll<lScroll?mixNum(aY,lY,(scroll-aScroll)/(lScroll-aScroll)):mixNum(lY,travel,(scroll-lScroll)/Math.max(1,room-lScroll));
  const focus=1-smooth(.16,.42,Math.abs(p-aScroll/room));
  const x=W/2+(mobile?(-195*focus+95*smooth(.68,1,p)):0);
  const t=reduce.matches?0:(ms-clock)*.001;cameraX=x;cameraY=y;lastTime=t;
  if(w!==lastW||hh!==lastH){
   lastW=w;lastH=hh;const d=Math.min(devicePixelRatio||1,1.35);
   if(renderer){renderer.setPixelRatio(d);renderer.setSize(w,hh,false)}
   else {el.width=Math.round(w*d);el.height=Math.round(hh*d)}
  }
  if(renderer){
   const grade=(environment.night||0)+(environment.day||0)*2;
   if(reduce.matches&&Math.abs(x-prevX)<.3&&Math.abs(y-prevY)<.3&&prevW===el.width&&grade===prevGrade)return;
   prevX=x;prevY=y;prevW=el.width;prevGrade=grade;
   uni.t.value=t;uni.view.value.set(vw,vh);uni.cameraAt.value.set(x,y);uni.night.value=environment.night||0;uni.day.value=environment.day||0;renderer.render(scene,camera);
  }else if(ctx){
   if(Math.abs(x-prevX)<.3&&Math.abs(y-prevY)<.3&&prevW===el.width)return;
   prevX=x;prevY=y;prevW=el.width;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#020a0c';ctx.fillRect(0,0,el.width,el.height);
   const s=el.width/vw;ctx.drawImage(cached,el.width*.5-x*s,-y*s,W*s,D*s);
  }
 }
 requestAnimationFrame(draw);
}
