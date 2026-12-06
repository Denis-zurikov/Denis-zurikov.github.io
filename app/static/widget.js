const start=document.querySelector('#start'),statusLine=document.querySelector('#status'),grid=document.querySelector('#grid');
let host,action,arcade,challenge,worker,expiry;
function send(type,extra={}){if(host)parent.postMessage({type,...extra},host)}
function reset(message){
  clearTimeout(expiry);worker?.terminate();worker=null;challenge=null;
  grid.replaceChildren();document.querySelector('#arcade').replaceChildren();send('fc:clear');
  statusLine.textContent=message;start.textContent='Попробовать снова';start.disabled=false;
}
async function issue(){
  start.disabled=true;statusLine.textContent='Готовим проверку…';
  try{
    const res=await fetch('/v1/challenge',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({origin:host,action})});
    if(!res.ok)throw Error(res.status===429?'Слишком много попыток. Подождите минуту.':'Не удалось начать проверку.');
    challenge=await res.json();
    expiry=setTimeout(()=>reset('Время истекло.'),Math.max(0,challenge.expires*1000-Date.now()));
    statusLine.textContent=challenge.prompt;
    challenge.choices.forEach((choice,i)=>{
      const b=document.createElement('button'),img=document.createElement('img');b.type='button';
      b.setAttribute('aria-label','Изображение '+(i+1));img.alt='';img.src='/v1/image/'+challenge.id+'/'+choice;
      b.append(img);grid.append(b);
      b.onclick=()=>{
        grid.replaceChildren();statusLine.textContent='Вычисляем подтверждение…';
        worker=new Worker('/static/pow.js');
        worker.onerror=()=>reset('Не удалось выполнить вычисление.');
        worker.onmessage=e=>{
          if(!Number.isInteger(e.data)){reset('Не удалось выполнить вычисление.');return}
          worker.terminate();worker=null;
          send('fc:proof',{proof:{id:challenge.id,choice,nonce:e.data}});
          statusLine.textContent='Ответ готов. Отправьте форму.';
        };
        worker.postMessage({id:challenge.id,choice,difficulty:challenge.difficulty});
      };
    });
  }catch(e){reset(e.message)}
}
window.addEventListener('message',e=>{
  if(e.source===parent && e.data?.type==='fc:init'&&!host){
    host=e.origin;action=e.data.action;arcade=e.data.arcade;start.disabled=false;
    send('fc:size',{height:document.querySelector('main').offsetHeight+4});
  }
  const game=document.querySelector('#arcade iframe');
  if(game && e.source===game.contentWindow && e.origin===location.origin && e.data?.type==='fc:game-done'){
    game.remove();issue();
  }
});
start.onclick=()=>{
  if(!arcade){issue();return}
  start.disabled=true;
  const game=document.createElement('iframe');game.title='Капча будущего';game.src='/static/game.html';document.querySelector('#arcade').replaceChildren(game);
};
new ResizeObserver(()=>send('fc:size',{height:document.querySelector('main').offsetHeight+4})).observe(document.querySelector('main'));
parent.postMessage({type:'fc:ready'},'*');
