import {wireCalm} from './calm-ui.js';
export function ttsCaptureHint(input){
 if(!input)return 'TTS는 PC에서 재생돼요. 방송에 들리게 하려면 PC 소리가 들어가는 입력을 써 주세요.';
 if(input.mode==='single')return '입력 하나로 쓰는 중이에요 · 고른 녹음 장치에 PC 소리가 들어가야 방송에서도 들려요. 오디오 인터페이스의 루프백이나 분리 입력의 PC 소리를 확인해 주세요.';
 if(!input.pcEnabled)return '방송에 안 들릴 수 있어요 · 분리 입력의 PC 소리가 꺼져 있어요. 방송이 끝난 뒤 PC 소리를 켜 주세요.';
 if(input.pcMuted||input.pcVolume===0)return '방송에 안 들릴 수 있어요 · PC 소리가 음소거거나 0%예요. 오디오 입력의 PC 음량을 확인해 주세요.';
 return `분리 입력 · PC 소리 사용 중 (${input.pcVolume}%) · 시험 재생은 이 PC에서 나오는 소리만 확인해 줘요. 방송에 실리는지는 입력 신호로도 확인해 주세요.`;
}
// 화면에 쓰는 글. 효과음·TTS 화면(통합판은 ttsCaptureText 로 위 안내를 그대로 씀)은 아래 것을 쓴다.
export const TTS_BOT_CAPTURE='소리는 이 PC에서 나와요. 휴대폰 방송이면 스피커 소리가 마이크로 들어가야 청취자에게 들려요. PC 방송이면 MUMU Studio에서 PC 소리를 켜 주세요.';
export function ttsCaptureText(input,{bot=false}={}){return bot?TTS_BOT_CAPTURE:ttsCaptureHint(input);}
export function ttsReadyText(tts){
 if(!tts?.enabled)return '후원 읽어 주기가 꺼져 있어요. 켜고 저장하면 후원을 읽어요.';
 if(!tts.ready)return `켜져 있어요 · 방송이 시작되면 한 번에 ${Number(tts.minSpoons).toLocaleString('ko-KR')}스푼 이상인 후원을 읽어요.`;
 return `후원을 기다리는 중이에요 · 한 번에 ${Number(tts.minSpoons).toLocaleString('ko-KR')}스푼 이상이면 읽어요.`;
}
export function ttsRecentText(tts){
 const last=tts?.recent?.at(-1),reason=tts?.lastEvent?.reason;
 const skipped={'disabled':'방금 후원은 읽어 주기가 꺼져 있어 읽지 않았어요','below-threshold':'방금 후원은 기준 스푼보다 적어 읽지 않았어요','not-ready':'방금 후원은 방송 연결이 준비되지 않아 읽지 못했어요','duplicate':'방금 후원은 이미 읽은 것이라 다시 읽지 않았어요','queue-full':'방금 후원은 기다리는 소리가 많아 읽지 못했어요','waiting-chat':'후원한 청취자의 채팅을 기다리고 있어요','no-chat':'정한 시간 안에 채팅이 없어 읽지 않았어요','empty':'방금 후원은 읽을 글이 없었어요'};
 return [last?'방금 읽은 글: '+last.message:'이번에 켠 뒤로 읽은 후원이 아직 없어요.',skipped[reason]||''].filter(Boolean).join(' · ');
}
// 이 PC의 소리 상태 한 줄. state = /api/bot/audio 의 답. → {tone:'ok'|'warn'|'bad'|'info', text}
export function audioStateText(state){
 if(!state)return{tone:'info',text:'소리 상태를 확인하고 있어요.'};
 // 머리줄 알림 띠(bot-shell.js)와 같은 말. action 'restart' = 화면이 [다시 연결] 단추를 붙인다(studioWindow.restartEffects).
 if(!state.connected)return{tone:'bad',text:'효과음·TTS가 이 PC에서 나오지 않고 있어요.',action:'restart'};
 const waiting=(Number(state.queued)||0)+(Number(state.scheduled)||0),missed=(Number(state.dropped)||0)+(Number(state.failed)||0),last=state.recent?.at?.(-1);
 const parts=[Number(state.active)>0?'소리 나는 중'+(waiting?` · 대기 ${waiting}개`:''):'소리 정상'+(waiting?` · 대기 ${waiting}개`:'')];
 if(missed)parts.push(`못 튼 소리 ${missed}개`);
 if(last)parts.push(`방금 ${last.fileName||'효과음'}${last.accepted?'':' (못 틀었어요)'}`);
 return{tone:missed?'warn':'ok',text:parts.join(' · ')};
}
// 소리 상태를 3초마다 한 번만 묻는다(화면 하나에 하나). 창이 가려져 있거나(wanted 가 false 이거나) 보여 줄 칸이 없으면 묻지 않는다.
// every(): 다음에 물을 때까지의 시간(ms). → {stop(), now()}
export function watchAudio({api,alive=()=>true,wanted=()=>true,paint,every=()=>3000,doc=typeof document==='undefined'?null:document}){
 let timer=null,stopped=false,busy=false;
 const hidden=()=>Boolean(doc&&(doc.hidden===true||doc.visibilityState==='hidden'));
 const plan=()=>{clearTimeout(timer);timer=null;if(!stopped&&!hidden())timer=setTimeout(tick,Math.max(500,Number(every())||3000));};
 async function tick(){
  timer=null;if(stopped||busy)return;
  if(!alive()){stop();return;}
  if(hidden())return;
  if(wanted()){busy=true;try{const data=await api('audio');if(!stopped&&alive())paint(data,null);}catch(error){if(!stopped&&alive())paint(null,error);}finally{busy=false;}}
  if(!alive()){stop();return;}
  plan();
 }
 const wake=()=>{if(stopped)return;if(!alive()){stop();return;}if(!hidden()&&!timer&&!busy)void tick();};
 function stop(){stopped=true;clearTimeout(timer);timer=null;doc?.removeEventListener?.('visibilitychange',wake);}
 doc?.addEventListener?.('visibilitychange',wake);
 void tick();
 return{stop,now(){if(stopped||busy||hidden())return;clearTimeout(timer);timer=null;void tick();}};
}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Azure key box. The voice list uses data-setting so the editor saves it with the other TTS settings.
async function installAzure(box,{api,getSettings,here=false}){
 if(!box)return;
 let sure=0;
 const render=state=>{
  const voice=getSettings()?.voice||'ko-KR-SunHiNeural';
  // 2026-11-07 화면 정리: 제목은 효과음·TTS 화면의 접는 칸 이름이 대신한다. 지금 상태 한 줄 → 목소리 고르기 → 키 칸 → 만드는 방법(접힘) 차례.
  box.innerHTML=`<p class="muted st-tts-line">${state.configured?`<span class="calm-tag ok">키 저장됨</span> 지역 ${esc(state.regions.find(([id])=>id===state.region)?.[1]||state.region)} · 이 Windows 계정에서만 열려요.`:state.locked?'<span class="calm-tag warn">키를 열 수 없음</span> 저장한 키를 이 Windows 계정에서 열 수 없어요. 키를 다시 적어 주세요.':'Azure 포털에서 만든 음성 서비스(Speech)의 <b>키 1</b>과 <b>지역</b>을 적어 주세요. F0 등급은 달마다 사용 한도가 있어요.'}</p>
   ${state.error?`<p class="error">${esc(state.error)}</p>`:''}
   ${state.voices.length?`<label class="field"><span>Azure 목소리</span><select data-setting="donationTtsSettings.voice" aria-label="Azure 목소리">${state.voices.map(v=>`<option value="${esc(v.id)}" ${v.id===voice?'selected':''}>${esc(v.name)}${v.gender?' ('+v.gender+')':''}</option>`).join('')}</select></label><p class="muted st-tts-line">${here?"목소리를 고르고 위의 '목소리 종류'를 Azure로 두면 바로 저장돼요.":"목소리를 바꾼 뒤 위의 '목소리 종류'를 Azure로 두고 저장해 주세요."}</p>`:''}
   <div class="toolbar st-azure-key"><input id="azure-key" type="password" autocomplete="off" placeholder="${state.configured?'새 키로 바꾸려면 적어 주세요':'Azure 키 1'}" aria-label="Azure 키">
   <select id="azure-region" aria-label="Azure 지역">${state.regions.map(([id,name])=>`<option value="${id}" ${id===state.region?'selected':''}>${esc(name)} (${id})</option>`).join('')}</select>
   <button type="button" id="azure-save">키 저장·확인</button>${state.configured?'<button type="button" id="azure-remove">키 지우기</button>':''}</div>
   <p id="azure-status" class="muted" role="status" aria-live="polite"></p>
   <details class="azure-guide st-fold"><summary>Azure 키 만드는 방법 (10분, 한 번만)</summary><ol>
    <li>인터넷 창에서 <b>portal.azure.com</b>에 들어가 Microsoft 계정으로 로그인해요. 처음이면 계정을 만들어요. 본인 확인용으로 카드 등록을 요구할 수 있어요.</li>
    <li>맨 위 검색창에 <b>Speech</b>(또는 <b>음성 서비스</b>)를 적고 <b>음성 서비스</b> → <b>만들기</b>를 눌러요.</li>
    <li>이렇게 골라요 — 구독: 기본값 · 리소스 그룹: <b>새로 만들기</b>(예: munchkin) · 지역: <b>Korea Central</b> · 이름: 아무거나(예: munchkin-tts) · 가격 책정 계층: <b>Free F0</b></li>
    <li><b>검토 + 만들기</b> → <b>만들기</b>. 1~2분 뒤 <b>리소스로 이동</b>을 눌러요.</li>
    <li>왼쪽 메뉴 <b>키 및 엔드포인트</b>에서 <b>키 1</b>을 복사하고, <b>위치/지역</b>을 확인해요.</li>
    <li>아래 칸에 키를 붙여 넣고 같은 지역(Korea Central이면 "한국 중부")을 고른 뒤 <b>키 저장·확인</b>을 눌러요.</li>
    <li>위에서 목소리 종류를 <b>Azure</b>로 바꾸고, 목소리를 고른 뒤 ${here?'위의 <b>시험 재생</b>으로 들어 보세요.':'저장해요. "후원 읽어 주기(TTS)" 탭의 <b>시험 재생</b>으로 들어 보세요.'}</li>
   </ol><p class="muted">F0 등급은 달마다 약 50만 글자까지 요금 없이 쓸 수 있어요. 다 쓰면 요금이 나가지 않고 그달에는 멈추며, 그동안 ${here?'MUMU Studio는':'먼치킨은'} Windows 목소리로 읽어요. 키는 비밀번호처럼 다른 사람에게 보여 주지 마세요.</p></details>`;
  const note=box.querySelector('#azure-status');
  box.querySelector('#azure-save').onclick=async e=>{
   const key=box.querySelector('#azure-key').value.trim();if(!key){note.textContent='Azure 키를 적어 주세요.';return;}
   e.currentTarget.disabled=true;note.textContent='Azure에 연결해 키를 확인하고 있어요…';
   try{const next=await api('tts/azure',{key,region:box.querySelector('#azure-region').value});render(next);box.querySelector('#azure-status').textContent=`키를 확인했어요. 한국어 목소리 ${next.voices.length}개를 쓸 수 있어요.`;}
   catch(error){note.textContent=error.message;e.currentTarget.disabled=false;}
  };
  // 키 지우기는 두 번 눌러 확인한다(5초 안에 한 번 더).
  box.querySelector('#azure-remove')?.addEventListener('click',async e=>{const button=e.currentTarget;if(Date.now()-sure>5000){sure=Date.now();button.textContent='한 번 더 누르면 지워요';note.textContent='키를 지우면 Windows 목소리로 읽어요.';setTimeout(()=>{if(button.isConnected&&Date.now()-sure>=5000)button.textContent='키 지우기';},5100);return;}sure=0;try{render(await api('tts/azure',{remove:true}));}catch(error){note.textContent=error.message;}});
 };
 try{render(await api('tts/azure'));}catch(error){box.innerHTML=`<p class="error">${esc(error.message)}</p>`;}
}
// 고급 목소리(Supertonic 3) 칸. 목소리 고르기는 data-setting 이라 다른 TTS 설정과 함께 저장된다.
// 받기는 엔진이 뒤에서 하고, 이 칸은 1초마다 진행을 묻는다(받는 동안만).
const MB=n=>Math.round((Number(n)||0)/1048576);
async function installSupertonic(box,{api,getSettings,here=false}){
 if(!box)return;
 let timer=null,sure=0;
 const render=state=>{
  clearTimeout(timer);timer=null;if(!box.isConnected)return;
  const voice=getSettings()?.stVoice||'F2',pct=state.total?Math.min(100,Math.floor(state.done/state.total*100)):0;
  // 2026-11-07 화면 정리: 제목은 효과음·TTS 화면의 접는 칸 이름이 대신한다. 받았으면 목소리 고르기 + [지우기]를 한 줄에, 사용 조건은 작게 맨 아래.
  box.innerHTML=`<p class="muted st-tts-line">${state.installed?'<span class="calm-tag ok">받아 두었어요</span> ':''}한국 회사 Supertone이 만든 목소리(Supertonic 3)예요. 소리는 이 PC 안에서만 만들어서 채팅 내용이 밖으로 나가지 않아요.${state.installed?'':` 처음 한 번 목소리 파일(약 ${MB(state.total)}MB)을 받아야 해요.`}</p>
   ${state.installed?`<div class="st-tts-row"><label class="field"><span>목소리</span><select data-setting="donationTtsSettings.stVoice" aria-label="고급 목소리">${state.voices.map(v=>`<option value="${esc(v.id)}" ${v.id===voice?'selected':''}>${esc(v.name)}</option>`).join('')}</select></label><button type="button" id="st-remove">목소리 파일 지우기</button></div><p class="muted st-tts-line">${here?'목소리를 고르고 위의 ‘목소리 종류’를 <b>고급 목소리</b>로 두면 바로 저장돼요. 위의 <b>시험 재생</b>으로 들어 보세요.':'목소리를 고른 뒤 위의 ‘목소리 종류’를 <b>고급 목소리</b>로 두고 저장해요. ‘후원 읽어 주기(TTS)’ 탭의 <b>시험 재생</b>으로 들어 보세요.'}</p>`:''}
   ${state.downloading?`<p role="status" aria-live="polite"><b>받는 중 ${pct}%</b> · ${MB(state.done)} / ${MB(state.total)}MB · 다 받을 때까지 ${here?'MUMU Studio를':'먼치킨을'} 켜 두세요.</p><progress class="st-progress" max="100" value="${pct}"></progress>`:''}
   ${state.error&&!state.downloading?`<p class="error">${esc(state.error)}</p>`:''}
   ${state.installed||state.downloading?'':`<div class="toolbar"><button type="button" class="primary" id="st-install">목소리 받기 (약 ${MB(state.total)}MB)</button></div>`}
   <p id="st-note" class="muted" role="status" aria-live="polite"></p>
   <p class="muted st-tts-small"><small>사용 조건: Supertone 의 OpenRAIL-M 라이선스(${here?'MUMU Studio':'먼치킨'} 설치 폴더의 licenses\\supertonic). 기계가 만든 목소리이고, 다른 사람인 척하거나 남을 해치는 데 쓰면 안 돼요.</small></p>`;
  box.querySelector('#st-install')?.addEventListener('click',async e=>{e.currentTarget.disabled=true;try{render(await api('tts/supertonic',{action:'install'}));}catch(error){box.querySelector('#st-note').textContent=error.message;}});
  box.querySelector('#st-remove')?.addEventListener('click',async e=>{const button=e.currentTarget,note=box.querySelector('#st-note');if(Date.now()-sure>5000){sure=Date.now();button.textContent='한 번 더 누르면 지워요';note.textContent='지우면 Windows 목소리로 읽어요. 다시 쓰려면 다시 받아야 해요.';return;}sure=0;try{render(await api('tts/supertonic',{action:'remove'}));}catch(error){note.textContent=error.message;}});
  if(state.downloading)timer=setTimeout(async()=>{try{render(await api('tts/supertonic'));}catch{timer=setTimeout(()=>render(state),3000);}},1000);
 };
 try{render(await api('tts/supertonic'));}catch(error){box.innerHTML=`<p class="error">${esc(error.message)}</p>`;}
}
// 효과음·TTS 화면의 도구: 시험 재생(#tts-tools) · Windows 목소리 확인(#tts-voice-tools) · Azure 키(#tts-azure). 있는 칸에만 붙인다.
// 소리 상태는 화면(core-editor.js)이 watchAudio 하나로 묻고, 여기 paint(data,error)에 넘겨 준다. refresh(): 지금 바로 한 번 더 묻기.
// here: 시험 재생과 목소리 고르기가 한 칸에 있고 바로 저장되는 화면(무무 봇 › 효과음 › 후원 글 읽기) — 안내 글만 그 화면에 맞춘다.
export function installTtsTools({root,api,getSettings,bot=false,refresh=()=>{},here=false}){
 const box=root.querySelector('#tts-tools'),voices=root.querySelector('#tts-voice-tools');
 void installAzure(root.querySelector('#tts-azure'),{api,getSettings,here});
 void installSupertonic(root.querySelector('#tts-supertonic'),{api,getSettings,here});
 if(voices){
  voices.innerHTML='<div class="toolbar st-tts-row"><button type="button" id="tts-voices">Windows 한국어 목소리 확인</button><span id="tts-voice-status" role="status" class="muted"></span></div>';
  voices.querySelector('#tts-voices').onclick=async event=>{
   const button=event.currentTarget,target=voices.querySelector('#tts-voice-status');button.disabled=true;target.textContent='Windows 한국어 목소리를 확인하고 있어요…';
   try{const result=await api('tts/voices');if(voices.isConnected)target.textContent=result.available?'쓸 수 있는 한국어 목소리: '+result.selected:'한국어 목소리가 없어요. Windows 설정 → 시간 및 언어 → 음성에서 한국어 목소리를 더해 주세요.';}
   catch(e){if(voices.isConnected)target.textContent=e.message;}finally{button.disabled=false;}
  };
 }
 let pending=false,requestError=false,running=false;
 if(box){
  // 2026-11-07 화면 정리: [시험 재생] 옆에 결과 한 줄, 그 아래 지금 상태(읽어 주기 켜짐·방금 읽은 글)를 작은 한 덩어리로. 긴 설명은 ⓘ.
  box.innerHTML='<div class="toolbar st-tts-row"><button type="button" class="primary" id="tts-preview">시험 재생</button><span class="calm-tip" data-calm-tip="저장하기 전의 목소리·음량·속도로 &quot;오늘 방송 너무 좋아요!&quot;를 읽어요. 방송 중이면 청취자에게도 들릴 수 있어요." data-calm-label="시험 재생 도움말"></span><span id="tts-test-status" role="status" aria-live="polite" class="muted">시험 재생으로 이 PC에서 소리가 나는지 확인할 수 있어요.</span></div><div class="st-tts-state"><p id="tts-ready" class="muted"></p><p id="tts-recent" class="muted"></p></div>';
  wireCalm(box);
  const button=box.querySelector('#tts-preview'),status=box.querySelector('#tts-test-status');
  button.onclick=async()=>{
   if(pending)return;pending=true;requestError=false;button.disabled=true;status.textContent='시험 목소리를 만들고 있어요…';
   try{const result=await api('tts/preview',{settings:getSettings()});if(box.isConnected)status.textContent=result.message;running=true;}
   catch(e){requestError=true;if(box.isConnected)status.textContent=e.message;}
   finally{pending=false;if(box.isConnected)button.disabled=false;refresh();}
  };
 }
 return{
  // 시험 재생이 도는 동안은 상태를 조금 더 자주 본다.
  busy:()=>pending||running,
  paint(data,error){
   if(!box?.isConnected)return;
   if(error||!data){box.querySelector('#tts-ready').textContent=error?.message||'';return;}
   box.querySelector('#tts-ready').textContent=ttsReadyText(data.tts);
   box.querySelector('#tts-recent').textContent=ttsRecentText(data.tts);
   const preview=data.ttsPreview,button=box.querySelector('#tts-preview'),status=box.querySelector('#tts-test-status');
   running=Boolean(preview&&['generating','queued','delivered','started'].includes(preview.state));
   if(preview&&!pending&&!requestError)status.textContent=preview.message+(preview.state==='ended'?` · 소리가 안 들리면 Windows의 출력 장치와 ${here?'MUMU Studio':'먼치킨'} 앱 음량을 확인해 주세요.`:'');
   button.disabled=pending||running;
  }
 };
}
