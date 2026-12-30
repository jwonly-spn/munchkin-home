// 보상 고르기(캐치마인드 정답자·미니게임·팀전 공통): 없음 / 복권 / 룰렛권 / 포인트 / 기타(DJ가 직접 전달).
// 포인트(2026-10-04): 방송 보상 포인트(통장 스푼과 따로). 경매·효과음 상점·신청곡 앞당기기에 쓴다(포인트 상점은 2026-11-05 뺐다). 수량 1~100,000.
// 마지막 선택은 이 PC에 기억한다. 룰렛 목록은 /api/bot/rewards/options 에서 읽는다.
// kinds: 고를 수 있는 보상. 하트 게이지·팀전은 ['lotto','roulette','points','custom'](없음 없이)이고, 고를 수 없는 값(예전에 저장한 '없음')은 복권 1장으로 연다.
// customLabel: 직접 전달하는 보상의 이름(하트 게이지·팀전은 '직접 정하기').
// 냥(2026-10-07): DJ 키우기의 재화. 받은 냥은 키우기 애정도도 올린다.
//  2026-10-09 사용자 결정 "냥 설정은 전부 우리가 정한 걸로 통일": 냥을 고르면 수를 적는 칸이 없고 정해진 값(nyang — 미니게임·캐치마인드 30, 팀대항전 100)을 보인다.
//  엔진(rewards.mjs normalizeReward)도 저장된 수를 쓰지 않고 정해진 값을 준다.
import {rewardChoices,nyangOpen} from './season-kind.js';
export const REWARD_KINDS=Object.freeze(['none','lotto','roulette','points','nyang','custom']);
export const NYANG_REWARD=30;
const NAMES={none:'없음',lotto:'복권',roulette:'룰렛권',points:'포인트',nyang:'냥 (키우기)'};
const big=kind=>kind==='points';
export const amountMax=kind=>big(kind)?100000:1000;
// 고를 수 있는 보상만 남긴다(모르는 값만 주면 처음 그대로 네 가지).
export function rewardKinds(kinds){const list=REWARD_KINDS.filter(k=>Array.isArray(kinds)&&kinds.includes(k));return list.length?list:[...REWARD_KINDS];}
// 저장된 값 → 고르기 칸 값. 고를 수 없는 보상이면 첫 보상(없음이 없으면 복권)으로, 수량 1장·내용 비움. 냥은 정해진 값(nyang).
export function pickValue(v,kinds=REWARD_KINDS,nyang=NYANG_REWARD){
 if(v?.kind==='nyang'&&!nyangOpen())v={...v,kind:'points',amount:nyang};   // 1월부터는 같은 수의 포인트
 const allowed=rewardChoices(rewardKinds(kinds)),ok=allowed.includes(v?.kind),kind=ok?v.kind:allowed[0];
 return{kind,amount:kind==='nyang'?nyang:ok?Math.max(1,Math.min(amountMax(kind),Math.floor(Number(v?.amount))||1)):1,text:ok?String(v?.text||'').slice(0,60):'',rouletteId:ok&&typeof v?.rouletteId==='string'?v.rouletteId:''};
}
export function rewardPicker({storageKey='jun-reward-default',initial=null,kinds=REWARD_KINDS,customLabel='기타 (직접 입력)',nyang=NYANG_REWARD}={}){
 let allowed=rewardChoices(rewardKinds(kinds));
 const customName=String(customLabel).replace(/\s*\(.*\)\s*$/,'')||'기타',nyangText=`${Number(nyang).toLocaleString('ko-KR')}냥`;
 const el=document.createElement('div');el.className='reward-picker';
 el.innerHTML='<label>보상 <select class="rp-kind"></select></label>'
  +'<label class="rp-amount"><span class="rp-amount-label">수량</span> <input type="number" min="1" max="1000" step="1" value="1"></label>'
  +'<label class="rp-roulette">룰렛 <select><option value="basic">기본 룰렛</option></select></label>'
  +'<label class="rp-text">내용 <input type="text" maxlength="60" placeholder="예: 노래 신청권 1장"></label>'
  +'<span class="rp-note hint"></span>';
 const kind=el.querySelector('.rp-kind'),amount=el.querySelector('.rp-amount input'),roulette=el.querySelector('.rp-roulette select'),text=el.querySelector('.rp-text input'),note=el.querySelector('.rp-note');
 const options=()=>kind.replaceChildren(...allowed.map(k=>{const o=document.createElement('option');o.value=k;o.textContent=k==='custom'?customLabel:NAMES[k];return o;}));
 options();
 let saved=null;try{saved=JSON.parse(localStorage.getItem(storageKey)||'null');}catch{}
 const set=v=>{if(!v)return;const p=pickValue(v,allowed,nyang);kind.value=p.kind;if(p.kind!=='nyang')amount.value=p.amount;text.value=p.text;if(p.rouletteId)roulette.dataset.want=p.rouletteId;paint();};
 const value=()=>{
  const chosen=kind.value;
  return{kind:chosen==='nyang'&&!nyangOpen()?'points':chosen,amount:chosen==='nyang'?nyang:Number(amount.value)||1,rouletteId:roulette.value||'basic',text:text.value.trim()};
 };
 const label=()=>{const v=value();return v.kind==='none'?'없음':v.kind==='lotto'?`복권 ${v.amount}장`:v.kind==='roulette'?`${roulette.selectedOptions[0]?.dataset.ticket||'룰렛권'} ${v.amount}장`:v.kind==='points'?`${v.amount.toLocaleString('ko-KR')}포인트`:v.kind==='nyang'?nyangText:v.text||customName;};
 // 냥은 수를 적는 칸 없이 정해진 값만 보인다(모든 방송 같은 값)
 let noRoulette=false;
 const paint=()=>{const k=kind.value,gone=k==='roulette'&&roulette.selectedOptions[0]?.dataset.gone==='1';el.querySelector('.rp-amount').hidden=!(k==='lotto'||k==='roulette'||big(k));amount.max=String(amountMax(k));el.querySelector('.rp-amount-label').textContent=k==='points'?'포인트':'수량';el.querySelector('.rp-roulette').hidden=k!=='roulette';el.querySelector('.rp-text').hidden=k!=='custom';note.classList.toggle('warn',gone||k==='roulette'&&noRoulette);note.textContent=k==='custom'?`${customName} 보상은 채팅으로 안내만 하고 DJ가 직접 전달해요.`:k==='points'?'포인트는 청취자가 경매·효과음 상점·신청곡 앞당기기에 써요(통장 스푼과 따로예요).':k==='nyang'?`${nyangText} (모든 방송 같은 값) · 냥은 키우기에서 옷을 사는 데 써요(받은 냥만큼 애정도도 올라요).`:k==='roulette'?(noRoulette?'룰렛이 없어 룰렛권을 줄 수 없어요. 다른 보상을 골라 주세요.':gone?'지운(또는 꺼 둔) 룰렛이에요. 이대로 두면 룰렛권을 주지 못해요. 다른 룰렛이나 보상을 골라 주세요.':'룰렛권은 방송 관리(봇)가 실행 중일 때만 지급돼요.'):'';};
 // 열린 창의 고른 값과 아직 저장하지 않은 수량도 보존한다.
 el.addEventListener('reward-season',()=>{
  const current=value();
  allowed=rewardChoices(rewardKinds(kinds));
  if(noRoulette&&current.kind!=='roulette')allowed=allowed.filter(k=>k!=='roulette');
  options();set(current);
 });
 const remember=()=>{try{localStorage.setItem(storageKey,JSON.stringify(value()));}catch{}};
 for(const input of [kind,amount,roulette,text])input.addEventListener('input',()=>{paint();remember();});
 fetch('/api/bot/rewards/options').then(r=>r.ok?r.json():null).then(d=>{
  // 2026-10-09 룰렛 지우기: 고를 수 있는 룰렛은 켜 둔 룰렛만. 지금 고른 룰렛이 지운(또는 꺼 둔) 룰렛이면 그대로 남겨 "다시 골라 주세요"로 보이고(조용히 다른 룰렛으로 바꾸지 않는다),
  //  룰렛이 하나도 없으면 '룰렛권'을 고를 수 없게 뺀다(이미 룰렛권이면 남기고 알린다). rouletteIds 를 모르는 예전 엔진이면 예전처럼 기본 룰렛을 보인다.
  if(!d)return;const ids=Array.isArray(d.rouletteIds)?d.rouletteIds:null,list=d.roulettes?.length?d.roulettes:ids?[]:[{id:'basic',name:'기본 룰렛',ticketName:'룰렛권'}];
  const want=roulette.dataset.want||saved?.rouletteId,keep=kind.value==='roulette'&&want&&!list.some(r=>r.id===want);
  const rows=keep?[{id:want,name:ids&&!ids.includes(want)?'지운 룰렛 · 다시 골라 주세요':'꺼 둔 룰렛 · 다시 골라 주세요',ticketName:'룰렛권',gone:true},...list]:list;
  roulette.replaceChildren(...rows.map(r=>{const o=document.createElement('option');o.value=r.id;o.textContent=r.name;o.dataset.ticket=r.ticketName;if(r.gone)o.dataset.gone='1';return o;}));
  if(want&&rows.some(r=>r.id===want))roulette.value=want;
  noRoulette=!list.length;if(noRoulette&&kind.value!=='roulette')kind.querySelector('option[value="roulette"]')?.remove();
  paint();
 }).catch(()=>{});
 // 처음 값: 넘겨받은 값 → 이 PC에 기억한 값 → 첫 보상(없음이 없으면 복권 1장)
 set(initial||saved||{kind:allowed[0]});paint();
 return{el,value,set,label};
}
