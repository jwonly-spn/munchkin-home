import {dialog,esc,notify} from './common.js';
import {openGuard,guardWarning,enabledGuard} from './guard.js';
import {has} from '../look-name.js';

let state,panel,session,metrics,reading,measuredAt=0,revision=0;
const recent=()=>Date.now()-measuredAt<5000?metrics:null;

// 송출 직전 신호와 스푼 연결 상태만 안내한다. 청취자 환경은 확인할 수 없다.
export function healthRows(ctx={},sample=null){
  const s=ctx.state||{},b=s.broadcast||{},h=s.streamHealth||{},live=b.state==='streaming';
  const cpu=Number.isFinite(sample?.cpu)?sample.cpu:null;
  const free=Number.isFinite(sample?.freeMb)?sample.freeMb:null;
  const signal={quiet:'15초 이상 무음',repairing:'자동 복구 중',slow:'송출 지연',flowing:'송출 진행 중',external:'라콜에서 송출'};
  const sound=ctx.statusFailed?'확인 불가':b.inputLost?'입력 복구 중':b.reconnecting?'재연결 중':
    b.state==='failed'?'송출 중단':!live?'방송 전':h.output==='external'?signal.external:
    h.muted&&h.output!=='repairing'?'입력 음소거':signal[h.output]||'확인 중';
  const network=ctx.statusFailed?'확인 불가':!ctx.connected?'연결 확인 필요':
    b.reconnecting?'재연결 중':b.error||b.state==='failed'?(has.viewer?'송출':'연결')+' 확인 필요':
    h.events===false?'채팅 연결 지연':'스푼 연결됨';
  return [
    ['CPU',cpu==null?'측정 중':cpu+'%',cpu>=90],
    ['남은 메모리',free==null?'확인 중':free.toLocaleString('ko-KR')+'MB',free!=null&&free<600],
    ['소리',sound,['quiet','repairing','slow'].includes(h.output)&&!h.muted||!!b.inputLost||!!b.reconnecting||b.state==='failed'],
    ['네트워크',network,network!=='스푼 연결됨']
  ];
}
export function samplePerformance(){
  if(!host()?.pcMode)return;
  if(reading)return reading;
  reading=(async()=>{
    try{
      const data=await host().pcMode('health');
      metrics=Number.isFinite(data?.totalMb)?data:null;
      measuredAt=Date.now();
    }catch{metrics=null;}
    if(session)Object.assign(session,{guardMetrics:metrics,guardMeasuredAt:measuredAt});
    panel?.paintHealth();
  })().finally(()=>{reading=null;});
  return reading;
}
export function beforeBroadcast(ctx,mode){
  const sample=recent(),rows=healthRows(ctx,sample);
  const s=ctx.state,settings=s.inputMixer?.settings||{};
  const warnings=[];
  if(!sample||sample.cpu==null)warnings.push('PC 사용량을 확인 중이에요.');
  if(rows[0][2]||rows[1][2]||state?.protecting)warnings.push('PC가 바빠요. 쓰지 않는 프로그램을 닫아 주세요.');
  if(state?.tinyPc&&state.mode!=='ultra')warnings.push('메모리가 적어 저사양을 권해요.');
  if(mode!==1&&mode!=='replay'&&settings.mode==='split'&&
    (settings.micMuted||settings.micVolume===0)&&(!settings.pcEnabled||settings.pcMuted||settings.pcVolume===0))
    warnings.push('마이크와 PC 소리가 모두 꺼져 있어요.');
  if(mode!==1&&s.inputMixer?.micMissing)warnings.push('마이크 연결을 확인해 주세요.');
  if(rows[3][2])warnings.push('스푼 연결을 확인해 주세요.');
  const space=mode===1?'':guardWarning();
  if(space)warnings.push(space);
  const load=sample?'CPU '+rows[0][1]+' · 여유 '+rows[1][1]+' · ':'';
  return ['방송 전 점검',load+rows[3][1],...warnings].join('\n');
}
const modes=['ultra','light','balanced','best'];
const host=()=>window.studioWindow;
const source=s=>s.by==='dj'?'직접 선택':s.by==='auto'?'자동 설정':'기본 설정';
export const currentMode=()=>state?.mode;
export const currentLabel=()=>state?state.copy.label[state.mode]+' · '+source(state):'PC에 맞는 단계를 확인하고 바꿔요.';

function sync(next){
  if(!modes.includes(next?.mode)||!next.copy?.label)return;
  revision++;
  const changed=next.mode!==state?.mode;
  state=next;
  const root=document.documentElement;
  root.dataset.pcMode=state.mode;
  const shortcut=document.querySelector('#pcShortcut');
  if(shortcut){
    shortcut.hidden=false;
    shortcut.textContent=state.copy.label[state.mode];
    shortcut.title='PC 사양 설정 · '+currentLabel();
    shortcut.setAttribute('aria-label',shortcut.title);
  }
  const row=document.querySelector('[data-op="performance"]')?.closest('.sRow')?.querySelector('small');
  if(row)row.textContent=currentLabel();
  panel?.refresh();
  if(changed)window.dispatchEvent(new Event('mumu-pc-mode'));
  tellApplied(next);
}
// 램이 적은 PC를 저사양으로 저절로 맞췄으면 한 번만 알린다. 본체가 알린 것을 기억하고, 방송 중에는 알리라고 하지 않는다(pc-mode-side.cjs notice).
let told=false;
function tellApplied({notice,copy}){
  const to=notice?.applied?.to,voice=!has.viewer&&to==='light'; // 봇은 중사양부터 TTS 목소리가 달라져서 그때도 알려요
  if(told||!notice?.show||to!=='ultra'&&!voice)return;
  told=true;
  const name=copy.label[to];
  notify(`${voice?'이 PC에 맞춰':'램이 적은 PC라'} ${name}으로 맞췄어요.\n왼쪽 아래 ‘${name}’에서 바꿀 수 있어요.`);
  Promise.resolve(host().pcMode('noticed')).catch(()=>{});
}

export function startPerformance(ctx){
  if(ctx)session=ctx;
  if(!host()?.pcMode)return;
  document.querySelector('#pcShortcut').onclick=openPerformance;
  host().onPcMode?.(sync);
  void samplePerformance();
  const id=revision;
  host().pcMode('status').then(s=>{if(id===revision)sync(s);}).catch(()=>{});
}

export function openPerformance(){
  if(panel?.box.open)return;
  const box=dialog('PC 사양 설정',`
    <p class="pcSpec"></p>
    <section class="pcVitals" aria-label="방송 건강 상태">
      <div class="between"><h3>방송 건강 상태</h3><button class="plain pcGuard">종료 예약과 방송 건강 ›</button></div><dl></dl>
    </section>
    <div class="pcCurrent"><strong></strong><span></span></div>
    <div class="pcAutoLine"><small></small><button class="soft pcAuto">자동 설정으로 돌아가기</button></div>
    <div class="pcSelect" role="group" aria-label="사양 단계"></div>
    <div class="pcDetails"></div>
    <p class="pcFeedback" role="status" aria-atomic="true"></p>
    <div class="between row"><button class="soft pcCheck">다시 진단하기</button>
      <button class="primary pcApply">적용하기</button></div>`,'pcPanel');
  const el=sel=>box.querySelector(sel),feedback=el('.pcFeedback'),apply=el('.pcApply'),check=el('.pcCheck');
  let choice,working=false;
  const auto=el('.pcAuto');
  if(has.guard)el('.pcGuard').onclick=()=>openGuard(session,36);else el('.pcGuard').remove(); // 종료 예약과 방송 건강은 무무 송출의 창이에요
  let lastHealth;
  function paintHealth(){
    if(!box.open)return;
    el('.pcVitals dl').hidden=!enabledGuard('vitals');
    const rows=healthRows(session,recent()).filter(([name])=>has.viewer||name!=='소리'),key=JSON.stringify(rows); // 봇은 소리를 내보내지 않아요
    if(lastHealth===key)return;
    lastHealth=key;
    el('.pcVitals dl').innerHTML=rows.map(([k,v,warn])=>
      '<div><dt>'+esc(k)+'</dt><dd class="'+(warn?'pcWarn':'')+'">'+esc(v)+'</dd></div>').join('');
  }
  function refresh(){
    if(!box.open||!state)return;
    const {mode,copy,recommend,specLine,stale,tinyPc}=state;
    const pick=choice||mode;
    el('.pcSpec').textContent=specLine||'아직 PC 사양을 확인하지 못했어요.';
    el('.pcCurrent strong').textContent='현재 '+copy.label[mode]+' · '+source(state);
    el('.pcCurrent span').textContent=recommend?'추천 '+copy.label[recommend]:'';
    const managed=state.by!=='dj';
    const lowered=managed&&state.protecting&&state.preferred&&state.preferred!==mode;
    el('.pcAutoLine small').textContent=lowered?'보호가 끝나면 '+copy.label[state.preferred]+'으로 돌아가요.':
      managed?'PC가 바쁘면 자동으로 부담을 줄여요.':'직접 고른 단계를 유지해요.';
    auto.hidden=state.by==='auto'&&state.preferred===recommend&&state.savedOk!==false;
    auto.disabled=working||!recommend||stale===true;
    auto.textContent=managed?'추천 단계로 자동 설정':'자동 설정으로 돌아가기';
    const select=el('.pcSelect');
    if(!select.children.length)for(const key of modes){
      const button=document.createElement('button');
      button.textContent=copy.label[key];button.dataset.mode=key;
      button.onclick=()=>{choice=key;feedback.textContent='';refresh();};
      select.append(button);
    }
    for(const b of select.children){
      b.disabled=working;
      b.setAttribute('aria-pressed',String(b.dataset.mode===pick));
    }
    const details=state.profiles?.[pick]||(pick===mode?state.effects:null);
    if(details){
      const {viewerFps,autoCapture,captureFps,effects,supertonic}=details;
      const guard=state.protecting&&pick===mode;
      const rows=[
        ['시청 화면',viewerFps?'초당 '+(guard?Math.min(viewerFps,5):viewerFps)+'장':'꺼짐'],
        ['자동 박제',autoCapture==='off'?'꺼짐':guard?'보호 중 잠시 쉼':captureFps?'켰을 때 초당 '+captureFps+'장':'기존 설정 유지'],
        ['화면 움직임',effects?'기존 설정 유지':'줄임'],
        ['TTS',supertonic?'기존 음성 유지':'가능하면 Windows 음성 사용'],
        ['채팅 사진','사진 표시']
      ].filter(([name])=>(has.viewer||name!=='시청 화면')&&(has.capture||name!=='자동 박제'));
      el('.pcDetails').innerHTML='<h3>'+esc(copy.label[pick])+(pick===mode?(guard?' · 방송 보호 중':' 적용 내용'):' 미리보기')+'</h3><dl>'+
        rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
    }
    apply.disabled=working||(!choice&&state.savedOk!==false)||(pick===mode&&state.by==='dj'&&state.savedOk!==false);
    apply.textContent=pick===mode&&state.savedOk===false?'다시 저장':pick===mode&&choice?'이 단계로 고정':copy.label[pick]+' 적용';
    if(!working)feedback.textContent=state.savedOk===false?'저장하지 못했어요. 지금 실행 중에만 적용돼요.':
      stale?'진단이 끝나지 않아 일부 정보가 이전 값일 수 있어요.':
      !has.viewer?(tinyPc&&pick!=='ultra'?'메모리가 2GB 이하면 저사양이 더 부드러워요.':
        pick==='ultra'?'화면 움직임을 쉬어요. 봇 답과 채팅은 그대로예요.':'봇 답과 소리는 어느 단계에서도 그대로예요.'):
      tinyPc&&pick!=='ultra'?'메모리가 2GB 이하면 시청 화면을 켤 때 소리가 끊길 수 있어요.':
      pick==='ultra'?'시청 화면과 박제를 쉬고 방송 소리와 채팅은 유지해요.':'마이크와 송출 설정은 그대로 유지해요.';
  }
  async function request(action,value){
    if(working)return;
    working=true;check.disabled=true;apply.disabled=true;auto.disabled=true;
    feedback.textContent=action==='diagnose'?'PC 사양을 확인하고 있어요…':'설정을 확인하고 있어요…';
    refresh();
    const id=revision;
    try{
      if(!host()?.pcMode)throw Error();
      const next=await host().pcMode(action,value);
      if(!modes.includes(next?.mode))throw Error();
      if(action==='set'||action==='auto')choice=null;
      if(id===revision||action!=='status')sync(next);
      working=false;refresh();
      if(action==='auto'&&next.savedOk!==false)feedback.textContent='자동 설정으로 돌아왔어요.';
      if(action==='set'&&next.savedOk!==false)feedback.textContent=next.copy.label[next.mode]+'으로 바꾸고 저장했어요.';
      if(action==='diagnose'&&next.spec&&!next.stale)feedback.textContent='진단을 마쳤어요. 추천 단계는 '+next.copy.label[next.recommend]+'이에요.';
    }catch{
      working=false;refresh();
      feedback.textContent='설정을 확인하지 못했어요. 다시 시도해 주세요.';
    }finally{check.disabled=false;}
  }
  panel={box,refresh,paintHealth};
  paintHealth();
  void samplePerformance();
  auto.onclick=()=>request('auto');
  box.addEventListener('close',()=>{if(panel?.box===box)panel=null;},{once:true});
  check.onclick=()=>request('diagnose');
  apply.onclick=()=>request(!choice&&state.by==='auto'?'auto':'set',choice||state.mode);
  void request('status');
}
