import {settle} from '../ui/motion.js';
import {esc} from '../ui/common.js';

function songsView({pick,header,btn,glyph,fieldset,tab,state}){
 const back=btn('home','놀이','back','plain');
 header('신청곡','신청을 받고 다음에 들을 곡을 정해요.',back+
   [['queue','대기 목록'],['history','지난 곡'],['settings','신청 설정']].map(([id,text])=>btn('tab:'+id,text,'','plain',`aria-pressed="${tab===id}"`)).join(''),btn('accept','','','soft'),'<small class="saved" role="status">자동 저장됨</small>'+btn('back','되돌리기','undo','plain',state.playing?'':'disabled'));
 pick('.pBody').innerHTML=`<div class="pPair pMusic">
   <section class="pane">${tab==='settings'?`<div class="pStack"><h2>신청 설정</h2>${fieldset()}${btn('save','저장하기','','primary')}</div>`:
    `<div class="between"><h2 tabindex="-1">${tab==='history'?'지난 곡':'기다리는 곡'}　<small id="pTotal"></small></h2>
    <label class="row pSearch">${glyph('Search')}<input type="search" aria-label="곡이나 신청자 검색" placeholder="곡이나 신청자 검색"></label></div>
    ${tab==='queue'?'<span class="pOrder">번호순으로 재생해요. 끌거나 Alt + ↑ ↓ 로 순서를 바꿔요.</span>':''}
    <div class="pQueue"></div>${btn('insert','신청곡 넣기','Plus')}`}</section>
   <section class="pane pNow"><h2 class="row">${glyph('music')} 지금 곡</h2><div id="pTrack"></div></section></div>`;
}
const duration=sec=>sec?`${Math.floor(sec/60)}:${String(Math.floor(sec%60)).padStart(2,'0')}`:'';
function putQueue({pick,state:q,tab,btn,icon,glyph}){
 const set=(sel,html)=>{
  const el=pick(sel);
  if(el&&el.dataset.signature!==html){
   const focus=el.contains(document.activeElement)&&document.activeElement.dataset.act;
   const id=el.contains(document.activeElement)&&document.activeElement.dataset.song;
   el.innerHTML=html;
   for(const img of el.querySelectorAll('.pCover img')){img.onload=()=>img.hidden=false;img.onerror=()=>img.remove();img.hidden=!img.naturalWidth;}el.dataset.signature=html;
   if(focus||id)[...el.querySelectorAll('[data-act],[data-song]')].find(n=>focus?n.dataset.act===focus:n.dataset.song===id)?.focus({preventScroll:true});
  }
 };
 const accepting=q.enabled&&q.open;
 pick('[data-act="back"]').disabled=!q.playing;
 set('[data-act="accept"]',`<span class="${accepting?'ok':'quiet'}">●</span>${glyph(accepting?'pause':'start')}${accepting?'신청 받는 중':'신청 받기'}`);
 const query=pick('input[type=search]')?.value.toLowerCase().trim();
 const badge=x=>`<span class="pCover">${glyph('music')}${/^[a-zA-Z0-9_-]{11}$/.test(x?.coverId)?`<img alt="" referrerpolicy="no-referrer" src="https://i.ytimg.com/vi/${x.coverId}/mqdefault.jpg">`:''}</span>`;
 const history=tab==='history';
 const source=history?q.history:q.waiting;
 const rows=source.filter(x=>!query||[x.title,x.artist,x.nickname].some(t=>t?.toLowerCase().includes(query)));
 set('#pTotal',query?rows.length+' / '+source.length+'곡':rows.length+'곡');
 set('.pQueue',rows.map(x=>`<div class="row pSong" data-song="${esc(x.id)}" tabindex="0" draggable="${!history}" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown">
  ${history?'':'<span class="position" aria-label="'+esc(x.pos)+'번째">'+esc(x.pos)+'</span>'}${badge(x)}<div class="grow"><b>${esc(x.title)}</b>
  <small>${esc(x.artist)}　${esc(x.nickname)}님 신청 ${x.boost?.amount?`· ${x.boost.amount} P`:''}</small></div>
  <small>${duration(x.yt?.sec)}</small>${history?btn('restore:'+x.id,'다시 넣기'):`
   ${icon('up:'+x.id,'위로','up',x.pos===1?'disabled':'')}${icon('down:'+x.id,'아래로','down',x.pos===q.waiting.length?'disabled':'')}${icon('remove:'+x.id,'지우기','X')}`}</div>`).join('')||`<p class="quiet">${query?'검색 결과가 없어요. '+btn('clearSong','검색 지우기'):history?'지난 곡이 없어요.':'기다리는 곡이 없어요.'}</p>`);
 const now=q.playing,next=q.waiting[0],yt=q.yt||{};
 const error=!q.running?'방송 시작 대기':!yt.on||yt.serverOff?'자동 재생이 꺼져 있어요.':yt.stuck||yt.playerGone?'재생하지 못했어요.':yt.broken||['failed','none'].includes(now?.yt?.state)?'영상을 찾지 못했어요.':now?.yt?.state==='searching'?'영상 찾는 중':'';
 set('#pTrack',`<div class="pAlbum">${badge(now)}
  ${now?`<h2>${esc(now.title)}</h2><small>${esc(now.artist)}　${duration(now.yt?.sec)}</small><p>${esc(now.nickname)}님 신청</p>`:'<p>지금 곡이 없어요.</p>'}
  ${error?`<p role="status">${error}</p>`:''}</div>
  <div class="row">${yt.on||yt.stuck?btn('pause',yt.paused||yt.stuck?'다시 틀기':'멈추기',yt.paused||yt.stuck?'start':'pause'):''}
  ${btn('next',now?'다음 곡':!q.running?'첫 곡 준비':!yt.on||yt.paused||yt.stuck?'현재 곡으로':'틀기',now?'next':'start','primary grow',!now&&!next?'disabled':'')}</div>
  ${yt.on&&['failed','none'].includes(now?.yt?.state)?btn('retry:'+now.id,'다시 찾기','Refresh13','plain'):''}
  ${yt.on&&now?.yt?.state==='found'&&!now.yt.link?btn('other:'+now.id,'다른 영상','Refresh13','plain'):''}
  ${next?`<div class="row pNext">${badge(next)}<div class="grow"><small>다음 곡</small><b>${esc(next.title)}</b><small>${esc(next.artist)}　${esc(next.nickname)}님 신청</small></div></div>`:''}
  <small>${accepting?esc(q.settings.cmd)+' 가수 - 제목':'지금은 신청을 받지 않아요.'}</small>`);
  const track=pick('#pTrack');
  if(track){
    const current=String(now?.id??'');
    if(current&&track.dataset.current!==undefined&&track.dataset.current!==current)settle(pick('#pTrack .pAlbum .pCover'),160);
    track.dataset.current=current;
  }
}

export {songsView,putQueue};
