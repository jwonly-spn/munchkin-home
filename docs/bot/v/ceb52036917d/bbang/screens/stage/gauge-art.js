import {spread} from './fund-art.js';
let serial=0;
export const jarKey=()=>'hearts'+(++serial);
const path='M240 98C207 -13 43 -1 43 120C43 214 218 293 240 370C262 293 437 214 437 120C437 -1 273 -13 240 98Z';
const dots=spread(44,19);
export function jar(share,marks,id,percent){
 const u=Math.min(1,Math.max(0,share)),y=370-u*354,h=Math.min(10,(1-u)*90,u*90);
 const wave=d=>`M30 ${y+d}q52 ${h*2} 105 0t105 0 105 0 105 0V380H30Z`;
 return `<svg class="heart" viewBox="-54 0 588 388" aria-hidden="true"><defs>
  <clipPath id="${id}"><path d="${path}"/></clipPath>
  <radialGradient id="${id}glass" cx=".4" cy=".32" r=".65"><stop stop-color="#8e3652"/><stop offset=".75" stop-color="#551a36"/><stop offset="1" stop-color="#330e20"/></radialGradient>
  <radialGradient id="${id}liquid" cx=".4" cy=".2" r=".81"><stop stop-color="#ff7088"/><stop offset=".55" stop-color="#df345d"/><stop offset=".93" stop-color="#a20e3d"/><stop offset="1" stop-color="#f0657e"/></radialGradient>
  <linearGradient id="${id}rim" x2=".4" y2="1"><stop stop-color="#fff6ef"/><stop offset=".45" stop-color="#ff9fb9"/><stop offset="1" stop-color="#f17e99"/></linearGradient>
 </defs>
 <path d="${path}" fill="url(#${id}glass)"/>
 <g clip-path="url(#${id})">
  ${u>0?`<path d="${wave(-h*.55)}" fill="#ffbabd"/><path d="${wave(h*.55)}" fill="url(#${id}liquid)"/>
  ${dots.map(([a,b],i)=>[50+a*380,28+b*330,i]).filter(([x,v])=>v>y+16&&(Math.abs(x-240)>90||Math.abs(v-171)>42)).map(([x,v,i])=>`<circle cx="${Math.round(x)}" cy="${Math.round(v)}" r="${2+i%4}" fill="#ffb8c7" opacity=".64"/>`).join('')}`:''}
 </g>
 <path d="${path}" stroke="url(#${id}rim)" stroke-width="6" fill="none"/>
 <path d="M61 112Q67 49 133 36" stroke="#fff2f3" opacity=".86" stroke-width="8" stroke-linecap="round" fill="none"/>
 ${percent!=null?`<text x="240" y="191" text-anchor="middle" fill="white" font-size="60" font-weight="850" stroke="#801b4266" stroke-width="5" paint-order="stroke">${Number(percent)}%</text>`:''}
 ${marks.map(p=>`<g class="mark${u*100>=p?' hit':''}" transform="translate(453 ${370-p*3.45})"><path d="M0 0h15" stroke="currentColor" stroke-width="3"/><text x="23" y="7" fill="currentColor">${Number(p)}%</text></g>`).join('')}</svg>`;
}
