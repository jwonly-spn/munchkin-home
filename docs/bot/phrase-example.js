// 문구 칸 미리 보기(2026-11-17 UI 검토 B11 — 문구 칸에 {nickname}·{user} 같은 영어 자리표시가 그대로 보여 개발을 모르는 DJ가 지우거나 잘못 고쳤다):
//  칸 아래에 "예: 밤톨님 어서 오세요!"처럼 자리표시를 실제 예시로 풀어 한 줄로 보여 준다.
//  화면에만 보이는 글이다 — 저장되는 문구와 엔진이 받는 자리표시({nickname} 등)는 그대로. 예시 이름은 지어낸 것(밤톨·달무리).
//  같은 뜻의 자리표시는 화면마다 이름이 달라도({nickname}·{user}) 같은 예시로 풀린다.
export const EXAMPLE_VALUES = Object.freeze({
  nickname: '밤톨', user: '밤톨', tag: 'jl-3', count: '100', amount: '300스푼', title: '단골', planLevel: '2',
  host_nickname: '달무리', host_tag: 'jl-1', message: '방송 잘 보고 있어요', result: '4', min: '3', content: '상담 끝',
  date: '12월 25일', month: '12', index: '1', current: '3,000', goal: '10,000', percent: '30', dday: 'D-5',
  rank: '1위 밤톨 · 2위 사탕요정', choice_rank: '1위 밤톨', like_rank: '1위 사탕요정', time_rank: '1위 달무리', fundings: '1. 새 마이크 30%'
});
const SLOT = /\{([a-zA-Z_]+)\}/g;
// 자리표시를 예시로 푼 글. 모르는 자리표시는 한글 이름표(labels)가 있으면 [이름], 없으면 그대로.
export function exampleText(text, {values = EXAMPLE_VALUES, labels = {}} = {}) {
  return String(text ?? '').replace(SLOT, (m, k) => (Object.hasOwn(values, k) ? values[k] : labels[k] ? `[${labels[k]}]` : m));
}
// 칸 아래 한 줄: 자리표시가 든 글일 때만 "예: …"(두 줄까지, 줄은 " / "로 잇는다). 없으면 빈 글.
export function exampleLine(text, opts) {
  const s = String(text ?? '');
  if (!/\{[a-zA-Z_]+\}/.test(s)) return '';
  const lines = s.split('\n').map((l) => l.trim()).filter(Boolean);
  const shown = lines.slice(0, 2).map((l) => exampleText(l, opts)).join(' / ');
  return '예: ' + shown + (lines.length > 2 ? ' …' : '');
}
