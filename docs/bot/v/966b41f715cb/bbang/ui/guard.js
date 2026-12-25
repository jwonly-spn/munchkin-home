import {look,named} from '../look-name.js';
import {api,request,readState} from '../api.js';
import {stopReplay} from '../screens/replay.js';
import {$,ask,dialog,esc,notify,toggle} from './common.js';
import {confirmRelive} from '../screens/auto-relive.js';
import {preferences,identity,sameShow,newShow,schedule,advance,nextClock,endNotes,estimate,budgetText,
  advice,observe,reportText,resourceRows} from './guard-core.js';

// 설정만 계정별로 남긴다. 예약은 이 창, 이 방송에만 적용한다.
let owner,show,last,settings=preferences(),panel,pending,latest,warning='';
const storageKey=()=> 'jun.bbang.guard.'+owner;
const reliveAt=at=>new Date(at).toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'});
const timeLabel=at=>new Date(at).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false});
const put=(el,text)=>{if(el&&el.textContent!==text)el.textContent=text;};
export const enabledGuard=name=>settings[name]!==false;
export const guardLite=()=>!!settings.lite;
const metrics=()=>Date.now()-latest?.guardMeasuredAt<6000?latest.guardMetrics:null;

function applyLite(){
  const root=document.documentElement;
  if((root.dataset.guardLite==='true')===guardLite())return;
  root.dataset.guardLite=String(guardLite());
  window.dispatchEvent(new Event('mumu-pc-mode'));
}

function spaceInfo(){
  const s=latest.state,h=s.streamHealth||{},live=s.broadcast.state!=='idle';
  const enabled=live?!!s.recording:!!$('#keepMaster')?.checked;
  const sound=live?h.savingSound:$('#keep_sound')?.checked;
  const image=live?h.savingImage:$('#keep_image')?.checked;
  const result=estimate(metrics()?.diskBytes,h,enabled?sound!==false:true,enabled&&image);
  const warn=!!(enabled&&settings.space&&result&&result.minutes<=settings.space);
  return {text:budgetText(result)+(enabled?'':' (소리 기준)'),warn,byFile:result?.byFile};
}

export function guardWarning(){
  if(!latest)return '';
  const info=spaceInfo();
  return info.warn?info.text+' · '+(info.byFile?'한 번에 남길 수 있는 녹방 크기에 가까워요.':'저장 공간을 더 확보해 주세요.'):'';
}

async function checkEnd(ctx,game){
  if(!settings.check)return '';
  if(!ctx.connected||ctx.statusFailed)return endNotes(game,undefined,pending?.(ctx));
  // 이 조회를 기다리느라 종료를 오래 붙잡지 않는다.
  const signal=AbortSignal.timeout(1800);
  const [games,play]=await Promise.all([
    ctx.bot.settings?request('/api/bot/f/games/state',{signal}).catch(()=>null):null,
    request('/api/spoon-play',{signal}).catch(()=>null)
  ]);
  return endNotes(games?games.active||games.busy||null:ctx.bot.settings?game:null,play?.poll,pending?.(ctx));
}

// 자동 리방을 켠 방송이면 'again'(10분 뒤 다시 켜기) · 'off'(이제 그만하기), 아니면 true. 끝내지 않으면 false.
export async function guardConfirmStop(ctx,game){
  const active=show;
  const notes=await checkEnd(ctx.current(),game);
  if(!ctx.active()||active!==show||show?.timer?.due)return false;
  const text=[notes,show?.timer?'예약도 함께 취소돼요.':'',ctx.current().state?.autoRelive?.armed?'자동 리방이 켜져 있어요.':'방송을 마치고 준비 화면으로 돌아가요.'].filter(Boolean).join('\n');
  const yes=ctx.current().state?.autoRelive?.armed?await confirmRelive('방송을 종료할까요?',text):await ask('방송을 종료할까요?',text,'방송 종료','취소',true);
  return active===show&&!show?.timer?.due&&yes;
}

async function remind(ctx,entry,n){
  let message='예약 종료까지 '+n+'분 남았어요.';
  let notes='';
  if(n===1&&settings.check){
    notes=await checkEnd(ctx);
    if(notes)message+=' '+notes.replaceAll('\n',' ');
  }
  if(show?.timer===entry&&!entry.due&&(settings.alerts||notes&&settings.check))notify(message);
}

async function finish(ctx,track,entry){
  try{
    const state=await readState(ctx.state);
    if(show!==track||track.timer!==entry)return;
    if(!sameShow(track,state)||!sameShow(track,ctx.state)||!['streaming','failed'].includes(state.broadcast.state)||state.startInProgress){
      if(!['idle','stopping'].includes(state.broadcast.state))notify('방송을 확인하지 못해 예약 종료를 취소했어요.');
      return;
    }
    const result=await api('/api/stop?liveId='+track.liveId+((state.autoRelive??ctx.state?.autoRelive)?.again?'&relive=off':''),{});
    if(show!==track)return;
    if(result.ok===false||!['idle','stopping'].includes(result.broadcast?.state))throw Error();
    const save=result.alerts?.active?.find(row=>row.kind==='stop-save');
    if(save)notify(save.title);
    else if(!result.recordingError)ctx.farewell=track.owner;
    void stopReplay(true).catch(error=>notify(error.message));
  }catch{
    if(show===track)notify('예약 종료를 확인하지 못했어요. 방송 중이면 직접 종료해 주세요.');
  }finally{
    if(track.timer===entry)track.timer=null;
    if(show===track)void ctx.refresh().catch(()=>{});
  }
}

function updateClock(ctx){
  const entry=show?.timer;
  if(!entry||ctx.statusFailed||!sameShow(show,ctx.state)||ctx.state.broadcast.state==='stopping')return;
  const step=advance(entry,Date.now());
  if(step==='stop')void finish(ctx,show,entry);
  else if(step&&(settings.alerts||step===1&&settings.check))void remind(ctx,entry,step);
}

function shortcuts(ctx){
  const header=$('#onAir .liveInfo');
  if(header){
    let button=$('#guardClock',header);
    if(!button){
      button=document.createElement('button');button.className='soft';button.id='guardClock';
      button.title='종료 예약과 방송 건강';button.setAttribute('aria-haspopup','dialog');
      button.onclick=()=>openGuard(ctx,20);
      header.append(button);
    }
    put(button,show?.timer?timeLabel(show.timer.at)+' 종료':settings.lite?'초경량 · 종료 예약':'종료 예약');
    button.disabled=!owner;
    const trouble=$('#trouble');
    if(trouble){
      let hint=$('#guardHint',trouble);
      if(!hint){
        hint=document.createElement('button');hint.className='plain';hint.id='guardHint';
        hint.textContent='원인 보기';hint.onclick=()=>openGuard(ctx,33);trouble.append(hint);
      }
      const text=settings.advice&&advice(ctx,metrics());
      hint.hidden=!text||!owner;hint.title=text||'';
    }
  }
  const estimateLine=$('#estimate');
  if(estimateLine){
    if(!$('#guardSpace')){
      const button=document.createElement('button');
      button.className='plain';button.id='guardSpace';button.onclick=()=>openGuard(ctx,31);
      estimateLine.parentElement.after(button);
    }
    const info=spaceInfo();
    put($('#guardSpace'),info.text+' ›');
    $('#guardSpace').classList.toggle('guardWarn',info.warn);
  }
  const prep=$('#prepare .prep12');
  if(prep&&last&&settings.report&&!$('#guardReport')){
    const button=document.createElement('button');button.id='guardReport';button.className='soft';
    button.textContent='지난 방송 건강';button.onclick=()=>openGuard(ctx,34);
    prep.append(button);
  }else if(!last||!settings.report)$('#guardReport')?.remove();
}

// 셸이 새 상태를 받을 때마다 실행한다. 메뉴를 옮겨도 중단되지 않고 별도 시계도 남기지 않는다.
export function syncGuard(ctx,reactions){
  latest=ctx;
  pending=reactions;
  const s=ctx.state,b=s.broadcast,id=identity(s);
  if(id!==owner){
    panel?.box.close();owner=id;show=last=null;warning='';settings=preferences();
    if(owner)try{settings=preferences(JSON.parse(localStorage.getItem(storageKey())));}catch{}
    applyLite();
  }
  if(owner&&!ctx.statusFailed){
    if(b.state==='idle'&&show){
      last=settings.report?show:null;
      show=null;warning='';
      if(last){
        last.timer=null;
        if(!s.recordingError&&!s.alerts?.active?.length)notify(reportText(last));
      }
    }else if(Number.isSafeInteger(b.liveId)&&b.liveId>0&&['streaming','failed'].includes(b.state)){
      if(!sameShow(show,s)){
        show=newShow(owner,b.liveId);
        warning='';
      }
      if(settings.report)observe(show,ctx,metrics());
    }
  }
  updateClock(ctx);
  shortcuts(ctx);
  if(owner&&show&&s.recording&&Number.isFinite(metrics()?.diskBytes)){
    const info=spaceInfo();
    const level=info.warn?(info.byFile?'file':'disk'):'';
    if(level&&warning!==level)notify(guardWarning());
    warning=level;
  }
  panel?.paint();
}

async function reserve(ctx,at,button){
  const current=show;
  if(!current||!sameShow(current,ctx.state)||ctx.state.broadcast.state!=='streaming')return notify('방송을 시작한 뒤 예약해 주세요.');
  if(!at||at<=Date.now())return notify('종료할 시각을 골라 주세요.');
  const day=new Date(at).toDateString()===new Date().toDateString()?'오늘':'내일';
  const parent=panel;
  button.disabled=true;
  try{
    const ok=await ask(day+' '+timeLabel(at)+'에 방송을 마칠까요?',
      '다른 메뉴를 보고 있어도 이 방송을 자동으로 종료해요.\n'+
      (settings.alerts?'남은 알림은 이 창에 표시해요.':'미리 알림이 꺼져 있어요.')+
      (settings.check?'\n놀이와 투표가 남아 있어도 종료해요.':'')+
      `\n${named('를')} 닫거나 다시 열면 예약이 사라져요.`,'종료 예약','취소',true);
    if(!ok||parent!==panel||!parent.box.open||current!==show||!sameShow(current,ctx.state))return;
    if(ctx.statusFailed||ctx.state.broadcast.state!=='streaming')return notify('방송 상태를 확인한 뒤 다시 예약해 주세요.');
    const next=schedule(at,Date.now());
    if(!next||current.timer?.due)return notify('예약 시각을 다시 확인해 주세요.');
    current.timer=next;
    shortcuts(ctx);panel.paint();
    notify(timeLabel(at)+'에 방송을 마쳐요.');
  }finally{button.disabled=false;}
}

const switchRow=(key,name)=>toggle('guard-'+key,name,settings[key]);
function template(){
  return '<section data-item="20"><h3>종료 예약</h3><div class="between"><span data-time></span><button class="soft" data-cancel>예약 취소</button></div>'+
    '<div class="row guardSet">'+[15,30,60].map(n=>'<button class="soft" data-after="'+n+'">'+n+'분 뒤</button>').join('')+
    '<input aria-label="종료 시각" type="time"><button class="primary" data-book>예약</button></div>'+
    '<div class="between" data-relive hidden><span></span><button class="soft" data-relive-off>자동 리방만 끄기</button></div>'+
    switchRow('alerts','10분 · 5분 · 1분 전에 내게 알리기')+
    '<div data-item="14">'+switchRow('check','끝내기 전 놀이 · 투표 · 후원 확인')+'</div></section>'+
    '<section data-item="1"><h3>방송 보호 설정</h3>'+
    switchRow('vitals','PC 사양에서 건강 상태 보기')+
    switchRow('preflight','방송 시작 전 점검 결과 보기')+
    switchRow('trim','채팅 사진과 임시 정보를 자주 정리')+
    toggle('protectSound','PC가 바쁠 때 방송 소리 먼저 보호',latest?.state.inputMixer?.settings?.protectSound!==false)+
    toggle('autoRepair','입력만 들리고 송출이 무음이면 소리 다시 연결',latest?.state.inputMixer?.settings?.autoRepair!==false)+
    '<small>소리 보호와 무음 복구는 이 PC에 적용해요. 자동 복구를 꺼도 무음은 알려요.</small></section>'+
    '<section data-item="31"><h3>녹방 저장 공간</h3><p data-room></p>'+
    '<label class="between">저장 시간이 줄면 알리기<select id="guard-space">'+
    [15,30,60,0].map(n=>'<option value="'+n+'" '+(settings.space===n?'selected':'')+'>'+(n?n+'분 남을 때':'알림 끄기')+'</option>').join('')+
    '</select></label></section>'+
    '<section data-item="32">'+switchRow('lite','초경량 방송 화면')+
    '<small>청취자 화면을 숨기고 채팅 사진과 움직임을 줄여요. 방송 소리와 채팅은 그대로예요.</small></section>'+
    '<section data-item="33">'+switchRow('advice','끊김 원인과 해결 방법 보기')+'<p data-hint></p></section>'+
    '<section data-item="34">'+switchRow('report','방송 건강 보고서 남기기')+
    `<p data-report></p><small>${look.name}에서 확인한 송출 끊김과 15초 이상 무음을 세요. 메모리는 창과 엔진의 측정값을 더해요. 이 창에 마지막 방송 한 건만 남아요.</small></section>`+
    '<section data-item="36">'+switchRow('load','기능별 사용량과 줄이는 방법 보기')+
    '<div data-usage></div></section>';
}

export function openGuard(ctx,feature=20){
  ctx=ctx?.current?.()||ctx;
  if(!owner||!ctx?.state||owner!==identity(ctx.state))return notify('스푼 계정을 연결한 뒤 열어 주세요.');
  if(panel?.box.open)return;
  const box=dialog('종료 예약과 방송 건강',template(),'guardPanel');
  const q=sel=>$(sel,box);
  for(const key of ['autoRepair','protectSound']){
    const control=q('#'+key);
    control.onchange=async()=>{
      control.disabled=true;
      try{await api('/api/input-mixer',{[key]:control.checked});}
      catch(e){control.checked=!control.checked;notify(e.message);}
      finally{control.disabled=false;}
    };
  }
  const clock=q('input[type=time]');
  const book=q('[data-book]');
  const after=[...box.querySelectorAll('[data-after]')];
  const cancel=q('[data-cancel]');
  const room=q('[data-room]'),hint=q('[data-hint]'),report=q('[data-report]'),usage=q('[data-usage]');
  let usageKey;
  function paint(){
    if(!box.open)return;
    const timer=show?.timer;
    const able=show&&sameShow(show,ctx.state)&&!ctx.statusFailed&&ctx.state.broadcast.state==='streaming'&&!timer?.due;
    for(const b of [...after,book,clock])b.disabled=!able;
    cancel.hidden=!timer||timer.due;
    put(q('[data-time]'),timer?.due?'방송을 마치는 중이에요.':timer?timeLabel(timer.at)+'에 자동으로 마쳐요.':able?'몇 분 뒤에 마칠까요?':'방송 중에 예약할 수 있어요.');
    const relive=ctx.state?.autoRelive,row=q('[data-relive]');
    row.hidden=!relive?.on;
    if(relive?.on)put($('span',row),'자동 리방 · '+(relive.mine?reliveAt(relive.toAt)+'에 끝나요':reliveAt(relive.fromAt)+'에 시작해요'));
    const info=spaceInfo();
    put(room,info.text+(info.byFile?' · 소리 파일 한도까지':''));
    room.classList.toggle('guardWarn',info.warn);
    const sample=metrics();
    hint.hidden=!settings.advice;
    put(hint,settings.advice?advice(ctx,sample)||'지금은 끊김 징후가 없어요. 방송 중에 보이는 원인은 추정이에요.':'');
    const r=show||last;
    report.hidden=!settings.report;
    put(report,settings.report?r?(show?'이번 방송 · ':'지난 방송 · ')+reportText(r)+(settings.advice&&r.lastHint?'\n최근 추정 원인 · '+r.lastHint:''):'방송을 시작하면 기록해요.':'');
    usage.hidden=!settings.load;
    if(settings.load){
      const rows=resourceRows(ctx.state,sample),key=JSON.stringify(rows);
      if(usageKey!==key){
        usageKey=key;
        usage.innerHTML=`<small>${named('가')} 쓰는 메모리를 측정해요. 녹방의 저장 용량은 예상치예요.</small>`+
          rows.map(([name,v,tip])=>'<div><div class="between"><b>'+esc(name)+'</b><span>'+esc(v)+'</span></div><small>'+esc(tip)+'</small></div>').join('');
      }
    }
  }
  panel={box,paint};
  box.addEventListener('close',()=>{if(panel?.box===box)panel=null;},{once:true});
  cancel.onclick=()=>{if(show&&!show.timer?.due){show.timer=null;shortcuts(ctx);paint();notify('종료 예약을 취소했어요.');}};
  q('[data-relive-off]').onclick=async e=>{
    e.target.disabled=true;
    try{const view=await api('/api/auto-relive',{action:'off'});if(ctx.state)ctx.state.autoRelive=view;notify('자동 리방만 껐어요. 방송은 그대로예요.');}
    catch(error){notify(error.message);}
    finally{e.target.disabled=false;paint();}
  };
  for(const b of after)b.onclick=()=>reserve(ctx,Date.now()+Number(b.dataset.after)*60000,b);
  book.onclick=()=>reserve(ctx,nextClock(clock.value,Date.now()),book);
  for(const key of Object.keys(settings)){
    const el=q('#guard-'+key);
    el.onchange=()=>{
      settings[key]=key==='space'?Number(el.value):el.checked;
      try{localStorage.setItem(storageKey(),JSON.stringify(settings));}
      catch{notify('설정을 저장하지 못해 이 창에서만 적용해요.');}
      if(key==='lite')applyLite();
      if(key==='report'&&!settings.report){
        last=null;
        if(show)Object.assign(show,newShow(owner,show.liveId),{timer:show.timer});
      }
      if(key==='space')warning='';
      shortcuts(ctx);paint();
    };
  }
  paint();
  const target=q('[data-item="'+Number(feature)+'"]');
  if(target&&Number(feature)!==20)target.scrollIntoView({block:'center'});
}
