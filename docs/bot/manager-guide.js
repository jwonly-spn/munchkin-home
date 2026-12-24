// 첫 방송 매니저 지정 끝까지 도와주기(2026-12-12 대격변 더하기 5 — DJ 평가 ④ 1번, 지원 님 "1,2,3,4,5 넣고").
//  · 봇이 방송에 들어온 순간(방송 중 + 이 방송 입장 알림 없음 + 한 번도 입장 알림을 받은 적 없음 = 처음 쓰는 DJ) 큰 안내를 바로 띄운다.
//    휴대폰 스푼 앱에서 누를 곳을 CSS 로 그린 휴대폰 세 장으로 보여 준다(진짜 스푼 화면을 지어내지 않게 — 모양은 간단히, 글은 또렷하게).
//  · 봇이 매니저가 되면 다음 입장 알림이 오고(room.joinSeen) 그때 저절로 "됐어요 ✓"로 바뀐다.
//    스푼 API 는 "매니저가 됐다"를 따로 알려 주지 않아서, 매니저가 된 뒤 누가 들어와야 알 수 있다 — 그래서 [지정했어요]를 누르면 기다림 글을 보인다.
//  · 방송이 끝나면 고정 매니저 안내를 한 번(이 기기에서 [해 뒀어요]를 누르면 다시 안 띄움).
//  · 한 번이라도 입장 알림을 받은 DJ 는 예전 그대로(3분 뒤 manager-pop.js 'live' 창).
//  · 겉 칸은 .mgp-back 을 그대로 쓴다 — 다른 큰 창과 겹치지 않게(bot-shell.js)·송출 한 창이 먼치킨 화면을 앞으로 꺼내게(embed-mode.js BIG_WINDOW_SELECTORS).
//  · 글은 모두 textContent 로만. 다른 파일을 불러오지 않는다(봇 창·송출 안 먼치킨·먼치킨 모바일이 같이 쓴다).
export const GUIDE_TEXT = Object.freeze({
  title: (n) => `'${n}'${pick(n, '을', '를')} 매니저로 지정해 주세요`,
  lead: '휴대폰 스푼 앱에서 세 번만 누르면 돼요. 매니저가 아니면 입장 인사가 늦거나 빠지고, 팔로우 감사가 나가지 않아요.',
  steps: [
    {cap: '방송 화면 위쪽의 청취자 수를 눌러요', screen: 'live'},
    {cap: (n) => `청취자 목록에서 '${n}'${pick(n, '을', '를')} 눌러요`, screen: 'list'},
    {cap: "'매니저 지정'을 눌러요", screen: 'menu'}
  ],
  shape: '화면 모양은 스푼 앱 판마다 조금 달라요.',
  watching: '매니저가 되면 다음에 누가 들어올 때 여기서 저절로 알려 드려요.',
  waiting: '좋아요. 다음에 누가 들어오면 저절로 확인해요. 이 창은 닫아도 돼요.',
  doneTitle: '됐어요 ✓ 먼치킨이 매니저로 일하고 있어요',
  doneLead: '입장 알림이 오기 시작했어요. 이제 입장 인사와 팔로우 감사가 제대로 나가요.',
  fixedTitle: '방송 수고했어요! 고정 매니저로 두면 다음부터 편해요',
  fixedLead: '고정 매니저로 지정해 두면 다음 방송부터는 매번 지정하지 않아도 돼요.'
});
export const GUIDE_FIXED_KEY = 'jun-manager-fixed-done';

function pick(word, a, b) { const c = String(word || '').trim().slice(-1).charCodeAt(0) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? a : b; }
const nameOf = (n) => String(n ?? '').trim().slice(0, 40) || '먼치킨';

// 언제 띄울까(문서 없이 도는 부분 — 시험이 부른다). createGuideGate() → {tick(room, spoonOn) → 'first'|'done'|'fixed'|null, shown(kind)}
//  'first' = 첫 방송 안내를 띄울 때 · 'done' = 띄운 안내를 "됐어요"로 바꿀 때 · 'fixed' = 방송이 끝나 고정 매니저 안내를 띄울 때
//  실제로 띄웠으면 shown(kind) 를 부른다 — 못 띄웠으면(따로 띄운 창·다른 큰 창) 다음 그리기에서 다시 'first'/'fixed'.
//  seen(k)/remember(k): 이 기기에 적어 두는 곳(localStorage) — 새로고침·송출 안 먼치킨 화면과 봇 창이 같은 방송에 두 번 띄우지 않게.
//  닫으면 그 방송에는 다시 안 띄우고, 3분 뒤 예전 경고 창(manager-pop.js)이 이어 받는다.
export function createGuideGate({fixedDone = () => false, seen = () => false, remember = () => {}} = {}) {
  let liveKey = null, firstLive = false, shown = false, doneSent = false, wasLive = false, fixedFor = null;
  const was = (k) => { try { return seen(k) === true; } catch { return false; } };
  return {
    tick(room, spoonOn = true) {
      const live = Boolean(spoonOn) && room?.state === 'live';
      const key = live ? String(room?.liveId ?? room?.liveKey ?? 'live') : null;
      if (live && key !== liveKey) { liveKey = key; firstLive = room?.joinSeenEver !== true; shown = was('first:' + key); doneSent = false; fixedFor = null; }
      if (live) {
        wasLive = true;
        if (!firstLive) return null;
        if (room?.joinSeen === true) { if (shown && !doneSent) { doneSent = true; return 'done'; } return null; }
        // 같은 방송을 두 화면(봇 창 + 송출 안 먼치킨)이 함께 볼 때 — 다른 화면이 방금 띄웠으면 다시 읽어 안 띄움
        if (!shown && was('first:' + key)) shown = true;
        return shown ? null : 'first';
      }
      // 방송이 끝남(방이 'waiting'·'off' — 잠깐 못 읽은 'unavailable'·'error'·'duplicate'·'blocked' 는 끝으로 보지 않는다)
      if (wasLive && room && ['waiting', 'off'].includes(room.state)) {
        wasLive = false;
        if (firstLive && liveKey) fixedFor = liveKey;
        liveKey = null;
      }
      if (fixedFor && !fixedDone() && !was('fixed:' + fixedFor)) return 'fixed';
      return null;
    },
    shown(kind) {
      if (kind === 'first' && liveKey) { shown = true; try { remember('first:' + liveKey); } catch {} }
      if (kind === 'fixed' && fixedFor) { try { remember('fixed:' + fixedFor); } catch {} fixedFor = null; }
    },
    get state() { return {liveKey, firstLive, shown, doneSent, fixedFor, wasLive}; }
  };
}

let css = false;
function ensureCss(doc) {
  if (css && doc.getElementById('mgg-css')) return; css = true;
  const s = doc.createElement('style'); s.id = 'mgg-css';
  s.textContent = `
.mgg-back{position:fixed;inset:0;z-index:2147483100;display:grid;place-items:center;padding:16px;background:rgba(10,6,8,.62);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);animation:mgg-fade .25s ease}
.mgg{width:min(720px,100%);max-height:calc(94vh / var(--page-zoom,1));overflow:auto;border-radius:20px;background:#fff;color:#1d1a1c;border:3px solid #e5484d;box-shadow:0 30px 80px rgba(0,0,0,.45);padding:22px 24px 18px;animation:mgg-pop .35s cubic-bezier(.2,.7,.2,1);font-family:inherit;text-align:left;box-sizing:border-box}
.mgg[data-state="done"]{border-color:#1f9d55}.mgg[data-state="fixed"]{border-color:#f0a020}
.mgg-head{display:flex;align-items:center;gap:12px}
.mgg-mark{flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:#e5484d;color:#fff;font-size:24px;font-weight:900}
.mgg[data-state="done"] .mgg-mark{background:#1f9d55}.mgg[data-state="fixed"] .mgg-mark{background:#f0a020}
.mgg h2{margin:0;font-size:21px;line-height:1.3;font-weight:900;color:#b4232a;letter-spacing:-.02em}
.mgg[data-state="done"] h2{color:#16733e}.mgg[data-state="fixed"] h2{color:#8a5a00}
.mgg-lead{margin:10px 0 0;font-size:15px;line-height:1.6;font-weight:700}
.mgg-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:16px 0 0;padding:0;list-style:none}
.mgg-step{display:flex;flex-direction:column;align-items:center;gap:8px;min-width:0}
.mgg-cap{display:flex;gap:6px;align-items:flex-start;font-size:14px;line-height:1.45;font-weight:800;color:#1d1a1c}
.mgg-n{flex:none;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#e5484d;color:#fff;font-size:13px;font-weight:900}
.mgg-phone{position:relative;width:118px;height:206px;border-radius:20px;border:5px solid #26222a;background:#f6f4f7;box-shadow:0 6px 18px rgba(0,0,0,.18);overflow:hidden;box-sizing:border-box}
.mgg-phone:before{content:"";position:absolute;top:5px;left:50%;width:34px;height:6px;margin-left:-17px;border-radius:4px;background:#26222a}
.mgg-scr{position:absolute;inset:16px 6px 8px;display:flex;flex-direction:column;gap:5px;font-size:10px;line-height:1.25;color:#3b3438}
.mgg-bar{display:flex;align-items:center;justify-content:space-between;gap:3px;white-space:nowrap;padding:3px 5px;border-radius:7px;background:#ece8ee}
.mgg-pill{padding:2px 6px;border-radius:9px;background:#fff;font-weight:800}
.mgg-hot{outline:3px solid #e5484d;outline-offset:1px;animation:mgg-pulse 1.4s ease-in-out infinite}
.mgg-art{flex:1;border-radius:9px;background:linear-gradient(160deg,#ffd9cf,#f7c6dc 60%,#d9d2f5)}
.mgg-row{display:flex;align-items:center;gap:5px;padding:4px 5px;border-radius:7px;background:#fff}
.mgg-dot{flex:none;width:14px;height:14px;border-radius:50%;background:#cfc7d3}
.mgg-row b{font-weight:800}
.mgg-sheet{margin-top:auto;display:flex;flex-direction:column;gap:3px;padding:6px 5px;border-radius:10px 10px 6px 6px;background:#fff;box-shadow:0 -3px 10px rgba(0,0,0,.08)}
.mgg-sheet span{padding:3px 4px;border-radius:5px}
.mgg-shape{margin:10px 0 0;font-size:12.5px;color:#6b6268;text-align:center}
.mgg-status{margin:12px 0 0;padding:10px 12px;border-radius:12px;background:#fff4e5;color:#7a4b00;font-size:14px;line-height:1.55;font-weight:700}
.mgg[data-state="done"] .mgg-status{background:#e7f6ec;color:#16733e}
.mgg-how{margin:12px 0 0;padding-left:22px;font-size:15px;line-height:1.65}
.mgg-how li+li{margin-top:4px}
.mgg-acts{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:16px}
.mgg-acts button{min-height:46px;padding:0 20px;border-radius:12px;font:inherit;font-size:15px;font-weight:800;cursor:pointer}
.mgg-ok{border:0;background:#e5484d;color:#fff}
.mgg[data-state="done"] .mgg-ok{background:#1f9d55}.mgg[data-state="fixed"] .mgg-ok{background:#d98a00}
.mgg-close{border:1px solid #d6cfd2;background:#fff;color:#3b3438}
.mgg button:focus-visible{outline:3px solid #ffb4b6;outline-offset:2px}
@media (max-width:560px){.mgg{padding:18px 16px 14px}.mgg h2{font-size:19px}.mgg-steps{grid-template-columns:1fr;gap:12px}.mgg-step{flex-direction:row;align-items:center}.mgg-phone{flex:none;width:78px;height:136px;border-width:4px;border-radius:16px}.mgg-scr{inset:14px 5px 6px;gap:4px;font-size:8px}.mgg-lead{font-size:14px}.mgg-status{font-size:13px}.mgg-bar{padding:2px 3px}.mgg-pill{padding:1px 3px}.mgg-acts button{flex:1}}
@keyframes mgg-fade{from{opacity:0}}@keyframes mgg-pop{from{opacity:0;transform:translateY(18px) scale(.97)}}@keyframes mgg-pulse{50%{outline-color:#ffb4b6}}
@media (max-height:640px) and (min-width:561px){.mgg{padding:16px 20px 12px}.mgg-steps{margin-top:10px}.mgg-phone{width:104px;height:160px}}
@media (prefers-reduced-motion:reduce){.mgg-back,.mgg,.mgg-hot{animation:none}}`;
  doc.head.append(s);
}
const el = (doc, tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// 휴대폰 한 장(간단한 모양 — 누를 곳만 빨간 테두리)
function phone(doc, screen, name) {
  const p = el(doc, 'div', 'mgg-phone'); p.setAttribute('aria-hidden', 'true');
  const s = el(doc, 'div', 'mgg-scr');
  if (screen === 'live') {
    const bar = el(doc, 'div', 'mgg-bar'); bar.append(el(doc, 'span', null, '방송 중'), el(doc, 'span', 'mgg-pill mgg-hot', '👤 12'));
    s.append(bar, el(doc, 'div', 'mgg-art'));
  } else if (screen === 'list') {
    s.append(el(doc, 'div', 'mgg-bar', '청취자 12'));
    for (const n of ['별빛', name, '초코']) { const r = el(doc, 'div', 'mgg-row' + (n === name ? ' mgg-hot' : '')); r.append(el(doc, 'span', 'mgg-dot'), el(doc, n === name ? 'b' : 'span', null, n)); s.append(r); }
  } else {
    const r = el(doc, 'div', 'mgg-row'); r.append(el(doc, 'span', 'mgg-dot'), el(doc, 'b', null, name)); s.append(r, el(doc, 'div', 'mgg-art'));
    const sh = el(doc, 'div', 'mgg-sheet'); sh.append(el(doc, 'span', null, '프로필 보기'), el(doc, 'span', 'mgg-hot', '매니저 지정'), el(doc, 'span', null, '내보내기')); s.append(sh);
  }
  p.append(s); return p;
}

// 큰 창을 띄운다 → {box, done(), close()}. kind 'first'(첫 방송 안내) | 'how'(홈에서 지정 방법 보기) | 'fixed'(방송 끝 고정 매니저 안내)
//  how = 고정 매니저 하는 법 줄(manager-note.js managerHow 의 뒤 두 줄) · onFixedDone = [해 뒀어요] · onClose({done})
export function showManagerGuide({doc = globalThis.document, kind = 'first', botName = '', how = [], onFixedDone = null, onClose = null} = {}) {
  if (!doc?.body) return null;
  // 다른 큰 창(업데이트 소식·켤 때 창 등)이 떠 있으면 띄우지 않는다(null — 다음 그리기에서 다시). 예전 매니저 창은 제 [닫기]로 닫아 그 창의 닫힘 처리가 돌게 한다.
  if (doc.querySelector('.wn-back,.s2p-back,dialog[open],[role="dialog"][aria-modal="true"]:not(.mgp-back):not(.dk-board)')) return null;   // 칸 나누기 판(.dk-board)은 방송 내내 열어 둘 수 있는 작업 판이라 기다리지 않고 그 위에 띄운다
  doc.querySelector('.mgg-back')?.remove();
  { const old = doc.querySelector('.mgp-back'); if (old) { const c = old.querySelector('.mgp-close'); if (c) c.click(); else old.remove(); } }
  ensureCss(doc);
  const n = nameOf(botName);
  const back = el(doc, 'div', 'mgp-back mgg-back'); back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); back.setAttribute('aria-labelledby', 'mgg-title');
  back.dataset.guide = kind === 'fixed' ? 'fixed' : 'first';
  const box = el(doc, 'div', 'mgg'); box.dataset.state = back.dataset.guide;
  const head = el(doc, 'div', 'mgg-head');
  const mark = el(doc, 'span', 'mgg-mark', kind === 'fixed' ? '★' : '!'); mark.setAttribute('aria-hidden', 'true');
  const title = el(doc, 'h2', null, kind === 'fixed' ? GUIDE_TEXT.fixedTitle : GUIDE_TEXT.title(n)); title.id = 'mgg-title';
  head.append(mark, title);
  const lead = el(doc, 'p', 'mgg-lead', kind === 'fixed' ? GUIDE_TEXT.fixedLead : GUIDE_TEXT.lead);
  box.append(head, lead);
  let steps = null, shape = null, status = null;
  if (kind === 'fixed') {
    const lines = (Array.isArray(how) ? how : []).filter((t) => typeof t === 'string' && t.trim()).slice(0, 3);
    if (lines.length) { const ol = el(doc, 'ol', 'mgg-how'); for (const t of lines) ol.append(el(doc, 'li', null, t.slice(0, 240))); box.append(ol); }
  } else {
    steps = el(doc, 'ol', 'mgg-steps');
    GUIDE_TEXT.steps.forEach((st, i) => {
      const li = el(doc, 'li', 'mgg-step');
      const cap = el(doc, 'p', 'mgg-cap'); cap.append(el(doc, 'span', 'mgg-n', String(i + 1)), el(doc, 'span', null, typeof st.cap === 'function' ? st.cap(n) : st.cap));
      li.append(phone(doc, st.screen, n), cap); steps.append(li);
    });
    shape = el(doc, 'p', 'mgg-shape', GUIDE_TEXT.shape);
    status = el(doc, 'p', 'mgg-status', kind === 'how' ? '방송이 끝나면 봇 계정을 고정 매니저로 등록해 두세요. 봇이 DJ를 팔로우한 뒤에 등록할 수 있어요.' : GUIDE_TEXT.watching); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
    box.append(steps, shape, status);
  }
  const acts = el(doc, 'div', 'mgg-acts');
  const close = el(doc, 'button', 'mgg-close', kind === 'fixed' ? '다음에' : '나중에'); close.type = 'button';
  const ok = el(doc, 'button', 'mgg-ok', kind === 'fixed' ? '해 뒀어요' : '지정했어요'); ok.type = 'button';
  if (kind === 'how') { close.hidden = true; ok.textContent = '닫기'; }
  acts.append(close, ok); box.append(acts); back.append(box);
  let ended = false, isDone = false;
  const finish = (didIt) => {
    if (ended) return; ended = true;
    back.remove(); doc.removeEventListener('keydown', onKey);
    if (didIt && kind === 'fixed') { try { onFixedDone?.(); } catch {} }
    try { onClose?.({done: didIt || isDone}); } catch {}
  };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); finish(false); } };
  close.addEventListener('click', () => finish(false));
  ok.addEventListener('click', () => {
    if (kind === 'how') { finish(false); return; }
    if (kind === 'fixed' || isDone) { finish(true); return; }
    if (ok.dataset.wait === '1') { finish(false); return; }
    // 첫 방송 [지정했어요] — 프로그램은 스푼 앱에서 한 일을 볼 수 없다. 다음 입장 알림을 기다린다고 알리고 단추는 [닫기]로
    status.textContent = GUIDE_TEXT.waiting; ok.textContent = '닫기'; close.hidden = true; ok.dataset.wait = '1';
  });
  doc.addEventListener('keydown', onKey);
  doc.body.append(back);
  setTimeout(() => { try { ok.focus({preventScroll: true}); } catch {} }, 50);
  return {
    box: back,
    // 입장 알림이 왔다 → "됐어요 ✓"
    done() {
      if (ended || isDone || kind === 'fixed') return; isDone = true;
      box.dataset.state = 'done'; mark.textContent = '✓'; title.textContent = GUIDE_TEXT.doneTitle; lead.textContent = GUIDE_TEXT.doneLead;
      steps?.remove(); shape?.remove(); if (status) status.textContent = '이번 방송부터 바로 일하고 있어요. 방송이 끝나면 고정 매니저로 두는 법도 알려 드릴게요.';
      close.hidden = true; const fresh = ok.cloneNode(false); fresh.textContent = '좋아요'; fresh.addEventListener('click', () => finish(true)); ok.replaceWith(fresh);
      setTimeout(() => { try { fresh.focus({preventScroll: true}); } catch {} }, 30);
    },
    close: () => finish(false)
  };
}
