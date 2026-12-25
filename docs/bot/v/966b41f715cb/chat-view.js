// 채팅 칸을 읽기 쉽게(2026-10-10, 사용자 "청취자가 많고 빠르면 채팅 읽기가 힘들다", "누가 치는 채팅인지 모르겠다").
// 문서(DOM) 없이 도는 작은 함수들: 사람마다 늘 같은 이름 색, 같은 사람이 잇달아 쓴 줄 묶기, 새 채팅 수 글, 좋아요·입장 알림 줄 묶기,
// 작은 표(DJ·매니저·VIP·플랜), 보기 설정(글자 크기·알림 줄 보이기). 송출 창 DJ 채팅 칸이 모두 쓰고, 봇 프로그램 채팅 칸은 이름 색·줄 묶기만 쓴다.
// 이름 색 값은 chat-view.css 맨 위 토큰(밝은·어두운 화면 따로, 바탕과 4.5:1 이상)에 있다. 여기서는 몇 번째 색인지만 정한다.
// 저장하는 것은 보기 설정뿐(이 PC, localStorage). 채팅 글·사람 정보는 저장하지 않는다.

export const NAME_COLORS = 10;
// 사람 열쇠(스푼 번호·고유닉) → 0~9. 같은 열쇠는 언제나 같은 색(FNV-1a).
export function nameColor(key) {
  let h = 0x811c9dc5;
  for (const ch of String(key ?? '')) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0;
  return h % NAME_COLORS;
}

// 줄 묶기: 같은 사람이 잇달아(사이에 다른 줄 없이) GROUP_GAP_MS 안에 쓴 줄은 이름을 다시 쓰지 않는다. GROUP_MAX 줄마다 이름을 다시 보인다.
export const GROUP_GAP_MS = 90000, GROUP_MAX = 6;
// prev·next = {userId, activity, mine, at, group(묶음에서 몇 번째 줄)} → next 를 prev 묶음에 이어 붙이는가
export function continuesGroup(prev, next, {gapMs = GROUP_GAP_MS, max = GROUP_MAX} = {}) {
  if (!prev || !next || prev.activity || next.activity) return false;
  if (prev.userId === null || prev.userId === undefined || prev.userId !== next.userId || Boolean(prev.mine) !== Boolean(next.mine)) return false;
  if (!Number.isFinite(prev.at) || !Number.isFinite(next.at)) return false;
  const gap = next.at - prev.at;
  return gap >= 0 && gap <= gapMs && (prev.group || 1) < max;
}

// 새 채팅 수(위로 올려 읽는 동안 쌓인 줄). 알림 줄(좋아요·입장)은 세지 않는다.
export const NOISE_KINDS = Object.freeze(['like', 'enter']);
export const isNoise = (kind) => NOISE_KINDS.includes(kind);
export const countsAsUnread = (row) => !isNoise(row?.kind);
export const unreadLabel = (n) => `새 채팅 ${n > 99 ? '99+' : Math.max(0, Math.floor(Number(n) || 0))}개 ↓`;
// 맨 아래를 보고 있는가(칸 = {scrollHeight, scrollTop, clientHeight})
export const atBottom = (el, gap = 60) => el.scrollHeight - el.scrollTop - el.clientHeight < gap;

// 보기 설정: 글자 크기(작게·보통·크게), 입장·좋아요 알림 줄 보이기, 이어진 알림 줄 한 줄로 묶기. 이 PC에만(채팅 창을 따로 띄워도 같다).
export const CHAT_VIEW_KEY = 'jun.chat-view';
export const CHAT_SIZES = Object.freeze([['s', '작게'], ['m', '보통'], ['l', '크게']]);
export const CHAT_VIEW_DEFAULTS = Object.freeze({size: 'm', enters: true, likes: true, collapse: true});
export function normalizeView(raw) {
  const v = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const bool = (k) => (typeof v[k] === 'boolean' ? v[k] : CHAT_VIEW_DEFAULTS[k]);
  return {size: CHAT_SIZES.some(([s]) => s === v.size) ? v.size : CHAT_VIEW_DEFAULTS.size, enters: bool('enters'), likes: bool('likes'), collapse: bool('collapse')};
}
export function readView(storage) { try { return normalizeView(JSON.parse(storage?.getItem(CHAT_VIEW_KEY) || '{}')); } catch { return normalizeView({}); } }
export function writeView(storage, view) { const next = normalizeView(view); try { storage?.setItem(CHAT_VIEW_KEY, JSON.stringify(next)); } catch {} return next; }
// 알림 줄을 보이는가(후원·하트 지원·팔로우·애청온도는 언제나 보인다)
export const noiseShown = (view, kind) => (kind === 'like' ? view.likes !== false : kind === 'enter' ? view.enters !== false : true);

// 알림 줄 묶기: 같은 종류(좋아요·입장)의 줄이 최근 COLLAPSE_LOOKBACK 줄 안에 있고 COLLAPSE_MS 안에 시작했으면 새 줄을 만들지 않고 그 줄에 더한다.
export const COLLAPSE_LOOKBACK = 6, COLLAPSE_MS = 30000, NOTICE_IDS = 500;
// recent = 최근 그린 줄들(맨 끝이 가장 최근): {kind, summary(묶음 줄인가), startAt}. → 더할 줄의 자리(없으면 -1)
export function collapseTarget(recent, row, {lookback = COLLAPSE_LOOKBACK, windowMs = COLLAPSE_MS} = {}) {
  if (!isNoise(row?.kind) || !Number.isFinite(row.at) || !Array.isArray(recent)) return -1;
  for (let i = recent.length - 1, n = 0; i >= 0 && n < lookback; i--, n++) {
    const r = recent[i];
    if (r?.summary && r.kind === row.kind && Number.isFinite(r.startAt) && row.at >= r.startAt && row.at - r.startAt <= windowMs) return i;
  }
  return -1;
}
const countOf = (row) => (Number.isSafeInteger(row?.count) && row.count > 0 ? row.count : Number(String(row?.text ?? '').match(/([\d,]+)\s*개/)?.[1]?.replace(/,/g, '')) || 1);
const firstName = (row) => String((Array.isArray(row?.names) && row.names[0]) || String(row?.nickname ?? '').replace(/ 외 \d+명$/, '') || '청취자');
// 알림 줄 하나(엔진이 몇 초씩 모은 줄) → 묶음 줄의 상태
// 사람 수 = max(번호 수, 엔진이 센 사람 수): 엔진은 번호를 100개까지만 싣는다(2026-10-11 — 예전에는 150명이 와도 100명으로 셌다).
// extra = 번호를 모르는 사람 수(people - 번호 수).
// who(2026-10-26 사용자 "외 1명 말고 한 줄씩 알려줘, 그 사람 이름도 봐야 되니까"): 사람 번호 → {nickname, count}(처음 온 차례, NOTICE_IDS 명까지).
//  엔진이 실어 보낸 who 를 쓰고, 없는 예전 줄은 첫 사람만(번호·닉네임을 알 때).
function whoOf(row) {
  const who = new Map();
  if (Array.isArray(row?.who)) for (const w of row.who) {
    if (!w || typeof w.nickname !== 'string' || !w.nickname || who.size >= NOTICE_IDS) continue;
    const key = Number.isSafeInteger(w.id) ? w.id : `n:${w.nickname}`, n = Number.isSafeInteger(w.count) && w.count > 0 ? w.count : 1;
    const had = who.get(key); if (had) had.count += n; else who.set(key, {nickname: w.nickname.slice(0, 100), count: n});
  }
  else if (Number.isSafeInteger(row?.userId) && !(Number(row?.people) > 1) && typeof row?.nickname === 'string' && row.nickname) who.set(row.userId, {nickname: firstName(row), count: countOf(row)});
  return who;
}
export function noticeSummary(row) {
  const ids = new Set(Array.isArray(row?.ids) ? row.ids.filter(Number.isSafeInteger).slice(0, NOTICE_IDS) : []);
  const told = Number.isSafeInteger(row?.people) && row.people > 0 ? row.people : Number.isSafeInteger(row?.group) && row.group > 0 ? row.group : 0;
  const people = Math.max(ids.size, told) || 1;
  const names = Array.isArray(row?.names) && row.names.length ? row.names.filter((n) => typeof n === 'string' && n).slice(0, 3) : [firstName(row)];
  return {kind: row?.kind, summary: true, startAt: Number(row?.at), count: countOf(row), ids, extra: people - ids.size, people, names: names.length ? names : ['청취자'], who: whoOf(row)};
}
// 묶음 줄에 다음 줄을 더한다(같은 사람은 한 번만 센다 — 번호를 알 때. 번호를 모르는 사람은 그대로 더한다)
export function mergeNotice(sum, row) {
  const add = noticeSummary(row);
  sum.count += add.count;
  sum.who ??= new Map();
  for (const [key, w] of add.who) { const had = sum.who.get(key); if (had) { had.count += w.count; had.nickname = w.nickname; } else if (sum.who.size < NOTICE_IDS) sum.who.set(key, {...w}); }
  if (add.ids.size && (sum.ids.size || sum.people === 0)) {
    sum.extra = Number.isSafeInteger(sum.extra) ? sum.extra : Math.max(0, sum.people - sum.ids.size);
    for (const id of add.ids) if (!sum.ids.has(id)) { if (sum.ids.size < NOTICE_IDS) sum.ids.add(id); else sum.extra++; }
    sum.extra += add.extra;
    sum.people = sum.ids.size + sum.extra;
  }
  else { sum.people += add.people; if (Number.isSafeInteger(sum.extra)) sum.extra += add.people; }
  for (const n of add.names) if (sum.names.length < 3 && !sum.names.includes(n)) sum.names.push(n);
  return sum;
}
// 묶음 줄의 글: {name: '밤톨 외 3명', text: '좋아요 12개' | '들어왔어요', lines, more}
// lines(2026-10-26): 두 사람 이상이면 한 사람씩 한 줄 — [{name, text}](좋아요는 "2개", 입장은 글 없음). NOTICE_LINES 줄까지, 넘는 사람 수는 more.
//  이때 name 은 "좋아요 12개 · 3명" 처럼 묶음 머리, text 는 비운다(화면이 lines 를 그 아래에 줄로 그린다).
export const NOTICE_LINES = 30;
export function noticeLabel(sum) {
  const like = sum.kind === 'like', total = `좋아요 ${sum.count.toLocaleString('ko-KR')}개`;
  const name = sum.people > 1 ? `${sum.names[0]} 외 ${(sum.people - 1).toLocaleString('ko-KR')}명` : sum.names[0];
  const who = sum.who instanceof Map ? [...sum.who.values()] : [];
  if (sum.people > 1 && who.length > 1) {
    const lines = who.slice(0, NOTICE_LINES).map((w) => ({name: w.nickname, text: like ? `${w.count.toLocaleString('ko-KR')}개` : ''}));
    return {name: like ? `${total} · ${sum.people.toLocaleString('ko-KR')}명` : `${sum.people.toLocaleString('ko-KR')}명 들어왔어요`, text: '', lines, more: Math.max(0, sum.people - lines.length), summary: name};
  }
  return {name, text: like ? total : '들어왔어요', lines: [], more: 0, summary: name};
}

// 이름 옆 작은 표: 이벤트가 싣고 온 것과 프로그램이 이미 아는 것만(DJ 본인·매니저·VIP 등급·구독 플랜 단계). 따로 묻거나 저장하지 않는다.
export function chatBadges({mine = false, manager = false, vipGrade = null, planLevel = null} = {}) {
  const out = [];
  if (mine) out.push({key: 'dj', label: 'DJ'});
  if (manager === true) out.push({key: 'manager', label: '매니저'});
  if (typeof vipGrade === 'string' && /^(VIP|VVIP|SVIP|ROYAL)$/.test(vipGrade)) out.push({key: 'vip', label: vipGrade});
  if (Number.isSafeInteger(planLevel) && planLevel > 0 && planLevel <= 9) out.push({key: 'plan', label: `플랜 ${planLevel}`});
  return out;
}
