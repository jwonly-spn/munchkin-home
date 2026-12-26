// 2026-12-05 사용자 "창을 계속 띄웠다 내렸다 해야되잖아" → "최종적으론 송출 프로그램 하나만 켜도 다 가능하게"
// 송출 한 창(설계 5.5): 송출 창 가운데에 끼워 넣은 먼치킨 화면(manager.html?page=<화면>&embed=1 — 송출 본체 desktop/munchkin-embed.cjs 가 연다)의 틀.
//  끼워 넣기에서는 왼쪽 아이콘 줄·로고(control-desk.js)·오른쪽 채팅 칸(bot-shell.js)이 없고(송출 창이 이미 갖고 있다),
//  관리 화면 칸 맨 위에 머리 줄 한 줄(묶음 이름 · [찾기] · [먼치킨 창에서 열기 ↗] · [✕ 시청 화면으로])과 그 묶음의 화면 이름 줄이 붙는다.
//  송출 본체와의 약속: window.junEmbed = {open, requestClose, unsaved, cover}(munchkin-embed.cjs 가 부른다 — false 는 실패) ·
//   송출 preload(embed-preload.cjs)가 막힌 길·먼치킨 창 전용 일을 'jun-embed' {type:'window-only'} 로 알리면 "먼치킨 창에서 할 수 있어요" 줄.
//  끼워 넣기가 아니면(embed 가 정확히 '1' 이 아니면) 아무것도 하지 않는다 — 지금 먼치킨 창은 한 줄도 다르게 움직이지 않는다.
//  이 파일은 봇 화면 파일이라 송출 쪽 대화 창 파일을 부르지 않는다(tests/split/bot-ui.test.mjs 의 송출 전용 목록). 위쪽(isEmbed·chipsFor·headerHtml)은 문서 없이 돈다.
import {MENU_GROUPS,PAGE_FAMILIES,botGroupLabel,familyOf,groupOf,simplePage} from './shell-search.js';

export const EMBED_TEXT=Object.freeze({
 openWindow:'먼치킨 창에서 열기 ↗',
 close:'✕ 시청 화면으로',
 search:'찾기',
 windowOnly:'먼치킨 창에서 할 수 있어요',
 windowOnlyButton:'먼치킨 창 열기',
 windowOnlyClose:'안내 닫기',
 coverBack:'시청 화면으로',
 starting:'먼치킨을 켜고 있어요. 켜지면 여기에 저절로 열려요.',
 startFailed:'먼치킨을 켜지 못했어요. 먼치킨을 직접 켜 주세요.'
});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// 주소의 embed 값이 정확히 '1' 일 때만 끼워 넣기(embed=0·1x·true 는 아니다). 주소가 없는 곳(노드)에서도 던지지 않는다.
export function isEmbed(search=globalThis.location?.search){
 if(typeof search!=='string')return false;
 try{return new URLSearchParams(search).get('embed')==='1';}catch{return false;}
}

// 화면 → 메뉴에 있는 열쇠(묶음 탭 화면은 그 묶음 메뉴: 미니게임 → 게임·이벤트, 신청곡 → 방송 상황판)
const menuOf=key=>{const f=familyOf(key);return f?PAGE_FAMILIES[f].menu:key;};
// 머리 줄 묶음 이름 = 봇 왼쪽 아이콘 줄 이름(2026-12-06 이름1 — '방송 중' 대신 '방송')
const groupLabel=key=>botGroupLabel(key)||'먼치킨';
const familyLabel=key=>Object.values(PAGE_FAMILIES).find(f=>f.menu===key)?.label||key;
// 한창ⓐ: 먼치킨 칸 높이가 이 값(px) 이하면 화면 이름 줄을 먼치킨 위 줄 안으로(노트북 1366×768 은 약 706 · 900 높이 화면도 · 1920×1080 은 약 1018 — 그대로)
export const EMBED_LOW_HEIGHT=880;

// 화면 이름 줄: 그 화면이 든 메뉴 묶음(shell-search.js MENU_GROUPS)의 화면들. 지금 화면(묶음 탭이면 그 묶음 메뉴)에 불(current).
//  label(key) = 지금 화면 제목(manager.js names) · has(key) = 이 판에 있는 화면 · simple = 간단 모드(자주 쓰는 화면 + 지금 화면만). 묶음에 없는 화면은 [].
export function chipsFor(page,{label=familyLabel,has=()=>true,simple=false}={}){
 const group=MENU_GROUPS.find(g=>g.key===groupOf(page));
 if(!group)return[];
 const here=menuOf(page);
 return group.pages.filter(k=>k===here||(has(k)&&(!simple||simplePage(k)))).map(k=>({key:k,label:String(label(k)||familyLabel(k)),current:k===here}));
}

// 머리 줄: 묶음 이름 · [찾기](= 전체 메뉴 창, Ctrl+K) · [먼치킨 창에서 열기 ↗] · [✕ 시청 화면으로]. group 을 안 주면 화면에서 찾는다.
export function headerHtml({group,page}={}){
 const name=groupLabel(group||groupOf(page));
 return `<strong class="embed-group">${esc(name)}</strong><span class="embed-gap" aria-hidden="true"></span>`
  +`<button type="button" class="embed-btn" data-embed-act="search" aria-keyshortcuts="Control+K" title="모든 화면과 설정 찾기 · Ctrl+K">${esc(EMBED_TEXT.search)}</button>`
  +`<button type="button" class="embed-btn" data-embed-act="window" title="이 화면을 먼치킨 창에서 열어요">${esc(EMBED_TEXT.openWindow)}</button>`
  +`<button type="button" class="embed-btn embed-close" data-embed-act="close" title="먼치킨 화면을 닫고 송출 시청 화면으로 돌아가요">${esc(EMBED_TEXT.close)}</button>`;
}

// 송출 한 창(설계 5.13): 먼치킨의 큰 창 — 각 파일이 만드는 맨 바깥 요소(업데이트 소식 whats-new · 서버 안내 server-popup(시즌 모양도 svp-mark) · 지도 참가 안내 s2-join-poster(s2p-back) ·
//  베타 모집 beta-poster · 시즌 포스터 s2-poster · 엠베서더 축하 ambassador-poster · 운영자 메시지 창·방송 중 카드 op-messages-ui · 돌봄 창 care-ui · PC 모드 안내 pc-mode-ui).
//  이 화면에 하나라도 뜨면 송출 본체에 'show'(송출이 먼치킨 화면 자리를 열어 보여 준다), 다 닫히면 'done'. 먼치킨이 꺼졌을 때의 덮개(embed-cover)는 큰 창이 아니다.
// 송출 한 창 9 고치기 2(2026-12-06 — 조정자 판정 R30): "꼭 매니저로" 큰 창(manager-pop.js .mgp-back)도 — 숨은 채 남지 않게 송출이 자리를 연다
export const BIG_WINDOW_SELECTORS=Object.freeze(['.wn-back','.svp-mark','.s2p-back','.bp-back','.amb-back','.opm-dialog','.opm-card','.care-dialog','.pcm-notice','.mgp-back']);
// 큰 창이 떠 있나(대화 상자는 열려 있을 때만 — 닫히는 사이에 남아 있어도 세지 않는다)
const bigWindowUp=doc=>{try{for(const el of doc.querySelectorAll(BIG_WINDOW_SELECTORS.join(',')))if(el.tagName!=='DIALOG'||el.open)return true;}catch{}return false;};
// 문서가 바뀔 때마다 보고 "떴음/다 닫힘"이 바뀔 때만 한 번 알린다(studioWindow.embedAttention — 본체가 거절하거나 없으면 조용히).
export function watchBigWindows({doc,win}){
 const Watch=win?.MutationObserver;
 if(typeof Watch!=='function'||!doc?.body)return;
 let up=false;
 const tell=kind=>{try{void Promise.resolve(win.studioWindow?.embedAttention?.(kind)).catch(()=>{});}catch{}};
 const check=()=>{const now=bigWindowUp(doc);if(now===up)return;up=now;tell(now?'show':'done');};
 new Watch(check).observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 check();
}

// ───────── 여기부터 문서를 만진다(끼워 넣기일 때만 installEmbedMode 가 채운다) ─────────
let S=null;
const mk=(doc,tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const act=(doc,name,text,cls='embed-btn')=>{const b=mk(doc,'button',cls,text);b.type='button';b.dataset.embedAct=name;return b;};
const plainError=(error,fallback)=>String(error?.message||'').replace(/^Error invoking remote method '[^']+': (?:Error: )?/,'')||fallback;
// 지금 화면(manager.js 의 page). 아직 모르면 마지막으로 그린 화면.
const current=()=>{try{return S.page()||S.shown;}catch{return S.shown;}};

// 먼치킨 창에서 열기(판정 R14): 지금 화면으로 열고, 안 되면(거절·false·오류 — 옛 먼치킨(0.24.x 까지)의 창 목록 밖 화면 등) 첫 화면으로 한 번 더.
//  새 먼치킨은 메뉴의 모든 화면을 그대로 연다(송출 한 창 10 — 판정 R32, link-routes.mjs WINDOW_PAGES).
//  그래도 안 되면 조용히 끝낸다(안내 줄은 그대로 남는다). 본체 다리가 없으면 아무것도 하지 않는다.
async function openInWindow(page){
 const sw=S?.win?.studioWindow;
 if(typeof sw?.openManager!=='function')return false;
 const tryOpen=async key=>{try{const r=await sw.openManager(key);return r!==false&&r?.ok!==false;}catch{return false;}};
 const key=String(page||'home');
 if(await tryOpen(key))return true;
 return key!=='home'&&await tryOpen('home');
}

// "먼치킨 창에서 할 수 있어요 [먼치킨 창 열기]" 한 줄(여러 번 와도 한 줄 — 글만 바꾼다). 화면 이름 줄 바로 아래. 다른 화면으로 가면 사라진다.
export function showWindowOnly(text){
 if(!S)return;
 const {doc}=S;
 let line=S.only?.isConnected?S.only:null;
 if(!line){
  line=mk(doc,'div','embed-only');line.setAttribute('role','status');
  const open=act(doc,'window-only',EMBED_TEXT.windowOnlyButton,'embed-btn embed-primary');
  const close=act(doc,'window-only-close','✕','embed-btn embed-x');close.setAttribute('aria-label',EMBED_TEXT.windowOnlyClose);close.title=EMBED_TEXT.windowOnlyClose;
  open.addEventListener('click',()=>void openInWindow(current()));
  close.addEventListener('click',()=>hideWindowOnly());
  line.append(mk(doc,'span','embed-only-text'),open,close);
  // 화면 이름 줄이 머리 안에 있으면(한창ⓐ — 높이가 낮은 창) 머리 바로 아래 = 내용 칸 바로 위
  if(S.chips?.isConnected&&S.chips.parentNode?.tagName!=='HEADER')S.chips.after(line);else(doc.getElementById('content')||S.head).before(line);
  S.only=line;
 }
 line.querySelector('.embed-only-text').textContent=String(text||EMBED_TEXT.windowOnly);
 S.onlyPage=current();
}
function hideWindowOnly(){S?.only?.remove();if(S)S.only=null;}

// 끼워 넣기 틀 붙이기(manager.js 가 isEmbed() 일 때만 부른다 — 끼워 넣기가 아니면 null, 아무것도 붙이지 않는다).
//  page() = 지금 화면 · turn() = 화면을 옮길 때마다 느는 수(navigationId) · leave() = 저장 묻기(true = 떠나도 됨) · label(key) = 화면 제목 · has(key) = 이 판에 있는 화면
//  처음 그릴 때는 page() 를 부르지 않는다(manager.js 의 let page 보다 먼저 불린다) — 주소의 page= 로 그린 뒤 화면마다(jun-page) 다시 그린다.
export function installEmbedMode({doc=globalThis.document,win=globalThis.window,search=win?.location?.search,page=()=>null,turn=()=>0,leave=()=>true,label=familyLabel,has=()=>true}={}){
 if(!isEmbed(search)||!doc?.body){S=null;return null;}
 S={doc,win,page,turn,leave,label,has,shown:'home',only:null,onlyPage:null,pending:null,cover:null,coverKey:null,inerted:[]};
 doc.body.dataset.embed='1';
 if(!doc.querySelector('link[href="/bot/v/ceb52036917d/embed-mode.css"]')){const css=doc.createElement('link');css.rel='stylesheet';css.setAttribute('href','/bot/v/ceb52036917d/embed-mode.css');doc.head.append(css);}
 // 화면 이름(page=)이 없는 끼워 넣기 주소면 첫 화면을 적어 둔다 — 최초 박제판 일꾼·도움말 저절로 열기·채팅 칸 기억은 ?page= 로 연 창처럼 쉰다
 //  (켤 때 큰 창은 끼워 넣기에서도 돈다 — 송출 화면이 이어져 있을 때만 띄우고 watchBigWindows 가 송출 본체에 알린다, 설계 5.13)
 const params=new URLSearchParams(search);
 if(!params.get('page')){params.set('page','home');try{win.history?.replaceState?.(win.history.state??null,'',(win.location?.pathname||'')+'?'+params.toString()+(win.location?.hash||''));}catch{}}
 S.shown=params.get('page')||'home';
 // 무무 놀이 안 화면(12/18 — bare=1): 머리 줄·화면 이름 줄·관리 화면 머리를 숨기고 그 화면 본문만 보여 준다(밖의 무무 화면이 머리·뒤로 가기를 맡는다).
 if(params.get('bare')==='1')doc.body.dataset.embedBare='1';
 const workspace=doc.querySelector('.workspace')||doc.body,content=doc.getElementById('content');
 // 머리 줄(높이 40px — embed-mode.css 가 관리 화면 칸 맨 위로 놓는다)
 const head=mk(doc,'div','embed-head');head.setAttribute('role','group');head.setAttribute('aria-label','먼치킨 화면');
 head.innerHTML=headerHtml({page:S.shown});
 workspace.prepend(head);S.head=head;
 head.addEventListener('click',e=>{
  const b=e.target?.closest?.('[data-embed-act]');if(!b)return;const what=b.dataset.embedAct;
  // [찾기] = 전체 메뉴 창(control-desk.js 가 듣고 연다 — Ctrl+K 와 같은 창)
  if(what==='search')win.dispatchEvent(new CustomEvent('jun-embed-search'));
  else if(what==='window')void openInWindow(current());
  else if(what==='close')void api.requestClose();
 });
 // 화면 이름 줄(그 묶음의 화면 — 누르면 그 화면, 저장 묻기는 navigate 가 한다)
 const chips=mk(doc,'nav','embed-chips');S.chips=chips;
 if(content&&content.parentNode)content.before(chips);else workspace.append(chips);
 chips.addEventListener('click',e=>{const b=e.target?.closest?.('[data-embed-page]');if(!b||b.getAttribute('aria-current')==='page')return;void win.junApp?.navigate?.(b.dataset.embedPage);});
 // 한창ⓐ(2026-12-06 1.0.0 다듬기): 높이가 낮은 창(노트북 1366×768 — 먼치킨 칸 높이 EMBED_LOW_HEIGHT 이하)에서는 화면 이름 줄을
 //  먼치킨 위 줄(관리 화면 머리 — 봇 상태·소리 정지·⋯) 왼쪽으로 옮겨 머리를 3줄 → 2줄로. 높은 창(1920×1080)은 예전 그대로 세 줄.
 const header=[...(workspace.children||[])].find(e=>e.tagName==='HEADER')||null;
 const lowQuery=typeof win.matchMedia==='function'?win.matchMedia(`(max-height: ${EMBED_LOW_HEIGHT}px)`):null;
 const placeChips=()=>{
  const low=Boolean(lowQuery?.matches&&header);
  doc.body.dataset.embedLow=low?'1':'0';
  if(low&&chips.parentNode!==header){const slot=doc.getElementById('bar-slot');if(slot&&slot.parentNode===header)slot.before(chips);else header.append(chips);}
  else if(!low&&chips.parentNode===header){const below=S.only?.isConnected?S.only:content;if(below&&below.parentNode)below.before(chips);else workspace.append(chips);}
  showCurrentChip();
 };
 // 머리 안에서는 밀대를 숨기므로(embed-mode.css) 마우스 휠(위·아래)로 옆으로 민다 — 넘칠 때만
 chips.addEventListener('wheel',e=>{
  if(chips.parentNode!==header||!e.deltaY||Math.abs(e.deltaY)<Math.abs(e.deltaX||0)||chips.scrollWidth<=chips.clientWidth)return;
  chips.scrollLeft+=e.deltaY;e.preventDefault();
 },{passive:false});
 // 넘쳐서 옆으로 밀리는 화면 이름 줄에서도 지금 화면 단추가 보이게(줄 안에서만 민다 — 화면 전체는 움직이지 않는다)
 function showCurrentChip(){
  const cur=chips.querySelector('[aria-current="page"]');
  if(!cur||typeof cur.getBoundingClientRect!=='function'||typeof chips.getBoundingClientRect!=='function')return;
  const box=chips.getBoundingClientRect(),b=cur.getBoundingClientRect();
  if(b.right>box.right)chips.scrollLeft+=b.right-box.right+16;else if(b.left<box.left)chips.scrollLeft-=box.left-b.left+16;
 }
 const paint=key=>{
  S.shown=key||S.shown;
  const group=groupOf(S.shown),name=groupLabel(group);
  const title=head.querySelector('.embed-group');if(title)title.textContent=name;
  const list=chipsFor(S.shown,{label:k=>S.label(k),has:k=>S.has(k),simple:doc.body.dataset.simple==='on'});
  const focused=chips.contains(doc.activeElement);
  chips.textContent='';
  for(const c of list){const b=mk(doc,'button','embed-chip',c.label);b.type='button';b.dataset.embedPage=c.key;if(c.current)b.setAttribute('aria-current','page');chips.append(b);}
  chips.hidden=!list.length;chips.setAttribute('aria-label',name+' 화면');
  // 키보드로 고른 뒤 다시 그려도 초점이 화면 이름 줄에 남는다
  if(focused)chips.querySelector('[aria-current="page"]')?.focus();
  showCurrentChip();
 };
 paint(S.shown);
 placeChips();
 lowQuery?.addEventListener?.('change',placeChips);
 // 메뉴 단추가 바뀌면(판을 안 뒤 지운 화면 — 배포용 사용 승인 · 이름 바꾸기) 이름 줄도 다시 그린다(has·label 이 메뉴를 본다). 한 차례에 한 번만.
 const navBox=doc.getElementById('navigation'),Watch=win.MutationObserver;
 if(navBox&&typeof Watch==='function'){let queued=false;new Watch(()=>{if(queued)return;queued=true;void Promise.resolve().then(()=>{queued=false;paint(S.shown);});}).observe(navBox,{childList:true,subtree:true,characterData:true});}
 // ⋯ 메뉴의 "새 창으로 열기"(manager-windows.js 가 먼저 붙인 길)는 끼워 넣기에서 "먼치킨 창에서 열기 ↗"(지금 화면 → 안 되면 첫 화면)로 바꿔 끼운다
 const item=doc.getElementById('open-window');
 if(item){const fresh=item.cloneNode(true);fresh.removeAttribute('data-open-manager');fresh.textContent=EMBED_TEXT.openWindow;fresh.addEventListener('click',()=>void openInWindow(current()));item.replaceWith(fresh);}
 win.addEventListener('jun-embed',e=>{if(e?.detail?.type==='window-only')showWindowOnly(e.detail.text);});
 win.addEventListener('jun-simple',()=>paint(S.shown));
 win.addEventListener('jun-page',e=>{
  const key=e?.detail?.key;
  if(key)paint(key);
  // 송출 한 창 9 고치기 1(2026-12-06 — 조정자 판정 R27-가): 지금 화면을 송출에 알린다(먼치킨 화면 자리 상태의 page) — 큰 창 때문에 연 자리에서 DJ 가 옮기면 송출이 DJ 자리로 센다
  if(key)try{void Promise.resolve(win.studioWindow?.embedPage?.(key)).catch(()=>{});}catch{}
  if(S.only&&key&&key!==S.onlyPage)hideWindowOnly();
  // 켜지는 동안 받아 둔 화면: 첫 화면을 다 그린 뒤 옮긴다(한 번만)
  if(S.pending&&win.junApp?.status?.()){const next=S.pending;S.pending=null;if(next!==key)void win.junApp.navigate(next);}
 });
 const api=Object.freeze({
  // 그 화면으로(저장 묻기는 navigate 의 leaveGuard 그대로). 옮겼으면 true · 묻기에서 취소면 false · 이 판에 없는 화면은 첫 화면으로.
  async open(target){
   const key=S.has(String(target||''))?String(target):'home';
   const app=win.junApp;
   if(typeof app?.navigate!=='function'||!app.status?.()){S.pending=key;return true;}
   if(key===current())return true;
   const before=S.turn();
   await app.navigate(key);
   return S.turn()!==before;
  },
  // [✕ 시청 화면으로]: 같은 저장 묻기 → 떠나도 되면 송출 본체에 닫기(embedClose). 취소(또는 묻기 오류)면 false — 바꾼 것을 지킨다.
  async requestClose(){
   let ok;
   try{ok=await S.leave();}catch{ok=false;}
   if(ok===false)return false;
   try{await win.studioWindow?.embedClose?.();}catch{}
   return true;
  },
  unsaved(){return win.junHasUnsavedChanges?.()===true;},
  // 덮개(설계 5.10 — 송출 본체가 먼치킨이 꺼짐·다시 켜짐·업데이트·처리 중일 때 살아 있는 화면 위에): null 이면 걷는다. 바꾼 것은 그대로 남는다.
  cover(state){if(!state)return removeCover();paintCover(state);}
 });
 function paintCover(state){
  let box=S.cover?.isConnected?S.cover:null;const fresh=!box;
  if(!box){
   box=mk(doc,'div','embed-cover');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','embed-cover-title');box.setAttribute('aria-describedby','embed-cover-body');
   const card=mk(doc,'div','embed-cover-card'),logo=mk(doc,'img','embed-cover-logo');logo.src='/bot/logo-small.png';logo.alt='';
   const h=mk(doc,'h2','embed-cover-title');h.id='embed-cover-title';
   const p=mk(doc,'p','embed-cover-body');p.id='embed-cover-body';
   const row=mk(doc,'div','embed-cover-actions'),start=act(doc,'cover-start','','embed-btn embed-primary'),back=act(doc,'cover-back',EMBED_TEXT.coverBack);
   const note=mk(doc,'p','embed-cover-status');note.setAttribute('aria-live','polite');
   start.addEventListener('click',async()=>{
    const sw=win.studioWindow;if(typeof sw?.embedStartBot!=='function')return;
    start.disabled=true;note.textContent=EMBED_TEXT.starting;
    try{const r=await sw.embedStartBot();if(r===false||r?.ok===false)throw Error(r?.error||'');}
    catch(error){note.textContent=plainError(error,EMBED_TEXT.startFailed);start.disabled=false;}
   });
   // 덮개의 [시청 화면으로]는 묻지 않고 바로 닫는다(먼치킨이 답하지 않는 동안 — 바꾼 것은 숨은 화면에 그대로 남는다)
   back.addEventListener('click',()=>{void Promise.resolve().then(()=>win.studioWindow?.embedClose?.()).catch(()=>{});});
   row.append(start,back);card.append(logo,h,p,row,note);box.append(card);
   // 덮는 동안 뒤 화면은 못 누른다(원래 못 누르던 칸은 걷어도 그대로)
   for(const el of [...doc.body.children])if(el!==box&&!el.inert){el.inert=true;S.inerted.push(el);}
   doc.body.append(box);S.cover=box;
  }
  const key=String(state.phase??state.title??'');
  const start=box.querySelector('[data-embed-act="cover-start"]'),back=box.querySelector('[data-embed-act="cover-back"]'),note=box.querySelector('.embed-cover-status');
  box.querySelector('.embed-cover-title').textContent=String(state.title||'');
  box.querySelector('.embed-cover-body').textContent=String(state.body||'');
  const canStart=state.button?.action==='start-bot'&&typeof win.studioWindow?.embedStartBot==='function';
  start.hidden=!canStart;if(canStart)start.textContent=String(state.button.label||'먼치킨 켜기');
  back.hidden=typeof win.studioWindow?.embedClose!=='function';
  if(key!==S.coverKey){note.textContent='';start.disabled=false;}
  S.coverKey=key;
  const focusIn=box.contains(doc.activeElement)&&!doc.activeElement.hidden;
  if(fresh||!focusIn)(canStart?start:back.hidden?null:back)?.focus?.();
 }
 function removeCover(){
  S.cover?.remove();S.cover=null;S.coverKey=null;
  for(const el of S.inerted)el.inert=false;S.inerted=[];
 }
 watchBigWindows({doc,win});
 win.junEmbed=api;
 return api;
}
