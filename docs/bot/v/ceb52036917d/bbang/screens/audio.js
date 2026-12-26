import {api} from '../api.js';
import {ico} from '../icons.js';
import {openMic} from './auto-relive.js';
import {$, esc, select, toggle, notify} from '../ui/common.js';

const flags = {micMono:'마이크 모노',duck:'말할 때 PC 소리 줄이기',micMuted:'마이크 음소거',pcMuted:'PC 소리 음소거'};
export const voices = [['off','끄기'],['robot','로봇'],['criminal','범죄자'],['male','남자'],['female','여자'],['helium','헬륨'],['phone','전화기'],['radio','무전기'],['cave','동굴'],['monster','괴물']];
const range = (id,name,max=100)=>`<label class="row preMic">${name}<input type="range" id="${id}" min="0" max="${max}"><output for="${id}"></output></label>`;
const meter = name=>`<span class="meter" id="${name}Meter" role="meter" aria-label="${name==='mic'?'마이크':'PC 소리'}" aria-valuemin="0" aria-valuemax="100"><i></i></span>`;

export const micPanel = ()=>`<div id="mic" class="setting pane">
  <button aria-expanded="false" aria-controls="micOptions">${ico('Mic')}<span>마이크</span><span class="value"></span>${meter('mic')}<span class="chev">${ico('ChevronDown')}</span></button>
  <div class="options" id="micOptions" hidden><div id="devices"></div>${range('micVolume','음량')}
    <button id="rescan">장치 새로 찾기${ico('Refresh13')}</button><button id="check">소리 확인${ico('Mic')}</button>
    <div class="row" id="pcSignal">PC 소리 ${meter('pc')}</div><small id="measurement" role="status"></small>
  </div></div>`;

const modes=[
  ['single','AudioLines','기본 입력','선택한 장치에서 들어오는 소리를 그대로 보내요.'],
  ['off','Mic','마이크만','PC 소리는 끄고 마이크만 보내요.'],
  ['split','Monitor','마이크 + PC','마이크와 PC에서 나는 모든 소리를 보내요.'],
  ['app','Music2','마이크 + 앱','마이크와 아래에서 고른 앱 소리만 보내요.']
];
export const audioPanel = ()=>`<div class="pane prefs" id="sound">
  <div class="soundTop"><h2>방송모드</h2>
    <button class="soft" id="audio" title="소리 확인 · 장치 새로 찾기">${ico('Headphones')}소리 확인</button>
  </div>
  <fieldset id="mode" aria-label="방송에 보낼 소리" aria-describedby="modeHint">
    ${modes.map(([value,icon,label])=>`<button type="button" data-audio-mode="${value}" aria-pressed="false">${ico(icon)}<span>${label}</span><i>${ico('Check')}</i></button>`).join('')}
  </fieldset>
  <p id="modeHint"></p>
  <div id="appSelect" hidden>
    <div class="soundTop"><label for="soundApp">방송에 보낼 앱 <span id="appCount"></span></label>
      <button type="button" class="plain" id="soundRescan">${ico('Refresh13')}앱 새로 찾기</button></div>
    <div class="selectBox"><select id="soundApp"><option value="required">앱 추가하기</option></select>${ico('ChevronDown')}</div>
    <div id="soundChoices" aria-label="방송에 보낼 앱 목록"></div>
    <small id="soundScope" role="status"></small>
    <small id="browserNote">브라우저는 모든 탭의 소리가 함께 나가요.</small>
  </div>
  <div class="soundSources">
    <div id="micChannel"><h3>${ico('Mic')}마이크</h3>
      ${toggle('micMuted','마이크 음소거')}${toggle('micMono','마이크 모노')}${range('channelMic','음량')}</div>
    <div id="pcChannel"><h3>${ico('Volume2')}<span id="pcName">PC 소리</span></h3>
      ${toggle('pcMuted','PC 소리 음소거')}${toggle('duck','말할 때 소리 줄이기')}
      ${range('pcVolume','음량')}</div>
  </div>
  <div class="soundFx"><h3>${ico('SlidersHorizontal')}목소리 효과</h3><div class="prefgrid">
    ${select('echo','목소리 에코',[['off','끄기'],['soft','약하게'],['karaoke','노래방']])}
    ${select('voice','목소리 변조',voices)}
    ${select('syncMode','노래와 목소리 맞추기',[['off','끄기'],['auto','자동'],['manual','직접 맞추기']])}
    ${range('syncMs','시간',1000)}
  </div></div><small id="audioInfo"></small></div>`;

function meterValue(kind, peak) {
  const el=$('#'+kind+'Meter');
  const value=peak>0?Math.max(0,Math.min(100,Math.round((20*Math.log10(peak)+60)/0.6))):0;
  $('i',el).style.width=value+'%';
  el.setAttribute('aria-valuenow',value);
}

export function audio(ctx,draft,save,lock,expandMic) {
  let checkStarted=0, devices=[], pending=false, checked='', last='', previous;
  const inputKeys=['mode','micVolume','pcVolume',...Object.keys(flags)];
  const controls=[...inputKeys,'channelMic','echo','voice','syncMode','syncMs'];
  const appPicker=$('#soundApp'), rescan=$('#soundRescan');
  let appRows=[],loadingApps=false,appInfo='',account=ctx.current().state.bridge?.account?.id;
  function paintApps(m) {
    const key=m.settings.pcApp;
    $('#appSelect').hidden=!key;
    appPicker.disabled=rescan.disabled=loadingApps||pending||m.active||m.preparing;
    const picks=m.appLabels||[];
    $('#appCount').textContent=picks.length?picks.length+'개':'';
    $('#soundChoices').hidden=!key||!picks.length;
    $('#soundChoices').innerHTML=picks.map(({key,label})=>`<button type="button" data-remove-sound="${esc(key)}" aria-label="${esc(label)} 빼기" title="${esc(label)} 빼기"><span>${esc(label)}</span>${ico('X')}</button>`).join('');
    $('#soundScope').textContent=key?(loadingApps?'실행 중인 앱을 찾고 있어요.':appInfo||(!picks.length?'앱을 하나 이상 골라 주세요.':'')):'';
    if(!key){appPicker.innerHTML='';return;}
    if(!loadingApps&&!appInfo&&!appRows.length&&!m.appLabels?.length)
      $('#soundScope').textContent='앱 새로 찾기를 누르고 보낼 앱을 골라 주세요. 고르기 전에는 방송을 시작할 수 없어요.';
    const rows=appRows.filter(row=>!m.appLabels?.some(picked=>picked.key===row.key));
    appPicker.innerHTML='<option value="required">앱 추가하기</option>'+rows.map(row=>`<option value="${esc(row.key)}">${esc(row.label)}</option>`).join('');
    appPicker.value='required';
  }
  async function listApps(){
    if(loadingApps||pending)return;
    const owner=account;
    loadingApps=true;appInfo='';paintApps(ctx.current().state.inputMixer);
    try{
      const result=await api('/api/sound-apps',{});
      if(!ctx.active()||owner!==account)return;
      appRows=result.apps;
      if(!appRows.length)appInfo='방송에 보낼 앱의 창을 열고 앱 새로 찾기를 눌러 주세요.';
    }catch(error){if(owner===account){appRows=[];appInfo=error.message;}}
    finally{loadingApps=false;if(ctx.active())paintApps(ctx.current().state.inputMixer);}
  }
  rescan.onclick=listApps;
  function chooseApps(add,remove){
    const mixer=ctx.current().state.inputMixer;
    if(pending||mixer.active||mixer.preparing)return;
    const keys=(mixer.appLabels||[]).map(row=>row.key).filter(key=>key!==remove);
    if(add)keys.push(add);
    return send('/api/input-mixer',{mode:'split',pcEnabled:true,pcApp:keys.join(',')||'required'});
  }
  appPicker.onchange=()=>{if(appPicker.value!=='required')return chooseApps(appPicker.value);};
  $('#soundChoices').onclick=event=>{
    const remove=event.target.closest('button')?.dataset.removeSound;
    if(remove)return chooseApps(null,remove);
  };
  function paintDevice() {
    const found=devices.includes(draft.device);
    $('#mic .value').textContent=found?draft.device:'마이크를 선택해 주세요.';
    $('#devices').innerHTML=devices.map((d,i)=>`<button data-device="${i}" aria-pressed="${draft.device===d}">${esc(d)}${draft.device===d?ico('Check'):''}</button>`).join('');
    $('#check').disabled=!found || pending;
  }
  $('#devices').onclick=e=>{
    const b=e.target.closest('button');
    if (!b || pending) return;
    if (draft.device!==devices[b.dataset.device]) checkStarted=0;
    draft.device=devices[b.dataset.device];
    paintDevice();
    save('device');
    update(ctx.current().state);
  };
  async function discover() {
    if (pending) return;
    pending=true;
    lock(true);
    for (const id of [...controls,'check','rescan']) $('#'+id).disabled=true;
    try {
      const result=await api('/api/devices');
      if (!ctx.active()) return;
      devices=Array.isArray(result?.devices)?result.devices:[]; // 장치가 하나도 없거나 아직 못 찾은 PC
      if (!draft.device&&ctx.current().state.inputMixer.settings.pcEnabled&&!ctx.current().state.inputMixer.settings.pcApp) draft.device=devices.find(name=>/^Streaming\b/i.test(name)) || '';
    } catch (error) { devices=[];if(ctx.active()) notify(error.message); }
    finally {
      pending=false;
      if (ctx.active()) {
        for (const id of [...controls,'rescan']) $('#'+id).disabled=false;
        previous=null;
        paintDevice();update(ctx.current().state);
      }
      lock(false);
    }
  }
  function paintSound(state) {
    const {inputMixer:m,voiceEcho:echo,voiceChange:voice}=state;
    const settings=m.micQuiet?{...m.settings,micMuted:true}:m.settings; // 자동 리방이 끈 마이크도 음소거로 보여 준다
    if(account!==state.bridge?.account?.id){
      account=state.bridge?.account?.id;appRows=[];appInfo='';previous=null;
    }
    const signature=JSON.stringify([settings,echo,voice,state.inputMixer.appLabels]);
    if (signature===previous) return;
    previous=signature;
    const split=settings.mode==='split';
    const values={...settings,channelMic:settings.micVolume,echo:echo.level,voice:voice.on?voice.voice:'off',syncMode:!echo.sync?'off':echo.syncMs==null?'auto':'manual',syncMs:echo.syncMs??0};
    for (const id of controls) {
      const input=$('#'+id);
      if (id in flags) input.checked=values[id];
      else input.value=values[id];
      if (input.type==='range') input.oninput();
      if (input.type==='range' || id in flags) input.closest('label').hidden=!split || (id==='syncMs' && values.syncMode!=='manual');
      if (['echo','voice','syncMode'].includes(id)) input.disabled=!split;
    }
    $('#mode').value=settings.pcApp?'app':split&&!settings.pcEnabled?'off':settings.mode;
    paintApps(state.inputMixer);
    $('#pcSignal').hidden=!split || !settings.pcEnabled;
    const current=$('#mode').value;
    for(const button of $('#mode').querySelectorAll('button'))button.setAttribute('aria-pressed',button.dataset.audioMode===current);
    const noMic=settings.micMuted||settings.micVolume===0;
    const noPC=!settings.pcEnabled||settings.pcMuted||settings.pcVolume===0;
    $('#modeHint').textContent=!split?modes[0][3]:noMic&&noPC?'마이크와 재생 소리가 모두 꺼져 있어요.':
      noMic?(settings.pcApp?'고른 앱 소리만 보내요.':'PC 소리만 보내요.'):
      noPC?modes[1][3]:modes.find(([id])=>id===current)?.[3]||'';
    $('.soundSources').hidden=$('.soundFx').hidden=!split;
    $('#pcChannel').hidden=!settings.pcEnabled;
    $('#pcName').textContent=settings.pcApp?'앱 소리':'PC 소리';
    $('#pcMuted').parentElement.firstChild.nodeValue=settings.pcApp?'앱 소리 음소거':'PC 소리 음소거';
    $('#audioInfo').textContent=split&&!settings.pcEnabled?'PC 소리가 섞이지 않는 실제 마이크를 골라 주세요.':'';
  }
  function update(state) {
    const {inputMixer:m,audioCheck:c}=state;
    const micOff=m.settings.micMuted||m.micQuiet;
    const split=m.settings.mode==='split', measuring=split && m.active && !m.preparing && !m.micMissing && m.device===draft.device && devices.includes(m.device);
    const currentCheck=!split && c?.device===draft.device && devices.includes(draft.device);
    const done=currentCheck && c.state==='done';
    const checking=currentCheck && c.state==='checking';
    // 하나로 받기는 측정이 끝날 때 최대 음량이 한 번 온다. 이번 결과만 잠깐 표시한다.
    if (split || !devices.includes(draft.device)) checkStarted=0;
    const recent=done && checkStarted && c.checkedAt>=checkStarted && Date.now()-c.checkedAt<3000;
    if (!pending) paintSound(state);
    meterValue('mic',measuring && !micOff ? m.micPeak : recent && Number.isFinite(c.peakDb) ? 10**(c.peakDb/20) : 0);
    meterValue('pc',measuring && m.settings.pcEnabled && !m.settings.pcMuted?m.pcPeak:0);
    const signal=(off,p)=>off?'음소거':p>=0.98?'너무 커요':p>0.0018?'정상':'소리 없음';
    if (measuring) checked=m.device;
    if (measuring) last='마이크 · '+signal(micOff,m.micPeak)+(m.settings.pcEnabled?'　PC 소리 · '+signal(m.settings.pcMuted,m.pcPeak):'');
    $('#measurement').textContent=done?(c.audible?'정상':'소리 없음')+' · '+new Date(c.checkedAt).toLocaleTimeString('ko-KR')
      : split && checked===draft.device && (!m.active || measuring) ? last : '';
    $('#check').disabled=pending || !devices.includes(draft.device) || c?.state==='checking' || m.preparing;
    $('#check').textContent=measuring || checking?'테스트 중':'소리 확인';
    $('#mode').disabled=m.active || pending || m.preparing;
    appPicker.disabled=rescan.disabled=loadingApps||pending||m.active||m.preparing;
  }
  async function send(path,body) {
    if (pending) return;
    pending=true;
    lock(true);
    for (const id of [...controls,'check','rescan']) $('#'+id).disabled=true;
    try {
      await (typeof path==='function'?path():api(path,body));
      await ctx.refresh();
    } catch (error) {notify(error.message);}
    finally {
      pending=false;
      if (ctx.active()) {
        for (const id of [...controls,'rescan']) $('#'+id).disabled=false;
        previous=null;
        update(ctx.current().state);
      }
      lock(false);
    }
  }
  $('#channelMic').setAttribute('aria-label','마이크 음량');
  $('#pcVolume').setAttribute('aria-label','PC 또는 앱 음량');
  $('#mode').onclick=event=>{
    const button=event.target.closest('[data-audio-mode]'),field=$('#mode');
    if(!button||field.disabled||pending||button.dataset.audioMode===field.value)return;
    field.value=button.dataset.audioMode;
    field.dispatchEvent(new Event('change'));
  };
  $('#rescan').onclick=discover;
  $('#audio').onclick=()=>{expandMic();$('#mic').scrollIntoView({block:'center'});};
  $('#check').onclick=()=>{
    const split=ctx.current().state.inputMixer.settings.mode==='split';
    checkStarted=split ? 0 : Date.now();
    checked=draft.device;
    last='';
    $('#check').textContent='테스트 중';
    return send(split?'/api/input-check':'/api/audio-check',{device:checked});
  };
  for (const id of controls) {
    const input=$('#'+id);
    if (input.type==='range') input.oninput=()=>input.nextElementSibling.textContent=id==='syncMs'?(input.value/1000).toFixed(2)+'초':input.value+'%';
    input.onchange=()=>{
      if (id==='channelMic') return send('/api/input-mixer',{micVolume:Number(input.value)});
      if (id==='voice') return send('/api/voice-change',input.value==='off'?{on:false}:{on:true,voice:input.value});
      if (id==='echo') return send('/api/voice-echo',{level:input.value});
      if (id==='syncMode' || id==='syncMs') return send('/api/voice-echo',$('#syncMode').value==='off'?{sync:false}:{sync:true,syncMs:$('#syncMode').value==='auto'?null:Number($('#syncMs').value)});
      if(id==='mode'){
        const mode=input.value;
        appRows=[];appInfo='';
        return send('/api/input-mixer',{mode:mode==='single'?'single':'split',pcEnabled:mode!=='off',pcApp:mode==='app'?'required':null})
          .then(()=>{if(ctx.active()&&mode==='app'&&ctx.current().state.inputMixer.settings.pcApp)return listApps();});
      }
      const value=id in flags?input.checked:Number(input.value),state=ctx.current().state;
      if(id==='micMuted'&&!value&&state.inputMixer.micQuiet)return send(()=>openMic(state));
      return send('/api/input-mixer',{[id]:value});
    };
  }
  return {discover,update,paintDevice,valid:()=>devices.includes(draft.device)};
}
