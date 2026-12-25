// 영토 지도 참가 안내 창(2026-12-03 사용자 "지도에 참가중이지 않고 키우기만 쓰는 사람들 대상으로 안내창이 떴으면 좋겠어"):
//  12/2 테네브·공백·온별·하란·DJ망이 방처럼 키우기는 켜져 있는데 영토 지도에 참가하지 않은 방(답 전·[나중에])은 땅 넓히기·자동 영지전이 빠진다.
//  0.24.6 에 키우기 화면 맨 위 한 줄·대표팀 칸 단추를 넣었지만 그 화면을 열어야 보인다 → 봇을 켤 때 큰 창으로 알린다.
//  · 고르기(joinChoice): 키우기 켜짐 · 시즌 중(paused 아님) · 이번 시즌에 지도 있음(map.on) · 영토 서버가 있는 판(map.server) · 참가 안 함(answer 'join' 아님) ·
//    시즌 지도 안 닫힘 · 시즌 2 끝(12/31 23:59:59) 전 · 한국 날짜로 오늘 처음(localStorage SEEN_KEY) → true. 참가하면 다시 안 뜬다.
//  · 켤 때 부르는 곳: 봇 manager.js startupMapJoin()(켤 때 차례 startup-gate 'map' — 업데이트 소식 다음, 베타 모집·시즌 2 포스터 앞). 봇 프로그램 본 창만.
//  · [지도에 참가하기] = 키우기 화면 참가 단추와 같은 길(부른 쪽이 준 join() — f/kiugi/map answer 'join') → 창 안에서 "참가했어요"로 바뀐다.
//    [나중에]·×·Esc = 닫기(답은 바꾸지 않는다 — 다음 날 켤 때 다시).
//  · 모양: 시즌 2 포스터(s2-poster.js)와 같은 틀(어두운 바탕·금빛 · 대륙 그림 — 빈 자리 "?" 하나) · 글은 모두 textContent 로만 ·
//    주소는 열지 않는다(키우기.com 은 본체 openKiugi). 계속 움직이는 효과·소리 없음.
import { ensureCss as ensureS2Css, S2_END, PRIZE_LINE } from './s2-poster.js';
import { mapJoinText } from './map-join-text.js';

export const SEEN_KEY = 'jun.s2join.seenDay';
export const JOIN_TEXT = Object.freeze({
  eyebrow: 'KIUGI · SEASON 2',
  kicker: '우리 방송은 아직',
  title: '지도에 없어요',
  lead: ['키우기는 잘 돌아가고 있어요.', '영토 지도에만 아직 참가하지 않았어요.'],
  points: ['👹 보스를 잡으면 우리 땅이 넓어져요', '🐲 1시간마다 자동 영지전 · 이기면 식민지', `🏆 땅 1등 DJ에게 ${PRIZE_LINE}`],
  safe: ['지도에는 방송 이름과 땅 넓이만 보여요.', '청취자 닉네임은 올라가지 않아요.'],
  join: '지도에 참가하기',
  later: '나중에',
  busy: '참가하는 중…',
  doneKicker: '영토 지도에',
  doneTitle: '참가했어요',
  doneLead: ['다음 보스부터 우리 땅이 넓어져요.', '자동 영지전도 다음 판부터 열려요.'],
  site: '키우기.com 에서 지도 보기',
  close: '닫기'
});

// 한국 날짜(YYYY-MM-DD)
export function kstDay(ms) {
  const t = Number(ms);
  return Number.isFinite(t) ? new Date(t + 9 * 3600000).toISOString().slice(0, 10) : '';
}
const read = (storage, key) => { try { return storage?.getItem(key) ?? null; } catch { return null; } };

// 띄울까: 엔진 키우기 상태(f/kiugi/state)로 정한다 → true | false
export function joinChoice(state, { now = Date.now(), storage = globalThis.localStorage } = {}) {
  if (!needsMapJoin(state, now)) return false;
  return read(storage, SEEN_KEY) !== kstDay(now);
}
// 키우기는 켰는데 영토 지도에 참가 안 한 방인가(본 날짜는 보지 않는다 — 서버 안내 창 server-popup.js 의 target 'map-not-joined' 도 쓴다)
export function needsMapJoin(state, now = Date.now()) {
  const m = state?.map;
  if (state?.enabled !== true || state.paused === true || !m || typeof m !== 'object') return false;
  if (m.on !== true || m.server !== true || m.answer === 'join' || m.closed === true) return false;
  return now <= S2_END;
}
// 오늘 띄웠다고 적는다(저장하지 못하면 false — 던지지 않는다)
export function markJoinSeen(now = Date.now(), storage = globalThis.localStorage) {
  try { storage?.setItem(SEEN_KEY, kstDay(now)); return Boolean(storage); } catch { return false; }
}

let css = false;
function ensureCss(doc) {
  ensureS2Css(doc);
  if (css) return; css = true;
  const s = doc.createElement('style'); s.id = 's2-join-poster-css';
  s.textContent = `
.s2j-me{position:absolute;z-index:1;left:41%;top:52%;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;border:2px dashed #ffe2a3;color:#ffe2a3;font-size:17px;font-weight:900;background:rgba(7,8,15,.6);box-shadow:0 6px 14px rgba(0,0,0,.5)}
.s2j-lead{margin:14px 0 0;display:grid;gap:2px;font-size:16px;line-height:1.5;font-weight:700;color:#efe5cd}
.s2j-safe{margin:14px 0 0;display:grid;gap:1px;font-size:13px;line-height:1.5;color:#bdb39b}
.s2j-msg{margin:10px 0 0;font-size:14px;font-weight:700;color:#ffb4a0}
.s2j-msg:empty{display:none}
.s2p .s2p-go[disabled],.s2p .s2p-close[disabled]{opacity:.65;cursor:progress}
.s2p.s2j-done .s2j-me{border-style:solid;color:#1b1206;background:linear-gradient(180deg,#ffe7ad,#f2c46a 55%,#d69a3c)}`;
  doc.head.append(s);
}

const el = (doc, tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const lines = (doc, cls, list) => { const p = el(doc, 'p', cls); for (const t of list) p.append(el(doc, 'span', null, t)); return p; };

// 창을 그린다(기다리지 않고 바로) → {box, close, joinButton}
//  join(): 참가 보내기(던지면 창에 까닭을 보이고 다시 누를 수 있다) · openKiugi(): 본체가 키우기.com 을 연다(없으면 그 단추 없음) · onClose({joined})
export function renderJoinPoster({ doc = globalThis.document, join = null, openKiugi = null, onClose = null } = {}) {
  ensureCss(doc);
  const back = el(doc, 'div', 's2p-back s2j-back'); back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); back.setAttribute('aria-labelledby', 's2j-title');
  const box = el(doc, 'div', 's2p s2j');
  const art = el(doc, 'div', 's2p-art'); art.setAttribute('aria-hidden', 'true');
  for (const [k, t] of [['a', '🏰'], ['b', '🏰'], ['c', '🏰']]) art.append(el(doc, 'span', `s2p-flag ${k}`, t));
  const me = el(doc, 'span', 's2j-me', '?'); art.append(me);
  const x = el(doc, 'button', 's2p-x', '×'); x.type = 'button'; x.setAttribute('aria-label', '닫기');
  const body = el(doc, 'div', 's2p-body');
  const kicker = el(doc, 'span', null, JOIN_TEXT.kicker), big = el(doc, 'strong', null, JOIN_TEXT.title);
  const title = el(doc, 'h2'); title.id = 's2j-title'; title.append(kicker, big);
  let lead = lines(doc, 's2j-lead', JOIN_TEXT.lead);
  const points = el(doc, 'ul', 's2p-points');
  for (const t of JOIN_TEXT.points) points.append(el(doc, 'li', null, t));
  const safe = lines(doc, 's2j-safe', JOIN_TEXT.safe);
  const actions = el(doc, 'div', 's2p-actions');
  const go = el(doc, 'button', 's2p-go', JOIN_TEXT.join); go.type = 'button';
  const later = el(doc, 'button', 's2p-close', JOIN_TEXT.later); later.type = 'button';
  actions.append(go, later);
  const msg = el(doc, 'p', 's2j-msg'); msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
  body.append(el(doc, 'p', 's2p-eyebrow', JOIN_TEXT.eyebrow), title, lead, points, safe, actions, msg);
  box.append(art, x, body); back.append(box);

  let done = false, joined = false, busy = false;
  const finish = () => {
    if (done || busy) return; done = true;
    back.remove(); doc.removeEventListener('keydown', onKey);
    onClose?.({ joined });
  };
  // 참가했어요: 제목·글을 바꾸고 단추는 [키우기.com 에서 지도 보기]·[닫기]
  const showDone = () => {
    box.classList.add('s2j-done'); me.textContent = '🏰';
    kicker.textContent = JOIN_TEXT.doneKicker; big.textContent = JOIN_TEXT.doneTitle;
    const next = lines(doc, 's2j-lead', JOIN_TEXT.doneLead); lead.replaceWith(next); lead = next;
    points.remove(); safe.remove(); msg.textContent = '';
    actions.replaceChildren();
    if (typeof openKiugi === 'function') {
      const site = el(doc, 'button', 's2p-go', JOIN_TEXT.site); site.type = 'button';
      site.addEventListener('click', () => { void Promise.resolve().then(() => openKiugi()).catch(() => {}); });
      actions.append(site);
    }
    const close = el(doc, 'button', 's2p-close', JOIN_TEXT.close); close.type = 'button';
    close.addEventListener('click', finish); actions.append(close);
    setTimeout(() => { try { close.focus(); } catch {} }, 30);
  };
  go.addEventListener('click', () => {
    if (busy || joined || typeof join !== 'function') return;
    busy = true; go.disabled = true; later.disabled = true; go.textContent = JOIN_TEXT.busy; msg.textContent = '';
    void Promise.resolve().then(() => join()).then((r) => { if (r?.map && r.map.joined !== true) throw Error(mapJoinText(r.map)); busy = false; joined = true; showDone(); }).catch((e) => {
      busy = false; go.disabled = false; later.disabled = false; go.textContent = JOIN_TEXT.join;
      msg.textContent = String(e?.message || '참가하지 못했어요. 잠시 뒤 다시 눌러 주세요.').slice(0, 160);
    });
  });
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); finish(); } };
  x.addEventListener('click', finish); later.addEventListener('click', finish);
  doc.addEventListener('keydown', onKey);
  doc.body.append(back);
  setTimeout(() => { try { go.focus(); } catch {} }, 50);
  return { box: back, close: finish, joinButton: go };
}

// 켤 때 부른다(차례는 부른 쪽이 문지기로 정한다): 창을 띄우고 닫힐 때까지 기다린다 → {joined}
export function showJoinPoster({ doc = globalThis.document, join = null, openKiugi = null } = {}) {
  return new Promise((resolve) => {
    if (doc.querySelector('.s2j-back')) { resolve({ joined: false }); return; }
    renderJoinPoster({ doc, join, openKiugi, onClose: resolve });
  });
}
