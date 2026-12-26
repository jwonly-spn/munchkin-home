// 바로 버튼 판(2026-12-12 대격변 묶음 3 — 기획서 "홈의 '바로 시작' 단추를 크게 키워 게임 시작·다음 문제·끝내기, 신청곡 다음·마감, 소리 정지를 한 판에 모아요. F1~F8 키로도 눌러요").
// 메뉴 "방송 중 › 바로 버튼 판"(봇 프로그램 개인용·배포용) · 홈 무대 바로 시작 줄 끝 [바로 버튼 판 ›] · [창] 메뉴로 따로 띄우기도 된다.
// 8칸은 방송판 배치(boardLayout.quick — 엔진 board-cards.mjs)를 그대로 쓴다 → 송출 봇 칸 F1~F8 · 휴대폰 리모컨 바로 버튼과 같은 번호 = 같은 일.
// 단추를 누르면 POST /api/bot/cards/act {key,act}(상황판 칸 단추·송출·휴대폰과 같은 길 — 지금 할 수 있는 일만). 청취자가 치는 !명령을 대신 치지 않는다.
// F키 받는 범위(boardLayout.hotkeys — 송출과 같은 값): 'focus' 먼치킨 창이 앞에 있을 때만(처음) · 'global' 다른 창이 앞에 있어도 · 'off' 안 씀.
// 상대 창이 전역 키 인수를 명시한 동안에만 등록을 양보한다. 글 칸 안에서는 F키를 받지 않는다.
// 맨 위 [오프닝]·[클로징](routine-ui.js) · [시작 전 점검](start-check.js).
import {QUICK_ACTIONS,QUICK_RECOMMENDED} from './board-scenes.js';
import {onKeyAction,keyOf,keyLabel,setGlobalWanted,onKeysChange} from './keymap.js';
import {ROUTINE_STEPS,ROUTINE_TEXT,CHAT_MAX,readRoutine,saveRoutine,runRoutine,onRoutine,sendBotChat} from './routine-ui.js';
import {poller} from './board-kit.js';
import {undoableAct,laterToast} from './undo-band.js';

export const DECK_TEXT=Object.freeze({
 title:'바로 버튼 판',desc:'방송 중에 자주 누르는 단추 8개를 크게 모았어요. F1~F8 키로도 눌러요.',
 empty:'비어 있어요',emptyHint:'단추 고르기에서 넣어요',cant:'지금은 못 해요',
 pick:'단추 고르기',recommend:'추천으로 채우기',check:'시작 전 점검',
 // 빈 판 맨 위 큰 안내(2026-12-12 사용성 점검 9번 — [추천으로 채우기]가 한참 아래 "단추 고르기" 안에만 있었음)
 fillHead:'아직 넣은 단추가 없어요',fillSub:'많이 쓰는 단추 8개로 먼저 채워 두고, 나중에 아래 단추 고르기에서 바꿀 수 있어요.',
 hotkeyHead:'F1~F8 키 받기',
});
export const HOTKEY_MODES=Object.freeze([['focus','먼치킨 창이 앞에 있을 때만'],['global','다른 창이 앞에 있어도'],['off','안 써요']]);
export const QUICK_IDS=Object.freeze([1,2,3,4,5,6,7,8].map(n=>'quick.'+n));
const LABEL=new Map(QUICK_ACTIONS.map(([k,a,l])=>[k+':'+a,l]));
export const quickLabel=(key,act)=>LABEL.get(key+':'+act)||'';

// 8칸 → [{n, key, act, label, ok, confirm, subject}] (빈 칸은 key:null). cards = 엔진 방송판 칸(지금 보이는 단추만 ok).
//  subject = 그 칸의 지금 대상(엔진 board-cards.mjs cardSubject — 묻는 후원 · 그 게임 번호). 5초 미루는 일은 이것을 같이 보내 대상이 바뀌면 하지 않는다.
export function deckSlots(quick,cards){
 const q=Array.isArray(quick)?quick:[];
 return[0,1,2,3,4,5,6,7].map(i=>{
  const s=Array.isArray(q[i])?q[i]:null,n=i+1;
  if(!s||!LABEL.has(s[0]+':'+s[1]))return{n,key:null,act:null,label:'',ok:false};
  const card=cards?.[s[0]],a=(card?.acts||[]).find(x=>x?.id===s[1]);
  return{n,key:s[0],act:s[1],label:quickLabel(s[0],s[1]),ok:Boolean(a),...(a?.confirm?{confirm:String(a.confirm)}:{}),...(typeof card?.subject==='string'?{subject:card.subject}:{})};
 });
}
// 빈 판이면 추천 8칸
export const isEmptyQuick=quick=>!(Array.isArray(quick)&&quick.some(Boolean));
export const recommendedQuick=()=>QUICK_RECOMMENDED.map(r=>[r[0],r[1]]);
// 전역 키를 걸지: DJ 가 '다른 창이 앞에 있어도'를 골랐고 · 상대 앱이 바로 버튼 키를 맡지 않았고 · 이 창이 먼치킨 본 창일 때만
export const wantGlobal=({mode,studioOnline,mainWindow})=>mode==='global'&&studioOnline!==true&&mainWindow===true;
// 키를 받을지(앱 안 키 · 전역 키 둘 다): 안 씀이면 아니고, 글 칸에 커서가 있으면 아니다(이 창이 앞에 있을 때)
export function takeKey({mode,type,focused,typing}){
 if(mode==='off'||!mode)return false;
 if(type==='global')return !(focused&&typing);
 return mode==='focus'||mode==='global';
}

const isTyping=el=>Boolean(el&&(el.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName||'')));
const mainWindow=()=>{try{const s=String(globalThis.location?.search||'');return !/[?&]page=/.test(s)&&!/[?&]embed=1(?:&|$)/.test(s);}catch{return false;}};
async function getJson(url){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Object.assign(Error('HTTP '+r.status),{status:r.status});return r.json();}

// ── 상태(키·화면이 같이 본다) ─────────────────────────────
const state={layout:null,cards:null,studioOnline:false,at:0};
const watchers=new Set();
const tell=()=>{for(const fn of[...watchers]){try{fn(state);}catch{}}};
export async function refreshDeck({api,cards=true}={}){
 const [lay,board,link]=await Promise.all([
  api('f/board/layout').then(r=>r?.layout||null).catch(()=>null),
  cards?api('board').then(r=>r?.cards||null).catch(()=>null):Promise.resolve(state.cards),
  getJson('/api/bot/link').then(r=>r?.online===true&&r?.peer?.quickKeys===true).catch(()=>false),
 ]);
 if(lay)state.layout=lay;state.cards=board;state.studioOnline=link;state.at=Date.now();
 syncGlobal();tell();return state;
}
function syncGlobal(){
 const want=wantGlobal({mode:state.layout?.hotkeys,studioOnline:state.studioOnline,mainWindow:mainWindow()});
 setGlobalWanted(want?QUICK_IDS:[]);
}
// 단추 하나 누르기 → 끝난 글(못 하면 throw)
//  끝내기·취소·박제 칸(undo-band.js undoableAct)은 5초 미루고 [되돌리기] 띠를 띄운다 — 그때는 기다리지 않고 '' 를 돌려주고, 끝난 글은 toast 로 따로 알린다.
//   미룰 때는 누를 때 본 칸 대상(slot.subject)을 같이 보내 5초 사이 대상이 바뀌면 엔진이 하지 않는다("상황이 바뀌어 하지 않았어요.") ·
//   같은 단추가 이미 5초를 기다리는 중이면 새로 미루지 않는다("이미 5초 뒤에 해요."). 소리 정지는 늘 바로.
export async function pressSlot(slot,{api,toast=()=>{}}={}){
 if(!slot?.key)throw Error('넣은 단추가 없어요. 바로 버튼 판 › 단추 고르기에서 정해요.');
 const what=undoableAct(slot.key,slot.act),body={key:slot.key,act:slot.act,...(what&&typeof slot.subject==='string'?{subject:slot.subject}:{})};
 const go=async()=>{const r=await api('cards/act',body);if(r?.cards)state.cards=r.cards;tell();return String(r?.done||'했어요.');};
 if(what){void laterToast({label:`${slot.label||what}`,run:go,toast,key:`card:${slot.key}:${slot.act}`});return '';}
 return go();
}
async function saveLayout(api,change,toast){
 const base=state.layout||(await api('f/board/layout'))?.layout;if(!base)throw Error('방송판 배치를 읽지 못했어요.');
 const next=change(JSON.parse(JSON.stringify(base)));
 const r=await api('f/board/layout',{layout:next});
 if(r?.layout)state.layout=r.layout;syncGlobal();tell();
 return state.layout;
}

// ── 키(앱을 켤 때 한 번 — manager.js applyProgram) ─────────────
let keysInstalled=false,playPad;
export function bindSoundPads(handler){playPad=handler;}
export function installQuickKeys({api,toast=()=>{},navigate=()=>{},has=()=>true}={}){
 if(keysInstalled)return;keysInstalled=true;
 let pressing=false;
 const run=async n=>{
  if(pressing)return;pressing=true;
  try{
   if(!state.layout||Date.now()-state.at>5000)await refreshDeck({api});
   if(state.layout?.hotkeys==='off'||await playPad?.(n))return;
   const slot=deckSlots(state.layout?.quick,state.cards)[n-1];
   if(!slot.key){toast(`F${n} 에 넣은 단추가 없어요. 바로 버튼 판 › 단추 고르기에서 정해요.`);return;}
   if(!slot.ok){toast(`${slot.label}: 지금은 할 수 없어요.`);return;}
   const text=await pressSlot(slot,{api,toast});if(text)toast(text);
  }catch(e){toast(e?.message||'하지 못했어요. 다시 눌러 주세요.');}
  finally{pressing=false;}
 };
 QUICK_IDS.forEach((id,i)=>onKeyAction(id,e=>{
  if(!has())return false;
  const type=e?.type==='global'?'global':'app';
  const focused=(()=>{try{return document.hasFocus();}catch{return false;}})();
  const active=document.activeElement;
  if(!takeKey({mode:state.layout?.hotkeys||'focus',type,focused,typing:isTyping(active?.shadowRoot?.activeElement||active)}))return false;
  void run(i+1);
 }));
 const routine=kind=>()=>{if(!has())return false;void runRoutine(kind,{api,send:sendBotChat,navigate,toast});};
 onKeyAction('bot.opening',routine('opening'));
 onKeyAction('bot.closing',routine('closing'));
 // 창이 앞에 올 때와 전역 키를 쓰는 동안 1분마다 상대 앱이 키를 맡았는지 다시 확인한다.
 const again=()=>{void refreshDeck({api,cards:false}).catch(()=>{});};
 again();
 globalThis.addEventListener?.('focus',again);
 setInterval(()=>{if(state.layout?.hotkeys==='global')again();},60000);
}

// ── 화면 ─────────────────────────────────────────────
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function slotHtml(s,escape=esc){
 const k=keyOf('quick.'+s.n),kbd=k?`<kbd class="qd-kbd">${escape(keyLabel(k))}</kbd>`:'';
 if(!s.key)return `<button type="button" class="qd-btn" data-slot="${s.n}" data-empty="1" disabled>${kbd}<b>${DECK_TEXT.empty}</b><span>${DECK_TEXT.emptyHint}</span></button>`;
 return `<button type="button" class="qd-btn" data-slot="${s.n}" data-ok="${s.ok?1:0}"${s.ok?'':' aria-disabled="true"'}${s.key==='sound'?' data-sound="1"':''}>${kbd}<b>${escape(s.label)}</b><span>${s.ok?'':DECK_TEXT.cant}</span></button>`;
}
// 빈 판 맨 위: 큰 [추천으로 채우기](누르면 아래 "단추 고르기"의 같은 단추와 같은 일 — data-recommend)
export function emptyFillHtml(){
 return `<div class="qd-fill panel" role="note"><p><b>${DECK_TEXT.fillHead}</b><span>${DECK_TEXT.fillSub}</span></p><button type="button" class="primary qd-fill-btn" data-recommend>${DECK_TEXT.recommend}</button></div>`;
}
function routineHtml(r){
 if(!r)return '';
 return `<ol class="qd-steps" aria-label="${esc(ROUTINE_TEXT[r.kind])} 진행">${r.steps.map(s=>`<li data-state="${esc(s.state)}"><span class="qd-dot" aria-hidden="true"></span><b>${esc(s.label)}</b><span>${esc(s.state==='running'?ROUTINE_TEXT.running:s.state==='done'?(s.note||ROUTINE_TEXT.done):s.state==='failed'?(s.note||ROUTINE_TEXT.failed):ROUTINE_TEXT.waiting)}</span></li>`).join('')}</ol>`;
}
function settingsHtml(layout,routine){
 const quick=Array.isArray(layout?.quick)?layout.quick:[];
 const opts=sel=>`<option value="">비워 두기</option>`+QUICK_ACTIONS.filter(([k,a])=>k+':'+a!=='kiugi:bet'||sel==='kiugi:bet').map(([k,a,l])=>`<option value="${esc(k+':'+a)}"${sel===k+':'+a?' selected':''}>${esc(l)}</option>`).join('');
 const slots=[0,1,2,3,4,5,6,7].map(i=>{const q=quick[i],v=Array.isArray(q)?q[0]+':'+q[1]:'';const k=keyOf('quick.'+(i+1));return `<label class="qd-pick"><span>${k?esc(keyLabel(k)):(i+1)+'번'}</span><select data-pick="${i}">${opts(v)}</select></label>`;}).join('');
 const mode=layout?.hotkeys||'focus';
 const modes=HOTKEY_MODES.map(([v,l])=>`<button type="button" class="wd-btn" data-mode="${v}" aria-pressed="${v===mode}">${esc(l)}</button>`).join('');
 const steps=kind=>ROUTINE_STEPS[kind].map(s=>{const v=routine[kind][s.id];return `<div class="qd-step"><label><input type="checkbox" data-step="${kind}:${s.id}"${v.on?' checked':''}> ${esc(s.label)}</label>${s.text?`<textarea data-text="${kind}:${s.id}" maxlength="${CHAT_MAX}" rows="2" aria-label="${esc(s.label)} 글">${esc(v.text)}</textarea>`:''}</div>`;}).join('');
 return `<details class="qd-set panel"><summary>${DECK_TEXT.pick}</summary>`
  +`<div class="qd-set-row"><h3>단추 8칸</h3><button type="button" class="ghost small" data-recommend>${DECK_TEXT.recommend}</button></div><div class="qd-picks">${slots}</div>`
  +`<h3>${DECK_TEXT.hotkeyHead}</h3><div class="qd-modes" role="group" aria-label="${DECK_TEXT.hotkeyHead}">${modes}</div>`
  +`<p class="muted qd-note">글 칸에 글을 적는 동안에는 F키를 받지 않아요. 키는 단축키 설정에서 바꿔요.</p>`
  +`<h3>오프닝</h3><div class="qd-steps-set">${steps('opening')}</div><h3>클로징</h3><div class="qd-steps-set">${steps('closing')}</div>`
  +`<p class="muted qd-note">인사 채팅은 봇 이름으로 나가요(${CHAT_MAX}자까지).</p></details>`;
}

export async function renderQuickDeck({root,api,escape=esc,head,toast=()=>{},isCurrent=()=>true,navigate=()=>{}}){
 installQuickKeys({api,toast,navigate});
 root.innerHTML=head(DECK_TEXT.title,DECK_TEXT.desc)
  +`<section class="qd" aria-label="${DECK_TEXT.title}">`
  +`<div class="qd-top"><button type="button" class="qd-routine" data-routine="opening">${ROUTINE_TEXT.opening}<span>인사·신청곡 열기</span></button>`
  +`<button type="button" class="qd-routine" data-routine="closing">${ROUTINE_TEXT.closing}<span>신청곡 마감·끝 인사·오늘 카드</span></button>`
  +`<button type="button" class="qd-check ghost" data-check>${DECK_TEXT.check}</button></div>`
  +`<div class="qd-progress" data-progress aria-live="polite"></div>`
  +`<div data-voice-box></div>`
  +`<div data-fill></div>`
  +`<div class="qd-grid" data-grid></div>`
  +`<div data-settings></div></section>`;
 const fillBox=root.querySelector('[data-fill]'),grid=root.querySelector('[data-grid]'),progress=root.querySelector('[data-progress]'),setBox=root.querySelector('[data-settings]');
 // 음성 명령 칸(2026-12-12 대격변 묶음 8 — voice-ui.js): 말로 이 판의 단추를 누른다. 못 불러와도 판은 그대로.
 let offVoice=()=>{};
 void import('./voice-ui.js').then(m=>{if(isCurrent())offVoice=m.wireVoiceCard(root.querySelector('[data-voice-box]'),{toast});}).catch(()=>{});
 let lastGrid='',setPainted=false,armed=null,armTimer=0;
 const paint=()=>{
  if(!isCurrent())return;
  const slots=deckSlots(state.layout?.quick,state.cards),html=slots.map(s=>slotHtml(s,escape)).join('');
  if(html!==lastGrid){lastGrid=html;grid.innerHTML=html;armed=null;}
  const fill=state.layout&&isEmptyQuick(state.layout.quick)?emptyFillHtml():'';if(fillBox._h!==fill){fillBox.innerHTML=fill;fillBox._h=fill;}
  if(!setPainted&&state.layout){setPainted=true;setBox.innerHTML=settingsHtml(state.layout,readRoutine());}
  else if(setPainted&&state.layout){for(const m of setBox.querySelectorAll('[data-mode]'))m.setAttribute('aria-pressed',String(m.dataset.mode===(state.layout.hotkeys||'focus')));}
 };
 watchers.add(paint);
 const offRoutine=onRoutine(r=>{progress.innerHTML=routineHtml(r);for(const b of root.querySelectorAll('[data-routine]'))b.disabled=Boolean(r&&!r.end);});
 const offKeys=onKeysChange(()=>{lastGrid='';setPainted=false;paint();});
 const onDeckClick=async e=>{
  const b=e.target?.closest?.('button');if(!b||!root.contains(b))return;
  if(b.dataset.routine){void runRoutine(b.dataset.routine,{api,send:sendBotChat,navigate,toast});return;}
  if(b.dataset.check!==undefined){void import('./start-check.js').then(m=>m.openStartCheck({api,toast,navigate})).catch(()=>toast('시작 전 점검을 열지 못했어요.'));return;}
  if(b.dataset.mode){const v=b.dataset.mode;try{await saveLayout(api,l=>{l.hotkeys=v;return l;});paint();toast(v==='off'?'F1~F8 키를 쓰지 않아요.':v==='global'?'다른 창이 앞에 있어도 F1~F8 을 받아요.':'먼치킨 창이 앞에 있을 때만 F1~F8 을 받아요.');}catch(err){toast(err.message);}return;}
  if(b.dataset.recommend!==undefined){try{await saveLayout(api,l=>{l.quick=recommendedQuick();return l;});setPainted=false;paint();toast('추천 단추로 채웠어요.');}catch(err){toast(err.message);}return;}
  const n=Number(b.dataset.slot);if(!n)return;
  const slot=deckSlots(state.layout?.quick,state.cards)[n-1];
  if(!slot.ok){toast(slot.key?`${slot.label}: 지금은 할 수 없어요.`:DECK_TEXT.emptyHint);return;}
  // 되돌리기 어려운 일(끝내기 등)은 화면 단추만 두 번 누르기 — F키는 송출과 같이 한 번에
  if(slot.confirm&&armed!==n){armed=n;clearTimeout(armTimer);b.dataset.armed='1';b.querySelector('span').textContent=slot.confirm;armTimer=setTimeout(()=>{armed=null;lastGrid='';paint();},4000);return;}
  armed=null;clearTimeout(armTimer);b.disabled=true;
  try{const text=await pressSlot(slot,{api,toast});if(text)toast(text);}catch(err){toast(err.message);}
  finally{b.disabled=false;lastGrid='';void refreshDeck({api}).catch(()=>{});}
 };
 root.addEventListener('click',onDeckClick);
 let textTimer=0;
 const routineNow=()=>{const r=readRoutine();for(const c of setBox.querySelectorAll('[data-step]')){const [k,id]=c.dataset.step.split(':');r[k][id].on=c.checked;}for(const t of setBox.querySelectorAll('[data-text]')){const [k,id]=t.dataset.text.split(':');r[k][id].text=t.value;}return r;};
 setBox.addEventListener('change',async e=>{
  const t=e.target;
  if(t?.dataset?.pick!==undefined){const i=Number(t.dataset.pick),v=t.value?t.value.split(':'):null;try{await saveLayout(api,l=>{const q=Array.isArray(l.quick)?l.quick.slice(0,8):[];while(q.length<8)q.push(null);q[i]=v?[v[0],v[1]]:null;l.quick=q;return l;});toast('단추를 바꿨어요.');}catch(err){toast(err.message);}return;}
  if(t?.dataset?.step!==undefined)saveRoutine(routineNow());
 });
 setBox.addEventListener('input',e=>{if(e.target?.dataset?.text===undefined)return;clearTimeout(textTimer);textTimer=setTimeout(()=>saveRoutine(routineNow()),400);});
 setBox.addEventListener('focusout',e=>{if(e.target?.dataset?.text===undefined)return;clearTimeout(textTimer);const r=saveRoutine(routineNow());e.target.value=r[e.target.dataset.text.split(':')[0]][e.target.dataset.text.split(':')[1]].text;});
 const poll=poller(async()=>{await refreshDeck({api});},3000,{alive:isCurrent});
 await refreshDeck({api}).catch(()=>{});paint();
 if(isEmptyQuick(state.layout?.quick))setBox.querySelector('details')?.setAttribute('open','');
 return()=>{root.removeEventListener('click',onDeckClick);poll.stop();watchers.delete(paint);offRoutine();offKeys();offVoice();clearTimeout(armTimer);clearTimeout(textTimer);};
}
