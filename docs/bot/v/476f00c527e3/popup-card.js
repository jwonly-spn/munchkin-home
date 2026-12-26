// 송출 팝업 알림 한 칸(2026-11-17 A6 — 시안 a5.html .alert): 큰 카드(아이콘·제목·둘째 줄·[감사 인사]·톱니·닫기·"뒤에 알림 n개"·남은 시간 선),
// 3초 뒤 한 줄 카드(아이콘·제목·감사 인사·닫기), 빨간 소리 끊김 알림(끌 수 없음 — 톱니·닫기 없음, [소리 확인]).
// 시청 화면 위 투명 알림 창(popup-overlay.html)이 이 칸을 그린다. 글은 모두 textContent(청취자 닉네임을 그대로 넣지 않는다).
// 아이콘은 1.5px 단색 선(SVG, 고정 글 — 이모지 아님). 모양은 popup-card.css(색은 모두 tokens.css 값).
// 2026-11-20 송출 화이트 갤러리 7(사용자: "후원 오면 휴대폰 모양 시청 화면 안 위 가운데 팝업 + 먼치킨 캐릭터가 나오면서 '누구누구 님 몇 스푼 후원' 애니메이션"):
//   송출 프로그램(body[data-program=studio])의 후원 · 팔로우 · 구독 … 카드는 새 뼈대(.wg — 먼치킨 · 금액 쿠키 · 두 줄 제목 · 등장 장면, 모양 wg-popup-card.css).
//   통합판의 카드와 빨간 소리 끊김 카드는 예전 뼈대 그대로(판정 P3). 한 카드(section)가 알림에 따라 뼈대를 갈아 끼운다.
import {MORE_TEXT, soundSay} from './live-popups.js';

const svg = (body) => `<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
export const POPUP_ICONS = Object.freeze({
  spoon: svg('<rect x="2.5" y="6" width="11" height="7.5" rx="1"/><path d="M2.5 9h11M8 6v7.5M8 6C6.5 3 4 3.5 4.8 5.5M8 6c1.5-3 4-2.5 3.2-.5"/>'),
  'paid-heart': svg('<circle cx="8" cy="8" r="5.75"/><path d="M8 10.6S5.4 9.1 5.4 7.3a1.3 1.3 0 0 1 2.6-.5 1.3 1.3 0 0 1 2.6.5C10.6 9.1 8 10.6 8 10.6z"/>'),
  like: svg('<path d="M8 13.2S2.6 10 2.6 6.3a2.7 2.7 0 0 1 5.4-1 2.7 2.7 0 0 1 5.4 1C13.4 10 8 13.2 8 13.2z"/>'),
  join: svg('<path d="M9.5 3H13v10H9.5M2.5 8h7.5M7.5 5.5 10 8l-2.5 2.5"/>'),
  follow: svg('<circle cx="6.5" cy="5.5" r="2.5"/><path d="M2 13.5c.6-2.4 2.3-3.6 4.5-3.6s3.9 1.2 4.5 3.6M12.5 4.5v4M10.5 6.5h4"/>'),
  subscribe: svg('<path d="M8 2.5l1.7 3.5 3.8.5-2.8 2.6.7 3.8L8 11.1l-3.4 1.8.7-3.8-2.8-2.6 3.8-.5z"/>'),
  sound: svg('<path d="M2.5 6v4h2.5l3.5 3V3L5 6z"/><path d="M11 6l3 4M14 6l-3 4"/>'),
  gear: svg('<circle cx="8" cy="8" r="2.2"/><path d="M8 1.8v1.8M8 12.4v1.8M1.8 8h1.8M12.4 8h1.8M3.6 3.6l1.3 1.3M11.1 11.1l1.3 1.3M3.6 12.4l1.3-1.3M11.1 4.9l1.3-1.3"/>'),
  close: svg('<path d="M4 4l8 8M12 4l-8 8"/>')
});
// 새 카드(.wg)의 톱니(2026-11-20 고침 1 — 예전 톱니 그림은 작게 보면 해 모양이라 밝기 단추로 읽힌다): 시안 g-studio 의 톱니(lucide settings, 24 눈금 선 그림). 예전 카드는 POPUP_ICONS.gear 그대로.
export const WG_GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>';
const LABELS = Object.freeze({spoon: '새 스푼 후원', 'paid-heart': '새 하찌 후원', like: '좋아요', join: '청취자 입장', follow: '새 팔로우', subscribe: '새 구독', sound: '소리 끊김'});
export const POPUP_BUTTONS = Object.freeze({thank: '감사 인사', retry: '소리 확인', gear: '받을 알림 고르기', close: '알림 닫기'});
const RETRY_TIP = '소리 칸을 열어 마이크·PC 소리가 들어오는지 봐요. 프로그램은 소리를 저절로 다시 잇고 있어요.';

// ── 순수 함수(DOM 없이 시험: tests/split/wg-studio-popup.test.mjs) ──
// 카드 너비로 세 모양(창 이름이 아니라 카드 너비 — 시안 메모 11/20): 230 이상 넓음 · 150~229 보통 · 150 밑 좁음
export function cardShape(width) { const w = Number(width); return w >= 230 ? 'wide' : w >= 150 ? 'mid' : 'narrow'; }
// 글자 단위(이모지 묶음 · 조합 자모 · 꾸밈 부호를 반으로 쪼개지 않는다)
function graphemes(text) {
  try { return Array.from(new Intl.Segmenter('ko', {granularity: 'grapheme'}).segment(text), (s) => s.segment); } catch { return Array.from(text); }
}
// 긴 이름 줄이기: fits(글)이 참이면 그대로, 아니면 끝 글자부터 글자 단위로 줄여 fits(자른 글 + '…')가 참인 가장 긴 것. 한 글자도 안 맞으면 첫 글자 + '…'.
// CSS 말줄임은 "…"와 "님" 사이가 벌어져서 쓰지 않는다. 자른 끝의 빈칸은 남기지 않는다. (대체 길 desktop/viewer-screen-preload.cjs 에 같은 함수를 옮겨 적었다 — 시험이 두 벌을 견준다)
export function fitName(name, fits) {
  const full = typeof name === 'string' ? name : '';
  if (!full || fits(full)) return full;
  const g = graphemes(full);
  for (let n = g.length - 1; n >= 1; n--) {
    if (/\s$/.test(g[n - 1])) continue;
    const cut = g.slice(0, n).join('') + '…';
    if (fits(cut)) return cut;
  }
  return g[0] + '…';
}
// 둘째 줄(금액)은 늘 다 보이게: widthAt(글, px)로 재서 start 부터 step 씩 min 까지 줄이며 full 이 room 에 들어가는 크기. 끝내 안 들어가면 short(" 후원!"을 뺀 글)를 min 으로. min 밑으로는 안 내린다.
export function fitLine2({full, short}, widthAt, room, {start, min = 12, step = 0.5} = {}) {
  for (let px = Math.max(min, Number(start) || min); px > min; px = Math.max(min, px - step)) if (widthAt(full, px) <= room) return {text: full, size: px};
  return widthAt(full, min) <= room ? {text: full, size: min} : {text: short, size: min};
}
// 쿠키 위 수의 글자 크기 단계: 3글자까지 '' · 4~5 'c2' · 6 이상 'c1'. 쿠키보다 넓거나(fitsCookie 거짓) 빈 글이면 'hide'(쿠키에는 안 쓴다)
export function cookieClass(text, fitsCookie = () => true) {
  const t = typeof text === 'string' ? text : '';
  if (!t || !fitsCookie(t)) return 'hide';
  return t.length <= 3 ? '' : t.length <= 5 ? 'c2' : 'c1';
}
// 둘째 줄을 조각으로: 앞말 · 수(코발트 굵게) · 뒷말 · " 후원!"(좁으면 뺀다). 수가 없으면 통째로 앞말.
export function line2Parts(text) {
  const t = typeof text === 'string' ? text : '', hw = t.endsWith(' 후원!') ? ' 후원!' : '', rest = hw ? t.slice(0, -hw.length) : t;
  const m = /^(\D*?)(\d[\d,.]*)(.*)$/.exec(rest);
  return m ? {pre: m[1], num: m[2], post: m[3], hw} : {pre: rest, num: '', post: '', hw};
}

function el(doc, tag, cls, text) { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
// 톱니 · 닫기 단추(예전 카드 · 새 카드가 같이 쓴다). gearIcon: 톱니 그림(새 카드는 WG_GEAR)
function iconButtons(doc, onAction, gearIcon = POPUP_ICONS.gear) {
  const gear = el(doc, 'button', 'popup-icon-btn popup-gear'); gear.type = 'button'; gear.innerHTML = gearIcon; gear.setAttribute('aria-label', POPUP_BUTTONS.gear); gear.title = POPUP_BUTTONS.gear;
  const close = el(doc, 'button', 'popup-icon-btn popup-close'); close.type = 'button'; close.innerHTML = POPUP_ICONS.close; close.setAttribute('aria-label', POPUP_BUTTONS.close); close.title = POPUP_BUTTONS.close + ' (Esc)';
  gear.addEventListener('click', () => onAction('gear'));
  close.addEventListener('click', () => onAction('close'));
  return {gear, close};
}
// 남은 시간 선(예전 카드 · 새 카드가 같이 쓴다): 남은 만큼(left/total)에서 0 까지 줄어든다. 같은 남은 시간이면 다시 시작하지 않는다. 소리 끊김은 시간이 없다 → 0.
//  돌려주는 값 = 남은 시간(ms) — 0 이면 부른 쪽이 선을 숨긴다.
function restartTimer(timer, item, payload) {
  if (item.kind === 'sound') return 0;
  const total = Math.max(1, payload.total || 1), left = Math.max(0, payload.left || 0), key = `${item.id}:${Math.round(left / 250)}`;
  if (left && timer.dataset.key !== key) {
    timer.dataset.key = key;
    timer.style.setProperty('--from', String(Math.min(1, left / total)));
    timer.style.setProperty('--left', `${left}ms`);
    timer.style.animation = 'none'; void timer.offsetWidth; timer.style.animation = '';
  }
  return left;
}
// 알림 한 칸(처음 한 번). onAction(id) — 'thank' | 'retry-audio' | 'gear' | 'close'. 뼈대(안쪽)는 칠할 때 알림에 맞는 것으로 갈아 끼운다.
const CTX = new WeakMap();
const isStudio = (doc) => doc?.body?.dataset?.program === 'studio';
// 알림 창 페이지(popup-overlay.js)가 카드를 그리기 전에 부른다(2026-11-21 마지막 고침): 본체가 값에 실어 준 표시(payload.wg — popup-overlay.cjs)가 참이면 몸통에 송출 표시를 붙이고 theme.js 에 알린다.
//  지난번 기록(localStorage jun-program — theme.js)을 못 읽는 PC 에서도 송출이면 새 카드 · 송출 색. 통합판은 wg 가 없어 아무것도 하지 않는다. → 붙였으면 true
export function markStudioPage(doc, payload, win) {
  if (payload?.wg !== true || !doc?.body || isStudio(doc)) return false;
  doc.body.dataset.program = 'studio';
  try { win?.dispatchEvent?.(new win.Event('jun-theme-refresh')); } catch {}
  return true;
}
export function createPopupCard(doc, onAction = () => {}) {
  const card = el(doc, 'section', 'popup-card');
  CTX.set(card, {doc, onAction});
  frame(card, isStudio(doc) ? 'wg' : 'classic');
  return card;
}
function frame(card, want) {
  if (card.dataset.frame === want) return;
  const {doc, onAction} = CTX.get(card) || {doc: card.ownerDocument, onAction: () => {}};
  card.dataset.frame = want; delete card.dataset.id;
  card.classList.toggle('wg', want === 'wg');
  card.classList.remove('enter', 'slim', 'bad');
  if (want !== 'wg') { delete card.dataset.shape; delete card.dataset.cookie; card.style.removeProperty?.('--bk'); card.style.removeProperty?.('--by'); }
  card.replaceChildren(...(want === 'wg' ? buildWg(doc, card, onAction) : buildClassic(doc, card, onAction)));
}
// 예전 뼈대(통합판 · 소리 끊김): 아이콘 · 제목 한 줄 · 둘째 줄 · 단추 · "뒤에 알림 n개" · 남은 시간 선
function buildClassic(doc, card, onAction) {
  const glyph = el(doc, 'span', 'popup-glyph'); glyph.setAttribute('aria-hidden', 'true');
  const text = el(doc, 'div', 'popup-text');
  const title = el(doc, 'h2', 'popup-title'), body = el(doc, 'p', 'popup-body');
  text.append(title, body);
  const acts = el(doc, 'div', 'popup-acts');
  const primary = el(doc, 'button', 'popup-primary'); primary.type = 'button';
  const {gear, close} = iconButtons(doc, onAction);
  acts.append(primary, gear, close);
  const more = el(doc, 'span', 'popup-more');
  const timer = el(doc, 'span', 'popup-timer'); timer.setAttribute('aria-hidden', 'true');
  primary.addEventListener('click', () => onAction(card.dataset.retry === '1' ? 'retry-audio' : 'thank'));
  return [glyph, text, acts, more, timer];
}
const set = (e, v) => { if (e.textContent !== v) e.textContent = v; };
// 알림 값(live-popups.js popupPayload)으로 칸을 칠한다. 같은 알림이면 바뀐 것만(화면 읽기 프로그램이 같은 글을 다시 읽지 않게).
//  opts.width: 카드 너비(시험용 — 없으면 화면에서 잰다)
export function paintPopupCard(card, payload, opts = {}) {
  const studio = isStudio(card.ownerDocument), sound = payload.item.kind === 'sound';
  frame(card, studio && !sound ? 'wg' : 'classic');
  return card.dataset.frame === 'wg' ? paintWg(card, payload, opts) : paintClassic(card, payload, studio);
}
function paintClassic(card, payload, studio) {
  const q = (s) => card.querySelector(s), item = payload.item, sound = item.kind === 'sound', fresh = card.dataset.id !== item.id;
  card.dataset.id = item.id; card.dataset.kind = item.kind;
  card.classList.toggle('bad', sound);
  card.classList.toggle('slim', !sound && item.size === 'slim');
  // 송출의 빨간 소리 끊김 카드(2026-11-21 접근성 고침 4): 본문 "n초째예요"가 1초마다 바뀌어 카드 전체(role=alert)를 화면 읽기 프로그램이 매초 다시 읽을 수 있었다
  //  → 카드는 이름표만 있는 묶음(group), 읽는 것은 숨은 한 줄(.popup-say, role=alert)이 처음 뜰 때 · n번째가 바뀔 때만. 보이는 글은 그대로. 통합판은 예전 그대로(카드 role=alert)
  const quiet = studio && sound;
  card.setAttribute('role', quiet ? 'group' : sound ? 'alert' : 'status');
  card.setAttribute('aria-label', LABELS[item.kind] || '알림');
  let say = q('.popup-say');
  if (quiet) {
    if (!say) { say = card.ownerDocument.createElement('p'); say.className = 'popup-say'; say.setAttribute('role', 'alert'); card.append(say); }
    set(say, soundSay(item));
  } else say?.remove();
  if (fresh) {
    q('.popup-glyph').innerHTML = POPUP_ICONS[item.kind] || POPUP_ICONS.spoon;
    // 송출의 빨간 소리 카드는 움직임 없이 바로(등장 장면은 후원 카드의 것)
    card.classList.remove('enter'); if (!(studio && sound)) { void card.offsetWidth; card.classList.add('enter'); }
  }
  set(q('.popup-title'), payload.text?.title || ''); q('.popup-title').title = payload.text?.title || '';
  const body = q('.popup-body'); set(body, payload.text?.body || ''); body.hidden = !payload.text?.body;
  const primary = q('.popup-primary');
  card.dataset.retry = payload.retry ? '1' : '0';
  set(primary, payload.retry ? POPUP_BUTTONS.retry : POPUP_BUTTONS.thank);
  primary.title = payload.retry ? RETRY_TIP : '채팅 칸에 감사 인사 글을 넣어 둬요(보내지는 않아요)';
  primary.hidden = !(payload.thank || payload.retry);
  q('.popup-gear').hidden = !payload.gear;
  q('.popup-close').hidden = !payload.close;
  const more = q('.popup-more'), moreText = sound ? '이 알림은 끌 수 없어요. 소리가 돌아오면 저절로 닫혀요.' : payload.pending > 0 ? `뒤에 알림 ${payload.pending.toLocaleString('ko-KR')}개 더 있어요` : '';
  set(more, moreText); more.hidden = !moreText;
  // 남은 시간 선: 남은 만큼(left/total)에서 0 까지. 같은 남은 시간이면 다시 시작하지 않는다.
  const timer = q('.popup-timer');
  timer.hidden = !restartTimer(timer, item, payload);
  return card;
}

// ── 송출의 새 카드(.wg, 2026-11-20 화이트 갤러리 7) ──────────────────────────────────────────
// 뼈대: 그림 칸(먼치킨 peek-happy · 금액 쿠키 cookie-hero + 수 · 부스러기 cookie-mini 셋 — 모두 진짜 마스코트 그림 파일, 화면 읽기에서 뺌) ·
//   제목 두 줄(이름 + 뒷말 / 둘째 줄) · 한마디 · 단추 줄([감사 인사] · "다음 알림 n") · 오른쪽 위(톱니 · 닫기) · 남은 시간 선.
// 등장 장면 · 세 모양 · 3초 뒤 한 줄은 wg-popup-card.css. 투명 알림 창은 카드 크기 그대로라 모든 조각이 카드 상자 안에서만 움직인다(카드 overflow:hidden).
// 이 카드는 투명 알림 창(popup-overlay.html)에서만 그린다 — 스푼 화면에는 아무것도 넣지 않으므로 자동 박제에 찍히지 않는다.
const ART = Object.freeze({cat: '/bot/mascot/peek-happy.webp', cookie: '/bot/mascot/cookie-hero.webp', crumbs: ['/bot/mascot/cookie-mini-2.webp', '/bot/mascot/cookie-mini-1.webp', '/bot/mascot/cookie-mini-3.webp']});
const THANK_TIP = '채팅 칸에 감사 인사 글을 넣어 둬요(보내지는 않아요)';
// 2026-11-21 사용자 "다 추천대로"(정할 것 5 · 7): "다음 알림 n"은 누르는 단추(바로 다음 카드) · [감사 인사]는 송출 창에서 Alt+Enter 로도(popup-controller.js)
export const THANK_KEY = 'Alt+Enter', THANK_KEY_TIP = `${THANK_TIP} · 단축키 ${THANK_KEY}`, NEXT_TIP = '누르면 바로 다음 알림으로 넘어가요(지금 알림은 닫혀요)';
const ENTER_MS = 1500; // 등장 장면(약 1.4초)이 끝난 뒤 표시를 뗀다 — 나중에 보이게 된 조각(늦게 온 한마디 등)이 장면을 다시 하지 않게
function img(doc, cls, src) { const e = el(doc, 'img', cls); e.setAttribute('src', src); e.setAttribute('alt', ''); e.setAttribute('draggable', 'false'); return e; }
function buildWg(doc, card, onAction) {
  const art = el(doc, 'div', 'popup-art'); art.setAttribute('aria-hidden', 'true');
  const cookie = el(doc, 'span', 'popup-cookie'); cookie.append(img(doc, '', ART.cookie), el(doc, 'b', 'popup-cookie-num'));
  // 먼치킨은 칸(.popup-cat — 아래 8px 이 흐려지는 가림막) 안에서 그림(.popup-cat-img)이 올라온다: 올라오는 동안 얼굴이 일자로 잘려 보이지 않게
  const cat = el(doc, 'span', 'popup-cat'); cat.append(img(doc, 'popup-cat-img', ART.cat));
  art.append(cat, cookie, ...ART.crumbs.map((src, i) => img(doc, `popup-crumb c${i + 1}`, src)));
  const ruler = () => { const r = el(doc, 'span', 'popup-ruler'); r.setAttribute('aria-hidden', 'true'); return r; };
  const lineKids = () => [el(doc, 'span', 'popup-pre'), el(doc, 'em', 'popup-num'), el(doc, 'span', 'popup-post'), el(doc, 'span', 'popup-hw')];
  const title = el(doc, 'h2', 'popup-title');
  const l1 = el(doc, 'span', 'popup-l1'); l1.append(el(doc, 'span', 'popup-name'), el(doc, 'span', 'popup-tail'), ruler());
  const l2 = el(doc, 'span', 'popup-l2'), l2i = el(doc, 'span', 'popup-l2i'), r2 = ruler();
  l2i.append(...lineKids()); r2.append(...lineKids()); l2.append(l2i, r2);
  title.append(l1, l2);
  const body = el(doc, 'p', 'popup-body');
  const acts = el(doc, 'div', 'popup-acts');
  const primary = el(doc, 'button', 'popup-primary', POPUP_BUTTONS.thank); primary.type = 'button'; primary.title = THANK_KEY_TIP; primary.setAttribute('aria-keyshortcuts', THANK_KEY);
  const more = el(doc, 'button', 'popup-more'); more.type = 'button'; more.title = NEXT_TIP; more.append(el(doc, 'span', 'popup-more-label'), el(doc, 'b', 'popup-more-n'));
  acts.append(primary, more);
  const btns = el(doc, 'div', 'popup-btns');
  const {gear, close} = iconButtons(doc, onAction, WG_GEAR);
  btns.append(gear, close);
  const life = el(doc, 'span', 'popup-life'); life.setAttribute('aria-hidden', 'true'); life.append(el(doc, 'i', 'popup-timer'));
  primary.addEventListener('click', () => onAction('thank'));
  more.addEventListener('click', () => onAction('next'));
  return [art, title, body, acts, btns, life];
}
const hide = (e, on) => { if (e.hidden !== on) e.hidden = on; };
function setLine(kids, parts) { ['pre', 'num', 'post', 'hw'].forEach((k, i) => set(kids[i], parts[k])); }
function paintWg(card, payload, opts) {
  const q = (s) => card.querySelector(s), item = payload.item, text = payload.text || {}, slim = item.size === 'slim';
  const fresh = card.dataset.id !== item.id, wasSlim = card.classList.contains('slim');
  card.dataset.id = item.id; card.dataset.kind = item.kind;
  // 너비는 배치 값(offsetWidth)으로 — 등장 장면의 크기 변형(scale)에 흔들리지 않게
  const width = Number(opts?.width) > 0 ? Number(opts.width) : Number(card.offsetWidth) || 0;
  if (width > 0) card.dataset.shape = cardShape(width); else if (!card.dataset.shape) card.dataset.shape = 'wide';
  const shape = card.dataset.shape;
  card.classList.toggle('slim', slim);
  card.setAttribute('role', 'status');
  // 화면 읽기 이름표: 예전 제목 글 그대로 + 한마디 + 다음 알림(두 줄 제목은 눈으로 보는 모양)
  const pending = Math.max(0, payload.pending || 0), bodyText = typeof text.body === 'string' ? text.body : '';
  const label = (text.title || '알림') + (bodyText ? ` “${bodyText}”` : '') + (pending ? `, ${MORE_TEXT(pending.toLocaleString('ko-KR'))}개` : '');
  if (card.getAttribute('aria-label') !== label) card.setAttribute('aria-label', label);
  // 등장 장면: 새 카드(다른 id)가 크게 뜰 때 한 번. 같은 카드의 글이 바뀌거나 한 줄 ↔ 크게로 바뀔 때는 다시 하지 않는다
  const view = card.ownerDocument?.defaultView, state = CTX.get(card);
  if (fresh || slim !== wasSlim) { card.classList.remove('enter'); if (state?.timer) { view?.clearTimeout?.(state.timer); state.timer = 0; } }
  if (fresh && !slim) {
    void card.offsetWidth; card.classList.add('enter');
    if (state && view?.setTimeout) state.timer = view.setTimeout(() => { state.timer = 0; if (card.dataset.freeze === undefined) card.classList.remove('enter'); }, ENTER_MS);
  }
  // 글(바뀐 것만 쓴다 — 화면 읽기 프로그램이 같은 글을 다시 읽지 않게)
  const name = q('.popup-name'), full = typeof text.name === 'string' ? text.name : '';
  if (name.title !== full) { name.title = full; set(name, full); }
  set(q('.popup-tail'), text.tail || '');
  const parts = line2Parts(text.line2 || ''), l2 = q('.popup-l2');
  if (l2.dataset.full !== (text.line2 || '')) { l2.dataset.full = text.line2 || ''; setLine(q('.popup-l2i').children, parts); }
  const body = q('.popup-body'); set(body, bodyText ? `“${bodyText}”` : ''); hide(body, !bodyText);
  const cookie = typeof text.cookie === 'string' ? text.cookie : '';
  card.dataset.cookie = cookie ? '1' : '0';
  hide(q('.popup-cookie'), !cookie); for (const c of card.querySelectorAll('.popup-crumb')) hide(c, !cookie);
  set(q('.popup-cookie-num'), cookie);
  // 단추: [감사 인사]는 스푼 · 하찌 · 구독만(payload.thank) · 톱니는 넓음 모양에서만(보통 · 좁음은 ⋯ › 팝업 알림 고르기) · "다음 알림 n"
  const primary = q('.popup-primary'), more = q('.popup-more');
  hide(primary, !payload.thank);
  hide(q('.popup-gear'), !payload.gear || shape !== 'wide');
  hide(q('.popup-close'), !payload.close);
  // 숨기기 전에: "다음 알림"에 키보드 초점이 있으면 닫기 단추로(검토 고침 작음 b — 마지막 카드에서 단추가 숨으며 초점이 사라지지 않게)
  if (!pending && card.ownerDocument?.activeElement === more) try { q('.popup-close')?.focus?.(); } catch {}
  set(q('.popup-more-label'), pending ? MORE_TEXT('') : ''); set(q('.popup-more-n'), pending ? pending.toLocaleString('ko-KR') : ''); hide(more, !pending);
  const moreName = pending ? `다음 알림 보기 — ${pending.toLocaleString('ko-KR')}개 기다려요` : ''; if (more.getAttribute('aria-label') !== moreName) more.setAttribute('aria-label', moreName);
  // 채팅 입력 칸에 글을 쓰는 동안(송출 창이 멈춤 — payload.paused): 시간 선을 세운다(마우스 올림은 :hover 가 세운다)
  if (payload.paused === true) { if (card.dataset.paused !== '1') card.dataset.paused = '1'; } else if (card.dataset.paused !== undefined) delete card.dataset.paused;
  hide(q('.popup-acts'), primary.hidden && more.hidden);
  // 남은 시간 선: 남은 만큼(left/total)에서 0 까지. 같은 남은 시간이면 다시 시작하지 않는다(예전 카드와 같은 셈)
  hide(q('.popup-life'), !restartTimer(q('.popup-timer'), item, payload));
  if (width > 0 && !(Number(opts?.width) > 0) && view?.getComputedStyle) fitWg(card, view, {full, parts, cookie, shape, slim});
  return card;
}
// 화면에서 재서 맞추기(진짜 화면에서만): 긴 이름은 글자 단위로 줄이고("…" 바로 뒤 "님"), 둘째 줄은 늘 다 보이게 줄이고, 쿠키 위 수가 쿠키보다 넓으면 빼고,
// 등장 글이 얼마나 크게(--bk) 어디서(--by) 튀어 오를지 — 카드 오른쪽 끝을 넘지 않는 만큼만(넓음 1.4배 · 보통 1.22배 · 좁음 1.12배까지).
// 재는 것은 눈에 안 보이는 자(.popup-ruler)로만 — 보이는 글은 마지막 값으로 한 번만 바꾼다. 너비는 모두 배치 값(offsetWidth · clientWidth)으로 잰다 —
// 등장 장면 도중(글이 커져 있는 동안)에 다시 재도(글꼴이 늦게 옴 · 금액이 바뀜) 같은 답이 나오게.
const GROW = Object.freeze({wide: 1.4, mid: 1.22, narrow: 1.12});
function fitWg(card, view, {full, parts, cookie, shape, slim}) {
  const q = (s) => card.querySelector(s), css = (e) => view.getComputedStyle(e), wide = (e) => e.offsetWidth;
  const title = q('.popup-title'), l1 = q('.popup-l1'), name = q('.popup-name'), tail = q('.popup-tail'), l2 = q('.popup-l2'), l2i = q('.popup-l2i');
  if (!title.offsetWidth) return; // 안 보이는 동안은 잴 수 없다
  // ① 둘째 줄: 넘치면 0.5px 씩 12px 까지 → 그래도 넘치면 " 후원!"만 뺀다 → 그래도(아주 큰 금액 · 가장 좁은 카드) 넘치면 줄을 바꿔 다 보인다
  const r2 = l2.querySelector('.popup-ruler'), kids = r2.children;
  l2.style.fontSize = ''; l2.classList.remove('wrap'); card.classList.remove('tight');
  const start = parseFloat(css(l2).fontSize) || 12, room2 = l2.clientWidth;
  const fullText = parts.pre + parts.num + parts.post + parts.hw, shortText = parts.pre + parts.num + parts.post;
  const widthAt = (t, px) => { r2.style.fontSize = px + 'px'; setLine(kids, t === fullText ? parts : {...parts, hw: ''}); return wide(r2); };
  let fit = fitLine2({full: fullText, short: shortText}, widthAt, room2, {start});
  // 넘침은 실제 너비로 본다 — " 후원!"이 없는 둘째 줄(팔로우했어요 · 구독했어요 · 좋아요 n개 · 들어왔어요)도 12px 로 안 들어가면 같은 길(접기 → 줄 바꿈)을 탄다
  let over = widthAt(fit.text, fit.size) > room2;
  // 한 줄 카드에서 금액이 안 들어가면 [감사 인사]를 먼저 접는다(마우스를 올려 다시 크게 하면 있다 — 좁음 한 줄과 같은 규칙)
  if (over && slim && !q('.popup-acts').hidden) {
    card.classList.add('tight');
    const room = l2.clientWidth;
    fit = fitLine2({full: fullText, short: shortText}, widthAt, room, {start});
    over = widthAt(fit.text, fit.size) > room;
  }
  r2.style.fontSize = ''; setLine(kids, {pre: '', num: '', post: '', hw: ''});
  if (fit.size !== start) l2.style.fontSize = fit.size + 'px';
  l2.classList.toggle('nohw', fit.text !== fullText);
  l2.classList.toggle('wrap', over);
  // ② 이름([감사 인사]를 접었으면 넓어진 칸으로)
  const r1 = l1.querySelector('.popup-ruler'), s1 = css(l1);
  const room1 = l1.clientWidth - (parseFloat(s1.paddingLeft) || 0) - (parseFloat(s1.paddingRight) || 0) - wide(tail);
  set(name, fitName(full, (t) => { r1.textContent = t; return wide(r1) <= room1; }));
  r1.textContent = '';
  // ③ 쿠키 위 수: 글자 수로 크기 단계를 먼저 입히고, 그래도 쿠키보다 넓으면 쿠키에는 안 쓴다
  const box = q('.popup-cookie'), num = q('.popup-cookie-num');
  if (cookie) {
    const size = cookieClass(cookie);
    num.className = `popup-cookie-num ${size}`.trim();
    const fitted = cookieClass(cookie, () => !box.clientWidth || num.offsetWidth <= box.clientWidth * 0.74);
    if (fitted !== size) num.className = `popup-cookie-num ${fitted}`;
  }
  // ④ 등장 글 크기 · 자리(큰 카드만)
  if (slim) return;
  const w = Math.max(wide(name) + wide(tail), wide(l2i)), avail = card.clientWidth - title.offsetLeft - (parseFloat(css(card).paddingRight) || 0);
  const k = Math.max(1, Math.min(GROW[shape] || 1.2, w > 0 ? avail / w : 1));
  const mid = shape === 'narrow' ? (card.clientHeight - 16) / 2 : card.clientHeight / 2;
  // 위로도 카드 밖으로 나가지 않게(창 = 카드 크기 — 밖은 잘린다)
  const by = Math.max(4 - title.offsetTop, Math.round(mid - title.offsetHeight * k / 2 - title.offsetTop));
  card.style.setProperty('--bk', k.toFixed(3)); card.style.setProperty('--by', by + 'px');
}
