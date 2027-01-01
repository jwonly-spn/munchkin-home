// 업데이트 없이 띄우는 봇 안내 창(2026-12-03 사용자 "앞으로는 업데이트 안해도 우리가 원할 때 마다 안내창을 띄우고 바꿀 수 있도록"):
//  내용은 서버 표 jl_popups(넣고 바꾸고 끄기는 운영자 — 사용자가 말하면 PC 의 Claude 가 SQL 로) → 함수 notices popups → 본체 popup-board.cjs(studioWindow.popups('list')).
//  · 고르기(popupChoice): 서버 목록(새것부터)에서 누구에게(target — all · kiugi-on · no-pass)와 얼마나 자주(repeat — once · daily · every)가 맞는 첫 것.
//    본 기록은 이 PC localStorage SEEN_KEY({번호: 한국 날짜}) — 띄울 때 적는다(once 는 한 번 띄우면 끝).
//  · 모양 세 가지: plain(먼치킨 화이트 갤러리 — 흰 카드, 먼치킨 그림) · season(어두운 바탕·금빛) · event(서버 그림을 크게 쓰는 이벤트 창 — event-popup.js).
//    그림은 봇에 들어 있는 것만(ART — 서버는 이름만 고른다) · 주소는 받지 않는다 · 글은 모두 textContent 로만.
//  · 단추 동작(action)은 정해 둔 것만: close · kiugi-site(키우기.com) · page:<봇 화면> · discord(디스코드 먼치킨 DJ 모임 — 본체가 정한 한 주소)
//    · pay(먼치킨.com 이용권 신청 화면) · kiugi-join(키우기 시즌에 바로 참가 — 모양 event 에서만). 실제로 하는 것은 부른 쪽(manager.js)이 준 act(). 이 판이 모르는 동작은 닫기로 본다(단추 글도 [확인] — 2026-12-12 이벤트 안내 창).
//  · 본 기록(2026-12-12 대격변 — 지원 님 이벤트): 이 PC 의 본 기록에 더해, 먼치킨에 로그인했으면 서버(notices popups/seen)에 회원 열쇠(해시)로도 적어
//    PC·먼치킨 LIVE 안·먼치킨 모바일에서 같은 사람에게 once 는 한 번만 · daily 는 하루 한 번만 뜨게 한다(서버가 답의 seen 칸으로 알려 줌 — popupChoice remote).
//  · 켤 때 부르는 곳: 봇 manager.js startupServerPopup()(켤 때 차례 startup-gate 'server' — 업데이트 소식 다음) — 봇 본 창 · 먼치킨 모바일(web-bridge).
//    먼치킨 LIVE 본 창은 server-popup-studio.js(2026-12-13 — LIVE 안 먼치킨 화면은 안 띄움 · LIVE 가 이어져 켜져 있으면 봇 창도 안 띄움). 뜰 때 스프링 한 번 + 뜨는 소리(pop) 외에 계속 움직이는 효과·소리 없음.
import { LETTERS, renderLetter } from './server-letters.js';
import { renderPosters, posterSrc } from './event-posters.js';
import { renderEvent } from './event-popup.js';

export const SEEN_KEY = 'jun.serverPopup.seen';
// [오늘은 그만 보기](12/12 밤 지원 님 "이벤트 창 닫을 때 오늘은 더이상 보지않기도 만들어"): 안내 번호 → 그 한국 날짜(이 기기에만)
export const SNOOZE_KEY = 'jun.serverPopup.snooze';
// 이미 이용권을 산 사람(12/12 밤 지원 님 "이미 구매한 사람들한텐 안 뜨게"): 대상 no-pass 는 이용권 상태(account('pass') — munchkin-pass.cjs view · 먼치킨 모바일 web-bridge passView)를 본다.
//  산 것으로 보는 것: 끝날(until)이 유료화 시각(2027-01-01 0시 한국) 뒤 — 12월 전 결제는 1/1 부터 세므로 늘 그 뒤 · 엠베서더 · 계좌이체 "입금했어요"(sent·waiting) · 입금 확인 전 먼저 쓰기(temp)
//  산 것이 아닌 것: 추억앨범만(kind album) · 12월 무료(끝날이 12/31 — 유료화 전) · 로그인 안 함 · 상태를 못 받음(그때는 띄운다 — 사러 갈 사람에게 안 보이는 것보다 낫다)
export const PAID_FROM = Date.parse('2027-01-01T00:00:00+09:00');
export function hasPass(v, now = Date.now()) {
  if (!v || typeof v !== 'object') return false;
  if (v.ambassador === true || v.sent === true || Number(v.waiting) > 0 || v.temp === true) return true;
  // 끝날은 유료화 시각과 지금 중 늦은 때보다 뒤여야 한다(1월 뒤 끝난 이용권은 산 사람이 아님 — 검토 1)
  return v.kind !== 'album' && Number(v.until) > Math.max(PAID_FROM, now);
}
export const ART = Object.freeze({
  mascot: '/bot/mascot/aegyo-1.webp',
  'mascot-happy': '/bot/mascot/peek-happy.webp',
  'mascot-wow': '/bot/mascot/peek-wow.webp',
  'mascot-worried': '/bot/mascot/worried.webp'
});
export const POPUP_TEXT = Object.freeze({ ok: '확인', close: '닫기', busy: '잠시만요…', snooze: '오늘은 그만 보기', never: '다시 보지 않기' });
// [다시 보지 않기](12/21 지원 님 "그 다시 보지 않기 만들고, 그거 안누른 사람들은 계속 뜨게 해줘"): 켤 때마다 뜨는 안내(every)를 이 기기에서 영영 끈다. 안내 번호 → 누른 한국 날짜
export const NEVER_KEY = 'jun.serverPopup.never';
// 이 판이 아는 단추 동작(그 밖은 닫기로 — actionOf)
const KNOWN_ACTION = /^(close|kiugi-site|kiugi-join|discord|pay|page:[a-z][a-z0-9-]{1,30})$/;
export const actionOf = (popup) => (typeof popup?.action === 'string' && KNOWN_ACTION.test(popup.action) ? popup.action : 'close');
// 먼치킨 LIVE 본 창이 띄울 수 있는 안내인가(2026-12-13 — server-popup-studio.js): 대상 all·no-pass · 단추 close·pay·discord·kiugi-site.
//  키우기 상태가 필요한 대상·봇 화면이 있어야 하는 동작(page:)은 LIVE 가 못 하니 봇 본 창·LIVE 안 먼치킨 화면이 그대로 띄운다(manager.js startupServerPopup).
export const LIVE_TARGETS = Object.freeze(['all', 'no-pass']), LIVE_ACTIONS = Object.freeze(['close', 'pay', 'discord', 'kiugi-site', 'kiugi-join']);
// 분리된 봇과 연결한 빵떡에는 전체 공지를 대신 띄우는 창이 없다.
export const liveCan = (p) => globalThis.window?.junApp?.program!=='bot' && Boolean(p) && LIVE_TARGETS.includes(p.target) && LIVE_ACTIONS.includes(actionOf(p));
// 서버 줄 하나를 화면에 넘길 모양으로(먼치킨 모바일은 본체 없이 바로 받아서 여기서 다듬는다 — 본체 popup-board.cjs shapePopup 과 같은 규칙) · 틀리면 null
const TARGETS = ['all', 'kiugi-on', 'no-pass'], REPEATS = ['once', 'daily', 'every'], THEMES = ['plain', 'season', 'event'];
const ART_RE = /^[a-z][a-z0-9-]{1,30}$/, ACTION_RE = /^[a-z][a-z0-9-]{1,30}(?::[a-z][a-z0-9-]{1,30})?$/, DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const clip = (v, n) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, n);
export function cleanPopup(r) {
  if (!r || typeof r !== 'object' || !Number.isSafeInteger(r.id) || r.id <= 0) return null;
  if (!TARGETS.includes(r.target) || !REPEATS.includes(r.repeat) || !THEMES.includes(r.theme) || typeof r.action !== 'string' || !ACTION_RE.test(r.action)) return null;
  const title = typeof r.title === 'string' ? clip(r.title, 40) : '';
  if (!title) return null;
  const until = r.until === null || r.until === undefined ? null : (typeof r.until === 'number' ? r.until : Date.parse(String(r.until)));
  if (until !== null && !Number.isFinite(until)) return null;
  const points = Array.isArray(r.points) ? r.points.slice(0, 4).map((p) => clip(p, 60)).filter(Boolean) : [];
  return {id: r.id, target: r.target, repeat: r.repeat, theme: r.theme, art: typeof r.art === 'string' && ART_RE.test(r.art) ? r.art : null,
    kicker: clip(r.kicker, 40), title, body: clip(r.body, 400), points, button: clip(r.button, 24), action: r.action, until,
    seen: typeof r.seen === 'string' && DAY_RE.test(r.seen) ? r.seen : null};
}
export const cleanPopups = (list, now = Date.now()) => (Array.isArray(list) ? list.slice(0, 20).map(cleanPopup).filter((p) => p && (p.until === null || p.until > now)).slice(0, 5) : []);
// 서버가 알려 준 본 날짜(답의 seen 칸) → {번호: 날짜}
export const remoteSeen = (list) => Object.fromEntries((Array.isArray(list) ? list : []).filter((p) => p && typeof p.seen === 'string' && DAY_RE.test(p.seen)).map((p) => [String(p.id), p.seen]));
// 회원 열쇠: 회원 번호(m…)를 그대로 보내지 않고 해시 앞 32자만(서버 본 기록 칸) · 회원 번호가 없거나 해시를 못 하면 null
export async function popupKey(memberId, subtle = globalThis.crypto?.subtle) {
  if (typeof memberId !== 'string' || !/^m[a-z0-9]{6,20}$/.test(memberId) || !subtle) return null;
  try {
    const buf = await subtle.digest('SHA-256', new TextEncoder().encode('munchkin-popup/1:' + memberId));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
  } catch { return null; }
}

// 한국 날짜(YYYY-MM-DD)
export function kstDay(ms) {
  const t = Number(ms);
  return Number.isFinite(t) ? new Date(t + 9 * 3600000).toISOString().slice(0, 10) : '';
}
const readSeen = (storage) => { try { const v = JSON.parse(storage?.getItem(SEEN_KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
// 누구에게: 키우기 상태(f/kiugi/state)가 필요한 것은 state 로 본다(못 받았으면 null — 그 안내는 건너뛴다)
export function targetOk(popup, state, now = Date.now(), pass = null) {
  if (popup?.target === 'all') return true;
  if (popup?.target === 'kiugi-on') return state?.enabled === true && state.paused !== true;
  if (popup?.target === 'no-pass') return !hasPass(pass, now);
  return false;
}
// 얼마나 자주
// remote: 서버가 알려 준 본 날짜({번호: 날짜}) — 이 PC 기록과 둘 중 늦은 날짜로 본다
export function repeatOk(popup, { now = Date.now(), storage = globalThis.localStorage, remote = null } = {}) {
  const mine = readSeen(storage)[String(popup?.id)], far = remote && typeof remote === 'object' ? remote[String(popup?.id)] : undefined;
  const seen = mine === undefined ? far : far === undefined ? mine : (String(far) > String(mine) ? far : mine);
  if (popup?.repeat === 'every') return true;
  if (popup?.repeat === 'daily') return seen !== kstDay(now);
  if (popup?.repeat === 'once') return seen === undefined;
  return false;
}
export const needsPass = (list) => Array.isArray(list) && list.some((p) => p?.target === 'no-pass');
const readSnooze = (storage) => { try { const v = JSON.parse(storage?.getItem(SNOOZE_KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
export const snoozedToday = (id, { now = Date.now(), storage = globalThis.localStorage } = {}) => readSnooze(storage)[String(id)] === kstDay(now);
export function markPopupSnoozed(id, { now = Date.now(), storage = globalThis.localStorage } = {}) {
  try { const v = readSnooze(storage); delete v[String(id)]; v[String(id)] = kstDay(now); const keep = Object.entries(v).slice(-30); storage?.setItem(SNOOZE_KEY, JSON.stringify(Object.fromEntries(keep))); } catch {}
}
const readNever = (storage) => { try { const v = JSON.parse(storage?.getItem(NEVER_KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
export const neverAgain = (id, { storage = globalThis.localStorage } = {}) => Object.hasOwn(readNever(storage), String(id));
export function markPopupNever(id, { now = Date.now(), storage = globalThis.localStorage } = {}) {
  try { const v = readNever(storage); delete v[String(id)]; v[String(id)] = kstDay(now); const keep = Object.entries(v).slice(-60); storage?.setItem(NEVER_KEY, JSON.stringify(Object.fromEntries(keep))); } catch {}
}
// 바로 참가하는 안내: 키우기 상태를 받았고 시즌이 안 끝났을 때만 띄운다(상태를 넘기지 않는 화면에서는 건너뛴다)
export const needsJoin = (list) => Array.isArray(list) && list.some((p) => p?.action === 'kiugi-join');
export const joinOk = (popup, state) => popup?.action !== 'kiugi-join' || (popup.theme === 'event' && Boolean(state?.season3) && state.season3.over !== true);
export const needsKiugi = (list) => Array.isArray(list) && list.some((p) => p?.target === 'kiugi-on');
// 띄울 것 하나(없으면 null)
export function popupChoice(list, { state = null, now = Date.now(), storage = globalThis.localStorage, remote = null, pass = null, join = null } = {}) {
  if (!Array.isArray(list)) return null;
  return list.find((p) => p && typeof p === 'object' && Number.isSafeInteger(p.id) && (p.until == null || p.until > now) && targetOk(p, state, now, pass) && joinOk(p, join) && repeatOk(p, { now, storage, remote }) && !snoozedToday(p.id, { now, storage }) && !neverAgain(p.id, { storage })) || null;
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
  if (css) return; css = true;
  const s = doc.createElement('style'); s.id = 'server-popup-css';
  s.textContent = `
.svp-back{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;background:rgba(18,18,24,.55);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);animation:svp-fade .25s ease}
.svp{position:relative;box-sizing:border-box;width:min(540px,100%);max-height:calc(94vh / var(--page-zoom,1));overflow:auto;border-radius:24px;background:#fff;color:#1d1d1f;box-shadow:0 30px 90px rgba(0,0,0,.35);letter-spacing:-.02em;word-break:keep-all;overflow-wrap:anywhere;animation:svp-pop .35s cubic-bezier(.2,.7,.2,1);font-family:inherit}
.svp-art{position:relative;height:190px;border-radius:24px 24px 0 0;overflow:hidden;background:radial-gradient(circle at 50% 80%,#fff 0 22%,transparent 46%),linear-gradient(135deg,#fff6dc 0%,#fff1f4 55%,#f3f0ff 100%)}
.svp-art img{position:absolute;left:50%;bottom:-6px;width:180px;height:auto;transform:translateX(-50%)}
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
.svp-snooze{display:block;margin:10px auto 0;min-height:32px;padding:0 10px;border:0;background:none;color:#6e6e73;font:inherit;font-size:13.5px;font-weight:700;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.svp-snooze:hover{color:#1d1d1f;background:none}
/* season 모양(어두운 바탕·금빛) */
.s2p-back{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;background:rgba(4,5,10,.78);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:s2p-fade .35s ease}
.s2p{position:relative;width:min(640px,100%);max-height:calc(94vh / var(--page-zoom,1));overflow:auto;border-radius:22px;color:#ece6d6;background:#07080f;border:1px solid rgba(255,214,140,.45);box-shadow:0 0 90px -20px rgba(255,160,60,.55),0 40px 90px rgba(0,0,0,.7);animation:s2p-pop .5s cubic-bezier(.2,.7,.2,1);font-family:inherit}
.s2p-art{position:relative;height:clamp(150px,30vh,250px);background:#1a1408 center 40%/cover no-repeat;border-radius:22px 22px 0 0}
.s2p-art::after{content:'';position:absolute;inset:0;border-radius:inherit;background:linear-gradient(180deg,rgba(7,8,15,0) 30%,rgba(7,8,15,.65) 75%,#07080f),radial-gradient(ellipse at 50% 40%,transparent 50%,rgba(20,10,0,.45))}
.s2p-x{position:absolute;right:12px;top:12px;z-index:2;width:38px;height:38px;border-radius:50%;border:0;background:rgba(7,8,15,.75);color:#fff;font-size:22px;line-height:1;cursor:pointer}
.s2p-body{position:relative;margin-top:-70px;padding:0 28px 22px;display:grid;justify-items:center;text-align:center}
.s2p-eyebrow{margin:0;font-size:12px;font-weight:800;letter-spacing:.32em;color:#f2c46a}
.s2p h2{margin:14px 0 0;display:grid;gap:4px}
.s2p h2 span{font-size:clamp(17px,2.6vw,22px);font-weight:800;color:#e7dcc2}
.s2p h2 strong{font-size:clamp(46px,8.6vw,78px);line-height:.95;font-weight:900;letter-spacing:-.07em;background:linear-gradient(180deg,#fff6dd,#ffd98a 40%,#e09a35 75%,#8a4d14);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 22px rgba(255,150,50,.35));padding:0 .05em .04em}
.s2p-points{margin:16px 0 0;padding:0;list-style:none;display:grid;gap:7px;width:100%;max-width:420px}
.s2p-points li{padding:10px 14px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);font-size:15px;font-weight:700;color:#fff;text-align:left}
.s2p-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:14px}
.s2p-actions button{min-height:46px;padding:0 22px;border-radius:12px;font:inherit;font-size:15px;font-weight:800;cursor:pointer}
.s2p-go{border:0;color:#1b1206;background:linear-gradient(180deg,#ffe7ad,#f2c46a 55%,#d69a3c)}
.s2p-close{border:1px solid rgba(255,214,140,.35);background:rgba(255,255,255,.04);color:#efe5cd}
@keyframes s2p-fade{from{opacity:0}}@keyframes s2p-pop{from{opacity:0;transform:translateY(24px) scale(.97)}}
@media (prefers-reduced-motion:reduce){.s2p-back,.s2p{animation:none}}
.s2p button:focus-visible{outline:2px solid #ffe2a3;outline-offset:3px}
.s2p.svp-noart .s2p-body{margin-top:0;padding-top:30px}
.s2p .svp-snooze{color:#d8ccb0}
/* MUMU Studio 본 창(2026-12-13): LIVE 의 제목·단추 테두리 규칙(어두운 화면 글자색 등)이 흰 카드 안까지 오지 않게 — 봇 본 창과 같은 색으로 묶는다 */
.svp-back .svp h2{color:#1d1d1f;-webkit-text-fill-color:currentColor}.svp-back .svp .svp-close{border:1px solid #d2d2d7}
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
// never: 주면 켤 때마다 뜨는 안내(every)의 아래 단추가 [다시 보지 않기](누르면 이 기기에서 영영 안 뜸)가 된다(없으면 예전처럼 [오늘은 그만 보기])
export function renderServerPopup(popup, { doc = globalThis.document, act = null, onClose = null, snooze = null, never = null, kiugi = null } = {}) {
  if (Object.hasOwn(LETTERS, popup.art)) {
    return renderLetter(LETTERS[popup.art], {doc, onClose, labels: POPUP_TEXT,
      snoozeToday: popup.repeat === 'every' && typeof snooze === 'function' ? () => snooze(popup.id) : null});
  }
  const every = popup.repeat === 'every';
  const rest = every && typeof never === 'function' ? {label: POPUP_TEXT.never, run: never} : every && typeof snooze === 'function' ? {label: POPUP_TEXT.snooze, run: snooze} : null;
  if (popup.theme === 'event') return renderEvent(popup, {doc, action: actionOf(popup), act, onClose, kiugi, rest, ok: POPUP_TEXT.ok});
  ensureCss(doc);
  // 포스터 받기(event-posters.js): 켤 때마다 뜨는 안내면 아래 단추(다시 보지 않기 · 오늘은 그만 보기)는 다른 안내 창과 같은 규칙
  if (posterSrc(popup.art)) {
    return renderPosters(popup, {doc, onClose, labels: POPUP_TEXT, rest});
  }
  const season = popup.theme === 'season';
  const back = el(doc, 'div', season ? 's2p-back svp-mark' : 'svp-back svp-mark');
  back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); back.setAttribute('aria-labelledby', 'svp-title');
  const box = el(doc, 'div', season ? 's2p' : 'svp');
  const artName = popup.art && Object.hasOwn(ART, popup.art) ? popup.art : null;
  let art = null;
  if (season) { if (artName) { art = el(doc, 'div', 's2p-art'); art.style.backgroundImage = `url('${ART[artName]}')`; } else box.className += ' svp-noart'; }
  else if (artName) {
    art = el(doc, 'div', 'svp-art');
    const img = doc.createElement('img'); img.src = ART[artName]; img.alt = ''; art.append(img);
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
  const action = actionOf(popup);
  // 이 판이 모르는 동작이면 닫기 + [확인](서버가 정한 단추 글은 그 동작을 뜻하므로 쓰지 않는다)
  const goLabel = action === 'close' && popup.action !== 'close' ? POPUP_TEXT.ok : (popup.button || POPUP_TEXT.ok);
  const go = el(doc, 'button', season ? 's2p-go' : 'svp-go', goLabel); go.type = 'button'; actions.append(go);
  let later = null;
  if (action !== 'close') { later = el(doc, 'button', season ? 's2p-close' : 'svp-close', POPUP_TEXT.close); later.type = 'button'; actions.append(later); }
  const msg = el(doc, 'p', 'svp-msg'); msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
  // [오늘은 그만 보기]: 켤 때마다 뜨는 안내(every)만(daily 는 띄울 때 이미 오늘 본 것으로 적힌다) · 누르면 오늘(한국 날짜) 이 기기에서 더 안 뜨고 닫힌다
  let restButton = null;
  const forever = popup.repeat === 'every' && typeof never === 'function';
  if (forever) { restButton = el(doc, 'button', 'svp-snooze', POPUP_TEXT.never); restButton.type = 'button'; }
  else if (popup.repeat === 'every' && typeof snooze === 'function') { restButton = el(doc, 'button', 'svp-snooze', POPUP_TEXT.snooze); restButton.type = 'button'; }
  body.append(actions, ...(restButton ? [restButton] : []), msg);
  if (art) box.append(art);
  box.append(x, body); back.append(box);

  let done = false, busy = false, acted = false, snoozed = false;
  const finish = () => {
    if (done || busy) return; done = true;
    back.remove(); doc.removeEventListener('keydown', onKey);
    onClose?.({ acted, ...(snoozed ? { snoozed: true } : {}) });
  };
  go.addEventListener('click', () => {
    if (busy) return;
    if (action === 'close' || typeof act !== 'function') { finish(); return; }
    busy = true; go.disabled = true; if (later) later.disabled = true; go.textContent = POPUP_TEXT.busy; msg.textContent = '';
    void Promise.resolve().then(() => act(action)).then(() => { busy = false; acted = true; finish(); }, (e) => {
      busy = false; go.disabled = false; if (later) later.disabled = false; go.textContent = goLabel;
      msg.textContent = String(e?.message || '잘 안 됐어요. 잠시 뒤 다시 눌러 주세요.').slice(0, 160);
    });
  });
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); finish(); } };
  x.addEventListener('click', finish); later?.addEventListener('click', finish);
  restButton?.addEventListener('click', () => { if (busy) return; try { (forever ? never : snooze)(popup.id); } catch {} snoozed = true; finish(); });
  doc.addEventListener('keydown', onKey);
  doc.body.append(back);
  // 뜰 때 움직임(2026-12-13 — 0.25.1 대화상자와 같은 쫀득한 스프링 · mk-feel.js springIn): 움직임을 켠 화면(html[data-motion=full])만 — CSS 올라오기 대신.
  //  봇 본 창·LIVE 본 창·먼치킨 모바일 모두 mk-feel.js 를 이미 불러 두므로 같은 것을 쓴다. 못 불러오면 그냥 보인다(창은 그대로).
  if (doc.documentElement?.dataset?.motion === 'full') {
    box.style.animation = 'none';
    void import('./mk-feel.js').then((m) => { if (!box.isConnected) return; void m.springIn?.(box); try { m.playSound?.('pop'); } catch {} }).catch(() => {});
  }
  setTimeout(() => { try { go.focus(); } catch {} }, 50);
  return { box: back, close: finish, goButton: go };
}
// 띄우고 닫힐 때까지 기다린다 → {acted}
export function showServerPopup(popup, { doc = globalThis.document, act = null, snooze = (id) => markPopupSnoozed(id), never = null } = {}) {
  return new Promise((resolve) => {
    if (doc.querySelector('.svp-mark')) { resolve({ acted: false }); return; }
    renderServerPopup(popup, { doc, act, onClose: resolve, snooze, never });
  });
}
