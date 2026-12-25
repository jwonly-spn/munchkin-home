// 방송 중 화면의 도는 타이머(2026-12-23). 채팅의 !타이머 로 맞춘 것이 보이고, 누르면 멈춰요. 멈춘 타이머는 끝났다고 말하지 않아요.
import {$,esc,notify} from '/bot/v/5b9e5a7f8311/bbang/ui/common.js';
import {api} from '/bot/v/5b9e5a7f8311/bbang/api.js';
import {leftText} from '/bot/v/5b9e5a7f8311/remind-store.js';
import {node,put} from './parts.js';

export function mountTimers(host,{accountId,liveId,active}){
  const box=node('<section class="mkTimers" aria-label="도는 타이머" hidden></section>');host.prepend(box);
  const at=path=>`/api/bot/${path}?dj=${accountId}&room=${liveId}`;
  let rows=[],next=0,asking=false,shown='';
  function paint(){
    const now=Date.now(),list=rows.filter(r=>r.dueAt>now),key=list.map(r=>r.id).join();
    if(key!==shown){
      shown=key;box.hidden=!list.length;
      box.innerHTML='<h3>도는 타이머</h3>'+list.map(r=>`<div class="between"><div><b class="cut" title="${esc(r.content)}">${esc(r.content)}</b><small></small></div><button type="button" class="soft" data-stop="${esc(r.id)}" aria-label="${esc(r.content)} 타이머 멈추기">멈추기</button></div>`).join('');
    }
    list.forEach((r,i)=>put(box.querySelectorAll('small')[i],leftText(r.dueAt-now)+' 남음'));
  }
  const read=async()=>{const r=await api(at('timers'));rows=r.rows.filter(t=>t.status==='scheduled'&&t.accountId===accountId&&t.liveId===liveId).sort((a,b)=>a.dueAt-b.dueAt);return r;};
  async function look(force){
    if(asking||!force&&Date.now()<next)return;
    asking=true;next=Date.now()+4000;
    try{await read();}catch{/* 다음 차례에 다시 물어요 */}finally{asking=false;}
    if(active())paint();
  }
  box.onclick=async e=>{
    const b=e.target.closest('[data-stop]');if(!b)return;
    b.disabled=true;
    try{
      // 그사이 다른 타이머가 생기거나 끝났을 수 있어서, 지금 것을 다시 묻고 멈춰요
      const {revision}=await read(),t=rows.find(r=>r.id===b.dataset.stop);
      if(!t)notify('이미 끝난 타이머예요.');
      else{await api(at('timers/cancel'),{id:t.id,revision});notify(`‘${t.content}’ 타이머를 멈췄어요.`);}
    }catch(error){notify(error.message);}
    b.disabled=false;next=0;await look(true);
  };
  return {update(){paint();void look();}};
}
