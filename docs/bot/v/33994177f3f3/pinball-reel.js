// 핀볼 룰렛이 굴러가는 짧은 장면을 이어서 보여 주는 것(신기능 팝업). 영상 파일이 아니라 진짜 판을 그 자리에서 굴려요.
//  그래서 화면 크기가 달라도 또렷하고, 판을 고치면 여기도 같이 바뀌어요. 이름은 지어낸 것만 써요. 소리는 없어요.
import {create, step, draw, tempo, STEP_SEC} from './pinball.js';

const NAMES = ['먼치', '밤톨', '사탕요정', '달무리', '호박죽', '별사탕', '모카', '귤', '눈송이', '라떼', '콩떡', '하늘'].map((name) => ({name, n: 1}));
// [판, 씨앗, 첫 장면이 시작하는 초]. 씨앗이 같으면 늘 같은 경기라서, 골문 앞에서 아슬아슬한 경기와 구슬이 많이 모인 때를 골라 뒀어요
export const SHOW = Object.freeze([['roof', 4, .3], ['factory', 6, 5], ['sea', 7, 7.5], ['ice', 4, 3.6], ['space', 7, 7.6]]);
// 한 판에서 보여 주는 장면: 한창 굴러 내려가는 모습 MID초, 골인하기 LEAD초 앞부터 WIN 이 뜨고 TAIL초까지
export const MID = 3.4, LEAD = 5, TAIL = 2.2, FADE = .16;
const LIMIT = 60000; // 끝나지 않는 판이 생겨도 멈추지 않게

/** 한 판의 두 장면이 몇 번째 걸음에서 시작하나 */
export function scenes(kind, seed, mid) {
  const s = create(NAMES, seed, kind, false), marks = []; let clock = 0;
  while (!s.won && marks.length < LIMIT) { marks.push(clock); clock += STEP_SEC / tempo(s); step(s); }
  const at = (sec) => { const i = marks.findIndex((m) => m >= sec); return i < 0 ? 0 : i; };
  return [{from: at(mid), sec: MID}, {from: at(Math.max(0, clock - LEAD)), sec: LEAD + TAIL}];
}
const wind = (kind, seed, steps) => { const s = create(NAMES, seed, kind, false); for (let i = 0; i < steps; i++) step(s); return s; };

/** 캔버스에 장면을 이어서 그려요. still 이면 한 장면만 멈춰 보여요. 캔버스가 화면에서 빠지면 저절로 멈춰요. */
export function reel(cv, {still = false, portrait = false, show = SHOW, raf = requestAnimationFrame, now = () => performance.now() / 1000} = {}) {
  let turn = 0, queue = [], play = null, dead = false, was = false;
  // 설정의 한 장짜리 소식에는 두 번째 지붕에 도착한 먼치만 보여 줘요.
  if (still && portrait) {
    const s = wind('roof', 185, 112);
    draw(cv, {...s, rows: s.rows.filter(o => o.name === NAMES[0].name)}, {cam: 0, jump: true, z: 1});
    return {stop() {}};
  }
  const next = () => {
    if (!queue.length) { const [kind, seed, mid] = show[turn++ % show.length]; queue = scenes(kind, seed, mid).map((x) => ({...x, kind, seed})); }
    const c = queue.shift(), view = {cam: 0, jump: true, z: 1, count: 0};
    play = {s: wind(c.kind, c.seed, c.from), sec: c.sec, start: now(), clock: 0, view};
  };
  const frame = () => {
    if (dead) return;
    if (cv.isConnected) was = true; else if (was) { dead = true; return; }
    if (!play) next();
    let at = now() - play.start;
    if (at >= play.sec) { next(); at = 0; }
    // 창이 가려졌다 돌아오면 밀린 만큼 몰아서 굴리지 않고 그 자리에서 이어 가요
    if (at - play.clock > .5) { play.start += at - play.clock; at = play.clock; }
    while (play.clock < at) { const k = tempo(play.s); step(play.s); play.clock += STEP_SEC / k; }
    play.view.z += ((!play.s.won && tempo(play.s) < .7 ? 1.12 : 1) - play.view.z) * .09;
    draw(cv, play.s, play.view);
    cv.style.opacity = still ? '' : String(Math.min(1, at / FADE, (play.sec - at) / FADE).toFixed(3));
    if (!still) raf(frame);
  };
  raf(frame);
  return {stop() { dead = true; }};
}
