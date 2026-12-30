import {pollJson} from './poll-json.js';
import {setServerNow} from './season-kind.js';
import {seatNotice} from './bot-seat-ui.js';
import {giftReviewList} from './gift-review-ui.js';
import {shortcuts,actionFor} from './search-actions.js';
import {plusPages,paintPlan,markMenu,preview,locked} from './plan-ui.js';
import {installCommandHelp} from './command-help.js';
import {pageHidden} from './board-kit.js';
// PC 모드(2026-11-20): 본체에서 지금 모드를 받아 <html data-pc-mode> 를 붙인다(흐림·반짝 끄기 pc-mode.css · 상황판 간격 · 보스전 자동 재생).
import {startPcMode} from './pc-mode.js';
void startPcMode();
import {lidHtml,recordTagOf} from './listener-id.js';
import {mapJoinText} from './map-join-text.js';
import {bindPrivateFields} from './private-fields.js';
import {renderShield} from './shield-ui.js';
import {directPanelHtml,wireDirectPanel,directHeadHtml} from './bank-direct-ui.js';
// 통장 멤버 등급 표(2026-11-22 — DJ 가 등급 이름·이모지를 바꾸고 등급을 더하고 지운다): 설정 tierDefinitions
import {tierRows,tierTableHtml,collectTiers,newTier,sortTiers,legacyTierKeys,removeLabel,focusAfterRemove} from './bank-tiers.js';
import {bindMenuReorder} from './menu-reorder.js';
import {operationsUI} from './operations-ui.js';
import {helpUI,helpAutoReady} from './help-ui.js';
import {attachDashboard} from './manager-dashboard.js';
import {mountHomeSide} from './home-side.js';
import {mountStudioTogether} from './studio-together-ui.js';
// 방송 중 알림 한 줄(UIUX 고침 4 — 2026-12-12): 먼치킨 LIVE 가 방송 중이면 홈 맨 위에 "LIVE 로 방송하고 있어요 [LIVE 로 가기]"
import {mountLiveNote} from './live-note.js';
// 설정 한 창(UIUX 고침 3 — 2026-12-12): 설정 화면 왼쪽 목록(내 방송·연결·이 PC) + 이 PC 화면(device — 예전 ⋯ 의 화면·소리·단축키·백업)
import {installSettingsNav,renderDevice} from './settings-one.js';
// 콘텐츠 카드판(UIUX 고침 5 — 2026-12-12 지원 님이 카드판을 고름): ★ 내가 쓰는 것 + 게임 카드 + 관리 화면(play)
import {renderContentBoard} from './content-board.js';
import {renderRoulette} from './roulette-editor.js';
// 이준 산책 설정 화면은 통합판에서만 쓴다(봇 프로그램은 산책 메뉴를 숨기고 설치본에 그 파일이 없다, 2026-11-05) → 그 화면을 열 때만 불러온다.
const lazyWalk=()=>import('./walk-editor.js'),renderWalk=async(...args)=>(await lazyWalk()).renderWalk(...args);
import {renderActivity} from './activity-editor.js';
import {renderCoreEditor,OPEN_TAG_NOTE} from './core-editor.js';
import {installMigration} from './migration-ui.js';
import {renderAccessAdmin} from './access-admin-ui.js';
import {renderContents} from './contents-ui.js';
import {renderSpoonLink,SPOON_WAITING,roomState} from './spoon-link-ui.js';
import {renderRecordLinks} from './record-link-ui.js';
import {renderAlbum,installAccountMenu,openAccountDialog} from './album-ui.js';
// 유용한 도구(toolbox, 2026-11-28): 먼치킨 송출·SoundDeck 받기 — 엔진 기능이 아닌 창 화면(추억앨범처럼), 봇 프로그램에만(BOT_ONLY_PAGES)
import {renderToolbox} from './toolbox-ui.js';
// 단축키 한 곳(2026-12-12 대격변 묶음 1 — keymap.js · 단축키 화면 keys-ui.js)
import {onKeyAction,onKeysChange,paintKeyHints} from './keymap.js';
import {viewSwap} from './mk-feel.js';
import {FEATURE_PAGES,FEATURE_PAGE_MAP,openListenerCard} from './feature-pages.js';
import {openGiveMenu,giveSearchRows,loadPeople,loadOptions} from './give-menu.js';
import {undoLatest} from './undo-band.js';
import {setFocusScope} from './focused-chat.js';
import {installBotShell,mountChatPage,setupSteps,setupHtml,setupProgress,setupCount,SETUP_AGAIN_KEY,linksSummary,recordsHtml,runStep,spoonStatus,autoFreshOk,AUTO_FRESH_TOAST} from './bot-shell.js';
import {openManagerWindow,MANAGER_WINDOWS} from './manager-windows.js';
// 송출 한 창(2026-12-05 사용자 "최종적으론 송출 프로그램 하나만 켜도 다 가능하게" — 설계 5.5): 송출 창 안에 끼워 넣은 먼치킨 화면(?embed=1)의 틀 — embed-mode.js
import {isEmbed,installEmbedMode,EMBED_TEXT} from './embed-mode.js';
import {MENU_GROUPS,menuGroups,PAGE_FAMILIES,FAMILY_MENUS,familyOf,familyMember,familyTarget,BOT_QUIET_PAGES,runState,engineState,engineDownError,runningFeatures,PAUSE_ASK_TEXT,PAUSED_TOAST,RESUMED_TOAST,SAVE_TEXT,createToast,shortDate,searchPages,simpleTabs,boardRow,pauseView} from './shell-search.js';
// 간단 모드(2026-11-07, 봇 프로그램): 메뉴에 자주 쓰는 화면만 · 명령어 모음(manual): 청취자용·DJ·매니저용 명령어 한 쪽(복사·인쇄)
import {installSimpleMode,simpleOn} from './simple-mode.js';
import {renderManual} from './command-manual.js';
// 켤 때 뜨는 큰 창은 한 번에 하나 · 방송 중이면 업데이트 소식·포스터는 방송이 끝난 뒤로(2026-11-17 UI 검토 B5)
import {startupGate as windowGate,holdForLive,readLastLive,noteLive,roomLive} from './startup-gate.js';
// 송출 한 창(2026-12-05 사용자 "최종적으론 송출 프로그램 하나만 켜도 다 가능하게" — 설계 5.13): 큰 창을 누가 띄울지(먼치킨 창 · 송출 안 먼치킨 화면) — big-window-owner.js
import {ownedGate,prefsFirst,startupRun} from './big-window-owner.js';
// 대격변 묶음 4(처음 쓰는 사람·운영): 3분 첫 설정 홈 칸(first-setup.js) · 한 번만 말풍선(first-tip.js) — 창은 누를 때 불러온다(고장 찾기 fix-finder.js · 설정 이사·내보내기 settings-move-ui.js)
import {installFirstSetup} from './first-setup.js';
// 휴대폰(먼치킨 모바일)에서 못 여는 ⋯ 도구(백업·설정 이사·단축키·PC 모드)는 메뉴 찾기 결과에서도 뺀다(2026-12-12)
import {webHiddenEntry} from './web-hidden.js';
import {installFirstTips,resetTips,TIP_TEXT} from './first-tip.js';
// 휴대폰 방송 봇 화면은 통합판에서만 쓴다(봇 프로그램 설치본에는 그 파일이 없다) → 그 화면을 열 때만 불러온다. 사연함은 2026-10-08 뺐다.
const lazyPhoneBot=()=>import('./phone-bot-ui.js');
// 송출 한 창(설계 5.13): 켤 때 큰 창 차례마다(이 창의 문지기를 감싼다) — 화면 설정 맞추기(이미 봤음 표시 · 최대 3초) → 문지기 차례 → 엔진에 "이 화면이 띄울 곳인가"(GET /api/startup-owner).
//  송출 화면이 이어져 있으면 먼치킨 창은 차례를 돌려놓고(본 표시를 적지 않음 — 다음에 켤 때 다시) 송출 안 먼치킨 화면이 띄운다. 문지기의 다른 일(take·hold·release·settled)은 그대로.
//  고치기 1(2026-12-06 — 조정자 판정 R25): 맞추기 = 봤음 표시 받기(엔진 값이 이긴다 — ui-preferences.js) → 올리기.
const flushPrefs=()=>import('./ui-preferences.js').then(m=>m.flushPreferences());
//  송출 한 창 9 고치기 2(2026-12-06 — 조정자 판정 R29): 켤 때 차례는 한 실행에 한 번 — 이 화면의 켤 때 표시(startupRun): 같은 실행에 다른 화면이 이미 돌렸으면(송출 안 화면만) 건너뛰고, 띄우면 엔진에 적는다.
//   "꼭 매니저로" 큰 창(bot-shell.js)도 이 문지기의 claim 으로(판정 R30 — installBotShell bigGate).
// 먼치킨 모바일(html[data-web])은 PC "본 창"이 아니라 주인 물음(startup-owner)에 web-shim.js 가 늘 "송출 안 화면이 이미 돌렸음"으로 답한다(업데이트 소식·포스터 같은 PC 창은 안 띄움).
//  휴대폰에도 띄우기로 한 두 창(처음 켤 때 고르기 'choice' · 서버 안내 창 'server')은 주인 물음 없이 차례만 지킨다(12/12 합친 판 확인 — 이벤트 안내 창이 휴대폰에 안 떴고, 고르기 창은 15초 늦게 차례 밖에서 떴다).
const PHONE_BIG=new Set(['choice','server']);
const startupGate=ownedGate(windowGate,{flush:flushPrefs,startup:startupRun,pass:kind=>PHONE_BIG.has(kind)&&Boolean(document.documentElement?.hasAttribute?.('data-web'))});
// 켤 때 큰 창마다 띄울지 정하기 전에 한 번(모두 같은 한 번 · 최대 3초): 송출 안 먼치킨 화면은 켤 때마다 빈 localStorage 라 엔진의 봤음 표시를 먼저 받아야 다시 안 띄운다.
let seenOnce=null;const seenFirst=()=>seenOnce||(seenOnce=prefsFirst(flushPrefs));
// 켤 때 큰 창·운영자 메시지 창·돌봄 창을 돌리는 화면: 본 창(?page= 없음)과 송출 안 먼치킨 화면(늘 page= 가 있다 — 띄울지는 차례마다 위 물음이 정한다)
const bigHost=()=>{if(isEmbed())return true;return !/[?&]page=/.test(globalThis.location?.search||'');};
// 휴대폰 리모컨(2026-11-14, phone-remote-ui.js): 봇 프로그램 개인용·배포용에만(BOT_ONLY_PAGES) — 그 화면을 열 때만 불러온다.
const lazyPhoneRemote=()=>import('./phone-remote-ui.js');
// 바로 버튼 판(2026-12-12 대격변 묶음 3, quick-deck.js): 큰 단추 8칸·F1~F8 · 오프닝·클로징 루틴 · 시작 전 점검 — 봇 프로그램 개인용·배포용에만(BOT_ONLY_PAGES)
const lazyQuickDeck=()=>import('./quick-deck.js');
// 판을 알기 전에는 지정 채팅 ☆를 막아 둔다(봇 프로그램은 예전 통합판의 목록을 쓰지 않는다). build-info 를 받으면 applyProgram 이 정한다.
setFocusScope('wait');
const $=s=>document.querySelector(s),escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),num=v=>Number(v||0).toLocaleString('ko-KR');
// 알림: toast('글') 또는 toast('글',{label:'되돌리기',run}) — 단추가 있으면 6초 동안 보인다.
const toast=createToast(()=>$('#toast'));
// 추천 설정을 맞춘 뒤(처음 고르기·⋯ 메뉴 다시 적용): 설정을 읽어 둔 조각에 알리고, 고치던 것이 없으면 지금 화면을 다시 그린다
const afterRecommended=()=>{window.dispatchEvent(new Event('jun-settings-saved'));if(!dirty&&status)void navigate(page);};
const baseTools=operationsUI({api,fileApi:{send:sendFile,save:saveFile,open:openFile},escape,num,toast});
// 처음 오셨나요? 도움말(help-ui.js): 위쪽 도구 창과 같은 자리(⋯ 메뉴·메뉴 찾기)에서 'help' 로 연다. 처음 켠 몇 번은 저절로 한 번 열린다(boot).
// 봇 프로그램이면 "방송 전에 해 둘 것"의 끝낸 단계에 ✓(bot-shell setupProgress — 봇 화면 틀이 받아 둔 상태로, 모르면 표시 없이). 통합판은 표시 없이.
const help=helpUI({escape,navigate:key=>navigate(key),openTool:kind=>tools.show(kind),progress:()=>BOT_PROGRAM?setupProgress():null});
// 내 계정(2026-11-05, album-ui.js): ⋯ 메뉴·메뉴 찾기의 'account' 도구 = 먼치킨 계정 창(봇 프로그램만 — 찾기는 toolAllowed 로 고른다)
// 운영자 메시지(2026-11-28, op-messages-ui.js): 메뉴 찾기·도우미의 'opmsgs' 도구 = 윗줄 봉투 단추의 알림칸(최근 7일 운영자 메시지 — 봇 프로그램만, 심사용 빼고)
// 먼치킨 도우미(2026-11-14, help-bot.js — 왼쪽 아래 [도우미] 단추가 불러온다): 메뉴 찾기의 'helpbot' 도 같은 창을 연다(아직 안 불러왔으면 불러온 뒤)
const tools={...baseTools,show:(kind,tag)=>kind==='keys'?import('./keys-ui.js').then(m=>m.openKeysDialog({toast})).catch(()=>{}):kind==='feel'?import('./feel-ui.js').then(m=>m.openFeelDialog({toast})).catch(()=>{}):kind==='setup'?window.junGuide?window.junGuide.open():import('./first-setup.js').then(m=>m.openFirstSetup({api,toast})).catch(()=>{}):kind==='fix'?import('./fix-finder.js').then(m=>m.openFixFinder({api,toast,navigate:key=>navigate(key),openTool:k=>tools.show(k),start:tag||null})).catch(()=>{}):kind==='move'?import('./settings-move-ui.js').then(m=>m.openSettingsMove({api,fileApi:{send:sendFile,save:saveFile,open:openFile},toast})).catch(()=>{}):kind==='sets'?import('./starter-sets-ui.js').then(m=>m.openStarterSets({api,toast})).catch(()=>{}):kind==='recommend'?import('./first-choice-ui.js').then(m=>m.confirmRecommended({api,toast,onApplied:afterRecommended})).catch(()=>{}):kind==='labs'?import('./labs-ui.js').then(m=>m.openLabs({toast})).catch(()=>{}):kind==='tips'?(resetTips(),toast(TIP_TEXT.reset)):kind==='help'?help.show():kind==='account'?openAccountDialog({toast}):kind==='opmsgs'?import('./op-messages-ui.js').then(m=>m.openOpMessages()).catch(()=>{}):kind==='helpbot'?(window.junHelpBot?window.junHelpBot.open():import('./help-bot.js').then(m=>m.open()).catch(()=>{})):baseTools.show(kind,tag)};
// 추억앨범(album, 2026-11-05): 엔진 기능이 아닌 창 화면(album-ui.js) — 봇 프로그램에만 남는다(hiddenPages)
// 인생게임(life, 2026-11-28): 봇 기능 화면(feature-pages.js·life-ui.js — 이름도 그쪽에서, 다른 기능 화면처럼 names 에는 안 넣음) · 봇 프로그램에만(BOT_ONLY_PAGES — 서버 서명은 봇 프로그램만)
const names={home:'홈',quickdeck:'바로 버튼 판',manual:'명령어 모음',album:'추억앨범',toolbox:'유용한 도구',events:'게임·이벤트',greet:'감사·지정 인사',contents:'방송 종류별 설정',shield:'실드 관리',bank:'통장 · 메뉴판',entry:'입장 설정',thanks:'감사인사',spoonlink:'스푼 API 봇',phonebot:'휴대폰 방송 봇',phoneremote:'휴대폰 리모컨',hotkeys:'내 명령어 만들기',greetings:'지정 인사',activity:'애청지수',openlinks:'기록 잇기',funding:'펀딩 관리',roulette:'룰렛',walk:'산책',fortune:'운세',misc:'기타 기능',sound:'효과음·TTS',sync:'팬페이지 동기화',access:'사용 승인',device:'화면·소리·백업',play:'모든 콘텐츠'};
// 봇 기능 화면(feature-pages.js)도 메뉴에 넣는다.
for(const p of FEATURE_PAGES)if(!Object.hasOwn(names,p.key))names[p.key]=p.name;
// 2026-12-05 사용자 "창을 계속 띄웠다 내렸다 해야되잖아" / 송출 한 창(설계 5.5): 송출 창 안에 끼워 넣은 먼치킨 화면(manager.html?page=…&embed=1)일 때만 틀을 붙인다.
//  머리 줄(묶음 이름·찾기·먼치킨 창에서 열기·시청 화면으로) · 그 묶음의 화면 이름 줄 · window.junEmbed(송출 본체가 부른다). 끼워 넣기가 아니면 이 줄은 지나가기만 한다.
//  최초 박제판 일꾼·도움말 저절로 열기는 끼워 넣기 주소에 늘 있는 page= 로 지금처럼 쉰다(화면 이름이 없으면 embed-mode.js 가 page=home 을 적어 둔다 — 그래서 처음 화면을 읽기 전에).
//  켤 때 큰 창·운영자 메시지 창·돌봄 창은 끼워 넣기에서도 돌고(bigHost — 설계 5.13), 띄울지는 차례마다 엔진이 정한다(송출 화면이 이어져 있을 때만).
if(isEmbed())installEmbedMode({page:()=>page,turn:()=>navigationId,leave:()=>embedLeave(),label:key=>names[key],has:key=>embedListed(key)});
// 화면 이름 줄에 낼 화면 = 왼쪽 메뉴·전체 메뉴·찾기와 같은 기준(unlistedPage — names 에 있고, 봇이 내놓지 않는 화면이 아니고, 메뉴 단추가 있음 — 배포용은 사용 승인 단추만 지운다).
//  위 줄이 let navReady·quietPage 보다 먼저 불리므로 문서만 본다: 메뉴 단추를 아직 안 그렸으면 names 로만(navReady 전과 같다).
function embedListed(key){if(!Object.hasOwn(names,key)||(window.junApp?.program==='bot'&&BOT_QUIET_PAGES.includes(key)))return false;const nav=document.getElementById('navigation');return !nav?.querySelector('[data-page]')||Boolean(nav.querySelector(`[data-page="${key}"]`));}
// [✕ 시청 화면으로]의 저장 묻기(navigate 와 같은 leaveGuard): 바꾼 것이 없으면 그대로 · 취소면 false · "버리고"면 그 화면을 다시 그려 바꾼 것을 버린다 · 저장이면 저장된 뒤.
async function embedLeave(){if(!dirty)return true;if(!(await leaveGuard()))return false;if(dirty){dirty=false;void navigate(page);}return true;}
let stopDashboard=()=>{};
const initialPage=new URLSearchParams(location.search).get('page');
let bankRoulettes=[],bankFundings=[];
let page='home',status,dirty=false,loaded,menus=[],listPage=1,loadSerial=0,navigationId=0,bankViewId=0;
// 창 틀의 상태: 지금 보이는 메뉴 묶음, 메뉴를 다 그렸는지, 엔진이 잇달아 답하지 않은 횟수, 봇 멈추기 단추(두 번 누르기), 기록 잇기 화면에 넘길 찾는 글.
let activeGroup='operate',navReady=false,statusFails=0,pauseArmed=0,pauseTimer=0,botBusy=false,linksFilter='',leaving=false;
const isBot=()=>window.junApp?.program==='bot';
// 메뉴·찾기·자주 쓰는 메뉴에 내놓지 않는 화면: 봇 프로그램에서 주소로만 여는 화면(BOT_QUIET_PAGES — 기록 이어받기를 2026-11-05 뺀 뒤로는 없다), 이 판에서 메뉴 단추를 지운 화면.
const quietPage=key=>isBot()&&BOT_QUIET_PAGES.includes(key);
const unlistedPage=key=>quietPage(key)||(navReady&&!document.querySelector(`#navigation [data-page="${key}"]`));
// 다른 화면 파일이 창 틀에 부탁하는 길. 늘 window.junApp?.x 로 쓴다(없어도 화면이 돌아야 한다).
// navigate(key,{tab,filter}) — 기록 잇기: tab 'helper'|'requests', filter = 닉네임. 화면을 다 그린 뒤에 끝난다.
// 알림: window 에 jun-status(detail = 상태) · jun-status-error · jun-page(detail {key}). body[data-engine] = ok|down.
window.junApp={
 navigate:(key,{tab=null,filter='',kind}={})=>{if(key==='openlinks'){linksTab=tab||null;linksFilter=String(filter||'');}return kind==null?navigate(key):navigate(key,{kind});},
 toast,api,
 markPlan:(b,key)=>{if(plusPages[key]||['flows','album'].includes(key))markMenu(b,key,status?.plan);},
 status:()=>status||null,
 refreshStatus:()=>refreshStatus(),
 tools:{show:(kind,tag)=>tools.show(kind,tag)},
 openCard:tag=>openListenerCard({api,toast,tag,navigate}),
 pauseBot:()=>setBot(false),resumeBot:()=>setBot(true),
 editBalance:list=>editBalances(list),
 prefs:{get:key=>{try{return localStorage.getItem('jun-'+key)==='1';}catch{return false;}},toggle:key=>{if(key==='theme'||key==='density')$('#'+key+'-toggle')?.click();}},
 // [도움] 창(help-hub.js — UIUX 고침 2): 방송 전에 해 둘 것이 몇 단계 남았나 · 다 끝낸 뒤 다시 보기(홈 맨 위 카드를 다시 연다)
 setupCount:()=>BOT_PROGRAM?setupCount():null,
 showSetup:async()=>{if(newBot&&status?.imported)return navigate('spoonlink',{kind:'steps'});try{localStorage.setItem(SETUP_AGAIN_KEY,setupCount()?.all?'1':'');}catch{}await navigate('home',{classic:true});document.getElementById('bot-setup')?.scrollIntoView({block:'start'});},
 program:null,build:null
};
async function api(route,body){
 let r,data;
 try{r=await pollJson('/api/bot/'+route,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});}catch{throw engineDownError();}
 try{data=await r.json();}catch{throw r.ok?Error('답을 읽지 못했어요. 다시 눌러 주세요.'):engineDownError();}
 if(!r.ok)throw requestError(r.status,data);
 if(['command-help','operations','search-state'].includes(route)&&globalThis.document?.body?.classList?.contains('bot-new')){
  for(const row of (route==='command-help'?data.rows:data.commands)||[]){
   if(['shield','funding'].includes(row.page)&&typeof row.preview==='string')row.preview=row.preview.replace(/DJ 는 무료|DJ 무료/g,'DJ는 차감 없음').replace('DJ만 (무료)','DJ만 (차감 없음)');
  }
 }
 if(body!==undefined&&(route==='settings'||route.startsWith('modules/')))window.dispatchEvent(new Event('jun-settings-saved'));
 return data;
}
function requestError(status,data){
 let message=data?.error;
 if(globalThis.document?.body?.classList?.contains('bot-new')&&
    (typeof message!=='string'||!/[가-힣]/.test(message)||/\b(?:\w*Error|ENOENT|EACCES|ECONN\w+|undefined|Failed to fetch|Internal Server Error)\b/i.test(message))){
  message='요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.';
 }
 return Object.assign(Error(message||'요청을 처리하지 못했어요.'),{status,code:data?.code});
}
// 백업 파일 주고받기(2026-11-30 압축 백업 .munchkin): 큰 파일을 글자(JSON)로 바꾸지 않고 그대로 보내고(sendFile) 그대로 받는다(saveFile — Blob).
async function sendFile(route,file){
 let r,data;
 try{r=await fetch('/api/bot/'+route,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:file});}catch{throw engineDownError();}
 try{data=await r.json();}catch{throw r.ok?Error('답을 읽지 못했어요. 다시 눌러 주세요.'):engineDownError();}
 if(!r.ok)throw requestError(r.status,data);
 return data;
}
// openFile(2026-12-22 큰 이사 파일): 답(Response)을 그대로 돌려줘요 — 받는 쪽이 r.body 를 저장할 곳에 흘려 써요(settings-move-ui.js).
async function openFile(route,body){
 let r;
 try{r=await fetch('/api/bot/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});}catch{throw engineDownError();}
 if(!r.ok){let data={};try{data=await r.json();}catch{}throw requestError(r.status,data);}
 return r;
}
async function saveFile(route,body){
 const r=await openFile(route,body);
 try{return await r.blob();}catch{throw Error('파일을 받다가 끊겼어요.\n다시 눌러 주세요.');}
}
function head(title,desc=''){return `<div class="page-head"><div><h1>${title}</h1>${desc?`<p class="muted">${desc}</p>`:''}</div></div>`;}
function stat(label,value,unit=''){return `<div class="stat"><span>${label}</span><strong>${num(value)}<small>${unit}</small></strong></div>`;}
function changed(){dirty=true;const text=$('#save-status'),bar=$('#content .save-bar');if(text)text.textContent=SAVE_TEXT.dirty;if(bar)bar.dataset.dirty='true';}
// 프로그램 안에서 묻는 창(confirm 대신). buttons:[{key,label,primary}] → 누른 단추의 key, 닫으면 null.
function ask({title,text='',buttons}){
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');dialog.className='ask-dialog';
  dialog.innerHTML=`<h2>${escape(title)}</h2>${text?`<p>${escape(text).replace(/\n/g,'<br>')}</p>`:''}<div class="ask-actions">${buttons.map(b=>`<button type="button" data-ask="${escape(b.key)}" class="${b.primary?'primary':''}">${escape(b.label)}</button>`).join('')}</div>`;
  document.body.append(dialog);let answer=null;
  dialog.addEventListener('close',()=>{dialog.remove();resolve(answer);});
  dialog.querySelectorAll('[data-ask]').forEach(b=>b.onclick=()=>{answer=b.dataset.ask;dialog.close();});
  dialog.showModal();(dialog.querySelector('.primary')||dialog.querySelector('button'))?.focus();
 });
}
// 저장하지 않은 변경이 있을 때 다른 화면·다른 탭으로 가기 전에 묻는다. true = 가도 된다.
async function leaveGuard(){
 if(!dirty)return true;if(leaving)return false;leaving=true;
 try{
  const save=newBot?.saveButton()||$('#content #save');
  const answer=await ask({title:SAVE_TEXT.dirty,text:save?'저장하고 갈까요?':'이 화면에서 저장하지 않은 내용은 사라져요.',buttons:[...(save?[{key:'save',label:'저장하고 이동',primary:true}]:[]),{key:'drop',label:'버리고 이동'},{key:'cancel',label:'취소'}]});
  if(answer==='drop')return true;
  if(answer==='save')return await saveAndWait();
  return false;
 }finally{leaving=false;}
}
// "저장하고 이동": 그 화면의 저장 단추를 누르고, 저장이 끝날 때까지 기다린다. 저장하지 못하면 그 화면에 남는다.
async function saveAndWait(){
 const save=newBot?.saveButton()||$('#content #save');if(!save||save.disabled)return false;
 save.click();
 for(let idle=0,started=Date.now();Date.now()-started<15000;){
  await new Promise(r=>setTimeout(r,120));
  if(!dirty)return true;
  const button=newBot?.saveButton()||$('#content #save');if(!button)return false;
  idle=button.disabled?0:idle+1;if(idle>=5)break;
 }
 toast('저장하지 못했어요. 내용을 확인한 뒤 다시 눌러 주세요.');return false;
}
async function navigate(key){if(FAMILY_MENUS.includes(key))key=familyTarget(key,familyLast(key),k=>Object.hasOwn(names,k))||'home';if(PAGES_TRIMMED&&!Object.hasOwn(names,key)){if(newBot&&page)return toast('이 화면을 열 수 없어요. 다른 메뉴를 골라 주세요.');key='home';}if(!status)return;if((plusPages[key]||key==='flows'||key==='album')&&locked(status.plan,key)){if(!newBot&&(status.running||status.starting||status.stopping||status.connection?.liveId||botShell?.room?.liveId||window.top!==window.self&&window.top.junLiveBusy?.()))return toast('방송을 마친 뒤 이용권을 확인해 주세요.');if(!page||!$('#content').children.length)await navigateNow('home');preview(key);return;}if(newBot?.saving()){toast('저장이 끝나면 이동해 주세요.');return;}if(dirty&&!(await leaveGuard()))return;document.querySelectorAll('#navigation [data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===menuOf(key)));if(newBot?.direct(key,arguments[1],status.imported))return navigateNow(key,arguments[1]);return viewSwap(()=>navigateNow(key,arguments[1]));}
// 화면 바꾸기 본문(대격변 묶음 1 — mk-feel.js viewSwap 이 화면 전환으로 감싼다 · 움직임 줄이기·못 쓰는 곳은 그냥 바꿈 · 2026-12-13: 왼쪽 메뉴 표시는 누르는 순간 navigate 가 먼저 옮긴다)
async function navigateNow(key,{classic=false,kind,spin=false}={}){const focusPref=newBot&&document.activeElement?.id==='bot-section'&&document.activeElement.shadowRoot?.activeElement?.dataset?.a?.startsWith('pref:');newBot?.beforeShow(key,arguments[1]);stopDashboard();dirty=false;page=key;document.body.dataset.workspacePage=key;selectGroup(Object.keys(groups).find(g=>groups[g].includes(menuOf(key))));rememberFamily(key);loaded=null;++loadSerial;const visit=++navigationId,isCurrent=()=>navigationId===visit&&page===key;$('#content').innerHTML='<section class="panel"><p class="muted">불러오는 중이에요.</p></section>';$('#page-title').textContent=names[key];window.dispatchEvent(new CustomEvent('jun-page-start',{detail:{key}}));paintPinned();paintWindowItem();document.querySelectorAll('#navigation [data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===menuOf(key)));paintFamily(key);revealNav();try{
 if(newBot?.show(key,{classic,kind,imported:status.imported})){
  const stop=await newBot.render({key,kind,spin,focusPref,root:$('#content'),isCurrent,changed,setClean:()=>{if(isCurrent())dirty=false;}});
  if(isCurrent())stopDashboard=stop||(()=>{});else stop?.();
 }else if(key==='home')await home();else if(key==='access')await renderAccessAdmin({root:$('#content'),api,escape,num,head,toast,isCurrent});else if(key==='phonebot')await (await lazyPhoneBot()).renderPhoneBot({root:$('#content'),escape,head,toast,isCurrent});else if(key==='phoneremote'){const stop=await (await lazyPhoneRemote()).renderPhoneRemote({root:$('#content'),escape,head,toast,isCurrent});if(typeof stop==='function'){if(isCurrent())stopDashboard=stop;else stop();}}else if(key==='quickdeck'){const stop=await (await lazyQuickDeck()).renderQuickDeck({root:$('#content'),api,escape,head,toast,isCurrent,navigate});if(typeof stop==='function'){if(isCurrent())stopDashboard=stop;else stop();}}else if(key==='spoonlink'){const stop=await renderSpoonLink({root:$('#content'),escape,head,toast,isCurrent,review:REVIEW_BUILD,bot:BOT_PROGRAM,links:LINKS_OPEN});if(isCurrent())stopDashboard=stop;else stop();}else if(key==='album'){const stop=await renderAlbum({root:$('#content'),api,head,toast,isCurrent,navigate,bridge:isLiveEditor(window.junApp.program)?window.top.studioWindow?.account:undefined});if(typeof stop==='function'){if(isCurrent())stopDashboard=stop;else stop();}}else if(key==='toolbox')renderToolbox($('#content'),{head,toast});else if(key==='device'){const stop=renderDevice($('#content'),{head,tools,navigate});if(isCurrent())stopDashboard=stop;else stop();}else if(key==='play'){const stop=renderContentBoard($('#content'),{names,navigate,toast,api,pages:FEATURE_PAGES,isCurrent});if(isCurrent())stopDashboard=stop;else stop();}else if(key==='manual'&&status.imported)await renderManual({root:$('#content'),api,head,toast,isCurrent,navigate});else if(key==='contents'&&status.imported)await renderContents({root:$('#content'),api,escape,head,toast,isCurrent});else if(key==='openlinks'){const tab=linksTab,filter=linksFilter;linksTab=null;linksFilter='';const stop=await renderRecordLinks({root:$('#content'),api,escape,head,toast,isCurrent,tab,filter});if(isCurrent())stopDashboard=stop;else stop();}else if(!status.imported)blockedPage(key);else if(Object.hasOwn(FEATURE_PAGE_MAP,key))await featurePage(key,isCurrent,kind);else if(key==='shield')stopDashboard=await renderShield({root:$('#content'),api,escape,num,head,toast,isCurrent});else if(key==='bank')await bank(isCurrent);else if(key==='walk')await renderWalk({root:$('#content'),api,escape,num,head,saveBar,changed,toast,isCurrent,onSaved:()=>{if(isCurrent())dirty=false;}});else if(key==='roulette')await renderRoulette({root:$('#content'),api,escape,num,head,saveBar,changed,toast,isCurrent,ask,onSaved:()=>{if(isCurrent())dirty=false;}});else if(['fortune','sync'].includes(key))await modulePage(key,isCurrent);else if(key==='activity')await activity(isCurrent);else await corePage(key,isCurrent);if(key==='roulette'&&isCurrent()&&status.imported&&!$('#content .blocked-page')&&!$('#bot-play')){const preview=document.createElement('button');preview.type='button';preview.textContent='저장한 확률로 미리 돌려 보기';preview.onclick=()=>tools.show('probability');$('#content .page-head').append(preview);}}catch(e){if(!isCurrent())return;$('#content').innerHTML=head(names[key])+`<section class="panel error">${escape(e.message)}</section>`;}if(isCurrent())window.dispatchEvent(new CustomEvent('jun-page',{detail:{key}}));}
// 지금 화면의 메뉴가 메뉴 칸 밖으로 밀려 있으면(찾기·단축키로 옮겼을 때) 메뉴 칸 안에서만 굴려 보이게 한다.
function revealNav(){const nav=$('#navigation'),active=nav?.querySelector('.active');if(!active||nav.scrollHeight<=nav.clientHeight)return;const top=active.offsetTop-nav.offsetTop;if(top<nav.scrollTop||top+active.offsetHeight>nav.scrollTop+nav.clientHeight)nav.scrollTop=Math.max(0,top-nav.clientHeight/2);}
// 기록을 준비하기 전에는 열 수 없는 화면: 무엇을 하면 되는지와 그리로 가는 단추 하나.
function blockedPage(key){$('#content').innerHTML=head(names[key])+'<section class="panel blocked-page"><h2>아직 기록이 없어요</h2><p class="muted">홈에서 새로 시작하거나 예전 기록을 가져오면 이 화면을 쓸 수 있어요.</p><button type="button" class="primary" id="blocked-home">홈에서 시작하기</button></section>';$('#blocked-home').onclick=()=>void navigate('home');}
// 봇 상태(왼쪽 아래 한 줄·단추)와 메뉴 이름 앞의 "지금 돌아가는 기능" 점. 상태를 받을 때마다, 스푼 API 봇 상태가 바뀔 때마다 다시 그린다.
function paintRun(){
 const state=$('#run-state'),button=$('#toggle-run');if(!state||!button)return;
 const down=document.body.dataset.engine==='down',spoon=botShell?.spoon||spoonState,room=botShell?.room||null;
 let attention='';
 if(BOT_PROGRAM&&room&&spoon?.available===true&&spoon.enabled){const st=roomState(spoon,room,{bot:true});if(['owner','relink','scope','blocked','error'].includes(st.key))attention=st.title;}
 const s=runState(status,{down,bot:BOT_PROGRAM,spoon,attention});
 if(state.textContent!==s.text)state.textContent=s.text;state.dataset.state=s.key;state.title=s.text;
 if(!s.button)pauseArmed=0;
 // 전체 메뉴 창의 단추(#toggle-run)와 머리줄 [소리 정지] 옆 단추(#bot-pause — 2026-11-17 UI 검토 B4)를 같은 상태로 칠한다(누르면 같은 toggleRun)
 const armedNow=Date.now()<pauseArmed,busy=botBusy||Boolean(status?.starting||status?.stopping);
 for(const [b,top] of [[button,false],[$('#bot-pause'),true]]){
  if(!b)continue;
  if(top&&!b.dataset.wired){b.dataset.wired='1';b.addEventListener('click',toggleRun);}
  const v=pauseView(s,{armed:armedNow,top});
  if(b.hidden!==v.hidden)b.hidden=v.hidden;if(v.hidden)continue;
  if(b.textContent!==v.label)b.textContent=v.label;b.dataset.action=v.action;b.dataset.armed=String(v.armed);
  b.classList.toggle('primary',v.primary);b.disabled=busy;
 }
 const live=new Set(runningFeatures(status));
 for(const p of FEATURE_PAGES){const b=document.querySelector(`#navigation [data-page="${p.key}"]`),on=String(live.has(p.feature));if(b&&b.dataset.running!==on)b.dataset.running=on;}
}
// 봇 멈추기·다시 켜기(왼쪽 아래 단추, 머리줄·상황판의 "봇 다시 켜기"). 되면 true.
async function setBot(on){
 if(botBusy)return false;botBusy=true;paintRun();
 try{await api(on?'start':'stop',{});try{await refreshStatus();}catch{}toast(on?RESUMED_TOAST:PAUSED_TOAST);return true;}
 catch(e){toast(e.message);return false;}
 // 다시 켠 봇이 방에 붙는 데 1~2초 걸린다 → 다음 5초 확인을 기다리지 않고 한 번 더 본다.
 finally{botBusy=false;paintRun();setTimeout(()=>{refreshStatus().catch(()=>{});},1500);}
}
// 이 창에서 처음 받은 엔진 상태(저절로 새 기록을 만들기 전의 모습 — 업데이트 소식이 처음 설치한 PC 인지 볼 때 쓴다)
let firstSeen=null;const firstStatus=new Promise(resolve=>{firstSeen=resolve;});
const seatUI=seatNotice(document,async()=>{
 const r=await fetch('/api/bot-seat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'switch'})});
 if(!r.ok)throw Error();
 return r.json();
});
window.junLiveBusy=()=>!!(status?.running||status?.starting||status?.stopping||status?.connection?.liveId||botShell?.room?.liveId||window.top!==window.self&&window.top.junLiveBusy?.());
async function refreshStatus(){try{const prior=status?.plan,last=status?.lockHint?.at;status=await api('status');setServerNow(status.now);
 if(status.lockHint?.at&&status.lockHint.at!==last&&Date.now()-status.lockHint.at<10000)toast(status.lockHint.text);
 if(BOT_PROGRAM)void fetch('/api/bot-seat').then(r=>r.json()).then(s=>seatUI(s)).catch(()=>{});
 if(BOT_PROGRAM||status.plan)paintPlan(status.plan);
 if(status.plan){
  if(prior&&(plusPages[page]||['album','flows','report','playroom','games','entry','thanks'].includes(page))&&locked(prior,page)!==locked(status.plan,page)&&!dirty)void navigateNow(['report','playroom','games','entry','thanks'].includes(page)?page:'home');
 }
 if(typeof firstSeen==='function'){firstSeen({imported:status?.imported===true?true:status?.imported===false?false:null});firstSeen=null;}}catch(e){const next=engineState(statusFails,false);statusFails=next.fails;document.body.dataset.engine=next.engine;paintRun();window.dispatchEvent(new CustomEvent('jun-status-error',{detail:{message:e.message,fails:statusFails}}));throw e;}statusFails=0;document.body.dataset.engine='ok';paintRun();window.dispatchEvent(new CustomEvent('jun-status',{detail:status}));if(BOT_PROGRAM)setFocusScope('open',status.ownerId);}
// 처음 켰을 때(기록이 없을 때) 대시보드에 보이는 칸: 새로 시작 + 예전 프로그램 기록 가져오기(접힘).
// PC 옮기기(2026-11-04): 예전 PC 백업 화면의 [옮기기 파일 만들기]로 만든 파일을 고르면 내용을 보여 주고 그 기록으로 시작한다(backups/import → restore).
const FRESH_PANEL='<section class="panel fresh-panel" id="fresh-panel"><div class="panel-head"><div><h2>처음이라면 새로 시작해요</h2><p class="muted">빈 통장과 기본 설정으로 바로 시작해요. 설정은 언제든 바꿀 수 있어요.</p></div><button id="fresh-setup" type="button" class="primary">새 기록으로 시작</button></div>'+
 '<div class="panel-head move-in"><div><h3>다른 PC에서 쓰던 먼치킨 기록이 있나요?</h3><p class="muted">예전 PC의 설정 이사 창([설정] › [백업·설정 이사] — 예전 판은 오른쪽 위 ⋯ 메뉴)에서 [이사 파일 만들기]로 만든 파일을 고르면 통장·애청지수·키우기·설정이 그대로 이어져요.</p></div><label class="ops-file"><span>이사 파일 고르기</span><input id="move-in" type="file" accept=".munchkin,.json,application/json"></label></div><div id="move-in-preview"></div></section>';
// 봇 프로그램에는 산책이 없다(산책은 키우기 안에 있다) → 에디봇 기록을 옮기는 글에서 산책을 뺀다.
const walkPart=()=>typeof isBot==='function'&&isBot()?'':'·산책';
const importArea=open=>`<details id="import-area" class="import-area"${open?' open':''}><summary><b>예전에 다른 봇 프로그램을 쓰셨나요?</b><span class="muted">에디봇·ZIZI·에디냥에서 쓰던 기록을 옮길 수 있어요</span></summary><div id="migration-panel"></div><section class="panel" id="import-full" hidden><h2>에디봇에서 쓰던 통장·룰렛${walkPart()}까지 옮기기</h2><p class="muted">에디봇에서 통장·룰렛${walkPart()} 기능을 쓰셨다면 설정·통장 잔액·애청지수${walkPart()?'·산책 기록':' 기록'}까지 한 번에 복사해요. 에디봇에 있는 원래 기록은 그대로 남아요.</p><div id="import-preview"></div></section><p class="muted" id="import-none" hidden>이 PC에서 에디봇·ZIZI 기록을 찾지 못했어요. 처음이라면 새로 시작하면 돼요.</p></details>`;
const DASH_REST='<div id="history-overview"></div><div id="manager-stats" class="stats"></div><div class="split" id="operations-priority"><section class="panel"><div class="panel-head"><h2>확인이 필요한 처리</h2>';
let importProbe=null,migrationReady=null;
async function openBotRecords(kind){
 await navigate('home');
 if(page!=='home')return;
 const panel=$('#migration-panel');
 await migrationReady;
 if(!panel?.isConnected)return;
 const fold=panel.querySelector('details');
 if(fold)fold.open=true;
 const source=kind==='edinyang'?panel.querySelector('#edinyang-file'):panel.querySelector('input[name="migrate-source"][value="'+kind+'"]');
 if(!source||source.disabled)return toast('이 PC에서 해당 봇의 기록을 읽을 수 없어요.');
 if(source.type==='radio')source.checked=true;
 source.scrollIntoView({block:'center'});source.focus({preventScroll:true});
}
async function home(){
 stopDashboard();if(page!=='home')return;
 if(isBot())return botHome();
 $('#content').innerHTML=head('홈','송출과 봇 상태를 한눈에 봐요.')+'<div id="live-overview"><section class="panel"><p class="muted">방송 상태를 확인하고 있어요.</p></section></div>'+(!status.imported?FRESH_PANEL+importArea(true):'')+DASH_REST+'<button id="retry">청취자 다시 확인</button></div><div id="pending-body"></div></section><section class="panel"><h2>봇이 방금 한 일</h2><div id="recent-logs"></div></section></div>'+(status.imported?'<div id="migration-panel"></div>':'');
 stopDashboard=attachDashboard({inspectLedger:tag=>tools.show('ledger',tag),root:$('#content'),api,escape,num,stat,toast,isCurrent:()=>page==='home'});
 bindHome();
}
// 봇 프로그램의 대시보드. 기록이 있으면: 시작하기(남은 일) → 방송 현황(스푼 API) → 봇이 방금 한 일(확인할 처리가 있으면 옆에) → 예전 기록 → 통장 숫자
// → 지난 기록(이달의 스푼·순위·달력: 방송 중에는 볼 일이 없어 접어 둔다, 펼친 것은 이 PC에 기억).
// 기록이 없으면(첫 실행): 시작하기 → 새로 시작 → 예전 프로그램 기록 가져오기만 보인다(빈 통계 칸을 늘어놓지 않는다).
const HISTORY_FOLD_KEY='jun-dash-history-open';
// #studio-together: "송출과 같이 쓰기"(2026-10-10, studio-together-ui.js) — 송출과 이어진 적이 있는 PC 에서만 채워진다
const DASH_ICONS={"operate": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 17V9m5 8V5m6 12v-6m5 6V3\"/></svg>", "fun": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z\"/></svg>", "content": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 7h16M4 17h16M8 4v6m8 4v6\"/></svg>", "listeners": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8m8-7a4 4 0 0 1 0 8\"/></svg>", "settings": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 4h16v12H4ZM8 21h8m-4-5v5\"/></svg>"};
const DASH_SHORTCUTS='<nav class="dash-shortcuts" aria-label="자주 쓰는 화면"><span>방송 도구</span>'+[['people','청취자 찾기','방문과 활동을 살펴봐요','listeners'],['bank','통장 보기','잔액과 메뉴를 관리해요','content'],['games','게임·이벤트','청취자와 함께 즐겨요','fun'],['sound','효과음·TTS','방송에 소리를 더해요','operate']].map(([key,label,desc,kind])=>'<button type="button" data-dash-page="'+key+'"><span class="dash-tool-icon">'+DASH_ICONS[kind]+'</span><span class="dash-tool-copy"><b>'+label+'</b><small>'+desc+'</small></span><span class="dash-tool-arrow" aria-hidden="true">↗</span></button>').join('')+'</nav>';
const BOT_DASH='<div id="live-overview"><section class="panel"><p class="muted">방송 상태를 확인하고 있어요.</p></section></div><div id="studio-together" hidden></div><div class="split bot-ops" id="operations-priority"><section class="panel" id="recent-panel"><h2>봇이 방금 한 일</h2><div id="recent-logs"></div></section><section class="panel" id="pending-panel" hidden><div class="panel-head"><h2>확인이 필요한 처리</h2></div><div id="pending-body"></div></section></div><div id="bot-records"></div><div id="manager-stats" class="stats"></div><details id="history-fold" class="history-fold"><summary><b>지난 기록 보기</b><span class="muted">이달의 스푼 · 후원·하트 순위 · 달력</span></summary><div id="history-overview"></div></details><div id="migration-panel"></div>';
const HOME_LIVE='<div id="live-overview"><section class="panel"><p class="muted">방송 상태를 확인하고 있어요.</p></section></div>';
const HOME_GRID='<div class="home-mk"><div class="home-main">'+HOME_LIVE+'<div class="home-chat" id="home-chat"></div></div><div class="home-side" id="home-side" role="complementary" aria-label="방송 중 바로 하기"></div></div>';
// 홈에서는 오른쪽 채팅 칸(bot-shell.js 의 #bot-chat)을 가운데 칸으로 옮겨 보인다(같은 칸 — 새로 받지 않는다). 다른 화면으로 가면 제자리(오른쪽)로, 열림·접힘도 예전대로.
// 휴대폰 웹봇·송출 안(끼워 넣기)·좁은 창(1000px 미만)은 옮기지 않는다.
function homeChat(slot){
 let gone=false,undo=()=>{};
 const off=()=>{slot?.closest('.home-mk')?.classList.add('home-nochat');slot?.remove();};
 if(isEmbed()){off();return()=>{};}
 if(!slot||document.documentElement.hasAttribute('data-web')||(window.innerWidth||0)<1000){off();return()=>{};}
 const attach=()=>{const c=window.junBotChat,col=c.column;slot.append(col);col.hidden=false;document.body.classList.remove('bot-chat-on');document.body.classList.add('mk-home-chat');c.wake();return()=>{document.body.classList.remove('mk-home-chat');document.body.append(col);c.restore();};};
 const tryIt=n=>{if(gone||!slot.isConnected)return;if(window.junBotChat?.column){undo=attach();return;}if(n<40)setTimeout(()=>tryIt(n+1),150);else off();};
 tryIt(0);
 return()=>{gone=true;undo();undo=()=>{};};
}
// 휴대폰 웹봇 홈(시안6): 머리 아래 이용권 띠(#bot-notices — bot-shell.js 가 그린다)를 홈 맨 아래로 옮겨 보이고, 다른 화면으로 가면 제자리로(같은 칸 — 글은 그대로).
function homeBand(){
 const band=document.getElementById('bot-notices'),content=$('#content');
 if(!band||!content||!document.documentElement.hasAttribute('data-web'))return()=>{};
 const home={parent:band.parentElement,next:band.nextSibling};content.append(band);band.classList.add('home-band');
 return()=>{band.classList.remove('home-band');if(home.parent?.isConnected)home.parent.insertBefore(band,home.next?.parentElement===home.parent?home.next:null);};
}
async function botHome(){
 // 처음 켜기 쉽게(2026-11-14): 기록이 없는 새 PC 면 "새로 시작"을 저절로 해 둔다(autoFresh — 아래). 만드는 동안은 준비 중 한 줄.
 if(!status.imported&&autoFreshState!=='no'){
  const visit=navigationId;
  if(autoFreshState!=='yes')$('#content').innerHTML=head('홈','처음 쓸 준비를 하고 있어요.')+'<section class="panel"><p class="muted" role="status">먼치킨을 준비하고 있어요. 잠깐만 기다려 주세요.</p></section>';
  const made=await autoFresh();
  if(page!=='home'||navigationId!==visit)return;
  if(made&&status.imported)return botHome();
 }
 const ready=Boolean(status.imported);
 $('#content').innerHTML=head('홈',ready?'봇이 하는 일을 한눈에 봐요.':'처음이라면 아래 순서대로 준비해 주세요.')+(ready?'<div id="live-note" hidden></div><div id="bot-setup"></div>'+HOME_GRID+DASH_SHORTCUTS+BOT_DASH.replace(HOME_LIVE,''):'<div id="bot-setup"></div>'+FRESH_PANEL+importArea(false)+'<div id="bot-records"></div>');
 // 아직 청취자 기록이 없는 새 기록이면(저절로 만든 기록 포함) PC 옮기기 칸을 다른 봇 가져오기 칸 바로 위에 접어 둔다(MOVE_FOLD)
 if(ready&&newRecord())$('#migration-panel')?.insertAdjacentHTML('beforebegin',MOVE_FOLD);
 const fold=$('#history-fold');
 if(fold){let open=false;try{open=localStorage.getItem(HISTORY_FOLD_KEY)==='1';}catch{}fold.open=open;fold.addEventListener('toggle',()=>{try{localStorage.setItem(HISTORY_FOLD_KEY,fold.open?'1':'0');}catch{}});}
 if(ready)stopDashboard=attachDashboard({inspectLedger:tag=>tools.show('ledger',tag),root:$('#content'),api,escape,num,stat,toast,isCurrent:()=>page==='home',openBot:true,navigate});
 // 시안6(2026-12-11): 홈 = 가운데 방송 요약 + 방송 채팅 · 오른쪽 후원 감사·바로 시작·신청곡·켜 둔 기능(home-side.js).
 // UIUX 고침 2(2026-12-12): "방송 전에 해 둘 것" 칸은 홈 맨 위 카드(다 하면 비어 있음 — [도움] › 첫 방송 준비 다시 보기로 다시 연다).
 if(ready){const visit=navigationId,stopDash=stopDashboard,stopSide=mountHomeSide({root:$('#home-side'),api,escape,num,toast,navigate,isCurrent:()=>page==='home'&&navigationId===visit,pages:FEATURE_PAGES,people:document.documentElement.hasAttribute('data-web'),one:window.junApp?.program==='bot'}),stopChat=homeChat($('#home-chat')),stopBand=homeBand();stopDashboard=()=>{stopDash();stopSide();stopChat();stopBand();};}
 // 송출과 같이 쓰기(송출 프로그램과 잇는 판만 — 봇만 쓰는 DJ 에게는 칸이 비어 있다). 대시보드를 멈출 때 함께 멈춘다.
 if(ready&&window.junApp?.build?.features?.studioLink===true){const stopDash=stopDashboard,stopTogether=mountStudioTogether({root:$('#studio-together'),toast,escape,isCurrent:()=>page==='home'});stopDashboard=()=>{stopDash();stopTogether();};}
 // 먼치킨 LIVE 가 방송 중이면 맨 위 한 줄(송출과 잇는 판의 본 창만 — 송출 안에 끼운 화면은 이미 LIVE)
 if(ready&&window.junApp?.build?.features?.studioLink===true){if(isEmbed()){/* 송출 안 화면엔 띄우지 않는다 */}else{const stopDash=stopDashboard,stopNote=mountLiveNote({root:$('#live-note'),toast,isCurrent:()=>page==='home'});stopDashboard=()=>{stopDash();stopNote();};}}
 bindHome();
 void paintBotSetup();
}
// 시작하기·예전 기록 칸. 스푼 API 봇 상태는 본체에, 예전 기록 수는 엔진(open-links)에 묻는다.
async function paintBotSetup(){
 const visit=navigationId,current=()=>page==='home'&&navigationId===visit&&$('#bot-setup');
 // 엔진이 답하지 않으면 예전 기록 칸에 같은 말을 또 적지 않는다(머리 아래 알림 띠가 알린다)
 const [spoon,links]=await Promise.all([spoonStatus(),status.imported?api('open-links').catch(e=>e?.code==='ENGINE_DOWN'?null:{error:e.message}):null]);
 if(!current())return;spoonState=spoon;
 $('#bot-setup').innerHTML=setupHtml(setupSteps({imported:status.imported,spoon,room:botShell?.room??undefined}),escape);
 $('#bot-setup').querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{b.disabled=true;void runStep(b.dataset.step,{toast,navigate,after:()=>{void botShell?.refresh();void paintBotSetup();}});});
 // 시작하기 칸에 "새로 시작" 단추가 있으면 아래의 같은 칸은 접어 둔다(단추는 그대로 있어서 시작하기 칸이 누른다).
 const fresh=$('#fresh-panel');if(fresh)fresh.hidden=Boolean($('#bot-setup [data-step="fresh"]'));
 if(links){$('#bot-records').innerHTML=recordsHtml(linksSummary(links),{escape,num});$('#bot-records').querySelectorAll('[data-links]').forEach(b=>b.onclick=()=>{linksTab=b.dataset.links;void navigate('openlinks');});}
 paintRun();
}
// 처음 켜기 쉽게(2026-11-14 — 새로 설치한 봇 PC 14대 중 3대가 스푼 연결 없이 떠났고, 1대는 "기록 시작하기"조차 누르지 않았다):
//  기록이 하나도 없는 새 PC 면 "새로 시작"을 묻지 않고 해 둔다. 판단은 bot-shell.js autoFreshOk(봇 프로그램 본 창 · 기록 없음 ·
//  이 PC 에 에디봇 통장·룰렛·산책 기록이 없다고 엔진이 답했을 때만 — 그 통째 옮기기는 기록이 없는 PC 에서만 되기 때문, 묻지 못했으면 만들지 않는다).
//  한 창에서 한 번만 해 본다. 만드는 동안 window.junApp.firstRun = 'checking', 끝나면 'done'(care-ui.js 가 그때까지 "기록 시작" 큰 창을 띄우지 않는다).
let autoFreshRun=null,autoFreshState='idle';
function autoFresh(){
 if(autoFreshRun)return autoFreshRun;
 autoFreshState='busy';window.junApp.firstRun='checking';
 autoFreshRun=(async()=>{
  let made=false;
  try{
   // 송출 한 창 12 고치기 1(2026-12-06): 송출 창 안(?embed=1)은 늘 page= 라 autoFreshOk 가 어차피 거짓 — 막힌 길(import-preview)을 저절로 묻지 않는다(묻으면 "먼치킨 창에서 할 수 있어요" 줄이 떴다)
   if(isEmbed())return false;
   if(chatOnly||!isBot()||status?.imported!==false)return false;
   if(Date.now()-importSeen.at>5000)importSeen={at:Date.now(),answer:api('import-preview').catch(()=>null)};
   const preview=await importSeen.answer;
   if(!autoFreshOk({imported:status?.imported,preview,program:window.junApp.program,page:initialPage||''}))return false;
   try{await api('setup',{mode:'fresh'});made=true;}catch{}
   // 다른 창이 먼저 만들었을 수도 있다(그때는 setup 이 "이미 설정했거나…"로 답한다) → 상태를 다시 받아 본다
   try{await refreshStatus();}catch{if(made){await new Promise(r=>setTimeout(r,1000));try{await refreshStatus();}catch{}}}
   if(made&&status?.imported)toast(AUTO_FRESH_TOAST);
   return status?.imported===true;
  }finally{autoFreshState=made&&status?.imported?'yes':'no';window.junApp.firstRun='done';}
 })();
 return autoFreshRun;
}
// 아직 청취자 기록이 없는 새 기록인가(엔진 상태의 activityUsers 0 — 저절로 만든 기록·직접 새로 시작한 기록 모두)
const newRecord=()=>Boolean(status?.imported)&&status.activityUsers===0;
// 새 기록에서도 PC 옮기기를 대시보드에서 할 수 있게(2026-11-14 — 기록을 저절로 만들어 두기 때문). [이 기록으로 시작]은 지금 새 기록을 안전 백업한 뒤 바꾼다(backups restore).
const MOVE_FOLD='<details class="panel migration-compact move-fold" id="move-fold"><summary><b>다른 PC에서 쓰던 먼치킨 기록이 있나요?</b> <span class="muted">이사 파일을 고르면 그 기록으로 이어서 써요</span></summary><div class="panel-head move-in"><div><p class="muted">예전 PC의 설정 이사 창([설정] › [백업·설정 이사] — 예전 판은 오른쪽 위 ⋯ 메뉴)에서 [이사 파일 만들기]로 만든 파일을 골라 주세요. 통장·애청지수·키우기·설정이 그대로 이어져요. 지금 새 기록은 따로 백업해 두어요.</p></div><label class="ops-file"><span>이사 파일 고르기</span><input id="move-in" type="file" accept=".munchkin,.json,application/json"></label></div><div id="move-in-preview"></div></details>';
function bindHome(){
 $('#content').querySelectorAll('[data-dash-page]').forEach(b=>b.onclick=()=>void navigate(b.dataset.dashPage));
 // 송출 한 창 12 고치기 1(2026-12-06): 송출 창 안이면 다른 봇 기록 가져오기는 접힌 줄만(펼칠 때 묻는다 — migration-ui lazy) · 에디봇 통째 옮기기 칸도 묻지 않는다(둘 다 먼치킨 창 전용 길)
 let embedded=false;if(isEmbed())embedded=true;
 const migration=installMigration({root:$('#migration-panel'),compact:status.imported,lazy:embedded,api,escape,num,toast,onDone:async()=>{await refreshStatus();await home();}});
 migrationReady=migration;
 importProbe=status.imported||embedded?null:probeImport(migration);
 $('#fresh-setup')?.addEventListener('click',()=>void freshSetup());
 $('#move-in')?.addEventListener('change',event=>void moveIn(event.target));
 if($('#retry'))$('#retry').onclick=async()=>{try{const r=await api('retry-identities',{});toast(`${r.queued}건을 다시 확인해요.`);}catch(e){toast(e.message);}};
}
// 에디봇의 통장·룰렛·산책 기록이 이 PC에 있는지 미리 본다. 있으면 그 칸을 내용과 함께 보이고, 없으면 칸을 숨긴다(눌러도 안 되는 단추를 두지 않는다).
// (처음 화면은 판을 알기 전·후로 두 번 그려질 수 있어서 같은 답을 5초 동안 다시 쓴다.)
let importSeen={at:0,answer:null};
async function probeImport(migration){
 const visit=navigationId,card=$('#import-full'),current=()=>navigationId===visit&&card?.isConnected;
 if(Date.now()-importSeen.at>5000)importSeen={at:Date.now(),answer:api('import-preview').catch(()=>null)};
 const preview=await importSeen.answer;
 try{await migration;}catch{}
 if(!current())return false;
 if(!preview||preview.available===false){
  // 옮길 기록이 하나도 없으면 접힌 줄에 바로 알려 준다(열어 보지 않아도 되게).
  if(!$('#migrate-preview')){const note=$('#import-area>summary .muted');if(note)note.textContent='이 PC에는 에디봇·ZIZI 기록이 없어요 · 에디냥은 설정 파일로 옮길 수 있어요';if(!$('#migration-panel').textContent.trim())$('#import-none').hidden=false;}
  return false;
 }
 card.hidden=false;
 $('#import-preview').innerHTML=`<div class="notice"><b>통장 ${num(preview.bankUsers)}명 · 잔액 ${num(preview.balance)}스푼 · 애청지수 ${num(preview.activityUsers)}명</b><p>단축 명령어 ${num(preview.hotkeys)}개 · 지정 인사 ${num(preview.greetings)}개 · 효과음 ${num(preview.sounds)}개</p><button id="commit-import" type="button" class="primary">이 기록 가져오기</button></div>`;
 $('#commit-import').onclick=async()=>{const button=$('#commit-import');button.disabled=true;try{await api('import',{fingerprint:preview.fingerprint});await refreshStatus();await home();toast('에디봇 기록을 복사해 왔어요. 에디봇의 기록은 그대로 있어요.');}catch(e){toast(e.message);if(button.isConnected)button.disabled=false;}};
 return true;
}
// 새 PC: 옮기기 파일 → 목록에 더하고(검사) → 내용 보여 주기 → [이 기록으로 시작] = 그 백업으로 되돌리기(기록이 없는 PC 라 안전 백업 없이).
async function moveIn(input){
 const f=input.files?.[0],box=$('#move-in-preview');if(!f||!box)return;input.value='';
 box.innerHTML='<p class="muted" role="status">파일을 확인하고 있어요…</p>';
 try{
  if(f.size>4*1024**3)throw Error('이사 파일이 너무 커요(4GB까지).');
  // 새 옮기기 파일(.munchkin)도 예전 파일(.json)도 그대로 보낸다 — 엔진이 알아본다(backups/import-file)
  let got;try{got=await sendFile('backups/import-file',f);}catch(e){throw /먼치킨 전체 백업 파일을 선택|형식 오류/.test(e.message)?Error('먼치킨 이사 파일이 아니에요. 예전 PC의 [설정 이사·내보내기]에서 [이사 파일 만들기]로 만든 파일을 골라 주세요.'):e;}
  const {id,preview:p}=got;
  box.innerHTML=`<div class="notice"><b>${escape(new Date(p.createdAt).toLocaleString('ko-KR'))}에 만든 기록이에요</b><p>청취자 ${num(p.users)}명 · 통장 잔액 합계 ${num(p.balance)}스푼 · 기록 ${num(p.records)}건</p><p class="muted">시작한 뒤 "스푼 연결"을 다시 눌러 주세요. 키우기 사이트를 쓰셨다면 예전 PC는 더 켜지 말고, 먼치킨 챗봇에 "PC 옮겼어요"라고 알려 주시면 사이트 캐릭터를 새 PC로 넘겨 드려요.</p><button id="move-in-start" type="button" class="primary">이 기록으로 시작</button></div>`;
  $('#move-in-start').onclick=async()=>{const b=$('#move-in-start');b.disabled=true;try{await api('backups/restore',{id,fingerprint:p.fingerprint});await refreshStatus();await home();toast('예전 PC의 기록으로 시작했어요. "스푼 연결"을 다시 눌러 주세요.');}catch(e){toast(e.message);if(b.isConnected)b.disabled=false;}};
 }catch(e){box.innerHTML='';toast(e.message);}
}
async function freshSetup(){
 const button=$('#fresh-setup');if(!button||button.disabled)return;
 button.disabled=true;let full=false;try{full=await importProbe===true;}catch{}if(!button.isConnected)return;button.disabled=false;
 const note=full?(isBot()?'에디봇의 통장 잔액 기록은 새로 시작한 뒤에는':'에디봇의 통장 잔액·산책 기록은 새로 시작한 뒤에는')+' 옮길 수 없어요. 옮기려면 취소하고 "예전에 다른 봇 프로그램을 쓰셨나요?"를 열어 주세요.':$('#migrate-preview')?'에디봇·ZIZI 기록은 나중에도 가져올 수 있어요.':'';
 const answer=await ask({title:'새 기록으로 시작할까요?',text:'빈 통장과 기본 설정으로 시작해요.'+(note?'\n'+note:''),buttons:[{key:'ok',label:'새로 시작',primary:true},{key:'cancel',label:'취소'}]});
 if(answer!=='ok'||!button.isConnected)return;
 button.disabled=true;
 try{await api('setup',{mode:'fresh'});await refreshStatus();await home();toast('새 기록을 만들었어요.');}catch(e){toast(e.message);if(button.isConnected)button.disabled=false;}
}
async function showGiftReview(current){
 const box=$('#gift-review');
 if(!box||typeof BUILD_INFO==='undefined'||!['bot','studio'].includes(BUILD_INFO?.features?.program||BUILD_INFO?.program))return;
 try{
  const {rows}=await api('gift-review');
  if(!current())return;
  box.hidden=!rows.length;
  box.replaceChildren(...giftReviewList(document,rows,async(g,duplicate,candidate)=>{
   const {receipt,source,liveId}=g;
   try{
    await api('gift-review',{receipt,source,liveId,duplicate,candidate});
    toast(duplicate?'이미 적립한 후원으로 표시했어요.':'후원을 적립했어요.');
   }finally{if(current())$('#balance-refresh').click();}
  },toast));
 }catch(e){if(current())toast(e.message);}
}
async function bank(isCurrent){
 $('#content').innerHTML=head(names.bank,'청취자가 스푼을 후원하면 통장에 바로 들어가요. <span id="bank-direct-head">청취자는 그 스푼으로 바로 <code>!메뉴판</code>(<code>!메뉴 번호 [개수]</code>) · <code>!룰렛</code> · <code>!실드 +100</code> 을 쓸 수 있어요.</span> 잔액은 <code>!내통장</code>.')+'<div class="tabs"><button id="balances-tab" class="active">청취자 잔액</button><button id="menus-tab">메뉴판 편집</button><button id="bank-settings-tab">통장 설정</button><button id="ledger-tab">거래 내역</button></div><div id="bank-body"></div>';
 $('#ledger-tab').onclick=()=>tools.show('ledger');
 const open=async view=>{const before=bankViewId;try{await bankView(view,isCurrent);}catch(e){if(isCurrent()&&bankViewId===before+1)toast(e.message);}};$('#balances-tab').onclick=()=>open('balances');$('#menus-tab').onclick=()=>open('menus');$('#bank-settings-tab').onclick=()=>open('settings');void refreshBankHead(isCurrent);await open('balances');
}
// 머리말의 "청취자가 그 스푼으로 바로 쓰는 명령"을 저장된 스위치대로(2026-11-11 — bank-direct-ui.js). 못 읽으면(예전 엔진) 처음 글 그대로.
async function refreshBankHead(isCurrent){try{const view=await api('bank/direct'),box=$('#bank-direct-head');if(isCurrent()&&box)box.innerHTML=directHeadHtml(view,escape);}catch{}}
let bankDirect={roulette:null,view:null};
async function bankView(view,isCurrent){if(!isCurrent())return;if(dirty&&!(await leaveGuard()))return;if(!isCurrent())return;dirty=false;clearTimeout(bankView.debounce);const viewId=++bankViewId,target=$('#bank-body'),current=()=>isCurrent()&&viewId===bankViewId&&target.isConnected;target.oninput=null;target.innerHTML='<p class="muted">불러오는 중이에요.</p>';for(const [id,value]of [['balances-tab','balances'],['menus-tab','menus'],['bank-settings-tab','settings']])$('#'+id).classList.toggle('active',value===view);
 if(view==='balances'){
  listPage=1;balanceSeen='';balanceRows=[];$('#bank-body').innerHTML='<section id="gift-review" class="panel" hidden></section><section class="panel bank-balances"><div class="panel-head"><h2>청취자별 통장 잔액</h2><p id="balance-stats" class="stat-line" role="status"></p></div><p id="balance-wipe" class="notice" hidden>당일에 안 쓴 스푼 지우기가 켜져 있어요 — 방송 날이 바뀌면 남은 스푼이 지워져요</p><div class="toolbar"><input id="balance-search" aria-label="청취자 검색" type="search" placeholder="닉네임 또는 jl 번호 검색"><select id="balance-sort" aria-label="잔액 정렬"><option value="balance">잔액 많은 순</option><option value="name">닉네임 순</option><option value="donated">누적 후원 순</option></select><label><input id="balance-positive" type="checkbox">잔액 있는 청취자만</label><button id="balance-refresh" type="button">새로고침</button></div><div id="balance-list"></div></section>';
  for(const id of ['balance-search','balance-sort','balance-positive'])$('#'+id).oninput=()=>{listPage=1;clearTimeout(bankView.debounce);bankView.debounce=setTimeout(()=>loadBalances(),150);};const refresh=()=>{void showGiftReview(current);return loadBalances();};
  $('#balance-refresh').onclick=refresh;await refresh();
 }else{
  const menuData=view==='menus'&&target.closest?.('#bot-bank')?
   await Promise.all([api('modules/bank'),api('modules/roulette'),api('settings?view=bot-bank')]):null;
  const response=menuData?menuData[0]:await api('modules/bank');if(!current())return;
  if(view==='menus'){
   const roulette=menuData?menuData[1]:await api('modules/roulette');if(!current())return;
   const core=menuData?menuData[2]:await api('settings');if(!current())return;
   const nextRoulettes=JSON.parse(roulette.config.rouletteDefinitions||'[]'),nextMenus=JSON.parse(response.config.menuDefinitions||'[]');loaded=response;bankRoulettes=nextRoulettes;bankFundings=core.settings.fundings||[];menus=nextMenus;$('#bank-body').innerHTML='<section class="panel"><div class="panel-head"><h2>청취자 메뉴판</h2><button id="add-menu">+ 메뉴 추가</button></div><p class="muted bd-pointer">메뉴 없이 채팅에서 바로 쓰는 <code>!룰렛</code> · <code>!실드</code> · <code>!펀딩</code> 은 <b>통장 설정</b> 탭의 "청취자가 통장으로 바로 쓰기"에서 켜고 꺼요. <button type="button" class="small" id="to-bank-direct">바로 쓰기 설정 열기</button></p><div id="menus"></div></section>'+saveBar();renderMenus();$('#to-bank-direct').onclick=()=>$('#bank-settings-tab').click();$('#add-menu').onclick=()=>{collectMenus();menus.push({id:'menu_'+crypto.randomUUID(),name:'새 메뉴',price:100,type:'reaction',amount:1,description:'',enabled:true});changed();renderMenus();};$('#save').onclick=async()=>{collectMenus();await saveModule('bank',{...loaded.config,menuDefinitions:JSON.stringify(menus)});};}else{
   // 청취자가 통장으로 바로 쓰기(2026-11-11): 룰렛 칸은 룰렛 설정(bankSpinEnabled)에, 미리 보기는 엔진이 계산한 것(못 읽으면 그 칸·줄만 뺀다)
   const [roulette,view]=await Promise.all([api('modules/roulette').catch(()=>null),api('bank/direct').catch(()=>null)]);if(!current())return;
   loaded=response;bankDirect={roulette,view};renderBankSettings();}}
}

function renderBankSettings(){
 // 모듈이 준 이름표 가운데 개발자 말투인 것만 화면에서 바꾼다(모듈 코드는 그대로)
 const LABEL={djTags:'DJ·매니저 jl 번호 (쉼표로 나눠 적어요)',enabled:'통장 쓰기',donationNotice:'후원이 들어오면 채팅으로 알리기'};
 // 청취자가 통장으로 바로 쓰기 칸(bank-direct-ui.js)이 그리는 설정은 아래 "세부 설정"에 다시 넣지 않는다
 // 멤버 등급 목록(tierDefinitions — 아래 등급 표)과 예전 4칸 키(되돌릴 때를 위해 지우지 않고 남겨 둔다)도 "세부 설정"에 보이지 않는다
 const used=new Set(['menuDefinitions','directShield','directFunding','fundingMinus','tierDefinitions',
  'silverThreshold','goldThreshold','diamondThreshold','blackThreshold','silverRate','goldRate','diamondRate','blackRate','silverEnabled','goldEnabled','diamondEnabled','blackEnabled']),item=key=>{used.add(key);const spec=loaded.schema.find(s=>s.key===key);return spec?field(LABEL[key]?{...spec,label:LABEL[key]}:spec,loaded.config[key]):'';};
 // 멤버 등급·이자 켜고 끄기(2026-10-08): 등급 이름 보이기·주간 이자 스위치 + 등급 줄마다 "사용"
 // 등급 표(2026-11-22, bank-tiers.js): 줄마다 사용·이모지·이름·시작 잔액·주간 이율·[지우기], 표 아래 [+ 등급 추가] — 메뉴판 표처럼 저장해야 적용되고 지우면 되돌리기 알림
 const basic=item('enabled')+item('donationNotice'),tierSwitches=item('vipEnabled')+item('interestEnabled')+item('dailyWipe'),admin=item('djTags');
 let tiers=tierRows(loaded.config);
 const extra=loaded.schema.filter(s=>!used.has(s.key)&&!/Port$|^bridgePort$|^donationInputMode$/.test(s.key)).map(s=>field(s,loaded.config[s.key])).join('');
 $('#bank-body').innerHTML=directPanelHtml({config:loaded.config,roulette:bankDirect.roulette,view:bankDirect.view})+'<section class="panel bank-settings"><h2>기본 동작</h2><p class="muted">후원 스푼은 통장에 저절로 들어가요. 청취자는 !메뉴판으로 보고 !메뉴 번호 [개수]로 사요. 예: !메뉴 1 10</p><div class="bank-switches">'+basic+'</div></section><section class="panel bank-settings"><h2>멤버 등급 · 주간 이자</h2><div class="bank-switches">'+tierSwitches+'</div><p class="muted">줄마다 등급의 이모지·이름, 시작 잔액, 주간 이율을 정해요. 이모지와 이름은 채팅에 그대로 나와요. "멤버 등급 쓰기"를 끄면 채팅에 등급 이름이 나오지 않아요(이자는 아래 잔액대로 계속). "주간 이자 쓰기"를 켜 두면 청취자는 통장에 스푼이 있을 때 한 주(월요일 0시부터)에 한 번 !이자받기로 잔액 × 이율만큼 받아요. 끄면 !이자받기도 쉬어요. 줄의 "사용"을 끄면 그 등급을 건너뛰어요. "당일에 안 쓴 스푼 지우기"를 켜면 채팅에 등급·이자가 나오지 않고 이자도 쉬어요. 저장하면 시작 잔액이 낮은 등급부터 차례로 정리돼요. 이모지는 Windows 키 + . 로 넣어요.</p><div id="bank-tiers"></div><div class="bank-tier-add"><button type="button" id="add-tier">+ 등급 추가</button></div></section><section class="panel bank-settings"><h2>관리자 설정</h2><div class="form-grid">'+admin+'</div>'+(isBot()?'<p class="muted">'+escape(OPEN_TAG_NOTE)+'</p>':'')+(extra?'<details><summary>세부 설정</summary><div class="form-grid">'+extra+'</div></details>':'')+'</section>'+saveBar();
 wireDirectPanel($('#bank-body'),bankDirect.view);
 // 등급 표: 줄을 더하거나 지우기 전에 지금 적은 칸을 모은다(collectTiers). 지운 줄은 알림의 [되돌리기]로 제자리에 돌아온다(메뉴판과 같다).
 //  지운 뒤 키보드 초점은 다음 줄의 [지우기](없으면 [+ 등급 추가]). 이름을 고치면 그 줄 [지우기]의 이름표("새싹 등급 지우기")도 따라간다.
 const tierBox=$('#bank-tiers'),paintTiers=()=>{
  tierBox.innerHTML=tierTableHtml(tiers);
  tierBox.querySelectorAll('[data-tier-remove]').forEach(b=>b.onclick=()=>{tiers=collectTiers(tierBox);const i=+b.dataset.tierRemove,[gone]=tiers.splice(i,1);changed();paintTiers();focusAfterRemove(tierBox,i,$('#add-tier'));toast(`${gone.name?`"${gone.name}" `:''}등급을 지웠어요. 저장해야 적용돼요.`,{label:'되돌리기',run:()=>{if(!tierBox.isConnected)return;tiers=collectTiers(tierBox);tiers.splice(Math.min(i,tiers.length),0,gone);changed();paintTiers();}});});
 };
 tierBox.oninput=e=>{const el=e.target,row=el.dataset?.tier==='name'&&el.closest('[data-tier-row]');if(row)row.querySelector('[data-tier-remove]')?.setAttribute('aria-label',removeLabel(el.value,+row.dataset.tierRow+1));};
 paintTiers();
 $('#add-tier').onclick=()=>{tiers=collectTiers(tierBox);tiers.push(newTier(tiers));changed();paintTiers();tierBox.querySelector('tbody tr:last-child [data-tier="name"]')?.focus();};
 // 저장: 통장 설정(바로 쓰기의 실드·펀딩·마이너스 칸 포함). 룰렛 바로 쓰기를 바꿨으면 룰렛 설정(bankSpinEnabled — 룰렛 화면 "통장으로 돌리기"와 같은 칸)에 먼저 쓴다.
 $('#bank-body').oninput=changed;$('#save').onclick=async()=>{
  const button=$('#save');if(!button||button.disabled)return;
  const config={...loaded.config};$('#bank-body').querySelectorAll('[data-field]').forEach(e=>config[e.dataset.field]=e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value):e.value);
  // 등급 표 → 멤버 등급 목록 글: 시작 잔액이 낮은 줄부터 정리해(번호는 줄과 함께) 표도 그 차례로 다시 그린 뒤 저장한다
  //  (아래·중간 등급을 맨 아래 줄에 적어도 막히지 않게 · 저장이 막혀도 "n번째" 가 보이는 표와 맞게). 예전 4칸 키는 남기고,
  //  기본 4칸(silver·gold·diamond·black)의 시작 잔액·이율·켜짐은 예전 키에도 적는다 — 예전 키 차례가 지켜질 때만(되돌리기 안전, legacyTierKeys).
  tiers=sortTiers(collectTiers(tierBox));paintTiers();
  Object.assign(config,legacyTierKeys(tiers,config));
  config.tierDefinitions=JSON.stringify(tiers);
  const spin=$('#bd-roulette'),priceEl=$('#bd-roulette-price'),doc=bankDirect.roulette;
  // 룰렛 1회 값(bankSpinPrice — 룰렛 화면 "1회에 빼는 통장 스푼"과 같은 칸)도 바뀌었으면 함께 룰렛 설정에 쓴다
  const price=priceEl?Number(priceEl.value):null;
  if(priceEl&&!(Number.isInteger(price)&&price>=1&&price<=1000000)){const s=$('#save-status');if(s)s.textContent=SAVE_TEXT.failed('룰렛 1회 값은 1~1,000,000 사이의 정수로 적어 주세요');priceEl.focus();return;}
  const priceChanged=priceEl&&doc?.config&&price!==Math.max(1,Math.floor(Number(doc.config.bankSpinPrice)||30));
  if(spin&&doc?.config&&(spin.checked!==(doc.config.bankSpinEnabled!==false)||priceChanged)){
   const next={...doc.config,bankSpinEnabled:spin.checked,...(priceChanged?{bankSpinPrice:price}:{})};
   try{const r=await api('modules/roulette',{config:next,revision:doc.revision});doc.config=next;doc.revision=r.revision;}
   catch(e){const s=$('#save-status');if(s)s.textContent=SAVE_TEXT.failed(e.message);toast('룰렛 바로 쓰기를 저장하지 못했어요: '+e.message);return;}
  }
  await saveModule('bank',config);void refreshBankHead(()=>page==='bank');
 };
}

// 청취자 잔액 목록. 5초마다 다시 읽지 않는다: 창으로 돌아왔을 때·수정한 뒤·찾기·"새로고침"에만 읽는다.
// auto(창으로 돌아왔을 때): 바뀐 것이 없거나, 표 위에 마우스가 있거나, 수정 칸을 열어 두었으면 그대로 둔다(보던 줄이 움직이지 않게).
let balanceSeen='',balanceRows=[],balanceQueue=[],balanceLoading=0;
// 통장 목록에서 지우기(2026-10-04 사용자: 선택 삭제·전체 삭제): 고른 청취자(쪽을 넘겨도 기억). 지우면 비운다.
const balancePicked=new Set();
function paintBalancePick(){const n=balancePicked.size,label=$('#balance-picked'),b=$('#balance-remove-picked');if(label)label.textContent=n?`${num(n)}명 골랐어요`:'지울 청취자를 골라 주세요';if(b)b.disabled=!n;}
function askBalanceRemove(all,total){
 const box=$('#balance-remove-confirm');if(!box)return;const n=all?total:balancePicked.size;if(!n)return;
 box.innerHTML=`<b>${all?`전체 ${num(n)}명`:`고른 ${num(n)}명`}의 통장 기록을 지워요.</b><p class="muted">잔액·포인트·거래 내역·메뉴 구매가 지워져요. 애청지수·룰렛권${isBot()?'·키우기':'·산책'} 같은 다른 기록은 남아요. 지우기 전에 통장 백업을 한 벌 만들어 둬요. 청취자가 지워 달라고 했다면 이름을 눌러 청취자 카드의 "이 청취자 기록 모두 지우기"를 써 주세요.</p><label class="field"><span>확인하려면 <b>"지우기"</b>를 적어 주세요</span><input id="balance-remove-word" autocomplete="off" maxlength="10"></label><div class="toolbar"><button type="button" class="danger" id="balance-remove-go" disabled>지우기</button><button type="button" id="balance-remove-cancel">그만두기</button></div>`;
 box.hidden=false;const word=$('#balance-remove-word'),go=$('#balance-remove-go');word.focus();
 word.oninput=()=>{go.disabled=word.value.trim()!=='지우기';};
 $('#balance-remove-cancel').onclick=()=>{box.hidden=true;box.innerHTML='';};
 go.onclick=async()=>{go.disabled=true;try{const r=await api('balances/remove',{ids:all?[]:[...balancePicked],all,confirm:word.value.trim()});balancePicked.clear();box.hidden=true;box.innerHTML='';toast(`통장 기록 ${num(r.removed||0)}명을 지웠어요.`);listPage=1;await loadBalances();}catch(e){toast(e.message);go.disabled=false;}};
}
async function loadBalances({auto=false}={}){
 const container=$('#balance-list');if(!container||(auto&&balanceLoading))return;
 const serial=++loadSerial;balanceLoading++;
 try{
  const q=$('#balance-search').value,positive=$('#balance-positive').checked,query=new URLSearchParams({q:recordTagOf(q),sort:$('#balance-sort').value,positive:positive?'1':'0',page:listPage});
  const result=await api('balances?'+query);if(serial!==loadSerial||!container.isConnected)return;
  const seen=JSON.stringify(result);
  if(auto&&(seen===balanceSeen||container.matches(':hover')||$('#balance-edit')||$('#balance-remove-confirm')?.hidden===false))return;
  balanceSeen=seen;balanceRows=result.rows;listPage=result.page;
  // 당일에 안 쓴 스푼 지우기(통장 설정)가 켜져 있으면 안내 한 줄(2026-10-09)
  {const wipe=$('#balance-wipe');if(wipe)wipe.hidden=result.dailyWipe!==true;}
  $('#balance-stats').innerHTML=`<span>전체 <b>${num(result.totalUsers)}</b>명</span><span>잔액 합계 <b>${num(result.totalBalance)}</b>스푼</span>${q.trim()||positive?`<span>찾은 사람 <b>${num(result.total)}</b>명 · <b>${num(result.filteredBalance)}</b>스푼</span>`:''}<span>방송 실드 <b>${num(result.shieldCount??0)}</b>개</span>`;
  const who=u=>{const jl=/^jl-\d+$/.test(u.id);return `<button type="button" class="listener-link" data-listener="${escape(u.id)}">${escape(u.nickname||u.id)}</button>${lidHtml(u.id,{escape})}${jl?'<span class="pill">새 기록</span>':''}`;};
  container.innerHTML=result.rows.length?`<div class="table-wrap bank-table"><table><thead><tr><th class="pick"><input type="checkbox" id="balance-all" aria-label="이 쪽 청취자 모두 고르기"${result.rows.every(u=>balancePicked.has(u.id))?' checked':''}></th><th>청취자</th><th class="numeric">잔액 (스푼)</th><th class="numeric">누적 후원</th><th>등급</th><th>마지막 변경</th><th><span class="sr-only">잔액 수정</span></th></tr></thead><tbody>${result.rows.map((u,i)=>`<tr data-balance-row="${i}"><td class="pick"><input type="checkbox" data-balance-pick="${escape(u.id)}" aria-label="${escape(u.nickname||u.id)} 고르기"${balancePicked.has(u.id)?' checked':''}></td><td class="who">${who(u)}</td><td class="numeric" data-col="balance" data-label="잔액">${num(u.balance)}</td><td class="numeric" data-col="donated" data-label="누적 후원">${num(u.donated)}</td><td data-col="tier" data-label="등급"><span class="pill">${escape(u.tier)}</span></td><td class="muted" data-col="updated" data-label="마지막 변경">${escape(shortDate(u.updatedAt))}</td><td class="edit"><button type="button" class="small" data-balance-edit="${i}">수정</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="empty mk-art mk-art-rest">찾는 청취자가 없어요.</p>';
  container.querySelectorAll('[data-balance-edit]').forEach(b=>b.onclick=()=>editBalance(result.rows[Number(b.dataset.balanceEdit)]));
  // 고르기·지우기 줄(표 위 — 고르고 나서 내리지 않아도 보인다): 선택 삭제 · 모두 지우기(전체 청취자). 확인 칸은 그 아래에 열린다.
  if(result.totalUsers){container.insertAdjacentHTML('afterbegin',`<div class="balance-remove toolbar"><span id="balance-picked" class="muted"></span><button type="button" id="balance-remove-picked" disabled>선택한 청취자 통장 지우기</button><button type="button" id="balance-remove-all">통장 모두 지우기</button></div><div id="balance-remove-confirm" class="balance-remove-confirm" hidden></div>`);
   container.querySelectorAll('[data-balance-pick]').forEach(c=>c.onchange=()=>{if(c.checked)balancePicked.add(c.dataset.balancePick);else balancePicked.delete(c.dataset.balancePick);const all=$('#balance-all');if(all)all.checked=result.rows.every(u=>balancePicked.has(u.id));paintBalancePick();});
   const all=$('#balance-all');if(all)all.onchange=()=>{for(const u of result.rows){if(all.checked)balancePicked.add(u.id);else balancePicked.delete(u.id);}container.querySelectorAll('[data-balance-pick]').forEach(c=>c.checked=all.checked);paintBalancePick();};
   $('#balance-remove-picked').onclick=()=>askBalanceRemove(false,0);$('#balance-remove-all').onclick=()=>askBalanceRemove(true,result.totalUsers);paintBalancePick();}
  container.querySelectorAll('[data-listener]').forEach(b=>b.onclick=()=>void openListenerCard({api,toast,tag:b.dataset.listener,navigate,onChange:()=>void loadBalances()}));
  if(result.pages>1){container.insertAdjacentHTML('beforeend',`<div class="pager"><span>${result.page} / ${result.pages}쪽 · ${num(result.total)}명</span><div><button id="balance-prev" type="button" ${result.page<=1?'disabled':''}>이전</button><button id="balance-next" type="button" ${result.page>=result.pages?'disabled':''}>다음</button></div></div>`);$('#balance-prev').onclick=()=>{listPage--;void loadBalances();};$('#balance-next').onclick=()=>{listPage++;void loadBalances();};}
 }catch(e){if(!auto&&serial===loadSerial&&container.isConnected)toast(e.message);}
 finally{balanceLoading--;}
}
// 통장 잔액 직접 수정: 더하기·빼기·이 값으로 맞추기. 기록 잇기 전에 다른 번호로 쌓인 후원처럼 빠진 금액을 DJ가 옮겨 줄 때 쓴다.
// 누른 줄 바로 아래에 수정 칸이 열린다. 저장은 두 번 눌러야 된다(한 번 누르면 무엇이 바뀌는지 보여 준다). 바꾼 내용은 거래 내역에 'DJ·매니저 조정'(메모 포함)으로 남는다.
// preset = {mode, amount, memo}: 다른 화면(junApp.editBalance)이 미리 채워서 여는 값.
const BALANCE_MEMOS=['잇기 전에 받은 후원','이벤트 보상','잘못 들어간 것 고침'];
function editBalance(u,preset=null,inline=null){
 const list=inline?.root||$('#balance-list');if(!list||!u)return;
 list.querySelector('.balance-edit-row')?.remove();
 const row=list.querySelector(`[data-balance-row="${balanceRows.indexOf(u)}"]`);if(!row&&!inline)return;
 const holder=document.createElement('tr');holder.className='balance-edit-row';
 holder.innerHTML=`<td colspan="6"><div class="balance-edit" id="balance-edit"><div class="be-head"><span><b>${escape(u.nickname||u.id)}</b> <span class="id">${escape(u.id)}</span> · 지금 <b>${num(u.balance)}</b>스푼${!inline&&balanceQueue.length>1?` · <span class="muted">이어서 ${num(balanceQueue.length-1)}건 더 있어요</span>`:''}</span><button id="be-close" type="button" class="small">닫기</button></div>
 <div class="be-row"><select id="be-mode" aria-label="수정 방법"><option value="add">더하기 (+)</option><option value="sub">빼기 (−)</option><option value="set">이 값으로 맞추기</option></select><input id="be-amount" type="number" min="0" max="1000000000" step="1" inputmode="numeric" placeholder="스푼" aria-label="스푼 수"><input id="be-memo" type="text" maxlength="100" placeholder="메모 (거래 내역에 남아요)" aria-label="메모"></div>
 <div class="be-foot">${BALANCE_MEMOS.map(m=>`<button type="button" class="small" data-be-memo="${escape(m)}">${escape(m)}</button>`).join('')}<button id="be-save" class="primary" type="button">저장</button></div>
 <p id="be-preview" class="muted" role="status"></p></div></td>`;
 if(inline)list.append(holder);else row.after(holder);
 const mode=$('#be-mode'),amount=$('#be-amount'),memo=$('#be-memo'),preview=$('#be-preview'),save=$('#be-save'),before=Number(u.balance)||0;
 if(preset){if(['add','sub','set'].includes(preset.mode))mode.value=preset.mode;if(Number.isSafeInteger(Number(preset.amount))&&Number(preset.amount)>=0)amount.value=String(Number(preset.amount));if(preset.memo)memo.value=String(preset.memo).slice(0,100);}
 const after=()=>{const n=Number(amount.value);if(amount.value===''||!Number.isSafeInteger(n)||n<0||n>1e9)return null;return mode.value==='add'?before+n:mode.value==='sub'?Math.max(0,before-n):n;};
 let armed=0;
 // 적기 전에는 아무 글도 없다. 적으면 바뀌는 금액을 보여 준다.
 const paint=()=>{armed=0;save.textContent='저장';const a=after();preview.textContent=amount.value===''?'':a===null?'스푼 수를 0부터 10억까지의 정수로 적어 주세요.':`${num(before)} → ${num(a)}스푼`+(mode.value==='sub'&&before-Number(amount.value)<0?' (0 아래로는 내려가지 않아요)':'');};
 mode.oninput=paint;amount.oninput=paint;memo.oninput=()=>{if(armed)paint();};paint();amount.focus();
 holder.querySelectorAll('[data-be-memo]').forEach(b=>b.onclick=()=>{memo.value=b.dataset.beMemo;if(armed)paint();});
 $('#be-close').onclick=()=>{if(inline)return inline.close();balanceQueue=[];holder.remove();};
 save.onclick=async()=>{
  if(inline?.valid&&!inline.valid(u.id))return toast('청취자를 다시 선택해 주세요.');
  const a=after();if(a===null){toast('스푼 수를 확인해 주세요.');amount.focus();return;}
  if(mode.value!=='set'&&Number(amount.value)===0){toast('0보다 큰 스푼 수를 적어 주세요.');amount.focus();return;}
  if(a===before){toast('바뀌는 금액이 없어요.');return;}
  if(Date.now()>=armed){armed=Date.now()+5000;save.textContent='한 번 더 눌러 저장';preview.textContent=`${u.nickname||u.id}(${u.id}) 통장을 ${num(before)} → ${num(a)}스푼으로 바꿔요. 한 번 더 누르면 저장해요.`;setTimeout(()=>{if(armed&&Date.now()>=armed&&save.isConnected&&!save.disabled)paint();},5100);return;}
  armed=0;save.disabled=true;inline?.saving?.(true);
  try{const r=await api('balances/adjust',{id:u.id,mode:mode.value,amount:Number(amount.value),memo:$('#be-memo').value,expected:before});toast(`${r.nickname} 통장을 ${num(r.before)} → ${num(r.after)}스푼으로 바꿨어요.`);holder.remove();if(inline)return inline.done();if(balanceQueue[0]?.id===u.id)balanceQueue.shift();if(balanceQueue.length)await openQueued();else await loadBalances();}
  catch(e){toast(e.message);save.disabled=false;save.textContent='저장';}
  finally{inline?.saving?.(false);}
 };
}
// junApp.editBalance([{id,mode,amount,memo}…]): 통장 › 청취자 잔액으로 가서 첫 사람의 수정 칸을 미리 채워 연다. 저장하면 다음 사람을 연다(저장은 DJ가 직접 한다).
async function openQueued(){
 while(balanceQueue.length){
  const item=balanceQueue[0],search=$('#balance-search');if(!search)return false;
  search.value=item.id;$('#balance-positive').checked=false;
  let found=null;
  // 같은 글이 든 다른 번호(jl-2 → jl-20 …)에 밀려 뒤쪽에 있을 수 있어 다섯 쪽까지 본다(서버가 마지막 쪽으로 되돌리면 그만둔다).
  for(let p=1;p<=5;p++){listPage=p;await loadBalances();if(!$('#balance-list'))return false;found=balanceRows.find(u=>u.id===item.id)||null;if(found||listPage<p||!balanceRows.length)break;}
  if(found){editBalance(found,item);return true;}
  toast(`통장 기록이 없는 청취자예요: ${item.id}`);balanceQueue.shift();
 }
 return false;
}
async function editBalances(list){
 const queue=(Array.isArray(list)?list:[list]).filter(x=>x&&typeof x.id==='string'&&x.id).map(x=>({id:x.id,mode:x.mode,amount:x.amount,memo:x.memo}));
 if(!queue.length)return false;
 await navigate('bank',{kind:'balances'});if(page!=='bank'||!$('#balance-search'))return false;
 balanceQueue=queue;return openQueued();
}
function menuTargetOptions(items,value,{placeholder='',missing,label}){
 const selected=String(value??''),exists=items.some(item=>String(item.id)===selected);
 let options=placeholder?`<option value="" ${selected===''?'selected':''}>${escape(placeholder)}</option>`:'';
 if(selected&&!exists)options+=`<option value="${escape(selected)}" selected>${escape(missing)}</option>`;
 return options+items.map(item=>`<option value="${escape(item.id)}" ${String(item.id)===selected?'selected':''}>${escape(label(item))}</option>`).join('');
}
// 메뉴판 표: "사용"은 번호 바로 옆, "관리"(위로·지우기)는 오른쪽 끝에 붙어 있어 좁은 창에서도 옆으로 밀지 않고 누를 수 있다.
// 2026-10-09 룰렛 지우기: 룰렛이 하나도 없으면 '룰렛권' 종류를 고를 수 없게(이미 고른 메뉴는 남겨 보인다), 지운 룰렛을 가리키는 메뉴는 "지운 룰렛"으로 보인다(청취자에게는 빠진다 — 통장 모듈 activeMenus).
function renderMenus(){const types=[['reaction','일반·리액션'],['roulette_ticket','룰렛권'],['shield_plus','실드 증가'],['shield_minus','실드 감소'],['funding_plus','펀딩 추가'],['funding_minus','펀딩 차감'],['edibot_lotto','복권']];$('#menus').innerHTML=menus.length?`<div class="table-wrap menu-table"><table><thead><tr><th class="mt-n">#</th><th class="mt-on">사용</th><th class="mt-name">메뉴 이름</th><th class="mt-price">스푼</th><th class="mt-reward">보상 종류 · 받는 곳</th><th class="mt-amount">수량</th><th class="mt-desc">설명</th><th class="mt-act">관리</th></tr></thead><tbody>${menus.map((m,i)=>`<tr data-menu-row="${i}"><td class="mt-n"><button type="button" class="menu-drag" draggable="true" data-menu-drag="${i}" aria-label="메뉴 ${i+1} 순서 이동" title="끌어서 옮기기 · Alt+위/아래 키">⠿</button><span>${i+1}</span></td><td class="mt-on"><input data-menu="enabled" aria-label="메뉴 ${i+1} 사용" type="checkbox" ${m.enabled!==false?'checked':''}></td><td><input data-menu="name" aria-label="메뉴 이름 ${i+1}" value="${escape(m.name)}"></td><td><input data-menu="price" aria-label="가격 ${i+1}" type="number" min="0" step="1" value="${escape(m.price)}"></td><td><div class="menu-reward"><select data-menu="type" aria-label="보상 종류 ${i+1}">${types.filter(([value])=>value!=='roulette_ticket'||bankRoulettes.length||m.type===value).map(([value,label])=>`<option value="${value}" ${m.type===value?'selected':''}>${label}</option>`).join('')}</select><label class="menu-target" ${m.type==='roulette_ticket'?'':'hidden'}><select data-menu="targetRouletteId" aria-label="지급 대상 룰렛 ${i+1}">${menuTargetOptions(bankRoulettes,m.targetRouletteId||'basic',{missing:'지운 룰렛 · 다시 골라 주세요(청취자에게 안 보여요)',label:r=>r.name+(r.active===false?' (중지)':'')})}</select></label><label class="menu-funding-target" ${(m.type||'reaction').startsWith('funding_')?'':'hidden'}><select data-menu="targetFundingId" aria-label="대상 펀딩 ${i+1}">${menuTargetOptions(bankFundings,m.targetFundingId||'',{placeholder:'펀딩 선택',missing:'없어진 펀딩 · 다시 골라 주세요',label:f=>f.title||f.name})}</select></label></div></td><td><input data-menu="amount" aria-label="지급 수량 ${i+1}" type="number" min="${m.type==='reaction'?0:1}" step="1" value="${escape(m.amount??1)}"></td><td><input data-menu="description" aria-label="설명 ${i+1}" value="${escape(m.description)}"></td><td class="mt-act"><button type="button" data-up="${i}" aria-label="메뉴 ${i+1} 위로" title="위로" ${!i?'disabled':''}>↑</button><button type="button" data-remove="${i}" aria-label="메뉴 ${i+1} 지우기">지우기</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="empty">아직 메뉴가 없어요. "+ 메뉴 추가"로 첫 메뉴를 만들어 보세요.</p>';$('#menus').oninput=event=>{changed();if(event.target.dataset.menu==='type'){const row=event.target.closest('[data-menu-row]');row.querySelector('.menu-target').hidden=event.target.value!=='roulette_ticket';row.querySelector('.menu-funding-target').hidden=!event.target.value.startsWith('funding_');row.querySelector('[data-menu=amount]').min=event.target.value==='reaction'?'0':'1';}};bindMenuReorder($('#menus'),{collect:collectMenus,move:(from,to)=>{const [item]=menus.splice(from,1);menus.splice(to,0,item);changed();renderMenus();}});document.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{collectMenus();const i=+b.dataset.up;[menus[i-1],menus[i]]=[menus[i],menus[i-1]];changed();renderMenus();});document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{collectMenus();const i=+b.dataset.remove,[gone]=menus.splice(i,1);changed();renderMenus();toast(`"${gone.name||'메뉴'}"를 지웠어요. 저장해야 메뉴판에서 빠져요.`,{label:'되돌리기',run:()=>{if(!$('#menus'))return;collectMenus();menus.splice(Math.min(i,menus.length),0,gone);changed();renderMenus();}});});}
function collectMenus(){document.querySelectorAll('[data-menu-row]').forEach(row=>{const m=menus[+row.dataset.menuRow];row.querySelectorAll('[data-menu]').forEach(e=>m[e.dataset.menu]=e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value):e.value);});menus.forEach((m,i)=>{m.order=i;if(m.type==='roulette_ticket'){m.targetRouletteId||='basic';m.targetRouletteName=bankRoulettes.find(r=>r.id===m.targetRouletteId)?.name||m.targetRouletteName||m.targetRouletteId;}});}
// 저장 줄: 바꾼 것이 있으면 강조색(data-dirty)으로 바뀐다. 글은 SAVE_TEXT(모든 설정 화면이 같은 말). Ctrl+S 가 이 단추를 누른다.
function saveBar(){return `<div class="save-bar" data-dirty="false"><span id="save-status" role="status">${SAVE_TEXT.idle}</span><button id="save" type="button" class="primary" title="저장 (Ctrl+S)">${SAVE_TEXT.button}</button></div>`;}
async function saveModule(key,config){
 const button=$('#save'),document=loaded;if(!button||button.disabled||!document)return;
 const controls=[...$('#content').querySelectorAll('button,input,select,textarea')],previous=controls.map(e=>e.disabled);controls.forEach(e=>e.disabled=true);
 try{const result=await api('modules/'+key,{config,revision:document.revision});if(button.isConnected&&loaded===document){document.config=config;document.revision=result.revision;dirty=false;for(const e of window.document.querySelectorAll('[data-private]'))e.dispatchEvent(new Event('private-saved'));$('#save-status').textContent=SAVE_TEXT.done;toast(SAVE_TEXT.done+'.');}}
 catch(e){if(button.isConnected){$('#save-status').textContent=SAVE_TEXT.failed(e.message);toast(e.message);}}finally{controls.forEach((e,i)=>e.disabled=previous[i]);}
}
function field(spec,value){const id='field-'+spec.key;let input;if(spec.type==='checkbox')input=`<input id="${id}" data-field="${escape(spec.key)}" type="checkbox" ${value?'checked':''}>`;else if(spec.type==='select')input=`<select id="${id}" data-field="${escape(spec.key)}">${(spec.options||[]).map(o=>{const v=typeof o==='object'?o.value:o,label=typeof o==='object'?o.label:({enhanced:'음양력·일진 참고 풀이',server:'기존 팬페이지 운세',bank:'통장 입금 후 메뉴 구매'})[o]||o;return `<option value="${escape(v)}" ${String(v)===String(value)?'selected':''}>${escape(label)}</option>`;}).join('')}</select>`;else if(spec.type==='textarea')input=`<textarea id="${id}" data-field="${escape(spec.key)}">${escape(value)}</textarea>`;else input=`<input id="${id}" data-field="${escape(spec.key)}" type="${/secret/i.test(spec.key)?'password':spec.type==='number'?'number':'text'}" ${/^dj(?:RealName|Birth)/i.test(spec.key)?'data-private="true"':''} value="${escape(value)}" ${spec.min!=null?`min="${spec.min}"`:''} ${spec.max!=null?`max="${spec.max}"`:''} step="any" autocomplete="off">`;return `<label class="field ${spec.type==='textarea'?'wide':spec.type==='checkbox'?'check':''}" for="${id}"><span>${escape(String(spec.label||spec.key).replace(/\bWON\s*/g,'').replace(/(^|[^가-힣A-Za-z0-9])원 (통장|룰렛|산책)/g,'$1$2'))}</span>${input}${spec.help?`<small>${escape(spec.help)}</small>`:''}</label>`;}
function renderFields(key,selector,omit=[]){const basic=[],advanced=[];for(const spec of loaded.schema){if(omit.includes(spec.key)||/Port$|^bridgePort$|^donationInputMode$/.test(spec.key))continue;(/url|secret|json|definitions|path/i.test(spec.key)||spec.type==='textarea'?advanced:basic).push(field(spec,loaded.config[spec.key]));}$(selector).innerHTML=`${loaded.lockedSecrets?.length?'<p class="notice">이 Windows 계정에서 비밀키를 열 수 없어 바깥 연결을 멈췄어요. 세부 설정에서 키를 다시 넣고 저장해 주세요.</p>':''}<section class="panel"><h2>기본 설정</h2><div class="form-grid" style="margin-top:13px">${basic.join('')}</div><details><summary>세부 설정 · 연결 정보</summary><div class="form-grid">${advanced.join('')}</div></details></section>${saveBar()}`;bindPrivateFields($(selector),changed);$(selector).oninput=changed;$('#save').onclick=()=>{const config={...loaded.config};document.querySelectorAll('[data-field]').forEach(e=>config[e.dataset.field]=e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value):e.value);saveModule(key,config);};}
async function modulePage(key,isCurrent){const response=await api('modules/'+key);if(!isCurrent())return;loaded=response;$('#content').innerHTML=head(names[key])+(key==='fortune'?fortuneForm():key==='sync'?'<div class="notice">스푼 운영 정책에 따라 후원 기록과 애청지수 순위는 보내지 않아요. 펀딩·실드만 보내요.</div>':'')+'<div id="module-form"></div>';renderFields(key,'#module-form');if(key==='fortune'){bindFortune();}}
// 운세 화면 머리글. 봇 프로그램에는 팬페이지 방식이 없어서 그 이야기를 하지 않는다.
function fortuneForm(){return '<section class="panel"><p>생년월일과 오늘의 일진을 참고한 재미용 운세예요. !방송운은 아래 설정의 DJ 실명·태어난 시간·태어난 곳(사는 곳)까지 쓰면 더 자세해져요. 청취자가 !궁합 980925 처럼 자기 생년월일을 치면 아래 DJ 정보로 오늘의 궁합을 봐 줘요. 채팅에는 DJ 스푼 닉네임만 나오고 실명·생년월일·태어난 시간·사는 곳은 나오지 않아요. 청취자 생년월일은 저장하지 않아요. 모두 먼치킨 안에서만 풀이해요.</p></section><section class="panel"><div class="panel-head"><div><h2>오늘의 운세 자세히 보기</h2><p class="muted">흐름·주의할 점·해 볼 일을 나눠 보여 줘요. 적은 생년월일은 저장하지 않아요.</p></div></div><div class="form-grid"><label class="field"><span>생년월일</span><input id="fortune-birth" placeholder="980925" inputmode="numeric" autocomplete="off"></label><label class="field"><span>달력 구분</span><select id="fortune-calendar"><option value="solar">양력</option><option value="lunar">음력 평달</option><option value="leap">음력 윤달</option></select></label><label class="field"><span>풀이 날짜</span><input id="fortune-date" type="date"></label></div><div class="toolbar"><button id="fortune-read" class="primary">풀이 보기</button><span class="muted">분야별 핵심은 바로 보이고, 계산 근거는 접혀 있어요.</span></div></section><div id="fortune-result"></div>';}
function bindFortune(){
 $('#fortune-date').value=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 $('#fortune-read').onclick=async()=>{
  const button=$('#fortune-read');button.disabled=true;
  try{
   const target=$('#fortune-result');
   const reading=await api('fortune',{birth:$('#fortune-birth').value,calendar:$('#fortune-calendar').value,date:$('#fortune-date').value});
   if(!target.isConnected)return;
   const topics=Object.values(reading.topics||{});
   const strongest=[...topics].sort((a,b)=>Number(b.score||0)-Number(a.score||0))[0];
   const cards=topics.map(topic=>`<section class="panel"><div class="panel-head"><h2>${topic.icon} ${escape(topic.label)}</h2><strong>${num(topic.score)}점</strong></div><h3>오늘 흐름</h3><p>${escape(topic.summary)}</p><h3>풀이 이유</h3><p>${escape(topic.detail)}</p><h3>주의할 점</h3><p>${escape(topic.caution)}</p><h3>오늘 해볼 것</h3><p>${escape(topic.action)}</p><details><summary>풀이 배경 보기</summary><p>${escape(topic.detail)}</p><p class="muted">${escape(topic.reason)}</p></details></section>`).join('');
   target.innerHTML=`<div class="evidence"><div><span>풀이 날짜</span><strong>${escape(reading.date)}</strong></div><div><span>전체 흐름</span><strong>${num(reading.overallScore)}점</strong></div><div><span>가장 좋은 분야</span><strong>${strongest?strongest.icon+' '+escape(strongest.label)+' '+num(strongest.score)+'점':'-'}</strong></div></div><section class="panel"><div class="panel-head"><h2>오늘의 큰 흐름 · ${escape(reading.themeTitle||'운세')}</h2><strong>${num(reading.overallScore)}점</strong></div><p>${escape(reading.plainBasis||reading.basis)}</p>${strongest?`<p><b>오늘 가장 먼저 해볼 일</b><br>${escape(strongest.action)}</p>`:''}</section><div class="reading-grid">${cards}</div><details class="panel"><summary>계산 기준과 한계 보기</summary><p class="muted">출생 기준 ${escape(reading.natal.day)} · ${reading.natal.polarity}${reading.natal.element} / 풀이 날짜 ${escape(reading.today.day)} · ${reading.today.polarity}${reading.today.element}</p><p>${escape(reading.technicalBasis||reading.context||'')}</p><p class="muted">${escape(reading.limits)}</p><p class="muted">${escape(reading.scoreBasis||'')}</p><p class="muted">${escape(reading.source)}</p></details>`;
  }catch(error){toast(error.message);}finally{button.disabled=false;}
 };
}
async function activity(isCurrent){return renderActivity({root:$('#content'),api,escape,num,head,toast,settings:()=>renderCoreEditor({key:'activitySettings',root:$('#content'),api,escape,head,saveBar,changed,toast,isCurrent,hostRanks:BUILD_INFO?.features?.spoonWebRank!==false,openOnly:BUILD_INFO?.features?.openOnly===true,onSaved:()=>{if(isCurrent())dirty=false;},onBack:()=>navigate('activity')})});}
// 봇 기능 화면. render 가 함수를 돌려주면 다른 화면으로 갈 때 부른다(실시간 갱신 멈추기).
// changed()·saved(): 화면이 저장하지 않은 변경을 알리면 다른 화면으로 갈 때 먼저 묻는다(저장하면 saved 로 푼다).
function featureOptions(root,isCurrent){return {plan:status.plan,preview,broadcastBusy:()=>!!(status.running||status.starting||status.stopping||status.connection?.liveId||botShell?.room?.liveId||window.top!==window.self&&window.top.junLiveBusy?.()),root,api,escape,num,head,toast,isCurrent,navigate,openListenerCard,changed:()=>{if(isCurrent())changed();},saved:()=>{if(isCurrent())dirty=false;}};}
async function featurePage(key,isCurrent,kind){const options=featureOptions($('#content'),isCurrent);if(key==='battle')options.section=kind;const stop=await FEATURE_PAGE_MAP[key].module.render(options);if(typeof stop==='function'){if(isCurrent())stopDashboard=stop;else stop();}if(isCurrent())hotkeyFirstNote(key);}
// 새 화면은 각 칸에 기존 편집기를 그대로 붙인다. 저장·확인과 이용권 검사는 기존 경로에서 한다.
async function renderSection(key,root,isCurrent,onPreview){
 const options=featureOptions(root,isCurrent);
 if(key==='flows')options.onPreview=onPreview;
 if(Object.hasOwn(FEATURE_PAGE_MAP,key)){
  const stop=await FEATURE_PAGE_MAP[key].module.render(options);
  if(isCurrent())hotkeyFirstNote(key);
  return stop;
 }
 if(key==='album')return renderAlbum(options);
 if(key==='manual')return renderManual(options);
 if(key==='quickdeck')return (await lazyQuickDeck()).renderQuickDeck(options);
 if(key==='sound'||key==='hotkeys')return corePage(key,isCurrent,root);
 if(key==='spoonlink')return renderSpoonLink({...options,review:REVIEW_BUILD,bot:BOT_PROGRAM,links:LINKS_OPEN});
 if(key==='phoneremote')return (await lazyPhoneRemote()).renderPhoneRemote(options);
 if(key==='device')return renderDevice(root,{head,tools,navigate});
 if(key==='contents')return renderContents(options);
 if(key==='toolbox')return renderToolbox(root,{head,toast});
 if(key==='access')return renderAccessAdmin(options);
 if(key==='checklist'){
  const paint=()=>{
   if(!isCurrent())return;
   root.innerHTML=setupHtml(setupSteps({imported:status.imported,spoon:botShell?.spoon||spoonState,room:botShell?.room}),escape,{again:true});
   for(const b of root.querySelectorAll('[data-step]'))b.onclick=()=>{
    if(b.dataset.step==='setup-close')return navigate('spoonlink');
    b.disabled=true;void runStep(b.dataset.step,{toast,navigate,after:async()=>{await botShell?.refresh();paint();}});
   };
  };
  paint();return;
 }
 if(key==='migration'){
  root.innerHTML=(newRecord()?MOVE_FOLD:'')+'<div id="migration-panel"></div>';
  $('#move-in')?.addEventListener('change',event=>void moveIn(event.target));
  await installMigration({root:root.querySelector('#migration-panel'),compact:status.imported,api,escape,num,toast,onDone:async()=>{await refreshStatus();if(isCurrent())await navigate('home');}});
 }
}
// 봇 기능 화면은 자기 "청취자가 쓰는 명령어" 칸이 있어서 아래 공용 "채팅 명령어 안내" 표를 붙이지 않는다(같은 명령어가 두 번 보이지 않게).
// 대신 같은 이름의 단축 명령어가 먼저 답하는 명령(status.hotkeyFirst)은 화면 위에 한 줄로 알린다. 미니게임·신청곡은 화면이 직접 알린다.
const OWN_CLASH_NOTE=new Set(['games','songs']);
function hotkeyFirstNote(key){const p=FEATURE_PAGE_MAP[key];if(!p||OWN_CLASH_NOTE.has(key))return;const features=key==='people'?[p.feature,'guard']:[p.feature],rows=(status?.hotkeyFirst||[]).filter(r=>features.includes(r.page));if(!rows.length)return;const note=document.createElement('div');note.className='notice';note.dataset.hotkeyFirst='';note.innerHTML=`단축 명령어 ${rows.map(r=>'<b>'+escape(r.name)+'</b>').join(' · ')} 는 이 기능의 명령어와 이름이 같아요. 지금은 단축 명령어가 먼저 답하고 이 기능의 명령은 답하지 않아요. 둘 중 하나의 이름을 바꿔 주세요.`;const anchor=$('#content .page-head');if(anchor)anchor.after(note);else $('#content').prepend(note);}
async function corePage(key,isCurrent,root=$('#content')){return renderCoreEditor({key,root,api,escape,head,saveBar,changed,toast,isCurrent,hostRanks:BUILD_INFO?.features?.spoonWebRank!==false,openOnly:BUILD_INFO?.features?.openOnly===true,plan:()=>status.plan,preview,records:isBot()&&!isEmbed()&&!globalThis.MUNCHKIN_WEB?openBotRecords:null,onSaved:()=>{if(isCurrent())dirty=false;}});}
// 메뉴 묶음(방송 중 · 봇 설정 · 청취자 · 프로그램)과 그 안의 순서는 shell-search.js 의 MENU_GROUPS 에 있다. 거기에 없는 봇 기능 화면은 자기 묶음 끝에 붙는다.
const groups=menuGroups();
for(const p of FEATURE_PAGES)if(groups[p.group]&&!groups[p.group].includes(p.key)&&!familyMember(p.key))groups[p.group].push(p.key);
// 심사용: 부계정 휴대폰 방송 봇·옛 팬페이지 동기화·사용 승인 메뉴는 없다(엔진·본체도 막는다). 다른 판은 그대로. 월간랭크는 2026-10-08 모든 판에서 뺐다.
// build-info 는 예전부터 있던 한 번의 요청(아래 '[data-page="access"]' 줄)으로만 받고 기다리지 않는다 → 개인용·배포용의 초기화 순서는 예전과 같다.
let BUILD_INFO={},REVIEW_BUILD=false;
// LINKS_OPEN: 기록 잇기가 열린 판인가(엔진 open-links 의 locked 가 아닐 때). 모르는 동안은 닫힌 것으로 본다(잠긴 판이면 스푼 API 봇 안내에서 기록 잇기를 말하지 않는다).
// 2026-10-08 밤부터 배포용도 열려 있다(record-links.mjs RECORD_LINKS_ALLOWED) — 잠그는 판이 다시 생기면 이 길을 쓴다.
let LINKS_OPEN=false;
// PAGES_TRIMMED: 판에 따라 메뉴를 지웠다(지운 화면으로 가려 하면 대시보드로). BOT_PROGRAM: 봇 프로그램(스푼 API 봇만, 송출 없음 — applyProgram 이 정한다).
let PAGES_TRIMMED=false,BOT_PROGRAM=false;
// 판마다 없는 메뉴. 봇 프로그램: 부계정 휴대폰 방송 봇·옛 팬페이지 동기화·이준 산책(2026-10-07 DJ 키우기로 바꿈 — 산책 기록 파일은 그대로 둔다). 봇 프로그램 심사용은 사용 승인도 없다.
// 추억앨범(BOT_ONLY_PAGES, 2026-11-05)·유용한 도구·인생게임(2026-11-28)은 봇 프로그램 개인용·배포용에만 있다 — 통합판·심사용(먼치킨 계정을 쓰지 않는다)은 지운다. 통합판은 그 밖에는 예전 그대로.
const REVIEW_HIDDEN_PAGES=['phonebot','sync','access'],BOT_HIDDEN_PAGES=['phonebot','sync','walk'],BOT_ONLY_PAGES=['album','battle','phoneremote','toolbox','life','quickdeck'];
// 휴대폰 웹(먼치킨.com/bot — 웹 봇 계획 5, 2026-12-07): PC 본체가 있어야 하는 화면도 숨긴다(휴대폰 방송 봇·리모컨·유용한 도구·추억앨범 관리·사용 승인 — 얇은 층 web-shim.js 가 MUNCHKIN_WEB 을 둔다)
//  12/7 밤 사용자 "모바일에선 못 쓰는것들 굳이 만들지마" · "방송상황판 만들필요도 없어 안 볼거아냐": 방송 상황판(휴대폰으로 방송하는 동안 안 봄)·효과음·TTS·효과음 상점(휴대폰 방송엔 소리가 없음)
const WEB_HIDDEN_PAGES=['phonebot','phoneremote','quickdeck','toolbox','album','access','sync','walk','board','sound','soundshop'];
// 이 PC(device — 설정 한 창, UIUX 고침 3)·모든 콘텐츠(play — 카드판, UIUX 고침 5)는 봇 프로그램(심사용 포함)에만. 통합판은 예전 그대로라 지운다.
function hiddenPages(info){if(info?.features?.program==='bot')return info?.flavor==='review'?[...BOT_HIDDEN_PAGES,'access',...BOT_ONLY_PAGES]:BOT_HIDDEN_PAGES;return info?.flavor==='review'?[...REVIEW_HIDDEN_PAGES,...BOT_ONLY_PAGES,'device','play']:[...BOT_ONLY_PAGES,'device','play'];}
// PC 숨김(hiddenPages — 그대로) + 휴대폰 웹이면 WEB_HIDDEN_PAGES 도
function isLiveEditor(program){return program==='studio'&&isEmbed();}
function hiddenPagesNow(info){if(isLiveEditor(info?.features?.program))return ['spoonlink','phonebot','sync','access','device','openlinks','play'];const base=hiddenPages(info);return globalThis.MUNCHKIN_WEB?[...new Set([...base,...WEB_HIDDEN_PAGES])]:base;}
// 추억앨범만 지운 판(통합판 개인용·배포용)은 보던 화면을 다시 그리지 않는다(그 화면을 보고 있었을 때만 대시보드로)
function applyBuildInfo(info){BUILD_INFO=info||{};if(info?.flavor==='review')REVIEW_BUILD=true;const hidden=hiddenPagesNow(info);if(!hidden.length||PAGES_TRIMMED)return;PAGES_TRIMMED=true;for(const k of hidden){delete names[k];document.querySelectorAll(`[data-page="${k}"]`).forEach(b=>b.remove());}paintPinned();const onlyBotPages=hidden.every(k=>BOT_ONLY_PAGES.includes(k)||k==='device'||k==='play');if(status&&(!Object.hasOwn(names,page)||(!dirty&&!onlyBotPages)))void navigate(Object.hasOwn(names,page)?page:'home');}
// 봇 프로그램: 송출 쪽으로 가는 길(← 방송 송출 · 채팅, 방송 보기)을 지우고 머리줄·채팅 칸·업데이트 칸을 붙인다(bot-shell.js).
// 지정 채팅 ☆는 봇 프로그램 자리(기록 주인 번호, jl-번호만)를 쓴다. 통합판은 예전 그대로(송출 창이 알려 준 계정).
// spoonState: 스푼 API 봇 상태(본체). landed: 처음 화면을 정했다(기록이 있고 스푼 API 봇이 켜져 있으면 방송 상황판으로 연다).
let newBot=null;
let botShell=null,spoonState=null,linksTab=null,landed=false,chatOnly=false;
const landing=()=>!newBot&&BOT_PROGRAM&&status?.imported&&spoonState?.linked&&spoonState?.enabled?'board':'home';
function settleLanding(){if(landed||!BOT_PROGRAM||!status||!spoonState)return;landed=true;if(page==='home'&&!dirty&&landing()==='board')void navigate('board');}
// 최초 박제판 일꾼(2026-10-27): 엔진은 그림을 그리지 못해 이 창이 배사 일을 그려 송출로 넘긴다(firstboard-agent.js). 본 창에서만(따로 띄운 창 ?page=… 은 아님).
function startBoardAgent(){if(chatOnly||/[?&]page=/.test(globalThis.location?.search||''))return;void import('./firstboard-agent.js').then(m=>m.startFirstBoardAgent({api})).catch(()=>{});}
// 시작 깜빡임 줄이기(2026-11-19 화이트 갤러리): 봇 프로그램은 build-info 를 받은 뒤에야 테마 층(wg-theme.css)이 붙어 켤 때 잠깐 예전 색이 보였다.
// → 지난번 program 을 localStorage 'jun-program' 에 적어 두고, 다음에 켤 때 이 파일을 읽자마자 표시(body[data-program])와 모양 파일을 미리 붙인다. build-info 가 오면 그 값으로 덮는다(못 받으면 그대로 둔다).
const rememberedProgram=()=>{try{return localStorage.getItem('jun-program');}catch{return null;}};
const WG_CSS=['/bot/v/0be74fb5aa11/wg-theme.css','/bot/v/0be74fb5aa11/wg-frame.css'];
function wgLink(){try{for(const href of WG_CSS){if(document.querySelector(`link[href="${href}"]`))continue;const link=document.createElement('link');link.rel='stylesheet';link.href=href;document.head.append(link);}}catch{/* 겉모양 파일을 못 붙여도 화면은 돌아야 한다 */}}
function earlyProgram(){if(rememberedProgram()!=='bot')return;document.body.dataset.program='bot';wgLink();}
function noteProgram(program){try{if(rememberedProgram()!==program)localStorage.setItem('jun-program',program);}catch{}}
earlyProgram();
function newBotHost(info){
 if(!globalThis.location||info?.features?.program!=='bot'||info.flavor==='review'||info.features?.review)return false;
 if(isEmbed())return false;
 return !initialPage&&!chatOnly&&!globalThis.MUNCHKIN_WEB&&!document.documentElement.hasAttribute('data-web')&&window.top===window.self;
}
function applyProgram(info){
 if(info)noteProgram(info.features?.program==='bot'?'bot':String(info.features?.program||'combined'));
 if(info?.features?.program!=='bot'){if(info&&!BOT_PROGRAM){delete document.body.dataset.program;for(const href of WG_CSS)document.querySelector(`link[href="${href}"]`)?.remove();}setFocusScope('web');startBoardAgent();return;}
 if(BOT_PROGRAM)return;BOT_PROGRAM=true;document.body.dataset.program='bot';if(typeof installSettingsNav==='function')installSettingsNav({root:$('#content'),names,navigate,getPage:()=>page});wgLink();setFocusScope('open',status?.ownerId);
 if(chatOnly)return;
 // 바로 버튼 F1~F8·오프닝/클로징 키(2026-12-12 대격변 묶음 3): 어느 화면에서든 받게 처음에 한 번(그 판에 바로 버튼 판이 있을 때만 일한다)
 void import('./quick-deck.js').then(m=>m.installQuickKeys({api,toast,navigate,has:()=>Object.hasOwn(names,'quickdeck')})).catch(()=>{});
 // 음성 명령(2026-12-12 대격변 묶음 8 — voice-ui.js): 본 창에서만 키를 받는다(따로 띄운 창이 같은 전역 키를 또 잡지 않게). 실험실에서 켜야 일한다.
 if(!/[?&]page=/.test(globalThis.location?.search||''))void import('./voice-ui.js').then(m=>m.installVoice()).catch(()=>{});
 // 봇 프로그램의 봇은 이것 하나뿐이라 "스푼 API 봇" 대신 "스푼 연결"이라고 부른다(통합판·심사용은 예전 방식의 봇과 구분하려고 그대로 — 2026-10-19 결정).
 renamePage('spoonlink','스푼 연결');
 document.querySelectorAll('.broadcast-link,[data-open-viewer]').forEach(e=>e.remove());
 const brand=document.querySelector('.brand');if(brand){brand.setAttribute('href','/bot/manager.html');const small=brand.querySelector('small');if(small)small.textContent='봇과 기록, 한곳에서';}
 botShell=installBotShell({api,toast,navigate,features:info.features,bigGate:startupGate,openCard:row=>giveMenu(row),openWindow:openManagerWindow});
 // 업데이트 소식(2026-10-22): 업데이트한 뒤 처음 켰을 때 한 번(따로 띄운 창 ?page=… 에서는 띄우지 않는다)
 // 처음 설치한 PC(이 PC 에서 처음 받은 엔진 상태에 기록이 없다 — 2026-11-14)는 소식을 띄우지 않고 지금 판을 본 것으로만 적는다(newUser — 처음 쓰는 DJ 에게 "바뀐 점"은 필요 없다)
 // 키우기 시즌 2 포스터(2026-11-15 s2-poster.js): 봇은 키우기에서 직접 열기 — '일주일간 표시하지 않기'면 7일 쉼, 12월 31일 끝나면 안 띄움(봇 프로그램 본 창만)
 // 추억앨범 베타테스터 모집 큰 창(2026-11-25 beta-poster.js): 배포용(이용권 적용 판)에서 한국 날짜로 하루 한 번 — 켤 때 차례는 업데이트 소식 다음, 시즌 2 포스터 앞(봇 프로그램 본 창만)
 // 2026-11-17 UI 검토 B5: 둘 다 켤 때 문지기(startup-gate.js)를 거친다 — 방송 중(또는 방송이 30분 안에 있었으면)은 방송이 끝난 뒤로 미루고, 큰 창은 켤 때 하나만.
 // PC 모드 진단 안내(2026-11-20 pc-mode-ui.js): 업데이트 소식 차례(방송 중이면 끝난 뒤)와 켤 때 뜨는 다른 창들의 차례가 지난 뒤에 시작한다 — 소식 창이 떠 있으면 닫힌 뒤에 뜬다(겹치지 않게).
 // 먼치킨 엠베서더 축하 창(2026-11-28 ambassador-poster.js): 엠베서더로 뽑힌 뒤 처음 켰을 때 한 번 — 켤 때 차례는 매니저 큰 창 다음(봇 프로그램 본 창만)
 // 송출 한 창(2026-12-05 — 설계 5.13): 위 큰 창·운영자 메시지 창·돌봄 창은 송출 안 먼치킨 화면(?embed=1)에서도 돈다(bigHost). 송출 화면이 이어져 있는 동안은 송출 안 화면만 띄우고
 //  먼치킨 창은 건너뛴다(차례마다 big-window-owner.js — 본 표시를 적지 않아 송출이 먼저 꺼지면 다음 먼치킨 창이 띄운다).
 // 영토 지도 참가 안내 창(2026-12-03 s2-join-poster.js): 키우기는 켰는데 영토 지도에 참가 안 한 방에 한국 날짜로 하루 한 번 — 켤 때 차례는 업데이트 소식 다음, 베타 모집 앞
 // 처음 켤 때 고르기 창(2026-12-12 사용성 점검 39 — first-choice-ui.js): [백지로 시작하기]/[추천 설정으로 시작하기] — 봇 본 창·송출 안 먼치킨 화면·먼치킨 모바일. 문지기에 먼저 걸어 다른 큰 창보다 앞에.
 if(!newBotHost(info)){
 // 고르기 창은 무무 안 먼치킨 화면에만 남는다. 봇 PC 는 아래 처음 안내, 모바일(data-web)은 자기 첫 길에서 같은 안내를 연다(2026-12-23)
 if(bigHost()&&info?.features?.program!=='bot')void import('./first-choice-ui.js').then(m=>m.installFirstChoice({api,toast,gate:startupGate,onApplied:afterRecommended})).catch(()=>{});
 }
 // 처음 안내(munchkin/guide): 봇 PC 의 첫 질문은 모두 여기서 한다
 if(info?.features?.program==='bot'&&!/[?&](?:page|embed)=/.test(globalThis.location?.search||'')&&!document.documentElement?.hasAttribute?.('data-web')){window.junApp.guide='wait';void import('./munchkin/guide/launch.js').then(m=>{window.junGuide=m.installGuide({api,toast,gate:startupGate,onApplied:afterRecommended,dark:()=>document.body.dataset.theme==='on'});}).catch(()=>{window.junApp.guide='none';});}
 if(bigHost()){const news=startupNews(info);if(info?.features?.program!=='studio'){void startupServerPopup();void startupMapJoin();void startupBeta();void startupPoster();}if(info?.features?.program==='bot')void startupAmbassador();if(info?.features?.program!=='studio')void startupBetaNav();void Promise.allSettled([news,startupGate.settled()]).then(()=>botShell?.pcMode?.start());}
 // 처음 쓰는 사람(2026-12-12 대격변 묶음 4): 3분 첫 설정 홈 칸 · 한 번만 말풍선 — 봇 프로그램 본 창만(송출 안 먼치킨 화면·웹봇·?page= 창은 안 띄움). 말풍선은 소식 창이 떠 있으면 기다린다(first-tip.js quietNow)
 if(info?.features?.program==='bot'&&globalThis.location&&!/[?&](?:page|embed)=/.test(globalThis.location.search||'')&&!document.documentElement?.hasAttribute?.('data-web')){if(!newBotHost(info))installFirstSetup({api,toast,firstStatus});installFirstTips({toast});}
 // 운영자 메시지(2026-11-28 op-messages-ui.js): 윗줄 ⋯ 옆 봉투 단추·알림칸(최근 7일 — 따로 띄운 관리 창에도) · 처음 보는 메시지를 띄우는 것은 본 창만. 심사용은 없다(먼치킨 계정이 없다)
 if(info?.flavor!=='review')void import('./op-messages-ui.js').then(m=>m.installOpMessages({popups:bigHost()})).catch(()=>{});
 // 이탈 막기(2026-11-11 care-ui.js): 켤 때마다 스푼 연결 권하기 · 방송이 끝날 때마다 "오늘 먼치킨이 한 일" · 첫 방송 뒤 "어땠어요?"(본 창에서만)
 if(bigHost())void import('./care-ui.js').then(m=>m.installCare({api,toast,navigate})).catch(()=>{});
 startBoardAgent();
 if(!status||dirty)return;
 const before=navigationId;settleLanding();
 if(navigationId===before&&(page==='home'||page==='spoonlink'))void navigate(page);
}
// 따로 띄운 채팅 창(manager.html?page=chat, 봇 프로그램의 채팅 칸 ↗): 채팅 칸만 창 가득. ☆에 쓰는 기록 주인 번호는 5초마다 새로 받는다.
async function chatPage(){chatOnly=true;try{await refreshStatus();}catch{}mountChatPage({openCard:row=>giveMenu(row,{navigate:false})});setInterval(()=>{refreshStatus().catch(()=>{});},5000);}
function selectGroup(group){if(!group)return;activeGroup=group;document.querySelectorAll('.workspace-groups [data-group]').forEach(b=>b.classList.toggle('active',b.dataset.group===group));document.querySelectorAll('#navigation [data-page]').forEach(b=>b.hidden=!groups[group].includes(b.dataset.page)||quietPage(b.dataset.page));}
document.querySelectorAll('.workspace-groups [data-group]').forEach(b=>b.onclick=()=>selectGroup(b.dataset.group));
// 화면 묶음(PAGE_FAMILIES): 묶음 안 화면의 메뉴 단추 = 묶음 메뉴. 묶음 메뉴를 누르면 마지막으로 본 탭을 연다(localStorage 'jun-family-<묶음>').
function menuOf(key){const f=familyOf(key);return f?PAGE_FAMILIES[f].menu:key;}
function familyLast(menu){const f=familyOf(menu);if(!f)return null;try{return localStorage.getItem('jun-family-'+f);}catch{return null;}}
function rememberFamily(key){const f=familyOf(key);if(!f||FAMILY_MENUS.includes(key))return;try{localStorage.setItem('jun-family-'+f,key);}catch{}}
// 묶음 화면 위의 탭 줄(#family-tabs, 화면 칸 바로 위). 묶음이 아니거나 이 판에 탭이 하나뿐이면 숨긴다.
let familyBar=null;
function paintFamily(key){
 if(!familyBar){familyBar=document.createElement('nav');familyBar.id='family-tabs';familyBar.className='family-tabs';familyBar.setAttribute('aria-label','같은 묶음의 화면');familyBar.hidden=true;$('#content').before(familyBar);familyBar.onclick=e=>{const b=e.target.closest?.('[data-family-page]');if(!b)return;
  // 상황판 묶음 줄의 [방송 중]·[더 보기]·[설정]: 상황판의 그 탭으로(board-ui.js openBoardTab — 한 번만 쓴다)
  if(b.dataset.boardTab)FEATURE_PAGE_MAP.board?.module?.openBoardTab?.(b.dataset.boardTab);
  if(b.dataset.familyPage!==page)void navigate(b.dataset.familyPage);};
  // 끝이 잘린 탭 줄(사용성 점검 14 — "인생게…"로 잘리는데 더 있다는 표시가 없어요): 오른쪽에 더 있으면 끝을 흐리게 + › 단추(누르면 옆으로 민다)
  familyBar.addEventListener('scroll',familyFade,{passive:true});addEventListener('resize',familyFade);}
 // 간단 모드(2026-11-07): 자주 쓰는 탭과 지금 보는 탭만(게임·이벤트는 미니게임만 남아 탭 줄이 숨는다)
 const f=familyOf(key),tabs=f?simpleTabs(PAGE_FAMILIES[f].pages.filter(([k])=>Object.hasOwn(names,k)),key,simpleOn()):[];
 // 상황판 묶음(2026-11-17 UI 검토 B1 — 탭 한 줄): 상황판 화면은 자기 탭 줄(board-ui.js)에 묶음 화면까지 그리므로 이 줄을 숨기고,
 //  신청곡·후원 감사·메뉴판 신청 화면 위에는 상황판과 같은 한 줄(방송 중 · 더 보기 · 신청곡 · 후원 감사 · 메뉴판 신청 · 설정 — shell-search.js boardRow)
 //  상황판이 없는 판(휴대폰 먼치킨 모바일 — WEB_HIDDEN_PAGES, 2026-12-07 사용자 "방송상황판 만들필요도 없어")은 상황판으로 가는 [방송 중]·[더 보기]·[설정]을 빼요(눌러도 홈으로만 가던 탭).
 if(chatOnly||tabs.length<2||key==='board'){familyBar.hidden=true;familyBar.innerHTML='';return;}
 const row=f==='board'?boardRow(tabs).filter(([k])=>!k.startsWith('board:')||Object.hasOwn(names,'board')).map(([k,label])=>k.startsWith('board:')?['board',label,k.slice(6)]:[k,label,'']):tabs.map(([k,label])=>[k,label,'']);
 familyBar.setAttribute('aria-label',PAGE_FAMILIES[f].label);familyBar.innerHTML=row.map(([k,label,boardTab])=>`<button type="button" data-family-page="${k}"${boardTab?` data-board-tab="${boardTab}"`:''}${k===key&&!boardTab?' aria-current="page"':''}>${boardTab==='settings'?'<i class="ui-gear" aria-hidden="true"></i>':''}${escape(label)}</button>`).join('')+'<button type="button" class="family-more" aria-label="탭 더 보기" title="탭 더 보기" hidden>›</button>';familyBar.hidden=false;
 familyBar.querySelector('.family-more').onclick=e=>{e.stopPropagation();familyBar.scrollBy?.({left:Math.max(120,familyBar.clientWidth*.6),behavior:'smooth'});};
 // 지금 화면 탭이 잘려 있으면 보이게(줄 안에서만 민다)
 familyBar.querySelector('[aria-current="page"]')?.scrollIntoView?.({block:'nearest',inline:'nearest'});
 familyFade();
}
function familyFade(){
 if(!familyBar||familyBar.hidden)return;
 const more=familyBar.querySelector('.family-more'),over=familyBar.scrollWidth-familyBar.clientWidth-familyBar.scrollLeft>4;
 if(over)familyBar.dataset.moreRight='1';else delete familyBar.dataset.moreRight;
 if(more&&more.hidden===over)more.hidden=!over;
}
addEventListener('jun-simple',()=>{if(familyBar)paintFamily(page);});
// ⋯ 메뉴(새 창 · 봇이 한 일 · 명령어 찾기 · 백업 · 화면 설정). 바깥을 누르거나 Esc, 또는 안의 단추를 누르면 닫힌다.
const moreToggle=$('#more-toggle'),moreMenu=$('#more-menu');
function setMore(open){moreMenu.hidden=!open;moreToggle.setAttribute('aria-expanded',String(open));}
moreToggle.onclick=event=>{event.stopPropagation();setMore(moreMenu.hidden);};
moreMenu.addEventListener('click',event=>{if(event.target.closest('button'))setMore(false);});
document.addEventListener('click',event=>{if(!moreMenu.hidden&&!event.target.closest?.('.header-actions'))setMore(false);});
// 새 창으로 열기: 따로 띄울 수 있는 화면(상황판·통장 등)이면 지금 화면을, 아니면 대시보드를 연다. 단추의 일은 manager-windows.js 가 한다.
// 끼워 넣기(송출 한 창 — embed-mode.js)에서는 ⋯ 메뉴의 이 단추가 "먼치킨 창에서 열기 ↗"(지금 화면 → 안 되면 첫 화면)라 글만 지킨다.
function paintWindowItem(){const item=$('#open-window');if(!item)return;if(isEmbed()){item.textContent=EMBED_TEXT.openWindow;return;}const target=MANAGER_WINDOWS.includes(page)&&Object.hasOwn(names,page)?page:'home';item.dataset.openManager=target;item.textContent=names[target]+' 새 창으로 ↗';}
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>tools.show(b.dataset.tool));
for(const [key,id,label]of [['density','density-toggle',['촘촘하게','편하게']],['theme','theme-toggle',['어두운 화면','밝은 화면']]]){
 // 끼워 넣은 화면(송출 창 가운데)은 밝게/어둡게를 송출이 정한다(html[data-theme-host] — theme-quick.js) → 저장 값으로 다시 칠하지 않는다
 const storageKey='jun-'+key,paint=()=>{const enabled=localStorage.getItem(storageKey)==='1',host=key==='theme'?document.documentElement?.dataset?.themeHost:'';document.body.dataset[key]=host||(enabled?'on':'off');$('#'+id).textContent=label[enabled?1:0];};
 paint();$('#'+id).onclick=()=>{localStorage.setItem(storageKey,localStorage.getItem(storageKey)==='1'?'0':'1');paint();};
 window.addEventListener('storage',event=>{if(event.key===storageKey||event.key===null)paint();});
}
// 화면 크게 보기(2026-10-20): 화면 전체를 100% → 115% → 130% 로 키운다(이 PC 에 기억, 창을 여러 개 열어 두면 같이 바뀐다).
// 본체에 화면 배율 길(IPC)이 없어 CSS zoom 으로 한다. 옆 메뉴·채팅 칸의 높이(100dvh)는 manager.css 가 배율로 나눠 맞춘다.
const ZOOMS=[['1','화면 크게 보기'],['1.15','화면 크게 보기 · 115%'],['1.3','화면 크게 보기 · 130%']];
const zoomValue=()=>{try{const v=localStorage.getItem('jun-zoom');return ZOOMS.some(([z])=>z===v)?v:'1';}catch{return'1';}};
const paintZoom=()=>{const z=zoomValue();if(z==='1'){delete document.body.dataset.zoom;document.body.style?.removeProperty('--page-zoom');}else{document.body.dataset.zoom=z;document.body.style?.setProperty('--page-zoom',z);}const b=$('#zoom-toggle');if(b){b.textContent=ZOOMS.find(([k])=>k===z)[1];b.title='눌러서 100% · 115% · 130% 로 바꿔요';}};
paintZoom();$('#zoom-toggle').onclick=()=>{const i=ZOOMS.findIndex(([z])=>z===zoomValue());try{localStorage.setItem('jun-zoom',ZOOMS[(i+1)%ZOOMS.length][0]);}catch{}paintZoom();};
window.addEventListener('storage',event=>{if(event.key==='jun-zoom'||event.key===null)paintZoom();});
// 즐겨찾기(머리줄, 방송 상태·소리 상태 옆): 즐겨찾기한 화면을 한 번 눌러 연다. ☆ 즐겨찾기 단추는 지금 화면을 넣거나 뺀다(★ 즐겨찾기 = 들어 있음).
// 2026-10-04 사용자: "방송 중 봇을 설정하다가 언제든 바로 상황판으로 돌아올 수 있게 즐겨찾기를 상단에".
// 여러 창이 같은 목록(localStorage 'jun-pinned')을 쓴다 → 누를 때마다 최신 목록을 다시 읽고 고친다.
const readPinned=()=>{try{const value=JSON.parse(localStorage.getItem('jun-pinned')||'[]');return Array.isArray(value)?[...new Set(value.filter(k=>typeof k==='string'&&Object.hasOwn(names,k)&&!unlistedPage(k)))]:[];}catch{return[];}};
const paintPinned=()=>{const pinned=readPinned(),on=pinned.includes(page),pin=$('#pin-page');$('#pin-list').innerHTML=pinned.map(k=>'<button type="button" data-pin-page="'+k+'"'+(k===page?' class="active"':'')+' title="'+names[k]+' 열기">'+names[k]+'</button>').join('');pin.textContent=document.body.dataset.program==='bot'?(on?'이 화면을 즐겨찾기에서 빼기':'이 화면을 즐겨찾기에 넣기'):(on?'★':'☆')+(pinned.length?'':' 즐겨찾기');pin.ariaLabel=on?'이 화면을 즐겨찾기에서 빼기':'이 화면을 즐겨찾기에 넣기';pin.ariaPressed=String(on);pin.hidden=unlistedPage(page);};
paintPinned();$('#pin-page').onclick=()=>{const latest=readPinned(),pinned=latest.includes(page)?latest.filter(k=>k!==page):[...latest,page];localStorage.setItem('jun-pinned',JSON.stringify(pinned));paintPinned();toast(pinned.includes(page)?(document.body.dataset.program==='bot'?'즐겨찾기에 넣었어요. 오른쪽 위 ⋯ 메뉴에서 언제든 열 수 있어요.':'즐겨찾기에 넣었어요. 위쪽 단추로 언제든 돌아올 수 있어요.'):'즐겨찾기에서 뺐어요.');};
window.addEventListener('storage',event=>{if(event.key==='jun-pinned'||event.key===null)paintPinned();});
$('#pin-list').onclick=event=>{const b=event.target.closest?.('[data-pin-page]');if(b)void navigate(b.dataset.pinPage);};
$('#navigation').innerHTML=[...new Set([...MENU_GROUPS.flatMap(g=>groups[g.key]),...Object.keys(names)])].filter(key=>Object.hasOwn(names,key)).map(key=>`<button type="button" data-page="${key}" class="${key==='home'?'active':''}">${names[key]}</button>`).join('');navReady=true;document.querySelectorAll('#navigation [data-page]').forEach(b=>b.onclick=()=>navigate(b.dataset.page));selectGroup(activeGroup);paintPinned();
// 잠가 둔 메뉴(스푼 API 봇·기록 잇기)는 이름 아래에 "스푼 승인 대기 중"을 붙인다(누르면 그 화면에도 같은 글만 나온다). 기록 잇기는 엔진이 잠겼다고 답할 때만(지금은 모든 판이 열려 있다).
const markWaiting=(key,on)=>{const b=document.querySelector(`[data-page="${key}"]`);if(!b)return;b.querySelector('.wait-tag')?.remove();if(on){const t=document.createElement('span');t.className='wait-tag';t.textContent=SPOON_WAITING;b.append(t);}};
Promise.resolve(window.studioWindow?.spoonLink?window.studioWindow.spoonLink('status'):{}).then(s=>{spoonState=s;markWaiting('spoonlink',s?.available!==true);settleLanding();}).catch(()=>markWaiting('spoonlink',true));
api('open-links').then(d=>{LINKS_OPEN=d?.locked===false;markWaiting('openlinks',d.locked===true);}).catch(()=>{});
// 메뉴 이름 바꾸기(봇 프로그램의 "스푼 연결" — applyProgram). 키우기 메뉴는 2026-11-05 부터 늘 "키우기"(예전처럼 캐릭터 이름으로 바꾸지 않는다).
const renamePage=(key,label)=>{if(!Object.hasOwn(names,key)||!label)return;names[key]=String(label);const b=document.querySelector(`#navigation [data-page="${key}"]`);if(b?.firstChild)b.firstChild.textContent=names[key];if(page===key)$('#page-title').textContent=names[key];paintPinned();};
window.junApp.renamePage=renamePage;
// 판을 알았을 때: 화면 파일들이 볼 수 있게 junApp 에 먼저 적고, 메뉴·고정 목록·상태 줄을 그 판에 맞춘다.
const noteBuild=info=>{window.junApp.build=info||null;window.junApp.program=info?.features?.program||'combined';};
// 먼치킨 계정(2026-11-05): 봇 프로그램(심사용 빼고)이면 ⋯ 메뉴 맨 위에 "내 계정"
const accountOn=()=>isBot()&&window.junApp.build?.flavor!=='review';
const afterBuild=()=>{selectGroup(activeGroup);paintPinned();paintWindowItem();paintRun();const stop=$('#bot-sounds');if(stop&&!stop.title)stop.title='TTS·효과음 정지 (Ctrl+.)';if(accountOn()&&!chatOnly)installAccountMenu({toast});window.junApp.simple?.refresh?.();};
fetch('/api/build-info').then(r=>r.json()).then(info=>{noteBuild(info);if(info.flavor!=='personal')document.querySelector('[data-page="access"]')?.remove();applyBuildInfo(info);applyProgram(info);afterBuild();
 if(isEmbed())return;
 if(newBotHost(info)){
  void import('./bot-new/shell.js').then(({install})=>{
   newBot=install({shell:botShell,renderSection,editBalance,bankView,leaveGuard,openListenerCard,renderRecordLinks,navigate,api,toast,names,pages:FEATURE_PAGES,status:()=>status,tools,gate:startupGate,onApplied:()=>{window.dispatchEvent(new Event('jun-settings-saved'));if(!dirty&&status)void navigate('home');}});
   if(!dirty&&status)void navigate(['home','board'].includes(page)?'home':page);
  }).catch(err=>toast('새 화면을 열지 못했어요. '+err.message));
 }}).catch(()=>{document.querySelector('[data-page="access"]')?.remove();applyProgram(null);afterBuild();});
$('#refresh').onclick=async()=>{try{await refreshStatus();if(!dirty)await navigate(page);}catch(e){toast(e.message);}};
// 봇 멈추기 단추(전체 메뉴 창 #toggle-run · 머리줄 #bot-pause 둘 다 이것): 봇이 켜져 있으면 "봇 멈추기"(실수로 누르지 않게 두 번),
//  멈춰 있으면 "봇 다시 켜기". 방송이 없으면 단추가 없다. 한 번 누른 표시(pauseArmed)는 두 단추가 같이 쓴다.
function toggleRun(e){
 const button=e?.currentTarget||$('#toggle-run');
 if(button?.dataset.action==='resume')return void setBot(true);
 if(Date.now()<pauseArmed){pauseArmed=0;clearTimeout(pauseTimer);return void setBot(false);}
 pauseArmed=Date.now()+4000;paintRun();clearTimeout(pauseTimer);pauseTimer=setTimeout(()=>{pauseArmed=0;paintRun();},4000);
}
$('#toggle-run').onclick=toggleRun;
window.junHasUnsavedChanges=()=>dirty;window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
installCommandHelp({root:$('#content'),api,page:()=>Object.hasOwn(FEATURE_PAGE_MAP,page)?'':page});
// 간단 모드(simple-mode.js): ⋯ 메뉴 단추·처음 값(새 기록은 켜짐, 쓰던 기록은 꺼짐)·body[data-simple]
installSimpleMode({toast});
// 저장 줄의 강조(data-dirty)를 실제 상태에 맞춘다: 화면이 저장을 끝내고 "저장했어요"로 글을 바꾸면 강조가 풀린다.
new MutationObserver(()=>{const bar=$('#content .save-bar');if(bar&&bar.dataset.dirty!==String(dirty))bar.dataset.dirty=String(dirty);}).observe($('#content'),{childList:true,subtree:true,characterData:true});
// 메뉴·설정 찾기(Ctrl+K): 화면 이름·관련 낱말·설정 칸 이름으로 찾는다(shell-search.js). Enter 나 누르기로 그 화면을 연다.
const searchBox=$('#shell-search'),searchList=$('#shell-search-results');let searchRows=[],searchAt=0;
// 채팅 닉네임 누르기(2026-12-12 대격변 묶음 3 "지급 빠르게"): 룰렛권·복권·포인트·통장 주기/빼기 창(give-menu.js) — 그 창의 [청취자 카드]가 예전 청취자 카드
function giveMenu(row,{navigate:nav=true,action='',amount=0}={}){return openGiveMenu({api,toast,row,action,amount,openCard:r=>openListenerCard({api,toast,tag:r.tag,...(nav?{navigate}:{})})});}
let searchState=null,searchSerial=0;
window.addEventListener('jun-settings-saved',()=>{
 searchState=null;
 void refreshSearch();
});
async function refreshSearch(){
 const serial=++searchSerial;
 let next;
 try{next=await api('search-state');}catch{next={pages:{},locks:{},commands:[]};}
 if(serial!==searchSerial)return;
 searchState=next;
 if(!searchList.hidden&&searchBox.value.trim())paintSearch();
}
function paintSearch(){
 // 지급 줄(give-menu.js giveSearchRows): "룰렛지급 보리 3"처럼 지급 낱말이 있을 때만 맨 앞에 — 닉네임 후보는 이번 방송 채팅에 보인 사람(메모리만)
 const text=searchBox.value.trim();searchRows=text?[...giveSearchRows(text),...shortcuts(text,searchState).filter(r=>!unlistedPage(r.page)),...searchPages(text,{names,allowed:key=>!unlistedPage(key),toolAllowed:t=>((t!=='account'&&t!=='opmsgs')||accountOn())&&!webHiddenEntry({tool:t})})]:[];searchAt=0;
 searchList.hidden=!text;searchBox.setAttribute('aria-expanded',String(Boolean(text)));
 searchList.innerHTML=searchRows.map((r,i)=>`<button type="button" role="option" data-search="${i}" aria-selected="${i===0}"><b>${escape(r.name)}</b><small>${escape(actionFor(r,searchState,text).label)}</small>${r.hint?`<small>${escape(r.hint)}</small>`:''}</button>`).join('')||(text?'<p class="search-empty">찾는 화면이 없어요</p>':'');
 searchList.querySelectorAll('[data-search]').forEach(b=>{
  const r=searchRows[+b.dataset.search],a=actionFor(r,searchState,text);
  if(newBot&&(plusPages[r.page]||['flows','album'].includes(r.page)))markMenu(b,r.page,status.plan);
  if(!a.run)return;
  const run=document.createElement('button');run.type='button';run.className='search-run';run.textContent=a.action;
  run.onclick=async ev=>{
   ev.stopPropagation();if(dirty&&page===r.page)return toast('이 화면의 변경을 먼저 저장해 주세요.');
   run.disabled=true;
   try{toast(await a.run(api));await refreshSearch();if(page===r.page&&!dirty)await navigateNow(page);}
   catch(e){toast(e.message);}finally{run.disabled=false;}
  };
  const pair=document.createElement('div');pair.className='search-pair';b.replaceWith(pair);pair.append(b,run);
 });
}
function closeSearch(clear=true){if(clear)searchBox.value='';searchRows=[];searchList.hidden=true;searchList.innerHTML='';searchBox.setAttribute('aria-expanded','false');}
function openSearch(index){
 const r=searchRows[index];if(!r)return;
 closeSearch();searchBox.blur();
 if(r.give){void giveMenu({tag:r.give.tag,nickname:r.give.nickname},{action:r.give.action,amount:r.give.amount});return;}
 if(r.importCommands){
  void navigate('hotkeys').then(()=>{
   const box=$('#content .hk-import');
   if(page!=='hotkeys'||dirty||!box)return;
   box.querySelector('summary')?.click();
  });
  return;
 }
 if(r.tool)void tools.show(r.tool);else {if(r.kind)window.junPlayKind=r.kind;void navigate(r.page);}
}
// 지급 낱말을 적기 시작하면 후보(이번 방송 채팅에 보인 사람)·할 수 있는 일을 한 번 더 불러와 다시 그린다(창에 포커스가 늦게 와도)
searchBox.oninput=()=>{if(!searchState)void refreshSearch();paintSearch();const t=searchBox.value;if(/지급|회수|주기|빼기|넣기|룰렛|복권|포인트|통장/.test(t))void Promise.all([loadPeople(),loadOptions(api)]).then(()=>{if(searchBox.value===t&&t.trim())paintSearch();});};
searchBox.onkeydown=event=>{
 if(event.isComposing)return;
 if(event.key==='Enter'){event.preventDefault();openSearch(searchAt);}
 else if(event.key==='ArrowDown'||event.key==='ArrowUp'){if(!searchRows.length)return;event.preventDefault();searchAt=(searchAt+(event.key==='ArrowDown'?1:-1)+searchRows.length)%searchRows.length;searchList.querySelectorAll('[data-search]').forEach((b,i)=>b.setAttribute('aria-selected',String(i===searchAt)));}
 else if(event.key==='Escape'){event.stopPropagation();closeSearch();searchBox.blur();}
};
searchList.onmousedown=event=>event.preventDefault();
searchList.onclick=event=>{const b=event.target.closest('[data-search]');if(b)openSearch(Number(b.dataset.search));};
searchBox.onblur=()=>closeSearch(false);searchBox.onfocus=()=>{void refreshSearch();if(searchBox.value.trim())paintSearch();void Promise.all([loadPeople(),loadOptions(api)]).then(()=>{if(document.activeElement===searchBox&&searchBox.value.trim())paintSearch();});};
// 로고 그림을 못 받으면(예전 설치본 등) 빈 자리를 남기지 않는다.
{const logo=$('.brand-logo');if(logo){const hide=()=>{logo.hidden=true;};if(logo.complete&&!logo.naturalWidth)hide();else logo.addEventListener('error',hide);}}
// 단축키(2026-12-12 대격변 묶음 1): 어떤 키인지는 keymap.js 한 곳(DJ 가 단축키 화면에서 바꿀 수 있다 · 처음 키 Ctrl+K 찾기 · Ctrl+S 저장 · Ctrl+. TTS·효과음 정지 · Ctrl+1 방송 상황판 · / 채팅 쓰기 · Ctrl+/ 단축키).
// 여기는 눌렸을 때 할 일만. 글을 적는 중에는 화면을 옮기는 키(상황판·채팅)를 받지 않고, 한글을 조합하는 중에는 아무것도 받지 않는다(keymap 이 거른다).
// 받는 쪽이 false 를 돌려주면 "안 받음"(기본 동작 그대로). Esc 닫기는 바꿀 수 없는 키라 아래에 그대로.
const typing=el=>Boolean(el&&(el.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName||'')));
async function stopSounds(){newBot?.silence();try{await api('sounds/stop',{});toast('TTS·효과음을 멈췄어요.');}catch(e){toast(e.message);}}
function focusChat(){if(newBot){newBot.focusChat();return true;}const input=document.querySelector('.bc-input');if(!input)return false;if(input.offsetParent===null)$('#bot-chat-toggle')?.click();if(botShell?.chat?.focusInput)botShell.chat.focusInput();else input.focus();return true;}
const modalOpen=()=>Boolean(document.querySelector('dialog[open]'));
onKeyAction('bot.chat',()=>focusChat()?undefined:false);
onKeyAction('bot.search',()=>{if(!modalOpen()){searchBox.focus();searchBox.select();}});
// OX·미니게임·럭키 드로우처럼 자기 [저장] 단추(data-save)를 가진 화면도 Ctrl+S 로(단추가 화면 밖에 있어도 저장되게, 2026-10-26)
onKeyAction('bot.save',()=>{const save=$('#content #save')||$('#content [data-save]');if(save&&!save.disabled&&!modalOpen())save.click();});
onKeyAction('bot.stopSounds',()=>{void stopSounds();});
// 5초 되돌리기(undo-band.js): 미뤄 둔 일이 없으면 받지 않는다(글 칸 밖 — 글 칸 안에서는 글 되돌리기 그대로)
onKeyAction('bot.undo',()=>undoLatest()?undefined:false);
onKeyAction('bot.board',()=>Object.hasOwn(names,'board')?void navigate('board'):false);
onKeyAction('bot.keys',()=>{void tools.show('keys');});
paintKeyHints();onKeysChange(()=>paintKeyHints());
document.addEventListener('keydown',event=>{
 if(event.isComposing||event.defaultPrevented||chatOnly||event.key!=='Escape')return;
 if(!moreMenu.hidden){setMore(false);return;}
 const loose=[...document.querySelectorAll('dialog[open]')].filter(d=>!d.matches(':modal')).pop();if(loose){loose.close();return;}
 const edit=$('#balance-edit');if(edit&&edit.contains(event.target))$('#be-close')?.click();
});
// 상태 확인: 5초마다. 창이 가려져 있으면 묻지 않고, 다시 보이면 한 번 바로 묻는다. 엔진이 늦게 켜졌으면 답을 받은 때에 첫 화면을 연다.
let booted=false;
async function boot(){if(booted)return;booted=true;if(Object.hasOwn(names,initialPage))landed=true;await navigate(landed?initialPage:landing());settleLanding();if(BOT_PROGRAM&&!chatOnly&&!initialPage)setTimeout(()=>void helpAuto(),800);}
// "처음 오셨나요?"를 저절로 여는 때(2026-11-14): 스푼 연결을 끝낸 뒤에만(그 전에는 대시보드의 [스푼 연결하기] 하나만 크게 보인다 — help-ui.js helpAutoReady).
//  다른 창(업데이트 소식·봇 연결 창 등)이 떠 있어도 열지 않는다. 열지 않은 번은 세지 않아 다음에 켤 때 다시 본다.
//  2026-11-17 UI 검토 B5: 켤 때 큰 창은 하나만(startup-gate.js) — 다른 창이 이번에 먼저 떴으면 다음에 켤 때. 방송 중이면 열지 않는다(세지 않아 다음에 다시 본다).
async function helpAuto(){
 const spoon=await spoonStatus();if(!helpAutoReady(spoon,{otherOpen:Boolean(document.querySelector('dialog[open], .wn-back'))}))return;
 if(holdForLive({room:await roomNow(),lastLiveAt:readLastLive()}))return;
 if(!(await startupGate.turn('help')))return;
 // 처음 안내로 시작한 기록이면 같은 뜻의 창을 또 띄우지 않는다
 if((await api('guide').catch(()=>null))?.state){startupGate.release('help');return;}
 if(document.querySelector('dialog[open], .wn-back, .s2p-back, .mgp-back, .bp-back, .amb-back')||!help.autoOpen())startupGate.release('help');
}
// ── 켤 때 뜨는 큰 창(2026-11-17 UI 검토 B5 — startup-gate.js) ──
// 엔진의 방 상태(방송 중인가). 못 받으면 null(그때는 이 PC 에 적어 둔 마지막 방송 시각만 본다).
async function roomNow(){try{const r=await fetch('/api/open-room');if(!r.ok)return null;const room=await r.json();noteLive(room);return room;}catch{return null;}}
const NEWS_WAIT_MS=15000;
// 방송이 끝날 때까지 기다린다. 이번에 켠 동안 방송을 봤으면 끝나는 대로, 켰을 때 방송이 없었으면 마지막 방송 뒤 30분(방송하다 다시 켠 때 — 다시 잇는 중일 수 있다).
//  기다리는 동안 매번 onHold() — 머리줄 [새 소식] 같은 작은 표시.
async function untilOffAir(onHold=()=>{}){
 let sawLive=false;
 for(;;){const room=await roomNow();if(roomLive(room))sawLive=true;else if(sawLive||!holdForLive({room,lastLiveAt:readLastLive()}))return;onHold();await new Promise(r=>setTimeout(r,NEWS_WAIT_MS));}
}
// 업데이트 소식: 볼 것이 있으면 → 방송이 끝난 뒤 → 켤 때 차례(다른 큰 창이 이번에 먼저 떴으면 다음에 켤 때). 그동안 머리줄 [새 소식](누르면 바로 본다).
async function startupNews(info){
 try{
  await seenFirst();
  const first=await firstStatus,m=await import('./whats-new.js'),opts={version:info.version,flavor:info.flavor,newUser:first?.imported===false};
  if(!m.hasWhatsNew(opts))return;
  const chip=()=>document.getElementById('bot-news');let shown=false;
  const open=()=>{if(shown)return;shown=true;const c=chip();if(c)c.hidden=true;m.showWhatsNew(opts);};
  const showChip=()=>{const c=chip();if(!c||shown)return;if(!c.dataset.wired){c.dataset.wired='1';c.addEventListener('click',open);}c.hidden=false;};
  await untilOffAir(showChip);
  if(shown)return;
  if(!(await startupGate.turn('news'))){
   // 2026-12-13 지원 님 "그냥 이벤트 창 먼저 뜨고 닫으면 업데이트 창이 뜨게 하면 안돼?": 서버 안내 창이 자리를 잡았으면 닫힌 뒤 바로 이어서 띄운다(칩은 그동안만)
   //  이벤트 창 단추로 바깥 화면(이용권·디스코드)을 열었으면 그 화면을 가리지 않게 이 창으로 돌아온 뒤 · 그사이 다른 큰 창이 떠 있으면 칩으로만
   if(startupGate.used==='server'){showChip();if(await afterServerPopup()&&!shown&&!document.querySelector(BIG_OPEN))open();return;}
   showChip();return;
  }
  open();
 }catch{}
}
// 서버 안내 창이 떠 있는 동안(닫히면 {acted}) — 업데이트 소식이 그 뒤를 잇는다(2026-12-13)
let serverPopupOpen=null;
const BIG_OPEN='dialog[open], .wn-back, .s2p-back, .mgp-back, .bp-back, .amb-back, .svp-mark, [role="dialog"][aria-modal="true"]';
// 서버 안내 창이 닫힐 때까지 기다린다 → 기다렸으면 true(그 창이 이번 켤 때 자리를 잡지 않았거나 띄우지 못했으면 false)
async function afterServerPopup(){
 for(let i=0;i<30&&!serverPopupOpen&&startupGate.used==='server';i++)await new Promise(r=>setTimeout(r,100));
 if(!serverPopupOpen)return false;
 const r=await serverPopupOpen.catch(()=>null);
 if(r?.acted)await untilWindowBack();
 return true;
}
// 단추로 바깥 화면(브라우저 · 휴대폰은 새 탭)을 열었으면 이 창으로 돌아올 때까지(잠깐 뒤에도 이 창에 있으면 바로)
async function untilWindowBack(){
 await new Promise(r=>setTimeout(r,1500));
 if(!document.hidden&&document.hasFocus?.()!==false)return;
 await new Promise(r=>{const f=()=>{if(document.hidden)return;window.removeEventListener('focus',f);document.removeEventListener('visibilitychange',f);r();};window.addEventListener('focus',f);document.addEventListener('visibilitychange',f);});
}
// 시즌 2 포스터: 띄울 때가 되면 → 방송이 끝난 뒤 → 켤 때 차례(못 뜨면 다음에 켤 때)
async function startupPoster(){
 if(document.body?.dataset?.program==='bot')return;
 try{
  await seenFirst();
  const m=await import('./s2-poster.js');if(!m.posterDue())return;
  await untilOffAir();
  if(!(await startupGate.turn('poster')))return;
  await m.showS2Poster({openKiugi:typeof window.studioWindow?.openKiugi==='function'?()=>window.studioWindow.openKiugi():null});
 }catch{}
}
// 업데이트 없이 띄우는 안내 창(2026-12-03 server-popup.js — 사용자 "앞으로는 업데이트 안해도 우리가 원할 때 마다 안내창을 띄우고 바꿀 수 있도록"):
//  본체에 서버 안내 창 목록을 묻고(studioWindow.popups('list') — 봇 프로그램만) → 키우기 상태가 필요한 것이 있으면 f/kiugi/state 도 → 띄울 것 하나(popupChoice)
//  → 방송이 끝난 뒤 → 켤 때 차례('server' — 업데이트 소식 앞 · 닫히면 소식이 이어서 · 2026-12-13) → 다른 큰 창이 떠 있으면 놓아준다 → 본 것으로 적고 띄운다.
//  단추 동작: map-join = 키우기 화면 단추와 같은 f/kiugi/map join · kiugi-site = 본체 openKiugi · page:<화면> = 그 화면으로(있는 화면만). 봇 채팅에는 아무것도 보내지 않는다.
//  2026-12-12(대격변 — 지원 님 이벤트): 먼치킨 창 · 먼치킨 LIVE 안 먼치킨 화면(embed 다리) · 먼치킨 모바일(web-bridge)에서 같은 길로 뜬다 · 단추 discord(본체가 정한 초대 주소만)·pay(이용권 신청 화면) · 이 판이 모르는 동작은 [확인](닫기)으로.
//  2026-12-13(지원 님 "이벤트 안내창 LIVE랑 휴대폰에도 띄워줘"): 먼치킨 LIVE 본 창이 직접 띄운다(server-popup-studio.js) → LIVE 안 먼치킨 화면(?embed=1)과 LIVE 와 이어진 먼치킨 창은
//   LIVE 가 띄울 수 있는 안내(server-popup.js liveCan)면 건너뛴다(두 번 뜨지 않게). LIVE 가 못 하는 안내(키우기 대상·map-join·page:)는 지금처럼 띄운다.
async function liveShellOnline(){try{const r=await fetch('/api/bot/studio-together',{cache:'no-store'});if(!r.ok)return false;return(await r.json())?.link?.online===true;}catch{return false;}}
async function startupServerPopup(){
 const decided=startupGate.hold('server');
 try{
  await seenFirst();
  const list=window.studioWindow?.popups;if(typeof list!=='function')return;
  const m=await import('./server-popup.js');
  // 2026-12-12(대격변 — 지원 님 이벤트): 먼치킨에 로그인했으면 회원 열쇠(해시)로 서버 본 기록도 — PC·먼치킨 LIVE 안·먼치킨 모바일에서 같은 사람에게 한 번만(once)·하루 한 번만(daily)
  let key=null;try{const st=await Promise.resolve(window.studioWindow?.account?.('status'));key=await m.popupKey(st?.member?.id);}catch{}
  const ask=async()=>{const popups=m.cleanPopups(await Promise.resolve(key?list('list',{key}):list('list')).catch(()=>[]));let state=null;if(m.needsKiugi(popups)){try{state=await api('f/kiugi/state');}catch{}}
   // 이미 이용권을 산 사람에게는 안 띄우는 안내(no-pass): 이용권 상태 — 이번에 켠 뒤 서버에 새로 물은 답이 아니면 한 번 새로 묻는다
   let pass=null;if(m.needsPass(popups)&&typeof window.studioWindow?.account==='function'){try{pass=await window.studioWindow.account('pass');if(pass&&pass.applies!==false&&pass.fresh===false)pass=await window.studioWindow.account('pass',{refresh:true});}catch{}}
   return m.popupChoice(popups,{state,pass,remote:m.remoteSeen(popups)});};
  let pick=await ask();if(!pick)return;
  // LIVE 안 먼치킨 화면: LIVE 본 창이 띄울 수 있는 안내면 맡긴다(LIVE 가 못 하는 키우기·화면 이동 안내만 여기서)
  if(isEmbed()){if(m.liveCan?.(pick))return;}
  const t=Date.now();await untilOffAir();if(Date.now()-t>60000){pick=await ask();if(!pick)return;}
  // 먼치킨 LIVE 가 이 먼치킨과 이어져 켜져 있으면 LIVE 본 창이 띄운다(server-popup-studio.js — 2026-12-13) · 먼치킨 창은 건너뛴다(두 번 뜨지 않게 · 휴대폰 먼치킨은 묻지 않는다)
  if(!document.documentElement?.hasAttribute?.('data-web')&&m.liveCan?.(pick)&&await liveShellOnline())return;
  const took=await startupGate.turn('server');decided();if(!took)return;
  if(document.querySelector('dialog[open], .wn-back, .s2p-back, .mgp-back, .bp-back, .amb-back, .svp-mark, [role="dialog"][aria-modal="true"]')){startupGate.release('server');return;}
  m.markPopupSeen(pick.id);if(key)void Promise.resolve(list('seen',{key,id:pick.id})).catch(()=>{});
  const act=async action=>{
   if(action==='map-join'){toast(mapJoinText((await api('f/kiugi/map',{answer:'join'}))?.map));if(page==='kiugi'&&!dirty)void navigate('kiugi');return;}
   if(action==='kiugi-site'){if(typeof window.studioWindow?.openKiugi==='function')await window.studioWindow.openKiugi();return;}
   // 디스코드(먼치킨 DJ 모임 — 본체가 정한 한 주소만) · 이용권(먼치킨.com 이용권 신청 화면 — 로그인했으면 로그인된 채로)
   if(action==='discord'){if(typeof window.studioWindow?.openDiscord!=='function')throw Error('여기서는 디스코드를 열 수 없어요.');await window.studioWindow.openDiscord();return;}
   if(action==='pay'){if(typeof window.studioWindow?.account!=='function')throw Error('여기서는 이용권 화면을 열 수 없어요.');const r=await window.studioWindow.account('web',{go:'apply'});if(r&&r.ok===false)throw Error(String(r.error||'이용권 화면을 열지 못했어요. 잠시 뒤 다시 눌러 주세요.'));return;}
   const key=action.startsWith('page:')?action.slice(5):'';if(key&&Object.hasOwn(names,key))void navigate(key);
  };
  serverPopupOpen=m.showServerPopup(pick,{act,never:id=>m.markPopupNever(id)});
  await serverPopupOpen;
 }catch{}finally{decided();}
}
// 영토 지도 참가 안내 창(2026-12-03 s2-join-poster.js — 사용자 "지도에 참가중이지 않고 키우기만 쓰는 사람들 대상으로 안내창이 떴으면 좋겠어"):
//  엔진 키우기 상태(f/kiugi/state)로 띄울 때면(joinChoice — 키우기 켜짐·시즌 중·영토 서버 있음·지도 참가 안 함·한국 날짜로 오늘 처음) → 방송이 끝난 뒤
//  → 켤 때 차례('map' — 업데이트 소식 다음, 베타 모집 앞 · 못 잡으면 다음에 켤 때) → 다른 큰 창이 떠 있으면 놓아준다 → 본 것으로 적고 띄운다
//  → [지도에 참가하기]는 키우기 화면 단추와 같은 f/kiugi/map join(창 안에서 "참가했어요"로 바뀐다) · 키우기 화면을 보고 있었으면 다시 그린다.
//  엔진이 막 켜지는 중이면 3초 간격으로 몇 번 다시 묻는다. 베타 창처럼 시작하자마자 문지기에 'map' 을 "정하는 중"으로 걸어 둔다(뒤 차례가 먼저 잡지 않게, 최대 25초).
//  방송을 오래 기다렸으면(1분 넘게) 띄우기 전에 한 번 더 묻는다(그사이 다른 창에서 참가했을 수 있다). 봇 채팅에는 아무것도 보내지 않는다.
async function startupMapJoin(){
 // 봇은 홈 대신 키우기 안에서 지도 참여를 안내해요.
 if(document.body?.dataset?.program==='bot')return;
 const decided=startupGate.hold('map');
 try{
  await seenFirst();
  const m=await import('./s2-join-poster.js');
  const ask=async()=>{for(let i=0;i<5;i++){try{return await api('f/kiugi/state');}catch(e){if(e?.status)return null;}await new Promise(r=>setTimeout(r,3000));}return null;};
  let state=await ask();if(!m.joinChoice(state))return;
  const t=Date.now();await untilOffAir();if(Date.now()-t>60000){state=await ask();if(!m.joinChoice(state))return;}
  const took=await startupGate.turn('map');decided();if(!took)return;
  if(document.querySelector('dialog[open], .wn-back, .s2p-back, .mgp-back, .bp-back, .amb-back, [role="dialog"][aria-modal="true"]')){startupGate.release('map');return;}
  m.markJoinSeen();
  const r=await m.showJoinPoster({join:()=>api('f/kiugi/map',{answer:'join'}),openKiugi:typeof window.studioWindow?.openKiugi==='function'?()=>window.studioWindow.openKiugi():null});
  if(r?.joined&&page==='kiugi'&&!dirty)void navigate('kiugi');
 }catch{}finally{decided();}
}
// 추억앨범 베타테스터 모집 큰 창(2026-11-25 beta-poster.js): 본체가 이용권 적용 판(배포용)에서만 모집 상태를 알려 준다(account 'beta' — 개인용·심사용은 applies:false).
//  띄울 때면(betaChoice — 모집 중·남은 자리·앨범 없음·신청 안 함·한국 날짜로 오늘 처음 / 뽑혔으면 한 번) → 방송이 끝난 뒤 → 켤 때 차례('beta' — 못 잡으면 다음에 켤 때)
//  → 다른 큰 창이 떠 있으면 놓아준다(다음에 켤 때) → 띄우고 본 것으로 적는다(닫기·신청하기 모두 그날 끝)
//  → [이 PC에서 신청]·[주소 정하기](답 apply — 2026-11-26 안 A)는 먼치킨.com/album 베타 화면(#go=beta — 로그인된 채) · [내 앨범 열기]는 서버가 알려 준 내 앨범 주소.
//  방송을 오래 기다렸으면(1분 넘게) 띄우기 전에 한 번 더 묻는다(그사이 10명이 다 뽑혔을 수 있다).
//  마지막 고침 B(2026-11-25): 시작하자마자 문지기에 'beta' 를 "정하는 중"으로 걸어 둔다(startupGate.hold) — 서버 답이 늦어도 뒤 차례(시즌 2 포스터·사용 안내)가
//   먼저 잡지 않게. 자기 차례를 마치거나(잡았든 못 잡았든) 띄우지 않기로 정하면 풀어 준다(문지기가 최대 25초만 기다린다).
//   다른 창 고르기는 사용 안내·PC 모드 진단 안내(pc-mode-ui.js)와 같은 목록. 브라우저를 열지 못하면(ok:false) 알림으로 알린다.
// 왼쪽 메뉴 "추억앨범" 칸 위 작은 "테스터 모집중"(2026-11-27 사용자 "거기 위에 작게 테스터 모집중이 뜨게 해줘 상시"):
//  베타 모집 중이고 앨범·신청이 없는 DJ 에게(추억앨범 화면 맨 위 베타 칸과 같은 betaState 'recruit') · 켤 때 · 추억앨범 화면이 물을 때(album-ui.js) 다시 그린다(주기 확인은 따로 두지 않는다 — 상태 확인 하나만 돈다).
//  본체가 모르면(개인용·심사용 {ok:false} · 못 닿음) 그대로 둔다. 표시는 CSS(control-desk.css body[data-beta-recruit=on]).
async function paintBetaNav(status){
 if(status?.ok!==true)return;
 try{const {betaState}=await import('./album-ui.js');document.body.dataset.betaRecruit=betaState(status,'apply')==='recruit'?'on':'off';}catch{}
}
// 켤 때 한 번. 봇 프로그램만(송출 화면·통합판은 본체가 모름 → 그대로).
async function startupBetaNav(){
 const acc=window.studioWindow?.account;if(typeof acc!=='function')return;
 await paintBetaNav(await Promise.resolve(acc('beta')).catch(()=>null));
}
async function startupBeta(){
 const decided=startupGate.hold('beta');
 try{
  await seenFirst();
  const acc=window.studioWindow?.account;if(typeof acc!=='function')return;
  const m=await import('./beta-poster.js'),ask=()=>Promise.resolve(acc('beta')).catch(()=>null);
  let status=await ask();if(!m.betaChoice(status))return;
  const t=Date.now();await untilOffAir();if(Date.now()-t>60000)status=await ask();
  const took=await startupGate.turn('beta');decided();if(!took)return;
  const kind=m.betaChoice(status);
  if(!kind||document.querySelector('dialog[open], .wn-back, .s2p-back, .mgp-back, .bp-back, .amb-back, [role="dialog"][aria-modal="true"]')){startupGate.release('beta');return;}
  m.markSeen(kind);
  const answer=await m.showBetaPoster({kind,status}),host=status?.mine?.album?.host;
  const opened=answer==='apply'?acc('web',{go:'beta'}):answer==='album'&&typeof host==='string'&&host?acc('open',{url:'https://'+host+'/'}):null;
  const r=opened&&await Promise.resolve(opened).catch(()=>({ok:false}));
  if(r&&r.ok===false)toast(r.error||'브라우저를 열지 못했어요. 기본 브라우저를 확인해 주세요.');
 }catch{}finally{decided();}
}
// 먼치킨 엠베서더 축하 창(2026-11-28 — 작업 폴더 기획\엠베서더-20261128, ambassador-poster.js): 운영자가 엠베서더로 고른 DJ 가 봇을 켰을 때 한 번.
//  본체 이용권 상태(account 'pass')가 이번에 켠 뒤 서버에 새로 물은 답이 될 때까지 기다린다(waitFreshPass — 안 오면 이번엔 안 띄움 · 지난 저장값으로 정하지 않는다).
//  새 답이 엠베서더 + 아직 안 봄(ambassadorChoice — 엠베서더가 아니면 본 표시를 지운다) → 방송이 끝난 뒤 → 켤 때 차례('amb' — 매니저 큰 창 다음)
//  → 다른 큰 창이 떠 있으면 놓아준다(다음에 켤 때) → 본 것으로 적고 띄운다 → [내 추억앨범 보기]는 먼치킨.com/album 내 정보(account web go 'me' — 로그인된 채).
//  베타 창처럼 시작하자마자 문지기에 'amb' 를 "정하는 중"으로 걸어 둔다(뒤 차례 — 업데이트 소식·베타·포스터·사용 안내 — 가 먼저 잡지 않게, 최대 25초).
//  방송을 오래 기다렸으면(1분 넘게) 띄우기 전에 서버에 한 번 더 묻는다(그사이 운영자가 풀었을 수 있다 — account 'pass' refresh, 검토-봇 Minor 1). 봇 채팅에는 아무것도 보내지 않는다.
async function startupAmbassador(){
 const decided=startupGate.hold('amb');
 try{
  await seenFirst();
  const acc=window.studioWindow?.account;if(typeof acc!=='function')return;
  const m=await import('./ambassador-poster.js'),ask=()=>Promise.resolve(acc('pass')).catch(()=>null),askAgain=()=>Promise.resolve(acc('pass',{refresh:true})).catch(()=>null);
  let view=await m.waitFreshPass(ask);if(m.ambassadorChoice(view)!=='show')return;
  const t=Date.now();await untilOffAir();if(Date.now()-t>60000){view=await m.waitFreshPass(askAgain);if(m.ambassadorChoice(view)!=='show')return;}
  const took=await startupGate.turn('amb');decided();if(!took)return;
  if(document.querySelector('dialog[open], .wn-back, .s2p-back, .mgp-back, .bp-back, .amb-back, [role="dialog"][aria-modal="true"]')){startupGate.release('amb');return;}
  m.markAmbassadorSeen({view});
  if(await m.showAmbassadorPoster()!=='album')return;
  const r=await Promise.resolve(acc('web',{go:'me'})).catch(()=>({ok:false}));
  if(r&&r.ok===false)toast(r.error||'브라우저를 열지 못했어요. 기본 브라우저를 확인해 주세요.');
 }catch{}finally{decided();}
}
// 창이 작업 표시줄로 내려가 있어도 쉰다(2026-11-20 — board-kit.js pageHidden)
const windowHidden=()=>pageHidden();
function statusTick(){if(windowHidden())return;refreshStatus().then(()=>booted||boot()).catch(()=>{});}
// 통장 잔액은 창으로 돌아왔을 때 한 번 다시 읽는다(보던 표가 5초마다 움직이지 않게).
function bankReturn(){if(page==='bank'&&!dirty&&!windowHidden()&&$('#balance-list'))void loadBalances({auto:true});}
if(initialPage==='chat')void chatPage();else try{await refreshStatus();await boot();}catch(e){$('#content').innerHTML=`<section class="panel error">${escape(e.message)}</section>`;}finally{setInterval(statusTick,5000);document.addEventListener('visibilitychange',()=>{if(!windowHidden()){statusTick();bankReturn();}});window.addEventListener('focus',bankReturn);}
