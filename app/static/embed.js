(() => {
  const base = new URL(document.currentScript.src).origin;
  if (customElements.get('future-captcha')) return;
  customElements.define('future-captcha', class extends HTMLElement {
    connectedCallback() {
      const field = document.createElement('input');
      field.type = 'hidden'; field.name = 'future_captcha';
      const frame = document.createElement('iframe');
      frame.title = 'Проверка пользователя';
      frame.src = base + '/widget';
      frame.style.cssText = 'display:block;border:0;width:100%;max-width:510px;height:120px';
      this.replaceChildren(field, frame);
      const action = this.getAttribute('action') || 'contact';
      this.ctrl = new AbortController();
      const options = {signal:this.ctrl.signal};
      this.reset = () => {field.value=''; frame.src=base+'/widget'};
      window.addEventListener('message', e => {
        if(e.origin!==base || e.source!==frame.contentWindow || !e.data)return;
        switch(e.data.type){
          case 'fc:ready':
            field.value='';
            frame.contentWindow.postMessage({type:'fc:init',action,arcade:this.hasAttribute('arcade')},base);
            break;
          case 'fc:size': frame.style.height=Math.max(95,Math.min(950,Number(e.data.height)||120))+'px';break;
          case 'fc:proof': field.value=JSON.stringify(e.data.proof);this.dispatchEvent(new Event('change',{bubbles:true}));break;
          case 'fc:clear': field.value='';break;
        }
      },options);
      this.closest('form')?.addEventListener('reset',this.reset,options);
    }
    disconnectedCallback(){this.ctrl?.abort()}
  });
})();
