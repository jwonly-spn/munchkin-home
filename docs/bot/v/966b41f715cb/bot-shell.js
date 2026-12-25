// 봇 프로그램(스푼 API 봇으로만 일하는 먼치킨)의 틀: 머리줄(봇 상태 · 소리 상태 · 정지 · 콘텐츠 · 채팅 보기) · 알림 띠 하나 · 업데이트 한 줄 · 오른쪽 채팅 칸 · 대시보드의 "시작하기"와 "예전 기록".
// manager.js 가 build-info 로 봇 프로그램인 것을 알았을 때만 부른다. 통합판(program 없음)은 이 파일을 쓰지 않는다(화면이 예전 그대로).
// 방송하면서 1~2초 보고 한 번 누르는 화면이라 큰 글씨, 적은 단추. 색은 프로그램 색(refined-theme.css 의 var(--…)) 그대로, 모양은 bot.css.
// 위쪽(setupSteps·alertFor·statePill·soundChip·linksSummary·…Html)은 문서 없이 돈다(노드 시험에서 바로 불러 쓴다).
// 다른 조각과의 약속은 모두 "있으면 쓴다": #bar-slot · #more-menu(manager.html), window.junApp · jun-status(manager.js), chat.setRoom(bot-chat-ui.js), studioWindow.restartEffects(본체).
import {setupUpdates} from './update-ui.js';
import {pageHidden} from './board-kit.js';
import {roomState,ownerMismatch,idWarning,SPOON_WAITING} from './spoon-link-ui.js';
import {mountBotChat,ChatFeed} from './bot-chat-ui.js';
// 방송 알림 캐릭터(2026-12-19): 방송 중 오른쪽 아래 고양이가 후원을 알린다(본 창만)
import {mountBroadcastNotice,createGiftGate,botGiftRow,createOnceGate,gaugeDoneEvents,auctionWonEvents} from './broadcast-notice.js';
import {focusStore} from './focused-chat.js';
// 송출 한 창(2026-12-05 사용자 "최종적으론 송출 프로그램 하나만 켜도 다 가능하게" — 설계 5.5): 송출 창 안에 끼워 넣은 먼치킨 화면(?embed=1)인지
import {isEmbed} from './embed-mode.js';
import {mountQuotaChoice} from './quota-choice-ui.js';
import {FOLLOW_SCOPE_TEXT,FOLLOW_BLOCKED_TEXT,DUPLICATE_TEXT,TAKE_OVER_LABEL,TAKE_OVER_TWICE,MANAGER_NOTE,NOT_MANAGER_NOTE,MANAGER_WHY,managerHow,managerBandText,blockedNote,blockedHow,kiugiNameText,BOT_NAME_DEFAULT} from './manager-note.js';
// "먼치킨을 꼭 매니저로" 큰 창(2026-11-15 — 방송 중 매니저 아님: 곧바로·10분마다 3번까지, 방송 전 아직 지정 안 함: 이번에 켠 동안 한 번)
import {createPopGate,showManagerPop} from './manager-pop.js';
// 첫 방송 매니저 지정 끝까지 도와주기(2026-12-12 대격변 더하기 5): 처음 쓰는 DJ 는 봇이 들어온 순간 그림 안내 · 됐으면 "됐어요 ✓" · 방송 끝에 고정 매니저 안내
import {createGuideGate,showManagerGuide,GUIDE_FIXED_KEY} from './manager-guide.js';
// 켤 때 뜨는 큰 창은 한 번에 하나(2026-11-17 UI 검토 B5) — 방송 전 매니저 큰 창도 여기에 든다
import {startupGate,noteLive,roomLive} from './startup-gate.js';
// PC 모드(2026-11-20 pc-mode-ui.js): ⋯ 메뉴의 PC 모드 줄 · 모드 목록 · 처음 켤 때 사양 진단 안내
import {installPcModeUi} from './pc-mode-ui.js';
// 먼치킨 이용권(2026-11-07, 배포용 봇만 — pass-ui.js): 1월 1일부터 막힘 띠·머리줄·창, 1월 1일 전 유료화 안내 띠(#bot-notices 한 줄 자리 — 2026-11-23 부터)
// 화이트 갤러리 틀(2026-11-19 — 윗줄 작은 등·⋯ 메뉴 차례): wg-frame.js
import {installFrame,installSeat,ICONS as WG_ICONS} from './wg-frame.js';
import {passAlert,passPill,passNotice,passNoticeBand,passSoonHidden,hidePassSoon,passView,openPassDialog,runPassStep,PASS_VIEW_MS} from './pass-ui.js';
// PC·휴대폰 기록 자동 잇기(2026-12-09 웹 봇 계획 2 과제 8 — sync-ui.js): 띠는 #bot-notices 맨 앞 · 자동 잇기가 방송을 맡아 기다리는 동안 "확인 필요" 띠를 겹쳐 띄우지 않는다
import {syncBands,syncBandEl,syncHoldsRoom,syncRoomNeedsAdopt} from './sync-ui.js';
const syncNow=()=>{try{return typeof window==='undefined'?null:window.junSync?.status?.()??null;}catch{return null;}};

const esc0=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=key=>{try{return localStorage.getItem(key);}catch{return null;}},write=(key,value)=>{try{localStorage.setItem(key,value);}catch{}};
// 틀이 마지막으로 받은 방 상태. manager.js 가 room 을 넘기지 않고 setupSteps 를 불러도 같은 그림이 나오게 기본값으로 쓴다.
// good = 마지막으로 제대로 받은 방 상태(엔진이 잠깐 답하지 않는 동안 시작하기 칸이 끝난 단계를 다시 "할 일"로 그리지 않게).
const shell={room:null,good:null};
// 지금 방 상태(GET /api/open-room 의 답 — botName·follow …). 잠깐 못 받았으면 마지막으로 받은 것. 상황판 무대(board-stage-ui.js)가 window.junApp.room() 으로 읽는다(봇 계정 닉네임·팔로우 상태를 알림 띠와 같은 곳에서).
export const shellRoom=()=>(!shell.room||shell.room.state==='unavailable')&&shell.good?shell.good:shell.room;
// "매니저로 지정했어요"를 DJ가 눌렀다(프로그램은 스푼 앱에서 한 일을 볼 수 없다). 입장 알림을 한 번이라도 받으면(room.joinSeenEver) 이것 없이도 끝난 것으로 본다.
const MANAGER_KEY='jun-bot-manager-done';
export const ENGINE_DOWN_TEXT='먼치킨이 잠깐 응답하지 않아요. 곧 다시 이어져요.';
// 30초 넘게 답이 없으면(사용성 점검 55 — 오래 끊겨도 "곧 다시 이어져요"만 떠 기다리기만 했다) 할 일을 알려 준다
export const ENGINE_LONG_DOWN_TEXT='먼치킨이 30초 넘게 응답하지 않아요. 인터넷을 확인하거나 먼치킨을 다시 켜 주세요.',ENGINE_LONG_DOWN_MS=30000;
export const PAUSED_TEXT='봇을 멈춰 두었어요. 인사·명령어·포인트가 쉬고 있어요.';
export const RECORDS_NOTE='단골의 통장·킵은 예전 기록과 이어 준 뒤에 보여요. 잇기 전에는 새 번호(jl-1, jl-2 …)로 따로 쌓여요.';
// 입장 알림이 오지 않을 때의 알림 띠(엔진이 joinWarningText 로 봇 계정 이름을 넣어 주면 그 글을 쓴다) · 시작하기의 매니저 칸 설명:
// 매니저 안내 두 문장(manager-note.js — 2026-10-20 여섯 곳을 하나로). 스푼 v1.1.0 부터 방송 중에 매니저로 지정해도 다시 연결하지 않아도 몇 초 안에 반영된다
// (알림 띠의 "다시 연결"(go:'regrade')은 연결이 이상할 때 DJ 가 쓰라고 남겨 둔다). 고정 매니저는 봇이 방송을 켜면 저절로 DJ 를 팔로우한 뒤에(manager-note.js MANAGER_FIXED_NOTE).
// 2026-11-07(완전형 2번): 방송 중 경고는 "이번 방송은 입장 인사가 늦어요 — … 방송이 끝나면 고정 매니저로" 한 글(NOT_MANAGER_NOTE) + [하는 법].
//  방송 전에 해 둘 것의 매니저 칸은 고정 매니저(스푼: 봇 계정이 DJ 를 팔로우해야 지정 가능 — 봇은 방송에 들어간 뒤 저절로 팔로우)를 차례로.
export const JOIN_WARN_TEXT=NOT_MANAGER_NOTE;
// 2026-11-15(사용자 "매니저를 줘야 정상 작동된다고 제대로 알려줘"): 매니저 칸은 "나중에 해도 돼요"가 아니라 "꼭 해 주세요"(MUST_TAG).
export const MANAGER_STEP_TEXT='먼치킨이 제대로 일하려면 꼭 해야 해요. 고정 매니저로 두면 방송마다 따로 지정하지 않아도 들어온 사람에게 바로 인사하고, 팔로우 감사도 나가요.';
export const SETUP_TITLE='방송 전에 해 둘 것';
// UIUX 고침 2(2026-12-12 지원 님 "추천대로" — 검토 s1 시안 A): 이 칸은 홈 맨 위 카드. 몇 단계 남았는지(n / m)와 막대, 다 하면 저절로 숨고 [도움] › "첫 방송 준비 다시 보기"로 다시 연다(SETUP_AGAIN_KEY — 이 PC, [닫기]로 지움).
export const SETUP_AGAIN_SUB='모두 끝냈어요. 다 보셨으면 [닫기]를 눌러 주세요.';
export const SETUP_AGAIN_KEY='jun-setup-again';
export const setupAgain=()=>read(SETUP_AGAIN_KEY)==='1';
// 입장 알림 확인 칸을 DJ 가 "나중에 확인"으로 넘겼다(이 PC 에만 — 매니저 칸을 끝낸 뒤에만 보이는 단추)
const JOIN_SKIP_KEY='jun-bot-join-skip';
export const JOIN_SCOPE_TEXT='입장 알림 권한이 빠져 있어 입장 인사가 늦게 나가요. "스푼 다시 연결"을 눌러 모두 허용해 주세요.';
// 2026-10-09 여러 DJ 점검: 방송 중에 스푼 연결이 끊겨(토큰 갱신 실패 — 다시 연결 필요) 봇이 멈췄을 때 · 연결 서버에 1분 넘게 닿지 않을 때 · 스푼 채팅 한도(앱 전체 합산)가 바닥일 때.
// 채팅 한도 글은 엔진의 chat-pacing.mjs LEVEL_TEXT 와 같다(화면 파일은 엔진 파일을 불러오지 못해 옮겨 적는다 — 시험이 같은지 본다).
export const LOST_TEXT='방송 중에 스푼 연결이 끊겨 봇이 멈췄어요. "스푼 다시 연결"을 누르고 브라우저에서 "허용"을 누르면 바로 다시 일해요.';
// 다른 스푼 계정으로 연결한 것 같을 때(2026-10-22 — 엔진 wrongAccount): owner = 연결한 계정이 이 기록의 DJ 와 다름, studio = 송출은 방송 중인데 연결한 계정에서 방송을 못 찾음
export const WRONG_ACCOUNT_TEXT=Object.freeze({
 owner:'스푼에 연결한 계정이 방송하는 DJ 계정과 달라요. 이대로면 봇이 방송에 들어가지 못해요. "스푼 다시 연결"을 누르고, 브라우저에서 방송하는 계정으로 로그인해 "허용"을 눌러 주세요.',
 studio:'송출은 방송 중인데, 스푼에 연결한 계정에서는 방송을 찾지 못했어요. 다른 계정으로 연결된 것 같아요. "스푼 다시 연결"을 누르고, 브라우저에서 방송하는 계정으로 로그인해 "허용"을 눌러 주세요.',
 // 2026-10-25: 기록 주인 키를 아직 모르는데 이전에 연결했던 계정과 다른 계정으로 연결됨(엔진 wrongAccount.kind 'changed')
 changed:'이전에 연결했던 스푼 계정과 다른 계정으로 연결됐어요. 방송하는 계정이 맞는지 확인해 주세요.'
});
// 스푼에서 방송이 끝났는데 송출은 아직 방송 중으로 알 때(엔진 wrongAccount.kind 'ended' — 2026-11-22 스푼이 4시간에 끝낸 방송). 계정은 맞다 — 다시 연결하라고 하지 않는다.
export const LIVE_ENDED_TEXT='스푼에서 방송이 끝났어요. 송출에서 "방송 종료"를 누른 뒤 다시 시작하면 봇이 따라 들어가요.';
// 닉네임 뒤 조사(받침이 있으면 앞 것): 한글이 아니면 둘 다 적는다
export function josa(name,withB,withoutB){const c=String(name||'').trim().slice(-1).charCodeAt(0);if(!(c>=0xAC00&&c<=0xD7A3))return withB==='이'?'이(가)':withB==='이에요'?'(이)에요':withB+'('+withoutB+')';return (c-0xAC00)%28?withB:withoutB;}
// 방송 계정 닉네임을 알 때(엔진 wrongAccount.name — 2026-10-25): "방송 계정 '닉네임'이 맞나요?"
export function wrongAccountText(w){
 const name=typeof w?.name==='string'?w.name.trim():'';
 if(!name||!['owner','changed'].includes(w?.kind))return WRONG_ACCOUNT_TEXT[w?.kind]||'';
 const ig=josa(name,'이','가');
 return w.kind==='owner'?`방송 계정 '${name}'${ig} 아닌 다른 계정으로 연결된 것 같아요. 이대로면 봇이 방송에 들어가지 못해요. "스푼 다시 연결"을 누르고 '${name}' 계정으로 "허용"해 주세요.`
  :`이전과 다른 스푼 계정으로 연결됐어요. 방송 계정이 '${name}'${ig} 맞다면 "스푼 다시 연결"을 누르고 그 계정으로 "허용"해 주세요.`;
}
export const TOKEN_TROUBLE_TEXT='스푼 연결 서버에 1분 넘게 닿지 않아요. 지금은 봇이 일하지만, 오래 이어지면 봇이 잠시 쉴 수 있어요. 저절로 다시 해 보고 있어요.';
// 저장 공간(2026-10-20 — 엔진 disk-watch.mjs 가 상태의 disk 로 알려 준다: 500MB 아래 low, 저장이 "디스크 꽉 참"으로 실패하면 full)
export const DISK_FULL_TEXT='PC 저장 공간이 다 차서 후원·채팅 기록을 저장하지 못하고 있어요. 필요 없는 파일을 지워 공간을 늘려 주세요.';
export const diskLowText=d=>Number.isFinite(d?.freeMb)?`PC 저장 공간이 ${d.freeMb.toLocaleString('ko-KR')}MB밖에 남지 않았어요. 다 차면 후원·채팅 기록을 저장하지 못해요. 필요 없는 파일을 지워 주세요.`:'PC 저장 공간이 거의 남지 않았어요. 다 차면 후원·채팅 기록을 저장하지 못해요. 필요 없는 파일을 지워 주세요.';
// 통장 저장이 1분 넘게 안 끝남(2026-12-24 — 엔진 runtime.bankSlow 가 상태의 bankSlow 로 알려 준다. 끝나면 저절로 사라진다)
export const BANK_SLOW_TEXT='통장 저장이 1분 넘게 안 끝나고 있어요. 계속 그대로면 봇을 껐다가 다시 켜 주세요.';
export const CHAT_LEVEL_TEXT=Object.freeze({
 critical:'스푼 채팅 한도가 거의 남지 않아 입장·퇴장 인사와 자동 안내를 쉬고 있어요. 명령어 답장·후원 감사는 그대로 보내요.',
 out:'오늘 스푼 호출 한도(DJ 한 명마다 하루 20,000번)를 다 써서 봇이 채팅을 보내지 못하고 있어요. 한도가 다시 차면 저절로 다시 보내요.'
});
// 기록이 없을 때(2026-10-20 — 10/16 새 DJ 가 "새로 시작"을 건너뛰고 연결·켜기만 해 봇이 들어오지 않던 일, 1.0.0 점검 ux-copy 높음 1):
//  시작하기 2·3단계 단추는 1단계(기록) 전에는 눌리지 않고 이 글을 작게 보인다. 그래도 연결·켜짐인데 기록이 없으면 빨간 띠(alertFor)·머리줄 "기록 없음".
// 처음 켜기 쉽게(2026-11-14 — 새로 설치한 봇 PC 14대 중 3대가 스푼 연결을 한 번도 안 하고 떠났고, 그중 1대는 "기록 시작하기"조차 누르지 않았다):
//  ① 기록이 하나도 없는 새 PC 면 "새로 시작"을 저절로 해 둔다(manager.js autoFresh — 이 판단은 autoFreshOk).
//     이 PC 에 에디봇 통장·룰렛·산책 기록이 있으면(import-preview available — 그 통째 옮기기는 기록이 없는 PC 에서만 된다)·묻지 못했으면 저절로 만들지 않고 예전처럼 고르게 한다.
//     다른 봇(에디봇·ZIZI·에디냥) 가져오기는 새 기록 위에서도 결과가 같다(엔진 migrate 는 원래 새 기록을 먼저 만든 뒤 넣는다). PC 옮기기는 새 기록을 안전 백업한 뒤 바꾼다.
//  ② 스푼 연결 차례면 "방송 전에 해 둘 것" 대신 그 단추 하나를 크게(setupHtml 의 bot-hero). 차례 목록은 그 아래에 접어 둔다.
//  ③ 고정 매니저·입장 알림 확인은 "나중에 해도 돼요"(안 해도 봇은 들어온다 — 인사만 조금 늦다).
export function autoFreshOk({imported=null,preview=null,program='bot',page=''}={}){
 return program==='bot'&&imported===false&&!page&&Boolean(preview)&&preview.available===false;
}
export const LINK_HERO_TITLE='스푼 연결만 하면 끝나요';
export const LINK_HERO_AGAIN='스푼 다시 연결만 하면 돼요';
export const LINK_HERO_TEXT='방송하는 스푼 계정으로 로그인해 "허용"만 누르면 돼요. 그러면 방송을 켤 때 먼치킨이 들어와 인사·감사·명령어를 맡아요.';
export const LINK_HERO_LABEL='스푼 연결하기';
export const LINK_HERO_WARN='꼭 방송하는 스푼 계정으로 "허용"을 눌러 주세요. 봇 계정(먼치킨)이나 부계정으로 허용하면 봇이 방송에 들어가지 못해요.';
export const LATER_TAG='나중에 해도 돼요';
// 매니저 칸(2026-11-15 — 예전 "나중에 해도 돼요. 안 해도 봇은 들어와요(입장 인사만 조금 늦어요)"): 꼭 해야 하는 칸이라는 표시와 큰 칸 아래 안내
export const MUST_TAG='꼭 해 주세요';
export const MANAGER_MUST_TEXT=`꼭 해 주세요: 첫 방송에서 스푼 앱 청취자 목록의 봇 계정 ‘${BOT_NAME_DEFAULT}’${josa(BOT_NAME_DEFAULT,'을','를')} 매니저로 지정하고, 방송이 끝나면 고정 매니저로 두세요. ${MANAGER_WHY}`;
export const AUTO_FRESH_TOAST='먼치킨을 쓸 준비를 해 두었어요. 이제 스푼 연결만 하면 돼요.';
export const NEED_RECORDS_HINT='먼저 기록을 시작해 주세요';
export const RECORDS_STEP_TEXT='기록을 만들어야 봇이 방송에 들어가요. 처음이면 새로 시작, 다른 봇을 쓰셨다면 가져오기.';
export const NO_RECORDS_TEXT='기록이 없어 봇이 방송에 들어가지 못해요.';
// 기록이 없어 봇이 방송에 들어가지 못하는가: 스푼에 연결해 봇을 켰는데 기록(새로 시작·가져오기)이 없다(status.imported === false),
//  또는 엔진이 방송을 찾았지만 기록이 없어 봇을 켜지 못했다고 알려 줬다(방 상태 reason 'no-records'). 기록이 있다고 알면(imported === true) 아니다.
export function noRecords(spoon,room,status){
 if(status?.imported===true)return false;
 const s=spoon||{};
 return status?.imported===false&&Boolean(s.linked&&s.enabled)||room?.reason==='no-records';
}
// 방송 전에 해 둘 것(2026-11-07 완전형 2번 — 예전 이름 "시작하기"). spoon = studioWindow.spoonLink('status'), room = /api/open-room. 단추: action(강조) · more(보조).
//  action.disabled: 눌리지 않는 단추(그 아래 action.hint 를 작게 보인다). how: 칸 아래 작은 순서 목록(하는 법).
//  차례: 기록 → 스푼 연결(방송하는 계정인지 — 다른 계정이면 엔진 wrongAccount) → (가져온 기록이면 기록 주인) → 켜기 → 고정 매니저 → 입장 알림 확인.
//  근거(data.md 2절): 방송하는 중에 처음 깔고 연결한 DJ 6명은 모두 떠났고(입장 알림을 한 번도 못 받음 = 봇이 매니저가 아님), 방송 전에 미리 연결한 6명은 4명이 남았다.
//  입장 알림 확인은 입장 알림을 한 번이라도 받았으면(joinSeenEver) 끝. 매니저 칸을 끝냈다고 누른 DJ 는 "나중에 확인"으로 넘길 수 있다(joinSkip — 이 PC 에만).
export function setupSteps({imported=false,spoon=null,room=shell.room,managerDone=read(MANAGER_KEY)==='1',joinSkip=read(JOIN_SKIP_KEY)==='1'}={}){
 if((!room||room.state==='unavailable')&&shell.good)room=shell.good;
 const s=spoon||{},waiting=s.available===false,own=room?.owner||null,bot=String(room?.botName||'').trim().slice(0,40);
 const joined=room?.joinSeenEver===true,manager=joined||Boolean(managerDone),name=bot||BOT_NAME_DEFAULT;
 // 다른 스푼 계정으로 연결한 것 같다(엔진 wrongAccount): 연결 칸을 끝내지 않고 "스푼 다시 연결"
 const wrong=!waiting&&Boolean(s.linked)&&Boolean(room?.wrongAccount&&WRONG_ACCOUNT_TEXT[room.wrongAccount.kind]);
 const live=Boolean(s.enabled)&&room?.state==='live';
 const joinText=joined?(live&&room?.joinSeen===true?'지금 입장 알림을 받고 있어요. 봇이 매니저로 일하고 있어요.':'입장 알림을 받은 적이 있어요. 봇이 매니저로 일했어요.')
  :live&&room?.joinWarning===true?'이번 방송에서는 입장 알림이 오지 않아요 — 봇이 아직 매니저가 아니에요. 위의 매니저 칸을 봐 주세요.'
  :live?'방송 중이에요. 누가 들어오면 입장 알림이 오는지 여기에서 바로 보여요.'
  :'방송을 켜고 누가 들어오면 여기에 ✓ 가 떠요. ✓ 가 뜨면 봇이 매니저로 일하고 있는 거예요.';
 // 기록을 시작하기 전에는 연결·켜기 단추를 누를 수 없다(기록이 없으면 봇이 방송에 들어가지 못한다).
 const needRecords=imported?{}:{disabled:true,hint:NEED_RECORDS_HINT};
 // 예전 프로그램에서 가져온 기록(진짜 DJ 번호가 적힌 기록)은 첫 방송에서 "이 계정이 맞나요?"로 봇이 멈춘다 → 미리 답해 둘 수 있게 한다.
 // 새로 시작한 기록(기록 주인이 아직 없다)은 엔진이 첫 DJ 계정을 그대로 기억하므로 묻지 않는다.
 const askOwner=Boolean(imported)&&!waiting&&Boolean(s.linked)&&own?.guarded===true&&(own.state??'ok')==='ok'&&Number.isSafeInteger(own.ownerId)&&own.ownerId>0&&!own.keyKnown&&!own.local&&!own.trustNext;
 const steps=[
  {key:'records',done:Boolean(imported),title:'기록 시작하기',text:imported?'기록이 준비됐어요.':RECORDS_STEP_TEXT,action:imported?null:{label:'새로 시작',go:'fresh'},more:imported?null:{label:'다른 봇 기록 가져오기',go:'import'}},
  // hero: 기록이 준비됐는데 아직 연결 안 함 → setupHtml 이 이 칸 단추 하나를 크게 보인다(2026-11-14). relink: 연결이 끊겨 다시 연결.
  {key:'link',hero:Boolean(imported)&&!waiting&&!s.linked,relink:s.relink===true||wrong,done:!waiting&&Boolean(s.linked)&&!wrong,title:'스푼 계정 연결하기',text:waiting?'지금은 스푼 연결을 쓸 수 없어요. 잠시 뒤 다시 확인해 주세요.':wrong?wrongAccountText(room.wrongAccount):s.linked?'방송하는 DJ 계정과 연결됐어요.':'브라우저가 열리면 방송하는 DJ 계정으로 로그인하고 "허용"을 눌러요. 다른 계정으로 허용하면 봇이 방송에 들어가지 못해요.',action:waiting||(s.linked&&!wrong)?null:wrong?{label:'스푼 다시 연결',go:'connect'}:{label:s.connecting?'허용을 기다리는 중…':s.relink?'스푼 다시 연결':'스푼 연결',go:'connect',busy:Boolean(s.connecting),...(s.connecting?{}:needRecords)}},
  ...(askOwner?[{key:'owner',done:false,title:'이 PC의 기록이 이 DJ 계정의 것이 맞나요?',text:'방금 연결한 계정으로 방송하던 기록이면 눌러 주세요. 첫 방송에서 봇이 멈추지 않고 바로 일해요. 부계정으로 시험할 때는 누르지 마세요.',action:{label:'네, 맞아요',go:'owner-ok'}}]:[]),
  {key:'on',done:!waiting&&Boolean(s.enabled),title:'봇 켜기',text:waiting?'스푼 연결이 되면 켤 수 있어요.':s.enabled?'봇이 켜져 있어요. 방송을 켜면 봇 계정이 들어와요.':s.linked?'[켜기]를 누르면 방송에서 봇이 답해요.':'스푼 연결을 하면 저절로 켜져요.',action:!waiting&&s.linked&&!s.enabled?{label:'켜기',go:'turn-on',...needRecords}:null},
  // 고정 매니저(2026-11-07): 스푼은 고정 매니저를 DJ 를 팔로우한 계정만 받는다 → 봇이 방송에 들어간 뒤 저절로 팔로우(방송 중에만 되는 스푼 규칙)하고, 방송이 끝나면 DJ 가 지정한다.
  //  하는 법 세 줄(manager-note.js managerHow — 지금 바로 · 방송이 끝나면 · 팔로우 상태)은 끝나기 전까지만.
  {key:'manager',must:true,done:manager,title:`스푼 앱에서 봇 계정 ‘${name}’${josa(name,'을','를')} 고정 매니저로 두기`,text:joined?'입장 알림을 받고 있어요.':manager?'매니저로 지정했어요.':MANAGER_STEP_TEXT,...(manager?{}:{how:managerHow(name,room?.follow)}),action:manager||!imported||!s.linked||!s.enabled?null:{label:'다 했어요',go:'manager-done',plain:true}},
  // 입장 알림 확인: 입장 알림은 봇 계정이 그 방송의 매니저일 때만 온다(스푼) — 한 번이라도 받으면 매니저 지정이 된 것. 매니저 칸을 "다 했어요"로 끝냈는데 아직이면 "나중에 확인"
  {key:'join',optional:true,done:joined||(manager&&Boolean(joinSkip)),title:'입장 알림 확인',text:joinText,action:!joined&&manager&&!joinSkip?{label:'나중에 확인',go:'join-skip',plain:true}:null}
 ];
 // 지금 방송 중인지(준비 끝 안내의 말이 달라진다). manager.js 는 이 배열을 그대로 setupHtml 에 넘긴다.
 steps.live=live;steps.botName=name;steps.joined=joined;
 return steps;
}
// 할 일이 남았는지
export const setupDone=steps=>steps.every(s=>s.done!==false);
// 매니저 지정·입장 알림 확인만 남았다 = 방송을 켜면 봇이 들어온다
export const setupReady=steps=>steps.every(s=>s.key==='manager'||s.key==='join'||s.done===true);
// "처음 오셨나요?" 도움말의 단계 표시(2026-11-07): 방송 전에 해 둘 것과 같은 판단 → {records, link, manager, join} (모르면 null)
export function setupProgress(opts={}){
 const spoon=opts.spoon??shell.spoon,status=opts.status??shell.status;
 if(!spoon||!status)return null;
 const steps=setupSteps({imported:status.imported===true,spoon,...(opts.room!==undefined?{room:opts.room}:{})}),done=k=>steps.find(s=>s.key===k)?.done===true;
 return{records:done('records'),link:done('link'),manager:done('manager'),join:done('join')};
}
// [도움] 창의 "방송 전에 해 둘 것" 줄(UIUX 고침 2): 몇 단계 끝났는지 → {done, total, all, next}(모르면 null)
export function setupCount(opts={}){
 const spoon=opts.spoon??shell.spoon,status=opts.status??shell.status;
 if(!spoon||!status)return null;
 const steps=setupSteps({imported:status.imported===true,spoon,...(opts.room!==undefined?{room:opts.room}:{})});
 const three=firstSteps(steps);
 return{done:three.filter(s=>s.done===true).length,total:three.length,all:setupDone(three),next:three.find(s=>s.done===false)?.title||''};
}
// 홈과 [도움]에서 같은 세 단계로 센다. 연결 중에는 기록 주인 확인과 봇 켜기도 차례대로 안내한다.
export const MANAGER_HOW_LABEL='지정 방법 보기';
export function firstSteps(steps){
 const by=k=>steps.find(s=>s.key===k),rec=by('records')||{done:true},man=by('manager')||{done:true};
 const link=['link','owner','on'].map(by).find(s=>s&&s.done===false);
 const name=steps.botName||BOT_NAME_DEFAULT;
 let linkHeading=link?.title;
 if(link?.key==='link'){
  if(!link.action)linkHeading='스푼 연결 승인 대기 중';
  else if(link.action.busy)linkHeading='스푼에서 연결을 허용해 주세요';
  else linkHeading=link.relink?'방송할 스푼 계정을 다시 연결해 주세요':'방송할 스푼 계정을 연결해 주세요';
 }
 return[
  {key:'start',done:rec.done===true,title:'기록 준비',result:'기록이 준비됐어요',
   heading:'방송에 쓸 기록을 준비해 주세요',text:rec.text,action:rec.action,more:rec.more},
  {key:'link',hero:link?.hero===true,done:!link,title:'스푼 연결',result:'스푼 계정을 연결했어요',
   heading:linkHeading,
   text:link?.text,action:link?.action,more:link?.action?.go==='connect'?{label:'그림으로 보기',go:'connect-help'}:null},
  {key:'manager',done:man.done===true,title:'매니저 지정',result:'매니저로 지정했어요',
   heading:`‘${name}’${josa(name,'을','를')} 매니저로 지정해 주세요`,
   text:`${steps.live?'지금':'첫 방송에서'} 스푼 앱의 청취자 목록을 열어 주세요.\n${name}${josa(name,'이','가')} 매니저가 되면 입장 인사와 팔로우 감사를 보낼 수 있어요.`,
   more:{label:'지정했어요',go:'manager-done'},action:{label:MANAGER_HOW_LABEL,go:'manager-how'}}
 ];
}
export function setupHtml(steps,escape=esc0,{again=setupAgain()}={}){
 const three=firstSteps(steps),next=three.find(s=>!s.done);
 if(!next&&!again)return'';
 const current=next||{heading:SETUP_TITLE,text:SETUP_AGAIN_SUB,more:{label:'닫기',go:'setup-close'}};
 const button=(a,primary)=>a?`<button type="button" class="${primary?'primary':''}" data-step="${escape(a.go)}"${a.busy||a.disabled?' disabled':''}>${escape(a.label)}</button>`:'';
 const acts=button(current.more,false)+button(current.action,true);
 const total=three.length,doneN=three.filter(s=>s.done).length,pct=Number((doneN/total*100).toFixed(3));
 const top=`<div class="bot-setup-head"><div class="bot-setup-words"><div class="bot-setup-count">첫 방송 준비 <span>${total}단계 중 ${doneN}단계 완료</span></div><h2>${escape(current.heading)}</h2><p>${escape(current.text).replaceAll('\n','<br>')}</p></div>${acts?'<div class="bot-step-acts">'+acts+'</div>':''}</div>`;
 const bar=`<div class="bot-setup-bar" role="progressbar" aria-label="완료한 단계" aria-valuenow="${doneN}" aria-valuemin="0" aria-valuemax="${total}"><i style="width:${pct}%"></i></div>`;
 const CHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg>';
 const list=three.map((s,i)=>{
  const cur=s===next,state=s.done?'done':cur?'now':'later';
  return`<li class="bot-step${cur&&s.hero?' bot-hero':''}" data-done="${s.done}" data-state="${state}" data-key="${s.key}"><span class="bot-step-n" aria-hidden="true">${s.done?CHECK:i+1}</span><div${cur?' aria-current="step"':''}>${escape(s.done?s.result:s.title)}</div></li>`;
 }).join('');
 return`<section class="panel bot-setup bot-setup-card"${next?'':' data-again="1"'} aria-label="첫 방송 준비">${top}${bar}<ol>${list}</ol></section>`;
}
// /api/bot/open-links 의 요약. summary = {oldUnlinked, newUnlinked, suggested}(엔진이 주면). waiting = 청취자 신청 수.
export function linksSummary(d){
 const n=v=>Number.isSafeInteger(Number(v))&&Number(v)>=0?Number(v):null,s=d?.summary||{};
 return{locked:d?.locked===true,error:d?.error||'',oldUnlinked:n(s.oldUnlinked),newUnlinked:n(s.newUnlinked),suggested:n(s.suggested),waiting:n(d?.waiting)??(Array.isArray(d?.people)?d.people.filter(p=>p.request).length:0)};
}
// 대시보드의 "예전 기록" 칸. 지금 이을 수 있는 사람이 있을 때만 칸으로 보이고(맨 앞에 그 수), 이을 사람이 없으면 한 줄이거나 아무것도 없다.
// 방송 중(body[data-live=on])에는 bot.css 가 설명을 접어 한 줄로 보인다.
export function recordsHtml(sum,{escape=esc0,num=v=>Number(v||0).toLocaleString('ko-KR')}={}){
 if(sum.error)return`<p class="bot-records-line muted">예전 기록을 확인하지 못했어요. ${escape(sum.error)}</p>`;
 if(sum.locked)return`<section class="panel bot-records"><h2>예전 기록</h2><p>예전 기록 잇기는 ${SPOON_WAITING}이에요. 그동안 단골의 통장·킵은 새 번호로 따로 쌓여요.</p></section>`;
 const can=sum.suggested||0,asked=sum.waiting||0,old=sum.oldUnlinked||0;
 if(!can&&!asked)return old?`<p class="bot-records-line muted">아직 잇지 않은 예전 기록이 ${num(old)}명 있어요. 그 청취자가 방송에 들어오면 이을 수 있어요. <button type="button" class="bot-text-button" data-links="helper">기록 잇기 열기</button></p>`:'';
 const lead=[can?`지금 이을 수 있는 청취자 ${num(can)}명`:'',asked?`신청 ${num(asked)}명`:''].filter(Boolean).join(' · ');
 return`<section class="panel bot-records"><div class="panel-head"><div><h2>${escape(lead)}</h2><p class="bot-records-note">${escape(RECORDS_NOTE)}${old?` 아직 잇지 않은 예전 기록은 ${num(old)}명이에요.`:''}</p></div><div class="toolbar">${asked?`<button type="button" class="${can?'':'primary'}" data-links="requests">신청 보기</button>`:''}${can?'<button type="button" class="primary" data-links="helper">빠르게 잇기</button>':''}</div></div></section>`;
}
// 알림 띠 하나(가장 급한 것만). 없으면 null. action.go: 'open'(스푼 API 봇 화면) · 'turn-on' · 'connect' · 'check'(연결 서버에 다시 묻기) · 'owner-ok' · 'resume' · 'sound-retry'. action.twice: 두 번 눌러 확인하는 단추의 두 번째 글.
// status = /api/bot/status(봇 멈춤 · 기록이 있는지), down = 엔진이 응답하지 않음, home = 대시보드의 시작하기 칸이 같은 일을 안내하는 중,
// board = 방송 상황판을 보는 중(봇 멈춤·응답 없음은 상황판이 제자리에서 알리므로 띠를 겹쳐 띄우지 않는다), soundDown = 방송 중 30초 넘게 소리 창이 끊김.
// kiugi = 키우기 사이트 올리기 상태(본체 kiugiFanpage('status') — conflict 면 키우기 이름이 다른 DJ 와 겹쳐 올라가지 않는 중, 2026-11-07).
// how: 띠 안에 접어 둔 "하는 법" 줄들(단추 go:'how' 가 펴고 접는다 — 띠를 다시 그리지 않는 동안 그대로).
// pass = 본체의 이용권 상태(pass-ui.js passView — 없으면 엔진의 room.pass 로 본다. 배포용 봇 프로그램만 막는다).
// managerDone(2026-11-15): DJ 가 "매니저로 지정했어요"를 눌렀는가(이 PC 의 봇 창 — 엔진·송출 창에서는 모른다 → 입장 알림을 한 번이라도 받을 때까지 띠가 남는다).
export function alertFor({spoon=null,room=null,later=false,status=null,down=false,downLong=false,home=false,board=false,soundDown=false,canRestartSound=false,kiugi=null,pass=null,managerDone=read(MANAGER_KEY)==='1',sync=undefined}={}){
 if(down)return board&&!downLong?null:{key:'down',tone:'bad',text:downLong?ENGINE_LONG_DOWN_TEXT:ENGINE_DOWN_TEXT,action:null};
 // 저장 공간이 모자람(2026-10-20): 방송·상황판·스푼 승인과 상관없이 띄운다(기록을 잃지 않게 — PC 에서 직접 해결할 일이라 단추는 없다).
 if(status?.disk?.low)return{key:'disk',tone:'bad',text:status.disk.full?DISK_FULL_TEXT:diskLowText(status.disk),action:null};
 if(status?.bankSlow)return{key:'bank',tone:'bad',text:BANK_SLOW_TEXT,action:null};
 // 이용권이 없어 봇이 새 방송에 들어가지 않는다(2027-01-01 부터 — 2026-11-07): 스푼 연결 상태와 상관없이 먼저 알린다(상황판에서도).
 const pa=passAlert(pass,room);if(pa)return pa;
 const s=spoon||{};if(s.available!==true)return null;
 // 기록이 없어 봇이 방송에 들어가지 못한다(2026-10-20): 시작하기 칸을 보고 있어도·"나중에"를 눌렀어도 띄운다(아래 quiet 와 따로). 단추 하나로 새 기록.
 if(noRecords(s,room,status))return{key:'records',tone:'bad',text:NO_RECORDS_TEXT,action:{label:'새 기록으로 시작',go:'fresh'}};
 const ids=s.enabled?idWarning(room):null;
 if(ids)return{key:'ids',tone:'bad',text:ids.text,action:{label:'확인하기',go:'open'}};
 if(s.enabled&&ownerMismatch(room)){
  const kind=room?.owner?.state;
  if(kind==='confirm')return{key:'owner',tone:'warn',text:'처음 한 번만 확인해 주세요. 지금 방송하는 계정이 이 기록의 DJ가 맞나요?',action:{label:'맞아요',go:'owner-ok',twice:'한 번 더 누르면 봇이 일해요'},more:{label:'자세히',go:'open'}};
  return{key:'owner',tone:'bad',text:kind==='studio'?'MUMU Studio에 로그인한 계정이 이 기록의 DJ와 달라요. 이 방송에서는 봇이 쉬고 있어요.':'스푼에 연결한 계정이 이 기록의 DJ와 달라요. 이 방송에서는 봇이 쉬고 있어요.',action:{label:'확인하기',go:'open'}};
 }
 // 다른 스푼 계정으로 연결한 것 같다(엔진 wrongAccount — 2026-10-22): 봇이 방송을 찾지 못하고 조용히 기다리지 않게. 상황판에서도 띄운다.
 if(s.enabled&&room?.wrongAccount&&WRONG_ACCOUNT_TEXT[room.wrongAccount.kind])return{key:'account',tone:'bad',text:wrongAccountText(room.wrongAccount),action:{label:'스푼 다시 연결',go:'connect'}};
 // 스푼에서 방송이 끝났는데 송출은 아직 방송 중으로 안다(엔진 wrongAccount.kind 'ended' — 2026-11-22): 단추 없이 할 일 한 줄. 상황판에서도 띄운다.
 if(s.enabled&&room?.wrongAccount?.kind==='ended')return{key:'ended',tone:'bad',text:LIVE_ENDED_TEXT,action:null};
 // 방송 중에 스푼 연결이 끊겨 봇이 멈췄다(엔진 lostLive — 2026-10-09): 조용히 쉬지 않게 단추 하나로 다시 연결. 상황판에서도 띄운다(봇이 아예 멈춘 일이라).
 if(s.enabled&&room?.lostLive)return{key:'lost',tone:'bad',text:LOST_TEXT,action:{label:'스푼 다시 연결',go:'connect'}};
 // 다른 PC의 먼치킨이 같은 스푼 계정으로 연결해 이 PC의 봇이 멈췄다(DUPLICATE_CONNECTION — 2026-10-20 스푼 v1.1.0): 저절로 다시 붙지 않는다(두 PC가 서로 끊어 낸다).
 // 이 PC에서 쓰려면 두 번 눌러 가져온다(그 PC의 먼치킨이 같은 띠를 띄우고 멈춘다). 봇이 아예 멈춘 일이라 상황판에서도 띄운다.
 if(s.enabled&&room?.state==='duplicate')return{key:'duplicate',tone:'bad',text:DUPLICATE_TEXT,action:{label:TAKE_OVER_LABEL,go:'take-over',twice:TAKE_OVER_TWICE},more:{label:'확인하기',go:'open'}};
 // 봇 계정이 이 방송에 들어가지 못함(스푼 0209 — 2026-11-07): 빨간 띠 + 까닭별 푸는 법. 5분마다 다시 해 보는 사이(잠깐 waiting)에도 띠가 깜빡이지 않게 blockedSince 도 본다.
 //  [다시 들어가기] = 5분을 기다리지 않고 지금 한 번(차단을 푼 뒤). 상황판에서도 띄운다(봇이 아예 방에 없는 일이라).
 if(s.enabled&&(room?.state==='blocked'||(Number.isFinite(room?.blockedSince)&&room?.state!=='live'))){const n=String(room?.botName||'').trim();return{key:'blocked',tone:'bad',text:blockedNote(n),action:{label:'다시 들어가기',go:'room-retry'},more:{label:'푸는 법',go:'how'},how:blockedHow(n)};}
 const live=Boolean(s.enabled)&&room?.state==='live';
 if(live&&!board&&status?.running===false&&status.connection?.mode==='paused')return{key:'paused',tone:'warn',text:PAUSED_TEXT,action:{label:'봇 다시 켜기',go:'resume'}};
 // 스푼 채팅 한도(앱 전체 합산)가 바닥(엔진 chat.level — 2026-10-09): 다 썼으면 빨간 띠, 5% 아래면 인사를 쉰다는 띠
 const chatLevel=room?.chat?.level;
 if(live&&CHAT_LEVEL_TEXT[chatLevel])return{key:'chat',tone:chatLevel==='out'?'bad':'warn',text:CHAT_LEVEL_TEXT[chatLevel],action:{label:'확인하기',go:'open'}};
 // 연결 서버(토큰)에 1분 넘게 닿지 않음(엔진 tokenTrouble): 지금은 일하지만 미리 알린다
 if(live&&room?.tokenTrouble)return{key:'token',tone:'warn',text:TOKEN_TROUBLE_TEXT,action:{label:'다시 확인',go:'check'}};
 if(live&&soundDown)return{key:'sound',tone:'warn',text:'효과음·TTS가 이 PC에서 나오지 않고 있어요.',action:canRestartSound?{label:'다시 연결',go:'sound-retry'}:{label:'확인하기',go:'page:sound'}};
 // 입장 알림이 오지 않음(2026-10-07): 입장 알림 권한(events.presence)이 빠졌으면 다시 연결, 아니면 봇 계정을 매니저로(엔진의 joinWarning). 상황판은 매니저 경고를 제자리에서 알린다.
 if(live&&Array.isArray(s.missing)&&s.missing.includes('events.presence'))return{key:'join',tone:'warn',text:JOIN_SCOPE_TEXT,action:{label:'스푼 다시 연결',go:'connect'}};
 // 2026-11-07: 글은 "이번 방송은 입장 인사가 늦어요 — …"(엔진이 봇 계정 이름을 넣어 준다) 하나, [하는 법]이 지금 바로·방송이 끝나면·팔로우 상태를 펼친다.
 //  "다시 연결"은 연결이 이상할 때 쓰라고 옆에 남긴다(송출 창 띠의 "봇 다시 연결"도 이것).
 //  2026-11-15(사용자 "볼 수밖에 없게"): 빨간 띠(tone bad) + 큰 창(manager-pop.js — paint 가 띄운다)
 if(live&&!board&&room?.joinWarning===true)return{key:'join',tone:'bad',text:String(room.joinWarningText||JOIN_WARN_TEXT),action:{label:'하는 법',go:'how'},more:{label:'봇 다시 연결',go:'regrade'},how:managerHow(room?.botName,room?.follow)};
 // 끊긴 사이 확인하지 못한 후원(엔진 giftGap — 10분 동안만, 2026-12-24). 끊긴 채 방송이 끝났을 때도 띄운다.
 if(s.enabled&&room?.giftGap?.text)return{key:'gift-gap',tone:'warn',text:String(room.giftGap.text),action:null};
 // 인생게임(2026-11-28 채팅 게임): 게임 글을 천천히 보내거나 잠시 쉬는 중(방 상태 life = 기능의 bandStatus() — 꺼짐·보통이면 null). 방송 중 경고들 맨 뒤.
 //  [확인하기] = 인생게임 화면(지금 속도 카드). 송출 창 띠는 이 알림을 그대로 받아 [봇 창 열기]만 단다(studio-alert.mjs).
 const lifeText=typeof room?.life?.text==='string'?room.life.text.trim():'';
 if(live&&lifeText)return{key:'life',tone:'warn',text:lifeText,action:{label:'확인하기',go:'page:life'}};
 // 꺼짐·연결 안 됨: 기록이 있을 때만(기록이 없으면 대시보드의 시작하기가 차례대로 안내한다). "나중에"는 이번에 켠 동안만 쉰다.
 const quiet=later||home||status?.imported===false;
 if(s.linked&&!s.enabled&&!quiet)return{key:'off',tone:'warn',text:'스푼 API 봇이 꺼져 있어요. 켜야 방송에서 봇이 일해요.',action:{label:'지금 켜기',go:'turn-on'},later:true};
 if(!s.linked&&!s.connecting&&!quiet)return{key:'unlinked',tone:'warn',text:s.relink?'스푼 연결이 끊겼어요. 다시 연결해야 봇이 일해요.':'스푼과 연결하면 봇이 방송에서 일해요.',action:{label:'스푼 연결',go:'connect'},later:true};
 const st=roomState(s,room,{bot:true});
 // 다시 연결·권한이 필요하면 단추가 곧바로 "스푼 다시 연결"(2026-10-09 — 예전에는 화면을 한 번 더 거쳤다)
 // 자동 잇기가 방송에 들어가지 않고 기다리게 하는 중이면(휴대폰 봇이 맡음 등 — sync = 자동 잇기 상태) 그 글은 자동 잇기 띠가 알린다(겹쳐 띄우지 않는다)
 // 자동 잇기가 맞추지 못해 봇이 방송에 들어가지 않고 기다림(방 상태 sync + needAdopt 글): sync 를 넘기지 않는 곳(엔진이 만드는 송출 창 맨 위 띠)에서만 알린다.
 //  봇 창(sync 를 넘김 — 없으면 null)은 자동 잇기 띠가 같은 글과 [다시 해 보기]를 보여 겹쳐 띄우지 않는다. 휴대폰 봇이 맡음 등 나머지 기다림은 조용히(검토 I3).
 if(s.enabled&&sync===undefined&&syncRoomNeedsAdopt(room))return{key:'sync-need-adopt',tone:'warn',text:String(room.error),action:{label:'확인하기',go:'open'}};
 if(s.enabled&&['relink','scope','blocked','error'].includes(st.key)&&!syncHoldsRoom(sync,room))return{key:st.key,tone:'warn',text:`스푼 API 봇: ${st.title}${room?.error?' · '+String(room.error):''}`,action:st.key==='relink'||st.key==='scope'?{label:'스푼 다시 연결',go:'connect'}:{label:'확인하기',go:'open'}};
 // 방송 전 매니저(2026-11-15 사용자 "매니저를 줘야 정상 작동된다고 제대로 알려줘 · 볼 수밖에 없게"): 스푼 연결·봇 켜기를 끝냈는데 봇 계정이 매니저였던 적이 없으면
 //  (입장 알림을 한 번도 못 받음 — 스푼은 매니저일 때만 보낸다) 그리고 "지정했어요"도 누르지 않았으면 홈은 첫 방송 준비 칸에서, 나머지 화면은 빨간 띠로 안내한다.
 //  방송 중이면 위의 'join'(매니저 아님 — 엔진이 알아챈다)이 맡는다. [하는 법]은 지금 바로·방송이 끝나면·팔로우 상태, [지정했어요]로 이 PC 에서 띠를 내린다.
 if(!home&&s.linked&&s.enabled&&!live&&status?.imported!==false&&room?.joinSeenEver!==true&&!managerDone&&room&&room.state!=='unavailable')return{key:'manager',tone:'bad',text:managerBandText(room?.botName),action:{label:'하는 법',go:'how'},more:{label:'지정했어요',go:'manager-done'},how:managerHow(room?.botName,room?.follow)};
 // 키우기 사이트 올리기가 캐릭터 이름 겹침으로 막힘(2026-11-07 — 한 기기가 하루 종일 1시간에 2번씩 실패했는데 DJ 는 몰랐다): 급하지 않아 상황판에서는 띄우지 않는다.
 //  [이름 바꾸기] = 키우기 › 캐릭터 만들기(이름 칸). 키우기 화면 맨 위에도 같은 띠가 있다(그 화면을 보는 동안에는 머리줄 띠를 넘기지 않는다 — paint).
 if(!board&&kiugi?.conflict===true)return{key:'kiugi',tone:'warn',text:kiugiNameText(kiugi.name),action:{label:'이름 바꾸기',go:'kiugi-name'}};
 // 새 권한 "봇이 DJ를 팔로우하기"(dj.follow — 2026-10-20 스푼 v1.1.0)에 아직 동의하지 않은 DJ(예전에 연결함): 다시 연결해 동의하면 방송을 켤 때 봇이 저절로 팔로우한다.
 // 급하지 않아 맨 마지막(다른 알림이 없을 때만), "나중에"로 이번에 켠 동안 쉰다. 상황판에서는 띄우지 않는다.
 //  2026-10-22: 권한 네 가지(dj.follow·donations.read·events.follow·me.read) 가운데 하나라도 빠졌으면.
 if(s.enabled&&s.linked&&!later&&!board&&Array.isArray(s.missing)&&s.missing.length)return{key:'follow',tone:'warn',text:FOLLOW_SCOPE_TEXT,action:{label:'스푼 다시 연결',go:'connect'},later:true};
 return null;
}
// 머리줄 첫 칸: 지금 봇이 어떤지 한마디(누르면 스푼 API 봇 화면으로). 말은 왼쪽 메뉴 아래·상황판과 같다.
// status = /api/bot/status(없으면 방 상태만 본다), down = 엔진이 응답하지 않음.
export function statePill(spoon,room,{status=null,down=false,pass=null}={}){
 if(down)return{key:'down',text:'연결 끊김'};
 const pp=passPill(pass,room);if(pp)return pp;
 if(noRecords(spoon,room,status))return{key:'no-records',text:'기록 없음'};
 const st=roomState(spoon,room,{bot:true});
 if(st.key==='live'){
  if(status?.running===false)return status.connection?.mode==='paused'?{key:'paused',text:'방송 중 · 봇 멈춤'}:{key:'starting',text:'방송 중 · 봇 준비 중'};
  return{key:'live',text:'방송 중 · 봇 켜짐'};
 }
 const text={waiting:'방송 기다리는 중',off:'스푼 API 봇 꺼짐',unlinked:'스푼 연결 안 됨','waiting-approval':st.title,reconnecting:st.title,owner:st.title,sync:st.title}[st.key]||`스푼 API 봇 · ${st.title}`;
 return{key:st.key,text};
}
// 머리줄 첫 칸의 작은 둘째 줄(2026-11-07 완전형 5번 — DJ 5명이 "다시 연결"을 15번 눌렀다: 봇이 제대로 일하는지 화면으로 확신하지 못함).
//  방송 중일 때만: 입장 알림을 받는 중인가 · 봇이 이 방송의 매니저인가 · 봇이 마지막으로 채팅을 보낸 지 얼마나. → {text, tone:'ok'|'warn'|'', title, said} | null
//  입장 알림은 봇 계정이 그 방송의 매니저일 때만 온다(스푼) → 받았으면 매니저, 새로 들어온 사람이 있는데 3분 넘게 안 오면(엔진 joinWarning) 매니저가 아님, 그 밖에는 아직 모름.
export function agoText(ms){const s=Math.max(0,Math.floor(Number(ms)/1000));return s<5?'방금':s<60?`${s}초 전`:s<3600?`${Math.floor(s/60)}분 전`:`${Math.floor(s/3600)}시간 전`;}
export function liveLine(spoon,room,{now=Date.now(),status=null}={}){
 const s=spoon||{};
 if(!s.enabled||room?.state!=='live'||status?.running===false)return null;
 const at=Number(room?.botSaidAt),said=Number.isFinite(at)&&at>0?'봇 채팅 '+agoText(now-at):'봇 채팅 아직 없음';
 const noScope=Array.isArray(s.missing)&&s.missing.includes('events.presence');
 const [join,tone]=noScope?['입장 알림 권한 없음','warn']:room.joinSeen===true?['입장 알림 ✓ · 매니저 ✓','ok']:room.joinWarning===true?['입장 알림 없음 · 매니저 아님','warn']:['입장 알림 기다리는 중',''];
 const title=noScope?JOIN_SCOPE_TEXT:room.joinSeen===true?'이 방송에서 입장 알림을 받고 있어요. 봇 계정이 이 방송의 매니저예요.':room.joinWarning===true?String(room.joinWarningText||JOIN_WARN_TEXT):'입장 알림은 봇 계정이 이 방송의 매니저일 때만 와요. 누가 들어오면 알 수 있어요.';
 return{text:join+' · '+said,join,said,tone,title:title+(Number.isFinite(at)&&at>0?` 봇이 마지막으로 채팅을 보낸 때: ${new Date(at).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}.`:'')};
}
// 머리줄 둘째 칸: 효과음·TTS 가 이 PC에서 나오는지. mon = /api/effect-monitor (connected, active, queued, recent[{status,at}]). short = 머리줄이 좁을 때 쓰는 짧은 말.
const SOUND_MISSED=['expired','failed','rejected','interrupted'];
export function soundChip(mon,now=Date.now()){
 if(!mon)return{key:'',text:'소리 확인 중',title:'효과음·TTS 상태를 확인하고 있어요.'};
 if(mon.connected!==true)return{key:'bad',text:'소리가 안 나요',title:'효과음·TTS를 트는 창이 연결되지 않았어요. 눌러서 확인해 주세요.'};
 const missed=(Array.isArray(mon.recent)?mon.recent:[]).filter(r=>SOUND_MISSED.includes(r?.status)&&now-Number(r.at)>=0&&now-Number(r.at)<=120000).length;
 if(missed)return{key:'warn',text:`방금 소리 ${missed}개를 못 틀었어요`,short:`소리 ${missed}개 놓침`,title:'소리가 한꺼번에 몰렸거나 파일을 틀지 못했어요. 눌러서 확인해 주세요.'};
 const active=Number(mon.active)||0,queued=Number(mon.queued)||0;
 if(active||queued)return{key:'play',text:queued?`소리 나는 중 · 대기 ${queued}`:'소리 나는 중',title:'효과음·TTS가 이 PC에서 나오고 있어요.'};
 return{key:'ok',text:'소리 정상',title:'효과음·TTS를 틀 준비가 됐어요.'};
}
// 송출 프로그램과의 연결(개인용 봇만): /api/bot/link → {online, live:{liveId}|null}
export function studioText(link){if(!link)return null;if(!link.online)return{key:'off',text:'송출 꺼짐'};return{key:link.live?.liveId?'live':'on',text:link.live?.liveId?'송출 · PC 방송 중':'송출 연결됨'};}

// ── 화면 ──
// bot.css 다음에 화이트 갤러리 테마 층(wg-theme.css, 2026-11-19 — 봇 프로그램만)을 맨 끝으로: 같은 무게의 tokens.css 규칙보다 늦게 와서 이긴다. 이미 붙어 있으면(manager.js 가 시작할 때 미리 붙임) 맨 끝으로 옮긴다.
function ensureCss(){for(const href of['/bot/v/966b41f715cb/bot.css','/bot/v/966b41f715cb/wg-theme.css','/bot/v/966b41f715cb/wg-frame.css']){let link=document.querySelector(`link[href="${href}"]`);if(link&&href==='/bot/v/966b41f715cb/bot.css')continue;if(!link){link=document.createElement('link');link.rel='stylesheet';link.href=href;}document.head.append(link);}}
const later=()=>{try{return sessionStorage.getItem('jun-bot-alert-later')==='1';}catch{return false;}};
const CHAT_KEY='jun-bot-chat';
// 끼워 넣기(송출 한 창)에서 채팅 칸 대신 쓰는 빈 칸: 방 상태를 받아도 아무것도 하지 않고 채팅을 받지 않는다(installBotShell 의 chat 을 쓰는 곳은 그대로)
const QUIET_CHAT=Object.freeze({setRoom(){},wake(){},stop(){},focusInput(){}});
// timeoutMs: 엔진이 멈춰(hang) 답하지 않으면 기다리지 않고 실패로 본다(두 번 잇달아면 "잠깐 응답하지 않아요" 띠 — 2026-10-20). 본체는 12초면 엔진을 다시 켠다.
async function getJson(url,{timeoutMs=0}={}){const signal=timeoutMs>0&&typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function'?AbortSignal.timeout(timeoutMs):undefined;const r=await fetch(url,{cache:'no-store',...(signal?{signal}:{})});if(!r.ok)throw Object.assign(Error('HTTP '+r.status),{status:r.status});return r.json();}
const ROOM_TIMEOUT_MS=4000;
async function postJson(url,body){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'요청을 처리하지 못했어요.');return d;}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// 스푼 API 봇 상태(IPC). 프로그램 밖(브라우저)에서는 쓸 수 없다고 본다.
export const spoonStatus=()=>Promise.resolve(window.studioWindow?.spoonLink?window.studioWindow.spoonLink('status'):{available:false}).catch(()=>({available:false}));
// 단계·알림 단추가 하는 일. 끝나면 after() 로 다시 그린다.
export async function runStep(go,{toast,navigate,after=()=>{}}={}){
 try{
  // 계정 안내에서 [지금 열기]를 누르면 인터넷 창이 열린다.
  if(go==='connect'){if(window.junConnectHelp?.connect)await window.junConnectHelp.connect();else{await window.studioWindow?.spoonLink?.('connect');toast?.('열린 브라우저에서 방송하는 DJ 계정으로 로그인하고 "허용"을 눌러 주세요.');}}
  else if(go==='connect-help')await window.junConnectHelp?.open?.({guide:true});
  // 다시 확인: 연결 서버에 지금 연결 상태를 묻는다(평소에는 이 PC 가 아는 상태를 보여 준다 — 2026-10-09)
  else if(go==='check'){const s=await window.studioWindow?.spoonLink?.('check');toast?.(s?.available===false?'아직 스푼 연결을 쓸 수 없어요. 조금 뒤 다시 눌러 주세요.':s?.error?'연결 서버에 아직 닿지 않아요. 저절로 다시 해 볼게요.':'스푼 연결 상태를 다시 확인했어요.');}
  // 켜기: 본체의 첫 실행 안내(botStart)가 있으면 그쪽으로 켠다(켰다고 기억해 다시 묻지 않는다). 없으면 스푼 API 봇 켜기 그대로.
  else if(go==='turn-on'){if(window.studioWindow?.botStart)await window.studioWindow.botStart('enable-api');else await window.studioWindow?.spoonLink?.('on');toast?.('봇을 켰어요. 방송을 시작하면 봇 계정이 들어와요.');}
  else if(go==='open')await navigate?.('spoonlink');
  // 다시 연결: 스트림만 다시 연다(봇은 방에 그대로). 방송 중에 봇 계정을 매니저로 지정한 것을 반영한다.
  else if(go==='regrade'){const r=await postJson('/api/open-room/reconnect',{});toast?.(r?.ok?'스푼 연결을 다시 맺었어요. 봇 계정이 매니저면 이제 들어온 사람에게 바로 인사해요.':'지금은 다시 연결할 방송이 없어요.');}
  // 그래도 이 PC에서 쓰기: 다른 PC의 먼치킨에 밀려 멈춘 봇을 이 PC에서 다시 연결한다(그 PC의 먼치킨은 멈춘다)
  else if(go==='take-over'){const r=await postJson('/api/open-room/take-over',{});toast?.(r?.ok?'이 PC에서 다시 연결하고 있어요. 다른 PC의 먼치킨은 멈춰요.':'지금은 다시 연결할 수 없어요.');}
  // 새로 시작: 대시보드의 "새 기록으로 시작" 단추(manager.js 가 확인을 받고 만든다)를 대신 누르고, 만드는 동안 기다린다.
  //  다른 화면에서 눌렀으면(알림 띠 "새 기록으로 시작") 대시보드로 간 뒤 그 단추가 생기면 누른다(2026-10-20).
  else if(go==='fresh'){let b=document.getElementById('fresh-setup');if(!b){await navigate?.('home');for(let i=0;i<20&&!(b=document.getElementById('fresh-setup'));i++)await sleep(100);}if(b){b.click();for(let i=0;i<60&&document.getElementById('fresh-setup')?.disabled;i++)await sleep(150);}}
  // 가져오기: 접어 둔 가져오기 칸을 펴고 그리로 간다.
  else if(go==='import'||go==='scroll'){const area=document.getElementById('import-area');if(area)area.open=true;(area||document.getElementById('migration-panel'))?.scrollIntoView({behavior:'smooth',block:'start'});}
  // 이 계정이 맞아요: 스푼에 연결한 계정을 이 기록의 DJ로 기억한다(방송 전이면 다음 DJ 채팅의 계정을 기억한다).
  else if(go==='owner-ok'){await postJson('/api/open-room/owner',{confirm:true});toast?.('확인했어요. 이 계정의 방송에서 봇이 일해요.');}
  // 첫 방송 준비 다시 보기 닫기(UIUX 고침 2 — [도움]에서 연 것)
  else if(go==='setup-close')write(SETUP_AGAIN_KEY,'');
  else if(go==='manager-how'){
   const r=shellRoom()||{};
   // 첫 방송의 청취자 목록을 보여 준다. 방송 종료 뒤의 고정 매니저 안내와 구분한다.
   if(showManagerGuide({kind:'how',botName:r.botName,onClose:after}))return;
  }
  else if(go==='manager-done'){write(MANAGER_KEY,'1');toast?.('좋아요. 다음 방송에서 누가 들어오면 입장 알림이 오는지 확인해 볼게요.');}
  // 입장 알림 확인을 나중으로(이 PC 에만 — 방송 전에 해 둘 것 칸이 사라진다)
  else if(go==='join-skip'){write(JOIN_SKIP_KEY,'1');toast?.('알겠어요. 입장 알림은 방송 중 상황판 [목록 ›]의 연결 상태에서 볼 수 있어요.');}
  // 다시 들어가기(2026-11-07): 봇 계정이 방송에 들어가지 못해 멈춘 동안 — 차단을 풀었으면 5분을 기다리지 않고 지금 한 번 들어가 본다
  else if(go==='room-retry'){const r=await postJson('/api/open-room/reconnect',{});toast?.(r?.ok?'방송에 다시 들어가 보고 있어요. 그래도 안 되면 아래 "푸는 법"을 봐 주세요.':'지금은 다시 들어갈 방송이 없어요.');}
  // 이름 바꾸기(2026-11-07): 키우기 › 캐릭터 만들기(이름 칸)로 간다
  else if(go==='kiugi-name'){write('jun-kiugi-tab','settings');await navigate?.('kiugi',{kind:'pet:set'});}
  else if(go==='resume'){if(window.junApp?.resumeBot)await window.junApp.resumeBot();else{await postJson('/api/bot/start',{});toast?.('봇을 다시 켰어요.');}}
  else if(go==='sound-retry'){if(window.studioWindow?.restartEffects){await window.studioWindow.restartEffects();toast?.('효과음·TTS를 다시 연결하고 있어요.');}else await navigate?.('sound');}
  else if(typeof go==='string'&&go.startsWith('page:'))await navigate?.(go.slice(5));
  // 이용권(pass-ui.js): 신청(브라우저) · 로그인 · 다시 확인 · "이용권이 필요해요" 창
  else if(typeof go==='string'&&go.startsWith('pass-'))await runPassStep(go,{toast,room:shell.room});
 }catch(e){toast?.(e.message);}
 after();
}
// 윗줄에는 채팅 보기·소리 정지·봇 멈추기를 둔다.
//  왼쪽: 작은 ON AIR 등 + 방송 시간(#wg-seat — 상황판에서는 큰 등이 무대에 있는 동안 비우고, 다른 화면에서는 방송 중일 때만 보인다. 큰 등이 날아와 앉는 자리 [data-wg-seat]) · 시험용 표시
//   · 상태 알약(#bot-state — 정상이 아닐 때만 보인다, pillQuiet) · 소리 칩(#bot-sound — 놓친 소리가 있거나 안 날 때만, soundQuiet. 상황판의 연결 상태 칸이 이 칩의 data-state 를 읽는다).
//  [봇 멈추기](2026-11-17 UI 검토 B4): 방송 중 봇이 켜져 있을 때만 보이고, 전체 메뉴의 [봇 멈추기](#toggle-run)와 같은 동작·같은 규칙(두 번 눌러 멈추기, 멈춘 동안은 [봇 다시 켜기])이다. 글·보이기는 manager.js paintRun 이 둘을 함께 칠한다.
//  방송 시간은 1초마다 바뀌므로 읽어 주는 칸(role=status)으로 두지 않는다 — 등에 "방송 중/방송 전" 이름만.
export function barHtml(features={}){
 const studio=features.studioLink?'<span class="bot-studio" id="bot-studio" hidden><span id="bot-studio-text"></span></span>':'';
 return `<span class="wg-seat" id="wg-seat" data-wg-seat data-on="0"><span class="wg-lamp-s" role="img" aria-label="방송 전">방송 전</span><i class="wg-wdot" aria-hidden="true"></i><b class="wg-seat-time" data-wg-clock>방송 전</b></span><span class="bot-test-mark" id="bot-test" hidden title="진짜 기록(통장·킵)과 따로 된 시험용 기록이에요">시험용 기록</span><button type="button" class="bot-pill" id="bot-state" data-state="" hidden title="스푼 API 봇 화면 열기">확인 중</button><button type="button" class="bot-sound" id="bot-sound" data-state="" hidden title="효과음·TTS 상태">소리 확인 중</button><span class="wg-gap" aria-hidden="true"></span>${studio}<button type="button" id="bot-chat-toggle" class="bot-chat-toggle" hidden>채팅 보기</button><button type="button" id="bot-sounds" title="지금 나오는 TTS·효과음을 모두 멈춰요 (Ctrl+.)">소리 정지</button><button type="button" id="bot-pause" class="bot-pause" hidden title="이번 방송 동안 봇이 인사·명령어·포인트를 쉬어요. 실수로 멈추지 않게 두 번 눌러요.">봇 멈추기</button>`;
}
// 상태 알약은 정상(방송 중 · 봇 켜짐 / 방송 기다리는 중 / 아직 확인 전)이면 숨긴다 — 문제는 알림 띠·상황판 무대가 알린다.
export const pillQuiet=key=>['','live','waiting'].includes(String(key??''));
// 소리 칩은 방금 못 튼 소리가 있거나(warn) 소리가 안 날 때(bad)만 보인다.
export const soundQuiet=key=>!['warn','bad'].includes(String(key??''));
// ⋯ 메뉴에 넣는 것(문서 없이 글만): 콘텐츠 고르기(콘텐츠가 둘 이상일 때만 보인다) · PC 모드(2026-11-20 — 글은 본체가 준 것으로 pc-mode-ui.js 가 채운다, 받기 전엔 숨김. 누르면 모드 목록 창) · 새 소식(미뤄 둔 동안만). 차례·선은 wg-frame.js 가 맞춘다.
export function moreHtml(){
 return `<label class="wg-mi wg-mi-field" id="bot-content-row" hidden>${WG_ICONS.layers}<span class="wg-mi-t">콘텐츠</span><select id="bot-content" class="bot-content" aria-label="지금 콘텐츠"></select></label>`
  +`<button type="button" class="wg-mi" id="bot-pcmode" hidden aria-haspopup="dialog">${WG_ICONS.gauge}<span class="wg-mi-t"></span><small></small></button>`
  +`<button type="button" class="wg-mi" id="bot-news" hidden title="방송이 끝난 뒤에 보여 드릴 업데이트 소식이에요. 누르면 지금 봐요.">${WG_ICONS.bell}<span class="wg-mi-t">새 소식</span><small>지금 보기</small></button>`;
}
// features: build-info 의 features. openCard(row): 청취자 카드. openWindow(page): 따로 여는 창(manager-windows.js).
// bigGate: manager.js 의 켤 때 문지기(big-window-owner.js ownedGate — claim 으로 주인 확인). 없으면 예전처럼 이 창의 문지기 take.
export function installBotShell({api,toast,navigate,features={},openCard=null,openWindow=null,bigGate=null}){
 ensureCss();
 const body=document.body,workspace=document.querySelector('.workspace');
 let spoon=null,room=null,link=null,monitor=null,status=window.junApp?.status?.()||null,statusEvents=false,roomFails=0,soundDownSince=null,testChecked=false,stopped=false,fast=null,slow=null,alertKey='',kiugiSite=null,lineTimer=null,pass=null,noticeKey='';
 // "꼭 매니저로" 큰 창(2026-11-15): 알림 띠 key 가 'join'(방송 중 매니저 아님)·'manager'(방송 전 아직 지정 안 함)일 때 manager-pop.js 가 정한 때에 띄운다.
 //  따로 띄운 창(popoutWindow)·다른 큰 창이 떠 있으면 그 창이 닫힌 뒤 다음 그리기에서.
 const popGate=createPopGate();
 let claiming=false;
 const GUIDE_SEEN_KEY='jun-manager-guide-seen';
 const guideGate=createGuideGate({fixedDone:()=>read(GUIDE_FIXED_KEY)==='1',seen:k=>String(read(GUIDE_SEEN_KEY)||'').split('|').includes(k),remember:k=>write(GUIDE_SEEN_KEY,[k,...String(read(GUIDE_SEEN_KEY)||'').split('|').filter(x=>x&&x!==k)].slice(0,6).join('|'))});
 let guide=null;
 // 첫 방송 안내(manager-guide.js) — 띄웠거나 떠 있으면 true(그동안 예전 매니저 창은 쉰다). 닫으면 3분 뒤 예전 경고 창(join)이 이어 받는다.
 // 따로 띄운 창(?page=)에는 안 띄운다 — 다만 송출 안 먼치킨 화면(?page=…&embed=1 — 주소에 늘 page 가 있다)은 띄운다(12/12 합친 판 확인: 먼치킨 LIVE 하나만 켠 DJ 에게 안 떴다 ·
 //  봇 창과 같은 주소라 본 표시(GUIDE_SEEN_KEY)를 같이 써서 두 화면에 두 번 뜨지 않는다 · 작업 표시줄로 내린 창은 그리지 않아 보이는 화면이 띄운다)
 const guideAway=()=>popoutWindow&&!isEmbed();
 function managerGuideFor(){
  const step=guideGate.tick(room,spoon?.enabled);
  if(step==='done'){guide?.done();return Boolean(guide);}
  if(step==='first'&&!guideAway()){const g=showManagerGuide({kind:'first',botName:room?.botName,onClose:()=>{guide=null;}});if(g){guide=g;guideGate.shown('first');return true;}return false;}
  if(step==='fixed'&&!guideAway()){guide?.close();const g=showManagerGuide({kind:'fixed',botName:room?.botName,how:managerHow(room?.botName,room?.follow).slice(1),onFixedDone:()=>{write(GUIDE_FIXED_KEY,'1');write(MANAGER_KEY,'1');toast?.('좋아요. 다음 방송부터는 따로 지정하지 않아도 돼요.');},onClose:()=>{guide=null;}});if(g){guide=g;guideGate.shown('fixed');return true;}return false;}
  return Boolean(guide);
 }
 function managerPopFor(a){
  if(managerGuideFor())return;
  if(popoutWindow||document.querySelector('.mgp-back'))return;
  // 방송 중 매니저 아님은 상황판을 보고 있어도(상황판은 띠 대신 제자리에 알린다) 띄운다
  const liveNot=Boolean(spoon?.enabled)&&room?.state==='live'&&room?.joinWarning===true;
  const key=liveNot?'join':a?.key==='manager'?'manager':null;
  if(key==='manager'&&document.querySelector('dialog[open],.wn-back,.s2p-back,[role="dialog"][aria-modal="true"]'))return;
  // 방송 전 큰 창은 켤 때 뜨는 창 하나에 든다(2026-11-17 UI 검토 B5 — startup-gate.js: 가장 중요해서 바로 잡는다. 다른 창이 먼저 떴으면 다음에 켤 때).
  //  방송 중 매니저 아님(join)은 방송 사고라 문지기를 거치지 않는다.
  //  송출 한 창 9 고치기 2(2026-12-06 — 조정자 판정 R30): 다른 켤 때 창과 같게 주인 확인을 거친다(bigGate.claim — 이번 실행에 이미 돌렸나(송출 안 화면) · 이 화면이 띄울 곳인가).
  //   차례는 바로 잡고, 띄울 곳이 아니면 돌려놓는다(숨은 채 차례를 쥐지 않는다). 묻는 동안 다시 그려도 한 번만 묻는다.
  //   못 잡았으면(다른 켤 때 창이 먼저 떴음 · 이번 실행에 이미 돌림 · 이 화면이 띄울 곳이 아님) 이 화면에서는 다시 묻지 않는다(claiming 그대로 — 5초마다 엔진에 묻지 않게 · 다음에 켤 때).
  if(key==='manager'){
   if(popGate.state.preShown||claiming)return;
   claiming=true;
   void Promise.resolve().then(()=>typeof bigGate?.claim==='function'?bigGate.claim('manager'):startupGate.take('manager')).then(ok=>{
    if(!ok)return;
    claiming=false;
    // 묻는 동안 다른 매니저 창이 떴거나 따로 띄운 창이 생겼으면 차례를 돌려놓는다(다음 그리기에서 다시)
    if(popoutWindow||document.querySelector('.mgp-back')||popGate.state.preShown){(bigGate||startupGate).release?.('manager');return;}
    openManagerPop(a,key,liveNot);
   },()=>{claiming=false;});
   return;
  }
  openManagerPop(a,key,liveNot);
 }
 function openManagerPop(a,key,liveNot){
  const mode=popGate.tick(key);if(!mode)return;
  showManagerPop({mode,how:liveNot?managerHow(room?.botName,room?.follow):a?.how,onDone:()=>{if(mode==='pre'){write(MANAGER_KEY,'1');popGate.done();toast?.('좋아요. 첫 방송에서 누가 들어오면 입장 알림이 오는지 확인해 볼게요.');}else toast?.('좋아요. 몇 초 안에 반영돼요. 상황판의 알림이 사라지면 끝이에요.');alertKey='';void refresh();},onClose:()=>popGate.closed()});
 }
 // 업데이트: 띠(받는 중·설치 대기)와 작은 칸(왼쪽 아래). 개인용 봇은 새 버전을 직접 설치한다는 한 줄만 보인다(update-ui.js 의 manual).
 const banner=document.createElement('div');banner.id='updateBanner';banner.className='bot-update-banner';banner.setAttribute('role','status');banner.hidden=true;
 // 급한 업데이트(2026-11-03): 방송 중이면 띠가 빨개지고 [지금 설치]가 보인다(update-ui.js).
 banner.innerHTML='<span id="updateBannerText"></span><button id="updateNow" type="button" class="primary" hidden>지금 설치</button><button id="updateLater" type="button">나중에</button>';
 const panel=document.createElement('details');panel.id='updatePanel';panel.className='bot-update';panel.hidden=true;panel.dataset.manualLine='새 버전은 직접 설치해요';
 panel.innerHTML='<summary>업데이트</summary><p id="updateStatus" role="status"></p><button id="updateCheck" type="button">업데이트 확인</button><button id="updateInstall" type="button" class="primary" hidden>설치하고 다시 실행</button>';
 // 시험용 기록으로 따로 켠 프로그램: 창 맨 위에 가로로 긴 띠
 const band=document.createElement('div');band.className='bot-test-band';band.id='bot-test-band';band.setAttribute('role','note');band.hidden=true;band.textContent='시험용 기록 — 진짜 통장·킵에는 아무것도 쌓이지 않아요';
 // 머리줄
 const bar=document.createElement('div');bar.className='bot-bar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','봇 상태');
 bar.innerHTML=barHtml(features);
 // ⋯ 메뉴에 넣을 것(콘텐츠 고르기 · 새 소식) — mount() 가 #more-menu 로 옮긴다(자리가 없으면 윗줄에 남긴다)
 const moreBox=document.createElement('div');moreBox.className='bot-more-box';moreBox.innerHTML=moreHtml(features);
 const moreItems=[...moreBox.children],seat=bar.querySelector('#wg-seat');
 const alerts=document.createElement('div');alerts.className='bot-alerts';alerts.id='bot-alerts';
 // 작은 안내 띠 한 줄 자리(알림 띠 바로 아래): 급하지 않은 안내(이용권 유료화 안내 띠 등). 띠마다 "설명 고르기 + 그리기" 함수 하나 — noticeBands() 에 더한다.
 const notices=document.createElement('div');notices.className='bot-notices';notices.id='bot-notices';
 const quotaHost=document.createElement('div');quotaHost.className='bot-quota-host';
 const quotaChoice=mountQuotaChoice({host:quotaHost,save:b=>postJson('/api/open-room/quota-choice',b),refresh:()=>refresh(),toast});
 const studio=bar.querySelector('#bot-studio'),studioWord=bar.querySelector('#bot-studio-text');
 // 머리줄 자리: manager.html 에 #bar-slot 이 있으면 그 안(한 줄 머리), 없으면 예전처럼 머리 아래 한 줄. 알림 띠는 머리 바로 아래. 자리가 나중에 생겨도 옮겨 간다.
 function mount(){
  if(!workspace)return;
  if(!quotaHost.parentElement)workspace.prepend(quotaHost);
  const header=workspace.querySelector('header'),slot=document.getElementById('bar-slot'),more=document.getElementById('more-menu');
  if(!band.parentElement)workspace.prepend(band);
  if(!banner.parentElement)band.after(banner);
  if(slot){if(bar.parentElement!==slot)slot.append(bar);if(header&&alerts.previousElementSibling!==header)header.after(alerts);}
  else if(!bar.parentElement){(header||banner).after(bar);bar.after(alerts);}
  if(alerts.parentElement&&alerts.nextElementSibling!==notices)alerts.after(notices);
  // 2026-11-19 화이트 갤러리: 콘텐츠 고르기·새 소식은 ⋯ 메뉴 안(차례는 wg-frame.js). ⋯ 메뉴가 없는 틀이면 윗줄에 남긴다.
  const home=more||bar;for(const item of moreItems)if(item.parentElement!==home)home.append(item);
 }
 mount();
 installFrame();installSeat({seat});
 // PC 모드(2026-11-20): ⋯ 메뉴의 PC 모드 줄에 지금 모드를 적고, 누르면 모드 목록. 처음 켤 때 진단 안내는 manager.js 가 업데이트 소식 차례 뒤에 pcMode.start() 로 시작한다(방송 중이면 끝난 뒤).
 //  "음성 없음" 줄: 음성 설정이 무료 고급 음성(supertonic)일 때만 엔진에 한국어 Windows 음성이 있는지 묻는다(이번에 켠 동안 한 번 — 물을 때마다 PowerShell 이 뜬다).
 let voiceless=null;
 const noVoice=async()=>{
  if((status||window.junApp?.status?.())?.settings?.donationTtsSettings?.provider!=='supertonic')return false;
  if(voiceless===null)voiceless=(await api('tts/voices'))?.available===false;
  return voiceless;
 };
 const pcMode=installPcModeUi({api:window.studioWindow,doc:document,program:'bot',live:()=>roomLive(room),noVoice,toast,item:moreItems.find(e=>e.id==='bot-pcmode'),onClosed:()=>document.getElementById('more-toggle')?.focus()});
 document.querySelector('.sidebar-bottom')?.prepend(panel);
 setupUpdates();
 // 오른쪽 채팅 칸
 const toggle=bar.querySelector('#bot-chat-toggle');
 // 따로 연 관리 창(?page=…)은 채팅 칸을 접어 두고 시작한다(창마다 채팅을 받지 않게). 열고 닫은 것은 큰 창·따로 연 창을 나눠 기억한다.
 const popoutWindow=new URLSearchParams(location.search).has('page'),chatKey=popoutWindow?CHAT_KEY+'-pop':CHAT_KEY;
 const chatKeys=new AbortController();
 const chat=drawChat();
 const notice=popoutWindow||chat===QUIET_CHAT?null:startNotice();
 // 방송 알림 캐릭터(2026-12-19 broadcast-notice.js): 본 창에서만(따로 연 창·끼워 넣은 화면 — 채팅 칸이 QUIET_CHAT — 은 빼고). 채팅 칸이 이미 받은 후원 줄(mk:gift-rows)을 쓰고,
 //  채팅 칸이 닫혀 있거나 창이 가려져 칸이 받지 않는 동안에는 방송 중에만 2.5초마다 따로 받는다. 켤 때 이미 있던 후원은 띄우지 않는다. 방송 상태는 paint 가 live() 로 넣는다.
 function startNotice(){
  const gate=createGiftGate();let player=null,feed=new ChatFeed(),timer=null,onAir=false;
  const theme=()=>body.dataset.theme==='on'?'dark':'light';
  void mountBroadcastNotice({theme:theme()}).then(p=>{player=p;p?.setLive(onAir);});
  function take(rows,first){
   const fresh=gate.take((Array.isArray(rows)?rows:[]).map(botGiftRow).filter(Boolean),{first});
   if(!onAir||!player)return;
   for(const g of fresh)player.gift({motion:'munchkin/gift',who:g.who,name:g.name,count:g.count});
  }
  addEventListener('mk:gift-rows',e=>take(e.detail?.rows,e.detail?.first===true));
  const chatOn=()=>{const c=document.getElementById('bot-chat');return Boolean(c&&!c.hidden&&c.isConnected&&document.visibilityState!=='hidden');};
  async function poll(){
   timer=null;
   try{
    if(onAir&&!chatOn()){const r=await fetch('/api/open-chat?'+new URLSearchParams(feed.query()),{cache:'no-store'});if(r.ok){const {reset,added}=feed.apply(await r.json());take(added.filter(x=>x.kind==='gift'),reset);}}
    else feed=new ChatFeed();
   }catch{}finally{if(!stopped)timer=setTimeout(()=>void poll(),2500);}
  }
  void poll();
  // 하트 게이지 달성·경매 낙찰(2026-12-19 모션 1.1): 방송 중에만 3초마다 상황판(GET /api/bot/board — 상황판 화면이 읽는 것과 같다)을 읽어
  //  게이지 'done'·경매 won 이 새로 생기면 한 번만 띄운다. 켤 때 이미 있던 것은 띄우지 않는다.
  const once=createOnceGate();
  async function board(){
   try{if(onAir&&player){const b=await getJson('/api/bot/board',{timeoutMs:5000});for(const e of once.take([...gaugeDoneEvents(b),...auctionWonEvents(b)]))player.event(e);}}
   catch{}finally{if(!stopped)setTimeout(()=>void board(),3000);}
  }
  void board();
  return{
   live(on){const was=onAir;onAir=Boolean(on);if(onAir&&!was)once.rebase();player?.setLive(onAir);player?.setTheme(theme());}
  };
 }
 // 송출 한 창(설계 5.5): 끼워 넣기(송출 창 안 — embed-mode.js)면 채팅 칸을 그리지 않는다(송출 창에 DJ 채팅이 있다) — [채팅 보기] 단추도 숨기고, 채팅을 받지 않는 빈 칸(QUIET_CHAT)을 돌려준다.
 function drawChat(){
  if(isEmbed()){toggle.hidden=true;return QUIET_CHAT;}
  const column=document.createElement('section');column.className='bot-chat';column.id='bot-chat';column.setAttribute('aria-label','방송 채팅');column.hidden=true;
  body.append(column);
  const chat=mountBotChat({host:column,store:focusStore(),openCard,onClose:()=>setChat(false),onPopout:()=>{setChat(false);void Promise.resolve(openWindow?.('chat')).catch(e=>toast?.(e.message));}});
  // 채팅 보기 단추는 칸이 접혀 있을 때만 보인다(접기는 채팅 칸의 ✕).
  function setChat(open,save=true){column.hidden=!open;body.classList.toggle('bot-chat-on',open);toggle.hidden=open;if(save)write(chatKey,open?'1':'0');if(open)chat.wake();}
  const saved=read(chatKey);setChat(saved===null?!popoutWindow&&(window.innerWidth||0)>=1200:saved==='1',false);
  toggle.onclick=()=>setChat(true);
  document.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||e.isComposing||e.defaultPrevented||!body.classList.contains('bot-chat-on'))return;
   if(!window.matchMedia('(max-width:1000px)').matches||document.querySelector('dialog[open]'))return;
   e.preventDefault();setChat(false);toggle.focus();
  },{signal:chatKeys.signal});
  // 홈(시안6 2026-12-11 — manager.js homeChat)이 이 칸을 가운데로 옮겨 보이고, 다른 화면으로 가면 열림·접힘을 예전대로 되돌린다
  window.junBotChat={column,wake:()=>chat.wake(),restore:()=>{const s=read(chatKey);setChat(s===null?!popoutWindow&&(window.innerWidth||0)>=1200:s==='1',false);}};
  return chat;
 }
 // 이용권이 없어 쉬는 중이면 머리줄을 눌렀을 때 "이용권이 필요해요" 창(그 밖에는 스푼 API 봇 화면)
 bar.querySelector('#bot-state').onclick=()=>{if(passPill(pass,room))void openPassDialog({toast,room,view:pass});else void navigate?.('spoonlink');};
 bar.querySelector('#bot-sound').onclick=()=>void navigate?.('sound');
 bar.querySelector('#bot-sounds').onclick=async e=>{e.currentTarget.disabled=true;const b=e.currentTarget;try{await api('sounds/stop',{});toast?.('TTS·효과음을 멈췄어요.');}catch(err){toast?.(err.message);}b.disabled=false;};
 const content=moreBox.querySelector('#bot-content')||document.getElementById('bot-content'),contentRow=content.closest('#bot-content-row');
 const setHidden=(n,v)=>{if(n&&n.hidden!==v)n.hidden=v;};/* 같은 값이면 쓰지 않는다 — ⋯ 메뉴 관찰자가 새로 받을 때마다 줄을 다시 놓지 않게 */ const loadContents=async()=>{try{const d=await api('contents');const profiles=d.profiles||[],hide=!(profiles.length>=2);setHidden(content,hide);setHidden(contentRow,hide);if(document.activeElement===content)return;const sig=JSON.stringify(profiles.map(p=>[p.id,p.name,Boolean(p.active)]));if(content.__sig===sig)return;content.__sig=sig;content.replaceChildren(...profiles.map(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.name;o.selected=p.active;return o;}));}catch{setHidden(content,true);setHidden(contentRow,true);}};
 content.onchange=async()=>{content.disabled=true;try{await api('contents',{action:'switch',id:content.value});toast?.('콘텐츠를 바꿨어요.');}catch(e){toast?.(e.message);}content.disabled=false;content.blur();void loadContents();};
 const engineDown=()=>body.dataset.engine==='down'||roomFails>=2;
 // 언제부터 답이 없었나(30초 넘으면 띠 글을 바꾼다 — 그때 한 번 더 그린다)
 let downSince=0,downTimer=null;
 const downLong=down=>{if(!down){downSince=0;clearTimeout(downTimer);downTimer=null;return false;}if(!downSince){downSince=Date.now();clearTimeout(downTimer);downTimer=setTimeout(()=>{downTimer=null;try{paint();}catch{}},ENGINE_LONG_DOWN_MS+50);}return Date.now()-downSince>=ENGINE_LONG_DOWN_MS;};
 // 대시보드의 시작하기 칸: 방 상태(봇 계정 이름·입장 알림·기록 주인)가 바뀌면 다시 그린다. 처음 그리는 것은 manager.js.
 function paintSetup(){
  // 엔진이 답하지 않는 동안에는 다시 그리지 않는다(상태를 모르는 채로 시작하기 칸을 새로 띄우지 않는다 — 말은 알림 띠 하나로)
  const host=document.getElementById('bot-setup');if(!host||!spoon||!status||engineDown())return;
  const html=setupHtml(setupSteps({imported:status.imported,spoon,room}),esc0);
  if(host.__botSetup===html)return;
  const first=host.__botSetup===undefined;host.__botSetup=html;
  if(first&&host.innerHTML===html)return;
  host.innerHTML=html;
  host.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{b.disabled=true;void runStep(b.dataset.step,{toast,navigate,after:()=>{if(b.dataset.step==='manager-how')b.disabled=false;void refresh();}});});
 }
 function strip(a){
  const el=document.createElement('div');el.className='bot-alert-strip';el.dataset.tone=a.tone;el.dataset.key=a.key;el.setAttribute('role','alert');
  const text=document.createElement('span');text.textContent=a.text;el.append(text);
  const run=(button,go)=>{button.disabled=true;void runStep(go,{toast,navigate,after:()=>{alertKey='';void refresh();}});};
  // 하는 법(2026-11-07): 띠 안에 접어 둔 순서 목록. 단추(go:'how')가 펴고 접는다 — 같은 알림이면 띠를 다시 그리지 않아 편 채로 남는다.
  const howList=Array.isArray(a.how)&&a.how.length?(()=>{const ol=document.createElement('ol');ol.className='bot-alert-how';ol.hidden=true;for(const t of a.how){const li=document.createElement('li');li.textContent=t;ol.append(li);}return ol;})():null;
  const toggleHow=(button,label)=>{if(!howList)return;button.setAttribute('aria-expanded','false');button.onclick=()=>{howList.hidden=!howList.hidden;button.setAttribute('aria-expanded',String(!howList.hidden));button.textContent=howList.hidden?label:'접기';};};
  if(a.action?.go==='how'){const go=document.createElement('button');go.type='button';go.className='primary';go.textContent=a.action.label;toggleHow(go,a.action.label);el.append(go);}
  else if(a.action){
   const go=document.createElement('button');go.type='button';go.className='primary';go.textContent=a.action.label;let armed=0,timer=null;
   go.onclick=()=>{
    if(a.action.twice&&Date.now()-armed>5000){armed=Date.now();go.textContent=a.action.twice;clearTimeout(timer);timer=setTimeout(()=>{armed=0;go.textContent=a.action.label;},5000);return;}
    clearTimeout(timer);run(go,a.action.go);
   };
   el.append(go);
  }
  if(a.more?.go==='how'){const more=document.createElement('button');more.type='button';more.textContent=a.more.label;toggleHow(more,a.more.label);el.append(more);}
  else if(a.more){const more=document.createElement('button');more.type='button';more.textContent=a.more.label;more.onclick=()=>run(more,a.more.go);el.append(more);}
  // 다른 계정으로 연결된 것 같을 때: "이 계정이 맞아요"를 묻는 봇 연결 창(2026-10-25). 스푼 (다시) 연결 띠에는 "하는 방법"(그림 안내).
  else if(a.key==='account'&&window.junConnectHelp?.open){const ask=document.createElement('button');ask.type='button';ask.textContent='확인하기';ask.onclick=()=>void window.junConnectHelp.open();el.append(ask);}
  else if(a.action?.go==='connect'&&window.junConnectHelp?.open){const how=document.createElement('button');how.type='button';how.textContent='하는 방법';how.onclick=()=>void window.junConnectHelp.open({guide:true});el.append(how);}
  if(a.later){const no=document.createElement('button');no.type='button';no.textContent='나중에';no.onclick=()=>{try{sessionStorage.setItem('jun-bot-alert-later','1');}catch{}if(a.key==='off'&&window.studioWindow?.botStart)void Promise.resolve(window.studioWindow.botStart('skip-api')).catch(()=>{});paint();};el.append(no);}
  if(howList)el.append(howList);
  return el;
 }
 function paint(){
  mount();
  const down=engineDown();
  const pill=spoon||down?statePill(spoon,room,{status,down,pass}):{key:'',text:'확인 중'},stateButton=bar.querySelector('#bot-state');
  // 방송 중이면 작은 둘째 줄(liveLine — 입장 알림 · 매니저 · 봇 채팅 n초 전). "n초 전"은 1초마다 그 글자만 고친다(tickLine).
  const line=down?null:liveLine(spoon,room,{status});
  const pillHtml=`<span class="bot-pill-lines"><span class="bot-pill-main">${esc0(pill.text)}</span>${line?`<span class="bot-pill-sub" data-tone="${line.tone}"><span class="bot-pill-join">${esc0(line.join)}</span> · <span class="bot-pill-said">${esc0(line.said)}</span></span>`:''}</span>`;
  if(stateButton.__html!==pillHtml){stateButton.__html=pillHtml;stateButton.innerHTML=pillHtml;}stateButton.dataset.state=pill.key;stateButton.dataset.line=line?'on':'';
  // 방이 지금 방송 중인지(알약 글자와 따로 — 승인 대기·멈춤 글이 떠 있어도). 먼치킨 소리가 방송에 섞이지 않게 mk-feel.js 가 본다.
  stateButton.dataset.onair=room?.state==='live'?'1':'';{const quiet=pillQuiet(pill.key);if(stateButton.hidden!==quiet)stateButton.hidden=quiet;}
  stateButton.title=line?`${pill.text} — ${line.title}`:'스푼 API 봇 화면 열기';
  // 작은 등(윗줄 왼쪽): 알약이 숨어 있는 동안에도 같은 말(입장 알림 · 매니저 · 봇 채팅 n초 전)을 마우스를 올리면 볼 수 있다. 방송 중이면 왼쪽 줄 [방송]에 빨간 점(wg-frame.css).
  {const tip=line?`${pill.text} — ${line.title}`:pill.text;if(seat&&seat.title!==tip)seat.title=tip;const on=!down&&Boolean(spoon?.enabled)&&room?.state==='live';if(on)body.dataset.wgLive='1';else delete body.dataset.wgLive;
   // 방송 시작 시각(방 상태의 live.startedAt — 모르면 'on'): 작은 등 옆 방송 시간. 어느 화면에서나 쓰므로 봇 틀이 적는다(wg-frame.js seatView 가 읽는다).
   const started=Number(room?.live?.startedAt),air=on?(Number.isFinite(started)&&started>0?String(started):'on'):'';if(air){if(body.dataset.wgAir!==air)body.dataset.wgAir=air;}else if(body.dataset.wgAir!==undefined)delete body.dataset.wgAir;}
  const sound=soundChip(down?null:monitor),soundButton=bar.querySelector('#bot-sound');
  const soundHtml=sound.short?`<span class="bot-wide">${esc0(sound.text)}</span><span class="bot-narrow">${esc0(sound.short)}</span>`:esc0(sound.text);
  if(soundButton.__html!==soundHtml){soundButton.__html=soundHtml;soundButton.innerHTML=soundHtml;}soundButton.dataset.state=sound.key;{const quiet=soundQuiet(sound.key);if(soundButton.hidden!==quiet)soundButton.hidden=quiet;}soundButton.title=sound.short?sound.text+' — '+sound.title:sound.title;
  // [소리 정지]는 효과음·TTS 가 나는 동안만 진하게(사용성 점검 16 — wg-frame.css 가 data-playing 을 본다)
  {const stop=bar.querySelector('#bot-sounds'),playing=sound.key==='play'?'1':'';if(stop&&(stop.dataset.playing||'')!==playing)stop.dataset.playing=playing;}
  //  #bot-studio 는 상태만(data-state — 상황판의 연결 상태 칸이 읽는다). 연결 정보가 없어지면 지난 상태를 지운다.
  const st=studioText(link);
  if(studio){if(st){studio.dataset.state=st.key;studio.title=st.text;if(studioWord&&studioWord.textContent!==st.text)studioWord.textContent=st.text;}else delete studio.dataset.state;}
  paintSetup();
  const live=Boolean(spoon?.enabled)&&room?.state==='live';
  // 방송 알림 캐릭터: 방 상태(엔진 /api/open-room)가 방송 중일 때만 띄운다 — 끝나면 대기열을 비운다
  notice?.live(room?.state==='live'&&room?.enabled!==false);
  const a=alertFor({spoon,room,later:later(),status,down,downLong:downLong(down),home:body.dataset.workspacePage==='home'&&Boolean(document.querySelector('#bot-setup .bot-setup'))&&body.dataset.web!=='1',/* 휴대폰 먼치킨은 홈에서도 꺼짐 띠를 맨 위에(사용성 점검 56 — [켜기]가 홈 한참 아래에 묻혔다) */board:body.dataset.workspacePage==='board',soundDown:live&&soundDownSince!==null&&Date.now()-soundDownSince>30000,canRestartSound:Boolean(window.studioWindow?.restartEffects),kiugi:body.dataset.workspacePage==='kiugi'?null:kiugiSite,pass,sync:syncNow()});
  paintNotices();managerPopFor(a);
  // 같은 알림이면 그대로 둔다(두 번 눌러 확인하는 단추가 5초마다 처음으로 돌아가지 않게).
  const key=a?JSON.stringify(a):'';if(key===alertKey&&(a?alerts.firstElementChild:!alerts.firstElementChild))return;
  alertKey=key;alerts.replaceChildren();if(a)alerts.append(strip(a));
 }
 // 작은 안내 띠들: [{desc, draw(desc)}] — 자동 잇기 띠(sync-ui.js — 휴대폰 봇이 맡음·고르기·맞춤 알림 등) · 이용권 유료화 안내 띠(pass-ui.js). 다른 띠도 같은 모양으로 더하면 한 줄 자리를 같이 쓴다.
 function noticeBands(){
  // 자동 잇기 띠는 둘까지: 상태 띠(맞추지 못함·휴대폰 봇이 맡음·고르기 등)가 위, 남은 알림 띠(휴대폰 기록으로 맞췄어요 등)가 그 아래(검토 I1)
  return[...syncBands(syncNow(),{hidden:window.junSync?.hidden}).map(desc=>({desc,draw:d=>syncBandEl(d,{client:window.junSync,toast,after:()=>{noticeKey='';paint();}})})),
   {desc:window.junLiveBusy?.()?null:passNotice(pass,{hiddenDay:passSoonHidden()}),draw:desc=>passNoticeBand(desc,{onAction:(go,b)=>{b.disabled=true;void runStep(go,{toast,navigate,after:()=>{b.disabled=false;}});},onClose:()=>{hidePassSoon();noticeKey='';paint();}})}].filter(b=>b.desc);
 }
 function paintNotices(){
  const bands=noticeBands(),key=JSON.stringify(bands.map(b=>b.desc));
  if(key===noticeKey)return;noticeKey=key;
  notices.replaceChildren(...bands.map(b=>b.draw(b.desc)).filter(Boolean));
 }
 async function refresh(){
  if(stopped)return;
  const [s,r,m,st]=await Promise.all([
   spoonStatus(),
   getJson('/api/open-room',{timeoutMs:ROOM_TIMEOUT_MS}).then(v=>{roomFails=0;return v;},()=>{roomFails++;return room&&roomFails<2?room:{state:'unavailable'};}),
   getJson('/api/effect-monitor').catch(()=>null),
   // 틀(manager.js)이 jun-status 로 알려 주지 않는 동안에만 직접 묻는다.
   statusEvents?null:Promise.resolve(api('status')).catch(()=>null)
  ]);
  spoon=s;room=r;shell.room=r;try{if(window.junApp&&window.junApp.room!==shellRoom)window.junApp.room=shellRoom;}catch{}if(r&&r.state!=='unavailable')shell.good=r;monitor=m;if(st)status=st;shell.spoon=s;shell.status=status;
  // 마지막으로 방송을 본 시각(이 PC) — 방송하다 다시 켜졌을 때 업데이트 소식·포스터를 미루는 데 쓴다(startup-gate.js)
  noteLive(r);
  // PC 모드 진단 안내: 방송이 끝났거나 다른 큰 창이 닫혔으면 이때 뜬다(pc-mode-ui.js — 띄울 것이 없으면 본체에 묻지 않는다)
  pcMode.tick();
  soundDownSince=m?(m.connected===true?null:soundDownSince??Date.now()):soundDownSince;
  // 엔진은 스푼에 연결했는지 모른다(본체가 안다) → 아직 연결하지 않았으면 채팅 칸이 "꺼져 있다" 대신 "연결하면 보여요"라고 적게 알려 준다
  chat.setRoom?.(s?.available===true&&s.linked===false&&r&&typeof r==='object'?{...r,linked:false}:r);
  paint();quotaChoice.update(room?.quota);
 }
 async function refreshSlow(){
  if(stopped)return;
  await loadContents();
  // 시험용 기록으로 따로 켠 프로그램이면(엔진 상태 testProfile) 창 맨 위에 "시험용 기록" 띠를 늘 보인다(띠 자리가 없으면 머리줄 맨 앞에).
  if(!testChecked){try{const st=await getJson('/api/status');testChecked=true;band.hidden=st?.testProfile!==true;const mark=bar.querySelector('#bot-test');if(mark)mark.hidden=!(st?.testProfile===true&&!band.parentElement);if(st?.testProfile===true&&!document.title.startsWith('[시험용] '))document.title='[시험용] '+document.title;}catch{}}
  if(features.studioLink){try{link=await getJson('/api/bot/link');}catch(e){link=e.status===404?null:{online:false};}}
  // 키우기 사이트 올리기 상태(본체가 아는 값 — 서버에 묻지 않는다). 캐릭터 이름 겹침(conflict)이면 알림 띠(2026-11-07)
  if(typeof window.studioWindow?.kiugiFanpage==='function'){try{const k=await window.studioWindow.kiugiFanpage('status');kiugiSite=k?.state==='error'&&k.conflict===true?{conflict:true,name:typeof k.name==='string'?k.name:''}:null;}catch{kiugiSite=null;}}
  // 이용권(본체가 아는 것 — 서버에 묻지 않는다. 막지 않는 판이면 applies:false)
  pass=await passView();
  paint();
 }
 // 창이 작업 표시줄로 내려가 있어도 쉰다(2026-11-20 — 봇 본 창은 visibilityState 가 늘 visible, board-kit.js pageHidden)
 const visible=()=>!pageHidden();
 const onStatus=e=>{statusEvents=true;status=e?.detail||window.junApp?.status?.()||status;paint();};
 const onStatusError=()=>paint();
 const onPage=()=>paint();
 // 자동 잇기 상태가 바뀜(sync-ui.js 가 알린다): 띠·알림 띠를 다시 그린다
 const onSync=()=>paint();
 const onVisible=()=>{if(visible()&&!stopped){void refresh();void refreshSlow();}};
 // 로그인·로그아웃(album-ui.js 가 알린다): 본체가 이용권을 다시 묻는 동안 잠깐 뒤에 다시 본다
 const onAccount=()=>{if(!stopped)setTimeout(()=>void refreshSlow(),1500);};
 window.addEventListener('jun-status',onStatus);window.addEventListener('jun-status-error',onStatusError);window.addEventListener('jun-page',onPage);window.addEventListener('jun-account',onAccount);window.addEventListener('jun-sync',onSync);
 document.addEventListener('visibilitychange',onVisible);
 void refresh();void refreshSlow();
 fast=setInterval(()=>{if(visible())void refresh();},5000);slow=setInterval(()=>{if(visible())void refreshSlow();},PASS_VIEW_MS);
 // 머리줄 둘째 줄의 "봇 채팅 n초 전"만 1초마다(방송 중일 때만 글자가 있다 — 그 글자 하나만 고친다)
 lineTimer=setInterval(()=>{if(!visible()||!room)return;const el=bar.querySelector('#bot-state .bot-pill-said');if(!el)return;const l=liveLine(spoon,room,{status});if(l&&el.textContent!==l.said)el.textContent=l.said;},1000);
 return{chat,refresh,pcMode,get spoon(){return spoon;},get room(){return room;},stop(){stopped=true;chatKeys.abort();pcMode.stop();quotaChoice.stop();clearInterval(fast);clearInterval(slow);clearInterval(lineTimer);window.removeEventListener('jun-status',onStatus);window.removeEventListener('jun-status-error',onStatusError);window.removeEventListener('jun-page',onPage);window.removeEventListener('jun-account',onAccount);window.removeEventListener('jun-sync',onSync);document.removeEventListener('visibilitychange',onVisible);chat.stop();}};
}
// 따로 띄운 채팅 창(manager.html?page=chat): 채팅 칸만 창 가득.
export function mountChatPage({openCard=null}={}){
 ensureCss();document.body.classList.add('bot-chat-page');document.title='먼치킨 · 방송 채팅';
 const host=document.createElement('section');host.className='bot-chat bot-chat-full';host.setAttribute('aria-label','방송 채팅');document.body.append(host);
 return mountBotChat({host,popout:true,store:focusStore(),openCard});
}
