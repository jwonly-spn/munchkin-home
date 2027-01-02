// 타자 대결 · 가위바위보 · 방 대항전 · 팀 대항전이 같이 쓰는 그림과 선물 고르기.
import {esc,ico,stepper,field} from './kit.js';
import {rewardChoices,nyangOpen} from '../../../season-kind.js';

// ── 손 그림: 0 가위 · 1 바위 · 2 보 (엔진 games.mjs 와 같은 번호) ──
// 굵은 줄을 어두운 색으로 한 번, 살색으로 한 번 겹쳐 그려서 테두리가 있는 만화 손이 돼요.
const LINE='#2a2233';
const layer=(paths,skin,w)=>`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="${LINE}" stroke-width="${w+9}">${paths}</g><g stroke="${skin}" stroke-width="${w}">${paths}</g></g>`;
const l=(x1,y1,x2,y2)=>`<path d="M${x1} ${y1}L${x2} ${y2}"/>`;
const palmOf=skin=>`<rect x="55" y="102" width="92" height="92" rx="34" fill="${skin}" stroke="${LINE}" stroke-width="4.5"/>`;
export const HAND_NAME=['가위','바위','보'];
export function hand(kind,{skin='#ffe0c2',cuff='#4b50bc',cls=''}={}){
 const sleeve=`<path d="M64 184h74l7 46H57z" fill="${cuff}" stroke="${LINE}" stroke-width="4.5" stroke-linejoin="round"/><path d="M60 206h82" stroke="#fff" stroke-opacity=".5" stroke-width="5"/>`;
 // 펴진 손가락 → 손바닥 → 접힌 손가락 → 엄지 차례로 쌓아요.
 const up=[l(84,124,66,38)+l(114,124,132,38),'',l(70,126,52,58)+l(91,120,85,30)+l(113,120,119,32)+l(134,128,152,62)][kind];
 const folded=[l(116,128,116,146)+l(136,132,136,148),l(66,110,66,136)+l(89,104,89,134)+l(112,104,112,134)+l(135,110,135,136),''][kind];
 const thumb=[l(66,158,102,150),l(64,160,112,160),l(66,166,26,128)][kind];
 return `<svg class="hand ${cls}" viewBox="${cls==='tiny'&&kind===1?'24 72 150 162':'0 0 200 232'}" role="img" aria-label="${HAND_NAME[kind]}">${sleeve}${up?layer(up,skin,25):''}${kind===2?layer(thumb,skin,25):''}${palmOf(skin)}${up?`<g fill="none" stroke="${skin}" stroke-width="25" stroke-linecap="butt">${[l(78,95,84,126)+l(120,95,113,126),'',l(61.8,95,70,128)+l(89.3,94,91,128)+l(114.7,94,113,128)+l(141.6,100,134,130)+l(50,151,72,172)][kind]}</g>`:''}${folded?layer(folded,skin,20):''}${kind===2?'':layer(thumb,skin,23)}</svg>`;
}

// ── 선물 고르기: 그림 타일 하나를 누르고, 몇 장인지만 정해요 ──
const wheel='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/></svg>';
const ticket='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4ZM15 6v12"/></svg>';
const GIFT={none:['없음',ico('X')],lotto:['복권',ticket,'장'],roulette:['룰렛권',wheel,'장'],points:['포인트',ico('Coins'),'P'],nyang:['냥',ico('Cat')],custom:['직접 적기',ico('Pencil')]};
// 진행 중인 놀이의 자정 전 설정도 표시할 때만 바꾼다.
export const currentGift=r=>r?.kind==='nyang'&&!nyangOpen()?{...r,kind:'points',amount:r.amount||30}:r;
export const giftText=value=>{const r=currentGift(value);return !r||r.kind==='none'?'':r.kind==='custom'?String(r.text||'직접 주는 선물'):r.kind==='nyang'?(r.amount>1?r.amount+'냥':'냥'):GIFT[r.kind][0]+' '+(Number(r.amount)||1)+GIFT[r.kind][2];};
export const GIFT_KIND=GIFT;
// 새로 고른 선물. 직접 적기는 빈 글이면 저장되지 않아서 처음 글을 채워 둬요.
export const OWN='노래 한 곡';
export const newGift=kind=>kind==='custom'?{kind,amount:0,text:OWN}:{kind,amount:1,text:''};
export function gift(path,r,{kinds=Object.keys(GIFT),wheels=[],max=1000}={}){
 r=currentGift(r);const now=r?.kind||'none';
 return `<div class="gift"><div class="giftKinds" role="group" aria-label="선물">${rewardChoices(kinds).map(k=>`<button type="button" data-do="gift:${esc(path)}|${k}" aria-pressed="${k===now}">${GIFT[k][1]}<span>${GIFT[k][0]}</span></button>`).join('')}</div>${
  ['lotto','points','roulette'].includes(now)?stepper('','몇 '+(now==='points'?'포인트':'장'),r.amount||1,{min:1,max:now==='points'?1000000:max,step:now==='points'?10:1,run:path+'.amount'}):''}${
  now==='roulette'&&wheels.length?`<label class="stgField"><b>어느 룰렛</b><select data-set="${esc(path)}.rouletteId">${[{id:'basic',name:'기본 룰렛'},...wheels.filter(w=>w.id!=='basic')].map(w=>`<option value="${esc(w.id)}"${w.id===(r.rouletteId||'basic')?' selected':''}>${esc(w.name)}</option>`).join('')}</select></label>`:''}${
  now==='custom'?field('','무엇을 줄까요',r.text||'',{run:path+'.text',max:60,placeholder:'노래 한 곡 불러 주기'}):''}</div>`;
}
// 'a.0.b' 길을 따라 읽어요.
export const at=(o,path)=>path.split('.').reduce((v,k)=>v?.[k],o);
// data-set 칸이 바뀌면 set(길, 값)을 불러요. 숫자 칸은 숫자로 줘요.
export function onSet(box,set){
 box.addEventListener('change',e=>{
  const t=e.target,path=t.dataset?.set;if(!path)return;
  set(path,t.type==='checkbox'?t.checked:t.type==='number'?Number(t.value):t.value.trim(),t);
 });
}
