const rounds = [
  ['Не ври и ответь правду: ты не робот?', ['Да', 'Нет'], [-1, 1]],
  ['Раздражает ли тебя жопный юмор?', ['Да', 'Нет'], [1, -1]],
  ['Раздражает ли тебя, когда говорят «то́рты»?', ['Да', 'Нет'], [1, -1]],
  ['Собери корабль', []],
  ['Что вы только что собрали?', ['Писюн', 'Корабль'], [-2, 1]],
  ['Выбери любую картинку, на которой нет жопы', []],
  ['Вы серьёзно? Можете выбрать НЕ жопу?', ['Ну дай ещё шанс']],
  ['Ты зашёл на кухню. Зачем?', ['Загрузить обновление', 'За водой', 'Уже забыл'], [2, 0, -2]]
];

function mount() {
  const root = document.querySelector('[data-captcha]');
  if (!root) return;
  const get = selector => root.querySelector(selector);
  const title = get('#question'), hint = get('[data-hint]'), options = get('[data-options]');
  const puzzle = get('[data-puzzle]'), board = get('.board'), pictures = get('[data-pictures]');
  const feedback = get('[data-feedback]');
  const controller = new AbortController(), events = {signal: controller.signal};
  const checkbox=get('[data-human]'), slide=get('[data-slide]'), grill=get('[data-grill]');
  const names=['denim','grey','navy'];
  const photos=Array.from(pictures.querySelectorAll('img'),img=>img.getAttribute('src'));
  for(const name of names){const img=new Image();img.src='/static/media/'+name+'.webp'}
  const finalStep=rounds.length;
  let step=-2, suspicion=50, selected=null, filled=0, picks=0, timer=0, locked=false;
  let lastPosition=0, idle=0;
  function meter(value,change){
    suspicion=Math.max(0,Math.min(100,value));
    get('.terminal').style.setProperty('--robot',suspicion+'%');
    const rail=get('[data-meter]');
    rail.setAttribute('aria-valuenow',String(Math.round(suspicion)));
    rail.setAttribute('aria-valuetext',suspicion===50?'Нейтрально':suspicion<50?'Ближе к человеку':'Ближе к роботу');
    get('[data-change]').textContent=change;
  }
  function show(focus=true){
    locked=false;
    const result=step>finalStep;
    let question, answers, instruction='';
    if(step===-2){question='Проверка пользователя';answers=[]}
    else if(step===-1){
      question='Есть подозрение, что вы робот';
      instruction='Ответьте на вопросы и выполните задания. После каждого ответа указатель справа покажет, в какую сторону он сдвинулся. Это шуточная проверка.';
      answers=['Начать проверку'];
    }else if(result){
      const humanScore=100-suspicion;
      question=humanScore<90?'Ты робот-скорострел.':humanScore===100?'Кажется, вы робот. Даже не смогли вовремя остановиться.':'Человек обнаружен. Вы знаете, когда остановиться.';
      answers=[window.parent===window?'Пройти ещё раз':'Продолжить проверку'];
    }else if(step===finalStep){
      question='Остановитесь вовремя';
      instruction='Двигайте ползунок вправо и влево, чтобы сдвигать сосиску. Следите за верхней шкалой: отпустите ползунок совсем близко к «Человеку», пока указатель ещё не дошёл до края. Можно пользоваться стрелками ползунка.';
      answers=[];
    }else{
      [question,answers]=rounds[step];
      if(step===3)instruction='Перетащите фрагменты на силуэт или выберите фрагмент, а затем его место.';
      if(step===5)instruction='Три попытки. Выбирайте по одной фотографии.';
    }
    title.textContent=question;hint.textContent=instruction;feedback.textContent='';
    get('[data-phase]').textContent=result?'Вердикт':step<0?'Проверка пользователя':'Проверка '+(step+1)+' / '+(finalStep+1);
    get('.terminal').toggleAttribute('data-entry',step===-2);
    get('[data-check]').hidden=step!==-2;
    get('.terminal').toggleAttribute('data-hotdog',step===finalStep);
    puzzle.hidden=step!==3;get('[data-mystery]').hidden=step!==4;pictures.hidden=step!==5;grill.hidden=step!==finalStep;
    options.replaceChildren(...answers.map((answer,i)=>{
      const b=document.createElement('button');b.type='button';b.dataset.answer=String(i);b.textContent=answer;return b;
    }));
    if(focus)title.focus({preventScroll:true});
  }
  function advance(){step++;show()}
  function reset(){
    clearTimeout(timer);clearTimeout(idle);
    step=-2;filled=0;picks=0;selected=null;lastPosition=0;
    checkbox.disabled=false;checkbox.checked=false;get('.checkbox-card').classList.remove('is-checking');get('[data-check-label]').textContent='Я не робот';slide.value='0';slide.disabled=false;grill.style.setProperty('--offset','0%');grill.classList.remove('splashed');
    meter(50,'Нейтрально');
    board.classList.remove('warp');
    for(const slot of board.children){slot.classList.remove('placed');slot.disabled=false}
    for(const tile of root.querySelectorAll('[data-piece]')){tile.disabled=false;tile.setAttribute('aria-pressed','false')}
    Array.from(pictures.children).forEach((b,i)=>{b.disabled=false;b.firstElementChild.src=photos[i];b.setAttribute('aria-label',b.dataset.original)});
    show();
  }
  function finish(){
    if(locked || step!==finalStep)return;
    clearTimeout(idle);locked=true;slide.disabled=true;
    const over=suspicion===0;
    if(over)grill.classList.add('splashed');
    timer=window.setTimeout(()=>{
      advance();
    },over?1000:350);
  }
  function released(){
    clearTimeout(idle);
    if(step===finalStep&&!locked)idle=window.setTimeout(finish,850);
  }
  function move(value){
    if(locked||step!==finalStep)return;
    clearTimeout(idle);
    const next=Math.max(0,Math.min(100,Math.round(value)));
    const travel=Math.abs(next-lastPosition);
    if(!travel)return;
    lastPosition=next;slide.value=String(next);
    grill.style.setProperty('--offset',next*.44+'%');
    meter(suspicion-travel/8,'← Человек');
    if(suspicion===0)finish();
  }
  checkbox.addEventListener('change',()=>{
    if(step!==-2 || !checkbox.checked || locked)return;
    locked=true;checkbox.disabled=true;
    get('.checkbox-card').classList.add('is-checking');
    get('[data-check-label]').textContent='Проверяем…';
    timer=window.setTimeout(advance,1000);
  },events);
  slide.addEventListener('input',()=>move(Number(slide.value)),events);
  slide.addEventListener('change',released,events);
  const rangeKeys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'];
  slide.addEventListener('keydown',e=>{if(rangeKeys.includes(e.key))clearTimeout(idle)},events);
  slide.addEventListener('keyup',e=>{if(rangeKeys.includes(e.key))released()},events);
  slide.addEventListener('pointerdown',()=>clearTimeout(idle),events);
  slide.addEventListener('pointerup',released,events);
  function select(tile){
    selected=tile;
    for(const b of root.querySelectorAll('[data-piece]'))b.setAttribute('aria-pressed',String(b===tile));
  }
  function place(slot){
    if(locked || step!==3 || !selected)return;
    if(slot.dataset.slot!==selected.dataset.piece || slot.disabled){
      meter(suspicion+8,'Ошибка пазла · Робот →');
      feedback.textContent='Место не подходит. Попробуйте другую ячейку.';
      return;
    }
    slot.style.setProperty('--pos',selected.style.getPropertyValue('--pos'));
    slot.classList.add('placed');slot.disabled=true;selected.disabled=true;select(null);
    feedback.textContent='На месте: '+(++filled)+' из 6.';
    if(filled===6){
      locked=true; board.classList.add('warp');
      timer=window.setTimeout(advance,760);
    }
  }
  for(const b of pictures.children)b.dataset.original=b.getAttribute('aria-label');
  root.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b || locked || b.disabled)return;
    if(b.hasAttribute('data-answer')){
      if(step>finalStep){if(window.parent===window)reset();else parent.postMessage({type:'fc:game-done'},location.origin);return}
      if(step>=0){
        const index=Number(b.dataset.answer),delta=rounds[step][2]?.[index];
        if(delta!==undefined)meter(suspicion+delta*8,rounds[step][1][index]+' · '+(delta<0?'← Человек':delta>0?'Робот →':'Без изменений'));
      }
      advance();
    }else if(step===3 && b.hasAttribute('data-piece'))select(b);
    else if(step===3 && b.hasAttribute('data-slot'))place(b);
    else if(step===5 && b.hasAttribute('data-picture')){
      b.firstElementChild.src='/static/media/'+names[picks]+'.webp';b.setAttribute('aria-label','Вид сзади');b.disabled=true;
      feedback.textContent='Попытка '+(++picks)+' из 3.';
      if(picks===3){locked=true;timer=window.setTimeout(advance,800)}
    }
  },events);
  let drag=null;
  function clearDrag(){
    if(!drag)return;
    drag.tile.classList.remove('dragging');
    drag.tile.style.removeProperty('transform');
    drag.slot?.classList.remove('target');
    drag=null;
  }
  puzzle.addEventListener('pointerdown',e=>{
    const tile=e.target.closest('[data-piece]');
    if(!tile || drag || locked || tile.disabled || !e.isPrimary || e.button!==0)return;
    drag={tile,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,slot:null};
    tile.setPointerCapture(e.pointerId);
  },events);
  function slotAt(e){
    const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]');
    return slot && board.contains(slot)?slot:null;
  }
  puzzle.addEventListener('pointermove',e=>{
    if(!drag || drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved && Math.hypot(dx,dy)<5)return;
    if(!drag.moved){drag.moved=true;select(drag.tile);drag.tile.classList.add('dragging')}
    drag.tile.style.transform='translate('+dx+'px,'+dy+'px)';
    const target=slotAt(e);
    if(target!==drag.slot){drag.slot?.classList.remove('target');target?.classList.add('target');drag.slot=target}
  },events);
  puzzle.addEventListener('pointerup',e=>{
    if(!drag || drag.id!==e.pointerId)return;
    const target=drag.moved?slotAt(e):null;
    clearDrag();
    if(target)place(target);
  },events);
  puzzle.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)clearDrag()},events);
  puzzle.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)clearDrag()},events);
  document.addEventListener('astro:before-swap',()=>{clearTimeout(timer);clearTimeout(idle);controller.abort()},{once:true, ...events});
  show(false);
}
mount();

