// "먼치킨을 꼭 매니저로" 큰 창(2026-11-15 사용자 "매니저를 줘야 정상 작동된다고 제대로 알려줘 · 그 문구를 최대한 잘 보이게 볼 수밖에 없게 해").
//  알림 띠(bot-shell.js alertFor · 송출 창 studio-bot-panel.js)만으로는 놓친다 — 11/14 새 DJ 첫 방송: 봇이 매니저가 아닌 채 4분 만에 끝.
//  · 방송 중(알림 key 'join' — 봇이 이 방송의 매니저가 아님): 곧바로 띄우고, 닫았는데도 그대로면 10분마다 다시(한 방송에 3번까지). 봇 창·송출 창 모두.
//  · 방송 전(알림 key 'manager' — 아직 매니저 지정을 안 함): 봇 창에서 이번에 켠 동안 한 번(다른 창이 닫힌 뒤).
//  · 글은 모두 textContent 로만. 다른 파일을 불러오지 않는다(봇 창·송출 창이 같이 쓴다).
export const POP_AGAIN_MS = 10 * 60000, POP_MAX = 3;
export const POP_TITLE = Object.freeze({live: '먼치킨이 아직 매니저가 아니에요', pre: '먼치킨을 꼭 매니저로 지정해 주세요'});
export const POP_LEAD = Object.freeze({live: '지금 이 방송에서 먼치킨이 제대로 일하지 못하고 있어요.', pre: '매니저가 아니면 먼치킨이 제대로 일하지 못해요. 첫 방송 전에 꼭 봐 주세요.'});
export const POP_WHY = Object.freeze(['입장 인사가 늦거나, 잠깐 왔다 간 사람에게는 빠져요', '팔로우 감사·팔로우 보상이 나가지 않아요']);
export const POP_DONE = '매니저로 지정했어요';

// 언제 띄울까(문서 없이 도는 부분 — 시험이 부른다). tick(key, now) → 'live'|'pre'|null.
//  key: 지금 알림 띠의 key('join' = 방송 중 매니저 아님, 'manager' = 방송 전 아직 지정 안 함, 그 밖·null = 띄울 일 없음)
//  closed(now): 창을 닫았다 · done(): "지정했어요"(방송 전이면 다시 안 띄움)
export function createPopGate({preOnce = true} = {}) {
  let liveShown = 0, liveClosedAt = null, liveOpen = false, preShown = false, lastKey = null;
  return {
    tick(key, now = Date.now()) {
      if (key !== 'join' && lastKey === 'join') { liveShown = 0; liveClosedAt = null; }
      lastKey = key;
      if (key === 'join') {
        if (liveOpen || liveShown >= POP_MAX) return null;
        if (liveShown === 0 || (liveClosedAt !== null && now - liveClosedAt >= POP_AGAIN_MS)) { liveShown++; liveOpen = true; return 'live'; }
        return null;
      }
      if (key === 'manager' && preOnce && !preShown) { preShown = true; return 'pre'; }
      return null;
    },
    closed(now = Date.now()) { if (liveOpen) { liveOpen = false; liveClosedAt = now; } },
    done() { preShown = true; },
    get state() { return {liveShown, liveClosedAt, liveOpen, preShown}; }
  };
}

let css = false;
function ensureCss(doc) {
  if (css && doc.getElementById('mgp-css')) return; css = true;
  const s = doc.createElement('style'); s.id = 'mgp-css';
  s.textContent = `
.mgp-back{position:fixed;inset:0;z-index:2147483100;display:grid;place-items:center;padding:16px;background:rgba(10,6,8,.62);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);animation:mgp-fade .25s ease}
.mgp{width:min(560px,100%);max-height:calc(94vh / var(--page-zoom,1));overflow:auto;border-radius:20px;background:#fff;color:#1d1a1c;border:3px solid #e5484d;box-shadow:0 30px 80px rgba(0,0,0,.45);padding:24px 26px 20px;animation:mgp-pop .35s cubic-bezier(.2,.7,.2,1);font-family:inherit;text-align:left}
.mgp-head{display:flex;align-items:center;gap:12px}
.mgp-mark{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#e5484d;color:#fff;font-size:26px;font-weight:900}
.mgp h2{margin:0;font-size:22px;line-height:1.3;font-weight:900;color:#b4232a;letter-spacing:-.02em}
.mgp-lead{margin:12px 0 0;font-size:16px;line-height:1.55;font-weight:700;color:#1d1a1c}
.mgp-why{margin:12px 0 0;padding:12px 14px 12px 34px;border-radius:12px;background:#ffeceb;color:#9a1c22;font-size:15px;line-height:1.6;font-weight:700}
.mgp-how-t{margin:16px 0 6px;font-size:14px;font-weight:800;color:#5a5257}
.mgp-how{margin:0;padding-left:22px;font-size:15px;line-height:1.65;color:#1d1a1c}
.mgp-how li+li{margin-top:4px}
.mgp-acts{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:18px}
.mgp-acts button{min-height:46px;padding:0 20px;border-radius:12px;font:inherit;font-size:15px;font-weight:800;cursor:pointer}
.mgp-ok{border:0;background:#e5484d;color:#fff}
.mgp-close{border:1px solid #d6cfd2;background:#fff;color:#3b3438}
.mgp button:focus-visible{outline:3px solid #ffb4b6;outline-offset:2px}
@keyframes mgp-fade{from{opacity:0}}@keyframes mgp-pop{from{opacity:0;transform:translateY(18px) scale(.97)}}
@media (prefers-reduced-motion:reduce){.mgp-back,.mgp{animation:none}}`;
  doc.head.append(s);
}
const el = (doc, tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// 큰 창을 띄운다 → {close}. mode 'live'|'pre', how = 하는 법 줄(manager-note.js managerHow), onDone = "지정했어요", onClose = 닫힘(어느 단추든)
export function showManagerPop({doc = globalThis.document, mode = 'live', how = [], onDone = null, onClose = null} = {}) {
  if (!doc?.body) return null;
  doc.querySelector('.mgp-back')?.remove();
  ensureCss(doc);
  const back = el(doc, 'div', 'mgp-back'); back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); back.setAttribute('aria-labelledby', 'mgp-title');
  back.dataset.mode = mode === 'pre' ? 'pre' : 'live';
  const box = el(doc, 'div', 'mgp');
  const head = el(doc, 'div', 'mgp-head');
  const mark = el(doc, 'span', 'mgp-mark', '!'); mark.setAttribute('aria-hidden', 'true');
  const title = el(doc, 'h2', null, POP_TITLE[back.dataset.mode]); title.id = 'mgp-title';
  head.append(mark, title);
  const why = el(doc, 'ul', 'mgp-why'); for (const t of POP_WHY) why.append(el(doc, 'li', null, t));
  box.append(head, el(doc, 'p', 'mgp-lead', POP_LEAD[back.dataset.mode]), why);
  const lines = (Array.isArray(how) ? how : []).filter((t) => typeof t === 'string' && t.trim()).slice(0, 4);
  if (lines.length) { const ol = el(doc, 'ol', 'mgp-how'); for (const t of lines) ol.append(el(doc, 'li', null, t.slice(0, 240))); box.append(el(doc, 'p', 'mgp-how-t', '이렇게 해 주세요'), ol); }
  const acts = el(doc, 'div', 'mgp-acts');
  const close = el(doc, 'button', 'mgp-close', '닫기'); close.type = 'button';
  const ok = el(doc, 'button', 'mgp-ok', POP_DONE); ok.type = 'button';
  acts.append(close, ok); box.append(acts); back.append(box);
  let done = false;
  const finish = (didIt) => {
    if (done) return; done = true;
    back.remove(); doc.removeEventListener('keydown', onKey);
    if (didIt) { try { onDone?.(); } catch {} }
    try { onClose?.({done: didIt}); } catch {}
  };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); finish(false); } };
  close.addEventListener('click', () => finish(false)); ok.addEventListener('click', () => finish(true));
  doc.addEventListener('keydown', onKey);
  doc.body.append(back);
  setTimeout(() => { try { ok.focus(); } catch {} }, 50);
  return {box: back, close: () => finish(false)};
}
