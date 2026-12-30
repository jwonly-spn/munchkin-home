// 송출 한 창(2026-12-05 사용자 "창을 계속 띄웠다 내렸다 해야되잖아" → "최종적으론 송출 프로그램 하나만 켜도 다 가능하게" — 설계 5.1·5.8):
// 송출 창 왼쪽 세로 탭 줄(방송 설정·봇 탭) 아래에 구분선 + 먼치킨 묶음 아이콘 8개(먼치킨 창 아이콘 줄과 같은 그림·이름·차례 — 새 줄을 세우지 않는다).
// 누르면 가운데(늘어나는 열 — A5 에선 시청 화면 열) 먼치킨 화면(본체가 얹는 화면 — studioWindow.munchkin)에 그 묶음 화면이 열리고, 같은 아이콘을 다시 누르면 닫힌다.
//  · 송출만 쓰는 DJ(먼치킨을 모름 — phase none)와 처음 잇는 중(loading)에는 아무것도 그리지 않는다(지금 송출 창 그대로).
//  · 옛 먼치킨(끼워 넣기를 모름 — phase old 또는 여는 순간 'old')은 먼치킨 창의 그 화면(studioWindow.openBot) + 한 번만 "먼치킨을 업데이트하면 …".
//  · 자리가 없으면(창이 좁아 pickMunchkinArea null) 먼치킨 창의 그 화면 + "창이 좁아 …". 이미 열린 뒤 좁아지면 닫지 않고 그 자리(area).
//  · 탭 줄 높이가 모자라면 단추를 40px 로 줄이고, 그래도 모자라면 두 칸 32px 그림(grid — 좁은 줄 48px 은 빼고), 그래도 모자라면 뒤에서부터(유용한 도구 → 추억앨범 → 키우기 …) "더 보기" 하나로 접는다(railFit).
//    탭 줄이 없는 배치(방송 설정 칸을 끔)는 맨 위 줄 [먼치킨 ▾](8묶음 메뉴).
// 맨 위에서는 아무것도 실행하지 않는다(시험에서 그냥 불러올 수 있게). 문서·본체 다리는 installMunchkin 이 받는다.
import {MENU_GROUPS,botGroupLabel,groupOf} from './shell-search.js';
import {deskIcon,GROUP_ICON} from './desk-icons.js';

// 묶음마다 처음 여는 화면(계획 "묶음 첫 화면") · 마지막에 본 화면은 송출 창 localStorage LAST_KEY+묶음
export const MUNCHKIN_FIRST=Object.freeze({operate:'home',fun:'events',voice:'entry',listeners:'people',settings:'spoonlink',kiugi:'kiugi',album:'album',toolbox:'toolbox'});
export const LAST_KEY='studio.munchkin.last.',OLD_NOTICE_KEY='studio.munchkin.oldNotice';
// 그림: 먼치킨 창 아이콘 줄(control-desk.js RAIL_BOT)과 같게 — 방송 중 묶음은 'air'
const ICON_KEY=Object.freeze({...GROUP_ICON,operate:'air'});
// 이름 = 봇 프로그램 왼쪽 아이콘 줄과 같은 이름(2026-12-06 1.0.0 다듬기 이름1 — 예전엔 '방송 중'·짧은 이름 '도구'였다: shell-search.js botGroupLabel).
//  탭 줄 안쪽 56px 에 한 줄로 안 들어가는 이름(유용한 도구)은 두 줄(long — studio-munchkin.css).
export const MUNCHKIN_GROUPS=Object.freeze(MENU_GROUPS.map(g=>Object.freeze({key:g.key,label:botGroupLabel(g.key),icon:deskIcon(ICON_KEY[g.key]),first:MUNCHKIN_FIRST[g.key]})));
const LONG_LABEL=5;
const GROUP_BY=Object.freeze(Object.fromEntries(MUNCHKIN_GROUPS.map(g=>[g.key,g])));
const KEYS=Object.freeze(MUNCHKIN_GROUPS.map(g=>g.key));
export const MUNCHKIN_TEXT=Object.freeze({old:'먼치킨을 업데이트하면 송출 창 안에서 열려요',narrow:'창이 좁아 먼치킨 창에서 열었어요',failed:'먼치킨 화면을 열지 못했어요. 잠시 뒤 다시 눌러 주세요.',
 menu:'먼치킨 메뉴',more:'먼치킨 메뉴 더 보기',moreLabel:'더 보기',top:'먼치킨 ▾',topTitle:'먼치킨 메뉴를 열어요'});
const MORE_ICON='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';

// ── 탭 줄 맞추기(계획 "아이콘 줄 맞추기(1366×768)") ──
// 단추 56px(좁은 줄 48px 이면 44px) · 사이 4px · 구분선 9px. 다 안 들어가면 40px, 그래도 안 되면 뒤에서부터 "더 보기" 하나로 접는다.
//  tabs = 그 줄에 보이는 방송 설정·봇 탭 수(접지 않는다 — 같은 단추 높이로 셈). railHeight = 탭 줄 안쪽 높이(모르면 0 → 그대로).
// 고치기 1회차(조정자 판정 R15 — 실제 탭 줄은 방송 전 8탭·방송 중 6탭, 탭 사이 2px·좁은 줄 탭 36px 사이 1px 라 1366×768 방송 전에는 1~3개만 보였다):
//  tabsHeight = studio-layout.js 가 그 탭 줄에서 잰 "보이는 탭 단추들 + 사이(묶음 앞 사이까지)" 높이. 있으면 tabs·56 + 사이 셈 대신 이 값을 쓰고,
//  40px 로도 안 들어가면 grid(72px 줄 안 두 칸 · 32px 그림만 · 줄 사이 4px — 8개면 4줄), 그래도 모자라면 grid 에서 뒤에서부터 접는다.
//  좁은 줄(48px)은 grid 없이 40px → 접기. tabsHeight 가 없으면 예전 셈 그대로(grid 없음 — 설명서 값).
export const RAIL_FULL=56,RAIL_FULL_NARROW=44,RAIL_COMPACT=40,RAIL_GRID=32,RAIL_GAP=4,RAIL_DIVIDER=9;
export function railFit(railHeight,{tabs=0,narrow=false,tabsHeight}={}){
 const h=Number(railHeight),t=Math.max(0,Math.floor(Number(tabs)||0)),N=KEYS.length;
 if(!Number.isFinite(h)||h<=0)return{size:'full',folded:[]};
 const full=narrow?RAIL_FULL_NARROW:RAIL_FULL;
 const measured=typeof tabsHeight==='number'&&Number.isFinite(tabsHeight)&&tabsHeight>=0;
 if(!measured){
  const need=(count,size,more)=>t*full+RAIL_DIVIDER+(count+more)*size+(t+count+more)*RAIL_GAP;
  if(need(N,full,0)<=h)return{size:'full',folded:[]};
  if(need(N,RAIL_COMPACT,0)<=h)return{size:'compact',folded:[]};
  let n=N-1;while(n>0&&need(n,RAIL_COMPACT,1)>h)n--;
  return{size:'compact',folded:KEYS.slice(n)};
 }
 // 묶음 높이 = 구분선 9 + 칸마다(단추 + 사이 4) · grid 는 두 칸이 한 줄
 const list=(count,size,more)=>tabsHeight+RAIL_DIVIDER+(count+more)*(size+RAIL_GAP);
 const grid=(count,more)=>tabsHeight+RAIL_DIVIDER+Math.ceil((count+more)/2)*(RAIL_GRID+RAIL_GAP);
 if(list(N,full,0)<=h)return{size:'full',folded:[]};
 if(list(N,RAIL_COMPACT,0)<=h)return{size:'compact',folded:[]};
 if(narrow){let n=N-1;while(n>0&&list(n,RAIL_COMPACT,1)>h)n--;return{size:'compact',folded:KEYS.slice(n)};}
 if(grid(N,0)<=h)return{size:'grid',folded:[]};
 let n=N-1;while(n>0&&grid(n,1)>h)n--;
 return{size:'grid',folded:KEYS.slice(n)};
}

// ── 먼치킨 화면 자리(계획 "먼치킨 자리") ──
// cols: 보이는 열 [{left, width, flex, has}](몸통 왼쪽 기준 px · has = 그 열의 칸: settings·bot·viewer·chat·livecall), total: 몸통 너비.
//  늘어나는 열(방송 설정·DJ 채팅이 든 열이 아니면)이 480 이상이면 그 열. 아니면 방송 설정 열 오른쪽 끝 ~ DJ 채팅 열 왼쪽 끝(가리지 않는 가장 넓은 틈).
//  그것도 360 미만이면 null(먼치킨 창에서 연다). loose: 이미 열린 뒤 — 너비 아래 한도 없이 그 자리를 지킨다.
export const MUNCHKIN_FLEX_MIN=480,MUNCHKIN_MIN=360;
const guarded=c=>(c.has||[]).some(k=>k==='settings'||k==='chat');
export function pickMunchkinArea(cols,total,{loose=false}={}){
 const list=(Array.isArray(cols)?cols:[]).filter(c=>c&&Number.isFinite(c.left)&&Number.isFinite(c.width)&&c.width>0).sort((a,b)=>a.left-b.left);
 if(!list.length)return null;
 const out=c=>({left:Math.round(c.left),width:Math.round(c.width)});
 const flex=list.find(c=>c.flex&&!guarded(c));
 if(flex&&flex.width>=MUNCHKIN_FLEX_MIN)return out(flex);
 const end=Number.isFinite(total)&&total>0?total:Math.max(...list.map(c=>c.left+c.width));
 let gap=null,from=0;
 for(const c of [...list.filter(guarded),{left:end,width:0}]){const w=c.left-from;if(w>0&&(!gap||w>gap.width))gap={left:from,width:w};from=Math.max(from,c.left+c.width);}
 if(gap&&gap.width>=MUNCHKIN_MIN)return out(gap);
 if(!loose)return null;
 const best=[flex,gap].filter(Boolean).sort((a,b)=>b.width-a.width)[0];
 return best?out(best):null;
}

// 묶음을 열 때의 화면: 그 묶음에서 마지막으로 본 화면(그 묶음 화면일 때만), 없으면 묶음 첫 화면. 모르는 묶음은 홈.
const PAGE_RE=/^[a-z][a-z0-9:-]{1,30}$/;  // munchkin-embed.cjs 가 받는 화면 열쇠 모양과 같다
export function firstPage(group,storage){
 const first=MUNCHKIN_FIRST[group];if(!first)return 'home';
 let saved=null;try{saved=storage?.getItem?.(LAST_KEY+group)??null;}catch{}
 return typeof saved==='string'&&PAGE_RE.test(saved)&&groupOf(saved)===group?saved:first;
}

// 아이콘을 그리는 먼치킨 상태(none = 먼치킨을 모름 → 지운다 · loading = 처음 잇는 중 → 그리던 대로)
const SHOWN_PHASES=Object.freeze(['off','ready','restarting','updating','busy','old']);

// ── 먼치킨 큰 창(설계 5.13 — 업데이트 소식·서버 안내·운영자 메시지 등은 송출이 이어져 있는 동안 송출 안 먼치킨 화면이 띄운다) ──
// 먼치킨 화면 자리 상태 {open: 열려 있나, byAttention: 큰 창 때문에 열었나, held: 방송 중이라 열기를 미뤄 둠} → 다음 상태(문서 없이 — 시험이 표로 본다).
//  show = 큰 창이 뜸(본체 상태 attention) · done = 큰 창이 다 닫힘 · live / offair = 방송 시작 / 끝 · user-open / user-close = DJ 가 열거나 닫음([✕ 시청 화면으로] 포함).
//  user-nav(고치기 1 — 조정자 판정 R27-가) = 열린 자리에서 DJ 가 송출 안 화면의 다른 화면으로 옮김(상태의 page 가 바뀜 — embed-mode.js 가 embedPage 로 알림) → 큰 창 때문에 연 자리도 DJ 자리로.
//  방송 중이면 열기를 미루고(held) 끝나면 연다 · 큰 창 때문에 연 자리는 다 닫히면 닫는다(시청 화면으로) · DJ 가 먼저 열었거나 그사이 다른 화면을 열었으면 그대로.
//  고치기 2(2026-12-06 — 조정자 판정 R31): cannot-open = 창이 좁아 큰 창 때문에 열 자리를 못 엶 → 미뤄 둔다(held — 방송 중 미룸과 같은 칸) · room = 미뤄 둔 동안 자리가 남(창이 넓어짐 · 방송이 아닐 때만 보낸다) → 연다.
export function attentionStep(state,event){
 const s={open:state?.open===true,byAttention:state?.byAttention===true,held:state?.held===true};
 switch(event){
  case 'show':return s.open?s:{open:true,byAttention:true,held:false};
  case 'live':return s.open&&s.byAttention?{open:false,byAttention:false,held:true}:s;
  case 'offair':return s.held?{open:true,byAttention:true,held:false}:s;
  case 'done':return s.byAttention?{open:false,byAttention:false,held:false}:{...s,held:false};
  case 'user-nav':return s.open&&s.byAttention?{open:true,byAttention:false,held:false}:s;
  case 'user-open':return{open:true,byAttention:false,held:false};
  case 'user-close':return{open:false,byAttention:false,held:false};
  case 'cannot-open':return s.byAttention||s.held?{open:false,byAttention:false,held:true}:s;
  case 'room':return s.held?{open:true,byAttention:true,held:false}:s;
  default:return s;
 }
}

// 송출 창에 먼치킨 메뉴를 붙인다.
//  rail: 세로 탭 줄(.dock-tabs.wg-rail — 맨 아래에 묶음을 붙인다) · topbar: 맨 위 줄 [먼치킨 ▾] 자리 · slot: #munchkinSlot(열린 동안 보인다 — 자리·크기는 studio-layout.js 가 정한다)
//  sw: studioWindow(munchkin·onMunchkin·openBot) · storage: localStorage · toast(글) · isLive(): 방송 중인가(큰 창 미루기 — 설계 5.13)
//  doc: 문서(시험은 가짜) · openWindow(page): 먼치킨 창의 그 화면(없으면 sw.openBot) · measure(): 지금 자리(pickMunchkinArea — null 이면 좁음) · onChange(): 열림·메뉴가 바뀜(자리 다시 재기)
//  watchLive(fn): 방송 시작·끝이 바뀔 수 있을 때 fn() 을 부르게 건다(없으면 문서 body 의 data-studio-view 를 지켜본다 — 송출 창 isLive 가 보는 값)
// → {open(group), close(), toggle(group), sync(state), fit({railShown, railHeight, tabs, tabsHeight, narrow}), area(cols, total), menus(), isOpen(), snapshot()}
//  entry(2026-12-12 UIUX 고침 1 — 지원 님이 고른 시안 A "봇은 오른쪽 칸 하나로"): false 면 DJ 가 누르는 입구(탭 줄 아래 아이콘 8개 · 맨 위 줄 [먼치킨 ▾])를 그리지 않는다.
//   먼치킨 전체 화면은 DJ 채팅 칸 [봇] 탭의 [먼치킨 창에서 전체 열기 ↗](먼치킨 창)로 연다 — 메뉴가 세 겹(위 탭 → 칩 줄 → ⋯)이고 소리 정지가 둘이던 것을 하나로.
//   먼치킨 화면 자리(#munchkinSlot)와 큰 창(설계 5.13 — 업데이트 소식 · 서버 안내 · 운영자 메시지)은 그대로: 큰 창이 오면 이 자리에 열리고 닫으면 시청 화면으로 돌아온다.
export function installMunchkin({rail,topbar,slot,sw,storage,toast=()=>{},isLive=()=>false,doc=globalThis.document,openWindow=null,measure=null,onChange=()=>{},watchLive=null,entry=true}={}){
 const winOpen=typeof openWindow==='function'?openWindow:page=>sw?.openBot?.(page);
 let state={phase:'none',open:false,page:null,attention:false},shown=false,heard=false;
 let big={open:false,byAttention:false,held:false};  // 큰 창 자리(attentionStep)
 let size='full',folded=[],narrow=false,railShown=true,last=null,menuOpen=null;
 const el=(tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const put=(e,k,v)=>{if(e.getAttribute(k)!==v)e.setAttribute(k,v);};
 const putHidden=(e,on)=>{if(e.hidden!==on)e.hidden=on;};
 const putData=(e,k,v)=>{if(v==null){if(k in e.dataset)delete e.dataset[k];}else if(e.dataset[k]!==v)e.dataset[k]=v;};
 const lit=()=>state.open&&state.page?groupOf(state.page):null;

 // 탭 줄 아래 묶음: 구분선 + 아이콘 8개 + "더 보기"(접힌 묶음이 있을 때만)
 const group=el('div','sm-rail');group.setAttribute('role','group');group.setAttribute('aria-label',MUNCHKIN_TEXT.menu);
 const divider=el('span','sm-divider');divider.setAttribute('aria-hidden','true');group.append(divider);
 const items=new Map();
 for(const g of MUNCHKIN_GROUPS){
  const b=el('button','sm-item');b.setAttribute('type','button');b.dataset.group=g.key;b.setAttribute('aria-pressed','false');b.setAttribute('aria-label',g.label);b.title=g.label;
  b.innerHTML=g.icon;b.append(el('span','sm-label',g.label));if(g.label.length>LONG_LABEL)b.dataset.long='1';b.addEventListener('click',()=>void toggle(g.key));
  items.set(g.key,b);group.append(b);
 }
 const more=el('button','sm-more');more.setAttribute('type','button');more.setAttribute('aria-haspopup','true');more.setAttribute('aria-expanded','false');more.setAttribute('aria-label',MUNCHKIN_TEXT.more);more.title=MUNCHKIN_TEXT.more;
 more.innerHTML=MORE_ICON;more.append(el('span','sm-label',MUNCHKIN_TEXT.moreLabel));more.hidden=true;group.append(more);
 // 맨 위 줄 [먼치킨 ▾](탭 줄이 없는 배치 — 먼치킨을 알 때만 붙인다)
 const topButton=el('button','sm-top-btn',MUNCHKIN_TEXT.top);topButton.setAttribute('type','button');topButton.setAttribute('aria-haspopup','true');topButton.setAttribute('aria-expanded','false');topButton.title=MUNCHKIN_TEXT.topTitle;
 if(topbar)topbar.hidden=true;

 // 펼침 메뉴(문서 몸에 붙는 고정 칸 — 탭 줄·맨 위 줄의 넘침 자르기·쌓임 차례에 갇히지 않게). 펼친 동안 menus() 로 덮임 판정에 들어간다.
 const menus={};
 const menuOf=kind=>{if(menus[kind])return menus[kind];const m=el('div','sm-menu');m.dataset.for=kind;m.setAttribute('role','menu');m.setAttribute('aria-label',MUNCHKIN_TEXT.menu);m.hidden=true;m.addEventListener('keydown',e=>menuKey(m,e));doc.body.append(m);return menus[kind]=m;};
 function paintMenu(m){const now=lit();for(const b of m.children)if(b.dataset.group===now)put(b,'aria-current','true');else if(b.hasAttribute('aria-current'))b.removeAttribute('aria-current');}
 function fillMenu(m,keys){
  for(const c of [...m.children])c.remove();
  for(const key of keys){const g=GROUP_BY[key],b=el('button','sm-menu-item');b.setAttribute('type','button');b.setAttribute('role','menuitem');b.dataset.group=key;b.innerHTML=g.icon;b.append(el('span','sm-menu-label',g.label));b.addEventListener('click',()=>{closeMenu(true);void toggle(key);});m.append(b);}
  paintMenu(m);
 }
 function placeMenu(m,opener,kind){
  try{
   const r=opener.getBoundingClientRect(),box=m.getBoundingClientRect(),W=Number(globalThis.innerWidth)||0,H=Number(globalThis.innerHeight)||0;
   const clamp=(v,max)=>Math.round(Math.max(8,max>8?Math.min(v,max):v));
   if(kind==='rail'){m.style.left=clamp(r.right+8,W-box.width-8)+'px';m.style.top=clamp(r.top,H-box.height-8)+'px';}
   else{m.style.left=clamp(r.right-box.width,W-box.width-8)+'px';m.style.top=clamp(r.bottom+6,H-box.height-8)+'px';}
  }catch{}
 }
 const outside=e=>{if(!menuOpen)return;const t=e.target;if(menuOpen.menu.contains(t)||menuOpen.opener.contains(t))return;closeMenu(false);};
 // 먼치킨 화면·시청 화면(본체가 얹은 화면)을 누르면 이 문서에는 누름이 오지 않고 창 초점만 떠난다 — 그때도 닫는다
 const leave=()=>closeMenu(false);
 function openMenu(kind,opener,keys){
  closeMenu(false);
  const m=menuOf(kind);fillMenu(m,keys);m.hidden=false;put(opener,'aria-expanded','true');menuOpen={menu:m,opener,kind};
  placeMenu(m,opener,kind);m.children[0]?.focus?.();
  doc.addEventListener('pointerdown',outside,true);doc.defaultView?.addEventListener?.('blur',leave);onChange();
 }
 function closeMenu(focusBack){
  if(!menuOpen)return;const {menu,opener}=menuOpen;menuOpen=null;
  menu.hidden=true;put(opener,'aria-expanded','false');doc.removeEventListener('pointerdown',outside,true);doc.defaultView?.removeEventListener?.('blur',leave);
  if(focusBack)opener.focus?.();onChange();
 }
 function menuKey(m,e){
  if(e.key==='Escape'){e.preventDefault();closeMenu(true);return;}
  if(e.key==='Tab'){closeMenu(false);return;}
  const rows=[...m.children],i=rows.indexOf(doc.activeElement),to={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:rows.length-1}[e.key];
  if(to===undefined||!rows.length)return;e.preventDefault();rows[(to+rows.length)%rows.length].focus?.();
 }
 more.addEventListener('click',()=>{if(menuOpen?.kind==='rail')closeMenu(true);else openMenu('rail',more,folded);});
 topButton.addEventListener('click',()=>{if(menuOpen?.kind==='top')closeMenu(true);else openMenu('top',topButton,KEYS);});

 // 그리기: 먼치킨을 알 때만 탭 줄에 묶음(탭 줄 맨 아래 — 방송 설정·봇 탭 뒤), 탭 줄이 없는 배치면 맨 위 줄 단추
 function paint(){
  const drawn=shown&&entry!==false;
  if(rail){if(drawn&&group.parentElement!==rail)rail.append(group);else if(!drawn&&group.parentElement)group.remove();}
  if(topbar){const on=drawn&&!railShown;if(drawn&&topButton.parentElement!==topbar)topbar.append(topButton);else if(!drawn&&topButton.parentElement)topButton.remove();putHidden(topbar,!on);}
  if(!drawn||(menuOpen?.kind==='top'&&railShown)||(menuOpen?.kind==='rail'&&!railShown))closeMenu(false);
  putData(group,'size',size);putData(group,'narrow',narrow?'1':null);
  const now=lit();
  //  고치기 2(2026-12-06 — 조정자 판정 R31): 큰 창 자리를 미뤄 둔 동안(창이 좁음 · 방송 중) 그 자리에 열 화면의 묶음 단추에 작은 점 — 접힌 묶음이면 "더 보기", 탭 줄이 없으면 [먼치킨 ▾]. 열리거나 큰 창이 다 닫히면 지운다.
  const waitOn=shown&&big.held?groupOf(state.page||'home'):null;
  for(const [key,b] of items){putHidden(b,folded.includes(key));put(b,'aria-pressed',String(key===now));putData(b,'wait',key===waitOn?'1':null);}
  putHidden(more,!folded.length);putData(more,'lit',folded.includes(now)?'1':null);putData(more,'wait',waitOn&&folded.includes(waitOn)?'1':null);
  putData(topButton,'wait',waitOn?'1':null);
  if(menuOpen)paintMenu(menuOpen.menu);
  if(slot)putHidden(slot,!(shown&&state.open));
 }
 function sync(next){
  if(!next||typeof next!=='object')return;
  const phase=typeof next.phase==='string'?next.phase:'none',before=[shown,state.open,state.page].join('|'),wasOpen=state.open,wasAttention=state.attention,wasPage=state.page;
  state={phase,open:next.open===true,page:typeof next.page==='string'?next.page:null,attention:next.attention===true};
  if(phase==='none')shown=false;else if(SHOWN_PHASES.includes(phase))shown=true;
  // 먼치킨 화면이 보여 주는 화면 = 그 묶음에서 마지막으로 본 화면
  if(state.open&&state.page&&PAGE_RE.test(state.page)){const g=groupOf(state.page);if(g)try{storage?.setItem?.(LAST_KEY+g,state.page);}catch{}}
  if(!state.open)last=null;
  paint();
  if([shown,state.open,state.page].join('|')!==before)onChange();
  // 큰 창(설계 5.13): 우리가 열고 닫은 것이 아닌 열림 바뀜은 DJ 몫(먼치킨 화면의 [✕ 시청 화면으로] 등) · attention 이 바뀌면 열기·미루기·닫기
  if(wasOpen!==state.open){if(state.open&&!big.open)bigEvents(['user-open']);else if(!state.open&&big.open)bigEvents(['user-close']);}
  else if(wasOpen&&state.open&&wasPage&&state.page&&wasPage!==state.page)bigEvents(['user-nav']);
  if(wasAttention!==state.attention)bigEvents(state.attention?['show',...(liveNow()?['live']:[])]:['done']);
 }
 // 큰 창 자리 옮기기(attentionStep). 여러 일을 한 번에 셈한 뒤 한 번만 열거나 닫는다(방송 중에 뜬 큰 창은 열자마자 닫지 않게).
 //  DJ 가 닫았으면(user-close) 큰 창 알림(attention)도 내린다 — 남은 큰 창은 DJ 가 먼치킨 화면을 다시 열 때 그 안에 있다.
 function bigEvents(events){
  const before=big;
  for(const e of events)big=attentionStep(big,e);
  if(before.held!==big.held)paint();  // 미룸 점(고치기 2(2026-12-06 — 조정자 판정 R31))
  if(events.includes('user-close')&&before.open&&state.attention)void Promise.resolve().then(()=>sw.munchkin('attention-done')).catch(()=>{});
  if(events.some(e=>e.startsWith('user-'))||before.open===big.open)return;
  void (big.open?bigOpen():bigClose());
 }
 // 큰 창 때문에 연다: DJ 가 아이콘을 누를 때와 같은 열기 길(openPage) — 지금 화면 그대로. 옛 먼치킨이면 먼치킨 창을 열지 않고 그만둔다(큰 창은 숨은 화면에 남는다).
 //  고치기 2(2026-12-06 — 조정자 판정 R31): 창이 좁아 열 자리가 없으면 미뤄 둔다(cannot-open — 먼치킨 창도 열지 않는다) → 자리가 나면(fit · 방송 아님) 또는 방송이 끝나면 연다 · 그동안 단추에 작은 점 · DJ 가 직접 열면 그 자리에서 보인다.
 async function bigOpen(){
  if(state.open)return;
  if(typeof measure==='function'&&!measure()){bigEvents(['cannot-open']);return;}
  if(!(await openPage(state.page||'home',{fallback:false})))big={open:false,byAttention:false,held:false};
 }
 // 큰 창 때문에 연 자리를 닫는다(시청 화면으로). 닫지 못했으면(저장 안 한 변경을 물었고 남기로 함) DJ 가 연 자리처럼 둔다.
 async function bigClose(){
  if(!state.open)return;
  if(!(await close()))big={open:true,byAttention:false,held:false};
 }
 const liveNow=()=>{try{return isLive()===true;}catch{return false;}};
 // 먼치킨 창의 그 화면(옛 먼치킨 · 꺼졌거나 끝남 · 창이 좁음)
 async function viaWindow(page,why){
  try{await winOpen(page);}catch{}
  if(why==='narrow')toast(MUNCHKIN_TEXT.narrow);
  if(why==='old'){let seen=false;try{seen=storage?.getItem?.(OLD_NOTICE_KEY)==='1';}catch{}if(!seen){try{storage?.setItem?.(OLD_NOTICE_KEY,'1');}catch{}toast(MUNCHKIN_TEXT.old);}}
  return false;
 }
 async function open(key){
  if(!GROUP_BY[key]||!shown)return false;
  return openPage(firstPage(key,storage));
 }
 // 그 화면으로 먼치킨 화면 자리를 연다. fallback(기본): 옛 먼치킨·좁은 창·먼치킨 꺼짐이면 먼치킨 창의 그 화면으로. false(큰 창)면 그때 false 만.
 async function openPage(page,{fallback=true}={}){
  if(!shown)return false;
  if(state.phase==='old')return fallback?viaWindow(page,'old'):false;
  if(!state.open&&typeof measure==='function'&&!measure())return fallback?viaWindow(page,'narrow'):false;
  let r;try{r=await sw.munchkin('open',{page});}catch{if(fallback)toast(MUNCHKIN_TEXT.failed);return false;}
  if(r?.ok===true)return true;
  if(!fallback)return false;
  if(r?.reason==='old')return viaWindow(page,'old');
  if(r?.reason==='off')return viaWindow(page,'');
  return false;  // guard: 먼치킨 화면이 저장 안 한 변경을 물었고 DJ 가 남기로 했다 — 그대로
 }
 async function close(){try{return await sw.munchkin('close')!==false;}catch{return false;}}
 // DJ 가 아이콘으로 열고 닫음 — 큰 창 자리에도 알린다(큰 창이 떠 있는 동안 다른 화면을 열었으면 그 자리는 그대로 둔다)
 async function toggle(key){
  if(state.open&&lit()===key){const ok=await close();if(ok)bigEvents(['user-close']);return ok;}
  const ok=await open(key);if(ok)bigEvents(['user-open']);return ok;
 }
 function fit({railShown:on=true,railHeight=0,tabs=0,tabsHeight,narrow:thin=false}={}){
  railShown=on!==false;narrow=thin===true;
  const f=railShown?railFit(railHeight,{tabs,narrow,tabsHeight}):{size:'full',folded:[]};
  if(menuOpen?.kind==='rail'&&f.folded.join()!==folded.join())closeMenu(false);
  size=f.size;folded=f.folded;paint();
  // 고치기 2(2026-12-06 — 조정자 판정 R31): 미뤄 둔 큰 창 자리 — 송출 창이 다시 잴 때(창이 넓어짐) 자리가 있고 방송이 아니면 연다
  if(big.held&&!state.open&&shown&&!liveNow()&&typeof measure==='function'&&measure())bigEvents(['room']);
 }
 // 열린 동안의 자리: 지금 고를 수 있는 자리, 없으면(창을 좁힘) 한도 없이 그 자리 — 그래도 없으면 마지막 자리. 닫혀 있으면 지금 고를 수 있는 자리(없으면 null).
 function area(cols,total){
  const strict=pickMunchkinArea(cols,total);
  if(!state.open||!shown)return strict;
  last=strict||pickMunchkinArea(cols,total,{loose:true})||last;
  return last;
 }
 const isOpen=()=>shown&&state.open;
 const snapshot=()=>Promise.resolve().then(()=>sw.munchkin('snapshot')).then(u=>typeof u==='string'&&u.startsWith('data:image/')?u:null,()=>null);
 // 본체 알림을 먼저 듣고 지금 상태를 묻는다(그사이 알림이 왔으면 그것이 더 새것). 묻지 못하면 먼치킨을 모르는 것으로.
 try{sw?.onMunchkin?.(s=>{heard=true;sync(s);});}catch{}
 Promise.resolve().then(()=>sw.munchkin('state')).then(s=>{if(!heard)sync(s);},()=>{if(!heard)sync({phase:'none'});});
 // 방송 시작·끝(큰 창 미루기 — 설계 5.13): 바뀔 때만 한 번
 let wasLive=liveNow();
 const liveCheck=()=>{const now=liveNow();if(now===wasLive)return;wasLive=now;bigEvents([now?'live':'offair']);};
 const watch=typeof watchLive==='function'?watchLive:fn=>{const Watch=doc.defaultView?.MutationObserver;if(typeof Watch==='function'&&doc.body)new Watch(()=>fn()).observe(doc.body,{attributes:true,attributeFilter:['data-studio-view']});};
 try{watch(liveCheck);}catch{}
 paint();
 return{open,close,toggle,sync,fit,area,isOpen,snapshot,menus:()=>[menus.rail,menus.top].map(m=>m&&!m.hidden?m:null)};
}
