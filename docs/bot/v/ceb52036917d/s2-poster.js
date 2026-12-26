// 키우기 시즌 2 홍보 포스터(2026-11-15 사용자 "먼치킨 프로그램을 키면 대문짝만하게 시즌 2 홍보 포스터 · 자세한 내용은 키우기.com ·
//  상금 486스푼과 먼치킨 1개월 무료 이용권 · 일주일간 표시하지 않기를 누르고 닫으면 일주일 동안 안 뜨게").
//  · 봇 프로그램을 켤 때(본 창) 크게 한 번. 다른 창(업데이트 소식·스푼 연결 권하기 등)이 떠 있으면 닫힐 때까지 기다렸다가.
//  · [일주일간 표시하지 않기]를 고르고 닫으면 이 PC(localStorage HIDE_KEY)에 7일 뒤 시각을 적고 그동안 안 띄운다.
//  · 시즌 2 끝(2026-12-31 23:59:59 한국 시각)이 지나면 띄우지 않는다.
//  · 글은 모두 textContent 로만. 키우기.com 은 본체가 정한 주소로만 연다(window.studioWindow.openKiugi — 화면은 주소를 넘기지 않는다).
export const HIDE_KEY = 'jun.s2poster.hideUntil';
export const WEEK_MS = 7 * 86400000;
export const S2_START = Date.parse('2026-12-01T00:00:00+09:00');
export const S2_END = Date.parse('2026-12-31T23:59:59+09:00');
export const PRIZE_LINE = '상금 486스푼 + 먼치킨 1개월 무료 이용권';
export const MORE_LINE = '자세한 내용은 키우기.com 에서 확인하세요';
const OTHER = 'dialog[open], .wn-back, [role="dialog"][aria-modal="true"]';

function hideUntil(storage) { try { return Number(storage?.getItem(HIDE_KEY)) || 0; } catch { return 0; } }
// 지금 띄울까
export function posterDue(now = Date.now(), storage = globalThis.localStorage) {
  if (!(now <= S2_END)) return false;
  return !(hideUntil(storage) > now);
}
// 일주일 숨기기
export function hideForWeek(now = Date.now(), storage = globalThis.localStorage) {
  try { storage?.setItem(HIDE_KEY, String(now + WEEK_MS)); return true; } catch { return false; }
}
// 시작 전엔 "12월 1일 0시 시작 · D-n", 시즌 중엔 "지금 진행 중 · 12월 31일까지"
export function whenLine(now = Date.now()) {
  if (now < S2_START) { const d = Math.ceil((S2_START - now) / 86400000); return { strong: '12월 1일 0시 시작', tag: d >= 1 ? `D-${d}` : 'D-DAY' }; }
  return { strong: '지금 진행 중', tag: '12월 31일까지' };
}

let css = false;
// 영토 지도 참가 안내 창(2026-12-03 s2-join-poster.js)도 같은 틀(.s2p-*)을 쓴다
export function ensureCss(doc) {
  if (css) return; css = true;
  const s = doc.createElement('style'); s.id = 's2-poster-css';
  s.textContent = `
.s2p-back{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;background:rgba(4,5,10,.78);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:s2p-fade .35s ease}
.s2p{position:relative;width:min(640px,100%);max-height:calc(94vh / var(--page-zoom,1));overflow:auto;border-radius:22px;color:#ece6d6;background:#07080f;border:1px solid rgba(255,214,140,.45);box-shadow:0 0 90px -20px rgba(255,160,60,.55),0 40px 90px rgba(0,0,0,.7);animation:s2p-pop .5s cubic-bezier(.2,.7,.2,1);font-family:inherit}
.s2p-art{position:relative;height:clamp(150px,30vh,250px);background:#c9e3f2 url('/bot/kiugi/s2/continent.webp') center 40%/cover no-repeat;border-radius:22px 22px 0 0}
.s2p-art::after{content:'';position:absolute;inset:0;border-radius:inherit;background:linear-gradient(180deg,rgba(7,8,15,0) 30%,rgba(7,8,15,.65) 75%,#07080f),radial-gradient(ellipse at 50% 40%,transparent 50%,rgba(20,10,0,.45))}
.s2p-flag{position:absolute;z-index:1;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;font-size:15px;box-shadow:0 0 0 3px rgba(255,255,255,.75),0 6px 14px rgba(0,0,0,.5)}
.s2p-flag.a{left:22%;top:30%;background:#e34948}.s2p-flag.b{left:55%;top:24%;background:#1f8a2e}.s2p-flag.c{left:72%;top:52%;background:#eda100}
.s2p-x{position:absolute;right:12px;top:12px;z-index:2;width:38px;height:38px;border-radius:50%;border:0;background:rgba(7,8,15,.75);color:#fff;font-size:22px;line-height:1;cursor:pointer}
.s2p-body{position:relative;margin-top:-70px;padding:0 28px 22px;display:grid;justify-items:center;text-align:center}
.s2p-eyebrow{margin:0;font-size:12px;font-weight:800;letter-spacing:.32em;color:#f2c46a}
.s2p-hook{margin:12px 0 0;padding:8px 16px;border-radius:999px;font-size:clamp(14px,2.2vw,17px);font-weight:900;letter-spacing:-.02em;color:#1b1206;background:linear-gradient(180deg,#ffe7ad,#f2c46a 55%,#d69a3c);box-shadow:0 8px 24px -8px rgba(255,160,60,.7)}
.s2p-sub{margin:6px 0 0;font-size:13px;color:#d6caa8}
.s2p h2{margin:14px 0 0;display:grid;gap:4px}
.s2p h2 span{font-size:clamp(17px,2.6vw,22px);font-weight:800;color:#e7dcc2}
.s2p h2 strong{font-size:clamp(46px,8.6vw,78px);line-height:.95;font-weight:900;letter-spacing:-.07em;background:linear-gradient(180deg,#fff6dd,#ffd98a 40%,#e09a35 75%,#8a4d14);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 22px rgba(255,150,50,.35));padding:0 .05em .04em}
.s2p-when{margin:14px 0 0;display:flex;align-items:center;gap:8px;font-size:15px;color:#efe5cd}
.s2p-when b{font-weight:900}.s2p-when span{padding:3px 9px;border-radius:8px;border:1px solid rgba(255,214,140,.4);color:#ffe2a3;font-size:13px;font-weight:900}
.s2p-points{margin:16px 0 0;padding:0;list-style:none;display:grid;gap:7px;width:100%;max-width:420px}
.s2p-points li{padding:10px 14px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);font-size:15px;font-weight:700;color:#fff;text-align:left}
.s2p-more{margin:16px 0 0;font-size:15px;color:#d6caa8}.s2p-more b{color:#ffe2a3}
.s2p-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:14px}
.s2p-actions button{min-height:46px;padding:0 22px;border-radius:12px;font:inherit;font-size:15px;font-weight:800;cursor:pointer}
.s2p-go{border:0;color:#1b1206;background:linear-gradient(180deg,#ffe7ad,#f2c46a 55%,#d69a3c)}
.s2p-close{border:1px solid rgba(255,214,140,.35);background:rgba(255,255,255,.04);color:#efe5cd}
.s2p-week{display:flex;align-items:center;gap:8px;margin-top:14px;font-size:14px;color:#cfc6b1;cursor:pointer}
.s2p-week input{width:18px;height:18px;accent-color:#f2c46a}
.s2p button:focus-visible,.s2p-week input:focus-visible{outline:2px solid #ffe2a3;outline-offset:3px}
@keyframes s2p-fade{from{opacity:0}}@keyframes s2p-pop{from{opacity:0;transform:translateY(24px) scale(.97)}}
@media (prefers-reduced-motion:reduce){.s2p-back,.s2p{animation:none}}`;
  doc.head.append(s);
}

const el = (doc, tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// 포스터를 그린다(기다리지 않고 바로) → {box, close}
export function renderS2Poster({ doc = globalThis.document, storage = globalThis.localStorage, now = Date.now(), openKiugi = null, onClose = null } = {}) {
  ensureCss(doc);
  const back = el(doc, 'div', 's2p-back'); back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); back.setAttribute('aria-labelledby', 's2p-title');
  const box = el(doc, 'div', 's2p');
  const art = el(doc, 'div', 's2p-art'); art.setAttribute('aria-hidden', 'true');
  for (const [k, t] of [['a', '🏰'], ['b', '🏰'], ['c', '🏰']]) art.append(el(doc, 'span', `s2p-flag ${k}`, t));
  const x = el(doc, 'button', 's2p-x', '×'); x.type = 'button'; x.setAttribute('aria-label', '닫기');
  const body = el(doc, 'div', 's2p-body');
  const when = whenLine(now);
  const title = el(doc, 'h2'); title.id = 's2p-title'; title.append(el(doc, 'span', null, '키우기 시즌 2'), el(doc, 'strong', null, '몬스터 영토전'));
  const whenP = el(doc, 'p', 's2p-when'); whenP.append(el(doc, 'b', null, when.strong), el(doc, 'span', null, when.tag));
  const points = el(doc, 'ul', 's2p-points');
  for (const t of ['⚔️ DJ끼리 땅따먹기 · 영지전', '👹 30분마다 · 보스 토벌', '🐾 !산책으로 몬스터 만나고 키우기']) points.append(el(doc, 'li', null, t));
  const more = el(doc, 'p', 's2p-more'); more.append('자세한 내용은 ', el(doc, 'b', null, '키우기.com'), ' 에서 확인하세요');
  const actions = el(doc, 'div', 's2p-actions');
  const close = el(doc, 'button', 's2p-close', '닫기'); close.type = 'button';
  if (typeof openKiugi === 'function') {
    const go = el(doc, 'button', 's2p-go', '키우기.com 열기'); go.type = 'button';
    go.addEventListener('click', () => { void Promise.resolve().then(() => openKiugi()).catch(() => {}); });
    actions.append(go);
  }
  actions.append(close);
  const week = el(doc, 'label', 's2p-week'); const check = doc.createElement('input'); check.type = 'checkbox'; week.append(check, '일주일간 표시하지 않기');
  body.append(el(doc, 'p', 's2p-eyebrow', 'KIUGI · SEASON 2'), el(doc, 'p', 's2p-hook', PRIZE_LINE), el(doc, 'p', 's2p-sub', '시즌 2 땅 1등 DJ에게 드려요'), title, whenP, points, more, actions, week);
  box.append(art, x, body); back.append(box);
  let done = false;
  const finish = () => {
    if (done) return; done = true;
    if (check.checked) hideForWeek(Date.now(), storage);
    back.remove(); doc.removeEventListener('keydown', onKey);
    onClose?.({ hidden: check.checked });
  };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); finish(); } };
  x.addEventListener('click', finish); close.addEventListener('click', finish);
  doc.addEventListener('keydown', onKey);
  doc.body.append(back);
  setTimeout(() => { try { close.focus(); } catch {} }, 50);
  return { box: back, close: finish, check };
}

// 켤 때 부른다: 띄울 때가 되면 다른 창이 닫히길 기다렸다가(최대 3분) 띄운다
export async function showS2Poster({ doc = globalThis.document, storage = globalThis.localStorage, openKiugi = null, wait = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  if (!posterDue(Date.now(), storage)) return null;
  await wait(1500);
  for (let i = 0; i < 360 && doc.querySelector(OTHER); i++) await wait(500);
  if (!posterDue(Date.now(), storage) || doc.querySelector('.s2p-back')) return null;
  return renderS2Poster({ doc, storage, openKiugi });
}
