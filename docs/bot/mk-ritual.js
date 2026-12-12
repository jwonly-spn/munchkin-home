// 방송 시작 의식(2026-12-12 대격변 묶음 1 — 송출 [방송 시작]을 확인한 뒤 3·2·1 숨 쉬는 원 + 작은 소리 · 건너뛰기).
// 소리가 방송에 들어가지 않게 의식은 시작 요청 "전에" 끝난다(송출은 PC 소리를 통째로 담을 수 있다 — input-capture loopback).
//  그래서 시작이 2초쯤 늦어진다. [바로 시작]·Esc 는 바로 시작. "다음부터 안 보기"면 움직임·소리 화면의 [방송 시작 의식]이 꺼진다.
// 창은 <dialog> 라 그동안 송출 시청 화면이 잠깐 내려간다(studio-layout.js cover.dialog) — 의식이 끝나면 돌아온다.
import {getFeel,setFeel,motionOk} from './mk-feel.js';
import {playSound} from './mk-sound.js';

export const RITUAL_TEXT=Object.freeze({
 ready:'숨 한 번 쉬고, 시작해요',
 go:'방송을 시작해요',
 sub:'숫자가 끝나면 바로 방송이 시작돼요.',
 skip:'바로 시작',
 never:'다음부터 안 보기',
});
export const RITUAL_STEP_MS=700;

// 의식을 보여 주고, 끝나거나 건너뛰면 풀린다(늘 true — 의식은 시작을 막지 않는다). 꺼져 있으면 바로 풀린다.
export function runRitual({doc=globalThis.document,step=RITUAL_STEP_MS}={}){
 if(!getFeel().ritual||!doc?.body)return Promise.resolve(true);
 return new Promise(resolve=>{
  const d=doc.createElement('dialog');d.className='mk-ritual';d.setAttribute('aria-labelledby','mk-ritual-say');
  const ring=doc.createElement('div');ring.className='mk-ritual-ring';
  const num=doc.createElement('div');num.className='mk-ritual-num';num.setAttribute('aria-live','polite');ring.append(num);
  const say=doc.createElement('p');say.className='mk-ritual-say';say.id='mk-ritual-say';say.textContent=RITUAL_TEXT.ready;
  const sub=doc.createElement('p');sub.className='mk-ritual-sub';sub.textContent=RITUAL_TEXT.sub;
  const row=doc.createElement('div');row.className='mk-ritual-row';
  const never=doc.createElement('label');const box=doc.createElement('input');box.type='checkbox';never.append(box,doc.createTextNode(RITUAL_TEXT.never));
  const skip=doc.createElement('button');skip.type='button';skip.className='secondary';skip.textContent=RITUAL_TEXT.skip;
  row.append(never,skip);d.append(ring,say,sub,row);doc.body.append(d);
  let closed=false,count=3,timer=0;
  const close=()=>{if(closed)return;closed=true;clearTimeout(timer);if(box.checked)setFeel({ritual:false});try{d.close();}catch{}d.remove();resolve(true);};
  const tick=()=>{
   if(closed)return;
   if(count>0){
    num.textContent=String(count);num.classList.remove('is-tick');void num.offsetWidth;if(motionOk())num.classList.add('is-tick');
    playSound('tick');count--;timer=setTimeout(tick,step);return;
   }
   num.textContent='';say.textContent=RITUAL_TEXT.go;timer=setTimeout(close,Math.round(step*.4));
  };
  skip.addEventListener('click',close);
  // 시작 단추를 누른 Enter·Space 를 계속 누르고 있으면 되풀이 입력이 [바로 시작]에 닿는다 — 되풀이는 받지 않는다(처음 한 번 새로 누를 때만)
  d.addEventListener('keydown',e=>{if(e.repeat&&!e.isComposing&&(e.key==='Enter'||e.key===' '))e.preventDefault();});
  d.addEventListener('cancel',e=>{e.preventDefault();close();});
  try{d.showModal();}catch{d.setAttribute('open','');}
  skip.focus();tick();
 });
}
