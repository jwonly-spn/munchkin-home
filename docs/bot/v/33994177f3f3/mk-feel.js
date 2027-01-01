// 손맛·감성 한 곳(2026-12-12 대격변 묶음 1 — 지원 님 "기획서에 있는거 전부 진행하자 하나도 빠짐없이" · 원칙 "손끝에 바로 답한다"·"움직임엔 뜻이 있다").
// 봇(manager.html — 웹봇·송출 한 창 안 먼치킨 칸 포함)·송출(index.html)·칸 따로 띄우기(card.html)가 이 파일 하나를 불러 저절로 붙는다.
// 여기 있는 것: 설정(jun-feel) · 움직임 줄이기 · 스프링(Motion — 대화상자·알림이 뜰 때) · 소리 세트 연결 · 살아 있는 마스코트 · 굴러가는 숫자
//  · 축하 폭죽(canvas-confetti) · 하루 첫 인사 · 유리 바탕(윈도우 11). 화면 전환(View Transitions)은 manager.js navigate 가 viewSwap 을 부른다.
//  · 방송 시작 의식은 송출 app.js 가 mk-ritual.js 를 부른다. 길게 눌러 확인은 calm-ui.js confirmBox.
// 나중 묶음이 쓰는 이름: celebrate() · playSound() · rollNumber() · emptyState() · motionOk() · getFeel()/setFeel().
import {playSound,setSoundState,detectOutput} from './mk-sound.js';
export {playSound};

const STORE='jun-feel';
export const FEEL_DEFAULTS=Object.freeze({motion:'auto',sound:'auto',volume:.5,glass:true,ritual:true,greet:true,confetti:true,confettiMin:1000});
const doc=globalThis.document,win=globalThis.window;
// 휴대폰 먼치킨: web-shim.js 가 모듈보다 먼저 html[data-web] 를 붙인다(그 층이 studioWindow 흉내도 만들어서 studioWindow 유무로는 못 가른다 — 2026-12-12 고침)
const isWeb=()=>doc?.documentElement?.hasAttribute?.('data-web')===true||(!win?.studioWindow&&String(win?.location?.pathname||'').startsWith('/bot/'));
// 송출 한 창 안(끼워 넣은 먼치킨 화면 ?embed=1): 누를 때 나는 소리는 송출 값을 따른다(주소 sound= · 'jun-embed' {type:'sound'} — munchkin-embed.cjs).
//  먼치킨 자기 저장 값(jun-feel)은 건드리지 않는다 — 송출 윗줄 스피커 단추로 끄면 가운데 먼치킨 화면도 같이 조용해진다(2026-12-12 지원 님).
const SOUND_MODES=['auto','on','off'];
const embedded=()=>/[?&]embed=1\b/.test(String(win?.location?.search||''));
let hostSound=null;
try{if(embedded()){const v=new URLSearchParams(String(win?.location?.search||'')).get('sound');if(SOUND_MODES.includes(v))hostSound=v;}}catch{}

export function getFeel(){
 let saved={};try{saved=JSON.parse(globalThis.localStorage?.getItem(STORE)||'{}')||{};}catch{}
 const f={...FEEL_DEFAULTS,...saved};
 if(!['auto','on','reduce'].includes(f.motion))f.motion='auto';
 if(!['auto','on','off'].includes(f.sound))f.sound='auto';
 f.volume=Math.max(0,Math.min(1,Number(f.volume)||0));
 f.confettiMin=Math.max(1,Math.min(1e7,Math.round(Number(f.confettiMin)||FEEL_DEFAULTS.confettiMin)));
 for(const k of ['glass','ritual','greet','confetti'])f[k]=f[k]!==false;
 // 웹봇 소리는 처음 꺼짐(DJ 가 켜면 켜짐)
 if(isWeb()&&saved.sound==null)f.sound='off';
 if(hostSound)f.sound=hostSound;
 return f;
}
const listeners=new Set();
// 처음대로: 저장한 것을 모두 지운다(웹봇은 소리 끄기로 — 그 화면의 처음 값)
export function resetFeel(){try{globalThis.localStorage?.removeItem(STORE);}catch{}apply();for(const fn of[...listeners]){try{fn(getFeel());}catch{}}}
export const onFeelChange=fn=>{listeners.add(fn);return()=>listeners.delete(fn);};
export function setFeel(patch){
 const next={...getFeel(),...patch};
 // 끼워 넣은 화면: 송출이 정한 소리(hostSound)는 이 화면 저장 값으로 굳히지 않는다 — 소리를 직접 바꾼 게 아니면 원래 저장 값 그대로
 if(hostSound&&!Object.hasOwn(patch||{},'sound')){let saved={};try{saved=JSON.parse(globalThis.localStorage?.getItem(STORE)||'{}')||{};}catch{}if(SOUND_MODES.includes(saved.sound))next.sound=saved.sound;else delete next.sound;}
 // 저장은 이 화면의 기본값과 다른 것만(웹봇은 소리 기본이 끄기 — '자동'을 골라도 지워지지 않게)
 const base={...FEEL_DEFAULTS,...(isWeb()?{sound:'off'}:{})};
 const diff=Object.fromEntries(Object.entries(next).filter(([k,v])=>base[k]!==v));
 try{if(Object.keys(diff).length)globalThis.localStorage?.setItem(STORE,JSON.stringify(diff));else globalThis.localStorage?.removeItem(STORE);}catch{}
 apply();for(const fn of[...listeners]){try{fn(getFeel());}catch{}}
}

// ── 움직임 줄이기 ──
const reduceQuery=()=>{try{return win.matchMedia('(prefers-reduced-motion: reduce)');}catch{return null;}};
export function motionOk(f=getFeel()){
 if(f.motion==='reduce')return false;
 if(f.motion==='on')return true;
 return !reduceQuery()?.matches;
}
let live=false;
function apply(){
 const f=getFeel();
 if(doc?.documentElement)doc.documentElement.dataset.motion=motionOk(f)?'full':'reduce';
 setSoundState({mode:f.sound,volume:f.volume,live,web:isWeb()});
}

// ── 스프링(Motion) — 대화상자가 뜰 때 살짝 작은 데서 튀어 오르듯(2026-12-13 아이폰 느낌: 0.95 → 1 · bounce 0.2) ──
let motionLib=null;
const motion=()=>motionLib||(motionLib=import('./feel/vendor/motion-mini.js').catch(()=>null));
// 스프링이 끝나면 움직임 부품이 칸에 직접 박아 둔 끝 값(opacity·transform)을 지운다 — 남겨 두면 원래 숨기는 규칙(#toast 는 opacity 0 등)이
//  안 먹어 알림이 영영 안 사라진다(2026-12-12 사용성 점검 1번).
export function clearSpring(el){
 if(!el)return;
 try{el.__mkSpring?.stop?.();}catch{}
 el.__mkSpring=null;
 try{el.style?.removeProperty?.('opacity');el.style?.removeProperty?.('transform');}catch{}
}
export async function springIn(el,{y=8,scale=.95,duration=.32,bounce=.2}={},lib=null){
 if(!el||!motionOk())return;
 const m=lib||await motion();if(!m?.animate||!m?.spring)return;
 // 칸이 원래 가진 자리 옮김(#toast 의 translateX(-50%) 등)을 지키며 그 위에서 튀어 오르게 — 'none' 으로 끝내면 가운데에서 비켜난다
 clearSpring(el);
 let base='none';try{base=globalThis.getComputedStyle?.(el)?.transform||'none';}catch{}
 const pre=base&&base!=='none'?base+' ':'';
 let a=null;
 try{a=m.animate(el,{opacity:[0,1],transform:[`${pre}translateY(${y}px) scale(${scale})`,base&&base!=='none'?base:'none']},{type:m.spring,visualDuration:duration,bounce});}catch{return;}
 el.__mkSpring=a;
 try{await a?.finished;}catch{}
 // 그사이 새 스프링이 시작됐으면 그쪽이 지운다
 if(el.__mkSpring===a){el.__mkSpring=null;try{el.style?.removeProperty?.('opacity');el.style?.removeProperty?.('transform');}catch{}}
}
// 창이 닫힐 때 툭 사라지지 않게(2026-12-13 움직임 다듬기): 닫히기 직전 모습을 복사해 맨 위 층에 잠깐 두고 작아지며 흐려지게 한 뒤 지운다.
//  진짜 창은 원래대로 바로 닫힌다(닫힘·지우기·값 읽기 등 화면 코드는 그대로) — 복사본은 누를 수 없고(inert) 화면 읽기에서도 빠진다.
function ghostClose(d){
 try{
  if(!d?.open||!d.isConnected||d.classList.contains('mk-ghost')||d.classList.contains('tour-dialog')||!motionOk()||(()=>{const m=doc.documentElement?.dataset?.pcMode;return Boolean(m)&&m!=='best';})())return;
  const r=d.getBoundingClientRect();if(!r.width||!r.height)return;
  const modal=d.matches?.(':modal')===true,cs=globalThis.getComputedStyle?.(d,'::backdrop');
  const g=d.cloneNode(true),dcs=globalThis.getComputedStyle?.(d);
  // 복사본은 open 을 떼서 dialog[open] 을 찾는 화면 코드·시험(Esc·Ctrl+S·[확인] 누르기)에 잡히지 않게 — 보이는 모양(display)만 그대로 옮긴다
  g.removeAttribute('open');g.removeAttribute('id');for(const el of g.querySelectorAll('[id]'))el.removeAttribute('id');
  // inert라도 같은 이름의 라디오를 문서에 붙이면 원본의 공개 범위·토픽 선택이 풀린다.
  for(const radio of g.querySelectorAll('input[type="radio"][name]'))radio.removeAttribute('name');
  // 소리·영상·바깥 화면은 복사하지 않는다(다시 불러오거나 소리가 나지 않게)
  for(const el of g.querySelectorAll('video,audio,iframe,object,embed'))el.remove();
  g.classList.add('mk-ghost');g.inert=true;g.setAttribute('aria-hidden','true');g.setAttribute('popover','manual');
  Object.assign(g.style,{display:dcs?.display&&dcs.display!=='none'?dcs.display:'block',position:'fixed',left:r.left+'px',top:r.top+'px',right:'auto',bottom:'auto',width:r.width+'px',height:r.height+'px',margin:'0',maxWidth:'none',maxHeight:'none'});
  let veil=null;
  if(modal&&cs){veil=doc.createElement('div');veil.className='mk-ghost-veil';veil.setAttribute('aria-hidden','true');veil.style.background=cs.background;if(cs.backdropFilter&&cs.backdropFilter!=='none')veil.style.backdropFilter=cs.backdropFilter;doc.body.append(veil);}
  doc.body.append(g);try{g.showPopover();}catch{}
  g.scrollTop=d.scrollTop;
  const opt={duration:150,easing:'cubic-bezier(.55,0,1,.45)',fill:'forwards'};
  const a=g.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(6px) scale(.97)'}],opt);
  veil?.animate([{opacity:1},{opacity:0}],opt);
  const done=()=>{g.remove();veil?.remove();};
  a.finished.then(done,done);setTimeout(done,400);
 }catch{}
}
function watchClose(){
 const proto=globalThis.HTMLDialogElement?.prototype;
 if(proto&&!proto.__mkGhost){const close=proto.close;proto.__mkGhost=true;proto.close=function(...args){ghostClose(this);return close.apply(this,args);};}
 // Esc 로 닫힐 때(close() 를 거치지 않는다) — 막지 않은 cancel 만
 //  (창 자신의 cancel 듣기가 모두 끝난 뒤 — 맨 뒤에 붙인 듣기에서 막혔는지 보고, 안 막혔으면 닫히기 직전이라 복사한다)
 doc.addEventListener('cancel',e=>{const d=e.target;if(d?.tagName==='DIALOG')d.addEventListener('cancel',ev=>{if(!ev.defaultPrevented)ghostClose(d);},{once:true});},true);
}
function watchDialogs(){
 const seen=new WeakSet();
 const check=d=>{if(d.classList?.contains('mk-ghost'))return;if(d.open&&!seen.has(d)){seen.add(d);void springIn(d);if(d.matches?.(':modal')&&!d.classList.contains('mk-ritual'))playSound('pop');}else if(!d.open){seen.delete(d);clearSpring(d);}};
 new MutationObserver(list=>{for(const r of list){
  if(r.type==='attributes'&&r.target.tagName==='DIALOG')check(r.target);
  else for(const n of r.addedNodes||[]){if(n.tagName==='DIALOG')check(n);else n.querySelectorAll?.('dialog[open]').forEach(check);}
 }}).observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
}
// 알림(#toast)이 뜰 때: 스프링으로 올라오고, 글을 보고 완료·실패 소리
const FAIL=/못했|못 했|실패|오류|없어요\.|안 돼요|틀렸/;
const OK=/했어요|됐어요|바꿨어요|켰어요|껐어요|저장/;
function watchToast(){
 const t=doc.getElementById('toast');if(!t)return;let last='';
 new MutationObserver(()=>{
  // 알림이 숨으면 스프링이 남긴 값도 지운다(덜 끝난 스프링은 멈춤)
  if(!t.classList.contains('show')){last='';clearSpring(t);return;}
  const text=t.textContent||'';if(text===last)return;last=text;
  void springIn(t,{y:10,scale:1,duration:.24,bounce:.1});
  if(FAIL.test(text))playSound('fail');else if(OK.test(text))playSound('ok');
 }).observe(t,{attributes:true,attributeFilter:['class'],childList:true,characterData:true,subtree:true});
}
// 끝맺음 움직임(2026-12-13 움직임 다듬기): 누른 탭이 새로 보이게 한 칸만 살짝 올라오게 · 눌러 연 접는 칸만 속이 내려오게.
//  화면을 새로 그릴 때(자료가 바뀌어 다시 그림)는 움직이지 않는다 — 누름·열기 순간에만 이름표를 붙였다가 뗀다(CSS mk-feel.css .mk-pane-in · .mk-opening).
const PANES='.dock-page,.calm-pane,[role=tabpanel]';
const flash=(el,cls,ms)=>{el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);clearTimeout(el.__mkFlash);el.__mkFlash=setTimeout(()=>el.classList.remove(cls),ms);};
function watchPanes(){
 doc.addEventListener('click',e=>{
  const tab=e.target.closest?.('[role=tab],.dock-tab');if(!tab||!motionOk())return;
  const before=new Set([...doc.querySelectorAll(PANES)].filter(p=>p.getClientRects().length));
  setTimeout(()=>{for(const p of doc.querySelectorAll(PANES))if(!before.has(p)&&p.getClientRects().length)flash(p,'mk-pane-in',260);},0);
 },true);
 // 사람이 제목(summary)을 눌러 연 때만(화면을 그리며 열린 채 넣은 칸·저장해 둔 열림은 움직이지 않는다)
 doc.addEventListener('click',e=>{const s=e.target.closest?.('summary');if(s?.parentElement?.tagName==='DETAILS')s.parentElement.__mkUser=Date.now();},true);
 doc.addEventListener('toggle',e=>{const d=e.target;if(d?.tagName==='DETAILS'&&d.open&&Date.now()-(d.__mkUser||0)<600&&motionOk())flash(d,'mk-opening',260);},true);
}
// 스위치를 누르면 켬·끔 소리(누른 뒤 바뀔 상태 = 지금의 반대)
function watchSwitches(){
 doc.addEventListener('click',e=>{const sw=e.target.closest?.('[role=switch]');if(!sw||sw.disabled)return;playSound(sw.getAttribute('aria-checked')==='true'?'off':'on');},true);
}

// ── 살아 있는 마스코트(빵떡 고양이 얼굴) ──
// mood: on(연결됨 — 가끔 눈 깜빡) · wait(쉬는 중 — 두리번) · off(끊김 — 일자 눈, 회색) · live(방송 중 — 웃는 눈 + 빨간 점)
export function catFace(mood='on',label=''){
 const s=doc.createElement('span');s.className='mk-cat';s.dataset.mood=mood;s.setAttribute('aria-hidden','true');if(label)s.title=label;
 s.innerHTML='<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><path d="M12 29 L14 14 L26 22Z M52 29 L50 14 L38 22Z" fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>'
  +'<path d="M6 40C6 27 18 21 32 21S58 27 58 40C58 50 49 54 32 54S6 50 6 40Z" fill="currentColor"/>'
  +'<g class="mk-eyes"><circle class="mk-eye" cx="23" cy="39" r="3.2" fill="var(--surface,#fff)"/><circle class="mk-eye" cx="41" cy="39" r="3.2" fill="var(--surface,#fff)"/></g>'
  +'<g class="mk-eyes-line" stroke="var(--surface,#fff)" stroke-width="3" stroke-linecap="round"><path d="M19 40h8M37 40h8"/></g>'
  +'<g class="mk-eyes-happy" fill="none" stroke="var(--surface,#fff)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 41l4-4 4 4M37 41l4-4 4 4"/></g>'
  +'<circle class="mk-live" cx="56" cy="16" r="6"/></svg>';
 return s;
}
// 봇 왼쪽 아래 #run-state(data-state — runState 열쇠) · 봇 윗줄 알약 #bot-state(data-state — statePill 열쇠) · 송출 #stateBadge(class hot·ok)
const BOT_MOOD={running:'live',waiting:'wait',starting:'wait',paused:'wait',setup:'wait',off:'off',down:'off',unlinked:'off',locked:'off',attention:'wait'};
const PILL_MOOD={live:'live',waiting:'on',starting:'wait',paused:'wait','waiting-approval':'wait',reconnecting:'wait',sync:'wait',off:'off',down:'off',unlinked:'off','no-records':'off',owner:'off'};
// 방송 중인지(소리를 막는 기준)는 고양이 표정과 따로, 보이는 신호를 모두 모아 하나라도 방송이면 방송으로 본다.
//  봇: 윗줄 알약의 방 상태(data-onair — 승인 대기 글이 떠 있어도) · 알약 live·paused(방송 중 · 봇 멈춤)·starting(방송 중 · 봇 준비 중)
//  송출: 상태 표시 hot · 위 상태판 live·trouble(소리 끊김도 방송 중)
const ON_AIR_PILL=new Set(['live','paused','starting']);
function refreshLive(){
 const pillEl=doc.getElementById('bot-state'),pill=pillEl?.dataset.state;
 const lcd=doc.getElementById('studioLcd')?.dataset.state,badge=doc.getElementById('stateBadge');
 const on=pillEl?.dataset.onair==='1'||ON_AIR_PILL.has(pill)||Boolean(badge?.classList.contains('hot'))||lcd==='live'||lcd==='trouble';
 if(live===on)return;live=on;apply();
}
// 칸에 고양이를 붙이고, 칸 글이 새로 쓰여 지워지면 다시 붙인다(붙이는 동안은 지켜보지 않는다 — 되풀이 없음)
function attachCat(el,moodOf,attrs){
 if(!el||el.querySelector(':scope>.mk-cat'))return;
 const cat=catFace(),opts={attributes:true,attributeFilter:attrs,childList:true};
 const paint=()=>{const m=moodOf(el);cat.dataset.mood=m;refreshLive();if(el.firstChild!==cat)el.prepend(cat);el.classList.add('mk-has-cat');};
 const obs=new MutationObserver(()=>{obs.disconnect();paint();obs.observe(el,opts);});
 paint();obs.observe(el,opts);
}
function watchMascot(){
 attachCat(doc.getElementById('run-state'),el=>BOT_MOOD[el.dataset.state]||'on',['data-state']);
 attachCat(doc.getElementById('stateBadge'),el=>el.classList.contains('hot')?'live':el.classList.contains('ok')?'on':'off',['class']);
 // 송출 위 상태판(studio-lcd.js — 칸은 처음 그릴 때 생김): 시계 칸 앞에 고양이. 방송 중 = live · 소리 끊김 = wait · 그 밖엔 연결됨(on)/끊김(off)
 const lcd=()=>{const root=doc.getElementById('studioLcd'),cell=root?.querySelector('.lcd-clock');if(!cell)return false;if(cell.querySelector('.mk-cat'))return true;
  const cat=catFace(),badge=doc.getElementById('stateBadge');cell.prepend(cat);cell.classList.add('mk-has-cat');
  const paint=()=>{const st=root.dataset.state;cat.dataset.mood=st==='live'?'live':st==='trouble'?'wait':badge?.classList.contains('ok')||badge?.classList.contains('hot')?'on':'off';};
  const paintAll=()=>{paint();refreshLive();};new MutationObserver(paintAll).observe(root,{attributes:true,attributeFilter:['data-state']});if(badge)new MutationObserver(paintAll).observe(badge,{attributes:true,attributeFilter:['class']});paintAll();return true;};
 if(body().classList.contains('studio-app'))whenFound(lcd);
 // 윗줄 알약은 봇 틀(bot-shell.js)이 나중에 만든다 — 생기면 붙인다(방송 중 판단은 refreshLive 가 모든 신호로)
 const pill=()=>{const el=doc.getElementById('bot-state');if(!el)return false;attachCat(el,x=>PILL_MOOD[x.dataset.state]||(x.dataset.state?'wait':'on'),['data-state','data-onair']);return true;};
 if(body().classList.contains('manager-app'))whenFound(pill);
}
// 칸이 아직 없으면(봇 틀·송출 상태판은 스크립트가 나중에 만든다) 생길 때까지 기다렸다 한 번 붙인다
//  1분 안에 안 생기면 그만 기다린다(그 화면엔 없는 칸 — 몸 전체를 계속 지켜보지 않게)
const body=()=>doc.body;
function whenFound(tryIt){if(tryIt())return;const o=new MutationObserver(()=>{if(tryIt()){o.disconnect();clearTimeout(t);}});o.observe(doc.body,{subtree:true,childList:true});const t=setTimeout(()=>o.disconnect(),60000);}

// ── 굴러가는 숫자: [data-roll] 칸의 숫자가 바뀌면 바뀐 자리만 아래에서 올라온다 ──
export function rollNumber(el,next){
 const text=String(next??'');const prev=el.dataset.rollPrev??el.textContent;el.dataset.rollPrev=text;
 if(!motionOk()||prev===text||!/\d/.test(text)){if(el.textContent!==text)el.textContent=text;return;}
 const a=[...prev].reverse(),b=[...text].reverse();
 const box=doc.createElement('span');box.className='mk-roll';box.setAttribute('aria-label',text);
 const parts=b.map((ch,i)=>{const s=doc.createElement('span');s.textContent=ch;if(/\d/.test(ch)&&a[i]!==ch)s.className='mk-roll-new';s.setAttribute('aria-hidden','true');return s;}).reverse();
 box.append(...parts);el.replaceChildren(box);
}
function watchRolls(){
 const tracked=new WeakMap();
 const hook=el=>{if(tracked.has(el))return;tracked.set(el,true);el.dataset.rollPrev=el.textContent;
  const obs=new MutationObserver(()=>{const t=el.textContent;if(el.querySelector(':scope>.mk-roll'))return;obs.disconnect();rollNumber(el,t);obs.observe(el,{childList:true,characterData:true,subtree:true});});
  obs.observe(el,{childList:true,characterData:true,subtree:true});};
 doc.querySelectorAll('[data-roll]').forEach(hook);
 new MutationObserver(list=>{for(const r of list)for(const n of r.addedNodes||[]){if(n.nodeType!==1)continue;if(n.matches?.('[data-roll]'))hook(n);n.querySelectorAll?.('[data-roll]').forEach(hook);}}).observe(doc.body,{subtree:true,childList:true});
}

// ── 아이폰 식 스프링(2026-12-13 지원 님 "애플 아이폰을 사용하는 유저들이 극찬하는 그 쫀득한 애니메이션 효과") ──
//  감쇠 0.82 · 응답 0.38초 스프링을 CSS linear() 로 옮긴 것(끝에서 1.1% 넘쳤다가 자리 잡음 — 약 0.5초, 눈에 띄는 움직임은 앞 0.25초).
//  mk-feel.css 의 --mk-spring 과 같은 값. 누름은 감쇠 0.65 · 응답 0.3초(--mk-spring-press).
export const SPRING='linear(0,0.0336,0.1152,0.222,0.3381,0.4527,0.5594,0.6543,0.7358,0.8038,0.859,0.9027,0.9364,0.9617,0.98,0.9929,1.0014,1.0067,1.0097,1.0109,1.011,1.0104,1.0094,1.0081,1.0068,1.0056,1.0045,1.0035,1.0026,1.0019,1)';
export const SPRING_MS=500;
const EASE_IN='cubic-bezier(.4,0,1,1)',EASE_OUT='cubic-bezier(.22,1,.36,1)';

// ── 메뉴를 바꿀 때(manager.js navigate — 왼쪽 메뉴 모든 화면 · 설정 창 안 목록 · 펼침 목록 · 기능 찾기) ──
//  예전 View Transitions 는 새 화면이 다 그려질 때까지(최대 0.22초) 화면을 멈춰 두고, 본문이 설정 창 안으로 옮겨 갈 때는
//  큰 본문 그림을 작은 창 크기로 늘여 이어 붙여 흐릿하게 번졌다(2026-12-13 지원 님 영상 "날카로운? 버벅이는? 거친? 느낌").
//  이제: ① 누르는 순간 본문을 숨기고(옛 화면은 바로 비운다) ② 새 화면을 그린 뒤 ③ 새 화면이 8px 아래에서 스프링으로 올라와 착 붙는다.
//  화면 그림이 늦으면(maxWait 넘게) 자리 표시(뼈대)를 먼저 보여 주고, 다 그려지면 부드럽게 바꾼다.
//  (옛 화면을 복사본으로 남겨 두는 방식도 해 봤지만 큰 화면은 복사·겹쳐 그리기가 무거워 끊김이 두 배가 돼 뺐다 — 2026-12-13 측정:
//   이 방식은 첫 반응 0.001초 · 새 화면 0.13초 · 움직이는 동안 끊김이 원래와 같거나 적음)
//  바꾸기는 하나씩 차례로 한다(아래 swapRun). transform·opacity 만 움직인다. 움직임 줄이기·느린 PC 모드·숨은 창이면 그냥 바꾼다.
let swapSerial=0,swapRun=Promise.resolve();
const lightPc=()=>{const m=doc?.documentElement?.dataset?.pcMode;return Boolean(m)&&m!=='best';};
// 0.25.2 고침(2026-12-13 지원 님 "메뉴 눌렀는데 화면이 아예 사라지네"): 예전에는 누르는 순간 투명 고정 움직임(WAAPI fill:forwards)을 걸고
//  새 화면이 오면 cancel() 했는데, 공개 빌드(Electron 43)에서는 cancel 한 뒤에도 투명 값이 본문 칸에 남아(움직임 목록에도 안 보임)
//  새 화면이 올라온 뒤 다시 빈 화면이 됐다(진짜 마우스로 누를 때 거의 늘 — tools 재현: 공개 0.25.1 판 + 가상 기록).
//  이제 ① 숨기기는 움직임이 아니라 이름표(.mk-swap-hold — mk-feel.css)로 하고 ② 움직임은 끝나면 스스로 사라지는 것만(fill 없음) 쓰고 cancel 하지 않는다
//  ③ 끝난 뒤 본문이 그래도 투명하면(남은 값) 안쪽 !important 로 보이게 하고 그 창에서는 전환 움직임을 끈다(healContent).
const swapAnims=el=>(el.getAnimations?.()||[]).filter(a=>a.id==='mk-swap'&&a.playState==='running');
// 본문이 보여야 할 때 정말 보이는지 보고, 남은 투명 값이 있으면 고친다(움직임 중·숨김 이름표가 있으면 건드리지 않는다)
export function healContent(el=doc?.getElementById?.('content')){
 try{
  if(!el||el.classList.contains('mk-swap-hold')||swapAnims(el).length)return true;
  const op=()=>Number(globalThis.getComputedStyle?.(el)?.opacity??1);
  if(!(op()<0.99))return true;
  // 남은 값은 움직임 층이라 안쪽 !important 로만 이긴다 — 이 창에서는 전환 움직임을 끄고 늘 보이게(새 움직임을 또 걸면 같은 문제가 남을 수 있어서)
  el.style.setProperty('opacity','1','important');el.__mkNoSwap=true;
  return false;
 }catch{return true;}
}
export function viewSwap(change,{maxWait=360}={}){
 const el=doc?.getElementById?.('content');
 if(!el||typeof el.animate!=='function'||el.__mkNoSwap||!motionOk()||lightPc()||doc.visibilityState==='hidden')return Promise.resolve().then(change).finally(()=>healContent(el));
 const serial=++swapSerial;
 el.classList.add('mk-swap-hold');
 return new Promise((resolve,reject)=>{
  let done=false,shown=false;
  // (움직임의 시작 시각은 새 화면이 처음 그려지는 프레임에 맞춰진다 — WAAPI 가 첫 그리기를 기다렸다 출발하니 무거운 첫 그리기가 움직임을 끊지 않는다)
  //  앞 움직임은 끊지 않는다 — 새 움직임이 위에 겹쳐 이기고, 앞 것은 끝나면 저절로 사라진다(cancel 이 투명 값을 남기던 일 때문에)
  const enter=late=>{
   if(serial!==swapSerial)return;
   let a=null;
   try{
    if(late)a=el.animate([{opacity:0},{opacity:1}],{id:'mk-swap',duration:160,easing:EASE_OUT});
    else a=el.animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],{id:'mk-swap',duration:SPRING_MS,easing:SPRING});
   }catch{}
   el.classList.remove('mk-swap-hold');
   const check=()=>{if(serial===swapSerial)healContent(el);};
   if(a?.finished)a.finished.then(check,check);else check();
   setTimeout(check,(late?160:SPRING_MS)+400);
  };
  const timer=setTimeout(()=>{if(!done&&serial===swapSerial){shown=true;el.classList.add('mk-loading');enter(false);}},maxWait);
  const fin=()=>{done=true;clearTimeout(timer);if(serial===swapSerial){el.classList.remove('mk-loading');enter(shown);}};
  // 화면 바꾸기는 하나씩 차례로(예전 View Transitions 도 앞 바꾸기가 끝나야 다음을 했다): 앞 화면 그림이 끝나기를(1.5초까지) 기다렸다 바꾸고,
  //  그사이 또 눌렀으면 이 바꾸기는 건너뛴다 — 늦게 끝난 앞 화면 그림이 나중 화면을 덮어쓰지 않게(2026-12-13 빠르게 연달아 누르면 키우기가 추억앨범을 덮던 일)
  const prev=swapRun;
  const run=Promise.race([prev,new Promise(r=>setTimeout(r,1500))]).then(()=>serial===swapSerial?change():undefined);
  swapRun=run.catch(()=>{});
  run.then(v=>{fin();resolve(v);},e=>{fin();reject(e);});
 });
}

// ── 정성 있는 빈 화면 ──
const ART={wave:'cat-wave',rest:'cat-rest',ribbon:'cat-ribbon',sleep:'cat-sleep',worry:'cat-worry',cheer:'cat-cheer'};
export const artUrl=kind=>new URL(`/bot/feel/art/${ART[kind]||ART.rest}.webp`,import.meta.url).href;
export function emptyState({art='rest',title='',text='',action=null}={}){
 const box=doc.createElement('div');box.className='mk-empty';
 const img=doc.createElement('img');img.src=artUrl(art);img.alt='';img.width=120;img.height=120;img.decoding='async';img.loading='lazy';
 box.append(img);
 if(title){const t=doc.createElement('strong');t.textContent=title;box.append(t);}
 if(text){const p=doc.createElement('p');p.textContent=text;box.append(p);}
 if(action?.label&&typeof action.run==='function'){const b=doc.createElement('button');b.type='button';b.className='primary';b.textContent=action.label;b.addEventListener('click',action.run);box.append(b);}
 return box;
}
export const emptyStateHtml=({art='rest',title='',text=''}={})=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 return `<div class="mk-empty"><img src="${esc(artUrl(art))}" alt="" width="120" height="120" decoding="async" loading="lazy">${title?`<strong>${esc(title)}</strong>`:''}${text?`<p>${esc(text)}</p>`:''}</div>`;
};

// ── 축하 순간(폭죽 — DJ 화면에만. 송출 화면 캡처·방송에는 안 들어간다) ──
let confettiLib=null,canvas=null,fire=null;
export async function celebrate({count=0,force=false}={}){
 const f=getFeel();
 if(!force&&(!f.confetti||(count&&count<f.confettiMin)))return false;
 // 송출 한 창 안 먼치킨 칸은 송출 화면이 이미 축하한다(두 번 터지지 않게)
 if(!force&&/[?&]embed=1\b/.test(String(win?.location?.search||'')))return false;
 playSound('cheer');
 if(!motionOk(f))return true;
 confettiLib??=import('./feel/vendor/confetti.js').catch(()=>null);
 const m=await confettiLib;if(!m?.create)return true;
 if(!canvas||!canvas.isConnected){canvas=doc.createElement('canvas');canvas.className='mk-confetti';canvas.setAttribute('aria-hidden','true');doc.body.append(canvas);fire=m.create(canvas,{resize:true,useWorker:false,disableForReducedMotion:true});}
 const colors=['#ff8fab','#ffd166','#7bdff2','#b8f2e6','#ffffff'];
 try{
  fire({particleCount:70,spread:70,startVelocity:38,origin:{x:.5,y:.72},colors,scalar:.9,ticks:180});
  setTimeout(()=>fire?.({particleCount:40,spread:110,startVelocity:28,origin:{x:.5,y:.7},colors,scalar:.8,ticks:160}),180);
 }catch{}
 return true;
}

// ── 하루 첫 인사(봇 창 — 하루에 한 번, 6초 뒤 저절로 닫힘) ──
const GREET_KEY='jun-feel-greet';
const todayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export function greetLine(d=new Date()){
 const h=d.getHours();
 if(h<5)return{title:'늦은 밤까지 수고 많아요',text:'오늘 방송도 먼치킨이 옆에서 도울게요.',art:'rest'};
 if(h<11)return{title:'좋은 아침이에요',text:'오늘도 즐거운 방송 해요. 먼치킨이 준비해 둘게요.',art:'wave'};
 if(h<17)return{title:'좋은 오후예요',text:'오늘 방송도 먼치킨이 옆에서 도울게요.',art:'wave'};
 return{title:'좋은 저녁이에요',text:'오늘 방송도 신나게 해 봐요.',art:'ribbon'};
}
// 인사 카드가 떠 있는 시간: 홈 6초 · 일하는 화면 3초
export const greetMs=work=>work?3000:6000;
export function maybeGreet({now=new Date()}={}){
 const f=getFeel();if(!f.greet)return false;
 let seen='';try{seen=globalThis.localStorage?.getItem(GREET_KEY)||'';}catch{}
 const day=todayKey(now);if(seen===day)return false;
 try{globalThis.localStorage?.setItem(GREET_KEY,day);}catch{}
 const g=greetLine(now);
 const box=doc.createElement('div');box.className='mk-greet is-in';box.setAttribute('role','status');
 const img=doc.createElement('img');img.src=artUrl(g.art);img.alt='';img.width=64;img.height=64;
 const words=doc.createElement('div');const b=doc.createElement('b');b.textContent=g.title;const s=doc.createElement('span');s.textContent=g.text;words.append(b,s);
 const x=doc.createElement('button');x.type='button';x.textContent='×';x.setAttribute('aria-label','인사 닫기');
 box.append(img,words,x);
 // 휴대폰 먼치킨은 아래에 단추 줄(#web-dock)이 붙어 있다 — 그 줄을 가리지 않게 위로
 const dock=doc.getElementById('web-dock');if(dock&&dock.getClientRects().length)box.style.bottom=Math.round(dock.getBoundingClientRect().height+12)+'px';
 doc.body.append(box);
 // 일하는 화면(홈이 아닌 화면 — 바로 버튼 판·단추 고르기·신청곡 등)에서는 오른쪽 아래 칸을 오래 가리지 않게 짧게(3초) ·
 //  DJ 가 아무 데나 누르거나 키를 치면 바로 비킨다(묶음 3 화면 검토 — 인사 카드가 작업 칸을 가림). 홈에서는 예전처럼 6초.
 const work=String(doc.body.dataset.workspacePage||'home')!=='home';
 let gone=false;const close=()=>{if(gone)return;gone=true;doc.removeEventListener('pointerdown',away,true);doc.removeEventListener('keydown',close,true);box.classList.remove('is-in');box.classList.add('is-out');setTimeout(()=>box.remove(),motionOk()?200:0);};
 const away=e=>{if(!box.contains(e.target))close();};
 x.addEventListener('click',close);setTimeout(close,greetMs(work));
 doc.addEventListener('pointerdown',away,true);doc.addEventListener('keydown',close,true);
 return true;
}

// ── 유리 바탕(윈도우 11 — 본체가 창 뒤를 비치게 · 윈도우 10·웹봇은 차분한 바탕 그대로) ──
let glassNow=null;
export async function applyGlass(on=getFeel().glass){
 const sw=win?.studioWindow;if(typeof sw?.setGlass!=='function'){doc.documentElement.dataset.glass='off';return 'none';}
 if(glassNow===on)return doc.documentElement.dataset.glass;glassNow=on;
 let r=null;try{r=await sw.setGlass(Boolean(on));}catch{r=null;}
 doc.documentElement.dataset.glass=on&&r?.ok?'on':'off';
 return r?.ok?(on?'on':'off'):(r?.reason||'none');
}

// ── 붙이기 ──
let mounted=false;
export function mountFeel(){
 if(mounted||!doc?.body)return;mounted=true;
 apply();
 reduceQuery()?.addEventListener?.('change',apply);
 addEventListener('storage',e=>{if(e.key===STORE){apply();for(const fn of[...listeners]){try{fn(getFeel());}catch{}}}});
 watchDialogs();watchClose();watchToast();watchSwitches();watchPanes();setTimeout(()=>{doc.documentElement?.classList.add('mk-app-ready');setTimeout(()=>healContent(),100);},1000);watchMascot();watchRolls();
 addEventListener('mk:celebrate',e=>{void celebrate(e.detail||{});});
 void detectOutput().then(apply);
 // 송출이 누를 때 나는 소리를 바꾸면(끼워 넣은 화면만) 바로 따른다
 if(embedded())addEventListener('jun-embed',e=>{const m=e?.detail?.type==='sound'?e.detail.mode:null;if(!SOUND_MODES.includes(m)||m===hostSound)return;hostSound=m;apply();for(const fn of[...listeners]){try{fn(getFeel());}catch{}}});
 navigator.mediaDevices?.addEventListener?.('devicechange',()=>void detectOutput().then(apply));
 const body=doc.body,embed=/[?&]embed=1\b/.test(String(win?.location?.search||''));
 // 유리 바탕: 봇·송출 본 창만(끼워 넣은 먼치킨 칸·칸 따로 띄우기는 그 창을 따른다)
 if(!embed&&(body.classList.contains('manager-app')||body.classList.contains('studio-app')))void applyGlass();
 onFeelChange(f=>{void applyGlass(f.glass);});
 // 누를 때 나는 소리 한 번에 끄기·켜기 단추(2026-12-12 지원 님 "끌 수도 있게해줘 잘 보이는곳에"): 봇 머리줄·송출 윗줄 해·달 단추 왼쪽 — sound-quick.js
 if(!embed&&!isWeb()&&(body.classList.contains('manager-app')||body.classList.contains('studio-app')))void import('./sound-quick.js').then(m=>m.autoMountSoundQuick()).catch(()=>{});
 // 하루 첫 인사: 봇 창(채팅만 띄운 창·끼워 넣은 칸 빼고)
 if(body.classList.contains('manager-app')&&!embed&&!/[?&]page=chat\b/.test(String(win?.location?.search||'')))setTimeout(()=>{if(body.classList.contains('bot-chat-page'))return;import('./startup-gate.js').then(m=>m.whenCalm()).catch(()=>{}).then(()=>maybeGreet());},1600); // 큰 창(소식·첫 설정)이 떠 있는 동안은 미룸(점검 10)
}
if(doc?.body&&(doc.body.classList.contains('manager-app')||doc.body.classList.contains('studio-app')||doc.body.classList.contains('card-window')))mountFeel();
