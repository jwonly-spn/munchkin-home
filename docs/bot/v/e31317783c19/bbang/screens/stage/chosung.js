// 초성 퀴즈: 큰 글자 블록이 곧 문제예요. 힌트가 나오면 블록이 하나씩 뒤집혀요.
import {pane,word,field,stepper,fold,people,empty,wire,button,esc,num} from './kit.js';
import {paint,sounds,bubble,tick,timer,steps,starter,finish,reward,giftTo,giftName,packs,flip,alerts,podium,tryIt} from './quiz-kit.js';
import {blocks} from './chosung-art.js';
import {motion} from '../../ui/motion.js';

const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const first=ch=>{const n=ch.codePointAt(0)-0xAC00;return n>=0&&n<11172?CHO[n/588|0]:ch;};
const sample={animal:'고양이',food:'떡볶이',country:'제주도',fruit:'손가락',job:'소방관',thing:'냉장고',place:'놀이터',nature:'무지개',sport:'줄넘기',clothes:'목도리',plant:'해바라기'};
export function mount(box,kit){
 let peek='',hintKey='';
 box.innerHTML='<div class="qAlert" role="status"></div><div class="stgTop"><div class="view"></div><div class="side"></div></div><div class="below"></div>';
 const [note,view,side,below]=['.qAlert','.view','.side','.below'].map(s=>box.querySelector(s));
 const mine=()=>kit.config.chosung.customWords||[];
 function update(force=false){
  const c=kit.config.chosung,s=kit.state,a=s.active?.kind==='chosung'?s.active:null,last=s.last?.kind==='chosung'?s.last:null;
  paint(note,alerts(s));
  if(a){
   const asking=a.phase==='ask',won=!asking&&a.roundWinner,text=asking?a.hint:a.answer||a.question;
   if(peek&&peek!==a.id+a.round)peek='';
   const key=a.id+'/'+a.round,before=key===hintKey?[...view.querySelectorAll('.blocks>*')]:[];
   const painted=paint(view,`<section class="qHero live">${`<div class="qBar">${steps(a.round,a.rounds,'문제')}${asking?timer(a.secondsLeft,a.limitSec):`<b class="soon">다음 문제 ${a.nextIn??0}초</b>`}</div>`}
    <div class="qMid">${a.label?`<span class="kind">${esc(a.label)}</span>`:''}${blocks(text,(ch,i)=>!asking||[...a.question][i]!==ch)}
     ${won?bubble(a.roundWinner,a.answer,tick):!asking?'<p class="nobody">아무도 못 맞혔어요</p>':peek?`<p class="peek">${esc(a.answer)}</p>`:''}</div>
    <div class="qGo">${asking?`<button type="button" class="main" data-act="hint"${a.hints>=a.maxHints?' disabled':''}>힌트 주기</button><button type="button" data-act="skip">다음 문제</button><button type="button" class="bare" data-do="peek">${peek?'정답 가리기':'정답 보기'}</button>`:'<button type="button" class="main" data-act="skip">바로 다음 문제</button>'}<button type="button" class="bare" data-do="stop">끝내기</button></div></section>`);
   // 같은 문제에서 새로 열린 칸만 접었다 펴요. 움직임을 줄이면 새 글자만 남아요.
   if(painted&&before.length){
    let delay=0;
    view.querySelectorAll('.blocks>*').forEach((tile,i)=>{
     const old=before[i];
     if(!old||!tile.classList.contains('open')||old.classList.contains('open'))return;
     const flip=motion(tile,[{transform:'scaleY(0)'},{transform:'scaleY(1)'}],170,delay+120);
     if(!flip)return;
     old.setAttribute('aria-hidden','true');
     old.style.cssText='position:absolute;left:'+tile.offsetLeft+'px;top:'+tile.offsetTop+'px';
     tile.parentElement.append(old);
     const fold=motion(old,[{transform:'scaleY(1)'},{transform:'scaleY(0)'}],120,delay);
     if(fold)fold.onfinish=fold.oncancel=()=>old.remove();else old.remove();
     delay=Math.min(180,delay+55);
    });
   }
   if(painted)hintKey=key;
   paint(side,pane('맞힌 사람',a.winners.length?people(a.winners.map(w=>({name:w.nickname,value:w.count+'문제'})),{rank:true}):empty('첫 정답을 기다리고 있어요'),giftName(a.reward)));
   paint(below,'');
   return;
  }
  hintKey='';
  const chosen=c.packs||[],pick=chosen.find(k=>sample[k]),example=pick?sample[pick]:mine()[0]||'고양이';
  paint(view,last?.winners.length
   ?`<section class="qHero over"><div class="qMid">${podium(last.winners,'문제')}</div><div class="qGo">${starter(kit,'한 번 더')}</div></section>`
   :`<section class="qHero"><div class="qMid">${blocks([...example].map(first).join(''))}${bubble('별사탕',example,tick)}</div><div class="qGo">${starter(kit,'퀴즈 시작')}</div></section>`,force);
  paint(side,pane('어떤 단어로 낼까요?',packs(s.packs||[],chosen,`<button type="button" class="qTile" data-do="own" aria-pressed="${mine().length>0}"><i>✏️</i>내 단어 ${mine().length||''}</button>`)));
  paint(below,`<div class="stgGrid">${pane('진행',stepper('chosung.rounds','문제 수',c.rounds,{min:1,max:999,unit:'개'})+stepper('chosung.timeLimitSec','한 문제에',c.timeLimitSec,{min:15,max:600,step:5,unit:'초'})+stepper('chosung.hintAfterSec','힌트 나오는 때',c.hintAfterSec,{min:0,max:600,step:5,unit:'초'}))}
   ${reward(kit,'chosung.reward','맞히면 주는 것')}
   ${pane('내 단어',`<form class="qAdd"><input name="word" aria-label="내 단어" placeholder="한 단어씩, 쉼표로 여러 개" autocomplete="off">${button('더하기',{icon:'Plus',type:'submit'}).replace('type="button" ','')}</form>${mine().length?`<div class="qChips">${mine().map((w,i)=>`<button type="button" data-do="drop:${i}" aria-label="${esc(w)} 빼기">${esc(w)}${x}</button>`).join('')}</div>`:''}`,mine().length?`<small>${num(mine().length)} / 300</small>`:'')}</div>
   ${fold('명령어 · 소리',field('chosung.cmd','명령어',c.cmd,{max:20})+(mine().length?field('chosung.customLabel','내 단어 묶음 이름',c.customLabel||'',{placeholder:'영화',max:12}):'')+sounds()+`<div class="stgWords">${word(c.cmd+' 시작')}${word(c.cmd+' 힌트')}${word(c.cmd+' 넘기기')}${word(c.cmd+' 종료')}</div>`+kit.auto())}`,force);
 }
 const x='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
 const add=text=>{
  const now=mine(),have=new Set(now),good=text.split(/[,，\n]/).map(w=>w.replace(/\s+/g,' ').trim()).filter(w=>w&&!have.has(w)&&have.add(w));
  const bad=good.filter(w=>[...w].length>20||[...w].filter(ch=>/[가-힣]/.test(ch)).length<2),ok=good.filter(w=>!bad.includes(w)).slice(0,300-now.length);
  if(ok.length)kit.change('chosung.customWords',[...now,...ok]);
  if(bad.length)kit.notify('한글 두 글자부터 스무 글자까지 넣을 수 있어요: '+bad[0]);
  update(true);below.querySelector('.qAdd input')?.focus();
 };
 box.addEventListener('submit',e=>{if(e.target.matches('.qAdd')){e.preventDefault();add(e.target.word.value);}});
 box.addEventListener('paste',e=>{const text=e.clipboardData?.getData('text')||'';if(e.target.closest('.qAdd')&&/[\n,]/.test(text)){e.preventDefault();add(text);}});
 wire(box,kit,{
  pack(id){const next=flip(kit.config.chosung.packs||[],id);if(!next.length&&!mine().length)return kit.notify('단어 묶음을 하나는 골라 주세요.');kit.change('chosung.packs',next);update();},
  own(){const i=below.querySelector('.qAdd input');i?.scrollIntoView({block:'center'});i?.focus();},
  drop(i){kit.change('chosung.customWords',mine().filter((_,n)=>n!==+i));update(true);},
  gift:giftTo(kit,'chosung.reward',update),
  peek(){const a=kit.state.active;peek=peek?'':a.id+a.round;update();},
  tryit:()=>tryIt(kit),stop:()=>finish(kit)
 });
 return {update:()=>update()};
}
