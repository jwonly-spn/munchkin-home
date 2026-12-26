import {displayPhrase} from '../phrase-example.js';
import {btn,esc,icon,paint,sw,fmt,onReturn,pageHidden} from './ui.js';
import {setupSteps,runStep,agoText} from '../bot-shell.js';
import {collectStarts} from '../board-ui.js';
import {runningGames} from '../board-moment.js';
import {songLabel,nextSong,nextToast} from '../songs-ui.js';
import {runningLine,widgetAct} from '../games-ui.js';
import {preview,badge} from '../plan-ui.js';
import {autoThanksOn,thanksOne} from '../thanks-one.js';
import {onKeyAction,keyLabel,keyOf} from '../keymap.js';
import {readReactionSettings,saveReactionSettings} from '../core-editor.js';
import {pageFor,rowsFor,textOf,matchesGift} from './rows.js';

import {game,otherRounds,picks,openGame,label,blocked} from './catalog.js';

const art=['peek-happy','plate','cookie-hero','cookie-mini-1','cookie-mini-2','cookie-mini-3'].map(n=>'<img alt="" src="/bot/mascot/'+n+'.webp">').join('');
const avatar=n=>'<span class="avatar">'+(n?esc(Array.from(n)[0]):icon('UserRound'))+'</span>';
const person=r=>r.tag?btn('person:'+r.tag,esc(r.nickname),'','plain personLink'):esc(r.nickname);
import {reactions as work,groupOf,focusOf,groupOn,summary,switches} from './groups.js';

export function mountHome({view,openPerson,shell,status,update,api,navigate,toast,pages,isCurrent}){
 const $=s=>view.querySelector(s),chat=shell.chat,column=window.junBotChat?.column;
 const one=thanksOne({api,toast,escape:esc,refresh:()=>void tick(),uid:'bot-home'});
 let showAllWork=false,expanded='',closed=false,timer,live,tab=0,data,steps,settings,tasks=[],extra=[],starts=[],busy=false,armed,seq=0;
 const valid=()=>!closed&&isCurrent();
 const unhide=onReturn(()=>{if(valid()){void tick();void read();}});
 let lastBoard=0;
 function display(){
  const f=data.features,b=f.board;
  if(live!==b.onAir){
   live=b.onAir;
   if(column&&live){column.hidden=false;chat.wake();}
   if(!live)window.junBotChat?.restore();
   view.innerHTML='<div class="home grow '+(live?'':'before')+'"><div class="left"><section class="panel col" id="tasks"></section><section class="panel col game prepGames" id="games"></section></div>'+
    (live?'<section class="panel col" id="conversation"><div class="tabs"></div><div id="track"></div><div class="chat grow" id="messages"></div><form class="field" id="write"><input maxlength="200" aria-label="먼치킨 이름으로 채팅" placeholder="먼치킨 이름으로 채팅하기"><button class="icon" aria-label="보내기">'+icon('SendHorizontal')+'</button></form></section>':'<section class="panel col workload" id="work"></section>')+'</div>';
  }
  update(b);
  if(live){taskView(f);conversation(f);}
  else before(b);
  games();
 }
 function before(b){
  const all=setupSteps({imported:status().imported,spoon:shell.spoon,room:shell.room}).filter(x=>!x.optional);
  steps=all.filter(x=>!x.done);
  const s=steps[0],a=s?.action,waiting=s?.key==='link'&&shell.spoon?.available===false;
  $('#tasks').className=s?'panel col prep':'panel row ready';
  const done=all.length-steps.length;
  const progress='<div class="prepProgress" aria-hidden="true">'+all.map(x=>'<i class="'+(x.done?'done':x===s?'current':'')+'"></i>').join('')+'</div>';
  const action=a?btn('step',esc(a.label),'ChevronRight','primary big',a.disabled||a.busy?'disabled':''):
   waiting?btn('spoonCheck','지금 다시 확인','RotateCcw','primary big'):btn('spoonlink','스푼 연결','Link','primary big');
  paint($('#tasks'),s?'<div class="between"><h2>지금 할 일</h2><small>'+done+' / '+all.length+' 완료</small></div>'+progress+
   '<div class="col steps grow"><h3>'+esc(s.title)+'</h3>'+
   (s.how?.length?'<ol>'+s.how.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>':'<p>'+esc(s.text)+'</p>')+
   (steps[1]?'<p class="mut nextStep">다음 단계　'+esc(steps[1].title)+'</p>':'')+'</div><div class="row prepAction">'+action+
   btn('startHelp','준비 순서','CircleHelp','plain')+'</div>':
   (status().connection?.mode==='paused'?'<img src="/bot/mascot/peek-happy.webp" alt=""><div><h3>봇을 멈춰 뒀어요.</h3><p>[봇 다시 켜기]를 누르면 다시 일해요.</p></div>':'<img src="/bot/mascot/peek-happy.webp" alt=""><div><h3>준비 다 됐어요.</h3><p>방송을 켜면 봇이 알아서 들어와요.</p></div>'));
  if(!settings){paint($('#work'),'<p role="status">봇 반응 설정을 확인하고 있어요.</p>'+btn('retrySettings','다시 확인','RotateCcw','plain'));return;}
  const d=settings.draft,free=status().plan?.plus===false;
  const active=work.filter(g=>groupOn(d,g,free));
  const top=work.filter(g=>active.includes(g)||[0,2].includes(g.ids[0]));
  const items=showAllWork?work:top;
  paint($('#work'),'<div class="between"><h2>봇 반응 <span class="num">'+active.length+'개 켜짐</span></h2>'+btn('thanks','편집 '+icon('ChevronRight'),'','plain mut')+'</div><div class="col grow worklist">'+
   items.map(g=>'<div class="row workline">'+btn('edit:'+g.ids[0],'<span class="col grow"><b>'+g.name+(g.ids[0]===5?badge():'')+icon('ChevronRight')+'</b><span class="small">'+esc(displayPhrase(summary(d,g,free)))+'</span></span>','','worklink')+'<small class="workStatus">'+(groupOn(d,g,free)?'켜짐':'꺼짐')+'</small>'+sw('switch:'+g.ids[0],g.name,groupOn(d,g,free))+'</div>').join('')+
   (top.length<work.length?btn('moreWork',showAllWork?'간단히 보기':'반응 '+work.length+'종 모두 보기',showAllWork?'ChevronUp':'ChevronDown','soft'):'')+'</div>'+
   '<div class="row last wrap"><b>지난 방송</b>'+btn('report',b.live?.endedAt?esc(b.live.title)+' · '+fmt(b.totals?.spoon)+'스푼':'방송 기록 보기','History','plain')+(b.live?.endedAt?btn('lastCard','미확인 카드','','plain'):'')+btn('classic','봇이 한 일 자세히 보기','','plain')+'</div>');
 }
 function taskView(f){
  const gifts=(f.thanks?.rows||[]).filter(r=>!r.thanked&&!r.below),questions=f.board.questions||[];
  tasks=[...gifts,...questions];
  const row=tasks[0],d=settings?.draft;
  const auto=d&&autoThanksOn(d)&&matchesGift(rowsFor(d,2),row?.amount,status().plan?.plus===false).some(x=>x.row.talk!==false&&textOf(x.row).trim());
  const shortcut=keyOf('bot.thanks');
  if(expanded!==row?.key)expanded='';
  if(!row){paint($('#tasks'),'<div class="empty grow">'+icon('CheckCheck')+'<h2>모두 확인했어요</h2><span class="mut">새 후원과 질문이 오면 여기에 보여요.</span>'+btn('board','상황판 열기','ChevronRight','plain')+'</div>');return;}
  paint($('#tasks'),'<div class="between"><h2>확인할 일 <span class="num">'+tasks.length+'</span></h2>'+btn('board',row.key?'자동 감사 '+(auto?'켜짐':'꺼짐'):'답을 기다리는 질문','ChevronRight','plain mut')+'</div>'+
   '<div class="hero row grow">'+(row.key?'<div class="dish">'+art+'<b>'+fmt(row.amount)+'</b></div>':avatar(row.nickname))+
   '<div><h3>'+person(row)+'님'+(row.key?'이 '+esc(row.amountText)+'을 보냈어요':'의 질문')+'</h3><p>'+esc(row.note||row.text)+'</p><div class="row">'+
   btn('done:'+(row.key||row.id),(row.key?'확인했어요':'답했어요')+(shortcut?'<kbd>'+esc(keyLabel(shortcut))+'</kbd>':''),'Check','primary big')+
   (row.key?btn('moreThanks',auto?'추가 인사':'감사 인사','','soft big'):btn('reply','답장','MessageCircle','soft big'))+'</div></div></div>'+
   (expanded?'<div class="extraThanks"><div id="pickThanks"></div>'+btn('sendThanks','감사 인사 보내기','SendHorizontal','primary')+btn('thanklist','목록 열기','','plain')+'</div>':'')+
   '<div class="queue">'+tasks.slice(1).map(r=>btn(r.tag?'person:'+r.tag:r.key?'thanklist':'board',avatar(r.nickname)+'<b>'+esc(r.nickname)+'</b><small>'+esc(r.amountText||'질문')+'</small><span class="grow">'+esc(r.note||r.text)+'</span><time>'+agoText(r.ago)+'</time>','','queued row')).join('')+'</div>');
  if(expanded)one.paint($('#pickThanks'),row,f.firstboard?.ask);
 }
 function games(){
  const running=live?[...runningGames(data),...extra]:[],playing=running[0],card=data.cards?.[playing?.key];
  starts=live?collectStarts(pages,data):[];
  const active=data.features.games?.active||null,line=active&&runningLine(active);
  const controls=active?'<div class="row">'+(active.kind==='chosung'?'<button class="soft" data-gm-w="hint">힌트</button>':'')+'<button class="plain" data-gm-w="stop">끝내기</button></div>':'';
  const ids=picks().slice(0,4);
  const buttons=ids.map(id=>{
   const g=game(id);
   return btn('play:'+id,armed===id?'한 번 더 눌러 시작':label(g,status().plan),g.image,'soft');
  }).join('')+(ids.length<4?btn('all','놀이 더하기','Plus','soft'):'');
  paint($('#games'),'<div class="between"><h2>'+esc(line?.k||playing?.title||(live?'바로 시작':'내 놀이'))+(live?'':' <small>방송 전에는 설정을 열어요</small>')+'</h2>'+btn('all','전체 놀이','ChevronRight','plain')+'</div>'+
   (playing?'<div class="mid col grow"><b class="puzzle">'+esc(line?.v||playing.text||card?.lines?.[0]||'진행 중')+'</b><small>'+esc(line?.t||card?.lines?.slice(1).join(' '))+'</small></div><div class="row">'+running.map(r=>btn('resume:'+(r.key==='games'?active.kind:r.key),esc(r.title)+' 열기','Gamepad2','soft')).join('')+'<div class="grow"></div>'+controls+'</div>':
   '<div class="favorites">'+buttons+'</div>'));
 }
 function conversation(f){
  const s=f.songs||{},joins=f.board.joins||[],box=$('#messages');
  paint($('.tabs'),['방송 채팅','신청곡 '+(s.waiting||0),'입장 '+joins.length].map((n,i)=>btn('tab:'+i,n,'',i===tab?'selected':'')).join(''));
  paint($('#track'),s.playing||s.waiting?'<div class="track row">'+icon('Music2')+'<b class="grow">'+esc(songLabel(s.playing||s.next?.[0]))+'</b>'+btn('next','다음 곡','SkipForward','plain')+btn('songs','','ListMusic','icon','aria-label="신청곡 열기"')+'</div>':'');
  const bottom=box.scrollHeight-box.clientHeight-box.scrollTop<60;
  const rows=tab===2?joins:chat.feed?.rows||[];
  if(tab===1)paint(box,(s.next||[]).map((x,i)=>'<div class="row song">'+icon('Music2')+'<div class="grow"><b>'+esc(songLabel(x))+'</b><small>'+esc(x.nickname)+'</small></div><small>대기 '+(i+1)+'</small></div>').join('')+btn('songs','신청곡 전체 보기','ChevronRight','plain'));
  else{
   const message=r=>'<div class="msg '+(r.kind==='bot'?'botline':'')+'">'+(r.kind==='bot'?icon('Bot'):avatar(r.nickname))+'<div class="grow"><div class="flex">'+(r.tag?person(r):'<b>'+esc(r.nickname)+'</b>')+(r.amount?'<small>'+icon('Gift')+fmt(r.amount)+'스푼</small>':'')+'<time>'+esc(r.at?new Date(r.at).toTimeString().slice(0,5):'')+'</time></div><p>'+esc(tab===2?'들어왔어요':r.text)+'</p></div></div>';
   if(!rows.length)paint(box,'<p class="mut">'+(tab===2?'아직 들어온 사람이 없어요.':'첫 채팅을 기다려요.')+'</p>');
   else reconcileChat(box,rows,message,bottom&&!tab);
  }
  if(!tab&&bottom)box.scrollTop=box.scrollHeight;
  $('#write').style.display=tab?'none':'';
  $('#write input').disabled=!status().running;
 }
 async function tick(){
  clearTimeout(timer);const visit=++seq;
  try{
   const d=await api('board');
   const rounds=d.features?.board?.onAir?await Promise.all([api('f/playroom/state').catch(()=>null)]):[];
   if(!valid()||visit!==seq)return;
   if(!d.features?.board)throw Error('방송 상태를 확인하고 있어요.');
   $('#boardWarning')?.remove();
   if(typeof lastBoard!=='undefined')lastBoard=Date.now();
   data=d;extra=otherRounds(...rounds);display();
  }catch(e){
   if(!valid()||visit!==seq)return;
   if(!data){view.textContent=e.message;view.insertAdjacentHTML('beforeend',btn('retryBoard','다시 확인','RotateCcw','soft'));}
   else if(!$('#boardWarning'))view.insertAdjacentHTML('afterbegin','<div id="boardWarning" role="status" class="row notice">방송 정보를 다시 불러오고 있어요. 지금은 이전 정보가 보여요.'+(typeof lastBoard!=='undefined'&&lastBoard?' 마지막 확인 '+new Date(lastBoard).toLocaleTimeString('ko-KR'):'')+'</div>');
  }
  finally{if(valid()&&visit===seq)timer=setTimeout(()=>{if(!pageHidden())void tick();},live?1200:3000);}
 }
 let readId=0;
 async function read(){
  const id=++readId;
  try{
   const next=await readReactionSettings(()=>api('settings?view=bot-home'));
   if(valid()&&id===readId)settings=next;
  }catch(e){if(valid()&&id===readId)toast(e.message);}
  if(valid()&&id===readId&&typeof data!=='undefined'&&data)display();
 }
 view.onsubmit=async e=>{
  e.preventDefault();
  const input=$('#write input'),old=column?.querySelector('.bc-input');
  if(!input.value.trim()||!old||busy)return;
  busy=true;const value=input.value,prior=old.value;
  try{old.value=value;await chat.submit();if(!old.value&&input.value===value)input.value='';else toast('채팅을 보내지 못했어요. 연결을 확인해 주세요.');}
  finally{old.value=prior;old.dispatchEvent(new Event('input'));busy=false;}
 };
 view.onchange=e=>one.change(e);
 view.onclick=async e=>{
  const b=e.target.closest('button');
  if(b&&one.handle(b))return;
  if(b?.dataset.gmW){
   const game=data.features.games.active;
   if(game)await widgetAct(b,game.kind,{api,toast,gameId:game.id,refresh:tick});
   return;
  }
  const a=e.target.closest('[data-a]')?.dataset.a;if(!a||busy)return;
  const [key,...parts]=a.split(':'),id=parts.length?parts.join(':'):undefined,i=Number(id);busy=true;
  try{
   if(key==='moreWork'){showAllWork=!showAllWork;before(data.features.board);return;}
   if(key==='startHelp')return window.junHelpBot.ask('첫 방송 준비');
   if(key==='retryBoard')return await tick();
   if(key==='retrySettings')return await read();
   if(key==='lastCard'||key==='report'){
    const b=data.features.board,lk=b.live?.endedAt&&b.liveKey;
    const part=key==='lastCard'?'card':'summary';
    return navigate('report',{kind:lk?part+':'+lk:part});
   }
   if(key==='moreThanks'){expanded=expanded?'':tasks[0]?.key;taskView(data.features);return;}
   if(key==='sendThanks'){if($('#pickThanks .to-line[data-empty]'))return toast('보낼 감사 문구를 확인해 주세요.');if(expanded&&expanded===tasks[0]?.key)await one.send(expanded);}
   else if(key==='done'){
    const row=tasks[0];if(!row||id!==String(row.key||row.id))return;
    if(row.key)await api('f/thanks/check',{key:row.key});else await api('f/board',{action:'answered',id:row.id});
   }else if(key==='tab'||key==='reply'){tab=key==='tab'?i:0;conversation(data.features);if(!tab)$('#write input').focus();return;}
   else if(key==='person')return openPerson(id);
   else if(key==='next')nextToast(await nextSong(api,{before:data.features.songs?.playing}),{api,toast,done:tick});
   else if(key==='step')await runStep(steps[0].action.go,{toast,navigate,after:()=>shell.refresh()});
   else if(key==='spoonCheck')await runStep('check',{toast,navigate,after:()=>shell.refresh()});
   else if(key==='usage')return void window.junHelpBot?.open();
   else if(key==='edit'||key==='switch'){
    const g=groupOf(i),free=status().plan?.plus===false;
    if(free&&i===5)return preview('greetings');
    if(!settings)return navigate(pageFor(i),{kind:i});
    const owner=status().ownerId;
    const doc=key==='edit'?settings:await readReactionSettings(api);
    if(!valid()||status().ownerId!==owner)return;
    const d=doc.draft,n=focusOf(d,g,free);
    if(key==='switch'&&groupOn(d,g,free)!==groupOn(settings.draft,g,free)){
     await read();return toast('설정이 바뀌었어요. 상태를 확인하고 다시 눌러 주세요.');
    }
    if(key==='edit'||i===5&&!rowsFor(d,5).length)return navigate(pageFor(n),{kind:n});
    if(i===6&&!d.songSettings?.enabled&&d.actSettings?.enabled===false)return navigate('songs');
    if(i===4&&d.playroomSettings?.on?.clock&&(await api('f/playroom/state')).schedules.length)return navigate('entry',{kind:11});
    if(!valid()||status().ownerId!==owner)return;
    const state=switches(doc,owner,free);
    try{
     const changes=state.toggle(g);
     const saved=await saveReactionSettings(api,doc.response,d,changes);
     for(const group of changes)doc.response.groupRevisions[group]=saved.groupRevisions[group];
     settings=doc;state.commit();
    }finally{await read();}
   }else if(key==='all')return navigate('play',{kind:'all'});
   else if(key==='resume')return openGame(navigate,id);
   else if(key==='play'&&id!=null){
    const g=game(id),s=starts.find(s=>s.page===g.page&&(g.page!=='games'||s.id==='games:'+id));
    if(blocked(g,status().plan))return preview(['lotto','draw'].includes(id)?id:g.page);
    if(!s)return openGame(navigate,id);
    if(armed!==id){armed=id;games();setTimeout(()=>{if(valid()&&armed===id){armed=null;games();}},4000);return;}
    armed=null;const msg=await s.run({api,escape:esc,num:fmt,toast,navigate,page:s.page,refresh:tick});if(msg)toast(msg);
   }else if(key==='classic')return navigate('home',{classic:true});
   else return navigate(key);
   if(valid())void tick();
  }catch(err){toast(err.message);}finally{busy=false;}
 };
 const off=onKeyAction('bot.thanks',()=>{const b=$('[data-a^="done:"]');if(!b)return false;b.click();});
 window.addEventListener('jun-settings-saved',read);
 view.innerHTML='<div class="panel" role="status">방송 정보를 확인하고 있어요.</div>';
 void read();void tick();
 return ()=>{closed=true;unhide();one.destroy();off();clearTimeout(timer);window.removeEventListener('jun-settings-saved',read);window.junBotChat?.restore();};
}

// 남은 첫 줄의 위치를 지키고 새 줄만 붙인다.
export function reconcileChat(box,rows,html,follow){
 const key=r=>JSON.stringify([r.at,r.kind,r.tag,r.nickname,r.text,r.amount]);
 const old=box._last===null?box._rows||[]:[];
 const keys=rows.map(key);
 let skip=old.length?old.indexOf(keys[0]):0;
 if(skip<0)skip=old.length;
 let same=0;
 while(same<keys.length&&old[skip+same]===keys[same])same++;
 if(!same)box.replaceChildren();
 else{
  const anchor=box.children[skip],top=anchor.offsetTop,scroll=box.scrollTop;
  for(let i=0;i<skip;i++)box.firstElementChild.remove();
  while(box.children.length>same)box.lastElementChild.remove();
  if(!follow&&skip)box.scrollTop=scroll+anchor.offsetTop-top;
 }
 if(same<rows.length)box.insertAdjacentHTML('beforeend',rows.slice(same).map(html).join(''));
 box._last=null;box._rows=keys;
}
