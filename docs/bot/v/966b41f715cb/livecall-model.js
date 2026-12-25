// 라콜(라이브콜) 판의 순수 규칙(2026-11-28, docs/20261127-livecall.md) — 시안3 "사진 자리형"의 실수 막기 규칙을 화면(livecall-ui.js)에서 떼어 낸 것.
// 여기에는 DOM·시계·스푼 이름이 없다. 지금 시각은 값(now, ms)으로 받고, 넘겨받은 것은 고치지 않는다(새 것을 돌려준다).
// 라콜 방송일 때만 늦게 불러오는 파일이다(일반 방송은 이 파일을 부르지 않는다).
//
// 칸 이름: 'stage'(무대 — 마이크 켜진 게스트) · 'off'(마이크 꺼짐) · 'ask'(신청) · 'out'(끄는 동안만 보이는 빨간 "여기 놓으면 내려가요" 칸).
// DJ 는 칸에 넣지 않는다(무대 맨 앞 사진은 화면이 따로 그린다 — DJ 마이크 꺼짐은 스냅숏 me.muted).
// 스푼이 막는 일은 만들지 않는다: 게스트 마이크는 본인만 켠다(꺼짐 → 무대는 'no'), 신청을 물리치는 단추는 없다.
//
// 화면이 기억하는 것(local — 이번 방송 동안만, 메모리):
//   joining {번호: 올리기를 누른 시각}  올리는 중(스냅숏의 게스트에 나타날 때까지 무대에 "연결 중"으로 보인다)
//   lock    {번호: 풀리는 시각}         두 번 누르기 잠금
//   hold    풀리는 시각                 올리기를 누른 뒤 신청 줄이 당겨져도 다음 사람이 잘못 눌리지 않게(시안3 S.hold)
//   recent  [{id,name,pic}]             최근 내린 사람(새로 내린 사람이 앞)
//   askOrder [번호…]                    화면에 보이는 신청 줄 차례(새 신청은 늘 줄 끝에)
//   pending  [번호…]                    끄는 중에 와서 아직 줄에 안 세운 신청(끌기가 끝나면 줄 끝에)

// 게스트 자리 수(DJ 빼고) — src/livecall-rules.cjs 와 같은 값.
export const MAX_GUESTS = 8;
// 두 번 누르기 잠금(시안3 그대로).
export const LOCK_MS = 1200;
// 이만큼 움직여야 끌기로 친다(시안3 그대로 — 화면이 쓴다).
export const DRAG_START_PX = 7;
// "최근 내린 사람" 기억 수(계획 common.md "Claude 가 정한 값").
export const RECENT_MAX = 5;
// 올리기를 누른 뒤 이만큼 지나도 게스트에 안 나타나면 신청 줄로 되돌린다(계획 task-9 — 단추 답 기다림 15초와 같은 값).
export const JOIN_WAIT_MS = 15000;

const REASON_OWN_MIC = '마이크는 본인이 켜요';

// 사람 번호: 숫자 글자만(livecall-rules.cjs 와 같은 규칙). 이상한 번호는 ''.
const idOf = (v) => {
  if (typeof v === 'number') return Number.isSafeInteger(v) && v > 0 ? String(v) : '';
  return typeof v === 'string' && /^\d+$/.test(v) ? v : '';
};
const textOf = (v) => typeof v === 'string' ? v : '';
const timeOf = (v) => typeof v === 'number' && Number.isFinite(v) ? v : null;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
// 번호 목록(사람 줄이나 번호 글자를 받는다): 이상한 번호·겹친 번호는 버린다.
function idList(list) {
  const out = [], seen = new Set();
  for (const row of Array.isArray(list) ? list : []) {
    const id = idOf(isObj(row) ? row.id : row);
    if (id && !seen.has(id)) { seen.add(id); out.push(id); }
  }
  return out;
}
// {번호: 시각} 표에서 쓸 수 있는 줄만.
function timeMap(map) {
  const out = {};
  if (isObj(map)) for (const [key, value] of Object.entries(map)) if (idOf(key) && timeOf(value) !== null) out[key] = value;
  return out;
}

// 처음 기억(빈 것).
export function emptyLocal() { return {joining: {}, lock: {}, recent: [], askOrder: [], pending: [], hold: 0}; }

// 스냅숏의 게스트: [{id, muted}] — 빈 칸·이상한 번호·겹친 사람은 뺀다.
function guestsOf(snapshot) {
  const out = [], seen = new Set();
  for (const row of isObj(snapshot) && Array.isArray(snapshot.guests) ? snapshot.guests : []) {
    const id = isObj(row) ? idOf(row.id) : '';
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({id, muted: row.muted === true});
  }
  return out;
}

// 칸 나누기. stage = 마이크 켜진 게스트 + 올리는 중인 사람(아직 게스트가 아닌) · off = 마이크 꺼진 게스트 · ask = 신청(올리는 중·이미 게스트·미뤄 둔 사람은 뺀다).
// count = 게스트 + 올리는 중(머리의 "3/8"), full = 자리가 다 참. 스냅숏이 없으면 모두 빈 칸.
// 신청 줄은 local.askOrder 차례를 따르고, 거기 없는 신청은 스냅숏 차례로 뒤에 붙는다(local 이 없어도 그려진다).
export function zones(snapshot, local) {
  // 스냅숏이 없으면(고장·아직 못 읽음) 올리는 중인 사람도 그리지 않는다 — 고장 화면에 "연결 중" 사진이 남지 않게.
  if (!isObj(snapshot)) return {stage: [], off: [], ask: [], full: false, count: 0};
  const guests = guestsOf(snapshot), guestIds = new Set(guests.map((g) => g.id));
  const joiningMap = timeMap(local?.joining);
  const joining = Object.keys(joiningMap).filter((id) => !guestIds.has(id)).sort((a, b) => joiningMap[a] - joiningMap[b]);
  const taken = new Set([...guestIds, ...joining]);
  const asks = idList(isObj(snapshot) ? snapshot.asks : []), asked = new Set(asks);
  const order = idList(local?.askOrder).filter((id) => asked.has(id)), known = new Set([...order, ...idList(local?.pending)]);
  const ask = [...order, ...asks.filter((id) => !known.has(id))].filter((id) => !taken.has(id));
  const count = guests.length + joining.length;
  return {stage: [...guests.filter((g) => !g.muted).map((g) => g.id), ...joining], off: guests.filter((g) => g.muted).map((g) => g.id), ask, full: count >= MAX_GUESTS, count};
}

// 그 사람이 지금 있는 칸('stage'|'off'|'ask'|''). z = zones() 의 답.
export function zoneOf(z, id) {
  if (!z || !id) return '';
  return z.stage.includes(id) ? 'stage' : z.off.includes(id) ? 'off' : z.ask.includes(id) ? 'ask' : '';
}

// 놓기 판정(시안3 dropKind): 'ok' · 'swap'(꽉 찼을 때 무대 사람 위 = 바꾸기) · 'no'(안 됨 — 까닭을 말풍선으로) · ''(아무 일 없음).
//   신청 → 무대 = ok(꽉 찼고 사람 위면 swap, 꽉 찼고 빈 곳이면 no) · 무대 → 꺼짐 = ok(음소거) · 꺼짐 → 무대 = no · 무대|꺼짐 → 빨간 칸 = ok(통화 끝)
//   신청 → 빨간 칸·꺼짐 칸, 같은 칸 = ''.
export function dropKind(from, to, {full = false, targetIsPerson = false} = {}) {
  if (from === 'ask') return to === 'stage' ? (full ? (targetIsPerson ? 'swap' : 'no') : 'ok') : '';
  if (from === 'stage') return to === 'off' || to === 'out' ? 'ok' : '';
  if (from === 'off') return to === 'out' ? 'ok' : to === 'stage' ? 'no' : '';
  return '';
}

// 'no' 의 까닭(말풍선 글). 꺼짐 → 무대만 까닭이 있다. 꽉 찼을 때 신청을 빈 곳에 놓은 'no' 의 글은 화면 몫(시안3 글 그대로).
export function dropReason(from, to) { return from === 'off' && to === 'stage' ? REASON_OWN_MIC : ''; }

// 판정 → 할 일. {name:'accept'|'mute'|'kick', userId} · {name:'swap', askId, targetId} · 없으면 null.
// name 과 나머지 칸은 본체에 보내는 모양 그대로다(studio:livecall 의 action 이름 + {userId} / {askId, targetId}).
export function actionFor(from, to, kind, {id, targetId} = {}) {
  const userId = idOf(id);
  if (!userId) return null;
  if (kind === 'swap') { const target = idOf(targetId); return from === 'ask' && to === 'stage' && target ? {name: 'swap', askId: userId, targetId: target} : null; }
  if (kind !== 'ok') return null;
  if (from === 'ask' && to === 'stage') return {name: 'accept', userId};
  if (from === 'stage' && to === 'off') return {name: 'mute', userId};
  if ((from === 'stage' || from === 'off') && to === 'out') return {name: 'kick', userId};
  return null;
}

// 두 번 누르기 잠금: 누른 때부터 LOCK_MS 동안.
export function locked(local, id, now) { const until = timeOf(isObj(local?.lock) ? local.lock[id] : null); return until !== null && until > now; }
export function lock(local, id, now) {
  const key = idOf(id);
  if (!key || timeOf(now) === null) return local;
  return {...local, lock: {...timeMap(local?.lock), [key]: now + LOCK_MS}};
}
// 올리기를 누른 뒤 LOCK_MS 동안은 다른 신청을 올리지 않는다(줄이 당겨져 같은 자리에 온 다음 사람이 잘못 눌리지 않게).
export function held(local, now) { const until = timeOf(local?.hold); return until !== null && until > now; }

// 누르기로 올리기(신청 사진을 한 번 누름 — 시안3 up)가 되는가: 신청 칸에 있고 · 안 잠겼고 · 방금 다른 사람을 올린 직후(hold)가 아니고 · 자리가 남았을 때.
// 끌어서 올리기(resolveDrop 의 신청 → 무대 'ok')도 이 규칙을 쓴다.
export function canAccept(snapshot, local, id, now) {
  const z = zones(snapshot, local);
  return zoneOf(z, id) === 'ask' && !z.full && !locked(local, id, now) && !held(local, now);
}

// 놓는 순간 다시 판정(시안3 endDrag): 끌기 시작 때의 칸(from)·놓은 칸(to)·놓인 자리의 무대 사람(targetId — 없으면 빈 곳)을 최신 스냅숏으로 다시 본다.
//   그 사람이 그새 다른 칸으로 갔거나 사라졌으면, 잠겨 있으면, 올리는 중이면 → 아무 일 없음.
//   바꿀 사람은 지금 무대에 있는 진짜 게스트여야 "사람 위"로 친다(그새 내려갔으면 빈 곳에 놓은 것).
// 답: {kind, reason, action} — action 이 null 이면 제자리로 돌려보낸다(kind 가 'no' 면 말풍선).
export function resolveDrop({id, from, to, targetId} = {}, snapshot, local, now) {
  const none = {kind: '', reason: '', action: null};
  const z = zones(snapshot, local), guestIds = new Set(guestsOf(snapshot).map((g) => g.id));
  if (!from || zoneOf(z, id) !== from || locked(local, id, now)) return none;
  if (from !== 'ask' && !guestIds.has(id)) return none;
  const target = idOf(targetId), targetIsPerson = !!target && target !== id && z.stage.includes(target) && guestIds.has(target);
  const kind = dropKind(from, to, {full: z.full, targetIsPerson});
  if (kind === 'swap' && locked(local, target, now)) return none;
  if (kind === 'ok' && from === 'ask' && !canAccept(snapshot, local, id, now)) return none;
  const action = actionFor(from, to, kind, {id, targetId: target});
  return {kind, reason: kind === 'no' ? dropReason(from, to) : '', action};
}

// 신청 줄 세우기(시안3 S.pending): 보던 차례는 그대로, 사라진 신청은 빼고, 새 신청은 줄 끝에 — 끄는 중이면 줄에 세우지 않고 pending 에 둔다.
// snapshotAsks 는 사람 줄([{id,…}])이나 번호 목록.
export function queueAsks(prevAskOrder, snapshotAsks, dragging) {
  const asks = idList(snapshotAsks), asked = new Set(asks);
  const keep = idList(prevAskOrder).filter((id) => asked.has(id)), kept = new Set(keep);
  const fresh = asks.filter((id) => !kept.has(id));
  return dragging ? {askOrder: keep, pending: fresh} : {askOrder: [...keep, ...fresh], pending: []};
}

function without(map, id) { const out = {...map}; delete out[id]; return out; }

// 화면 기억을 바꾸는 사건들. 모르는 사건·이상한 번호면 받은 local 을 그대로 돌려준다.
//   {type:'accepted', id}         올리기를 눌러 수락을 보냄 → 올리는 중 + 그 사람 잠금 + 신청 줄 잠깐 멈춤
//   {type:'accept-failed', id}    수락이 실패 → 신청 줄 제자리로
//   {type:'join-timeout'}         JOIN_WAIT_MS 가 지난 올리는 중을 치움(→ 신청이 남아 있으면 줄 제자리로)
//   {type:'muted', id}            마이크 끄기를 보냄 → 그 사람 잠금(다음 스냅숏까지 사진이 무대에 남아도 또 보내지 않게)
//   {type:'kicked', id, name, pic} 통화 끝내기를 보냄 → 그 사람 잠금(시안3 end·swap) + 최근 내린 사람 맨 앞(같은 사람은 한 번만, RECENT_MAX 명)
//   {type:'snapshot', snapshot, dragging} 새 스냅숏 → 게스트로 나타난 사람은 올리는 중 끝 · 신청 줄 세우기 · 지난 잠금 치우기
//                                  (스냅숏이 없으면 — 고장 — 신청 줄·올리는 중은 그대로 두고 지난 잠금만 치운다: 다시 이어졌을 때 보던 줄 차례가 뒤집히지 않게)
export function reduce(local, event, now) {
  if (!isObj(event)) return local;
  const base = {...emptyLocal(), ...(isObj(local) ? local : {})};
  const joining = timeMap(base.joining), id = idOf(event.id);
  if (event.type === 'accepted') {
    if (!id || timeOf(now) === null) return local;
    return {...lock(base, id, now), joining: {...joining, [id]: now}, hold: now + LOCK_MS};
  }
  if (event.type === 'accept-failed') return id ? {...base, joining: without(joining, id)} : local;
  if (event.type === 'join-timeout') {
    if (timeOf(now) === null) return local;
    const left = {};
    for (const [key, since] of Object.entries(joining)) if (now - since < JOIN_WAIT_MS) left[key] = since;
    return {...base, joining: left};
  }
  if (event.type === 'muted') return id && timeOf(now) !== null ? lock(base, id, now) : local;
  if (event.type === 'kicked') {
    if (!id) return local;
    const recent = [{id, name: textOf(event.name), pic: textOf(event.pic)}, ...(Array.isArray(base.recent) ? base.recent : []).filter((p) => isObj(p) && p.id !== id)].slice(0, RECENT_MAX);
    return {...lock(base, id, now), joining: without(joining, id), recent};
  }
  if (event.type === 'snapshot') {
    const locks = {};
    for (const [key, until] of Object.entries(timeMap(base.lock))) if (timeOf(now) === null || until > now) locks[key] = until;
    if (!isObj(event.snapshot)) return {...base, lock: locks};
    const guestIds = new Set(guestsOf(event.snapshot).map((g) => g.id)), left = {};
    for (const [key, since] of Object.entries(joining)) if (!guestIds.has(key)) left[key] = since;
    return {...base, joining: left, lock: locks, ...queueAsks(base.askOrder, event.snapshot.asks, event.dragging === true)};
  }
  return local;
}

// ⋯ › "최근 내린 사람" 메뉴에 보일 사람: 지금 무대(꺼짐 포함)·신청에 있는 사람, 올리는 중인 사람은 뺀다(기억은 그대로 둔다).
export function recentList(local, snapshot) {
  const here = new Set([...guestsOf(snapshot).map((g) => g.id), ...idList(isObj(snapshot) ? snapshot.asks : []), ...Object.keys(timeMap(local?.joining))]);
  return (Array.isArray(local?.recent) ? local.recent : []).filter((p) => isObj(p) && idOf(p.id) && !here.has(p.id));
}

// 말하는 중 고리: 게스트는 소리 크기 5 넘게, DJ 는 50 넘게(스푼 웹과 같은 기준 — 0~100).
export function talking(level, isDJ) { return typeof level === 'number' && Number.isFinite(level) && level > (isDJ ? 50 : 5); }
