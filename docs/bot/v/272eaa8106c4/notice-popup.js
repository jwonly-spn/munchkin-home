// "알려진 문제" 알림(2026-11-23 사용자 "스푼 측에서 문제가 발생할 경우에는 송출을 사용하는 모든 디제이 한테 … 팝업 알림처럼"): 송출 창(index.html).
//  본체(desktop/notice-board.cjs — 송출 프로그램만)가 받은 알림 중 아직 [알겠어요]를 누르지 않은 것을 하나씩 띄운다.
//   방송 중이 아니면 가운데 창(송출 화이트 갤러리 묻는 창 모양 .studio-dialog.confirm-dialog.dialog-lead — 첫 줄 제목이 크게) [알겠어요].
//   방송 중이면 방송을 가리지 않게 화면 왼쪽 아래 작은 카드(후원 알림은 시청 화면 위 가운데라 겹치지 않는다) [알겠어요].
//  [알겠어요]를 누르면 본체가 본 것으로 적는다(다시 켜도 안 뜬다). 누르지 않고 끄면 다음에 켰을 때 다시 뜬다.
//  지금 유효한 알림 종류를 띠(live-alerts.js)에 알린다(window.junNoticeKinds + 'jun-notices' — [자세히]의 "스푼 서버 문제로 보여요").
//  본체가 없거나(봇·미리 보기) 답하지 못하면 아무것도 띄우지 않는다.
export const NOTICE_OK = '알겠어요';
// 지금 방송 중인가 — 본체 isBroadcastBusy(lifecycle.cjs)와 같은 기준(고침 1회차 M2): 휴대폰 방송 중 · 시작 중 · 방송 번호가 있음 · 시작/방송/종료 중 · 실패
//  (실패 · 종료 중에도 가운데 창으로 [같은 방송 이어서 송출하기] 띠를 가리지 않게 — 구석 카드로). 열쇠 없이 되는 /api/status 를 본다. 모르면 방송이 아닌 것으로.
export async function isLive(fetchImpl = globalThis.fetch) {
  try {
    const s = await (await fetchImpl('/api/status', {cache: 'no-store'})).json();
    return Boolean(s?.independent?.live?.busy || s?.startInProgress || s?.broadcast?.liveId || ['starting', 'streaming', 'stopping', 'failed'].includes(s?.broadcast?.state));
  } catch { return false; }
}
export function setupNotices({win = globalThis.window, doc = globalThis.document, live = () => isLive(win?.fetch?.bind(win))} = {}) {
  const api = win?.studioWindow;
  if (typeof api?.notices !== 'function' || !doc) return null;
  let showing = false, asking = false, again = false;
  const publish = (kinds) => { try { win.junNoticeKinds = kinds; win.dispatchEvent?.(new win.CustomEvent('jun-notices', {detail: {kinds}})); } catch {} };
  async function next() {
    if (showing) return;
    if (asking) { again = true; return; }
    asking = true;
    try {
      const v = await api.notices('list');
      publish(Array.isArray(v?.kinds) ? v.kinds.filter((k) => typeof k === 'string') : []);
      const n = Array.isArray(v?.pending) ? v.pending.find((x) => Number.isSafeInteger(x?.id) && typeof x.title === 'string') : null;
      if (!n) return;
      showing = true;
      if (await live()) card(n); else dialog(n);
    } catch { showing = false; }
    finally { asking = false; if (again && !showing) { again = false; void next(); } }
  }
  async function done(n) {
    try { await api.notices('seen', n.id); } catch {}
    showing = false;
    void next();
  }
  function dialog(n) {
    const box = doc.createElement('dialog'); box.className = 'studio-dialog confirm-dialog dialog-lead notice-dialog';
    const form = doc.createElement('form'); form.method = 'dialog';
    const text = doc.createElement('p'); text.textContent = n.title + (n.body ? '\n' + n.body : '');
    const ok = doc.createElement('button'); ok.textContent = NOTICE_OK; ok.value = 'ok';
    form.append(text, ok); box.append(form); doc.body.append(box);
    box.addEventListener('close', () => { box.remove(); void done(n); }, {once: true});
    box.showModal(); ok.focus?.();
  }
  function card(n) {
    const box = doc.createElement('aside'); box.className = 'studio-notice-card';
    box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
    const title = doc.createElement('strong'); title.textContent = n.title;
    const body = doc.createElement('p'); body.textContent = n.body || '';
    const ok = doc.createElement('button'); ok.type = 'button'; ok.className = 'secondary'; ok.textContent = NOTICE_OK;
    ok.addEventListener('click', () => { box.remove(); void done(n); }, {once: true});
    box.append(title, body, ok); doc.body.append(box);
  }
  api.onNotices?.(() => { void next(); });
  void next();
  return {next};
}
if (globalThis.window?.studioWindow?.notices && !new URLSearchParams(globalThis.location?.search || '').has('chatOnly')) setupNotices();
