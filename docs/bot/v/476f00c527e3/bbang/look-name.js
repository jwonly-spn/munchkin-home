// 이름 뒤 조사 맞추기. named('를') → 무무를 · 먼치킨을
import {look} from './look.js';
export {look};
const PAIRS={를:['을','를'],가:['이','가'],는:['은','는'],와:['과','와'],로:['으로','로'],예요:['이에요','예요']};
// 끝 글자에 받침이 있나. '로'는 ㄹ 받침이면 받침이 없는 것처럼 붙어요(서울로).
export function withJosa(word,josa){
  const pair=PAIRS[josa];if(!pair)return word+josa;
  const code=word.charCodeAt(word.length-1)-0xAC00,end=code>=0&&code<11172?code%28:0;
  return word+pair[end&&!(josa==='로'&&end===8)?0:1];
}
export const named=josa=>withJosa(look.name,josa);
export const has=look.has;
