// 업다운: 자 하나가 곧 놀이예요. 틀린 쪽이 막히면서 가운데 남은 자리가 좁아져요.
import {pane,field,stepper,fold,wire,esc,num,word} from './kit.js';
import {paint,sounds,face,timer,steps,starter,finish,reward,giftTo,giftName,alerts,crown,tryIt} from './quiz-kit.js';
import {ruler,call} from './updown-art.js';
import {motion} from '../../ui/motion.js';

export function mount(box,kit){
 let previous;
 box.innerHTML='<div class="qAlert" role="status"></div><div class="view"></div><div class="below"></div>';
 const [note,view,below]=['.qAlert','.view','.below'].map(s=>box.querySelector(s));
 function update(force=false){
  const c=kit.config.updown,s=kit.state,a=s.active?.kind==='updown'?s.active:null,last=s.last?.kind==='updown'?s.last:null;
  paint(note,alerts(s));
  if(a){
   const play=a.phase==='play',one=a.lo===a.hi,recent=a.recent||[],top=recent[0],won=a.roundWinner;
   const painted=paint(view,`<section class="qHero live"><div class="qBar"><div class="qLeft">${a.rounds>1?steps(a.round,a.rounds,'판'):`<b class="tries">${num(a.tries)}번 불렀어요</b>`}${giftName(a.reward)}</div>${play?timer(a.secondsLeft,a.limitSec):`<b class="tries">다음 판 ${a.nextIn??0}초</b>`}</div>
    <div class="qMid">${play?`<div class="range${one?' one':''}"><b>${num(a.lo)}</b>${one?'':`<i>~</i><b>${num(a.hi)}</b>`}</div>`:`<div class="range one"><b>${num(a.answer)}</b></div>${won?`<div class="won">${crown}${face(won)}<b>${esc(won)}</b></div>`:'<div class="won"><b>아무도 못 맞혔어요</b></div>'}`}
     ${ruler(play?{...a,calls:top?[top]:[]}:{max:a.max,lo:a.lo,hi:a.hi,hit:a.answer})}
     ${play?(top?call(top.nickname,top.n,top.up):'<p class="wait">채팅에 숫자를 부르면 시작돼요</p>'):''}
     ${play&&recent.length>1?`<div class="calls">${recent.slice(1,7).map(r=>call(r.nickname,r.n,r.up)).join('')}</div>`:''}
     ${a.rounds>1&&a.winners.length?`<div class="kings">${crown}${a.winners.slice(0,5).map(w=>`<span>${face(w.nickname)}<b>${esc(w.nickname)}</b>${num(w.count)}번</span>`).join('')}</div>`:''}</div>
    <div class="qGo"><button type="button" class="bare" data-do="stop">끝내기</button></div></section>`);
   // 같은 판에서 범위가 좁아질 때만 앞선 양 끝에서 새 자리로 옮겨요.
   if(painted&&play&&previous&&previous.id===a.id&&previous.round===a.round&&(previous.lo!==a.lo||previous.hi!==a.hi)){
    const unit=view.querySelector('.track').clientWidth/a.max;
    const left=(previous.lo-a.lo)*unit,right=(previous.hi-a.hi)*unit;
    const factor=(previous.hi-previous.lo+1)/(a.hi-a.lo+1);
    motion(view.querySelector('.seg'),[{transform:`translateX(${left}px) scaleX(${factor})`},{transform:'none'}],280);
    view.querySelectorAll('.handle').forEach((el,i)=>motion(el,[{transform:`translateX(${i?right:left}px)`},{transform:'none'}],280));
   }
   if(painted)previous=play?{id:a.id,round:a.round,lo:a.lo,hi:a.hi}:null;
   paint(below,'');
   return;
  }
  previous=null;
  const over=last&&last.answer!=null,king=last?.winners?.[0],half=Math.round(c.max/2),three=Math.round(c.max*.75);
  paint(view,over
   ?`<section class="qHero"><div class="qMid"><div class="range one"><b>${num(last.answer)}</b></div>${king?`<div class="won">${crown}${face(king.nickname)}<b>${esc(king.nickname)}</b>${last.tries?`<small>${num(last.tries)}번 만에</small>`:''}</div>`:'<div class="won"><b>아무도 못 맞혔어요</b></div>'}${ruler({max:Math.max(last.max??c.max,last.answer),lo:last.answer,hi:last.answer,hit:last.answer})}</div><div class="qGo">${starter(kit,'한 번 더')}</div></section>`
   :`<section class="qHero"><div class="qMid"><div class="range"><b>${num(half+1)}</b><i>~</i><b>${num(three-1)}</b></div>${ruler({max:c.max,lo:half+1,hi:three-1})}<div class="pair">${call('별사탕',half,true)}${call('고래밥',three,false)}</div></div><div class="qGo">${starter(kit,'업다운 시작')}</div></section>`,force);
  const sizes=[30,50,100,1000];
  paint(below,`<div class="stgGrid">${pane('몇까지 숨길까요?',`<div class="qTiles four sizes" role="group" aria-label="가장 큰 수">${sizes.map(n=>`<button type="button" class="qTile" data-do="size:${n}" aria-pressed="${n===c.max}">${num(n)}</button>`).join('')}</div>${stepper('updown.max','가장 큰 수',c.max,{min:10,max:100000,step:10})}`)}
   ${pane('진행',stepper('updown.rounds','몇 판',c.rounds,{min:1,max:999,unit:'판'})+stepper('updown.timeLimitSec','한 판에',c.timeLimitSec,{min:30,max:1800,step:30,unit:'초'}))}
   ${reward(kit,'updown.reward','맞히면 주는 것')}</div>
   ${fold('명령어 · 소리 · 답하는 빠르기',field('updown.cmd','명령어',c.cmd,{max:20})+stepper('updown.guessCooldownSec','한 사람이 다시 부를 때까지',c.guessCooldownSec,{min:0,max:60,unit:'초'})+stepper('updown.batchSec','봇이 모아서 답하는 시간',c.batchSec,{min:1,max:10,unit:'초'})+sounds()+`<div class="stgWords">${word(c.cmd+' 시작')}${word(c.cmd+' 종료')}</div>`+kit.auto())}`,force);
 }
 wire(box,kit,{size(n){kit.change('updown.max',+n);update(true);},gift:giftTo(kit,'updown.reward',update),tryit:()=>tryIt(kit),stop:()=>finish(kit)});
 return {update:()=>update()};
}
