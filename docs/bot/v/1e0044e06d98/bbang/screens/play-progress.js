
export const commands={dice:'diceCmd',draw:'pickCmd',lotto:'cmdLotto',life:'infoCmd',auction:'bidCmd',pick:'cmd'};
export const examples={typing:'!타자',bid:'!후원경매 현황',russian:'!참가',reaction:'!리액션',slides:'!배경넘김',fish:'!낚시\n!어항',rank:'!월간순위',letters:'!편지',kiugi:'!훈련\n!몬스터',fortune:'!운세',shield:'!실드',funding:'!펀딩',roulette:'!룰렛',fan:'!응원',battle:'!응원',stock:'!시세',ox:'!O　!X',balance:'!1　!2',catchmind:'!캐치마인드'};
function progress(item,s,c,d){
 const {id,page}=item;
 const a=s.active?.kind&&s.active.kind!==id?null:s.active;
 const cur=s.current;
 const lines=[],buttons=[];
 const cmd=c[commands[id]]||(id==='funding'?c.customCmd:id==='roulette'?c.rouletteDefinitions?.find(x=>x.active!==false)?.aliases?.[0]:null)||c[id]?.cmd||c.cmd||examples[id];
 let playing=false;
 const add=(op,text)=>buttons.push([op,text]);
 if(a&&['games','ox','balance','lucky'].includes(page)){
  playing=true;
  if(a.round)lines.push(`${a.round} / ${a.total??(typeof a.rounds==='number'?a.rounds:'계속')}`);
  lines.push(a.question,a.q,a.hint===a.question?'':a.hint);
  if(a.secondsLeft!=null)lines.push(`${a.secondsLeft}초 남음`);
  if(a.nextIn!=null)lines.push(`다음까지 ${a.nextIn}초`);
  if(id==='ox'){
   lines.push(`응답 ${a.answered}명`,a.survivors==null?'':`생존 ${a.survivors}명`,...a.names);
   if(a.phase!=='ask')add('next','다음 문제');
  }
  if(id==='balance')lines.push(`${a.a}　${a.votes[0]}표`,`${a.b}　${a.votes[1]}표`,`참여 ${a.voters}명`);
  if(id==='updown')lines.push(`${a.lo} ~ ${a.hi}`,`시도 ${a.tries}회`);
  if(id==='chosung'&&a.phase==='ask'){
   if(a.hints<a.maxHints)add('hint','힌트');
   add('skip','다음 문제');
  }
  if(id==='lucky'){lines.push(`참여 ${a.pool}명　남은 인원 ${a.remain}명`);add('next','다음');add('auto',a.auto?'자동 멈춤':'자동');}
  for(const w of a.winners||[])lines.push(typeof w==='string'?w:`${w.nickname}　${w.count}회`);
  lines.push(a.reward);
 }else if(cur&&['live','open','paused','interrupted'].includes(cur.status)){
  playing=true;
  if(id==='teams')lines.push(`참여 ${cur.people}명`,...cur.teams.map(t=>`${t.name}　${t.score}점`));
  if(id==='gauge')lines.push(cur.title,`${cur.progress} / ${cur.goal}`,`참여 ${cur.senders}명`,...cur.people.map(x=>`${x.nickname}　${x.hearts}`));
  if(id==='auction')lines.push(cur.item,`${Math.ceil(cur.leftMs/1000)}초 남음`,`입찰 ${cur.bidCount}회`,cur.high&&`${cur.high.nickname}　${cur.high.amount} P`);
 }else if(id==='pick'&&s.board){
  const b=s.board;playing=b.state==='live';
  lines.push(b.title,`${b.openedCount} / ${b.cells}`,...Object.entries(b.opened).map(([n,x])=>`${n}　${x.name}　${x.prize||b.blank}`));
 }else if(id==='catchmind'&&s.round){
  playing=s.round.status==='live';lines.push(s.round.hint,s.round.answer,s.round.winner?.nickname);
  if(playing&&s.round.secondsLeft!=null)lines.push(s.round.secondsLeft+'초 남음');
 }else if(id==='firstboard'){
  const board=s.boards?.find(b=>b.id===s.active);

  if(board)lines.push(board.title,board.filled+' / '+board.slots.length,...Object.values(s.fills[board.id]||{}).map(x=>x.name));
 }else if(id==='stock'){
  if(s.rest)lines.push('시즌 2부터 냥스피는 쉬어요.');
  else lines.push(cmd,'거래 '+s.trades+'회');
 }else if(id==='life'&&s.today){
  lines.push(cmd,'전체 '+(s.today.temps+s.today.linked)+'명','오늘 '+s.today.people+'명 · '+s.today.plays+'회');
 }else if(id==='rps'&&s.rps){
  lines.push(cmd,s.rps.played+'판',s.rps.win+'승 '+s.rps.draw+'무 '+s.rps.lose+'패');
 }else if(id==='auto'&&s.auto){
  lines.push(s.auto.runs+'판',s.auto.nextIn!=null?'다음까지 '+s.auto.nextIn+'초':'');
 }else if(page==='battle'){
  const mode=s.match?.mode||s.local?.mode;
  if(mode&&mode!==(id==='fan'?'fan':'dj'))return {playing:false,lines:[mode==='fan'?'청취자 대결 진행 중':'방 대항전 진행 중'],buttons};
  playing=!!s.match||['finding','challenging'].includes(s.local?.phase);
  for(const c of s.incoming||[]){
   if((c.mode==='fan')!==(id==='fan'))continue;
   lines.push(c.from+' · '+c.left+'초');
   add('accept:'+c.id,'수락');add('decline:'+c.id,'거절');
  }
  lines.push(s.notice?.text,s.match?.them,s.local?.left!=null?`${s.local.left}초 남음`:'');
  if(s.match){
   const m=s.match,time=m.betLeft??m.callLeft??m.handLeft??m.mon?.left;
   if(time!=null)lines.push(time+'초 남음');
   if(m.people!=null)lines.push('참여 '+m.people+'명');
   if(m.canFold)add('fold','다이');
   if(m.canTwo)for(const [a,b] of [[0,1],[0,2],[1,2]])add('two:'+a+b,['가위','바위','보'][a]+' · '+['가위','바위','보'][b]);
   if(m.canDrop)for(const i of m.two)add('drop:'+i,['가위','바위','보'][i]+' 빼기');
  }
  if(s.match?.canThrow)for(const [i,name] of ['가위','바위','보'].entries())add('hand:'+i,name);
 }else if(page==='playroom'){
  playing=!!(id==='bid'?s.bid:id==='typing'?s.typing:id==='russian'&&s.russian?.started);
  if(id==='russian'){
   if(s.russian?.secondsLeft!=null)lines.push(s.russian.secondsLeft+'초 남음');
   lines.push(...s.russian?.rows||[]);
   if(!playing&&s.russian?.count)add('stop','참가 취소');
  }
  if(id==='typing')lines.push(s.typing||d['@text']);
  if(id==='bid')lines.push(...s.status||[]);
  lines.push(...s.progress?.[id]||[]);
 }else if(s.last&&(!s.last.kind||s.last.kind===id)){
  const l=s.last;
  lines.push(l.answer!=null?'정답　'+l.answer:'',...(l.names||[]),...(l.winners||[]).map(w=>w.nickname||w));
  if(l.votes)lines.push(`${l.a}　${l.votes[0]}표`,`${l.b}　${l.votes[1]}표`);
 }
 if(!lines.some(Boolean))lines.push(cmd||item.desc);
 if(!item.self&&id!=='funding'&&(item.group||['catchmind','battle'].includes(page))){
  if(playing)add('stop','끝내기');
  else if(id==='pick'&&s.board?.state!=='ready')return {playing,lines:lines.filter(Boolean),buttons};
  else if(page==='battle'&&!s.joined)add('join','신청하기');
  else add('start',id==='russian'?'참가자와 시작':id==='slides'?'배경 넘기기':id==='reaction'?'리액션 뽑기':'바로 시작');
 }
 return {playing,lines:lines.filter(Boolean),buttons};
}

function actionOf(item,op,c,d,s){
 const {id,page}=item;
 const body={};
 if(page==='games')body.game=id;
 if(op==='auto')body.on=!s.active?.auto;
 if(page==='catchmind')return ['play-catch',{action:op,answer:d['@answer'],hint:d['@hint']}];
 if(page==='playroom'){
  const name=({typing:'!타자',russian:op==='stop'?'cancel-russian':'!시작',bid:'!후원경매',reaction:'!리액션',slides:'!배경넘김'})[id];
  const args=op==='stop'?['종료']:id==='bid'?['시작',d['@item']]:id==='typing'&&d['@text']?[d['@text']]:[];
  return ['f/playroom/run',{name,args}];
 }
 if(page==='battle'){
  if(op==='stop'){body.mode=id==='fan'?'fan':'dj';body.match=s.match?.id||s.local?.id;}
  if(/^(accept|decline):/.test(op)){body.accept=op.startsWith('accept:');body.match=op.slice(op.indexOf(':')+1);op='answer';}
  if(/^(hand|drop):/.test(op)){body.hand=Number(op.split(':')[1]);op=op.split(':')[0];}
  if(op.startsWith('two:')){body.hands=[...op.slice(4)].map(Number);op='two';}
  if(op==='start'){body.mode=id==='fan'?'fan':'dj';op='find';}
 }
 if(op==='start'){
  if(id==='balance'&&(d['@a']||d['@b']))body.question={a:d['@a'],b:d['@b']};
  if(id==='auction')Object.assign(body,{item:d['@item'],startPrice:c.startPrice,minStep:c.minStep,durationMin:c.durationMin,extendSec:c.extendSec});
  if(id==='gauge')body.remember=false;
 }
 if(op==='stop')op=({pick:'end',teams:'end',gauge:'cancel',auction:'end',battle:'cancel'})[page]||'stop';
 return ['f/'+page+'/'+op,body];
}

export {progress,actionOf};
