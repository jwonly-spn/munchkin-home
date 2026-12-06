// 송출 팝업 알림(2026-11-17 A6 — 시안 기획\디자인방향-20261117\a5.html .alert): 바로 반응해야 하는 순간(후원·팔로우·구독 …)을
// 시청 화면 위쪽에 크게 띄운다. 이 파일은 줄 세우기·묶기·글·고르기 저장만 한다(화면·창에 묶이지 않은 순수 함수 — 시험 tests/split/live-popups.test.mjs).
//  · 사용자 "시청화면 위에 뜨면 그만큼 시청화면 칸이 줄어서 안되는데" → 알림은 시청 화면 칸을 줄이지 않고 그 위에 겹친다(본체 desktop/popup-overlay.cjs).
//  · 무엇을 띄울지는 DJ가 고른다: 스푼 후원 · 하찌 후원 · 좋아요(10분마다 누르는 무료 좋아요) · 청취자 입장 · 팔로우 · 구독. 이 PC 에만 저장(새 키 하나).
//  · 같은 종류가 3초 안에 여러 명이면 한 알림으로 묶는다("밤톨 님 외 3명이 들어왔어요"). 스푼·하찌 후원은 사람마다 따로(같은 사람이 3초 안에 또 보내면 더한다).
//  · 큰 카드는 3초 동안, 그 뒤에는 한 줄로 줄어 8초까지(마우스를 올리면 다시 크게·시간 멈춤). 여러 개면 줄을 선다(20개까지).
//  · 소리 끊김(방송 소리가 안 나감)은 늘 켜져 있고 고르기 목록에 없다 — 맨 앞에, 줄지도 사라지지도 않고, 소리가 돌아오면 저절로 닫힌다.
//  · 방송 중에만 받는다(방송 전·시험 박제 때는 뜨지 않는다).
export const POPUP_KINDS = Object.freeze(['spoon', 'paid-heart', 'like', 'join', 'follow', 'subscribe']);
export const DEFAULT_POPUP_PREFS = Object.freeze({spoon: true, 'paid-heart': true, like: false, join: false, follow: true, subscribe: true});
export const POPUP_STORE_KEY = 'jun.studio.popups.v1';
// 고르기 창의 이름(순서 = POPUP_KINDS)과 작은 설명
export const POPUP_LABELS = Object.freeze({spoon: '스푼 후원', 'paid-heart': '하찌 후원', like: '좋아요', join: '청취자 입장', follow: '팔로우', subscribe: '구독'});
export const POPUP_HINTS = Object.freeze({like: '10분마다 누르는 좋아요'});
export const MERGE_NOTE = '잠깐 사이에 여러 명이 오면 한 알림으로 묶어요. 예: 밤톨 님 외 3명이 들어왔어요';
export const SOUND_NOTE = '소리가 방송으로 안 나가면 빨간 알림이 늘 떠요. 이 알림은 끌 수 없어요.';
export const SOUND_TITLE = '소리가 방송으로 안 나가고 있어요';
// 마이크만 끊겼을 때(2026-12-04 — 노래는 그대로 나간다)
export const MIC_TITLE = '마이크 소리가 안 나가고 있어요';
export const SOUND_MORE = '이 알림은 끌 수 없어요. 소리가 돌아오면 저절로 닫혀요.';
// [감사 인사] 단추가 붙는 종류(후원 — 구독도 돈을 내는 후원이라 넣었다). 누르면 채팅 칸에 "○○ 님 고마워요!"를 넣어 두기만 한다(보내지 않는다).
export const THANK_KINDS = Object.freeze(['spoon', 'paid-heart', 'subscribe']);
// staleMs(2026-11-17 최종 검토): 보일 자리가 없는 채(시청 화면이 꺼짐 — 대화 상자는 아님) 이만큼 넘게 기다린 알림은 뺀다(나중에 묵은 알림을 몰아 띄우지 않게)
export const POPUP_TIMING = Object.freeze({mergeMs: 3000, showMs: 8000, bigMs: 3000, max: 20, staleMs: 60000});
// 작은 알림(activity-toasts.js)도 있는 종류. 큰 알림을 지금 못 보이면(보일 자리가 없음·소리 끊김 알림이 앞에 있음) 작은 알림이 바로 띄우므로
// 큰 알림 줄에는 넣지 않는다(두 번 뜨거나 몇 분 늦게 뜨지 않게 — 2026-11-17 최종 검토 ★M2·★M3). 팔로우·구독·입장은 작은 알림이 없어 줄에서 기다린다.
export const TOAST_KINDS = Object.freeze(['spoon', 'paid-heart', 'like']);
const GIFTS = new Set(['spoon', 'paid-heart']), TOASTED = new Set(TOAST_KINDS);
const KINDS = new Set(POPUP_KINDS);
const NAMES_KEPT = 30;
const fmt = (n) => Math.max(0, Math.round(Number(n) || 0)).toLocaleString('ko-KR');

// 고르기 값 다듬기: 아는 종류의 true/false 만 받고, 없거나 틀린 값은 처음 값
export function normalizePopupPrefs(value) {
  const out = {...DEFAULT_POPUP_PREFS};
  if (value && typeof value === 'object' && !Array.isArray(value)) for (const k of POPUP_KINDS) if (typeof value[k] === 'boolean') out[k] = value[k];
  return out;
}
// 깨진 값(JSON 아님·모양이 다름·저장소를 못 씀)이면 처음 값
export function loadPopupPrefs(storage) {
  try { const raw = storage?.getItem?.(POPUP_STORE_KEY); if (typeof raw !== 'string' || !raw) return {...DEFAULT_POPUP_PREFS}; return normalizePopupPrefs(JSON.parse(raw)); }
  catch { return {...DEFAULT_POPUP_PREFS}; }
}
export function savePopupPrefs(storage, prefs) {
  try { storage?.setItem?.(POPUP_STORE_KEY, JSON.stringify(normalizePopupPrefs(prefs))); } catch {}
}

const cleanName = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 100) : '');
const positive = (v) => (Number.isSafeInteger(v) && v > 0 ? v : 0);

// 알림 한 칸의 글. item = current() 가 돌려준 값(또는 {kind:'sound', seconds, attempt}).
export function popupText(item) {
  if (!item) return {title: '', body: ''};
  if (item.kind === 'sound') {
    const seconds = Number.isFinite(item.seconds) && item.seconds >= 0 ? `${fmt(item.seconds)}초째예요. ` : '';
    const attempt = positive(item.attempt) ? `(${fmt(item.attempt)}번째)` : '';
    if (item.mic) return {title: MIC_TITLE, body: `${seconds}다시 잇는 중이에요${attempt}. 노래는 그대로 나가요.`};
    return {title: SOUND_TITLE, body: `${seconds}다시 잇는 중이에요${attempt}. PC가 바쁘면 끊길 수 있어요.`};
  }
  const first = item.names?.[0] || '청취자';
  const others = Math.max(0, (Number(item.people) || item.names?.length || 1) - 1);
  const message = typeof item.message === 'string' ? item.message : '';
  let title = '';
  if (item.kind === 'spoon') title = `${first} 님이 ${fmt(item.amount ?? item.count)}스푼을 보냈어요`;
  else if (item.kind === 'paid-heart') title = `${first} 님이 하찌 ${fmt(item.amount ?? item.count)}개를 보냈어요`;
  else if (item.kind === 'like') title = others ? `좋아요 ${fmt(item.count)}개 · ${first} 님 외 ${fmt(others)}명` : `좋아요 ${fmt(item.count)}개 · ${first} 님`;
  else if (item.kind === 'join') title = others ? `${first} 님 외 ${fmt(others)}명이 들어왔어요` : `${first} 님이 들어왔어요`;
  else if (item.kind === 'follow') title = others ? `${first} 님 외 ${fmt(others)}명이 팔로우했어요` : `${first} 님이 팔로우했어요`;
  else if (item.kind === 'subscribe') title = others ? `${first} 님 외 ${fmt(others)}명이 구독했어요` : `${first} 님이 구독했어요`;
  return {title, body: message};
}
// 소리 끊김 카드의 읽어 주는 한 줄(2026-11-21 접근성 고침 4 — 송출 카드만 쓴다): 제목 + "다시 잇는 중이에요(n번째)". 1초마다 바뀌는 "n초째"는 넣지 않는다
//  → 같은 뜻(같은 n번째)이면 글이 같아 화면 읽기 프로그램이 되풀이하지 않는다. 보이는 글은 popupText 그대로.
export function soundSay(item) {
  const attempt = positive(item?.attempt) ? `(${fmt(item.attempt)}번째)` : '';
  return `${item?.mic ? MIC_TITLE : SOUND_TITLE}. 다시 잇는 중이에요${attempt}.`;
}
// 두 줄 제목 값(2026-11-20 화이트 갤러리 — 사용자 "휴대폰 모양 시청 화면 안 위 가운데": 카드가 좁아져 한 줄 제목은 세 줄이 되고 금액이 밀린다).
//  name = 첫 이름(자르지 않는다 — 줄이는 것은 화면) · tail = " 님"(묶음이면 " 님 외 n명") · line2 = 둘째 줄. 소리 끊김은 셋 다 빈 글(그 카드는 title · body 를 쓴다).
//  title · body(popupText)는 그대로 — 화면 읽기 이름표 · 대체 길 · 통합판 카드가 쓴다.
export function popupLines(item) {
  if (!item || item.kind === 'sound') return {name: '', tail: '', line2: ''};
  const name = item.names?.[0] || '청취자';
  const others = Math.max(0, (Number(item.people) || item.names?.length || 1) - 1);
  const tail = others ? ` 님 외 ${fmt(others)}명` : ' 님';
  let line2 = '';
  if (item.kind === 'spoon') line2 = `${fmt(item.amount ?? item.count)}스푼 후원!`;
  else if (item.kind === 'paid-heart') line2 = `하찌 ${fmt(item.amount ?? item.count)}개 후원!`;
  else if (item.kind === 'like') line2 = `좋아요 ${fmt(item.count)}개`;
  else if (item.kind === 'join') line2 = '들어왔어요';
  else if (item.kind === 'follow') line2 = '팔로우했어요';
  else if (item.kind === 'subscribe') line2 = '구독했어요';
  return {name, tail, line2};
}
// 쿠키 그림 위에 적는 수(스푼 · 하찌만): 10,000 미만은 쉼표 숫자, 10,000 부터 "1만" · "1.5만"(천 자리에서 버림). 그 밖의 종류는 빈 글(쿠키 없음).
export function cookieAmount(item) {
  if (!item || !GIFTS.has(item.kind)) return '';
  const n = Math.max(0, Math.round(Number(item.amount ?? item.count) || 0));
  return n < 10000 ? fmt(n) : `${Math.floor(n / 1000) / 10}만`;
}
// 쌓인 알림 수(봇과 같은 말)
export const MORE_TEXT = (n) => `다음 알림 ${n}`;
// [감사 인사]: 묶인 알림이면 첫 이름으로
export function thankText(item) { return `${item?.names?.[0] || '청취자'} 님 고마워요!`; }

// 소리 끊김: 맨 위 상태 표시창(studio-lcd.js lcdModel)·빨간 띠(live-alerts.js)와 같은 값으로 판단한다 — 방송 중이고
// 송출 다시 연결 중(reconnecting) · 입력 끊김(inputLost) · 소리 일(audio·input)의 error 줄. → {seconds, attempt} 또는 null(문제 없음)
export function soundTrouble(status, now = Date.now()) {
  const b = status?.broadcast || {};
  if (b.state !== 'streaming') return null;
  const row = (Array.isArray(status?.alerts?.active) ? status.alerts.active : []).find((a) => ['audio', 'input'].includes(a?.kind) && a?.level === 'error');
  if (!b.reconnecting && !b.inputLost && !row) return null;
  const since = [b.inputLost?.since, row?.since].map(Number).find((v) => Number.isFinite(v) && v > 0);
  const attempt = positive(b.reconnecting) || positive(b.inputLost?.attempts) || null;
  // mic: 마이크만 끊김(노래는 나간다 — 엔진 checkMic 의 알림 글로 안다, 2026-12-04). 송출이나 입력 전체가 끊겼으면 붙이지 않는다
  const mic = !b.reconnecting && !b.inputLost && row?.kind === 'input' && String(row.title || '').startsWith('마이크가 끊겼어요'); // studio-lcd.js micOnlyAlert 와 같은 기준(알림 창이 이 파일만 읽어 여기에도 둔다)
  return {seconds: since ? Math.max(0, Math.floor((now - since) / 1000)) : null, attempt, ...(mic ? {mic: true} : {})};
}

// 본체(popup:show)와 알림 창에 넘기는 값: 알림 한 칸 + 글 + 단추 + 남은 시간. 알림이 없으면 null.
//  paused(2026-11-21 정할 것 8): 시간이 멈춰 있나(마우스 올림 · 채팅 입력 칸에 글을 쓰는 중 — 송출 창이 정한다). 참일 때만 싣는다(알림 창 카드가 시간 선을 세운다)
export function popupPayload(item, {pending = 0, paused = false} = {}) {
  if (!item) return null;
  const sound = item.kind === 'sound';
  const out = {
    item: {...item, names: [...(item.names || [])]},
    text: {...popupText(item), ...popupLines(item), cookie: cookieAmount(item)},
    pending: Math.max(0, Math.min(99, Math.trunc(pending) || 0)),
    left: sound ? 0 : Math.max(0, Math.round(item.left ?? 0)), total: sound ? 0 : Math.round(item.total ?? POPUP_TIMING.showMs),
    thank: !sound && THANK_KINDS.includes(item.kind), gear: !sound, close: !sound, retry: sound
  };
  if (paused === true && !sound) out.paused = true;
  return out;
}

// 알림 줄. now: 시계(시험용). prefs: 고른 종류(처음 값 DEFAULT_POPUP_PREFS). live: 방송 중인가(setLive 로 바꾼다).
//  push(event)   event = {kind, name | names[], userId? | userIds[], people?, count?, amount?, message?} — 받으면 true
//  current()     지금 보일 알림(없으면 null): {id, kind, names, people, count, amount?, message?, size:'big'|'slim', sticky, left, total}
//  dismiss()     지금 알림 닫기(소리 끊김은 닫히지 않는다 → false)
//  pending()     뒤에 기다리는 알림 수 · tick() 시간이 지난 알림을 넘긴다 · hover(on) 마우스를 올림(크게·시간 멈춤)
//  typing(on)    채팅 입력 칸에 글을 쓰는 중(2026-11-21 정할 것 8 — 시간만 멈춘다, 크기는 그대로) · paused() 지금 시간이 멈춰 있나(마우스 또는 글쓰기)
//  setSound(trouble|null) 소리 끊김 {seconds, attempt} · sounding() 소리 끊김 알림이 떠 있나 · setLive(on) · setPrefs(prefs)
//  setShowable(on) 지금 알림을 보일 자리가 있나(2026-11-17 최종 검토 ★M2 — 없으면 시간을 세지 않고, 맨 앞 알림은 다시 보일 때 처음부터) · expire(ms) 들어온 지(setKeep 이 꺼진 뒤면 그때부터) ms 넘은 알림을 뺀다
//  setKeep(on)   지금은 못 보여도 곧 보일 자리로 돌아간다(2026-12-06 다음 판 고침 1 — 먼치킨 화면이 열려 채팅 칸 카드도 안 보이는 동안): 그동안은
//                작은 알림이 띄우는 종류도 줄에 넣고(작은 알림도 안 보이는 자리라서) expire 로 빼지 않는다. 시간은 setShowable 대로 세지 않는다.
//                켜짐 → 꺼짐이 되는 순간(고치기 1 — 4번, 조정자 판정 R38) 줄에 남은 알림의 expire 시계를 지금부터 다시 센다(창을 내려도 모아 둔 알림을 바로 버리지 않게 —
//                60초 안에 돌아오면 보이고, 그보다 오래면 예전처럼 뺀다). 묶기(3초)는 처음 들어온 때 그대로
export function createPopupQueue({now = Date.now, mergeMs = POPUP_TIMING.mergeMs, showMs = POPUP_TIMING.showMs, bigMs = POPUP_TIMING.bigMs, max = POPUP_TIMING.max, prefs = DEFAULT_POPUP_PREFS, live = true, showable = true} = {}) {
  let items = [], sound = null, held = false, typed = false, seq = 0, isLive = Boolean(live), want = normalizePopupPrefs(prefs), canShow = Boolean(showable), keep = false;
  const visible = (it) => (it.shownAt ? now() - it.shownAt - it.paused - (it.pauseFrom !== null ? now() - it.pauseFrom : 0) : 0);
  // 맨 앞 알림: 보일 자리가 있을 때만 보인 때부터 시간을 센다
  function head() {
    const it = items[0];
    if (it && !it.shownAt && canShow) { it.shownAt = now(); it.paused = 0; it.pauseFrom = held || typed ? now() : null; }
    return it || null;
  }
  // 기다리는 줄(지금 보이는 것 빼고)이 max 를 넘으면 오래된 것부터 뺀다 — 후원이 아닌 것 먼저, 그다음 후원
  function trim() {
    const from = sound ? 0 : 1;
    while (items.length - from > max) {
      let i = items.findIndex((x, n) => n >= from && !GIFTS.has(x.kind));
      if (i < 0) i = from;
      items.splice(i, 1);
    }
  }
  function addPeople(it, ev) {
    const names = Array.isArray(ev.names) ? ev.names : [ev.name], ids = Array.isArray(ev.userIds) ? ev.userIds : [ev.userId];
    let known = 0;
    names.forEach((raw, i) => {
      const name = cleanName(raw); if (!name) return;
      known++;
      const id = Number.isSafeInteger(ids[i]) ? 'u' + ids[i] : 'n' + name;
      if (it.seen.has(id)) return;
      it.seen.add(id); it.people++;
      if (it.names.length < NAMES_KEPT) it.names.push(name);
    });
    // 이름을 다 넘기지 않은 묶음(입장 줄이 사람 수만 아는 경우)은 남은 사람 수만 더한다
    const extra = Math.max(0, (positive(ev.people) || known) - known);
    it.people += extra;
    if (!it.names.length) { it.names.push('청취자'); if (!it.people) it.people = 1; }
  }
  // 멈춤 바꾸기(마우스 올림 · 글쓰기): 멈춘 것이 바뀔 때만 지금 알림의 멈춘 시간을 센다
  function pause(change) {
    const before = held || typed; change(); const after = held || typed;
    const it = sound ? null : items[0];
    if (before === after || !it?.shownAt) return;
    if (after) it.pauseFrom = now();
    else if (it.pauseFrom !== null) { it.paused += now() - it.pauseFrom; it.pauseFrom = null; }
  }
  function publicItem(it) {
    if (it.kind === 'sound') return {id: 'sound', kind: 'sound', names: [], people: 0, count: 0, seconds: it.seconds, attempt: it.attempt, ...(it.mic ? {mic: true} : {}), size: 'big', sticky: true, left: 0, total: 0};
    const shown = visible(it), size = held || shown < bigMs ? 'big' : 'slim';
    const out = {id: it.id, kind: it.kind, names: [...it.names], people: it.people, count: it.count, size, sticky: false, left: Math.max(0, showMs - shown), total: showMs};
    if (it.amount !== undefined) out.amount = it.amount;
    if (it.message) out.message = it.message;
    return out;
  }
  return {
    push(ev) {
      if (!isLive || !ev || !KINDS.has(ev.kind) || !want[ev.kind]) return false;
      // 큰 알림을 지금 못 보이면 작은 알림이 띄우는 종류는 넣지 않는다(위 TOAST_KINDS) — 곧 보일 자리로 돌아가는 동안(keep)은 넣어 둔다
      if ((sound || (!canShow && !keep)) && TOASTED.has(ev.kind)) return false;
      const t = now(), gift = GIFTS.has(ev.kind);
      const firstName = cleanName(Array.isArray(ev.names) ? ev.names[0] : ev.name), firstId = Number.isSafeInteger(Array.isArray(ev.userIds) ? ev.userIds[0] : ev.userId) ? 'u' + (Array.isArray(ev.userIds) ? ev.userIds[0] : ev.userId) : 'n' + firstName;
      const amount = gift ? positive(ev.amount) || positive(ev.count) || 1 : 0;
      const likes = ev.kind === 'like' ? positive(ev.count) || 1 : 0;
      const message = typeof ev.message === 'string' ? ev.message.replace(/\s+/g, ' ').trim().slice(0, 200) : '';
      // 묶기: 같은 종류가 처음 온 지 3초 안이면(후원은 같은 사람만) 그 알림에 더한다 — 지금 보이는 알림에도 더한다
      const target = items.find((x) => x.kind === ev.kind && t - x.firstAt < mergeMs && (!gift || x.key === firstId));
      if (target) {
        if (gift) { target.amount += amount; if (message) target.message = message; }
        else { addPeople(target, ev); if (ev.kind === 'like') target.count += likes; else target.count = target.people; }
        return true;
      }
      const it = {id: 'p' + (++seq), kind: ev.kind, key: firstId, names: [], seen: new Set(), people: 0, count: 0, firstAt: t, staleFrom: t, shownAt: 0, paused: 0, pauseFrom: null};
      if (gift) { it.names.push(firstName || '청취자'); it.people = 1; it.count = 1; it.amount = amount; if (message) it.message = message; }
      else { addPeople(it, ev); it.count = ev.kind === 'like' ? likes : it.people; }
      items.push(it); trim();
      if (!sound) head(); // 빈 줄에 온 알림은 받은 때부터 시간을 센다
      return true;
    },
    current() {
      if (!isLive) return null;
      if (sound) return publicItem(sound);
      const it = head();
      return it ? publicItem(it) : null;
    },
    dismiss() {
      if (sound || !items.length) return false;
      items.shift(); held = false;
      return true;
    },
    pending() { return Math.max(0, items.length - (sound ? 0 : items.length ? 1 : 0)); },
    tick() {
      if (!isLive || sound || !canShow) return;
      const it = head();
      if (it && visible(it) >= showMs) { items.shift(); head(); }
    },
    hover(on) { on = Boolean(on); if (on !== held) pause(() => { held = on; }); },
    // 채팅 입력 칸에 글을 쓰는 동안(송출 창이 알려 준다): 시간만 멈춘다. 마우스 올림과 따로 세어 둘 다 풀려야 이어서 센다
    typing(on) { on = Boolean(on); if (on !== typed) pause(() => { typed = on; }); },
    paused() { return held || typed; },
    setSound(trouble) {
      if (!trouble || !isLive) { sound = null; return; }
      // 소리 알림이 처음 뜨면 보이던 알림은 줄 맨 앞으로 돌아가 소리가 돌아온 뒤 처음부터 다시 뜬다
      if (!sound && items[0]?.shownAt) Object.assign(items[0], {shownAt: 0, paused: 0, pauseFrom: null});
      sound = {kind: 'sound', seconds: Number.isFinite(trouble.seconds) ? trouble.seconds : null, attempt: positive(trouble.attempt) || null, ...(trouble.mic ? {mic: true} : {})};
      held = false; trim();
    },
    sounding() { return Boolean(sound); },
    setShowable(on) {
      on = Boolean(on); if (on === canShow) return; canShow = on;
      if (!on) { const it = items[0]; if (it?.shownAt) Object.assign(it, {shownAt: 0, paused: 0, pauseFrom: null}); held = false; }
      else if (!sound) head();
    },
    setKeep(on) {
      on = Boolean(on);
      if (keep && !on) { const t = now(); for (const x of items) x.staleFrom = t; }
      keep = on;
    },
    expire(ms = POPUP_TIMING.staleMs) {
      if (keep) return 0;
      const t = now(), before = items.length, first = items[0];
      items = items.filter((x) => t - x.staleFrom <= ms);
      if (items[0] !== first) held = false;
      return before - items.length;
    },
    setLive(on) { isLive = Boolean(on); if (!isLive) { items = []; sound = null; held = false; } },
    setPrefs(next) {
      want = normalizePopupPrefs(next);
      const before = items[0];
      items = items.filter((x) => want[x.kind]);
      if (items[0] !== before) held = false;
    },
    prefs() { return {...want}; }
  };
}
