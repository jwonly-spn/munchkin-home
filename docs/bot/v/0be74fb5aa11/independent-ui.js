const section = document.createElement('section');
section.className = 'card';
section.innerHTML = `<details id="independentPanel" open><summary><strong>앱 내 Spoon 로그인</strong> · 확장 프로그램 없이 연결</summary>
<p class="hint">팬 공개 · 시험 계정 한 명 · 그냥 수다 토픽 · 다시듣기 끔. 이번 시험은 소리 송출과 종료만 확인하며, 채팅과 배경은 기존 방송 화면에서 이용하세요.</p>
<div class="row"><button id="ownAutoConnect">Spoon 로그인 열기</button></div>
<p class="hint">앱 안에서 Spoon에 로그인하세요. 로그인 상태는 이 앱에 유지됩니다. 로그인 창을 닫아도 연결은 유지됩니다.</p>
<details hidden><summary>이전 확장 연결</summary><div class="row"><button id="ownCodeButton" class="secondary">시험 연결 코드 발급</button><input id="ownCode" aria-label="시험 연결 코드" readonly><button id="ownCopy" class="secondary">복사</button></div></details>
<p id="ownStatus" role="status"></p>
<label for="ownTitle">시험 방송 제목</label><input id="ownTitle" value="전용 송출 시험" maxlength="20">
<label for="ownQuery">초대할 시험 계정</label><div class="row"><input id="ownQuery" value="두부봇"><button id="ownSearch" class="secondary">검색</button></div>
<select id="ownFan" aria-label="초대 계정 선택"><option value="">검색 후 계정을 선택하세요</option></select>
<label for="ownDevice">DSP 루프백 오디오 입력</label><div class="row"><select id="ownDevice"><option value="">장치를 확인해 주세요</option></select><button id="ownDevices" class="secondary">장치 확인</button></div>
<div class="row"><button id="ownStart" disabled>팬 공개 시험 시작</button><button id="ownStop" class="secondary" disabled>시험 방송 종료</button></div>
<p id="ownMessage" class="hint" role="status"></p></details>`;
document.getElementById('accountSection').before(section);
const el = id => document.getElementById(id);
let state = null, busy = false;
const api = async (action,body={}) => {
  const response = await fetch('/api/independent/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data = await response.json(); if (!response.ok) throw new Error(data.error || '요청 실패'); return data;
};
const labels = {idle:'시험 대기',checking:'오디오·로그인 확인 중',creating:'방송 생성 중',connecting:'오디오 연결 중',streaming:'시험 송출 중',stopping:'방송 종료 확인 중',unknown:'방송 상태 확인 필요',recovery:'종료 확인 필요'};
function render() {
  if (!state) return;
  if (state.live.busy) el('independentPanel').open = true;
  document.body.classList.toggle('independent-open',el('independentPanel').open);
  el('ownStatus').textContent = `${state.connected ? state.account.nickname+' · 연결됨' : '앱 내 Spoon 로그인 대기'} · ${labels[state.live.phase] || state.live.phase}${state.live.liveId ? ' · 방송 '+state.live.liveId : ''}${state.live.error ? ' · '+state.live.error : ''}`;
  el('ownStart').disabled = busy || !state.connected || state.live.busy || !el('ownFan').value || !el('ownDevice').value;
  el('ownStop').disabled = !state.live.busy;
  for (const id of ['ownTitle','ownQuery','ownSearch','ownFan','ownDevice','ownDevices']) el(id).disabled = busy || state.live.busy;
}
async function refresh() { try { state = await api('status'); render(); } catch {} }
function action(id,callback) { el(id).addEventListener('click',async()=>{ if (busy && id !== 'ownStop') return; busy = true; render(); try { await callback(); } catch(error) { el('ownMessage').textContent = error.message; } finally { busy=false; await refresh(); } }); }
action('ownCodeButton',async()=>{ el('ownCode').value=(await api('code')).code; el('ownMessage').textContent='시험 코드는 5분 동안 한 번 사용할 수 있습니다.'; });
action('ownAutoConnect',async()=>{
  window.open('https://www.spooncast.net/kr/live#studio-in-app','_blank','noopener');
  el('ownMessage').textContent='앱 안에서 Spoon 로그인을 완료하면 자동 연결됩니다. 방송은 시작하지 않습니다.';
});
action('ownCopy',async()=>{ await navigator.clipboard.writeText(el('ownCode').value); el('ownMessage').textContent='시험 연결 코드를 복사했습니다.'; });
action('ownSearch',async()=>{ const {fans}=await api('fans',{query:el('ownQuery').value}); el('ownFan').replaceChildren(new Option('시험 계정을 선택하세요',''),...fans.map(f=>new Option(f.nickname,String(f.id)))); el('ownMessage').textContent=fans.length ? '초대할 계정을 선택하세요.' : '검색 결과가 없습니다.'; });
action('ownDevices',async()=>{ const response=await fetch('/api/devices');const data=await response.json();if(!response.ok)throw new Error(data.error);el('ownDevice').replaceChildren(new Option('입력 장치를 선택하세요',''),...data.devices.map(d=>new Option(d,d))); });
action('ownStart',async()=>{ el('ownMessage').textContent='시험 방송을 준비합니다…';await api('start',{title:el('ownTitle').value,fanId:Number(el('ownFan').value),device:el('ownDevice').value});el('ownMessage').textContent='휴대폰의 초대 계정으로 입장해 소리가 들리는지 확인해 주세요.'; });
action('ownStop',async()=>{ el('ownMessage').textContent='Spoon 방송의 종료를 확인합니다…';await api('stop');el('ownMessage').textContent='시험 방송 종료를 확인했습니다.'; });
for(const id of ['ownFan','ownDevice']) el(id).addEventListener('change',render);
el('independentPanel').addEventListener('toggle',render);
await refresh();setInterval(refresh,2500);
