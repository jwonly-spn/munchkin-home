// 룰렛의 세로 슬롯. 본 화면과 작은 창이 같이 써요. 결과는 엔진이 이미 정한 것이고, 여기서는 그 칸에 멈추는 그림만 그려요.
import {timed} from './once.js';
export const SPIN_MS=3030;
const EDGE=26; // 멈추기까지 지나가는 줄 수
// 빠르게 돌다가 줄이고, 한 줄을 남기고 한 박자 쉰 뒤 결과 줄에 내려앉는다(시안 01: 0.20 가속 · 1.30 감속 · 2.38~2.72 쉼 · 3.03 확정).
const BEAT=[[0,0,'ease-in'],[.066,1,'linear'],[.43,17.2,'cubic-bezier(.12,.62,.3,1)'],[.785,EDGE-1,'linear'],[.898,EDGE-1,'cubic-bezier(.3,1.5,.5,1)'],[1,EDGE,'linear']];
const star='<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 0c.8 6 3.5 9.2 10 10-6.5.8-9.2 4-10 10-.8-6-3.5-9.2-10-10 6.5-.8 9.2-4 10-10Z"/></svg>';
export const slotStar=star;
// 가운데가 center 번째인 세 줄(위 · 가운데 · 아래)
export const around=(n,center)=>n?[(center-1+n)%n,center,(center+1)%n]:[];
// 돌 때 지나가는 줄 차례. 맨 위 세 줄이 멈춘 모습이고, 맨 아래 세 줄이 처음 모습이다.
export const reelOrder=(n,center)=>Array.from({length:EDGE+3},(_,i)=>(((center-1+i)%n)+n)%n);
export function runReel(reel,ms=SPIN_MS){
 const row=reel.firstElementChild?.offsetHeight;
 if(!row)return;
 return timed(reel,BEAT.map(([offset,at,easing])=>({offset,easing,transform:`translateY(${-(EDGE-at)*row}px)`})),ms);
}
