// 타자 대결: 큰 문장과 자판이 곧 놀이예요. 주황색 엔터를 누르면 문장이 저절로 이어져요.
// 엔진은 features/typing.mjs 예요(state.race · state.raceLast · config.typing).
import {pane,word,choose,stepper,toggle,people,empty,fold,button,paint,wire,num,esc,ico} from './kit.js';
import {gift,giftText,newGift,OWN,onSet,at} from './match-parts.js';
import {once,spark} from './once.js';
import {motion} from '../../ui/motion.js';

const rows=['ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ','ㅁㄴㅇㄹㅎㅗㅓㅏㅣ','ㅋㅌㅊㅍㅠㅜㅡ'];
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',JUNG=['ㅏ','ㅐ','ㅑ','ㅐ','ㅓ','ㅔ','ㅕ','ㅔ','ㅗ','ㅗㅏ','ㅗㅐ','ㅗㅣ','ㅛ','ㅜ','ㅜㅓ','ㅜㅔ','ㅜㅣ','ㅠ','ㅡ','ㅡㅣ','ㅣ'];
const plain={ㄲ:'ㄱ',ㄸ:'ㄷ',ㅃ:'ㅂ',ㅆ:'ㅅ',ㅉ:'ㅈ'};
// 첫 글자를 치는 자판을 밝혀요(가 → ㄱ ㅏ).
const keysOf=ch=>{const n=(ch||'').charCodeAt(0)-0xac00;if(!(n>=0&&n<11172))return [];const c=CHO[n/588|0];return [plain[c]||c,...JUNG[(n%588)/28|0]];};
const sec=ms=>(Math.max(0,Number(ms)||0)/1000).toFixed(1)+'초';
const LEN=[['mix','섞어서'],['short','짧게'],['long','길게']];

export function mount(box,kit){
 const cfg=()=>({rounds:10,length:'mix',timeLimitSec:60,mine:[],reward:{kind:'none'},...kit.config.typing});
 let wheels=[];
 const roulettes=()=>kit.options?.roulettes||wheels;
 kit.call('rewards/options').then(r=>{wheels=r.roulettes||[];if(kit.alive())update();}).catch(()=>{});
 const set=(key,v)=>{kit.change('typing.'+key,v);update();};
 box.innerHTML='<section class="desk"></section><div class="stgGrid"><div class="now"></div><div class="mine"></div><div class="rule"></div></div><div class="deep"></div>';
 const [desk,now,mine,rule,deep]=['.desk','.now','.mine','.rule','.deep'].map(s=>box.querySelector(s));
 mine.innerHTML='<section class="stgPane"><header class="between"><h2>내 문장</h2><span class="count"></span></header><form class="add"><input maxlength="60" placeholder="청취자가 칠 문장" aria-label="새 문장"><button class="soft" aria-label="문장 넣기">'+ico('Plus')+'</button></form><div class="list"></div></section>';
 const keyboard=(text,enter)=>{
  const lit=new Set(keysOf(text[0]));
  return `<div class="keys" aria-hidden="${enter?'false':'true'}">${rows.map((r,i)=>`<div class="r${i}">${[...r].map(k=>`<i${lit.has(k)?' class="on"':''}>${k}</i>`).join('')}</div>`).join('')}<div class="r3"><i class="space"></i></div>${enter}</div>`;
 };
 const enterButton=(run,text)=>`<button type="button" class="enter" data-do="${run}"${run==='start'&&!kit.live?' disabled title="방송 중에 시작할 수 있어요."':''}><b>${esc(text)}</b><svg viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M42 5v15H8m10-11L7 20l11 11"/></svg></button>`;
 // 부분마다 따로 그려서, 남은 시간만 바뀔 때 문장과 자판의 움직임이 끊기지 않게 해요.
 desk.innerHTML='<div class="top"></div><div class="say2"></div><div class="bar" aria-hidden="true"><i></i></div><div class="board"></div><p class="state" role="status"></p>';
 const [top,talk,bar,board,state]=['.top','.say2','.bar i','.board','.state'].map(s=>desk.querySelector(s));
 const line=(text,cls='')=>`<p class="line${cls}${[...text].length>20?' long':''}">${esc(text)}</p>`;
 function scene(){
  const g=kit.state.race,last=kit.state.raceLast,c=cfg();
  if(g){
   const won=g.phase==='between'&&g.roundWinner,limit=Number(c.timeLimitSec)||60;
   return {key:g.round+':'+g.phase+':'+g.sentence,play:won?'won':g.phase,
    top:`<b>${g.one?'한 문장':g.round+' / '+g.rounds}</b><span>먼저 입력하면 승리</span>${g.phase==='ask'&&g.secondsLeft!=null?`<span class="clock">${ico('History')}${num(g.secondsLeft)}초</span>`:g.nextIn!=null?`<span class="clock">다음 문장 ${num(g.nextIn)}초</span>`:'<span></span>'}`,
    talk:line(g.sentence),fill:g.phase==='ask'&&g.secondsLeft!=null?1-g.secondsLeft/limit:1,
    board:keyboard(g.phase==='ask'?g.sentence:'',enterButton('stop','끝내기')),
    state:won?`<b>${esc(g.roundWinner.nickname)}</b><i>·</i>첫 정답 ${sec(g.roundWinner.ms)}`:g.phase==='between'?'아무도 못 쳤어요':'채팅을 기다리는 중'};
  }
  if(last?.winners?.length){
   const [a,...more]=last.winners;
   return {key:'end:'+a.nickname+a.count+':'+(last.endedAt||''),play:'champ',top:`<b>${last.one?'한 문장':num(last.rounds)+'문장'} 끝</b><span>1등</span><span></span>`,
    talk:`<p class="line champ">${ico('Crown')}<span>${esc(a.nickname)}</span></p>`,fill:1,board:keyboard('',enterButton('start','한 번 더')),
    state:`<b>${num(a.count)}문장</b><i>·</i>가장 빠를 때 ${sec(a.bestMs)}${more.slice(0,2).map((w,i)=>`<i>·</i>${i+2}등 ${esc(w.nickname)} ${num(w.count)}`).join('')}`};
  }
  const first=c.mine[0]&&c.mineOnly?c.mine[0]:'가는 말이 고와야 오는 말이 곱다';
  return {key:'idle',play:'',top:'<b></b><span>먼저 입력하면 승리</span><span></span>',talk:line(first,' ghost'),fill:0,board:keyboard(first,enterButton('start','시작')),state:'채팅에 똑같이 먼저 치면 이겨요'};
 }
 function draw(){
  const v=scene(),fresh=once('typing',v.key);
  paint(top,v.top);paint(talk,v.talk);paint(board,v.board);paint(state,v.state);
  bar.style.transform=`scaleX(${Math.max(0,Math.min(1,v.fill))})`;
  if(!fresh)return;
  motion(talk.firstElementChild,v.play==='ask'?{opacity:['0','1'],transform:['translateY(14px)','none']}:{transform:['scale(1.08)','none']},260);
  if(v.play==='ask')board.querySelectorAll('.on').forEach((k,i)=>motion(k,{transform:['translateY(-3px)','translateY(3px)','none']},220,160+i*130));
  if(v.play==='won'||v.play==='champ'){motion(state,{opacity:['0','1'],transform:['translateY(10px) scale(.94)','none']},300);spark(talk,80);}
 }
 function update(){
  const c=cfg(),g=kit.state.race,last=kit.state.raceLast,log=(g||last)?.log||[],winners=(g||last)?.winners||[];
  desk.dataset.phase=g?g.phase:last?'end':'idle';
  draw();
  paint(now,pane(g?'지금 순위':last?'순위':'순위',winners.length?people(winners.slice(0,5).map(w=>({name:w.nickname,line:'가장 빠를 때 '+sec(w.bestMs),value:w.count+'문장'})),{rank:true}):empty('가장 많이 친 사람이 1등이에요'))
   +(log.length?pane('방금 친 문장',`<ul class="log">${log.slice(0,3).map(x=>`<li><span>${esc(x.sentence)}</span><b>${x.nickname?esc(x.nickname):'아무도 못 침'}</b>${x.nickname?`<em>${sec(x.ms)}</em>`:''}</li>`).join('')}</ul>`):''));
  paint(mine.querySelector('.count'),c.mine.length?c.mine.length+'개':'');
  paint(mine.querySelector('.list'),c.mine.length?`<ul class="my">${c.mine.map((t,i)=>`<li><span>${esc(t)}</span><button type="button" class="plain icon" data-do="once:${i}" aria-label="이 문장만 바로 내기" title="바로 내기"${g||!kit.live?' disabled':''}>${ico('Play')}</button><button type="button" class="plain icon" data-do="drop:${i}" aria-label="지우기" title="지우기">${ico('Trash2')}</button></li>`).join('')}</ul>${toggle('','내 문장만 내기',c.mineOnly,{run:'mineOnly'})}`:empty('넣어 둔 문장도 섞여서 나와요'));
  paint(rule,pane('문장',choose('length',c.length,LEN,'문장 길이')+stepper('','몇 문장',c.rounds,{min:1,max:999,run:'rounds'}))
   +pane('맞힌 사람 선물',gift('reward',c.reward,{wheels:roulettes()}),giftText(c.reward)?`<b>${esc(giftText(c.reward))}</b>`:''));
  paint(deep,fold('더 정하기',`<div class="stgGrid two"><div>${stepper('','한 문장에 기다리는 시간',c.timeLimitSec,{min:10,max:600,step:5,unit:'초',run:'timeLimitSec'})}<div class="auto">${kit.auto()}</div></div><div><p class="say">채팅으로 시작하고 끝내기</p><div class="stgWords">${word('!타자 시작')}${word('!타자 종료')}${word('!타자 칠 문장')}</div></div></div>`));
 }
 // 못 낸 까닭이 오면 보여 줘요.
 const run=async args=>{const r=await kit.call('f/playroom/run',{name:'!타자',args});if(r?.message&&!/^(타자 대결|게임 종료)/.test(r.message))kit.notify(r.message);await kit.refresh();};
 wire(box,kit,{
  start:()=>run(['시작']),stop:()=>run(['종료']),
  once:i=>run([cfg().mine[i]]),
  drop(i){set('mine',cfg().mine.filter((_,n)=>n!==Number(i)));},
  length(v){set('length',v);},
  gift(v){const [p,kind]=v.split('|');set(p,newGift(kind));}
 });
 onSet(box,(path,v)=>{
  if(path.startsWith('reward.'))set('reward',{...at(cfg(),'reward'),[path.slice(7)]:path==='reward.text'?v||OWN:v});else set(path,v);
 });
 mine.querySelector('form').onsubmit=e=>{
  e.preventDefault();
  const input=e.target.querySelector('input'),t=input.value.replace(/\s+/g,' ').trim(),list=cfg().mine;
  if(!t)return input.focus();
  if(list.includes(t))return kit.notify('이미 넣은 문장이에요.');
  input.value='';set('mine',[t,...list]);
 };
 return {update};
}
