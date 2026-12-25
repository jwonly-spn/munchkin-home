import {bigWindowOpen, SETTLE_MS} from '../../startup-gate.js';

// 본 창에서만 표시한다. 다른 안내·설정·방송이 끝날 때까지 기다린다.
export function operatorMessages(ctx, host=window.studioWindow, now=Date.now) {
  if (!host?.opMessages) return () => {};
  let active, checking=false, valid=false, revision=0, next=now()+SETTLE_MS+1000;
  const later=new Set();
  const busy=()=>!valid || !ctx.connected || ctx.leaving || ctx.starting || ctx.bot?.remote ||
    ctx.state?.independent?.live?.busy || ctx.state?.startInProgress || ctx.state?.updateReserved ||
    ctx.state?.broadcast?.liveId || ctx.state?.broadcast?.state!=='idle';
  const blocked=()=>busy() || ctx.setupPending || document.hidden || bigWindowOpen() ||
    document.querySelector('.svp-mark,.muBye') || ctx.saving ||
    document.activeElement?.matches('input,textarea,[contenteditable=true]');
  host.onOpMessages?.(()=>{
    revision++;
    active?.close();
    next=0;
  });
  function show(message) {
    const dialog=document.createElement('dialog');
    dialog.className='muOperator';
    dialog.messageId=message.id;
    dialog.setAttribute('aria-labelledby','muOperatorTitle');
    dialog.innerHTML='<h2 id="muOperatorTitle">운영자 메시지</h2><time></time><p tabindex="0"></p>'+
      '<div class="row buttons"><button>나중에</button><button class="primary">확인했어요</button></div>';
    dialog.querySelector('time').textContent=new Date(message.at).toLocaleString('ko-KR',{dateStyle:'long',timeStyle:'short'});
    dialog.querySelector('p').textContent=message.body;
    const postpone=()=>{later.add(message.id);dialog.close();};
    dialog.oncancel=e=>{e.preventDefault();postpone();};
    dialog.querySelector('button').onclick=postpone;
    dialog.querySelector('.primary').onclick=()=>{
      if (busy()) return;
      dialog.close();
      void host.opMessages('seen',message.id).catch(()=>{next=0;});
    };
    dialog.onclose=()=>{
      if (active===dialog) active=null;
      dialog.remove();
      next=now()+1000;
    };
    document.body.append(dialog);
    active=dialog;
    dialog.showModal();
  }
  return function update(healthy) {
    valid=healthy;
    if (busy()) { active?.close(); return; }
    if (checking || now()<next || (!active && blocked())) return;
    checking=true;
    const rev=revision;
    next=now()+60000;
    void host.opMessages('list').then(data=>{
      if (rev!==revision) return;
      const unread=data.msgs.filter(m=>!m.seen && !later.has(m.id));
      if (active) {
        if (!unread.some(m=>m.id===active.messageId)) active.close();
        return;
      }
      if (!unread.length) return;
      if (blocked()) { next=0; return; }
      show(unread[0]);
    }).catch(()=>{}).finally(()=>{checking=false;});
  };
}
