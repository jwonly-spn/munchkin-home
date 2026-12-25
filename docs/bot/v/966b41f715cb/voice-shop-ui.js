// 청취자 목소리 변조 설정 칸(2026-12-12 대격변 묶음 7 — 봇 기능 features/voice.mjs): 효과음 상점 화면 맨 아래에 붙는다(새 쪽을 만들지 않으려고).
//  DJ 가 정하는 것: 켜기(처음 꺼짐) · 값(통장 스푼) · 쉬는 시간(초 — 한 번 바뀐 뒤 다음 사람까지) · 목소리 이름 명령어(!로봇 처럼)도 받기.
//  저장은 설정 묶음 voiceSettings 하나만(효과음 상점 설정과 따로). 소리는 이 화면에서 나지 않는다.
// mountVoiceShop(holder, {api, toast, escape, alive}) → 멈추기 함수
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>Number(v||0).toLocaleString('ko-KR');
// 목소리 이름(봇·송출이 함께 쓰는 표 src/voice-change-rules.cjs 와 같은 순서 — 시험이 견준다)
export const VOICE_ROWS=Object.freeze([['robot','🤖','로봇'],['criminal','🕵','범죄자'],['male','🧔','남자'],['female','👩','여자'],['helium','🎈','헬륨'],['phone','☎','전화기'],['radio','📻','무전기'],['cave','🦇','동굴'],['monster','👹','괴물']]);
export async function mountVoiceShop(holder,{api,toast=()=>{},escape=esc,alive=()=>true}={}){
 const e=escape;let revisions=null,saved=null,state=null;
 const box=document.createElement('section');box.className='panel vs-panel';box.id='vs-panel';holder.append(box);
 async function load(){const d=await api('settings');revisions=d.groupRevisions;saved={...(d.defaults?.voiceSettings||{}),...(d.settings?.voiceSettings||{})};try{state=await api('f/voice/state');}catch{state=null;}}
 try{await load();}catch(err){box.innerHTML=`<p class="ss-quiet">${e(err.message)}</p>`;return()=>{};}
 if(!alive())return()=>{};
 // 송출로 바꿀 수 없는 상태 안내(12/12 지원 님 "그것도 따로 안내하는게 뜨게 하자"): 송출 안 씀·안 켬 / 하나로 받기
 const NO_STUDIO='목소리 바꾸기는 MUMU Studio로 방송할 때만 돼요. 다른 프로그램이나 휴대폰 스푼 앱으로 방송하면 바뀌지 않아요.';
 const SINGLE='지금 송출이 "하나로 받기"예요. 목소리 바꾸기는 "따로 받기" 일반 방송이나 라콜 방송에서만 돼요.';
 const routeOf=()=>!state||state.linked===false?'none':state.route==='single'?'single':state.route==='none'?'none':'ok';
 const canOpen=()=>typeof window!=='undefined'&&typeof window.studioWindow?.openStudio==='function';
 // 목소리가 바뀌었는지 답을 못 받은 구매: DJ 가 정한다
 const checkNote=()=>(state?.checks||[]).map(c=>`<div class="vs-route vs-check" role="note"><p>❓ ${e(c.nickname)}님이 ${fmt(c.price)}스푼에 산 ${e(VOICE_ROWS.find(r=>r[0]===c.voice)?.[2]||'')} 목소리로 바뀌었나요?</p><button type="button" data-vs-check="done" data-id="${e(c.id)}">바뀌었어요</button> <button type="button" class="primary" data-vs-check="refund" data-id="${e(c.id)}">스푼 돌려주기</button></div>`).join('');
 function routeNote(){const r=routeOf();if(r==='ok')return'';
  return `<div class="vs-route" role="note"><p>⚠ ${e(r==='single'?SINGLE:NO_STUDIO)}</p>${r==='none'&&canOpen()?'<button type="button" id="vs-open-studio">송출(PC 방송) 열기</button>':''}</div>`;}
 function paint(){
  const on=saved.enabled===true,cmd=saved.cmd||'!변조';
  box.innerHTML=`<div class="ss-head"><div><h2>🎙 청취자 목소리 변조 <span class="ss-pill${on?' on':''}" id="vs-pill">${on?'켜짐':'꺼짐'}</span></h2>
   <p class="ss-sub">청취자가 통장 스푼을 내고 DJ 목소리를 정한 시간 동안 바꿔요.<br>MUMU Studio로 방송할 때만 돼요.</p></div>
   <button type="button" class="ss-big${on?'':' primary'}" id="vs-toggle" aria-pressed="${on}">${on?'끄기':'켜기'}</button></div>
  <div id="vs-checks"></div><div class="ss-fields">
   <label class="ss-f">값(통장 스푼)<input id="vs-price" type="number" min="1" max="1000000" step="1" value="${Number(saved.price)||100}"></label>
   <label class="ss-f">바뀌는 시간(초)<input id="vs-secs" type="number" min="5" max="600" step="1" value="${Number(saved.seconds)||30}"><span class="vs-hint">5초~600초(10분)</span></label>
   <label class="ss-f">쉬는 시간(초)<input id="vs-cool" type="number" min="0" max="3600" step="1" value="${Number(saved.cooldownSec)||0}"><span class="vs-hint">바뀐 목소리가 끝난 뒤 다음 사람까지</span></label>
   <label class="ss-f">목록 명령어<input id="vs-cmd" maxlength="20" value="${e(cmd)}"></label>
  </div>
  <div class="ss-acts vs-acts"><button type="button" id="vs-save" class="primary">저장</button></div>
  <ul class="vs-cmds">
   <li><code>${e(cmd)}</code> 목소리 목록을 봐요</li>
   <li><code>${e(cmd)} 로봇</code> 통장 ${fmt(saved.price)}스푼으로 DJ 목소리를 ${fmt(Number(saved.seconds)||30)}초 바꿔요</li>
   <li>켜 두면 <code>!메뉴판</code>에도 나와요. <code>!메뉴 번호</code>로 사고 2분 안에 <code>!로봇</code>처럼 고르면 돼요</li>
   <li>고를 수 있는 목소리: ${VOICE_ROWS.map(([,i,l])=>`${i} ${l}`).join(' · ')}</li>
  </ul>
  ${routeNote()}<p class="calm-note vs-note">송출이 꺼져 있거나, 방송 중이 아니거나, 다른 청취자의 목소리가 아직 나오는 중이면 바꾸지 않고 통장 스푼을 돌려줘요.<br>MUMU Studio에는 목소리 이름만 가요. 청취자 닉네임은 보내지 않아요.</p>`;
  const $=s=>box.querySelector(s);
  const save=async(value,ok)=>{const r=await api('settings',{group:'voiceSettings',value,groupRevisions:revisions});revisions=r.groupRevisions||revisions;await load();if(alive())paint();toast(ok);};
  $('#vs-toggle').onclick=async()=>{const b=$('#vs-toggle');b.disabled=true;try{await save({...saved,enabled:!on},on?'목소리 변조를 껐어요.':'목소리 변조를 켰어요.');const r=routeOf();if(!on&&r!=='ok')toast(r==='single'?SINGLE:NO_STUDIO);}catch(err){toast(err.message);b.disabled=false;}};
  const drawChecks=()=>{const slot=$('#vs-checks');slot.innerHTML=checkNote();// 적던 칸은 그대로 두고 이 묶음만 다시 그린다
  for(const b of slot.querySelectorAll('[data-vs-check]'))b.onclick=async()=>{b.disabled=true;try{state=await api('f/voice/check',{id:b.dataset.id,act:b.dataset.vsCheck});toast(b.dataset.vsCheck==='refund'?'스푼을 돌려줬어요.':'바뀐 것으로 적었어요.');}catch(err){toast(err.message);}try{state=await api('f/voice/state');}catch{}if(alive()&&slot.isConnected)drawChecks();};};drawChecks();
  const os=$('#vs-open-studio');if(os)os.onclick=async()=>{os.disabled=true;try{await window.studioWindow.openStudio();toast('송출(PC 방송)을 여는 중이에요.');}catch(err){toast(err.message||'송출을 열지 못했어요.');}os.disabled=false;};
  $('#vs-save').onclick=async()=>{const b=$('#vs-save');const price=Math.trunc(Number($('#vs-price').value)),cool=Math.trunc(Number($('#vs-cool').value)),secs=Math.trunc(Number($('#vs-secs').value));
   if(!(price>=1&&price<=1000000)){toast('값은 1~1,000,000 스푼 사이로 적어 주세요.');return;}
   if(!(secs>=5&&secs<=600)){toast('바뀌는 시간은 5~600초 사이로 적어 주세요.');return;}
   if(!(cool>=0&&cool<=3600)){toast('쉬는 시간은 0~3600초 사이로 적어 주세요.');return;}
   b.disabled=true;try{await save({...saved,price,seconds:secs,cooldownSec:cool,cmd:$('#vs-cmd').value.trim()||'!변조'},'저장했어요.');}catch(err){toast(err.message);b.disabled=false;}};
 }
 paint();
 return()=>{};
}
