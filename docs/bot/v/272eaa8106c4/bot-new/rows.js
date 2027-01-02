// 레거시 행은 복제하거나 합치지 않는다. 빈 칸은 편집하는 순간에만 설정에 붙인다.
export const labels=['입장 인사','퇴장 인사','후원 감사','좋아요 감사','반복 안내','지정 인사','신청곡','출석','팔로우 감사','하트 감사','플랜 감사','시각 정해 보내기'];
export const kinds=['join','leave','gift','like','repeat','specified','songReaction','attendReaction','follow','heart','plan'];
export const category={specified:'지정 입장',donor:'후원 수량별',subscriber:'구독자 입장',first:'첫 방문',returning:'재방문',longAbsent:'오랜만에 방문'};
export const pageFor=i=>[0,1,4,11].includes(i)?'entry':i===5?'greetings':'thanks';
export const textOf=r=>r?.text??r?.response??'';
// 짧은 감탄사나 첫 줄에서 끊지 않고 문맥을 함께 보여 준다.
export const summaryText=r=>textOf(r).replace(/\s+/g,' ').trim().slice(0,60);
export const tierOf=r=>['small','medium'].includes(r.giftTier)?r.giftTier:plainRow(r)?'small':'custom';
export function rowsFor(d,i){
 const k=kinds[i],auto=d.autoSettings||{},thanks=d.thankSettings||{};
 const rows=[];
 function add(group,key,list,filter=()=>true){
  (list||[]).forEach((row,index)=>{if(filter(row))rows.push({group,key,row,index});});
 }
 if(i===11)return rows;
 if(i===5){
  add('greetingRules',null,d.greetingRules,r=>['specified','subscriber'].includes(r.category));
  add('joinMsgs',null,d.joinMsgs);add('leaveMsgs',null,d.leaveMsgs);
 }else if(i===6||i===7){
  if(auto[k])rows.push({group:'autoSettings',key:k,row:auto[k]});
 }else if(pageFor(i)==='entry')add('autoSettings',k,auto[k]);
 else{
  const fallback=i===9?'like':k;
  if(Object.hasOwn(thanks,k))add('thankSettings',k,thanks[k]);
  else add('autoSettings',fallback,auto[fallback]);
  if(i===2)add('greetingRules',null,d.greetingRules,r=>r.category==='donor');
 }
 return rows;
}
export function active(d,i){
 // 설정 줄이 없거나 꺼져 있으면 엔진은 성공 답장을 기본 문구로 보낸다.
 if(i===6||i===7){
  const r=d.autoSettings?.[kinds[i]];
  const enabled=i===6?d.songSettings?.enabled===true:d.actSettings?.enabled!==false;
  return enabled&&(!r||r.enabled===false||r.talk!==false||!!r.audioData&&r.volume!==0);
 }
 if(i===11)return d.playroomSettings?.on?.clock===true;
 if(i===1&&d.autoSettings?.leaveOn===false)return false;
 return rowsFor(d,i).some(({row:r})=>r.enabled!==false&&!['first','returning','longAbsent'].includes(r.category));
}
// 좋아요와 하트가 예전 배열 하나를 읽던 경우 개별 편집 직전에만 하트를 분리한다.
export function separateHeart(d){
 if(!rowsFor(d,9).some(x=>x.group==='autoSettings'))return false;
 (d.thankSettings??={}).heart=structuredClone(d.autoSettings.like);
 return true;
}
export function append(d,i,tier){
 const k=kinds[i],row={text:'',enabled:true,volume:15};
 if(i===4)row.delay=600;
 if(i===2)Object.assign(row,{giftTier:tier,...(tier==='small'?{giftSpoons:1,giftMax:100}:tier==='medium'?{giftSpoons:101,giftMax:1000}:{giftSpoons:1001})});
 if(i===5){row.category='specified';row.tag='';(d.greetingRules??=[]).push(row);}
 else if(i===6||i===7)(d.autoSettings??={})[k]=row;
 else{
  const group=pageFor(i)==='entry'?(d.autoSettings??={}):(d.thankSettings??={});
  // 감사 설정이 없는 옛 판은 autoSettings에서 읽는다. 그 원본 배열에 그대로 덧붙인다.
  const old=i===9?'like':k;
  if(i===9)separateHeart(d);
  if(group===d.thankSettings&&!Object.hasOwn(group,k)&&d.autoSettings?.[old]?.length&&i!==9)d.autoSettings[old].push(row);
  else (group[k]??=[]).push(row);
 }
 return rowsFor(d,i).find(x=>x.row===row);
}
export const plainRow=r=>!r.tag&&!r.planLevel&&!r.category&&!r.giftTier&&!r.giftMax&&!r.giftSpoons&&!r.giftSticker&&!r.giftQuantity&&!r.giftCombo;
export const basicRow=r=>plainRow(r)||r.giftTier==='small'&&r.giftSpoons===1&&r.giftMax===100&&!r.tag&&!r.planLevel&&!r.giftSticker&&!r.giftQuantity&&!r.giftCombo;
export function matchesGift(list,n,free=false){
 if(free){
  const enabled=list.filter(({row})=>row.enabled!==false&&basicRow(row));
  const first=enabled.find(({row})=>row.giftTier==='small')||enabled[0];
  return first?[first]:[];
 }
 const matched=list.filter(({row:r})=>r.enabled!==false&&n>=(r.giftSpoons||r.minSpoons||1)&&n<=(r.giftMax??r.maxSpoons??Infinity)&&!r.tag&&!r.planLevel&&!r.giftQuantity&&!r.giftCombo&&!r.giftSticker);
 const selected=matched.find(x=>x.row.giftTier==='custom')||matched.find(x=>x.row.giftTier);
 return matched.filter(x=>!x.row.giftTier||x===selected);
}

// 개별 반응에 구간 설정이 있으면 런타임도 공통 후원 효과음을 생략한다.
export function giftSound(d,matched,amount){
 const rows=matched.map(x=>x.row);
 if(rows.some(r=>r.audioClip))return rows.find(r=>r.audioData);
 return rows.find(r=>r.audioData)||(d.stickerSoundSettings||[])
  .filter(r=>r.enabled!==false&&(['gte','min','above'].includes(r.matchMode)?amount>=+r.spoonAmount:amount===+r.spoonAmount))
  .sort((a,b)=>b.spoonAmount-a.spoonAmount)[0];
}
