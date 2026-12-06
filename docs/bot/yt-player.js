// 신청곡 유튜브 숨은 플레이어 페이지(본체 desktop/yt-player.cjs 가 숨은 창으로 연다).
// 1초마다 엔진에 지금 무엇을 틀지 묻고(GET /api/bot/f/songs/player), 공식 유튜브 IFrame 플레이어로 틀고, 일어난 일을 알린다(POST).
// 영상 번호(videoId)만 엔진에게서 받는다. 소리를 뽑거나 광고·화면을 가리는 일은 하지 않는다.

// 지금 할 일(순수 — 시험용). last = 불러 둔 영상 {seq,cmd,videoId} | null · cmd = 엔진이 방금 알려 준 {seq,cmd,videoId,volume,start?}
//  start(초): 봇을 껐다 켠 뒤 같은 곡을 멈춘 자리부터 이을 때만 온다. 새로 불러올 때만 쓴다(이미 틀고 있으면 건드리지 않는다).
//  · 새 seq(또는 같은 seq 라도 영상이 다름 — 엔진이 다시 켜져 seq 가 0부터 다시 셀 때) 의 play → load
//  · 영상이 불러져 있을 때 새 seq 의 pause → pause (새 seq 를 적는다) · 불러진 것이 없으면 none
//  · 같은 영상·같은 seq 의 pause/play → pause/resume · idle·stop → 불러 둔 영상이 있을 때만 stop
export function nextAction(last, cmd) {
  const isStop = cmd.cmd === 'stop' || cmd.cmd === 'idle';
  const loaded = !!(last && last.videoId && last.cmd !== 'stop' && last.cmd !== 'idle');
  if (isStop) return loaded ? 'stop' : 'none';
  if (!cmd.videoId) return 'none';
  const same = loaded && last.seq === cmd.seq && last.videoId === cmd.videoId;
  if (cmd.cmd === 'pause') return !loaded ? 'none' : last.cmd === 'pause' && last.seq === cmd.seq ? 'none' : 'pause';
  if (cmd.cmd !== 'play') return 'none';
  if (!same) return 'load';
  return last.cmd === 'pause' ? 'resume' : 'none';
}

// 이 영상만 이 곳에서 못 트는 오류(퍼가기 막힘·없는 영상 등)만 error 로 알린다. 불러오기·네트워크 문제는 알리지 않는다.
const VIDEO_ERRORS = new Set([2, 5, 100, 101, 150, 153]);
export function isVideoError(code) { return VIDEO_ERRORS.has(code); }

export const API_TIMEOUT_MS = 15000, WATCHDOG_MS = 20000, PROGRESS_MS = 5000;

// IFrame API 불러오기: 제한 시간 안에 안 오면 실패로 치고 붙인 script 를 떼어 다음에 새로 시작한다. 같은 때 한 번만 붙인다.
//  inject(onReady, onError) → remove() · ready() → 이미 불러졌는가
export function createApiLoader({inject, ready, ms = API_TIMEOUT_MS, setTimer = setTimeout, clearTimer = clearTimeout, onFail = () => {}}) {
  let pending = null;
  return () => {
    if (ready()) return Promise.resolve();
    if (pending) return pending;
    pending = new Promise((resolve, reject) => {
      let remove = () => {}, timer = null, done = false;
      const fail = (why) => { if (done) return; done = true; clearTimer(timer); pending = null; try { remove(); } catch {} try { onFail(why); } catch {} reject(new Error(why)); };
      timer = setTimer(() => fail('timeout'), ms);
      remove = inject(() => { if (done) return; done = true; clearTimer(timer); resolve(); }, () => fail('error'));
    });
    return pending;
  };
}

// IFrame API 불러오기가 실패한 뒤 정리: iframe_api 가 남긴 반쪽짜리 window.YT(Player 없음, loading:1)가 있으면 다음 iframe_api 가
// 위젯 script 를 다시 붙이지 않으므로 지우고, 붙다 만 위젯 script 도 뗀다. 연달아 max 번 실패하면 페이지를 다시 읽는다(폴링도 처음부터).
export function createApiRecovery({win, doc, reload, max = 3}) {
  let fails = 0;
  return () => {
    if (win.YT && !win.YT.Player) { try { delete win.YT; } catch { win.YT = undefined; } }
    try { delete win.onYouTubeIframeAPIReady; } catch { win.onYouTubeIframeAPIReady = undefined; }
    try { for (const s of doc.querySelectorAll('script[src*="www-widgetapi"]')) s.remove(); } catch {}
    if (++fails >= max) reload();
  };
}

// 재생 판단(페이지 안 상태). 시험에서는 가짜 플레이어를 넣는다.
//  loadApi() → Promise · createPlayer(videoId, {onReady,onStateChange,onError}) → 플레이어 · send(body) → 엔진에 POST · say(text)
//  플레이어 함수는 onReady 뒤에만 쓴다. 준비 전에는 last(해야 할 일)만 적고, 준비되면 last 대로 맞춘다. 플레이어는 하나만 만든다(다시 만들기는 멈춘 것을 되살릴 때만).
export function createFlow({loadApi, createPlayer, send, say = () => {}, now = Date.now}) {
  let last = null, yt = null, ready = false, building = false, loadedId = null, volume = null, lastVolume = -1;
  let loadAt = 0, playingSeen = false, lastProgress = 0, rebuiltKey = null;
  const current = () => { try { return yt.getVideoData().video_id; } catch { return null; } };
  const post = (event, extra = {}) => { if (last) send({seq: last.seq, event, ...extra}); };
  const mine = () => !!(last && last.videoId && last.cmd !== 'stop' && current() === last.videoId);
  const setVolume = () => { if (ready && Number.isFinite(volume) && volume !== lastVolume) { lastVolume = volume; try { yt.setVolume(volume); } catch {} } };
  const startOf = (cmd) => { const v = Number(cmd && cmd.start); return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0; };
  const reconcile = () => {
    if (!ready || !yt) return;
    try {
      const hold = last && last.cmd === 'pause' && last.videoId && loadedId && loadedId !== last.videoId;
      if (!hold && last && last.videoId && loadedId !== last.videoId) { loadedId = last.videoId; loadAt = now(); playingSeen = false; yt.loadVideoById(last.start > 0 ? {videoId: last.videoId, startSeconds: last.start} : last.videoId); }
      if (!last || last.cmd === 'stop') { loadedId = null; yt.stopVideo(); }
      else if (last.cmd === 'pause') yt.pauseVideo();
      else yt.playVideo();
    } catch {}
    setVolume();
  };
  const build = () => {
    if (yt || !last || !last.videoId) return;
    loadedId = last.videoId; loadAt = now(); playingSeen = false; ready = false; lastVolume = -1;
    yt = createPlayer(last.videoId, {autoplay: last.cmd === 'play', start: last.start || 0}, {
      onReady: () => { ready = true; reconcile(); },
      onStateChange: (e) => { if (!mine()) return;
        if (e.data === 1 && last.cmd !== 'play') { try { yt.pauseVideo(); } catch {} return; } // 멈춤 중에는 시작하지 못하게(알리지도 않는다)
        if (e.data === 1) { playingSeen = true; post('playing'); } else if (e.data === 0) post('ended'); },
      onError: (e) => { if (isVideoError(e.data) && mine()) post('error', {code: e.data}); }
    });
  };
  // 플레이어가 아직 없고 틀 영상이 있으면 API 를 불러 만든다. 기다리지 않는다(못 불러오면 다음 확인 때 다시).
  const ensure = () => {
    if (yt || building || !last || !last.videoId || last.cmd === 'stop') return;
    building = true;
    loadApi().then(() => { building = false; build(); }, () => { building = false; say('유튜브 플레이어를 불러오지 못했어요. 잠시 뒤 다시 불러와 볼게요.'); });
  };
  const apply = (cmd) => {
    volume = Number(cmd.volume);
    const action = nextAction(last, cmd);
    if (action === 'load') { last = {seq: cmd.seq, cmd: 'play', videoId: cmd.videoId, start: startOf(cmd)}; loadedId = null; if (yt) reconcile(); }
    else if (action === 'pause') { last = {seq: cmd.seq, cmd: 'pause', videoId: cmd.videoId, start: startOf(cmd)}; reconcile(); }
    else if (action === 'resume') { last = {...last, cmd: 'play'}; loadAt = now(); reconcile(); }
    else if (action === 'stop') { last = {seq: cmd.seq, cmd: 'stop', videoId: null}; reconcile(); }
    ensure(); setVolume();
    return action;
  };
  // 1초마다: 5초마다 진행 알림 · 틀려는 영상이 20초 안에 준비·재생되지 않으면 플레이어를 새로 만든다(error 로 알리지 않는다)
  const tick = () => {
    const t = now();
    // 같은 불러오기(seq+영상)에서는 한 번만 새로 만든다 — 광고·느린 연결로 계속 안 시작해도 20초마다 다시 만들지 않는다
    const key = last && last.seq + ':' + last.videoId;
    if (yt && last && last.cmd === 'play' && last.videoId && !playingSeen && rebuiltKey !== key && t - loadAt > WATCHDOG_MS) {
      rebuiltKey = key;
      try { yt.destroy(); } catch {}
      yt = null; ready = false; loadedId = null; building = false; say('');
      ensure(); return;
    }
    if (ready && last && last.cmd === 'play' && mine() && t - lastProgress >= PROGRESS_MS) {
      lastProgress = t;
      try { const pos = yt.getCurrentTime(), dur = yt.getDuration(); if (yt.getPlayerState() === 1 && Number.isFinite(pos)) post('progress', {pos, dur}); } catch {}
    }
  };
  return {apply, tick, get last() { return last; }};
}

const API = '/api/bot/f/songs/player';
const POLL_MS = 1000, API_SRC = 'https://www.youtube.com/iframe_api';

function start() {
  const SMOKE = new URLSearchParams(location.search).get('smoke') === '1';
  const note = document.getElementById('note');
  const loadApi = createApiLoader({
    ready: () => !!window.YT?.Player,
    onFail: createApiRecovery({win: window, doc: document, reload: () => location.reload()}),
    inject: (onReady, onError) => {
      const s = document.createElement('script');
      window.onYouTubeIframeAPIReady = onReady;
      s.src = API_SRC; s.onerror = onError; document.head.appendChild(s);
      return () => s.remove();
    }
  });
  const createPlayer = (videoId, opts, events) => {
    let el = document.getElementById('player');
    if (!el) { el = document.createElement('div'); el.id = 'player'; document.body.insertBefore(el, document.body.firstChild); }
    const player = new window.YT.Player('player', {width: '480', height: '270', videoId,
      playerVars: {autoplay: opts.autoplay ? 1 : 0, playsinline: 1, rel: 0, origin: location.origin, mute: SMOKE ? 1 : 0, ...(opts.start > 0 ? {start: opts.start} : {})},
      events: {...events, onReady: (e) => { if (SMOKE) player.mute(); events.onReady(e); }}});
    return player;
  };
  const send = (body) => { void fetch(API, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}).catch(() => {}); };
  const flow = createFlow({loadApi, createPlayer, send, say: (text) => { if (note) note.textContent = text; }});
  // 어떤 일이 있어도 1초마다 다시 묻는다(API 불러오기·플레이어 일은 기다리지 않는다)
  const tick = async () => {
    try {
      const r = await fetch(API, {cache: 'no-store', signal: AbortSignal.timeout(5000)});
      if (r.ok) flow.apply(await r.json());
      flow.tick();
    } catch {}
    setTimeout(tick, POLL_MS);
  };
  void tick();
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') start();
