// 3분 첫 설정(2026-12-12 대격변 묶음 4 — 기획서 "홈 점검 목록을 키워서, 질문 세 개로 기본 배치와 통장·인사 설정을 골라 줘요").
// 질문 셋(한 화면에 하나씩 · 추천 표시 · [건너뛰기]): ① 어떤 방송을 주로 해요?(상황판 장면 · 노래면 신청곡 켜기) ② 통장 쓸래요? ③ 들어온 사람에게 인사할까요?
//  → 마지막에 바뀌는 것 목록 → [이대로 맞추기] → 5초 되돌리기 띠(undo-band.js) 뒤에 저장. 바뀌는 것이 없으면 "지금 그대로도 좋아요".
// 저장은 이미 있는 요청만: POST /api/bot/f/board/layout/scene · /api/bot/settings(songSettings·autoSettings) · /api/bot/modules/bank.
// 홈 맨 위 작은 칸: 새로 설치한 PC(켤 때 기록이 없던 PC — 'jun-first-setup'='pending')에서, 기록·스푼 연결이 끝나고 방송 중이 아닐 때 한 번.
//  [시작하기]·[다음에] 어느 쪽을 눌러도 다시 뜨지 않는다([도움] › 3분 첫 설정 · 찾기 "첫 설정"으로 언제든). 쓰던 PC 에는 칸을 띄우지 않는다.
// 청취자 정보는 읽지도 보내지도 않는다.
import {STARTER_KINDS,STARTER_BANK,STARTER_GREET,GREET_KEEP,greetPreview,plannedChanges} from './starter-presets.js';
import {laterToast} from './undo-band.js';

export const SETUP_KEY='jun-first-setup';
export const SETUP_TEXT=Object.freeze({
 title:'3분 첫 설정',
 cardTitle:'3분 첫 설정',cardSub:'방송 화면, 후원 통장, 입장 인사를 내 방송에 맞게 바꿔요.',cardGo:'시작하기',cardLater:'다음에',
 // 쉬운 말(2026-12-12 사용성 점검 11·22번 — "상황판"을 처음 사람은 모름 · "스푼을 통장에 모아"는 진짜 스푼이 빠지는 줄 오해)
 q1:'어떤 방송을 주로 해요?',q1Sub:'방송 중 화면에 먼저 보일 것이 바뀌어요.',
 q2:'통장을 쓸까요?',q2Sub:'후원한 만큼 청취자마다 통장 잔액이 쌓여요(DJ 가 받는 스푼은 그대로). 룰렛·메뉴판에 써요.',
 q3:'들어온 사람에게 인사할까요?',q3Sub:'봇이 방송 채팅에 이렇게 보내요.',
 keepSub:n=>`지금 쓰는 인사 ${n}개를 그대로 둬요.`,
 sum:'이렇게 바뀌어요',sumNone:'지금 설정 그대로도 좋아요. 바꿀 것이 없어요.',
 apply:'이대로 맞추기',next:'다음',prev:'이전',skip:'건너뛰기',close:'닫기',
 rec:'추천',step:(i,n)=>`${i} / ${n}`,
 // 5초 띠·끝 알림(사용성 점검 12번): "첫 설정을 5초 뒤에 적용해요 [취소]" → "첫 설정 2가지를 바꿨어요(신청곡 켜기·플리방 장면)"
 applying:'첫 설정',done:list=>changedText('첫 설정',list),
 cantLive:'방송 중에는 바꾸지 않아요. 방송이 끝난 뒤에 해 주세요.',
 needRecords:'먼저 홈에서 기록을 시작해 주세요.',
});
// 끝 알림: 무엇을 바꿨는지 짧은 이름으로(plannedChanges 의 short — 없으면 label)
export function changedText(what,list){
 const names=(Array.isArray(list)?list:[]).map(c=>c?.short||c?.label).filter(Boolean);
 return names.length?`${what} ${names.length}가지를 바꿨어요(${names.join('·')})`:'바꾼 것이 없어요.';
}
const readKey=()=>{try{return globalThis.localStorage?.getItem(SETUP_KEY)||'';}catch{return '';}};
const writeKey=v=>{try{globalThis.localStorage?.setItem(SETUP_KEY,v);}catch{}};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// 홈 칸을 띄울까(문서 없이 — 시험에서 그대로). key = 'jun-first-setup' 값 · status = /api/bot/status · spoon = spoonLink('status') · room = /api/open-room
export function cardWanted({key,status,spoon,room}={}){
 return key==='pending'&&status?.imported===true&&spoon?.linked===true&&room?.state!=='live';
}

// 지금 값 읽기 → {scene, scenes, songsOn, bankOn, join, raw:{settingsDoc, bankDoc, layout}}
export async function readNow(api){
 const [s,bank,lay]=await Promise.all([api('settings'),api('modules/bank').catch(()=>null),api('f/board/layout').catch(()=>null)]);
 const layout=lay?.layout||null,join=Array.isArray(s?.settings?.autoSettings?.join)?s.settings.autoSettings.join:[];
 return{scene:layout?.current??null,scenes:Array.isArray(layout?.scenes)?layout.scenes.map(x=>x.id):[],songsOn:s?.settings?.songSettings?.enabled===true,
  bankOn:bank?.config?bank.config.enabled!==false:null,join,raw:{settingsDoc:s,bankDoc:bank}};
}
// 바꿀 일을 저장한다(되돌리기 띠가 끝난 뒤). 저장 직전에 다시 읽어 그 사이 바뀐 값 위에 쓴다. → 맞춘 개수
export async function applyChanges(api,changes){
 const want=Object.fromEntries(changes.map(c=>[c.key,c.to]));let n=0;
 if(Object.hasOwn(want,'scene')){await api('f/board/layout/scene',{id:want.scene});n++;}
 if(Object.hasOwn(want,'songs')||Object.hasOwn(want,'greet')){
  const doc=await api('settings'),cur=doc.settings||{},changesOut={};
  if(Object.hasOwn(want,'songs'))changesOut.songSettings={...(cur.songSettings||{}),enabled:want.songs};
  if(Object.hasOwn(want,'greet'))changesOut.autoSettings={...(cur.autoSettings||{}),join:want.greet};
  await api('settings',{changes:changesOut,revision:doc.revision,groupRevisions:doc.groupRevisions});
  n+=Object.keys(changesOut).length;
 }
 if(Object.hasOwn(want,'bank')){const b=await api('modules/bank');await api('modules/bank',{config:{...(b.config||{}),enabled:want.bank},revision:b.revision});n++;}
 return n;
}

let dialogOpen=null;
// 창 열기. api · toast
export async function openFirstSetup({api,toast=()=>{}}={}){
 if(dialogOpen?.isConnected){dialogOpen.querySelector('button')?.focus();return dialogOpen;}
 const status=globalThis.window?.junApp?.status?.()||null;
 if(status&&status.imported===false){toast(SETUP_TEXT.needRecords);return null;}
 const room=await fetch('/api/open-room',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
 if(room?.state==='live'){toast(SETUP_TEXT.cantLive);return null;}
 let now;try{now=await readNow(api);}catch(e){toast(e?.message||'설정을 읽지 못했어요.');return null;}
 // 처음 쓰는 PC(홈 칸 pending)만 방송 종류 추천(토크)을 미리 골라 둔다 — 쓰던 PC 는 비워 둬서 [다음]만 눌러도 장면이 안 바뀐다(묶음 4 검토)
 const fresh=readKey()==='pending';
 // 처음 고르기에서 추천 설정을 골랐으면(first-choice-ui.js — 엔진 firstChoice) 인사는 그 추천 인사를 그대로 두는 쪽을 미리 골라 둔다(3번 질문이 추천 인사를 덮지 않게)
 const recChosen=await api('first-choice').then(r=>r?.choice==='recommended').catch(()=>false);
 writeKey('done');
 // 인사: 새로 설치한 PC 는 처음 깔린 인사가 있어도 추천(짧게)을 미리 골라 둔다(사용성 점검 11번 — 새 DJ 인데 "지금 인사 그대로"가 골라져 추천과 엇갈렸음)
 const pick={kind:fresh?'talk':null,bank:now.bankOn===false?'off':'on',greet:now.join.length&&(!fresh||recChosen)?'keep':'short'};
 const d=document.createElement('dialog');d.className='ask-dialog mk-feel wd-dialog fs-dialog';d.setAttribute('aria-labelledby','fs-title');
 d.innerHTML=`<h2 id="fs-title">${esc(SETUP_TEXT.title)} <small class="fs-step"></small></h2><div class="fs-body"></div><div class="ask-actions fs-foot"></div>`;
 d.addEventListener('close',()=>{d.remove();if(dialogOpen===d)dialogOpen=null;});
 document.body.append(d);dialogOpen=d;
 const body=d.querySelector('.fs-body'),foot=d.querySelector('.fs-foot'),stepEl=d.querySelector('.fs-step');
 let at=0;const STEPS=4;
 const greetOptions=()=>now.join.length?[GREET_KEEP,...STARTER_GREET]:STARTER_GREET;
 const choice=(name,o,current,sub)=>`<button type="button" class="fs-opt" data-pick="${esc(name)}" data-val="${esc(o.key)}" aria-pressed="${o.key===current}"><b>${esc(o.label)}${o.recommended?` <span class="fs-rec">${esc(SETUP_TEXT.rec)}</span>`:''}</b>${sub?`<span>${esc(sub)}</span>`:''}</button>`;
 function paint(){
  stepEl.textContent=at<3?SETUP_TEXT.step(at+1,3):'';
  if(at===0)body.innerHTML=`<p class="fs-q"><b>${esc(SETUP_TEXT.q1)}</b><span>${esc(SETUP_TEXT.q1Sub)}</span></p><div class="fs-opts">${STARTER_KINDS.map(k=>choice('kind',k,pick.kind,k.sub)).join('')}</div>`;
  else if(at===1)body.innerHTML=`<p class="fs-q"><b>${esc(SETUP_TEXT.q2)}</b><span>${esc(SETUP_TEXT.q2Sub)}</span></p><div class="fs-opts">${STARTER_BANK.map(k=>choice('bank',k,pick.bank,k.sub)).join('')}</div>`;
  else if(at===2)body.innerHTML=`<p class="fs-q"><b>${esc(SETUP_TEXT.q3)}</b><span>${esc(SETUP_TEXT.q3Sub)}</span></p><div class="fs-opts">${greetOptions().map(g=>choice('greet',g,pick.greet,g.key==='keep'?SETUP_TEXT.keepSub(now.join.length):g.text?`예: ${greetPreview(g.text)}`:'인사 글을 비워 둬요.')).join('')}</div>`
   +`<div class="fs-chat" aria-label="채팅 미리 보기">${(()=>{const g=greetOptions().find(x=>x.key===pick.greet);const t=g?.key==='keep'?now.join[0]?.text:g?.text;return t?`<span class="fs-bubble"><b>먼치킨</b>${esc(greetPreview(t))}</span>`:'<span class="fs-bubble fs-bubble-off">인사를 보내지 않아요</span>';})()}</div>`;
  else{
   const list=plannedChanges(pick,now);
   body.innerHTML=`<p class="fs-q"><b>${esc(SETUP_TEXT.sum)}</b></p>${list.length?`<ul class="fs-sum">${list.map(c=>`<li>${esc(c.label)}</li>`).join('')}</ul><p class="muted fs-note">누른 뒤 5초 안에는 취소할 수 있어요. 나중에도 각 화면에서 바꿀 수 있어요.</p>`:`<p class="fs-none">${esc(SETUP_TEXT.sumNone)}</p>`}`;
  }
  const last=at===3,list=last?plannedChanges(pick,now):[];
  foot.innerHTML=(at>0?`<button type="button" data-fs="prev">${esc(SETUP_TEXT.prev)}</button>`:`<button type="button" data-fs="close">${esc(SETUP_TEXT.close)}</button>`)
   +(at<3?`<button type="button" class="ghost" data-fs="skip">${esc(SETUP_TEXT.skip)}</button><button type="button" class="primary" data-fs="next">${esc(SETUP_TEXT.next)}</button>`
    :list.length?`<button type="button" class="primary" data-fs="apply">${esc(SETUP_TEXT.apply)}</button>`:`<button type="button" class="primary" data-fs="close">${esc(SETUP_TEXT.close)}</button>`);
  (body.querySelector('.fs-opt[aria-pressed="true"]')||foot.querySelector('.primary'))?.focus();
 }
 d.addEventListener('click',e=>{
  const b=e.target?.closest?.('button');if(!b||!d.contains(b))return;
  if(b.dataset.pick){pick[b.dataset.pick]=b.dataset.val;paint();return;}
  const a=b.dataset.fs;
  if(a==='close')d.close();
  else if(a==='prev'){at=Math.max(0,at-1);paint();}
  else if(a==='next'){at=Math.min(3,at+1);paint();}
  else if(a==='skip'){if(at===0)pick.kind=null;else if(at===1)pick.bank=null;else if(at===2)pick.greet=null;at=Math.min(3,at+1);paint();}
  else if(a==='apply'){const list=plannedChanges(pick,now);d.close();void laterToast({label:SETUP_TEXT.applying,key:'first-setup',toast,run:()=>applyChanges(api,list),done:()=>SETUP_TEXT.done(list)});}
 });
 paint();
 try{d.showModal();}catch{d.setAttribute('open','');}
 return d;
}

// 홈 맨 위 칸. firstStatus = 켤 때 처음 받은 엔진 상태(Promise — 기록이 없던 PC 면 'pending' 으로 적어 둔다)
export function installFirstSetup({api,toast=()=>{},firstStatus=null}={}){
 Promise.resolve(firstStatus).then(s=>{if(s?.imported===false&&!readKey())writeKey('pending');}).catch(()=>{});
 let busy=false,lastLook=0;
 async function maybeCard({quick=false}={}){
  if(busy||readKey()!=='pending')return;
  // 상태 알림(몇 초마다)으로 불릴 때는 15초에 한 번만 본다
  if(quick&&Date.now()-lastLook<15000)return;lastLook=Date.now();
  const content=document.getElementById('content');if(!content||document.body.dataset.workspacePage!=='home'||content.querySelector('.fs-card'))return;
  busy=true;
  try{
   const sw=globalThis.window?.studioWindow;
   const [spoon,room]=await Promise.all([Promise.resolve(sw?.spoonLink?sw.spoonLink('status'):null).catch(()=>null),fetch('/api/open-room',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null)]);
   const status=globalThis.window?.junApp?.status?.()||null;
   if(!cardWanted({key:readKey(),status,spoon,room})||document.body.dataset.workspacePage!=='home'||content.querySelector('.fs-card'))return;
   const card=document.createElement('section');card.className='panel fs-card';card.setAttribute('aria-label',SETUP_TEXT.cardTitle);
   card.innerHTML=`<div class="fs-card-words"><b>${esc(SETUP_TEXT.cardTitle)} <em>선택</em></b><span>${esc(SETUP_TEXT.cardSub)}</span></div><div class="fs-card-acts"><button type="button" class="ghost" data-fs-card="later">${esc(SETUP_TEXT.cardLater)}</button><button type="button" class="ghost" data-fs-card="go">${esc(SETUP_TEXT.cardGo)}</button></div>`;
   card.addEventListener('click',e=>{const b=e.target?.closest?.('[data-fs-card]');if(!b)return;writeKey('done');card.remove();if(b.dataset.fsCard==='go')void openFirstSetup({api,toast});});
   const head=content.querySelector(':scope > #bot-setup')||content.querySelector(':scope > .page-head');
   if(head)head.after(card);else content.prepend(card);
  }finally{busy=false;}
 }
 globalThis.addEventListener?.('jun-page',e=>{if(e?.detail?.key==='home')setTimeout(()=>void maybeCard(),300);});
 globalThis.addEventListener?.('jun-status',()=>void maybeCard({quick:true}));
 return{maybeCard};
}
