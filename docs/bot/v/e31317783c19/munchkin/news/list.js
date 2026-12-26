// 먼치킨 봇 신기능 팝업에 넣을 목록(2026-12-23). 모바일은 같은 모양의 다른 목록을 만들어 써요.
//  id: 본 사람에게 다시 띄우지 않는 이름표. 다음 판에 새 소식을 낼 때 바꾸면 한 번 다시 떠요.
//  on: 이번 판에서 실제로 되는 것만 true. 모두 false 면 팝업이 뜨지 않아요.
//  title · badge · text 는 글로만 넣어요(HTML 을 쓰지 않아요). art 는 art.js 의 그림이에요.
import {screens,floating,live,stock} from './art.js';

export const BOT_NEWS={
  id:'bot-20261223',
  items:[
    {on:true,art:screens,title:'화면이 다섯 가지',text:'심플 화이트부터 달밤 창가까지, 설정에서 마음에 드는 화면을 골라요.'},
    {on:true,art:floating,title:'늘 떠 있는 작은 창',text:'방송이 끝날 때까지 화면 한쪽을 지켜요. 놀이가 열리면 그 안에서 바로 보여요.'},
    {on:true,art:live,title:'새 방송 화면',text:'채팅과 후원, 듣는 사람을 한 화면에서 봐요. 답장도 그 자리에서 보내요.'},
    {on:true,art:stock,title:'냥스피',badge:'PLUS',text:'냥스피가 돌아왔어요. 청취자들이 채팅으로 주식을 사고팔며 놀아요.'}
  ]
};
