// 홈의 봇 줄(2026-12-24): 서버 /web/me 가 줄 수 있는 상태마다 맞는 글과 눌러야 할 단추 하나.
//  여기 없는 상태는 홈이 말해요: waiting 은 ‘방송을 기다리고 있어요’, live 는 ‘일하고 있어요’. 글은 서버 글(stateText)을 그대로 써요.
//  상태를 새로 만들면 tests/webbot/home-states.test.mjs 의 표에도 더해요 — 진짜 서버 답을 이 함수에 넣어 봐요.
import {stopped, stopLine} from './stopped.js';
import {passBlocked, sentences} from '../web/gate-flow.js';

export const LEFT_TITLE = '이번 방송에서 먼치킨 모바일을 내보냈어요';
const LEFT_NEXT = '다음 방송에는 저절로 들어가요.';
const PASS_TEXT = 'PRO 이용권이 있어야 봇이 방송에 들어가요';
const SWAP_TITLE = '먼치킨 모바일로 바꾸고 있어요';

// 기기 사이에 못 옮긴 기록이 있으면(서버 carryLeft) 평소·PC가 일하는 줄에 덧붙여요
export const carryLeft = (me) => (me?.carryLeft === true ? ['아직 못 옮긴 것이 있어요'] : []);

const text = (me) => (typeof me.stateText === 'string' ? me.stateText.trim() : '');

/** PC 봇이 이 방송에서 일하는 중인가. 모바일이 들어가 있으면(live) 아니에요: 멈춘 PC 봇의 옛 기록 때문에 서버의 pcBot.on 이 한동안 참일 수 있어요 */
export const pcWorks = (me) => me?.pcBot?.on === true && me.state !== 'live';

/**
 * 지금 상태 하나: null(평소) 또는 {kind, lines, act, button, busy, cell:[켜짐, 작은 글], top}
 *  top = 홈 맨 위(세 칸보다 먼저). DJ가 눌러야만 풀리는 [다시 들어오기] · [이어받기]
 */
export function homeState(me) {
  if (!me || typeof me !== 'object') return null;
  if (stopped(me)) return {kind: 'error'};
  const s = me.state, said = text(me), pc = me.pcBot || {};
  const line = (kind, lines, cell, more = {}) => ({kind, lines, cell, ...more});
  if (pc.going === true) return line('starting', [SWAP_TITLE, '10~20초쯤 걸려요.'], [true, '들어가는 중이에요']);
  if (me.takeover?.going === true) return line('starting', sentences(said), [true, '들어가는 중이에요']);
  // 서버가 PC 봇이 사라진 것을 확인한 때만 can 이에요. 그 밖에 PC 봇이 방송에 있으면 물어보고 넘겨받는 [넣기]예요
  if (me.takeover?.can === true) return line('takeover', sentences(said), [false, '이어받을 수 있어요'], {act: 'takeover', button: '이어받기', busyText: '이어받는 중…', top: true});
  if (pcWorks(me)) return line('pcBot', ['PC에서 먼치킨 봇이 일하고 있어요', '휴대폰에서 쓰려면 먼치킨 모바일을 넣어 주세요'], [true, 'PC에서 일해요'], {act: 'ask', button: '먼치킨 모바일 넣기'});
  if (me.leave?.left === true) return line('left', [LEFT_TITLE, LEFT_NEXT], [false, '이번 방송은 쉬어요'], {act: 'leaveBack', button: '다시 들어오기', busyText: '들어가는 중…', top: true});
  if (s === 'unlinked') return line('unlinked', sentences(said), [false, '연결하면 일해요'], {act: 'spoonGo', button: me.spoon?.relink === true ? '스푼 다시 연결' : '스푼 연결'});
  if (s === 'off') return line('off', sentences(said), [false, '꺼져 있어요'], {act: 'webOn', button: '봇 켜기'});
  if (s === 'pc') return line('pc', sentences(said), [false, 'PC가 켜져 있어요']);
  if (s === 'full' || me.seat?.full === true) return line('full', sentences(said), [false, '자리를 기다려요']);
  if (me.pass?.closed === true) return line('closed', sentences(s === 'no-pass' ? said : '휴대폰 먼치킨은 아직 준비 중이에요'), [false, '준비 중이에요']);
  // 방송 전에도 알려요(서버는 방송이 켜져야 no-pass 라고 해요). 이용권이 방금 생겨 다시 보는 중이면 들어가는 중이에요
  if ((s === 'no-pass' || s === 'waiting') && me.pass && passBlocked({pass: me.pass})) return line('no-pass', sentences(s === 'no-pass' ? said : PASS_TEXT), [false, '이용권이 필요해요'], {act: 'passGo', button: '이용권 보기'});
  if (s === 'no-pass') return line('starting', ['방송에 들어가는 중이에요'], [true, '들어가는 중이에요']);
  if (s === 'starting') return line('starting', sentences(said), [true, '들어가는 중이에요']);
  return null;
}

/** 방송 중 화면이 아니라 준비 홈에서 까닭과 단추를 보여 줄 상태 */
export const holdsHome = (me) => ['error', 'left', 'takeover'].includes(homeState(me)?.kind);

export function stateLine(st, me, {I = {}, esc = String, busy = false} = {}) {
  if (!st) return '';
  if (st.kind === 'error') return stopLine(me, I, esc, busy);
  const [title, ...more] = st.lines, rest = /^pc/.test(st.kind) ? [...more, ...carryLeft(me)] : more, wait = busy && st.busyText;
  return `<section class="sec" role="status"${st.top ? ' style="border:0"' : ''}><div class="botLine">${/^pc/.test(st.kind) ? I.Monitor : I.Smartphone}<div><b>${esc(title || '')}</b>${rest.length ? `<small>${rest.map(esc).join('<br>')}</small>` : ''}</div></div>`
    + (st.act ? `<button class="btn pri" data-act="${st.act}"${wait ? ' aria-busy="true" disabled' : ''}>${wait || st.button}</button>` : '') + '</section>';
}
