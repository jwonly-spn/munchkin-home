// 오류 보고(2026-11-07, 본체 desktop/error-report.cjs) — 방송 관리 창(manager-windows.js 가 불러온다)·송출 창(index.html)에서.
//  ① 이 화면에서 처리하지 못한 오류의 이름·코드·코드 자리(스택의 at 줄)만 본체에 알린다 — 오류 글(message)은 넘기지 않는다.
//     본체가 같은 것을 세어 설정 "오류 보고 보내기"가 켜져 있으면 하루 몇 번 서버에. 1분에 20번까지만 알린다.
//  ② 설정 "오류 보고 보내기"(처음 켜짐): 방송 관리 창 ⋯ 메뉴(문제 보고 파일 만들기 아래)와 송출 창 문제 보고 칸. 보내지 않는 판(개발·시험 실행 등)에서는 만들지 않는다.
//     2026-11-18: 같은 스위치가 자동 오류 보고(본체 auto-report.cjs — 엔진 꺼짐·송출 끊김 때 증상 요약과 닉네임 없는 기록 조각)도 켜고 끈다.
//  ③ 본체 알림(studio:notice — 자동 오류 보고를 개발자에게 보냈어요)을 화면 구석 알림(#toast)으로.
const ERROR_NOTE_PER_MIN = 20;
export const ERROR_TEXT = '오류 보고 보내기', ERROR_SUB = '오류가 나면 증상 요약과 기록 조각을 개발자에게 보내요. 닉네임·채팅은 안 보내요.';
const notify = (message, doc = globalThis.document) => {
  if (typeof globalThis.window?.junApp?.toast === 'function') return globalThis.window.junApp.toast(message);
  const toast = doc?.querySelector?.('#toast');
  if (toast) { toast.textContent = message; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 6000); }
};

export function watchErrors({win = globalThis.window, now = Date.now} = {}) {
  if (typeof win?.studioWindow?.noteError !== 'function' || typeof win.addEventListener !== 'function') return false;
  let windowAt = 0, count = 0;
  const tell = (error, fallback) => {
    const t = now();
    if (t - windowAt >= 60000 || t < windowAt) { windowAt = t; count = 0; }
    if (++count > ERROR_NOTE_PER_MIN) return;
    const e = error && typeof error === 'object' ? error : null;
    try { win.studioWindow.noteError({name: e ? String(e.name || 'Error') : 'NonError', code: typeof e?.code === 'string' ? e.code : null, stack: typeof e?.stack === 'string' && e.stack ? e.stack : fallback || ''}); } catch {}
  };
  win.addEventListener('error', (event) => { if (event?.error || event?.filename) tell(event.error, event.filename ? `    at ${event.filename}:${event.lineno || 0}:${event.colno || 0}` : ''); });
  win.addEventListener('unhandledrejection', (event) => tell(event?.reason, ''));
  return true;
}

export async function mountErrorSwitch({doc = globalThis.document, api = globalThis.window?.studioWindow} = {}) {
  if (typeof api?.errorReport !== 'function' || !doc) return null;
  let s = null; try { s = await api.errorReport('status'); } catch {}
  if (!s?.available) return null;
  const made = [];
  const paint = () => { for (const fn of made) fn(); };
  const set = async (on) => { try { s = await api.errorReport(on ? 'on' : 'off'); } catch {} paint(); notify(s?.enabled ? '오류 보고를 켰어요. 오류가 나면 증상 요약과 기록 조각을 보내요.' :'오류 보고를 껐어요. 오류가 나도 보내지 않아요.', doc); };
  const anchor = doc.getElementById('problem-report');
  if (anchor && !doc.getElementById('error-report-toggle')) {
    const button = doc.createElement('button');
    button.type = 'button'; button.id = 'error-report-toggle'; button.setAttribute('role', 'switch'); button.title = ERROR_SUB;
    const label = doc.createElement('span'), sub = doc.createElement('span');
    sub.className = 'more-sub'; sub.textContent = ERROR_SUB;
    button.append(label, sub);
    button.addEventListener('click', () => void set(!(s?.enabled)));
    made.push(() => { button.setAttribute('aria-checked', String(s?.enabled === true)); label.textContent = `${ERROR_TEXT} · ${s?.enabled ? '켜짐' : '꺼짐'}`; });
    anchor.after(button);
  }
  const panelHost = doc.getElementById('reportPanel');
  if (panelHost && !doc.getElementById('error-report-check')) {
    const row = doc.createElement('label'), box = doc.createElement('input'), text = doc.createElement('span');
    row.className = 'hint error-report-row'; box.type = 'checkbox'; box.id = 'error-report-check';
    text.textContent = ` ${ERROR_TEXT} — ${ERROR_SUB}`;
    row.append(box, text);
    box.addEventListener('change', () => void set(box.checked));
    made.push(() => { box.checked = s?.enabled === true; });
    panelHost.append(row);
  }
  paint();
  return {state: () => s};
}

// 본체 알림 → 화면 구석 알림(2026-11-18 — "문제가 생겨서 개발자에게 자동으로 알렸어요"). 본체 다리가 없으면 false.
export function watchNotices({win = globalThis.window, doc = globalThis.document} = {}) {
  if (typeof win?.studioWindow?.onNotice !== 'function') return false;
  win.studioWindow.onNotice((text) => notify(String(text || '').slice(0, 120), doc));
  return true;
}

// 화면에서 저절로: 본체 다리가 있을 때만(브라우저 미리 보기에서는 아무것도 하지 않는다)
if (globalThis.window?.studioWindow && globalThis.document) { watchErrors(); watchNotices(); void mountErrorSwitch(); }
