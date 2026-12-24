// 밸런스 게임: 화면이 두 쪽으로 갈라져요. 표가 많은 쪽이 상대편을 밀어내요.
import {pane,word,field,stepper,choose,fold,empty,wire,button,ico,esc,num} from './kit.js';
import {paint,timer,finish,packs,flip,alerts,cmd} from './quiz-kit.js';
import {arena} from './balance-art.js';

export function mount(box,kit){
 let bulk=false,write=false,asking=false;
 box.innerHTML='<div class="qAlert" role="status"></div><div class="view"></div><div class="below"></div>';
 const [note,view,below]=['.qAlert','.view','.below'].map(s=>box.querySelector(s));
 const mine=()=>kit.config.questions||[];
 const own=()=>[kit.draft['@a']||'',kit.draft['@b']||''].map(x=>x.trim());
 const can=()=>kit.live&&!kit.state.busy;
 function update(force=false){
  const c=kit.config,s=kit.state,a=s.active,last=s.last;
  paint(note,alerts(s));
  if(a){
   const done=a.phase==='tell',top=done?a.votes[0]===a.votes[1]?0:a.votes[0]>a.votes[1]?1:2:0;
   paint(view,`<section class="qHero live"><div class="qBar mid"><b class="total">${num(a.voters)}명 참여</b><h2>${esc(a.q||'둘 중 하나만!')}</h2>${done?'<i></i>':timer(a.secondsLeft,c.voteSec)}</div>${arena({...a,win:top})}<div class="qGo">${done?'':'<button type="button" class="main" data-do="close">끝내기</button>'}</div></section>`);
   paint(below,'');return;
  }
  const why=!kit.live?'방송을 켜면 시작할 수 있어요':s.busy?'지금 하는 놀이가 끝나면 시작할 수 있어요':'';
  const begin=text=>`<button type="button" class="qStart" data-do="begin"${why?' disabled':''}>${ico('Play')}${text}</button>${why?`<small class="qWhy">${esc(why)}</small>`:''}`;
  if(last&&!write&&!own().some(Boolean))paint(view,`<section class="qHero"><div class="qBar center"><h2>${esc(last.q||'둘 중 하나만!')}</h2></div>${arena({...last,win:last.winner})}<div class="qGo">${begin('다음 질문')}<button type="button" class="bare" data-do="write">직접 쓰기</button></div></section>`,force);
  else paint(view,`<section class="qHero"><div class="qBar center"><input class="ask" data-field="@q" maxlength="40" aria-label="질문" placeholder="달걀 프라이는?" value="${esc(kit.draft['@q']||'')}"></div>${arena({a:'반숙',b:'완숙',edit:[kit.draft['@a'],kit.draft['@b']]})}<div class="qGo">${begin('투표 시작')}</div></section>`,force);
  const q=mine();
  paint(below,`<div class="stgGrid two">${pane('어떤 질문으로 낼까요?',choose('pool',c.pool,[['mix','섞어서'],['bank','기본 질문'],['mine','내 질문']],'낼 질문')+(c.pool==='mine'?(q.length?`<p>내 질문 ${num(q.length)}개로만 내요.</p>`:empty('내 질문을 먼저 더해 주세요')):packs(s.packs||[],c.packs||[],'','four')))}
   ${pane('투표 시간',stepper('voteSec','고르는 시간',c.voteSec,{min:5,max:600,step:5,unit:'초'})+(s.history?.length?`<ul class="qList past">${s.history.slice(0,4).map(h=>`<li><span class="w${h.winner||0} grow"><b>${esc(h.a)}</b> ${num(h.votes[0])} <i>:</i> ${num(h.votes[1])} <b>${esc(h.b)}</b></span></li>`).join('')}</ul>`:''))}</div>
   ${pane('내 질문',`<form class="qAdd own"><input name="a" aria-label="1번" maxlength="24" placeholder="평생 여름" autocomplete="off"><em>VS</em><input name="b" aria-label="2번" maxlength="24" placeholder="평생 겨울" autocomplete="off"><input name="q" aria-label="질문" maxlength="40" placeholder="질문(안 써도 돼요)" autocomplete="off"><button type="submit">${ico('Plus')}더하기</button></form>
    ${q.length?`<ul class="qList">${q.map((x,i)=>`<li><button type="button" class="plain icon go" data-do="play:${i}"${can()?'':' disabled'} aria-label="이 질문 바로 내기">${ico('Play')}</button><span class="grow"><b class="c1">${esc(x.a)}</b><em>VS</em><b class="c2">${esc(x.b)}</b>${x.q?`<small>${esc(x.q)}</small>`:''}</span><button type="button" class="plain icon" data-do="up:${i}"${i?'':' disabled'} aria-label="위로">${ico('ChevronUp')}</button><button type="button" class="plain icon" data-do="drop:${i}" aria-label="지우기">${ico('Trash2')}</button></li>`).join('')}</ul>`:''}
    ${bulk?`<textarea class="qBulk" aria-label="한 번에 붙여 넣기" placeholder="평생 여름 | 평생 겨울 | 더 견딜 만한 쪽은?"></textarea>`:''}`,`<span class="tools">${q.length?`<small>${num(q.length)} / 300</small>`:''}${button(bulk?'넣기':'한 번에 붙여 넣기',{run:bulk?'paste':'bulk',kind:'plain'})}${q.length?button('꺼내기',{run:'copy',kind:'plain'}):''}</span>`)}
   ${fold('명령어',field('cmd','명령어',c.cmd,{max:20})+`<div class="stgWords">${word(c.cmd+' 시작')}${word(c.cmd+' 종료')}</div>`+kit.auto())}`,force);
  // 질문을 적는 중이면 이 칸은 다시 안 그려요. 앞 놀이가 끝나면 [바로 내기]만 켜 둬요(12/23).
  for(const go of below.querySelectorAll('[data-do^="play:"]'))go.disabled=!can();
 }
 const save=list=>{kit.change('questions',list.slice(0,300));update(true);};
 // 연타하면 두 번째가 오류로 남아서, 보내는 동안은 다시 받지 않아요.
 const ask=async question=>{if(asking)return;asking=true;try{await kit.save?.();await kit.call('f/balance/start',{question});write=false;await kit.refresh();}finally{asking=false;}};
 box.addEventListener('submit',e=>{
  if(!e.target.matches('.own'))return;e.preventDefault();const f=e.target,a=f.a.value.trim(),b=f.b.value.trim();
  if(!a||!b)return (a?f.b:f.a).focus();
  if(mine().length>=300)return kit.notify('내 질문은 300개까지 넣을 수 있어요.');
  save([...mine(),{a,b,q:f.q.value.trim()}]);below.querySelector('.own [name=a]')?.focus();
 });
 wire(box,kit,{
  async begin(){const [a,b]=own();if(!a&&!b)return kit.run('start');if(!a||!b){view.querySelector(a?'.s2 textarea':'.s1 textarea')?.focus();return kit.notify('두 쪽을 다 적어 주세요.');}await ask({a,b,q:(kit.draft['@q']||'').trim()});},
  write(){write=true;update(true);view.querySelector('.ask')?.focus();},
  play:i=>ask(mine()[i]),close:()=>kit.run('stop'),
  pool(v){kit.change('pool',v);update();},
  pack(id){const next=flip(kit.config.packs||[],id);if(!next.length)return kit.notify('묶음을 하나는 골라 주세요.');kit.change('packs',next);update();},
  drop(i){save(mine().filter((_,n)=>n!==+i));},up(i){const q=[...mine()];[q[i-1],q[i]]=[q[i],q[i-1]];save(q);},
  bulk(){bulk=true;update(true);below.querySelector('.qBulk')?.focus();},
  paste(){const rows=(below.querySelector('.qBulk')?.value||'').split('\n').map(l=>l.split('|').map(x=>x.trim())).filter(r=>r[0]&&r[1]).map(([a,b,q=''])=>({a:a.slice(0,24),b:b.slice(0,24),q:q.slice(0,40)}));bulk=false;if(rows.length)save([...mine(),...rows]);else update(true);},
  async copy(){await navigator.clipboard.writeText(mine().map(q=>[q.a,q.b,q.q].filter(Boolean).join(' | ')).join('\n'));kit.notify('복사했어요.');},
  stop:()=>finish(kit)
 });
 return {update:()=>update()};
}
