// 스푼 API 봇: 스푼이 공개한 Spoon Developers API 로 연결해, 봇 계정 이름으로 채팅에 답한다.
import {enterKey} from './calm-ui.js';
// 출석 규칙 날짜 갈래(attend-mode.js): 정한 날 전에는 옛 글
import {attendOld} from './attend-mode.js';
import {FOLLOW_SCOPE_TEXT, FOLLOW_BLOCKED_TEXT, DUPLICATE_TEXT, isRefusedText, TAKE_OVER_LABEL, TAKE_OVER_TWICE as TAKE_TWICE, managerNote, MANAGER_FIXED_NOTE, blockedNote, blockedHow} from './manager-note.js';
// PC·휴대폰 기록 자동 잇기 상태 한 줄(2026-12-09 — sync-ui.js): 맨 위 카드 바로 아래. 스위치가 꺼져 있으면 비운다.
import {syncLine, syncLineHtml, syncHoldsRoom, syncRoomTitle, SYNC_ROOM_STATE} from './sync-ui.js';
const ROOM = {
  off: ['꺼짐', '스푼 API 봇을 쓰지 않아요. 지금은 예전 방식의 봇이 일해요.'],
  waiting: ['방송 대기 중', '방송을 켜면(PC·휴대폰 모두) 30초 안에 봇 계정이 들어와요. 이 PC와 먼치킨이 켜져 있어야 해요.'],
  live: ['작동 중', '지금 방송에서 스푼 API 봇이 일하고 있어요.'],
  reconnecting: ['다시 연결하는 중', '스푼과의 연결이 잠깐 끊겨 다시 붙고 있어요.'],
  relink: ['다시 연결 필요', ''], scope: ['권한 확인 필요', ''], blocked: ['봇 계정이 못 들어감', ''], error: ['확인 필요', ''],
  duplicate: ['다른 PC에서 쓰는 중', DUPLICATE_TEXT],
  // 먼치킨 이용권이 없어 봇이 방송에 들어가지 않음(2026-11-07 — 엔진 open-room.mjs PASS_STATE, 배포용 봇 프로그램만)
  pass: ['이용권 필요', '추가 기능은 내 계정에서 확인해 주세요.'],
  owner: ['기록 주인 확인 필요', '스푼에 연결한 계정이 이 기록의 DJ와 달라요. 이 방송에서는 봇이 쉬고 있어요.'],
  unavailable: ['사용할 수 없음', '먼치킨 프로그램에서만 쓸 수 있어요.'],
  // PC·휴대폰 기록 자동 잇기 때문에 방송에 들어가지 않고 기다림(2026-12-09 — 엔진 open-room.mjs SYNC_STATE). 제목·글은 error 칸의 기다리는 글로 정한다(sync-ui.js syncRoomTitle).
  [SYNC_ROOM_STATE]: ['기록 맞춰 보는 중', ''],
};
const ABOUT = 'Spoon Developers API를 사용해요. 먼치킨은 스푼(스푼랩스)이 만든 공식 프로그램이 아니에요.';
// 2026-11-07(완전형 10번 — 스푼 문서 live-events: 봇 입장 기록은 처음 들어온 뒤 5시간이 지나면 끝나고, 그 뒤 다시 붙거나 채팅하면 청취자 고지가 한 번 더 올라온다)
export const LONG_LIVE_NOTE = '5시간 넘는 방송은 스푼 봇 안내 글이 한 번 더 떠요(스푼 규칙).';
// 스푼의 심사·운영 승인이 끝나기 전에는 배포용에서 이 글만 보여 준다(메뉴 이름 아래, 눌렀을 때 화면). 개인용은 시험용이라 그대로 쓴다.
export const SPOON_WAITING = '스푼 승인 대기 중';
export const waitingPanel = () => `<section class="panel waiting"><h2>${SPOON_WAITING}</h2></section>`;
// 기록 주인이 다를 때(엔진이 state 'owner' 또는 ownerMismatch 로 알린다). 봇 프로그램은 스푼 웹 로그인이 없어서, 처음 DJ 채팅의 계정을 기록 주인으로 기억한다.
export const ownerMismatch = (r) => r?.state === 'owner' || r?.ownerMismatch === true;
// 스푼이 청취자 번호를 한꺼번에 바꾼 것 같을 때(엔진이 idWarning 으로 알린다). 새 번호 만들기를 멈추고 DJ에게 알린다.
export const ID_WARNING_TEXT = '스푼이 청취자 번호를 바꾼 것 같아요. 기록이 엉뚱한 번호로 쌓이지 않게 새 번호 만들기를 잠깐 멈췄어요.';
export const idWarning = (r) => (r?.idWarning?.active === true ? {text: String(r.idWarning.text || ID_WARNING_TEXT), resume: r.idWarning.resume === true} : null);
// 빠진 권한 안내 한 줄(s.missing — 본체가 동의한 권한과 견준 것). 새 권한 "봇이 DJ를 팔로우하기"(dj.follow, 2026-10-20)만 빠졌으면 그 말로. 없으면 빈 글.
//  2026-10-22: 새 권한(dj.follow·donations.read·events.follow·me.read)만 빠졌으면 새 기능 안내 한 줄.
export const NEW_SCOPES = Object.freeze(['dj.follow', 'donations.read', 'events.follow', 'me.read']);
export const missingText = (missing) => (!Array.isArray(missing) || !missing.length ? ''
  : missing.every((s) => NEW_SCOPES.includes(s)) ? FOLLOW_SCOPE_TEXT : `빠진 권한 ${missing.length}개가 있어요. "스푼 연결"을 다시 눌러 모두 허용해 주세요.`);
// 스푼 API 봇 상태 한 줄(머리줄 띠·화면 제목에 같이 쓴다). s = studioWindow.spoonLink('status'), r = /api/open-room
export function roomState(s, r, {bot = false} = {}) {
  if (!s?.available) return {key: 'waiting-approval', title: SPOON_WAITING, desc: ''};
  if (!s.enabled) {
    if (bot && !s.linked) return {key: 'unlinked', title: '연결 안 됨', desc: '"스푼 연결"을 눌러 방송하는 DJ 계정으로 허용해 주세요.'};
    return {key: 'off', title: ROOM.off[0], desc: bot ? '꺼져 있으면 봇이 일하지 않아요.' : ROOM.off[1]};
  }
  const key = ownerMismatch(r) ? 'owner' : r?.state || 'error', [title, desc] = ROOM[key] || ROOM.error;
  if (key === SYNC_ROOM_STATE) return {key, title: syncRoomTitle(r?.error), desc: typeof r?.error === 'string' ? r.error : ''};
  // 봇 프로그램의 봇은 하나뿐이라 "스푼 API 봇"이라고 부르지 않는다(통합판·심사용은 그대로)
  return {key: ROOM[key] ? key : 'error', title, desc: bot && key === 'live' ? '지금 방송에서 봇이 일하고 있어요.' : desc};
}
// 연결 정보 칸의 줄(2026-10-09 여러 DJ 점검). r = /api/open-room → [[이름, 값, 작은 글]]
//  청취자 목록을 받는 간격(listEveryMs — 하루 호출 한도는 모든 DJ 합산이라 남은 양에 맞춘다) · 스푼 채팅 한도 단계(chat.level, 넉넉하면 안 보인다) · 한 시간 자동 안내·인사 수(chatPacing)
export const CHAT_LEVEL_NAME = Object.freeze({reduce: '절약 모드 · 퇴장 인사가 조금 늦고 봇 채팅은 모아서 보내요', save: '절반 아래 · 입장·퇴장 인사는 계속 보내요', low: '20% 아래 · 인사·자동 안내를 줄였어요', critical: '5% 아래 · 인사·자동 안내를 쉬어요', out: '오늘 다 썼어요'});
export function paceStats(r) {
  const out = [], n = (v) => Number(v).toLocaleString('ko-KR');
  if (Number.isFinite(r?.listEveryMs) && r.listEveryMs > 0) out.push(['청취자 목록 확인', `${+(r.listEveryMs / 1000).toFixed(1)}초마다`, r.joinSeen === true ? '입장 알림을 받는 중' : '']);
  const c = r?.chat;
  if (c && CHAT_LEVEL_NAME[c.level]) out.push(['스푼 채팅 한도', CHAT_LEVEL_NAME[c.level], Number.isFinite(c.dailyRemaining) ? `남은 ${n(c.dailyRemaining)}${Number.isFinite(c.dailyLimit) ? ` / ${n(c.dailyLimit)}` : ''} (스푼 응답 기준)` : '모든 DJ 합산']);
  const p = r?.chatPacing;
  if (p && Number.isFinite(p.autoLimit)) out.push(['자동 안내·인사', `한 시간 ${n(p.autoHour || 0)} / ${n(p.autoLimit)}개`, p.greet?.merged ? `모아서 인사한 청취자 ${n(p.greet.merged)}명` : '']);
  return out;
}
// 두 번 눌러 확인하는 단추의 상태. 화면을 다시 그려도(상태를 다시 물어 와도) 남는다: press(id) 가 처음이면 false(이제 5초 동안 armed), 그 안에 다시 누르면 true.
export function createArming(ms = 5000, now = () => Date.now()) {
  const at = new Map(), live = (id) => at.has(id) && now() - at.get(id) <= ms;
  return {
    armed: live,
    press(id) { if (live(id)) { at.delete(id); return true; } at.set(id, now()); return false; },
    clear(id) { at.delete(id); },
  };
}
// 봇 계정 닉네임 칸의 글(쉼표로 나눈 것) → {names} 또는 {error}. 비우면 [] = 기본값으로.
export function parseBotNames(text) {
  const names = [...new Set(String(text ?? '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean))];
  if (names.length > 5) return {error: '봇 계정 닉네임은 5개까지 적을 수 있어요.'};
  if (names.some((n) => n.length > 100)) return {error: '닉네임이 너무 길어요. 100자까지 적을 수 있어요.'};
  return {names};
}
// 맨 위 카드: 지금 상태 한 줄 + 다음에 할 일 + 가장 먼저 누를 단추 하나. → {state, title, next, primary: null | {id, label, disabled}, off: 끄기 단추를 보일지}
export function linkCard(s, r, {bot = false, review = false} = {}) {
  const none = {primary: null, off: false};
  if (s?.connecting) return {...none, state: 'connecting', title: '스푼 허용을 기다리는 중', next: '열린 브라우저에서 방송하는 DJ 계정으로 로그인하고 "허용"을 눌러 주세요.', primary: {id: 'sl-connect', label: '허용을 기다리는 중…', disabled: true}};
  if (!s?.linked && s?.relink) return {...none, state: 'relink', title: '스푼 연결이 끊겼어요', next: '"스푼 다시 연결"을 눌러 방송하는 DJ 계정으로 다시 허용해 주세요.', primary: {id: 'sl-connect', label: '스푼 다시 연결'}};
  if (!s?.linked) return {...none, state: 'unlinked', title: '스푼 연결이 필요해요', next: s?.configured === false ? '서버가 아직 준비 중이에요. 조금 뒤에 다시 해 주세요.' : '"스푼 연결"을 누르면 브라우저가 열려요. 방송하는 DJ 계정으로 로그인하고 "허용"을 눌러 주세요.', primary: {id: 'sl-connect', label: '스푼 연결'}};
  if (!s.enabled) return {...none, state: 'off', title: '봇이 꺼져 있어요', next: bot ? '켜야 봇이 일해요.' : review ? '켜야 봇이 일해요. 심사용은 스푼 API 봇으로만 일해요.' : '지금은 예전 방식의 봇이 일해요. 켜면 스푼 API 봇이 일해요.', primary: {id: 'sl-toggle', label: '켜기'}};
  const state = ownerMismatch(r) ? 'owner' : ROOM[r?.state] ? r.state : 'error', again = {id: 'sl-connect', label: '스푼 다시 연결'};
  if (state === 'owner') return {state, title: '봇이 쉬고 있어요', next: '아래에서 방송하는 계정을 확인해 주세요.', primary: null, off: true};
  if ((state === 'waiting' || state === 'reconnecting') && isRefusedText(r.error)) return {state, title: '다시 연결하는 중', next: r.error, primary: null, off: true};
  if (state === 'waiting') return {state, title: '방송을 기다리는 중', next: '방송을 켜면(PC·휴대폰 모두) 30초 안에 봇 계정이 들어와요. 이 PC와 먼치킨은 켜 두세요.', primary: null, off: true};
  if (state === 'live') return {state, title: '방송 중 · 봇이 일하고 있어요', next: r.title ? `들어가 있는 방송: ${r.title}` : '지금 방송에서 봇 계정 이름으로 답하고 있어요.', primary: null, off: true};
  if (state === 'reconnecting') return {state, title: '다시 연결하는 중', next: '스푼과의 연결이 잠깐 끊겨 다시 붙고 있어요. 봇은 방에 그대로 있어요.', primary: null, off: true};
  if (state === 'relink') return {state, title: '스푼에 다시 연결해 주세요', next: r.error || '"스푼 다시 연결"을 눌러 방송하는 DJ 계정으로 다시 허용해 주세요.', primary: again, off: true};
  if (state === 'scope') return {state, title: '빠진 권한이 있어요', next: r.error || '"스푼 다시 연결"을 눌러 모든 권한을 허용해 주세요.', primary: again, off: true};
  // 봇 계정이 이 방송에 들어가지 못함(스푼 0209 — 2026-11-07): 까닭별 푸는 법(manager-note.js blockedHow). "스푼 다시 연결"로는 풀리지 않는다(스푼 문서).
  if (state === 'blocked') return {state, title: '봇 계정이 이 방송에 들어가지 못해요', next: [blockedNote(r?.botName), ...blockedHow(r?.botName)].join(' '), primary: null, off: true};
  // 다른 PC의 먼치킨이 같은 스푼 계정으로 연결해 이 PC의 봇이 멈췄다(DUPLICATE_CONNECTION — 2026-10-20). 저절로 다시 붙지 않는다 → 두 번 눌러 이 PC로 가져온다.
  if (state === 'duplicate') return {state, title: '다른 PC에서 쓰고 있어요', next: DUPLICATE_TEXT, primary: {id: 'sl-take-over', label: TAKE_OVER_LABEL}, off: true};
  // 이용권이 없어 봇이 방송에 들어가지 않는다(2026-11-07): 신청은 머리 아래 빨간 띠의 [이용권 신청]으로
  if (state === 'pass') return {state, title: '이용권이 필요해요', next: r.error || ROOM.pass[1], primary: null, off: true};
  // 자동 잇기가 기다리게 함(휴대폰 봇이 맡음 등): 문제가 아니라 누가 맡는지 — 글은 엔진의 기다리는 글 그대로
  if (state === SYNC_ROOM_STATE) return {state, title: syncRoomTitle(r.error, {sentence: true}), next: typeof r.error === 'string' && r.error ? r.error : '잠시 뒤에 다시 확인해 주세요.', primary: null, off: true};
  return {state: 'error', title: r?.state === 'unavailable' ? ROOM.unavailable[0] : '확인이 필요해요', next: r?.error || (r?.state === 'unavailable' ? ROOM.unavailable[1] : '잠시 뒤에 다시 확인해 주세요.'), primary: null, off: true};
}
const ensureCss = () => { if (typeof document === 'undefined' || !document.head || document.querySelector?.('link[data-st-css]')) return; const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = '/bot/v/5b9e5a7f8311/settings.css'; link.dataset.stCss = '1'; document.head.append(link); };
// review:true(심사용, manager.js 가 build-info 로 정해 넘긴다): 예전 방식 봇이 없으므로 안내 글만 심사용에 맞게 바꾼다(열림·잠김 판단은 그대로). 기본은 지금 화면 그대로.
// bot:true(봇 프로그램): 예전 방식 봇·송출 화면이 없는 프로그램의 안내 글. 기록 주인 바꾸기·예전 스푼 웹 로그인 정보 지우기도 여기서 한다.
// links:true(기록 잇기가 열린 판 — 2026-10-08 밤부터 개인용·심사용·배포용 모두): 안내에 "기록 잇기로 이어 주면 예전 기록을 써요"를 넣는다. 잠긴 판·모를 때는 넣지 않는다.
// 화면은 한 번만 짓고, 상태를 다시 물어 온 뒤에는 바뀐 칸만 다시 그린다(펼쳐 둔 칸·적던 글·한 번 누른 단추가 그대로 있다). 창이 가려져 있으면 묻지 않는다.
export async function renderSpoonLink({root, escape, head, toast, isCurrent, review = false, bot = false, links = false}) {
  const call = (action) => window.studioWindow?.spoonLink ? window.studioWindow.spoonLink(action) : Promise.resolve({available: false});
  const room = async () => { try { const r = await fetch('/api/open-room'); return r.ok ? await r.json() : {state: 'unavailable'}; } catch { return {state: 'unavailable'}; } };
  const post = async (url, body) => { const r = await fetch(url, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}); const d = await r.json().catch(() => ({})); if (!r.ok) throw Error(d.error || '요청을 처리하지 못했어요.'); return d; };
  const noOld = review || bot, arming = createArming(), doc = typeof document === 'undefined' ? null : document;
  // 봇 프로그램의 봇은 하나뿐이라 "스푼 API 봇"이 아니라 "스푼 연결"·"봇"이라고 부른다. 통합판·심사용 빌드는 예전 방식의 봇과 구분하려고 그대로.
  const TITLE = bot ? '스푼 연결' : '스푼 API 봇', BOT_WORD = bot ? '봇' : '스푼 API 봇';
  let timer = null, s = null, r = null, built = false, waitingShown = false, keys = {}, testProfile, busy = false, stopped = false, polling = false, rerun = false;
  ensureCss();
  const hidden = () => Boolean(doc && doc.hidden === true);
  const stop = () => { stopped = true; clearTimeout(timer); doc?.removeEventListener?.('visibilitychange', wake); };
  const plan = () => { clearTimeout(timer); if (!stopped) timer = setTimeout(() => void poll(), s?.connecting ? 3000 : 6000); };
  function wake() { if (stopped) return; if (!isCurrent()) { stop(); return; } if (!hidden()) void poll(); }
  // 칸 하나를 다시 그린다. 내용(key)이 같으면 손대지 않는다.
  const region = (id, key, html, bind) => {
    const el = root.querySelector('#' + id); if (!el || keys[id] === key) return;
    const active = doc?.activeElement, focused = active && active.id && el.contains?.(active) ? active.id : '';
    keys[id] = key; el.innerHTML = html(); bind?.(el);
    if (focused) el.querySelector('#' + focused)?.focus?.({preventScroll: true});
  };
  const label = (id, normal, again) => arming.armed(id) ? again : normal;
  // 단추를 누른 뒤: 실행하고, 알림을 띄우고, 상태를 바로 다시 물어 와 모든 칸을 다시 그린다.
  const act = async (button, run) => { if (busy) return; busy = true; if (button) button.disabled = true; try { const text = await run(); if (text) toast(text); } catch (err) { toast(err.message); } busy = false; if (button) button.disabled = false; keys = {}; await poll({force: true}); };
  // 두 번 눌러 확인하는 단추(5초 안에 한 번 더). 한 번 누른 상태는 arming 에 있어서 그 사이에 칸을 다시 그려도 남는다.
  // 5초가 지나 두 번째를 누르지 않았으면 단추 글을 처음으로 돌린다(다음에 물어 올 때까지 기다리지 않는다).
  // normal: 다시 그리지 않는 칸에 있는 단추의 처음 글(다시 그리는 칸의 단추는 칸을 다시 그려 되돌린다).
  const settle = (button, id, normal) => setTimeout(() => {
    if (stopped || !isCurrent()) return;
    if (normal !== null && button.isConnected && !arming.armed(id)) button.textContent = normal;
    if (built && s?.available) { keys = {}; paint(); }
  }, 5200);
  const twice = (button, id, again, run, normal = null) => { if (!button) return; button.onclick = () => { if (!arming.press(id)) { button.textContent = again; settle(button, id, normal); return; } void act(button, run); }; };
  // 스푼 (다시) 연결(2026-10-25): 봇 연결 창(connect-help.js)이 있으면 "방송하는 계정으로" 주의를 크게 보인 뒤 인터넷 창을 연다. 없으면(시험·예전 창) 바로 연다.
  const connectAsked = async () => {
    if (window.junConnectHelp?.connect) { await window.junConnectHelp.connect(); return ''; }
    await call('connect'); return '열린 브라우저에서 방송하는 DJ 계정으로 로그인하고 "허용"을 눌러 주세요.';
  };

  function build() {
    built = true; waitingShown = false; keys = {};
    // 매니저 안내(2026-10-20 — manager-note.js 두 문장, 고정 매니저는 "자세히"에 한 줄): 스푼 v1.1.0 부터 방송 중에 매니저로 지정해도 다시 연결하지 않아도
    // 몇 초 안에 반영된다. 봇은 방송을 켜면 DJ 를 저절로 팔로우한다(dj.follow) → 방송이 끝난 뒤 고정 매니저로 둘 수 있다. 통합판은 송출 창의 청취자 목록에서도 지정할 수 있다.
    const how = `<li>${escape(managerNote(r?.botName))}${noOld ? '' : ' 방송 화면의 청취자 목록에서도 지정할 수 있어요.'}
        <details class="sl-more"><summary>자세히</summary><p class="muted">${escape(MANAGER_FIXED_NOTE)}</p></details></li>`;
    // 봇 프로그램: 제목은 "스푼 연결", "Spoon Developers API" 이야기는 아래 "알아 둘 것"에만 둔다(2026-10-19 결정)
    root.innerHTML = head(TITLE, '채팅·후원을 받고 봇 계정 이름으로 답해요.' + (bot ? '' : ' ' + ABOUT)) + `
      <div id="sl-alerts"></div>
      <section class="panel sl-card" id="sl-status" aria-live="polite"></section>
      <div id="sl-sync"></div>
      <details class="panel st-pfold sl-fold"${s.linked ? '' : ' open'}><summary>쓰는 방법</summary><ol>
        <li><b>스푼 연결</b>을 누르면 브라우저가 열려요. <b>방송하는 DJ 계정</b>으로 로그인하고 <b>허용</b>을 눌러요.</li>
        <li>허용이 끝나면 봇이 켜져요. 방송을 시작하면 <b>봇 계정</b>이 청취자로 들어와 그 이름으로 답해요. PC 방송과 휴대폰 방송 모두 돼요.</li>
        ${how}</ol>${typeof window !== 'undefined' && window.junConnectHelp?.open ? '<p><button type="button" id="sl-guide">그림으로 하는 방법 보기</button></p>' : ''}</details>
      <details class="panel st-pfold sl-fold" id="sl-names-box" hidden><summary>봇 계정 닉네임</summary>
        <p class="muted">봇 계정의 스푼 닉네임이에요. 이 이름의 계정은 청취자 목록에서 빼요(나가는 인사·출석·추첨에 끼지 않게). 스푼에서 봇 계정 닉네임을 바꿨으면 여기도 고쳐 주세요. 여러 개는 쉼표로 나눠요.</p>
        <div class="toolbar"><input id="sl-names" maxlength="520" autocomplete="off" aria-label="봇 계정 닉네임" placeholder="예: 먼치킨"><button type="button" id="sl-names-save" class="primary">저장</button><button type="button" id="sl-names-reset">기본값으로</button></div>
        <p id="sl-names-hint" class="muted" role="status"></p></details>
      <details class="panel st-pfold sl-fold" id="sl-conn"><summary>연결 정보 · 연결 끊기</summary><div id="sl-conn-stats" class="stats"></div><div id="sl-conn-tools" class="toolbar"></div></details>
      <details class="panel st-pfold sl-fold"><summary>알아 둘 것</summary><ul>
        ${bot ? `<li>${ABOUT}</li>
        ` : ''}<li>봇이 연결돼 있는 동안 채팅창에 <b>"봇 사용 중" 안내</b>가 봇 계정 이름으로 올라가요(들어올 때 한 번, 그 뒤 약 20분마다). 스푼 규칙이라 끌 수 없어요. 봇이 나갔다 들어온 것이 아니에요.</li>
        <li>${escape(LONG_LIVE_NOTE)}</li>
        <li>스푼 규칙으로 <b>약 1시간마다 연결을 새로 맺어요</b>. 1초쯤 걸리고 봇은 방에 그대로 있어요. "연결 정보"에서 횟수와 이유를 볼 수 있어요.</li>
        <li><b>봇 계정은 청취자 목록에서 빼요.</b> 그래서 나가는 인사·자동 출석·추첨에 끼지 않아요.</li>
        <li>스푼은 청취자를 <b>새 번호</b>로만 알려 줘요. 그래서 청취자가 <b>jl-1, jl-2</b> 같은 번호(jl 번호)로 보이고, 통장·애청지수·룰렛 기록이 <b>새로 쌓여요</b>.${links ? ' 청취자 › <b>기록 잇기</b>에서 한 번 이어 주면 예전 기록을 그대로 써요.' : ''}</li>
        <li>봇 답장은 DJ 계정이 아니라 <b>봇 계정 이름</b>으로 올라가요.</li>
        <li>팔로우·구독 감사는 알림이 없어 작동하지 않아요. 나간 사람은 청취자 목록으로 알아요(보통 2~3초 안, 스푼 호출 한도가 모자라면 더 늦어요).</li>
        ${bot ? '<li>"끄기"를 누르면 봇이 쉬어요. 이 프로그램에는 예전 방식의 봇이 없어요.</li>' : review ? '<li>"끄기"를 누르면 봇이 쉬어요. 심사용에는 예전 방식의 봇이 없어요.</li>' : `<li>"끄기"를 누르면 예전 방식의 봇으로 돌아가요.</li>
        <li>스푼의 승인이 끝나면 모든 사용자에게 열려요.</li>`}</ul></details>
      <details class="panel st-pfold sl-fold"><summary>약관을 지키는 방법</summary><ul>
        ${bot ? `<li>이 프로그램은 <b>스푼이 공개한 API만</b> 써요. 스푼 웹 로그인·PC 송출·방제·공지·배경·매니저 바꾸기는 이 프로그램에 없어요.</li>
        <li>스푼 닉네임·청취자 번호·채팅 내용은 <b>밖으로 보내지 않아요</b>. DJ 키우기를 켜 두면 청취자가 <b>!아이디</b>로 직접 만든 아이디와 몬스터(종류·단계·레벨), 보스전(참전한 몬스터와 결과)만 키우기 사이트에 올라가요.</li>
        <li>청취자마다 온 날짜·머문 시간은 남기지 않아요. 들어오고 나간 시각은 방송 중에만 세요.</li>
        <li data-pc-only>후원 음성은 Azure 음성(키를 넣은 경우)이나 Windows 음성으로 읽어요.</li>
        <li>받은 채팅 내용은 처리가 끝나면 지우고, 이벤트 기록은 <b>30일</b> 뒤에 지워요. (잔액·${attendOld() ? '출석' : '레벨'} 같은 기록은 남아요)</li>` : review ? `<li>채팅 순위 안내와 Azure 음성은 스푼에 확인을 요청한 기능이라 <b>심사용에서는 켜 두었어요</b>.</li>
        <li>팬페이지 순위와 기록 이어받기(서버 백업)는 스푼 답변에 따라 <b>모든 판에서 껐어요</b>.</li>
        <li>받은 채팅 내용은 처리가 끝나면 지우고, 이벤트 기록은 <b>30일</b> 뒤에 지워요. (잔액·${attendOld() ? '출석' : '레벨'} 같은 기록은 남아요)</li>
        <li>스푼 웹에서 순위를 읽어 오는 <b>{rank} 변수</b>, <b>부계정 방식의 휴대폰 방송 봇</b>, <b>매니저 지정·해제</b>는 심사용에 없어요.</li>` : `<li>청취자 이름·순위는 <b>팬페이지에 올리지 않아요</b>. (봇을 켜지 않아도 팬페이지 랭킹은 늘 비어요. 방송 중 표시는 그대로예요)</li>
        <li>채팅 내용은 <b>밖으로 보내지 않아요</b>. 후원 음성 읽기는 Azure 대신 Windows 음성으로 읽어요.</li>
        <li>받은 채팅 내용은 처리가 끝나면 지우고, 이벤트 기록은 <b>30일</b> 뒤에 지워요. (잔액·${attendOld() ? '출석' : '레벨'} 같은 기록은 남아요)</li>
        <li>스푼 웹에서 순위를 읽어 오는 <b>{rank} 변수</b>와 <b>부계정 방식의 휴대폰 방송 봇</b>은 쉬어요.</li>`}</ul></details>
      ${testProfile?.available ? `<details class="panel st-pfold sl-fold"><summary>부계정으로 시험 방송하기</summary>
        <p class="muted">부계정으로 시험 방송할 때는 시험용 기록으로 따로 켜 주세요. 시험용 먼치킨이 하나 더 켜지고, 사용 승인·스푼 연결을 거기서 따로 해요. 지금 기록(통장·킵·애청지수)에는 아무것도 쌓이지 않아요.</p>
        <div class="toolbar"><button id="sl-test">시험용 기록으로 따로 켜기</button></div></details>` : ''}
      ${bot && window.studioWindow?.legacyCleanup ? `<details class="panel st-pfold sl-fold" id="sl-more"><summary>예전 로그인 정보 지우기</summary>
        <p class="muted">예전 통합판(JUN LIVE)에서 쓰던 스푼 웹 로그인 정보가 이 PC에 남아 있을 수 있어요. 먼치킨은 그 정보를 쓰지 않아요. 지우면 되돌릴 수 없어요. MUMU Studio에는 영향이 없어요.</p>
        <div class="toolbar"><button id="sl-legacy">예전 스푼 웹 로그인 정보 지우기</button></div></details>` : ''}`;
    // 봇 프로그램: 부계정 시험 방송은 "시험용 기록"(따로 된 기록·스푼 연결)으로. 본체가 켤 수 있을 때만(설치본, 시험용 안이 아닐 때) 단추를 보인다.
    const guide = root.querySelector('#sl-guide'); if (guide) guide.onclick = () => void window.junConnectHelp.open({guide: true});
    const testButton = root.querySelector('#sl-test');
    if (testButton) testButton.onclick = async () => { testButton.disabled = true; try { const t = await window.studioWindow.testProfile('open'); if (t?.ok) toast('시험용 먼치킨을 켜고 있어요. 그 창에서 부계정으로 "스푼 연결"을 해 주세요.'); } catch (err) { toast(err.message); } testButton.disabled = false; };
    twice(root.querySelector('#sl-legacy'), 'legacy', '한 번 더 누르면 지워요', async () => { const out = await window.studioWindow.legacyCleanup(); return out?.ok === false ? '지우지 않았어요.' : '예전 스푼 웹 로그인 정보를 지웠어요.'; }, '예전 스푼 웹 로그인 정보 지우기');
    // 봇 계정 닉네임: 쉼표로 나눠 적고 저장하면 바로 쓰인다. 비우고 저장하면(또는 "기본값으로") 기본 이름을 쓴다.
    const names = root.querySelector('#sl-names'), saveNames = async (list) => { const next = await post('/api/open-room/bot-names', {names: list}); if (names) { names.value = (next.botNames || []).join(', '); delete names.dataset.typed; } return list.length ? '봇 계정 닉네임을 저장했어요.' : '봇 계정 닉네임을 기본값으로 돌렸어요.'; };
    if (names) {
      names.oninput = () => { names.dataset.typed = '1'; };
      names.onkeydown = (e) => { if (enterKey(e)) { e.preventDefault(); root.querySelector('#sl-names-save')?.click(); } };
      root.querySelector('#sl-names-save').onclick = (e) => { const out = parseBotNames(names.value); if (out.error) { toast(out.error); return; } void act(e.currentTarget, () => saveNames(out.names)); };
      root.querySelector('#sl-names-reset').onclick = (e) => void act(e.currentTarget, () => saveNames([]));
    }
  }

  function paint() {
    const card = linkCard(s, r, {bot, review});
    // "그래도 이 PC에서 쓰기"는 두 번 눌러 확인한다(다른 PC의 먼치킨을 멈추게 하는 일이라) — 한 번 누른 상태는 다시 그려도 남는다
    if (card.primary?.id === 'sl-take-over') card.primary = {...card.primary, label: label('take', TAKE_OVER_LABEL, TAKE_TWICE)};
    // 자동 잇기가 방송에 들어가지 않고 기다리게 하는 중이면 그 글은 아래 자동 잇기 한 줄이 보인다(같은 글을 두 번 적지 않는다)
    const sync = typeof window === 'undefined' ? null : window.junSync?.status?.() ?? null, syncHold = syncHoldsRoom(sync, r);
    const warn = [s.error, s.enabled && !syncHold && !card.next.includes(r.error || '\u0000') ? r.error : '', missingText(s.missing), s.follow?.state === 'blocked' ? FOLLOW_BLOCKED_TEXT : '', s.lastResult && !['ok', ''].includes(s.lastResult) && !s.connecting && !s.linked ? '연결을 끝내지 못했어요. "스푼 연결"을 다시 눌러 주세요.' : ''].filter(Boolean);
    const ids = idWarning(r), offLabel = label('off', '끄기', '한 번 더 누르면 봇이 꺼져요');
    // 기록 주인이 다를 때: 다른 계정으로 연결했으면 그 계정으로 쌓이지 않게 봇이 쉰다. 맞는 계정이면 DJ가 정한다(두 번 눌러 확인).
    // 엔진이 알려 주는 까닭(r.owner.state): confirm(처음 보는 DJ 계정 — 확인해 주세요) · mismatch(기록의 DJ와 다른 계정) · studio(송출 프로그램의 송출 계정이 다름 — 송출에서 바꿔야 한다).
    const own = r.owner || {}, ownState = own.state === 'confirm' || own.state === 'studio' ? own.state : 'mismatch';
    const sub = testProfile?.available ? ' 부계정으로 시험 방송하는 중이면 누르지 말고 아래 "부계정으로 시험 방송하기"를 써 주세요.' : '';
    const ownerPanel = !(s.enabled && ownerMismatch(r)) ? '' : ownState === 'studio' ? `<section class="panel bot-alert" role="alert"><h2>송출 계정이 이 기록의 DJ와 달라요</h2>
        <p>${escape(own.message || 'MUMU Studio에 로그인한 계정이 이 기록의 DJ와 달라요. MUMU Studio에서 기록 주인 계정으로 로그인해 주세요.')}</p>
        <p class="muted">다른 계정(부계정 등)으로 방송하는 동안은 그 청취자가 이 기록(통장·애청지수)에 섞이지 않게 봇이 쉬어요.</p></section>`
      : ownState === 'confirm' ? `<section class="panel sl-ask" role="alert"><h2>처음 한 번만 확인해 주세요</h2>
        <p>지금 방송하는 계정이 이 기록의 DJ가 맞나요? 맞으면 봇이 바로 다시 일해요.</p>
        <p class="muted">다른 계정의 청취자가 이 기록(통장·애청지수)에 섞이지 않게 처음에 한 번 물어봐요.${sub}</p>
        <div class="toolbar"><button id="sl-owner" class="primary">${label('owner', '이 계정이 맞아요', '한 번 더 누르면 이 계정으로 정해요')}</button></div></section>`
      : `<section class="panel bot-alert" role="alert"><h2>스푼에 연결한 계정이 이 기록의 DJ와 달라요</h2>
        <p>다른 계정(부계정 등)으로 "스푼 연결"을 했다면 그 계정의 청취자가 이 기록(통장·애청지수)에 섞이지 않게 봇이 쉬고 있어요. 원래 계정으로 다시 연결해 주세요.</p>
        <p class="muted">이 계정이 맞다면(계정을 바꿨거나 새로 시작한 경우) 아래 단추로 기록 주인을 바꿔요.${sub}</p>
        <div class="toolbar"><button id="sl-owner">${label('owner', '이 계정이 맞아요 (기록 주인 바꾸기)', '한 번 더 누르면 기록 주인을 바꿔요')}</button></div></section>`;
    // 봇 프로그램에서 만든 기록(기록 주인을 아직 정하지 않음)을 송출 계정(통합판: 송출 계정 로그인, 봇 프로그램: 송출 프로그램이 알려 준 계정)으로 옮긴다.
    const adopt = own.local === true && own.adoptable && Number.isSafeInteger(own.adoptable.id) ? own.adoptable : null;
    const adoptPanel = adopt ? `<section class="panel"><h2>기록 주인 정하기</h2>
        <p>이 기록은 아직 기록 주인(DJ 계정)을 정하지 않았어요. ${escape(adopt.nickname ? `송출 계정 ${adopt.nickname}${adopt.tag ? ` (@${adopt.tag})` : ''}` : '지금 송출 계정')}을 이 기록의 주인으로 정할까요?</p>
        <p class="muted">방송이 끝난 뒤에 할 수 있어요. 정한 뒤에는 바꿀 수 없어요.</p>
        <div class="toolbar"><button id="sl-adopt">${label('adopt', '기록 주인 정하기', '한 번 더 누르면 기록 주인을 정해요')}</button></div></section>` : '';
    // 예전 기록을 가져온 DJ: 첫 방송에서 봇이 멈춰 묻기 전에 미리 답해 둘 수 있다(엔진이 다음 DJ 채팅의 계정을 기억한다).
    const pre = bot && s.linked && !ownerMismatch(r) && own.guarded === true && own.state === 'ok' && own.keyKnown === false && own.local === false && own.trustNext === false;
    const prePanel = pre ? `<section class="panel sl-ask"><h2>이 PC의 기록이 지금 연결한 DJ 계정의 것이 맞나요?</h2>
        <p>맞으면 미리 눌러 두세요. 첫 방송에서 봇이 멈추지 않고 바로 일해요.</p>
        <p class="muted">누르지 않아도 돼요. 그러면 첫 방송에서 DJ가 채팅을 한 번 친 뒤에 물어봐요.${sub}</p>
        <div class="toolbar"><button id="sl-preconfirm" class="primary">${label('pre', '네, 맞아요', '한 번 더 누르면 이 계정으로 정해요')}</button></div></section>` : '';
    const idPanel = ids ? `<section class="panel bot-alert" role="alert"><h2>청취자 번호를 확인해 주세요</h2><p>${escape(ids.text)}</p>
        <p class="muted">스푼에 등록한 앱을 다시 만들면 이렇게 될 수 있어요. 앱은 다시 만들지 말아 주세요.</p>${ids.resume ? `<div class="toolbar"><button id="sl-ids">${label('ids', '새 번호로 계속하기', '한 번 더 누르면 새 번호로 계속해요')}</button></div>` : ''}</section>` : '';
    region('sl-alerts', idPanel + ownerPanel + adoptPanel + prePanel, () => idPanel + ownerPanel + adoptPanel + prePanel, (el) => {
      const confirm = async () => { await post('/api/open-room/owner', {confirm: true}); return ownState === 'confirm' || pre ? '확인했어요. 이 계정을 이 기록의 DJ로 기억해요.' : '이 계정을 기록 주인으로 정했어요. 봇이 다시 일해요.'; };
      twice(el.querySelector('#sl-owner'), 'owner', ownState === 'confirm' ? '한 번 더 누르면 이 계정으로 정해요' : '한 번 더 누르면 기록 주인을 바꿔요', confirm);
      twice(el.querySelector('#sl-preconfirm'), 'pre', '한 번 더 누르면 이 계정으로 정해요', confirm);
      twice(el.querySelector('#sl-adopt'), 'adopt', '한 번 더 누르면 기록 주인을 정해요', async () => { await post('/api/open-room/owner', {adopt: true}); return '기록 주인을 정했어요.'; });
      twice(el.querySelector('#sl-ids'), 'ids', '한 번 더 누르면 새 번호로 계속해요', async () => { await post('/api/open-room/ids', {action: 'resume'}); return '새 번호 만들기를 다시 켰어요.'; });
    });
    // 맨 위 카드: 상태 한 줄 + 다음에 할 일 + 단추 + 봇 계정 이름
    const botName = typeof r.botName === 'string' && r.botName ? r.botName : '';
    const cardHtml = `<div class="sl-line"><span class="sl-dot" aria-hidden="true"></span><h2 class="sl-title">${escape(card.title)}</h2><div class="sl-right">${card.primary ? `<button id="${card.primary.id}" class="primary"${card.primary.disabled ? ' disabled' : ''}>${escape(card.primary.label)}</button>` : ''}${card.off ? `<button id="sl-toggle">${offLabel}</button>` : ''}</div></div>
        ${card.next ? `<p class="sl-next">${escape(card.next)}</p>` : ''}
        ${warn.map((w) => `<p class="notice">${escape(w)}</p>`).join('')}
        ${botName ? `<p class="sl-bot">봇 계정: <b>${escape(botName)}</b>${s.enabled && r.state !== 'live' ? ' · 방송을 켜면 이 이름으로 들어와요' : ''}</p>` : ''}`;
    region('sl-status', cardHtml, () => cardHtml, (el) => {
      el.dataset.state = card.state;
      const toggle = el.querySelector('#sl-toggle'), connect = el.querySelector('#sl-connect');
      // 방송 중에 끄는 것은 두 번 눌러 확인한다(실수로 꺼지지 않게).
      if (toggle && s.enabled && r.state === 'live') twice(toggle, 'off', '한 번 더 누르면 봇이 꺼져요', async () => { await call('off'); return `${BOT_WORD}을 껐어요.`; });
      else if (toggle) toggle.onclick = () => void act(toggle, async () => { await call(s.enabled ? 'off' : 'on'); return s.enabled ? `${BOT_WORD}을 껐어요.` : `${BOT_WORD}을 켰어요.`; });
      if (connect) connect.onclick = () => void act(connect, connectAsked);
      twice(el.querySelector('#sl-take-over'), 'take', TAKE_TWICE, async () => { const d = await post('/api/open-room/take-over', {}); return d?.ok ? '이 PC에서 다시 연결하고 있어요. 다른 PC의 먼치킨은 멈춰요.' : '지금은 다시 연결할 수 없어요.'; });
    });
    // 카드 둘째 줄에 이미 보이는 글(방 상태 sync 이면 엔진의 기다리는 글)은 상태 한 줄에서 다시 적지 않는다(검토 M4)
    const syncHtml = syncLineHtml(syncLine(sync, {shown: card.next}), escape);
    region('sl-sync', syncHtml, () => syncHtml);
    // 연결 정보(접힌 칸): 숫자는 물어 올 때마다 바뀔 수 있어 따로 그리고, 단추 줄은 상태가 바뀔 때만 다시 그린다.
    const left = r.rate?.dailyRemaining, limit = r.rate?.dailyLimit;
    const linkText = s.connecting ? '브라우저에서 스푼 허용을 기다리는 중…' : s.linked ? '연결됨' : s.relink ? '연결이 끊겼어요' : s.configured === false ? '서버 준비 중' : '연결 안 됨';
    const stats = `<div class="stat"><span>스푼 연결</span><strong>${escape(linkText)}</strong></div>
        ${r.liveId && s.enabled ? `<div class="stat"><span>들어가 있는 방송</span><strong>${escape(r.title || r.liveId)}</strong></div>` : ''}
        ${s.enabled && r.lastReconnect ? `<div class="stat"><span>연결 다시 맺음</span><strong>${Number(r.reconnects) || 0}번 <small>· 마지막 ${escape(new Date(r.lastReconnect.at).toLocaleTimeString('ko-KR', {hour: '2-digit', minute: '2-digit'}))} · ${escape(r.lastReconnect.text || '')}</small></strong></div>` : ''}
        ${Number.isFinite(left) && Number.isFinite(limit) ? `<div class="stat"><span>오늘 남은 호출</span><strong>${Number(left).toLocaleString('ko-KR')} <small>/ ${Number(limit).toLocaleString('ko-KR')}</small></strong></div>` : ''}
        ${s.enabled ? paceStats(r).map(([k, v, small]) => `<div class="stat"><span>${escape(k)}</span><strong>${escape(v)}${small ? ` <small>${escape(small)}</small>` : ''}</strong></div>`).join('') : ''}
        ${s.checkedAt ? `<div class="stat"><span>연결 상태 확인</span><strong>${escape(new Date(s.checkedAt).toLocaleTimeString('ko-KR', {hour: '2-digit', minute: '2-digit'}))} <small>· 서버에는 가끔만 물어요</small></strong></div>` : ''}`;
    region('sl-conn-stats', stats, () => stats);
    const again = s.linked && card.primary?.id !== 'sl-connect', out = s.linked || s.relink;
    // 다시 확인(2026-10-09): 연결 상태는 이 PC 가 아는 것으로 보여 주고 서버에는 가끔만 묻는다 — 지금 바로 묻고 싶을 때(스푼 앱에서 연결을 끊었을 때 등)
    const tools = `<button id="sl-check"${s.connecting ? ' disabled' : ''}>다시 확인</button>${again ? `<button id="sl-reconnect"${s.connecting ? ' disabled' : ''}>스푼 다시 연결</button>` : ''}${out ? `<button id="sl-unlink">${label('unlink', '연결 끊기', '한 번 더 누르면 연결 끊기')}</button>` : ''}${again || out ? '' : '<span class="muted">스푼에 연결하면 여기에서 다시 연결하거나 끊을 수 있어요.</span>'}`;
    region('sl-conn-tools', tools, () => tools, (el) => {
      const re = el.querySelector('#sl-reconnect'), check = el.querySelector('#sl-check');
      if (check) check.onclick = () => void act(check, async () => { const v = await call('check'); return v?.error ? '연결 서버에 아직 닿지 않아요. 저절로 다시 해 볼게요.' : '스푼 연결 상태를 다시 확인했어요.'; });
      if (re) re.onclick = () => void act(re, connectAsked);
      twice(el.querySelector('#sl-unlink'), 'unlink', '한 번 더 누르면 연결 끊기', async () => { await call('unlink'); return '스푼 연결을 끊었어요.'; });
    });
    // 봇 계정 닉네임(엔진이 목록을 줄 때만 보인다). 적는 중인 글은 건드리지 않는다.
    const box = root.querySelector('#sl-names-box'), names = root.querySelector('#sl-names');
    if (box && names) {
      const list = Array.isArray(r.botNames) ? r.botNames : null;
      box.hidden = !list;
      if (list && keys.names !== list.join('\n') && names.dataset.typed !== '1' && doc?.activeElement !== names) { keys.names = list.join('\n'); names.value = list.join(', '); }
      const ignored = Array.isArray(r.botNamesIgnored) ? r.botNamesIgnored : [], base = Array.isArray(r.botNamesDefault) ? r.botNamesDefault : [];
      const hint = [ignored.length ? `“${ignored.join('”, “')}” 닉네임은 DJ 닉네임과 같아서 쓰지 않아요(DJ가 목록에서 빠지지 않게).` : '', base.length ? `기본값: ${base[0]}` : ''].filter(Boolean).join(' ');
      const note = root.querySelector('#sl-names-hint'); if (note && note.textContent !== hint) note.textContent = hint;
    }
  }

  async function poll({force = false} = {}) {
    clearTimeout(timer);
    if (stopped) return;
    if (!isCurrent()) { stop(); return; }
    if (hidden() && !force) return;
    if (polling) { rerun = rerun || force; return; }
    polling = true;
    let ns, nr;
    try { [ns, nr] = await Promise.all([call('status'), room()]); } catch (e) { polling = false; if (isCurrent() && !built) root.innerHTML = head(TITLE) + `<section class="panel error">${escape(e.message)}</section>`; plan(); return; }
    if (bot && testProfile === undefined) { try { testProfile = window.studioWindow?.testProfile ? await window.studioWindow.testProfile('status') : null; } catch { testProfile = null; } }
    polling = false;
    if (!isCurrent()) { stop(); return; }
    // 묻는 사이에 단추를 눌렀으면(상태가 바뀌었을 수 있다) 한 번 더 묻는다.
    if (rerun) { rerun = false; return poll({force: true}); }
    s = ns; r = nr || {};
    if (!s.available) {
      if (!waitingShown) root.innerHTML = head(TITLE) + waitingPanel();
      waitingShown = true; built = false; plan();
      return;
    }
    if (!built) build();
    paint();
    plan();
  }
  doc?.addEventListener?.('visibilitychange', wake);
  await poll({force: true});
  return stop;
}
