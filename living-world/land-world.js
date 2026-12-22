// The highland chapter and its observatory share the same glyph atlas as the lake.
// All contours, foliage, architecture and lighting are generated as colored symbols.
export function buildLand(add,W,shore){
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*clamp(t)));
 const hash=(x,y)=>{const a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a)};
 const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
 const dark=[8,29,33],green=[91,177,103],teal=[60,157,157],warm=[244,185,87],cream=[234,232,174];
 const put=(x,y,c,g='·',s=.86,k=0,cx=0,cy=0,seed=0,au=0)=>add(x,y,g,c,s,k,cx,cy,seed,au);
 function line(x1,y1,x2,y2,c,g='·',s=.95,step=5){
  const n=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)/step));
  for(let i=0;i<=n;i++)put(x1+(x2-x1)*i/n,y1+(y2-y1)*i/n,c,g,s);
 }
 function ellipse(cx,cy,rx,ry,c,g='·',s=1,a=0,b=6.284){
  for(let u=a;u<=b;u+=4.5/Math.max(rx,ry))put(cx+rx*Math.cos(u),cy+ry*Math.sin(u),c,g,s);
 }
 // Evening sky, little stars and thin moving cloud shelves.
 for(let i=0;i<122;i++){
  const x=hash(i,10)*W,y=35+hash(i,15)*450;
  if(hash(i,17)>.56)put(x,y,mix([47,104,121],cream,hash(i,18)*.72),i%13===0?'✦':'·',i%13===0?1.5:.7,8,0,0,i);
 }
 for(const [cx,cy,rx,ry,seed] of [[255,142,210,47,1],[1080,110,220,53,2],[810,315,200,43,3],[130,380,155,30,4]]){
  for(let y=cy-ry;y<cy+ry*.75;y+=5.5)for(let x=cx-rx;x<=cx+rx;x+=6){
   const u=(x-cx)/rx,v=(y-cy)/ry;
   const top=-Math.sqrt(Math.max(0,1-u*u))*(.48+.38*Math.sin(x*.021+seed)**2+.18*Math.sin(x*.057)**2);
   if(v<top||v>.3+.18*Math.sin(x*.025)||hash(x,y)<.16)continue;
   const rim=1-smooth(top,top+.28,v),f=(.14+.56*rim)*(1-smooth(.06,.68,v));
   put(x,y,mix([13,49,60],[162,205,202],f),hash(x,y)>.8?'∙':'·',.72+rim*.22,7,0,0,seed);
  }
 }
 // Moon cratered in small, square cells, its warm edge against the night sky.
 const moonX=1125,moonY=407,moonR=43;
 for(let y=-moonR;y<=moonR;y+=4.6)for(let x=-moonR;x<=moonR;x+=4.6){
  const r=Math.hypot(x,y)/moonR;if(r>1)continue;
  const crater=.45+.40*Math.sin(x*.18+Math.sin(y*.19)*1.5)*Math.cos(y*.15);
  put(moonX+x,moonY+y,mix([218,99,51],[255,226,137],clamp(.45+crater*.52)),r>.88?'∙':crater>.53?'░':'·',1.09);
 }
 // Jagged mountain ridges; each layer is occluded by the ridge in front of it.
 const points1=[[0,433],[100,360],[165,385],[254,268],[296,301],[365,345],[420,312],[480,391],[590,385],[680,306],[727,337],[790,400],[914,318],[985,270],[1040,343],[1100,307],[1200,410],[1290,318],[1360,355],[1448,300]];
 const points2=[[0,578],[100,514],[205,458],[285,500],[380,438],[470,510],[550,480],[645,530],[770,440],[850,485],[935,430],[1030,510],[1120,470],[1210,525],[1350,405],[1448,475]];
 function ridge(points,x){for(let i=1;i<points.length;i++)if(x<=points[i][0])return points[i-1][1]+(points[i][1]-points[i-1][1])*(x-points[i-1][0])/(points[i][0]-points[i-1][0]);return points.at(-1)[1]}
 function structure(x,y){const u=(x-472)/172,v=(y-573)/156;return (v<0&&u*u+v*v<1.025)||(y>=573&&y<=782&&Math.abs(u)<1.07)}
 function hill(x){return 830-108*Math.exp(-(((x-470)/280)**2))-94*Math.exp(-(((x-1250)/230)**2))+18*Math.sin(x*.014)+10*Math.sin(x*.033)}
 for(let x=0;x<W;x+=6){
  const r1=ridge(points1,x)+6*Math.sin(x*.039)+4*Math.sin(x*.11),r2=ridge(points2,x)+6*Math.sin(x*.06),r3=hill(x);
  for(let y=r1;y<r2;y+=5.7){
   if(structure(x,y))continue;
   const d=y-r1,fold=.5+.5*Math.sin(x*.04+y*.025+Math.sin(x*.014)*3);
   const v=clamp(.72*Math.exp(-d/85)+fold*.29);
   if(hash(x,y)<.15)continue;
   put(x,y,mix([13,39,58],[139,178,180],v),d<8?'∙':fold>.8?'░':'·',d<8?1.05:.75);
  }
  for(let y=r2;y<r3;y+=5.6){
   if(structure(x,y))continue;
   const d=y-r2,fold=.5+.5*Math.sin(x*.027-y*.017+Math.sin(x*.031)*2);
   const v=clamp(.65*Math.exp(-d/99)+fold*.22);
   if(hash(x,y)<.16)continue;
   put(x,y,mix([5,38,42],[89,147,129],v),d<7?'∙':'·',d<7?1.03:.78);
  }
  // Observatory hill, dense but textured, highlighted along its upper edge.
  for(let y=r3;y<shore-18;y+=5.8){
   if(structure(x,y))continue;
   const d=y-r3,fade=1-smooth(shore-80,shore-12,y);
   const bands=.5+.5*Math.sin(x*.04+Math.sin(y*.027)*2+y*.042);
   const light=clamp(.72*Math.exp(-d/90)+.30*bands)*fade;
   if(hash(x,y)<.19)continue;
   put(x,y,mix(dark,green,light),d<8?'∙':bands>.83?'░':'·',d<8?1.15:.8);
  }
 }
 // Scattered slender cypresses; clusters frame the architecture, not the text.
 function tree(x,y,h,w,seed){
  for(let yy=y-h;yy<y;yy+=5)for(let xx=x-w;xx<x+w;xx+=5){
   const f=(yy-y+h)/h,r=w*(Math.sin(Math.PI*f)**.53)*(.65+.25*Math.sin(f*13+seed)**2);
   if(Math.abs(xx-x)>r||hash(xx,yy)<.22)continue;
   const lit=clamp(.35+.35*(1-(xx-x)/w)+.20*Math.sin(yy*.08+seed));
   put(xx,yy,mix([14,57,43],[126,194,92],lit),'·',.87);
  }
  line(x,y-h*.13,x,y+11,[111,134,74],'│',.75);
 }
 for(const [x,y,h,w] of [[62,829,125,24],[100,845,89,20],[189,812,113,22],[258,785,100,21],[760,828,84,17],[1180,800,128,26],[1300,815,182,32],[1370,836,115,22],[1415,810,165,32]])tree(x,y,h,w,x*.1);
 // The observatory sits on a raised foundation. Cylindrical masonry with
 // warm glass windows, projected ellipses, ribs and the open telescope slit.
 const cx=472, base=760,rx=166,ry=156, roof=573,side=172;
 // masonry foundation tiers and dark silhouette behind the observatory
 for(let y=roof-ry-4;y<=base+22;y+=5)for(let x=cx-side-14;x<=cx+side+14;x+=5){
  const u=(x-cx)/rx, v=(y-roof)/ry;
  const dome=v<=0&&u*u+v*v<=1;
  const wall=y>=roof&&y<=base&&Math.abs(x-cx)<side;
  const footing=y>base&&Math.abs(x-cx)<side+14;
  if(!dome&&!wall&&!footing)continue;
  // Dark cells form a solid occlusion over the distant landscape.
  put(x,y,[3,15,20],'░',1.18);
 }
 // Dome shell with gently curved meridian ribs. The sun-facing edge is gold.
 for(let y=roof-ry;y<=roof;y+=4.5)for(let x=cx-rx;x<=cx+rx;x+=4.5){
  const u=(x-cx)/rx,v=(y-roof)/ry,q=u*u+v*v;if(q>1)continue;
  const width=Math.sqrt(Math.max(.002,1-v*v)),ang=Math.asin(clamp(u/width,-1,1));
  const meridian=1-smooth(.025,.075,Math.abs(Math.sin(ang*7+v*.035)));
  const ring=1-smooth(.035,.095,Math.abs(Math.sin(v*18)));
  const edge=smooth(.82,.99,q);
  const slit=u>-.06&&u<.24&&v<-.04&&v>-.93;
  if(slit){put(x,y,[7,20,23],'·',.8);continue}
  const lit=clamp(.47-.23*u+.25*meridian+.16*ring+.32*edge);
  const tint=u<.02?mix([38,64,61],warm,lit):mix([8,47,62],teal,lit);
  put(x,y,tint,edge>.6?'∙':meridian>.6?'│':ring>.6?'─':'·',edge>.6?1.08:.87);
 }
 ellipse(cx,roof,rx,ry,cream,'∙',1.1,Math.PI,Math.PI*2);
 // slit borders follow dome curvature, telescope tube/eyepiece.
 for(let y=roof-ry*.92;y<roof-6;y+=5){
  const w=Math.sqrt(1-((y-roof)/ry)**2);
  put(cx-rx*.055*w,y,warm,'│',1.1);put(cx+rx*.25*w,y,cream,'│',1.04);
 }
 // telescope points toward the moon; solid inner tube with bright brass rims.
 const scope=[[cx-28,roof-28],[cx+53,roof-106],[cx+68,roof-96],[cx-14,roof-17]];
 for(let y=roof-110;y<roof-11;y+=4.7)for(let x=cx-35;x<cx+72;x+=4.7){
  const vec=[81,-78],px=x-(cx-28),py=y-(roof-28),t=(px*vec[0]+py*vec[1])/(81*81+78*78),d=Math.abs(px*vec[1]-py*vec[0])/Math.hypot(...vec);
  if(t<0||t>1||d>11)continue;put(x,y,mix([82,65,41],warm,1-d/17),'·',1.05);
 }
 line(...scope[0],...scope[1],warm,'╱',1.15);line(...scope[2],...scope[3],cream,'╱',1.1);
 line(...scope[1],...scope[2],cream,'·',1.15);line(cx-24,roof-20,cx-45,roof+6,warm,'╲',1);
 // Cylindrical facade with projected vertical mullions, three warm lit windows.
 for(let y=roof+12;y<=base;y+=4.8)for(let x=cx-side;x<=cx+side;x+=4.8){
  const u=(x-cx)/side,curve=19*(1-Math.sqrt(Math.max(0,1-u*u)));
  const v=y-roof-12+curve,shade=clamp(.32-.16*u);
  const phase=(Math.asin(clamp(u,-1,1))+Math.PI/2)*4.7;
  const pane=Math.abs((phase%Math.PI)-Math.PI/2)<.68;
  const lit=pane&&v>37&&v<118;
  const mull=Math.abs((phase%Math.PI)-Math.PI/2)<.09;
  const row= v%16<2.8;
  const color=lit?mix([121,77,39],[255,216,125],mull?.18:.84):mix([12,36,37],[98,138,117],shade+(row?.13:0));
  put(x,y,color,lit?(mull?'│':'░'):row?'─':'·',lit?1.06:.86);
 }
 // Distinct cornices and railings with vertical supports.
 for(const [yy,ww,rr] of [[roof+3,rx+7,10],[roof+15,rx+14,11],[roof+26,rx+19,13],[base-4,side+11,16],[base+14,side+24,15]]){
  ellipse(cx,yy,ww,rr,mix(teal,cream,.49),'─',1.02,0,Math.PI);
 }
 for(let x=cx-side-14;x<cx+side+15;x+=16){
  const u=(x-cx)/(side+18),dy=Math.sqrt(Math.max(0,1-u*u))*12;
  line(x,base-29+dy,x,base-5+dy,[149,176,112],'│',.83,6);
 }
 ellipse(cx,base-27,side+20,13,[153,186,128],'─',1.06,0,Math.PI);
 // The stone staircase winds down the hillside toward the lake. Lanterns
 // cast local warm light and punctuate the stepped perspective.
 for(let i=0;i<33;i++){
  const y=base+25+i*7.8,x=cx+96+i*6.4,w=76+i*.85;
  line(x-w*.5,y,x+w*.5,y,mix([55,94,77],cream,.39+i*.008),'─',.98,5);
  line(x-w*.49,y+2,x+w*.48,y+2,[40,75,60],'·',.8,6);
  if(i%8===1){
   line(x-w*.6,y,x-w*.6,y-23,[110,148,95],'│',.95);
   put(x-w*.6,y-25,[255,224,130],'✦',1.65,8,0,0,i);
   for(let j=0;j<7;j++)put(x-w*.6+(hash(i,j)-.5)*30,y-25+(hash(j,i)-.5)*20,[160,113,52],'·',.65);
  }
 }
 // One shore: narrow grass tips, rocks and flickering fireflies. No band repeats.
 for(let i=0;i<850;i++){
  const x=hash(i,41)*W,ground=shore-42+15*Math.sin(x*.017)+10*Math.sin(x*.038),y=ground+(hash(i,42)-.5)*35;
  if(x>620&&x<835)continue;
  put(x,y,mix([45,103,54],[174,216,92],hash(i,45)),'╱',.7+hash(i,43)*.45,3,x,y+32,i*.07,32);
 }
 for(let i=0;i<24;i++){
  const x=hash(i,70)*W,y=shore-50-hash(i,71)*115;
  put(x,y,[171,240,94],'✦',.85+hash(i,72)*.7,8,0,0,i);
 }
 return {cx,roof,base,shore};
}
