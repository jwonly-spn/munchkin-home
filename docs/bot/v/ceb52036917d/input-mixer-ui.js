import {lcdModel,micOnlyAlert} from './studio-lcd.js';
const get=id=>globalThis.document?.getElementById?.(id),keys=['mode','micMono','pcEnabled','micVolume','pcVolume','micMuted','pcMuted','duck'],ids={micMono:'micMono',mode:'inputMode',pcEnabled:'pcEnabled',micVolume:'micVolume',pcVolume:'pcVolume',micMuted:'micMuted',pcMuted:'pcMuted',duck:'inputDuck'};let dirty=false,loaded=false,saving=false,editRevision=0;
function show(){get('splitInputs').hidden=get('inputMode').value!=='split';paintSuggest();}

// "하나로 받기"를 권하는 한 줄(2026-11-21 PC 모드 10c): 초경량(effects.suggestSingle) + 따로 받기일 때만 입력 방식 아래에 보인다.
//  권하기만 한다 — 입력 방식을 바꾸지 않고 단추도 없다(모드는 방송 소리 길을 건드리지 않는다). 글은 본체가 준 copy.suggestSingle(pc-modes.cjs).
//  모드는 송출 창의 모드 단추가 안다(window.junStudioMode — studio-layout.js). 아직 없으면(이 파일이 먼저 켜진다) 숨긴 채로 두고, 모드 알림(jun-studio-mode)·1초 상태 때 다시 칠한다.
export function suggestSingleText({effects,copy,input}={}){return effects?.suggestSingle===true&&input==='split'?String(copy?.suggestSingle||''):'';}
export function paintSuggest({line=get('suggestSingle'),select=get('inputMode'),mode=globalThis.window?.junStudioMode}={}){
 if(!line)return;
 let text='';try{text=suggestSingleText({effects:mode?.effects?.(),copy:mode?.copy?.(),input:select?.value});}catch{}
 if(line.textContent!==text)line.textContent=text;if(line.hidden!==!text)line.hidden=!text;
}

// 지금 들어오는 소리(2026-11-17 UI 검토 S6): 소리 칸 맨 위 마이크·PC 소리 막대. 엔진이 1초마다 주는 소리 크기(inputMixer.micPeak·pcPeak — 따로 받기에서 입력이 열려 있을 때)를 그린다.
// 하나로 받기는 방송 중 소리 크기를 따로 주지 않는다 → "5초 소리 확인" 결과(audioCheck.peakDb)를 한 막대로, 그리고 확인 단추를 크게.
// (이 칸이 없는 화면·시험에서는 아무것도 하지 않는다 — get() 이 없으면 넘어간다)
const QUIET=0.0018;
const level=peak=>{const p=Math.max(0,Math.min(1,Number(peak)||0));return p<=0?0:Math.max(0,Math.min(100,Math.round((20*Math.log10(Math.max(p,1e-5))+60)/60*100)));};
function paintBar(kind,{percent=0,text='—',state='idle'}){
 const bar=get(kind+'Bar'),label=get(kind+'BarText');if(!bar||!label)return;
 bar.style.width=percent+'%';bar.dataset.state=state;bar.parentElement?.setAttribute?.('aria-valuenow',String(percent));label.textContent=text;
}
// 소리 막대 그리기가 실패하면 조용히 넘어가지 않고 처음 한 번만 콘솔에 남긴다(같은 오류를 1초마다 쌓지 않게)
let meterWarned=false;
function paintMeters(s){
 const box=get('soundMeterSection');if(!box)return;
 const m=s.inputMixer||{},set=m.settings||{},split=set.mode==='split',live=s.broadcast?.state==='streaming',open=Boolean(m.active);
 const pcRow=get('pcMeterRow');if(pcRow)pcRow.hidden=!split;
 const micName=get('micBarLabel');if(micName)micName.textContent=split?'마이크':'들어오는 소리';
 const big=get('soundCheckBig'),state=get('soundMeterState'),hint=get('soundMeterHint');
 if(split&&open){
  const quietMic=m.micPeak<=QUIET,quietPc=m.pcPeak<=QUIET;
  paintBar('mic',set.micMuted?{text:'음소거',state:'off'}:{percent:level(m.micPeak),text:quietMic?'소리 없음':'들어와요',state:quietMic?'quiet':'ok'});
  paintBar('pc',!set.pcEnabled?{text:'쓰지 않음',state:'off'}:set.pcMuted?{text:'음소거',state:'off'}:{percent:level(m.pcPeak),text:quietPc?'소리 없음':'들어와요',state:quietPc?'quiet':'ok'});
  if(state)state.textContent=live?'방송에 나가는 소리예요':'15초 확인 중이에요';
  if(hint)hint.textContent='막대가 빨간색이면 소리가 들어오지 않는 거예요. 마이크에 말하고 PC 에서 음악을 틀어 보세요.';
 }else{
  const check=s.audioCheck,device=get('deviceSelect')?.value,done=!split&&check?.state==='done'&&check.device===device;
  paintBar('mic',done?{percent:check.peakDb==null?0:Math.max(0,Math.min(100,Math.round((check.peakDb+60)/60*100))),text:check.audible?'들어와요':'소리 없음',state:check.audible?'ok':'quiet'}:{text:'—',state:'idle'});
  paintBar('pc',{text:'—',state:'idle'});
  if(state)state.textContent=done?'마지막 확인 결과예요':'';
  if(hint)hint.textContent=live?(split?'따로 받기 입력을 연결하는 중이에요.':'방송 중에는 소리 크기를 따로 잴 수 없어요. 15초 동안 소리가 없으면 맨 위에 알려 줘요.'):'아래 단추를 누르고 마이크에 말하면서 PC 에서 음악을 틀어 보세요.';
 }
 if(big){
  const target=get(split?'checkInputMixer':'audioCheckButton');
  big.textContent=split?'15초 소리 확인':'5초 소리 확인';
  big.disabled=!target||target.disabled;big.hidden=split&&open;
 }
}
// UR22C 안내는 그 장치가 있을 때만(2026-11-17 S6 — 예전에는 모든 DJ에게 보였다)
function paintDeviceTip(){const sel=get('deviceSelect'),tip=get('deviceTip');if(!sel||!tip||!sel.options)return;tip.hidden=![...sel.options].some(o=>/UR22C|^Streaming\b/i.test(o.textContent||o.value||''));}

// 시청 화면 옆 소리 막대(2026-11-17 A5-4, 시안 a5.html): 휴대폰 오른쪽 84px 칸(studio-layout.js 가 #viewerMeters 를 만든다 —
//  막대 .vm[data-kind=mic|pc|out] .vm-bar>i(남은 높이를 덮는 칸) · 상태 글 #viewerMeterText · dB #viewerMeterDb). 1초 상태(jun-input-status)마다 그린다.
//  · 값은 소리 칸 막대와 같다: 엔진이 주는 micPeak·pcPeak(따로 받기 입력이 열려 있을 때만 0 이 아니다)를 같은 dB 눈금(level)으로. 새 요청은 만들지 않는다.
//  · 송출 막대: 엔진이 나가는 소리 크기를 주지 않는다 → 크기를 지어내지 않고(out:null) 상태(잘 나가요·소리 없음·방송 전) 색만 칠한다.
//  · "소리 없음": 방송 중인데 송출이 끊겼거나(broadcast.reconnecting) 입력 장치가 끊겼거나(inputLost), 맨 위 띠와 같은 알림(15초째 소리 없음 quiet ·
//    소리 끊김 audio·input error)이 떠 있거나, 따로 받기에서 마이크 음소거 + PC 소리 끔(또는 음소거)이라 나갈 소리가 없을 때. 잠깐 조용한 것만으로는 바꾸지 않는다.
export const METER_TEXT=Object.freeze({ok:'잘 나가요',quiet:'소리 없음',idle:'방송 전'});
// 끊김(2026-11-20 송출 화이트 갤러리): 방송 중이고 송출·입력이 끊겼거나 소리 끊김(audio·input error) 알림이 떠 있을 때 — 맨 위 표시창과 같은 판단(studio-lcd.js lcdModel 의 trouble)을 불러 쓴다.
//  그때 state 는 'cut', 글은 아래 값(METER_TEXT 의 세 낱말은 그대로). 송출 프로그램의 소리 칸만 이 상태를 따로 칠한다(paintViewerMeters) — 통합판은 예전처럼 "소리 없음".
export const METER_CUT_TEXT='소리 끊김',METER_MIC_TEXT='마이크 끊김'; // 뒤: 마이크만 끊기고 노래는 나갈 때(2026-12-04)
// 송출이 멈췄는데 방송은 열려 있을 때(studio-lcd.js lcdModel 의 open · 송출 중 아님) 송출 프로그램의 소리 칸 글(2026-11-21 사용자 "다 추천대로" — 편리함 점검 정할 것 3).
//  예전에는 "방송 전"이라 ON AIR 등 · "소리 끊김" 꼬리와 서로 다른 말을 했다. 칸 상태는 'stopped'(글 · 그림은 끊김처럼 빨강, 송출 막대는 끊김 무늬 —
//  마이크 막대에는 빨간 고리를 두르지 않는다: 마이크 탓이 아니다). 값(meterModel)은 그대로 — 통합판은 "방송 전" 그대로
export const METER_STOPPED_TEXT='소리 안 나가요';
const SOUND_ERROR_KINDS=Object.freeze(['audio','input']);
const micOff=set=>set.micMuted===true,pcOff=set=>set.pcEnabled===false||set.pcMuted===true;
// → {mic, pc(0~1 — 소리 칸 막대와 같은 dB 눈금), out(송출 크기 — 엔진이 주지 않아 늘 null), ok, text, state('ok'|'quiet'|'cut'|'idle')}. alerts: 엔진 알림 목록(status.alerts.active, 없어도 된다)
export function meterModel(inputMixer,broadcast,alerts=[]){
 const m=inputMixer||{},set=m.settings||{},b=broadcast||{};
 const mic=micOff(set)?0:level(m.micPeak)/100,pc=pcOff(set)?0:level(m.pcPeak)/100;
 if(b.state!=='streaming')return{mic,pc,out:null,ok:false,text:METER_TEXT.idle,state:'idle'};
 const alarm=(Array.isArray(alerts)?alerts:[]).some(a=>a?.kind==='quiet'||SOUND_ERROR_KINDS.includes(a?.kind)&&a?.level==='error');
 const silent=set.mode==='split'&&micOff(set)&&pcOff(set);
 const ok=!b.reconnecting&&!b.inputLost&&!alarm&&!silent;
 const cut=!ok&&lcdModel({broadcast:b,alerts:{active:alerts}}).state==='trouble';
 return{mic,pc,out:null,ok,text:ok?METER_TEXT.ok:cut?(!b.reconnecting&&!b.inputLost&&(Array.isArray(alerts)?alerts:[]).some(micOnlyAlert)?METER_MIC_TEXT:METER_CUT_TEXT):METER_TEXT.quiet,state:ok?'ok':cut?'cut':'quiet'};
}
// 지금 들어오는 소리 크기(dB, 마이크·PC 가운데 큰 쪽). 잴 수 없거나 조용하면 ''
export function meterDb(inputMixer){
 const m=inputMixer||{},set=m.settings||{};
 const peak=Math.max(micOff(set)?0:Number(m.micPeak)||0,pcOff(set)?0:Number(m.pcPeak)||0);
 return peak>QUIET?Math.round(20*Math.log10(Math.min(1,peak)))+' dB':'';
}
// 바뀐 것만 쓴다(1초마다 불린다 — 화면 읽기 프로그램·시청 화면 칸 관찰자가 흔들리지 않게)
const putText=(el,v)=>{if(el&&el.textContent!==v)el.textContent=v;};
const putAttr=(el,k,v)=>{if(el&&el.getAttribute(k)!==v)el.setAttribute(k,v);};
const putData=(el,k,v)=>{if(el&&el.dataset[k]!==v)el.dataset[k]=v;};
export function paintViewerMeters(root,s){
 if(!root?.querySelector)return;
 const m=s?.inputMixer||{},set=m.settings||{},model=meterModel(m,s?.broadcast,s?.alerts?.active);
 // 송출 프로그램(화이트 갤러리)만 끊김을 따로 칠한다. 통합판은 예전 그대로: 끊김도 "소리 없음"(quiet)
 const wg=root.ownerDocument?.body?.dataset?.program==='studio';
 const stopped=wg&&model.state==='idle'&&lcdModel({broadcast:s?.broadcast,alerts:{active:s?.alerts?.active}}).open;
 const state=stopped?'stopped':model.state==='cut'&&!wg?'quiet':model.state,label=stopped?METER_STOPPED_TEXT:model.state==='cut'&&!wg?METER_TEXT.quiet:model.text;
 putData(root,'state',state);
 for(const [kind,value,off] of [['mic',model.mic,micOff(set)],['pc',model.pc,pcOff(set)]]){
  const bar=root.querySelector(`.vm[data-kind="${kind}"] .vm-bar`);if(!bar)continue;
  const pct=Math.round(value*100),cover=bar.querySelector('i');
  if(cover&&cover.style.height!==100-pct+'%')cover.style.height=100-pct+'%';
  putAttr(bar,'aria-valuenow',String(pct));putData(bar,'state',off?'off':pct>0?'on':'idle');
 }
 putData(root.querySelector('.vm[data-kind="out"] .vm-bar'),'state',stopped?'cut':state);
 putText(root.querySelector('#viewerMeterText'),label);
 const db=root.querySelector('#viewerMeterDb'),dbText=meterDb(m);
 putText(db,dbText);if(db&&db.hidden!==!dbText)db.hidden=!dbText;
}

// 스튜디오와 LIVE가 같은 입력칸을 읽고 같은 경로로 저장한다.
function applyLabel(){
 const button=get('saveInputMixer');
 if(button)button.textContent=saving?'적용 중…':dirty?'입력 설정 적용 · 저장 필요':'입력 설정 적용';
}
const edits=new Map();
export async function saveInputMixer(fields){
 if(!loaded||saving)return false;
 if(Array.isArray(fields))for(const key of fields)edits.set(key,++editRevision);
 const config={},revision=editRevision,button=get('saveInputMixer'),message=get('inputMixerState');
 for(const key of edits.keys()){
  const el=get(ids[key]);
  if(!el.reportValidity())return false;
  if(el.type==='number'&&String(el.value).trim()===''){message.textContent='음량을 0~100 사이로 입력해 주세요.';el.focus();return false;}
  config[key]=el.type==='checkbox'?el.checked:el.type==='number'?Number(el.value):el.value;
 }
 if(!edits.size){message.textContent='변경한 입력 설정이 없어요.';return false;}
 saving=true;applyLabel();button.disabled=true;
 try{
  const r=await fetch('/api/input-mixer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(config)}),s=await r.json();
  if(!r.ok)throw Error(s.error||'입력 설정을 저장하지 못했어요.');
  for(const [key,rev] of edits)if(rev<=revision)edits.delete(key);
  dirty=edits.size>0;
  message.textContent=dirty?'앞서 바꾼 입력 설정을 적용했어요. 그 뒤에 바꾼 설정도 적용해 주세요.':'입력 설정을 적용했어요.';
  return true;
 }catch(e){message.textContent='입력 설정을 저장하지 못했어요. '+e.message;return false;}
 finally{saving=false;applyLabel();button.disabled=false;}
}

// 화면 연결(이벤트 붙이기): 화면(송출 창·소리 확인 시험의 가짜 화면)에서만. node 에서 불러 쓰는 시험(meterModel 등)에서는 하지 않는다.
if(typeof document!=='undefined'&&typeof window!=='undefined'){
window.junMixerPending=()=>dirty||saving;

// 세부 화면을 연 뒤 다른 곳에서 바뀐 음소거·음량을 과거 값으로 덮지 않는다.

for(const key of keys)get(ids[key])?.addEventListener('input',()=>{
 edits.set(key,++editRevision);dirty=true;applyLabel();show();
});
window.addEventListener('jun-input-status',({detail:s})=>{try{paintViewerMeters(get('viewerMeters'),s);}catch(error){if(!meterWarned){meterWarned=true;globalThis.console?.warn?.('소리 막대를 그리지 못했어요(처음 한 번만 적어요)',error);}}const m=s.inputMixer;if(!m||!get('inputMode'))return;if(!dirty&&!saving){for(const key of keys){const el=get(ids[key]);if(typeof m.settings[key]==='boolean')el.checked=m.settings[key];else el.value=m.settings[key];}loaded=true;show();}else paintSuggest();const busy=s.startInProgress||s.broadcast.state!=='idle'||m.active||m.preparing;get('checkInputMixer').disabled=busy||!m.available||dirty||m.settings.mode!=='split';get('inputMode').disabled=busy||!m.available;get('pcEnabled').disabled=busy||!m.available;get('micLevel').value=m.micPeak;get('pcLevel').value=m.pcPeak;get('saveInputMixer').disabled=saving||!m.available;get('inputMixerState').textContent=!m.available?'따로 받기는 먼치킨 LIVE에서 쓸 수 있어요.':dirty?'변경한 입력 설정을 적용해 주세요.':m.error?m.error:m.active?(s.broadcast.state==='idle'?'15초 소리 확인 중 · 소리를 저장하거나 방송으로 보내지 않아요.':'마이크와 PC 소리를 방송에 연결했어요.'):m.preparing?'오디오 입력 준비 중…':m.checked?`최근 입력 확인 · 마이크 ${m.micDetected?'감지됨':'감지 안 됨'} · PC ${m.settings.pcEnabled?(m.pcDetected?'감지됨':'감지 안 됨 · Windows 기본 재생 장치를 확인하세요'):'사용 안 함'}`:'방송을 시작하면 고른 입력을 연결해요.';try{paintMeters(s);paintDeviceTip();}catch(error){if(!meterWarned){meterWarned=true;globalThis.console?.warn?.('소리 막대를 그리지 못했어요(처음 한 번만 적어요)',error);}}});
get('saveInputMixer')?.addEventListener('click',saveInputMixer);
get('checkInputMixer')?.addEventListener('click',async()=>{get('checkInputMixer').disabled=true;try{const r=await fetch('/api/input-check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({device:get('deviceSelect').value})}),s=await r.json();if(!r.ok)throw Error(s.error);window.dispatchEvent(new CustomEvent('jun-input-status',{detail:s}));}catch(e){get('inputMixerState').textContent=e.message;get('checkInputMixer').disabled=false;}});
window.addEventListener('jun-studio-mode',()=>paintSuggest());
window.junHasUnsavedChanges=()=>dirty;window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
get('soundCheckBig')?.addEventListener('click',()=>{const split=get('inputMode')?.value==='split',target=get(split?'checkInputMixer':'audioCheckButton');if(target&&!target.disabled)target.click();});
}
