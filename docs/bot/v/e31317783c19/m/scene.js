// 놀이 그림(상황판 · 방송 중 홈 · 편 작은 창) — 무무 작은 창의 그림(ui/play-scenes/)을 그대로 써요. 새로 그리지 않아요.
//  도는 판: 엔진 상태(game-pip-view.js 의 path) → game-pip-scene.js scenes[id] → 그림.
//  룰렛: 도는 판이 없어요. 청취자가 돌린 순간(pip.news)을 quickSteps 로 돌리고 결과를 잠깐 보여 줘요.
//  초성 퀴즈 · 업다운은 큰 글자 그대로예요(frame.js inside).
import {playScenes, sceneTheme} from '../bbang/ui/play-scenes.js';
import {scenes, quickSteps} from '../bbang/ui/game-pip-scene.js';
import {GAMES as PIP} from '../bbang/ui/game-pip-view.js';
import {addWords} from '../bbang/ui/game-pip-words.js';

export const BIG_TEXT = new Set(['chosung', 'updown']);
export const hasArt = (id) => !BIG_TEXT.has(id) && !!PIP[id]?.path && typeof scenes[id] === 'function';
export const SPUN_MS = 20000; // 룰렛 결과를 보여 주는 동안
const ASK_MS = 1000;

/** read(path) → 엔진 상태. now() → 서버 시각(ms) */
export function makeScene({read, now = Date.now, redraw = () => {}}) {
  const host = document.createElement('div');
  host.className = 'mScene';
  host.setAttribute('aria-hidden', 'true');
  let stage = null, loading = false, failAt = 0, seen = '', snap = true;
  let cur = null; // 도는 판 {id, round, memo, state, fetchAt, busy}
  let spun = null, epoch = null, lastN = 0, timer = 0; // 룰렛 {row, steps, at}

  function ready() {
    if (stage) return true;
    if (!loading && Date.now() >= failAt) {
      loading = true;
      playScenes().then(addWords).then((P) => {
        stage = P.mount(host, {theme: sceneTheme(), calm: matchMedia('(prefers-reduced-motion:reduce)').matches});
        seen = ''; snap = true; paint();
      }).catch(() => { failAt = Date.now() + 30000; }).finally(() => { loading = false; });
    }
    return false;
  }

  // 판이 바뀌면 기억을 새로 해요. 상태는 1초마다 물어요.
  function follow(g) {
    if (!g || !PIP[g.id]?.path) { cur = null; return; }   // 그림이 없어도 글과 단추에 쓸 값은 받아요
    if (!cur || cur.id !== g.id || cur.round !== g.round) cur = {id: g.id, round: g.round, memo: {fresh: true}, state: null, fetchAt: 0, busy: false};
    if (cur.busy || Date.now() < cur.fetchAt) return;
    const me = cur;
    me.busy = true;
    read(PIP[me.id].path).then((s) => { me.state = s; me.got = now(); me.fetchAt = Date.now() + ASK_MS; if (me === cur) paint(); })
      .catch(() => { me.fetchAt = Date.now() + 3000; }).finally(() => { me.busy = false; });
  }

  // 새로 온 룰렛 결과. 처음 읽을 때 지난 것은 SPUN_MS 안이면 결과만 보여 줘요.
  function news(pip) {
    if (!pip?.epoch) return;
    const first = epoch !== pip.epoch;
    if (first) { epoch = pip.epoch; lastN = 0; }
    for (const row of pip.news || []) {
      if (row.n <= lastN) continue;
      lastN = row.n;
      if (row.game !== 'roulette' || !Array.isArray(row.v?.results) || !row.v.results.length) continue;
      if (now() - row.at > SPUN_MS) continue;
      const steps = quickSteps({row, id: epoch + ':' + row.n, fast: false});
      spun = {row, steps: first ? steps.slice(-1).map((s) => ({...s, at: 0})) : steps, at: Date.now() - (first ? 0 : 0)};
    }
  }

  /** 지금 룰렛 결과 한 줄(없으면 null) */
  function roulette() {
    if (!spun || Date.now() - spun.at > SPUN_MS) { spun = null; return null; }
    const done = Date.now() - spun.at >= spun.steps.at(-1).at;
    // 시안 04: ‘고래밥님, 노래 한 곡!’ — 마지막 결과 하나예요.
    const last = spun.row.v.results.at(-1), who = spun.row.v.nickname || '청취자';
    return {row: spun.row, text: done ? `${who}님, ${last}!` : '', who};
  }

  function data(kind) {
    if (kind === 'roulette') {
      if (!spun) return null;
      const t = Date.now() - spun.at;
      let i = 0;
      spun.steps.forEach((s, n) => { if (s.at <= t) i = n; });
      const next = spun.steps[i + 1];
      clearTimeout(timer);
      if (next) timer = setTimeout(() => { paint(); if (!spun.steps[i + 2]) redraw(); }, Math.max(20, next.at - t));
      return spun.steps[i].data;
    }
    if (!cur || cur.id !== kind || !cur.state) return null;
    let d = null;
    try { d = scenes[kind](cur.state, cur.memo, now()); cur.memo.fresh = false; } catch { d = null; }
    return d && {game: kind, id: kind + ':' + cur.round, ...d};
  }

  // 보이는 자리 하나에 그림을 옮겨요(상황판 → 작은 창 → 화면 차례).
  function paint() {
    const slot = ['#mBoard:not([hidden]) [data-scene]', '#mMini [data-scene]', '#mView [data-scene]'].map((q) => document.querySelector(q)).find((el) => el && el.offsetParent !== null);
    if (!slot) { host.remove(); return; }
    if (host.parentNode !== slot) { slot.append(host); }
    if (!ready()) return;
    const d = data(slot.dataset.scene);
    if (!d) return;
    const key = JSON.stringify(d);
    if (key === seen) return;
    try { stage.update(snap ? {...d, snapshot: true} : d); seen = key; snap = false; } catch { try { stage.dispose(); } catch { /* 다음에 다시 */ } stage = null; failAt = Date.now() + 30000; }
  }

  return {
    /** 틱마다: pip = D.bot.pip, g = 지금 판 */
    sync(pip, g) { news(pip); follow(g); },
    roulette, paint,
    /** 그림 놀이의 글 {phase, main, sub, rows…, until}: 무무 작은 창과 같은 읽기(game-pip-view.js read) */
    view(id, round) {
      if (!cur || cur.id !== id || cur.round !== round || !cur.state) return null;
      let v = null;
      try { v = PIP[id].read(cur.state); } catch { v = null; }
      return v && {...v, done: false, until: Number.isFinite(v.left) ? cur.got + v.left * 1000 : null};
    },
    has: (id) => id === 'roulette' ? !!spun : !!(cur && cur.id === id && cur.state)
  };
}
