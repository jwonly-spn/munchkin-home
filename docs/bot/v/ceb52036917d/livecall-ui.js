// 라콜(라이브콜) 판 그리기 — 시안3 "사진 자리형"(2026-11-28, docs/20261127-livecall.md). 라콜 방송일 때만 늦게 불러오는 파일이다.
// 보이는 것은 프로필 사진과 이름뿐. 나머지는 손을 대야 나타난다:
//   신청 사진을 한 번 누름 = 올리기 · 무대 사진을 "마이크 꺼짐" 칸으로 끌기 = 음소거 · 끄는 동안만 보이는 빨간 칸에 놓기 = 바로 통화 끝(묻지 않음)
//   꽉 찼을 때 신청 사진을 무대 사람 위에 놓기 = 바꾸기 · 사람 오른쪽 클릭(Enter·Shift+F10·메뉴 키) = 마이크 끄기·통화 끝내기 · 판 머리 ⋯ = 나머지
//   내 사진(무대 맨 앞)을 누르거나 오른쪽 클릭 = 내 마이크 끄기/켜기
// 스푼이 막는 일은 만들지 않는다: 게스트 마이크는 본인만 켠다(꺼짐 → 무대는 "마이크는 본인이 켜요"), 신청을 물리치는 단추는 없다.
//
// 이 파일은 그리기와 손맛만 맡는다. 판정(칸·놓기·잠금·신청 줄)은 livecall-model.js, 실제 일은 넘겨받은 act(name, payload) 가 한다.
// 판 머리 ⋯ 의 여섯 항목(2026-11-28 과제 13): 게스트 모두 끄기(바로) · 초대하기(작은 목록 창 — 받은 사람 + 보낸 초대 취소) · 최근 내린 사람(다시 부르기) ·
//   알림 소리(켜짐/꺼짐 — 이 PC 에 저장) · 스푼 화면 열기(비상구 — 고장이어도 된다) · 베타 안내(창은 app.js 가 띄운다 — onMenu('beta')).
//   메뉴는 열 때의 상태로 그려지지만, 누르는 순간 지금 상태로 다시 확인한다(그새 꽉 찼거나 사람이 바뀌었으면 보내지 않는다).
// 화면을 먼저 바꾸지 않는다: act 를 부른 뒤 스냅숏이 바뀌어야 사진이 움직인다(올리기만 "연결 중" 사진을 바로 무대에 보여 준다).
// 닉네임은 글자로만 넣는다(textContent) — innerHTML 은 고정 그림(ICON)에만. 사진은 https(또는 코드로 만든 data 그림)만, 깨지면 첫 글자 동그라미.
import {MAX_GUESTS, DRAG_START_PX, JOIN_WAIT_MS, emptyLocal, zones, zoneOf, dropKind, dropReason, resolveDrop, canAccept, locked, held, reduce, recentList, talking} from './livecall-model.js';

const SVG = (d, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"${extra}>${d}</svg>`;
const ICON = {
  swap: SVG('<path d="M7 4 3 8l4 4"/><path d="M3 8h14"/><path d="m17 12 4 4-4 4"/><path d="M21 16H7"/>', ' fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'),
  dots: SVG('<circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/>')
};
// 내 사진이 없을 때의 먼치킨 그림
const MASCOT = '/bot/mascot/aegyo-1.webp';
// 이보다 낮으면 사진·간격을 조금 줄인다(시안3 그대로)
const COMPACT_PX = 650;
const EASE = 'cubic-bezier(.2,0,0,1)', MOVE_MS = 180;

// 보이는 글(시안3 그대로 — 판 위 한 줄의 "멈췄어요"·"옮기는 중"은 계획이 정한 글)
const T = {
  fault: '라이브콜 판이 멈췄어요. ⋯ › 스푼 화면 열기로 이어 가세요.',
  read: '참가자 목록을 읽지 못했어요. 다시 읽는 중이에요',
  moving: '스푼이 서버를 옮기는 중이에요',
  out: '여기 놓으면 내려가요',
  fullClick: '자리가 다 찼어요 — 무대 사람 위에 끌어 놓으면 바꿔요',
  fullDrop: '자리가 다 찼어요 — 무대 사람 위에 놓으면 바꿔요',
  onPerson: '내릴 사람 위에 놓으세요',
  allMuted: '게스트 마이크를 모두 껐어요',
  // ⋯ 메뉴(시안3 글 — "불러오는 중"·"없어요"·"취소했어요"·"열지 못했어요"는 시안에 없던 경우라 여기서 정한 글)
  full: '자리가 다 참',
  invited: '초대함',
  cancel: '취소',
  sent: '보낸 초대',
  again: '다시 부르기',
  spoonOpen: '스푼 화면 열기',
  inviteLoad: '초대할 사람을 불러오는 중이에요',
  inviteNone: '초대할 수 있는 사람이 없어요',
  inviteLost: '여기서는 초대 목록을 못 읽었어요',
  soundOn: '새 신청이 오면 소리로 알려요',
  soundOff: '알림 소리를 껐어요',
  spoon: '스푼 화면에서 다른 메뉴를 누르면 방송이 끊겨요.',
  spoonFail: '스푼 화면을 열지 못했어요',
  inviteGone: '그 사이 초대할 수 없게 됐어요',
  cancelGone: '그 사이 초대가 없어졌어요'
};
// 알림 소리 켜짐/꺼짐을 이 PC 에 기억하는 열쇠('1' 켜짐 · '0' 꺼짐 — 없으면 켜짐)
const SOUND_KEY = 'jun.livecall.sound';
// 긴 알림 글·단추가 달린 알림이 떠 있는 시간(시안3 의 긴 글 값)
const NOTE_LONG_MS = 3600, NOTE_ACT_MS = 4200;
// act 가 실패했을 때 판 아래 알림
const FAIL = {
  LC_FULL: '자리가 다 찼어요',
  LC_NO_TARGET: '그 사이 신청이 사라졌어요',
  LC_OUTCOME_UNKNOWN: '스푼이 답하지 않았어요. 잠시 뒤 판을 확인해 주세요',
  LC_SWAP_HALF: '내리기는 됐는데 올리지 못했어요. 신청 사진을 한 번 더 눌러 주세요'
};
const FAIL_OTHER = '하지 못했어요. ⋯ › 스푼 화면 열기로 해 보세요';

// 칸 머리("라이브콜 n/8" + ⋯). 과제 11 이 'call' 칸의 .dock-head 안에 넣는다 — 고정 글뿐이라 그대로 넣어도 된다.
export function headHtml() {
  return `<b class="dock-grip">라이브콜<span class="l3-n" role="img"></span></b><span class="dock-head-tools"><button class="l3-more" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="라이브콜 더 보기">${ICON.dots}</button></span>`;
}

// 사진 주소: 게스트는 https 와 코드로 만든 그림(data:image)만. 내 사진은 송출 안의 그림(/…)도 된다.
function safePic(pic, mine) {
  const s = typeof pic === 'string' ? pic : '';
  if (/^https:\/\//i.test(s) || /^data:image\//i.test(s)) return s;
  return mine && /^\/(?!\/)/.test(s) ? s : '';
}

// host = 'call' 칸의 .dock-content. act(name, payload) → Promise<{ok, error?}> · onMenu(id, extra) = ⋯ 메뉴 항목을 눌렀다는 알림(베타 안내 창은 받는 쪽이 띄운다) · me = {name, pic}(내 카드).
// 돌려주는 것: update(view) — 본체가 보낸 상태(view.phase · view.snapshot · view.sound · view.stale · view.spoonShown 만 본다) · destroy().
export function mountLivecall(host, {act, onMenu, me} = {}) {
  const doc = host.ownerDocument, win = doc.defaultView;
  const now = () => win.Date.now();
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const attr = (n, map) => { for (const [k, v] of Object.entries(map)) n.setAttribute(k, v); return n; };
  const flag = (n, name, on) => { if (on) { if (!n.hasAttribute(name)) n.setAttribute(name, ''); } else if (n.hasAttribute(name)) n.removeAttribute(name); };
  const RM = !!win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const mine = {name: typeof me?.name === 'string' ? me.name : '', pic: safePic(me?.pic, true)};

  // ── 뼈대(한 번만): 무대 → 마이크 꺼짐 → 신청 → 맨 아래 한 줄 자리(알림·내리기 칸) ──
  const page = el('div', 'l3');
  const faultEl = attr(el('p', 'l3-fault'), {role: 'alert'}); faultEl.hidden = true;
  const zone = {stage: attr(el('div', 'l3-stagewrap'), {'data-zone': 'stage', role: 'group', 'aria-label': '무대'}), off: attr(el('section', 'l3-off'), {'data-zone': 'off', 'aria-label': '마이크 꺼짐'}),
    ask: attr(el('section', 'l3-ask'), {'data-zone': 'ask', 'aria-label': '신청'}), out: attr(el('div', 'l3-out', T.out), {'data-zone': 'out', role: 'note'})};
  const list = {stage: attr(el('ol', 'l3-stage'), {'aria-label': '무대'}), off: el('ol', 'l3-row'), ask: el('ol', 'l3-row')};
  const cnt = el('span', 'l3-cnt'), askHead = el('h2');
  askHead.append(el('span', '', '신청'), cnt);
  for (const zn of ['stage', 'off', 'ask']) zone[zn].tabIndex = -1; // 사람이 사라진 칸에 초점을 둘 수 있게(Tab 차례에는 들지 않는다)
  zone.stage.append(list.stage); zone.off.append(el('h2', '', '마이크 꺼짐'), list.off); zone.ask.append(askHead, list.ask);
  const toast = attr(el('p', 'l3-toast'), {role: 'status', 'aria-live': 'polite'}), slot = el('div', 'l3-slot');
  // 알림 한 줄 = 글 + (내린 직후에만) [다시 부르기] 단추
  const toastText = el('span'), toastBtn = attr(el('button', '', T.again), {type: 'button'});
  toast.append(toastText);
  zone.out.setAttribute('aria-hidden', 'true'); // 무대·꺼짐 사람을 끄는 동안에만 보이고 읽힌다
  slot.append(zone.out, toast);
  page.append(faultEl, zone.stage, zone.off, zone.ask, slot);
  if (RM) page.setAttribute('data-still', '');
  host.append(page);
  const panel = host.closest('.dock-panel') || host.parentElement;
  const headN = panel?.querySelector('.l3-n') || null, moreBtn = panel?.querySelector('.l3-more') || null;
  if (headN && !headN.hasAttribute('role')) headN.setAttribute('role', 'img'); // 역할이 있어야 이름표(게스트 n명)가 읽힌다

  // ── 기억 ──
  let dead = false, view = null, snap = null, fault = false, local = emptyLocal(), z = zones(null, local), focusId = '';
  const known = new Map();    // 번호 → {name, pic} (스냅숏에서 본 사람)
  const nodes = new Map();    // 번호 → {li, btn, av, nm, pic, picKey, sig} (사진 요소는 사람마다 하나 — 다시 그려도 같은 요소)
  const sending = new Map();  // 번호('me' = 내 마이크, 'all' = 모두 끄기) → 보내는 중인 일. 답이 올 때까지 그 사람에게는 다시 보내지 않는다(수락 답은 30초까지 걸린다)
  const swapping = new Map(); // 올릴 사람 → 내릴 사람(바꾸기를 보내는 중)
  const leaving = new Set();  // 통화 끝내기를 보낸 사람(스냅숏에서 사라질 때 그 자리에서 작아지며 사라진다)
  const timers = new Set();
  const later = (fn, ms) => { const id = win.setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms); timers.add(id); return id; };
  const cancel = (id) => { if (id) { win.clearTimeout(id); timers.delete(id); } };
  const info = (id) => known.get(id) || {name: '', pic: ''};
  const guest = (id) => (snap && Array.isArray(snap.guests) ? snap.guests : []).find((g) => g && g.id === id) || null;
  const nameOf = (id) => info(id).name || '게스트';
  // 답을 기다리는 사람(보내는 중이거나, 바꾸기가 아직 스냅숏에 다 안 보인 두 사람) — 그동안은 누르기·끌기·메뉴가 안 나간다
  const busy = (id) => { if (sending.has(id) || swapping.has(id)) return true; for (const target of swapping.values()) if (target === id) return true; return false; };

  // ── 사진 ──
  function picNode(name, pic, isMine) {
    const initial = () => attr(el('span', 'l3-ini', [...String(name || '').trim()][0] || '♪'), {'aria-hidden': 'true'});
    const src = isMine ? (safePic(pic, true) || MASCOT) : safePic(pic, false);
    if (!src) return initial();
    const img = el('img', isMine && src === MASCOT ? 'l3-cat' : '');
    img.alt = ''; img.draggable = false; img.referrerPolicy = 'no-referrer'; img.src = src;
    return img;
  }
  // 사진이 깨지면 그 자리를 첫 글자 동그라미로 바꾼다
  function watchPic(holder, name) {
    const img = holder.pic;
    if (!img || img.tagName !== 'IMG') return;
    img.addEventListener('error', () => {
      if (holder.pic !== img) return;
      const p = img.parentElement;
      holder.pic = attr(el('span', 'l3-ini', [...String(name || '').trim()][0] || '♪'), {'aria-hidden': 'true'});
      if (p) p.replaceChildren(...[...p.children].map((c) => (c === img ? holder.pic : c)));
    });
  }
  const muteBadge = () => attr(el('i', 'l3-mute'), {'aria-hidden': 'true'});

  // 내 카드(무대 맨 앞). 누르거나 오른쪽 클릭 = 내 마이크 끄기/켜기. 끌리지 않는다.
  const meRec = (() => {
    const li = el('li', 'l3-p l3-me'), btn = attr(el('button', 'l3-who'), {type: 'button', 'aria-haspopup': 'menu'}), av = el('span', 'l3-av'), nm = el('span', 'l3-nm');
    btn.tabIndex = -1;
    nm.append(el('span', '', mine.name), el('b', 'l3-dj', 'DJ'));
    btn.append(av, nm); li.append(btn);
    const rec = {li, btn, av, nm, pic: picNode(mine.name, mine.pic, true), sig: ''};
    watchPic(rec, mine.name);
    return rec;
  })();
  function paintMe() {
    const muted = snap?.me?.muted === true, say = !!snap && !fault && !muted && talking(snap.mic?.level, true), wait = sending.has('me');
    const sig = [muted, say, wait].join('|');
    if (meRec.sig === sig && meRec.pic.parentElement === meRec.av) return;
    meRec.sig = sig;
    meRec.av.replaceChildren(meRec.pic, ...(muted ? [muteBadge()] : []));
    if (say) meRec.li.setAttribute('data-say', 'talk'); else meRec.li.removeAttribute('data-say');
    flag(meRec.li, 'data-wait', wait);
    meRec.btn.setAttribute('aria-label', `${mine.name || 'DJ'} — 내 자리(DJ)${muted ? ', 마이크 꺼짐' : ''}. 누르면 내 마이크를 ${muted ? '켜요' : '꺼요'}`);
    meRec.btn.title = mine.name;
  }

  // 사람 한 명 = 사진 + 이름
  function nodeOf(id) {
    let rec = nodes.get(id);
    if (rec) return rec;
    const li = attr(el('li', 'l3-p'), {'data-id': id}), btn = attr(el('button', 'l3-who'), {type: 'button', 'aria-haspopup': 'menu'}), av = el('span', 'l3-av'), nm = el('span', 'l3-nm'), text = el('span');
    btn.tabIndex = -1; nm.append(text); btn.append(av, nm); li.append(btn);
    const swapMark = attr(el('span', 'l3-swapmark'), {'aria-hidden': 'true'}); swapMark.innerHTML = ICON.swap;
    rec = {li, btn, av, nm, text, swapMark, pic: null, picKey: null, sig: ''};
    nodes.set(id, rec);
    return rec;
  }
  function paint(id, zn) {
    const rec = nodeOf(id), g = guest(id), p = info(id);
    const joining = zn === 'stage' && !g, again = !!g && g.reconnect === true, wait = busy(id);
    const say = zn === 'stage' && !!g && !again && !fault && talking(g.level, false); // 멈춘 판의 소리 크기는 옛 값이라 말하는 표시를 하지 않는다
    const sig = [zn, joining, again, say, wait, p.name, p.pic].join('\n');
    if (rec.sig === sig) return rec;
    rec.sig = sig;
    const picKey = p.name + '\n' + p.pic;
    if (rec.picKey !== picKey) { rec.picKey = picKey; rec.pic = picNode(p.name, p.pic, false); watchPic(rec, p.name); }
    rec.li.setAttribute('data-z', zn);
    if (say) rec.li.setAttribute('data-say', 'talk'); else rec.li.removeAttribute('data-say');
    flag(rec.li, 'data-join', joining || again); flag(rec.li, 'data-wait', wait);
    const label = zn === 'ask' ? ' — 신청함. 누르면 바로 올려요' : zn === 'off' ? ' — 마이크 꺼짐' : joining ? ' — 연결 중' : again ? ' — 다시 연결 중' : say ? ' — 말하는 중' : ' — 무대';
    rec.btn.setAttribute('aria-label', (p.name || '게스트') + label);
    rec.btn.title = p.name;
    // 신청은 누르면 바로 올라간다(메뉴는 오른쪽 클릭) — '메뉴 단추'로 읽히지 않게
    if (zn === 'ask') rec.btn.removeAttribute('aria-haspopup'); else rec.btn.setAttribute('aria-haspopup', 'menu');
    rec.av.replaceChildren(rec.pic, ...(zn === 'off' ? [muteBadge()] : []), ...(zn === 'ask' ? [attr(el('span', 'l3-up', '올리기'), {'aria-hidden': 'true'})] : []), rec.swapMark);
    if (rec.text.textContent !== p.name) rec.text.textContent = p.name;
    return rec;
  }
  // 빈자리 동그라미(신청을 끄는 동안만)
  const empties = Array.from({length: MAX_GUESTS}, () => { const li = attr(el('li', 'l3-p l3-empty'), {'aria-hidden': 'true'}), nm = el('span', 'l3-nm'); nm.append(el('span', '', ' ')); li.append(el('span', 'l3-av'), nm); return li; });
  const setKids = (parent, kids) => { const cur = parent.children; if (cur.length !== kids.length || kids.some((k, i) => k !== cur[i])) parent.replaceChildren(...kids); };
  const avRect = (id) => { const rec = nodes.get(id); return rec && rec.li.parentElement ? rec.av.getBoundingClientRect() : null; };
  const whos = () => [...page.querySelectorAll('button.l3-who')];

  function render(from = {}) { // from = {번호: 옛 사각형} — 그 자리에서 새 자리로 쏙(180ms)
    if (dead) return;
    const before = {};
    for (const [id, rec] of nodes) if (rec.li.parentElement) before[id] = rec.av.getBoundingClientRect();
    const active = doc.activeElement, focusLi = active && page.contains(active) ? active.closest('.l3-p') : null;
    const focusKey = focusLi ? (focusLi.getAttribute('data-id') || 'me') : '';
    // 초점 받은 사람의 칸과 그 칸 안에서 몇 번째인지(사라졌을 때 같은 칸의 다음 사람을 찾으려고 — 내 카드는 세지 않는다)
    const zoneOfBtn = (b) => { const li = b.closest('.l3-p'); return li && li !== meRec.li ? li.getAttribute('data-z') || '' : ''; };
    const focusZone = focusKey && focusKey !== 'me' ? zoneOfBtn(active) : '', focusAt = focusZone ? whos().filter((b) => zoneOfBtn(b) === focusZone).indexOf(active) : -1;
    z = zones(snap, local);
    paintMe();
    const dragAsk = !!d && d.on && d.kind === 'ask';
    setKids(list.stage, [meRec.li, ...z.stage.map((id) => paint(id, 'stage').li), ...(dragAsk ? empties.slice(0, Math.max(0, MAX_GUESTS - z.count)) : [])]);
    setKids(list.off, z.off.map((id) => paint(id, 'off').li));
    setKids(list.ask, z.ask.map((id) => paint(id, 'ask').li));
    for (const [id, rec] of [...nodes]) {
      if (rec.li.parentElement) continue;
      if (leaving.delete(id)) vanish(before[id], rec.pic);
      nodes.delete(id);
    }
    const blind = fault || !snap;
    if (headN) { headN.textContent = blind ? `–/${MAX_GUESTS}` : `${z.count}/${MAX_GUESTS}`; headN.setAttribute('aria-label', blind ? '게스트 수를 모름' : `게스트 ${z.count}명, 자리 ${MAX_GUESTS}`); }
    cnt.textContent = String(z.ask.length); cnt.hidden = !z.ask.length;
    flag(zone.ask, 'data-none', !z.ask.length); flag(zone.off, 'data-none', !z.off.length); flag(page, 'data-full', z.full);
    // 판 위 한 줄: 멈춤(진짜로 잠근다 — 마우스·키보드 모두. ⋯ 는 남는다) · 아직 못 읽음 · 서버 옮김(한 줄만, 잠그지 않는다)
    const moving = !blind && (snap.server === 'MOVING' || snap.server === 'MOVING_ERROR');
    // 읽기가 잠깐 실패(본체가 실어 보낸 stale — fault 전): 마지막 판은 그대로 두고 옅은 한 줄만(잠그지 않는다). 서버 옮김과 겹치면 이 줄이 먼저
    const stale = !blind && view.stale === true;
    const line = fault ? T.fault : view && !snap ? T.read : stale ? T.read : moving ? T.moving : ''; // 첫 상태를 받기 전(view 없음)에는 아무 글도 띄우지 않는다
    if (faultEl.textContent !== line) faultEl.textContent = line;
    faultEl.hidden = !line; flag(faultEl, 'data-soft', stale || moving);
    flag(page, 'data-fault', blind);
    for (const zn of ['stage', 'off', 'ask']) zone[zn].inert = blind;
    if (d && d.on) nodes.get(d.id)?.li.setAttribute('data-held', '');
    // 키보드: 사람 묶음은 Tab 한 번, 그 안은 화살표
    const all = whos(), keyOf = (b) => b.closest('.l3-p').getAttribute('data-id') || 'me';
    // 초점을 받고 있던 사람이 사라졌으면(키보드로 통화 끝내기 등) "같은 칸"의 다음 사람(없으면 앞 사람)에게 초점을 옮긴다 — 초점이 판 밖으로 떨어지지 않게.
    //  같은 칸에 아무도 없으면 그 칸 자체(누를 수 없는 곳)에 둔다. 다른 칸 사람에게 넘기지 않는다: 무대 끝 사람을 내린 뒤 초점이 첫 신청으로 가면
    //  Enter 한 번 더가 "올리기"가 된다(2026-11-28 과제 15 연기 시험이 진짜 키보드로 확인).
    const found = all.find((b) => keyOf(b) === (focusKey || focusId));
    const same = !found && focusZone ? all.filter((b) => zoneOfBtn(b) === focusZone) : [];
    const next = same.length ? same[Math.min(Math.max(focusAt, 0), same.length - 1)] : null;
    const keep = found || next || all[0];
    for (const b of all) b.tabIndex = b === keep ? 0 : -1;
    if (focusKey && !found && !next && zone[focusZone]) zone[focusZone].focus({preventScroll: true});
    else if (focusKey && keep && doc.activeElement !== keep) keep.focus({preventScroll: true});
    paintToast();
    if (menu && menuKind === 'invite') refill(inviteItems()); // 초대 창은 떠 있는 동안 지금 상태를 따라간다(꽉 참 · 보낸 초대)
    if (RM) return;
    for (const id of [...z.stage, ...z.off, ...z.ask]) {
      const a = nodes.get(id).av, old = from[id] || before[id];
      if (typeof a.animate !== 'function') continue;
      if (!old) { a.animate([{transform: 'scale(.6)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: MOVE_MS, easing: EASE}); continue; }
      const at = a.getBoundingClientRect(); if (!at.width) continue;
      const dx = old.left - at.left, dy = old.top - at.top, s = old.width / at.width;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1 || Math.abs(s - 1) > 0.02) a.animate([{transform: `translate(${dx}px,${dy}px) scale(${s})`, transformOrigin: '0 0'}, {transform: 'none', transformOrigin: '0 0'}], {duration: MOVE_MS, easing: EASE});
    }
  }
  function vanish(r, pic) { // 내려간 사람이 그 자리에서 작아지며 사라진다
    if (RM || !r || !r.width || !pic) return;
    const g = el('div', 'l3-gone');
    Object.assign(g.style, {left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px'});
    g.append(pic); doc.body.append(g);
    const anim = typeof g.animate === 'function' ? g.animate([{transform: 'none', opacity: 1}, {transform: 'scale(.5)', opacity: 0}], {duration: MOVE_MS, easing: EASE}) : null;
    if (anim) anim.onfinish = () => g.remove(); else g.remove();
  }
  // 판 아래 알림 한 줄. again = 내린 사람 번호(→ [다시 부르기] 단추) · stay() 가 참인 동안에는 사라지지 않는다(스푼 화면이 떠 있는 동안의 조심 글)
  let noteT = 0, noteMs = 0, noteAgain = '', noteStay = null;
  function say(text, ms = 3000, {again = '', stay = null} = {}) {
    cancel(noteT); noteMs = ms; noteAgain = again; noteStay = stay;
    toastText.textContent = text; toast.setAttribute('data-on', ''); paintToast();
    noteT = later(hush, ms);
  }
  function hush() {
    if (noteStay && noteStay()) { noteT = later(hush, noteMs); return; }
    noteT = 0; noteAgain = ''; noteStay = null; toast.removeAttribute('data-on'); paintToast();
  }
  // [다시 부르기]는 그 사람을 지금 부를 수 있을 때만 보인다(아직 무대에 보이거나 · 다시 신청했거나 · 올리는 중이거나 · 이미 초대했으면 없다)
  function paintToast() {
    const show = !!noteAgain && canCall(noteAgain);
    flag(toast, 'data-act', show);
    setKids(toast, show ? [toastText, toastBtn] : [toastText]);
  }
  toastBtn.addEventListener('click', () => { const id = noteAgain; noteAgain = ''; paintToast(); if (id) recall(id); });
  const tick = () => { local = reduce(local, {type: 'join-timeout'}, now()); render(); };

  // ── 하는 일 — 스푼 웹과 같다(누르는 수만 줄인다). 화면은 act 뒤의 스냅숏이 바꾼다 ──
  // ids = 이 일이 끝날 때까지 다시 보내지 않을 사람들. 실패하면 판 아래에 알림(다시 부르지 않는다).
  // act 를 한 번 부르고 답을 정한 모양으로({ok:true, list?, done?, failed?} | {ok:false, error, cause}) — 던져도 실패 답으로 바꾼다.
  // done·failed = 모두 끄기가 끈 사람·못 끈 사람 수(일부만 돼도 ok 로 온다 — 버리면 "모두 껐어요"가 거짓이 된다)
  function call(name, payload) {
    let p;
    try { p = Promise.resolve(typeof act === 'function' ? act(name, payload) : {ok: false}); } catch (e) { p = Promise.reject(e); }
    return p.then((res) => (res && res.ok === true ? {ok: true, list: res.list, done: res.done, failed: res.failed} : {ok: false, error: String(res?.error || ''), cause: String(res?.cause || '')}), () => ({ok: false, error: '', cause: ''}));
  }
  // fail = 실패 알림 글을 따로 정할 때: 글 하나(어떤 실패든) 또는 {오류 이름: 글}(그 오류만 — 나머지는 FAIL 표)
  function send(name, payload, ids, {onOk, onFail, fail} = {}) {
    for (const id of ids) sending.set(id, name);
    call(name, payload).then((res) => {
      if (dead) return;
      for (const id of ids) if (sending.get(id) === name) sending.delete(id);
      if (res.ok) onOk?.(res); else { onFail?.(res); say((typeof fail === 'string' ? fail : fail?.[res.error]) || FAIL[res.error] || FAIL_OTHER, NOTE_LONG_MS); }
      render();
    });
  }
  function up(id, fromRect) { // 올리기 = 수락. 한 번 누르면 바로
    const t = now();
    if (fault || busy(id)) return false;
    if (!canAccept(snap, local, id, t)) {
      const cur = zones(snap, local);
      if (zoneOf(cur, id) === 'ask' && cur.full && !locked(local, id, t) && !held(local, t)) say(T.fullClick, 3600);
      return false;
    }
    local = reduce(local, {type: 'accepted', id}, t); focusId = id; // 줄이 당겨져도 1.2초 동안은 다음 사람이 잘못 눌리지 않는다(모델의 hold)
    // 실패면 신청 줄 제자리로. "결과 모름"이면 스푼이 받았을 수 있으니 그대로 두고 15초 뒤 정리에 맡긴다
    send('accept', {userId: id}, [id], {onFail: (res) => { if (res.error !== 'LC_OUTCOME_UNKNOWN') local = reduce(local, {type: 'accept-failed', id}, now()); }});
    render(fromRect ? {[id]: fromRect} : {});
    later(tick, JOIN_WAIT_MS);
    return true;
  }
  function mute(id, fromRect) { // 마이크 끄기 = 음소거(끄기만 된다)
    const g = guest(id), t = now();
    if (fault || !g || g.muted || busy(id) || locked(local, id, t)) return false;
    local = reduce(local, {type: 'muted', id}, t);
    send('mute', {userId: id}, [id]);
    render(fromRect ? {[id]: fromRect} : {});
    return true;
  }
  function end(id, fromRect) { // 통화 끝내기 — 바로(묻는 창 없음)
    const g = guest(id), t = now();
    if (fault || !g || busy(id) || locked(local, id, t)) return false;
    const p = info(id), name = nameOf(id);
    local = reduce(local, {type: 'kicked', id, name: p.name, pic: p.pic}, t); leaving.add(id);
    send('kick', {userId: id}, [id], {onOk: () => say(`${name}님이 내려갔어요`, NOTE_ACT_MS, {again: id}), onFail: () => leaving.delete(id)});
    render(fromRect ? {[id]: fromRect} : {});
    return true;
  }
  function swap(askId, targetId, fromRect) { // 바꾸기 = 통화 끝내기 → 수락을 이어서(본체가 한 번에)
    const t = now(), g = guest(targetId), cur = zones(snap, local);
    if (fault || zoneOf(cur, askId) !== 'ask' || busy(askId)) return false;
    if (!cur.full) return up(askId, fromRect); // 그새 자리가 났으면 아무도 내리지 않고 그냥 올린다
    if (!g || busy(targetId) || locked(local, askId, t) || locked(local, targetId, t)) return false;
    const p = info(targetId), down = nameOf(targetId), rise = nameOf(askId);
    local = reduce(local, {type: 'kicked', id: targetId, name: p.name, pic: p.pic}, t); leaving.add(targetId); swapping.set(askId, targetId);
    const unsure = (res) => res.error === 'LC_OUTCOME_UNKNOWN' || (res.error === 'LC_SWAP_HALF' && res.cause === 'LC_OUTCOME_UNKNOWN');
    send('swap', {askId, targetId}, [askId, targetId], {
      // 답이 "내려간 스냅숏"보다 먼저 올 수 있다 — 바꾸기 기억은 여기서 지우지 않고 update 가 스냅숏을 보고 지운다(안 그러면 올릴 사람이 신청 줄에서 다시 눌린다).
      // 스냅숏이 끝내 안 바뀌어도 새지 않게 올리는 중 기다림(15초)만큼 뒤에 치운다.
      onOk: () => { later(() => { if (swapping.get(askId) === targetId) { swapping.delete(askId); render(); } }, JOIN_WAIT_MS); say(`${down}님이 내려가고 ${rise}님이 올라왔어요`, 3600); },
      onFail: (res) => { swapping.delete(askId); if (res.error !== 'LC_SWAP_HALF') leaving.delete(targetId); if (!unsure(res)) local = reduce(local, {type: 'accept-failed', id: askId}, now()); }});
    render(fromRect ? {[askId]: fromRect} : {});
    return true;
  }
  const onStage = () => zones(snap, local).stage.some((id) => guest(id)); // 무대에 마이크 켜진 게스트가 있는가(올리는 중인 사람은 아직 게스트가 아니다)
  function allMute() { // 게스트 모두 끄기 — 묻지 않고 바로. 누르는 순간 다시 본다(그새 켜진 사람이 없어졌으면 보내지 않는다)
    if (fault || !snap || sending.has('all') || !onStage()) return;
    // 한 명이라도 안 꺼졌으면 "모두 껐어요"라고 하지 않는다(그 사람 소리는 방송에 계속 나간다)
    send('mute-all', undefined, ['all'], {onOk: (res) => { const left = Number.isSafeInteger(res.failed) && res.failed > 0 ? res.failed : 0; if (left) say(`${left}명은 끄지 못했어요. 다시 눌러 주세요`, NOTE_LONG_MS); else say(T.allMuted); }});
  }
  function myMic(on) { // 내 마이크 끄기/켜기(DJ 자기 마이크만). on = 메뉴를 열 때 정한 뜻 — 그새 이미 그 상태면 아무것도 안 보낸다
    if (fault || !snap || sending.has('me') || (snap.me?.muted !== true) === on) return;
    send('my-mic', {on}, ['me']);
    render();
  }


  // ── 초대 · 다시 부르기 · 알림 소리 · 스푼 화면 열기(⋯ 메뉴가 부른다) ──
  const invitesOf = () => (snap && Array.isArray(snap.invites) ? snap.invites : []).filter((p) => p && typeof p.id === 'string');
  const invited = (id) => invitesOf().some((p) => p.id === id);
  const inviteKey = (id) => 'inv-' + id; // 초대·초대 취소를 보내는 중인 사람(판의 사람 잠금과 섞이지 않게 따로)
  // 초대 = 스푼 웹의 초대 보내기. 누르는 순간 다시 본다: 꽉 찼거나 · 이미 초대했거나 · 보내는 중이거나 · 이미 게스트면 보내지 않는다
  function invite(id, name) {
    if (fault || !snap || !id || sending.has(inviteKey(id)) || invited(id) || guest(id)) return false;
    if (zones(snap, local).full) { say(FAIL.LC_FULL); return false; }
    const who = name || '게스트';
    send('invite', {userId: id}, [inviteKey(id)], {onOk: () => say(`${who}님에게 초대를 보냈어요`), fail: {LC_NO_TARGET: T.inviteGone}});
    render();
    return true;
  }
  function cancelInvite(id, name) {
    if (fault || !snap || sending.has(inviteKey(id)) || !invited(id)) return false;
    const who = name || '게스트';
    send('cancel-invite', {userId: id}, [inviteKey(id)], {onOk: () => say(`${who}님 초대를 취소했어요`), fail: {LC_NO_TARGET: T.cancelGone}});
    render();
    return true;
  }
  // 최근 내린 사람을 지금 다시 부를 수 있는가: 무대·신청·올리는 중이 아니고(모델 recentList) 초대가 나가 있지 않을 때
  const canCall = (id) => !fault && !!snap && !invited(id) && !sending.has(inviteKey(id)) && recentList(local, snap).some((p) => p.id === id);
  function recall(id) { // 다시 부르기 = 초대
    const p = canCall(id) ? recentList(local, snap).find((x) => x.id === id) : null;
    return p ? invite(id, p.name) : false;
  }
  // 알림 소리: 이 PC 에 기억하고(못 써도 그대로 돈다) 본체에 알린다 — 소리는 본체가 신청이 늘 때 스푼 창 안에서만 낸다(방송에는 안 들어간다)
  function storedSound() { try { const v = win.localStorage.getItem(SOUND_KEY); return v === '1' ? true : v === '0' ? false : null; } catch { return null; } }
  let soundWant = null; // DJ 가 마지막으로 고른 값(보내는 중에 다시 바꾸면 끝난 뒤 이 값으로 한 번 더 맞춘다)
  function setSound(on) {
    try { win.localStorage.setItem(SOUND_KEY, on ? '1' : '0'); } catch { /* 저장을 못 해도 이번 방송에는 그대로 쓴다 */ }
    soundWant = on;
    if (sending.has('sound')) return;
    const next = () => { if (soundWant !== on) setSound(soundWant); };
    send('sound', {on}, ['sound'], {onOk: () => { if (soundWant === on) say(on ? T.soundOn : T.soundOff); next(); }, onFail: next});
  }
  // 판이 붙은 뒤: 기억해 둔 값이 본체와 다르면 조용히 맞춘다(본체는 켤 때마다 켜짐에서 시작한다). 실패하면 다음 상태 때 다시 해 본다
  let soundSynced = false;
  function syncSound() {
    if (soundSynced || !view) return;
    soundSynced = true;
    const want = storedSound();
    if (want !== null && want !== (view.sound !== false)) call('sound', {on: want}).then((res) => { if (!res.ok) soundSynced = false; });
  }
  // 스푼 화면 열기(비상구): 고장이어도 된다. 열리면 조심 글을 스푼 화면이 떠 있는 동안 남긴다
  function openSpoon() {
    if (sending.has('spoon')) return;
    send('show-spoon', undefined, ['spoon'], {onOk: () => say(T.spoon, NOTE_LONG_MS, {stay: () => view?.spoonShown === true}), fail: T.spoonFail});
  }

  // Enter·Space 를 길게 눌러 되풀이되는 키는 무시한다 — 메뉴가 열리자마자 첫 항목(통화 끝내기 등)이 저절로 실행되지 않게
  const REPEAT_KEYS = ['Enter', ' ']; // 글 칸이 아니라 단추에서 누르는 키(한글 조합과 무관)
  const heldKey = (e) => { if (e.repeat && REPEAT_KEYS.includes(e.key)) { e.preventDefault(); return true; } return false; };

  // ── 메뉴(판 머리 ⋯ · 사람 오른쪽 클릭). 눈에 보이는 단추 대신 여기에 ──
  // menuKind: 'head'(⋯) · 'invite'(초대 창) · 'recent'(최근 내린 사람) · 'person'(사람 오른쪽 클릭). inv = 초대 창이 받은 목록({state:'load'|'ok'|'lost', list})
  let menu = null, menuAnchor = null, menuKind = '', menuAt = null, menuSig = '', inv = null, inviteAsk = null;
  function closeMenu(refocus) {
    if (!menu) return;
    const a = menuAnchor; menu.remove(); menu = null; menuAnchor = null; menuKind = ''; menuAt = null; menuSig = ''; inv = null;
    moreBtn?.setAttribute('aria-expanded', 'false');
    if (refocus && a && a.isConnected) a.focus({preventScroll: true});
  }
  // 메뉴 줄의 작은 사진(초대 창) — 사진이 없거나 깨지면 닉네임 첫 글자
  function menuPic(p) {
    const av = attr(el('i', 'l3-menu-av'), {'aria-hidden': 'true'}), src = safePic(p.pic, false), ini = [...String(p.name || '').trim()][0] || '♪';
    if (!src) { av.textContent = ini; return av; }
    const img = el('img'); img.alt = ''; img.draggable = false; img.referrerPolicy = 'no-referrer'; img.src = src;
    img.addEventListener('error', () => { av.textContent = ini; });
    av.append(img);
    return av;
  }
  // 항목: '-'(줄) · {head}(작은 제목) · {note}(한 줄 글) · {t, side?, off?, fn, check?, danger?, who?{name,pic}, label?, k?, act?}(단추 — k 는 다시 그릴 때 초점을 지키는 열쇠)
  const sigOf = (items) => JSON.stringify(items.map((it) => (it === '-' ? 0 : [it.head || '', it.note || '', it.t || '', it.side || '', !!it.off, it.k || ''])));
  function fillMenu(m, items) {
    const kids = [];
    for (const it of items) {
      if (it === '-') { kids.push(el('hr')); continue; }
      if (it.head) { kids.push(attr(el('div', 'l3-menu-h', it.head), {role: 'presentation'})); continue; }
      if (it.note) { kids.push(attr(el('p', 'l3-menu-note', it.note), {role: 'presentation'})); continue; }
      const b = attr(el('button'), {type: 'button', role: it.check != null ? 'menuitemcheckbox' : 'menuitem'});
      if (it.check != null) b.setAttribute('aria-checked', String(!!it.check));
      if (it.danger) b.setAttribute('data-danger', '');
      if (it.k) b.setAttribute('data-k', it.k);
      if (it.label) b.setAttribute('aria-label', it.label);
      b.disabled = !!it.off; b.tabIndex = -1;
      b.append(el('span', '', it.t));
      if (it.who) { b.setAttribute('data-who', ''); b.append(menuPic(it.who)); }
      if (it.side) b.append(el('small', it.act ? 'l3-menu-do' : '', it.side));
      b.addEventListener('click', () => { if (b.disabled) return; closeMenu(true); it.fn(); });
      kids.push(b);
    }
    m.replaceChildren(...kids);
    menuSig = sigOf(items);
  }
  function placeMenu() {
    const r = menuAnchor.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    const x = menuAt ? menuAt.x : r.right - w, y = menuAt ? menuAt.y : r.bottom + 6;
    menu.style.left = Math.max(8, Math.min(win.innerWidth - w - 8, x)) + 'px'; menu.style.top = Math.max(8, Math.min(win.innerHeight - h - 8, y)) + 'px';
  }
  const menuLive = () => [...menu.children].filter((n) => n.tagName === 'BUTTON' && !n.disabled);
  function showMenu(anchor, title, items, at, kind = 'person') {
    closeMenu(); hideBubble();
    const m = attr(el('div', kind === 'invite' ? 'l3-menu l3-menu-list' : 'l3-menu'), {role: 'menu', 'aria-label': title});
    menu = m; menuAnchor = anchor; menuKind = kind; menuAt = at || null;
    fillMenu(m, items); doc.body.append(m); placeMenu();
    m.tabIndex = -1;
    m.addEventListener('keydown', (e) => {
      if (heldKey(e)) return;
      const bs = menuLive(), i = bs.indexOf(doc.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); bs[(i + 1) % bs.length]?.focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); bs[(i - 1 + bs.length) % bs.length]?.focus(); }
      else if (e.key === 'Home') { e.preventDefault(); bs[0]?.focus(); }
      else if (e.key === 'End') { e.preventDefault(); bs[bs.length - 1]?.focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
      else if (e.key === 'Tab') { e.preventDefault(); closeMenu(true); }
    });
    (menuLive()[0] || m).focus({preventScroll: true}); // 누를 항목이 없어도 메뉴에 초점을 둬 Esc 로 닫을 수 있게
  }
  // 떠 있는 메뉴를 그 자리에서 다시 그린다(내용이 달라졌을 때만). 초점은 같은 줄(k)에, 그 줄이 없어졌거나 흐려졌으면 첫 줄에
  function refill(items) {
    if (!menu || menuSig === sigOf(items)) return;
    const had = menu.contains(doc.activeElement), key = had ? doc.activeElement.getAttribute?.('data-k') || '' : '';
    fillMenu(menu, items); placeMenu();
    if (had) (menuLive().find((b) => key && b.getAttribute('data-k') === key) || menuLive()[0] || menu).focus({preventScroll: true});
  }
  const menuOut = (id, extra) => { if (typeof onMenu === 'function') onMenu(id, extra); };
  // 초대 창의 줄: 받은 사람(이미 무대·올리는 중·신청 줄·보낸 초대에 있는 사람은 뺀다 — 꽉 차면 흐리고 옆에 "자리가 다 참") + 아래에 "보낸 초대"(사람마다 취소)
  function inviteItems() {
    const cur = zones(snap, local), sent = invitesOf(), here = new Set([...cur.stage, ...cur.off, ...cur.ask, ...sent.map((p) => p.id)]), items = [];
    if (!inv || inv.state === 'load') items.push({note: T.inviteLoad});
    else if (inv.state === 'lost') items.push({note: T.inviteLost}, {t: T.spoonOpen, k: 'spoon', fn: openSpoon});
    else {
      const rows = inv.list.filter((p) => !here.has(p.id));
      if (!rows.length) items.push({note: T.inviteNone});
      for (const p of rows) items.push({t: p.name || '게스트', who: p, k: 'p' + p.id, off: cur.full || sending.has(inviteKey(p.id)), side: cur.full ? T.full : '', fn: () => invite(p.id, p.name)});
    }
    if (sent.length) {
      items.push('-', {head: T.sent});
      for (const p of sent) { const name = typeof p.name === 'string' && p.name ? p.name : '게스트'; items.push({t: name, who: p, k: 'c' + p.id, side: T.cancel, act: true, label: `${name} 초대 취소`, off: sending.has(inviteKey(p.id)), fn: () => cancelInvite(p.id, name)}); }
    }
    return items;
  }
  function openInvite() { // 누르는 순간 다시 본다: 멈췄으면 아무 일 없음 · 그새 꽉 찼고 취소할 초대도 없으면 알림만
    if (fault || !snap) return;
    if (zones(snap, local).full && !invitesOf().length) { say(FAIL.LC_FULL); return; }
    const mine = {state: 'load', list: []};
    showMenu(moreBtn, '초대하기', inviteItems(), null, 'invite');
    inv = mine;
    moreBtn?.setAttribute('aria-expanded', 'true');
    // 받는 동안에도 창은 떠 있다(보낸 초대는 바로 보인다). 답이 왔을 때 이 창이 이미 닫혔으면 버린다
    // 목록 요청은 한 번에 하나: 받는 중에 창을 다시 열면 돌고 있는 것을 다시 쓴다(겹쳐 보내면 본체가 바쁨으로 돌려보내 거짓 "못 읽었어요"가 뜬다)
    const asked = inviteAsk || (inviteAsk = call('invitable'));
    asked.then(() => { if (inviteAsk === asked) inviteAsk = null; });
    asked.then((res) => {
      if (dead || inv !== mine) return;
      const ok = res.ok && Array.isArray(res.list);
      mine.state = ok ? 'ok' : 'lost';
      mine.list = ok ? res.list.filter((p) => p && typeof p.id === 'string').map((p) => ({id: p.id, name: typeof p.name === 'string' ? p.name : '', pic: typeof p.pic === 'string' ? p.pic : ''})) : [];
      refill(inviteItems());
    });
  }
  function openRecent() { // "○○ 다시 부르기" — 이미 초대가 나가 있으면 흐리고 옆에 "초대함"
    if (fault || !snap) return;
    const rows = recentList(local, snap);
    if (!rows.length) return;
    showMenu(moreBtn, '최근 내린 사람', rows.map((p) => { const out = invited(p.id) || sending.has(inviteKey(p.id)); return {t: `${p.name || '게스트'} ${T.again}`, off: out, side: out ? T.invited : '', fn: () => recall(p.id)}; }), null, 'recent');
    moreBtn?.setAttribute('aria-expanded', 'true');
  }
  function headMenu() { // 항목을 누르면 onMenu 로도 알린다(베타 안내 창은 app.js 가 띄운다). 나머지는 여기서 바로 한다
    const cur = zones(snap, local), blind = fault || !snap, recent = recentList(local, snap), sound = view?.sound !== false, sent = blind ? 0 : invitesOf().length;
    showMenu(moreBtn, '라이브콜 더 보기', [
      {t: '게스트 모두 끄기', off: blind || !onStage() || sending.has('all'), fn: allMute},
      // 꽉 차도 보낸 초대가 있으면 열린다(취소하러)
      {t: '초대하기', off: blind || (cur.full && !sent), side: cur.full ? T.full : '', fn: () => { menuOut('invite'); openInvite(); }},
      {t: '최근 내린 사람', off: blind || !recent.length, side: recent.length ? `${recent.length}명` : '없음', fn: () => { menuOut('recent', recent); openRecent(); }},
      {t: '알림 소리', check: sound, side: sound ? '켜짐' : '꺼짐', fn: () => { menuOut('sound', {on: !sound}); setSound(!sound); }},
      '-',
      {t: T.spoonOpen, side: '안 될 때', fn: () => { menuOut('show-spoon'); openSpoon(); }},
      {t: '베타 안내', fn: () => menuOut('beta')}
    ], null, 'head');
    moreBtn.setAttribute('aria-expanded', 'true');
  }
  function personMenu(li, at) {
    if (fault || !snap) return;
    const btn = li.querySelector('.l3-who');
    if (menu && menuAnchor === btn) { closeMenu(true); return; }
    if (li === meRec.li) {
      const want = snap.me?.muted === true; // 지금 꺼져 있으면 켜기 — 메뉴 글과 하는 일을 여기서 함께 묶는다
      showMenu(btn, mine.name || 'DJ', [{t: want ? '내 마이크 켜기' : '내 마이크 끄기', off: sending.has('me'), fn: () => myMic(want)}], at);
      return;
    }
    const id = li.getAttribute('data-id'), cur = zones(snap, local), zn = zoneOf(cur, id);
    if (!zn || busy(id)) return;
    let items;
    if (zn === 'ask') items = cur.full ? snap.guests.filter((g) => g && guest(g.id) === g && !busy(g.id)).map((g) => ({t: `${nameOf(g.id)} 대신 올리기`, fn: () => swap(id, g.id)})) : [{t: '올리기', fn: () => up(id)}];
    else if (!guest(id)) return; // 올리는 중(아직 게스트가 아님) — 끄기·내리기를 보낼 사람이 없다
    else items = [...(zn === 'stage' ? [{t: '마이크 끄기', fn: () => mute(id)}] : []), {t: '통화 끝내기', danger: true, fn: () => end(id)}];
    if (items.length) showMenu(btn, nameOf(id), items, at);
  }
  // ⋯ 를 다시 누르면 닫힌다. 초대 창·최근 내린 사람이 떠 있을 때 누르면 ⋯ 메뉴로 돌아간다
  const onMore = () => (menu && menuKind === 'head' ? closeMenu(true) : headMenu());
  const onOutside = (e) => { if (justDragged === Infinity) justDragged = 0; if (menu && !menu.contains(e.target) && !(menuAnchor && menuAnchor.contains(e.target))) closeMenu(); };
  const onWinBlur = () => closeMenu();
  moreBtn?.addEventListener('click', onMore);
  win.addEventListener('pointerdown', onOutside, true);
  win.addEventListener('blur', onWinBlur);
  // 끄다 취소(Esc 등)한 뒤에는 손을 뗄 때까지의 click 을 누르기로 치지 않는다(같은 사진 위에서 떼면 브라우저가 click 을 낸다)
  const onAnyUp = () => { if (justDragged === Infinity) justDragged = now() + 80; };
  win.addEventListener('pointerup', onAnyUp, true);

  // ── 누르기 · 키보드 ──
  let justDragged = 0;
  page.addEventListener('click', (e) => {
    const li = e.target.closest('.l3-p');
    if (!li || !e.target.closest('.l3-who') || now() < justDragged) return;
    if (li !== meRec.li && li.getAttribute('data-z') === 'ask') up(li.getAttribute('data-id')); else personMenu(li);
  });
  page.addEventListener('contextmenu', (e) => {
    const li = e.target.closest('.l3-p');
    if (!li || !li.querySelector('.l3-who')) return;
    e.preventDefault();
    personMenu(li, e.clientX || e.clientY ? {x: e.clientX, y: e.clientY} : null);
  });
  page.addEventListener('focusin', (e) => {
    const li = e.target.closest('.l3-p');
    if (!li || !e.target.matches('button.l3-who')) return;
    focusId = li.getAttribute('data-id') || 'me';
    for (const b of whos()) b.tabIndex = b === e.target ? 0 : -1;
  });
  page.addEventListener('keydown', (e) => {
    const cur = e.target.closest?.('button.l3-who');
    if (!cur || heldKey(e)) return;
    if (e.shiftKey && e.key === 'F10') { e.preventDefault(); personMenu(cur.closest('.l3-p')); return; }
    const dir = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key];
    if (!dir) return;
    e.preventDefault();
    const center = (b) => { const r = b.querySelector('.l3-av').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [cx, cy] = center(cur);
    let best = null, bd = 1e9;
    for (const b of whos()) {
      if (b === cur) continue;
      const [x, y] = center(b), fx = (x - cx) * dir[0] + (y - cy) * dir[1], side = Math.abs((x - cx) * dir[1]) + Math.abs((y - cy) * dir[0]);
      if (fx < 8) continue;
      const dist = fx + side * 2.5;
      if (dist < bd) { bd = dist; best = b; }
    }
    best?.focus();
  });

  // ── 끌어 놓기(pointer). 놓을 자리는 "지금 실제로 보이는 그 칸의 사각형"으로만 판정하고, 놓는 순간 좌표·최신 상태로 다시 판정한다 ──
  let d = null, bubble = null, bubbleT = 0;
  const hideBubble = () => { cancel(bubbleT); bubbleT = 0; if (bubble) { bubble.remove(); bubble = null; } };
  function showBubble(x, y, text) {
    cancel(bubbleT); bubbleT = 0;
    if (!bubble) { bubble = attr(el('div', 'l3-bubble'), {role: 'tooltip'}); doc.body.append(bubble); }
    bubble.textContent = text;
    bubble.style.left = Math.round(Math.max(8, Math.min(win.innerWidth - bubble.offsetWidth - 8, x - bubble.offsetWidth / 2))) + 'px';
    bubble.style.top = Math.round(Math.max(8, y - bubble.offsetHeight - 10)) + 'px';
  }
  const inR = (r, x, y) => !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  const visible = (node) => { const r = node.getBoundingClientRect(), c = page.getBoundingClientRect(), o = {left: Math.max(r.left, c.left), right: Math.min(r.right, c.right), top: Math.max(r.top, c.top), bottom: Math.min(r.bottom, c.bottom)}; return o.right > o.left && o.bottom > o.top ? o : null; };
  function hitAt(x, y) { // 빨간 칸은 신청을 끌 때는 보지 않는다
    let over = '', target = '';
    if (d.kind !== 'ask' && inR(visible(zone.out), x, y)) over = 'out';
    else if (inR(visible(zone.off), x, y)) over = 'off';
    else if (inR(visible(zone.stage), x, y)) over = 'stage';
    const cur = zones(snap, local);
    if (over === 'stage' && d.kind === 'ask' && cur.full) { // 꽉 찼을 때: 그 점 아래의 무대 사람(진짜 게스트)이 바꿀 사람
      const li = [...doc.elementsFromPoint(x, y)].map((n) => n.closest?.('.l3-p[data-z="stage"]')).find(Boolean), tid = li?.getAttribute('data-id');
      if (tid && page.contains(li) && guest(tid)) target = tid;
    }
    return {over, target, v: over ? dropKind(d.kind, over, {full: cur.full, targetIsPerson: !!target}) : ''};
  }
  // 겨눈 곳. moved = 마우스가 실제로 움직여서 부른 것. 다시 그려져(무대가 당겨져) 마우스 아래 사람이 바뀐 것은
  // 마우스가 다시 움직이기 전까지 바꿀 사람으로 인정하지 않는다(가만히 들고 있었는데 엉뚱한 사람이 내려가지 않게).
  function aim(x, y, moved) {
    const h = hitAt(x, y);
    if (moved) { d.pick = h.target; return h; }
    if (h.target === (d.pick || '')) return h;
    return {over: h.over, target: '', stale: true, v: h.over ? dropKind(d.kind, h.over, {full: zones(snap, local).full, targetIsPerson: false}) : ''};
  }
  function clearMarks() {
    for (const n of [zone.off, zone.out, ...empties]) n.removeAttribute('data-hot');
    for (const rec of nodes.values()) { rec.li.removeAttribute('data-swap'); rec.li.removeAttribute('data-held'); }
  }
  function startDrag() {
    closeMenu(); hideBubble();
    const rec = nodes.get(d.id), r = rec.av.getBoundingClientRect(), p = info(d.id);
    d.on = true; d.ox = d.sx - r.left; d.oy = d.sy - r.top; d.home = r;
    try { page.setPointerCapture(d.pid); } catch {}
    d.ghost = el('div', 'l3-ghost'); d.ghost.style.width = r.width + 'px'; d.ghost.style.height = r.height + 'px';
    d.ghost.append(picNode(p.name, p.pic, false)); doc.body.append(d.ghost);
    page.setAttribute('data-drag', d.kind); doc.body.setAttribute('data-l3-drag', '');
    if (d.kind !== 'ask') zone.out.removeAttribute('aria-hidden');
    render(); // 신청을 끄는 동안만 빈자리 동그라미가 나타난다
  }
  function dragTo(x, y, moved) {
    d.x = x; d.y = y; d.ghost.style.left = (x - d.ox) + 'px'; d.ghost.style.top = (y - d.oy) + 'px';
    const {over, v, target} = aim(x, y, moved);
    flag(zone.off, 'data-hot', over === 'off' && v === 'ok'); flag(zone.out, 'data-hot', over === 'out' && v === 'ok');
    empties.forEach((li, i) => flag(li, 'data-hot', i === 0 && over === 'stage' && v === 'ok'));
    for (const [id, rec] of nodes) flag(rec.li, 'data-swap', id === target);
    d.ghost.setAttribute('data-v', over === 'out' && v === 'ok' ? 'out' : v);
    if (v === 'no') showBubble(x - d.ox + d.home.width / 2, y - d.oy, d.kind === 'ask' ? T.onPerson : dropReason(d.kind, over)); else hideBubble();
  }
  const dragEvents = () => [['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onCancel], ['keydown', onKey, true], ['blur', onCancel]];
  function endDrag(drop, e) {
    for (const [type, fn, cap] of dragEvents()) win.removeEventListener(type, fn, cap);
    const x = d;
    if (!x.on) { d = null; return; }
    try { page.releasePointerCapture(x.pid); } catch {}
    justDragged = drop ? now() + 80 : Infinity; // 끈 뒤 따라오는 click 은 누르기로 치지 않는다(취소했으면 손을 뗄 때까지)
    let res = {kind: '', reason: '', action: null}, stale = false; // 놓는 순간의 좌표와 최신 스냅숏으로 다시 판정한다
    if (drop) {
      const has = e && (e.clientX || e.clientY), h = aim(has ? e.clientX : x.x, has ? e.clientY : x.y, false);
      stale = h.stale === true;
      if (h.over) res = resolveDrop({id: x.id, from: x.kind, to: h.over, targetId: h.target}, snap, local, now());
    }
    d = null;
    const hr = x.ghost.getBoundingClientRect(); x.ghost.remove();
    page.removeAttribute('data-drag'); doc.body.removeAttribute('data-l3-drag'); zone.out.setAttribute('aria-hidden', 'true'); clearMarks();
    local = reduce(local, {type: 'snapshot', snapshot: snap, dragging: false}, now()); // 끄는 중에 온 새 신청을 줄 끝에 세운다
    const a = busy(x.id) ? null : res.action;
    let done = false;
    if (a?.name === 'accept') done = up(x.id, hr);
    else if (a?.name === 'mute') done = mute(x.id, hr);
    else if (a?.name === 'kick') done = end(x.id, hr);
    else if (a?.name === 'swap') done = swap(a.askId, a.targetId, hr);
    if (done) { hideBubble(); return; }
    render({[x.id]: hr}); // 제자리로 돌아간다
    const r = res.kind === 'no' ? avRect(x.id) : null;
    if (r) { showBubble(r.left + r.width / 2, r.top, res.reason || (stale ? T.onPerson : T.fullDrop)); bubbleT = later(hideBubble, 1800); } else hideBubble();
  }
  function onMove(e) {
    if (!d || (e.pointerId != null && e.pointerId !== d.pid)) return;
    if (e.buttons === 0) { endDrag(false); return; }
    if (!nodes.get(d.id)?.li.isConnected) { endDrag(false); return; } // 누른 사람이 그새 판에서 사라졌다
    if (!d.on) { if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < DRAG_START_PX) return; startDrag(); }
    e.preventDefault?.(); dragTo(e.clientX, e.clientY, true);
  }
  function onUp(e) { if (d && (e.pointerId == null || e.pointerId === d.pid)) endDrag(true, e); }
  function onCancel() { if (d) endDrag(false); }
  function onKey(e) { if (e.key === 'Escape' && d) { e.preventDefault?.(); e.stopPropagation?.(); endDrag(false); } }
  page.addEventListener('pointerdown', (e) => {
    if (fault || !snap || e.button !== 0 || d) return;
    const li = e.target.closest('.l3-p[data-id]');
    if (!li || !e.target.closest('.l3-who')) return;
    const id = li.getAttribute('data-id'), kind = zoneOf(zones(snap, local), id);
    if (!kind || busy(id) || locked(local, id, now())) return;
    d = {id, kind, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false};
    for (const [type, fn, cap] of dragEvents()) win.addEventListener(type, fn, cap);
  });
  page.addEventListener('dragstart', (e) => e.preventDefault());

  // 판이 낮으면 사진·간격을 줄인다
  const refit = () => { const h = page.clientHeight; if (h > 0) flag(page, 'data-compact', h < COMPACT_PX); };
  const watcher = typeof win.ResizeObserver === 'function' ? new win.ResizeObserver(refit) : null;
  watcher?.observe(page); win.addEventListener('resize', refit); refit();

  // ── 본체가 보낸 상태 받기 ──
  function update(next) {
    if (dead) return;
    const wasBlind = fault || !snap;
    view = next && typeof next === 'object' ? next : null;
    snap = view && view.snapshot && typeof view.snapshot === 'object' ? view.snapshot : null;
    fault = view?.phase === 'fault';
    const t = now();
    const seen = new Set();
    if (snap) {
      for (const p of [...(Array.isArray(snap.guests) ? snap.guests : []), ...(Array.isArray(snap.asks) ? snap.asks : [])]) if (p && typeof p.id === 'string') { seen.add(p.id); known.set(p.id, {name: typeof p.name === 'string' ? p.name : '', pic: typeof p.pic === 'string' ? p.pic : ''}); }
    }
    local = reduce(local, {type: 'snapshot', snapshot: snap, dragging: !!(d && d.on)}, t);
    local = reduce(local, {type: 'join-timeout'}, t);
    // 바꾸기: 내릴 사람이 스냅숏에서 사라지면 그때 올릴 사람을 "연결 중"으로 무대에 올린다(자리가 9개로 넘치지 않게)
    if (snap) for (const [askId, targetId] of [...swapping]) {
      if (guest(targetId)) continue;
      swapping.delete(askId);
      if (!guest(askId) && zoneOf(zones(snap, local), askId) === 'ask') { local = reduce(local, {type: 'accepted', id: askId}, t); later(tick, JOIN_WAIT_MS); }
    }
    syncSound();
    const blind = fault || !snap;
    // 판이 멈추거나 스냅숏이 없어지는 순간: 끌기를 풀고, 열려 있던 메뉴(⋯ 포함 — 멈추기 전 상태로 만든 항목이라)를 닫는다. 멈춘 동안 다시 연 ⋯ 는 그대로 둔다
    if (blind && d) endDrag(false);
    if (menu && (menuAnchor !== moreBtn ? (blind || !menuAnchor.isConnected) : (blind && !wasBlind))) closeMenu();
    render();
    if (menu && menuAnchor !== moreBtn && !menuAnchor.isConnected) closeMenu(); // 메뉴를 연 사람이 방금 판에서 사라졌다
    // 기억 줄이기: 지금 스냅숏(끄는 중이라 줄에 안 세운 신청도)·판·최근 내린 사람에 없는 이름은 잊는다
    if (snap) { const keep = new Set([...seen, ...nodes.keys(), ...local.recent.map((p) => p.id)]); for (const id of [...known.keys()]) if (!keep.has(id)) known.delete(id); }
    if (d && d.on) dragTo(d.x, d.y, false);
  }
  function destroy() {
    if (dead) return;
    if (d) { for (const [type, fn, cap] of dragEvents()) win.removeEventListener(type, fn, cap); d.ghost?.remove(); d = null; }
    dead = true;
    closeMenu(); hideBubble();
    for (const id of [...timers]) win.clearTimeout(id);
    timers.clear();
    moreBtn?.removeEventListener('click', onMore);
    win.removeEventListener('pointerdown', onOutside, true); win.removeEventListener('pointerup', onAnyUp, true); win.removeEventListener('blur', onWinBlur); win.removeEventListener('resize', refit);
    watcher?.disconnect();
    doc.body.removeAttribute('data-l3-drag');
    page.remove();
  }
  render();
  return {update, destroy};
}
