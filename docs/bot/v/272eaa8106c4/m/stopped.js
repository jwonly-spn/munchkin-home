// 봇이 멈춘 까닭(2026-12-23): 서버가 /web/me 에서 state 'error' 라고 하면(스푼 계정이 다르거나 확인하지 못함) 홈이 ‘일하고 있어요’ 대신
// 까닭과 할 일을 보여 줘요. 글은 처음 흐름 · 관리 화면 띠와 같은 것(web-band.js errorText)을 써요.
import {errorText} from '../web/web-band.js';
import {sentences} from '../web/gate-flow.js';

export const stopped = (me) => me?.state === 'error';

/** 준비 홈 세 칸: 멈췄으면 스푼 칸과 봇 칸도 같은 말을 해요 */
export const stopCells = (cells, me) => (!stopped(me) ? cells
  : [me.spoon?.wrongAccount === true ? [false, '눌러서 확인해요'] : cells[0], [false, '쉬고 있어요'], ...cells.slice(2)]);

// 눌러서 풀 수 있는 것 하나: 계정이 다르면 확인하러 가고, 못 들어가 쉬는 중이면 기다리지 않고 바로 다시 들어가 봐요
const stopBtn = (me, busy) => (me.spoon?.wrongAccount === true ? '<button class="btn pri" data-act="spoonGo">스푼 계정 확인</button>'
  : me.retry?.can === true ? `<button class="btn pri" data-act="retry"${busy ? ' aria-busy="true" disabled' : ''}>${busy ? '들어가는 중…' : '지금 다시 들어가기'}</button>` : '');

/** 준비 홈의 봇 줄. 멈추지 않았으면 '' */
export const stopLine = (me, I = {}, esc = String, busy = false) => (!stopped(me) ? ''
  : `<section class="sec" role="status"><div class="botLine">${I.Smartphone}<div><b>먼치킨 모바일이 쉬고 있어요</b><small>${sentences(errorText(me)).map(esc).join('<br>')}</small></div></div>${stopBtn(me, busy)}</section>`);
