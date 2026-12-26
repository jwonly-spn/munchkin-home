// 따로 만든 장면이 없는 놀이(초성 퀴즈 · 업다운 · 밸런스 · 캐치마인드 · 팀 대항전 · 경매)도 같은 바탕과 제목 글씨로 보여요.
//  그림은 놀이 목록 그림(88×55)이고, 문제나 점수는 그 아래 크게 써요. 움직임은 없어요.
import {gamePic} from './game-pics.js';
let added=null;
export function addWords(P){
 if(!P?.art?.define||added===P)return P;
 const {define,lines,footer}=P.art;
 define('words','show',s=>({title:s.title,foot:footer(s.sub||'','accent',13),
  body:'<clipPath id="gp-pic"><rect x="114" y="34" width="88" height="55" rx="8"/></clipPath><g clip-path="url(#gp-pic)">'+gamePic(s.pic,'pip').replace('<svg ','<svg x="114" y="34" width="88" height="55" ')+'</g>'+lines(158,115,s.main,286,20,2)}));
 added=P;
 return P;
}
