// 방송 준비 홈(시안 22) — 방송 전에만. 방송 중에는 ‘방송 중’ 홈이에요.
// 값과 엔진 길은 봇 홈(munchkin/home/home.js)과 같아요: /api/live-bot 의 trouble · settings, /api/bot/settings 의 할 일 스위치.
// 할 일 스위치(JOBS · isOn)는 봇 홈 munchkin/home/switches.js 를 틀(frame.js)이 불러 넘겨요(시험에서는 가짜를 넘겨요).

import {stopCells} from './stopped.js';
import {carryLeft, homeState, stateLine} from './state-line.js';
import {linkedNow} from '../web/gate-flow.js';
// 시안 22의 ‘먼치킨이 할 일’ 다섯 줄(봇 홈 여덟 줄 가운데)과 ‘오늘 할 놀이’ 세 칸
export const DOES = ['greet', 'like', 'gift', 'songs', 'repeat'];
export const SHELF = ['chosung', 'roulette', 'russian'];

// 봇 홈 parts.js managerSeen 과 같은 이름. 이 휴대폰에서 입장 알림을 본 적이 있다는 기억이에요
const MGR = (id) => 'munchkin.manager.' + id;
export function managerSeen(id) { try { return localStorage.getItem(MGR(id)) === '1'; } catch { return false; } }

/** 매니저인가: ok(이번 방송에서 확인) · wait(들어가 있지만 아직 못 봄) · before(지난번에 확인) · none(확인한 적 없음) · ''(서버 답 전).
 * 방송 중에는 서버가 본 것(/web/me manager)만 믿어요. seen 은 다른 휴대폰이면 없고, 그 뒤 매니저를 풀었을 수도 있어요 */
export const managerNow = (me, seen) => (!me ? '' : me.state === 'live' ? (me.manager?.state === 'ok' ? 'ok' : 'wait') : seen ? 'before' : 'none');
const MGR_CELL = {ok: [true, '지정됐어요'], wait: [false, '확인하고 있어요'], before: [true, '지난번에 확인했어요'], none: [false, '들어가면 확인해요'], '': [false, '불러오는 중이에요']};

/** 처음 한 번 저절로 여는 화면('home' · 'ready'), 열지 않을 때는 ''. 봇 답이 오기 전 · 이미 열었을 때 · DJ가 먼저 다른 곳을 눌렀을 때(went)는 열지 않아요 */
export const firstView = (s, bot, live) => (s.landed || !bot || s.view || s.board || s.went ? '' : live ? 'home' : 'ready');

/** 세 칸의 [켜짐, 작은 글]. bot = /api/live-bot 답, me = /web/me 답 */
export function readyCells(bot, me, seen) {
  const off = bot?.trouble?.kind === 'off', none = !!bot && !bot.settings && bot.hasRecords === false;
  // /web/me 의 spoon.linked 가 있으면 그것, 없으면 봇 계정이 있는지로 봐요.
  const linked = (me?.spoon ? me.spoon.linked === true : bot?.accountId != null) && bot?.trouble?.fix !== 'link';
  return [
    [linked, linked ? '연결됐어요' : '눌러서 연결해요'],
    // ‘일하고 있어요’는 방송에 들어가 있을 때(서버 state live)만이에요. 방송 전이거나 스푼 연결이 없으면 그렇게 말하지 않아요.
    [!!bot && linked && !off && !none, !bot ? '불러오는 중이에요' : off ? '꺼져 있어요' : !linked ? '연결하면 일해요' : none ? '기록을 먼저 만들어요' : me?.state === 'live' ? '일하고 있어요' : '방송을 기다려요'],
    MGR_CELL[managerNow(me, seen)]
  ];
}

export function jobOn(job, data, bot, isOn) {
  return job.id === 'sound' ? bot?.soundOn !== false : !!data && isOn(job, data);
}
export const jobsOf = (JOBS) => DOES.map((id) => JOBS.find((j) => j.id === id)).filter(Boolean);

// 봇 홈 parts.js spoonDialog · managerDialog 와 같은 창이에요(휴대폰에는 PC 창 단추가 없어 다시 연결은 처음 흐름으로 가요).
/** linked = 지금 이어져 있음 · again = 한 번 이어졌다가 끊김(gate-flow.js relinkOf). 둘 다 아니면 처음 연결하는 분이라 ‘다시’라고 하지 않아요 */
export function spoonSheet({linked = false, name = '', again = false} = {}, esc = String) {
  const [now, next] = linked ? [name ? `지금 <b>${esc(name)}</b> 계정에 연결돼 있어요.` : '지금 스푼에 연결돼 있어요.', '봇이 조용하거나 다른 계정으로 바꿀 때 다시 연결해요.']
    : again ? ['스푼 연결이 끊겼어요.', '다시 연결하면 봇이 방송에 들어가요.'] : ['스푼 계정을 연결해 주세요.', '연결하면 방송을 켤 때 봇이 저절로 들어가요.'];
  return `<h2>스푼 연결</h2><p>${now}</p><p>${next}</p><div class="acts"><button class="btn pri" data-act="spoonGo">${linked || again ? '스푼 다시 연결' : '스푼 연결하기'}</button><button class="btn out" data-act="close">닫기</button></div>`;
}
const MGR_SAY = {ok: '봇이 매니저예요. 더 하실 것이 없어요.', before: '지난번 방송에서 봇이 매니저인 것을 확인했어요.'};
/** now = managerNow */
export function managerSheet(now, why, esc = String) {
  const said = MGR_SAY[now], how = said ? '' : `<ol class="steps1"><li>스푼 앱에서 방송을 켜요.</li><li>청취자 목록에서 먼치킨을 눌러요.</li><li>매니저로 지정해요.</li></ol><p>이미 지정했으면 그대로 두세요.<br>${now === 'wait' ? '새 청취자가 들어오면 확인돼요.' : '봇이 방송에 들어간 뒤 확인해요.'}</p>`;
  return `<h2>매니저 지정</h2><p><b>${said || '스푼 앱에서 봇을 매니저로 지정해 주세요.'}</b></p>${how}<p>${esc(why)}</p><div class="acts"><button class="btn out" data-act="close">닫기</button></div>`;
}

/** [스푼 연결] · [스푼 다시 연결]을 눌렀을 때. link('connect')가 스푼 동의 화면으로 옮겨 가요 */
export function makeSpoonGo({web, link, toast}) {
  let busy = false;
  return async () => {
    if (busy || !web) return;
    busy = true;
    try {
      let me = null;
      try { me = await web.me(); } catch { me = web.cached?.() || null; }
      if (!linkedNow(me)) return web.gate?.('spoon');
      toast('스푼으로 가고 있어요.');
      await link('connect');
    } catch (e) {
      if (e?.code === 'no-pass' || e?.code === 'closed') return web.gate?.('pass');
      toast(e?.message || '스푼으로 가지 못했어요. 잠깐 뒤 다시 눌러 주세요.');
    } finally { busy = false; }
  };
}

/** 봇이 할 인사 미리 보기: 봇 홈 미리 보기와 같은 엔진 답(/api/live-bot/home) · 같은 보기 이름이에요 */
export function saySheet(t, esc = String) {
  const say = (list, none) => (list?.length ? list.map((x) => `<p class="saying">${esc(x).replaceAll('\n', '<br>')}</p>`).join('') : `<p>${none}</p>`);
  return `<h2>봇이 할 인사 미리 보기</h2><p><b>별사탕님이 들어왔어요</b></p>${say(t.join, '들어온 분께 인사하기가 꺼져 있어요')}<p><b>고래밥님이 ${Number(t.giftCount) || 0}스푼을 보냈어요</b></p>${say(t.gift, '후원 감사가 꺼져 있어요')}<div class="acts"><button class="btn pri" data-act="sayBot">인사 바꾸기</button><button class="btn out" data-act="close">닫기</button></div>`;
}

/** 켜 두었지만 휴대폰 방송에서는 쉬는 것(/api/live-bot 의 rests). 없으면 줄도 없어요 */
export const restsRow = (bot, I) => (bot?.rests?.length ? `<section class="sec"><button class="restsRow" data-act="rests"><span><b>모바일에서는 쉬어요</b><small>켜 둔 것 가운데 ${bot.rests.length}가지</small></span>${I.ChevronRight}</button></section>` : '');
export function restsSheet(list = [], esc = String) {
  return `<h2>모바일에서는 쉬어요</h2><p>고장이 아니에요.<br>켜 둔 설정은 그대로 있어요.<br>PC에서 MUMU Studio로 방송하면 다시 나와요.</p><ul class="rests">${list.map((x) => `<li><b>${esc(x.name)}</b><small>${esc(x.text)}</small></li>`).join('')}</ul><div class="acts"><button class="btn out" data-act="close">닫기</button></div>`;
}

export function readyHtml({notice = '', leaving = false, taking = false, retrying = false, bot, me, data, busy = new Set(), seen = false, pic, names = {}, I, esc, jobs: JOBS = [], isOn = () => false}) {
  const cells = stopCells(readyCells(bot, me, seen), me), st = homeState(me);
  if (st?.cell) cells[1] = st.cell;
  const icons = ['Smartphone', 'Bot', 'Users'], titles = ['스푼 연결', '먼치킨 봇', '매니저 지정'];
  const cell = (i) => {
    const [on, text] = cells[i];
    const inner = `${I[icons[i]]}<b>${titles[i]}</b><small>${esc(text)}</small>`;
    // 세 칸 모두 눌러요: 스푼 연결 창 · 봇 화면(꺼져 있으면 켜기) · 매니저 지정 창(봇 홈 parts.js 와 같은 글)
    const act = ['spoonCell', 'botCell', 'mgrCell'][i];
    return `<button class="${on ? 'on' : ''}" data-act="${act}" aria-label="${titles[i]}, ${esc(text)}">${inner}</button>`;
  };
  // 위 ‘먼치킨 봇’ 칸과 다른 말을 하지 않게 같은 판단으로 정해요
  const say = cells[1][1] === '꺼져 있어요' ? ['꺼져 있어요', '위의 [먼치킨 봇]을 누르면 켤 수 있어요'] : !cells[0][0] ? ['기다리고 있어요', '스푼을 연결하면 방송에 들어가요'] : me?.state === 'live' ? ['일하고 있어요', '지금 방송에 들어가 있어요'] : ['방송을 기다리고 있어요', '방송을 켜면 저절로 들어가요'];
  // 서버가 준 상태마다의 글과 단추(state-line.js). 평소(기다리는 중)일 때만 아래 글이에요
  const line = stateLine(st, me, {I, esc, busy: st?.kind === 'error' ? retrying : st?.act === 'takeover' ? taking : leaving});
  const botLine = line || (`<section class="sec"><div class="botLine">${I.Smartphone}<div><b>먼치킨 모바일이 ${say[0]}</b><small>${[say[1], ...carryLeft(me)].join('<br>')}</small></div></div></section>`);
  const shelf = SHELF.map((id) => `<button data-tab="play" data-arg="${esc(id)}"><span class="pic">${pic(id)}</span>${esc(names[id] || id)}</button>`).join('');
  const does = jobsOf(JOBS).map((j) => {
    const on = jobOn(j, data, bot, isOn), wait = busy.has(j.id) || (j.id !== 'sound' && !data);
    return `<li>${I[j.icon] || ''}<button class="sw" role="switch" aria-checked="${on}" data-act="job" data-arg="${esc(j.id)}"${wait ? ' disabled' : ''}><span>${esc(j.name)}</span><i></i></button></li>`;
  }).join('');
  return `<main><div class="head"><h1>방송 준비</h1></div>${st?.top ? botLine : ''}
  <div class="ready">${[0, 1, 2].map(cell).join('')}</div>
  ${st ? '' : notice}${st?.top ? '' : botLine}${restsRow(bot, I)}
  <section class="sec"><div class="secHead"><h2>오늘 할 놀이</h2><button class="link" data-tab="play">전체 보기${I.ChevronRight}</button></div><div class="shelf">${shelf}</div></section>
  <section class="sec"><div class="secHead"><h2>먼치킨이 할 일</h2><button class="link" data-act="sayPreview">인사 미리 보기${I.ChevronRight}</button></div><ul class="does">${does}</ul></section></main>`;
}
