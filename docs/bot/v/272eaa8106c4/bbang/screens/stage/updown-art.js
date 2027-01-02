// 업다운 그림. 그림을 바꿀 때는 이 파일만 고치면 돼요(색은 updown.css).
import {esc,num} from './kit.js';
import {face} from './quiz-kit.js';

export const pct=(n,max)=>((n-.5)/max*100);
// 범위가 크면 눈금을 백 칸으로 나눠요. 손잡이와 별은 실제 값에 맞춰요.
export const ruler=({max,lo,hi,calls=[],hit})=>{
 const left=(lo-1)/max*100,right=100-hi/max*100,marks=[1,...Array.from({length:4},(_,i)=>Math.round(max*(i+1)/4))];
 const count=Math.min(100,max),ticks=Array.from({length:count+1},(_,i)=>i*100/count);
 return `<div class="ruler" role="img" aria-label="${lo}부터 ${hi}까지 남았어요">
  <div class="track"><i class="line"></i>
   ${ticks.map((p,i)=>`<i class="tick${i%10===0||i===count?' big':''}${p>=left&&p<=100-right?' lit':''}" style="left:${p}%"></i>`).join('')}
   <i class="seg" style="left:${left}%;right:${right}%"></i>
   <i class="handle" style="left:${left}%"></i><i class="handle" style="left:${100-right}%"></i>
   ${hit!=null?`<i class="hit" style="left:${pct(hit,max)}%"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 1 39 24 62 32 39 40 32 63 25 40 2 32 25 24Z" fill="#ffbf49" stroke="#fff2b7" stroke-width="2" stroke-linejoin="round"/><path d="M32 1V32L25 24 2 32H32L25 40 32 63V32L39 40 62 32H32L39 24Z" fill="#fff2a9"/></svg></i>`:''}
   ${calls.map(c=>`<i class="pin" style="left:${pct(c.n,max)}%"></i>`).join('')}</div>
  <div class="marks" aria-hidden="true">${marks.map((n,i)=>`<span style="left:${i?i*25:0}%"${i===4?' class="end"':i?'':' class="first"'}>${num(n)}</span>`).join('')}</div></div>`;
};
export const arrow=up=>`<i class="dir ${up?'up':'down'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 3 13h5v8h8v-8h5Z" fill="currentColor"/></svg>${up?'업':'다운'}</i>`;
export const call=(name,n,up)=>`<div class="call">${face(name)}<span>${esc(name)}</span><b>${num(n)}</b>${arrow(up)}</div>`;
