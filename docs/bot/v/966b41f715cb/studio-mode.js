// 송출 윗줄의 모드 단추 · PC 가 바쁠 때 띠(2026-11-21 PC 모드 10a — 예전 [표준][가벼운 모드] 두 칸, 2026-11-17 Task 2b 를 바꿈):
//  · 윗줄에 단추 하나 "모드: {이름} ▾"(⋯ 메뉴 안이 아니라 늘 보이는 곳). 누르면 모드 목록(pc-mode-ui.js openModeList — 최고·균형·가벼움·초경량, 송출 글).
//    모드는 본체가 지킨다(desktop/pc-mode-side.cjs — window.studioWindow.pcMode / onPcMode). 화면은 본체가 준 status 만 따른다 — 예전 studio:mode 길은 부르지 않는다.
//    방송 중에도 바꿀 수 있고 방송 소리는 건드리지 않는다. 창이 좁으면 "모드:" 글만 접힌다(wg-studio-top.js 접기 낱말 mode) — 단추는 어느 너비에서도 남는다.
//  · 예전 이름(light · lightViewer)은 효과에서 나온다: 자동 박제를 끄는 모드(가벼움·초경량) = light, 시청 화면을 닫는 모드(초경량) = lightViewer 'off'.
//    그 모드일 때 작은 표시(lightNote — 소리 막대 칸 맨 아래, 시청 화면 칸이 없으면 맨 위 이름 옆: studio-layout.js placeModeNote).
//  · 처음 켤 때 진단 안내(pc-mode-ui.js installPcModeUi): 방송 상태를 처음 받은 뒤, 방송 중이 아니고 다른 큰 창이 없을 때 한 번. 방송 중이면 끝난 뒤에 다시 본다.
//    2026-12-19(사용자 "둘 다 예"): DJ 가 모드를 고른 적이 없으면 본체가 처음 진단 때 추천 단계를 저절로 걸고(방송 중이 아닐 때만 — pc-mode-side.cjs autoCheck),
//    안내는 "이 PC 사양에 맞춰 ○○으로 맞췄어요" + [되돌리기]·[다른 단계 고르기]로 뜬다. 고른 적이 있으면 지금처럼 추천만.
//  · 방송 지키기(2026-11-17 P2 — 본체 cpu-watch.cjs): PC 가 꽉 차면(90% 5초) 본체가 '보호'(protect)를 켜 우리 일을 줄인다 —
//    맨 위 상태 표시창 끝에 한 칸 "소리 먼저 지켜요 / PC가 바빠요"(studio-lcd.js paintProtect). 모드는 그대로다(보호는 잠깐 동안의 상태).
//    보호 중에 온 후원의 자동 박제는 건너뛴다 — 처음 건너뛸 때 보호 한 번에 한 번만 짧은 알림(SKIP_NOTICE, 송출 창 아래 알림 — studio-layout.js showToast).
//  · PC 가 오래 바쁠 때(보호가 1분 넘게 이어짐 — busy): 맨 위 노란 띠 + [한 단계 가볍게] [괜찮아요]. 저절로 바꾸지 않는다.
//    [한 단계 가볍게] = 최고사양→고사양→중사양→저사양 한 칸(저사양으로 갈 때는 확인 창 — pc-mode-ui.js chooseMode). 이미 저사양이면 알림만 — 단추·물음 없이 [괜찮아요]만.
//  · 박제 도구(studio-tools.js)는 이 파일보다 늦게 켜진다 — 지금 모드와 글은 window.junStudioMode.state() · copy() 로 먼저 읽는다(studio-layout.js).
//    "괜찮아요"는 그 바쁨 동안 다시 띄우지 않되, 보호가 풀렸다가 다시 1분 넘게 이어지면 한 번 더 띄운다.
// 화면 글은 모두 본체가 준 status.copy 에서(pc-modes.cjs PC_MODE_COPY — 여기에 글을 박지 않는다. 방송 지키기 알림 SKIP_NOTICE 한 줄만 예전 그대로). 색·크기는 tokens.css 값만(studio-layout.css 의 .mode-switch·.mode-open·.mode-note·.cpu-band·.lcd-protect).
import {openModeList, installPcModeUi, chooseMode} from './pc-mode-ui.js';

// 무거운 것부터 가벼운 차례(pc-modes.cjs MODES 와 같다 — 시험이 확인)
export const MODE_ORDER = Object.freeze(['best', 'balanced', 'light', 'ultra']);
// 한 단계 가벼운 모드(초경량·모르는 값이면 null)
export const lighterOf = (mode) => { const i = MODE_ORDER.indexOf(mode); return i >= 0 && i < MODE_ORDER.length - 1 ? MODE_ORDER[i + 1] : null; };
// 방송 지키기로 자동 박제를 건너뛰었을 때 송출 창 알림(사용자 11/17 결정 글 그대로)
export const SKIP_NOTICE = 'CPU 사용량이 높아 방송이 끊기지 않도록 자동 박제를 하지 않았어요.';
// 바쁨 띠 글(copy.busy 의 {percent} 자리에 숫자). ask = 더 가볍게 할 모드가 있을 때만 물음(copy.busyAsk)을 붙인다. 글을 받기 전이면 빈 글.
export function cpuText(percent, copy, ask = false) {
  const n = Math.max(0, Math.min(100, Math.round(Number(percent) || 0))), base = String(copy?.busy || '').replace('{percent}', String(n));
  return base && ask && copy.busyAsk ? `${base} — ${copy.busyAsk}` : base;
}
// 자동 박제가 꺼진 모드의 작은 표시: "{모드 이름} · {copy.note}"(slow = 시청 화면은 느리게 — 가벼움 · off = 시청 화면도 닫음 — 초경량)
export function lightNote(state, copy) { const words = copy?.note?.[state?.lightViewer === 'off' ? 'off' : 'slow']; return state?.light && words ? [state.label, words].filter(Boolean).join(' · ') : ''; }
// 모드 상태 다듬기(본체 status → 화면이 쓰는 값): {mode, label, light, lightViewer}. 받기 전·모르는 값은 최고.
export function normalizeMode(status) {
  const mode = MODE_ORDER.includes(status?.mode) ? status.mode : 'best', fx = status?.effects || {};
  return {mode, label: String(status?.copy?.label?.[mode] || ''), light: fx.autoCapture === 'off', lightViewer: fx.viewerFps === 0 ? 'off' : 'slow'};
}
// 시청 화면 칸을 숨길까: 시청 화면을 닫는 모드(초경량)일 때만
export const viewerOff = (state) => Boolean(state?.light && state.lightViewer === 'off');
// 지금 방송 중인가(엔진 /api/status — app.js 가 jun-input-status 로 알린다): 시작하는 중 · 방송 중 · 끝내는 중 · 방송 번호가 남아 있음. 아직 받지 못했으면 방송 중으로 본다(진단 안내를 미룬다).
export const onAir = (status) => !status?.broadcast || Boolean(status.startInProgress || status.broadcast.liveId || ['starting', 'streaming', 'stopping'].includes(status.broadcast.state));
// 바쁨 띠(시험할 수 있게 따로): 본체 알림(busy·percent·protect·skipped·liveId)과 "괜찮아요"를 받아 띠를 보일지 정한다. protectView() = 상태 표시창의 보호 칸.
//  skipNotice(): 자동 박제를 건너뛴 알림을 지금 띄울까 — 보호 한 번에 한 번(true 를 한 번 돌려주고, 보호가 풀리면 잊는다).
//  · 초경량에서도 뜬다 — 더 가볍게 할 것이 없으니 단추·물음 없이 알림만 · "괜찮아요" = 이번 바쁨 동안 숨김 · 바쁨이 풀리면(busy false) 잊는다 · 다른 방송이면 잊는다
export function createCpuBand() {
  let busy = false, percent = 0, dismissed = false, liveId = null, protect = false, skipped = 0, noticed = false;
  return {
    update(state) {
      const id = Number.isSafeInteger(state?.liveId) ? state.liveId : null;
      if (id !== null && id !== liveId) { liveId = id; dismissed = false; }
      busy = state?.busy === true; protect = state?.protect === true; percent = Math.round(Number(state?.percent) || 0);
      skipped = protect ? Math.max(0, Math.trunc(Number(state?.skipped) || 0)) : 0;
      if (!busy) dismissed = false;
      if (!protect) noticed = false;
    },
    dismiss() { dismissed = true; },
    // next = [한 단계 가볍게] 가 바꿀 모드(초경량이면 null) · action = 그 단추 글(copy.lighter). 글을 받기 전에는 띠를 띄우지 않는다.
    view(mode, copy = null) {
      const show = busy && !dismissed && Boolean(copy?.busy), next = show ? lighterOf(mode?.mode) : null, action = next ? String(copy.lighter || '') : '';
      return {show, text: show ? cpuText(percent, copy, Boolean(next && action)) : '', percent, next, action};
    },
    // 방송 지키기 칸(어느 모드에서나 보인다 — 보호는 모드와 따로다)
    protectView() { return {show: protect, percent}; },
    skipNotice() { if (!protect || skipped < 1 || noticed) return false; noticed = true; return true; }
  };
}

const CARET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>';

// tools: 맨 위 줄 오른쪽 단추 묶음(.dock-tools — 끝에 모드 단추를 붙인다) · top: 맨 위 줄(띠를 넣는다) · noteHost: 표시를 붙일 곳 · toast(text): 본체가 거절했을 때 알림
// onSkip(text): 방송 지키기로 자동 박제를 건너뛰었을 때(보호 한 번에 한 번 — studio-layout.js 가 아래 알림으로). onChange(state): 모드가 바뀌면(시청 화면 칸 숨기기 등). onProtect(view): 방송 지키기 칸을 칠할 때({show, percent} — 맨 위 상태 표시창, studio-layout.js 가 studio-lcd.js paintProtect 로).
// doc · win: 시험에서 가짜 문서·창을 넣는다. → {state(), set(mode), open(), cpu, paint}
export function setupStudioMode({tools, top, noteHost = null, onChange = () => {}, onProtect = () => {}, onSkip = () => {}, toast = null, doc = globalThis.document, win = globalThis.window} = {}) {
  const api = typeof win?.studioWindow?.pcMode === 'function' ? win.studioWindow : null;
  const node = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  let state = normalizeMode(null), status = null, busySet = false, air = null;
  // 모드 단추(하나): [모드:] [이름] ▾ — 읽어 주는 이름은 늘 "모드: {이름}"(접혀서 앞 글이 숨어도)
  const box = node('div', 'mode-switch');
  const open = node('button', 'mode-open'); open.type = 'button'; open.hidden = true; open.setAttribute('aria-haspopup', 'dialog'); open.setAttribute('aria-expanded', 'false');
  const key = node('span', 'mode-open-k'), value = node('b', 'mode-open-v'), caret = node('span', 'mode-open-caret'); caret.setAttribute('aria-hidden', 'true'); caret.innerHTML = CARET;
  open.append(key, value, caret); box.append(open);
  const note = node('span', 'mode-note'); note.setAttribute('role', 'status'); note.hidden = true;
  const band = node('div', 'live-alerts cpu-band'); band.dataset.level = 'warn'; band.dataset.open = '0'; band.setAttribute('role', 'alert'); band.hidden = true;
  const bandText = node('p', 'cpu-band-text');
  const bandActions = node('div', 'live-alerts-actions');
  const switchButton = node('button', 'secondary cpu-band-switch'); switchButton.type = 'button';
  const dismissButton = node('button', 'quiet cpu-band-dismiss'); dismissButton.type = 'button';
  bandActions.append(switchButton, dismissButton); band.append(bandText, bandActions);
  const cpu = createCpuBand();
  const say = (error) => { try { toast?.(error?.message || String(error)); } catch {} };
  let listOpen = false;
  async function openList() {
    if (!api || listOpen) return;
    listOpen = true; open.setAttribute('aria-expanded', 'true');
    try { await openModeList({api, doc, program: 'studio', toast}); } catch (error) { say(error); }
    listOpen = false; open.setAttribute('aria-expanded', 'false');
    try { open.focus(); } catch {}
  }
  open.addEventListener('click', () => void openList());
  switchButton.addEventListener('click', () => { const to = cpu.view(state, status?.copy).next; if (to) void set(to, switchButton); });
  dismissButton.addEventListener('click', () => { cpu.dismiss(); paint(); });
  tools?.append(box);
  (noteHost || tools)?.append(note);
  if (top) top.prepend(band);
  const put = (el, k, v) => { if (el.getAttribute(k) !== v) el.setAttribute(k, v); };
  const text = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  function paint() {
    const c = status?.copy, ready = Boolean(c?.button && state.label);
    if (open.hidden === ready) open.hidden = !ready;
    if (ready) {
      text(key, c.button + ':'); text(value, state.label); put(open, 'aria-label', `${c.button}: ${state.label}`);
      // 뜻 한 줄(사용성 점검 38 — "모드: 최고"가 무엇인지 몰랐다): 모드마다 글이 없으면 c.tip(src/pc-modes.cjs)
      const tip = String(c.off?.studio?.[state.mode] || c.tip || ''); if (open.title !== tip) open.title = tip;
    }
    if (box.dataset.mode !== state.mode) box.dataset.mode = state.mode;
    const n = lightNote(state, c); text(note, n); text(dismissButton, String(c?.dismiss || '')); if (note.hidden !== !state.light) note.hidden = !state.light;
    const v = cpu.view(state, c);
    if (band.hidden !== !v.show) band.hidden = !v.show;
    text(bandText, v.text); text(switchButton, v.action);
    const noSwitch = !v.next || !v.action; if (switchButton.hidden !== noSwitch) switchButton.hidden = noSwitch;
    if (switchButton.disabled !== busySet) switchButton.disabled = busySet;
    try { onProtect(cpu.protectView()); } catch {}
  }
  function announce() { try { const Ev = win.CustomEvent || globalThis.CustomEvent; win.dispatchEvent(new Ev('jun-studio-mode', {detail: {...state}})); } catch {} try { onChange({...state}); } catch {} }
  // 본체가 준 상태를 받는다(처음 · 모드가 바뀜 · 진단이 끝남 — 다른 창에서 바꾼 것도 온다). 모드가 바뀌었을 때만 알린다.
  function take(next, first = false) {
    if (!next || typeof next.mode !== 'string' || !next.copy) return;
    const was = state; status = next; state = normalizeMode(next);
    // 흐림·반짝 끄기(PC 모드 10c — pc-mode.css): 이 창의 <html data-pc-mode> 는 여기 한 곳에서만 맞춘다(같은 알림을 pc-mode.js 로 한 번 더 듣지 않는다).
    try { const root = doc?.documentElement; if (root?.dataset && root.dataset.pcMode !== state.mode) root.dataset.pcMode = state.mode; } catch {}
    paint();
    if (first || was.mode !== state.mode || was.light !== state.light || was.lightViewer !== state.lightViewer) announce();
  }
  // 모드를 바꾼다(초경량은 먼저 묻는다 — 취소면 그대로). back = 확인 창이 닫힌 뒤 초점을 돌려줄 곳
  async function set(mode, back = null) {
    if (!api || busySet || mode === state.mode || !MODE_ORDER.includes(mode)) return state;
    busySet = true; paint();
    try { const got = await chooseMode({api, doc, program: 'studio', status, mode}); busySet = false; if (got) take(got); }
    catch (error) { busySet = false; say(error); }
    paint();
    // 초점은 단추를 살린 뒤에 돌려준다(잠긴 단추는 초점을 못 받는다). 누른 단추가 사라졌으면(초경량이 되어 [한 단계 가볍게]가 없음) 띠의 남은 단추로
    if (back) { try { (back.hidden || back.disabled ? dismissButton : back).focus(); } catch {} }
    return state;
  }
  // 처음 켤 때 진단 안내: 방송 상태를 처음 받으면 시작하고, 받을 때마다 다시 본다(방송이 끝났거나 다른 큰 창이 닫혔으면 그때 뜬다 — 띄울 것이 없으면 본체에 묻지 않는다)
  const notice = api ? installPcModeUi({api, doc, program: 'studio', live: () => onAir(air), toast}) : null;
  let started = false;
  win?.addEventListener?.('jun-input-status', (e) => { air = e?.detail || null; if (!notice || !air?.broadcast) return; if (!started) { started = true; notice.start(); } else notice.tick(); });
  if (api) {
    try { api.onPcMode?.((next) => take(next)); } catch {}
    // 처음: 본체가 기억한 모드
    Promise.resolve().then(() => api.pcMode('status')).then((next) => take(next, true), () => {});
  }
  win?.studioWindow?.onCpu?.((s) => { cpu.update(s); if (cpu.skipNotice()) { try { onSkip(SKIP_NOTICE); } catch {} } paint(); });
  paint();
  // effects(): 본체가 준 지금 모드의 효과 그대로(받기 전에는 null) — 초경량 후원 카드(popup-controller.js)가 donationCard 를 읽는다
  return {state: () => ({...state}), copy: () => status?.copy || null, effects: () => status?.effects || null, set, open: openList, cpu, paint};
}
