// 창 메뉴(2026-12-12 대격변 묶음 2 — 기획서 "1. 화면 자유도(PIP·창 관리)" 11개를 한곳에서).
// 방송 관리 창(manager.html) 머리줄 [창] 단추 → 장면 1~5(열기·저장·이름·모니터 자동) · 지금 화면 따로 띄우기 · 칸 나누기 판 · 미니 바 ·
//  창을 내리면 미니 바로 · 클릭 통과 · 집중 모드 · 테마 만들기 · 배치 공유 코드.
// 창 일(따로 띄우기·통과·장면 자리)은 본체(desktop/bot-side.cjs deskCall — studioWindow.desk)가 한다. 이 파일은 단추·단축키·화면 쪽 마무리(화면·상황판 장면 바꾸기)만.
// 어디서 도는가:
//  · 본 창(주소에 page= 없음 · 봇 프로그램): 창 메뉴 + 전역 단축키(장면·통과·미니 바)와 지금 화면 따로 띄우기 단축키를 이 창만 맡는다(한 키 한 주인 — global-keys.cjs).
//  · 따로 띄운 화면 조각(?pip=1): 위쪽 줄(desk-pip.js) — 칸 나누기 판 안(틀 안)이면 위쪽 줄 없이 조각만.
//  · 웹봇·따로 연 관리 창: 집중 모드만(⋯ 메뉴).
// 저장하는 것: 장면(본체 wd-scenes.json — 창 자리·화면 이름) · 테마(localStorage) · 칸 나누기 판(localStorage). 청취자 정보는 어디에도 넣지 않는다.
import {onKeyAction,keyOf,keyLabel,onKeysChange} from './keymap.js';
import {watchTheme} from './desk-theme.js';
import {isPip,mountPipBar} from './desk-pip.js';

export const DESK_TEXT=Object.freeze({
 button:'창',buttonTitle:'창 배치·장면·따로 띄우기·미니 바',
 scenes:'장면',scenesSub:'지금 창 배치를 저장해 두고 단축키로 열어요.',
 empty:'비어 있어요',open:'열기',save:'저장',overwrite:'덮어쓸까요?',more:'더 보기',
 rename:'이름 바꾸기',autoOne:'모니터 1대일 때 자동으로 열기',autoTwo:'모니터 2대 이상일 때 자동으로 열기',clear:'비우기',saveNow:'지금 배치로 저장',saveEmpty:'지금 배치 저장',
 pip:'지금 화면 따로 띄우기',pipSub:'',pipBtn:'띄우기',
 dock:'칸 나누기 판',dockSub:'',
 mini:'미니 바',miniSub:'',
 miniAuto:'창을 내리면 미니 바로',
 pass:'따로 띄운 창 클릭 통과',passSub:'',passNone:'따로 띄운 창이 있을 때 써요.',
 focus:'집중 모드',focusSub:'채팅만 남기고 흐리게',
 theme:'테마 만들기',share:'배치 공유 코드',
 on:'켜짐',off:'꺼짐',
});
const $=s=>document.querySelector(s);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const btn=(label,cls,fn)=>{const b=el('button',cls,label);b.type='button';if(fn)b.addEventListener('click',fn);return b;};
const toast=t=>window.junApp?.toast?.(t);
const params=new URLSearchParams(location.search);
const bridge=window.studioWindow;
const embedded=params.get('embed')==='1';
const framed=(()=>{try{return window.top!==window;}catch{return true;}})();
const keyText=id=>{const k=keyOf(id);return k?keyLabel(k):'';};
// 메뉴 안 키 표시는 짧게(Ctrl+Alt+1)
const keyShort=id=>{const k=keyOf(id);return k?String(k):'';};
const ICON={
 pip:'<path d="M3.5 5.5h17v13h-17z"/><path d="M12.5 12h6v5h-6z"/>',
 dock:'<path d="M3.5 4.5h17v15h-17zM11 4.5v15M11 12h9.5"/>',
 mini:'<path d="M3.5 10h17v4h-17z"/>',
 pass:'<path d="M5 3.5l12 6.8-5.3 1.4 3.2 5.5-2.2 1.3-3.2-5.5L5.6 16.6Z"/>',
 focus:'<circle cx="12" cy="12" r="3"/><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/>',
 theme:'<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.7-1 1.2-2-.6-1.3.3-2.5 1.7-2.5H17a3.5 3.5 0 0 0 3.5-3.5c0-5-3.8-9-8.5-9Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15" cy="8" r="1"/>',
 share:'<path d="M8.5 13.5 15.5 6.5M10 5.5l1.6-1.6a4 4 0 0 1 5.7 5.7L15.7 11.2M14 18.5l-1.6 1.6a4 4 0 0 1-5.7-5.7l1.6-1.6"/>',
 windows:'<path d="M3.5 6.5h11v9h-11zM9.5 15.5v3h11v-9h-6"/>',
};
const icon=k=>`<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;

// ── 집중 모드(봇·웹봇 — 채팅 칸 둘레만 흐리게) ───────────────────────────
// 채팅 칸에서 body 까지 올라가며 길 밖의 형제를 흐린다(채팅 칸이 홈 가운데로 옮겨 가도 같다). 화면이 바뀌면 다시 흐린다.
let focusOn=false,focusPill=null;
const KEEP='script,style,link,dialog,#toast,.focus-pill,.wd-menu,[role=dialog]';
// 흐린 칸은 inert — 마우스뿐 아니라 Tab·화면 낭독기도 건너뛴다(검토 3)
function undim(){for(const n of document.querySelectorAll('.mk-dim')){n.classList.remove('mk-dim');n.inert=false;}}
function dimAround(target){
 undim();
 let n=target;
 while(n&&n.parentElement&&n!==document.body){for(const sib of n.parentElement.children)if(sib!==n&&!sib.matches(KEEP)){sib.classList.add('mk-dim');sib.inert=true;}n=n.parentElement;}
}
function chatColumn(){
 const col=document.getElementById('bot-chat');
 if(col&&col.hidden)document.getElementById('bot-chat-toggle')?.click();
 return col&&!col.hidden?col:null;
}
export function setFocus(on){
 if(on===focusOn)return focusOn;
 if(on){
  const col=chatColumn();
  if(!col){toast('이 창에는 채팅 칸이 없어서 집중 모드를 쓸 수 없어요.');return false;}
  focusOn=true;document.body.classList.add('mk-focus');dimAround(col);
  focusPill=el('div','focus-pill');focusPill.setAttribute('role','status');
  const k=keyText('bot.focusMode');
  focusPill.append(el('b',null,'집중 모드'),btn(k?`끄기 ${k}`:'끄기','focus-off',()=>setFocus(false)));
  document.body.append(focusPill);
 }else{
  focusOn=false;document.body.classList.remove('mk-focus');
  undim();
  focusPill?.remove();focusPill=null;
 }
 paintMenu();
 return focusOn;
}
window.addEventListener('jun-page',()=>{if(focusOn){const col=chatColumn();if(col)dimAround(col);else setFocus(false);}});
// 글 칸에서 쓰는 중의 Esc 는 글 칸 몫(채팅 칸에서 Esc 로 집중 모드가 꺼지지 않게)
document.addEventListener('keydown',e=>{if(focusOn&&e.key==='Escape'&&!document.querySelector('dialog[open]')&&!e.target?.closest?.('input,textarea,[contenteditable="true"]'))setFocus(false);});

// ── 창 메뉴(본 창) ─────────────────────────────────────────────
let menu=null,openBtn=null,state={pass:false,mini:false,miniAuto:true,pieces:[],scenes:[],displays:1},armedSave=0,armTimer=0,moreSlot=0,renaming=0;
const pageNow=()=>document.body.dataset.workspacePage||'home';
async function boardNow(){try{const r=await window.junApp.api('f/board/layout');return r?.layout?.current||null;}catch{return null;}}
async function desk(action,payload){
 try{const r=await bridge.desk(action,payload);if(r&&typeof r==='object'){if(Array.isArray(r.scenes))state.scenes=r.scenes;if(typeof r.displays==='number')state.displays=r.displays;if('pass'in r&&'pieces'in r)Object.assign(state,{pass:r.pass,mini:r.mini,miniAuto:r.miniAuto!==false,pieces:r.pieces});}paintMenu();return r;}
 catch(e){toast(String(e?.message||'창을 바꾸지 못했어요.').replace(/^Error invoking remote method '[^']+': (Error: )?/,''));return null;}
}
export async function applyScene(slot,why='menu'){
 const r=await desk('apply',{slot,why});
 if(r?.empty)toast(`장면 ${slot}(${r.name})이 비어 있어요. [창] 메뉴에서 지금 배치를 저장해 주세요.`);
 return r;
}
async function saveScene(slot){
 const s=state.scenes[slot-1];
 if(s&&!s.empty&&armedSave!==slot){armedSave=slot;clearTimeout(armTimer);armTimer=setTimeout(()=>{armedSave=0;paintMenu();},3000);paintMenu();return;}
 armedSave=0;clearTimeout(armTimer);
 const r=await desk('save',{slot,page:pageNow(),board:await boardNow()});
 if(r?.scene)toast(`'${r.scene.name}'에 지금 배치를 저장했어요.${keyText('bot.scene'+slot)?` ${keyText('bot.scene'+slot)}로 바로 바꿔요.`:''}`);
}
// 본체가 장면을 연 뒤: 화면·상황판 장면을 맞춘다
async function afterApply(a){
 if(!a)return;
 if(a.board){try{const r=await window.junApp.api('f/board/layout');const layout=r?.layout;if(layout&&layout.current!==a.board&&layout.scenes?.some(s=>s.id===a.board)){layout.current=a.board;await window.junApp.api('f/board/layout',{layout});if(pageNow()==='board'&&a.page==='board')await window.junApp.navigate('board');}}catch{}}
 if(a.page&&a.page!==pageNow())await window.junApp.navigate(a.page);
 toast(`'${a.name}' 장면으로 바꿨어요.`);
}

function row(iconKey,title,sub,key,control,{disabled=false,id=''}={}){
 const r=el('div','wd-row');if(id)r.dataset.desk=id;if(disabled)r.classList.add('off');
 const words=el('div','wd-words');const head=el('b',null,title);
 words.append(head);if(sub)words.append(el('span',null,sub));
 const ic=el('span','wd-icon');ic.innerHTML=icon(iconKey);
 r.append(ic,words);
 if(key){const kb=el('kbd',null,key);r.append(kb);}
 if(control)r.append(control);
 return r;
}
// 켜기·끄기는 앱의 다른 스위치처럼 손잡이 모양(글자 없음 — 상태는 aria-checked 와 색으로)
function sw(on,label,flip,disabled=false){const b=btn('','wd-switch',flip);b.innerHTML='<i aria-hidden="true"></i>';b.title=on?'켜져 있어요 — 누르면 꺼요':'꺼져 있어요 — 누르면 켜요';b.setAttribute('role','switch');b.setAttribute('aria-checked',String(on));b.setAttribute('aria-label',label);b.disabled=disabled;return b;}
function sceneRow(s){
 const r=el('div','wd-scene');r.dataset.slot=String(s.slot);
 const num=el('span','wd-slot',String(s.slot));
 const words=el('div','wd-words');
 if(renaming===s.slot){
  const input=el('input');input.value=s.name;input.maxLength=20;input.setAttribute('aria-label',`장면 ${s.slot} 이름`);
  const done=async()=>{renaming=0;await desk('rename',{slot:s.slot,name:input.value});};
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();void done();}if(e.key==='Escape'){e.stopPropagation();renaming=0;paintMenu();}});
  input.addEventListener('blur',()=>{if(renaming===s.slot)void done();});
  words.append(input);setTimeout(()=>{input.focus();input.select();});
 }else{
  words.append(el('b',null,s.name));
  const bits=s.empty?[DESK_TEXT.empty]:[s.pieces?`창 ${s.pieces}개`:'먼치킨 창만',s.auto==='one'?'모니터 1대면 자동':s.auto==='two'?'모니터 2대면 자동':''].filter(Boolean);
  words.append(el('span',null,bits.join(' · ')));
 }
 const k=keyShort('bot.scene'+s.slot);
 r.append(num,words);
 if(k)r.append(el('kbd',null,k));
 // 단추는 줄마다 둘까지(디자인 검토 — 정보가 많아 보임): 빈 장면은 [지금 배치 저장] 하나, 저장한 장면은 [열기] + ⋯(저장·이름·자동·비우기)
 if(s.empty){r.append(btn(DESK_TEXT.saveEmpty,'wd-btn',()=>void saveScene(s.slot)));}
 else{
  const open=btn(DESK_TEXT.open,'wd-btn',()=>void applyScene(s.slot));
  const more=btn('⋯','wd-btn wd-more',()=>{moreSlot=moreSlot===s.slot?0:s.slot;paintMenu();});more.setAttribute('aria-label',`장면 ${s.slot} ${DESK_TEXT.more}`);more.setAttribute('aria-expanded',String(moreSlot===s.slot));
  r.append(open,more);
 }
 const wrap=el('div','wd-scene-wrap');wrap.append(r);
 if(moreSlot===s.slot){
  const sub=el('div','wd-scene-more');
  sub.append(btn(armedSave===s.slot?DESK_TEXT.overwrite:DESK_TEXT.saveNow,'wd-chip'+(armedSave===s.slot?' armed':''),()=>void saveScene(s.slot)));
  sub.append(btn(DESK_TEXT.rename,'wd-chip',()=>{renaming=s.slot;moreSlot=0;paintMenu();}));
  for(const [v,label] of [['one',DESK_TEXT.autoOne],['two',DESK_TEXT.autoTwo]]){const b=btn(label,'wd-chip',()=>void desk('auto',{slot:s.slot,auto:s.auto===v?null:v}));b.setAttribute('aria-pressed',String(s.auto===v));b.disabled=Boolean(s.empty);sub.append(b);}
  const clear=btn(DESK_TEXT.clear,'wd-chip',()=>{moreSlot=0;void desk('remove',{slot:s.slot});});clear.disabled=Boolean(s.empty);sub.append(clear);
  wrap.append(sub);
 }
 return wrap;
}
function paintMenu(){
 if(!menu)return;
 const focusId=document.activeElement?.closest?.('.wd-menu')?(document.activeElement.dataset.deskFocus||''):null;
 menu.textContent='';
 const head=el('div','wd-head');head.append(el('b',null,DESK_TEXT.scenes),el('span',null,state.displays>1?`모니터 ${state.displays}대`:'모니터 1대'));
 menu.append(head,el('p','wd-sub',DESK_TEXT.scenesSub));
 const list=el('div','wd-scenes');for(const s of state.scenes)list.append(sceneRow(s));menu.append(list,el('hr'));
 const page=pageNow(),pipOk=page!=='board';
 const pipBtn=btn(DESK_TEXT.pipBtn,'wd-btn',()=>void desk('pip',{page}));pipBtn.disabled=!pipOk;
 menu.append(row('pip',DESK_TEXT.pip,pipOk?DESK_TEXT.pipSub:'상황판은 칸의 ↗로 칸마다 띄워요.',keyShort('bot.pip'),pipBtn,{id:'pip'}));
 menu.append(row('dock',DESK_TEXT.dock,DESK_TEXT.dockSub,'',btn('열기','wd-btn',()=>{closeMenu();void import('./desk-dock.js').then(m=>m.openDock({api:window.junApp.api,toast})).catch(e=>toast(e?.message||'칸 나누기 판을 열지 못했어요.'));}),{id:'dock'}));
 menu.append(row('mini',DESK_TEXT.mini,DESK_TEXT.miniSub,keyShort('bot.miniBar'),sw(state.mini,DESK_TEXT.mini,()=>void desk('mini',{on:!state.mini})),{id:'mini'}));
 const auto=el('label','wd-check');const cb=el('input');cb.type='checkbox';cb.checked=state.miniAuto!==false;cb.addEventListener('change',()=>void desk('miniAuto',{on:cb.checked}));auto.append(cb,el('span',null,DESK_TEXT.miniAuto));
 menu.lastChild.querySelector('.wd-words').append(auto);
 const hasPieces=state.pieces.length>0;
 menu.append(row('pass',DESK_TEXT.pass,hasPieces?DESK_TEXT.passSub:DESK_TEXT.passNone,keyShort('bot.passThrough'),sw(state.pass,DESK_TEXT.pass,()=>void desk('pass',{on:!state.pass}),!hasPieces&&!state.pass),{id:'pass',disabled:!hasPieces&&!state.pass}));
 menu.append(row('focus',DESK_TEXT.focus,DESK_TEXT.focusSub,keyShort('bot.focusMode'),sw(focusOn,DESK_TEXT.focus,()=>{closeMenu();setFocus(!focusOn);}),{id:'focus'}));
 menu.append(el('hr'));
 const foot=el('div','wd-foot');
 const t=btn('','wd-btn wd-wide',()=>{closeMenu();void import('./desk-dialogs.js').then(m=>m.openThemeDialog({toast}));});t.innerHTML=icon('theme')+`<span>${DESK_TEXT.theme}</span>`;
 const sh=btn('','wd-btn wd-wide',()=>{closeMenu();void import('./desk-dialogs.js').then(m=>m.openShareDialog({toast,desk:(a,p)=>bridge.desk(a,p),api:window.junApp.api,scenes:state.scenes}));});sh.innerHTML=icon('share')+`<span>${DESK_TEXT.share}</span>`;
 foot.append(t,sh);menu.append(foot);
 for(const b of menu.querySelectorAll('button,input'))b.dataset.deskFocus||=b.closest('[data-desk]')?.dataset.desk+':'+(b.textContent||b.type);
 if(focusId)menu.querySelector(`[data-desk-focus="${CSS.escape(focusId)}"]`)?.focus();
}
// 메뉴는 body 바로 아래(머리줄 규칙에 끌리지 않게) — [창] 단추 아래 오른쪽 끝에 맞춘다
function placeMenu(){if(!menu||!openBtn)return;const r=openBtn.getBoundingClientRect();menu.style.top=Math.round(r.bottom+8)+'px';menu.style.maxHeight=Math.max(240,Math.round(window.innerHeight-r.bottom-20))+'px';menu.style.right=Math.max(8,Math.round(window.innerWidth-r.right))+'px';}
window.addEventListener('resize',()=>{if(menu&&!menu.hidden)placeMenu();});
function closeMenu(){if(!menu||menu.hidden)return;menu.hidden=true;openBtn?.setAttribute('aria-expanded','false');moreSlot=0;renaming=0;}
async function toggleMenu(){
 if(!menu.hidden){closeMenu();return;}
 menu.hidden=false;openBtn.setAttribute('aria-expanded','true');placeMenu();paintMenu();
 await desk('state');
 menu.querySelector('button:not(:disabled)')?.focus();
}
function mountMenu(){
 const actions=$('.header-actions');if(!actions)return;
 openBtn=btn('','wd-open');openBtn.id='wd-open';openBtn.title=DESK_TEXT.buttonTitle;openBtn.setAttribute('aria-haspopup','true');openBtn.setAttribute('aria-expanded','false');openBtn.setAttribute('aria-controls','wd-menu');
 openBtn.innerHTML=icon('windows')+`<span>${DESK_TEXT.button}</span>`;
 menu=el('div','wd-menu');menu.id='wd-menu';menu.hidden=true;menu.setAttribute('role','dialog');menu.setAttribute('aria-label','창 배치');
 const more=$('#more-toggle');actions.insertBefore(openBtn,more||null);document.body.append(menu);
 openBtn.addEventListener('click',()=>void toggleMenu());
 document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&e.target!==openBtn&&!openBtn.contains(e.target))closeMenu();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){if(renaming)return;closeMenu();openBtn.focus();}});
 onKeysChange(()=>paintMenu());
}

function mountMain(){
 mountMenu();
 // 예약 알림(2026-12-12 대격변 묶음 3 — remind-ui.js): 머리줄 [알림] 단추([창] 앞) · DJ 화면에만 · 본 창만 울린다(미니 바는 울린 알림을 보여 줌)
 void import('./remind-ui.js').then(m=>m.mountRemind({toast})).catch(()=>{});
 bridge.onDesk?.(s=>{Object.assign(state,s);paintMenu();});
 bridge.onDeskApplied?.(a=>void afterApply(a));
 for(const n of [1,2,3,4,5])onKeyAction('bot.scene'+n,()=>void applyScene(n,'key'));
 onKeyAction('bot.passThrough',()=>void desk('pass',{on:'toggle'}).then(r=>{if(r&&typeof r.pass==='boolean')toast(r.pass?'따로 띄운 창을 마우스가 지나가요. 같은 키로 꺼요.':'따로 띄운 창을 다시 누를 수 있어요.');}));
 onKeyAction('bot.miniBar',()=>void desk('mini',{on:'toggle'}));
 onKeyAction('bot.pip',()=>{const page=pageNow();if(page==='board'){toast('상황판은 칸마다 따로 띄워요(칸의 ↗).');return;}void desk('pip',{page});});
 void desk('state');
}
// 웹봇·따로 연 관리 창: ⋯ 메뉴에 집중 모드
function mountFocusItem(){
 const extra=$('#more-extra');if(!extra||extra.querySelector('[data-desk-focus-item]'))return;
 const b=btn(DESK_TEXT.focus,'',()=>setFocus(!focusOn));b.dataset.deskFocusItem='1';extra.append(b);
}

watchTheme();
if(isPip()){
 if(framed)document.body.classList.add('pip-mode','pip-docked');
 else mountPipBar({title:'',page:params.get('page')||'',toast});
}else if(!embedded){
 onKeyAction('bot.focusMode',()=>{setFocus(!focusOn);});
 if(!params.has('page')&&typeof bridge?.desk==='function')mountMain();
 else mountFocusItem();
}
