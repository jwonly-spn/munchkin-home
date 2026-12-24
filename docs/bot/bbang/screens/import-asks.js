// '청취자 기록 확인' 창을 열어 둔 채 청취자가 !기록찾기 로 신청·취소하거나 기록이 이어지면(엔진 recordAsks 가 오르면) 목록만 다시 받아요
//  (2026-12-22 지원 님 "고쳐 줘"). import.js 의 open() 이 부르고, 목록 화면이 떠 있는지(list)와 목록을 받은 때(loaded)만 알려 줘요.
//  화면이 1초마다 이미 읽는 봇 상태만 보고, 번호가 바뀐 때만 엔진에 묻어요(신청이 몰려도 3초에 한 번까지). 고른 사람 · 검색 · 탭 · 스크롤 · 펼친 칸 · 포커스는 그대로 둬요.
//  상세·확인 화면에 있거나 다른 일을 하는 중이면 기다렸다가 목록으로 돌아온 뒤 받아요. 실패하면 10초 뒤 다시 해요.
//  방송 중에는 채팅 포인트로 장부가 바뀌어 줄 번호표(candidate)가 매번 달라요. 그래서 봇 기록의 고유닉·봇 번호가 딱 한 줄로 맞을 때만 같은 줄로 봐요.
import {$} from '../ui/common.js';

const number=n=>Number(n).toLocaleString('ko-KR');
const rowKey=r=>r&&r.tag?[r.tag,r.botNumber||'',r.number||''].join('|'):null;
const fits=(r,to)=>r.selectable&&r.matches[0]?.number===to||r.pickable&&r.matches.some(m=>m.number===to&&!m.assigned);

// view: 창의 지금 값(rows · visitors · chosen · busy)과 바꾸는 길(update · showList · empty).
export function watchAsks({ctx,box,body,notice,call,valid,view}){
 let seen=0,at=Infinity,onList=false,retry=0,last=0;
 function samePick(previous){
  const rows=view.rows,exact=rows.findIndex(r=>r.candidate===previous.candidate);
  if(exact>=0)return exact;
  const same=previous.key==null?[]:rows.flatMap((r,n)=>rowKey(r)===previous.key?[n]:[]);
  return same.length===1?same[0]:-1;
 }
 async function refresh(){
  view.busy=true;last=Date.now();
  try{
   const pending=await call('pending');
   if(!valid()||!onList)return;
   const found=(await call('people')).rows;
   if(!valid()||!onList)return;
   // 받는 사이에 DJ가 새로 고른 사람·펼친 칸·포커스도 남기려고, 바꾸기 바로 전의 화면 모습을 읽어요.
   const rows=view.rows,chosen=view.chosen;
   const keep=[...chosen].map(([i,to])=>({candidate:rows[i]?.candidate,key:rowKey(rows[i]),to}));
   const before=view.visitors.filter(p=>p.requested).length,top=box.scrollTop,inner=$('.pairList',body)?.scrollTop||0;
   const opened=!!$('.reunion details',body)?.open,active=document.activeElement;
   const typing=!!active?.matches?.('.reunion input[type=search]')&&body.contains(active);
   const spot=active&&body.contains(active)&&active.closest?.('[data-pick],[data-choose]');
   const focusRow=spot?Number(spot.dataset.pick??spot.dataset.choose):null;
   const focus=spot?{candidate:rows[focusRow]?.candidate,key:rowKey(rows[focusRow]),to:spot.dataset.to}:null;
   view.update(pending,found);loaded(pending);
   chosen.clear();
   let dropped=0;
   for(const pick of keep){
    const i=samePick(pick),r=view.rows[i];
    if(r&&!chosen.has(i)&&![...chosen.values()].includes(pick.to)&&fits(r,pick.to))chosen.set(i,pick.to);else dropped++;
   }
   if(!view.rows.length){view.empty();return;}
   view.showList();
   const details=$('.reunion details',body);if(details&&opened)details.open=true;
   box.scrollTop=top;
   const list=$('.pairList',body);if(list)list.scrollTop=inner;
   const search=$('.reunion input[type=search]',body);
   if(typing&&search){search.focus({preventScroll:true});search.setSelectionRange(search.value.length,search.value.length);}
   else if(focus){
    const i=samePick(focus);
    const el=i<0?null:focus.to!=null?$('[data-choose="'+i+'"][data-to="'+focus.to+'"]',body):$('[data-pick="'+i+'"]',body);
    el?.focus({preventScroll:true});
   }
   const after=view.visitors.filter(p=>p.requested).length;
   notice.innerHTML=(after>before?'새 신청이 들어와 목록을 새로 고쳤어요.':'신청이 바뀌어 목록을 새로 고쳤어요.')+
    (dropped?'<br>고른 사람 중 '+number(dropped)+'명은 후보가 바뀌어 선택을 풀었어요.':'');
  }catch{retry=Date.now()+10000;}
  finally{view.busy=false;}
 }
 function loaded(pending){seen=Number(pending.asks)||0;at=Date.now();}
 //  목록을 받은 뒤에 물은 상태(stateAt>at)만 믿어요. 엔진이 다시 켜져 번호가 0부터 다시 세져도 다르면 받아요.
 //  화면의 ctx 는 연 때의 사본이라 새 상태는 ctx.current() 로 읽어요.
 const watch=setInterval(()=>{
  if(!valid()){clearInterval(watch);return;}
  const now=ctx.current?.()||ctx,count=now.bot?.recordAsks;
  if(onList&&!view.busy&&Date.now()>=retry&&Date.now()-last>=3000&&Number.isInteger(count)&&count!==seen&&now.stateAt>at)void refresh();
 },1000);
 box.addEventListener('close',()=>clearInterval(watch),{once:true});
 return {list(on){onList=on;},loaded};
}
