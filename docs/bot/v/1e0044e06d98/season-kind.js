// 키우기 시즌 2(12월)가 끝나면 냥도 끝나요(2026-12-28 전체 검사): 1월부터는 엔진이 냥 보상을 주지 못해 정답자 · 이긴 팀이 아무것도 받지 못했어요.
//  그래서 새로 고르는 칸에서는 냥을 빼고, 이미 골라 둔 냥은 조용히 바꾸지 않고 "못 줘요"라고 적어 그대로 보여요.
//  화면만 가르는 용도라 이 기기 시계로 봐요(주고 안 주고는 엔진이 정해요). 날짜는 kiugi/season3.mjs 의 START 와 같아야 해요(시험이 견줘요).
export const SEASON3_FROM = Date.parse('2027-01-01T00:00:00+09:00');
export const nyangOpen = (now = Date.now()) => now < SEASON3_FROM;
export const NYANG_GONE = '냥 (이제 못 줘요)';
// 보상 고르기 목록(이름 · [이름, 글, …] · {이름: 글})에서 냥을 빼요. used 가 참이면(이미 골라 둠) 남기고 글만 바꿔요.
export function rewardChoices(list, used = false, now = Date.now()) {
  if (nyangOpen(now)) return list;
  if (!Array.isArray(list)) return Object.fromEntries(Object.entries(list).filter(([k]) => k !== 'nyang' || used).map(([k, v]) => [k, k === 'nyang' ? NYANG_GONE : v]));
  const id = (x) => (Array.isArray(x) ? x[0] : x);
  return list.filter((x) => id(x) !== 'nyang' || used).map((x) => (Array.isArray(x) && x[0] === 'nyang' ? [x[0], NYANG_GONE, ...x.slice(2)] : x));
}
