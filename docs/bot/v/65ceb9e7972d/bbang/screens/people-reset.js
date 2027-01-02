// 청취자 › 순위 › 애청지수의 초기화 줄(2027-01-02 지원 님 "애청지수 메뉴에도 버튼으로 만들고" · "매달 초기화 옵션도 넣어").
//  data-m-wipe: 먼치킨 모바일은 휴대폰용 창(web/screen/m/frame.js)이 대신 열려요.
import {api} from '../api.js';
import {toggle} from '../ui/common.js';
export const resetRow=(data,btn)=>`<div class="row pWrap pReset">${btn('wipeScores','애청지수 초기화','soft','data-m-wipe="activity"')}${toggle('monthly','매달 1일 0시에 초기화',data.monthly)}</div>
  <small class="pResetNote">${data.monthly?'다음 달 1일 0시에 애청지수가 저절로 지워져요. 통장과 룰렛, 방문 기록은 그대로예요.':'켜 두면 다음 달 1일부터 매달 애청지수가 저절로 지워져요.'}</small>`;
export const wipeScores=async after=>{(await import('../ui/record-wipe.js')).wipeHere(api,{start:'activity',after});};
