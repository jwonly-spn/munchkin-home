// 럭키 드로우는 추첨과 한 화면이에요(12/22 지원 님 "합치기"). 즐겨찾기나 옛 연결로 열면 무대가 먼저 보여요.
import {sheet} from './index.js';
import {mount as draw} from './draw.js';

await sheet('draw');
export const mount=(box,kit)=>draw(box,kit,{how:'stage'});
