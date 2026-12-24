// 송출 창 빨간 띠(2026-10-09 송출 끊김 점검): 방송 중 소리·입력에 문제가 생기면 엔진이 일(alerts.active)을 알려 주고, 여기서 크게 보여 준다.
// 이 프로그램은 스푼 방송을 스스로 닫지 않는다(입력·송출이 끊기면 방송은 열어 둔 채 저절로 다시 잇는다). 닫는 것은 DJ만 — 띠의 "방송 닫기".
//  · error(빨강): 입력 끊김·송출 다시 연결 중·스푼에서 방송이 끝남·엔진이 다시 켜짐 — 새 일이 생길 때 한 번 짧은 알림 소리(설정으로 끄기)
//  · warn(노랑): 15초째 소리가 없음·입력 장치를 바꿔 이어 감 — 소리 없음
// 작업 표시줄 깜박임·Windows 알림은 본체가 맡는다(studio-side.cjs alert). 같은 일은 띠 글만 고쳐 쓴다(소리·알림을 되풀이하지 않는다).
export const ALERT_ACTIONS = Object.freeze({stop: '방송 종료', resume: '같은 방송 이어서 송출하기', recover: '연결 다시 잇기', login: '송출 계정 로그인'});
// 2026-11-17 UI 검토 S9: 띠는 한 줄(약 44px — 맨 위 줄이 크게 밀리지 않게). 끊긴 까닭이 될 만한 것 한 줄·바로 할 일("소리 확인")을 앞에, "방송 종료"는 오른쪽 끝 작은 단추로.
//  11/14 실제 일: DJ PC 크롬에 방송 탭 5개 → CPU 가 바빠 청취자에게 소리가 끊김 · DJ가 봇의 "다시 연결"을 세 번 눌렀다(봇 채팅 연결이지 방송 소리가 아니다).
export const CHECK_LABEL = '소리 확인';
export const CAUSE_HINT = 'PC가 바쁘면(크롬 방송 탭 등) 소리가 끊길 수 있어요.';
// 2026-11-19 자동 오류 보고(DJ PC 마이크가 20초 사라짐): 엔진이 마이크를 못 열어 끊긴 것으로 본 송출 끊김(audio-retry.mjs createOutageCause)이면 까닭 한 줄도 마이크
export const MIC_HINT = '마이크 USB 선이 잘 꽂혀 있는지 확인해 주세요.';
const micDrop = (r) => r.kind === 'audio' && r.title.startsWith('마이크');
// 잠깐 끊김 안심 글(2026-11-23 "알려진 문제" 알림 — 사용자 "안내글 … 간단 명료하게"): 저절로 다시 잇는 끊김(소리 송출 다시 연결 중 · 송출 계정 연결 다시 잇는 중)이면
//  [자세히]에 한 줄. 원인은 띠에서 단정하지 않는다(그 DJ 인터넷일 수도 있다). 같은 종류의 "스푼 서버 문제" 알림(notice-popup.js — 접수 봇이 여러 DJ 보고로 판단)이
//  지금 떠 있으면 한 줄 더. 마이크 탓(USB 선)·로그아웃(다시 로그인해야 함)은 저절로 돌아오지 않아 넣지 않는다.
export const CALM_TEXT = '보통 몇 초 안에 저절로 돌아와요.', SPOON_TEXT = '스푼 서버 문제로 보여요.';
const shortDrop = (r) => (r.kind === 'audio' && r.title.startsWith('소리 송출이 끊겼어요')) || (r.kind === 'session' && r.title.startsWith('송출 계정 연결이 끊겼어요'));
// 소리에 관한 일(소리 확인 단추를 보인다) · 끊긴 까닭 한 줄을 보일 일(송출·입력 끊김)
const SOUND_KINDS = Object.freeze(['audio', 'input', 'quiet', 'pcQuiet', 'pcLoop', 'inputNote', 'loud']), CAUSE_KINDS = Object.freeze(['audio', 'input']);
// 방송 지난 시간 "00:12:34"(맨 위 줄 오른쪽 끝 "방송 중 · 00:12:34", app.js). 시작 시각을 모르면 빈 글.
export function liveElapsed(startedAt, now = Date.now()) {
  const at = Number(startedAt);
  if (!Number.isFinite(at) || at <= 0) return '';
  const s = Math.max(0, Math.floor((now - at) / 1000)), two = (n) => String(n).padStart(2, '0');
  return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}
// 띠에 보일 줄과 단추(화면 없이 시험할 수 있게 따로 둔다)
// extra(2026-10-11): 본체가 바로 넣는 줄 — 엔진이 멈춰 /api/status 가 답하지 않을 때도 보여야 하는 것(방송 엔진이 답하지 않아요 등, studio-side.cjs mainAlert)
// spoonKinds(2026-11-23): 지금 떠 있는 "스푼 서버 문제" 알림의 종류(notice-popup.js window.junNoticeKinds)
export function alertView(state, extra = [], spoonKinds = []) {
  const active = Array.isArray(state?.alerts?.active) ? state.alerts.active : [];
  const b = state?.broadcast || {};
  const row = (a) => ({id: String(a.id), kind: String(a.kind), level: a.level === 'warn' ? 'warn' : 'error', title: String(a.title || ''), body: String(a.body || '')});
  // 접힌 띠는 첫 줄만 보인다 → 가장 급한 일이 첫 줄(2026-11-17 최종 검토): 소리 끊김(error·audio/input) → 다른 error → warn. 같은 급은 들어온 차례 그대로(sort 는 안정 정렬).
  const rank = (r) => r.level !== 'error' ? 2 : CAUSE_KINDS.includes(r.kind) ? 0 : 1;
  // 같은 종류의 "스푼 서버 문제" 알림이 떠 있는 끊김 줄(고침 1회차 M3): 그 줄의 "인터넷 연결을 확인해 주세요." 와 PC 바쁨 까닭 줄은 빼서 간단 명료하게
  const spoon = (r) => shortDrop(r) && Array.isArray(spoonKinds) && spoonKinds.includes(r.kind);
  const tidy = (r) => (spoon(r) ? {...r, body: r.body.replace(/\s*인터넷 연결을 확인해 주세요\./, '').trim()} : r);
  const rows = [...(Array.isArray(extra) ? extra : []).map(row), ...active.map(row)].map(tidy).sort((a, b) => rank(a) - rank(b));
  const spoonNow = rows.some(spoon);
  const live = b.state === 'streaming';
  return {
    rows, hidden: !rows.length && !b.resumable,
    // 입력·송출이 끊겨 다시 잇는 중이면 DJ가 직접 닫을 수 있게(확인을 한 번 받는다)
    stop: live && rows.some((r) => r.level === 'error' && ['audio', 'input'].includes(r.kind)),
    resume: b.state === 'failed' && b.resumable === true,
    // 송출 계정 연결이 끊김·채팅 소식이 안 옴(2026-10-11): 띠에서 바로 "연결 복구"·"송출 계정 로그인"
    recover: rows.some((r) => ['session', 'events'].includes(r.kind)),
    login: rows.some((r) => r.kind === 'session'),
    // 소리 확인(소리 칸 열기)·끊긴 까닭 한 줄(2026-11-17 S9)
    check: rows.some((r) => SOUND_KINDS.includes(r.kind)),
    cause: rows.some(micDrop) ? MIC_HINT : spoonNow ? '' : rows.some((r) => CAUSE_KINDS.includes(r.kind)) ? CAUSE_HINT : '',
    calm: rows.some(shortDrop) ? [CALM_TEXT, ...(spoonNow ? [SPOON_TEXT] : [])].join('\n') : '',
    sound: state?.alerts?.sound !== false,
    level: rows.some((r) => r.level === 'error') ? 'error' : 'warn'
  };
}
// 본체가 넣는 줄(window.junMainAlert): {id, kind, level, title, body} 이면 넣거나 고치고, {id, resolved:true} 면 뺀다. → 바뀌었으면 true
export function applyMainAlert(map, message) {
  if (!message || typeof message.id !== 'string' || !message.id) return false;
  if (message.resolved) return map.delete(message.id);
  map.set(message.id, {id: message.id, kind: String(message.kind || 'main'), level: message.level === 'warn' ? 'warn' : 'error', title: String(message.title || '').slice(0, 200), body: String(message.body || '').slice(0, 400)});
  while (map.size > 10) map.delete(map.keys().next().value);
  return true;
}
// 새로 생긴 error 일(처음 보는 id)이 있는가 → 알림 소리
export function newErrors(rows, seen) {
  const fresh = rows.filter((r) => r.level === 'error' && !seen.has(r.id));
  for (const r of rows) seen.add(r.id);
  if (seen.size > 200) for (const id of [...seen].slice(0, seen.size - 200)) seen.delete(id);
  return fresh.length > 0;
}
// 짧은 알림 소리(두 번 "띵띵"). 이 PC 스피커로만 나고 방송에는 나가지 않는다(엔진이 아니라 송출 창 화면이 낸다).
export function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
    const ctx = beep.ctx ||= new Ctx(), t = ctx.currentTime;
    void ctx.resume?.();
    for (const [at, freq] of [[0, 880], [0.22, 660]]) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = freq; gain.gain.setValueAtTime(0.0001, t + at); gain.gain.exponentialRampToValueAtTime(0.25, t + at + 0.02); gain.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.18);
      osc.connect(gain).connect(ctx.destination); osc.start(t + at); osc.stop(t + at + 0.2);
    }
  } catch {}
}
export function setupLiveAlerts({api, confirmAction = async () => true, render = () => {}, play = beep, checkSound = () => window.dispatchEvent(new CustomEvent('jun-studio-reveal', {detail: {section: 'soundMeterSection'}}))} = {}) {
  const box = document.getElementById('liveAlerts'); if (!box) return () => {};
  // 한 줄 띠(2026-11-17 S9): [⚠ 무슨 일 · 까닭 한 줄] [소리 확인] [연결 다시 잇기] [자세히] [방송 종료]. "자세히"를 누르면 모든 줄·본문·알림 소리 설정을 펼친다.
  const main = document.createElement('div'); main.className = 'live-alerts-main';
  const list = document.createElement('div'); list.className = 'live-alerts-list';
  const cause = document.createElement('p'); cause.className = 'live-alerts-cause'; cause.hidden = true;
  main.append(list, cause);
  const actions = document.createElement('div'); actions.className = 'live-alerts-actions';
  const mk = (cls, text) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; return b; };
  const check = mk('secondary live-alerts-check', CHECK_LABEL); check.hidden = true; check.title = '소리 칸을 열어 마이크·PC 소리가 들어오는지 봐요.';
  // 방송 종료는 오른쪽 끝 작은 단추(빨간 글 — 누르면 한 번 묻는다). 맨 앞에 두면 당황한 DJ가 유일한 단추로 누르기 쉬웠다.
  const stop = mk('stop', ALERT_ACTIONS.stop);
  const resume = mk('live', ALERT_ACTIONS.resume);
  const recover = mk('secondary', ALERT_ACTIONS.recover); recover.hidden = true; recover.title = '송출 계정·채팅 연결을 다시 이어요(방송 소리와는 따로예요).';
  const login = mk('secondary', ALERT_ACTIONS.login); login.hidden = true;
  const more = mk('quiet live-alerts-more', '자세히'); more.setAttribute('aria-expanded', 'false');
  const soundLabel = document.createElement('label'); soundLabel.className = 'live-alerts-sound';
  const sound = document.createElement('input'); sound.type = 'checkbox'; soundLabel.append(sound, ' 알림 소리');
  const note = document.createElement('p'); note.className = 'live-alerts-note'; note.setAttribute('role', 'status');
  // 잠깐 끊김 안심 글([자세히]를 펼쳤을 때만 — CALM_TEXT)
  const calm = document.createElement('p'); calm.className = 'live-alerts-calm'; calm.hidden = true;
  main.append(calm);
  actions.append(check, resume, recover, login, more, stop);
  box.append(main, actions, soundLabel, note);
  const seen = new Set();
  let busy = false, open = false;
  // 본체가 바로 넣는 줄(엔진이 멈춰 상태를 못 받을 때도 보이게, 2026-10-11): 마지막 상태로 다시 그린다.
  const mainRows = new Map(); let last = null, paint = () => {};
  window.junMainAlert = (message) => { if (applyMainAlert(mainRows, message)) paint(last); };
  more.addEventListener('click', () => { open = !open; paint(last); });
  // "스푼 서버 문제" 알림 종류가 바뀌면(notice-popup.js) 다시 그린다
  window.addEventListener?.('jun-notices', () => { if (last) paint(last); });
  check.addEventListener('click', () => { try { checkSound(); } catch {} });
  recover.addEventListener('click', async () => {
    if (!window.studioWindow?.recoverConnection) return;
    recover.disabled = true; note.textContent = '송출 계정 연결을 다시 잇는 중이에요…';
    try { const r = await window.studioWindow.recoverConnection(); note.textContent = r?.ok ? '다시 잇는 중이에요. 연결되면 띠가 사라져요.' : r?.reason === 'login-required' ? '송출 계정 로그인 창에서 다시 로그인해 주세요.' : r?.reason === 'cooldown' ? '조금 전에 눌렀어요. 잠시 뒤에 다시 눌러 주세요.' : r?.reason === 'livecall' ? '라콜 방송 중에는 스푼 화면을 다시 불러오지 않아요(방송이 끊겨요).' : '지금은 다시 잇지 못했어요. 잠시 뒤 다시 눌러 주세요.'; }
    catch (error) { note.textContent = error.message; } finally { recover.disabled = false; }
  });
  login.addEventListener('click', async () => { try { await window.studioWindow?.openLogin?.(); } catch (error) { note.textContent = error.message; } });
  stop.addEventListener('click', async () => {
    if (busy) return;
    const liveId = last?.program === 'studio' && !last.features?.embedded ? last.broadcast?.liveId : null;
    busy = true; stop.disabled = true;
    try {
      if (!await confirmAction('스푼 방송을 닫을까요?\n프로그램이 계속 다시 연결하고 있어요. 닫으면 청취자 방송이 끝나요.', ALERT_ACTIONS.stop)) return;
      note.textContent = '방송을 닫는 중이에요…';
      render(await api(liveId ? '/api/stop?liveId='+liveId : '/api/stop', {method:'POST',body:'{}'}));
      note.textContent = '';
    } catch (error) { note.textContent = `닫지 못했어요: ${error.message}`; }
    finally { busy = false; stop.disabled = false; }
  });
  resume.addEventListener('click', async () => {
    if (busy) return; busy = true; resume.disabled = true; note.textContent = '같은 방송에 다시 붙는 중이에요…';
    try { render(await api('/api/broadcast/resume', {method: 'POST', body: '{}'})); note.textContent = ''; } catch (error) { note.textContent = error.message; }
    finally { busy = false; resume.disabled = false; }
  });
  sound.addEventListener('change', async () => {
    try { render(await api('/api/studio-alerts', {method: 'POST', body: JSON.stringify({sound: sound.checked})})); } catch (error) { note.textContent = error.message; }
  });
  paint = (state) => {
    last = state;
    const view = alertView(state, [...mainRows.values()], Array.isArray(window.junNoticeKinds) ? window.junNoticeKinds : []);
    // 지금 view 를 알린다(2026-11-20 송출 화이트 갤러리 P10): 윗줄 ON AIR 등 옆 꼬리 · 소리 탭 "!" 가 띠와 같은 view 만 쓴다(엔진이 멈췄을 때 본체가 넣은 줄도 같이).
    try { window.junAlertView = view; window.dispatchEvent(new CustomEvent('jun-alert-view', {detail: view})); } catch {}
    box.hidden = view.hidden; box.dataset.level = view.level;
    if (view.hidden) open = false;
    box.dataset.open = open ? '1' : '0';
    if (document.activeElement !== sound) sound.checked = view.sound;
    // 접었을 때는 첫 줄만(제목 + 본문은 말줄임 — 전체 글은 마우스를 올리면), 펼치면 모든 줄
    // 송출 프로그램(화이트 갤러리, 2026-11-20 과제 8)에서만 줄에 종류를 적는다 — 줄 앞 그림(마이크 빗금 · 와이파이 …)을 CSS 가 고른다(wg-studio-frame.css 6절). 통합판 · 봇은 그대로.
    const wg = document.body?.dataset?.program === 'studio';
    list.replaceChildren(...view.rows.map((r, i) => { const row = document.createElement('div'); row.className = 'live-alert'; row.dataset.level = r.level; if (wg) row.dataset.kind = r.kind; row.hidden = !open && i > 0; const t = document.createElement('strong'); t.textContent = r.title; row.append(t); if (r.body) { const p = document.createElement('span'); p.textContent = r.body; row.append(p); } row.title = [r.title, r.body].filter(Boolean).join('\n'); return row; }));
    const extra = view.rows.length - 1;
    cause.hidden = !view.cause; cause.textContent = view.cause;
    calm.hidden = !(open && view.calm); calm.textContent = view.calm;
    more.textContent = open ? '접기' : extra > 0 ? `자세히 (+${extra})` : '자세히'; more.setAttribute('aria-expanded', String(open));
    more.hidden = !view.rows.length;
    soundLabel.hidden = !open;
    stop.hidden = !view.stop; resume.hidden = !view.resume; check.hidden = !view.check;
    recover.hidden = !(view.recover && window.studioWindow?.recoverConnection); login.hidden = !(view.login && window.studioWindow?.openLogin);
    if (newErrors(view.rows, seen) && view.sound) play();
  };
  return paint;
}
