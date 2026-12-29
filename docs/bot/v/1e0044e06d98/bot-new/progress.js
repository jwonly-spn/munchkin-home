import {btn,esc,fmt,icon} from './ui.js';
import {clock,runningLine} from '../games-ui.js';

// 방송마다 제공되는 정보가 다르다. 채팅 인원으로 참가자나 남은 시간을 추정하지 않는다.
function stage({label,time,title,detail,content='',count,people=[],controls=''}){
 const names=people.filter(Boolean).map(name=>'<span class="participant">'+esc(name)+'</span>').join('');
 return '<div class="roundStage">'+
  '<div class="between roundTop"><b>'+esc(label)+'</b>'+(time==null?'':'<strong class="accent">'+icon('Timer')+esc(clock(time))+'</strong>')+'</div>'+
  '<div class="roundQuestion"><h1>'+esc(title)+'</h1>'+(detail?'<p>'+esc(detail)+'</p>':'')+content+'</div>'+
  (count||names?'<div class="roundPeople"><b>'+esc(count)+'</b><div class="row wrap">'+names+'</div></div>':'')+
  (controls?'<div class="row roundControls">'+controls+'</div>':'')+'</div>';
}
const pair=(a,b)=>'<div class="roundPair"><b>'+esc(a)+'</b><b>'+esc(b)+'</b></div>';
const action=(k,t,i)=>btn(k,t,i,'soft');
const number=(a,b)=>'문제 '+a+' / '+b;
export function progress(id,{state:d,room}){
 const a=d.active,b=d.current;
 if(['chosung','updown'].includes(id)&&a?.kind===id){
  const winners=a.winners||a.scores||[];
  return stage({label:number(a.round,a.rounds),time:a.secondsLeft??a.nextIn,title:runningLine(a).v,
   detail:a.answer!=null?'정답　'+a.answer:id==='updown'?'추측 '+fmt(a.tries)+'번':a.hints?'힌트 공개 중':a.label||'어떤 낱말일까요?',
   count:winners.length?'정답자 '+winners.length+'명':'정답을 기다려요.',
   people:winners.map(w=>w.nickname+'　'+fmt(w.count??w.score)+'문제 정답')});
 }
 if(id==='ox'&&a)return stage({label:number(a.showing??a.round,a.total),time:a.secondsLeft??a.nextIn,
  title:a.question?.q||a.question||a.q,detail:'응답 '+fmt(a.answered)+'명',content:pair('O','X'),
  count:a.survivors!=null?'생존 '+fmt(a.survivors)+'명':'참여 '+fmt(a.players)+'명',people:a.names});
 if(id==='balance'&&a)return stage({label:'투표',time:a.secondsLeft,title:a.q||'어느 쪽을 고를까요?',
  content:pair(a.a+'　'+fmt(a.votes[0])+'표',a.b+'　'+fmt(a.votes[1])+'표'),count:'참여 '+fmt(a.voters??a.votes[0]+a.votes[1])+'명'});
 if(id==='lucky'&&a)return stage({label:'럭키 드로우',time:a.nextIn,title:fmt(a.remain)+'명 남음',
  detail:'당첨 '+a.winners.length+' / '+fmt(a.target)+'명',count:'참여 '+fmt(a.pool)+'명',people:a.winners});
 if(id==='auction'&&b)return stage({label:b.status==='interrupted'?'일시 정지':'입찰 중',time:Math.ceil(b.leftMs/1000),
  title:b.item,detail:'다음 입찰 '+fmt(b.next)+'포인트',count:'입찰 '+fmt(b.bidCount)+'회',
  people:b.high?[b.high.nickname+'　'+fmt(b.high.amount)+'포인트']:[]});
 if(id==='gauge'&&b?.status==='live')return stage({label:b.title||'하트 게이지',title:fmt(b.progress)+' / '+fmt(b.goal),
  content:'<progress max="100" value="'+Number(b.percent||0)+'"></progress>',count:'참여 '+fmt(b.senders)+'명',
  people:b.people?.map(p=>p.nickname+'　'+fmt(p.hearts)+'개')});
 if(id==='teams'&&b)return stage({label:'팀대항전',title:b.teams.map(t=>t.name+' '+fmt(t.score)).join('　:　'),
  count:'참여 '+fmt(b.people)+'명',people:b.teams.flatMap(t=>(t.top||[]).map(p=>t.name+' · '+p.nickname+' '+fmt(p.score)+'점'))});
 if(id==='battle'&&(d.match||['finding','challenging'].includes(d.local?.phase))){
  const m=d.match;
  return stage({label:m?'대결 '+m.round+' / '+m.rounds:'방 대항전',time:m?.betLeft??m?.callLeft??m?.handLeft,
   title:m?m.them+'님 방과 대결':d.notice?.message||'상대를 찾고 있어요.',
   count:m?.people!=null?'참여 '+fmt(m.people)+'명':'',people:[m?.rep?.nickname],controls:action('edit','대표팀과 대결 관리','Swords')});
 }
 if(id==='pick'&&d.board?.state==='live'){
  const p=d.board;
  return stage({label:p.title,title:fmt(p.left)+'칸 남음',count:fmt(p.openedCount)+'칸 열림',
   content:'<div class="pickGrid">'+Array.from({length:p.cells},(_,i)=>'<div class="'+(p.opened?.[i+1]?'opened':'')+'">'+(i+1)+'</div>').join('')+'</div>',
   people:p.tickets?.filter(t=>t.used).map(t=>t.name),controls:action('edit','판 관리','Grid3X3')});
 }
 if(id==='typing'&&room.typing)return stage({label:'따라 쓸 문장',title:room.typing,controls:action('typingEnd','끝내기','Square')});
 if(id==='bid'&&room.bidTitle)return stage({label:'후원 경매',title:room.bidTitle,count:'참여 '+room.progress.bid.length+'명',people:room.progress.bid,
  controls:action('bidCancel','취소','X')+action('bidEnd','종료','Square')});
 if(id==='russian'&&room.russian.started)return stage({label:'러시안 룰렛',title:fmt(room.russian.total)+'포인트',
  count:'참여 '+fmt(room.russian.count)+'명',people:room.russian.rows,controls:action('refund','중단하고 돌려주기','Square')});
 return '';
}
