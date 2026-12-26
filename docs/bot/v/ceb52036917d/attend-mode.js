// 출석 규칙 날짜 갈래(화면 쪽 — 봇 쪽은 src/bot/attend-rule.mjs): 정한 날 전의 PC 는 공개된 0.24.12 의 출석 글을, 그 뒤는 "오늘 출석만" 글을 보여 준다.
//  화면 글만 가르는 용도라 이 PC 시계로 본다(진짜 규칙은 봇이 서버 시각으로 정한다). 이 날짜는 attend-rule.mjs 의 ATTEND_NEW_FROM 과 같아야 한다(시험이 견준다).
export const ATTEND_NEW_FROM = Date.parse('2027-01-01T00:00:00+09:00');
// 시험·미리 보기에서 globalThis.JL_ATTEND_MODE = 'old' | 'new' 로 고정할 수 있다.
// 이 PC 의 화면(127.0.0.1·localhost·[::1])만 날짜로 가른다 — 휴대폰 웹 화면은 휴대폰 시계로 옛 글을 보이지 않게 늘 새 글.
const onPc = () => { const h = globalThis.location?.hostname; return h === undefined || h === '' || h === '127.0.0.1' || h === 'localhost' || h === '[::1]' || h === '::1'; };
export const attendOld = (now = Date.now()) => (globalThis.JL_ATTEND_MODE === 'old' ? true : globalThis.JL_ATTEND_MODE === 'new' ? false : onPc() && now < ATTEND_NEW_FROM);
