// 인생게임 그림: 직급 아이콘 스무 개 · 직급마다 옷이 다른 사람 · 회사 건물의 다섯 층.
// 직급 이름과 단계, 물건 이름과 값은 엔진(app/src/bot/life/contract.mjs · tables.mjs)과 같아요. 같은지는 tests/features/life-people.test.mjs 가 봐요.

export const RANKS=['알바생','인턴','계약직','사원','주임','대리','과장','차장','부장','이사','상무','전무','부사장','사장','부회장','회장','그룹 총수','재벌','세계 100대 부자','세계 최고 부자'];
export const FLOORS=['편의점','사무실','임원실','회장실','펜트하우스']; // 엔진의 일 묶음 다섯(BANDS)과 같은 차례: 직급 네 개가 한 층
export const floorOf=rank=>Math.min(4,Math.floor((Number(rank)||0)/4));
// 다음 직급으로 올라가려면: [지금 직급에서 일한 횟수, 비용]
export const NEEDS=[[20,1e4],[50,22e3],[70,48e3],[100,1e5],[120,23e4],[150,5e5],[340,25e5],[520,75e5],[710,21e6],[890,44e6],[1080,86e6],[1260,16e7],[1450,28e7],[1630,43e7],[1820,66e7],[2000,1e9],[3000,1e10],[4000,1e11],[5000,1e12]];
export const SHOP=[['🚲','자전거',100000],['🚗','중고차',5000000],['👜','명품 가방',30000000],['🏠','강남 아파트',3000000000],['🏎️','슈퍼카',10000000000],['🛥️','요트',100000000000],['✈️','전용기',1000000000000],['🏝️','섬',10000000000000]];

const G='#f0b93a',GD='#c98a1c',GL='#ffe08a',INK='#26304d';
const spark=(x,y,s=3)=>`<path fill="#fff" d="M${x} ${y-s}q.5 ${s-.5} ${s} ${s}-${s-.5} .5-${s} ${s}-.5-${s-.5}-${s}-${s} ${s-.5}-.5 ${s}-${s}z"/>`;
const tiles=['#c9f0d6','#cfe2ff','#dfd6ff','#6f2036','#1c1a3c'];
const things=[
 // 1층
 `<path fill="#2fa866" d="M11 27a13 13 0 0 1 26 0z"/><path fill="#1d7f49" d="M8.5 26.5h31a2.6 2.6 0 0 1 0 5.2h-31a2.6 2.6 0 0 1 0-5.2z"/><circle cx="24" cy="13.5" r="2" fill="#1d7f49"/><circle cx="24" cy="21" r="4" fill="#fff"/><path fill="#2fa866" d="m24 18.3.9 1.8 2 .3-1.45 1.4.35 2L24 22.85l-1.8.95.35-2-1.45-1.4 2-.3z"/>`,
 `<path d="M24 28V18" stroke="#1d7f49" stroke-width="2.6" stroke-linecap="round"/><path fill="#36b36f" d="M24 21c-1-6-5-8-11-7.5C13.5 19 17 22 24 21z"/><path fill="#58cd8a" d="M24 18c.5-6 4.5-8.5 11-8-.5 6-4 9-11 8z"/><path fill="#e18a4e" d="M15.5 29h17l-2.2 9.5a2 2 0 0 1-2 1.5h-8.6a2 2 0 0 1-2-1.5z"/><rect x="13.5" y="26.5" width="21" height="5" rx="2" fill="#f0a267"/>`,
 `<rect x="12.5" y="9" width="20" height="29" rx="3" fill="#fff"/><path d="M16.5 15h12M16.5 19.5h12M16.5 24h8" stroke="#9db4c4" stroke-width="2" stroke-linecap="round"/><path d="M16.5 32.5c2-3.5 3.5 2.5 5.5-.5 1-1.5 2 1 4 .2" stroke="#2f6fe0" stroke-width="1.8" fill="none" stroke-linecap="round"/><path fill="#f59b3a" d="m37 18 3.2 2.6-9.4 11.8-3.3-2.6z"/><path fill="${INK}" d="m27.5 29.8 3.3 2.6-4.3 2z"/>`,
 `<path d="M17 7l6 13M31 7l-6 13" stroke="#2f8f63" stroke-width="3" stroke-linecap="round"/><rect x="21.5" y="17.5" width="5" height="4" rx="1.2" fill="#8fa2b0"/><rect x="13.5" y="20.5" width="21" height="19" rx="3.5" fill="#fff"/><circle cx="20.5" cy="28" r="3.2" fill="#ffc9a3"/><path fill="#2f6fe0" d="M15.5 35.5a5 5 0 0 1 10 0z"/><path d="M28 27h4M28 31h4" stroke="#9db4c4" stroke-width="2" stroke-linecap="round"/>`,
 // 2층
 `<rect x="11.5" y="11" width="25" height="18" rx="3" fill="${INK}"/><rect x="14" y="13.5" width="20" height="13" rx="1.2" fill="#8fc0ff"/><path d="m16.5 23 4-4 3.5 2.5 6.5-6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path fill="#5c6b91" d="M8 31h32l-1.6 4a2.5 2.5 0 0 1-2.3 1.5H12a2.5 2.5 0 0 1-2.3-1.5z"/><rect x="20" y="31" width="8" height="1.8" rx=".9" fill="#aebbdb"/>`,
 `<path fill="#fff" d="M15 16h18l-2 22a2.5 2.5 0 0 1-2.5 2.2h-9A2.5 2.5 0 0 1 17 38z"/><rect x="13.5" y="12" width="21" height="4.8" rx="2" fill="#7a4a2c"/><rect x="17" y="8.8" width="14" height="4" rx="1.8" fill="#94603c"/><path fill="#b97a4c" d="M15.8 22h16.4l-1 10.5H16.8z"/><path fill="#fff" d="M24 30.2c-3.6-2.4-4.4-6 0-4.2 4.4-1.8 3.6 1.8 0 4.2z"/>`,
 `<rect x="11.5" y="11" width="25" height="29" rx="3.5" fill="#2f5fc4"/><rect x="14.5" y="15" width="19" height="22" rx="1.8" fill="#fff"/><rect x="18.5" y="8" width="11" height="6" rx="2.2" fill="#f0b93a"/><path d="m17.5 21.5 1.7 1.7 2.8-3M17.5 30l1.7 1.7 2.8-3" stroke="#23a066" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M25 22h5.5M25 30.5h5.5" stroke="#a9b8d6" stroke-width="2" stroke-linecap="round"/>`,
 `<path fill="#fff" d="M9 12.5 19 8l5 6 5-6 10 4.5V20H9z"/><path fill="#d8e2f5" d="m19 8 5 6-6 6-6-9zM29 8l-5 6 6 6 6-9z"/><path fill="#1f4fb5" d="M20.5 13.5h7l-1.7 5h-3.6z"/><path fill="#3a76ea" d="M22.2 18.5h3.6l4 15.5-5.8 6.5-5.8-6.5z"/><path d="m21 26 6-4M19.8 32l8.7-6M21.5 36.5l7.3-5" stroke="#b9d1ff" stroke-width="1.8"/>`,
 // 3층
 `<circle cx="24" cy="12.5" r="5" fill="#8a5637"/><path fill="#6f4229" d="M21.5 16h5l1.5 9h-8z"/><rect x="14" y="24.5" width="20" height="6" rx="2" fill="#a06a45"/><rect x="15.5" y="30" width="17" height="3" fill="#d43c4d"/><path d="M13 38.5h22" stroke="#d43c4d" stroke-width="3" stroke-linecap="round"/>`,
 `<path d="M18.5 16v-2.5a2.5 2.5 0 0 1 2.5-2.5h6a2.5 2.5 0 0 1 2.5 2.5V16" stroke="#5c3520" stroke-width="2.8" fill="none"/><rect x="8.5" y="16" width="31" height="22" rx="4" fill="#8f5532"/><path fill="#754225" d="M8.5 24.5h31V34a4 4 0 0 1-4 4h-23a4 4 0 0 1-4-4z"/><rect x="20.5" y="21.5" width="7" height="6.5" rx="1.6" fill="${G}"/><circle cx="24" cy="24.8" r="1.2" fill="#754225"/>`,
 `<rect x="18.5" y="6.5" width="11" height="13" rx="2.5" fill="#41346f"/><rect x="18.5" y="16" width="11" height="3.5" fill="${G}"/><path fill="${G}" d="M17.5 19.5h13l1.5 7.5-8 14-8-14z"/><path fill="${GD}" d="M24 19.5h6.5L32 27l-8 14z" opacity=".55"/><path d="M24 40V29" stroke="#41346f" stroke-width="1.6"/><circle cx="24" cy="27.5" r="2" fill="#41346f"/>`,
 `<ellipse cx="24" cy="36" rx="16" ry="5" fill="#46b36c"/><ellipse cx="22" cy="36" rx="3.6" ry="1.3" fill="#1d6a3c"/><path d="M22 36V9.5" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path fill="#ee4a5b" d="M23 9.5c5-2.5 7 2.5 13 .5v9c-6 2-8-3-13-.5z"/><circle cx="32" cy="33.5" r="3" fill="#fff"/>`,
 // 4층
 `<path fill="${G}" d="M16.5 13a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v14h-15z"/><path fill="${GL}" d="M19.5 13.5a3 3 0 0 1 3-3h3a3 3 0 0 1 3 3v9.5h-9z"/><path d="M13.5 21v6.5M34.5 21v6.5" stroke="${GD}" stroke-width="3.2" stroke-linecap="round"/><rect x="13" y="26" width="22" height="5.5" rx="2.5" fill="${G}"/><path d="M24 31v6" stroke="#f7e3b0" stroke-width="2.6"/><path d="M16.5 38.5 24 36l7.5 2.5" stroke="#f7e3b0" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
 `<path fill="${GD}" d="M27 18h9.5a1.5 1.5 0 0 1 1.5 1.5V39H27z"/><path fill="${G}" d="M11 13.5 27 8v31H11z"/><path fill="#6f2036" d="M14.5 16.5h3.2v3.5h-3.2zM20.3 15h3.2v5h-3.2zM14.5 23.5h3.2V27h-3.2zM20.3 23.5h3.2V27h-3.2zM16.5 31h5v8h-5zM30 22.5h4.5v2.6H30zM30 28h4.5v2.6H30zM30 33.5h4.5v2.6H30z"/>`,
 `<circle cx="17" cy="17" r="8" fill="${G}"/><circle cx="17" cy="17" r="3.6" fill="#6f2036"/><path d="m22.5 22.5 14 14" stroke="${G}" stroke-width="4.6" stroke-linecap="round"/><path d="m31 31 4.5-4.5M35.3 35.3l3.5-3.5" stroke="${G}" stroke-width="4" stroke-linecap="round"/><path d="M11.5 15a6 6 0 0 1 4-4" stroke="${GL}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
 `<path d="M15 12.5h-4.5c-1 6 2 10 7 10.5M33 12.5h4.5c1 6-2 10-7 10.5" stroke="${GD}" stroke-width="2.8" fill="none"/><path fill="${G}" d="M14.5 9h19v8.5a9.5 9.5 0 0 1-19 0z"/><path fill="${GL}" d="M17.5 9h4v13.5a8 8 0 0 1-4-5z"/><path fill="${GD}" d="M22 26h4v6h-4z"/><path fill="${G}" d="M18 31.5h12v3H18z"/><rect x="14.5" y="34.5" width="19" height="5" rx="1.5" fill="#f7e3b0"/>`,
 // 5층
 `<rect x="14.5" y="8" width="19" height="19" rx="2" fill="#4b4594"/><path fill="${G}" d="M14.5 21h19v5h-19z"/><rect x="8.5" y="25.5" width="31" height="4.8" rx="2.4" fill="#5d56b0"/><circle cx="29.5" cy="35" r="4.5" fill="#cfe8ff66" stroke="${G}" stroke-width="2"/><path d="M34 36.5c1.5 1 1 3 .5 5" stroke="${G}" stroke-width="1.5" fill="none"/>${spark(12,14,3.2)}`,
 `<path fill="${G}" d="M17.5 11h13l3 9h-19z"/><path fill="${GL}" d="M19 12.8h10l1.2 3.4H17.8z"/><path fill="${G}" d="M10 24.5h13l3 10.5H7z"/><path fill="${GL}" d="M11.5 26.3h10l1.2 3.7H10.3z"/><path fill="${GD}" d="M25.5 24.5h13l3 10.5H25.8l1-1z"/><path fill="${GL}" d="M27 26.3h10l1.2 3.7H27.6z"/>${spark(38,14,4)}${spark(9,17,2.6)}`,
 `<circle cx="24" cy="21" r="12.5" fill="#3a8bea"/><path fill="#6bd393" d="M15 12.5c4-2 8-2 9.5 0 1.5 2.5-2 3-3 5s1.5 4-1 5.5-3-2-5.5-2-3.5-1-3.5-2.5 1.5-4.5 3.5-6zM29 19c3-1.5 6-.5 7.5 1.5 0 5-2.5 8.5-5.5 10.5-2-2-1-4-2.5-5.5s-2.5-5 .5-6.5z"/><path d="M12 9.5a16.5 16.5 0 1 0 25 21.5" stroke="${G}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path fill="${G}" d="M22.7 37h2.6v2.5h-2.6z"/><rect x="16" y="39" width="16" height="3" rx="1.5" fill="${G}"/>`,
 `<path fill="${G}" d="M9 15.5 17 22l7-12.5L31 22l8-6.5-3 18H12z"/><path fill="${GL}" d="M12.5 20.5 17 24l7-11v20H13z" opacity=".55"/><rect x="11.5" y="33.5" width="25" height="5" rx="2" fill="${GD}"/><circle cx="24" cy="9.5" r="2.6" fill="#ff6f86"/><circle cx="9" cy="15" r="2.2" fill="#7fd0ff"/><circle cx="39" cy="15" r="2.2" fill="#7fd0ff"/><circle cx="24" cy="28" r="2.8" fill="#ff6f86"/><circle cx="17" cy="29" r="1.8" fill="#7fd0ff"/><circle cx="31" cy="29" r="1.8" fill="#7fd0ff"/>${spark(37,8,3.2)}`
];
// 직급 아이콘. 층이 오를수록 바탕이 초록 → 파랑 → 보라 → 포도주 → 밤하늘로 바뀌어요.
export const badge=(rank,cls='')=>{
 const r=Math.min(19,Math.max(0,Math.trunc(Number(rank)||0))),f=floorOf(r);
 return `<svg class="badge ${cls}" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="14" fill="${tiles[f]}"/>${f>2?`<rect x="1" y="1" width="46" height="46" rx="13" fill="none" stroke="${G}" stroke-width="${f>3?2:1.4}"/>`:''}${things[r]}</svg>`;
};

// 사람: 머리 모양과 색은 사람마다 다르고(번호로 정해 늘 같아요), 옷은 직급이 정해요.
const hairs=['#3b2a25','#6a4128','#1f2333','#a8622f','#4a3a6b','#c98d3f'],skins=['#ffd9bd','#f7c8a4','#ffe3cd'];
const seed=text=>[...String(text)].reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,7);
const back=[()=>'',
 c=>`<path fill="${c}" d="M9.5 20C8 8 15 4 24 4s16 4 14.5 16v11c-3 2-6 1-7-1H16.5c-1 2-4 3-7 1z"/>`,
 c=>`<circle cx="24" cy="3.5" r="5" fill="${c}"/>`,
 c=>`<path fill="${c}" d="M35 12c7 0 9 8 6 17-1 3-4 2-4-.5z"/>`,()=>''];
const front=[
 c=>`<path fill="${c}" d="M10.8 19C9.5 9.5 15 4.5 24 4.5S38.5 9.5 37.2 19c-1.2-3.2-3-5.2-5.2-6.2-5 2.4-12 2.6-16 .9-2.3 1.2-4 2.8-5.2 5.3z"/>`,
 c=>`<path fill="${c}" d="M10.8 18C10.5 9.5 16 5 24 5s13.5 4.5 13.2 13c-5.2-1-9-3-11-5.5-3 3.2-8.5 5.3-15.4 5.5z"/>`,
 c=>`<path fill="${c}" d="M10.8 18.5C10 10 16 5.5 24 5.5s14 4.5 13.2 13c-2-4.5-7-7-13.2-7s-11.2 2.5-13.2 7z"/>`,
 c=>`<path fill="${c}" d="M10.8 18C9.8 9.5 16 5 24 5s14.5 4.5 13.2 13.5c-2.5-1.5-4-3.5-5-6-5 3-14 2.5-17.5.5-1.2 2.5-2.2 4-3.9 5z"/>`,
 c=>`<g fill="${c}"><circle cx="13" cy="12.5" r="4.6"/><circle cx="19" cy="8.5" r="5"/><circle cx="27" cy="7.8" r="5.2"/><circle cx="34" cy="11.5" r="4.8"/><circle cx="37" cy="17" r="3"/><circle cx="11" cy="17.5" r="3"/></g>`];
const suit=(shirt,tie)=>`<path fill="${shirt}" d="M18.5 31.5h11L24 43z"/><path fill="${tie}" d="M22.7 32.5h2.6l1 2-1.1 6.3L24 42.6l-1.2-1.8-1.1-6.3z"/>`;
const wear=[
 {top:'#fbfcfb',leg:'#4b5a78',more:'<path fill="#2fa866" d="M16.5 38h15v14.5h-15z"/><path d="M18.5 38v-6.5M29.5 38v-6.5" stroke="#2fa866" stroke-width="2.4"/><rect x="20" y="44" width="8" height="5" rx="1.5" fill="#1d7f49"/>'},
 {top:'#fbfcff',leg:'#33415f',more:'<path fill="#3a76ea" d="M22.7 31.5h2.6l1.2 2.2-1.1 11L24 47l-1.4-2.3-1.1-11z"/><path d="M17 45.5h4" stroke="#b9c6df" stroke-width="1.6" stroke-linecap="round"/>'},
 {top:'#3d4a80',leg:'#2d3763',more:suit('#fff','#e0485a')+'<path d="M29.5 41.5h4" stroke="#fff" stroke-width="1.8"/>'},
 {top:'#2c3049',leg:'#20243a',more:suit('#fff6df',G)+`<path d="M29.5 41h4" stroke="${G}" stroke-width="2"/><circle cx="24" cy="46.5" r="1.2" fill="${G}"/>`},
 {top:'#fff8e8',leg:'#3b3566',more:`<path fill="${INK}" d="M18.5 31.5h11L24 44z"/><path fill="${G}" d="m24 34-4-2.2v4.6zM24 34l4-2.2v4.6z"/><path d="M29.5 41h4" stroke="${G}" stroke-width="2"/><circle cx="24" cy="47" r="1.3" fill="${G}"/>`}
];
const hat=rank=>rank<4?'<path fill="#2fa866" d="M10.8 13C11 5.5 16.5 2 24 2s13 3.5 13.2 11z"/><rect x="8.5" y="11.5" width="31" height="4" rx="2" fill="#1d7f49"/><circle cx="24" cy="7.5" r="2.6" fill="#fff"/>'
 :rank===19?`<path fill="${G}" d="m12.5-2.5 6 4.5L24-5.5 29.5 2l6-4.5-2 11.5h-19z"/><circle cx="24" cy="4.5" r="1.8" fill="#ff6f86"/>`
 :rank>15?`<rect x="15" y="-7" width="18" height="14" rx="2" fill="#fff8e8"/><path fill="${G}" d="M15 2.5h18V6H15z"/><rect x="9.5" y="5.5" width="29" height="3.6" rx="1.8" fill="#fff8e8"/>`:'';
export function person(tag,rank){
 const n=seed(tag),hair=hairs[n%hairs.length],skin=skins[(n>>3)%skins.length],style=(n>>6)%front.length,look=wear[floorOf(rank)];
 return `<svg viewBox="0 -8 48 74" aria-hidden="true">${back[style](hair)}<g fill="${look.leg}"><rect x="16.5" y="49" width="6.5" height="13" rx="2"/><rect x="25" y="49" width="6.5" height="13" rx="2"/></g><path fill="${INK}" d="M14.5 64.5c0-2.6 1.5-4 4-4H23v4zM33.5 64.5c0-2.6-1.5-4-4-4H25v4z"/>
  <path d="M14 38c-2.6 2.5-3.6 6-3 10M34 38c2.6 2.5 3.6 6 3 10" stroke="${look.top}" stroke-width="5.5" fill="none" stroke-linecap="round"/><circle cx="11" cy="49.5" r="2.7" fill="${skin}"/><circle cx="37" cy="49.5" r="2.7" fill="${skin}"/>
  <path fill="${look.top}" d="M13.5 40c0-6 4-8.5 10.5-8.5S34.5 34 34.5 40v12.5h-21z"/>${look.more}
  <circle cx="11" cy="20.5" r="2.6" fill="${skin}"/><circle cx="37" cy="20.5" r="2.6" fill="${skin}"/><circle cx="24" cy="19" r="13" fill="${skin}"/>${front[style](hair)}${hat(rank)}
  <ellipse cx="19" cy="21" rx="1.6" ry="2.1" fill="${INK}"/><ellipse cx="29" cy="21" rx="1.6" ry="2.1" fill="${INK}"/><g fill="#ff8f8f" opacity=".55"><ellipse cx="15.5" cy="25" rx="2.4" ry="1.5"/><ellipse cx="32.5" cy="25" rx="2.4" ry="1.5"/></g><path d="M21.5 25.5c1.5 1.7 3.5 1.7 5 0" stroke="${INK}" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;
}

// 방이 어두울 때도 책상과 사람을 구별할 수 있게 해요.
export const room=f=>`<svg class="roomArt" viewBox="0 0 400 84" preserveAspectRatio="none" aria-hidden="true">
 ${[48,158,268].map(x=>`<g transform="translate(${x} 20)" fill="#15192d"><rect x="23" width="44" height="29" rx="3"/><path fill="currentColor" d="M27 4h36v20H27z"/><path d="M42 28h6v10h42v20H0V38h42Z"/><path d="M0 38h90" stroke="#8289a6" stroke-width="2"/></g>`).join('')}
 <path d="M0 79H400" stroke="#101328" stroke-width="10" opacity=".45"/></svg>`;
export const roof='<div class="roof"></div>';
export const sky=`<svg class="sky" viewBox="0 0 760 560" preserveAspectRatio="none" aria-hidden="true">
 ${Array.from({length:16},(_,i)=>{
 const y=260+(i*73)%216;
 return `<g transform="translate(${i*50} ${y})"><rect width="46" height="310" fill="#0f1324"/><path d="${Array.from({length:24},(_,j)=>j%3===(i+j*7)%5?'':`M${6+j%3*14} ${12+Math.floor(j/3)*24}v9`).join('')}" stroke="#99829b" opacity=".5" stroke-width="5"/></g>`;
 }).join('')}</svg>`;
