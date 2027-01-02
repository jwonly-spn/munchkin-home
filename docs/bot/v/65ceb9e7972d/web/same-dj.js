// 기록을 쌓은 스푼 계정과 다른 계정을 연결해 막혔을 때의 [이 계정이 맞아요](12/23). 같은 DJ가 계정을 바꾼 경우예요.
//  위의 [스푼 다시 연결하기]가 원래 계정으로 돌아가는 길이고, 이것은 지금 계정으로 이어 가는 길이에요(PC 봇의 connect-help.js 와 같은 뜻과 글).
//  누르면 한 번 묻고, [네]일 때만 서버에 알려요. 다른 회원이 쓰는 계정이면 서버가 거절하고 그 까닭이 화면에 나와요.
export const SAME_DJ = '/web/same-dj';
export const SAME_ASK = '이 계정이 맞아요', SAME_YES = '네, 이어서 쌓을게요', SAME_NO = '아니요';
export const SAME_HINT = '계정을 바꿨을 때만 눌러 주세요.';
export const SAME_TEXT = '지금 연결한 계정을 이 기록의 방송 계정으로 정해요. 지금까지의 기록은 그대로 있어요. 지금까지의 기록에 이 계정의 방송을 이어서 쌓을까요?';
const FAIL = '지금은 바꾸지 못했어요. 잠시 뒤 다시 눌러 주세요.';

let asking = false;
/** 막힌 자리면 화면 조각 목록, 아니면 null. ui = {para, button, busy, paint, refresh} (gate.js 것) */
export function sameDj(me, web, {para, button, busy, paint, refresh}) {
  if (me?.spoon?.otherRecords !== true) { asking = false; return null; }
  const ask = (on) => () => { asking = on; paint(true); };
  if (!asking) return [button(SAME_ASK, ask(true), 'g-btn line'), para('g-note', SAME_HINT)];
  const yes = () => busy(async () => {
    const res = await web.call(SAME_DJ, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({confirm: true})});
    asking = false;
    if (!res.ok) { const said = (await res.json().catch(() => null))?.error; throw Error(typeof said === 'string' && said ? said : FAIL); }
    await refresh();
  });
  return [para('g-lead', SAME_TEXT), button(SAME_YES, yes), button(SAME_NO, ask(false), 'g-btn line')];
}
