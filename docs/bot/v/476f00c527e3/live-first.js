import {saveInputMixer} from './input-mixer-ui.js';
import {importSources} from './hotkey-preview.js';
import {shortcuts,actionFor} from './search-actions.js';
import {giftReviewRow} from './gift-review-ui.js';
import {liveTools,playLiveSounds} from './live-tools.js';
import {transferUI} from './live-transfer.js';
import {screens} from './live-views.js';
import {enterKey} from './calm-ui.js';
import {LIVE_TOPICS} from './topics.js';
import {readFavs,topicOrder} from './topic-fold.js';
import {recordNames,openRecord} from './plus-records.js';
import {liveNext} from './live-next.js';

const flags=['greeting','thanks','songs','games'], labels=['입장 인사','후원 감사','신청곡','미니게임'];
const number=n=>n==null?'—':n.toLocaleString('ko-KR');
const date=(at,weekday='long')=>new Date(at).toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday,timeZone:'Asia/Seoul'});
const clock=at=>new Date(at).toLocaleTimeString('ko-KR',{hour12:false,hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'});
const time=sec=>[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':');
const modeNote='스푼이 언제든 개발사에 배포 중단을 요청할 수 있고, 요청이 오면 중단될 수 있어요';

export function recommendedGame(bot){
 return bot.plus&&(!bot.plan?.trial||bot.plan.paid)?'가위바위보를 채팅에서 즐겨요.':'초성퀴즈를 채팅에서 즐겨요.';
}

export function interruptionNote({disconnectMs,skipReasons=[]}){
 const parts=[];
 if(disconnectMs>0){
  const seconds=Math.floor(disconnectMs/1000);
  const span=[];
  if(seconds>=60)span.push(Math.floor(seconds/60)+'분');
  if(seconds%60)span.push(seconds%60+'초');
  parts.push('연결 끊김 '+(span.join(' ')||'1초 미만'));
 }
 const names={protect:'방송 지키기 작동',light:'가벼운 모드',disk:'저장 공간 부족',busy:'연속 촬영 한도',motion:'후원 모션 없음',viewer:'시청 화면 없음',empty:'찍힌 장면 없음'};
 const reasons=skipReasons.map(key=>names[key]).filter(Boolean);
 if(reasons.length)parts.push('자동 박제 생략 · '+reasons.join(', '));
 return parts.join('　/　');
}

export function mountLive({ui,api,openProfile,refreshStatus,get,renderAccessControls}){
 // 시안의 rem 기준과 기존 세부 설정의 화면 배율을 서로 분리한다.
 const frame=document.createElement('iframe');
 frame.title='먼치킨 LIVE';frame.id='liveFirst';
 frame.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;border:0;z-index:9900;background:#f4f5f7';
 document.body.append(frame);
 const d=frame.contentDocument, $=(s,p=d)=>p.querySelector(s), all=(s,p=d)=>[...p.querySelectorAll(s)];
 d.open();d.write('<!doctype html><html><head></head><body></body></html>');d.close();
 const style=d.createElement('link');style.rel='stylesheet';style.href='/bot/v/476f00c527e3/live-first.css';d.head.append(style);
 d.documentElement.lang='ko';d.body.classList.add('live-first');
 const syncTheme=()=>d.documentElement.classList.toggle('dark',document.body.dataset.theme==='on');
 syncTheme();
 new MutationObserver(syncTheme).observe(document.body,{attributes:true,attributeFilter:['data-theme']});
 const sw=window.studioWindow;
 const post=(path,data)=>api(path,{method:'POST',body:JSON.stringify(data)});
 const state=()=>get().state, acct=()=>state().bridge.account, nick=()=>acct()?.nickname||'DJ';
 const connected=()=>Boolean(acct()?.id&&state().bridge.transportReady&&state().bridge.paired);
 const broadcast=()=>state().broadcast;
 const onAir=()=>broadcast().state==='streaming'||Boolean(broadcast().liveId&&broadcast().state!=='starting');
 window.junLiveBusy=()=>onAir()||!!bot.remote||state().startInProgress;
 const settings=()=>bot.settings||bot.defaults||{};
 const topicName=id=>LIVE_TOPICS.find(t=>t.id===id)?.label||'주제 선택';
 const enabled=()=>settings().mode==='studio'?[]:labels.filter((_,i)=>settings()[flags[i]]);
 // 칸 옮기기 안내는 새 PC에서도 바로 생긴다. 본체에서 확인한 기록과 화면에 남은 방송 설정을 본다.
 let previous=sw?.liveChoice==='resume';
 // 이전 판에서 열어 둔 메뉴 주소만 처리한다. 새 스튜디오의 화면 선택은 shell.js가 맡는다.
 const fromBbang=window.location?.search && new URLSearchParams(window.location.search).get('bbang');
 const entry={bot:()=>tools.library('봇 반응'),play:()=>tools.library('게임'),people:()=>tools.library('청취자'),
  audio:()=>detail('audio'),hotkeys:()=>tools.editor('hotkeys'),phone:()=>tools.editor('phoneremote'),
  records:()=>statistics(),settings:()=>preferences(),find:()=>search(),capture:()=>capture(),drawing:()=>capture('.tools-catch')};
 const bbangEntry=Object.hasOwn(entry,fromBbang)&&!state().features?.embedded;
 let pendingMenu=bbangEntry;
 if(bbangEntry){
  document.title=frame.title='MUMU Studio';
  // 메뉴 조회나 최초 설정이 실패해도 방송으로 돌아갈 수 있어야 한다.
  const home=document.createElement('button');
  home.className='btn sm';home.textContent='스튜디오로';
  home.style.cssText='position:fixed;bottom:12px;right:16px;z-index:10001';
  home.onclick=()=>location.replace('/bot/bbang/index.html');
  document.body.append(home);
 }
 try{previous||=Object.keys(localStorage).some(k=>/^(spoon\.broadcast-options\.v1|spoon\.broadcast-presets\.v1\.\d+|jun-studio-scenes|jun\.lastLiveAt)$/.test(k));}catch{}
 let step=0,bot={},accountPicker=false,lastId,editing=false,chat,tab=0,lastChat='',chatTemplates;
 let remindedAccount=null,greetingDraft=null;
 let busy=false,request=0,noticeTimer,lastResult='';
 const node=(tag,cls='',text='')=>{const e=d.createElement(tag);e.className=cls;e.textContent=text;return e;};
 function put(selector,text,parent=d){
  const e=typeof selector==='string'?$(selector,parent):selector;
  if(!e)return;
  let n=[...e.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
  if(!n&&!text&&text!==0)return;
  if(!n){n=d.createTextNode('');e.append(n);}
  if(n.textContent!==String(text))n.textContent=text;
 }
 function click(target,fn){
  const e=typeof target==='string'?$(target):target;
  if(!e)return;
  if(e.tagName!=='BUTTON'){e.role='button';e.tabIndex=0;e.onkeydown=ev=>{if(enterKey(ev)){ev.preventDefault();e.click();}};}
  e.onclick=ev=>{ev.preventDefault();Promise.resolve().then(()=>fn(e)).catch(err=>alertUser(err.message));};
 }
 function alertUser(text){
  $('.toast')?.remove();
  const e=node('div','toast',text);e.role='status';(all('dialog[open]').at(-1)||d.body).append(e);
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>e.remove(),4100);
 }
 function slots(){
  const box=e=>{if(!e||!e.offsetWidth)return null;const r=e.getBoundingClientRect();return {x:r.left,y:r.top,width:r.width,height:r.height};};
  const show=step===7&&!$('dialog[open]')&&!document.querySelector('dialog[open]')&&!document.hidden;
  return {viewer:show?box($('.phone')):null,stage:show?box($('.phone')):null,settings:box($('.sidebox')),munchkin:null};
 }
 const layout=()=>{if(!frame.hidden){window.junLiveSlots=slots;sw?.layoutSlots?.(slots());}};
 new ResizeObserver(layout).observe(d.documentElement);
 const back=document.createElement('button');
 back.textContent='← LIVE로 돌아가기';back.hidden=true;
 back.id='liveBack';
 document.body.append(back);
 back.onclick=()=>{frame.hidden=false;back.hidden=true;layout();renderAccessControls();void sync();};
 function detail(key='prep'){
  $('dialog[open]')?.close();frame.hidden=true;back.hidden=false;window.junLiveSlots=null;
  document.querySelector('.dock-tab[data-tab="'+key+'"]')?.click();
  window.dispatchEvent(new Event('resize'));
 }
 function modal(title){
  $('dialog[open]')?.close();
  const dlg=node('dialog'),head=node('div','row between'),body=node('div','stack');
  const close=node('button','flat','✕');close.ariaLabel='닫기';close.onclick=()=>dlg.close();
  head.append(node('h2','',title),close);body.append(head);dlg.append(body);
  dlg.onclose=()=>{dlg.remove();layout();};d.body.append(dlg);dlg.showModal();layout();
  return {body,close:()=>dlg.close(),button(label,fn,primary=false){
   const b=node('button','btn'+(primary?' primary':''),label);body.append(b);click(b,fn);return b;
  }};
 }
 function input(value,hint,type='text'){
  const e=node('input','field');e.type=type;e.placeholder=hint;e.ariaLabel=hint;e.value=value??'';return e;
 }
 async function save(part){
  request++;
  bot=await post('/api/live-bot',{...part,accountId:bot.accountId});
  if(step===5)paintHomeTools();
  return bot;
 }
 const nextLive=liveNext({d,node,input,click,current:()=>bot,settings,onAir,state,bg,title:()=>onAir()?broadcast().title:ui.title.value,
  notice:()=>onAir()?broadcast().notice||'':ui.liveNotice.value,setNotice:v=>change(ui.liveNotice,v),
  setTitle:v=>change(ui.title,v),post,api,refreshStatus,paint,alertUser,layout,
  update:async()=>{request++;bot=await api('/api/live-bot');}});
 const tools=liveTools({nextLive,modal,node,click,input,api,post,current:()=>bot,alertUser,save,d,go});
 playLiveSounds(api,()=>bot,alertUser,()=>state().effectMixer);
 function choose(i){
  all('[data-mode]').forEach((b,n)=>{b.classList.toggle('active',i===n);b.ariaPressed=String(i===n);});
 }
 function toggle(b,on){b.classList.toggle('off',!on);b.ariaChecked=String(on);}
 function spoon(){
  const ok=connected();
  put('.eyebrow',ok?'스푼 웹 로그인 완료':'방송할 스푼 계정 연결');
  put('h1',ok?'이 계정으로 방송할까요?':'방송할 계정을 연결해 주세요');
  put('.pane p',previous&&!ok?'쓰던 스푼 계정을 연결하면 홈으로 돌아가요.':'방송에 사용할 스푼 계정을 확인해 주세요.');
  put('.account strong',ok?nick():'스푼 연결 대기 중');put('.account small',ok&&acct().tag?'@'+acct().tag.replace(/^@/,''):'');
  $('[data-other]').hidden=!ok;
  $('.conf').hidden=!ok||previous;
  put('.conf span',nick()+'의 스푼 방송을 열어요.');
  put('.conf .row:last-child span','다음 화면에서 골라요.');
  put('.primary',ok?'이 계정 사용':'방송할 계정 연결');
  const login=()=>sw?.openLogin?sw.openLogin():ui.connect.click();
  click('[data-other]',login);
  if(previous)$('.steps').replaceChildren();
  $('[data-resume]').hidden=previous||!ok;
  $('.resume-note').hidden=previous;
  click('[data-resume]',resumeHome);
  click('.primary',async()=>{
   if(!connected())return login();
   if(bot.accountId!==acct().id)return alertUser('연결한 계정을 확인하고 있어요.');
   if(previous||bot.settings)return resumeHome();
   go(4);
  });
 }
 async function resumeHome(){
  previous=true;accountPicker=false;
  if(!connected()||!bot.accountId||bot.accountId!==acct().id)return go(3);
  if(!bot.settings)await save({greeting:false,thanks:false,songs:false,games:false,commands:[]});
  go(5);
 }
 const transfer=transferUI({node,click,modal,api,alertUser,current:()=>({...bot,name:nick(),reactions,
  connect:()=>post('/api/chat/connect',{force:true}),
  check:async()=>{request++;bot=await post('/api/live-bot',{recheck:true});paint();}
 }),done:(view,message)=>{
  request++;bot=view;lastId=bot.accountId;go(bot.settings?5:4);alertUser(message);
 }});
 function setup(){
  let blank=false;
  function pick(i){
   blank=i===1;choose(i);
   all('.switch').forEach(b=>toggle(b,!blank));
  }
  all('[data-mode]').forEach((b,i)=>click(b,()=>pick(i)));
  all('.switch').forEach((b,i)=>{b.ariaLabel=labels[i];click(b,()=>toggle(b,b.ariaChecked!=='true'));});
  put(all('.feature small')[2],'채팅으로 받은 곡을 순서대로 모아요.');
  put(all('.feature small')[3],recommendedGame(bot));
  click('.footbtn button',()=>go(3));
  click('.primary',async()=>{
   const selected=Object.fromEntries(all('.switch').map((b,i)=>[flags[i],b.ariaChecked==='true']));
   await save({...selected,commands:[]});
   go(5);
  });
 }
 function go(n){
  if(onAir()&&n!==7)n=7;
  if(settings().mode==='remote'&&n===6)n=5;
  $('.access-menu:popover-open')?.hidePopover();
  step=n;editing=false;d.body.innerHTML=screens[n];
  if(bbangEntry){
   const brand=$('.brand')||$('header.intro>div');
   if(brand){
    const logo=node('img');logo.src='/bot/bbang/cat.png';logo.alt='';logo.style.width='28rem';
    brand.replaceChildren(logo,'MUMU Studio');
    brand.style.cssText='display:flex;align-items:center;gap:6rem;white-space:nowrap;font-weight:700';
   }
  }
  click('[data-theme]',()=>{
   localStorage.setItem('jun-theme',document.body.dataset.theme==='on'?'0':'1');
   window.dispatchEvent(new Event('jun-theme-refresh'));
  });
  if(n===3)spoon();
  if(n===4)setup();
  if(n>=5){
   put('.profile b',nick());
   const nav=[()=>onAir()?showInfo():go(5),()=>onAir()?showInfo():go(6),reactions,
    ()=>tools.library(),()=>tools.library('청취자'),()=>statistics(),preferences];
   all('.railitem').forEach((b,i)=>click(b,nav[i]));
   click('.profile',preferences);click('.search',search);
   if(n!==7){
    put('.status b',n===9?'방송 종료':'방송 전');
    put('.status .row:last-child',settings().mode==='studio'?'봇 꺼짐':'봇 대기 중');
   }
  }
  if(n===5){previous=true;accountPicker=false;home();}
  if(n===6)prepare();
  if(n===7)live();
  if(n===9)summary();
  paint();layout();
 }
 function plusRecord(key){
  $('dialog[open]')?.close();
  const dlg=openRecord(key,{plan:bot.plan||{plus:bot.plus},busy:nextLive.busy,layout,api:(path,data)=>post('/api/bot/'+path,data)});
  if(!dlg)layout();
 }
 function statistics(){
  const m=modal('통계');
  if(bot.summary)m.button('이번 방송 요약',report,true);
  if(!nextLive.busy()||bot.plus)m.button('지난 방송과 비교하기'+(bot.plus?'':' · PLUS'),nextLive.reports);
  for(const key of ['compare','replay','vault'])if(bot.plus||!nextLive.busy())m.button(recordNames[key]+(bot.plus?'':' · PLUS'),()=>plusRecord(key));
  m.button('방송 리포트',()=>tools.editor('report'));
  m.button('방송 상황판',()=>tools.editor('board'));
  m.button('후원 감사 목록',()=>tools.editor('thanklist'));
 }
 function problems(){
  const active=window.junAlertView?.rows||state().alerts?.active||[];
  const b=broadcast(),rows=active.map(a=>[a.title,a.body].filter(Boolean).join('  '));
  if(b.reconnecting||b.inputLost)rows.push('송출을 다시 연결하고 있어요.');
  if(bot.error)rows.push('봇 기록을 확인해 주세요.');
  if(chat?.state==='disconnected')rows.push('채팅 연결이 끊겼어요.');
  return rows;
 }
 function soundStatus(){
  const cfg=state().inputMixer.settings;
  return ['mic','pc'].map((k,i)=>(i?'PC 소리':'마이크')+'  '+(cfg[k+'Muted']?'꺼짐':cfg[k+'Volume']+'%'));
 }
 function liveCheck(){
  const m=modal('방송 점검'),rows=problems();
  m.body.append(node('b','','지금 확인할 문제 '+rows.length+'건'));
  for(const s of rows.length?rows:['현재 표시된 문제가 없어요.'])m.body.append(node('p','',s));
  m.body.append(node('b','','음향 점검'),node('p','',soundStatus().join('　')));
  m.button('소리 · 입력 장치 확인 · 예전 스튜디오',()=>detail('audio'));
  m.button('봇 반응 진단',()=>tools.editor('diagnosis'));
  m.body.append(node('b','','방송 소식'),node('small','',broadcast().notice||'등록한 공지가 없어요.'));
  m.button('공지 확인 · 수정',infoDialog);
 }
 function preferences(){
  const m=modal('설정');
  if(onAir())m.button('방송 점검 · 소식',liveCheck);
  if(sw?.memo)m.button('메모 · 방송일과 진행 상태',()=>sw.memo('toggle'));
  if(!nextLive.busy())m.button('이용권 비교',()=>{m.close();nextLive.plans();});
  if(!bot.remote&&(bot.plus||!nextLive.busy()))m.button('방송 묶음',()=>{m.close();return nextLive.sets();});
  m.button('매니저 명령',()=>tools.editor('managers'));
  m.button('휴대폰 리모컨',()=>tools.editor('phoneremote'));
  if(!onAir()){
   const remote=settings().mode==='remote';
   m.button(remote?'다른 기기 연결 끊기':'다른 기기 방송에 연결',async()=>{
    if(bot.remote)await post('/api/live-remote',{action:'disconnect',accountId:bot.accountId});
    await save({mode:remote?'together':'remote'});m.close();go(5);
   });
   m.button('스푼 계정 연결',()=>{accountPicker=true;go(3);});
  }
  m.button(onAir()&&!bot.remote?'자동 답장 설정 · 명령어':'봇 반응 · 명령어',reactions);
  if(!onAir()){
   m.button('기록 가져오기',transfer.pick);
   if(sw?.dataSafety&&sw.update)m.button('업데이트 · 백업과 복구',()=>nextLive.safety(sw,transfer.review));
   else m.button('백업과 복구',transfer.review);
  }
  m.button('소리 · 입력 장치 · 예전 스튜디오',()=>detail('audio'));
  m.button('예전 스튜디오 · 세부 설정과 라이브콜',()=>detail());
  m.button('먼치킨 계정',()=>sw?.account('login'));
  if(bbangEntry)m.body.append(node('b','','MUMU Studio'));
  else m.body.append(node('b','','먼치킨 LIVE · 스푼 승인 없는 비공식 프로그램'),node('small','',modeNote));
 }
 function search(){
  const m=modal('찾기'),q=input('','기능이나 명령어 찾기');m.body.append(q);
  const rows=[['방송 시작 · 방제 · 방송 제목',()=>go(6)],['자동 답장 · 입장 인사 · 후원 감사 · 명령어',reactions],['소리 · 마이크 · 예전 스튜디오',()=>detail('audio')],['방송 배경',backgrounds],['설정 · 계정',preferences],['통계 · 방송 요약',statistics],['확장·콘텐츠',()=>tools.library()],['다른 봇에서 데이터 가져오기',importData],...(onAir()?[['박제 · 지금 찍기',()=>capture()],['채팅 도구 · 예전 스튜디오',()=>detail('chat')],[$('.expand')?.ariaLabel||'시청 화면 확대',()=>{$('dialog[open]')?.close();$('.expand').click();}],['지금 확인할 문제 · 방송 소식 · 음향 점검',liveCheck]]:[]),...(sw?.memo?[['메모 · 방송일과 진행 상태',()=>sw.memo('toggle')]]:[]),...tools.search,...['compare','replay','vault'].map(key=>[recordNames[key],()=>plusRecord(key)]),['방송 설정 묶음',nextLive.sets]];
  const list=node('div','stack');m.body.append(list);
  let current;
  const call=(path,data)=>data===undefined?api('/api/bot/'+path):post('/api/bot/'+path,data);
  const draw=()=>{
   list.replaceChildren();
   const text=q.value.trim(),key=s=>s.replace(/[!\s]/g,'').toLowerCase();
   const found=shortcuts(text,current).map(r=>tools.search.some(([, ,page])=>page===r.page)?r:{...r,open:()=>tools.editor('manual')});
   for(const [i,[name,open,page]] of rows.entries()){
    const terms=({games:'초성퀴즈 업다운 가위바위보',flows:'말로 만들기 자동화 틀 블록 조건 분기 변수 기다리기 반복 웹훅 외부 호출 가짜 채팅',diagnosis:'왜 답장 쿨타임 조건 실행 기록 지난 방송',thanks:'선물 스티커 콤보 수량 소리',playroom:'방송 배경 슬라이드 월간 순위 낚시 러시안 룰렛 !참가 !시작 !탕 전체순위 DJ 검색 멜론 유튜브 뮤직 외부음악'})[page]||'';
    if(!text?i>6:!key(name+' '+terms+(open===importData?' 구니 명령어 옮기기 에디봇 에디냥 ZIZI':'')).includes(key(text)))continue;
    found.push({name,open,page});
   }
   for(const r of found){
    const a=actionFor(r,current,text),pair=node('div','search-pair'),b=node('button','btn fill',r.name);
    b.append(node('small','mut',a.label));click(b,r.open||(()=>tools.editor(r.page,false,r.kind)));pair.append(b);
    if(a.run){
     const run=node('button','btn accent',a.action);
     click(run,async()=>{run.disabled=true;try{alertUser(await a.run(call));await load();}finally{run.disabled=false;}});pair.append(run);
    }
    list.append(pair);
   }
   if(!found.length)list.append(node('small','mut','다른 이름이나 명령으로 찾아보세요.'));
  };
  async function load(){try{await api('/api/live-tools');current=await call('search-state');}catch{current={pages:{},commands:[],locks:{}};}draw();}
  q.oninput=draw;q.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter')list.querySelector('button')?.click();};
  q.focus();draw();void load();
 }
 function paintHomeTools(){
  const active=enabled();
  all('.home-feature .switch').forEach((b,i)=>toggle(b,active.includes(labels[i])));
  if(settings().mode!=='remote')put('.status .row:last-child',bot.seat?.blocked?'중복 답장 방지 중':settings().mode==='studio'?'자동 기능 꺼짐':'자동 기능 대기 중');
 }
 function home(){
  put('h1',nick()+'님의 홈');put('.pagetop .mut',date(Date.now()));
  function openCheck(i){
   if(i===0){accountPicker=true;return go(3);}
   if(i===1)return get().lc?audioDetails():devices();
   if(i===2)return topics();
   if(i===4)return access(all('.todo .trow')[4],true);
   go(6);if(i===3)$('.inputs input')?.focus();
  }
  click('.todo button',()=>openCheck(get().checks.findIndex(c=>!c.ok)));
  all('.todo .trow').forEach((row,i)=>{
   if(i!==3){click(row,()=>openCheck(i));if(i===4)accessKeys(row);row.title=$('b',row).textContent+' 설정 열기';return;}
   const title=input(ui.title.value,'방송 제목을 적어 주세요');
   title.className='home-title mut';title.maxLength=ui.title.maxLength>0?ui.title.maxLength:100;
   title.oninput=()=>{change(ui.title,title.value);paint();};
   title.onkeydown=ev=>{if(enterKey(ev)){ev.preventDefault();title.blur();}};
   $('.mut',row).replaceWith(title);
   row.onclick=()=>title.focus();
  });
  click('.box .accent',reactions);
  if(bot.imported)put('.box h3','가져온 설정을 사용 중이에요');
  all('.tools .tool').forEach((e,i)=>{
   const row=node('div','row home-feature'),b=node('button','switch');
   b.role='switch';b.ariaLabel=labels[i];
   e.before(row);row.append(e,b);
   e.title=labels[i]+' 설정 열기';
   click(e,()=>i<2?editText(i):tools.editor(i===2?'songs':'games'));
   click(b,async()=>{
    b.disabled=true;
    try{await save({[flags[i]]:b.ariaChecked!=='true'});}finally{b.disabled=false;}
   });
  });
  const last=bot.summary;
  if(settings().mode==='remote')tools.remote();
  if(!last){
   $('.recent').replaceChildren(node('p','','방송을 마치면 여기에 요약이 생겨요.'));
   return;
  }
  put('.recent small','최근 방송　'+date(last.ended,undefined).split('일')[0]+'일');
  put('.recent h3',last.title||'제목 없음');
  click('.recent .btn',report);click('.listen',()=>bot.plus?detail('cue'):nextLive.example('recording'));
 }
 function report(){if(bot.summary)go(9);else alertUser('오늘 마친 방송이 없어요.');}
 function reactions(){
  const m=modal('봇 반응'),cfg=settings();
  const sample=text=>text.replaceAll('{이름}','청취자A').replaceAll('{수량}','10');
  m.body.parentElement.classList.add('reactions');
  m.body.append(node('small','','답장 예시예요. 눌러서 바꿔도 여기서는 채팅이 나가지 않아요.'));
  for(const [i,text] of [cfg.first,cfg.thank].entries()){
   const on=cfg[flags[i]],b=m.button('',()=>editText(i));
   b.className='reaction-row';
   const head=node('span','between');
   head.append(node('b','',i?'후원 감사 · 10스푼':bot.plus?'입장 인사 · 첫 방문':'기본 입장 인사'),node('span',on?'accent':'mut',on?'켜짐':'꺼짐'));
   b.append(head,node('span','reply',sample(text)));
  }
  const switches=node('div','row nowrap reaction-switches');
  for(const [i,k] of flags.entries()){
   if(i<2)continue;
   const b=node('button','btn',labels[i]+' · '+(cfg[k]?'켜짐':'꺼짐'));
   b.ariaPressed=String(cfg[k]);
   click(b,async()=>{await save({[k]:!cfg[k]});reactions();});
   switches.append(b);
  }
  m.body.append(switches);
  if(onAir())m.button('입장 인사 편집',()=>{m.close();editGreeting();});
  m.button('내 명령어 · '+(cfg.commands?.length||0)+'개'+(cfg.commandsEnabled===false?' · 꺼짐':''),commands);
  m.button('봇 반응 진단',()=>tools.editor('diagnosis'));
  m.button('인사 · 구독 · 말투 · 소리',()=>tools.library('봇 반응'));
  m.button('다른 봇에서 데이터 가져오기',importData);
  if(!onAir())m.button('홈으로',()=>go(5));
 }
 function importData(){
  const m=modal('다른 봇에서 데이터 가져오기');
  m.body.append(node('p','','사용하던 봇을 고른 뒤 명령어와 답장을 붙여 넣으세요.'));
  const list=node('div','source-list');m.body.append(list);
  for(const [,name,data] of importSources){
   const b=node('button');
   const more=data?'　·　먼치킨 봇에서 '+data.replace(/^명령어·/,'')+'도':'';
   b.append(node('b','',name),node('small','mut','여기서 명령어와 답장'+more));
   click(b,()=>tools.editor('hotkeys',true));list.append(b);
  }
 }
 function editText(i=0){
  const m=modal(labels[i]),key=flags[i],cfg=settings();
  let on=cfg[key];const b=m.button(on?'켜짐':'꺼짐',()=>{on=!on;b.textContent=on?'켜짐':'꺼짐';});
  const entries=[];
  for(const [name,label] of i?[['thank','후원 감사']]:[['first','첫 입장'],['again','재방문'],['regular','단골']]){
   if(!bot.plus&&['again','regular'].includes(name)){m.button(label+' 인사 · 잠김',()=>nextLive.example('greetings'));continue;}
   const e=input(cfg[name],!bot.plus&&name==='first'?'기본 입장 인사':label),example=node('div','previewtext');
   e.oninput=()=>example.textContent=e.value.replaceAll('{이름}','청취자A').replaceAll('{수량}','10');e.oninput();
   entries.push([name,e]);m.body.append(node('b','',!bot.plus&&name==='first'?'기본 입장 인사':label),e,example);
  }
  m.body.append(node('small','',i?'이름은 {이름}, 스푼 수는 {수량}으로 넣어요.':'{이름} 자리에 청취자 이름이 들어가요.'));
  if(i)m.button('스티커 · 수량 · 콤보와 소리'+(bot.plus?'':' · 잠김'),()=>bot.plus?tools.editor('thanks'):nextLive.example('greetings'));
  m.button('저장',async()=>{await save({[key]:on,...Object.fromEntries(entries.map(([k,e])=>[k,e.value]))});m.close();if(!onAir())go(step);alertUser('저장했어요.');},true);
 }
 function commands(){
  const m=modal('내 명령어'),rows=node('div','stack');
  m.button('소리 · 권한 · 쉬는 시간 설정',()=>tools.editor('hotkeys'));
  m.body.append(rows);
  function add({trigger='',response=''}={}){
   const row=node('div','row nowrap'),remove=node('button','btn sm','빼기');
   const cmd=input(trigger,'!명령어');cmd.style.width='135rem';remove.onclick=()=>row.remove();
   row.append(cmd,input(response,'답장 · {이름}'),remove);rows.append(row);
  }
  settings().commands.forEach(add);
  let enabled=settings().commandsEnabled!==false;
  const toggleCommands=m.button(enabled?'명령어 켜짐':'명령어 꺼짐',()=>{
   enabled=!enabled;toggleCommands.textContent=enabled?'명령어 켜짐':'명령어 꺼짐';
  });
  let explained=false;
  m.button('명령어 추가',()=>{
   if(!bot.plus&&rows.children.length>=10){
    if(explained||nextLive.busy())return alertUser('지금은 명령어를 10개까지 만들 수 있어요.');
    explained=true;return nextLive.example('hotkeys');
   }
   add();
  });
  m.button('저장',async()=>{
   await save({commandsEnabled:enabled,commands:[...rows.children].map(r=>({trigger:r.children[0].value,response:r.children[1].value}))});
   m.close();alertUser('명령어를 저장했어요.');
  },true);
 }
 function change(e,value,event='input'){
  e.value=value;e.dispatchEvent(new Event(event,{bubbles:true}));
 }
 // 초대·플랜 입력칸을 잠시 옮겨 써서 검색 결과와 시작 값을 그대로 이어 쓴다.
 function access(field,home=false){
  const opened=$('.access-menu:popover-open');
  if(opened)opened.hidePopover();
  const menu=node('div','access-menu'),radios=all('input',ui.visibility);
  menu.popover='auto';menu.role='dialog';menu.ariaLabel='공개 범위';
  const restores=[];
  function borrow(el){
   const place=document.createComment('LIVE');
   el.before(place);menu.append(el);restores.push(()=>place.replaceWith(el));
  }
  const close=()=>menu.hidePopover();
  const scroll=ev=>{if(!menu.contains(ev.target))close();};
  menu.onbeforetoggle=ev=>{
   if(ev.newState!=='closed')return;
   field.ariaExpanded='false';restores.forEach(restore=>restore());
   d.defaultView.removeEventListener('resize',close);
   d.removeEventListener('scroll',scroll,true);
   queueMicrotask(()=>menu.remove());
  };
  if(radios.some(r=>r.disabled)){
   menu.append(node('small','','방송 시작·진행 중에는 공개 범위를 바꿀 수 없어요.'));
  }else{
   const choices=node('div','access-choices');
   const buttons=radios.map((radio,i)=>{
    const label=radio.closest('label'),b=node('button');
    b.append(node('b','',$('strong',label).textContent),node('small','',$('small',label).textContent));
    b.ariaPressed=String(radio.checked);
    b.onclick=()=>{
     radio.click();buttons.forEach((el,j)=>el.ariaPressed=String(radios[j].checked));
     paint();
     if(!ui.fanPanel.hidden)ui.fanSearch.focus();
     else if(!ui.planPanel.hidden)ui.refreshPlans.focus();
     else close();
    };
    b.onkeydown=ev=>{
     if(enterKey(ev)){ev.preventDefault();b.click();return;}
     const delta={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[ev.key];
     if(delta){ev.preventDefault();buttons[(i+delta+radios.length)%radios.length].focus();}
    };
    choices.append(b);return b;
   });
   menu.append(choices);borrow(ui.fanPanel);borrow(ui.planPanel);
   for(const id of ['allAges','allowGuest'])borrow(document.getElementById(id).closest('label'));
   const foot=node('div','row');
   if(home){
    const edit=node('button','accent small','방송 목표 설정');
    edit.onclick=()=>{close();goal();};foot.append(edit);
   }
   const done=node('button','btn sm end','완료');done.onclick=close;foot.append(done);menu.append(foot);
  }
  d.body.append(menu);menu.showPopover({source:field});field.ariaExpanded='true';
  const rect=field.getBoundingClientRect(),win=d.defaultView;
  menu.style.left=Math.max(8,Math.min(rect.left,win.innerWidth-menu.offsetWidth-8))+'px';
  const below=win.innerHeight-rect.bottom,above=rect.top,up=below<340&&above>below;
  menu.style[up?'bottom':'top']=((up?win.innerHeight-rect.top:rect.bottom)+5)+'px';
  menu.style.maxHeight=(Math.max(150,up?above:below)-14)+'px';
  win.addEventListener('resize',close);d.addEventListener('scroll',scroll,true);
  $('button[aria-pressed=true]',menu)?.focus({preventScroll:true});
 }
 function accessKeys(field){
  field.ariaHasPopup='dialog';field.ariaExpanded='false';
  field.onkeydown=ev=>{
   if(enterKey(ev)||['ArrowDown','ArrowUp',' '].includes(ev.key)){ev.preventDefault();field.click();}
  };
 }
 function prepare(){
  const sets=node('button','btn sets-link','방송 묶음');
  $('.start').before(sets);click(sets,nextLive.sets);
  const field=$('.inputs .field'),title=input(ui.title.value,'방송 제목');
  title.className='';title.maxLength=ui.title.maxLength>0?ui.title.maxLength:100;
  field.firstChild?.nodeType===3&&field.firstChild.remove();field.prepend(title);
  title.oninput=()=>{change(ui.title,title.value);paint();};
  click('.topics .end',topics);
  click($('.double .field'),field=>access(field));accessKeys($('.double .field'));click(all('.double .field')[1],goal);
  click('.bgfield button',backgrounds);
  click('.start',async()=>{
   if(ui.start.disabled)return alertUser(get().checks.find(c=>!c.ok)?.next||ui.result.textContent||'방송 정보를 확인해 주세요.');
   if(pendingMix)return alertUser('음량을 저장한 뒤 다시 눌러 주세요.');
   if(window.junMixerPending?.())return detail('audio');
   const cfg=(await api('/api/status')).inputMixer.settings;
   if(step!==6||ui.start.disabled||pendingMix||window.junMixerPending?.())return;
   if(!get().lc&&cfg.mode==='split'&&(cfg.micMuted||cfg.micVolume===0)){
    $('.toast')?.remove();
    const m=modal(cfg.micMuted?'마이크가 음소거 상태예요':'마이크 음량이 0%예요');
    m.button('소리 확인으로 돌아가기',m.close,true);
    m.button('마이크 없이 시작',()=>{m.close();if(!ui.start.disabled)ui.start.click();});
    return;
   }
   ui.start.click();
  });
  void readOutputName();
  click('.mixer .switch',async b=>{
   if(state().inputMixer.settings.mode!=='split')return audioDetails();
   const monitor=b.ariaChecked!=='true';
   if(monitor&&!state().inputMixer.active)await post('/api/input-check',{device:ui.devices.value});
   await post('/api/voice-echo',{monitor});toggle(b,monitor);
  });
  all('.channel .between:nth-child(2)').forEach((e,i)=>click(e,i?pcDevices:devices));
  mixer();
 }
 function devices(){
  const m=modal('마이크 선택');
  for(const option of ui.devices.options)if(option.value)m.button(option.textContent,()=>{
   change(ui.devices,option.value,'change');renderAccessControls();paint();m.close();
  });
  m.button('장치 다시 찾기',()=>{ui.refresh.click();m.close();});
  m.button('PC 소리 · 마이크 세부 설정 · 예전 스튜디오',()=>detail('audio'));
 }
 // 따로 받기는 Windows 기본 출력의 루프백만 지원한다. 하나로 받기는 마이크와 같은 장치를 쓴다.
 let outputName='';
 navigator.mediaDevices?.addEventListener?.('devicechange',()=>{if(step===6)void readOutputName();});
 async function readOutputName(){
  let label='';
  try{
   const devices=await navigator.mediaDevices?.enumerateDevices();
   label=devices?.find(x=>x.kind==='audiooutput'&&x.deviceId==='default')?.label||'';
  }catch{}
  outputName=label||'Windows 기본 재생 장치';
  if(step===6){
   paintPcDevice();
   put('.pc-options .row span',outputName);
  }
 }
 function paintPcDevice(){
  const cfg=state().inputMixer.settings,field=all('.mixgrid .channel small')[1];
  if(!field)return;
  const name=cfg.mode==='single'?ui.devices.value||'장치 선택':cfg.pcEnabled?outputName||'Windows 기본 재생 장치':'PC 소리 끔';
  put(field,name);field.title=name;
 }
 function pcDevices(){
  const m=modal('PC 소리 선택'),mode=document.getElementById('inputMode'),pc=document.getElementById('pcEnabled');
  const save=document.getElementById('saveInputMixer'),list=node('div','pc-options');
  const locked=()=>mode.disabled||pc.disabled||save.disabled;
  if(locked()){
   m.body.append(node('small','mut',!state().inputMixer.available?'이 환경에서는 PC 소리를 따로 받을 수 없어요.':'소리 확인이나 방송, 설정 저장이 끝나면 바꿀 수 있어요.'));
   return;
  }
  let selected;
  function option(label,source,checked){
   const row=node('label','row'),radio=node('input');
   radio.type='radio';radio.name='pc-source';radio.checked=checked;
   radio.onchange=()=>{if(radio.checked)selected=source;};
   if(checked)selected=source;
   row.append(radio,node('span','',label));list.append(row);
  }
  list.append(node('b','','마이크와 따로 받기'),
   node('small','mut','Windows 기본 재생 장치의 소리는 알림음까지 방송에 나가요.'),
   node('small','mut','소리가 겹치지 않게 마이크는 PC 소리가 섞이지 않은 장치를 고르세요.'));
  option(outputName||'Windows 기본 재생 장치',{enabled:true},mode.value==='split'&&pc.checked);
  option('PC 소리 끄기 · 마이크만 받기',{enabled:false},mode.value==='split'&&!pc.checked);
  list.append(node('b','','한 장치에서 함께 받기'),node('small','mut','마이크와 PC 소리가 함께 들어오는 장치를 고르면 마이크 선택도 바뀌어요.'));
  for(const item of ui.devices.options)if(item.value)option(item.textContent,{device:item.value},mode.value==='single'&&item.selected);
  m.body.append(list);
  if(window.junHasUnsavedChanges?.())m.body.append(node('small','mut','세부 믹서에서 바꾼 입력 설정도 함께 적용돼요.'));
  const apply=m.button('적용',async()=>{
   if(!selected)return alertUser('장치를 골라 주세요.');
   if(locked())return alertUser('지금은 입력 설정을 바꿀 수 없어요.');
   const {device,enabled}=selected;
   if(device&&![...ui.devices.options].some(item=>item.value===device))return alertUser('장치가 바뀌었어요. 다시 골라 주세요.');
   const priorMode=mode.value,priorEnabled=pc.checked;
   mode.value=device?'single':'split';
   if(!device)pc.checked=enabled;
   apply.disabled=true;list.inert=true;
   try{
    if(!await saveInputMixer(device?['mode']:['mode','pcEnabled'])){
     mode.value=priorMode;pc.checked=priorEnabled;
     return alertUser(document.getElementById('inputMixerState').textContent||'입력 설정을 확인해 주세요.');
    }
    if(device)change(ui.devices,device,'change');
    await refreshStatus();renderAccessControls();paint();m.close();
   }finally{apply.disabled=false;list.inert=false;}
  },true);
 }
 function audioDetails(){
  const m=modal('소리 설정');
  m.body.append(node('small','','현재 입력 방식에서는 세부 믹서에서 소리를 조절해 주세요.'));
  m.button('세부 믹서 열기 · 예전 스튜디오',()=>detail('audio'));
 }
 let mixQueue=Promise.resolve(),pendingMix=0;
 function saveMix(patch){
  pendingMix++;
  const run=mixQueue.then(async()=>{
   if(window.junMixerPending?.())throw Error('소리 세부 설정에서 먼저 입력 설정 적용을 눌러 주세요.');
   await refreshStatus();
   const cfg=state().inputMixer.settings;
   if(cfg.mode!=='split'||window.junMixerPending?.())throw Error('소리 세부 설정을 확인해 주세요.');
   await post('/api/input-mixer',{...patch,requireSplit:true});
   await refreshStatus();
   if(Object.keys(patch).some(k=>state().inputMixer.settings[k]!==patch[k]))throw Error('음량 변경을 확인하지 못했어요. 소리 세부 설정을 확인해 주세요.');
  }).finally(()=>{pendingMix--;paint();});
  mixQueue=run.catch(()=>{});
  return run;
 }
 function mixer(){
  all('.channel').forEach((e,i)=>{
   const k=i?'pc':'mic';
   const scale=$('.scale',e),slider=input('','음량','range');
   slider.className='';slider.max=100;slider.ariaLabel=i?'PC 소리':'마이크';
   if(scale){
    scale.append(slider);
    const unmute=node('button','unmute','음소거 해제');
    unmute.hidden=true;
    unmute.ariaLabel=(i?'PC 소리':'마이크')+' 음소거 해제';
    $('b.small',e).before(unmute);
    click(unmute,async()=>{
     unmute.disabled=true;
     try{
      await saveMix({[k+'Muted']:false});
      const volume=state().inputMixer.settings[k+'Volume'];
      alertUser((i?'PC 소리':'마이크')+' 음소거를 해제했어요. '+(volume?'설정 음량 '+volume+'%':'음량이 0%라 소리가 나지 않아요.'));
     }
     finally{unmute.disabled=false;}
    });
   }
   else click(e,liveCheck);
   slider.oninput=()=>{slider.editing=true;scale.style.setProperty('--pos',slider.value+'%');put($('b.small',e),slider.value+'%');};
   slider.onchange=async()=>{
    slider.editing=false;
    try{
     await saveMix({[k+'Volume']:Number(slider.value)});
     if(pendingMix)return;
     const applied=state().inputMixer.settings;
     if(applied[k+'Muted'])alertUser('음량을 저장했어요. 소리를 보내려면 음소거 해제를 눌러 주세요.');
     else alertUser((i?'PC 소리':'마이크')+' 음량을 '+applied[k+'Volume']+'%로 저장했어요.');
    }
    catch(err){alertUser(err.message);}
   };
  });
 }
 function selectTopic(id){
  const radio=[...ui.topicChoices.querySelectorAll('input')].find(b=>b.value===id);
  if(radio){radio.click();renderAccessControls();localStorage.setItem('jun.live.topic',id);paint();}
 }
 function topics(){
  const m=modal('방송 주제(토픽)'),list=node('div','row');m.body.append(list);
  for(const id of topicOrder(LIVE_TOPICS.map(t=>t.id),{favs:readFavs()})){
   const b=node('button','btn sm',topicName(id));click(b,()=>{selectTopic(id);m.close();});list.append(b);
  }
  m.button('즐겨찾기 편집',()=>{
   const edit=modal('주제 즐겨찾기'),items=node('div','row');edit.body.append(node('small','','별표를 누른 순서대로 앞에 보여요.'),items);
   for(const el of all('.topic-item',ui.topicChoices)){
    const star=$('.topic-star',el),b=node('button','btn sm');
    const update=()=>{
     const on=readFavs().includes(el.dataset.topic);
     b.textContent=(on?'★ ':'☆ ')+topicName(el.dataset.topic);b.ariaPressed=String(on);
    };
    update();click(b,()=>{star.click();update();paint();});items.append(b);
   }
   edit.button('완료',topics,true);
  });
 }
 const goalKey=()=>'jun.live.heart.'+acct()?.id;
 const heart=()=>Number(localStorage.getItem(goalKey())||0);
 function goal(){
  const m=modal('방송 목표'),e=input(heart()||'','하트 목표 수','number');
  m.body.append(e,node('small','','하트 목표는 LIVE 화면에서 확인해요. 비워 두면 목표를 끕니다.'));
  const enabled=node('input'),label=node('label','row'),fields=node('div','stack');
  enabled.type='checkbox';enabled.checked=ui.goalEnabled.checked;enabled.disabled=ui.goalEnabled.disabled;
  label.append(enabled,'스푼 목표 사용');
  const title=input(ui.goalTitle.value,'목표 제목'),count=input(ui.goalCount.value,'목표 스푼 수','number');
  title.maxLength=ui.goalTitle.maxLength;count.min=ui.goalCount.min;count.max=ui.goalCount.max;
  fields.append(node('small','','목표 제목 · 1~10자'),title,node('small','','목표 스푼 수 · 10~100,000'),count);
  enabled.onchange=()=>fields.hidden=!enabled.checked;enabled.onchange();
  m.body.append(label,fields);
  m.button('저장',()=>{
   const value=Number(e.value);
   if(!Number.isSafeInteger(value)||value<0)return alertUser('하트 수를 다시 확인해 주세요.');
   if(ui.goalEnabled.disabled)return alertUser('방송 중에는 스푼 목표를 바꿀 수 없어요.');
   if(enabled.checked&&(!title.value.trim()||!count.value||!count.validity.valid))return alertUser('목표 제목과 스푼 수를 확인해 주세요.');
   change(ui.goalTitle,title.value);change(ui.goalCount,count.value);
   if(enabled.checked!==ui.goalEnabled.checked)ui.goalEnabled.click();
   localStorage.setItem(goalKey(),String(value));m.close();paint();
  },true);
 }
 function bg(){return broadcast().currentBackground||state().backgrounds?.find(b=>b.selected);}
 function backgrounds(){
  const m=modal('방송 배경'),list=node('div','album'),file=input('','사진 넣기','file');
  file.accept='image/png,image/jpeg,image/webp';m.body.append(list,file);
  function fill(rows){
   list.replaceChildren();
   for(const b of rows){
    const btn=node('button'),img=node('img');img.loading='lazy';img.src='/api/backgrounds/'+b.id+'/thumb';
    btn.append(img,node('small','',b.name));list.append(btn);
    click(btn,async()=>{
     await post('/api/backgrounds/select',{id:b.id});await refreshStatus();m.close();paint();alertUser('배경을 바꿨어요.');
    });
   }
  }
  fill(state().backgrounds||[]);
  file.onchange=async()=>{
   const image=file.files[0];if(!image)return;
   try{
    const value=await api('/api/backgrounds/add?name='+encodeURIComponent(image.name.replace(/\.[^.]+$/,'')),{method:'POST',body:image,headers:{'Content-Type':image.type}});
    fill(value.backgrounds);await refreshStatus();alertUser('사진을 눌러 배경을 선택해 주세요.');
   }catch(err){alertUser(err.message);}
  };
 }
 function paint(){
  if(step<5)return;
  const live=step===7,info=get(),{checks,topic,visibility,liveStats}=info,b=broadcast(),image=bg();
  const goalCount=heart(),goalName=goalCount?'하트':ui.goalEnabled.checked?ui.goalTitle.value:'목표 없음';
  const goalValue=goalCount||(ui.goalEnabled.checked?Number(ui.goalCount.value):0),goalText=goalName+(goalValue?' '+number(goalValue)+'개':'');
  const title=ui.title.value,ok=checks.filter(c=>c.ok).length;
  for(const img of all('.cover>img,.thumb,.recent img')){
   const id=img.closest('.recent')?bot.summary?.bg:step===9&&bot.summary?.bg?bot.summary.bg:image?.id;
   if(img.closest('.recent'))img.hidden=!id;
   const src=id?'/api/backgrounds/'+id+'/image':'';
   if(src&&img.getAttribute('src')!==src)img.src=src;
   if(!src)img.removeAttribute('src');
  }
  if(step===9)return;
  if(step===5)paintHomeTools();
  if(step===5&&$('.listen')){
   put('.listen',bot.plus?'녹화·재방송 · 예전 스튜디오':'녹화 다시 듣기 · PLUS');
   $('.listen').title=bot.plus?'녹화·재방송 · 예전 스튜디오':'PLUS · 월 3,000원';
  }
  if(step===5&&settings().mode==='remote'){
   put('.status b',bot.remote?'다른 기기 방송':'방송 전');put('.status .row:last-child',bot.remote&&bot.connected?'봇 연결됨':'봇 대기 중');return;
  }
  if(!live){
   put('.cover b',nick());put('.cover h2',title||'제목 미입력');
   $('.cover h2').classList.toggle('muted',!title);
   put('.pill',visibility);put('.pill:last-child',topicName(topic));
   put('.previewfoot .row',goalValue?goalName+' 목표':goalName);put('.previewfoot b',goalValue?number(goalValue)+'개':'');
  }
  if(step===5){
   put('.count','방송 준비　'+ok+' / 5');
   const miss=checks.findIndex(c=>!c.ok);
   put('.todo h2',ok===5?'방송 준비가 끝났어요.':ok===4&&miss===3?'제목을 정하면 준비가 끝나요.':checks[miss]?.next||'방송 준비 중');
   put('.todo button',['계정 확인','소리 설정','주제 선택','제목 적기','공개 범위 확인'][miss]||'스튜디오 열기');
   all('.progress span').forEach((e,i)=>e.classList.toggle('empty',i>=ok));
   const values=[nick(),info.lc?'라이브콜':ui.devices.value||'장치 선택',topicName(topic),title||'아직 정하지 않았어요',visibility+' · '+goalText];
   const check=$('.todo .check')?.cloneNode(true);
   all('.trow').forEach((e,i)=>{
    const done=checks[i]?.ok;
    if(i===3){
     const field=$('.home-title',e);
     if(d.activeElement!==field&&field.value!==title)field.value=title;
    }else put('.mut',values[i],e);
    e.classList.toggle('accent',!done);$('.mut',e).classList.toggle('accent',!done);
    if(done&&check&&$('.ring',e))$('.ring',e).replaceWith(check.cloneNode(true));
    if(!done&&$('.check',e))$('.check',e).replaceWith(node('i','ring'));
   });
   return;
  }
  if(step===6){
   put('.ready','방송 준비 '+ok+' / 5');$('.ready .check').hidden=ok!==5;
   put('.inputs .dim',title.length+'자');
   if(d.activeElement!==$('.inputs input'))$('.inputs input').value=title;
   const options=topicOrder(LIVE_TOPICS.map(t=>t.id),{favs:readFavs(),pull:topic});
   all('.topics span').forEach((e,i)=>{
    const id=options[i];put(e,topicName(id));click(e,()=>selectTopic(id));
    e.classList.toggle('chosen',id===topic);
    const svg=$('svg',e);if(svg)svg.style.display=topic===id?'':'none';
   });
   put('.double .field .row',visibility);put(all('.double .field .row')[1],goalText);
   put('.bgfield small',image?.name||'선택한 배경 없음');
   put('.channel small',ui.devices.value||'마이크 선택');paintPcDevice();
   put('.start',state().startInProgress?'시작하는 중':info.lc?'라이브콜 시작':'방송 시작');
  }
  const mix=state().inputMixer;
  all('.channel').forEach((e,i)=>{
   const k=i?'pc':'mic',cfg=mix.settings,vol=cfg[k+'Volume'],slider=$('input',e);
   const muted=cfg.mode==='split'&&cfg[k+'Muted'],unmute=$('.unmute',e);
   if(unmute)unmute.hidden=!muted;
   $('.track',e).style.setProperty('--vol',Math.min(100,Math.round(100*(mix[k+'Peak']||0)))+'%');
   if(slider&&(slider.editing||pendingMix))return;
   put($('b.small',e),(muted&&!unmute?'음소거 · ':'')+vol+'%');
   if(slider){
    slider.value=vol;slider.disabled=cfg.mode!=='split';
    slider.setAttribute('aria-valuetext',(muted?'음소거, 설정 음량 ':'')+vol+'%');
    $('.scale',e).style.setProperty('--pos',vol+'%');
   }
  });
  if(!live)return;
  put('.status b',time(Math.max(0,Math.floor((Date.now()-(b.startedAt||Date.now()))/1000))));
  const [mic,health]=all('.status>.row');
  put(mic,mix.settings.mode==='single'?'장치 입력':mix.settings.micMuted?'마이크 음소거 해제':mix.settings.micVolume===0?'마이크 0%':'마이크 켜짐');
  const issues=problems();health.title='방송 점검 · 소식';health.classList.toggle('accent',issues.length>0);
  put(health,issues.length?'점검 '+issues.length+'건':b.state!=='streaming'?'종료 확인 필요':b.reconnecting||b.inputLost?'송출 다시 연결 중':'송출 정상');
  put('.botstatus span',bot.error?'봇 기록 확인 필요':bot.owner==='bot'?'중복 답장 방지 중':bot.owner==='off'?'봇 꺼짐':bot.owner==='checking'?'담당 확인 중':bot.connected?'LIVE 봇이 답하고 있어요':'봇 다시 연결 중');
  put('.title b',b.title);put('.title small',nick());put('.ticker',b.notice||'공지 없음');put('.phone .pill',number(liveStats?.listeners));
  put(all('.quick .btn')[1],'신청곡 '+(bot.songs?.length||0));
  put(all('.tabs span')[1],'청취자 '+number(liveStats?.listeners));
  put(all('.tabs span')[2],'후원 '+(chat?.messages||[]).filter(x=>x.kind==='spoon').length);
  if(editing)return;
  $('.air-sets').hidden=!bot.plus;
  put('.sidebody .field',b.title);put('.sidebody .note',b.notice||'공지 없음');put('.bgfield b',image?.name||'배경 없음');
  put('.sidebody .topic',visibility+'　·　'+topicName(b.topic));
  put('.goal .between .row',goalValue?goalName+' 목표':'목표 없음');
  const progress=goalCount?liveStats?.totalLikes:liveStats?.totalSpoons;
  const goalLine=$('.goal .mut');
  goalLine.replaceChildren();
  if(goalValue)goalLine.append(node('b','accent',number(progress)),' / '+number(goalValue)+'개');
  $('.goalline').style.setProperty('--goal',(goalValue?Math.min(100,100*(progress||0)/goalValue):0)+'%');
 }
 function infoDialog(){
  const m=modal('방송 정보 수정'),b=broadcast(),id=b.liveId;
  for(const [key,label] of [['title','방송 제목'],['notice','공지']]){
   const saved=node('small','',label+' · '+(b[key]||'없음'));
   const draft=key==='title'?input(b[key],label):node('textarea','field');
   draft.value=b[key]||'';draft.ariaLabel=label;
   const status=node('small');
   m.body.append(saved,draft,status);
   m.button(label+' 적용',async btn=>{
    btn.disabled=true;
    try{
     if(broadcast().liveId!==id)throw Error('방송이 바뀌었어요.');
     if(key==='title'){
      const {token,liveId}=await api('/api/live-dashboard?kind=summary');
      if(id!==liveId)throw Error('방송이 바뀌었어요.');
      await post('/api/live-edit',{title:draft.value,token,liveId});change(ui.title,draft.value.trim());
     }else{await post('/api/notice',{notice:draft.value});change(ui.liveNotice,draft.value);}
     await refreshStatus();saved.textContent=label+' · '+(broadcast()[key]||'없음');status.textContent='적용했어요.';paint();
    }catch(err){status.textContent=err.message;}finally{btn.disabled=false;}
   },true);
  }
 }

 function quick(){
  const [edit,songs,call,memo]=all('.quick button');
  click(edit,editGreeting);
  click(songs,()=>tools.editor('songs'));
  tools.paintPins();
  if(broadcast().mode==='livecall'){put(call,'라콜 · 예전 스튜디오');call.classList.add('call-detail');}
  click(call,()=>broadcast().mode==='livecall'?detail():alertUser('라이브콜은 방송 시작 전에 스튜디오 세부 설정에서 골라 주세요.'));
  click(memo,()=>sw?.memo('toggle'));
 }
 function showInfo(){
  if($('.studio.expanded'))expandWatch(false);
  if(editing){
   const temp=node('div');temp.innerHTML=screens[7];$('.sidebox').replaceWith($('.sidebox',temp));
  }
  editing=false;
  if(!$('.air-sets')){
   const link=node('button','accent small air-sets','방송 묶음');
   $('.sidebox .subhead').append(link);click(link,nextLive.sets);
  }
  click('.sidebody .btn.wide',infoDialog);
  click('.sidebody .topic',e=>{if(!$('.access-locked'))e.after(node('small','access-locked','방송 중에는 공개 범위를 바꿀 수 없어요.'));});
  all('.sidebody .field').forEach(b=>click(b,infoDialog));
  click('.bgfield button',backgrounds);quick();paint();
 }
 function editGreeting(){
  if($('.studio.expanded'))expandWatch(false);
  if(editing)return;
  editing=true;
  $('.sidebox').outerHTML=screens[8];
  const edit=$('.editor'),b=$('.edit .switch'),keys=['first','again','regular'];
  const accountId=bot.accountId,liveId=broadcast().liveId;
  const draft={...settings(),...greetingDraft?.changes};
  let key=keys[0];
  function remember(){
   const changes={};
   for(const k of [...keys,'greeting'])if(draft[k]!==settings()[k])changes[k]=draft[k];
   greetingDraft=Object.keys(changes).length?{accountId,liveId,changes,key}:null;
  }
  click('.subhead button',showInfo);
  const more=node('button','accent small','다른 반응');$('.subhead').append(more);click(more,reactions);
  put('.example b',nick());toggle(b,draft.greeting);
  click(b,()=>{toggle(b,draft.greeting=!draft.greeting);remember();});
  const token=()=>{const t=node('b','','이름');t.contentEditable='false';return t;};
  function read(){
   const copy=edit.cloneNode(true);
   all('b',copy).forEach(t=>t.replaceWith('{이름}'));
   return copy.textContent;
  }
  function sample(){
   draft[key]=read();remember();put('#sample',draft[key].replaceAll('{이름}','청취자A'));
   put('.savehint',bot.owner==='bot'?'다음 LIVE 봇 사용 때 적용돼요.':'저장하면 다음 입장부터 적용돼요.');
  }
  function pick(i){
   key=keys[i];edit.replaceChildren();
   draft[key].split('{이름}').forEach((part,j)=>{if(j)edit.append(token());edit.append(part);});
   all('.pick span').forEach((e,j)=>e.classList.toggle('selected',i===j));sample();
  }
  all('.pick span').forEach((e,i)=>{if(!bot.plus){e.textContent=i?e.textContent+' · 잠김':'기본 인사';}click(e,()=>!bot.plus&&i?nextLive.example('greetings'):pick(i));});
  edit.onpaste=e=>{e.preventDefault();d.execCommand('insertText',false,e.clipboardData.getData('text/plain'));};
  edit.ondrop=e=>e.preventDefault();edit.oninput=sample;pick(bot.plus&&greetingDraft?keys.indexOf(greetingDraft.key):0);
  $('[data-insert]').onmousedown=e=>e.preventDefault();
  click('[data-insert]',()=>{
   edit.focus();const sel=d.getSelection(),range=sel.rangeCount?sel.getRangeAt(0):null,t=token();
   if(range&&edit.contains(range.commonAncestorContainer)){
    range.deleteContents();range.insertNode(t);range.setStartAfter(t);range.collapse(true);
   }else edit.append(t);
   sample();
  });
  click('[data-save]',async()=>{
   if(accountId!==bot.accountId||liveId!==broadcast().liveId)return;
   const pending=greetingDraft;
   await save({first:draft.first,again:draft.again,regular:draft.regular,greeting:draft.greeting});
   if(greetingDraft!==pending)return;
   greetingDraft=null;
   put('.savehint',bot.owner==='bot'?'저장됨 · 다음 LIVE 봇 사용 때 적용':bot.owner==='off'||!draft.greeting?'저장됨 · 인사 꺼짐':'저장됨 · 다음 입장부터 적용돼요.');
  });
  quick();paint();
 }
 function capture(selector='.tools-capture'){
  $('dialog[open]')?.close();
  const button=document.querySelector(selector);
  if(!button)return alertUser('박제 도구를 불러오는 중이에요.');
  button.click();
  const dialog=document.querySelector('.cap-dialog[open],.catch-dialog[open]');
  if(dialog){
   layout();
   dialog.addEventListener('close',()=>{layout();$('.capture')?.focus();},{once:true});
  }
 }
 function expandWatch(expanded){
  $('.studio').classList.toggle('expanded',expanded);
  const button=$('.expand');
  button.ariaPressed=String(expanded);
  button.ariaLabel=expanded?'시청 화면 축소':'시청 화면 확대';
  layout();
 }
 function live(){
  chat=null;listeners=null;tab=0;lastChat='';
  chatTemplates=all('.messages>div');$('.messages').replaceChildren();
  click('.stop',()=>ui.stop.click());
  click('.botstatus',transfer.handoff);
  click($('.status>.row'),async()=>{
   const cfg=state().inputMixer.settings;
   if(cfg.mode!=='split'||broadcast().mode==='livecall')return audioDetails();
   if(pendingMix)return alertUser('마이크 설정을 적용하고 있어요.');
   await saveMix({micMuted:!cfg.micMuted});
   const applied=state().inputMixer.settings;
   alertUser(applied.micMuted?'마이크를 음소거했어요.':'마이크 음소거를 해제했어요. 설정 음량 '+applied.micVolume+'%');
  });
  click('.capture',()=>capture());
  click('.expand',button=>{
   button.focus();
   expandWatch(!$('.studio.expanded'));
  });
  click(all('.status>.row')[1],liveCheck);
  const check=node('button','accent small','음향 점검');
  $('.watch .head .capture')?.before(check);click(check,liveCheck);
  for(const e of all('.watch .channel')){e.title='음향 점검';click(e,liveCheck);}
  all('.tabs span').forEach((e,i)=>click(e,()=>selectTab(i)));
  const field=input('',nick()+' 이름으로 채팅하기');field.className='';
  $('.chatfoot>span').replaceWith(field);
  const send=async()=>{
   const message=field.value.trim();
   if(!message||field.disabled)return;
   if(!chat||chat.state!=='connected')return alertUser('채팅 연결을 확인해 주세요.');
   field.disabled=true;
   try{
    await post('/api/chat/send',{epoch:chat.epoch,liveId:chat.liveId,clientId:crypto.randomUUID(),message});
    field.value='';
   }finally{field.disabled=false;field.focus();}
  };
  click('.send',send);
  field.onkeydown=e=>{if(enterKey(e)){e.preventDefault();send().catch(err=>alertUser(err.message));}};
  const chatTools=$('.chatfoot .row.mut');
  chatTools.textContent='채팅 도구 열기 · 예전 스튜디오';chatTools.ariaDescription='예전 스튜디오';
  click(chatTools,()=>detail('chat'));
  click('.phfoot .fill',()=>field.focus());
  showInfo();mixer();
 }
 const canManage=()=>!!openProfile&&!bot.remote&&connected()&&broadcast().state==='streaming';
 let lookingUp=false,listeners;
 function restoreName(id){
  if(!id||frame.hidden||step!==7||document.querySelector('dialog[open]')||$('dialog[open]'))return;
  const target=d.getElementById(id)||$('.tabs .selected');
  target?.focus();
 }
 function listenerName(row,place,page){
  const userId=page?row.id:row.userId,name=row.nickname||'';
  if(!canManage()||!name||!Number.isSafeInteger(userId)||userId<=0||userId===acct().id||row.automatic||row.group>1)return d.createTextNode(name);
  const {epoch,liveId}=page||chat;
  const button=node('button','listener-name',name);
  button.type='button';button.id=[place,liveId,epoch,row.seq,userId].join('-');
  button.title='누르면 청취자 관리를 열어요';button.setAttribute('aria-haspopup','dialog');
  button.onclick=async e=>{
   e.stopPropagation();
   const current=()=>canManage()&&step===7&&!frame.hidden&&broadcast().liveId===liveId&&
    (page?listeners?.page===page:chat?.epoch===epoch&&(place==='phone'||tab===0||tab===2));
   if(lookingUp||!current())return;
   lookingUp=true;
   try{
    const source=page||await post('/api/chat-person',{epoch,liveId,userId});
    const person=page?row:source.person;
    if(!current()||source.liveId!==liveId||person?.id!==userId||$('dialog[open]')||document.querySelector('dialog[open]'))return;
    // 기존 관리 창은 바깥 문서에 있다. 창을 띄우는 즉시 시청용 뷰를 내린다.
    const result=openProfile(person,source);
    const dialog=document.querySelector('#listenerDialog[open]');
    if(dialog){
     layout();
     dialog.addEventListener('close',()=>{layout();restoreName(button.id);},{once:true});
    }
    await result;
   }catch(err){if(current())alertUser(err.message);}
   finally{lookingUp=false;}
  };
  return button;
 }
 function paintListeners(page){
  listeners={page,enabled:canManage()};
  $('.messages').replaceChildren(...page.rows.map(p=>{
   const line=node('div');line.append(listenerName(p,'listener',page));return line;
  }));
 }
 async function selectTab(i){
  tab=i;lastChat='';listeners=null;
  all('.tabs span').forEach((e,j)=>e.classList.toggle('selected',j===i));
  if(i===1){
   const page=await api('/api/live-dashboard?kind=listeners');
   if(step===7&&tab===1&&page.liveId===broadcast().liveId)paintListeners(page);
  }else paintChat();
 }
 function paintChat(){
  if(step!==7||!chat)return;
  const sig=[tab,chat.liveId,chat.epoch,chat.lastSeq,broadcast().notice,canManage()].join(':');
  if(lastChat===sig)return;
  lastChat=sig;
  const focus=d.activeElement?.matches('.listener-name')?d.activeElement.id:null;
  all('.phone .msg').forEach(e=>e.remove());
  for(const row of chat.messages.filter(r=>!r.activity).slice(-2)){
   const line=node('div','msg'),name=node('b',row.userId%2?'warm':'');
   name.append(listenerName(row,'phone'));line.append(name,row.text);
   $('.phfoot').before(line);
  }
  if(focus?.startsWith('phone-'))restoreName(focus);
  const list=$('.messages');
  if(tab===1){
   if(listeners&&listeners.page.liveId!==chat.liveId){listeners=null;list.replaceChildren();}
   else if(listeners&&listeners.enabled!==canManage())paintListeners(listeners.page);
   if(focus?.startsWith('listener-'))restoreName(focus);
   return;
  }
  if(tab===3){list.replaceChildren(node('p','',broadcast().notice||'공지 없음'));return;}
  const bottom=list.scrollHeight-list.scrollTop-list.clientHeight<30,scroll=list.scrollTop;
  const rows=[];
  for(const r of chat.messages){
   if(tab===2&&r.kind!=='spoon')continue;
   if(r.kind==='spoon'){
    const gift=chatTemplates[3].cloneNode(true);
    $('b',gift).append(listenerName(r,'chat'),'님이 '+number(r.count)+'스푼을 보냈어요');
    gift.title='누르면 후원 감사 조건을 확인해요';gift.style.cursor='pointer';
    gift.onclick=()=>import('./reaction-log-ui.js').then(m=>m.explainLine(d,r));rows.push(gift);continue;
   }
   const dj=r.userId===acct()?.id;
   const line=chatTemplates[dj?2:r.userId%2?0:1].cloneNode(true);
   const content=$('.fill',line);content.replaceChildren($('.between',content));
   if(!r.automatic)$('.badge',line)?.remove();
   $('b',line).prepend(listenerName(r,'chat'));put('time',clock(r.receivedAt),line);$('.fill',line).append(r.text);
   if(!r.automatic&&r.text){
    content.title='누르면 봇 반응을 확인해요';content.style.cursor='pointer';
    content.onclick=()=>import('./reaction-log-ui.js').then(m=>m.explainLine(d,r));
   }
   rows.push(line);
  }
  list.replaceChildren(...rows);list.scrollTop=bottom?list.scrollHeight:scroll;
  if(focus?.startsWith('chat-'))restoreName(focus);
 }
 async function creditGift(g,b,duplicate=false,candidate){
  b.disabled=true;
  const id=bot.accountId;
  try{
   const result=await post('/api/live-credit',{accountId:id,receipt:g.receipt,duplicate,candidate});
   if(bot.accountId!==id)return;
   request++;bot=result;
   if(step===9)go(9);
   alertUser(duplicate?'이미 적립한 후원으로 표시했어요.':'후원 '+number(g.count)+'스푼을 적립했어요.');
   return true;
  }finally{b.disabled=false;}
 }
 function summary(){
  const s=bot.summary;
  if(!s)return go(5);
  const range=clock(s.started)+' – '+clock(s.ended);
  put('.summary h2',s.title);put('.summary small',date(s.started)+'　'+range);
  const mins=Math.floor((s.ended-s.started)/60000);
  put('.summary .row.small',(mins>=60?Math.floor(mins/60)+'시간 ':'')+(mins%60?mins%60+'분 ':mins?'':'1분 미만 ')+'방송');
  all('.metric strong').forEach((e,i)=>e.prepend(number([s.people,s.chats,s.hearts,s.spoons][i])));
  const note=interruptionNote(s);
  if(note)$('.summary').append(node('small','mut interruption-note',note));
  put('.receipt .badge',s.gifts.length+'건');
  const receipt=$('.receipt'),pattern=all('.giftrow,.detail');
  pattern.forEach(e=>e.remove());
  if(!s.gifts.length)receipt.append(node('p','',s.delegated?'BOT 담당 구간은 별도 기록이에요.':'집계한 후원이 없어요.'));
  let names;
  s.gifts.forEach((g,i)=>{
   const [row,thanks,credit]=pattern.map(e=>e.cloneNode(true));
   put('b',g.nickname,row);put('.accent',number(g.count)+'스푼',row);
   put('small',new Date(g.at).toLocaleTimeString('ko-KR',{hour:'numeric',minute:'numeric',timeZone:'Asia/Seoul'}),row);
   put('b',g.status==='sent'?'감사 인사 보냄':g.status==='off'?'감사 인사 꺼짐':g.status==='skipped'?'담당 변경':'전송 확인 필요',thanks);
   put('small',g.reply||'',thanks);$('.check',thanks).hidden=g.status!=='sent';
   const paid=Number.isSafeInteger(g.after);
   put('b',g.duplicate?'이미 적립됨':paid?'통장에 '+number(g.count)+' 적립':g.disabled?'통장 적립 꺼짐':'적립 확인 대기',credit);
   put('small',g.duplicate?'추가 적립하지 않았어요.':paid?'적립 전 '+number(g.before)+'　→　적립 후 '+number(g.after):g.disabled?'후원 당시 통장을 사용하지 않았어요.':'고유닉과 후원 기록을 확인해 주세요.',credit);
   $('.check',credit).hidden=!paid;
   if(g.pending&&!paid){
    const pending=bot.pendingGifts?.find(r=>r.receipt===g.receipt)??g;
    const render=row=>credit.replaceChildren(giftReviewRow(d,row,(duplicate,candidate,b)=>creditGift(g,b,duplicate,candidate),alertUser));
    render({...pending,source:'studio'});
    if(pending.similar?.some(x=>!x.nickname)){
     names??=api('/api/bot/gift-review');
     names.then(({rows})=>{
      const current=rows.find(x=>x.receipt===g.receipt);
      if(current&&credit.isConnected)render(current);
     }).catch(()=>{});
    }
   }
   thanks.hidden=credit.hidden=i>0&&!g.pending;
   click(row,()=>{thanks.hidden=credit.hidden=!credit.hidden;});receipt.append(row,thanks,credit);
  });
  const used=settings().mode==='studio'?[]:s.flags?labels.filter((_,i)=>s.flags[flags[i]]):enabled();
  const cover=state().backgrounds?.find(b=>b.id===s.bg);
  const values=[s.title,cover?.name||(s.bg?'찾을 수 없음':bg()?.name||'없음'),get().visibility,used.length?used[0]+(used.length>1?' 외 '+(used.length-1)+'개':''):'꺼짐'];
  all('.reuse b').forEach((e,i)=>put(e,values[i]));
  put('.range small',range+'　'+(s.delegated?'BOT 담당 구간 제외':s.partial?'연결된 동안만 집계':'방송 전체를 집계했어요.'));
  click('.pagetop button',()=>go(5));
  click('.reuse button',async b=>{
   b.disabled=true;
   try{
    if(cover&&!cover.selected){await post('/api/backgrounds/select',{id:s.bg});await refreshStatus();}
    if(s.flags&&flags.some(k=>settings()[k]!==s.flags[k]))await save(s.flags);
    change(ui.title,s.title);go(6);
    if(s.bg&&!cover)alertUser('지난 배경이 없어 현재 배경을 유지했어요.');
   }finally{b.disabled=false;}
  });
  if(bot.plus){
   put('#compare-title','지난 방송과 비교하기');
   put('.compare-copy p','같은 시간까지 나란히 비교해요');
   put('.pass','방송 고르기');
   $('.plot').hidden=true;
   $('.comparison h3').after(node('small','compare-label',s.label||'방송별 채팅 · 하트 · 후원'));
  }
  click('.later',()=>$('.comparison').hidden=true);click('.pass',nextLive.reports);
 }
 async function sync(){
  if(busy)return;
  busy=true;
  try{
   const stamp=request;
   const answer=await api('/api/live-bot');
   if(stamp!==request)return;
   const modeChanged=(bot.settings?.mode==='remote')!==(answer.settings?.mode==='remote');
   const remoteChanged=bot.remote?.liveId!==answer.remote?.liveId;
   const planChanged=bot.plus!==answer.plus||bot.plan?.album!==answer.plan?.album;
   const changedRoom=bot.liveId!==answer.liveId;
   const giftsChanged=step===9&&JSON.stringify([bot.summary?.gifts,bot.pendingGifts])!==JSON.stringify([answer.summary?.gifts,answer.pendingGifts]);
   if(answer.lockHint?.at&&bot.lockHint?.at!==answer.lockHint.at&&Date.now()-answer.lockHint.at<10000)alertUser(answer.lockHint.text);
  bot=answer;
   if(planChanged||changedRoom||lastId!==bot.accountId)$('dialog.next[open]')?.close();
   if(step===9&&(!bot.summary||planChanged||giftsChanged))go(bot.summary?9:5);
   const id=bot.accountId;
   if(!step&&frame.hidden){frame.hidden=false;back.hidden=true;}
   const b=broadcast();
   if(greetingDraft&&(greetingDraft.accountId!==id||greetingDraft.liveId!==b.liveId||!onAir()))greetingDraft=null;
   if(b.state==='failed'){
    const key=JSON.stringify([b.liveId,b.resumable,b.error]);
    if(step!==-1||sync.failure!==key){
     $('.access-menu:popover-open')?.hidePopover();
     step=-1;sync.failure=key;frame.hidden=false;back.hidden=true;d.body.replaceChildren();
     const m=modal('방송 상태 확인');
     m.body.querySelector('button').hidden=true;
     m.body.parentElement.addEventListener('cancel',e=>e.preventDefault());
     m.body.append(node('p','next-note',b.error||'이전 방송의 종료 상태를 확인해 주세요.'));
     let acting=false;
     const act=async path=>{
      if(acting)return;
      acting=true;
      try{await post(path,{});await refreshStatus();}finally{acting=false;}
     };
     if(b.liveId&&b.resumable)m.button('같은 방송 이어서 송출하기',()=>act('/api/broadcast/resume'),true).focus();
     if(!connected())m.button('스푼 계정 연결',()=>sw?.openLogin?sw.openLogin():ui.connect.click());
     m.button(b.liveId?'방송 종료':'방송 종료 상태 확인',()=>{if(!acting)ui.stop.click();});
    }
    return;
   }
   if(step===-1){
    if(!['idle','streaming'].includes(b.state))return;
    step=0;d.body.replaceChildren();
   }
   if(onAir()){
    if(pendingMenu&&connected()&&id===acct().id&&!bot.settings){
     pendingMenu=false;
     await save({initialize:true,greeting:false,thanks:false,songs:false,games:false,commands:[]});
     pendingMenu=true;
    }
    if(step!==7||lastId!==id)go(7);
    const next=await api('/api/chat');
    if(next.liveId===broadcast().liveId){chat=next;paintChat();}
   }else if(broadcast().state==='idle'){
    if(bot.settings)previous=true;
    if(!connected()||!id||id!==acct().id){
     if(step!==3)go(3);else spoon();
    }else if(step===7){
     back.onclick();go(bot.summary?9:5);
    }else if(!step||lastId!==id||step===3&&previous&&!accountPicker){
     if(!get().topic&&localStorage.getItem('jun.live.topic'))selectTopic(localStorage.getItem('jun.live.topic'));
     if(typeof pendingMenu!=='undefined'&&pendingMenu){
      if(!bot.settings)await resumeHome();else go(5);
     }
     else if(previous&&!accountPicker)await resumeHome();
     else go(3);
    }else if(step===3)spoon();
   }
   if(step===5&&modeChanged)go(5);
   if(step===5&&settings().mode==='remote'){
    if(remoteChanged)go(5);else await tools.remoteStatus();
   }
   if(typeof pendingMenu!=='undefined'&&pendingMenu&&connected()&&id===acct().id&&[5,7].includes(step)){
    if(step===7)pendingMenu=false;
    await entry[fromBbang]();
    pendingMenu=false;
   }
   lastId=id;
   const msg=ui.result.textContent;
   if(msg!==lastResult&&/실패|오류|끊겨|완료하지 못|확인하지 못/.test(msg))alertUser(msg);
   lastResult=msg;paint();
   // 웹 로그인으로는 휴대폰 봇 상태를 알 수 없어 실제로 봇을 켤 때 한 번만 알린다.
   if(!id||!bot.settings||settings().mode==='studio'||bot.seat?.blocked)remindedAccount=null;
   else if(step>=5&&remindedAccount!==id&&!$('.toast')&&!$('dialog[open]')){
    remindedAccount=id;
    alertUser('휴대폰 먼치킨이 켜져 있으면 꺼 주세요');
   }
  }catch(err){
   if(!step){frame.hidden=true;back.hidden=false;window.junLiveSlots=null;}
   alertUser(err.message);
  }finally{busy=false;}
 }
 d.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!e.isComposing&&!e.defaultPrevented&&!$('dialog[open]')&&$('.studio.expanded'))$('.expand').click();
  if(e.ctrlKey&&e.key.toLowerCase()==='k'&&step>=5){e.preventDefault();search();}});
 void sync();setInterval(sync,850);
}
