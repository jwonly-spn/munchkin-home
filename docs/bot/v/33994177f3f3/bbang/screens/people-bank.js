// 청취자 화면의 ‘통장 설정’ 칸(2026-12-24 people.js 에서 그대로 옮겼어요).
import {ico} from '../icons.js';
import {esc,label,toggle} from '../ui/common.js';
import {field,scoresForm} from './people-scores.js';

export function tier(t,btn){
 return `<div class="pTier" data-id="${esc(t.id)}">${field('name','이름',t.name)}${field('emoji','그림',t.emoji)}
  ${field('threshold','시작 잔액',t.threshold,true)}${field('rate','이율 %',t.rate,true).replace('required','step="any" required')}
  <label class="switch"><input type="checkbox" aria-label="등급 사용" ${t.enabled?'checked':''}></label>
  ${btn('removeTier',ico('X'),'plain icon','aria-label="등급 빼기"')}</div>`;
}
export function bankSettings(data,btn){
 const cfg=data.bank,a=data.scores,sw=data.switches||{},tx=data.texts||{};
 return `<div class="pPair pSettings"><form class="pane" id="tiers"><h2>통장 설정</h2>
  ${toggle('useBank','통장 쓰기',cfg.enabled)}${toggle('wipe','당일 만료',cfg.dailyWipe)}${toggle('useVip','등급 표시',cfg.vipEnabled)}${toggle('interest','주간 이자',cfg.interestEnabled)}
  <h3>통장 등급</h3><small>시작 잔액을 넘으면 해당 등급의 주간 이율을 적용해요.</small>
  <div id="gradeRows">${cfg.tiers.map(t=>tier(t,btn)).join('')}</div><div class="between">${btn('addTier',ico('Plus')+'등급 추가')}<button class="primary">저장</button></div></form>
  <div class="pCol"><div class="pane"><h2>청취자가 명령어로 직접 쓰기 ${label('PLUS')}</h2><section id="directUse"></section></div>
  ${scoresForm(a,sw,tx,data)}
  <button class="primary">저장</button><div class="row pWrap">${btn('bonus','통장 더 넣기')}${btn('gifts','선물 적립 확인')}</div></form></div></div>`;
}
export function readTiers(root){
 return [...root.querySelectorAll('.pTier')].map(row=>{
  const [name,emoji,threshold,rate,enabled]=row.querySelectorAll('input');
  return {id:row.dataset.id,name:name.value,emoji:emoji.value,threshold:+threshold.value,rate:+rate.value,enabled:enabled.checked};
 });
}
// 당일 만료를 켜면 등급과 이자를 잠가요
export function wipeSwitch($,bank){
 const wipe=$('#wipe'),vip=$('#useVip'),interest=$('#interest');
 let v=bank.preferredVip??bank.vipEnabled,i=bank.preferredInterest??bank.interestEnabled;
 wipe.onchange=()=>{
  if(wipe.checked&&!vip.disabled){v=vip.checked;i=interest.checked;}
  vip.disabled=interest.disabled=wipe.checked;
  vip.checked=!wipe.checked&&v;interest.checked=!wipe.checked&&i;
  vip.defaultChecked=v;interest.defaultChecked=i;
 };
 if(wipe.checked){vip.disabled=interest.disabled=true;}
 wipe.onchange();
}
// 적던 설정 지키기(2026-12-25): 늦게 온 답으로 이 칸을 다시 그려도 적던 값은 남고, 안 고친 칸만 새 값이 돼요.
const inputs=box=>[...box?.querySelectorAll('input,textarea')||[]],valueOf=i=>i.type==='checkbox'?i.checked:i.value,put=(i,v)=>{if(i.type==='checkbox')i.checked=v;else i.value=v;};
const lines=form=>JSON.stringify(inputs(form).map(valueOf)),nameOf=i=>i.id||i.name;
/** 막 그린 값을 적어 둬요. 이것과 다르면 적던 것이에요. */
export function markForms(root,revision){
 const tiers=root.querySelector('#tiers');
 tiers.was=lines(tiers);tiers.revision=revision;
 for(const i of inputs(root.querySelector('#scores')))i.was=valueOf(i);
}
/** 저장했거나 새로고침을 눌렀어요. 지금까지 적은 것은 지키지 않아도 돼요. */
export function typedUntilNow(box){
 const tiers=box.id==='tiers'?box:box.querySelector('#tiers');
 if(tiers)tiers.was=lines(tiers);
 for(const i of inputs(box))i.was=valueOf(i);
}
/** 다시 그리기 전에 불러요. 돌려받은 forms 는 그린 뒤에, direct 는 ‘직접 쓰기’ 칸이 채워진 뒤에 불러요. */
export function keepTyped(root){
 const typed=s=>inputs(root.querySelector(s)).filter(i=>i.was!==undefined&&i.was!==valueOf(i)).map(i=>[nameOf(i),valueOf(i)]);
 const old=root.querySelector('#tiers'),tiers=old&&old.was!==lines(old)?old:null,scores=typed('#scores'),direct=typed('#directUse');
 const opened=[...root.querySelectorAll('#scores details')].map(d=>d.open),at=root.contains(document.activeElement)?document.activeElement:null,inScores=at?.closest('#scores')&&nameOf(at);
 const again=(box,rows)=>{for(const [name,v] of rows){const i=inputs(box).find(i=>nameOf(i)===name);if(i)put(i,v);}};
 return {
  forms(){
   const now=root.querySelector('#tiers'),box=root.querySelector('#scores');
   // 등급 줄은 더하고 뺄 수 있어 통째로 남겨요. 저장된 값이 그사이 바뀌었으면 옛 판 번호를 그대로 보내 엔진이 막아요.
   if(tiers&&now){if(now.was===tiers.was)tiers.revision=now.revision;now.replaceWith(tiers);if(tiers.contains(at))at.focus();}
   again(box,scores);
   [...box.querySelectorAll('details')].forEach((d,n)=>{if(opened[n])d.open=true;});
   if(inScores)inputs(box).find(i=>nameOf(i)===inScores)?.focus();
  },
  direct(box){
   if(!box.isConnected)return;
   for(const i of inputs(box))i.was=valueOf(i);
   again(box,direct);
  }
 };
}
