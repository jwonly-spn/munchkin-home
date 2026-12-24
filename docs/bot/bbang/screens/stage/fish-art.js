// 한 어항 안에서는 같은 종류가 빛과 무늬를 나눠 써요.
let serial=0;
const colors={'빙어':['#365779','#9ec9ed','#ecf8ff'],'송어':['#8b4441','#ff9989','#ffe2be'],'농어':['#125164','#58babc','#d8ffef'],'황금 잉어':['#744127','#f3a05a','#ffedc8']};
export function aquarium(){
 const id='shoal'+(++serial),kinds=Object.keys(colors);
 const defs=kinds.map((kind,i)=>{
  const [dark,mid,light]=colors[kind],key=id+'k'+i;
  return `<linearGradient id="${key}g" x2=".08" y2="1"><stop stop-color="${dark}"/><stop offset=".24" stop-color="${mid}"/><stop offset=".78" stop-color="${light}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
   <g id="${key}">
   <path d="M39 40Q21 24 3 11L10 40 3 68Q22 57 39 40Z" fill="${mid}"/><path d="M39 40 5 17 20 41 5 63Z" fill="${dark}" opacity=".45"/>
   <path d="M37 33 61 4 94 27Z" fill="${mid}" stroke="${dark}"/>
   <ellipse cx="78" cy="40" rx="50" ry="23" fill="url(#${key}g)" stroke="${light}" stroke-width=".7"/>
   <path d="${Array.from({length:7},(_,j)=>'M'+(43+j*8)+' '+(j<2?26:21)+'l5 15-4 9').join('')}" fill="none" stroke="${dark}" stroke-width="2" opacity=".53"/>
   <path d="M88 43 55 59 66 41Z" fill="${dark}" opacity=".68"/><path d="M50 23Q70 12 101 22" fill="none" stroke="${light}" stroke-width="1.5" opacity=".62"/>
   <circle cx="111" cy="36" r="4.7" fill="#131e2e" stroke="white" stroke-width="1.2"/></g>`;
 }).join('');
 const fish=kind=>`<svg class="fishy" viewBox="0 0 132 74" aria-hidden="true"><use href="#${id}k${Math.max(0,kinds.indexOf(kind))}"/></svg>`;
 return {fish,defs:`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${defs}</defs></svg>`};
}
export const rod=on=>`<svg class="rod${on?'':' off'}" viewBox="0 0 28 28" aria-hidden="true"><path d="M4 25 21 4q4 0 4 6v7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M22 17h6M25 17v3a2.6 2.6 0 0 1-5 .8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="10.5" cy="20.5" r="3" fill="currentColor"/></svg>`;
export const water=`<svg class="water" viewBox="0 0 840 552" preserveAspectRatio="none" aria-hidden="true">
 <g fill="#bbffff" opacity=".065"><path d="M525 0h36L188 552H56ZM606 0h55L481 552H289ZM693 0h20L825 552H683Z"/></g>
 <g fill="none" stroke="#afffff" stroke-linecap="round">
 ${Array.from({length:95},(_,i)=>`<path d="M${i*97%834} ${i*47%51}q${i%13+5} ${i%8-5} ${i%29+4} -2" stroke-width="${1+i%3}" opacity=".${i%5+1}"/>`).join('')}
 ${Array.from({length:55},(_,i)=>`<circle cx="${(i*71+13)%836}" cy="${(i*113+24)%550}" r="${i%6+1}" opacity=".35"/>`).join('')}
 </g>
 ${[0,1].map(i=>`<g transform="translate(${i*840} 552) scale(${i?-1:1} -1)"><path d="M0 0V91Q51 20 127 20L215 0" fill="#041e2c"/><path d="M15 5Q44 36 46 70M38 38 22 53 21 74M43 53 61 65 65 82M76 8 98 39 95 61M92 29 111 35" fill="none" stroke="#73ada2" stroke-linecap="round" stroke-width="5" opacity=".65"/></g>`).join('')}</svg>`;
