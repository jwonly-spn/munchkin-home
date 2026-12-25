// 오프닝 · 클로징(2026-12-23): 방송 중 화면의 단추 하나로 정해 둔 일을 차례로 해요.
//  단계 · 글 · 차례로 하는 셈과 저장(jun-routine)은 옛 봇 화면과 같은 /routine-ui.js 라서, 정해 둔 것이 그대로 이어져요.
import {ROUTINE_STEPS,ROUTINE_TEXT,CHAT_MAX,onRoutine,plan,readRoutine,runRoutine,saveRoutine,sendBotChat} from '/bot/v/966b41f715cb/routine-ui.js';
import {keyLabel,keyOf,onBotKey} from '/bot/v/966b41f715cb/keymap.js';
import {ico} from '/bot/v/966b41f715cb/bbang/icons.js';
import {$,dialog,esc,notify} from '/bot/v/966b41f715cb/bbang/ui/common.js';
import {api} from '/bot/v/966b41f715cb/bbang/api.js';
import {chooseKey} from './keys.js';
import {showEnding} from './ending.js';
import {node,put} from './parts.js';

const KINDS=['opening','closing'],LAST='오늘 먼치킨이 한 일 보기';
const keyId=kind=>'bot.'+kind,labelOf=s=>s.id==='report'?LAST:s.label;
let at=null; // 지금 방송 중 화면. 다른 화면에서는 단축키가 일하지 않아요
function go(kind){
  if(!at?.active())return false;
  if(!plan(kind).length)return edit(ROUTINE_TEXT[kind]+'에 켜 둔 일이 없어요. 할 일을 골라 주세요.');
  const {accountId,liveId}=at,q='?dj='+accountId+'&room='+liveId;
  void runRoutine(kind,{api:(path,body)=>api('/api/bot/'+path+q,body),send:sendBotChat,navigate:()=>showEnding(liveId),toast:notify});
}
for(const kind of KINDS)onBotKey(keyId(kind),()=>go(kind));

/** 할 일 고르기. 고르거나 적으면 바로 저장돼요. */
function edit(first=''){
  const box=dialog('오프닝 · 클로징',(first?`<p role="status">${esc(first)}</p>`:'')+KINDS.map(kind=>`<section class="mkRoutineEdit" data-kind="${kind}"><div class="between"><h3>${ROUTINE_TEXT[kind]}</h3><button type="button" class="soft" data-key>단축키 <kbd></kbd></button></div>${
    ROUTINE_STEPS[kind].map(s=>`<label class="switch"><span>${labelOf(s)}</span><input type="checkbox" data-step="${s.id}"></label>${s.text?`<textarea data-text="${s.id}" rows="3" maxlength="${CHAT_MAX}" aria-label="${s.label}에 보낼 글"></textarea>`:''}`).join('')}</section>`).join('')+
    '<p class="quiet">위에서부터 차례로 해요.<br>글은 봇 이름으로 채팅에 나가요.</p>','mkDialog');
  const now=readRoutine();
  for(const part of box.querySelectorAll('[data-kind]')){
    const kind=part.dataset.kind,b=$('[data-key]',part),paint=()=>{const k=keyOf(keyId(kind));put($('kbd',b),k?keyLabel(k):'없음');};
    b.setAttribute('aria-label',ROUTINE_TEXT[kind]+' 단축키 바꾸기');b.onclick=()=>chooseKey(keyId(kind),ROUTINE_TEXT[kind]+'의 키','',paint);paint();
    for(const c of part.querySelectorAll('[data-step]')){c.checked=now[kind][c.dataset.step].on;c.onchange=()=>{now[kind][c.dataset.step].on=c.checked;saveRoutine(now);};}
    for(const t of part.querySelectorAll('textarea')){t.value=now[kind][t.dataset.text].text;t.oninput=()=>{now[kind][t.dataset.text].text=t.value;saveRoutine(now);};t.onblur=()=>{t.value=readRoutine()[kind][t.dataset.text].text;};}
  }
}

/** 방송 중 화면의 host 바로 아래. ‘바로 하기’ 위에는 두지 않아요: 낮은 화면에서 놀이 작은 창이 여섯 단추를 가려요. 돌려주는 함수는 화면을 떠날 때 불러요 */
export function mountRoutine(host,room){
  at=room;
  const row=node(`<div class="mkRoutine" role="group" aria-label="오프닝과 클로징">${KINDS.map((k,i)=>`<button type="button" class="soft" data-go="${k}">${ico(i?'Hand':'Play')}<span>${ROUTINE_TEXT[k]}</span></button>`).join('')}<button type="button" class="soft" data-edit aria-label="오프닝과 클로징에 할 일 고르기" title="할 일 고르기">${ico('SlidersHorizontal')}</button></div>`);
  host.after(row);
  row.onclick=e=>{const b=e.target.closest('button');if(b)b.dataset.go?go(b.dataset.go):edit();};
  const off=onRoutine(r=>{
    if(r&&!row.isConnected&&off)return off();
    for(const b of row.querySelectorAll('[data-go]')){
      const mine=r?.kind===b.dataset.go,done=mine&&r.end;
      b.disabled=Boolean(r); // 끝난 뒤 6초도 잠가요: 잇달아 눌러 두 번 하지 않게(routine-ui.js 와 같은 약속)
      put($('span',b),!mine?ROUTINE_TEXT[b.dataset.go]:done?(r.steps.some(s=>s.state==='failed')?'다 못 했어요':'끝났어요'):`${r.steps.filter(s=>s.state!=='waiting').length} / ${r.steps.length}`);
    }
  });
  return off;
}
