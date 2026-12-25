// 초경량 후원 카드(2026-11-21 PC 모드 10b) — 오른쪽 DJ 채팅 칸 맨 위에 붙어 있는 알림 카드 한 장.
//  초경량에서는 시청 화면이 닫혀 있어 그 위에 뜨던 투명 알림 창(desktop/popup-overlay.cjs)이 뜰 자리가 없다. 그래서 같은 알림을 여기에 그린다.
//  · 무엇을 · 언제 · 얼마 동안 띄울지는 지금 팝업과 같다(live-popups.js 의 줄 세우기 · 8초 — popup-controller.js 가 같은 값 popupPayload 를 넘긴다). 자리만 다르다.
//  · 카드 한 장: 종류("스푼 후원") · 이름 · 금액(스푼 수를 크게) · 한마디 · [감사 인사](지금 팝업과 같은 종류 — 스푼 · 하찌 · 구독) · "다음 알림 n" · 닫기 · 남은 시간 선.
//  · 가볍게: 그림 · 등장 장면 없이 글만(초경량의 뜻).
//  · 자리: 채팅 칸(.chat-panel) 맨 앞 — 송출 틀(studio-layout.js)이 도구 줄(.chat-toolbar)을 칸 머리로 옮겨 가므로 채팅 칸 안에서는 카드가 첫째다(탭이 바뀌어도 그대로).
//    도구 줄이 채팅 칸 안에 남아 있는 화면이면 그 바로 아래.
//  · 작은 알림 줄(activity-toasts — 창 위쪽 가운데에 겹쳐 뜬다)이 카드와 겹치는 창 너비(좁은 창)에서는, 카드가 보이는 동안 그 줄을 카드 아래로 내린다(그 줄의 --don-card-h). 안 겹치면 그대로.
//  · 긴 이름은 지금 팝업처럼 글자 단위로 줄인다(popup-card.js fitName — "…" 바로 뒤 "님").
//  · 화면 읽기: 새 카드가 뜰 때 한 번만 조용히 읽는다(aria-live=polite — 같은 카드의 "다음 알림" 수가 바뀌어도 다시 읽지 않는다).
//  · 소리 끊김 같은 사고 알림은 여기 오지 않는다(윗줄 띠 그대로).
// 글: 단추 · 다음 알림은 본체가 준 copy(pc-modes.cjs PC_MODE_COPY)에서, 종류 이름 · 제목은 지금 팝업 글(live-popups.js) 그대로. 닉네임은 모두 textContent 로만 넣는다.
// 모양: donation-card.css(.don-card — 화이트 갤러리 기준값만. 카드를 처음 만들 때 싣는다 — 초경량이 아니면 싣지 않는다).
import {POPUP_LABELS, MORE_TEXT} from './live-popups.js';
import {POPUP_ICONS, POPUP_BUTTONS, line2Parts, fitName, THANK_KEY, NEXT_TIP} from './popup-card.js';

function ensureCss(doc) { try { if (!doc.head || doc.querySelector('link[href="/bot/v/966b41f715cb/donation-card.css"]')) return; const link = doc.createElement('link'); link.rel = 'stylesheet'; link.href = '/bot/v/966b41f715cb/donation-card.css'; doc.head.append(link); } catch {} }
// host: 채팅 칸(.chat-panel) · onAction({id:'thank'|'close', item} | {id:'hover', on}) → {el, slot, say, paint(payload|null, copy)}
export function createDonationCard({doc = globalThis.document, host, onAction = () => {}} = {}) {
  const node = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  ensureCss(doc);
  const slot = node('div', 'don-card-slot');
  const card = node('section', 'don-card'); card.hidden = true;
  const glyph = node('span', 'don-card-glyph'); glyph.setAttribute('aria-hidden', 'true');
  // "다음 알림 n"은 누르는 단추(2026-11-21 사용자 "다 추천대로" 정할 것 5 — 지금 카드를 닫고 바로 다음 카드)
  const kind = node('span', 'don-card-kind'), next = node('button', 'don-card-next'); next.type = 'button'; next.title = NEXT_TIP; next.hidden = true;
  const close = node('button', 'don-card-close'); close.type = 'button'; close.innerHTML = POPUP_ICONS.close;
  const top = node('div', 'don-card-top'); top.append(glyph, kind, next, close);
  const name = node('b', 'don-card-name'), tail = node('span', 'don-card-tail');
  const ruler = node('span', 'don-card-ruler'); ruler.setAttribute('aria-hidden', 'true');
  const who = node('p', 'don-card-who'); who.append(name, tail, ruler);
  const pre = node('span', 'don-card-pre'), num = node('em', 'don-card-num'), post = node('span', 'don-card-post');
  const amount = node('p', 'don-card-amount'); amount.append(pre, num, post);
  const body = node('p', 'don-card-body'); body.hidden = true;
  const thank = node('button', 'don-card-thank'); thank.type = 'button'; thank.hidden = true; thank.setAttribute('aria-keyshortcuts', THANK_KEY);
  const life = node('span', 'don-card-life'); life.setAttribute('aria-hidden', 'true');
  const timer = node('i', 'don-card-timer'); life.append(timer);
  card.append(top, who, amount, body, thank, life);
  // 화면 읽기용 한 줄(눈에는 안 보인다)
  const say = node('p', 'don-card-say'); say.setAttribute('role', 'status'); say.setAttribute('aria-live', 'polite');
  slot.append(card, say);
  // 자리: 채팅 칸 맨 앞(도구 줄이 칸 안에 남아 있으면 그 바로 아래)
  const bar = host?.querySelector?.('.chat-toolbar');
  if (bar?.after) bar.after(slot); else host?.prepend?.(slot);

  const fire = (action) => { try { onAction(action); } catch {} };
  const hold = (on) => { if (on) card.dataset.held = '1'; else delete card.dataset.held; fire({id: 'hover', on}); };
  thank.addEventListener('click', () => fire({id: 'thank', item: card.dataset.id || ''}));
  close.addEventListener('click', () => fire({id: 'close', item: card.dataset.id || ''}));
  next.addEventListener('click', () => fire({id: 'next', item: card.dataset.id || ''}));
  // 마우스를 올린 동안은 시간이 멈춘다(지금 팝업과 같다). 키보드로 들어왔을 때도(읽고 누를 시간) — 마우스로 누른 뒤 남은 초점은 세지 않는다(줄이 멈춘 채 남지 않게)
  card.addEventListener('mouseenter', () => hold(true));
  card.addEventListener('mouseleave', () => hold(false));
  card.addEventListener('focusin', (e) => { let keys = false; try { keys = e.target?.matches?.(':focus-visible') === true; } catch {} if (keys) hold(true); });
  card.addEventListener('focusout', (e) => { if (card.dataset.held && !card.contains?.(e.relatedTarget)) hold(false); });

  const set = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  const hide = (e, on) => { if (e.hidden !== on) e.hidden = on; };
  // 긴 이름: 화면에서 재서 글자 단위로 줄인다(진짜 화면에서만 — 잴 수 없으면 CSS 가 자른다)
  function fit(full) {
    try {
      const space = who.clientWidth - tail.offsetWidth;
      if (!(space > 0)) return;
      set(name, fitName(full, (t) => { ruler.textContent = t; return ruler.offsetWidth <= space; }));
      ruler.textContent = '';
    } catch {}
  }
  // 작은 알림 줄(가운데 정렬 · 한 칸 310px 까지 — styles.css)이 카드와 가로로 겹치면 카드 아래로 내린다(내릴 만큼을 그 줄에 적는다). 안 겹치거나 카드가 없으면 0.
  function room() {
    try {
      const lane = doc.querySelector('.activity-toasts');
      if (!lane?.style || typeof lane.getBoundingClientRect !== 'function') return;
      let push = 0;
      if (!card.hidden) {
        const c = card.getBoundingClientRect(), l = lane.getBoundingClientRect(), base = l.top - (Number(lane.dataset.donPush) || 0);
        const mid = (l.left + l.right) / 2, half = Math.min(l.width, 310) / 2;
        if (mid - half < c.right && mid + half > c.left && base < c.bottom) push = Math.ceil(c.bottom + 8 - base);
      }
      lane.dataset.donPush = String(push);
      lane.style.setProperty('--don-card-h', `${push}px`);
    } catch {}
  }
  function paint(payload, copy = null) {
    if (!payload?.item || payload.item.kind === 'sound') {
      if (card.hidden) return;
      // 카드 안에 초점이 있었으면 채팅 입력 칸으로 돌려준다(초점이 사라진 채 남지 않게)
      const had = card.contains?.(doc.activeElement);
      card.hidden = true; delete card.dataset.id; delete card.dataset.held; set(say, ''); room();
      if (had) { try { doc.getElementById('chatInput')?.focus(); } catch {} }
      return;
    }
    const item = payload.item, text = payload.text || {}, fresh = card.dataset.id !== item.id;
    const words = copy?.card || {}, label = POPUP_LABELS[item.kind] || '';
    card.dataset.id = item.id; card.dataset.kind = item.kind;
    if (card.getAttribute('aria-label') !== label) card.setAttribute('aria-label', label);
    // 새 카드는 멈춤 표시 없이 시작한다(앞 카드를 닫거나 감사 인사를 누르면 알림 줄도 멈춤을 푼다 — 선만 멈춘 채 남지 않게)
    if (fresh) { delete card.dataset.held; glyph.innerHTML = POPUP_ICONS[item.kind] || POPUP_ICONS.spoon; }
    set(kind, label);
    const full = typeof text.name === 'string' ? text.name : '';
    if (name.title !== full) { name.title = full; set(name, full); }
    set(tail, text.tail || '');
    const parts = line2Parts(text.line2 || '');
    // 금액 줄은 " 후원!"을 뺀다(맨 윗줄 종류가 이미 "스푼 후원"이라고 말한다 — [감사 인사]와 한 줄에 들어가게)
    set(pre, parts.pre); set(num, parts.num); set(post, parts.post);
    const message = typeof text.body === 'string' ? text.body : '';
    set(body, message ? `“${message}”` : ''); hide(body, !message);
    // 단추 글은 본체가 준 copy(받기 전이면 지금 팝업의 같은 글)
    // 풍선말 끝에 단축키(정할 것 7 — 송출 창에서 Alt+Enter = 지금 카드의 [감사 인사])
    set(thank, words.thank || POPUP_BUTTONS.thank); const tip = words.thankTip ? `${words.thankTip} · 단축키 ${THANK_KEY}` : ''; if (thank.title !== tip) thank.title = tip;
    hide(thank, !payload.thank);
    const closeLabel = words.close || POPUP_BUTTONS.close;
    if (close.getAttribute('aria-label') !== closeLabel) { close.setAttribute('aria-label', closeLabel); close.title = closeLabel + ' (Esc)'; }
    const pending = Math.max(0, payload.pending || 0), n = pending.toLocaleString('ko-KR');
    const more = pending ? (copy?.next ? String(copy.next).replace('{n}', n) : MORE_TEXT(n)) : '';
    // 숨기기 전에: "다음 알림"에 키보드 초점이 있으면 닫기 단추로(검토 고침 작음 b)
    if (!pending && doc.activeElement === next) try { close.focus(); } catch {}
    set(next, more); hide(next, !pending);
    const nextName = pending ? `다음 알림 보기 — ${n}개 기다려요` : ''; if (next.getAttribute('aria-label') !== nextName) next.setAttribute('aria-label', nextName);
    // 채팅 입력 칸에 글을 쓰는 동안(정할 것 8 — 송출 창이 시간을 멈춤): 시간 선을 세운다
    if (payload.paused === true) card.dataset.paused = '1'; else delete card.dataset.paused;
    // 남은 시간 선: 남은 만큼(left/total)에서 0 까지 — 지금 팝업과 같은 셈
    const total = Math.max(1, payload.total || 1), left = Math.max(0, payload.left || 0);
    hide(life, !left);
    if (left) {
      timer.style.setProperty('--from', String(Math.min(1, left / total)));
      timer.style.setProperty('--left', `${left}ms`);
      try { timer.style.animation = 'none'; void timer.offsetWidth; timer.style.animation = ''; } catch {}
    }
    hide(card, false);
    fit(full); room();
    // 화면 읽기: 새 카드일 때 한 번만(같은 글을 되풀이하지 않는다)
    if (fresh) set(say, [text.title || label, message ? `“${message}”` : ''].filter(Boolean).join(' '));
  }
  return {el: card, slot, say, paint};
}
