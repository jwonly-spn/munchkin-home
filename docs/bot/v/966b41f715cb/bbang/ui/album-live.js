// 무무스튜디오 추억앨범 편지 감시(2026-12-19 지원 님 "예, 고쳐"): 무무로 방송할 때도 청취자가 추억앨범 편지를 보낼 수 있게 하고,
//  새 편지가 오면 오른쪽 아래 고양이(mumu/letter — ../../broadcast-notice.js)로 알린다.
//  흐름은 예전 송출 화면 ../../album-letters-ui.js 그대로: 로그인(account 'status') → 이용권(account 'billing')의 쓰는 중인 앨범 →
//  방송 중에만 시작 즉시 + 5분마다 letters 'live' {album}(실패하면 30초 뒤) · 30초마다 'box' {album} → n·last 가 바뀌면 'list' {album}.
//  서버는 편지를 DJ 가 방송 중일 때만 받고 방송이 끝나면 지운다 — 'live' 를 알리지 않으면 무무만 켠 DJ 는 편지를 못 받는다.
//  처음 읽은 편지 번호는 기준으로만 두고, 그 뒤 새로 생긴 번호(state 'new')만 센다. 알림에는 수만 넘긴다(본문·사진·보낸 이름 없음).
//  로그인 안 됨·앨범 없음·네트워크 실패는 조용히 넘기고 다음 주기에 다시 한다(로그인·앨범 다시 찾기는 5분마다). 실패가 이어지면 console.warn 한 줄.
//  창이 여러 개여도 한 창만 돈다(navigator.locks — 같은 주소의 창끼리 한 열쇠).
export const LETTER_BOX_MS = 30000, LETTER_LIVE_MS = 300000, LETTER_LIVE_RETRY_MS = 30000, LETTER_FIND_MS = 300000;
export const LETTER_WARN_AFTER = 10;   // 30초 주기로 10번(약 5분) 이어서 실패하면 한 줄 남긴다
export const LETTER_LOCK = 'jun-album-letters-live';
const ALBUM_RE = /^[a-z][a-z0-9-]{1,30}$/;

// 이용권 정보(account 'billing') → 쓰는 중인 앨범 id(없으면 '') — album-letters-ui.js read() 와 같은 고르기
export function activeAlbum(bill) {
  const a = (Array.isArray(bill?.albums) ? bill.albums : []).find((x) => x?.state === 'active' && ALBUM_RE.test(x?.id || ''));
  return a ? a.id : '';
}
// 'box' 답이 바뀌었나(처음이면 바뀐 것) — album-letters-ui.js poll() 과 같은 판단
export const boxChanged = (before, b) => !before || b.last !== before.last || b.n !== before.n;

// 새 편지만 센다: 맨 처음 성공한 목록의 번호는 기준으로만 둔다. 같은 번호는 다시 세지 않는다(다시 읽기·재접속).
export function createLetterGate({keep = 500} = {}) {
  const seen = new Set();
  let started = false;
  return {
    take(letters) {
      const list = Array.isArray(letters) ? letters : [];
      const skip = !started;
      started = true;
      let count = 0;
      for (const l of list) {
        const id = l?.id == null ? '' : String(l.id);
        if (!id || seen.has(id)) continue;
        seen.add(id); if (seen.size > keep) seen.delete(seen.values().next().value);
        if (!skip && l.state === 'new') count++;
      }
      return count;
    },
    get started() { return started; }
  };
}

const bridge = () => (typeof window !== 'undefined' ? window.studioWindow : null) || null;
const defaultApi = () => ({
  letters: (action, payload) => bridge()?.letters?.(action, payload) ?? Promise.resolve({ok: false, unavailable: true}),
  account: (action, payload) => bridge()?.account?.(action, payload) ?? Promise.resolve({loggedIn: false, unavailable: true})
});
// 한 창만: 열쇠를 못 받으면(다른 창이 도는 중) null. locks 가 없으면 그냥 돈다.
const defaultLock = (name) => new Promise((resolve) => {
  const locks = globalThis.navigator?.locks;
  if (!locks?.request) { resolve(() => {}); return; }
  locks.request(name, {ifAvailable: true}, (held) => {
    if (!held) { resolve(null); return; }
    return new Promise((free) => resolve(free));
  }).catch(() => resolve(null));
});

// notify(count) — 새 편지 수. 반환 {live(on), stop()} — 셸이 방송 상태가 바뀔 때마다 live 를 부른다(같은 값은 무시).
export function createAlbumLive({notify = () => {}, api = defaultApi(), now = Date.now, setTimer = (f, ms) => setTimeout(f, ms),
  clearTimer = (t) => clearTimeout(t), lock = defaultLock, warn = (m) => console.warn(m)} = {}) {
  const S = {live: false, album: '', box: null, timer: 0, liveNext: 0, findNext: 0, pinging: false, running: false, fails: 0, warned: false,
    release: null, locking: false, stopped: false};
  let gate = createLetterGate();

  const forget = () => { S.album = ''; S.box = null; };
  function failed() {
    S.fails++;
    if (S.fails >= LETTER_WARN_AFTER && !S.warned) { S.warned = true; warn('추억앨범 편지를 한동안 확인하지 못했어요(다음 주기에 계속 다시 해요).'); }
  }
  const okay = () => { S.fails = 0; S.warned = false; };

  // 로그인 → 이용권 → 앨범(5분마다 한 번까지)
  async function find() {
    if (now() < S.findNext) return;
    S.findNext = now() + LETTER_FIND_MS;
    const st = await api.account('status').catch(() => null);
    if (st?.unavailable || !st?.loggedIn) return;
    const bill = await api.account('billing').catch(() => null);
    if (!bill || bill.loggedOut) return;
    if (!bill.ok && !Array.isArray(bill.albums)) { failed(); return; }
    const album = activeAlbum(bill);
    if (!album) return;
    if (album !== S.album) { gate = createLetterGate(); S.box = null; S.liveNext = 0; }
    S.album = album;
  }
  // "방송 중" 알리기: 시작 즉시 · 5분마다 · 실패하면 30초 뒤(album-letters-ui.js pingLive 와 같은 인자·주기)
  function pingLive() {
    if (!S.live || !S.album || S.pinging || now() < S.liveNext) return;
    S.pinging = true; S.liveNext = now() + LETTER_LIVE_MS;
    const album = S.album;
    const retry = () => { S.liveNext = now() + LETTER_LIVE_RETRY_MS; };
    Promise.resolve().then(() => api.letters('live', {album}))
      .then((r) => { if (r?.loggedOut) { if (S.album === album) forget(); S.findNext = 0; } else if (!r?.ok) retry(); }, retry)
      .finally(() => { S.pinging = false; });
  }
  async function check() {
    const album = S.album;
    const b = await api.letters('box', {album}).catch(() => null);
    if (!S.live || album !== S.album) return;
    if (b?.loggedOut) { forget(); S.findNext = 0; return; }
    if (!b?.ok) { failed(); return; }
    okay();
    if (!boxChanged(S.box, b)) return;
    const r = await api.letters('list', {album}).catch(() => null);
    if (!S.live || album !== S.album) return;
    if (r?.loggedOut) { forget(); S.findNext = 0; return; }
    if (!r?.ok) { failed(); return; }   // box 는 남기지 않아 다음 주기에 다시 읽는다
    S.box = b;
    const count = gate.take(r.letters);
    if (count > 0) { try { notify(count); } catch {} }
  }
  async function cycle() {
    if (!S.live || S.running || !S.release) return;
    S.running = true;
    try {
      if (!S.album) await find();
      if (S.live && S.album) { pingLive(); await check(); }
    } catch { failed(); } finally { S.running = false; }
    schedule();
  }
  function schedule() {
    clearTimer(S.timer); S.timer = 0;
    if (!S.live || S.stopped || !S.release) return;
    S.timer = setTimer(() => { void cycle(); }, LETTER_BOX_MS);
  }
  async function start() {
    if (S.release || S.locking) return;
    S.locking = true;
    let free = null;
    try { free = await lock(LETTER_LOCK); } catch { free = null; } finally { S.locking = false; }
    if (!free) {   // 다른 창이 도는 중 — 30초 뒤 다시 묻는다(그 창이 닫히면 이 창이 맡는다)
      if (S.live && !S.stopped) S.timer = setTimer(() => { S.timer = 0; void start(); }, LETTER_BOX_MS);
      return;
    }
    if (!S.live || S.stopped) { free(); return; }
    S.release = free;
    void cycle();
  }
  function end() {
    clearTimer(S.timer); S.timer = 0;
    S.liveNext = 0; S.findNext = 0; S.box = null;
    const free = S.release; S.release = null;
    try { free?.(); } catch {}
  }
  return {
    live(on) {
      const next = Boolean(on);
      if (S.stopped || next === S.live) return;
      S.live = next;
      if (next) void start(); else end();
    },
    stop() { S.stopped = true; S.live = false; end(); },
    get state() { return {live: S.live, album: S.album, running: Boolean(S.release), fails: S.fails}; }
  };
}
