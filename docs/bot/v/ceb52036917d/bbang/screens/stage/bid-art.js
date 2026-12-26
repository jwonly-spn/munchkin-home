// 금빛 접시 위에 놓인 선물이에요. 각 그림 안에서만 쓰는 색을 만들어요.
import {confetti} from './fund-art.js';
let serial=0;
export function stage(won){
 const id='mumu-present-'+(++serial)+'-';
 const fill=k=>'url(#'+id+k+')';
 const gradient=(key,colors,vertical=false)=>`<linearGradient id="${id+key}" ${vertical?'x2="0" y2="1"':''}>${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
 return `<svg class="scene" viewBox="0 0 392 364" aria-hidden="true"><defs>
 ${gradient('box',['a32650','ed6981','d84d6a','a32149','841838','af2b51','ed607a','b42751'])}
 ${gradient('lid',['c3365a','ff8c9d','e45974','c83c5f','f7798d','d2466a'])}
 ${gradient('gold',['bf732d','ffe497','fff3bf','ffcf74','d6913a','fff0ab','b66727'])}
 ${gradient('ribbon',['f4b550','fff1b1','ffd87d','f3aa47'])}
 ${gradient('loop',['fff5c0','ffc55c','b35e21','ffdb78'],true)}
 ${gradient('plate',['ffdfa2','c57c44','ffe2a1','fff0bd'],true)}
 <radialGradient id="${id}shade"><stop stop-color="#210c1c"/><stop offset="1" stop-color="#210c1c" stop-opacity="0"/></radialGradient>
 </defs>
 <ellipse cx="196" cy="313" rx="196" ry="50" fill="${fill('shade')}"/>
 <path d="M22 284H370V297A174 42 0 0 1 22 297Z" fill="${fill('gold')}" stroke="#9e5524"/>
 <ellipse cx="196" cy="284" rx="174" ry="42" fill="${fill('plate')}" stroke="#ffe4a6" stroke-width="2"/>
 <ellipse cx="196" cy="280" rx="160" ry="35" fill="none" stroke="#bc7337" opacity=".7"/>
 <ellipse cx="196" cy="278" rx="159" ry="33" fill="${fill('shade')}"/>
 <rect x="77" y="119" width="238" height="155" rx="8" fill="#80173c"/>
 <rect x="77" y="115" width="238" height="153" rx="6" fill="${fill('box')}" stroke="#ffafbe" stroke-opacity=".3"/>
 <path d="M173 124h46v149h-46z" fill="${fill('ribbon')}"/>
 <path d="M77 126h238v22L77 139Z" fill="#500924" opacity=".32"/>
 <rect x="63" y="89" width="266" height="49" rx="8" fill="${fill('lid')}" stroke="#9f2847" stroke-width="2"/>
 <path d="M66 96q1-5 8-5h245q6 0 7 5" fill="none" stroke="#ffacb7" stroke-width="3" opacity=".8"/>
 <rect x="171" y="89" width="50" height="49" rx="3" fill="${fill('ribbon')}"/>
 ${[-1,1].map(d=>`<g transform="translate(196 90) scale(${d} 1)">
 <path d="M0 0C29-54 94-87 82-33 78-11 39-2 0 0Z" fill="#a65721" stroke="#f5b04e" stroke-width="5"/>
 <path d="M0 0C4-43 89-88 83-42 74-60 30-27 12 1Z" fill="${fill('loop')}" stroke="#ffe296" stroke-width="2"/>
 <path d="M0 0C48-10 82-20 83-42 90-6 57 7 4 8Z" fill="${fill('gold')}" stroke="#ffe597" stroke-width="2"/>
 </g>`).join('')}
 <rect x="177" y="68" width="38" height="36" rx="13" fill="${fill('gold')}" stroke="#ffdf8d"/>
 ${won?confetti(392,180,20):''}</svg>`;
}
