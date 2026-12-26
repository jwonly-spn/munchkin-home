// 펀딩 · 실드 · 하트 게이지 · 후원 경매 · 포인트 경매 · 복권이 함께 쓰는 작은 그림과 도구.
export const spoon='<svg class="fSpoon" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="8" cy="7.6" rx="5.2" ry="6" transform="rotate(-40 8 7.6)" fill="#f0a92b"/><ellipse cx="7.4" cy="6.8" rx="2.4" ry="3.2" transform="rotate(-40 7.4 6.8)" fill="#ffd98a"/><path d="M11.4 12 20.6 21" stroke="#f0a92b" stroke-width="3" stroke-linecap="round"/></svg>';
// 자리가 늘 같은 흩뿌리기(3초마다 다시 그려도 튀지 않게)
export const spread=(n,seed=7)=>{let s=seed;return Array.from({length:n},()=>{s=(s*16807)%2147483647;const x=s/2147483647;s=(s*16807)%2147483647;return [x,s/2147483647];});};
const paper=['#f2b632','#ef6f8e','#5b8def','#46b98c','#a37be0'];
export const confetti=(w,h,n=46)=>`<g class="fParty">${spread(n,31).map(([x,y],i)=>`<rect x="${(x*w).toFixed(1)}" y="${(y*h).toFixed(1)}" width="9" height="5" rx="1.5" fill="${paper[i%5]}" transform="rotate(${(i*47)%180} ${(x*w).toFixed(1)} ${(y*h).toFixed(1)})"/>`).join('')}</g>`;
export const clock=ms=>{const s=Math.max(0,Math.ceil((Number(ms)||0)/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
export const ago=(at,now=Date.now())=>{const m=Math.floor((now-at)/60000);return m<1?'방금':m<60?m+'분 전':m<1440?Math.floor(m/60)+'시간 전':Math.floor(m/1440)+'일 전';};
// 남은 시간은 1초마다 글자만 바꿔요(화면을 다시 그리지 않아서 움직임이 끊기지 않아요). skew: 엔진 시계와 이 화면 시계의 차이
export const countdown=(endAt,skew=0)=>`<b data-clock="${endAt-skew}">${clock(endAt-skew-Date.now())}</b>`;
export function ticking(box,kit){
 const t=setInterval(()=>{if(!kit.alive())return clearInterval(t);for(const b of box.querySelectorAll('[data-clock]'))b.textContent=clock(Number(b.dataset.clock)-Date.now());},1000);
 return()=>clearInterval(t);
}
// kit 의 data-set 칸(저절로 저장하지 않고 화면이 직접 처리하는 스위치·숫자)을 받아요.
export function sets(box,kit,on){
 box.addEventListener('change',e=>{
  const name=e.target.dataset?.set;if(!name)return;
  // 숫자를 지우기만 하고 나가면 0으로 저장하지 않고 보이던 값을 되돌려요.
  if(e.target.type==='number'&&e.target.value===''){e.target.value=e.target.defaultValue;return;}
  const [key,...rest]=name.split(':'),v=e.target.type==='checkbox'?e.target.checked:e.target.type==='number'?Number(e.target.value):e.target.value;
  void Promise.resolve(on[key]?.(v,rest.join(':'))).catch(err=>{if(kit.alive())kit.problem(err.message);});
 });
}
