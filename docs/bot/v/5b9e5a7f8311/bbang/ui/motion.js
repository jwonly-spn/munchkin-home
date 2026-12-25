// 화면에서 확정된 변화만 짧게 표시한다. 동작이 끝날 때까지 입력이나 통신을 기다리지 않는다.
const running=new WeakMap();
// 움직임 값은 이 다섯 가지뿐이에요(tokens.css 와 같은 값). [길이, 빠르기]
export const MOVE={
  state:[160,'cubic-bezier(.2,.75,.32,1)'],
  in:[260,'cubic-bezier(.2,.8,.2,1)'],
  out:[180,'cubic-bezier(.2,.8,.2,1)'],
  grow:[340,'cubic-bezier(.32,.72,0,1)'],
  win:[240,'cubic-bezier(.3,1.4,.5,1)']
};
/** 저사양 모드 · 움직임 줄이기 · 가려진 창이면 false 예요. */
export function canMove(){
  const mode=document.documentElement.dataset?.pcMode;
  return !((mode&&mode!=='best')||document.hidden||document.body.classList.contains('sStill')||
     document.documentElement.classList.contains('bbang-no-motion')||
     matchMedia('(prefers-reduced-motion: reduce)').matches);
}
export function motion(el,frames,duration,delay=0,easing=MOVE.state[1]){
  if(!el?.animate)return;
  running.get(el)?.cancel();
  if(!canMove())return;
  const animation=el.animate(frames,{duration,delay,easing,fill:'backwards'});
  running.set(el,animation);
  return animation;
}
export const settle=(el,ms=120)=>motion(el,{scale:['.90','1']},ms);
export function accepted(button){
  if(!button||button.disabled||button.hidden)return;
  motion(button,[{boxShadow:'inset 0 0 0 2px var(--accent)'},{}],120);
}
export const locate=el=>motion(el,[{backgroundColor:'color-mix(in srgb,var(--accent) 21%,transparent)'},{}],450);
export const check=el=>motion(el,{clipPath:['inset(0 100% 0 0)','inset(0)']},180);
export function saved(el){
  if(!el)return;
  el.textContent='자동 저장됨';
  const tick=document.createElement('span');
  tick.textContent='✓ ';
  tick.className='muTick';
  tick.setAttribute('aria-hidden','true');
  el.prepend(tick);
  check(tick);
}
export function underline(prev,next){
  if(!prev||!next||prev===next)return;
  const from=prev.getBoundingClientRect(),to=next.getBoundingClientRect();
  if(!from.width||!to.width)return;
  const line=next.querySelector('.muRule');
  motion(line,{translate:[(from.left-to.left+(from.width-to.width)/2)+'px','0px']},140);
}
export function resultStar(el){
  if(!el)return;
  const star=document.createElement('span');
  star.className='muTick';
  star.setAttribute('aria-hidden','true');
  star.textContent='✦ ';
  el.prepend(star);
  motion(star,{scale:['.45','1'],rotate:['-15deg','0deg']},240);
}
// 로그인 화면의 흰 얼굴, 헤드폰, 오른쪽 별과 둥근 눈을 작은 크기에 맞춰 단순화한다.
export const face=`<svg class="muFace" viewBox="0 0 64 54" aria-hidden="true">
  <g stroke="#181622" stroke-width="3" stroke-linejoin="round">
  <path d="M7 32C6 -6 58 -6 57 32" fill="none" stroke-width="6"/>
  <path d="M11 31L17 14Q18 11 21 13L28 18Q32 17 36 18L43 13Q46 11 47 14L53 31C58 58 6 58 11 31Z" fill="white"/>
  <rect x="2" y="23" width="11" height="21" rx="5" fill="#181622"/><rect x="50" y="23" width="12" height="21" rx="5" fill="#181622"/></g>
  <path fill="white" d="M56 27Q56 33 61 33Q56 34 56 39Q55 34 51 33Q55 32 56 27"/>
  <g class="muRound" fill="#272133"><circle cx="24" cy="33" r="3.6"/><circle cx="40" cy="33" r="3.6"/>
  <circle fill="white" cx="23" cy="32" r="1.25"/><circle fill="white" cx="39" cy="32" r="1.25"/></g>
  <path class="muSmile" d="M20 34q4-7 8 0m8 0q4-7 8 0" fill="none" stroke="#272133" stroke-width="3" stroke-linecap="round"/>
  <path stroke="#efadb7" stroke-width="3" stroke-linecap="round" d="M19 39h3m20 0h3"/></svg>`;
export function nod(el){
  motion(el,[{transform:'none'},{transform:'translateY(3px) rotate(5deg) scaleY(.94)',offset:.42},{transform:'none'}],340);
}
