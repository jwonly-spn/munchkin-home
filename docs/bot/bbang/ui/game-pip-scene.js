// 놀이 작은 창의 그림에 넘길 값(2026-12-22). 엔진 답을 그림(ui/play-scenes/)이 받는 이름으로 옮기기만 해요.
//  지나가는 순간(탈락 한 발 · 정답 공개 · 방금 뽑힘)은 앞 모습과 비교해 한 번만 넘기고, 잠깐 뒤 지금 모습으로 돌아와요.
//  m: 그 판이 사는 동안의 기억. m.fresh 면 처음 읽은 것이라 이미 지난 순간은 다시 보여 주지 않아요. 돌려준 hold 는 이 모습을 유지할 때까지예요.
const has=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!=null));
export const SHOT_MS=1900,SHOW_MS=3500,DRAW_MS=1800;
const people=list=>(list||[]).slice(0,10);

export const scenes={
 typing({race:g,raceLast:l}){
  if(g)return has({step:g.phase,sentence:g.sentence,round:g.round,rounds:g.rounds,one:g.one,secondsLeft:g.secondsLeft??g.nextIn,winners:people(g.winners),roundWinner:g.roundWinner});
  return l&&has({step:'done',one:l.one,rounds:l.rounds,winners:people(l.winners),roundWinner:l.winners?.[0]?{nickname:l.winners[0].nickname}:null});
 },
 ox({active:g,last:l},m,now){
  if(g){
   const base={round:g.round,total:g.total||null,players:g.players,survivors:g.survivors,split:g.split&&{O:{names:g.split.O.names},X:{names:g.split.X.names}}};
   if(g.phase==='ask'){m.question=g.question;m.shown=null;return has({...base,step:'ask',question:g.question,secondsLeft:g.secondsLeft,answered:g.answered});}
   const over=g.rounds?.at(-1);
   if(!over)return has({...base,step:'wait',nextIn:g.nextIn});
   // 답을 받은 뒤 엔진의 question 은 다음 문제라 넘기지 않아요.
   if(m.shown!==over.n){m.shown=over.n;m.until=m.fresh?0:now+SHOW_MS;}
   const wait=g.nextIn!=null&&now>=m.until;
   return has({...base,step:wait?'wait':'result',question:g.over?.question||m.question||'',answer:over.answer,nextIn:g.nextIn,names:people(g.names)});
  }
  return l&&has({step:'done',total:l.total,players:l.players,survivors:l.survivors,names:people(l.names)});
 },
 russian({russian:g},m,now){
  if(!g)return null;
  if(g.seats?.length)m.seats=g.seats;
  if(g.limit)m.limit=g.limit;m.pot=g.total||null; // 건 포인트가 없으면 '0 포인트'를 안 써요.
  const seats=m.seats||[],shot=g.shot;
  if(shot&&shot.id!==m.shot?.id){m.shot=shot;m.until=m.fresh||!m.on?0:now+SHOT_MS;}
  m.on=g.started||!!g.done;
  const players=out=>seats.map(p=>({id:String(p.no),name:p.name,out:p.out||p.no===out,turn:!out&&p.turn}));
  const base=has({limit:m.limit,pot:m.pot});
  if(shot&&now<m.until)return {...base,step:'shot',eventId:shot.id,playerId:String(shot.no),name:shot.name,hit:shot.hit,shots:shot.hit?Math.min(6,(m.shots||0)+1):g.step,players:players(shot.hit?shot.no:null)};
  if(g.started){m.shots=g.step;const turn=seats.find(p=>p.turn);return has({...base,step:'turn',left:g.secondsLeft,shots:g.step,name:turn?.name,playerId:turn&&String(turn.no),players:players()});}
  if(g.count)return {...base,step:'join',players:players()};
  return g.done&&has({...base,step:'done',winner:g.done.winner,pot:g.done.total||null,players:seats.map(p=>({id:String(p.no),name:p.name,out:p.out||p.no===shot?.no}))});
 },
 battle(s,m,now){
  const g=s.match,l=s.local||{},ask=s.incoming?.[0],name=s.name||null;
  if(g){
   m.them=g.them;m.name=name;
   // 비겨서 한 번 더 할 때는 방금 낸 손을 잠깐 보여요.
   if(m.round!=null&&g.round>m.round&&s.hands?.me!=null&&s.hands.them!=null)m.until=now+SHOW_MS;
   m.round=g.round;
   if(now<(m.until||0)&&s.hands)return has({step:'reveal',name,them:g.them,pot:g.pot,result:'draw',hands:{me:s.hands.me,them:s.hands.them}});
   return has({step:g.phase,name,them:g.them,people:g.people,pot:g.pot,themPot:g.themPot,betLeft:g.betLeft,callLeft:g.callLeft,handLeft:g.handLeft,two:g.two,theirTwo:g.theirTwo,mon:g.mon});
  }
  if(ask)return has({step:'incoming',name,from:ask.from,left:ask.left});
  if(l.phase==='accepting'||l.phase==='match')return has({step:'locked',name,them:l.to||m.them});
  if(l.phase&&l.phase!=='idle')return has({step:l.phase==='finding'?'finding':'challenging',name,them:l.to,left:l.left});
  const x=s.log?.[0];
  if(!x)return null;
  const h=s.hands&&s.hands.me!=null&&s.hands.them!=null&&Math.abs(s.hands.at-x.at)<30000&&x.result!=='cancel'?{me:s.hands.me,them:s.hands.them}:null;
  if(m.over!==x.at){m.over=x.at;m.until=m.fresh||!h?0:now+SHOW_MS;}
  return has({step:now<m.until?'reveal':'done',name,them:x.them,pot:x.pot,result:['win','lose','draw'].includes(x.result)?x.result:'cancel',hands:h});
 },
 draw({active:g,last:l},m,now){
  const base=x=>({pool:x.pool,target:x.target,winners:(x.winners||[]).slice(-10),winnerTotal:x.winnerTotal,mode:x.mode});
  if(g){
   if(m.steps!==g.steps){m.steps=g.steps;m.until=m.fresh||!g.steps?0:now+DRAW_MS;}
   return has({...base(g),step:!g.steps?'ready':now<m.until?'draw':'hold',remain:g.remain,nextIn:g.nextIn,lastShown:g.lastShown&&{names:g.lastShown.names}});
  }
  return l&&has({...base(l),step:'done'});
 },
 reaction({reaction:r},m,now){
  if(!r)return null;
  m.until??=m.fresh?0:now+900;
  return {step:now<m.until?'pick':'mission',text:r.text||'소리 리액션'};
 }
};

// 뽑기판: at 까지 열린 칸만 보여요(줄을 서는 동안 나중 칸이 먼저 드러나지 않게).
export function pickScene(b,open){
 const opened=open?Object.fromEntries(Object.entries(b.opened).filter(([no,o])=>o.at<=open.at)):b.opened;
 return has({title:b.title,cells:b.cells,blank:b.blank,opened,openedCount:Object.keys(opened).length,prizeLeft:b.prizeLeft,prizes:b.prizes,
  ...(open?{step:'open',no:open.no,name:open.name}:{step:'live'})});
}
const START={rps:'throw',dice:'roll',lotto:'scratch',fish:'cast',fortune:'open'};
export const SPIN_MS=900,STOP_MS=1700,END_MS=1450;
/** 청취자 명령어 하나를 [{at 시작 뒤 ms, data}] 로. 룰렛만 한 번씩 이어 돌고, 나머지는 그림이 알아서 결과까지 가요. */
export function quickSteps({row:{game,v},id,fast},board=null){
 if(game==='pick')return [{at:0,data:{game,id,fast,...pickScene(board,v)}}];
 if(game!=='roulette')return [{at:0,data:{game,id,fast,step:START[game],...v}}];
 const {results}=v,all=results.length,k=fast?.45:1,steps=[];let at=0;
 for(const round of all<=3&&!fast?results.map((_,i)=>i+1):[all]){
  steps.push({at,data:{game,id,...v,step:'spin',round,results:results.slice(0,round-1)}});at+=SPIN_MS*k;
  steps.push({at,data:{game,id,...v,step:'stop',round,results:results.slice(0,round)}});at+=STOP_MS*k;
 }
 steps.push({at,data:{game,id,...v,step:'done',round:all}});
 return steps;
}
