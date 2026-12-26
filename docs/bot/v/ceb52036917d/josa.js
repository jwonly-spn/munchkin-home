// 받침 보고 조사 고르기(2026-12-12 사용성 점검 18번 — "‘먼치킨’을(를)" 대신 "‘먼치킨’을").
// bot-shell.js 의 josa() 와 같은 규칙이지만 화면 틀(bot-shell)을 통째로 불러오지 않으려고 따로 둔다(고장 찾기·시작 전 점검·실험실은 가볍게).
// josa('먼치킨','을','를') → '을' · josa('봇이름','이','가') → '이' · 한글이 아니면(영문·숫자 끝) 예전처럼 '을(를)'.
// 'ㄹ' 받침 + (으)로 는 '로'(서울로) — withB '으로' 일 때만 따로 본다.
export function josa(word, withB, withoutB) {
  const s = String(word ?? '').trim().replace(/["'’”)\]]+$/, '');
  const c = s.slice(-1).charCodeAt(0);
  if (!(c >= 0xAC00 && c <= 0xD7A3)) return withB === '이' ? '이(가)' : withB + '(' + withoutB + ')';
  const jong = (c - 0xAC00) % 28;
  if (withB === '으로' && jong === 8) return withoutB;
  return jong ? withB : withoutB;
}
