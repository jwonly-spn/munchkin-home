import {api} from '../api.js';
import {$,ask,dialog} from '../ui/common.js';
import {setupSpoonPlay} from '../../spoon-play-ui.js';

export function spoonDialog(ctx) {
  const id=ctx.bot.accountId, liveId=ctx.state.broadcast.liveId;
  const key='jun.bbang.spoon.'+id;
  let stored={};
  try {stored=JSON.parse(localStorage.getItem(key))||{};} catch {}
  const box=dialog('스푼 투표함 · 사연함',`<div class="row retention">
    <button data-kind="poll">투표함</button><button data-kind="mailbox">사연함</button></div>
    <form class="spoonDraft"><label class="pref"><span>질문</span><input id="question" maxlength="100" required></label>
    <div id="answers">${Array.from({length:5},(_,i)=>`<label class="pref"><span>선택지 ${i+1}</span><input maxlength="50"></label>`).join('')}</div>
    <button class="primary"></button><small role="alert"></small></form><div id="play"></div>`);
  const form=$('form',box), q=$('#question',box), answers=$('#answers',box), options=[...answers.querySelectorAll('input')];
  const run=$('.primary',form), error=$('small',form), panel=$('#play',box);
  let kind, player;
  if (liveId) {
    const events=new EventTarget();
    player=setupSpoonPlay(panel,{win:events,api:body=>api('/api/spoon-play',body),
      ask:prompt=>ask('스푼 투표함 · 사연함',prompt,'확인')});
    $('.play-create',panel).hidden=true;
    const update=()=>{
      const {state,connected}=ctx.current();
      run.disabled=!connected || state.broadcast.state!=='streaming' || state.broadcast.liveId!==liveId;
      events.dispatchEvent(new CustomEvent('jun-input-status',{detail:state}));
    };
    update();
    const timer=setInterval(update,1000);
    box.addEventListener('close',()=>{clearInterval(timer);player.stop();},{once:true});
  }
  function select(next) {
    kind=next;
    const poll=kind==='poll';
    for (const b of box.querySelectorAll('.retention button')) b.setAttribute('aria-pressed',b.dataset.kind===kind);
    $('span',form).textContent=poll?'질문':'편지 주제';
    answers.hidden=!poll;
    q.value=stored[kind]?.title||'';
    options.forEach((input,i)=>input.value=stored[kind]?.items?.[i]?.title||'');
    run.textContent=liveId?(poll?'투표함 열기':'사연 받기'):'준비해 두기';
    error.textContent='';
  }
  for (const b of box.querySelectorAll('.retention button')) b.onclick=()=>select(b.dataset.kind);
  select('poll');
  form.onsubmit=async e=>{
    e.preventDefault();
    if (!ctx.active() || ctx.current().bot.accountId!==id || !ctx.current().connected) return;
    const title=q.value.trim(), data={title};
    if (!title) return q.focus();
    if (kind==='poll') {
      const items=options.map(b=>b.value.trim()).filter(Boolean);
      if (items.length<2 || new Set(items).size!==items.length) {
        error.textContent=items.length<2?'선택지를 2개 이상 적어 주세요':'서로 다른 선택지를 적어 주세요';
        return;
      }
      data.items=items.map(title=>({title}));
    }
    stored[kind]=data;
    try {localStorage.setItem(key,JSON.stringify(stored));}
    catch {error.textContent='저장하지 못했어요. 한 번 더 해 주세요.';return;}
    if (!liveId) {box.close();return;}
    const {broadcast}=ctx.current().state;
    if (broadcast.state!=='streaming' || broadcast.liveId!==liveId) return;
    error.textContent='';
    await player.act({kind,action:'create',...data});
  };
}
