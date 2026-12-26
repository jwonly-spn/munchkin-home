import {look} from '../look-name.js';
import {beforeBroadcast} from '../ui/pc-performance.js';
import {botReminder,pendingReminder} from './import.js';
import {check,locate} from '../ui/motion.js';
import {mountWaiting,songsLine,waitingLine} from './ready-wait.js';
import {callPrep} from './call.js';
import {contentPrep} from './content.js';
import {api, connected} from '../api.js';
import {ico} from '../icons.js';
import {$, ask, avatar, dialog, esc, label, notify} from '../ui/common.js';
import {LIVE_TOPICS} from '../../topics.js';
import {TOPIC_FIRST,topicOrder,readFavs} from '../../topic-fold.js';
import {normalizeLiveTags} from '../../live-tags.js';
import {draftFor, saveDraft, startBody, scopes, presets, remember} from './draft.js';
import {access} from './access.js';
import {enabledGuard} from '../ui/guard.js';
import {mountBundles} from '../ui/bundles.js';
import {preferences} from '../ui/ease-store.js';
import {listen,voiceOptions} from '../ui/voice-care.js';
import {audio, micPanel} from './audio.js';
import {backgrounds} from './backgrounds.js';
import {replayPanel,cancelReplay} from './replay.js';
import {extras, extrasPanel} from './extras.js';
import {reliveSetup} from './auto-relive.js';
import {firstLive} from './first-live.js';

// 방송 시작이 회색일 때 보이는 이유는 '무엇을 하면 되는지'를 말한다(problem() 반환값 = 아래 go 표의 열쇠).
// 방송 주제 창(지원 님 12/12 "첫줄 뺴고는 전부 더 보기 해야 보이게 … 즐겨찾기 한게 앞에 뜨게"): 즐겨찾기 → 자주 쓰는 일곱 차례로 앞 일곱 칸만 보이고 나머지는 [더 보기].
//  펼치면 주제마다 별(즐겨찾기 넣기·빼기)이 나와요. 즐겨찾기는 봇 화면과 같은 이 PC 저장 칸(jun-topic-favs)에 둬요.
const TOPIC_FAVS='jun-topic-favs', TOPIC_SHOWN=TOPIC_FIRST.length;
function writeTopicFavs(list){
  try{if(list.length)localStorage.setItem(TOPIC_FAVS,JSON.stringify(list));else localStorage.removeItem(TOPIC_FAVS);return true;}catch{return false;}
}
const CHECKING='잠깐만요, 방송 상태를 확인하고 있어요';
const kinds=[['Radio','일반 방송','혼자 하는 방송'],['Users','라콜 방송','최대 8명과 함께 말해요'],['NotebookPen','콘텐츠 방송','미리 정한 순서로 진행해요']];
// 방송 준비 새 배치(2026-12-22 시안 `기획\무무-시안-20261222\방송준비.html` · 지원 님 "무조건 직관적이고 모든 작업에 필요한 클릭횟수는 적게 만들어"):
//  왼쪽 위에서부터 방송 종류 → 방송 주제(글자 칸) → 배경 사진 → 마이크(접지 않음) → '방송에서 받을 것' 스위치.
//  오른쪽은 미리보기 → 방송 제목 → [방송 시작]. 제목이 비면 그 사이에 큰 안내가 떠요. 공지·태그·매니저 등은 '더 보기' 안이에요.
const TOPIC_CHIPS=6;
const template = ()=>`<div class="setup prepB"><section>
  <div class="between prep12"><h1>방송 준비</h1></div>
  ${waitingLine}
  <div id="modes" role="group" aria-label="방송 종류">
    ${kinds.map(([icon,name,detail],i)=>`<button id="mode${i}" aria-pressed="${!i}">${ico(icon)}<span><b>${name}</b><small>${detail}</small></span>${ico('CircleCheck')}</button>`).join('')}
  </div>
  <div id="replayPanel" hidden></div>
  <div class="pane prepCard" id="topicWrap"><h3 id="topicHead">방송 주제</h3>
    <div class="topicChips" role="group" aria-labelledby="topicHead"></div></div>
  <div class="pane prepCard formBody">
    <div class="between bgHeading"><h3>배경 사진</h3><div class="bgView"></div>
      <button id="openGallery" class="plain">${ico('Image')}<span>전체 보기</span></button></div>
    <div class="backdrops" aria-label="배경 사진 고르기"></div>
  </div>
  ${micPanel()}
  <div class="pane prepCard" id="takeCard"><div class="between takeHead"><h3>방송에서 받을 것 <small>방송을 시작하기 전에 정해요</small></h3></div>
    <div class="takeGrid">
      <div id="scope" class="setting"><button aria-expanded="false" aria-controls="scopeOptions">${ico('Globe2')}<span>공개 범위</span>
        <span class="value"></span><span class="chev">${ico('ChevronRight')}</span></button>
        <div id="scopeOptions" class="options" hidden></div></div><div id="access" hidden></div>
      ${songsLine}
    </div></div>
  ${extrasPanel()}
</section>
<section id="preview"><h2>청취자에게 이렇게 보여요</h2>
  <div class="previewStage"><img class="previewLight" alt="" hidden>
  <div class="phone" role="group" aria-label="청취자가 보는 방송 화면">
    <img class="cover" alt="선택한 방송 배경" hidden>
    <div class="phoneTop"><div class="row">${avatar()}<span class="host cut"></span></div><div id="showTitle"></div><span class="scope"></span></div>
    <div class="phoneBottom"><div class="prepNotice" hidden></div><div class="row phoneTools"><span>채팅 입력</span>${ico('Heart')}${ico('Gift')}</div></div>
  </div></div>
  <div class="ready pane">
    <div class="between titleHead"><label for="title">방송 제목</label><small id="count"></small></div>
    <div class="titleWrap"><input id="title" required maxlength="30" placeholder="예: 오늘도 함께 걸어요" autocomplete="off"></div>
    <p id="titleNeed" class="need" hidden>${ico('ChevronUp')}<span>제목을 적으면 바로 시작할 수 있어요</span></p>
    <div class="between">${ico('CircleCheck')}<h2 style="margin:0;line-height:24px">준비 상태</h2><small id="left" role="status"></small><button id="fixReady" hidden></button><small id="muProblem" role="alert" hidden></small></div>
    <button class="primary" id="start" disabled>${ico('Radio')} 방송 시작</button></div>
</section></div>`;

export function ready(ctx) {
  const {root,active}=ctx, id=ctx.bot.accountId;
  root.id='prepare';
  root.innerHTML=template();
  void pendingReminder(ctx,$('.prep12',root));
  const waiting=mountWaiting(ctx);
  const draft=Object.assign(draftFor(id),ctx.target?.draft);
  let bundles;
  const start=$('#start'), title=$('#title');
  let mode=0, locks=0, starting=false, unsaved=false, lastRecordingError;
  let wasBlocked=false,confirming=false,topicChips=[],topicHtml='';
  let startError='';
  const topic=()=>LIVE_TOPICS.find(t=>t.id===draft.topic);
  const pictures=backgrounds(ctx,lock);
  const extra=extras(ctx,draft,save,lock);
  const accessPanel=access({draft,save,active,collapse:()=>open(null)});
  const mic=audio(ctx,draft,save,lock,()=>open('mic'));
  $('#measurement').insertAdjacentHTML('afterend','<div class="row carePre"><button class="soft" id="listenFirst">미리 듣기</button><button class="soft" id="protectMic">마이크 설정</button></div>');
  $('#listenFirst').onclick=()=>listen(ctx,draft,lock);
  $('#protectMic').onclick=()=>voiceOptions(ctx.current());
  arrange();
  const replay=replayPanel(ctx,preview);
  const relive=reliveSetup(ctx,draft,preview);
  const call=callPrep(ctx,preview), content=contentPrep(ctx,preview);
  $('#modes').insertAdjacentHTML('afterend',`<div class="row prep12" id="contentTabs" role="group" aria-label="콘텐츠 준비" hidden>
    <button id="cueTab" aria-controls="cueEditor">콘텐츠 진행</button>
    <button id="recordTab" aria-controls="replayPanel">${look.name} 녹방 틀기 ${label('PLUS')}</button>
    <button id="reliveTab" aria-controls="relivePanel">자동 리방 ${label('PLUS')}</button>
  </div>`);
  let launched=false;
  // 시안 자리로 옮기기: 같은 단추(같은 id·같은 동작)를 그대로 옮겨요. 값은 draft.js·extras.js 가 지금처럼 그려요.
  function arrange(){
    const grid=$('.takeGrid'),put=(node,icon)=>{if(icon)node.insertAdjacentHTML('afterbegin',ico(icon));grid.append(node);};
    for(const [key,icon] of [['luckyBox','Gift'],['quiz','Star']])put($('#'+key).closest('label'),icon);
    put($('#songsLine'),'Music2');put($('#keepPanel'));put($('#scope'));put($('#access'));
    put($('#voiceDonation').closest('label'),'Volume2');
    const more=$('#more');$('.takeHead').append(more);
    for(const n of [...more.childNodes])if(n.nodeType===3)n.textContent='공지·태그·매니저 더 보기';
    $('#takeCard').after($('#extras'));
    const head=$('#mic>button');
    $('span:not(.value):not(.chev)',head).textContent='어떤 마이크로 말할까요?';
    $('.value',head).insertAdjacentHTML('beforebegin','<small class="micHint">소리를 내 보세요. 막대가 움직이면 잘 들려요.</small>');
    $('#micOptions').hidden=false;head.setAttribute('aria-expanded','true');
  }
  // 방송 주제: 자주 쓰는 여섯 개를 글자 칸으로 바로 고르고, 나머지는 [더 보기] 창(즐겨찾기 ☆ 포함)이에요.
  function paintTopics(){
    const ids=LIVE_TOPICS.map(t=>t.id),favs=readFavs().filter(x=>ids.includes(x));
    // 이미 보이던 칸을 누르면 자리가 움직이지 않게 지난 차례를 그대로 둬요.
    let order=topicChips.includes(draft.topic)?topicChips:topicOrder(ids,{favs,pull:draft.topic}).slice(0,TOPIC_CHIPS);
    if(ids.includes(draft.topic)&&!order.includes(draft.topic))order=[...order.slice(0,TOPIC_CHIPS-1),draft.topic];
    const html=order.map(t=>`<button type="button" data-chip="${esc(t)}" aria-pressed="${t===draft.topic}">${esc(LIVE_TOPICS.find(x=>x.id===t).label)}</button>`).join('')+
      '<button type="button" id="topicBtn" class="topicMore" aria-haspopup="dialog">더 보기</button>';
    topicChips=order;
    if(html===topicHtml)return;
    topicHtml=html;$('.topicChips').innerHTML=html;
    $('#topicBtn').onclick=openTopics;
  }
  $('.topicChips').addEventListener('click',e=>{
    const b=e.target.closest('[data-chip]');
    if(!b||starting)return;
    draft.topic=b.dataset.chip;save('topic');
  });
  function request(){
    // 녹방은 임시 선택이므로 저장해 둔 방송 종류를 시작 요청에 섞지 않는다.
    const body=startBody({...draft,mode},accessPanel.fans);
    if(mode===1)body.options.saveReplay=false;
    return body;
  }
  function problem() {
    const {state}=ctx.current();
    if(call.pending())return '라콜 마이크를 불러오는 중이에요';
    if(mode===1&&!call.valid())return '라콜 마이크를 골라 주세요';
    if(mode===2&&content.problem())return content.problem();
    if(mode==='relive'&&relive.problem())return relive.problem();
    if(mode==='replay'&&!replay.ready())return '녹방을 골라 주세요';
    if (!draft.title.trim()) return '제목을 적어 주세요';
    if (!topic()) return '방송 주제를 골라 주세요';
    if (!accessPanel.valid()) return draft.type===1?'팬을 골라 주세요':'구독 플랜을 골라 주세요';
    try { normalizeLiveTags(draft.tags); } catch {return '태그를 다시 확인해 주세요';}
    const g=draft.goal;
    if (g.enabled && (!g.title.trim() || !/^\d+$/.test(g.count) || +g.count<10 || +g.count>100000)) return '스푼 목표 이름과 개수(10~100,000)를 적어 주세요';
    if (mode!==1 && !mic.valid()) return '마이크를 골라 주세요';
    if (state.inputMixer.preparing || state.audioCheck?.state==='checking') return '마이크 소리를 확인하는 중이에요';
    if(ctx.current().bot.remote)return '다른 기기에서 방송을 맡고 있어요';
    if(state.updateReserved)return '업데이트를 기다리는 중이에요. 업데이트가 끝나면 시작할 수 있어요';
    if (locks || starting || state.startInProgress || state.broadcast.state!=='idle') return CHECKING;
    return '';
  }
  function preview() {
    if (!active()) return;
    pictures(ctx.current().state,mode===2?content.preview():undefined);
    $('#count').textContent=draft.title.length+'/30';
    $('#showTitle').textContent=draft.title.trim() || '방송 제목이 여기에 보여요';
    $('.scope').textContent=scopes[draft.type];
    const note=$('.prepNotice',root);
    note.hidden=!draft.notice||!preferences(ctx).preview;
    if(!note.hidden)note.textContent=draft.notice;
    paintTopics();
    const issue=problem();
    const needTitle=issue==='제목을 적어 주세요';
    $('#titleNeed').hidden=!needTitle;
    $('.ready').classList.toggle('needTitle',needTitle);
    const warning=lastRecordingError||ctx.current().state.alerts?.active?.find(a=>a.kind==='stop-save')?.title||startError;
    const problemNote=$('#muProblem');
    problemNote.hidden=!warning;
    if(problemNote.textContent!==(warning||''))problemNote.textContent=warning||'';
    const fix=$('#fixReady'),msg=unsaved?'방금 바꾼 내용을 저장하지 못했어요. 다시 바꿔 주세요':confirming?'방송을 시작하는 중이에요':issue||(warning?'아래 빨간 안내를 먼저 읽어 주세요':mode==='relive'?'준비가 끝났어요. 아래 단추를 눌러 주세요':'준비가 끝났어요. 방송 시작을 눌러 주세요');
    $('.ready').classList.toggle('readyDone',!issue&&!warning&&!unsaved&&!confirming);
    if(!starting&&!locks&&issue!==CHECKING){
      if(wasBlocked&&!issue&&!unsaved&&!warning&&!confirming)check($('.ready .between>svg'));
      wasBlocked=!!issue||unsaved;
    }
    const go=mode==='relive'&&issue===relive.problem()&&issue?(draft.type===1?'scope':relive.fix()):mode===2&&issue&&issue===content.problem()&&issue!=='콘텐츠 불러오는 중'?'cueEditor':
      ({'제목을 적어 주세요':'title','마이크를 골라 주세요':'mic','방송 주제를 골라 주세요':'topicBtn','팬을 골라 주세요':'scope','구독 플랜을 골라 주세요':'scope',
       '라콜 마이크를 골라 주세요':mode===1&&!call.pending()?'callMic':null,'녹방을 골라 주세요':'replayPanel','태그를 다시 확인해 주세요':'tags','스푼 목표 이름과 개수(10~100,000)를 적어 주세요':'goalTitle'})[issue];
    if($('#left').textContent!==msg)$('#left').textContent=msg;
    $('#left').hidden=!!go&&!unsaved;
    $('#left').classList.toggle('saveFailed',unsaved);
    fix.hidden=!go;
    if(go&&(fix.dataset.go!==go||fix.textContent!==issue+' ›')){
      fix.dataset.go=go;
      fix.textContent=issue+' ›';
      fix.setAttribute('aria-label',issue+' · 입력란으로 이동');
    }
    // 데려갈 곳이 있는 빠진 것이면 눌러 볼 수 있어요. 누르면 그 자리로 가요(12/22 처음 온 사람).
    start.disabled=!!issue&&!go;
    start.dataset.missing=go||'';
  }
  let heldUntil=0;
  const goFix=()=>{
    const id=$('#fixReady').dataset.go;
    if(id==='cueEditor')return content.focusProblem();
    if(id==='mic'||id==='scope')open(id);
    if(['tags','goalTitle'].includes(id)&&$('#extras').hidden)$('#more').click();
    const field=id==='callMic'?$('#callMic select:enabled')||$('#callMic button:not([hidden])'):
      id==='replayPanel'?$('#replayPanel [data-id]')||$('#replayPanel button:enabled')||$('#recordTab'):
      ['mic','scope'].includes(id)?$('#'+id+'>button'):$('#'+id);
    field?.focus({preventScroll:true});
    field?.scrollIntoView({block:'center'});
    locate(field?.closest('.pane')||field);
  };
  $('#fixReady').onclick=goFix;
  function lock(on) {
    locks+=on?1:-1;
    if (!active()) return;
    ctx.current().saving=locks>0;
    preview();
  }
  function save(field) {
    if (!active()) return;
    unsaved=!saveDraft(id,draft,field);
    bundles?.schedule();
    preview();
  }
  // 마이크는 늘 펼쳐 둬요(접지 않음). 공개 범위만 눌러서 열고 닫아요.
  function open(section) {
    $('#scope>button').setAttribute('aria-expanded',section==='scope');
    $('#scopeOptions').hidden=section!=='scope';
  }
  $('#scope>button').onclick=()=>open($('#scopeOptions').hidden?'scope':null);
  $('#mic>button').onclick=()=>($('#devices [aria-pressed=true]')||$('#devices button')||$('#rescan'))?.focus();
  async function chooseMode(next){
    if(starting||mode===next)return;
    if(mode===2&&(!await saveContent()||starting||!active()))return;
    const previous=$('#modes [aria-pressed=true]');
    mode=next;
    relive.remember(mode==='relive');
    const playing=mode==='replay'||mode==='relive', i=playing?2:mode;
    $('#contentTabs').hidden=i!==2;
    for(const tab of $('#contentTabs').children){
      const selected=tab.id===({replay:'recordTab',relive:'reliveTab'}[mode]||'cueTab');
      tab.setAttribute('aria-pressed',selected);
      tab.className=selected?'primary':'soft';
    }
    call.mode(i===1);content.mode(mode===2);
    relive.open(mode==='relive');
    void replay.open(mode==='replay');
    $('#saveReplay').disabled=i===1;
    $('#saveReplay').checked=i===1?false:draft.options.saveReplay;
    extra.mode(i);
    for (const other of $('#modes').children) other.setAttribute('aria-pressed',other.id==='mode'+i);
    if(previous!==$('#mode'+i)){
      check($('#mode'+i+' svg:last-child'));
      locate($('#mode'+i+' b'));
    }
    start.innerHTML=ico('Radio')+' '+(mode==='relive'?relive.label():playing?`${look.name} 녹방으로 시작`:['방송 시작','라콜 방송 시작','콘텐츠 방송 시작'][i]);
    if(!playing&&draft.mode!==i){draft.mode=i;save();}
    else preview();
  }
  [...$('#modes').children].forEach((b,i)=>b.onclick=()=>chooseMode(i));
  $('#cueTab').onclick=()=>chooseMode(2);
  $('#recordTab').onclick=()=>chooseMode('replay');
  $('#reliveTab').onclick=()=>chooseMode('relive');
  title.oninput=()=>{draft.title=title.value;save();};
  function openTopics(){
    const ids=LIVE_TOPICS.map(t=>t.id), name=id=>LIVE_TOPICS.find(t=>t.id===id).label;
    let favs=readFavs().filter(id=>ids.includes(id)), unfolded=false;
    // 고른 주제가 앞 칸 밖이면 즐겨찾기 바로 뒤로 당겨 접힌 채로도 보이게 해요. 창이 열린 동안에는 자리가 움직이지 않아요.
    const pull=ids.includes(draft.topic)&&!topicOrder(ids,{favs}).slice(0,TOPIC_SHOWN).includes(draft.topic)?draft.topic:'';
    const order=topicOrder(ids,{favs,pull}), rest=order.length-TOPIC_SHOWN;
    // 즐겨찾기가 일곱 개를 넘어도 고른 주제는 접힌 칸 마지막 자리에 둬요.
    if(pull&&order.indexOf(pull)>=TOPIC_SHOWN)order.splice(TOPIC_SHOWN-1,0,...order.splice(order.indexOf(pull),1));
    const box=dialog('방송 주제',`<div class="topics prefgrid">${order.map((id,i)=>`<div class="topicItem"${i>=TOPIC_SHOWN?' hidden':''}>
      <button data-topic="${esc(id)}" aria-pressed="${id===draft.topic}">${esc(name(id))}</button>
      <button class="plain icon topicStar" data-star="${esc(id)}" hidden></button></div>`).join('')}</div>
      <div class="between topicFoot"><small class="topicHint" hidden>☆을 누르면 다음에 그 주제가 맨 앞에 보여요.</small>${rest>0?'<button class="plain" data-more aria-expanded="false"></button>':''}</div>`);
    function paint(){
      for(const star of box.querySelectorAll('[data-star]')){
        const on=favs.includes(star.dataset.star);
        star.hidden=!unfolded;
        star.textContent=on?'★':'☆';
        star.dataset.on=on;
        star.setAttribute('aria-label',name(star.dataset.star)+(on?' 즐겨찾기 빼기':' 즐겨찾기'));
      }
      [...box.querySelectorAll('.topicItem')].forEach((item,i)=>item.hidden=!unfolded&&i>=TOPIC_SHOWN);
      $('.topicHint',box).hidden=!unfolded;
      const more=$('[data-more]',box);
      if(more){
        more.textContent=unfolded?'접기':'더 보기 ('+rest+'개)';
        more.setAttribute('aria-expanded',unfolded);
      }
    }
    paint();
    box.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b||!box.contains(b))return;
      if(b.hasAttribute('data-more')){unfolded=!unfolded;paint();return;}
      if(b.dataset.star){
        const id=b.dataset.star, next=favs.includes(id)?favs.filter(x=>x!==id):[...favs,id];
        if(!writeTopicFavs(next))return notify('저장하지 못했어요. 한 번 더 해 주세요.');
        favs=next;paint();return;
      }
      if(!b.dataset.topic)return;
      draft.topic=b.dataset.topic;
      save('topic');
      box.close();
    });
  }
  function draw(keepFans=false) {
    title.value=draft.title;
    extra.draw();
    if(mode===1)$('#saveReplay').checked=false;
    if(!keepFans)accessPanel.reset();
    mic.paintDevice();
    preview();
  }
  presets({draft,id,valid:()=>!problem(),load:p=>{
    Object.assign(draft,p);
    draw();
    save('options');
  }});
  async function saveContent(){
    if(await content.flush())return true;
    if(active())notify(content.problem()||'콘텐츠를 저장하지 못했어요. 내용을 확인해 주세요.');
    return false;
  }
  start.onclick=async()=>{
    if (starting||Date.now()<heldUntil) return;
    const missing=problem();
    if (missing){if(start.dataset.missing){goFix();notify(missing);}return;}
    if(mode==='relive'&&relive.locked())return ctx.navigate('settings','5');
    const body=request(),chosen=mode;
    starting=true;
    preview();
    try {
      const game=waiting();
      const summary=[body.title,topic().label,scopes[draft.type]];
      if(game.length)summary.push('시작과 함께 실행 · '+game.map(g=>g.name).join(', '));
      if(window.studioWindow?.pcMode&&enabledGuard('preflight'))summary.push(beforeBroadcast(ctx.current(),chosen));
      if (mode!=='relive' && !await ask('방송 시작',summary.join('\n'),'방송 시작')) return;
      if (!active()) return notify('준비 화면이 바뀌어 방송을 시작하지 않았어요.');
      startError='';confirming=true;preview();
      if(!await saveContent())return;
      const [state,bot]=await Promise.all([api('/api/status'),api('/api/live-bot')]);
      const reason=!active()?'준비 화면이 바뀌었어요.':
        !connected(state,bot)?'스푼 연결을 다시 확인해 주세요.':
        bot.accountId!==id?'방송 계정이 바뀌었어요.':
        state.broadcast.state!=='idle'?'이미 방송을 준비하거나 진행 중이에요.':
        state.updateReserved?'업데이트가 예약돼 있어요.':
        chosen!==mode?'방송 방식이 바뀌었어요.':
        mode===1&&!call.valid()?'라콜 마이크를 확인해 주세요.':
        mode===2&&content.problem()?'콘텐츠를 확인해 주세요.':
        mode==='replay'&&(!bot.plus||!replay.ready())?'녹방과 이용권을 확인해 주세요.':
        !accessPanel.valid()?'공개 범위를 확인해 주세요.':
        JSON.stringify(request())!==JSON.stringify(body)?'방송 설정이 바뀌었어요.':'';
      if(reason){
        startError='방송을 시작하지 않았어요. '+reason;
        notify(startError);
        return;
      }
      if (!remember(body)) notify('저장하지 못했어요. 한 번 더 해 주세요.');
      ctx.current().starting=true;
      ctx.current().signalPending=id;
      if(mode===2)body.cueStart=content.start();
      if(mode==='replay'){body.replayRequest=crypto.randomUUID();replay.arm(body.replayRequest);}
      if(mode==='relive'){
        if(!await relive.start(body)){ctx.current().signalPending=null;return;}
      }else await api('/api/start',body);
      bundles.complete();
      launched=true;
    } catch (error) {
      if(body.replayRequest){
        // 시작 응답이 유실된 경우 상태 확인도 실패할 수 있다. 같은 요청만 이후 갱신에서 재생한다.
        const state=await api('/api/status').catch(()=>null);
        const b=state?.broadcast;
        if(b?.replayRequest===body.replayRequest&&b.accountId===id&&b.state==='streaming'&&b.liveId){
          launched=true;
          return;
        }
        if(!state||state.startInProgress||b?.state==='starting'){
          notify('녹방 시작 여부를 확인하고 있어요.');
          return;
        }
      }
      content.cancel();
      cancelReplay();
      ctx.current().signalPending=null;
      startError='시작 실패 · '+error.message;
      notify(startError);
    } finally {
      ctx.current().starting=false;
      starting=false;
      confirming=false;
      await ctx.refresh().catch(error=>notify(error.message));
      preview();
    }
  };
  bundles=mountBundles(ctx,draft,draw,save,lock);
  draw();
  mic.update(ctx.current().state);
  const initialMode=ctx.target?.mode??draft.mode;
  if(relive.wanted)chooseMode('relive');
  else if(replay.wanted)chooseMode('replay');
  else if(relive.last()&&ctx.target?.mode==null)chooseMode('relive');
  else if(initialMode===1||initialMode===2)chooseMode(initialMode);
  if(ctx.target?.draft)save(ctx.target.draft.device?'device':undefined);
  if(typeof ctx.target==='string'&&ctx.target)queueMicrotask(()=>{
    if(!ctx.active())return;
    if(ctx.target==='firstLive'){firstLive(ctx,screen);return;}
    if(['pack','easeHistory'].includes(ctx.target)){$('#'+ctx.target).click();return;}
    if(ctx.target==='listenFirst'){open('mic');$('#listenFirst').click();return;}
    if(ctx.target==='mailbox'){
      $('#spoon').click();
      $('dialog[open] [data-kind=mailbox]')?.click();
      return;
    }
    if($('#extras #'+ctx.target))$('#more').click();
    const target=$('#'+ctx.target);
    if(['scope','keepExpand','openGallery','topicBtn','spoon','tools'].includes(ctx.target))
      (target?.querySelector('button')||target)?.click();
    else target?.focus();
    target?.scrollIntoView({block:'center'});
    locate(target);
  });
  void mic.discover();
  const screen={draft,active,
    // 처음 방송 켜기 안내(first-live.js)가 이 화면의 초안과 [방송 시작]을 그대로 써요.
    apply(field){draw(true);save(field);},rescan:()=>mic.discover(),
    // 안내를 마치면 [방송 시작] 자리를 두 번 은은하게 비춰요. 켜는 것은 DJ가 해요.
    // 초점은 옮기지 않아요. 안내에서 Enter를 길게 누르고 있으면 방송이 켜질 수 있어서예요.
    // 안내의 마지막 단추를 빨리 두 번 눌렀을 때, 둘째 누름이 뒤에 있던 [방송 시작]에 닿지 않게 잠깐 막아요.
    holdStart(){heldUntil=Date.now()+1200;},
    showStart(){if(!active())return;start.scrollIntoView({block:'nearest'});start.classList.remove('showMe');void start.offsetWidth;start.classList.add('showMe');start.addEventListener('animationend',()=>start.classList.remove('showMe'),{once:true});},
    async leave(){
    if(starting||!await saveContent())return false;
    try { sessionStorage.setItem('jun.bbang.return.'+id,JSON.stringify(draft)); }
    catch {notify('저장하지 못했어요. 한 번 더 해 주세요.');return false;}
  },update(state,bot) {
    if(state.recordingError&&state.recordingError!==lastRecordingError)notify(state.recordingError);
    lastRecordingError=state.recordingError;
    $('.host').textContent=state.bridge.account.nickname;
    if(!$('[data-do=continueBot]',root))botReminder(ctx,$('.prep12',root));
    bundles?.checkBackground(state);
    mic.update(state);call.paint();
    extra.update(bot);
    preview();
  },dispose(){bundles?.dispose();call.dispose(launched||ctx.current().starting);content.dispose();replay.dispose();ctx.current().saving=false;}};
  return screen;
}
