// 방송 중 화면의 ‘바로 하기’ 단추 표와 방송 시간 글(2026-12-23 live.js 에서 옮김). 이 제품에 없는 기능의 단추는 빼요.
import {has} from '../look-name.js';
export function duration(start) {
  if (!start) return '—';
  const s=Math.max(0,Math.floor((Date.now()-start)/1000));
  return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');
}
export const jobs={
  play:['놀이 시작','Gamepad2'],bg:['배경 바꾸기','Image'],point:['포인트 주기','Coins'],sfx:['효과음','AudioLines'],
  vote:['투표','ReplayPoll'],note:['메모','NotebookPen'],next:['다음 곡','SkipForward'],ticket:['룰렛권','Gift'],
  story:['사연함','NotebookPen'],ban:['채팅 제한','MessageCircle'],stickers:['스티커','Sticker']
};
// 봇은 시안의 여섯 칸(놀이 · 포인트 · 효과음 · 추첨 · 룰렛 · 메모)이 먼저 보여요.
if(!has.air){
  Object.assign(jobs,{play:['놀이 시작','Trophy'],note:['메모','Pencil']});
  const {play,point,sfx,note,...rest}=jobs;
  for(const k of Object.keys(jobs))delete jobs[k];
  Object.assign(jobs,{play,point,sfx,draw:['추첨하기','Crown'],roulette:['룰렛 돌리기','Shuffle'],note},rest);
}
for(const [k,part] of [['bg','backgrounds'],['vote','spoon'],['story','spoon'],['ban','moderate']])if(!has[part])delete jobs[k];
