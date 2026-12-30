// 먼치킨 봇 신기능 팝업에 넣을 목록(2026-12-23). 모바일은 같은 모양의 다른 목록을 만들어 써요.
//  id: 본 사람에게 다시 띄우지 않는 이름표. 다음 판에 새 소식을 낼 때 바꾸면 한 번 다시 떠요.
//  on: 이번 판에서 실제로 되는 것만 true. 모두 false 면 팝업이 뜨지 않아요.
//  title · badge · text 는 글로만 넣어요(HTML 을 쓰지 않아요). art 는 art.js 의 그림이에요.
//  film: 그림 대신 움직이는 장면을 큰 칸에 그리는 함수(캔버스를 받아요). who: 누가 쓸 수 있는지 한 줄.
import {pinballFilm} from '../../pinball-film.js';

export const BOT_NEWS={
  id:'bot-20261228',
  title:'신기능 업데이트!',
  end:'',
  items:[
    {on:true,film:pinballFilm,title:'핀볼 룰렛',badge:'PLUS',text:'이름을 넣으면 구슬이 굴러가요.\n먼저 골인한 사람이 당첨!\n청취자도 링크로 같이 봐요.',
      who:'해당 기능은 PLUS\u00a0이용자부터 사용하실\u00a0수\u00a0있어요!'}
  ]
};
