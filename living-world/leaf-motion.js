/* Hand-picked clusters already present in the authored glyph map.
   Only their positions/opacity are animated; the underlying map is unchanged. */
const groups=[
 {box:[207,155,229,166],delay:0,period:16,drop:150},
 {box:[351,176,378,187],delay:3.0,period:19,drop:160},
 {box:[314,187,330,203],delay:1.6,period:17,drop:145},
 {box:[181,187,192,198],delay:5.0,period:18,drop:135},
 {box:[101,219,122,230],delay:2.1,period:20,drop:130},
 {box:[346,230,362,241],delay:6.2,period:18.5,drop:110}
];
const clamp=(v)=>Math.max(0,Math.min(1,v));
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
export function bindLeaves(cells){
 let count=0;
 for(const a of groups){
  const [x0,y0,x1,y1]=a.box;
  const members=cells.filter(c=>(c.layer===0||c.layer===4)&&c.x>=x0&&c.x<=x1&&c.y>=y0&&c.y<=y1&&c.g2>40&&c.g2>c.r*.76&&c.g2>c.b*1.35);
  if(!members.length)continue;
  const x=members.reduce((s,c)=>s+c.x,0)/members.length,y=members.reduce((s,c)=>s+c.y,0)/members.length;
  for(const c of members){c.leaf={x,y,delay:a.delay,period:a.period,drop:a.drop};c.layer=7;count++}
 }
 // Render the falling leaf clusters above the static sky, never as a duplicate overlay.
 cells.sort((a,b)=>(a.layer===7?1:0)-(b.layer===7?1:0));
 return count;
}
export function moveLeaf(c,t){
 const a=c.leaf,local=Math.max(0,t-a.delay),u=(local/a.period)%1,phase=a.x*.033;
 const rot=.20*(Math.sin(u*11+phase)-Math.sin(phase));
 const flutter=1-.23*(.5+.5*Math.sin(u*24+phase))*smooth(0,.12,u);
 const dx=(c.x-a.x)*flutter,dy=c.y-a.y,co=Math.cos(rot),si=Math.sin(rot);
 const wind=25*(Math.sin(u*9+phase)-Math.sin(phase))+22*u;
 const fall=a.drop*(.72*u+.28*u*u);
 const alpha=(local<a.period?1:smooth(0,.085,u))*(1-smooth(.79,1,u));
 return [a.x+dx*co-dy*si+wind,a.y+dx*si+dy*co+fall,c.scale,alpha];
}
