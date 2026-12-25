import {has,look} from '../look-name.js';
import {duration,jobs} from './live-jobs.js';
import {VIEWER_TIP,template} from './live-template.js';
import {restSong,stopPath} from './auto-relive.js';
import {motion,resultStar,accepted} from '../ui/motion.js';
import {onAirReplay,stopReplay} from './replay.js';
import {api} from '../api.js';
import {ico} from '../icons.js';
import {canPick,nameTag} from '../ui/person-key.js';
import {errorText,$,ask,dialog,esc,label,notify} from '../ui/common.js';
import {spoonDialog} from './spoon.js';
import {openInventory} from './spoon-games.js';
import {mountAutoGames} from '../ui/auto-games.js';
import {allowed} from './play-catalog.js';
import {login} from './account.js';
import {backgrounds} from './backgrounds.js';
import {scopes} from './draft.js';
import {chat} from './chat.js';
import {mountLetterNotice} from './letter-notice.js';
import {mountGifts} from './play-gifts.js';
import {mountRecordAsks} from '../ui/record-ask-live.js';
import {paintStorage} from './live-storage.js';
import {guardConfirmStop,guardLite} from '../ui/guard.js';
import {mixer} from './mixer.js';
import {currentMode,openPerformance} from '../ui/pc-performance.js';
import {alertKey,isMuted,muteAlert} from '../ui/muted-alerts.js';

const VIEWER_HELP='내 방송이 청취자에게 어떻게 보이는지 보려면, 방송하는 계정과 다른 스푼 계정으로 한 번 로그인해 주세요.';

function viewer(ctx,run) {
  const sw=window.studioWindow,host=$('#v13'),slot=$('#viewerSlot'),space=$('#vSpace');
  let detached=false,checking=false,revision=0,last,account;
  const off=()=>currentMode()==='ultra'||guardLite();
  const rect=el=>{const {x,y,width,height}=el.getBoundingClientRect();return {x,y,width,height};};
  // 시청 화면 칸 = 휴대폰 틀 안쪽: 모서리 둥글림 = 틀 둥글림 - 테 두께(2026-12-22 — 스푼 화면 모서리가 검은 테 위로 삐져나오지 않게)
  const inner=el=>{const box=el.parentElement,css=box&&getComputedStyle(box),r=css?parseFloat(css.borderTopLeftRadius)-parseFloat(css.borderTopWidth):NaN;return Number.isFinite(r)&&r>0?{...rect(el),radius:r}:rect(el);};
  function report(){
    if(!ctx.active()||!sw?.layoutSlots)return;
    const show=!off()&&host.getClientRects().length>0&&!document.hidden&&!$('dialog[open],#mixer[data-single]')&&!host.classList.contains('folded');
    const hiddenStage=host.closest('.liveGrid')?.matches('.withCall,.withContent');
    const slots={...(hiddenStage&&!off()?{captureRoom:ctx.state.broadcast.liveId}:{}),viewer:show?inner(slot):null,stage:show?rect(space):null,settings:null,munchkin:null};
    const sig=JSON.stringify(slots);
    if(sig!==last){last=sig;sw.layoutSlots(slots);}
  }
  const resize=new ResizeObserver(report),observer=new MutationObserver(report);
  resize.observe(slot);resize.observe(space);
  observer.observe(document.body,{attributes:true,subtree:true,attributeFilter:['open','data-single']});
  const hide=()=>sw?.layoutSlots?.({viewer:null,settings:null,stage:null,munchkin:null});
  window.addEventListener('pagehide',hide);
  document.addEventListener('visibilitychange',report);
  window.addEventListener('resize',report);
  function render(data){
    if(data?.ok===false)throw Error(data.reason==='livecall'?'라콜 방송 중에는 시청 소리를 켤 수 없어요.':'시청 화면을 확인해 주세요.');
    if(data.account)account=data.account;
    if('muted' in data){
      const name=data.muted?'소리 켜기':'소리 끄기';
      $('#soundViewer').innerHTML=ico(data.muted?'VolumeX':'Volume2')+'<span>'+name+'</span>';
      $('#soundViewer').ariaLabel=name;
      $('#soundViewer').setAttribute('aria-pressed',!data.muted);
    }
    if('clean' in data){
      $('#clean').setAttribute('aria-pressed',!data.clean);
      $('#clean span').textContent=$('#clean').ariaLabel=data.clean?'채팅 보기':'채팅 숨기기';
    }
    if('detached' in data)detached=data.detached;
    $('#detach span').textContent=$('#detach').ariaLabel=$('#detach').title=detached?'붙이기':'따로 띄우기';
    $('#viewerNote').textContent=detached?'따로 띄우기':'';
    host.classList.toggle('external',detached);
    $('#vAccount').title=account?.same?'다른 계정으로 로그인해 주세요.':account?.nickname?'시청 계정: '+account.nickname:VIEWER_TIP;
    $('#vAccount').setAttribute('aria-label',$('#vAccount').title);
  }
  async function act(action){
    const id=++revision;
    const data=await sw.viewerAction(action);
    if(ctx.active()&&id===revision)render(data);
  }
  for(const [id,k] of [['reload','reload'],['soundViewer','sound'],['clean','clean'],['detach','detach']]){
    $('#'+id).disabled=!sw?.layoutSlots;
    $('#'+id).onclick=()=>run(id,()=>act(k));
  }
  $('#vAccount').onclick=()=>run('account',async()=>{
    if(!sw?.openViewer)throw Error('시청 계정 연결을 확인해 주세요.');
    const now=$('#vAccount').title;
    const box=dialog('시청 계정',`<p>${VIEWER_HELP}</p>${now===VIEWER_TIP?'':`<p>${esc(now)}</p>`}<div class="buttons row"><button class="soft" id="vHome">내 방송 화면으로 가기</button><button class="primary" id="vLogin">다른 스푼 계정으로 로그인</button></div>`);
    $('#vHome').onclick=()=>{box.close();run('home',()=>act('home'));};
    $('#vLogin').onclick=()=>{box.close();run('login',()=>sw.openViewer());};
  });
  $('#vSnap').disabled=!sw?.capture;
  $('#vSnap').onclick=()=>run('snap',async()=>{
    const r=await sw.capture('now');
    if(!r.ok)throw Error(({busy:'촬영 중이에요.',disk:'저장 공간이 모자라요.'})[r.reason]||'시청 화면을 확인해 주세요.');
    if(ctx.active())notify('촬영을 시작했어요.');
  });
  $('#foldViewer').onclick=$('#vFold').onclick=()=>{
    const folded=host.classList.toggle('folded');
    $(folded?'#vFold':'#foldViewer').focus();report();
  };
  function modeChanged(){
    if(!ctx.active())return;
    revision++;
    for(const id of ['reload','soundViewer','clean','detach'])$('#'+id).disabled=off()||!sw?.layoutSlots;
    $('#vSnap').disabled=off()||!sw?.capture;
    $('#vAccount').disabled=off();
    const note=$('#viewerNote');
    if(off()){
      detached=false;host.classList.remove('external');
      note.innerHTML='<button class="soft">저사양 · 시청 화면 꺼짐<br>사양 설정 열기</button>';
      note.firstChild.onclick=openPerformance;
    }else note.replaceChildren();
    report();
  }
  window.addEventListener('mumu-pc-mode',modeChanged);
  modeChanged();
  async function update(){
    report();
    if(off()||checking||!sw?.layoutSlots||host.classList.contains('folded'))return;
    checking=true;
    const id=revision;
    try{
      const data=await sw.viewerAction('embedded-state');
      if(ctx.active()&&id===revision)render(data);
    }catch(error){if(ctx.active()&&id===revision)$('#viewerNote').textContent=errorText(error.message);}
    finally{checking=false;}
  }
  return {update,dispose(){
    window.removeEventListener('mumu-pc-mode',modeChanged);
    resize.disconnect();observer.disconnect();hide();
    window.removeEventListener('pagehide',hide);
    document.removeEventListener('visibilitychange',report);
    window.removeEventListener('resize',report);
  }};
}

import {watchDrawing} from './drawing.js';
import {liveCall} from './call.js';
import {liveContent} from '../../m/late.js';

// 먼치킨 봇의 ‘방금 한 일’ · 나가기 · 소리 줄. 봇일 때만 읽어요.
const munchkin=has.air?null:await import('/bot/v/5b9e5a7f8311/munchkin/home/live.js');

export function live(ctx){
  const {root,active}=ctx,liveId=ctx.state.broadcast.liveId,accountId=ctx.state.broadcast.accountId??ctx.state.bridge.account?.id;
  root.id='onAir';root.innerHTML=template();
  $('#signal').onclick=openPerformance;
  const replay=has.recording?onAirReplay(ctx):()=>{};
  const working=new Set(),next=new Map();
  const connected=()=>active()&&ctx.current().connected&&ctx.current().state.broadcast.state==='streaming';
  const resting=key=>working.has(key)||Date.now()<next.get(key);   // 앞에 누른 일을 하는 중이거나 끝난 지 0.4초 안
  async function run(key,task){
    if(!active()||resting(key))return;
    working.add(key);
    try{await task();}
    catch(error){if(active())notify(error.message);}
    finally{working.delete(key);next.set(key,Date.now()+400);}
  }
  const own=munchkin?.mountLive(ctx,{liveId,accountId,run});
  if(own)ctx.current().openMemo=()=>own.memo(); // 화면마다 ctx 는 사본이라 원래 것에 적어요(메모 단축키 — settings.js)
  const none={leave(){},update(){},tell(){},dispose(){}};   // 이 제품에 없는 칸(look.has)
  const audio=has.mixer?mixer(ctx):none,phone=has.viewer?viewer(ctx,run):none,feed=chat(ctx,{giveOptions:()=>botApi('dj-give'),give:(person,action,options)=>giveTo(person,action,options),meta:paintMeta});
  let galleryBusy=false;
  const gallery=!has.backgrounds?()=>{}:backgrounds(ctx,busy=>{galleryBusy=busy;const b=active()&&$('[data-job=bg]',root);if(b)b.disabled=busy;},$('#vSpace .phone'));
  let acting=false,statsAt=0,statsBusy=false,tab=0,progressAt=0,version=0,reading=false,currentGame,gameKey,songKey,songPaused=false,songState=null,itemsAt=0;
  const canAct=()=>connected()&&!ctx.current().state.broadcast.left&&ctx.current().bot.accountId===accountId;
  const letterNotice=mountLetterNotice(ctx,{liveId,accountId,canAct});
  const gifts=mountGifts({active:canAct,call:(path,body)=>botApi(path+'?dj='+accountId+'&room='+liveId,body),put:b=>$('#quick14',root).prepend(b)});
  mountRecordAsks(ctx,{liveId,accountId,canAct}); // 방송 중 !기록찾기 신청 알림(채팅 칸 맨 위 한 줄 + 작은 창, 2026-12-22)
  // 스푼 공식 럭키박스·퀴즈·아이템(2026-12-21): 예전 송출 화면에만 있던 것을 무무 방송 화면에 둬요.
  const official=ctx.games.attach({usable:()=>canAct()&&ctx.current().state.broadcast.liveId===liveId,buttons:{luckyBox:$('#luckyBox'),quiz:$('#quizBox')}});
  $('#luckyBox').onclick=()=>official.open('luckyBox');
  $('#quizBox').onclick=()=>official.open('quiz');
  $('#myItems').onclick=()=>run('items',()=>openInventory(ctx,{liveId,canAct}));
  const assertLive=()=>{if(!canAct())throw Error('방송 연결을 확인해 주세요.');};
  async function botApi(route,data){
    assertLive();
    return api('/api/bot/'+route,data);
  }
  async function act(stop){
    if(acting)return;
    acting=true;
    try{
      const yes=stop&&await guardConfirmStop(ctx,currentGame);if(stop&&!yes)return;
      if(!active())return;
      $('#end').disabled=$('#resume').disabled=true;
      const {broadcast:b}=await api('/api/status');
      if(!active()||b.liveId!==liveId||['idle','stopping'].includes(b.state)||(!stop&&!b.resumable))return;

      const r=await api(stop?stopPath(liveId,yes):'/api/broadcast/resume',{});
      const warning=r.alerts?.active?.find(a=>a.kind==='stop-save');
      if(stop&&warning)notify(warning.title);
      if(r.ok===false||stop&&r.broadcast?.state==='streaming')throw Error(r.error||'방송을 종료하지 못했어요.');
      if(stop&&!warning&&!r.recordingError&&['idle','stopping'].includes(r.broadcast?.state))ctx.current().farewell=accountId;
      if(stop)void stopReplay(true).catch(error=>notify(error.message));
    }catch(error){if(active())notify(error.message);}
    finally{
      acting=false;
      if(active()){
        $('#end').disabled=$('#resume').disabled=false;
        await ctx.refresh().catch(error=>notify(error.message));
      }
    }
  }
  if(has.air)$('#end').onclick=()=>act(true);
  $('#resume').onclick=()=>act(false);
  $('#reconnect').onclick=login;
  const summary=async()=>{
    const data=await api('/api/live-dashboard?kind=summary');
    if(data.liveId!==liveId||!canAct())throw Error('방송이 바뀌었어요.');
    return data;
  };
  // 스푼 후원 목표·부스터(스푼 LiveMetaUpdate 신호, 채팅 받기와 함께 온다). 목표가 없거나 값이 이상하면 숨긴다.
  function paintMeta(meta){
    if(!active())return;
    const aim=meta?.aim,box=$('#spoonAim',root),boost=$('#boost',root);
    if(boost)boost.hidden=meta?.boosting!==true;
    if(!box)return;
    const ok=aim&&Number.isSafeInteger(aim.count)&&aim.count>0;
    box.hidden=!ok;
    if(!ok)return;
    const now=Number.isSafeInteger(aim.current)&&aim.current>=0?aim.current:null,pct=now===null?0:Math.min(100,Math.round(now/aim.count*100));
    const title=typeof aim.title==='string'&&aim.title.trim()?aim.title.trim():'스푼 후원 목표';
    $('b',box).textContent=title;
    $('small',box).textContent=(now===null?'':now.toLocaleString('ko-KR')+' / ')+aim.count.toLocaleString('ko-KR')+'스푼';
    $('.meter i',box).style.width=pct+'%';
    $('.meter',box).setAttribute('aria-valuenow',String(pct));
    box.title=title+' · '+$('small',box).textContent;
  }
  async function stats(){
    statsBusy=true;
    try{
      const data=await summary();
      $('.phoneTop .count span',root).textContent=$('#listeners').textContent=data.listeners==null?'—':data.listeners.toLocaleString()+'명';
      $('#likes').textContent=data.totalLikes?.toLocaleString('ko-KR')??'—';
      $('#spoons').textContent=Number.isSafeInteger(data.receivedSpoons)?data.receivedSpoons.toLocaleString('ko-KR'):'—';
      feed.totals({listeners:data.listeners,likes:data.totalLikes,spoons:data.receivedSpoons});
    }catch{if(active())$('.phoneTop .count span',root).textContent=$('#listeners').textContent=$('#likes').textContent=$('#spoons').textContent='—';}
    finally{statsBusy=false;}
  }
  function edit(){
    const b=ctx.current().state.broadcast;
    const box=dialog('방송 제목과 공지',`<form class="editBroadcast">
      <label>방송 제목<input id="name13" maxlength="20" required></label>
      <label>공지<textarea id="notice13" rows="4"></textarea></label>
      <small role="alert"></small><button class="primary">방송에 적용</button></form>`);
    const name=$('#name13',box),notice=$('#notice13',box),submit=$('.primary',box),error=$('small',box);
    name.value=b.title||'';notice.value=b.notice||'';
    let title=name.value.trim(),old=notice.value;
    $('form',box).onsubmit=async e=>{
      e.preventDefault();if(submit.disabled)return;
      if(!name.value.trim()){error.textContent='방송 제목을 입력해 주세요.';name.focus();return;}
      const value=name.value.trim(),text=notice.value;
      if(value!==title&&value.length>name.maxLength){error.textContent='방송 제목은 20자까지 적어 주세요.';return;}
      name.readOnly=notice.readOnly=submit.disabled=true;
      try{
        const {token}=await summary();
        if(!box.open)return;
        if(value!==title){await api('/api/live-edit',{liveId,token,title:value});title=value;}
        if(!canAct()||!box.open)return;
        if(text!==old){await api('/api/notice',{notice:text,liveId});old=text;}
        if(active()&&box.open){
          const pending=ctx.current().state.alerts?.active?.find(a=>a.kind==='resume-save');
          if(pending){error.textContent=pending.title;return;}
          box.close();notify('지금 방송에 적용했어요.');
        }
      }catch(err){
        if(err.code==='RESUME_SAVE_FAILED'){
          if(title!==value)title=value;else old=text;
        }
        error.textContent=err.message;
      }
      finally{
        name.readOnly=notice.readOnly=submit.disabled=false;
        if(active())await ctx.refresh().catch(err=>notify(err.message));
      }
    };
  }
  $('#editLive').onclick=edit;
  // 추억앨범 편지함 열기(letter-notice.js)는 공지를 바꾸는 단추라 머리줄 [제목·공지 바꾸기] 옆에 둬요(시안 B 에는 자리가 없어 옮김).
  const letterButton=$('#letterNotice',root);if(letterButton)$('#editLive').after(letterButton);

  function paintGame(game){
    const key=JSON.stringify([game?.id,game?.kind,game?.round,game?.phase,game?.hints,game?.tries,game?.hint,game?.question,game?.lo,game?.hi]);
    if(key===gameKey)return;
    gameKey=key;currentGame=game;
    $('#gamePicker span').textContent=game?'지금 진행 중':'놀이 시작';
    $('#gamePicker').classList.toggle('playing',!!game);
    pickerShown();
    const box=$('#game');
    if(!game){box.replaceChildren();return;}
    const quiz=game.kind==='chosung',asking=game.phase==='ask';
    box.innerHTML=`<div class="between"><h3>${esc(game.title)}</h3><button id="answer" class="plain">정답 보기</button><small>진행 중</small></div>
      <div class="quizMain"><span>${esc(game.label)}</span><strong>${esc(quiz?game.hint||game.question:game.lo+' ~ '+game.hi)}</strong>
      <small>${quiz?'힌트 '+game.hints+' / '+game.maxHints:game.tries+'회'}</small></div>
      <div class="row gameActions">${quiz?`<button data-control="hint" class="primary" ${!asking||game.hints>=game.maxHints?'disabled':''}>${ico('Lightbulb')}힌트</button>
      <button data-control="skip" class="soft" ${!asking?'disabled':''}>다음 문제</button>`:''}
      <button data-control="stop" class="soft">끝내기</button></div>`;
    $('#answer').onclick=()=>{
      const box=dialog('정답',`<p>${esc(game.answer??'—')}</p>`);
      if(game.answer!=null)resultStar($('p',box));
    };
  }
  // 자동 미니게임(2026-12-22 지원 님): 놀이 메뉴에서 빼고 방송 화면에서 골라 시작해요.
  async function saveAuto(auto){
    if(auto.enabled&&!ctx.current().bot.settings)throw Error('봇을 켜면 자동 미니게임을 할 수 있어요.');
    const {revision,groupRevisions,settings,defaults}=await botApi('settings'),changes={};
    const group=(name,value)=>{changes[name]={...settings[name],...changes[name],...value};};
    group('gameSettings',{auto,...(auto.enabled?{enabled:true}:{})});
    // 고른 놀이가 꺼져 있으면 엔진이 말없이 건너뛰어서 같이 켜요.
    if(auto.enabled&&auto.games.includes('balance'))group('balanceSettings',{enabled:true});
    if(auto.enabled&&auto.games.includes('typing'))group('playroomSettings',{enabled:true,on:{...defaults?.playroomSettings?.on,...settings.playroomSettings?.on,typing:true}});
    version++;
    await botApi('settings',{accountId,revision,groupRevisions,changes});
    progressAt=0;
  }
  // 자동으로 나온 놀이만 끝내요. 그사이 DJ가 직접 연 놀이로 바뀌었으면 그대로 둬요.
  async function stopAuto(){
    const now=(await botApi('f/games/state')).auto?.now;
    if(now){
      const [route,data]=now.id==='balance'?['f/balance/stop',{}]:now.id==='typing'?['f/playroom/run',{name:'!타자',args:['종료']}]:['f/games/stop',{game:now.id,gameId:now.gameId}];
      await botApi(route,data);
    }
    version++;progressAt=0;
  }
  const autoGames=mountAutoGames($('#autoGames'),{save:saveAuto,stopNow:stopAuto,canAct,problem:notify,
    allowed:()=>allowed({tier:'PLUS'},ctx.current().bot),upsell:()=>ctx.navigate('settings','5')});
  let playingId;
  function paintSongs(data){
    const rows=[data.playing,...data.waiting].filter(Boolean);
    const yt=data.yt;
    const rest=!data.playing&&data.loop?.now;if(rest)data=restSong(data,rest);
    const status=data.playing?.yt?.state==='searching'?'영상 찾는 중':yt?.paused?'일시 정지':rest?'쉬는 노래':yt?.on&&yt.playingId===data.playing?.id&&yt.playingId!=null&&!yt.playerGone&&!yt.broken&&!yt.stuck?'재생 중':'지금 곡';
    const empty=data.enabled===false?'신청곡 받기가 꺼져 있어요':data.open===false?'신청곡 접수를 마감했어요':
      data.running===false?'봇이 쉬고 있어요':'신청곡을 기다리고 있어요';
    // 지금 곡 멈춤·다시 틀기(2026-12-22 지원 님 "신청곡에서 일시정지 재생 조작 안돼"): 유튜브 자동 재생이 켜져 있거나 멈춰 둔 때만 단추를 둬요.
    // 누르면 POST /api/bot/f/songs/yt/pause {paused} → 엔진(songs-auto pause) → 유튜브 플레이어가 멈추거나 다시 틀어요.
    const control=!!(data.playing&&yt&&(yt.on||yt.paused));
    songPaused=!!yt?.paused;
    // 신청 받기 스위치(2026-12-22 시안 B): 놀이 → 신청곡의 [신청 받기]와 같은 길(f/songs/open). 기능이 꺼져 있으면 꺼짐으로 보여요.
    const accepting=data.enabled!==false&&data.open!==false;
    songState=data;
    const waiting=data.waiting||[];
    // 진행 막대는 엔진이 길이를 알려 줄 때만 그려요(지금은 유튜브 길이를 받지 않아 보통 없어요).
    const yt2=data.playing?.yt,len=Number(yt2?.duration),pos=Number(yt2?.position);
    const timed=Number.isFinite(len)&&len>0&&Number.isFinite(pos)&&pos>=0;
    const key=JSON.stringify([data.playing?.id,status,control,songPaused,rows,rows.length?'':empty,accepting,timed?Math.floor(pos):0,...(own?[data.yt?.volume,data.yt?.now?.pos]:[])]);
    if(songKey===key)return;
    songKey=key;
    $('#songs h3 small').textContent=rows.length+'곡';
    const sw=$('#songAccept');
    sw.setAttribute('aria-checked',String(accepting));
    $('span',sw).textContent=accepting?'신청 받기 켜짐':'신청 받기 꺼짐';
    sw.title=data.enabled===false?'신청곡 기능이 꺼져 있어요. 누르면 놀이 → 신청곡으로 가요.':accepting?'누르면 신청을 그만 받아요.':'누르면 신청을 다시 받아요.';
    const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
    const now=$('#nowSong'),p=data.playing;
    now.innerHTML=p?`<div class="row nowTop"><span class="art">${ico('Music2')}</span><div class="grow"><b class="cut" title="${esc(p.title)}">${esc(p.title)}</b>
        <small class="cut">${esc(p.rest?p.artist:(p.artist?p.artist+' · ':'')+(p.nickname||'')+' 님 신청')}</small></div><span class="nowLab" data-status="${esc(status)}"><i></i>${esc(status==='지금 곡'||status==='재생 중'?'지금 나오는 곡':status)}</span></div>
      ${timed?`<div class="nowBar"><i style="width:${Math.min(100,pos/len*100).toFixed(1)}%"></i></div><div class="between nowTimes"><span>${clock(pos)}</span><span>${clock(len)}</span></div>`:''}
      <div class="nowCtrl${control?'':' single'}">${control?`<button type="button" class="primary songPause" id="songPause" aria-pressed="${songPaused}">${songPaused?ico('Play')+'재생':ico('Pause')+'일시 정지'}</button>`:''}
      <button type="button" id="nextSong" class="${control?'line':'primary'}">${ico('SkipForward')}다음 곡</button></div>`
      :waiting.length?`<div class="nowCtrl single"><button type="button" id="nextSong" class="primary">${ico('SkipForward')}다음 곡 틀기</button></div>`
      :`<p class="songEmpty"><img src="${look.art.face}" alt="" width="44" height="44">${empty}</p>`;
    $('#songQueue').innerHTML=waiting.slice(0,2).map((r,i)=>`<div class="row track"><span class="no">${i+(p?2:1)}</span><b class="cut" title="${esc(r.title)}">${esc(r.title)}</b>
      <small class="cut">${esc(r.nickname||r.artist||'')}</small><button type="button" class="line" data-drop-song="${esc(String(r.id))}" aria-label="${esc(r.title)} 빼기">빼기</button></div>`).join('')+
      `<button type="button" class="line" id="manageSongs">${ico('ListMusic')}${rows.length?rows.length+'곡 모두 보기 · 순서 바꾸기':'신청곡 모두 보기'}</button>`;
    if(p&&p.id!==playingId)motion(now.firstElementChild,{backgroundColor:['transparent','var(--weak)']},160);
    playingId=p?.id;
    own?.song(data,{control,paused:songPaused,status});
  }
  async function progress(){
    if(!ctx.current().bot.settings){paintGame(null);paintSongs({waiting:[],enabled:false});autoGames.update({enabled:false,nextIn:null});return;}
    reading=true;
    const id=version;
    try{
      const [game,songs]=await Promise.all([botApi('f/games/state'),botApi('f/songs/state')]);
      if(canAct()&&version===id){paintGame(game.active);paintSongs(songs);autoGames.update(game.auto);}
    }catch(error){
      if(canAct()&&version===id){
        paintGame(null);songKey=null;$('#songs h3 small').textContent='';
        $('#nowSong').textContent=error.message;$('#songQueue').replaceChildren();
      }
    }finally{reading=false;}
  }
  async function gameAction(action,kind,game=currentGame){
    if(action==='stop'){
      const changed=()=>!game||!currentGame||game.id!==currentGame.id||kind!==currentGame.kind;
      if(changed())return notify('놀이가 끝났거나 다른 놀이로 바뀌었어요.');
      if(!await ask('놀이를 끝낼까요?',game.title,'끝내기'))return;
      if(changed())return notify('놀이가 끝났거나 다른 놀이로 바뀌었어요.');
    }
    version++;
    const data=await botApi('f/games/'+action,{game:kind,...(action==='stop'?{gameId:game.id}:{})});
    if(active()){version++;paintGame(data.active);}
  }
  $('#game').onclick=e=>{
    const button=e.target.closest('[data-control]');
    if(button)run('game',()=>gameAction(button.dataset.control,currentGame.kind));
  };
  function play(){
    const opened=currentGame;
    const box=dialog('놀이 시작',`<div class="airList">${currentGame?'<button data-stop>진행 중인 놀이 끝내기</button>':
      '<button data-game="chosung">초성 퀴즈</button><button data-game="updown">업다운 '+label('PLUS')+'</button>'}</div>`);
    $('.airList',box).onclick=e=>{
      const button=e.target.closest('button');if(!button)return;
      box.close();
      run('game',()=>button.dataset.game?gameAction('start',button.dataset.game):gameAction('stop',opened?.kind,opened));
    };
  }
  async function pauseSong(){
    const paused=!songPaused;
    version++;
    const data=await botApi('f/songs/yt/pause',{paused});
    if(active()){version++;if(data.state){songKey=null;paintSongs(data.state);}if(data.message)notify(data.message);}
  }
  async function acceptSongs(){
    const s=songState;
    if(!s||s.enabled===false){notify('신청곡 기능이 꺼져 있어요. 놀이 → 신청곡에서 켜 주세요.');ctx.navigate('play','songs');return;}
    version++;
    const data=await botApi('f/songs/open',{open:s.open===false});
    if(active()){version++;songKey=null;if(data?.state)paintSongs(data.state);else{progressAt=0;}if(data?.message)notify(data.message);}
  }
  async function dropSong(id){
    const song=songState?.waiting?.find(x=>String(x.id)===id);if(!song)return;
    version++;
    const data=await botApi('f/songs/status',{id:song.id,status:'removed',expectedStatus:'waiting'});
    if(active()){version++;songKey=null;if(data?.state)paintSongs(data.state);else progressAt=0;notify(`‘${song.title}’을 뺐어요. 놀이 → 신청곡에서 되돌릴 수 있어요.`);}
  }
  $('#songs').addEventListener('click',e=>{
    if(e.target.closest('#songPause'))run('songPause',pauseSong);
    else if(e.target.closest('#nextSong'))execute('next');
    else if(e.target.closest('#songAccept'))run('songAccept',acceptSongs);
    else if(e.target.closest('#manageSongs'))ctx.navigate('play','songs');
    else{const drop=e.target.closest('[data-drop-song]');if(drop)run('dropSong',()=>dropSong(drop.dataset.dropSong));}
  });
  async function nextSong(){
    version++;
    const data=await botApi('f/songs/next',{});
    if(active()){version++;paintSongs(data.state);if(data.message)notify(data.message);}
  }
  async function people(host,choose){
    const stamp=Symbol();
    host.request=stamp;
    const valid=()=>canAct()&&host.isConnected&&host.request===stamp&&(!host.closest('dialog')||host.closest('dialog').open);
    host.innerHTML='<label class="row field">'+ico('Search')+'<input type="search" placeholder="닉네임, '+(has.air?'고유닉':'번호')+'" aria-label="청취자 찾기"></label><div class="airList"></div><button class="soft">더 보기</button>';
    const list=$('.airList',host),more=$('button',host),input=$('input',host);
    let cursor,rows=[],read=false;
    function draw(){
      const q=input.value.trim().toLowerCase();
      list.innerHTML=rows.map((r,i)=>[r.nickname,nameTag(r)].join(' ').toLowerCase().includes(q)?
        `<button data-person="${i}">${ico('Headphones')}<span class="grow cut">${esc(r.nickname)}</span><small class="cut">${esc(nameTag(r))}</small></button>`:'').join('')||'<p class="quiet">'+(read?'청취자가 없어요.':'읽는 중이에요.')+'</p>';
    }
    input.oninput=draw;
    list.onclick=e=>{
      const b=e.target.closest('button');
      if(b&&valid())choose(rows[b.dataset.person]);
    };
    async function load(){
      more.disabled=true;
      try{
        const data=await api('/api/live-dashboard?kind=listeners'+(cursor?'&cursor='+encodeURIComponent(cursor):''));
        if(!valid()||data.liveId!==liveId)return;
        read=true;cursor=data.next;rows.push(...data.rows);more.hidden=!cursor;draw();
      }catch(err){if(valid()){read=true;list.textContent=err.message;more.textContent='다시 시도';}}
      finally{more.disabled=false;}
    }
    more.onclick=load;
    draw();
    await load();
  }
  // 오른쪽 칸은 탭이 없어요(시안 B). 콘텐츠 진행(content.js)이 ‘콘텐츠’ 탭(3)을 더할 때만 탭 줄이 보여요.
  // 예전 ‘청취자’ 탭(2)은 채팅 칸의 [청취자] 탭으로 옮겼어요.
  function selectTab(index){
    if(index===1)index=0;
    if(index===2){feed.showPeople();return;}
    tab=index;
    for(const b of root.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',Number(b.dataset.tab)===tab);
    $('#running').hidden=tab!==0;
    if($('.cueRun',root))$('.cueRun',root).hidden=tab!==3;
    $('#side').scrollTop=0;
  }
  for(const b of root.querySelectorAll('[data-tab]'))b.onclick=()=>selectTab(Number(b.dataset.tab));
  $('#showListeners').onclick=()=>feed.showPeople();
  selectTab(0);
  const drawing=watchDrawing(ctx),closeCall=has.call?liveCall(ctx):null,content=has.content?liveContent(ctx,selectTab):null;
  async function give(ticket){
    const options=await botApi('dj-give'),action=options.actions.find(a=>a.id===(ticket?'roulette-give':'points-give'));
    assertLive();
    if(!options.ready||!action)throw Error('봇 연결과 지급 설정을 확인해 주세요.');
    const box=dialog(action.label,'<div class="airPeople"></div>');
    await people($('.airPeople',box),person=>{
      if(!Number.isSafeInteger(person.id)||!canPick(person))return notify('고유닉을 확인해 주세요.');
      box.close();
      giveTo(person,action,options);
    });
  }
  // 청취자 한 사람에게 주기·빼기(방송 화면의 지급 단추와 채팅창 청취자 메뉴가 같이 쓴다).
  function giveTo(person,action,options){
    if(!Number.isSafeInteger(person.id)||!canPick(person))return notify('고유닉을 확인해 주세요.');
    const ticket=!!action.roulette;
    const form=dialog(action.label,`<form class="editBroadcast"><p>${esc(person.nickname)} · ${esc(nameTag(person))}</p>
      ${ticket?`<select aria-label="룰렛">${options.roulettes.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select>`:''}
      <label>수량<input type="number" required min="1" max="${action.max}" value="1"></label><button class="primary">${esc(action.label)}</button></form>`);
    $('input',form).select();
    $('form',form).onsubmit=e=>{
      e.preventDefault();if(!form.open)return;
      // 창과 적은 수량은 그대로 두고 알려요. 지급은 보내지 않아요.
      if(resting('give'))return notify('앞 지급을 마치는 중이에요. 잠시 뒤 다시 눌러 주세요.');
      const body={action:action.id,amount:Number($('input',form).value),liveId,userId:person.id,tag:person.tag??undefined};
      if(ticket)body.roulette=$('select',form).value;
      form.close();
      run('give',async()=>{
        if(!await ask(action.label,person.nickname+' · '+nameTag(person)+' · '+body.amount.toLocaleString('ko-KR')+action.unit,action.label.split(' ').at(-1)))return;
        const key='jun.bbang.give.'+JSON.stringify([accountId,liveId,action.id,person.id,body.amount,body.roulette]);
        body.clientId=sessionStorage.getItem(key)||crypto.randomUUID();
        sessionStorage.setItem(key,body.clientId);
        const r=await botApi('dj-give',body);
        if(r.status!=='pending')sessionStorage.removeItem(key);
        if(active())notify(r.replies?.join('\n')||(r.status==='pending'?'처리 중':r.ok?'처리했어요.':'지급 기록을 확인해 주세요.'));
      });
    };
  }
  const effects=new Set();
  function applyMix(player){
    const mix=ctx.current().state.effectMixer;
    player.volume=player.originalVolume*(mix?.volume??100)/100;
    player.muted=!!mix?.muted;
  }
  async function sound(){
    own?.sound();
    const {rows,ready,local,owner}=await botApi('sounds/thanks');
    assertLive();
    if(!(ready&&(own||owner==='live')||local&&owner==='off'))throw Error('방송 담당과 봇 연결을 확인해 주세요.');
    const box=dialog('효과음','<div class="airList">'+(rows.map((r,i)=>`<button data-sound="${i}">${ico('AudioLines')}${esc(r.name)}</button>`).join('')||'<p>효과음이 없어요.</p>')+'</div>');
    $('.airList',box).onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      box.close();
      run('sound',async()=>{
        const r=await botApi('sounds/thanks',{id:rows[b.dataset.sound].id,liveId,local:!!local});
        if(!r.ok)throw Error('봇 연결을 확인해 주세요.');
        if(local&&canAct()){
          const player=new Audio(r.source);
          player.originalVolume=r.volume;applyMix(player);effects.add(player);
          player.onended=player.onerror=()=>effects.delete(player);
          try{await player.play();}catch{effects.delete(player);throw Error('효과음을 재생하지 못했어요. PC 소리 설정을 확인해 주세요.');}
        }
      });
    };
  }
  async function ban(){
    const {frozen,token}=await summary();
    if(frozen==null)throw Error('채팅 제한 상태를 확인해 주세요.');
    if(!await ask('채팅 제한',frozen?'채팅 제한을 풀까요?':'채팅을 제한할까요?','적용'))return;
    assertLive();
    const r=await api('/api/live-action',{liveId,token,action:'freeze',freeze:!frozen,requestId:crypto.randomUUID()});
    if(active())notify(r.frozen?'채팅을 제한했어요.':'채팅 제한을 풀었어요.');
  }
  const actions={play,bg:gallery,point:()=>give(false),ticket:()=>give(true),sfx:sound,ban,next:nextSong,
    vote:()=>spoonDialog(ctx),story:()=>{spoonDialog(ctx);$('dialog[open] [data-kind=mailbox]').click();},
    stickers:()=>ctx.navigate('bot','stickers'),note:()=>own?own.memo():window.studioWindow.memo('open'),
    draw:()=>ctx.navigate('play','draw'),roulette:()=>ctx.navigate('play','roulette')};
  const execute=k=>run(k,()=>{
    assertLive();
    if(!Object.hasOwn(jobs,k))return;
    const slot=bar.querySelector('[data-job="'+k+'"]');
    if(slot?.disabled)return;
    accepted(slot);
    return actions[k]();
  });
  const key='jun.bbang.quick.'+accountId,bar=$('#quick14');
  let slots=Object.keys(jobs).slice(0,6);
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(saved)&&saved.length===6&&new Set(saved).size===6&&saved.every(k=>Object.hasOwn(jobs,k)))slots=saved;
  }catch{}
  // 배경 바꾸기 칸에는 지금 배경 작은 사진을 같이 둬요(머리줄의 이름 없는 방송 사진은 뺐어요).
  const jobButton=k=>`<button data-job="${k}">${k==='bg'?'<img class="thumb" hidden alt="">':''}${ico(jobs[k][1])}<span>${jobs[k][0]}</span></button>`;
  function pickerShown(){
    const picker=$('#gamePicker',root);
    if(picker)picker.hidden=!currentGame&&slots.includes('play');
  }
  function paintBar(){
    $('#jobSlots').innerHTML=slots.map(jobButton).join('');
    for(const b of bar.querySelectorAll('[data-job]'))b.draggable=true;
    const bg=$('[data-job=bg]',bar);if(bg)bg.disabled=galleryBusy||!connected();
    pickerShown();paintBackground();
  }
  $('#editJobs').onclick=()=>editJobs(0);
  // 퀴즈·럭키박스: 이번 방송에서 받기로 했는지(방송 만들기의 ‘퀴즈 받기·럭키박스 받기’) · 아이템: 남은 개수
  function paintOfficial(b){
    for(const [id,key] of [['quizBox','quiz'],['luckyBox','luckyBox']]){
      const on=b.options?.[key];
      $('#'+id+' .st').textContent=on===true?'켜짐':on===false?'꺼짐':'';
      $('#'+id).classList.toggle('stOff',on===false);
    }
  }
  async function countItems(){
    try{
      const data=await api('/api/live-dashboard?kind=inventory');
      if(!active()||data.liveId!==liveId||!Array.isArray(data.items))return;
      const n=data.items.reduce((sum,i)=>sum+(Number.isSafeInteger(i.remaining)?i.remaining:1),0);
      $('#myItems .st').textContent=n?n.toLocaleString('ko-KR')+'개':'없음';
    }catch{}
  }
  function paintBackground(){
    const b=ctx.current?.()?.state||ctx.state;
    const id=b.broadcast.currentBackground?b.broadcast.currentBackground.id:b.backgrounds?.find(r=>r.selected)?.id;
    for(const img of root.querySelectorAll('[data-job=bg] img,.cover')){
      img.hidden=!id;
      const url='/api/backgrounds/'+encodeURIComponent(id)+'/image';
      if(id&&img.getAttribute('src')!==url)img.src=url;
    }
    const svg=$('[data-job=bg] svg',root);if(svg)svg.hidden=!!id;
  }
  function arrange(i,k){
    const updated=slots.slice(),previous=slots.indexOf(k);
    if(previous>=0)updated[previous]=slots[i];
    updated[i]=k;
    try{localStorage.setItem(key,JSON.stringify(updated));slots=updated;paintBar();}
    catch{notify('저장하지 못했어요. 한 번 더 해 주세요.');}
  }
  function editJobs(index){
    const box=dialog('바로 하기 버튼 고르기','<p>바꿀 버튼을 먼저 누르고, 아래에서 그 자리에 놓을 기능을 골라 주세요.</p><div class="airJobs"></div><h3>이 자리에 놓을 기능</h3><div class="airJobs"></div>','airCustomize');
    const [top,bottom]=box.querySelectorAll('.airJobs');
    top.innerHTML=slots.map(jobButton).join('');
    bottom.innerHTML=Object.keys(jobs).map(jobButton).join('');
    function mark(){
      for(const b of top.children)b.setAttribute('aria-pressed',b.dataset.job===slots[index]);
      for(const b of bottom.children)b.hidden=b.dataset.job===slots[index];
    }
    top.onclick=e=>{const b=e.target.closest('button');if(b){index=slots.indexOf(b.dataset.job);mark();}};
    bottom.onclick=e=>{const b=e.target.closest('button');if(b){arrange(index,b.dataset.job);box.close();}};
    mark();
  }
  paintBar();
  bar.onclick=e=>{const b=e.target.closest('[data-job]');if(b)execute(b.dataset.job);};
  bar.ondragstart=e=>e.dataTransfer.setData('text/plain',e.target.dataset.job);
  bar.ondragover=e=>e.preventDefault();
  bar.ondrop=e=>{
    e.preventDefault();
    const a=e.dataTransfer.getData('text/plain'),b=e.target.closest('[data-job]');
    if(b&&slots.includes(a))arrange(slots.indexOf(b.dataset.job),a);
  };
  $('#favoriteJobs').onclick=()=>{
    const box=dialog('스티커·효과음 더 보기','<div class="airJobs">'+[...new Set([...slots,'stickers','sfx'])].map(jobButton).join('')+'</div>');
    $('.airJobs',box).onclick=e=>{const b=e.target.closest('button');if(b){box.close();execute(b.dataset.job);}};
  };
  $('#gamePicker').onclick=()=>execute('play');
  // 같은 알림 다시 보지 않기(2026-12-19): 지금 띠에 보이는 알림(종류|제목)을 숨긴다
  let shownIssue=null;
  $('#muteIssue').onclick=()=>{if(!shownIssue)return;muteAlert(shownIssue);notify('이 알림은 다시 띄우지 않아요. 설정에서 되돌릴 수 있어요.');paintSignal();};
  $('#checkMix').onclick=()=>{
    if($('#mixButton').getAttribute('aria-expanded')!=='true')$('#mixButton').click();
    $('#monitor').focus();
  };
  function paintSignal(){
    if(!active())return false;
    const current=ctx.current(),{state,cpu}=current,b=state.broadcast;
    const streaming=b.state==='streaming';
    const rows=[...(current.mainAlerts?.values()||[]),...(state.alerts?.active||[])].filter(a=>a.title&&!isMuted(alertKey(a)));
    const isSound=a=>['input','pcLoop','quiet','pcQuiet','loud','inputNote'].includes(a?.kind);
    const issue=rows.find(a=>a.level==='error')||rows.find(a=>isSound(a)&&a.kind!=='inputNote')||rows.find(a=>a.kind!=='inputNote')||rows[0];
    const sound=isSound(issue);
    const connection=b.error||(current.statusFailed?'방송 상태를 다시 확인하고 있어요.':
      b.inputLost?'소리 입력이 끊겨 다시 연결하고 있어요. 방송은 그대로예요.':b.reconnecting?'방송을 다시 연결하고 있어요. 잠깐만 기다려 주세요.':
      !current.connected?'스푼 연결이 끊겼어요. 오른쪽 ‘스푼 다시 연결하기’를 눌러 주세요.':
      b.state==='failed'?!has.air?'방송이 끊겼어요. 스푼에서 방송이 켜져 있는지 봐 주세요.':(liveId&&b.resumable?'방송이 끊겼어요. 오른쪽 ‘같은 방송 이어하기’를 눌러 주세요.':'방송이 끊겼어요. 아래 ‘'+(liveId?'방송 종료':'방송 정리하기')+'’를 눌러 주세요.'):'');
    const guard=streaming&&cpu?.protect&&cpu.liveId===b.liveId;
    const showIssue=issue&&(issue.level==='error'||!connection);
    const text=showIssue?issue.title:connection||(guard?
      (cpu.skipped?'방송을 보호하려고 장면 자동 찍기를 잠깐 쉬었어요.':'PC 사용량이 높아 시청 화면을 천천히 갱신하고 있어요.'):'');
    const trouble=!!text;
    const health=state.streamHealth;
    const lag=health?.output==='slow'||health?.output==='repairing';
    const line=$('#trouble span'),box=$('#trouble');
    box.hidden=!trouble;
    box.classList.toggle('notice',!!(showIssue?issue.level==='warn':!connection&&guard));
    if(line.textContent!==text)line.textContent=text;
    line.title=showIssue?issue.body||'':'';
    $('#checkMix').hidden=!(streaming&&showIssue&&sound&&state.inputMixer?.settings?.mode==='split');
    shownIssue=showIssue?alertKey(issue):null;
    $('#muteIssue').hidden=!shownIssue;
    $('#signal small').textContent=trouble?(showIssue&&sound?'소리를 확인해 주세요':!issue&&!connection&&guard?'PC가 바빠 쉬는 중':b.state==='failed'?'방송이 끊겼어요':showIssue&&issue.kind==='power'?'전원 안내':showIssue&&issue.kind==='memory'?'메모리 보호':showIssue&&issue.kind==='pacer'?'소리 보호 꺼짐':'연결이 불안해요'):streaming?'송출 중':'';
    if(!trouble&&streaming&&lag)$('#signal small').textContent=health.output==='slow'?'송출 지연':'소리 복구 중';
    $('#signal').classList.toggle('ok',!trouble&&!lag);
    own?.signal(trouble);
    return trouble;
  }
  function update(state){
    const b=state.broadcast,streaming=b.state==='streaming',failed=b.state==='failed',ok=connected()&&!b.left;
    $('h1',root).textContent=$('#showTitle').textContent=b.title||'';
    $('.scope',root).textContent=scopes[b.type]||'';
    $('.host',root).textContent=state.bridge.account?.nickname||'';
    paintBackground();paintOfficial(b);
    $('#phase').textContent=streaming?'방송 중':failed?'방송이 끊겼어요':b.state==='stopping'?'방송 종료':'시작 확인 중';
    if(own){own.update();if(own.phase())$('#phase').textContent=own.phase();}
    $('#time').textContent=duration(b.startedAt);
    replay(state);
    const warning=$('#recordingError');
    warning.hidden=!state.recordingError;
    if(state.recordingError)warning.textContent=`${look.name} 녹방을 저장하지 못했어요. `+state.recordingError;
    const trouble=paintSignal();
    if(ctx.current().signalPending&&b.state!=='starting'){
      if(ctx.current().signalPending===accountId&&streaming&&b.liveId&&!trouble){
        motion($('#signal svg'),{clipPath:['inset(100% 0 0)','inset(0)']},180);
      }
      ctx.current().signalPending=null;
    }
    $('#resume').hidden=!(failed&&liveId&&b.resumable&&ctx.current().connected);
    $('#reconnect').hidden=ctx.current().connected||ctx.current().statusFailed;
    if(!own&&$('#end')){
      $('#end span').textContent=failed&&!liveId?'방송 정리하기':'방송 종료';
      $('#end').disabled=acting||b.state==='stopping'||!!state.startInProgress;
    }
    for(const button of root.querySelectorAll('#progress button[data-job],#gamePicker,#editLive,#songAccept'))button.disabled=!ok||button.dataset.job==='bg'&&galleryBusy;
    letterNotice.update();
    paintStorage(root,ctx.current().bot,{name:state.bridge.account?.nickname});
    for(const player of effects)applyMix(player);
    void drawing();void content?.update();audio.update(state);void phone.update();void feed.update(state);
    if(!ok||!liveId)return;
    if(!statsBusy&&Date.now()>=statsAt){statsAt=Date.now()+5000;void stats();}
    if(!reading&&Date.now()>=progressAt){progressAt=Date.now()+3000;gifts.refresh();void progress();}
    if(has.spoon&&Date.now()>=itemsAt){itemsAt=Date.now()+30000;void countItems();}
  }
  async function leave(){
    if(await feed.leave()===false)return false;
    // 전송을 기다리는 동안 추가한 믹서 변경까지 마친 뒤 이동한다.
    await audio.leave();
  }
  function openTarget(target){
    if(!active())return;
    if(target==='mailbox'||target==='spoon')execute(target==='mailbox'?'story':'vote');
    else if(target==='openGallery')execute('bg');
    else if(target==='letterNotice')letterNotice.tell();
    else if(target==='autoGames')void progress().then(()=>{if(active())$('#autoGames [data-ag=open]')?.click();});
    else if(['title','greeting'].includes(target)){
      $('#editLive').click();
      $(target==='title'?'dialog[open] #name13':'dialog[open] #notice13')?.focus();
    }else if(target)notify('방송 중에는 바꿀 수 없어요. 방송을 마친 뒤 방송 준비에서 열어 주세요.');
  }
  if(ctx.target)queueMicrotask(()=>openTarget(ctx.target));
  return {leave,update,openTarget,paintSignal,dispose(){autoGames.dispose();letterNotice.dispose();official.dispose();gifts.dispose();for(const player of effects)player.pause();effects.clear();closeCall?.();content?.dispose();audio.dispose();phone.dispose();feed.dispose();own?.dispose();delete ctx.current().openMemo;}};
}
