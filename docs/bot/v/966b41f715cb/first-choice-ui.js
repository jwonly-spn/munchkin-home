// 처음 켤 때 고르기 창(2026-12-12 사용성 점검 39 — 지원 님 "처음 쓰는 사람들한테는, 안녕하세요 끝판왕 봇, 먼치킨이에요!! … 백지로 시작하기 / 추천 설정으로 시작하기 … 웹봇 봇 송출 전부").
//  봇 PC 본 창 · 송출 안 먼치킨 화면(?embed=1) · 먼치킨 모바일(웹봇) 세 곳에서 같은 창. 엔진 GET /api/bot/first-choice 가 ask:true 일 때만(새로 만든 기록 — setup.mjs firstChoice:null).
//  [백지로 시작하기] → POST first-choice {choice:'blank'} · [추천 설정으로 시작하기] → {choice:'recommended'}(엔진 recommended-setup.mjs — 44가지, 웹은 PC 전용 항목 빼고)
//  꼭 둘 중 하나를 눌러야 닫힌다(12/12 밤 지원 님 "안내창 좀 크게 … 귀찮다고 읽지도 않고 끌 수도 있잖아") — ✕ 없음 · Esc·창 바깥 눌러도 안 닫힘(closedby=none + cancel 막기 · 그래도 닫히면 다시 띄움).
//  위에 새 먼치킨 고양이(feel/art/cat-wave.webp — 손 흔드는 새 디자인 고양이)를 크게.
//  켤 때 다른 큰 창과 겹치지 않게: 문지기(startup-gate.js)에 'choice' 를 "정하는 중"으로 걸고(뒤 차례 창들이 기다림) 바로 잡는다. 이미 다른 창이 잡았으면 그 창이 닫힌 뒤(whenCalm).
//  [도움] › [추천 설정 다시 적용](UIUX 고침 2 — 예전 ⋯ 메뉴 › 처음 시작·안 될 때) = confirmRecommended(확인 뒤 POST recommended {overwrite:true}).
//  오프닝 인사 채팅(원버튼 루틴)은 이 화면 설정(routine-ui.js jun-routine)이라 엔진 답의 screen.routineGreet 를 여기서 적는다.
// 청취자 정보는 읽지도 보내지도 않는다.
import {bigWindowOpen,whenCalm} from './startup-gate.js';

export const FIRST_CHOICE_TEXT=Object.freeze({
 title:'안녕하세요, 끝판왕 봇 먼치킨이에요!',
 sub:'먼치킨은 기능이 아주 많아서 처음엔 익숙해지는 데 시간이 걸릴 수 있어요.\n그래서 처음 쓰시는 분께 추천 설정을 미리 켜 드리려 해요.\n어떻게 시작할까요?',
 blank:'백지로 시작하기',blankSub:'처음부터 하나하나 직접 정해요. 인사·감사 글은 비어 있어요.',
 rec:'추천 설정으로 시작하기',recSub:'추천대로 써 보다가 불편한 곳만 바꿔요.',badge:'추천',
 sumTitle:'추천 설정으로 시작하면',
 sum:Object.freeze(['들어오고 나갈 때 인사, 후원·좋아요·하트·팔로우 감사 인사를 채팅에 보내요','출석·채팅·좋아요 포인트와 통장·룰렛을 켜요','초성퀴즈·OX·밸런스 게임과 신청곡을 켜요']),
 more:'켜고 끄는 것 모두 보기',legend:'줄 그은 것은 꺼 둬요.',
 foot:'추천 설정은 [도움] › [추천 설정 다시 적용]에서 언제든 다시 맞출 수 있어요. 첫 방송까지 남은 일은 홈 맨 위 카드에서 이어 해요.',
 busy:'맞추는 중…',
 doneRec:'추천 설정으로 맞췄어요. 불편한 곳은 그 화면에서 바꿔 주세요.',
 doneBlank:'백지로 시작해요. 쓰고 싶은 기능을 하나씩 켜 보세요.',
 already:'이미 시작 방법을 골랐어요.',
 // 다시 적용(⋯ 메뉴)
 againTitle:'추천 설정 다시 적용',
 againAsk:'지금 설정을 추천 값으로 덮어써요. 계속할까요?',
 againNote:'인사·감사 글은 추천 문구로 바뀌고, 추천에 들어 있는 기능은 켜거나 꺼요. 룰렛 항목·메뉴판·명령어 이름 같은 다른 설정은 그대로예요.',
 againGo:'덮어쓰기',againCancel:'취소',
 againDone:'추천 설정으로 다시 맞췄어요.',
});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON_BLANK=svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/>');
// 새 디자인 먼치킨 고양이(대격변 묶음 1 feel/art — 손 흔들며 인사)
const CAT_URL=new URL('/bot/feel/art/cat-wave.webp',import.meta.url).href;
const ICON_REC=svg('<path d="m12 3 2.5 5.3 5.5.8-4 3.9 1 5.5L12 15.9 7 18.5l1-5.5-4-3.9 5.5-.8Z"/>');

// CSS 는 처음 쓸 때 한 번(manager.html 머리줄은 그대로 — 봇·송출 안·웹봇이 같은 manager.html)
function ensureCss(doc=globalThis.document){
 if(!doc?.head||doc.querySelector('link[data-fc-css]'))return;
 const l=doc.createElement('link');l.rel='stylesheet';l.href='/bot/v/966b41f715cb/first-choice.css';l.dataset.fcCss='1';doc.head.append(l);
}

// 오프닝 인사 채팅 끄기 같은 화면 설정(엔진 답 screen)
export async function applyScreen(screen){
 if(!screen||typeof screen!=='object')return false;
 if(screen.routineGreet===false||screen.routineGreet===true){
  try{const m=await import('./routine-ui.js');const r=m.readRoutine();r.opening.greet.on=screen.routineGreet;m.saveRoutine(r);return true;}catch{return false;}
 }
 return false;
}

// 미리 보기(엔진 preview.summary) → 접는 칸 안의 칩
export function summaryHtml(summary){
 const cats=Array.isArray(summary)?summary.filter(c=>(c.on?.length||c.off?.length)):[];
 if(!cats.length)return '';
 return `<details class="fc-more"><summary>${esc(FIRST_CHOICE_TEXT.more)}</summary><div class="fc-cats">${cats.map(c=>`<div class="fc-cat"><b>${esc(c.label)}</b><div class="fc-chips">${(c.on||[]).map(n=>`<span class="fc-chip on">${esc(n)}</span>`).join('')}${(c.off||[]).map(n=>`<span class="fc-chip off" aria-label="${esc(n)} 끔">${esc(n)}</span>`).join('')}</div></div>`).join('')}</div><p class="fc-legend">${esc(FIRST_CHOICE_TEXT.legend)}</p></details>`;
}

let openNow=null;
// 고르기 창 열기. api(route, body?) · toast(text) · onApplied() = 설정이 바뀐 뒤(지금 화면 다시 그리기) · info = GET first-choice 답(없으면 읽는다)
export async function openFirstChoice({api,toast=()=>{},onApplied=()=>{},info=null,doc=globalThis.document}={}){
 if(openNow?.isConnected)return openNow;
 let state=info;
 if(!state){try{state=await api('first-choice');}catch{return null;}}
 if(!state?.ask)return null;
 ensureCss(doc);
 const T=FIRST_CHOICE_TEXT;
 const d=doc.createElement('dialog');d.className='mk-feel fc-dialog';d.setAttribute('closedby','none');d.setAttribute('aria-labelledby','fc-title');d.setAttribute('aria-describedby','fc-sub');d.dataset.firstChoice='1';
 d.innerHTML=`<div class="fc-wrap"><div class="fc-scroll">`
  +`<div class="fc-head"><img class="fc-cat" src="${esc(CAT_URL)}" alt="" width="420" height="396" decoding="async" draggable="false"><h2 id="fc-title">${esc(T.title)}</h2><p id="fc-sub">${esc(T.sub)}</p></div>`
  +`<div class="fc-sum"><p class="fc-sum-title">${esc(T.sumTitle)}</p><ul>${T.sum.map(l=>`<li>${esc(l)}</li>`).join('')}</ul></div>`
  +summaryHtml(state.preview?.summary)
  +`<div class="fc-picks" role="group" aria-label="시작 방법">`
  +`<button type="button" class="fc-pick" data-fc="blank"><span class="fc-ico">${ICON_BLANK}</span><b>${esc(T.blank)}</b><span>${esc(T.blankSub)}</span></button>`
  +`<button type="button" class="fc-pick fc-rec" data-fc="recommended"><span class="fc-badge">${esc(T.badge)}</span><span class="fc-ico">${ICON_REC}</span><b>${esc(T.rec)}</b><span>${esc(T.recSub)}</span></button>`
  +`</div>`
  +`<p class="fc-err" role="alert"></p></div><p class="fc-foot">${esc(T.foot)}</p></div>`;
 let busy=false,chosen=false,fails=0;
 const err=d.querySelector('.fc-err');
 async function choose(choice){
  if(busy)return;busy=true;err.textContent='';
  const picks=[...d.querySelectorAll('.fc-pick')];picks.forEach(b=>{b.disabled=true;});
  const btn=d.querySelector(`[data-fc="${choice}"] b`),was=btn?.textContent;if(btn&&choice==='recommended')btn.textContent=T.busy;
  try{
   const r=await api('first-choice',{choice});
   if(r?.screen)await applyScreen(r.screen);
   chosen=true;d.close();
   toast(r?.already?T.already:choice==='recommended'?T.doneRec:T.doneBlank);
   if(choice==='recommended'&&!r?.already){try{onApplied(r);}catch{}}
  }catch(e){
   busy=false;picks.forEach(b=>{b.disabled=false;});if(btn&&was)btn.textContent=was;
   err.textContent=String(e?.message||'저장하지 못했어요. 다시 눌러 주세요.');
   // 저장이 세 번 잇달아 안 되면(연결 끊김 등) 화면을 못 쓰게 막지 않게 "나중에 고를게요"를 보여 준다 — 이번 실행만 닫고, 다음에 켜면 다시 물어요(12/12 검토)
   if(++fails>=3&&!d.querySelector('[data-fc-later]')){const l=doc.createElement('button');l.type='button';l.className='fc-later';l.dataset.fcLater='1';l.textContent='나중에 고를게요';
    l.addEventListener('click',()=>{chosen=true;d.close();});err.after(l);}
  }
 }
 d.addEventListener('click',e=>{const b=e.target?.closest?.('[data-fc]');if(!b||!d.contains(b))return;void choose(b.dataset.fc);});
 // 쉽게 꺼지지 않게: Esc·창 바깥은 아무 일 없음(manager.js 의 Esc 닫기도 defaultPrevented 로 건너뜀)
 d.addEventListener('cancel',e=>e.preventDefault());
 d.addEventListener('keydown',e=>{if(e.key==='Escape')e.preventDefault();});
 d.addEventListener('close',()=>{
  if(!chosen&&d.isConnected){try{d.showModal();}catch{d.setAttribute('open','');}return;}
  d.remove();if(openNow===d)openNow=null;
 });
 doc.body.append(d);openNow=d;
 try{d.showModal();}catch{d.setAttribute('open','');}
 d.querySelector('.fc-rec')?.focus();
 return d;
}

// ⋯ 메뉴 [추천 설정 다시 적용]: 확인 창 → POST recommended {overwrite:true}
export async function confirmRecommended({api,toast=()=>{},onApplied=()=>{},doc=globalThis.document}={}){
 ensureCss(doc);
 const T=FIRST_CHOICE_TEXT;
 const d=doc.createElement('dialog');d.className='ask-dialog mk-feel fc-ask';d.setAttribute('aria-labelledby','fc-ask-title');
 d.innerHTML=`<h2 id="fc-ask-title">${esc(T.againTitle)}</h2><p><b>${esc(T.againAsk)}</b></p><p>${esc(T.againNote)}</p><p class="fc-err" role="alert"></p><div class="ask-actions"><button type="button" data-fca="no">${esc(T.againCancel)}</button><button type="button" class="primary" data-fca="go">${esc(T.againGo)}</button></div>`;
 d.addEventListener('close',()=>d.remove());
 doc.body.append(d);
 return new Promise(resolve=>{
  d.addEventListener('close',()=>resolve(d.dataset.done==='1'));
  d.addEventListener('click',async e=>{
   const b=e.target?.closest?.('[data-fca]');if(!b)return;
   if(b.dataset.fca==='no'){d.close();return;}
   if(b.disabled)return;b.disabled=true;
   try{
    const r=await api('recommended',{overwrite:true});
    if(r?.screen)await applyScreen(r.screen);
    d.dataset.done='1';d.close();toast(T.againDone);try{onApplied(r);}catch{}
   }catch(err){b.disabled=false;d.querySelector('.fc-err').textContent=String(err?.message||'저장하지 못했어요.');}
  });
  try{d.showModal();}catch{d.setAttribute('open','');}
  d.querySelector('[data-fca="no"]')?.focus();
 });
}

// 켤 때 한 번(manager.js — 봇 프로그램 본 창·송출 안 먼치킨 화면·먼치킨 모바일). gate = 이 창의 문지기(ownedGate — claim·hold·release·used)
//  기록이 아직 없으면(409) 기록이 생긴 뒤(jun-status imported) 다시 본다. 한 실행에 한 번만 띄운다.
export function installFirstChoice({api,toast=()=>{},onApplied=()=>{},gate=null,win=globalThis.window,doc=globalThis.document,calm=whenCalm,wait=ms=>new Promise(r=>setTimeout(r,ms)),open=openFirstChoice,isOpen=()=>bigWindowOpen(doc)}={}){
 let shown=false,looking=false,laterWatch=false;
 const ask=async()=>{try{const s=await api('first-choice');return s;}catch(e){return e?.status===409?{later:true}:null;}};
 const show=info=>{if(shown)return;shown=true;void open({api,toast,onApplied,info,doc});};
 async function first(){
  if(looking||shown)return;looking=true;
  const done=gate?.hold?.('choice')||(()=>{});
  try{
   const s=await ask();
   if(s?.later){done();watchLater();return;}
   if(!s?.ask){done();shown=true;return;}
   let took=false;try{took=gate?(await (gate.claim?gate.claim('choice'):gate.take('choice')))===true:!isOpen();}catch{took=false;}
   done();
   // 차례는 잡았어도 문지기를 거치지 않는 큰 창(첫 방송 매니저 지정 안내 — 방송 사고라 바로 뜬다)이 이미 떠 있으면 그 창이 닫힌 뒤에(12/12 합친 판 확인 — 두 창이 겹쳐 떴다)
   if(took&&isOpen()){await calm({doc,gate});const again=await ask();if(again?.ask&&!isOpen())show(again);return;}
   if(took){show(s);return;}
   // 다른 큰 창이 먼저 떠 있으면 닫힌 뒤 · 송출 안 화면이 띄울 차례면 잠시 기다렸다가 아직도 안 골랐을 때만
   if(gate?.used&&gate.used!=='choice')await calm({doc,gate});else await wait(15000);
   const again=await ask();
   if(again?.ask&&!isOpen())show(again);
  }finally{looking=false;}
 }
 function watchLater(){
  if(laterWatch)return;laterWatch=true;
  win?.addEventListener?.('jun-status',async e=>{
   if(shown||looking||e?.detail?.imported!==true)return;
   looking=true;
   try{const s=await ask();if(!s?.ask){if(s&&!s.later)shown=true;return;}await calm({doc,gate:gate||{settled:async()=>{}}});const again=await ask();if(again?.ask&&!isOpen())show(again);}
   finally{looking=false;}
  });
 }
 void first();
 return{first,get shown(){return shown;}};
}
