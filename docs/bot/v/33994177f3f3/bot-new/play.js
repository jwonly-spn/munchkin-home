import {pageHidden,onReturn,btn,esc,icon,paint,sw,friendly,lockBtn,lockText} from './ui.js';
import {badge,locked,preview} from '../plan-ui.js';
import {runningGames} from '../board-moment.js';
import {runningLine} from '../games-ui.js';
import {pressSlot} from '../quick-deck.js';
import {collectStarts} from '../board-ui.js';
import {confirmBox} from '../calm-ui.js';
import {groups,game,otherRounds,blocked,label,picks,savePicks,openGame} from './catalog.js';
import {settingsOf,enabled,toggleGame,commands,route,roundBody,rewardText} from './rounds.js';

const mini=['chosung','updown'];
const flip=['rps','auto','stock','life','soundshop','sticker','fish','clock','music','reaction'];
const lockHint=g=>preview(['lotto','draw'].includes(g.id)?g.id:g.page);
const topLine=(g,plan)=>'<span>'+label(g,plan)+'<small>'+g.description+'</small></span>';
const star=(g,on)=>btn('star:'+g.id,on?'내 놀이에 추가됨':'내 놀이에 추가','Star','star '+(on?'accent':''),'aria-pressed="'+on+'" aria-label="'+g.name+(on?' 내 놀이에서 빼기':' 내 놀이에 넣기')+'"');
const runningIds=({board,room})=>[
 ...runningGames(board).map(r=>r.key==='games'?board.features.games.active.kind:r.key),
 ...otherRounds(room).map(r=>r.key)
];
const input=s=>String(s?.value||'').trim();
export function gameAction(x,live,enabled,available){
 const prepare={typing:'문장 입력',russian:'참가자 확인',auction:'물건 입력',bid:'경매 제목 입력',kiugi:'키우기 열기'};
 if(prepare[x.id])return {label:prepare[x.id]};
 if(!['chosung','updown','ox','lucky','balance','gauge','teams','pick'].includes(x.id))return {label:'열기'};
 if(!live||enabled===false||!available)return {label:enabled===false?'설정 보기':'준비하기'};
 return {label:'시작',start:true};
}
export function mountPlay(ctx){
 const {view,key,kind,api,navigate,status,toast,isCurrent,pages}=ctx;
 const g=game(kind),all=kind==='all'||/^all:\d+$/.test(kind),id=g?.id,plan=()=>status()?.plan,$=s=>view.querySelector(s);
 let category=all?Number(kind.split(':')[1]??-1):-1;
 if(!groups[category])category=-1;
 let firstSpin=ctx.spin,mine=picks(),sorting=false,drag=null,closed=false,busy=false,timer,details='',serial=0;
 const current=()=>!closed&&isCurrent(),model={...ctx,which:0,result:''};
 const on=x=>enabled(x,model.settings,model.index);
 const live=()=>model.board.scope.running&&model.board.scope.ready;
 const onAir=()=>model.board.features.board?.onAir||model.board.features.board?.liveNow;
 const open=x=>blocked(x,plan())?lockHint(x):openGame(navigate,x.id);
 const setMine=next=>{savePicks(next);mine=next;draw();};
 const active=x=>runningIds(model).includes(x.id);
 function move(i,j){
  if(i===j||!mine[i]||!mine[j])return;
  const next=[...mine];next.splice(j,0,...next.splice(i,1));setMine(next);
 }
 const startOf=x=>model.starts.find(s=>s.page===x.page&&(x.page!=='games'||s.id==='games:'+x.id));
 const switchFor=x=>'<span class="row useGame">'+(on(x)?'사용 중':'꺼짐')+sw('toggle:'+x.id,x.name,on(x))+'</span>';
 function quick(x){
  if(blocked(x,plan()))return lockBtn('open:'+x.id,x.name);
  if(active(x))return btn('open:'+x.id,'진행 중','Radio','plain accent');
  if(!all&&x.id==='roulette')return btn('items','항목·확률','','plain')+btn('test','돌려 보기','','plain');
  if(flip.includes(x.id))return switchFor(x);
  const control=gameAction(x,live(),on(x),!!startOf(x));
  return btn((control.start?'start:':'open:')+x.id,control.label,control.start?'Play':'ChevronRight',control.start?'primary':'plain');
 }
 function tile(x,i){
  const selected=mine.includes(x.id),card=btn('open:'+x.id,topLine(x,plan()),x.image,'grow name');
  if(all)return '<article class="panel gameTile">'+card+'<div class="between gameActions">'+star(x,selected)+quick(x)+'</div></article>';
  const arrows=[-1,1].map(n=>btn('shift:'+i+':'+n,'',n<0?'ArrowUp':'ArrowDown','icon','aria-label="'+x.name+(n<0?' 위로':' 아래로')+'" '+(!mine[i+n]?'disabled':''))).join('');
  return '<div class="panel tile" draggable="true" data-pos="'+i+'">'+card+'<div class="row">'+(sorting?arrows+star(x,true):quick(x))+'</div></div>';
 }
 const clean=s=>s.toLowerCase().replace(/\s+/g,'');
 function filterGames(){
  const input=$('#gameQuery');if(!input)return;
  const q=clean(input.value);let count=0;
  for(const group of view.querySelectorAll('#library .catalog')){
   let hits=0;
   for(const card of group.querySelectorAll('.gameTile')){
    card.hidden=!!q&&!clean(card.querySelector('.name').textContent).includes(q);
    if(!card.hidden)hits++;
   }
   group.hidden=group.previousElementSibling.hidden=hits===0;
   count+=hits;
  }
  $('#gameCount').textContent=q?count?'검색 결과 '+count+'개':'다른 이름으로 찾아보세요.':'';
  $('#gameQueryClear').hidden=!q;
 }
 function library(){
  const grid=all?groups.map(([title,rows],i)=>category!==-1&&category!==i?'':'<h3>'+title+'</h3><div class="catalog">'+rows.map(tile).join('')+
    (i===4&&(!ctx.names||Object.hasOwn(ctx.names,'album'))?'<article class="panel gameTile">'+btn('album','<span>추억앨범 편지 주소 '+badge('PRO')+'<small>편지 쓰기 주소 복사 · 받은 편지는 무무스튜디오에서 확인</small></span>','Mail','grow name')+
     (locked(plan(),'album')?lockBtn('album','추억앨범 편지 주소','PRO'):btn('album','편지 주소 보기','ChevronRight','plain'))+'</article>':'')+'</div>').join(''):
   '<div class="mine">'+mine.map((k,i)=>tile(game(k),i)).join('')+btn('all','전체 놀이에서 추가하기','Plus','add')+'</div>';
  const filters=all?'<div class="row gameFilters" role="group" aria-label="놀이 분류">'+['전체',...groups.map(([title])=>title)].map((name,i)=>
   btn('group:'+(i-1),name,'',category===i-1?'soft accent':'','aria-pressed="'+(category===i-1)+'"')).join('')+'</div>':'';
  paint($('#library'),'<div class="between gameBar"><h2>'+(all?'전체 놀이':'내 놀이')+'</h2>'+(all?btn('mine','내 놀이 보기','Star','soft'):mine.length?btn('sort',sorting?'완료':'순서 바꾸기',sorting?'Check':'ArrowDownUp','plain'):'')+'</div>'+
   '<p class="gameHelp">'+(all?'이름을 누르면 자세히 볼 수 있어요. 별은 내 놀이 목록만 바꾸고, 스위치는 실제 기능을 켜고 꺼요.':sorting?'화살표로 순서를 바꾸거나 별을 눌러 목록에서 뺄 수 있어요.':'자주 쓰는 놀이를 모아 두세요. 이름을 누르면 설정과 진행 방법을 볼 수 있어요.')+'</p>'+filters+grid);
  if(all)filterGames();
  const ids=runningIds(model),x=game(ids[0]),a=model.board.features.games?.active;
  const text=x?(mini.includes(x.id)?runningLine(a)?.v:otherRounds(model.room).find(r=>r.key===x.id)?.text||model.board.cards[x.page]?.lines?.[0]):'';
  const rest=model.board.features.games?.start?.busy?'다른 놀이가 진행 중이에요':!onAir()?'방송을 기다려요':!live()?'봇이 쉬고 있어요':'진행 중인 놀이가 없어요';
  paint($('#current'),x?'<div class="row">'+icon(x.image)+'<div><small class="accent">진행 중</small><h2>'+x.name+'</h2></div></div><b class="grow">'+esc(text)+'</b>'+
   ids.slice(1).map(k=>btn('open:'+k,game(k).name,'','soft')).join('')+btn('open:'+x.id,'이어서 보기','ArrowRight','primary big')+
   (endAct(x)?btn('end:'+x.id,'끝내기','Square','plain'):''):'<div class="row">'+icon('Gamepad2')+'<div><h2>'+rest+'</h2><p>'+(!live()?'지금은 놀이를 미리 설정할 수 있어요. 방송에 봇이 연결되면 시작할 수 있어요.':'원하는 놀이를 골라 시작해 보세요.')+'</p></div></div>'+(all?'':btn('all','전체 놀이','ChevronRight','plain')));
 }
 function endAct(x){
  if(x.id==='balance')return 'close';
  if(x.id==='pick')return 'endPick';
  if(x.id==='typing')return 'typingEnd';
  if(x.id==='russian')return 'refund';
  if(x.id==='bid')return 'bidEnd';
  const act=model.board.cards[x.page]?.acts.find(a=>['stop','end','cancel'].includes(a.id));
  return act?'card:'+act.id:'';
 }
 function round(){
  if(blocked(g,plan())){paint(view,'<section class="panel col">'+btn('mine','내 놀이','ChevronLeft')+'<p>'+esc(lockText())+'</p>'+btn('open:'+id,label(g,plan())+' · 이용권 보기','Lock','soft')+'</section>');return;}
  const {board}=model,playing=active(g),card=board.cards[key],isMini=mini.includes(id);
  const options=id==='roulette'?[['items','항목·확률'],['records','룰렛권·보관함'],['bonus','보너스'],['settings','설정']]:
   [['settings','설정'],...(['ox','balance','chosung'].includes(id)?[['quiz','문제']]:[]),...(['games','teams','ox','lucky','gauge'].includes(key)?[['reward','보상']]:[])];
  const menu=options.map(([k,n])=>btn('edit:'+k,n,'ChevronRight','plain')).join('')+btn('commands','명령어','Terminal','plain');
  paint($('#playHead'),'<h2>'+label(g,plan())+'</h2><details class="links"><summary>자세히 '+icon('ChevronDown')+'</summary><div class="col">'+menu+'</div></details>');
  const body=$('#round');
  if(!body.querySelector('input:focus,textarea:focus,select:focus')){
   paint(body,details?commands(g,model)+btn('now','지금 하기','Play','soft'):roundBody(g,model));
  }
  const end=playing&&key!=='playroom'&&endAct(g),controls=card?.acts.filter(a=>!['start','stop','end','cancel','updown','chosung'].includes(a.id))||[];
  const buttons=playing||['stock','firstboard'].includes(id)?controls.map(a=>btn('card:'+a.id,a.label,a.id==='hint'?'Lightbulb':'SkipForward','soft')).join(''):'';
  const cfg=settingsOf(g,model.settings,model.index).cfg;
  const text=id==='roulette'?'돌려 보기는 룰렛권과 통장 스푼을 쓰지 않아요.':
   !live()?(onAir()?'봇이 쉬고 있어요.':'방송을 기다려요.'):playing?'진행 중':on(g)===false?'꺼짐':g.description;
  const startable=isMini||['ox','balance','lucky','pick','teams','gauge','auction'].includes(id);
  const toggle=typeof on(g)==='boolean'&&!playing?switchFor(g):'';
  let main='';
  if(end)main=(id==='auction'?btn('card:cancel','취소','X','plain'):'')+btn(end,id==='auction'?'낙찰':'끝내기','Square','soft');
  else if(startable&&!playing){
   const ready=live()&&on(g)!==false;
   const needsSetup=ready&&!startOf(g)&&id!=='auction';
   main=needsSetup?btn('edit',id==='pick'?'판 관리':'설정 보기','Settings','soft'):
    btn('start:'+id,'시작','Play','primary big',ready?'':'disabled aria-describedby="gameReason"');
  }
  else if(id==='roulette')main=btn('edit:items','룰렛 설정','Settings','primary big');
  else if(!flip.includes(id)&&key!=='playroom')main=btn('edit','관리 열기','ChevronRight','soft');
  paint($('#foot'),'<small class="grow" id="gameReason">'+esc([text,on(g)===false&&startable?'놀이를 먼저 켜 주세요.':'',rewardText(cfg.reward)].filter(Boolean).join(' · '))+'</small>'+buttons+toggle+main);
 }
 function draw(){
  if(!current()||!model.board)return;
  if(g)round();else library();
 }
 async function refresh(full=false){
  clearTimeout(timer);const turn=++serial;
  try{
   const path=g&&route(g);
   const [board,room,state,settings,index]=await Promise.all([
    api('board'),api('f/playroom/state'),
    path&&(full||path.startsWith('f/')&&id!=='sticker')?api(path):model.state,
    full?api('settings'):model.settings,full?api('search-state'):model.index]);
   if(!current()||turn!==serial)return;
   Object.assign(model,{board,room,state:state||{},settings,index,starts:collectStarts(pages,board)});
   if($('#problem'))paint($('#problem'),'');
   draw();
   if(firstSpin){firstSpin=false;$('[data-a=spin]')?.click();}
  }catch(e){
   if(current()&&turn===serial){
    if(!model.board)paint($(g?'#round':'#current'),'');
    paint($('#problem'),'<div role="alert">'+esc(friendly(e,'놀이 상태를 불러오지 못했어요.','[다시 시도]를 눌러 주세요.'))+btn('retry','다시 시도','RotateCcw','soft')+'</div>');
   }
  }
  finally{if(current()&&turn===serial)timer=setTimeout(()=>{if(!pageHidden())void refresh(!model.settings);},g?1600:2300);}
 }
 // 되돌리기 어려운 일(끝내기·취소·돌려주기)만 공용 확인 창으로 묻는다. 창이 떠 있는 동안 진행 상황이 바뀌면 실행하지 않는다.
 async function confirm(text,okLabel,subject){
  const before=subject();
  const ok=await confirmBox(text,okLabel);
  if(!ok||!current())return false;
  if(subject()!==before){toast('진행 상황이 바뀌었어요. 다시 확인해 주세요.');return false;}
  return true;
 }
 async function edit(x,tab){
  if(x.page==='playroom')window.junPlayKind=x.id;
  await openGame(navigate,x.id,{classic:true});
  const root=document.querySelector('#content');
  if(document.body.dataset.workspacePage!==x.page||root.contains(view.getRootNode().host))return;
  const selector=x.page==='games'?x.id:x.page==='roulette'?tab:'';
  if(selector){
   const b=root.querySelector('[data-tab="'+selector+'"]');
   if(b){const d=b.closest('details');if(d)d.open=true;b.click();}
   if(tab==='add')root.querySelector('#add-roulette')?.click();
   else if(x.page==='roulette'&&model.which)root.querySelector('[data-roulette="'+model.which+'"]')?.click();
  }
  if(tab==='quiz'||tab==='reward'){
   const fold=[...root.querySelectorAll('details')].find(d=>d.querySelector('summary')?.textContent.includes(tab==='quiz'?'문제':'보상'));
   if(fold){fold.open=true;fold.scrollIntoView({block:'nearest'});}
  }
 }
 async function start(x){
  if(blocked(x,plan()))return lockHint(x);
  if(active(x)||!live()||on(x)===false)return g?toast('방송 연결과 놀이 설정을 확인해 주세요.'):open(x);
  const s=startOf(x);
  if(!s&&!g)return open(x);
  if(!s&&x.id==='pick')return edit(x);
  if(!s&&!['auction'].includes(x.id))return toast(model.board.cards[x.page]?.lines[0]||'진행 중인 놀이와 설정을 확인해 주세요.');
  const item=input($('#item'));
  if(x.id==='auction'&&!item)return toast('경매 물건을 적어 주세요.');
  if(s)toast(await s.run({...ctx,escape:esc,refresh:()=>refresh()}));
  else if(x.id==='auction'){
   const {startPrice,durationMin,minStep,extendSec}=model.state.settings;
   await api('f/auction/start',{item,startPrice,durationMin,minStep,extendSec});
  }
  if(!g&&current())return open(x);
 }
 async function runRoom(name,input=''){
  const r=await api('f/playroom/run',{name,input});
  model.result=r.message;toast(r.message);
 }
 async function operate(x,action){
  if(blocked(x,plan()))return lockHint(x);
  const [k,arg]=action.split(':'),card=model.board.cards[x.page];
  if(k==='card'){
   const act=card?.acts.find(a=>a.id===arg);
   if(!act||act.confirm&&!await confirm(x.name+' · '+String(act.confirm).replace(/한 번 더 누르면\s*/,''),/취소/.test(act.label)?'네, 멈출게요':/끝|낙찰/.test(act.label)?'네, 끝낼게요':'네, '+act.label,()=>model.board.cards[x.page]?.subject))return;
   const msg=await pressSlot({key:x.page,act:arg,subject:card.subject,label:act.label},{api,toast});if(msg)toast(msg);
   return;
  }
  const what=k==='unschedule'?['예약을 지울까요?','네, 지울게요']:k==='bidCancel'?['경매를 멈출까요?','네, 멈출게요']:k==='refund'?['중단하고 돌려줄까요?','네, 돌려줄게요']:['끝낼까요?','네, 끝낼게요'];
  if(['close','endPick','reveal','bidEnd','bidCancel','refund','typingEnd','unschedule'].includes(k)&&!await confirm(x.name+' · '+what[0],what[1],()=>model.board.cards[x.page]?.subject??model.room.bidTitle??model.room.typing))return;
  if(k==='close')await api('f/balance/stop',{});
  if(k==='endPick')await api('f/pick/end',{});
  if(k==='media'){model.result=(await api('f/playroom/music',{key:arg})).message;toast(model.result);}
  if(k==='typing'||k==='typingEnd')await runRoom('!타자',k==='typing'?input($('#phrase')):'종료');
  if(k==='bid'||k==='bidEnd'||k==='bidCancel'){
   const title=input($('#auctionTitle'));
   if(k==='bid'&&!title)return toast('경매 제목을 적어 주세요.');
   await runRoom('!후원경매',k==='bid'?'시작 '+title:k==='bidEnd'?'종료':'취소');
  }
  if(k==='react')await runRoom('!리액션');
  if(k==='russian'||k==='refund')await runRoom(k==='russian'?'!시작':'cancel-russian');
  if(k==='schedule'){
   const repeat=input($('#repeat')),time=input($('#time')),message=input($('#message'));
   if(!message||!!time===!!repeat)return toast('보낼 글과 시각 또는 반복 간격 하나를 적어 주세요.');
   await runRoom(repeat?'!반복':'!예약',(repeat||time)+' '+message);
  }
  if(k==='unschedule')await runRoom('!예약','취소 '+arg);
 }
 view.onclick=async e=>{
  let a=e.target.closest('[data-a]')?.dataset.a;
  if(!a||busy)return;
  const [k,arg,n]=a.split(':'),x=game(arg)||g;
  busy=true;
  try{
   if(k==='retry')return await refresh(true);
   if(k==='open')return open(x);
   if(k==='album')return navigate('album',{kind:'mail'});
   if(k==='group'){
    $('#gameQuery').value='';category=Number(arg);
    ctx.setPlace?.(category<0?'all':'all:'+category);
    draw();$('#library').scrollTop=0;
    $('[data-a="group:'+category+'"]')?.focus({preventScroll:true});return;
   }
   if(k==='all'||k==='mine')return navigate('play',{kind:k});
   if(k==='sort'){sorting=!sorting;return draw();}
   if(k==='star'){
    const remove=mine.includes(arg);
    setMine(remove?mine.filter(i=>i!==arg):[...mine,arg]);
    toast(x.name+(remove?' · 내 놀이에서 뺐어요.':' · 내 놀이에 추가했어요.'));
    $('[data-a="star:'+arg+'"]')?.focus({preventScroll:true});return;
   }
   if(k==='shift')return move(+arg,+arg+Number(n));
   if(k==='items')return await edit(game('roulette'),'items');
   if(k==='test')return navigate('roulette',{kind:'roulette',spin:true});
   if(k==='edit')return await edit(g,arg);
   if(k==='commands'||k==='now'){details=k==='commands';$('#playHead details').open=false;return draw();}
   if(k==='stockSite')return window.studioWindow.openStock();
   if(k==='stockNotice'&&g?.id==='stock'){
    if(blocked(g,plan()))return lockHint(g);
    const {group,value}=settingsOf(g,model.settings,model.index);
    await api('settings',{group,value:{...value,notice:!model.state.settings?.notice},groupRevisions:model.settings.groupRevisions});
    if(current())await refresh(true);
    return;
   }
   if(k==='toggle'){
    if(blocked(x,plan()))return lockHint(x);
    await toggleGame(x,!on(x),model);
    if(current())await refresh(true);
    return;
   }
   if(k==='wheel'){model.which=+arg;model.result='';return draw();}
   if(k==='bankLock'||k==='bankSpin'){
    if(locked(plan(),'bankDirect'))return preview('bankDirect');
    const {config,revision}=model.state;
    await api('modules/roulette',{config:{...config,bankSpinEnabled:!config.bankSpinEnabled},revision});
    return await refresh(true);
   }
   if(k==='spin'){
    const rows=JSON.parse(model.state.config.rouletteDefinitions);
    // 합계 비율로 뽑는다(2026-12-18 — 룰렛 모듈 weightedPick 과 같다. 합이 10이어도 꽝만 나오지 않는다)
    const items=(rows[model.which]?.items||[]).filter(i=>i.enabled!==false&&Number(i.probability)>0);
    let roll=Math.random()*items.reduce((n,i)=>n+Number(i.probability),0);
    model.result=(items.find(i=>(roll-=Number(i.probability))<0)||items[items.length-1])?.name||'당첨 없음';
    return draw();
   }
   if(k==='start')await start(x);
   else if(k==='end'&&active(x))await operate(x,endAct(x));
   else if(k==='end')return;
   else await operate(g,a);
   if(current())await refresh();
  }catch(err){toast(friendly(err,'놀이를 바꾸지 못했어요.'));if(current())await refresh(true);}
  finally{busy=false;if(current()&&!timer)void refresh(true);}
 };
 view.ondragstart=e=>{const el=e.target.closest('[data-pos]');if(el){drag=Number(el.dataset.pos);e.dataTransfer.setData('text/plain',String(drag));}};
 view.ondragover=e=>{if(drag!=null&&e.target.closest('[data-pos]'))e.preventDefault();};
 view.ondrop=e=>{const el=e.target.closest('[data-pos]');if(el&&drag!=null){e.preventDefault();move(drag,Number(el.dataset.pos));}drag=null;};
 view.ondragend=()=>drag=null;
 view.innerHTML='<div id="problem"></div>'+(g?'<section class="panel col grow playWork"><div class="row" id="playHead"></div><div id="round" class="grow col"></div><div class="row wrap" id="foot"></div></section>':'<div class="grow col"><section class="panel row" id="current"></section>'+(all?'<div class="row gameSearch"><label class="field row grow">'+icon('Search')+'<input id="gameQuery" type="search" maxlength="50" placeholder="놀이 이름이나 설명 찾기" aria-label="전체 놀이 검색"></label><span class="small" role="status" id="gameCount"></span><button type="button" hidden id="gameQueryClear">지우기</button></div>':'')+'<div id="library" class="grow"></div></div>');
 if(all){
  const input=$('#gameQuery');
  input.oninput=()=>{
   if(input.value&&category!==-1){category=-1;ctx.setPlace?.('all');if(model.board)library();}
   filterGames();$('#library').scrollTop=0;
  };
  $('#gameQueryClear').onclick=()=>{input.value='';input.oninput();input.focus();};
 }
 if(g)paint($('#round'),'<p role="status">'+esc(g.name)+' 진행 상태를 확인하고 있어요.</p>');
 else{
  paint($('#current'),'<p role="status">진행 중인 놀이를 확인하고 있어요.</p>');
  paint($('#library'),'<h2>'+(all?'전체 놀이':'내 놀이')+'</h2>'+(all?'':'<div class="mine">'+mine.map(game).filter(Boolean).map(x=>'<div class="panel row">'+icon(x.image)+esc(x.name)+'</div>').join('')+'</div>'));
 }
 const unhide=onReturn(()=>{if(current()&&!busy)void refresh(true);});
 void refresh(true);
 return ()=>{closed=true;unhide();clearTimeout(timer);};
}
