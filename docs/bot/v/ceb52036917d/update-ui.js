// 업데이트 칸(봇 프로그램 왼쪽 아래 · 송출 창의 방송 준비). 상태는 본체에 물어본다.
// 묻는 간격: 확인·받는 중·설치 직전에만 1초, 그 밖에는 30초. 직접 설치하는 판(manual)·업데이트가 없는 판(disabled)은 한 번만 묻는다. 창이 가려져 있으면 묻지 않는다.
const FAST = ['checking', 'downloading', 'countdown', 'installing'], SETTLED = ['manual', 'disabled'];
export function setupUpdates() {
  const bridge = window.studioWindow;
  if (!bridge?.update || new URLSearchParams(location.search).has('chatOnly')) return;
  const panel = document.getElementById('updatePanel');
  const banner = document.getElementById('updateBanner');
  const status = document.getElementById('updateStatus');
  const check = document.getElementById('updateCheck');
  const install = document.getElementById('updateInstall');
  const later = document.getElementById('updateLater');
  // 급한 업데이트(2026-11-03, 서명 기록 urgent — 본체가 state.urgent 로 알린다): 받아 둔 동안 띠를 빨갛게 늘 보인다.
  //  방송 중(봇 프로그램 — live)이면 띠의 [지금 설치]를 한 번 누르면 바로 설치한다(띠 글이 봇이 1분쯤 빠진다고 이미 알린다). [나중에]는 그 판의 띠를 접는다.
  const now = document.getElementById('updateNow');
  // 송출(2026-11-23 — 업데이트 컨트롤러 afterLive): 방송 중에 찾은 새 판은 띠에 "방송을 끝내면 바로 업데이트할게요" + [닫기](띠만 접는다 — 방송이 끝나면 그대로 업데이트).
  //  받아 둔 판이 있고 한가하면(busy 아님) 방송 시작 단추 바로 앞에 [새 버전 지금 설치 (약 1분)] — 지금 있는 설치 동작(install). 방송 시작 단추가 없는 화면(봇)에는 만들지 않는다.
  const start = document.getElementById('startButton');
  let readyNow = null;
  if (start && typeof document.createElement === 'function') {
    readyNow = document.createElement('button');
    readyNow.id = 'updateReadyNow'; readyNow.type = 'button'; readyNow.className = 'secondary update-ready-now'; readyNow.hidden = true;
    readyNow.textContent = '새 버전 지금 설치 (약 1분)'; readyNow.title = '업데이트가 준비됐어요. 누르면 설치하고 다시 켜요.';
    start.before(readyNow);
  }
  // 방송 유지 업데이트(송출, 2026-12-18 지원 님 "무무스튜디오 방송중에 업데이트 하면서, 방송 종료는 안될 방법 찾아봐"):
  //  방송 중 업데이트 띠에 [방송 유지하며 업데이트] — 본체가 지금 해도 된다고 알릴 때(state.keepLive)만. 한 번 누르면 무엇이 일어나는지 알리고 10초 안에 한 번 더 눌러야 한다.
  const KEEP_NOTE = "청취자에게는 1~2분 '연결이 잠시 끊겼어요'로 보이고, 방송은 그대로 이어져요.";
  const KEEP_ARMED = '한 번 더 누르면 받아서 설치하고 다시 켜요(1~2분). 스푼 방송은 닫지 않고, 다시 켜지면 같은 방송으로 송출이 이어져요.';
  let keepBtn = null, keepArmedAt = 0;
  if (start && typeof document.createElement === 'function' && typeof later.before === 'function') {
    keepBtn = document.createElement('button');
    keepBtn.id = 'updateKeepLive'; keepBtn.type = 'button'; keepBtn.className = 'secondary'; keepBtn.hidden = true;
    keepBtn.textContent = '방송 유지하며 업데이트'; keepBtn.title = KEEP_NOTE;
    later.before(keepBtn);
  }
  const laterText = later.textContent;
  // 접은 판: 급한 업데이트 띠와 "방송을 끝내면" 띠는 따로 접는다(고침 1회차 M7 — 같은 판이 급한 판이 되면 빨간 띠는 보인다)
  // onAir: 송출 창이 상태를 그릴 때마다 보내는 알림(app.js 'jun-input-status')으로 본 방송 중 — [지금 설치]를 30초 묻기를 기다리지 않고 숨긴다(M1)
  let polling = false, timer = null, phase = '', stopped = false, live = false, armedAt = 0, folded = '', foldedNotice = '', urgentVersion = '', noticeVersion = '', onAir = false, lastState = null;
  // 방송 중 설치(봇 프로그램 — 본체가 live 를 알린다, 2026-10-16): 한 번 누르면 무엇이 일어나는지 알리고, 10초 안에 한 번 더 눌러야 설치한다.
  const LIVE_WARN = '방송 중이에요. 설치하는 1분쯤 봇이 방송에서 빠져요. 그동안 온 채팅·후원은 봇이 받지 못해요(통장·애청지수에 안 들어가요). 설치하려면 한 번 더 눌러 주세요.';
  const installText = install.textContent;
  panel.hidden = false;
  const hidden = () => document.visibilityState === 'hidden';
  let back,baseNotice,returning=false;
  const render = state => {
    if(state.rollbackBase&&!back){
      back=document.createElement('button');
      back.type='button';back.disabled=true;back.textContent='되돌릴 이전 버전이 없어요';
      baseNotice=document.createElement('small');
      baseNotice.textContent='처음 설치한 버전이라 되돌릴 버전이 없어요.';
      install.after(back);back.after(baseNotice);
    }
    if(state.rollbackVersion&&!back){
      back=document.createElement('button');
      back.type='button';back.textContent='이전 버전으로 되돌리기';
      back.title=state.rollbackVersion+' 설치 전 지금 기록을 백업해요.';
      back.addEventListener('click',async()=>{
        if(returning||back.hidden||back.disabled)return;
        returning=back.disabled=true;
        status.textContent='기록을 먼저 백업하고 이전 버전을 준비해요.';
        try{status.textContent=(await bridge.update('rollback')).message;}
        catch{status.textContent='이전 버전을 설치하지 못했어요. [이전 버전으로 되돌리기]를 한 번 더 눌러 주세요.';}
        finally{returning=back.disabled=false;}
      });
      install.after(back);
    }
    if(back&&(state.rollbackVersion||baseNotice||state.live!==undefined))back.hidden=state.live===true||state.busy===true||onAir;
    if(baseNotice)baseNotice.hidden=back.hidden;
    if(back)back.disabled=!!baseNotice||returning||state.busy===true||state.live===true||['checking','downloading','installing'].includes(state.phase);
    if(returning)return;
    live = state.live === true && ['ready','countdown'].includes(state.phase);
    if (!live) armedAt = 0;
    install.textContent = live ? (armedAt ? '한 번 더 눌러 지금 설치' : '방송 중에 설치') : installText;
    // manual: 이 프로그램은 새 버전을 직접 설치해요(개인용 봇 프로그램. 송출 프로그램은 2026-10-09부터 자동 업데이트). 오류가 아니라 안내라서 확인 단추를 숨긴다.
    // 칸에 data-manual-line 이 있으면(봇 프로그램) 그 한 줄만 보이고, 본체가 준 긴 안내는 마우스를 올리면 보인다.
    const manual = state.phase === 'manual', line = manual ? panel.dataset?.manualLine : '';
    phase = state.phase || '';
    if (panel.dataset) panel.dataset.phase = phase;
    status.textContent = line || (state.version && !manual ? `새 버전 ${state.version} · ` : '') + (live && armedAt ? LIVE_WARN : state.message);
    if (line) { status.title = state.message; panel.open = true; }
    check.disabled = ['disabled','checking','downloading','countdown','installing','manual'].includes(state.phase);
    check.hidden = ['ready','countdown','manual'].includes(state.phase);
    install.hidden = !['ready','countdown'].includes(state.phase);
    const urgent = state.urgent === true && ['ready','countdown'].includes(state.phase);
    urgentVersion = urgent ? state.version || '' : '';
    const afterLive = state.phase === 'available' && state.afterLive === true;
    // 방송 유지하며 업데이트(송출): 방송 중에 찾은 판·받아 둔 판 둘 다. 본체가 keepLive 를 알릴 때만(안정된 송출 중).
    const keep = Boolean(keepBtn) && state.keepLive === true && (afterLive || state.phase === 'ready');
    if (!keep) keepArmedAt = 0;
    noticeVersion = afterLive || keep ? state.version || '' : '';
    const show = ['downloading','countdown','installing'].includes(state.phase) || (urgent && folded !== state.version) || ((afterLive || keep) && foldedNotice !== state.version);
    banner.hidden = !show;
    banner.classList?.toggle('urgent', urgent);
    document.getElementById('updateBannerText').textContent = keep && keepArmedAt ? KEEP_ARMED
      : afterLive || keep ? `새 버전${state.version ? `(${state.version})` : ''}이 나왔어요. ${state.message}${keep && state.keepFailed !== true ? ' ' + KEEP_NOTE : ''}`
      : (urgent && state.phase === 'ready' && state.version ? `새 버전 ${state.version} · ` : '') + state.message + (state.phase === 'downloading' ? ` (${state.progress}%)` : '');
    if (keepBtn) { keepBtn.hidden = !keep; keepBtn.textContent = keepArmedAt ? '한 번 더 눌러 업데이트' : '방송 유지하며 업데이트'; }
    if (now) now.hidden = !(urgent && live);
    later.hidden = state.phase === 'installing';
    later.textContent = afterLive || keep ? '닫기' : laterText;
    lastState = state; paintReady();
  };
  const paintReady = () => { if (readyNow) readyNow.hidden = !(lastState?.phase === 'ready' && lastState.busy === false && !onAir); };
  // 송출 창의 상태 알림(본체 isBroadcastBusy 와 같은 기준 — 시작 중 · 방송 번호 · 시작/방송/종료 중 · 실패)
  window.addEventListener?.('jun-input-status', (event) => {
    const s = event?.detail, b = s?.broadcast;
    const now = Boolean(s?.independent?.live?.busy || s?.startInProgress || b?.liveId || ['starting', 'streaming', 'stopping', 'failed'].includes(b?.state));
    if (now !== onAir) { onAir = now; if(back)back.hidden=onAir||lastState?.live===true; paintReady(); }
  });
  const schedule = () => {
    clearTimeout(timer);
    if (stopped || SETTLED.includes(phase) || hidden()) return;
    timer = setTimeout(poll, FAST.includes(phase) ? 1000 : 30000);
  };
  const action = async name => {
    try { render(await bridge.update(name)); }
    catch { status.textContent = '업데이트 상태를 확인하지 못했어요. 지금 버전은 계속 쓸 수 있어요.'; }
    schedule();
  };
  check.addEventListener('click', () => { void action('check'); });
  install.addEventListener('click', () => {
    if (live && !(armedAt && Date.now() - armedAt < 10000)) {
      armedAt = Date.now(); panel.open = true;
      install.textContent = '한 번 더 눌러 지금 설치'; status.textContent = LIVE_WARN;
      setTimeout(() => { if (armedAt && Date.now() - armedAt >= 10000) { armedAt = 0; void poll(); } }, 10100);
      return;
    }
    armedAt = 0; void action('install');
  });
  later.addEventListener('click', () => {
    // 방송을 끝내면 업데이트한다는 띠는 접기만 한다(업데이트를 미루지 않는다)
    if (noticeVersion) { foldedNotice = noticeVersion; banner.hidden = true; return; }
    if (urgentVersion) { folded = urgentVersion; banner.hidden = true; } void action('later');
  });
  now?.addEventListener('click', () => { armedAt = 0; void action('install'); });
  keepBtn?.addEventListener('click', () => {
    if (keepBtn.hidden) return;
    if (!(keepArmedAt && Date.now() - keepArmedAt < 10000)) {
      keepArmedAt = Date.now();
      keepBtn.textContent = '한 번 더 눌러 업데이트'; document.getElementById('updateBannerText').textContent = KEEP_ARMED;
      setTimeout(() => { if (keepArmedAt && Date.now() - keepArmedAt >= 10000) { keepArmedAt = 0; void poll(); } }, 10100);
      return;
    }
    keepArmedAt = 0; keepBtn.hidden = true; void action('install-live');
  });
  readyNow?.addEventListener('click', () => { armedAt = 0; void action('install'); });
  // 본체가 업데이트 단계가 바뀌었다고 알리면(송출 — 15초 세기가 30초 묻기 사이에 묻히지 않게) 바로 다시 묻는다
  bridge.onUpdate?.(() => { void poll(); });
  async function poll() {
    if (polling || stopped) return;
    polling = true;
    try { await action('status'); } finally { polling = false; }
  }
  void poll();
  document.addEventListener?.('visibilitychange', () => { if (!hidden() && !SETTLED.includes(phase)) void poll(); });
  window.addEventListener('pagehide', () => { stopped = true; clearTimeout(timer); }, {once:true});
}
