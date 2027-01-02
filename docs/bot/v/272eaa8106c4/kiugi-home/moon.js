// 시즌3 홈(2026-12-28 지원 님이 고른 1안 달밤). 자리는 시안(1244×779)의 숫자를 그대로 쓰고, 창 크기에 맞춰 --s 로 함께 줄인다.
import {esc,fmt,tick} from './util.js';
const pouch=(k,coin='')=>{const c=k==='gold'?['#a8691f','#f0b645','#ffe59a','#c98524','#8a4f16','#c4456a']:['#9d3247','#e96357','#ff9180','#bb3b4b','#7f293c','#ffcf79'];
return `<svg viewBox="-46 -48 92 92" aria-hidden="true"><path d="M-13 -16 L-22 -31 Q-20 -37 -9 -33 Q0 -41 8 -34 Q16 -37 22 -30 L12 -15Z" fill="${c[3]}" stroke="#291e32" stroke-width="1.2"/><path d="M-10 -31 L-4 -19 L-4 -32M7 -32 L3 -19 L12 -32" fill="${c[4]}"/><path d="M-11 -20 Q-20 -14 -30 2 C-43 25 -26 37 0 37 C26 37 42 25 30 3 Q24 -9 10 -20Z" fill="${c[0]}" stroke="#0c1627" stroke-width="1.4"/><path d="M-10 -19 Q-18 -12 -28 3 C-35 22 -22 30 -5 31 Q20 32 28 17 Q35 3 10 -19Z" fill="${c[1]}"/><path d="M-13 -13 Q-32 3 -23 15 Q-25 0 -13 -13 M0 -15 Q14 -5 16 4 L9 -16" fill="${c[2]}"/><path d="M-7 -17 L-14 -2 L-2 -16 M11 -13 Q25 7 21 21 Q34 10 11 -13" fill="${c[3]}"/><path d="M-13 -18 Q13 -10 15 -20 M-13 -20 Q-1 -14 14 -17" fill="none" stroke="${c[5]}" stroke-width="3"/><path d="M0 -18 C-30 -42 -32 -10 0 -18 C31 -41 30 -10 0 -18 M0 -18 Q-19 -12 -23 4 M0 -18 Q17 -19 20 4" fill="none" stroke="${k==='gold'?'#d84f6b':'#ffd988'}" stroke-width="2.6"/><circle cy="-18" r="4" fill="#d78a39"/><circle cy="-18" r="2.5" fill="#ffecac"/>
<g transform="translate(0 11)" fill="${k==='gold'?'#fff6d2':'#ffdc88'}">${[0,60,120,180,240,300].map(a=>`<ellipse rx="4.2" ry="7.5" cy="-8" transform="rotate(${a})"/>`).join('')}<circle r="4.4" fill="${k==='gold'?'#d84f6b':'#a53b39'}"/></g><path d="M-29 21 Q0 41 29 21" fill="none" stroke="#ffcf82" stroke-width="1.1"/>${coin}</svg>`;};
const coins='<g>'+[[-26,34],[24,35],[0,38],[-13,39],[13,40]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="9" ry="4.6" fill="#b97a1c"/><ellipse cx="${x}" cy="${y-2}" rx="9" ry="4.6" fill="#ffd76a" stroke="#fff1b8" stroke-width=".8"/>`).join('')+'</g>';
const COL=['#4bd6c0','#f0709a','#ffc24d','#8d7bf0','#5aa9f2','#8fd35c','#ff8d5a'];
const flower='<svg viewBox="-20 -20 40 40" aria-hidden="true">'+[0,45,90,135,180,225,270,315].map(a=>`<path d="M0 -4 Q-5 -11 0 -17 Q5 -11 0 -4" transform="rotate(${a})" fill="#fff7dc" opacity=".92"/>`).join('')+'<circle r="3.6" fill="#ffd884"/></svg>';
// 시안의 열두 자리. 더 많으면 작은 구슬 스물네 개까지 달 안에 둥글게 놓는다(정확한 수는 왼쪽 큰 글씨)
const TWELVE=[[600,112,50],[655,70,58],[722,44,64],[797,36,68],[875,48,64],[944,78,58],[1000,122,50],[690,132,50],[752,112,56],[822,108,58],[890,122,54],[640,176,40]].map(([x,y,s],i)=>[x-165,y+(i>6?128:92),s]);
const MANY=[[10,222],[8,168],[6,114]].flatMap(([n,r])=>Array.from({length:n},(_,i)=>{const a=(200+140*i/(n-1))*Math.PI/180;return [Math.round(662+r*Math.cos(a)-21),Math.round(352+r*Math.sin(a)-21),42];}));
export function orbs(balls){
 const n=Math.max(0,Math.trunc(Number(balls)||0)),spots=n>12?MANY.slice(0,n):TWELVE.slice(0,n);
 return spots.map(([x,y,s],i)=>`<i class="orb" style="--c:${COL[i%7]};--x:${x};--y:${y};--w:${s}">${flower}</i>`).join('');
}
export const rankLine=t=>!Number.isSafeInteger(t.rank)?'':t.rank===1?'모든 방에서 <b>1위</b>':`모든 방에서 <b>${fmt(t.rank)}위</b>${t.up?`, ${fmt(t.up.rank)}위까지 <b>${fmt(t.up.balls)}개</b>`:''}`;
export function moonHome(btn,ic,d){
 const s=d.state,t=s.season3,v=t.vote,named=s.name!=='DJ'&&/^[가-힣a-zA-Z0-9]{1,12}$/.test(s.name||'');
 const count=t.joined?String(t.balls):'',out=!t.over&&!t.entered&&(t.joined===false||!s.running);
 const [head,big,line]=t.joined?['우리 방 드래곤볼',`${fmt(t.balls)}<small>개</small>`,t.over?'31일 저녁에 발표해요.':t.balls>0&&rankLine(t)||'황금 복주머니에서 나와요.']
  :t.over?['시즌 3','참여가 끝났어요','31일 저녁에 발표해요.']
  :out?['시즌 3','드래곤볼 모으기',named?`다른 방에 보일 이름: <b>${esc(s.name)}</b><br>참가한 뒤에는 이름을 바꿀 수 없어요.`:'다른 방에 보일 이름을 정하고 참가해요.']
  :t.entered&&!s.running?['시즌 3 드래곤볼 모으기','참가했어요','방송을 켜면 우리 방 구슬이 보여요.']
  :['시즌 3','드래곤볼 모으기','우리 방 구슬을 확인하고 있어요.'];
 const first=out?btn(ic,'s3join',t.join?.busy?'참가하는 중이에요':'참가하기',{cls:'gold join',attrs:t.join?.busy?'disabled':''}):btn(ic,'copysite','키우기.com 주소 복사',{cls:'gold'});
 const soon=t.next,lan=v?[v.tie?'동점이에요':'폭탄 투표 중',tick(`${Math.ceil(v.left/1000)}초`),v.tie?'!고, !스톱 중에 골라요':tick(`고 ${fmt(v.go)}표, 스톱 ${fmt(v.stop)}표`)]
  :['다음 폭탄',Number.isFinite(soon)?tick(soon>60000?`${fmt(Math.ceil(soon/60000))}분 뒤`:'곧 나와요'):'확인 중',t.saved?`쌓인 드래곤볼 ${fmt(t.saved)}개`:t.bombs?`오늘 ${fmt(t.bombs)}번 했어요`:'오늘은 아직이에요'];
 const chest='<img src="/bot/kiugi-home/s3/najeon.webp" alt="" draggable="false">';
 return `<div class="art" aria-hidden="true"><i class="sky"></i>${orbs(t.joined?t.balls:0)}<img class="chest" src="/bot/kiugi-home/s3/najeon.webp" alt="" draggable="false"></div>
<div class="say${t.joined?count.length>3?' long':'':' word'}"><h2>${head}</h2><div class="num">${big}</div><p>${line}</p><div class="acts">${first}${btn(ic,'site','모든 방 순위 보기',{cls:'line'})}</div></div>
${t.joined&&!t.over?`<button type="button" class="lan" data-a="rules:s3" title="폭탄 고스톱 규칙 보기">${pouch('red')}<span>${lan[0]}</span><strong>${lan[1]}</strong><span>${lan[2]}</span></button>`:''}
<button type="button" class="ways" data-a="go:cmd" title="청취자 명령어 보기">${[[pouch('red'),'!세배','복주머니 받기'],[pouch('red',coins),'!복주머니','세뱃돈 꺼내기'],[pouch('gold'),'!황금구매','100만 원으로 사기'],[chest,'!황금복주머니','드래곤볼 찾기']].map(([i,c,x])=>`<span class="way">${i}<span><code>${c}</code><small>${x}</small></span></span>`).join('')}</button>`;
}
