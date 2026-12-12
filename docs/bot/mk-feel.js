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

// ── 스프링(Motion) — 대화상자가 뜰 때 살짝 튀어 오르듯(튀지 않는 스프링: bounce 0.12) ──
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
export async function springIn(el,{y=8,scale=.97,duration=.28,bounce=.12}={},lib=null){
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
function watchDialogs(){
 const seen=new WeakSet();
 const check=d=>{if(d.open&&!seen.has(d)){seen.add(d);void springIn(d);if(d.matches?.(':modal')&&!d.classList.contains('mk-ritual'))playSound('pop');}else if(!d.open){seen.delete(d);clearSpring(d);}};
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

// ── 이어지는 화면 전환(View Transitions) — manager.js 가 본문을 바꾸는 순간을 감싼다. 못 쓰는 곳·움직임 줄이기면 그냥 바꾼다 ──
// change() 가 끝나기를 최대 maxWait ms 기다린다(그보다 오래 걸리는 화면은 기다리지 않고 지금 모습으로 넘어간다 — 화면이 멈춘 것처럼 보이지 않게).
export function viewSwap(change,{maxWait=220}={}){
 if(typeof doc?.startViewTransition!=='function'||!motionOk()||doc.visibilityState==='hidden')return Promise.resolve().then(change);
 let ran=false,resolveRun;const run=new Promise(r=>{resolveRun=r;});
 const go=()=>{if(!ran){ran=true;resolveRun(Promise.resolve().then(change));}return run;};
 try{
  const vt=doc.startViewTransition(()=>Promise.race([go().catch(()=>{}),new Promise(r=>setTimeout(r,maxWait))]));
  // 전환이 건너뛰어져도(다른 전환이 시작됨 등) 화면은 꼭 한 번 바꾼다
  vt?.updateCallbackDone?.catch?.(()=>{}).finally(()=>{void go();});
  vt?.ready?.catch?.(()=>{});vt?.finished?.catch?.(()=>{});
 }catch{void go();}
 return run;
}

// ── 정성 있는 빈 화면 ──
const ART={wave:'cat-wave',rest:'cat-rest',ribbon:'cat-ribbon',sleep:'cat-sleep',worry:'cat-worry',cheer:'cat-cheer'};
export const artUrl=kind=>new URL(`./feel/art/${ART[kind]||ART.rest}.webp`,import.meta.url).href;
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
 watchDialogs();watchToast();watchSwitches();watchMascot();watchRolls();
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
