// 추첨 유리 통. 번호 공이 튀다가 별 공 하나가 올라와 당첨자를 열어요. draw.js 의 '한 명 바로'가 써요.
import {timed} from './once.js';

const CX=260,CY=202,R=172,BALL=22,MANY=18;
const inks=['yellow','red','blue','green'];
// 멈춰 있을 때 공이 놓이는 자리: 바깥 고리 열셋, 안쪽 고리 다섯.
const spots=Array.from({length:MANY},(_,i)=>{const outer=i<13,a=(outer?i/13:(i-13)/5)*Math.PI*2+(outer?.2:.7),r=outer?R-BALL-9-i%3*4:72;return [CX+Math.cos(a)*r,CY+Math.sin(a)*r];});
const tone=(id,a,b,c)=>`<radialGradient id="dr-${id}" cx=".34" cy=".28" r=".8"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
const defs=`<defs>${tone('yellow','#fff0cd','#f2c46d','#a8741f')}${tone('red','#ffe0d8','#e88f7e','#9a4536')}${tone('blue','#dcf3ff','#69b9e6','#256b96')}${tone('green','#d9fbee','#6cc9ab','#2a7e66')}${tone('gold','#fff3d8','#f3c36c','#94611a')}</defs>`;
const ball=([x,y],i)=>`<g class="b" style="transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)"><circle r="${BALL}" fill="url(#dr-${inks[i%4]})"/><text y="6" text-anchor="middle" font-size="17">${i+1}</text></g>`;
export const star='M0-40C4-14 14-4 40 0 14 4 4 14 0 40-4 14-14 4-40 0-14-4-4-14 0-40Z';
export const machine=count=>`<svg class="drum" viewBox="0 0 520 428" role="img" aria-label="추첨 통에 ${count}명">${defs}
 <rect x="122" y="386" width="276" height="32" rx="9" fill="#4a737b"/><rect x="142" y="382" width="236" height="13" rx="6" fill="#8fd6cd"/>
 <circle cx="${CX}" cy="${CY}" r="${R+5}" fill="#1c4249" stroke="#8fe0cd" stroke-width="5"/><circle cx="${CX}" cy="${CY}" r="${R-5}" fill="none" stroke="#6fb0ab" stroke-width="1.5"/>
 <g class="balls">${spots.slice(0,Math.min(MANY,count)).map(ball).join('')}</g>
 <path d="M96 143a175 175 0 0 1 212-109" fill="none" stroke="#e3fbf5" stroke-width="7" stroke-linecap="round" opacity=".9"/></svg>`;
export const starBall=`<svg class="starBall" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="98" fill="#f3c36c"/><circle r="92" fill="url(#dr-gold)"/><path d="${star}" fill="#8a500c"/></svg>`;
// 한 번 튀기기: 공마다 다른 길을 지나 제자리로 돌아온다.
export function shuffle(root,ms){
 root.querySelectorAll('.b').forEach((el,i)=>{
  const path=[i,i*5+3,i*7+8,i*11+2,i*3+13,i*13+6,i*5+9,i].map((n,k,all)=>{const [x,y]=spots[n%MANY],wild=k&&k<all.length-1?.62+(n*37%38)/100:1;return {transform:`translate(${(CX+(x-CX)*wild).toFixed(1)}px,${(CY+(y-CY)*wild).toFixed(1)}px)`,easing:'cubic-bezier(.4,.1,.6,.9)'};});
  timed(el,path,ms);
 });
}
