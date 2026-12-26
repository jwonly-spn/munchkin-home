// 후원 경매: 무대 위 물건 하나. 청취자가 보낸 스푼이 사람마다 합쳐지고, 가장 많은 사람이 가져가요.
import {esc,num,pane,people,choose,button,empty,paint,wire} from './kit.js';
import {spoon,countdown,ticking,ago,sets} from './fund-art.js';
import {stage} from './bid-art.js';
import {motion} from '../../ui/motion.js';

const how={ended:'낙찰 없음',cancelled:'취소',stopped:'중간에 멈춤'};

export function mount(box,kit){
 const gift=stage(false),prize=stage(true);
 let fresh=false,drift=0,busy=false;
 // 화면에 이름만 오므로 동명이인은 움직이지 않아요. 순위가 같으면 다시 그려도 가만히 있어요.
 function rankMove(){
  let previous=new Map();
  return ol=>{
   const next=new Map();
   [...(ol?.children||[])].forEach((li,index)=>{
    const key=li.querySelector('b')?.textContent;
    if(key)next.set(key,next.has(key)?null:{li,index,top:li.offsetTop});
   });
   for(const [key,row] of next){
    const old=previous.get(key);
    if(old&&row&&old.index!==row.index)motion(row.li,[{transform:`translateY(${old.top-row.top}px)`},{transform:'translateY(0)'}],320);
   }
   previous=next;
  };
 }
 const moveSide=rankMove(),moveBars=rankMove();
 const run=async body=>{if(busy)return;busy=true;try{await kit.call('f/playroom/run',{name:'!후원경매',...body});await kit.refresh();}finally{busy=false;}};
 box.innerHTML='<div class="stgTop"><div class="show"></div><div class="side"></div></div><div class="stgGrid"><div class="sum"></div><div class="past"></div><div class="other"></div></div>';
 const at=c=>box.querySelector(c);
 function update(){
  const s=kit.state,g=s.bidNow,past=s.bidPast||[],skew=Math.abs((s.now||0)-Date.now())<36e5?(s.now||Date.now())-Date.now():0;
  if(s.now&&Math.abs(skew-drift)>1500)drift=skew;
  const live=!!g,last=past[0],ended=!live&&!fresh&&!!last&&(s.now||Date.now())-last.endedAt<36e5;
  const rows=(live?g.rows:ended?last.rows:[])||[],won=ended&&last.status==='ended'?rows[0]:null;
  const item=live?g.title:ended?last.title:'',first=live?rows[0]:won,draft=kit.draft['@item']||'',end=live&&Number(g.endAt)||0;
  const status=live?'지금 1등':won?'낙찰!':ended?last.status==='cancelled'?'취소했어요':last.status==='stopped'?'중간에 멈췄어요':'끝났어요':'';
  const plate=live||ended?`<b>${esc(item)}</b>`:`<input data-set="item" aria-label="경매 물건" maxlength="40" placeholder="새벽 통화 10분" value="${esc(draft)}">`;
  const time=live&&g.waiting?'<div class="time wait"><small>늦게 온 후원을 확인하고 있어요</small></div>':live&&end?`<div class="time"><small>남은 시간</small>${countdown(end,drift)}</div>`:'';
  const bars=first?`<ol class="rankBars">${rows.slice(0,3).map((r,i)=>`<li>
   <b>${esc(r.name||'이름 지움')}</b><span class="${i?'':'top'}">${i?'':spoon}<strong style="--digits:${num(r.amount).length}">${num(r.amount)}</strong>${i?'':'스푼'}</span>
   <i><span style="width:${first.amount?r.amount/first.amount*100:0}%"></span></i></li>`).join('')}</ol>`
   :`<h2>${live?'첫 스푼을 기다려요':ended?'낙찰 없음':'무엇을 걸까요?'}</h2>`;
  const go=live?button('여기서 낙찰',{run:'stop',kind:'primary'})+button('취소',{run:'cancel'}):ended?button('새 경매',{run:'again',kind:'primary'}):button('경매 시작',{run:'start',kind:'primary',disabled:!kit.live,title:kit.live?null:'방송을 켜면 시작할 수 있어요'});
  const drawn=paint(at('.show'),`<section class="stgHero dark">
   ${live||ended?`<header><div class="plate">${plate}</div>${time}</header>`:''}
   <div class="lot"><div class="stgArt">${won?prize:gift}</div><div class="stgSay">${status?`<b class="stgNow">${status}</b>`:''}${bars}${live||ended?'':`<div class="plate">${plate}</div>`}</div></div>
   <div class="stgGo row">${go}</div></section>`);
  if(drawn)moveBars(at('.rankBars'));
  const listed=paint(at('.side'),live||ended?pane('보낸 스푼',rows.length?people(rows.map((r,i)=>({name:r.name||'이름 지움',value:num(r.amount)+'스푼',line:live&&i?`1등까지 ${num(rows[0].amount-r.amount+1)}스푼`:''})),{rank:true}):empty('아직 없어요'))
   :pane('언제 끝낼까요?',`<div class="when">${choose('time',String(kit.draft['@minutes']||0),[['0','내가 끝낼 때'],['5','5분'],['10','10분'],['20','20분']],'끝나는 때')}</div><div class="hint">${spoon}<p><b>스푼만 보내면 돼요</b><small>채팅에 칠 말이 없어요</small></p></div>`));
  if(listed)moveSide(live||ended?at('.side .stgPeople'):null);
  paint(at('.sum'),pane('보낼수록 합쳐져요',`<div class="plus"><span>${spoon}<b>100스푼</b></span><em>+</em><span>${spoon}<b>50스푼</b></span><em>=</em><span class="all">${spoon}<b>150스푼</b></span></div><small>같으면 먼저 닿은 사람이 이겨요.</small>`));
  paint(at('.past'),pane('지난 경매',past.length?`<ol class="olds">${past.slice(0,20).map(p=>`<li><b>${esc(p.title)}</b><small>${p.unsaved?'저장하는 중':esc(ago(p.endedAt))}</small><strong>${p.status==='ended'&&p.rows[0]?esc(p.rows[0].name||'이름 지움')+' · '+num(p.rows[0].amount)+'스푼':how[p.status]||''}</strong></li>`).join('')}</ol>`:empty('아직 없어요')));
  paint(at('.other'),pane('포인트로 하고 싶다면',`<p class="to">스푼 대신 모아 둔 포인트로 값을 부르는 경매예요.</p>${button('포인트 경매 열기',{act:'open:auction'})}`));
 }
 wire(box,kit,{
  again(){fresh=true;update();},
  time(v){kit.change('@minutes',Number(v));update();},
  async start(){
   const item=(at('[data-set=item]')?.value||kit.draft['@item']||'').trim();
   if(!item)throw Error('무엇을 걸지 적어 주세요.');
   if(!kit.live)throw Error('방송을 켜면 시작할 수 있어요.');
   await run({args:['시작',item],minutes:Number(kit.draft['@minutes'])||0});
   kit.change('@minutes',0);kit.change('@item','');
  },
  stop:()=>run({args:['종료']}),
  async cancel(){if(await kit.ask('낙찰 없이 취소할까요?','','경매 취소','계속하기'))await run({args:['취소']});}
 });
 sets(box,kit,{item(v){kit.change('@item',v);}});
 return {update(){if(kit.state.bidNow)fresh=false;update();},dispose:ticking(box,kit)};
}
