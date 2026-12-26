import {installHelpDock} from './help-dock.js';
import {sectionPage,mountSection} from './sections.js';
import {setSettingsPages} from '../settings-one.js';
import {pageHidden,btn,esc,icon,paint,panel,prepareSheet} from './ui.js';
import {badge,locked,plusPages} from '../plan-ui.js';
import {installFinder} from './find.js';
import {installWelcome} from './welcome.js';
import {mountBank} from './bank.js';
import {mountManagers} from './managers.js';
import {mountPeople} from './people.js';
import {mountHome} from './home.js';
import {runStep,setupSteps} from '../bot-shell.js';
import {mountReactions} from './reactions.js';
import {playPad} from './pads.js';
import {bindSoundPads} from '../quick-deck.js';

import {rail,sections,position,remember,destination,trail,placeName,reactions as reactionKeys} from './navigation.js';
import {game,gameFor,blocked} from './catalog.js';
import {mountPlay} from './play.js';
import {mountPets,petApi} from './pets.js';
import {mountBossPip} from '../kiugi-home/pip.js';
import {mountSongs} from './songs.js';
import {openDrawer} from './drawer.js';

const get=id=>document.getElementById(id);

// 머리줄 봇 상태 알약(12/18 "5살 아이도"): 지금 상태(now) + 다음에 할 일(next) 한 줄. 누르면 go 가 하는 일, go 가 없으면 tip 을 짧게 알린다.
//  go: 'home'(홈 방송 준비 칸) · 'spoonlink'(스푼 연결 화면) · 'turnOn'(봇 켜기 — 홈 준비 칸의 [켜기]와 같은 일) · 'spoonCheck'(연결 다시 확인)
//  방송 전에는 켜는 단추가 없다: 스푼 연결과 봇 켜기를 끝내 두면 방송을 시작할 때 봇이 저절로 들어간다(bot-shell.js setupSteps 의 '봇 켜기' 칸 글과 같은 뜻).
//  left = 홈 방송 준비 칸과 같은 남은 단계 수(setupSteps 에서 끝나지 않은 필수 칸). 남아 있으면 "준비 완료"라고 하지 않는다.
export function botState({down=false,s=null,on=false,live=false,resume=false,spoon=null,room=null,alerts=false,imported=true,left=0}={}){
 const wait='잠시만 기다려 주세요.';
 if(down)return{now:'프로그램 연결 확인 중…',next:'',dot:'off',tip:wait};
 if(s?.starting)return{now:'봇 켜는 중…',next:'',dot:'off',tip:wait};
 if(s?.stopping)return{now:'봇 멈추는 중…',next:'',dot:'off',tip:wait};
 if(on)return{now:'봇 일하는 중',next:'',dot:'',tip:'봇이 방송에서 일하고 있어요. 잠깐 쉬게 하려면 [봇 멈추기]를 눌러요.'};
 // 바로 옆에 [봇 다시 켜기]가 있어 알약은 상태만 말한다(누를 곳을 하나로)
 if(resume)return{now:'봇 쉬는 중',next:'',dot:'off',tip:'봇을 멈춰 뒀어요. 옆의 [봇 다시 켜기]를 누르면 다시 일해요.'};
 if(imported===false)return{now:'봇 준비 전',next:'기록부터 시작해요',dot:'off',go:'home',tip:'누르면 홈의 방송 준비 칸으로 가요.'};
 const sp=spoon||{};
 if(sp.available===false)return{now:'봇 준비 전',next:'스푼 연결을 아직 쓸 수 없어요',dot:'off',go:'spoonCheck',tip:'누르면 스푼 연결을 다시 확인해요.'};
 if(!sp.linked&&!room?.enabled)return{now:'봇 준비 전',next:'스푼 연결 필요',dot:'off',go:'spoonlink',tip:'누르면 스푼 연결 화면이 열려요.'};
 if(!sp.enabled&&!room?.enabled)return{now:'봇 꺼짐',next:'눌러서 켜기',dot:'off',go:'turnOn',tip:'누르면 봇이 켜져요. 그다음 방송을 시작하면 봇이 들어가요.'};
 if(live)return{now:'봇 쉬는 중',next:alerts?'옆 알림을 봐 주세요':'잠시만 기다려 주세요',dot:'off',tip:alerts?'옆에 뜬 알림을 눌러 확인해 주세요.':wait};
 if(left>0)return{now:'봇 준비 중',next:'남은 준비 '+left+'개',dot:'off',go:'home',tip:'누르면 홈의 방송 준비 칸으로 가요.'};
 return{now:'봇 준비 완료',next:'방송을 켜면 들어가요',dot:'',tip:'방송을 시작하면 봇이 저절로 들어가요. 따로 켤 단추는 없어요.'};
}

export function install(ctx){
 const {shell,status,navigate,names,tools}=ctx;
 const canShow=key=>sectionPage(key)||position(key)?.tab[1]==='play'||['home','kiugi','battle','songs','people','managers','bank','subscriber','thanklist','shop'].includes(key)||reactionKeys.includes(key);
 const pending=new Map();
 const read=ctx.api;
 let epoch=0,defaultsKey;
 const forget=()=>{epoch++;pending.clear();defaultsKey=undefined;};
 for(const type of ['jun-settings-saved','jun-account','jun-sync'])window.addEventListener(type,forget);
 ctx={...ctx,async api(route,body){
  if(body!==undefined){forget();try{return await read(route,body);}finally{forget();}}
  if(!['settings','settings?view=bot-home','settings?view=bot-songs','settings?view=bot-managers','sounds/defaults','search-state','command-help'].includes(route))return read(route);
  const s=status(),k=JSON.stringify([epoch,s?.ownerId,s?.profile,shell.spoon?.linkedAt,window.junApp?.build?.version,route]);
  const bundled=route==='sounds/defaults';
  if(bundled&&defaultsKey!==k){pending.delete(defaultsKey);defaultsKey=k;}
  let task=pending.get(k);
  if(!task){
   task=read(route);pending.set(k,task);
   const clear=()=>{if(pending.get(k)===task)pending.delete(k);};
   task.then(bundled?undefined:clear,clear);
  }
  return structuredClone(await task);
 }};
 void prepareSheet().catch(()=>{});
 const body=document.body,workspace=document.querySelector('.workspace');
 const link=document.createElement('link');
 link.rel='stylesheet';link.href='/bot/v/ceb52036917d/bot-new/frame.css';document.head.append(link);
 const side=panel(body,'bot-rail'),head=panel(workspace,'bot-heading');
 const help=installHelpDock(()=>openGuide());
 workspace.prepend(head.host);
 let owner='',profileKey='';
 let page=body.dataset.workspacePage||'home',board,custom=false;
 const dark=()=>body.dataset.theme==='on';
 const sidebar=side.querySelector('#view'),heading=head.querySelector('#view');
 function menu(){
  const active=position(page)?.group;
  help.update(active);
  const item=([name,image,key])=>btn('rail:'+key,name+(key==='album'?badge('PRO'):''),image,'nav');
  const s=shell.spoon,linked=s?.linked&&!shell.room?.ownerMismatch&&!shell.room?.wrongAccount;
  const key=linked?[s.linkedAt,status()?.ownerId,shell.room?.liveId].join('/'):'';
  if(key!==profileKey){
   profileKey=key;owner='';
   if(key)ctx.api('dj-profile').then(r=>{if(key===profileKey)owner=r.nickname;}).catch(()=>{});
  }
  const dj=s?.nickname||s?.user?.nickname||owner;
  const photo=s?.user?.profileImageUrl||s?.profileImageUrl||'/bot/mascot/peek-happy.webp';
  const account=!linked&&custom?'':linked?btn('account','<img class="face" referrerpolicy="no-referrer" alt="" src="'+esc(photo)+'"><b>'+esc(dj)+'</b>','','account row','aria-label="내 계정"'):
   btn('spoonlink','스푼 연결하기','Link','account row');
  const focus=side.activeElement?.dataset?.a;
  paint(sidebar,'<aside class="col"><img class="logo" alt="먼치킨 BOT" src="/bot/brand/lockup-bot-'+(dark()?'dark':'light')+'.png">'+
   btn('search','무엇을 할까요?<kbd>Ctrl K</kbd>','Search','finder soft','aria-label="무엇을 할까요? 검색"')+
   '<nav class="grow">'+rail.map(item).join('')+'</nav>'+btn('usage','사용법 물어보기','CircleHelp','nav')+'<div class="between">'+item(['설정','Settings','prefs'])+
   btn('theme','',dark()?'Sun':'Moon','icon','aria-label="밝게 또는 어둡게" title="밝게 / 어둡게"')+'</div>'+
   account+'</aside>');
  for(const el of sidebar.querySelectorAll('[data-a^="rail:"]')){
   const on=el.dataset.a==='rail:'+active;
   if(el.classList.contains('active')===on)continue;
   el.classList.toggle('active',on);
   if(on)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  }
  if(focus&&!side.activeElement)sidebar.querySelector('[data-a="'+focus+'"]')?.focus({preventScroll:true});
 }
 let choice,classicView=false,stateTip='',petPlace='',season='';
 const history=trail();
 let restore,stopRestoring;
 const scrollAreas=['#library','#round','.uBody','.uRail','.mine','.uList'];
 const viewRoot=()=>get('content')?.querySelector('[id^="bot-"]')?.shadowRoot;
 function scrollState(){
  const root=viewRoot(),saved={content:get('content')?.scrollTop||0};
  const query=root?.querySelector('#gameQuery')?.value;
  if(query)saved.gameQuery=query;
  for(const selector of scrollAreas){
   const y=root?.querySelector(selector)?.scrollTop;
   if(y)saved[selector]=y;
  }
  return saved;
 }
 function restorePage(){
  const saved=restore;restore=null;
  if(!saved)return;
  if(saved.search)find(saved.search);
  const root=viewRoot(),content=get('content');
  if(!content||!saved.scroll)return;
  const input=root?.querySelector('#gameQuery');
  if(input&&saved.scroll.gameQuery){input.value=saved.scroll.gameQuery;input.dispatchEvent(new Event('input'));}
  const apply=()=>{
   let waiting=false;
   for(const [selector,y] of Object.entries(saved.scroll)){
    if(selector==='gameQuery')continue;
    const el=selector==='content'?content:root?.querySelector(selector);
    if(el){el.scrollTop=y;if(el.scrollHeight-el.clientHeight<y)waiting=true;}
    else if(y)waiting=true;
   }
   return waiting;
  };
  if(!apply())return;
  // 놀이와 키우기는 목록 자료가 먼저 도착해야 원래 위치로 내릴 수 있다.
  const observer=new MutationObserver(()=>{if(!apply())stop();});
  observer.observe(root||content,{subtree:true,childList:true});
  const timer=setTimeout(stop,4000);
  function stop(){clearTimeout(timer);observer.disconnect();content.removeEventListener('wheel',stop);stopRestoring=undefined;}
  content.addEventListener('wheel',stop,{passive:true});stopRestoring=stop;
 }
 window.addEventListener('jun-page',restorePage);
 window.addEventListener('jun-account',()=>{history.clear();restore=null;stopRestoring?.();});
 function goBack(){
  const prev=history.last();
  if(prev)return navigate(prev.key,{kind:prev.kind,classic:prev.classic,returnTo:prev});
  if(classicView)return navigate(page,{kind:choice});
  return navigate(position(page)?.tab[1]==='play'?'play':'home');
 }
 function backButton(){
  if(!history.last()&&page==='home'&&!classicView)return '';
  const label=history.last()?placeName(history.last()):'이전 화면';
  return btn('return','뒤로 · '+esc(label),'ChevronLeft','plain backLink','aria-label="'+esc(label)+' 돌아가기" title="'+esc(label)+' 돌아가기"');
 }
 function top(title,stats){
  const pos=position(page);
  if(!pos||pos.group==='home')return backButton()+'<div class="grow"><h1 title="'+esc(title)+'">'+esc(title)+'</h1>'+stats+'</div>';
  const {tabs,tab}=pos,plan=status()?.plan;
  const name=(k,t)=>t+(k==='album'?badge('PRO'):k==='managers'?'':plusPages[k]||k==='flows'?badge():'')+((k==='album'||k==='flows'||plusPages[k])&&locked(plan,k)?icon('Lock'):'');
  const row=tabs.map(t=>btn('tab:'+t[1],name(t[1],t[0]),'','','aria-pressed="false"')).join('');
  // 화면이 하나뿐인 묶음은 탭 대신 제목을 보여 준다
  if(tabs.length===1)return '<div class="row top">'+backButton()+'<h1>'+esc(tab[0])+'</h1>'+(pos.group==='pets'&&season?'<span class="mut season">'+esc(season)+'</span>':'')+'</div>';
  const others=sectionPage(page)||pos.group==='crowd'||tab[1]==='play'||reactionKeys.includes(page)?[]:tab.slice(1).filter(k=>k!==page&&Object.hasOwn(names,k));
  const more=others.length?'<details class="links"><summary>더보기 '+icon('ChevronDown')+'</summary><div class="col">'+others.map(k=>btn(k,name(k,esc(names[k])))).join('')+'</div></details>':'';
  return '<div class="row top">'+backButton()+row+more+'</div>';
 }
 function update(){
  const s=status(),pause=get('bot-pause'),on=s?.running===true,room=shell.room;
  const live=board?.onAir??(room?.state==='live'),before=page==='home'&&!live;
  const edit=custom&&reactionKeys.includes(page);
  const title=edit?'봇 반응':page!=='home'?names[page]:before?'방송 준비':board?.live?.title||room?.title||'방송 중';
  const elapsed=board?.live?.startedAt?Math.max(0,Math.floor((Date.now()-board.live.startedAt)/1000)):0;
  const clock=[Math.floor(elapsed/3600),Math.floor(elapsed/60)%60,elapsed%60].map(v=>String(v).padStart(2,'0')).join(':');
  const stats=page==='home'&&live?'<div class="row stats"><span class="row"><i class="dot live"></i>방송 중　<span id="clock"></span></span><span>'+icon('Headphones')+' '+(board?.listeners?.now??'–')+'명</span><span>'+icon('Gift')+' '+(board?.totals?.spoon??'–')+'스푼</span></div>':'';
  const warnings=['bot-state','bot-test'].map(get).filter(e=>e&&!e.hidden&&(e.id==='bot-test'||!['','live','waiting','waiting-approval','off','starting','paused','on','enabled','unlinked','locked'].includes(e.dataset.state)));
  // 스푼 연결을 아직 쓸 수 없는 때(available false)는 아래 봇 상태 알약이 알린다(같은 말을 두 번 띄우지 않는다).
  const issue=before&&custom&&!shell.spoon?.linked?'':shell.spoon?.error||'';
  const alerts=(issue?btn('spoonlink',esc(issue),'','plain'):'')+warnings.map(b=>btn('alert:'+b.id,esc(b.querySelector('.bot-pill-main,.bot-wide')?.textContent||b.textContent),'','plain','title="'+esc(b.title)+'"')).join('');
  const resume=Boolean(pause&&!pause.hidden&&pause.dataset.action==='resume');
  const left=s&&shell.spoon?setupSteps({imported:s.imported===true,spoon:shell.spoon,room}).filter(x=>!x.done&&!x.optional).length:0;
  const st=botState({down:body.dataset.engine==='down',s,on,live,resume,spoon:shell.spoon,room,alerts:Boolean(alerts),imported:s?s.imported!==false:true,left});
  const focused=head.activeElement?.dataset?.a;
  paint(heading,'<main><header class="between">'+top(before&&!left&&st.dot!=='off'?'방송 대기':title,stats)+'<div class="row toolbar">'+(alerts?'<div class="alerts">'+alerts+'</div>':'')+
   btn('quiet','소리 멈추기','VolumeX','plain')+
   btn(st.go||'stateTip','<i class="dot '+st.dot+'"></i><b>'+esc(st.now)+'</b>'+(st.next?'<span class="next"><span class="sep"> · </span>'+esc(st.next)+'</span>':''),'','plain status','title="'+esc(st.tip)+'" aria-label="'+esc(st.now+(st.next?', '+st.next:''))+'"')+
   (pause&&!pause.hidden?btn('pause',esc(pause.textContent),on?'Pause':'Play','pause',pause.disabled?'disabled':''):'')+
   (custom&&!sectionPage(page)&&!['kiugi','battle'].includes(page)&&body.classList.contains('bot-extra')?btn('allSettings','전체 설정','Settings','plain'):'')+
   btn('extra','<span class="label">도구</span>','Ellipsis','plain more','aria-label="알림과 더 많은 도구" aria-expanded="'+body.classList.contains('bot-extra')+'" title="알림과 더 많은 도구"')+'</div></header></main>');
  stateTip=st.tip;

  const tab=position(page)?.tab[1];
  for(const el of heading.querySelectorAll('[data-a^="tab:"]')){
   const on=el.dataset.a==='tab:'+tab;
   if(el.classList.contains('here')===on)continue;
   el.classList.toggle('here',on);el.setAttribute('aria-pressed',String(on));
  }
  if(focused&&!head.activeElement)heading.querySelector('[data-a="'+focused+'"]')?.focus({preventScroll:true});
  const time=heading.querySelector('#clock');if(time&&board?.live?.startedAt)time.textContent=clock;
  menu();
 }
 function act(e){
  if(!sidebar.contains(e.target)&&!heading.contains(e.target))return;
  const key=e.target.closest('[data-a]')?.dataset.a;
  if(!key)return;
  if(key.startsWith('rail:')||key.startsWith('tab:')){
   const tab=key.startsWith('tab:')?key.slice(4):null,group=tab?position(tab).group:key.slice(5);
   let {key:target,kind}=destination(group,tab,names);
   if(group==='home'||group==='fun'&&position(page)?.tab[1]==='play'&&position(target)?.tab[1]==='play'){
    target=sections[group][0][1];kind=undefined;
   }
   if(!tab&&((plusPages[target]||target==='album'||target==='flows')&&locked(status()?.plan,target)||game(kind)&&blocked(game(kind),status()?.plan))){
    target=sections[group][0][1];kind=undefined;
   }
   void navigate(target,{kind});
  }else if(key==='return')void goBack();
  else if(key.startsWith('alert:'))get(key.slice(6))?.click();
  else if(key==='theme')get('theme-toggle')?.click();
  else if(key==='account')tools.show('account');
  else if(key==='search')find();
  else if(key==='usage')void window.junHelpBot.open();
  else if(key==='allSettings')void navigate(page,{classic:true,kind:choice});
  else if(key==='extra')body.classList.toggle('bot-extra');
  else if(key==='quiet'){silence();get('bot-sounds')?.click();}
  else if(key==='pause')get('bot-pause')?.click();
  else if(key==='stateTip'){if(stateTip)ctx.toast(stateTip);}
  else if(key==='turnOn'||key==='spoonCheck')void runStep(key==='turnOn'?'turn-on':'check',{toast:ctx.toast,navigate,after:()=>shell.refresh?.()});
  else {heading.querySelector('.links')?.removeAttribute('open');void navigate(key);}
  update();
  if(key==='extra'){
   const first=body.classList.contains('bot-extra')&&[...document.querySelectorAll('.desk-nav button:not(:disabled)')].find(b=>b.getClientRects().length);
   (first||heading.querySelector('[data-a=extra]'))?.focus();
  }
 }
 const silence=()=>window.dispatchEvent(new Event('bot-clip-stop'));
 side.addEventListener('click',act);head.addEventListener('click',act);
 window.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.defaultPrevented||e.isComposing||!body.classList.contains('bot-extra'))return;
  if(document.querySelector('dialog[open]')||head.querySelector('dialog[open]')||e.composedPath().some(el=>el?.matches?.('dialog,[aria-expanded=true]:not([data-a=extra]),details[open]')))return;
  body.classList.remove('bot-extra');update();
  heading.querySelector('[data-a=extra]')?.focus();
 });
 new MutationObserver(()=>{
  for(const id of ['bot-section','bot-heading','bot-rail','bot-home','bot-reactions','bot-play','bot-pets','bot-songs','bot-drawer','bot-people','bot-bank','bot-managers'])get(id)?.classList.toggle('dark',dark());
  update();
 }).observe(body,{attributes:true,attributeFilter:['data-theme']});
 window.addEventListener('jun-status',update);
 setInterval(()=>{if(!pageHidden())update();},1000);
 // 새 설정은 작업 영역 안에 열린다. 이전 설정 창으로 #content를 옮기지 않는다.
 setSettingsPages([]);
 body.classList.add('bot-new');
 bindSoundPads(n=>status()?.imported&&playPad(ctx.api,n));
 const welcome=installWelcome(ctx,head),find=installFinder(ctx,head);
 // 본창의 모든 물어보기 입구에서 같은 대화를 연다. 질문할 때만 설명 자료를 읽는다.
 let guide,request=0;

 const identity=()=>[status()?.ownerId,status()?.profile,shell.spoon?.linkedAt].join('/');
 let account=identity();
 function closeGuide(){
  const restore=help.dock.contains(document.activeElement);
  request++;guide?.remove();guide=null;
  help.expanded(false,restore);
 }
 async function openGuide(question){
  const ticket=++request;
  try{
   const {mountGuide}=await import('./guide-panel.js');
   if(ticket!==request)return;
   guide??=mountGuide(ctx,closeGuide,help);
   guide.open(question);
  }catch{closeGuide();ctx.toast('사용법을 열지 못했어요. 잠시 후 다시 시도해 주세요.');}
 }
 window.junHelpBot=Object.freeze({open:()=>openGuide(),ask:text=>openGuide(text),close:closeGuide,
  toggle:()=>guide?.expanded()?closeGuide():openGuide()});
 window.addEventListener('jun-account',closeGuide);
 window.addEventListener('jun-status',()=>{
  if(account!==identity()){account=identity();closeGuide();}
 });
 const original=tools.show;
 tools.show=(key,tag)=>{
  if(key==='helpbot')return window.junHelpBot.open();
  if(key==='recommend')return welcome.open();
  const result=original(key,tag);
  if(key==='opmsgs')return Promise.resolve(result).then(()=>{
   // 봉투의 알림칸은 기존 머리줄이 숨겨져도 보이게 한다.
   const panel=get('opm-panel');
   if(panel&&!panel.hidden){body.append(panel);panel.focus({preventScroll:true});}
  });
  return result;
 };
 update();
 // 보스가 나오면 어느 메뉴에서나 작은 창으로 보여 준다. 보스 토벌 탭을 보고 있을 때는 큰 화면에 맡긴다.
 mountBossPip({api:petApi(read),icon,bottom:76,isLive:()=>status()?.running===true,
  isBossScreen:()=>custom&&['kiugi','battle'].includes(page)&&petPlace==='boss',
  openBoss:()=>navigate('kiugi',{kind:'pet:boss'})});
 return {
  silence,
  beforeShow(key,opts){stopRestoring?.();history.enter(key,opts,scrollState());restore=opts?.returnTo;},
  direct(key,opts,imported){return custom&&imported&&!opts?.classic&&canShow(key)&&!get('content').classList.contains('mk-swap-hold');},
  saving(){return !!get('content')?.querySelector('[data-bot-saving]');},
  saveButton(){
   const pad=get('bot-section')?.shadowRoot.querySelector('[data-a="savePad"]');
   return pad&&(!pad.disabled||this.saving())?pad:null;
  },
  focusChat(){const input=get('bot-home')?.shadowRoot?.querySelector('#write input');if(input?.offsetWidth&&!input.disabled)input.focus();else{body.classList.add('bot-extra');shell.chat?.focusInput?.();}},
  show(key,{classic,imported,kind}){
   page=key;board=null;
   classicView=classic;
   if(key==='playroom'&&!classic){kind=kind||window.junPlayKind||location.hash.slice(1);delete window.junPlayKind;}
   choice=reactionKeys.includes(key)&&!Number.isInteger(kind)?undefined:kind;
   const play=position(key)?.tab[1]==='play';
   if(play&&key!=='play')choice=gameFor(key,kind)?.id;
   if(play)history.setKind(choice);
   remember(key,key==='report'&&typeof choice==='string'?choice.split(':')[0]:choice);
   custom=!classic&&imported&&canShow(key);
   body.classList.toggle('bot-native',custom);
   body.classList.remove('bot-extra');
   update();
   return custom;
  },
  async render(options){
   const {root,isCurrent,key}=options,kind=choice;
   const refocus=options.focusPref;
   const loading=document.createElement('div');
   loading.className='bot-loading';loading.setAttribute('role','status');
   const label=reactionKeys.includes(key)?'봇 반응':({people:'청취자 목록',home:'방송 정보',play:'놀이 목록',report:'방송 기록'})[key]||names[key]||'화면';
   loading.textContent=label+' 불러오는 중이에요.';
   root.replaceChildren(loading);
   let sheet;
   try{sheet=await prepareSheet();}
   catch{
    if(!isCurrent())return;
    loading.textContent='화면을 준비하지 못했어요. ';
    const retry=document.createElement('button');
    retry.textContent='다시 시도';retry.onclick=()=>{if(isCurrent())void navigate(key,{kind});};loading.append(retry);return;
   }
   if(!isCurrent())return;
   for(const root of [head,side])if(root.host.style.visibility==='hidden'){
    root.adoptedStyleSheets=[sheet];root.host.style.removeProperty('visibility');
   }
   const [id,mount]=sectionPage(page)?['section',mountSection]:({managers:['managers',mountManagers],bank:['bank',mountBank],subscriber:['bank',mountBank],shop:['bank',mountBank],thanklist:['bank',mountBank],people:['people',mountPeople],home:['home',mountHome],kiugi:['pets',mountPets],battle:['pets',mountPets],songs:['songs',mountSongs]})[page]||
    (reactionKeys.includes(page)?['reactions',mountReactions]:['play',mountPlay]);
   const host=panel(root,'bot-'+id,sheet);
   host.host.setAttribute('aria-busy','true');
   host.host.inert=true;
   try{
    return await mount({...ctx,...options,kind,goBack,setPlace:k=>{if(isCurrent())history.setKind(k);},onPetPlace:p=>{if(isCurrent()){petPlace=p;history.setKind('pet:'+p);}},onPetState:t=>{if(isCurrent()&&season!==t){season=t;update();}},onRecordKind:k=>{if(isCurrent())history.setKind(k);},openPerson:tag=>openDrawer(ctx,tag),host,view:host.querySelector('#view'),update:b=>{if(isCurrent()){board=b;update();}}});
   }finally{
    loading.remove();host.host.inert=false;host.host.removeAttribute('aria-busy');
    if(refocus&&isCurrent()&&document.activeElement===body)host.querySelector('.prefsGrid [aria-pressed=true]')?.focus({preventScroll:true});
   }
  }
 };
}
