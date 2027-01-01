// 핀볼 룰렛 실시간 보기: 링크 뒤 주소(?<8자>)의 판을 우리 서버(server/webbot/pin.mjs)에서 받아 DJ 화면과 똑같이 굴려요.
//  서버는 씨앗과 이름만 주고, 굴리는 것은 이 페이지가 해요. 늦게 들어와도 지금 장면부터 보여요.
import {KINDS, mount} from '/bot/v/33994177f3f3/pinball.js';

const API = 'https://api.xn--s22bu18a0ub.com', SLUG = /^[a-hjkmnp-z2-9]{8}$/;
// 묻는 간격: 시작을 기다릴 때 · 굴러가는 동안(취소됐는지만) · 끝난 뒤 다음 판 · 이만큼 아무 일이 없으면 그만 물어요
const WAIT_MS = 3000, SLOW_MS = 6000, SLOW_AFTER = 2 * 60000, ROLL_MS = 15000, REST_MS = 5000, STOP_AFTER = 30 * 60000;
const slug = location.search.slice(1).split('&')[0].replace(/=$/, '');
const $ = (id) => document.getElementById(id);
const say = (label, name = '') => { $('label').textContent = label; $('name').textContent = name; $('name').classList.toggle('many', name.includes('\n')); };

let round = 0, last = false, places = [], rolling = false, wonAt = 0, now = '', timer = 0, since = Date.now();
const game = mount($('cv'), {
  onLead: (name, place) => { if (rolling) say(last ? '지금 꼴찌' : `지금 ${place || 1}등`, name); },
  onWin: (name, wins, sec) => { rolling = false; wonAt = sec; since = Date.now(); say('WIN', wins[0].place ? wins.map((w) => `${w.place}등 ${w.name}`).join('\n') : name); next(REST_MS); }
});
function board(kind) { document.body.dataset.kind = KINDS.some(([id]) => id === kind) ? kind : 'roof'; }
// 시작하기 전: 이름 없는 구슬들이 출발선에서 기다려요
function idle(kind, text) { rolling = false; round = wonAt = 0; board(kind); game.reset([{name: ' ', n: 5}], 1, document.body.dataset.kind); say(text); }

function show(v) {
  const what = v.state === 'roll' ? 'roll' : v.state === 'wait' ? 'wait ' + v.kind + v.last : v.state;
  if (v.state === 'roll') {
    if (v.round !== round && Array.isArray(v.names)) {
      round = v.round; last = v.last === true; places = Array.isArray(v.places) ? v.places : []; rolling = true; wonAt = 0; since = Date.now();
      board(v.kind); say(places.length ? (places.length > 6 ? `${places.length}명이 당첨돼요` : `${places.join(' · ')}등이 당첨돼요`) : last ? '누가 끝까지 남을까요' : '누가 먼저 도착할까요');
      game.reset(v.names, v.seed, v.kind, last, places); game.play(v.ago);
    }
  } else if (what !== now) {
    since = Date.now();
    if (v.state === 'wait') idle(v.kind, '곧 시작해요');
    // 이 화면이 먼저 골인해 WIN 을 보였어도, DJ가 그 전에 접은 판이면 당첨이 아니에요
    else if (rolling || wonAt && v.cut < wonAt) idle(document.body.dataset.kind, '이번 판은 취소됐어요');
    else if (!round) idle(document.body.dataset.kind, '지금은 열린 판이 없어요');
  }
  now = what;
}
function next(ms) { clearTimeout(timer); timer = setTimeout(look, ms); }
async function look() {
  clearTimeout(timer);
  if (document.hidden || Date.now() - since > STOP_AFTER) return; // 다시 보면 이어서 물어요
  try {
    const r = await fetch(`${API}/pin/${slug}?seen=${round}`, {cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout?.(8000)});
    if (r.ok || r.status === 404) show(await r.json());
    else if (!now) say('연결하고 있어요');
  } catch { if (!now) say('연결하고 있어요'); }
  next(rolling ? ROLL_MS : now.startsWith('wait') ? (Date.now() - since < SLOW_AFTER ? WAIT_MS : SLOW_MS) : REST_MS);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { since = Date.now(); void look(); } });

idle('roof', '불러오고 있어요');
if (SLUG.test(slug)) void look();
else say('링크를 다시 확인해 주세요');
