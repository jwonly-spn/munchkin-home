// 주요공지 게시판 화면(2026-12-19 지원 님 "아니 주요공지는 게시판 처럼해 공지사항 버튼 누르면 공지 게시판으로 가는거야."):
//  윗줄 [‹ 돌아가기](왼쪽 아래 [주요공지]는 눌린 모양) → 목록 표(번호 · 제목 · 날짜, 중요 맨 위) → 글 보기(윗글·아랫글 · [목록]). Esc 는 글 보기 → 목록 → 돌아가기.
//  그리기는 ../../major-notices-ui.js 의 createBoard 하나(옛 송출 창과 같은 것). 방송은 뒤에서 그대로 돈다.
import {createBoard,NEWS_TEXT,BACK} from '../../major-notices-ui.js';
import {look} from '../look-name.js';

export const NOTICES_LEAVE='돌아가기';

export function notices(ctx){
  const {root}=ctx,store=ctx.notices;
  root.id='mumuNotices';
  root.innerHTML=`<header class="between"><button type="button" class="plain mk-board-leave">${BACK}<span></span></button></header>
    <div class="mk-board-main" aria-live="polite"></div>`;
  root.querySelector('.mk-board-leave span').textContent=NOTICES_LEAVE;
  root.setAttribute('aria-label',NEWS_TEXT.title);
  const main=root.querySelector('.mk-board-main');
  if(!store){
    main.innerHTML='<p class="mk-board-state"></p>';
    main.firstChild.textContent=NEWS_TEXT.failed;
  }
  const board=store&&createBoard({doc:root.ownerDocument,ask:store.ask,current:store.state,lead:look.id==='munchkin'?NEWS_TEXT.botLead:NEWS_TEXT.lead});
  root.querySelector('.mk-board-leave').onclick=()=>ctx.leaveNotices();
  const onKey=e=>{
    if(e.key!=='Escape'||e.defaultPrevented||root.ownerDocument.querySelector('dialog[open]'))return;
    e.preventDefault();
    if(!board?.back())ctx.leaveNotices();
  };
  root.ownerDocument.addEventListener('keydown',onKey);
  const stop=store?.listen(()=>board.changed());
  if(board){void board.load(main);}
  root.querySelector('.mk-board-leave').focus({preventScroll:true});
  store?.place();
  return {board,dispose(){root.ownerDocument.removeEventListener('keydown',onKey);stop?.();}};
}
