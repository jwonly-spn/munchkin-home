// 냥은 키우기 시즌 2 가 끝나는 2027년 1월 1일 0시에 모두 사라져요(2026-12-30 지원 님 "냥 자체가 전부 사라져"). 놀이 상품은 같은 수의 포인트로 이어져요.
//  화면은 어디에도 냥을 보이지 않아요. 모아 둔 냥 기록은 지우지 않고 그대로 둬요. 주고 안 주고는 엔진이 정해요(src/bot/kiugi/nyang-end.mjs).
//  시계: 엔진이 알려 준 때(setServerNow)가 있으면 그것을, 없으면 이 기기 시계를 봐요. 날짜는 kiugi/season3.mjs 의 START 와 같아야 해요(시험이 견줘요).
export const SEASON3_FROM = Date.parse('2027-01-01T00:00:00+09:00');
let shift = 0;
// 엔진 시계(ms). 이 기기 시계가 틀려도 엔진과 같은 때에 바뀌어요.
let timer, open = Date.now() < SEASON3_FROM;
function checkSeason() {
  const left = SEASON3_FROM - (Date.now() + shift);
  if (open !== (left > 0)) {
    open = left > 0;
    for (const el of globalThis.document?.querySelectorAll?.('.reward-picker') || []) el.dispatchEvent(new Event('reward-season'));
  }
  clearTimeout(timer);
  if (globalThis.document && left > 0 && left <= 2147483647) timer = setTimeout(checkSeason, left);
}
export const setServerNow = (t, now = Date.now()) => {
  if (Number.isFinite(t) && t > 0) { shift = t - now; checkSeason(); }
};
export const nyangOpen = (now = Date.now() + shift) => now < SEASON3_FROM;
// 보상 고르기 목록(이름 · [이름, 글, …] · {이름: 글})에서 냥을 빼요. 포인트가 없던 목록은 냥 자리에 포인트를 넣어요.
export function rewardChoices(list, now) {
  if (nyangOpen(now)) return list;
  if (!Array.isArray(list)) return Object.fromEntries(Object.entries(list).filter(([k]) => k !== 'nyang'));
  const id = (x) => (Array.isArray(x) ? x[0] : x), swap = !list.some((x) => id(x) === 'points');
  return list.flatMap((x) => (id(x) !== 'nyang' ? [x] : swap && !Array.isArray(x) ? ['points'] : []));
}
