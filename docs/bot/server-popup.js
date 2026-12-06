// 업데이트 없이 띄우는 봇 안내 창(2026-12-03 사용자 "앞으로는 업데이트 안해도 우리가 원할 때 마다 안내창을 띄우고 바꿀 수 있도록"):
//  내용은 서버 표 jl_popups(넣고 바꾸고 끄기는 운영자 — 사용자가 말하면 PC 의 Claude 가 SQL 로) → 함수 notices popups → 본체 popup-board.cjs(studioWindow.popups('list')).
//  · 고르기(popupChoice): 서버 목록(새것부터)에서 누구에게(target — all · kiugi-on · map-not-joined)와 얼마나 자주(repeat — once · daily · every)가 맞는 첫 것.
//    본 기록은 이 PC localStorage SEEN_KEY({번호: 한국 날짜}) — 띄울 때 적는다(once 는 한 번 띄우면 끝).
//  · 모양 두 가지: plain(먼치킨 화이트 갤러리 — 흰 카드, 먼치킨 그림) · season(시즌 2 포스터 틀 — 어두운 바탕·금빛, 대륙 그림).
//    그림은 봇에 들어 있는 것만(ART — 서버는 이름만 고른다) · 주소는 받지 않는다 · 글은 모두 textContent 로만.
//  · 단추 동작(action)은 정해 둔 것만: close · map-join(영토 지도 참가) · kiugi-site(키우기.com) · page:<봇 화면>. 실제로 하는 것은 부른 쪽(manager.js)이 준 act().
//  · 켤 때 부르는 곳: 봇 manager.js startupServerPopup()(켤 때 차례 startup-gate 'server' — 업데이트 소식 다음). 봇 프로그램 본 창만. 계속 움직이는 효과·소리 없음.
import { ensureCss as ensureS2Css } from './s2-poster.js';
import { needsMapJoin, kstDay } from './s2-join-poster.js';

export const SEEN_KEY = 'jun.serverPopup.seen';
export const ART = Object.freeze({
  continent: '/bot/kiugi/s2/continent.webp',
  mascot: '/bot/mascot/aegyo-1.webp',
  'mascot-happy': '/bot/mascot/peek-happy.webp',
  'mascot-wow': '/bot/mascot/peek-wow.webp',
  'mascot-worried': '/bot/mascot/worried.webp'
});
export const POPUP_TEXT = Object.freeze({ ok: '확인', close: '닫기', busy: '잠시만요…' });

const readSeen = (storage) => { try { const v = JSON.parse(storage?.getItem(SEEN_KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
// 누구에게: 키우기 상태(f/kiugi/state)가 필요한 것은 state 로 본다(못 받았으면 null — 그 안내는 건너뛴다)
export function targetOk(popup, state, now = Date.now()) {
  if (popup?.target === 'all') return true;
  if (popup?.target === 'kiugi-on') return state?.enabled === true && state.paused !== true;
  if (popup?.target === 'map-not-joined') return needsMapJoin(state, now);
  return false;
}
// 얼마나 자주
export function repeatOk(popup, { now = Date.now(), storage = globalThis.localStorage } = {}) {
  const seen = readSeen(storage)[String(popup?.id)];
  if (popup?.repeat === 'every') return true;
  if (popup?.repeat === 'daily') return seen !== kstDay(now);
  if (popup?.repeat === 'once') return seen === undefined;
  return false;
}
export const needsKiugi = (list) => Array.isArray(list) && list.some((p) => p?.target === 'kiugi-on' || p?.target === 'map-not-joined');
// 띄울 것 하나(없으면 null)
export function popupChoice(list, { state = null, now = Date.now(), storage = globalThis.localStorage } = {}) {
  if (!Array.isArray(list)) return null;
  return list.find((p) => p && typeof p === 'object' && Number.isSafeInteger(p.id) && (p.until == null || p.until > now) && targetOk(p, state, now) && repeatOk(p, { now, storage })) || null;
}
// 띄웠다고 적는다(오래된 것은 30개만 남긴다 · 못 적어도 던지지 않는다)
export function markPopupSeen(id, { now = Date.now(), storage = globalThis.localStorage } = {}) {
  try {
    const seen = readSeen(storage); seen[String(id)] = kstDay(now);
    const keep = Object.entries(seen).sort((a, b) => Number(b[0]) - Number(a[0])).slice(0, 30);
    storage?.setItem(SEEN_KEY, JSON.stringify(Object.fromEntries(keep))); return Boolean(storage);
  } catch { return false; }
}

let css = false;
function ensureCss(doc) {
  ensureS2Css(doc);
  if (css) return; css = true;
  const s = doc.createElement('style'); s.id = 'server-popup-css';
  s.textContent = `
.svp-back{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;background:rgba(18,18,24,.55);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);animation:svp-fade .25s ease}
.svp{position:relative;box-sizing:border-box;width:min(540px,100%);max-height:calc(94vh / var(--page-zoom,1));overflow:auto;border-radius:24px;background:#fff;color:#1d1d1f;box-shadow:0 30px 90px rgba(0,0,0,.35);letter-spacing:-.02em;animation:svp-pop .35s cubic-bezier(.2,.7,.2,1);font-family:inherit}
.svp-art{position:relative;height:190px;border-radius:24px 24px 0 0;overflow:hidden;background:radial-gradient(circle at 50% 80%,#fff 0 22%,transparent 46%),linear-gradient(135deg,#fff6dc 0%,#fff1f4 55%,#f3f0ff 100%)}
.svp-art img{position:absolute;left:50%;bottom:-6px;width:180px;height:auto;transform:translateX(-50%)}
.svp-art.wide{background:#c9e3f2 center 40%/cover no-repeat}
.svp-x{position:absolute;right:12px;top:12px;z-index:2;display:grid;place-items:center;width:38px;height:38px;min-height:0;padding:0;border:0;border-radius:50%!important;background:rgba(255,255,255,.92);color:#1d1d1f;font:inherit;font-size:18px;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.12)}
.svp-body{padding:22px 32px 26px;text-align:center}
.svp-kicker{margin:0;font-size:13px;font-weight:800;color:#8a5a00;letter-spacing:.06em}
.svp h2{margin:8px 0 0;font-size:30px;line-height:1.25;font-weight:900;letter-spacing:-.05em;text-wrap:balance}
.svp-lines{margin:12px 0 0;display:grid;gap:2px;font-size:16px;line-height:1.55;color:#3a3a3c}
.svp-points{margin:16px auto 0;padding:0;list-style:none;display:grid;gap:7px;max-width:420px}
.svp-points li{padding:10px 14px;border-radius:12px;background:#f5f5f7;font-size:15px;font-weight:700;text-align:left}
.svp-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:18px}
.svp-actions button{min-height:48px;padding:0 24px;border-radius:14px!important;font:inherit;font-size:15.5px;font-weight:800;cursor:pointer}
.svp-go{border:0;background:#1d1d1f;color:#fff}.svp-go:hover{background:#3a3a3c}
.svp-close{border:1px solid #d2d2d7;background:#fff;color:#1d1d1f}
.svp button:focus-visible{outline:3px solid #0071e3;outline-offset:3px}
.svp-msg{margin:10px 0 0;font-size:14px;font-weight:700;color:#b3261e}.svp-msg:empty{display:none}
.svp button[disabled]{opacity:.6;cursor:progress}
.s2p .svp-lines{color:#efe5cd;font-weight:700}
.s2p h2 strong.svp-long{font-size:clamp(30px,5.4vw,46px);line-height:1.1}
.s2p .svp-msg{color:#ffb4a0}
@media (max-height:760px){.svp-art{height:150px}.svp-art img{width:148px}.svp-body{padding:16px 28px 20px}.svp h2{font-size:27px}}
@keyframes svp-fade{from{opacity:0}}@keyframes svp-pop{from{opacity:0;transform:translateY(18px) scale(.98)}}
@media (prefers-reduced-motion:reduce){.svp-back,.svp{animation:none}}`;
  doc.head.append(s);
}
const el = (doc, tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const linesOf = (doc, cls, text) => { const p = el(doc, 'p', cls); for (const t of String(text || '').split('\n').map((x) => x.trim()).filter(Boolean)) p.append(el(doc, 'span', null, t)); return p; };

// 창을 그린다 → {box, close, goButton}. act(action) — 단추를 누른 때(던지면 까닭을 보이고 다시 누를 수 있다) · onClose({acted})
export function renderServerPopup(popup, { doc = globalThis.document, act = null, onClose = null } = {}) {
  ensureCss(doc);
  const season = popup.theme === 'season';
  const back = el(doc, 'div', season ? 's2p-back svp-mark' : 'svp-back svp-mark');
  back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); back.setAttribute('aria-labelledby', 'svp-title');
  const box = el(doc, 'div', season ? 's2p' : 'svp');
  const artName = popup.art && Object.hasOwn(ART, popup.art) ? popup.art : (season ? 'continent' : null);
  let art = null;
  if (season) { art = el(doc, 'div', 's2p-art'); if (artName && artName !== 'continent') art.style.backgroundImage = `url('${ART[artName]}')`; }
  else if (artName) {
    art = el(doc, 'div', artName === 'continent' ? 'svp-art wide' : 'svp-art');
    if (artName === 'continent') art.style.backgroundImage = `url('${ART.continent}')`;
    else { const img = doc.createElement('img'); img.src = ART[artName]; img.alt = ''; art.append(img); }
  }
  if (art) art.setAttribute('aria-hidden', 'true');
  const x = el(doc, 'button', season ? 's2p-x' : 'svp-x', '×'); x.type = 'button'; x.setAttribute('aria-label', POPUP_TEXT.close);
  const body = el(doc, 'div', season ? 's2p-body' : 'svp-body');
  const title = el(doc, 'h2'); title.id = 'svp-title';
  if (season) {
    if (popup.kicker) title.append(el(doc, 'span', null, popup.kicker));
    const big = el(doc, 'strong', [...popup.title].length > 8 ? 'svp-long' : null, popup.title); title.append(big);
    body.append(el(doc, 'p', 's2p-eyebrow', 'MUNCHKIN'), title);
  } else {
    if (popup.kicker) body.append(el(doc, 'p', 'svp-kicker', popup.kicker));
    title.textContent = popup.title; body.append(title);
  }
  if (popup.body) body.append(linesOf(doc, 'svp-lines', popup.body));
  if (popup.points?.length) { const ul = el(doc, 'ul', season ? 's2p-points' : 'svp-points'); for (const t of popup.points) ul.append(el(doc, 'li', null, t)); body.append(ul); }
  const actions = el(doc, 'div', season ? 's2p-actions' : 'svp-actions');
  const goLabel = popup.button || POPUP_TEXT.ok;
  const go = el(doc, 'button', season ? 's2p-go' : 'svp-go', goLabel); go.type = 'button'; actions.append(go);
  let later = null;
  if (popup.action !== 'close') { later = el(doc, 'button', season ? 's2p-close' : 'svp-close', POPUP_TEXT.close); later.type = 'button'; actions.append(later); }
  const msg = el(doc, 'p', 'svp-msg'); msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
  body.append(actions, msg);
  if (art) box.append(art);
  box.append(x, body); back.append(box);

  let done = false, busy = false, acted = false;
  const finish = () => {
    if (done || busy) return; done = true;
    back.remove(); doc.removeEventListener('keydown', onKey);
    onClose?.({ acted });
  };
  go.addEventListener('click', () => {
    if (busy) return;
    if (popup.action === 'close' || typeof act !== 'function') { finish(); return; }
    busy = true; go.disabled = true; if (later) later.disabled = true; go.textContent = POPUP_TEXT.busy; msg.textContent = '';
    void Promise.resolve().then(() => act(popup.action)).then(() => { busy = false; acted = true; finish(); }, (e) => {
      busy = false; go.disabled = false; if (later) later.disabled = false; go.textContent = goLabel;
      msg.textContent = String(e?.message || '잘 안 됐어요. 잠시 뒤 다시 눌러 주세요.').slice(0, 160);
    });
  });
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); finish(); } };
  x.addEventListener('click', finish); later?.addEventListener('click', finish);
  doc.addEventListener('keydown', onKey);
  doc.body.append(back);
  setTimeout(() => { try { go.focus(); } catch {} }, 50);
  return { box: back, close: finish, goButton: go };
}
// 띄우고 닫힐 때까지 기다린다 → {acted}
export function showServerPopup(popup, { doc = globalThis.document, act = null } = {}) {
  return new Promise((resolve) => {
    if (doc.querySelector('.svp-mark')) { resolve({ acted: false }); return; }
    renderServerPopup(popup, { doc, act, onClose: resolve });
  });
}
