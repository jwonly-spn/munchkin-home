// 켤 때 뜨는 큰 창은 한 번에 하나(2026-11-17 UI 검토 B5 — 켤 때 업데이트 소식(7쪽) → 시즌 2 포스터 → 처음 오셨나요(사용 안내) → 매니저 큰 창이
//  차례로 4개까지 떠서 방송 직전에 켠 DJ가 창을 3~4번 닫아야 상황판을 봤고, 방송 중에 업데이트로 다시 켜져도 상황판 위에 그대로 떴다).
//  · 이번에 켠 동안 큰 창은 하나만. 가장 중요한 매니저 안내가 먼저(바로 잡는다), 나머지는 켠 뒤 잠깐(SETTLE_MS) 기다렸다가 중요한 차례(ORDER)로 하나만.
//    못 뜬 창은 다음에 켤 때로(소식은 본 판을 적지 않아 남고, 포스터·사용 안내도 그대로 남는다).
//  · 방송 중(또는 방송이 30분 안에 있었으면 — 방송하다 업데이트·다시 켜기로 켜진 때)은 업데이트 소식·포스터를 띄우지 않고 방송이 끝난 뒤로 미룬다(holdForLive).
//    방송인지는 엔진 /api/open-room 의 state 로 본다. 마지막으로 방송을 본 시각은 이 PC(localStorage LAST_LIVE_KEY)에 적는다.
//  화면을 만지지 않는다(문서 없이 돈다 — 시험이 시계를 바꿔 부른다).
export const SETTLE_MS = 3000;
export const LIVE_GRACE_MS = 30 * 60000;
export const LAST_LIVE_KEY = 'jun.lastLiveAt';
// 앞이 더 중요하다
// 'beta'(2026-11-25 추억앨범 베타테스터 모집 큰 창 — beta-poster.js): 업데이트 소식 다음, 시즌 2 포스터 앞
// 'amb'(2026-11-28 먼치킨 엠베서더 축하 창 — ambassador-poster.js, 엠베서더로 뽑힌 뒤 한 번): 매니저 큰 창 다음, 업데이트 소식 앞
// 'map'(2026-12-03 영토 지도 참가 안내 창 — s2-join-poster.js, 키우기는 켰는데 지도에 참가 안 한 방에 하루 한 번): 업데이트 소식 다음, 베타 모집 앞
//  (베타 모집 창도 하루 한 번이라 뒤에 두면 신청 안 한 방에서는 늘 베타가 차례를 잡는다 — 지도는 한 번 누르면 끝나서 앞에 둔다)
// 'server'(2026-12-03 업데이트 없이 띄우는 안내 창 — server-popup.js, 운영자가 서버에 넣은 것): 엠베서더 축하 다음, 업데이트 소식 앞
//  (2026-12-13 지원 님 "봇 처음 켰을 때 이벤트 팝업 안 뜨더라" → "그냥 이벤트 창 먼저 뜨고 닫으면 업데이트 창이 뜨게 하면 안돼?":
//   업데이트한 뒤 처음 켜면 소식 창이 하나뿐인 자리를 잡아 이벤트 창이 늘 밀렸다. 이제 이벤트 창이 먼저, 닫히면 소식이 바로 이어서 — manager.js startupNews afterServerPopup)
export const ORDER = Object.freeze(['manager', 'amb', 'server', 'news', 'map', 'beta', 'poster', 'help']);
const LIVE_STATES = new Set(['live', 'reconnecting']);

// 방송 중인가(엔진 /api/open-room 답) — 끊겨 다시 잇는 중·잃은 방송을 붙잡고 있는 중도 방송으로 본다
export const roomLive = (room) => LIVE_STATES.has(room?.state) || Boolean(room?.lostLive);
// 업데이트 소식·포스터를 지금 미룰까: 방송 중, 또는 마지막으로 방송을 본 지 30분이 안 됐으면
export function holdForLive({room = null, lastLiveAt = 0, now = Date.now()} = {}) {
  if (roomLive(room)) return true;
  const at = Number(lastLiveAt) || 0;
  return at > 0 && now - at >= 0 && now - at < LIVE_GRACE_MS;
}
export function readLastLive(storage = globalThis.localStorage) { try { return Number(storage?.getItem(LAST_LIVE_KEY)) || 0; } catch { return 0; } }
// 방송 중이면 그 시각을 적는다. 봇 화면은 5초마다 부르지만 적힌 값이 1분(LIVE_NOTE_MS) 넘게 오래됐을 때만 새로 적는다(2026-12-06 다음 판 고침 2 —
//  jun.lastLiveAt 은 화면 설정 맞추기(ui-preferences.js)가 엔진에 올리는 값이라 5초마다 바뀌면 ui-preferences.json 을 5초마다 다시 썼다. 미루기는 30분 여유라 1분이면 충분)
//  적힌 값이 없거나 망가졌거나 앞날(시계를 되돌림)이면 바로 적는다. 방송 중이면 적었든 안 적었든 참.
export const LIVE_NOTE_MS = 60000;
export function noteLive(room, {now = Date.now(), storage = globalThis.localStorage} = {}) {
  if (!roomLive(room)) return false;
  const at = readLastLive(storage);
  if (at > 0 && now - at >= 0 && now - at < LIVE_NOTE_MS) return true;
  try { storage?.setItem(LAST_LIVE_KEY, String(now)); } catch {}
  return true;
}

// 문지기 하나. take(kind): 지금 바로 잡기(매니저 안내처럼 급한 창) · turn(kind): 켠 뒤 SETTLE_MS + 차례만큼 기다렸다가 잡기 · free(): 아직 아무도 안 잡았나.
//  잡은 창이 닫혀도 이번에 켠 동안은 다시 열리지 않는다(한 번에 하나 — 나머지는 다음에 켤 때).
//  release(kind): 잡았지만 띄우지 못했을 때(조건이 바뀜) 돌려놓는다.
//  hold(kind) → done()(2026-11-25 베타 모집 큰 창): 띄울지 서버에 물어봐야 아는 창이 "아직 정하는 중"이라고 알린다. 그 창보다 뒤 차례(ORDER)의 turn 은
//   done() 이 불릴 때까지(최대 HOLD_MAX_MS) 기다렸다가 잡는다 — 서버 답이 늦어도 차례가 시간 경주가 되지 않게(예전: 답이 3.4초보다 늦으면 시즌 2 포스터가 먼저 잡았다).
//   done() 은 그 창이 자기 turn 을 마쳤을 때(잡았든 못 잡았든)나 띄우지 않기로 정했을 때 부른다. 여러 번 불러도 된다.
export const HOLD_MAX_MS = 25000;
export function createStartupGate({now = () => Date.now(), wait = (ms) => new Promise((r) => setTimeout(r, ms))} = {}) {
  const born = now();
  let used = null;
  const holds = new Map();
  const gate = {
    take(kind) { if (used) return used === kind; used = kind; return true; },
    hold(kind) {
      let done = () => {};
      const p = new Promise((r) => { done = r; });
      holds.set(kind, p);
      return () => { if (holds.get(kind) === p) holds.delete(kind); done(); };
    },
    async turn(kind) {
      const rank = Math.max(0, ORDER.indexOf(kind));
      const ahead = [...holds].filter(([k]) => ORDER.indexOf(k) < rank).map(([, p]) => p);
      if (ahead.length) await Promise.race([Promise.all(ahead), wait(HOLD_MAX_MS)]);
      const left = born + SETTLE_MS + rank * 150 - now();
      if (left > 0) await wait(left);
      return gate.take(kind);
    },
    release(kind) { if (used === kind) used = null; },
    // 켤 때 뜨는 창들의 차례가 다 지날 때까지 기다린다(그 뒤에 띄울 것 — PC 모드 진단 안내 — 이 그 창들과 겹치지 않게).
    async settled() { const left = born + SETTLE_MS + ORDER.length * 150 - now(); if (left > 0) await wait(left); },
    free: () => used === null,
    get used() { return used; }
  };
  return gate;
}
// 이 창(방송 관리 창 한 개)에서 같이 쓰는 문지기 — manager.js(업데이트 소식·베타 모집·포스터·사용 안내)와 bot-shell.js(매니저 큰 창)
export const startupGate = createStartupGate();

// 큰 창(업데이트 소식·첫 설정·포스터·안내 창)이 지금 떠 있나(2026-12-12 사용성 점검 10 — "소식 창 + 하루 첫 인사 + 한 번만 말풍선이 한꺼번에 떠요").
//  큰 창은 <dialog open> · role=dialog + aria-modal · 업데이트 소식 바탕(.wn-back) 셋 중 하나로 뜬다.
//  2026-12-21(지원 님 "팝업 띄웠다메 … 왜 내 무무스튜디오 켰는데 안뜨냐"): 숨겨 둔 창은 세지 않는다 — 무무 핫픽스 창(.hfxSheet)이
//  hidden 으로 늘 깔려 있어서 서버 안내창·운영자 메시지가 0.1.8부터 한 번도 뜨지 못했다. 'later' 때 접힌 모양(.gone)도 떠 있는 창이 아니다.
export const BIG_WINDOW_SEL = 'dialog[open],[role="dialog"][aria-modal="true"]:not([hidden]):not(.gone),.wn-back';
export function bigWindowOpen(doc = globalThis.document) { try { return Boolean(doc?.querySelector?.(BIG_WINDOW_SEL)); } catch { return false; } }
// 작은 것(하루 첫 인사·한 번만 말풍선)을 띄우기 전에 부른다: 켤 때 큰 창들의 차례가 다 지나고(settled + 그려질 틈 CALM_GAP_MS), 떠 있는 큰 창이 모두 닫힐 때까지 기다린다.
//  → true = 지금 조용해요(띄워도 돼요) · false = maxMs 동안 큰 창이 안 닫혔어요(이번엔 띄우지 않기).
export const CALM_GAP_MS = 1200;
export async function whenCalm({doc = globalThis.document, gate = startupGate, wait = (ms) => new Promise((r) => setTimeout(r, ms)), stepMs = 1000, maxMs = 10 * 60000} = {}) {
  await gate.settled();
  await wait(CALM_GAP_MS);
  let waited = 0;
  while (bigWindowOpen(doc) && waited < maxMs) { await wait(stepMs); waited += stepMs; }
  return !bigWindowOpen(doc);
}
