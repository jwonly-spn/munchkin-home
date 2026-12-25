import {look} from '../look-name.js';
const minute=60000,MB=1024*1024;
export const defaults={vitals:true,preflight:true,trim:true,check:true,alerts:true,space:30,lite:false,advice:true,report:true,load:true};
export function preferences(value){
  const prefs={...defaults};
  for(const key of Object.keys(prefs)){
    if(key==='space'?[0,15,30,60].includes(value?.space):typeof value?.[key]==='boolean')prefs[key]=value[key];
  }
  return prefs;
}

// 방송 번호가 있어도 계정이 바뀌면 이전 예약은 절대 쓰지 않는다.
export function identity({broadcast:b,bridge}){
  const account=bridge?.account?.id;
  if(b.state==='idle')return account||null;
  if(account&&b.accountId&&account!==b.accountId)return null;
  return b.accountId||account||null;
}
export function sameShow(show,state){
  return !!show&&identity(state)===show.owner&&state.broadcast.liveId===show.liveId;
}
export function newShow(owner,liveId){
  return {owner,liveId,timer:null,drops:0,silent:0,recoveries:0,peak:null,down:false,quiet:false,lastHint:''};
}

// 예약을 바꾸면 지난 알림은 건너뛰고 지금부터 남은 알림만 보낸다.
export function schedule(at,now){
  if(!Number.isFinite(at)||at<=now)return null;
  return {at,previous:at-now+1,due:false};
}
export function advance(timer,now){
  if(!timer||timer.due)return null;
  const left=timer.at-now;
  if(left<=0){timer.due=true;return 'stop';}
  const signal=[1,5,10].find(n=>left<=n*minute&&timer.previous>n*minute);
  timer.previous=Math.min(timer.previous,left);
  return signal||null;
}
export function nextClock(value,now){
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))return null;
  const date=new Date(now),[h,m]=value.split(':').map(Number);
  date.setHours(h,m,0,0);
  if(date.getTime()<=now)date.setDate(date.getDate()+1);
  return date.getTime();
}

export function endNotes(game,poll,pending){
  const notes=[];
  if(game===undefined)notes.push('진행 중인 놀이를 확인하지 못했어요.');
  else if(game)notes.push((game.title||'놀이')+' 진행 중이에요.');
  if(poll===undefined)notes.push('스푼 투표를 확인하지 못했어요.');
  else if(poll)notes.push('아직 스푼 투표가 열려 있어요.');
  if(pending>0)notes.push('후원 리액션 '+pending+'건이 남아 있어요.');
  return notes.join('\n');
}

export function estimate(free,h={},sound=true,image=false){
  if(!Number.isFinite(free)||free<0)return null;
  const room=Math.max(0,free-(h.reserveBytes??512*MB));
  // 기존 녹방 설정의 시간당 예상 용량. 128kbps 소리와 배경, 소리가 없을 때는 글 기록까지 고려한다.
  const rate=(sound?58:1)+(image?5:0);
  const bySpace=room*60/(rate*MB);
  const byAudio=sound?Math.max(0,(h.audioLimit??2048*MB)-(h.audioBytes||0))*60/(58*MB):Infinity;
  const minutes=Math.floor(Math.min(bySpace,byAudio));
  return {minutes,byFile:byAudio<bySpace,mb:Math.floor(free/MB)};
}
export function budgetText(result){
  if(!result)return '저장 공간을 아직 확인하지 못했어요.';
  const {minutes:m,mb,byFile}=result;
  const time=m<1?'1분 미만':(m>=60?Math.floor(m/60)+'시간 ':'')+(m%60?m%60+'분':'');
  return (mb>=1024?(mb/1024).toFixed(1)+'GB':mb+'MB')+(byFile&&m>=1?' 남음 · 한 방송에 최대 '+time.trim()+' 녹방':' 남음 · 녹방 약 '+time.trim());
}

export function advice(ctx,metrics){
  const {state:s}=ctx,b=s.broadcast,h=s.streamHealth||{};
  if(ctx.statusFailed)return `${look.name}의 응답이 늦어요. 상태가 갱신될 때까지 잠시 기다려 주세요.`;
  if(b.inputLost||s.inputMixer?.micMissing)return '입력 기기 연결이 불안정할 수 있어요. 마이크 선과 선택한 기기를 확인해 주세요.';
  if(!ctx.connected||b.reconnecting||h.events===false)
    return '스푼 연결이 불안정할 수 있어요. 인터넷 연결과 스푼 로그인 상태를 확인해 주세요.';
  if(h.output==='quiet'&&!h.muted)return '소리가 15초 넘게 작아요. 마이크와 PC 소리의 볼륨을 확인해 주세요.';
  if(metrics?.cpu>=90||Number.isFinite(metrics?.freeMb)&&metrics.freeMb<600)
    return 'PC가 바빠서 소리가 늦어질 수 있어요. 안 쓰는 창을 닫고 초경량 화면을 켜 보세요.';
  if(b.state==='failed')return b.resumable?'송출이 멈췄어요. 연결을 확인하고 같은 방송 이어하기를 눌러 주세요.':'연결 상태를 확인하고 방송을 정리해 주세요.';
  if(h.output==='repairing'||h.output==='slow')return '소리 전송이 늦어지고 있어요. 자동 복구를 기다린 뒤 소리와 인터넷을 확인해 주세요.';
  return '';
}

// 누적 횟수와 현재 상태만 보관한다. 연속된 같은 장애는 한 번만 센다.
export function observe(show,ctx,metrics){
  if(ctx.statusFailed)return;
  const {broadcast:b,streamHealth:h={}}=ctx.state;
  if(!['streaming','failed'].includes(b.state))return;
  const down=!!(b.state==='failed'||b.inputLost||b.reconnecting||h.output==='repairing');
  if(down&&!show.down)show.drops++;
  if(show.down&&!down&&['flowing','external'].includes(h.output))show.recoveries++;
  const quiet=h.output==='quiet'&&!h.muted;
  if(quiet&&!show.quiet)show.silent++;
  show.down=down||show.down&&!['flowing','external'].includes(h.output);
  show.quiet=quiet;
  if(Number.isFinite(metrics?.memory?.app)&&Number.isFinite(h.engineMb))
    show.peak=Math.max(show.peak||0,metrics.memory.app+h.engineMb);
  const hint=advice(ctx,metrics);
  if(hint)show.lastHint=hint;
}
export function reportText(show){
  return '끊김 '+show.drops+'회 · 무음 '+show.silent+'회 · 복구 '+show.recoveries+'회 · 최고 메모리 '+
    (show.peak==null?'확인 불가':show.peak.toLocaleString('ko-KR')+'MB');
}
export function resourceRows(state,metrics){
  const m=metrics?.memory,h=state.streamHealth||{};
  const value=n=>Number.isFinite(n)?n.toLocaleString('ko-KR')+'MB':'측정 전';
  return [
    ['방송 창',value(m?.screen),'채팅 사진과 움직임은 초경량 화면에서 줄여요.'],
    ['청취자 화면',m&&!m.viewer?'별도 사용량 없음':value(m?.viewer),'PC 사양에서 저사양을 고르면 시청 화면이 꺼져요.'],
    ['화면 처리',value(m?.graphics),'쓰지 않는 미리보기 창을 닫아 보세요.'],
    ['방송 엔진',value(h.engineMb),'봇과 송출을 함께 처리해요. 안 쓰는 놀이를 마쳐 주세요.'],
    ['녹방 저장',h.savingSound?'시간당 약 '+(h.savingImage?63:58)+'MB 예상':h.savingImage?'시간당 약 6MB 예상':'소리·배경 저장 안 함','준비 화면에서 남길 항목을 골라요.']
  ];
}
