// 화면에 있는 값이 누구 것인가(2026-12-24). 회원 · 스푼 계정 · 기록 세대(가져오기 · 되돌리기)가 바뀌면 그 자리에서 모두 버려요.
//  지난 답(bbang/last-answers.js)과 같은 열쇠를 봐요. 방송만 바뀐 것은 같은 사람이라 화면 값은 두고, 지난 답만 버려요.
/** D 의 bot · me 에 새 답을 넣는 순간 열쇠를 봐요. wipe = 화면 값 비우기 */
export function makeOwner({last, D, wipe}) {
  let seen = null, era = 0;
  const look = () => {
    const id = last.check();
    if (id === null || id === seen) return id;
    const was = seen; seen = id;
    if (was !== null && JSON.stringify(JSON.parse(was).slice(0, 3)) !== JSON.stringify(JSON.parse(id).slice(0, 3))) { era++; wipe(); }
    return id;
  };
  for (const key of ['bot', 'me']) { let v = D[key]; Object.defineProperty(D, key, {get: () => v, set(x) { v = x; look(); }, enumerable: true, configurable: true}); }
  return {
    now: look,
    /** 부탁할 때 감싸 두면, 답이 오기 전에 사람이 바뀐 답은 버려요 */
    keep(put) { const mine = era; return (v) => { look(); if (era === mine) put(v); }; }
  };
}
// 읽기만 하는 POST. 나머지 POST 는 무엇을 저장한 것으로 보고 지난 답을 버려요
const READS = /^\/api\/(live-history$|live-sets$|live-bot\/preview|chat\/connect|live-records\?(?:.*&)?action=(?:directory|people|find|status|entryNotes|personLogs|pending|preview|forecast)(?:&|$))/;
/** 저장이 나가면 지난 답을 버려요. 기록을 통째로 바꾸는 일(되돌리기 · 가져오기 · 옮기기)은 기다리던 답까지 버려요 */
export const savesOf = (real, last) => (src, init) => {
  const path = typeof src === 'string' ? src : src?.url || '', post = String(init?.method || src?.method || 'GET').toUpperCase() !== 'GET';
  if (!post || READS.test(path) && !/"days"/.test(String(init?.body || ''))) return real(src, init);
  const drop = () => (/restore|import|migrate|backup|undo/i.test(path) ? last.forget() : last.changed());
  drop();
  return real(src, init).finally(drop);
};
