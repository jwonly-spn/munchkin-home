// 무무 본 창 [주요공지] 단추(2026-12-19 지원 님 "그리고 내가 분명 이전 버전에 공지사항 게시판 만들라고 했는데 왜 없냐?"):
//  0.1.6 에서 만든 단추가 옛 화면(index.html)에만 붙어 12/16 부터의 본 창(bbang)에서는 안 보였다.
//  자리는 왼쪽 메뉴 아래(같은 날 "윗줄말고 아랫줄에 만들어 사용자 이름 나오는곳") — 단추 자체는 shell.js 가 그리고, 여기서는 안 읽은 수만 단다.
//  누르면 창 본문이 공지 게시판(screens/notices.js)으로 넘어간다. 게시판 그리기는 ../../major-notices-ui.js 하나를 같이 쓴다(두 벌 금지).
//  공지는 본체 IPC(preload studioWindow.majorNotices → 'studio:major-notices')가 먼치킨.com 에서 받아 둔 것 — 앱 업데이트 없이 새 글이 보인다.
import {NEWS_TEXT,badgeText,viewOf} from '../../major-notices-ui.js';

export function majorNotices(ctx,{win=globalThis.window,doc=globalThis.document}={}){
  const button=doc?.querySelector('#majorNotices');
  const api=win?.studioWindow;
  if(!button)return null;
  // 본체가 없는 곳(미리 보기 등)에서는 단추를 숨긴다
  if(typeof api?.majorNotices!=='function'){button.hidden=true;return null;}
  let state=viewOf(null);
  const listeners=new Set();
  async function ask(action,id){
    try{state=viewOf(await api.majorNotices(action,id));}
    catch{state={...state,offline:true};}
    paint();
    for(const fn of listeners)try{fn(state);}catch{}
    return state;
  }
  function paint(){
    const t=badgeText(state.unread),badge=button.querySelector('.railBadge');
    badge.textContent=t;badge.hidden=!t;
    button.setAttribute('aria-label',t?`${NEWS_TEXT.button} — ${NEWS_TEXT.unreadSay(state.unread)}`:NEWS_TEXT.button);
  }
  button.addEventListener('click',()=>ctx.onBoard?.()?ctx.leaveNotices?.():ctx.navigate('notices'));
  try{api.onMajorNotices?.(()=>void ask('list'));}catch{}
  // 켤 때 새 글 수만(본체가 받아 둔 것 — 1분 안이면 다시 묻지 않는다)
  void ask('list');
  return {place:paint,ask,state:()=>state,listen(fn){listeners.add(fn);return()=>listeners.delete(fn);}};
}
