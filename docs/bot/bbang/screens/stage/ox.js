// OX 퀴즈: 바닥이 O와 X로 갈라지고 사람들이 그 위에 서요. 틀린 쪽은 주저앉아요.
import {pane,word,field,stepper,toggle,choose,fold,empty,wire,button,ico,esc,num} from './kit.js';
import {paint,sounds,timer,steps,starter,finish,reward,giftTo,giftName,packs,flip,alerts,crown,cmd} from './quiz-kit.js';
import {guy,floor} from './ox-art.js';
import {once,spark} from './once.js';
import {motion} from '../../ui/motion.js';

export function mount(box,kit){
 let bulk=false;
 box.innerHTML='<div class="qAlert" role="status"></div><div class="view"></div><div class="below"></div>';
 const [note,view,below]=['.qAlert','.view','.below'].map(s=>box.querySelector(s));
 const mine=()=>kit.config.questions||[];
 function update(force=false){
  const c=kit.config,s=kit.state,a=s.active,last=s.last;
  paint(note,alerts(s));
  if(a){
   // split: 누가 어느 쪽에 섰는지. 엔진이 아직 안 주면 답한 수만 가운데에 보여요.
   const sides=a.split||{O:{names:[]},X:{names:[]}},over=a.over,rest=a.phase!=='ask',open=rest&&!!over,round=a.rounds?.at(-1),alive=a.survivors??(a.players||a.answered);
   paint(view,`<section class="qHero live"><div class="qBar"><div class="qLeft">${a.total?steps(a.round,a.total,'문제'):`<div class="qSteps"><b>${a.round}<small>번째 문제</small></b></div>`}${giftName(a.reward)}</div><div class="alive"><b>${num(alive||0)}</b>명 ${a.survivors==null&&!open?'참가':'생존'}</div>${rest?`<b class="soon">${a.nextIn!=null?`다음 문제 ${a.nextIn}초`:''}</b>`:timer(a.secondsLeft,c.answerSec)}</div>
    <h2 class="board">${esc(open?over.question:rest?'곧 첫 문제가 나와요':a.question)}${open&&over.explain?`<small>${esc(over.explain)}</small>`:''}</h2>
    ${floor(sides,open?over.answer:null)}
    <p class="state" role="status">${open?'정답 <b>'+esc(over.answer)+'</b>':rest?'곧 다음 문제예요':'투표 중'}</p>
    <div class="qGo">${open?`<button type="button" class="main" data-act="next">다음 문제</button>`:a.split?'':`<b class="soon">${num(a.answered)}명 답했어요</b>`}${open&&round?.out?`<b class="soon">${num(round.out)}명 탈락</b>`:''}${rest?'':`<button type="button" class="bare" data-do="peek">정답 보기</button>`}<button type="button" class="bare" data-do="stop">끝내기</button></div></section>`);
   if(once('ox',a.round+':'+open)){
    if(open){motion(view.querySelector('.right .big'),{transform:['scale(.72)','scale(1.08)','none']},360);spark(view.querySelector('.right'),120);motion(view.querySelector('.state'),{opacity:['0','1'],transform:['translateY(8px)','none']},240);}
    else motion(view.querySelector('.board'),{opacity:['0','1'],transform:['translateY(12px)','none']},260);
   }
   paint(below,!a.split&&a.names?.length&&a.survivors!=null?pane('살아남은 사람',`<ul class="crowd plain">${a.names.map(n=>guy(n)).join('')}${alive>a.names.length?`<li class="more">+${num(alive-a.names.length)}</li>`:''}</ul>`):'');
   return;
  }
  once('ox','end');
  if(last){
   paint(view,`<section class="qHero end"><div class="qMid">${last.names?.length?`${crown}<ul class="crowd win">${last.names.slice(0,8).map(n=>guy(n)).join('')}</ul><p class="left"><b>${num(last.survivors)}명</b> 살아남았어요</p><small class="soon">${num(last.players)}명 참가 · ${num(last.asked)}문제</small>`:'<p class="left"><b>모두 탈락</b>했어요</p>'}</div><div class="qGo">${starter(kit,'한 번 더')}</div></section>`,force);
  }else{
   paint(view,`<section class="qHero"><h2 class="board">고양이는 단맛을 못 느껴요</h2>${floor({O:{count:4,names:['별사탕','말랑콩','고래밥','우주먼지']},X:{count:2,names:['새벽두시','초코송이']}})}<div class="qGo">${starter(kit,'OX 시작')}</div></section>`,force);
  }
  const q=mine(),endless=c.endMode==='last';
  paint(below,`<div class="stgGrid">${pane('어떤 문제로 낼까요?',choose('pool',c.pool,[['mix','섞어서'],['bank','기본 문제'],['mine','내 문제']],'낼 문제')+(c.pool==='mine'?(q.length?`<p>내 문제 ${num(q.length)}개로만 내요.</p>`:empty('내 문제를 먼저 더해 주세요')):packs(s.packs||[],c.packs||[])))}
   ${pane('언제 끝낼까요?',choose('end',c.endMode,[['last','한 명 남을 때까지'],['count','문제 수만큼']],'끝내는 때')+(endless?'':stepper('count','문제 수',c.count,{min:1,max:100,unit:'개'}))+stepper('answerSec','답하는 시간',c.answerSec,{min:5,max:120,step:5,unit:'초'})+toggle('autoNext','저절로 다음 문제',c.autoNext!==false)+(c.autoNext!==false?stepper('gapSec','다음 문제까지',c.gapSec,{min:3,max:60,unit:'초'}):''))}
   ${reward(kit,'reward','살아남으면 주는 것')}</div>
   ${pane('내 문제',`<form class="qAdd own"><input name="text" aria-label="문제" maxlength="100" placeholder="고래는 물고기예요" autocomplete="off"><span class="pickOX">${['O','X'].map((k,i)=>`<label class="${k}"><input type="radio" name="answer" value="${k}"${i?'':' checked'}><b>${k}</b></label>`).join('')}</span><input name="explain" aria-label="해설" maxlength="60" placeholder="해설(안 써도 돼요)" autocomplete="off"><button type="submit">${ico('Plus')}더하기</button></form>
    ${q.length?`<ul class="qList">${q.map((x,i)=>`<li><i class="mini ${x.answer}">${x.answer}</i><span class="grow">${esc(x.text)}${x.explain?`<small>${esc(x.explain)}</small>`:''}</span><button type="button" class="plain icon" data-do="up:${i}"${i?'':' disabled'} aria-label="위로">${ico('ChevronUp')}</button><button type="button" class="plain icon" data-do="drop:${i}" aria-label="지우기">${ico('Trash2')}</button></li>`).join('')}</ul>`:''}
    ${bulk?`<textarea class="qBulk" aria-label="한 번에 붙여 넣기" placeholder="고래는 물고기예요 | X | 젖먹이 동물이에요"></textarea>`:''}`,`<span class="tools">${q.length?`<small>${num(q.length)} / 100</small>`:''}${button(bulk?'넣기':'한 번에 붙여 넣기',{run:bulk?'paste':'bulk',kind:'plain'})}${q.length?button('꺼내기',{run:'copy',kind:'plain'}):''}</span>`)}
   ${s.history?.length?pane('지난 판',`<ul class="qList">${s.history.map(h=>`<li><span class="grow">${esc(when(h.at))}</span><span>${num(h.asked)}문제</span><span>${num(h.players)}명 참가</span><b>${num(h.survivors)}명 생존</b></li>`).join('')}</ul>`):''}
   ${fold('명령어 · 소리',field('cmd','명령어',c.cmd,{max:20})+sounds()+`<div class="stgWords">${word(c.cmd+' 시작')}${word(c.cmd+' 다음')}${word(c.cmd+' 종료')}</div>`+kit.auto())}`,force);
 }
 const when=at=>new Date(at).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'numeric',minute:'2-digit'});
 const save=list=>{kit.change('questions',list.slice(0,100));update(true);};
 box.addEventListener('submit',e=>{
  if(!e.target.matches('.own'))return;e.preventDefault();
  const f=e.target,text=f.text.value.trim();if(!text)return f.text.focus();
  if(mine().length>=100)return kit.notify('내 문제는 100개까지 넣을 수 있어요.');
  save([...mine(),{text,answer:f.answer.value,explain:f.explain.value.trim()}]);below.querySelector('.own [name=text]')?.focus();
 });
 wire(box,kit,{
  pool(v){kit.change('pool',v);update();},end(v){kit.change('endMode',v);update();},
  pack(id){const next=flip(kit.config.packs||[],id);if(!next.length)return kit.notify('묶음을 하나는 골라 주세요.');kit.change('packs',next);update();},
  drop(i){save(mine().filter((_,n)=>n!==+i));},up(i){const q=[...mine()];[q[i-1],q[i]]=[q[i],q[i-1]];save(q);},
  bulk(){bulk=true;update(true);below.querySelector('.qBulk')?.focus();},
  paste(){const rows=(below.querySelector('.qBulk')?.value||'').split('\n').map(l=>l.split('|').map(x=>x.trim())).filter(r=>r[0]&&/^[ox]$/i.test(r[1]||'')).map(([text,answer,explain=''])=>({text:text.slice(0,100),answer:answer.toUpperCase(),explain:explain.slice(0,60)}));bulk=false;if(rows.length)save([...mine(),...rows]);else update(true);},
  async copy(){await navigator.clipboard.writeText(mine().map(q=>[q.text,q.answer,q.explain].filter(Boolean).join(' | ')).join('\n'));kit.notify('복사했어요.');},
  peek(){kit.notify('정답은 '+kit.state.active.answer+'예요.');},
  gift:giftTo(kit,'reward',update),stop:()=>finish(kit)
 });
 return {update:()=>update()};
}
