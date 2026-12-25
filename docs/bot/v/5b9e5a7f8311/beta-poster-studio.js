// 추억앨범 베타테스터 모집 큰 창 — 송출 창(index.html, 2026-11-25). 모양·고르기는 beta-poster.js(봇과 같은 창).
//  켜고 3초 뒤 본체에 모집 상태를 묻는다(account 'beta' — 이용권 적용 판만 답한다, 아니면 ok:false 라 아무것도 안 함).
//  띄울 때면 방송 중이 아니고(notice-popup.js isLive — 본체 방송 기준과 같음) 다른 창(dialog[open])이 없을 때까지 30초마다 기다렸다가 띄운다.
//  방송 뒤 30분 미룸(마지막 고침 B Minor 1 — 봇 manager.js untilOffAir 와 같은 규칙): 이번에 켠 동안 방송을 봤으면 끝나는 대로,
//   켰을 때 방송이 없었으면 마지막으로 방송을 본 때(이 창 localStorage LAST_LIVE_KEY — startup-gate.js 와 같은 이름, 봇 창과는 주소가 달라 따로)부터 30분 뒤.
//   그 시각은 송출 창이 켜져 있는 동안 늘 적는다(app.js 가 1초마다 알리는 jun-input-status 를 보고 1분에 한 번까지 — watchLive).
//  오래 기다렸으면 띄우기 전에 한 번 더 묻는다(그사이 10명이 다 뽑혔을 수 있다). 띄우면 그날은 끝(이 창의 localStorage — 봇과 따로 센다).
//  [이 PC에서 신청]·[주소 정하기](답 apply — 2026-11-26 안 A) → 먼치킨.com/album 베타 화면(account 'web' {go:'beta'}) · [내 앨범 열기] → 내 앨범(account 'open'). 브라우저를 열지 못하면 송출 알림(showToast).
//  본체가 없거나(브라우저 미리 보기) 채팅만 띄운 창(?chatOnly)이면 아무것도 하지 않는다.
import {betaChoice, markSeen, showBetaPoster} from './beta-poster.js';
import {isLive} from './notice-popup.js';
import {holdForLive, readLastLive, LAST_LIVE_KEY} from './startup-gate.js';
import {showToast} from './studio-program.js';

export const START_MS = 3000;
export const LIVE_WAIT_MS = 30000;
export const LIVE_NOTE_MS = 60000;
export const OPEN_FAILED = '브라우저를 열지 못했어요. 기본 브라우저를 확인해 주세요.';

// 송출 상태(/api/status — app.js 의 jun-input-status)가 방송 중인가: notice-popup.js isLive 와 같은 기준
export const stateLive = (s) => Boolean(s?.independent?.live?.busy || s?.startInProgress || s?.broadcast?.liveId || ['starting', 'streaming', 'stopping', 'failed'].includes(s?.broadcast?.state));
const noteLive = (storage, t) => { try { storage?.setItem(LAST_LIVE_KEY, String(t)); } catch {} };
// 방송을 본 시각을 적는다(1분에 한 번까지) → 그만 듣기
export function watchLive({win = globalThis.window, storage = globalThis.localStorage, now = () => Date.now(), every = LIVE_NOTE_MS} = {}) {
  let last = -Infinity;
  const on = (e) => { if (!stateLive(e?.detail)) return; const t = now(); if (t - last < every) return; last = t; noteLive(storage, t); };
  win?.addEventListener?.('jun-input-status', on);
  return () => win?.removeEventListener?.('jun-input-status', on);
}

// → 띄운 창의 답('apply'|'album'|'close') · 안 띄웠으면 null
export async function runBetaStudio({win = globalThis.window, doc = globalThis.document, storage = globalThis.localStorage, now = () => Date.now(),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)), live = () => isLive(win?.fetch?.bind(win)), show = showBetaPoster, toast = showToast} = {}) {
  const account = win?.studioWindow?.account;
  if (typeof account !== 'function' || !doc) return null;
  const ask = async () => { try { return await account('beta'); } catch { return null; } };
  await wait(START_MS);
  let status = await ask();
  if (!betaChoice(status, {now: now(), storage})) return null;
  let waited = false, sawLive = false;
  for (;;) {
    if (await live()) { sawLive = true; noteLive(storage, now()); }
    else if (!doc.querySelector('dialog[open]') && (sawLive || !holdForLive({lastLiveAt: readLastLive(storage), now: now()}))) break;
    waited = true; await wait(LIVE_WAIT_MS);
  }
  if (waited) status = await ask();
  const kind = betaChoice(status, {now: now(), storage});
  if (!kind) return null;
  markSeen(kind, {now: now(), storage});
  const answer = await show({kind, status, doc});
  const host = status?.mine?.album?.host;
  let r = null;
  try {
    if (answer === 'apply') r = await account('web', {go: 'beta'});
    else if (answer === 'album' && typeof host === 'string' && host) r = await account('open', {url: 'https://' + host + '/'});
  } catch { r = {ok: false}; }
  if (r && r.ok === false) { try { toast(r.error || OPEN_FAILED); } catch {} }
  return answer;
}
if (globalThis.window?.studioWindow?.account && !new URLSearchParams(globalThis.location?.search || '').has('chatOnly')) { watchLive(); void runBetaStudio().catch(() => {}); }
