import {has,look,named} from './look-name.js';
import {syncGuard} from '../m/late.js';
import {pendingReactions} from '../m/late.js';
import {openEase} from '../m/late.js';
import {deferNotice,showDeferred} from './ui/ease-options.js';
import {syncHistory} from './ui/ease-store.js';
import {syncCare} from '../m/late.js';
import {syncAsks} from '../m/late.js';
import {checkBoard} from '../m/late.js';
import {installShortcuts,syncShortcuts} from '../m/late.js';
import {check,nod,face} from './ui/motion.js';
import {glide,onAirMoment,pills,playDoors,screenIn} from './ui/moves.js';
pills();
import {clearUsage,installChatbot} from '../m/late.js';
import {openHelp} from '../m/late.js';
import {operatorMessages} from './ui/operator-messages.js';
import {watchScreen} from './ui/visible.js';
import {api, request, connected, onWrite, readState, READ_TIMEOUT} from './api.js';
import {lastAnswers} from './last-answers.js';
import {warmer} from '../m/late.js';
import {ico} from './icons.js';
import {announcements} from '../m/late.js';
import {hotfix} from '../m/late.js';
import {liveGames} from '../m/late.js';
import {brand, $, label, notify} from './ui/common.js';
import {account, profile, login} from '../m/late.js';
import {ready} from '../m/late.js';
import {bot} from '../m/late.js';
import {startForBroadcast} from '../m/late.js';
import {play} from '../m/late.js';
import {people} from '../m/late.js';
import {records} from '../m/late.js';
import {recordImport} from '../m/late.js';
import {live} from '../m/late.js';
import {kiugi,startBossPip} from '../m/late.js';
import {startGamePip} from '../m/late.js';
import {album} from '../m/late.js';
import {bank,menu} from '../m/late.js';
import {createBossNotice} from '../m/late.js';
import {syncCueAudio} from '../m/late.js';
import {startPerformance,samplePerformance} from '../m/late.js';
import {settings,preferences,showRecord,openNews} from '../m/late.js';
import {startupOpeners,updateBar} from '../m/late.js';
import {find} from './screens/find.js';
import {notices} from './screens/notices.js';
import {majorNotices} from './ui/major-notices.js';
import {firstSetup} from '../m/late.js';
import {syncRelive} from '../m/late.js';
import {applyMainAlert} from '../live-alerts.js';
import {syncMutedAlerts} from './ui/muted-alerts.js';
import {playLiveSounds} from '../m/late.js';
import {mountBroadcastNotice,createGiftGate,mumuGiftRow,createOnceGate,failedRewardRows,peopleOf} from '../broadcast-notice.js';
import {createAlbumLive} from './ui/album-live.js';
import {fullText} from './ui/full-text.js';
import {setServerNow} from '../season-kind.js';
import {readyBot} from '../m/late.js';
import {dress} from './look-parts.js';

dress();
fullText();
document.addEventListener('theme-save-error',()=>notify('화면 색상을 저장하지 못했어요. 다시 골라 주세요.'));

// 봇의 처음 안내(../munchkin/guide). 무무 설치본에는 그 폴더가 없어 봇일 때만 불러온다. 띄울지 정하는 동안(wait) 신기능 팝업은 기다린다.
if(look.id==='munchkin'){
  (window.junApp??={}).guide='wait';
  void import('../m/late.js').then(l=>l.part('guide')).then(m=>m.startGuide({api,notify,refresh,account:()=>ctx.bot})).catch(error=>{console.error(error);window.junApp.guide='none';});
  // PC 와 휴대폰 기록 잇기: 상태를 묻고, 고를 일이 있으면 어느 화면에서나 창을 띄운다
  void import('../m/late.js').then(l=>l.part('sync')).then(m=>m.startSync(ctx)).catch(console.error);
}

const navigation = [
  ['studio',look.home,'Radio'], ['bot','봇','Bot'], ['play','놀이','Gamepad2'],
  ['bank','통장','Wallet'], ['menu','메뉴판','Utensils'],
  ['people','청취자','Users'], ['records','기록','History']
];
// 키우기와 추억앨범은 아래쪽 주요공지 위에 둔다(12/22 지원 님). 키우기는 테두리를 따라 빛이 돌고 시즌 칭호가 붙는다.
const kiugiSeason=()=>Date.now()<Date.parse('2027-01-01T00:00:00+09:00')?'시즌2':'시즌3';
const lower = [['kiugi','키우기'],['album','추억앨범']], menus=[...navigation,...lower];
const screens = {account, ready:has.air?ready:readyBot, live, bot, play, bank, menu, kiugi, album, people, records, settings, import:recordImport, notices};
const ctx = {bot:{}, refresh, navigate};
// 메뉴를 다시 열 때 먼저 보여 줄 지난 답(2026-12-24). 계정 · 기록(bot.records — 되돌리거나 옮겨 오면 달라진다) · 방송 가운데 하나라도 바뀌면 모두 버린다.
//  엔진이 기록 이름을 주지 않으면(옛 엔진) 담지 않는다.
ctx.last=lastAnswers({who:()=>ctx.state&&ctx.bot.accountId?[ctx.bot.accountId,ctx.bot.records,ctx.bot.liveId??null]:null});
onWrite(ctx.last.changed);
installShortcuts(ctx);
const updateMessages=operatorMessages(ctx);
let shownName='',closeDoors=null,entered=null,movedDown=true;
let mounted, route, page='studio', sequence=0, polling=false;
// 엔진이 답하지 않을 때도 본체에서 온 경고는 바로 표시한다. 메뉴 이동 중에도 한 번만 구독한다.
ctx.mainAlerts=new Map();
window.junMainAlert=row=>{
  if(applyMainAlert(ctx.mainAlerts,row))mounted?.paintSignal?.();
};
// 같은 알림 다시 보지 않기(2026-12-19): 켤 때 숨긴 목록을 본체에 맞추고(Windows 알림도 멈추게), 바뀌면 띠를 다시 그린다
syncMutedAlerts();
window.addEventListener('mumu-muted-alerts',()=>mounted?.paintSignal?.());
window.studioWindow?.onCpu?.(state=>{
  ctx.cpu=state;
  mounted?.paintSignal?.();
});
const updateAnnouncements=announcements(ctx);
// 긴급 핫픽스 안내(2026-12-19): 핫픽스로 서명한 판 + 안정된 송출 중일 때만 큰 창. 방송 상태가 바뀔 때마다 본체에 다시 묻는다.
const hotfixUi=hotfix(ctx);let hotfixBroadcast=null;
// 스푼 럭키박스·퀴즈 열기(2026-12-21 — 먼치킨 LIVE에 있던 것): 들어오면 위쪽 가운데에 크게 뜨고 [열기]로 바로 연다.
//  방송 화면 '스푼 기능'의 럭키박스·퀴즈 단추도 같은 창을 쓴다(ctx.games).
ctx.games=has.spoon?liveGames(ctx):{attach:()=>({open(){},dispose(){}})};
// 생중계 공지(2026-12-21): 어느 화면에서나, 보스전 작은 창을 닫아도 여기 한 곳에서 돈다. 화면의 칸은 그리기만 한다.
ctx.bossNotice=createBossNotice({notify});
// 업데이트 뒤 가려지던 안내(2026-12-21): 판이 바뀐 뒤 처음 켜면 소식 창 한 번 · 안 읽은 중요 공지면 게시판 한 번 · 받아 둔 새 판은 화면 아래 고정 줄
const updateBarUi=updateBar(ctx);
let newsBox=null;
const openStartup=startupOpeners(ctx,{openNews:c=>{const n=openNews(c);if(!n)return false;newsBox=n;n.box.addEventListener('close',()=>{newsBox=null;},{once:true});return true;}});
let importAccount,barBroadcast=null;
const helpLabel='<span aria-hidden="true">?</span><span class="muAskText">문제가 있나요?</span>';
$('#app').innerHTML = `<aside class="mumuRail">${brand()}
  <button class="muAsk" id="muHelp" aria-haspopup="dialog" aria-label="문제가 있나요?" title="문제가 있나요?">${helpLabel}</button>
  <button id="find" aria-keyshortcuts="Control+K" aria-label="전체 메뉴" title="전체 메뉴 (Ctrl+K)">${ico('Search')}<span>전체 메뉴</span><kbd>Ctrl K</kbd></button>
  <nav id="nav14" aria-label="주 메뉴">${navigation.map(([id,title,icon,tier])=>`<button id="${id}" title="${title}" aria-label="${title}">${ico(icon)} <span>${title}</span>${tier?label(tier):''}</button>`).join('')}</nav>
  <div id="railFoot">
    <button id="kiugi" class="railItem railSeason${kiugiSeason()==='시즌3'?' s3':''}" title="키우기 ${kiugiSeason()}" aria-label="키우기 ${kiugiSeason()}">${ico('Cat')}<span class="railLabel">키우기</span><em class="seasonTag">${kiugiSeason()}</em></button>
    <button id="album" class="railItem" title="추억앨범" aria-label="추억앨범">${ico('Images')}<span class="railLabel">추억앨범</span>${label('PRO')}</button>
    <button id="majorNotices" class="railItem" title="주요공지">${ico('Board')}<span class="railLabel">주요공지</span><b class="railBadge" aria-hidden="true" hidden></b></button>
    <button id="rmProfile" class="railItem railMe" title="내 계정"><span class="railName"></span>${ico('ChevronRight')}</button>
    <div class="pcFoot"><span id="railChatSlot" aria-hidden="true"></span><button id="botGear" class="railItem" title="설정" aria-label="설정">${ico('Gear')}<span class="railLabel">설정</span></button><button id="pcShortcut" hidden aria-haspopup="dialog"></button></div></div>
</aside><main></main>`;
startPerformance(ctx);
// 왼쪽 아래(2026-12-19 지원 님 "윗줄말고 아랫줄에 만들어 사용자 이름 나오는곳" · "설정을 제일 좌측 하단에 두고 그 위에 사용자 이름넣고 사용자 사진은 그냥 없애."):
//  위에서부터 [주요공지(안 읽은 수)] → 이름(사진 없이, 잘리지 않게) → [설정]. [주요공지] → 게시판 화면(screens/notices.js), 돌아가면 열기 전 메뉴로.
ctx.onBoard=()=>page==='notices';
ctx.leaveNotices=()=>navigate(ctx.noticesFrom||'studio');
ctx.notices=majorNotices(ctx);

// 첫 상태를 받기 전: 기다림 표시를 먼저 보이고, 메뉴는 누를 수 없게 흐리게 둔다.
// 켜 둔 채 1월이 되어도 이름표가 바뀌게 해요
setInterval(()=>{const el=$('#kiugi .seasonTag'),name=kiugiSeason();if(el&&el.textContent!==name){el.textContent=name;el.parentElement.classList.toggle('s3',name==='시즌3');el.parentElement.title='키우기 '+name;el.parentElement.setAttribute('aria-label','키우기 '+name);}},60000);
const opened=Date.now(),railButtons=()=>[...document.querySelectorAll('#nav14 button,#find,#botGear,#majorNotices,#kiugi,#album')];
// 메뉴 글자색은 화면마다 따로 정해져 있어 disabled 만으로는 흐려 보이지 않는다. 첫 상태까지만 투명도를 준다.
for(const b of railButtons()){b.disabled=true;b.style.opacity='.45';}
function waiting(late){
  const main=$('#app>main');
  if(!main||ctx.state)return;
  const text=late?`프로그램이 아직 답하지 않아요. 저절로 다시 연결하고 있어요. 계속 안 되면 ${has.mobile?'오른쪽 위 ‘도움’을':'왼쪽 위 ‘문제가 있나요?’를'} 눌러 주세요.`:`${named('를')} 여는 중이에요. 잠깐만 기다려 주세요.`;
  if(main.dataset.waiting===text)return;
  main.dataset.waiting=text;
  // 새 모양 없이 이미 있는 부품(고양이 얼굴 인사 줄·soft 버튼)을 본문 가운데에 둔다.
  main.style.cssText='display:grid;place-content:center;justify-items:center;gap:14px;height:100%';
  main.innerHTML=`<div class="muBye row" role="status" style="white-space:normal;max-width:min(520px,90%);line-height:1.55">${face}<span></span></div>`;
  $('[role=status] span',main).textContent=text;
  nod($('.muFace',main));
}
waiting(false);
setTimeout(()=>waiting(true),READ_TIMEOUT);

// 계정 연결 전에는 왼쪽 메뉴가 숨겨진다.
$('#app').insertAdjacentHTML('afterend', '<button class="muAsk" id="muLoginHelp" aria-haspopup="dialog">'+helpLabel+'</button>');
$('#muLoginHelp').onclick=$('#muHelp').onclick=()=>openHelp(ctx,route?.split('/')[0]);
installChatbot(ctx,()=>openHelp(ctx,ctx.helpScreen,true));

const screenVisibility=watchScreen(document);
// from: 어디에서 왔는지(놀이 목록에서 연 키우기에만 뒤로 가기를 둬요). 같은 화면 안에서 옮길 때는 그대로 이어요.
const warm=warmer(); // 한가할 때 다른 메뉴의 화면 조각만 미리 받는다
let wanted=0; // 마지막에 누른 메뉴
let refused=0; // 떠나기를 거절한 횟수(보내는 중인 채팅이 실패해 남은 때 등)
async function navigate(name,target='',from='') {
  if (!ctx.state) return;
  if(name==='import'&&!has.botImport){name='settings';target='4';} // 기록 옮기기는 설정의 데이터와 백업 칸에 있어요
  // 저장·시작 중에는 이동하지 않지만, 눌렸다는 것은 알려 준다.
  if (ctx.starting) return notify('방송을 시작하는 중이에요. 잠깐 뒤 다시 눌러 주세요.');
  // 마이크를 저절로 고를 때처럼 금방 끝나는 저장은 기다렸다가 간다. 바로 버리면 메뉴를 눌러도 그대로 있는 것처럼 보인다.
  const turn=++wanted,refusedBefore=refused;
  // 저장이나 떠나기를 기다리는 동안에도 누른 메뉴에 바로 표시한다. 못 떠나면 보던 메뉴로 되돌린다.
  const back=()=>{if(turn===wanted){pressed=null;highlight(page);}};
  if(menuIds.has(name)&&(ctx.saving||ctx.leaving||mounted?.leave)){pressed=name;highlight(name);}
  for(const end=Date.now()+1500;ctx.saving||ctx.leaving;){
    if(Date.now()>=end){back();return notify('저장하는 중이에요. 잠깐 뒤 다시 눌러 주세요.');}
    await new Promise(done=>setTimeout(done,50));
    if(turn!==wanted)return; // 그 사이 다른 메뉴를 눌렀다
  }
  // 기다리는 사이 앞의 이동이 거절됐으면(예: 보내던 채팅이 실패해 글을 지켜야 함) 이 누름도 따라 버려요.
  if(refused!==refusedBefore)return back();
  if(ctx.starting){back();return notify('방송을 시작하는 중이에요. 잠깐 뒤 다시 눌러 주세요.');}
  if(typeof target==='string'&&/^ease-\d+$/.test(target))return openEase(ctx,Number(target.slice(5)));
  if(name==='find')return find(ctx,target);
  // 예전 자리(놀이 → 키우기 · 기록 → 추억앨범)로 저장되거나 이어진 곳은 새 메뉴로 보낸다.
  if(name==='play'&&target==='kiugi'){name='kiugi';target='';}
  if(name==='records'&&target==='album'){name='album';target='';}
  if(name==='notices'&&page!=='notices')ctx.noticesFrom=page;
  if(name==='records'&&ctx.state.broadcast.state!=='idle'){back();return notify('방송을 마친 뒤 기록을 열어 주세요.');}
  if(name==='records'&&target==='vault'){back();return showRecord(ctx,target);}
  if(name==='studio'&&target&&mounted?.openTarget&&ctx.state.broadcast.state==='streaming'){
    back();mounted.openTarget(target);return;
  }
  const current=mounted;
  if (current?.leave) {
    ctx.leaving=true;
    try {
      if (await current.leave()===false) {refused++;back();return;}
      if (current!==mounted) return back();
    } catch(error) {back();throw error;} finally {ctx.leaving=false;}
  }
  if (name !== 'studio' && !Object.hasOwn(screens,name)) return back();
  pressed=null;
  ctx.from=from||(page===name?ctx.from:'');
  page = name;
  ctx.target=target;
  if(target)route=null;
  paint();
}

// 왼쪽 메뉴에서 지금 메뉴를 표시한다(누른 메뉴로 옮겨 가는 움직임까지)
const menuIds=new Set(menus.map(([id])=>id));
let pressed=null; // 떠나기를 기다리는 동안 미리 표시한 메뉴
function highlight(shown) {
  const before=$('#nav14 .current');
  for (const id of menuIds) {
    const button = $('#'+id);
    button.classList.toggle('current', id===shown);
    if (id===shown) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  }
  const now=$('#nav14 .current');
  if(before&&now&&before!==now){movedDown=!!(before.compareDocumentPosition(now)&4);glide(before,now);}
}
function paint() {
  const {state, bot} = ctx;
  const b = state.broadcast;
  notice.live(b.state==='streaming');
  if(b.state!==hotfixBroadcast){hotfixBroadcast=b.state;void hotfixUi.check();}
  syncCueAudio(b.liveId,bot.accountId);
  // 시작이 실패하면 팬 선택과 작성 중인 값까지 그대로 남긴다.
  const busy = ctx.starting ? !['idle','starting'].includes(b.state) : b.state !== 'idle' || state.startInProgress;
  void startForBroadcast(ctx);
  void checkBoard(ctx);
  void syncShortcuts(ctx);
  // 주요공지는 먼치킨.com에서 받아서 스푼 연결 없이도 열린다.
  // 봇: 방송 중 상태 답이 늦거나 한 번 끊겨도 보던 화면을 둔다(ctx.held). 화면을 바꾸면 열린 창과 적던 글이 사라진다(2026-12-23)
  const here = ctx.connected || ctx.held===true;
  const showMenu = page==='notices' || here && (page==='bot' || page==='settings' || (['play','bank','menu','kiugi','album','people','import'].includes(page) && b.state==='streaming'));
  const name = busy && !showMenu ? 'live' : page==='notices' ? 'notices' : !here ? 'account' : page === 'studio' ? 'ready' : page;
  ctx.helpScreen=name;
  const key = [name, state.bridge.account?.id, ['live','play','bank','menu','kiugi','people'].includes(name) ? b.liveId : null, name==='live' ? '' : here].join('/');
  $('#rmProfile span').textContent = state.bridge.account?.nickname || '내 계정';
  const profileTick=$('#railFoot .muTick');
  if(!ctx.connected)profileTick?.remove();
  if(ctx.connected&&route?.startsWith('account/')&&name==='ready'&&!profileTick){
    $('#rmProfile span').insertAdjacentHTML('afterend','<i class="muTick" aria-label="연결됨">✓</i>');
    check($('#railFoot .muTick'));
  }
  const studio=$('#studio'),returning=b.state==='streaming'&&name!=='live';
  const label=returning?'방송으로':look.home;
  if(studio.title!==label){
    studio.title=label;
    $('span',studio).textContent=label;
    studio.classList.toggle('returnLive',returning);
  }
  highlight(pressed??page);
  const gear=$('#botGear');
  if(page==='settings'||page==='import')gear.setAttribute('aria-current','page');
  else gear.removeAttribute('aria-current');
  const news=$('#majorNotices');
  if(page==='notices')news.setAttribute('aria-current','page');
  else news.removeAttribute('aria-current');
  if (route !== key) {
    route = key;
    if (name==='import') importAccount=bot.accountId;
    else if (name==='settings'||!here||importAccount!==bot.accountId) importAccount=null;
    for (const dlg of document.querySelectorAll('dialog[open]:not(.muHelp):not(.mgGuide)')) dlg.close(); // .mgGuide: 봇의 처음 안내는 연결되는 순간에도 이어져요(무무에는 없는 창)
    const readyPhone=shownName==='ready'&&name==='live'?$('#preview .phone')?.getBoundingClientRect():null;
    mounted?.dispose?.();closeDoors?.();closeDoors=null;
    // 방송 창과 청취자 화면은 #audience를, 놀이와 청취자 화면은 탭·목록 클래스를 공유한다.
    $('#liveStyle').disabled = name === 'people';
    $('#playStyle').disabled = name !== 'play';
    $('#peopleStyle').disabled = name !== 'people';
    ctx.root = document.createElement('main');
    $('#app>main').replaceWith(ctx.root);
    const root = ctx.root;
    mounted = screens[name]({...ctx, current:()=>ctx, active:()=>route===key && ctx.root===root});
    ctx.target='';
    preferences(ctx);
    if(name==='play')closeDoors=playDoors(root);
    entered={root,from:shownName,readyPhone};shownName=name;
  }
  mounted?.update?.(state,bot);
  if(entered){const {root,from,readyPhone}=entered;entered=null;if(readyPhone)onAirMoment(readyPhone,root);else if(from)screenIn(root,movedDown);}
  if(has.recording)syncRelive(ctx);
  if(has.guard)syncGuard(ctx,pendingReactions);
  if(has.mixer)syncCare(ctx);
  if(has.bossCast)void ctx.bossNotice.sync(state,bot.liveId,ctx.stateAt);
  syncAsks(ctx);
  showDeferred(ctx);
  try{syncHistory(ctx);}catch{ /* 이력 공간이 없어도 송출 상태는 계속 갱신한다. */ }
  ctx.notices?.place();
  screenVisibility.schedule();
  if(name==='ready')void firstSetup(ctx,mounted);
  openStartup();
  void newsBox?.poll();
  if(b.state!==barBroadcast){barBroadcast=b.state;void updateBarUi.check();}
  if(!ctx.starting&&!state.startInProgress&&b.state==='idle')ctx.signalPending=null;
  if(ctx.farewell&&b.state!=='stopping'&&b.state!=='idle')ctx.farewell=null;
  if(ctx.farewell&&b.state==='idle'){
    const owner=ctx.farewell;
    ctx.farewell=null;
    if(name==='ready'&&owner===bot.accountId&&!state.recordingError&&!state.alerts?.active?.length&&!$('#muProblem')?.textContent){
      const end=document.createElement('span');
      end.className='muBye row';
      end.setAttribute('role','status');
      end.innerHTML=face+'오늘도 수고했어요';
      $('#prepare h1').after(end);
      nod($('.muFace',end));
      setTimeout(()=>end.remove(),4200);
    }
  }
}

async function refresh() {
  // 상태를 물은 때(stateAt): 그 뒤에 생긴 일은 이 상태에 아직 없을 수 있다.
  const stamp = ++sequence, stateAt = Date.now();
  try {
    const [state, bot] = await Promise.all([readState(ctx.state), request('/api/live-bot',{signal:AbortSignal.timeout(READ_TIMEOUT)})]);
    if (stamp !== sequence) return;
    if (state.program !== 'studio' || state.features?.embedded || state.appId !== 'spoon-personal-studio') throw Error(`${look.name} 화면과 프로그램 연결을 확인하고 있어요.`);
    setServerNow(Date.now()+(Number(bot.clockShift)||0));   // PC 시계가 틀려도 엔진과 같은 때에 냥이 사라진다
    if(ctx.state?.bridge.account?.id!==state.bridge.account?.id)clearUsage();
    if(!ctx.state)for(const b of railButtons()){b.disabled=false;b.style.opacity='';}
    Object.assign(ctx, {state,bot,stateAt,connected:connected(state,bot),statusFailed:false,held:false});
    ctx.last.check();
    warm({live:state.broadcast.state!=='idle',busy:!!(ctx.starting||ctx.saving||ctx.leaving||state.startInProgress),answered:Date.now()-stateAt});
  } catch (error) {
    if (stamp !== sequence) return;
    updateAnnouncements(false);
    if (!ctx.state) waiting(Date.now()-opened>=READ_TIMEOUT);
    if (ctx.state?.broadcast.liveId) {
      Object.assign(ctx,{held:look.id==='munchkin'&&(ctx.connected||ctx.held===true),connected:false,statusFailed:true});
      paint();
    }
    throw error;
  }
  paint();
  updateAnnouncements();
}
async function poll() {
  if (polling) return;
  polling = true;
  void samplePerformance();
  try { await refresh(); updateMessages(true); }
  // 첫 연결 전에는 본문의 기다림 글이 같은 말을 하므로 알림을 겹쳐 띄우지 않는다.
  catch (error) { updateMessages(false); if (ctx.state) (error instanceof TypeError ? notify('프로그램과 연결이 잠깐 끊겼어요. 저절로 다시 연결하고 있어요.',{mute:{kind:'connection',title:'프로그램과 연결이 잠깐 끊겼어요'}}) : notify(error.message)); }
  finally { polling = false; }
}
for (const [name] of menus) $('#'+name).onclick = ()=>navigate(name);
$('#find').onclick = ()=>navigate('find');
// 가져오기를 열었던 계정은 데이터와 백업으로 돌아간다. 그 화면에서는 일반 설정을 연다.
$('#botGear').onclick = ()=>navigate(importAccount && page!=='import' && ctx.state?.broadcast.state==='idle' ? 'import' : 'settings');
$('#rmProfile').onclick = ()=>ctx.connected ? profile(ctx) : login();
document.addEventListener('keydown',event=>{
  if (event.ctrlKey && event.key.toLowerCase()==='k' && !event.isComposing && !$('dialog[open],.svp-mark') && ctx.connected) {
    event.preventDefault();
    navigate('find');
  }
});
// 방송 알림 캐릭터(2026-12-19 ../broadcast-notice.js): 방송 중 어느 메뉴에 있어도 오른쪽 아래 고양이가 후원을 알린다(이 본 창에만 — 시청 화면 투명 팝업·자동 박제와 따로).
//  화면을 바꾸면 방송 화면의 채팅 받기가 정리되므로 여기서 따로 /api/chat 의 소식(activities)만 1.5초마다 읽는다. 켤 때 이미 있던 후원은 띄우지 않는다.
function startNotice(){
  const gate=createGiftGate();let player=null,onAir=false,epoch='',activityAfter=0,after=0,busy=false;
  const theme=()=>document.documentElement.dataset.appearance==='dark'?'dark':'light';
  void mountBroadcastNotice({theme:theme()}).then(p=>{player=p;p?.setLive(onAir);});
  async function read(){
    if(!onAir||busy)return;
    busy=true;
    try{
      const next=await request('/api/chat?'+new URLSearchParams({epoch,after:String(after),activityAfter:String(activityAfter)}),{cache:'no-store',signal:AbortSignal.timeout(READ_TIMEOUT)});
      if(next?.epoch!==epoch){epoch=String(next?.epoch??'');activityAfter=0;}
      if(Number.isSafeInteger(next?.lastSeq))after=next.lastSeq;
      const rows=[];
      for(const a of Array.isArray(next?.activities)?next.activities:[]){
        if(!Number.isSafeInteger(a?.seq)||a.seq<=activityAfter)continue;
        activityAfter=a.seq;
        const row=mumuGiftRow(a,epoch);if(row)rows.push(row);
      }
      if(next?.state!=='connected')return;
      for(const g of gate.take(rows))if(!deferNotice(ctx,'gift'))player?.gift({motion:'mumu/gift',who:g.who,name:g.name,count:g.count});
    }catch{}finally{busy=false;}
  }
  setInterval(()=>void read(),1500);
  // 보상 못 보냄(2026-12-19 모션 1.1): 방송 중에만 5초마다 봇 연결(GET /api/link 의 outbox.failed — 봇 연결 창의 "지급 못 한 보상")을 읽어
  //  새로 생긴 줄이 있을 때만 그 사람 수로 한 번 띄운다. 켤 때 이미 있던 실패는 띄우지 않는다. 다시 보내기·지우기로 줄어드는 것은 띄우지 않는다.
  const failedGate=createOnceGate();let linkBusy=false;
  async function readFailed(){
    if(!onAir||!player||linkBusy)return;
    linkBusy=true;
    try{
      const r=await fetch('/api/link',{cache:'no-store',signal:AbortSignal.timeout(READ_TIMEOUT)});
      if(!r.ok)return;
      const n=peopleOf(failedGate.take(failedRewardRows(await r.json())));
      if(n>0)player.event({kind:'reward-failed',count:n,...(has.air?{}:{text:'놀이 화면을 확인해 주세요.'})}); // 봇에는 봇 연결 창이 없고, 못 준 보상은 놀이 화면에 보여요
    }catch{}finally{linkBusy=false;}
  }
  setInterval(()=>void readFailed(),5000);
  // 추억앨범 편지(2026-12-19 ./ui/album-live.js): 방송 중에만 서버에 '방송 중'을 알려 편지를 받게 하고, 새 편지 수만 고양이(mumu/letter)로 띄운다.
  const letters=createAlbumLive({notify:count=>deferNotice(ctx,'letter',count)||(has.air?player?.letter({motion:'mumu/letter',count}):notify('추억앨범에 새 편지가 '+count+'통 왔어요.'))});
  return{
    live(on){const was=onAir;onAir=Boolean(on);if(onAir&&!was)failedGate.rebase();player?.setLive(onAir);player?.setTheme(theme());letters.live(onAir);}
  };
}
const notice=startNotice();
window.junLiveBusy = ()=>Boolean(ctx.state?.startInProgress || ctx.state?.broadcast.liveId || ctx.bot.remote);
// 저장하지 못한 후원 수. 본체가 끄거나 다시 켜기 전에 묻는다(main.cjs keepUnsavedGifts, 2026-12-22)
window.junUnsavedGifts = ()=>(ctx.bot.storage?.held||0)+(ctx.bot.storage?.away||0);
startBossPip(ctx,()=>page==='kiugi');
startGamePip(ctx);
playLiveSounds(api,()=>ctx.bot,notify,()=>ctx.state?.effectMixer);
void poll();
setInterval(poll,1000);
