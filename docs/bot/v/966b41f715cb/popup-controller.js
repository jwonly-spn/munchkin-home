// 송출 팝업 알림 — 송출 본 창 쪽(2026-11-17 A6). 실시간 소식을 알림 줄(live-popups.js)에 넣고, 지금 보일 알림 하나를 본체에 보내
// 시청 화면 위 투명 알림 창(desktop/popup-overlay.cjs)에 띄운다. 무엇을 띄울지는 DJ가 고른다(톱니·⋯ 메뉴 › 팝업 알림 고르기).
//  · 받는 길: 스푼·하찌·좋아요·팔로우 = 채팅 칸이 이미 받는 실시간 소식(activities — src/live-activity.mjs), 입장 = 채팅 칸의 입장 줄(RoomJoin 묶음),
//    구독 = 엔진이 송출 계정의 알림함을 방송 중에만 20초 넘게 쉬며 읽어 준다(GET /api/live-subscriptions — 읽기만).
//  · 소리 끊김(방송 소리가 안 나감)은 늘 켜져 있다 — 엔진 상태의 끊김 정보(맨 위 상태 표시창·빨간 띠와 같은 값).
//  · [감사 인사]: 채팅 칸에 "○○ 님 고마워요!"를 넣어 두기만 한다(보내지 않는다 — DJ가 고쳐서 보낸다).
//  · 따로 띄운 채팅 창(?chatOnly)은 알림을 띄우지 않는다(송출 본 창 한 곳에서만).
//  · 초경량(2026-11-21 PC 모드 10b — 본체가 준 효과 donationCard): 시청 화면이 닫혀 있어 투명 알림 창이 뜰 자리가 없다 → 같은 알림 줄을
//    오른쪽 DJ 채팅 칸 맨 위 카드(donation-card.js)로 띄운다. 종류 · 줄 세우기 · 시간은 그대로(새 기준 없음), 자리만 바뀐다. 알림 창에는 아무것도 보내지 않는다.
//    소리 끊김은 카드로 옮기지 않는다(윗줄 띠가 알린다) — 그동안에도 후원 카드는 뜬다. 초경량이 아니면 아래 길은 예전과 한 글자도 다르지 않다.
//  · 먼치킨 화면이 송출 창에 열린 동안(2026-12-05 송출 한 창 과제 7 고치기 1 — 조정자 판정 R16): 본체가 알림 창을 쉬게 하고 상태에 rest:true 를 싣는다 →
//    초경량과 같은 판정(setCard)으로 같은 카드 길. 떠 있던 알림·줄 선 알림은 버리지 않고 카드로 이어지고, 닫히면(rest 없음) 남은 것은 알림 창으로 돌아간다.
//    rest 없는 "보일 자리 없음"(대화 상자·시청 화면 꺼짐)은 예전 길 그대로.
//    열린 동안 카드 자리도 안 보이면(DJ 채팅 칸을 꺼 둠·채팅을 따로 띄움·다른 탭 뒤 — 2026-12-06 다음 판 고침 1) 알림을 버리지 않고 줄에 둔다(keeping):
//    시간은 세지 않고, 후원처럼 작은 알림이 띄우던 종류도 줄에 넣는다(작은 알림도 같은 채팅 칸 안이라 안 보인다). 채팅 칸이 다시 보이면 카드로, 닫히면 알림 창으로 한 번 뜬다.
//    창을 내려 둔 동안(m1)·대화 상자는 예전 그대로. 다만 keeping 이 끝나는 순간(창을 내림·닫음 등) 남은 알림의 60초 시계는 그때부터 다시 센다
//    (고치기 1 — 4번, 조정자 판정 R38: 창을 내리자마자 모아 둔 알림을 버리지 않게 — 60초 안에 돌아오면 보이고, 그보다 오래 내려 두면 m1 대로 버린다).
import {createDonationCard} from './donation-card.js';
import {createPopupQueue, loadPopupPrefs, savePopupPrefs, popupPayload, thankText, soundTrouble, POPUP_KINDS, POPUP_LABELS, POPUP_HINTS, MERGE_NOTE, SOUND_NOTE, POPUP_STORE_KEY, POPUP_TIMING, THANK_KINDS} from './live-popups.js';

const FEED_KINDS = new Set(['spoon', 'paid-heart', 'like', 'follow']);
const FRESH_MS = 15000, TICK_MS = 250, SUB_POLL_MS = 3000, STALE_MS = POPUP_TIMING.staleMs;
export const PICKER_TITLE = '팝업으로 받을 알림';
export const PICKER_MENU_LABEL = '팝업 알림 고르기';
const PICKER_MENU_TIP = '방송 중에 시청 화면 위에 크게 띄울 알림을 골라요.';
const PICKER_INTRO = '방송 중에 시청 화면 위쪽에 크게 띄울 알림을 골라요. 시청 화면은 줄지 않고 알림이 그 위에 잠깐 겹쳐요.';

// 고르기 창 모양(popup-picker.css — 다른 모양 파일 뒤에 붙인다)
function ensurePickerCss(doc) { try { if (!doc.head || doc.querySelector('link[href="/bot/v/966b41f715cb/popup-picker.css"]')) return; const link = doc.createElement('link'); link.rel = 'stylesheet'; link.href = '/bot/v/966b41f715cb/popup-picker.css'; doc.head.append(link); } catch {} }
export function setupPopups({api, getState = () => null, insertDraft = () => false, doc = document, win = window, now = Date.now} = {}) {
  const studio = win.studioWindow;
  const chatOnly = new URLSearchParams(win.location?.search || '').has('chatOnly');
  const store = () => { try { return win.localStorage; } catch { return null; } };
  let prefs = loadPopupPrefs(store());
  // 시청 화면 위 알림 창을 쓸 수 있나(송출 프로그램 안에서만 — 본체가 못 쓰게 되면 알려 준다). 못 쓰면 작은 알림(activity-toasts)을 그대로 띄운다.
  let available = !chatOnly && typeof studio?.popupShow === 'function';
  // 지금 알림을 보일 자리가 있나(본체가 알려 준다 — 시청 화면이 내려가 있거나 너무 작아 숨었으면 false). 알기 전에는 없다고 보고 작은 알림을 그대로 띄운다.
  let canShow = false;
  // rest: 먼치킨 화면이 열려 알림 창이 쉬는 중(본체 상태 rest:true — 과제 7 고치기 1). 그동안은 초경량처럼 카드로(readCard)
  let rest = false;
  // showable: 보일 자리가 있을 때만 알림 시간을 센다(2026-11-17 최종 검토 ★M2 — 대화 상자·시청 화면이 내려간 동안 알림이 아무 데도 안 보인 채 지나가지 않게)
  const queue = createPopupQueue({now, prefs, live: false, showable: false});
  const mountedAt = now();
  let epoch = null, activityAfter = 0, enterAfter = 0, liveId = null, lastKey = null, troubleSince = 0;
  let subAfter = 0, subAt = 0, subBusy = false, picker = null;
  // 초경량 카드: cardOn = 지금 카드로 띄우는 중 · cardView = 채팅 칸 맨 위 카드(처음 초경량이 될 때 만든다)
  let cardOn = false, cardView = null;
  const modeCopy = () => { try { return win.junStudioMode?.copy?.() || null; } catch { return null; } };
  // 창을 내려 뒀나(본 창은 visibilityState 가 늘 visible 이라 본체가 알려 준 windowHidden 도 본다 — studio-bot-panel.js 와 같은 판단)
  const winHidden = () => { try { return doc.hidden === true || doc.visibilityState === 'hidden' || studio?.windowHidden?.() === true; } catch { return false; } };
  // 카드 자리가 화면에 실제로 보이나(2026-11-21 통합 검토 m2): DJ 채팅 칸을 탭 겹침 열에 넣고 다른 탭을 보고 있거나(칸 상자 hidden),
  //  좁은 창에서 그 열이 탭 줄만 남게 접히면(.wg-rail-only>.dock-panel{display:none}) 카드도 안 보인다 — 그동안은 지금 팝업 길과 같다: 시간을 세지 않고(팔로우·구독·입장은
  //  기다렸다가 다시 보일 때 뜬다 — 60초 넘으면 버림), 스푼·하찌·좋아요는 작은 알림 길로(covers 거짓). 단 작은 알림 줄도 같은 채팅 칸 안이라 그 배치에서는 함께 안 보인다(채팅 기록에는 남는다).
  //  잴 수 없는 화면(checkVisibility 가 없음)은 보인다고 본다(예전 그대로)
  const cardSeen = () => { try { const slot = cardView?.slot; return typeof slot?.checkVisibility === 'function' ? slot.checkVisibility() !== false : true; } catch { return true; } };
  // 지금 알림을 보일 자리가 있나: 카드는 묻는 창(dialog)에 가려져 있지 않고 창이 내려가 있지 않고 카드 자리가 보이면 있다(그동안은 시간을 세지 않는다 — 예전 팝업처럼) · 알림 창은 본체가 알려 준 대로
  const showable = () => (cardOn ? !doc.querySelector('dialog[open]') && !winHidden() && cardSeen() : available && canShow);
  // keeping(다음 판 고침 1): 먼치킨 화면이 열려(rest) 있고 카드 자리도 안 보이는 동안 — 알림을 버리지 않고 줄에 둔다(닫거나 채팅 칸이 보이면 뜬다).
  //  창을 내려 둔 동안은 아니다(m1 그대로 — 다시 올리면 몇 분 전 알림이 줄줄이 뜨지 않게. 내린 그때부터 60초를 센다 — queue.setKeep) · 대화 상자는 카드 자리가 보이는 한 예전 길(시간만 멈춤)
  const keeping = () => rest && !winHidden() && !(cardOn && cardSeen());
  const syncCard = () => { if (cardOn) queue.setShowable(showable()); queue.setKeep(keeping()); };
  // 송출 프로그램에서만(2026-11-21 사용자 "다 추천대로" — 정할 것 5 · 7 · 8): 통합판은 예전 그대로
  const studioDoc = () => doc.body?.dataset?.program === 'studio';
  // 정할 것 8: 채팅 입력 칸에 초점이 있고 글이 있는 동안 후원 카드 시간 선이 멈춘다(벗어나면 이어서 — 8초는 그대로). 1초 상태 · 250ms 시계마다 본다
  //  창이 초점을 잃으면(다른 프로그램 · 시청 화면으로 감 — activeElement 는 입력 칸에 남는다) 멈추지 않는다(검토 고침 중요 3 — 카드가 멈춘 채 남아 뒤 알림이 줄줄이 기다리지 않게)
  const syncTyping = () => { let on = false; try { const a = doc.activeElement; on = studioDoc() && doc.hasFocus?.() !== false && a?.matches?.('.chat-composer textarea') === true && String(a.value || '').trim() !== ''; } catch {} queue.typing(on); };
  // 투명 알림 창 한 자리만 쓴다. 후원·소리 안내가 오면 즉시 양보한다.
  let spin = null;
  const payloadNow = () => {
    const notice = popupPayload(queue.current(), {pending: queue.pending(), paused: studioDoc() && queue.paused()});
    if (notice || !spin || !liveId || spin.until <= now()) { spin = null; return notice; }
    const {id, name, result, until} = spin;
    return {item: {kind:'russian', id, size:'big', names:[name]}, text:{title:name+'님  '+result, name, tail:'님', line2:'러시안 룰렛  '+result}, left:until-now(), total:2600, pending:0};
  };
  if (!chatOnly) win.addEventListener?.('jun-russian', ({detail}) => {
    if (!liveId || !detail || !showable() || queue.current()) return;
    spin = {...detail, until:now()+2600};
    send();
  });

  function send() {
    if (cardOn) {
      const payload = payloadNow();
      const key = payload ? JSON.stringify([payload.item.id, payload.item.size, payload.pending, payload.text.title, payload.text.body, payload.paused === true]) : '';
      if (key === lastKey) return;
      lastKey = key;
      try { cardView.paint(payload, modeCopy()); } catch {}
      return;
    }
    if (!available) return;
    const payload = payloadNow();
    const key = payload ? JSON.stringify([payload.item.id, payload.item.size, payload.pending, payload.text.title, payload.text.body, payload.paused === true]) : '';
    if (key === lastKey) return;
    lastKey = key;
    try { if (payload) studio.popupShow(payload); else studio.popupHide(); } catch {}
  }
  // 채팅 칸이 받은 소식(chat-ui.js display 가 부른다)
  function feed(next) {
    if (!next || chatOnly) return;
    syncCard();
    if (next.epoch !== epoch) { epoch = next.epoch; activityAfter = 0; enterAfter = 0; }
    if (next.state !== 'connected') return;
    const t = now(), fresh = (at) => Number.isFinite(at) && at >= mountedAt - 1000 && t - at <= FRESH_MS;
    for (const row of next.activities || []) {
      if (!Number.isSafeInteger(row?.seq) || row.seq <= activityAfter) continue;
      activityAfter = row.seq;
      if (!FEED_KINDS.has(row.kind) || !fresh(row.receivedAt) || typeof row.nickname !== 'string') continue;
      const count = Number.isSafeInteger(row.count) && row.count > 0 ? row.count : 1;
      queue.push({kind: row.kind, name: row.nickname, userId: row.userId, count, amount: count});
    }
    // 입장: 엔진이 몇 초씩 묶은 입장 줄(사람마다 이름·번호, 사람 수). 같은 종류 3초 묶기는 알림 줄이 한 번 더 한다.
    for (const m of next.messages || []) {
      if (!Number.isSafeInteger(m?.seq) || m.seq <= enterAfter) continue;
      enterAfter = m.seq;
      if (m.kind !== 'enter' || !fresh(m.receivedAt)) continue;
      const who = Array.isArray(m.who) && m.who.length ? m.who : [{id: m.userId, nickname: m.nickname}];
      queue.push({kind: 'join', names: who.map((w) => w?.nickname), userIds: who.map((w) => w?.id), people: Number.isSafeInteger(m.people) ? m.people : who.length});
    }
    send();
  }
  // 엔진 상태(1초마다 — app.js render): 방송 중인가 · 소리 끊김
  function status(state) {
    if (chatOnly) return;
    const b = state?.broadcast || {}, live = b.state === 'streaming';
    if (live && b.liveId !== liveId) { spin = null; queue.setLive(false); liveId = b.liveId ?? null; }
    if (!live) liveId = null;
    queue.setLive(live);
    // 초경량 카드 동안은 소리 끊김을 알림 줄에 넣지 않는다(윗줄 띠가 알린다 — 후원 카드가 그 뒤에 밀리지 않게)
    const trouble = live && !cardOn ? soundTrouble(state, now()) : null;
    if (trouble) { troubleSince ||= now(); if (trouble.seconds === null) trouble.seconds = Math.max(0, Math.floor((now() - troubleSince) / 1000)); }
    else troubleSince = 0;
    queue.setSound(trouble);
    syncTyping();
    send();
  }
  async function pollSubscriptions() {
    if (!(available || cardOn) || subBusy || !prefs.subscribe || getState()?.broadcast?.state !== 'streaming' || now() - subAt < SUB_POLL_MS) return;
    subBusy = true; subAt = now();
    try {
      const r = await api(`/api/live-subscriptions?after=${subAfter}`);
      for (const e of r?.events || []) {
        if (!Number.isSafeInteger(e?.seq) || e.seq <= subAfter) continue;
        subAfter = e.seq;
        // 화면을 다시 불러온 경우 그 전에 띄운 구독을 다시 띄우지 않는다
        if (Number.isFinite(e.at) && e.at < mountedAt - 60000) continue;
        queue.push({kind: 'subscribe', name: e.nickname, userId: e.userId});
      }
      if (Number.isSafeInteger(r?.lastSeq) && r.lastSeq > subAfter) subAfter = r.lastSeq;
      send();
    } catch {} finally { subBusy = false; }
  }
  // 알림 단추. 닫기·감사 인사는 누른 카드에만(2026-11-17 최종 검토 ★M7): 알림 창이 누른 카드의 id(item)를 함께 보낸다 —
  //  누른 사이에 카드가 바뀌었으면(시간이 다 됨·다음 카드) 아무것도 하지 않는다(다음 사람에게 감사 인사가 들어가거나 다음 카드가 닫히지 않게).
  function act(action) {
    const id = action?.id, it = queue.current();
    if (id === 'hover') { queue.hover(action.on === true); send(); return; }
    const same = Boolean(it) && typeof action?.item === 'string' && action.item !== '' && action.item === it.id;
    if (id === 'close') { if (same) { queue.dismiss(); send(); } return; }
    // 다음 알림(2026-11-21 정할 것 5 — "다음 알림 n" 단추): 지금 카드는 닫힌 것으로 하고 바로 다음 카드. 줄 세우기 규칙은 그대로
    if (id === 'next') { if (same && it.kind !== 'sound') { queue.dismiss(); send(); } return; }
    // 감사 인사를 넣지 못했으면(쓰던 글이 길어 덮어쓰지 않음 — chat-ui insertChatDraft false) 카드를 닫지 않는다(보낸 뒤 다시 누를 수 있게)
    if (id === 'thank') { if (same && it.kind !== 'sound') { let ok = false; try { ok = insertDraft(thankText(it)) !== false; } catch {} if (ok) { queue.dismiss(); send(); } } return; }
    if (id === 'gear') { openPicker(); return; }
    // 소리 확인: 맨 위 빨간 띠의 "소리 확인"과 같다(소리 칸을 연다). 끊긴 송출은 프로그램이 저절로 다시 잇고 있다.
    if (id === 'retry-audio') { try { win.dispatchEvent(new CustomEvent('jun-studio-reveal', {detail: {section: 'soundMeterSection'}})); } catch {} }
  }
  // 초경량 카드 켜고 끄기(모드가 바뀔 때 — studio-mode.js 가 jun-studio-mode 로 알린다). 채팅 칸이 없는 화면이면 켜지 않는다(예전 길 그대로).
  function setCard(on) {
    if (on && !cardView) { const host = doc.querySelector('.chat-panel'); if (host) cardView = createDonationCard({doc, host, onAction: act}); }
    on = Boolean(on && cardView);
    if (on === cardOn) return;
    cardOn = on; lastKey = null;
    // 모드가 바뀌면 멈춤(마우스 올림)을 푼다 — 사라진 카드·알림 창 때문에 줄이 멈춘 채 남지 않게
    queue.hover(false);
    // 켬: 투명 알림 창은 숨긴다(빈 자리에 뜨지 않게) · 소리 끊김 알림은 줄에서 뺀다. 끔: 카드를 지우고 알림 창 길로(시청 화면이 다시 붙으면 본체가 보일 자리를 알려 준다)
    if (on) { try { studio?.popupHide?.(); } catch {} queue.setSound(null); troubleSince = 0; }
    else { try { cardView.paint(null); } catch {} }
    queue.setShowable(showable()); queue.setKeep(keeping());
    paintPickerWords();
    send();
  }
  // 카드 길을 고르는 한 곳: 초경량(donationCard) 또는 먼치킨 화면이 열려 알림 창이 쉬는 중(rest — 과제 7 고치기 1)
  const readCard = () => { let fx = null; try { fx = win.junStudioMode?.effects?.() || null; } catch {} setCard(fx?.donationCard === true || rest); };
  // 고르기 창(톱니 · ⋯ 메뉴): 여섯 스위치와 묶기 설명. 바꾸면 바로 저장하고 건다.
  function buildPicker() {
    ensurePickerCss(doc);
    const d = doc.createElement('dialog'); d.className = 'studio-dialog popup-picker'; d.setAttribute('aria-labelledby', 'popupPickerTitle');
    const form = doc.createElement('form'); form.method = 'dialog';
    const h = doc.createElement('h3'); h.id = 'popupPickerTitle'; h.textContent = PICKER_TITLE;
    const intro = doc.createElement('p'); intro.className = 'popup-picker-note'; intro.textContent = PICKER_INTRO;
    form.append(h, intro);
    for (const kind of POPUP_KINDS) {
      const label = doc.createElement('label'); label.className = 'toggle-row popup-picker-row';
      const text = doc.createElement('span'), name = doc.createElement('strong'); name.textContent = POPUP_LABELS[kind]; text.append(name);
      if (POPUP_HINTS[kind]) { const small = doc.createElement('small'); small.textContent = POPUP_HINTS[kind]; text.append(small); }
      const input = doc.createElement('input'); input.type = 'checkbox'; input.setAttribute('role', 'switch'); input.dataset.kind = kind;
      input.addEventListener('change', () => setPrefs({...prefs, [kind]: input.checked}));
      label.append(text, input); form.append(label);
    }
    const merge = doc.createElement('p'); merge.className = 'popup-picker-note'; merge.textContent = MERGE_NOTE;
    const sound = doc.createElement('p'); sound.className = 'popup-picker-note'; sound.textContent = SOUND_NOTE;
    const close = doc.createElement('button'); close.type = 'submit'; close.className = 'secondary'; close.textContent = '닫기';
    const row = doc.createElement('div'); row.className = 'popup-picker-actions'; row.append(close);
    form.append(merge, sound, row); d.append(form); doc.body.append(d);
    return d;
  }
  // 고르기 창 안내 · 메뉴 풍선말: 초경량이면 "채팅 칸 맨 위 카드로"(본체 글 copy.card.pick), 그 밖에는 예전 글("시청 화면 위쪽에…")
  function paintPickerWords() {
    const pick = cardOn ? String(modeCopy()?.card?.pick || '') : '';
    const intro = picker?.querySelector('.popup-picker-note'); if (intro) intro.textContent = pick || PICKER_INTRO;
    const entry = doc.querySelector('.dock-more-menu .popup-picker-open'); if (entry) entry.title = pick || PICKER_MENU_TIP;
  }
  function paintPicker() { if (!picker) return; for (const input of picker.querySelectorAll('input[data-kind]')) input.checked = prefs[input.dataset.kind] === true; }
  function openPicker() {
    picker ||= buildPicker();
    paintPickerWords(); paintPicker();
    if (!picker.open) try { picker.showModal(); } catch { picker.setAttribute('open', ''); }
    picker.querySelector('input[data-kind]')?.focus?.();
  }
  function setPrefs(next) { prefs = {...next}; savePopupPrefs(store(), prefs); queue.setPrefs(prefs); paintPicker(); send(); }
  // ⋯ 메뉴(맨 위 줄 "더 보기", control-desk.js)에 "팝업 알림 고르기" — 알림이 없어도 고를 수 있게. 메뉴가 늦게 생기면 생길 때 넣는다.
  function addMenuEntry() {
    const menu = doc.querySelector('.dock-more-menu');
    if (!menu) return false;
    if (menu.querySelector('.popup-picker-open')) return true;
    const b = doc.createElement('button'); b.type = 'button'; b.className = 'secondary popup-picker-open'; b.textContent = PICKER_MENU_LABEL; b.title = (cardOn && String(modeCopy()?.card?.pick || '')) || PICKER_MENU_TIP;
    b.addEventListener('click', () => {
      menu.hidden = true;
      const toggle = menu.parentElement?.querySelector('.dock-more-toggle'); toggle?.setAttribute('aria-expanded', 'false');
      openPicker();
    });
    menu.append(b);
    const toggle = menu.parentElement?.querySelector('.dock-more-toggle');
    if (toggle) { const t = '더 보기 — ' + [...menu.querySelectorAll('button')].map((x) => x.textContent.trim()).join(' · '); toggle.setAttribute('aria-label', t); toggle.title = t; }
    return true;
  }
  if (!chatOnly) {
    if (!addMenuEntry() && typeof MutationObserver === 'function') {
      const watch = new MutationObserver(() => { if (addMenuEntry()) watch.disconnect(); });
      watch.observe(doc.body, {childList: true, subtree: true});
      win.addEventListener?.('pagehide', () => watch.disconnect(), {once: true});
    }
    // Esc: 지금 알림 닫기(묻는 창이 열려 있으면 그 창이 먼저 · 소리 끊김은 닫히지 않는다)
    doc.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || doc.querySelector('dialog[open]') || event.target?.closest?.('.dock-more-menu')) return;
      const it = queue.current(); if (!it || it.sticky) return;
      queue.dismiss(); send();
    });
    // Alt+Enter = 지금 카드의 [감사 인사](2026-11-21 정할 것 7 — 송출에서만, 카드가 보이는 동안 · 감사 인사가 있는 종류만). Esc 닫기는 위 그대로.
    //  채팅 입력 칸의 Enter(보내기 — chat-ui.js)보다 먼저(capture) 받아 멈춘다 — Alt+Enter 가 쓰던 글을 보내지 않게. 카드가 없으면 그대로 지나간다
    doc.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || !event.altKey || event.ctrlKey || event.shiftKey || event.metaKey || event.isComposing || event.defaultPrevented) return;
      if (!studioDoc() || doc.querySelector('dialog[open]')) return;
      // 누르고 있어 반복되는 키(검토 고침 작음 c): 다음 카드 감사 글이 이어 붙지 않게 넘기고, 채팅 보내기로도 가지 않게 막는다
      if (event.repeat) { if (queue.current()) { event.preventDefault(); event.stopPropagation(); } return; }
      const it = queue.current();
      if (!it || !showable() || !THANK_KINDS.includes(it.kind)) return;
      event.preventDefault(); event.stopPropagation();
      act({id: 'thank', item: it.id});
    }, true);
    // 다른 창(따로 띄운 채팅 창 등)에서 고르기를 바꾸면 따라간다
    win.addEventListener?.('storage', (event) => { if (event.key === POPUP_STORE_KEY) { prefs = loadPopupPrefs(store()); queue.setPrefs(prefs); paintPicker(); send(); } });
    studio?.onPopupAction?.((action) => act(action));
    // rest 가 바뀌면 카드 길을 다시 고른다(canShow 를 먼저 적어 둔다 — 카드를 끌 때 알림 창 길의 보일 자리를 새 값으로 센다). rest 가 그대로면 readCard 는 아무것도 안 한다
    studio?.onPopupState?.((state) => { available = !chatOnly && typeof studio?.popupShow === 'function' && (state.available || state.fallback === 'viewer-screen'); canShow = state.canShow === true; if ((state.rest === true) !== rest) { rest = state.rest === true; readCard(); } queue.setShowable(showable()); queue.setKeep(keeping()); send(); });
    // 보일 자리가 없는 동안은 시간을 세지 않는다(queue.setShowable). 대화 상자 때문이 아니라 보일 자리가 없으면 60초 넘게 기다린 알림은 뺀다 —
    //  알림 창 길은 시청 화면이 꺼져 있을 때, 초경량 카드 길은 창을 내려 뒀거나 카드 자리가 안 보일 때(2026-11-21 통합 검토 m1 — 다시 올리면 몇 분 전 카드가 줄줄이 뜨지 않게, 같은 60초)
    const timer = setInterval(() => { syncCard(); syncTyping(); queue.tick(); if (!showable() && !doc.querySelector('dialog[open]')) queue.expire(STALE_MS); send(); void pollSubscriptions(); }, TICK_MS);
    win.addEventListener?.('pagehide', () => clearInterval(timer), {once: true});
    // 화면을 다시 불러왔으면 본체가 들고 있던 예전 알림을 지운다
    try { if (available) studio.popupHide(); } catch {}
    lastKey = '';
    // 초경량 카드: 지금 모드를 읽고, 모드가 바뀔 때마다 다시 읽는다
    win.addEventListener?.('jun-studio-mode', readCard);
    // 창을 떠나고 돌아올 때 글 쓰는 동안 멈춤을 다시 센다(검토 고침 중요 3)
    for (const t of ['blur', 'focus']) win.addEventListener?.(t, () => { syncTyping(); send(); });
    readCard();
  }
  return {
    feed, status, openPicker, act,
    // 작은 알림(activity-toasts)을 이 종류는 띄우지 않을까(팝업으로 받는 종류 — 알림 창을 쓸 수 있고 지금 보일 자리가 있을 때만).
    //  소리 끊김 알림이 앞에 떠 있는 동안은 막지 않는다(후원이 그 뒤에 몇 분 쌓이지 않게 — 2026-11-17 최종 검토 ★M3. 그동안 그 종류는 큰 알림 줄에 넣지 않는다)
    //  먼치킨 화면이 열려 카드 자리도 안 보이는 동안(keeping — 다음 판 고침 1)도 띄우지 않는다: 같은 채팅 칸 안이라 안 보이고, 큰 알림 줄이 기다렸다가 띄운다
    covers: (kind) => (showable() || keeping()) && !queue.sounding() && prefs[kind] === true,
    prefs: () => ({...prefs})
  };
}
