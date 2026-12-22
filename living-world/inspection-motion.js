// The same radial displacement as the original "Разобрать символы" button.
export function inspectionVector(x,y,seed,t=0){
 const a=seed*6.28318+x*.015+y*.055;
 return [Math.cos(a)*(24+seed*65)+Math.sin(t*.6+seed*17)*12,
         Math.sin(a)*(24+seed*65)+Math.cos(t*.53+seed*13)*12];
}
export const inspectionScale=p=>1+.65*p;
