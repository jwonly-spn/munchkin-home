// 먼치킨 청취자 화면에만 있는 일(2026-12-23): 여러 명 기록 지우기 · 거래 하나 자세히 보기 · 옛 기록 한 번에 잇기(join-many.js). bbang/screens/people.js 가 불러요.
import {$,dialog,esc,notify} from '/bot/v/ceb52036917d/bbang/ui/common.js';
import {api} from '/bot/v/ceb52036917d/bbang/api.js';
import {has} from '/bot/v/ceb52036917d/bbang/look-name.js';
import {forgetRegular} from './regulars.js';
export {joinTool,joinMany} from './join-many.js';
export * from './regulars.js';

const num=v=>Number(v||0).toLocaleString('ko-KR');
const nameOf=p=>(p.nickname||p.tag||'청취자')+' #'+p.number;

/** 고른 사람들의 기록 지우기. 엔진이 먼저 백업하고, 백업이 안 되면 한 명도 지우지 않아요.
 *  휴대폰(has.mobile)에서는 그 백업을 꺼낼 길이 없어서 백업을 말하지 않고, 지우기 전에 되돌릴 수 없다고 알려요. */
export function eraseMany(group,{live,request,run,active,done}){
  if(live)return notify('방송이 끝난 뒤 기록을 지울 수 있어요.');
  if(!group.length)return notify('기록을 지울 청취자를 골라 주세요.');
  const box=dialog(`${group.length}명 기록 지우기`,`<ul class="mkWho">${group.map(p=>`<li>${esc(nameOf(p))}${p.tag?`<small>@${esc(p.tag)}</small>`:''}</li>`).join('')}</ul>
    <small>이 ${group.length}명의 통장 · 포인트 · 애청지수 · 룰렛권 · 방문 기록과 청취자 번호를 지워요.<br>${has.mobile?'지우면 되돌릴 수 없어요.':'지운 사람은 백업으로도 되돌릴 수 없어요.<br>다른 사람 기록이 다치지 않게, 지우기 전에 전체를 백업해요.<br>백업이 안 되면 아무도 지우지 않아요.'}</small>
    <label class="pField">확인하려면 ‘지우기’라고 적어 주세요<input name="word" autocomplete="off" aria-label="확인 글"></label><p role="alert"></p>
    <div class="buttons row"><button type="button" class="soft" data-cancel>취소</button><button type="button" class="danger" data-go disabled>${group.length}명 지우기</button></div>`,'pDialog');
  const word=$('[name=word]',box),go=$('[data-go]',box),ready=()=>word.value.trim()==='지우기';
  $('[data-cancel]',box).onclick=()=>box.close();
  word.oninput=()=>{go.disabled=!ready();};
  go.onclick=()=>run(async()=>{
    go.disabled=true;go.textContent=has.mobile?'지우는 중…':'백업하고 지우는 중…';
    const r=await request('erase-many',{people:group.map(p=>({number:p.number,tag:p.tag??null})),confirm:word.value.trim()}).catch(e=>{
      throw has.mobile&&/백업/.test(e.message)?Error('지금은 지울 수 없어서 아무도 지우지 않았어요. 잠시 뒤 다시 해 주세요.'):e;
    });
    if(!active())return;
    const left=new Set(r.failed.map(f=>f.number));for(const p of group)if(!left.has(p.number))forgetRegular(p);
    box.close();await done();
    if(!r.failed.length)return notify(`${r.erased}명의 기록을 지웠어요.${has.mobile?'':' 지우기 전 백업도 만들었어요.'}`);
    dialog('지우지 못한 사람이 있어요',`<p>${r.erased}명을 지웠고, ${r.failed.length}명은 지우지 못했어요.</p><ul class="mkWho">${r.failed.map(f=>`<li>${esc((f.nickname||'청취자')+' #'+f.number)}<small>${esc(f.error)}</small></li>`).join('')}</ul>`,'pDialog');
  },box).finally(()=>{if(box.open){go.textContent=group.length+'명 지우기';go.disabled=!ready();}});
  word.focus();
}

// 어디서 온 거래인지 · 보상이 갔는지(옛 봇 화면 operations-ui.js 와 같은 뜻)
const KINDS={gift:'후원',chat:'채팅 명령',like:'좋아요','paid-heart':'하트 후원',follow:'팔로우',join:'입장',presence:'입장'};
const SENT={pending:'아직 확인 중이에요',failed:'보내지 못했어요',success:'잘 보냈어요',delivered:'잘 보냈어요',completed:'잘 보냈어요',refunded:'돌려줬어요'};
export async function trade(id){
  const d=await api('/api/bot/ledger/detail?id='+encodeURIComponent(id)),t=d.transaction,p=d.purchase;
  const back=d.refunds.filter(r=>String(r.type).includes('refund')).length,unit=t.unit==='points'?' 포인트':'스푼';
  const waiting=p&&!p.refundedAt&&['pending','failed'].includes(p.deliveryStatus);
  const line=(name,text)=>`<div class="between"><span>${name}</span><b>${esc(text)}</b></div>`;
  const box=dialog('거래 자세히','<div class="mkTrade">'+line('때',new Date(t.createdAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'medium',timeStyle:'short'}))+
    line('어디서 왔나요',d.event?KINDS[d.event.kind]||'봇이 한 일':'직접 고쳤거나 예전 기록이에요')+line('잔액',`${num(t.balanceBefore)} → ${num(t.balanceAfter)}${unit}`)+
    (p?line('산 것',p.itemNameSnapshot||p.itemName||p.name||'메뉴')+line('보상',p.refundedAt?SENT.refunded:SENT[p.deliveryStatus]||'확인할 것이 없어요'):'')+
    line('영수증',num(d.receipts.length)+'건')+line('돌려준 것',num(back)+'건')+`<small>거래 번호 ${esc(String(d.sourceEventId||t.id).replace(/jl-(\d+)/g,'$1번'))}</small></div>`+
    (waiting?'<p>보상이 갔는지 다시 확인해요.<br>가지 않은 것이 확실하면 쓴 만큼 돌려줘요.</p><div class="buttons row"><button type="button" class="primary" id="mkRecover">보상 다시 확인</button></div>':''),'pDialog mkTradeBox');
  const b=$('#mkRecover',box);
  if(b)b.onclick=async()=>{
    b.disabled=true;
    try{
      const r=await api('/api/bot/ledger/recover',{id:p.id});
      // 엔진은 못 간 것이 확실하면 돌려줘요. 어느 쪽인지 기록을 다시 읽고 말해요
      const now=(await api('/api/bot/ledger/detail?id='+encodeURIComponent(id))).purchase;
      if(now?.refundedAt){box.close();notify(`보상이 가지 않아서 ${num(Math.abs(t.balanceAfter-t.balanceBefore))}${unit}${unit==='스푼'?'을':'를'} 돌려줬어요.`);}
      else if(r.ok){box.close();notify('보상이 잘 간 것을 확인했어요.');}
      else notify('아직 확인하지 못했어요. 봇이 켜져 있을 때 다시 눌러 주세요.');
    }catch(e){notify(e.message);}finally{b.disabled=false;}
  };
}
/** 통장 기록 한 줄에 붙는 단추. 줄은 여러 창에서 다시 그려져서, 누르는 일은 문서에서 한 번만 받아요. */
export const tradeButton=id=>id?`<button type="button" class="plain" data-mk-trade="${esc(id)}">자세히</button>`:'';
document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-mk-trade]');if(!b||b.disabled)return;
  b.disabled=true;trade(b.dataset.mkTrade).catch(error=>notify(error.message)).finally(()=>{b.disabled=false;});
});
