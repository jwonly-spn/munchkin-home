// 청취자 CSV 읽기(2026-12-23, 가져오기-08). PC 의 app/desktop/record-finder.cjs csv() 와 같은 규칙이에요.
//  뜻이 정해진 열만 받고, 따옴표나 모르는 열이 있으면 짐작하지 않고 거절해요. 한 줄이라도 이상하면 하나도 옮기지 않아요.
export const CSV_COLUMNS = ['tag', 'nickname', 'exp', 'lotto', 'lp', 'chat', 'heart', 'paidHeart'];
const NAMES = new Set(['tag', 'nickname']);
export const CSV_BAD = '청취자 CSV의 열을 알아볼 수 없어요. 첫 줄에 tag와 exp가 있어야 해요.';
const badTag = (t) => !t || t.length > 150 || /[\s\x00-\x1f]/.test(t) || ['constructor', 'prototype', '__proto__'].includes(t);

/** CSV 글 → {고유닉: 기록}. 알아볼 수 없으면 까닭을 말하며 거절 */
export function csvPeople(text) {
  const lines = String(text).replace(/^\uFEFF/, '').trim().split(/\r?\n/), head = (lines.shift() || '').split(',').map((v) => v.trim());
  if (!head.includes('tag') || !head.includes('exp') || head.some((k) => !CSV_COLUMNS.includes(k)) || new Set(head).size !== head.length || String(text).includes('"')) throw Error(CSV_BAD);
  if (!lines.length) throw Error('CSV에 청취자가 없어요.');
  const users = Object.create(null), seen = new Set();
  lines.forEach((line, n) => {
    const v = line.split(',').map((x) => x.trim()), user = {}, no = () => Error(`CSV의 ${n + 2}번째 줄을 확인해 주세요. 숫자나 고유닉이 맞지 않아요.`);
    if (v.length !== head.length) throw no();
    head.forEach((k, i) => {
      if (NAMES.has(k)) user[k] = v[i];
      else if (/^\d+$/.test(v[i]) && Number.isSafeInteger(Number(v[i]))) user[k] = Number(v[i]);
      else throw no();
    });
    const tag = String(user.tag).replace(/^@/, '').toLowerCase();
    if (badTag(tag) || seen.has(tag)) throw no();
    seen.add(tag); users[user.tag] = user;
  });
  return users;
}
