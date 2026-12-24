import {look} from './look-name.js';
import {api} from './api.js';

// '먼치킨 봇에서 전부 다시 가져오기'(2026-12-22): 이미 받은 원본이어도 다시 받고 겹치는 설정은 모두 봇 값으로 쓴다.
//  청취자 장부는 서버의 기준값이 두 번 더하지 않게 막는다.
export async function reimportBot(account){
 const call=async(action,data={})=>{
  const result=await api('/api/live-records?account='+account+'&action='+action,data);
  if(result.phase==='saving')throw Error('기록을 저장하고 있어요. 잠시 뒤 다시 해 주세요.');
  return result;
 };
 const {bot}=await call('find');
 if(!bot||bot.status==='missing')throw Error('이 PC에서 먼치킨 봇 기록을 찾지 못했어요.');
 if(bot.status==='different')throw Error('다른 DJ의 기록은 가져올 수 없어요.');
 if(bot.status==='busy')throw Error('먼치킨 봇을 닫은 뒤 다시 해 주세요.');
 const local=bot.status==='unknown'&&bot.localOwner===true;
 if(!local&&bot.status!=='match')throw Error('기록의 주인을 확인할 수 없어요.');
 const p=await call(local?'verifyBot':'preview');
 if(!p?.ticket)throw Error('봇 기록을 읽지 못했어요. 다시 해 주세요.');
 if(p.fallback)throw Error('백업에서 읽은 기록이에요. 옮겨 오기 화면에서 날짜를 확인해 주세요.');
 const result=await call('import',{ticket:p.ticket,again:true,confirmOwner:local,addManagers:false,removeManagers:false});
 if(result?.reopenRequired)return {reopen:true};
 if(!result?.ok||!result.status)throw Error('가져오지 못했어요. 옮겨 오기 화면에서 다시 확인해 주세요.');
 return {pending:result.status.pending||0,lines:broughtLines(result.brought)};
}

// 전부 다시 가져오기 결과 알림(2026-12-22): DJ 가 무엇을 가져왔는지 바로 알게 한 줄에 한 가지씩 쓴다.
//  봇 쪽이 비어서 무무 값을 지킨 칸은 가져온 개수 대신 그대로 뒀다고 알린다.
export function broughtLines(brought){
 if(!brought||typeof brought!=='object')return ['먼치킨 봇에서 다시 가져왔어요.'];
 const n=v=>Number(v||0).toLocaleString('ko-KR'),kept=new Set(brought.kept||[]),got=[];
 if(!kept.has('greetings'))got.push('지정 인사 '+n(brought.greetings)+'명');
 if(!kept.has('fundings'))got.push('펀딩 '+n(brought.fundings)+'개');
 // 받침: '명'은 '을', '개'는 '를'
 const lines=[got.length?'먼치킨 봇에서 '+got.join(' · ')+(got.at(-1).endsWith('개')?'를':'을')+' 가져왔어요.':'먼치킨 봇에서 다시 가져왔어요.'];
 if(kept.has('greetings'))lines.push(`먼치킨 봇에 지정 인사가 없어서 ${look.name} 값을 그대로 뒀어요.`);
 if(kept.has('fundings'))lines.push(`먼치킨 봇에 펀딩이 없어서 ${look.name} 값을 그대로 뒀어요.`);
 return lines;
}

// 한 PC의 현재 BOT 원본만 대상으로 한다. 기존 미리보기 표와 가져오기 경로가
// DJ, 저장 중 여부, 두 원본의 변경, 사본 검증과 중복 지급 방지를 다시 확인한다.
export async function recoverBot(call,valid){
 const cancelled={kind:'cancelled'},manual={kind:'manual'};
 if(!valid())return cancelled;
 try{
  const {bot,live}=await call('find');
  if(!valid())return cancelled;
  if(!bot||['missing','different'].includes(bot.status))return {kind:'none'};
  if(bot.status==='busy')return {kind:'busy'};
  if(bot.fallback||live?.autoPaused)return manual;
  if(bot.duplicate)return {kind:Object.values(bot.totals||{}).some(Boolean)?'duplicate':'none'};
  if(bot.autoHold)return manual;
  const local=bot.status==='unknown'&&bot.localOwner===true;
  if(!local&&bot.status!=='match')return manual;
  const p=await call(local?'verifyBot':'preview');
  if(!valid())return cancelled;
  if(!p?.ticket||p.status!=='match'||p.fallback||p.autoHold||
     (local?p.verifiedBot!==true:!bot.fingerprint||bot.fingerprint!==p.fingerprint))return manual;
  if(p.duplicate||p.sameBot)return {kind:'duplicate'};
  if(!p.roomsOnly&&!Object.values(p.totals||{}).some(n=>Number(n)>0))return {kind:'none'};
  if(Object.values(p.unfinished||{}).some(Boolean))return manual;
  // 부딪히는 설정은 봇 것을 쓴다(2026-12-21 지원 님 "기존 먼치킨 봇 설정값이 무무에도 이어져야해").
  // LIVE는 손대지 않아도 기본 룰렛·복권 게이지가 채워져 있어 무무 것을 남기면 봇 설정이 버려졌다. 가져오기 화면의 추천과 같고 되돌리기로 돌아간다.
  // 권한 추가·회수나 이름만으로 청취자를 합치는 일은 하지 않는다.
  // 무무에서 이미 바꾼 설정이 있으면 겹치는 것은 무무 것을 둔다(2026-12-22).
  const settingsChoices=Object.fromEntries((p.expected?.settingsConflicts||[]).map(k=>[k,p.ownSettings?'live':'bot']));
  const result=await call('import',{ticket:p.ticket,settingsChoices,confirmOwner:local,addManagers:false,removeManagers:false});
  if(!valid())return cancelled;
  if(result?.duplicate)return {kind:'duplicate'};
  if(result?.reopenRequired)return {kind:'reopen'};
  if(!result?.ok||!result.status||result.review)return manual;
  return {kind:'imported',pending:result.status.pending,totals:result.status.totals};
 }catch{return valid()?manual:cancelled;}
}
