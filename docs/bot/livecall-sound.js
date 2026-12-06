// 송출의 숨은 소리 창(2026-11-28 라콜 과제 17 — desktop/livecall-sound.cjs 가 라콜 장전 동안만 연다).
// 라콜 방송 중(ON_AIR)에 봇의 효과음·TTS 를 받아 이 창이 튼다 → 스푼 웹의 메아리 제거가 이 소리를 기준으로 마이크에서 빼 준다(스피커로 들어도 안 겹치게).
// 소리는 봇 소리 창과 같은 함수(playPcEffect)·같은 볼륨으로 PC 에 재생한다(방송에 직접 섞지 않는다).
//  · 묻기: GET /api/link/sound-poll?owner&wait → {ok, owns, generation, stops, events:[한 번에 하나]}. owns:false(라콜 방송 중이 아님·봇 꺼짐)면 1초 뒤 다시 묻는다.
//  · 받은 소리는 차례대로 하나씩. 틀기 전에 먼저 "틀기 시작"(started)을 알려 맡는다 — 봇이 그사이 자기 창에 넘겼으면 거절되고, 그러면 틀지 않는다(두 번 재생 없음).
//  · 세대(generation)가 바뀌거나 stops 가 늘면("TTS·효과음 정지") 틀던 소리·기다리던 소리를 멈춘다. 주인이 아니게 돼도(owns:false) 틀던 소리는 끝까지 튼다.
// 아무것도 기록하지 않는다(소리 내용·보낸 사람을 남기지 않는다).

// play: 봇 소리 창의 재생 함수(effect-monitor-ui.js playPcEffect — 볼륨·준비 15초 한도가 거기 한 곳에 있다) · poll(owner) → 답 · ack(event, status) → 받아들였는가
// AudioType: 소리 만들기(시험은 가짜) · now: 시계
export function createLivecallSound({play, poll, ack, AudioType, owner, now = Date.now, pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))}) {
  const active = new Set(), queue = [];
  let generation = null, stops = null, busy = false, finishCurrent = null, epoch = 0, closed = false, queuedChars = 0;
  const stop = () => {
    epoch++; queue.length = 0; queuedChars = 0;
    for (const audio of active) { try { audio.pause(); audio.removeAttribute?.('src'); audio.load?.(); } catch {} }
    active.clear(); finishCurrent?.('stopped');
  };
  async function drain() {
    if (busy) return;
    busy = true;
    try {
      while (queue.length && !closed) {
        const event = queue.shift();
        queuedChars -= event.source.length;
        if (event.generation !== generation) continue;
        // 1분 넘게 기다린 소리는 건너뛴다(봇 소리 창과 같은 규칙)
        if (now() - event.at > 60000) { await ack(event, 'failed'); continue; }
        const mine = epoch;
        if (!await ack(event, 'started')) continue;
        if (mine !== epoch || event.generation !== generation) continue;
        let audio;
        try { audio = await play(event, AudioType, active); } catch { if (mine === epoch) await ack(event, 'failed'); continue; }
        if (mine !== epoch || event.generation !== generation) { audio.pause(); active.delete(audio); continue; }
        const result = await new Promise((resolve) => {
          let done = false;
          const timer = setTimeout(() => end('failed'), 600000);
          timer.unref?.();
          function end(status) { if (done) return; done = true; clearTimeout(timer); resolve(status); }
          finishCurrent = end;
          audio.addEventListener('ended', () => end('ended'), {once: true});
          audio.addEventListener('error', () => end('failed'), {once: true});
          if (audio.ended) end('ended'); else if (audio.error) end('failed');
        });
        finishCurrent = null; audio.pause(); active.delete(audio);
        if (result !== 'stopped') await ack(event, result);
      }
    } finally { busy = false; }
  }
  // 한 번 묻고 받은 것을 줄에 세운다. 내 몫이었으면 true(곧바로 다시 묻는다), 아니면 false(1초 쉰다).
  async function step() {
    const data = await poll(owner);
    if (closed || !data || typeof data !== 'object') return false;
    if (Number.isFinite(data.stops)) { if (stops !== null && stops !== data.stops) stop(); stops = data.stops; }
    if (data.owns !== true) return false;
    if (generation !== null && generation !== data.generation) stop();
    generation = data.generation;
    // 기다리는 줄 한도는 봇 소리 창과 같다(32개 · 48MB): 넘으면 받지 않고 "못 틂"으로 알린다 — 긴 소리를 트는 동안 봇의 줄을 끝없이 가져오지 않게.
    for (const row of data.events || []) {
      const event = {...row, generation};
      if (queue.length >= 32 || queuedChars + event.source.length > 48 * 1024 * 1024) await ack(event, 'failed');
      else { queuedChars += event.source.length; queue.push(event); }
    }
    void drain();
    return true;
  }
  async function run() {
    while (!closed) {
      let mine = false;
      try { mine = await step(); } catch {}
      if (!mine && !closed) await pause(1000);
    }
  }
  return {step, run, stop, close() { closed = true; stop(); }};
}

if (typeof window !== 'undefined' && location.pathname === '/livecall-sound.html') {
  // 봇 소리 창의 파일에서 재생 함수만 빌린다: 그 파일의 "받기"(봇 엔진에 묻는 쪽)가 이 페이지에서 돌지 않게 먼저 표시한다.
  window.effectPlayOnly = true;
  void import('./effect-monitor-ui.js').then(({playPcEffect}) => start(playPcEffect));
}
function start(play) {
  const json = async (response) => response.ok ? response.json() : null;
  const owner = crypto.randomUUID();
  const player = createLivecallSound({
    play, owner, AudioType: Audio,
    poll: (owner) => fetch('/api/link/sound-poll?wait=20000&owner=' + encodeURIComponent(owner), {cache: 'no-store'}).then(json),
    ack: (event, status) => fetch('/api/link/sound-ack', {method: 'POST', headers: {'Content-Type': 'application/json'}, signal: AbortSignal.timeout(3000), body: JSON.stringify({id: event.id, status, generation: event.generation, owner})}).then(async (r) => r.ok && (await r.json()).ok === true).catch(() => false)
  });
  window.addEventListener('beforeunload', () => player.close(), {once: true});
  void player.run();
}
