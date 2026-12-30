// 놀이 작은 창에 보일 것(2026-12-22). 그리지 않고, 엔진 답에서 DJ가 방송 중 볼 것만 골라요.
//  단추: sure 한 번 더 묻기 · now 보고 있는 단계에서만 듣기(엔진이 step 으로 다시 본다)
//  read(답) → {phase 지금 상태, left 남은 초, main 가장 큰 글, sub 그 아래 한 줄, sides 두 편 점수, rows 사람 줄, actions 단추, done 끝남}
//  아직 읽을 판이 없으면 null 이에요(앞에 보이던 것을 그대로 둬요).
const num=n=>(Number(n)||0).toLocaleString('ko-KR');
// 핀볼 룰렛: 누가 당첨인지 한 줄로
const goal=(places,last)=>places?.length?places.length>4?`${places.slice(0,3).join(' · ')}등 외 ${places.length-3}개`:places.join(' · ')+'등이 당첨':last?'꼴찌 도착이 당첨':'먼저 도착이 당첨';
const who=r=>r.wins?.length>1?`${r.wins[0].place}등 ${r.wins[0].name} 외 ${r.wins.length-1}명`:r.wins?.[0]?.place?`${r.wins[0].place}등 ${r.win}`:r.win;
const sec=ms=>(Math.max(0,Number(ms)||0)/1000).toFixed(1)+'초';
const HANDS=['가위','바위','보'];
const stop=(label='끝내기')=>({op:'stop',label,sure:true});
const run=(name,args)=>['f/playroom/run',{name,...(args?{args}:{})}];
const winners=list=>(list||[]).slice(0,3).map(w=>({name:w.nickname,value:num(w.count)+'문장'}));

export const GAMES={
 typing:{name:'타자 대결',path:'f/playroom/state',
  read({race:g,raceLast:l}){
   if(g){
    const won=g.phase==='between'?g.roundWinner:null;
    return {phase:g.one?'한 문장':`${num(g.round)} / ${num(g.rounds)}`,left:g.secondsLeft??g.nextIn,main:won?won.nickname:g.sentence,
     sub:won?sec(won.ms)+' 만에 쳤어요':g.phase==='between'?'아무도 못 쳤어요':'먼저 똑같이 치면 이겨요',rows:winners(g.winners),actions:[stop()]};
   }
   if(l)return {done:true,phase:'끝났어요',main:l.winners[0]?.nickname||'이긴 사람이 없어요',sub:l.winners[0]?`${num(l.winners[0].count)}문장으로 1등`:'',rows:winners(l.winners).slice(1)};
  },
  act:()=>run('!타자',['종료'])},
 ox:{name:'OX 퀴즈',path:'f/ox/state',
  read({active:g,last:l}){
   if(g){
    // 문제를 푸는 동안에는 정답을 안 보여요(큰 화면도 [정답 보기]를 눌러야 나와요). 답을 받은 뒤 엔진의 question·answer 는 다음 문제 것이라, 방금 문제의 정답은 rounds 에서 읽어요.
    const ask=g.phase==='ask',right=ask?null:g.rounds.at(-1)?.answer;
    return {step:g.round+':'+g.phase,phase:g.total?`${num(g.round)} / ${num(g.total)}`:num(g.round)+'번째',left:g.secondsLeft??g.nextIn,main:ask?g.question:right?'정답은 '+right:'곧 시작해요',
     sides:g.split?[{name:'O',value:num(g.split.O.count)+'명',win:!ask&&right==='O'},{name:'X',value:num(g.split.X.count)+'명',win:!ask&&right==='X'}]:null,
     more:g.survivors==null?'':num(g.survivors)+'명 남았어요',actions:[...(ask?[]:[{op:'next',label:'다음 문제',main:true,now:true}]),stop()]};
   }
   if(l)return {done:true,phase:'끝났어요',main:l.survivors?num(l.survivors)+'명이 살아남았어요':'살아남은 사람이 없어요',rows:l.names.slice(0,3).map(name=>({name})),more:l.survivors>3?`그 밖에 ${num(l.survivors-3)}명`:''};
  },
  act:op=>['f/ox/'+op,{}]},
 russian:{name:'러시안 룰렛',path:'f/playroom/state',
  read({russian:g}){
   if(!g)return null;
   const rows=(g.seats||[]).map(p=>({name:p.name,value:p.out?'탈락':p.turn?'차례':'',out:p.out,win:p.turn}));
   if(g.started)return {phase:num(rows.filter(r=>!r.out).length)+'명 남음',left:g.secondsLeft,main:(rows.find(r=>r.win)||rows.find(r=>!r.out))?.name||'',sub:'!탕을 칠 차례예요',rows,actions:[stop()]};
   if(g.count)return {phase:'참가 받는 중',main:`${num(g.count)} / ${num(g.limit)}명`,sub:g.count<2?'두 명부터 시작할 수 있어요':'!참가로 들어와요',rows,
    actions:[{op:'start',label:'시작',main:true,off:g.count<2},stop('참가 취소')]};
   if(g.done)return {done:true,phase:'끝났어요',main:g.done.winner,sub:g.done.total?`${num(g.done.total)}포인트를 받아요`:'마지막까지 살아남았어요'};
  },
  act:op=>run(op==='start'?'!시작':'cancel-russian')},
 battle:{name:'방 대항전',path:'f/battle/state',read:battle,
  act(op,s){
   const [name,v]=op.split(':'),m=s.match||s.local;
   if(name==='yes'||name==='no')return ['f/battle/answer',{match:v,accept:name==='yes'}];
   if(name==='hand'||name==='drop')return ['f/battle/'+name,{hand:Number(v)}];
   if(name==='two')return ['f/battle/two',{hands:[...v].map(Number)}];
   if(name==='fold')return ['f/battle/fold',{}];
   return ['f/battle/cancel',{mode:m.mode,match:m.id}];
  }},
 pick:{name:'추억의 뽑기판'},
 // 판은 game-pip-pinball.js 가 진짜로 굴려요. 이미 받은 판의 명단은 다시 받지 않고 앞의 것을 이어 써요.
 pinball:{name:'핀볼 룰렛',path:'f/pinball/state',
  ask:s=>s?.round?.names?'?seen='+encodeURIComponent(s.round.id):'',
  keep:(s,old)=>s.round&&!s.round.names&&old?.round?.id===s.round.id?{...s,round:{...old.round,...s.round}}:s,
  read({status,round:r,count,last,places}){
   if(status==='wait')return {step:'wait',phase:count?num(count)+'개 준비':'기다리는 중',main:goal(places,last),actions:[{op:'roll',label:'굴리기',main:true,now:true,off:!count},stop()]};
   if(status==='roll')return {step:'roll:'+r.id,phase:'굴러가는 중',main:goal(r.places,r.last),actions:[stop()]};
   if(status==='done')return {done:true,phase:'WIN',main:who(r)};
   return null;
  },
  act:op=>['f/pinball/'+op,{}]},
 reaction:{name:'리액션 뽑기',path:'f/playroom/state',
  read({reaction:r}){return r&&!r.done?{phase:'미션 중',main:r.text||'소리 리액션',actions:[{op:'reaction-done',label:'다 했어요',main:true,now:true},{op:'again',label:'한 번 더'}]}:null;},
  act:op=>run(op==='again'?'!리액션':op)},
 draw:{name:'추첨',path:'f/lucky/state',
  read({active:g,last:l}){
   if(g){
    const names=g.lastShown?.names||[];
    return {step:String(g.steps),phase:`${num(g.remain)} / ${num(g.pool)}명 남음`,left:g.nextIn,main:names.join(', ')||'누가 뽑힐까요?',sub:names.length?g.lastShown.kind!=='win'?'아쉽게 탈락':'방금 뽑혔어요':'',
     rows:g.winners.slice(-3).reverse().map(name=>({name,value:'당첨',win:true})),actions:[{op:'next',label:'다음',main:true,now:true},{op:g.auto?'hold':'auto',label:g.auto?'자동 멈춤':'자동'}]};
   }
   if(l)return {done:true,phase:'끝났어요',main:l.winners[0]?l.winners.slice(0,3).join(', '):'뽑힌 사람이 없어요',sub:l.winnerTotal>3?`모두 ${num(l.winnerTotal)}명 당첨`:l.winnerTotal?'축하해요':''};
  },
  act:op=>op==='next'?['f/lucky/next',{}]:['f/lucky/auto',{on:op==='auto'}]},
 // 따로 묻지 않고 엔진이 준 글(v)과 정지 그림으로만 보여 주는 놀이
 chosung:{name:'초성 퀴즈'},updown:{name:'업다운'},balance:{name:'밸런스 게임'},catchmind:{name:'캐치마인드'},
 teams:{name:'팀 대항전'},auction:{name:'경매'},bid:{name:'후원 경매'}
};

function battle(s){
 const m=s.match,l=s.local||{},ask=s.incoming?.[0];
 if(m){
  const PHASE={betting:'응원 받는 중',call:'더 걸지 고르기',wait:'상대를 기다려요',locked:'곧 겨뤄요',hand:'낼 것 고르기',two:'두 손 고르기',drop:'한 손 빼기',mon:'몬스터 대전'};
  const pick=m.canThrow?HANDS.map((x,i)=>({op:'hand:'+i,label:x,main:true,now:true})):
   m.canTwo?[[0,1],[0,2],[1,2]].map(([a,b])=>({op:`two:${a}${b}`,label:HANDS[a]+' '+HANDS[b],main:true,now:true})):
   m.canDrop?m.two.map(i=>({op:'drop:'+i,label:HANDS[i]+' 빼기',main:true,now:true})):
   [...(m.canFold?[{op:'fold',label:'이대로 겨루기',main:true,now:true}]:[]),stop('그만두기')];
  return {step:m.phase+':'+m.round,phase:PHASE[m.phase]||'겨루는 중',left:m.betLeft??m.callLeft??m.handLeft??m.mon?.left,main:m.them+'님 방',sub:m.thrown?'골랐어요. 상대를 기다려요':'',
   sides:[{name:'우리',value:num(m.pot)+(m.unit||'냥')},{name:'상대',value:m.themPot==null?'?':num(m.themPot)+(m.unit||'냥')}],actions:pick};
 }
 if(ask)return {phase:'도전장이 왔어요',left:ask.left,main:ask.from+'님 방',sub:ask.mode==='fan'?'청취자 대결':'DJ 대결',actions:[{op:'yes:'+ask.id,label:'받기',main:true},{op:'no:'+ask.id,label:'거절'}]};
 // 받은 도전을 여는 동안은 그만둘 수 없어요.
 if(l.phase==='accepting'||l.phase==='match')return {phase:'곧 시작해요',main:'방을 잇고 있어요'};
 if(l.phase&&l.phase!=='idle')return {phase:l.phase==='finding'?'상대 찾는 중':'답을 기다려요',left:l.left,main:l.to?l.to+'님 방':'겨룰 방을 찾고 있어요',actions:[stop('그만두기')]};
 const x=s.log?.[0];
 if(x)return {done:true,phase:'끝났어요',main:{win:'이겼어요!',lose:'졌어요',draw:'비겼어요'}[x.result]||'대결이 취소됐어요',sub:x.them?x.them+'님 방':''};
 return null;
}
