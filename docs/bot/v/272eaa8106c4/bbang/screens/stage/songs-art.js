// 신청곡 그림: 재생 단추 · 앨범 그림 · 레코드판. 그림을 바꿀 때는 이 파일만 고치면 돼요.

const svg=(d,fill=false)=>`<svg aria-hidden="true" viewBox="0 0 24 24" ${fill?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'}>${d}</svg>`;
export const icons={
 play:svg('<path d="M7 4.6c0-1 1-1.600 1.900-1.100l12 7.400c.8.5.8 1.700 0 2.200l-12 7.400c-.9.5-1.900-.1-1.900-1.100z"/>',true),
 pause:svg('<rect x="5" y="4" width="5" height="16" rx="1.500"/><rect x="14" y="4" width="5" height="16" rx="1.500"/>',true),
 next:svg('<path d="M4 5.500c0-.9 1-1.400 1.700-.9l9 6.500c.6.400.6 1.400 0 1.800l-9 6.500c-.7.5-1.700 0-1.700-.9z"/><rect x="17" y="4.500" width="3" height="15" rx="1.200"/>',true),
 back:svg('<path d="M20 5.500c0-.9-1-1.400-1.700-.9l-9 6.500c-.6.400-.6 1.400 0 1.800l9 6.500c.7.5 1.700 0 1.700-.9z"/><rect x="4" y="4.500" width="3" height="15" rx="1.200"/>',true),
 sound:svg('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'),
 up:svg('<path d="M12 19V5m-6 6 6-6 6 6"/>'),down:svg('<path d="M12 5v14m-6-6 6 6 6-6"/>'),x:svg('<path d="m6 6 12 12M18 6 6 18"/>'),
 grip:svg('<circle cx="9" cy="6" r="1.500"/><circle cx="15" cy="6" r="1.500"/><circle cx="9" cy="12" r="1.500"/><circle cx="15" cy="12" r="1.500"/><circle cx="9" cy="18" r="1.500"/><circle cx="15" cy="18" r="1.500"/>',true)
};
// 유튜브 그림이 아직 없을 때 쓰는 앨범 그림. 노래마다 늘 같은 그림이 나와요.
const tones=[['#ff8a5c','#d6336c','#ffe3b3'],['#5b7cfa','#2b2a78','#ffe08a'],['#2bb8a3','#0b4f6c','#d9fff2'],['#f472b6','#7c3aed','#ffe4f3'],['#ffb938','#e8590c','#fff3c4'],['#7dd3fc','#1d4ed8','#ffffff'],['#a78bfa','#4c1d95','#fde68a'],['#86d36b','#17694a','#f7ffd6']];
const drawings=[
 c=>`<circle cx="50" cy="56" r="21" fill="${c}"/><path d="M0 70q25-9 50 0t50 0v30H0z" fill="${c}" opacity=".32"/><path d="M0 81q25-9 50 0t50 0v19H0z" fill="${c}" opacity=".38"/>`,
 c=>`<path d="M61 25a27 27 0 1 0 16 41 22 22 0 0 1-16-41z" fill="${c}"/><g fill="${c}"><circle cx="24" cy="27" r="2"/><circle cx="80" cy="33" r="2.500"/><circle cx="85" cy="55" r="1.500"/><circle cx="19" cy="69" r="1.500"/></g>`,
 c=>`<path d="m0 84 29-41 19 25 15-18 37 34v16H0z" fill="${c}" opacity=".85"/><circle cx="73" cy="26" r="9" fill="${c}"/>`,
 c=>`<g fill="${c}">${[0,60,120,180,240,300].map(a=>`<ellipse cx="50" cy="31" rx="10" ry="17" transform="rotate(${a} 50 50)" opacity=".88"/>`).join('')}</g><circle cx="50" cy="50" r="8" fill="#ffd43b"/>`,
 c=>`<g fill="none" stroke="${c}" stroke-width="5">${[10,21,32,43].map((r,i)=>`<circle cx="50" cy="50" r="${r}" opacity="${1-i*.21}"/>`).join('')}</g>`,
 c=>`<path d="M50 78C10 53 23 25 40 28c6 1 10 8 10 8s4-7 10-8c17-3 30 25-10 50z" fill="${c}"/>`
];
const pick=x=>{let n=2166136261;for(const c of String(x.title)+x.artist)n=Math.imul(n^c.codePointAt(0),16777619);n^=n>>>15;n=Math.imul(n,2246822507);return(n^n>>>13)>>>0;};
export const tone=x=>tones[pick(x)%tones.length];
export const picture=x=>/^[\w-]{11}$/.test(x?.coverId||'')?`https://i.ytimg.com/vi/${x.coverId}/mqdefault.jpg`:'';
export function cover(x,cls=''){
 const n=pick(x),[a,b,c]=tone(x),id='sg'+n.toString(36)+cls;
 return `<span class="cover ${cls}"><svg aria-hidden="true" viewBox="0 0 100 100"><defs><linearGradient id="${id}" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="100" height="100" fill="url(#${id})"/>${drawings[(n>>>9)%drawings.length](c)}</svg>${picture(x)?`<img loading="lazy" alt="" referrerpolicy="no-referrer" src="${picture(x)}">`:''}</span>`;
}
export const record=on=>`<span class="record${on?' on':''}"><i></i></span>`;
