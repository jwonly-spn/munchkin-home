const face='M190 16 353 74 345 246 301 319 190 399 79 319 35 246 27 74Z';
const half='M190 16 353 74 345 246 301 319 190 399Z';
const cracks='M209 23 176 87 196 101 168 135M303 296 248 271 252 318 203 302 189 381M36 182 81 168 92 192';
let serial=0;
export const shieldKey=()=>'shield'+(++serial);
export const mini=`<svg class="mini" viewBox="0 0 380 414" aria-hidden="true"><path d="${face}" fill="#487eb0" stroke="#a9dfff" stroke-width="14"/><path d="${half}" fill="#244571"/></svg>`;
export function wall(count,id){
 const neg=count<0;
 const [hi,mid,low,lit,dark]=neg?['#ffd6bd','#ff8b7d','#9a414c','#8f5056','#392e46']:['#daf9ff','#84dafe','#315789','#4279ab','#172a56'];
 return `<svg class="shield${neg?' off':''}" viewBox="0 0 380 414" aria-hidden="true">
 <defs>
 <linearGradient id="${id}rim" x2=".75" y2="1">
  <stop stop-color="${hi}"/><stop offset=".25" stop-color="${mid}"/><stop offset=".5" stop-color="${low}"/><stop offset=".76" stop-color="${mid}"/><stop offset="1" stop-color="${hi}"/>
 </linearGradient>
 <radialGradient id="${id}" cx=".28" cy=".2" r=".89"><stop stop-color="${lit}"/><stop offset="1" stop-color="${dark}"/></radialGradient>
 </defs>
 <g stroke="${hi}" stroke-width="3" stroke-linejoin="round">
  <path d="${face}" fill="url(#${id}rim)"/>
  <path transform="translate(16.15 17.68) scale(.915)" d="${face}" fill="${dark}"/>
  <g transform="translate(32.3 35.36) scale(.83)"><path d="${face}" fill="url(#${id})"/><path d="${half}" fill="#071026" opacity=".32" stroke="none"/></g>
 </g>
 ${neg?`<g class="crack" fill="none" stroke-linejoin="miter"><path d="${cracks}" stroke="#101526" stroke-width="10"/><path d="${cracks}" stroke="#ff9886" stroke-width="2.5"/></g>`:''}
 </svg>`;
}
