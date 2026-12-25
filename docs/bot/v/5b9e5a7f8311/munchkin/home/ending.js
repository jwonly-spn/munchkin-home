// 방송 끝 요약(2026-12-23): 방송이 끝나면 '오늘 먼치킨이 한 일'을 한 번 보여 주고, 기록 → 방송 요약에서 다시 열어요.
//  세는 곳은 봇 엔진(f/care), 숫자 고르기와 그림은 옛 봇 화면과 같은 /today-card.js 예요. 합계만 있고 청취자 이름은 없어요.
import {$,dialog,esc,notify} from '/bot/v/5b9e5a7f8311/bbang/ui/common.js';
import {api} from '/bot/v/5b9e5a7f8311/bbang/api.js';
import {dayOf,durationText,restLines,saveCard,seenChips,tilesOf} from '/bot/v/5b9e5a7f8311/today-card.js';
import {node} from './parts.js';

const count=n=>Number(n||0).toLocaleString('ko-KR');
function open(view,report){
  const c=view.card,day=dayOf(c.endedAt),lines=restLines(view),chips=seenChips(view);
  const box=dialog((!day||day===dayOf(Date.now())?'오늘 ':'')+'먼치킨이 한 일',`<p class="mkEndWhen">${day?day+' 방송':'지난 방송'}<br>먼치킨이 ${durationText(c.runMin)} 동안 함께했어요.</p>
    <div class="mkEndTiles">${tilesOf(view).map(t=>`<span>${esc(t.label)}<b>${esc(t.value)}${t.unit?`<small>${esc(t.unit)}</small>`:''}</b></span>`).join('')}</div>
    ${lines.length?`<ul class="mkEndLines">${lines.map(l=>`<li><span>${esc(l.label)}</span><b>${count(l.value)}${esc(l.unit)}</b></li>`).join('')}</ul>`:''}
    ${chips.length?`<p class="quiet">함께 본 것 · ${chips.map(esc).join(' · ')}</p>`:''}
    <div class="buttons row"><button type="button" class="plain" data-save>그림으로 저장</button>${report?'<button type="button" class="soft" data-report>방송 요약 보기</button>':''}<button type="button" class="primary" data-ok>확인</button></div>`,'mkDialog mkEnd');
  $('[data-save]',box).onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{await saveCard(view,{light:true});notify('그림을 저장해요.');}catch(x){notify(x.message);}finally{b.disabled=false;}};
  if(report)$('[data-report]',box).onclick=()=>{box.close();report();};
  $('[data-ok]',box).onclick=()=>box.close();
  return box;
}

let started=false;
/** 앱을 켤 때 한 번(munchkin/home/sync.js). 방송마다 한 번만 떠요. */
export function startEnding(ctx){
  if(started)return;started=true;
  let was=false,left=6,busy=false,box;   // 켠 직후와 방송이 끝난 직후에만 자주 물어요
  const state=()=>ctx.state?.broadcast?.state,streaming=()=>state()==='streaming';
  const look=async()=>{
    if(!state())return; // 아직 방송 중인지 몰라요
    if(streaming()){was=true;return;}
    if(was){was=false;left=60;}
    if(left<=0||busy||box?.open||document.querySelector('dialog[open]'))return;
    left--;busy=true;
    try{
      const view=await api('/api/bot/f/care');
      if(!view.card||streaming()||document.querySelector('dialog[open]'))return;
      left=0;
      box=open(view,()=>ctx.navigate('records'));
      box.addEventListener('close',()=>void api('/api/bot/f/care/seen',{live:view.card.lk}).catch(()=>{}),{once:true});
    }catch{}finally{busy=false;}
  };
  setInterval(()=>void look(),5000);
}
/** 지금 방송에서 지금까지 한 일(클로징 루틴의 마지막 단계) */
export async function showEnding(id){const view=await api('/api/bot/f/care/show',{live:String(id)});if(!view.card)throw Error('아직 보여 줄 기록이 없어요.');return open(view);}
/** 기록 → 방송 요약의 제목 줄. 봇이 함께한 최근 방송에만 단추가 있어요. */
export async function endingButton(bar,id,current){
  let view;try{view=await api('/api/bot/f/care/show',{live:String(id)});}catch{return;}
  if(!view.card||!current())return;
  const b=node('<button type="button" class="soft mkEndOpen">먼치킨이 한 일</button>');
  b.onclick=()=>open(view);bar.append(b);
}
