// 구독자 혜택 화면(방송 관리 → 인사·소리 → 구독자 혜택, 2026-11-07 사용자가 고른 새 기능 — 엔진 features/subscriber.mjs).
// 화면 순서: (머리줄 스위치 "구독자 혜택 쓰기" — 누르면 바로 저장) → 지금 한 줄(기억한 구독자·오늘 보상) → 구독 단계 작은 탭(1·2·3단계: 입장 인사 · 하루 첫 입장 보상 · 미리 보기)
//  → 저장 줄(바꿨을 때만) → 접는 칸 "어떻게 돌아가나요". 명령어는 없다(저절로 돈다).
// render(ctx) ctx = {root,api,escape,head,toast,isCurrent,changed?,saved?}
import {nyangOpen} from './season-kind.js';
import {savedText} from './where-saved.js';
import {switchHtml,paintSwitch,dockSwitch} from './board-kit.js';
import {foldHtml,wireCalm} from './calm-ui.js';
import {headTip} from './games-ui.js';
import {rewardPicker} from './reward-picker.js';

export const SUB_PLANS=Object.freeze(['1','2','3']);
// 고를 수 있는 보상(복권·룰렛권·포인트·냥 — 없음이 처음 값, 엔진 SUB_REWARD_KINDS 와 같다)
export const SUB_KINDS=Object.freeze(['none','lotto','roulette','points','nyang']);
export const SUB_HELP=savedText('스푼 구독(플랜 1~3단계)을 한 청취자가 들어오면 단계마다 다른 인사를 보내고, 하루 첫 입장에 보상을 줘요.\n구독 정보는 이 PC에 저장돼요.\n먼치킨 모바일을 쓰면 먼치킨 서버에도 저장해 이어 줘요.');
export const SUB_HOW=Object.freeze([
 '들어오면 지정 인사 → 구독자 인사 → 일반 입장 인사 차례로 보내요.',
 '지정 인사 화면에서 "맞는 인사 하나만"을 골랐다면, 지정 인사가 있는 사람에게는 구독자 인사 대신 보상 안내만 보내요.',
 '봇 계정이 이 방송의 매니저면 들어오자마자, 아니면 청취자 목록으로 2~3초 안에 알아봐요.',
 '다시 들어왔을 때 인사 쉬는 시간(입장 화면)이 지나지 않았으면 인사하지 않아요.',
 '보상은 하루(밤 12시 기준)에 한 번, 그날 처음 들어올 때 줘요. "없음"이면 주지 않아요.',
 '방송 상황판과 청취자 카드에 "구독 N단계"가 작게 보여요.',
 savedText('구독 정보는 이 PC에 저장돼요. 먼치킨 모바일을 쓰면 먼치킨 서버에도 저장해 이어 줘요. 청취자 기록을 지우면 함께 지워져요.')
]);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>Number(v||0).toLocaleString('ko-KR');
// 지금 한 줄(엔진 state): 켜져 있으면 기억한 구독자 수(단계마다)와 오늘 보상 받은 수
export function todayText(s){
 if(!s||s.error)return s?.error?String(s.error):'불러오는 중이에요.';
 if(s.enabled!==true)return '꺼져 있어요. 켜면 들어오는 구독자를 알아보기 시작해요.';
 const b=s.byPlan||{};
 return `기억한 구독자 1단계 ${fmt(b[1])}명 · 2단계 ${fmt(b[2])}명 · 3단계 ${fmt(b[3])}명 · 오늘 보상 ${fmt(s.today?.given)}명`;
}
// 보상 안내 줄(미리 보기용 — 엔진 rewards.mjs 가 채팅에 내는 글과 같은 모양, 가진 수 줄은 뺀다). v = 고르기 칸 값, label = 고르기 칸 이름(룰렛권 이름·냥 수)
export function rewardChatText(v,label=''){
 const who='청취자님',n=Number(v?.amount)||0;
 if(!v||v.kind==='none')return '';
 if(v.kind==='lotto')return `🎟 ${who} 복권 ${fmt(n)}장 지급!`;
 if(v.kind==='roulette')return `🎡 ${who} ${label||`룰렛권 ${fmt(n)}장`} 지급!`;
 if(v.kind==='points')return `💎 ${who} ${fmt(n)}포인트 받았어요!`;
 if(v.kind==='nyang')return `🐾 ${who} ${label||(nyangOpen()?'냥':'포인트')} 받았어요!`;
 return String(label||'');
}
// 미리 보기(봇이 채팅에 낼 글 — 닉네임은 "청취자"로): 인사 글 + 보상 안내 두 줄
export function previewText(greet,plan,rewardText=''){
 const g=String(greet??'').replaceAll('{planLevel}',String(plan)).replaceAll('{nickname}','청취자').trim();
 const r=rewardText?`🎁 오늘 첫 입장 보상\n${rewardText}`:'';
 return [g,r].filter(Boolean).join('\n')||'(보낼 글이 없어요)';
}
const CSS=`
.sub-ui{max-width:860px;font-size:15px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word}
.sub-ui [hidden]{display:none!important}
.sub-ui .panel{margin-bottom:12px}
.sub-ui .sub-today{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px}
.sub-ui .sub-today h2{margin:0;font-size:17px;font-weight:800}
.sub-ui .sub-today p{margin:0;color:var(--muted);flex:1 1 260px}
.sub-ui .sub-pane{display:grid;gap:12px;margin-top:12px}
.sub-ui .sub-f{display:grid;gap:6px;font-weight:700;min-width:0}
.sub-ui textarea{font:inherit;font-size:16px;line-height:1.55;min-height:84px;width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--field-line,var(--line));border-radius:10px;background:var(--surface);color:var(--ink);resize:vertical}
.sub-ui .reward-picker{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-weight:400}
.sub-ui .reward-picker label{display:inline-flex;gap:6px;align-items:center;font-size:15px;white-space:nowrap}
.sub-ui .reward-picker [hidden]{display:none!important}
.sub-ui .reward-picker select,.sub-ui .reward-picker input{font:inherit;font-size:15px;min-height:40px;padding:6px 10px;border:1px solid var(--field-line,var(--line));border-radius:8px;background:var(--surface);color:var(--ink)}
.sub-ui .reward-picker input[type=number]{width:96px}
.sub-ui .sub-preview{margin:0;white-space:pre-wrap;font:inherit;font-size:14px;line-height:1.6;background:var(--soft);border-radius:10px;padding:8px 12px;color:var(--ink)}
.sub-ui .sub-preview-h{font-size:13px;font-weight:700;color:var(--muted)}
.sub-ui ul.sub-how{margin:0;padding-left:20px;display:grid;gap:4px;color:var(--muted);font-size:14px;line-height:1.6}
.sub-ui .sub-save{min-height:44px;padding:10px 20px;font-size:16px;font-weight:700}
`;
function ensureStyle(){if(typeof document==='undefined'||document.getElementById('subscriber-ui-css'))return;const s=document.createElement('style');s.id='subscriber-ui-css';s.textContent=CSS;document.head.append(s);}

export async function render({root,api,escape=esc,head,toast=()=>{},isCurrent=()=>true,changed,saved:savedHook,onSaved}){
 ensureStyle();const e=escape,afterSave=typeof savedHook==='function'?savedHook:typeof onSaved==='function'?onSaved:null,hooks=typeof changed==='function'&&!!afterSave;
 root.innerHTML=(head?head('구독자 혜택'):'<h1>구독자 혜택</h1>')+'<div class="sub-ui"><section class="panel"><p>불러오는 중이에요.</p></section></div>';
 headTip(root,SUB_HELP);
 const wrap=root.querySelector('.sub-ui');
 let saved=null,revisions=null,live=null,dirty=false,timer=null,stopped=false;const pickers={};
 const alive=()=>!stopped&&isCurrent()&&wrap.isConnected;
 async function loadSettings(){
  const d=await api('settings');revisions=d.groupRevisions;
  const def=d.defaults?.subscriberSettings||{},mine=d.settings?.subscriberSettings||{};
  saved={...def,...mine,plans:Object.fromEntries(SUB_PLANS.map(k=>[k,{...(def.plans?.[k]||{}),...(mine.plans?.[k]||{})}]))};dirty=false;
 }
 async function loadLive(){try{live=await api('f/subscriber/state');}catch(err){live={error:err.message};}}
 try{await Promise.all([loadSettings(),loadLive()]);}
 catch(err){if(alive())wrap.innerHTML=`<section class="panel"><p>${e(err.message)}</p></section>`;return()=>{stopped=true;};}
 if(!alive())return()=>{stopped=true;};

 let tab='1';try{const t=localStorage.getItem('jun-subscriber-tab');if(SUB_PLANS.includes(t))tab=t;}catch{}
 wrap.innerHTML=`<section class="panel sub-today"><h2>지금</h2><p id="sub-today"></p></section>
  <section class="panel">
   <div class="calm-tabs" role="tablist" aria-label="구독 단계">${SUB_PLANS.map(k=>`<button type="button" role="tab" data-sub-tab="${k}" aria-selected="${k===tab}">${k}단계</button>`).join('')}</div>
   ${SUB_PLANS.map(k=>`<div class="sub-pane" data-sub-pane="${k}">
    <label class="sub-f">구독 ${k}단계 입장 인사<textarea data-sub-greet="${k}" rows="3" maxlength="300" placeholder="비우면 인사하지 않아요"></textarea></label>
    <p class="calm-note">{nickname} = 닉네임 · {planLevel} = 구독 단계 · 한 줄에 한 가지씩 적으면 채팅에서 보기 좋아요.</p>
    <div class="sub-f"><span>하루 첫 입장 보상</span><div data-sub-reward="${k}"></div></div>
    <div class="sub-f"><span class="sub-preview-h">채팅 미리 보기</span><pre class="sub-preview" data-sub-preview="${k}"></pre></div>
   </div>`).join('')}
  </section>
  <div class="cg-savebar" data-savebar hidden><span id="sub-dirty"></span><button type="button" id="sub-save" class="primary sub-save">저장</button></div>
  ${foldHtml('어떻게 돌아가나요',`<ul class="sub-how">${SUB_HOW.map(t=>`<li>${e(t)}</li>`).join('')}</ul>`,{key:'subscriber-how',plain:true})}`;
 wireCalm(wrap);
 const $=s=>wrap.querySelector(s);
 const paintTab=()=>{for(const b of wrap.querySelectorAll('[data-sub-tab]'))b.setAttribute('aria-selected',String(b.dataset.subTab===tab));for(const p of wrap.querySelectorAll('[data-sub-pane]'))p.hidden=p.dataset.subPane!==tab;};
 for(const b of wrap.querySelectorAll('[data-sub-tab]'))b.onclick=()=>{tab=b.dataset.subTab;try{localStorage.setItem('jun-subscriber-tab',tab);}catch{}paintTab();};
 paintTab();
 // 머리줄 스위치(누르면 바로 저장 — 모든 기능 화면이 같은 규칙)
 const holder=document.createElement('span');holder.innerHTML=switchHtml('구독자 혜택 쓰기',saved.enabled===true,{attrs:'id="sub-toggle"',hint:'켜면 구독자에게 단계마다 다른 입장 인사와 하루 첫 입장 보상을 줘요. 누르면 바로 저장돼요.'});
 const sw=holder.firstElementChild;dockSwitch(root,sw);if(!sw.parentElement||sw.parentElement===holder)wrap.prepend(sw);
 const toggle=sw.querySelector('#sub-toggle');
 const markDirty=()=>{const first=!dirty;dirty=true;$('#sub-dirty').textContent='저장하지 않은 변경이 있어요.';$('[data-savebar]').hidden=false;if(first&&hooks)changed();};
 const preview=k=>{const box=$(`[data-sub-preview="${k}"]`);if(!box)return;const p=pickers[k],v=p?.value();box.textContent=previewText($(`[data-sub-greet="${k}"]`)?.value,k,v&&v.kind!=='none'?rewardChatText(v,p.label()):'');};
 function paintPlans(){
  for(const k of SUB_PLANS){
   const row=saved.plans?.[k]||{},area=$(`[data-sub-greet="${k}"]`);if(area)area.value=String(row.greet??'');
   const box=$(`[data-sub-reward="${k}"]`);if(!box)continue;
   if(!pickers[k]){pickers[k]=rewardPicker({storageKey:'jun-subscriber-reward-'+k,initial:row.reward||{kind:'none'},kinds:SUB_KINDS});box.replaceChildren(pickers[k].el);pickers[k].el.addEventListener('input',()=>{markDirty();preview(k);});pickers[k].el.addEventListener('change',()=>preview(k));}
   else pickers[k].set(row.reward||{kind:'none'});
   preview(k);
  }
 }
 for(const k of SUB_PLANS)$(`[data-sub-greet="${k}"]`)?.addEventListener('input',()=>{markDirty();preview(k);});
 const paintToday=()=>{$('#sub-today').textContent=todayText(live);paintSwitch(toggle,saved.enabled===true);};
 const value=(enabled=saved.enabled===true)=>({enabled,plans:Object.fromEntries(SUB_PLANS.map(k=>[k,{greet:String($(`[data-sub-greet="${k}"]`)?.value??''),reward:pickers[k]?pickers[k].value():(saved.plans?.[k]?.reward||{kind:'none'})}]))});
 async function save(v,okText){const r=await api('settings',{group:'subscriberSettings',value:v,groupRevisions:revisions});revisions=r.groupRevisions||revisions;await loadSettings();toast(okText);}
 toggle.onclick=async()=>{
  toggle.disabled=true;
  try{
   // 스위치는 켜고 끄기만 바로 저장한다(저장하지 않은 인사 글·보상은 화면에 그대로 두고 저장 줄도 그대로)
   const opening=saved.enabled!==true,keep=dirty;
   await save({enabled:opening,plans:saved.plans},opening?'구독자 혜택을 켰어요.':'구독자 혜택을 껐어요.');
   if(!alive())return;await loadLive();if(!alive())return;paintToday();
   if(keep){dirty=true;$('#sub-dirty').textContent='저장하지 않은 변경이 있어요.';$('[data-savebar]').hidden=false;}
  }catch(err){toast(err.message);}finally{toggle.disabled=false;}
 };
 $('#sub-save').onclick=async()=>{
  const b=$('#sub-save');b.disabled=true;
  try{await save(value(),'저장했어요.');if(hooks)afterSave();await loadLive();if(!alive())return;dirty=false;$('#sub-dirty').textContent='';$('[data-savebar]').hidden=true;paintPlans();paintToday();}
  catch(err){toast(err.message);}finally{b.disabled=false;}
 };
 async function refresh(){clearTimeout(timer);if(!alive())return;if(!document.hidden){await loadLive();if(!alive())return;paintToday();}timer=setTimeout(refresh,5000);}
 paintPlans();paintToday();timer=setTimeout(refresh,5000);
 return()=>{stopped=true;clearTimeout(timer);};
}
