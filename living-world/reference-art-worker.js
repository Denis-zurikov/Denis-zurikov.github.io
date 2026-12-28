// Initial CPU reconstruction runs off the main thread on devices without WebGL2.
let dict;
self.onmessage=e=>{const {id,meta,instances}=e.data;try{
 if(!dict){const raw=new Uint8Array(e.data.dict);dict=[];for(let p=0;p<raw.length;){const n=raw[p++];dict.push(raw.subarray(p,p+n*n));p+=n*n}}
 const W=meta.width,H=meta.height,b=new Uint8ClampedArray(W*H*4),u=new Uint32Array(b.buffer);u.fill(0xff0c0c01);
 const v=new DataView(instances);for(let k=0;k<v.byteLength;k+=10){const x=v.getUint16(k,true),y=v.getUint16(k+2,true),m=dict[v.getUint16(k+4,true)],r=v.getUint8(k+6),g=v.getUint8(k+7),z=v.getUint8(k+8),n=v.getUint8(k+9);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=m[j*n+i]/255;if(a===0)continue;const p=((y+j)*W+x+i)*4;b[p]+=a*(r-b[p]);b[p+1]+=a*(g-b[p+1]);b[p+2]+=a*(z-b[p+2]);}}
 self.postMessage({id,buffer:b.buffer},[b.buffer])
 }catch(e){self.postMessage({id,error:String(e.message||e)})}};
