// 한 화면에 여러 망치를 그려도 각자 자기 그림의 빛을 써요.
let serial=0;
export function hammer(hit){
 const id='mumu-gavel-'+(++serial)+'-';
 const wood=['40190f','7c3920','c47948','e29b62','a55530','76351d','502015','39160e','682e19'];
 const gold=['855025','d7994a','ffdf93','fff5c6','eabb6d','b17437','8d5426','dfa254'];
 const gradient=(key,colors,vertical=false)=>`<linearGradient id="${id+key}" ${vertical?'x2="0" y2="1"':''}>${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
 const fill=k=>'url(#'+id+k+')';
 return `<svg class="hammer${hit?' hit':''}" viewBox="0 0 448 332" aria-hidden="true">
 <defs>${gradient('wood',wood)}${gradient('gold',gold)}
 ${gradient('handle',['492013','a95c33','e8995c','914320','602812','39150b','672e19'],true)}
 ${gradient('top',['41190e','99532e','512012'],true)}
 <radialGradient id="${id}shade"><stop stop-color="#100408"/><stop offset="1" stop-color="#150408" stop-opacity="0"/></radialGradient></defs>
 <ellipse cx="147" cy="293" rx="147" ry="37" fill="${fill('shade')}"/>
 <path d="M20 264h254v17a127 28 0 0 1-254 0Z" fill="${fill('wood')}" stroke="#381609"/>
 <ellipse cx="147" cy="267" rx="127" ry="29" fill="${fill('gold')}"/>
 <ellipse cx="147" cy="263" rx="121" ry="25" fill="${fill('top')}" stroke="#ffda8b" stroke-width="2"/>
 <ellipse cx="147" cy="262" rx="106" ry="19" fill="none" stroke="#ffbb6a" opacity=".34"/>
 <ellipse cx="147" cy="262" rx="96" ry="19" fill="${fill('shade')}" opacity="${hit?1:.48}"/>
 <g class="swing"><g transform="${hit?'translate(0 0)':'rotate(15 396 181)'}">
 <path d="M186 162Q296 169 398 159C431 152 438 207 398 201Q300 193 186 198Z" fill="${fill('handle')}" stroke="#3a170c" stroke-width="2"/>
 <path d="M215 173Q302 177 415 168M207 188Q289 180 404 191" fill="none" stroke="#ffcb87" opacity=".32"/>
 <rect x="202" y="157" width="22" height="46" rx="5" fill="${fill('handle')}"/>
 <rect x="222" y="159" width="6" height="42" rx="2" fill="${fill('gold')}"/>
 <rect x="86" y="108" width="122" height="141" rx="8" fill="${fill('wood')}" stroke="#431b10"/>
 <path d="M101 121q6 21 1 38m8 48q-4 16 2 31m46-122q-9 17-5 40m8 51q-7 23 0 31m22-115q-4 12-1 37m-56 49q-3 16 1 24" fill="none" stroke="#ffd69e" opacity=".19"/>
 <rect x="85" y="156" width="124" height="48" rx="3" fill="${fill('gold')}" stroke="#9a5b2e"/>
 <path d="M87 159H207M87 201H207" stroke="#fff7c9" opacity=".6"/>
 ${[92,229].map(y=>`<rect x="73" y="${y}" width="148" height="32" rx="7" fill="${fill('wood')}" stroke="#4a1e10" stroke-width="2"/>
 <rect x="74" y="${y===92?116:229}" width="146" height="7" rx="2" fill="${fill('gold')}"/>`).join('')}
 <ellipse cx="147" cy="94" rx="72" ry="7" fill="${fill('top')}" stroke="#cb814b"/>
 </g></g>
 ${hit?'<path d="M42 225 18 215M62 207 46 185M244 224l21-13" stroke="#ffd784" stroke-width="5" stroke-linecap="round"/>':''}
 </svg>`;
}
