// 서버 안내 창 — 먼치킨 LIVE 본 창(index.html, 2026-12-13 지원 님 "이벤트 안내창 LIVE랑 휴대폰에도 띄워줘").
//  모양·고르기 규칙은 server-popup.js 그대로(봇 본 창·먼치킨 모바일과 같은 창 · 같은 서버 표 jl_popups · 같은 서버 본 기록).
//  · 켜고 3초 뒤 본체에 묻는다(studioWindow.popups('list' {key?}) — main.cjs popupsCall, 봇과 같은 popup-board).
//    회원 열쇠(popupKey — 회원 번호 해시 32자)가 있으면 서버 본 기록도 같이: 봇·LIVE·휴대폰에서 once 는 한 번만 · daily 는 하루 한 번만.
//  · 대상: all · no-pass(이용권 상태 account('pass') — 봇과 같은 hasPass). 키우기 상태가 필요한 대상(kiugi-on · map-not-joined)은 LIVE 가 모르니 건너뛴다.
//  · 단추: close · pay(먼치킨.com 이용권 신청 — account('web' {go:'apply'})) · discord(본체가 정한 디스코드 한 주소) · kiugi-site(키우기.com).
//    봇 화면이 있어야 하는 동작(map-join · page:<화면>)은 LIVE 에서 할 수 없으니 그 안내는 건너뛴다(봇 본 창·LIVE 안 먼치킨 화면에서 뜬다).
//  · 방송 중이면(또는 방송이 30분 안에 있었으면) 끝난 뒤로 미룬다 — 베타 모집 창(beta-poster-studio.js)과 같은 규칙. 다른 창(dialog[open]·큰 창)이 떠 있어도 기다린다.
//    오래 기다렸으면(1분 넘게) 띄우기 전에 한 번 더 묻는다(그사이 끝났거나 이용권을 샀을 수 있다).
//  · 두 번 뜨지 않게: LIVE 안 먼치킨 화면(?embed=1)과 LIVE 와 이어진 먼치킨 창은 LIVE 가 띄울 수 있는 안내(liveCan)를 띄우지 않는다(manager.js startupServerPopup — 이 창이 맡는다).
//    LIVE 가 못 하는 안내(키우기 대상·map-join·page:)는 그쪽이 그대로 띄운다(검토 1 — 아무 데도 안 뜨는 일 없게).
//  · 본체가 없거나(브라우저 미리 보기) 채팅만 띄운 창(?chatOnly)이면 아무것도 하지 않는다. 보내는 것은 GET 하나와 본 기록(해시 열쇠·안내 번호)뿐.
import {cleanPopups, popupChoice, remoteSeen, needsPass, popupKey, markPopupSeen, showServerPopup, liveCan, LIVE_ACTIONS, LIVE_TARGETS} from './server-popup.js';
import {isLive} from './notice-popup.js';
import {holdForLive, readLastLive} from './startup-gate.js';
import {showToast} from './studio-program.js';

export const START_MS = 3000;
export const LIVE_WAIT_MS = 30000;
export const REASK_MS = 60000;
// LIVE 가 할 수 있는 단추 동작
export const STUDIO_ACTIONS = LIVE_ACTIONS;
// LIVE 가 판정할 수 있는 대상
export const STUDIO_TARGETS = LIVE_TARGETS;
export const studioCan = liveCan;
// 다른 큰 창이 떠 있나(LIVE 창의 대화상자 · 다른 큰 창)
const BUSY_SEL = 'dialog[open], .svp-mark, .wn-back, .bp-back, [role="dialog"][aria-modal="true"]';
export const OPEN_FAILED = '이용권 화면을 열지 못했어요. 잠시 뒤 다시 눌러 주세요.';

// → 띄운 안내 창 번호 · 안 띄웠으면 null
export async function runServerPopupStudio({win = globalThis.window, doc = globalThis.document, storage = globalThis.localStorage, now = () => Date.now(),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)), live = () => isLive(win?.fetch?.bind(win)), show = showServerPopup, toast = showToast} = {}) {
  const sw = win?.studioWindow, list = sw?.popups, account = sw?.account;
  if (typeof list !== 'function' || !doc) return null;
  await wait(START_MS);
  let key = null;
  if (typeof account === 'function') { try { const st = await account('status'); key = await popupKey(st?.member?.id); } catch {} }
  const ask = async () => {
    let rows = [];
    try { rows = await (key ? list('list', {key}) : list('list')); } catch {}
    const popups = cleanPopups(rows, now()).filter(studioCan);
    if (!popups.length) return null;
    // 이미 이용권을 산 사람에게는 안 띄우는 안내(no-pass): 이번에 켠 뒤 새로 물은 답이 아니면 한 번 새로 묻는다(봇 manager.js 와 같음)
    let pass = null;
    if (needsPass(popups) && typeof account === 'function') {
      try { pass = await account('pass'); if (pass && pass.applies !== false && pass.fresh === false) pass = await account('pass', {refresh: true}); } catch {}
    }
    return popupChoice(popups, {pass, now: now(), storage, remote: remoteSeen(popups)});
  };
  let pick = await ask();
  if (!pick) return null;
  const started = now();
  let sawLive = false;
  for (;;) {
    if (await live()) { sawLive = true; }
    else if (!doc.querySelector(BUSY_SEL) && (sawLive || !holdForLive({lastLiveAt: readLastLive(storage), now: now()}))) break;
    await wait(LIVE_WAIT_MS);
  }
  if (now() - started > REASK_MS) { pick = await ask(); if (!pick) return null; }
  if (doc.querySelector(BUSY_SEL)) return null;
  markPopupSeen(pick.id, {now: now(), storage});
  if (key) { try { void Promise.resolve(list('seen', {key, id: pick.id})).catch(() => {}); } catch {} }
  const act = async (action) => {
    if (action === 'pay') {
      if (typeof account !== 'function') throw Error(OPEN_FAILED);
      const r = await account('web', {go: 'apply'});
      if (r && r.ok === false) throw Error(String(r.error || OPEN_FAILED));
      return;
    }
    if (action === 'discord') { if (typeof sw?.openDiscord !== 'function') throw Error('여기서는 디스코드를 열 수 없어요.'); await sw.openDiscord(); return; }
    if (action === 'kiugi-site') { if (typeof sw?.openKiugi !== 'function') throw Error('여기서는 키우기.com 을 열 수 없어요.'); await sw.openKiugi(); }
  };
  try { await show(pick, {doc, act}); } catch { try { toast?.('안내 창을 띄우지 못했어요.'); } catch {} }
  return pick.id;
}
// 본 창(LIVE)이 켜졌을 때 한 번(채팅만 띄운 창·브라우저 미리 보기는 빼고)
export const autoStart = (win = globalThis.window, loc = globalThis.location) => Boolean(win?.studioWindow?.popups) && !new URLSearchParams(loc?.search || '').has('chatOnly');
// 방송을 본 시각은 같은 창의 베타 모집 창(beta-poster-studio.js watchLive)이 적는다(같은 이름 LAST_LIVE_KEY — 여기서 또 적지 않는다).
if (autoStart()) void runServerPopupStudio().catch(() => {});
