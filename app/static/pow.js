onmessage=async({data:{id,choice,difficulty}})=>{
  const enc=new TextEncoder(), prefix=id+':'+choice+':';
  for(let base=0;base<0xffffffff-32;base+=32){
    const results=await Promise.all(Array.from({length:32},(_,i)=>crypto.subtle.digest('SHA-256',enc.encode(prefix+(base+i)))));
    for(let i=0;i<results.length;i++){
      const bytes=new Uint8Array(results[i]);
      let n=0;while(n<difficulty && ((n%2?bytes[n>>1]&15:bytes[n>>1]>>4)===0))n++;
      if(n===difficulty){postMessage(base+i);return}
    }
  }
  postMessage(null);
};
