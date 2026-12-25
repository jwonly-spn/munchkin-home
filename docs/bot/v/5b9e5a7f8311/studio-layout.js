// 송출 창 칸 배치(dock). 네 칸(방송 설정·봇·시청 화면·DJ 채팅)을 세로 줄(열)에 나눠 놓는다.
// 2026-10-25 사용자 "시청 화면 전처럼 중앙에, 방송 설정을 왼편에 · 봇 칸도 따로 분리 · 가장 좋은 건 창 위치를 사용자가 마음대로(프리미어 프로나 DAW처럼)":
//  · 기본 배치: 방송 설정 | 시청 화면 | DJ 채팅·봇
//  · 칸 제목(시청 화면은 아래 도구 줄 맨 앞의 "시청 화면")을 끌어 다른 칸의 위·아래(같은 열에 쌓기)·왼쪽·오른쪽(새 열)·가운데(자리 바꾸기)에 놓는다.
//  · 열 사이 경계선은 너비, 열 안 경계선은 높이. 봇 칸은 "따로 띄우기"로 작은 창(bot-window.html)이 된다 — 그 창을 닫으면 제자리로.
//  · PC 마다 배치를 기억한다(jun-studio-layout-v2, 예전 v1 의 너비·숨김·탭은 처음 한 번 옮긴다).
// 칸 안의 기존 요소는 옮기기만 한다(다시 만들지 않는다) — app.js 의 id·이벤트가 그대로 산다. 숨긴 칸도 문서 안(숨은 보관 칸)에 둔다.
// 송출 프로그램(build-info program 'studio')은 "방송 관리 열기" 대신 "봇 프로그램 열기"와 봇 연결 표시를 둔다.
import {programOf,createBotLink,tellBotOffline,showToast,openBotFromUi} from './studio-program.js';
import {setupStudioGames} from './studio-games.js';
import {setupBotPanel,setupBotAlert,setupQuickStrip} from './studio-bot-panel.js';
import {setupStudioMode,viewerOff} from './studio-mode.js';
import {createLcd,paintProtect,paintTail,tailModel,protectTitle} from './studio-lcd.js';
import {mountSignal} from './studio-signal.js';
import {onKeyAction} from './keymap.js';
import {arrangeTools,arrangeStudioMore,toolsReady} from './wg-studio-top.js';
import {soundTabMark,botTabMark,arrangePrep,arrangeNotice} from './wg-studio-left.js';
import {arrangeViewerBar,arrangePre,arrangeMeters,arrangeChat,chatReady} from './wg-studio-mid.js';
export const LAYOUT_KEY='jun-studio-layout-v2',OLD_LAYOUT_KEY='jun-studio-layout-v1';
export const PANELS=[['settings','방송 설정'],['events','봇'],['viewer','시청 화면'],['chat','DJ 채팅']];
const PANEL_KEYS=PANELS.map(([k])=>k);
export const MAX_COLUMNS=4;
// PC 모드가 덮어쓰는 지금 배치(저장한 배치는 고치지 않는다): viewerOff = 시청 화면을 닫는 모드(초경량) → 시청 화면 칸을 비운다 · keepChat = 후원 알림이 채팅 칸 카드로 뜨는 모드(초경량) → DJ 채팅 칸은 꺼 두었어도 보인다.
export function modeView(state,{viewerOff=false,keepChat=false}={}){
 if(!viewerOff&&!keepChat)return state;
 let hidden=[...(state?.hidden||[])];
 if(viewerOff&&!hidden.includes('viewer'))hidden.push('viewer');
 if(keepChat)hidden=hidden.filter(k=>k!=='chat');
 return {...state,hidden};
}
// 봇은 오른쪽 칸 하나로(2026-12-12 UIUX 고침 1 — 지원 님이 고른 시안 A): 송출(rail)에서 봇 칸이 처음 자리(왼쪽 탭 겹친 열 — 방송 설정과 같은 열)에 있으면
//  그 열에서 빼고 DJ 채팅 칸의 [봇] 탭에 보인다(그릴 배치에만 씌운다 — 저장한 배치는 그대로라 기본 배치·되돌리기도 그대로).
//  DJ 가 봇 칸을 다른 자리로 옮겼거나 껐거나 따로 띄웠거나, DJ 채팅 칸이 안 보이면 예전 그대로(봇 칸이 그 자리에).
export const CHAT_BOT_TEXT=Object.freeze({tab:'봇',open:'먼치킨 창에서 전체 열기 ↗',openTitle:'먼치킨 창을 열어 모든 메뉴(콘텐츠 · 인사 · 청취자 · 설정 …)를 크게 써요',pop:'따로 띄우기'});
export function botRightView(s,{rail=false,chatShown=true}={}){
 if(!rail||!chatShown||!s||(s.hidden||[]).includes('events')||(s.detached||[]).includes('events'))return s;
 const at=(s.cols||[]).findIndex(c=>c.stack==='tabs'&&c.panels.includes('settings')&&c.panels.includes('events'));
 if(at<0)return s;
 return{...s,cols:s.cols.map((c,i)=>i===at?{...c,panels:c.panels.filter(k=>k!=='events')}:c)};
}
// 칸마다 새 열로 뺄 때의 너비·열 안 최소 높이(px)
export const PANEL_WIDTH=Object.freeze({settings:520,chat:440,events:400,viewer:380});
export const PANEL_MIN_HEIGHT=Object.freeze({settings:220,chat:140,events:120,viewer:260});
// 기본 배치. weights: 같은 열에 쌓인 칸끼리 높이 나누기(비율). viewerWidth: 휴대폰 틀 너비(시청 화면 열이 늘어나는 열이 아닐 때만 쓴다 — 열 너비 = 이것 + 소리 막대 칸).
// 2026-11-17 A5(사용자 확정 시안 기획\디자인방향-20261117\a5.html): 왼쪽 열 352px 에 방송 설정·봇 칸을 탭으로 겹쳐 두고(stack:'tabs' — 맨 위 아이콘 탭 줄이
//  칸 하나를 고른다), 가운데 시청 화면 열이 남는 너비를 다 쓰고, 오른쪽 열 328px 은 DJ 채팅. 사용자: "방송 중 가장 많이 만지는 곳은 배경 사진".
//  (그 전 v3 — 2026-11-17 UI 검토 S3: 방송 설정·봇(늘어나는 열) | 시청 화면 | DJ 채팅 440px)
//  큰 화면에서는 기본 너비 그대로인 옆 열이 넓어진다(columnTemplate · wideWidth — 5-1 #5). 칸을 옮긴 적 없는 예전 기본 배치만 A5 로 바꾼다(normalizeLayout · LAYOUT_VERSION).
export const STACK_WIDTH=352,SIDE_CHAT_WIDTH=328;
export const LAYOUT_DEFAULTS=Object.freeze({
 cols:Object.freeze([Object.freeze({panels:Object.freeze(['settings','events']),stack:'tabs',width:STACK_WIDTH,flex:false}),Object.freeze({panels:Object.freeze(['viewer']),width:380,flex:true}),Object.freeze({panels:Object.freeze(['chat']),width:SIDE_CHAT_WIDTH,flex:false})]),
 weights:Object.freeze({settings:58,viewer:50,chat:62,events:42}),viewerWidth:380,viewerAuto:true,hidden:Object.freeze([]),detached:Object.freeze([]),tab:null});
// 예전 기본 배치 두 가지. 이 모양 그대로 저장돼 있으면(칸을 옮기거나 칸 높이를 바꾼 적 없음) A5 기본 배치로 — 한 번만.
//  0.19.48(공개판, 저장에 v 없음): 방송 설정 | 시청 화면 | DJ 채팅·봇(62:38)
//  v3(이 작업 줄, 2026-11-17 S3 — 공개 전): 방송 설정·봇(58:42) | 시청 화면 | DJ 채팅
export const OLD_DEFAULT_PANELS=Object.freeze(['settings','viewer','chat+events']);
export const OLD_DEFAULT_WEIGHTS=Object.freeze({settings:50,chat:62,events:38});
export const V3_DEFAULT_PANELS=Object.freeze(['settings+events','viewer','chat']);
export const V3_DEFAULT_WEIGHTS=Object.freeze({settings:58,events:42});
// 예전 기본 배치의 DJ 채팅 열 너비. 이것과 다르면 DJ가 경계선을 끌어 정한 너비라 A5 로 옮겨도 지킨다.
export const OLD_CHAT_WIDTH=440;
export const LAYOUT_VERSION=4;
// 칸을 옮긴 배치에서 DJ 채팅 열(새 열로 뺄 때의 너비 440px 그대로)이 큰 화면의 남는 너비를 나눠 갖는 몫(늘어나는 열 1 : 채팅 열 0.75).
export const CHAT_GROW=0.75;
// 큰 화면(5-1 #5 — 남는 너비를 시청 화면 둘레의 빈 곳이 아니라 옆 칸에): 몸통 너비가 WIDE_FROM 보다 넓으면 기본 너비 그대로인 옆 열이 차츰 넓어져
// WIDE_TO(1920) 에서 왼쪽 448px(배경판 한 줄 4장 — bgGridColumns) · 오른쪽 400px. 끌어 정한 너비는 그대로.
export const WIDE_FROM=1440,WIDE_TO=1920,STACK_WIDE=448,CHAT_WIDE=400;
export const PHONE_RATIO=844/390;
// Phone frame around the listener screen: bezel padding and stage padding (px).
export const BEZEL=10,STAGE_PAD=14;
// 시청 화면 칸(2026-11-17 A5-4, 시안 a5.html): 휴대폰 틀은 칸 높이에 맞춰 가장 크게, 오른쪽에 소리 막대 칸(METER_WIDTH — CSS .viewer-meters 와 같은 값),
// 아래에 도구 줄 한 줄(.viewer-bar). 예전 휴대폰 왼쪽 세로 도구 줄(2026-10-10, 62px + 틈 10px)은 없앴다 — 단추는 모두 아래 도구 줄로.
// 시청 화면 열 너비 = 휴대폰 틀(viewerWidth) + 소리 막대 칸(VIEWER_SIDE). 휴대폰 크기는 소리 막대·도구 줄을 뺀 칸(.viewer-stage)에서 잰다.
export const METER_WIDTH=84,VIEWER_SIDE=METER_WIDTH;
// 송출 화이트 갤러리(2026-11-20 과제 5 — 송출 프로그램에서만): 소리 칸 112px(이름을 가로로 쓴다 — CSS wg-studio-frame.css .viewer-meters 와 같은 값). 통합판·봇은 84px 그대로.
//  가운데 열이 METER_WIDE_FROM(600px — CSS @container viewercol 의 같은 경계)보다 좁으면 송출도 84px: 좁은 열에서는 너비가 휴대폰 크기를 정해서 소리 칸이 넓으면 시청 화면이 작아진다.
export const METER_WIDTH_STUDIO=112,METER_WIDE_FROM=600;
export function meterWidth(studio=false,column=Infinity){return studio&&!(column<METER_WIDE_FROM)?METER_WIDTH_STUDIO:METER_WIDTH;}
// 시청 화면 채팅 글자 단계 이름(본체 broadcast-viewer.cjs CHAT_SIZES 와 같은 이름)
export const CHAT_SIZE_LABELS=Object.freeze({normal:'보통',big:'크게',huge:'아주 크게'});
// 시청 화면 계정 칸(2026-12-12 — 지원 님 "여기에 봇계정 금지 이건 넣을 필요 없지 않아? 오히려 방송용계정 금지가 맞지 않아?" · "그 경고가 저 위치에 있는게 맞아?" → A안):
//  예전 봇 계정 주의 글(2026-11-07)은 지웠다 — 봇 계정은 스푼 앱을 등록한 운영자 계정 하나뿐이라 DJ 는 로그인할 일이 없고, 늘 떠 있는 노란 글이 "내 방송 계정?" 하고 헷갈리게 했다.
//  도구 줄에는 지금 시청 화면에 로그인한 계정 이름만(회색). 안내 · 경고는 로그인 전 · 송출 계정과 같은 계정일 때만 휴대폰 아래 띠로(viewerAccountView).
export const VIEWER_ACCT_TITLE='시청 화면에 로그인한 스푼 계정이에요. 시청 화면은 청취자 눈으로 내 방송을 보는 곳이라 방송하는 계정 말고 다른 스푼 계정으로 로그인해요.';
export const VIEWER_LOGIN_HEAD='시청 화면은 청취자 눈으로 내 방송을 보는 곳이에요.',VIEWER_LOGIN_BODY='방송하는 계정 말고 다른 스푼 계정(부계정)으로 로그인해 주세요.';
export const VIEWER_SAME_HEAD='시청 화면이 방송하는 계정으로 로그인돼 있어요.',VIEWER_SAME_BODY='이 계정은 송출이 쓰고 있어요. 다른 스푼 계정으로 바꿔 주세요.';
// 본체가 2초마다 주는 시청 계정(studio-side.cjs viewerAccountState — {state:'in'|'out'|'unknown', nickname, same}) → 도구 줄 이름 · 띠
//  in: 이름(같은 계정이면 "이름 · 방송 계정" + 노란 띠) · out: "로그인 전" + 안내 띠 · unknown(아직 못 읽음 · 스푼 밖 화면): "시청 계정"만, 띠 없음
export function viewerAccountView(a){
 const nick=typeof a?.nickname==='string'?a.nickname.replace(/\s+/g,' ').trim().slice(0,40):'';
 if(a?.state==='in'&&nick)return a.same===true?{pre:'시청 계정 ',name:nick+' · 방송 계정',tone:'warn',strip:'same'}:{pre:'시청 계정 ',name:nick,tone:'',strip:''};
 if(a?.state==='out')return{pre:'시청 계정 ',name:'로그인 전',tone:'',strip:'login'};
 return{pre:'',name:'시청 계정',tone:'',strip:''};
}
// 칸 옮기기 처음 안내(한 번만 — 이 PC 화면 저장소)
export const MOVE_TIP_KEY='jun-studio-move-tip',MOVE_TIP='칸 제목 앞 점 손잡이를 끌면 칸을 옮길 수 있어요. 처음 모양은 ⋯ › 화면 구성 › 기본 배치로 되돌리기.';
// 시청 화면 단추가 안 됐을 때 알림 글: 본체가 준 글에서 Electron 이 덧붙인 머리("Error invoking remote method …")를 뗀다
// 시청 화면 단추가 거절됐을 때 알림으로 보일 글(없으면 ''). 라콜 방송 중에는 시청 화면 소리를 켤 수 없다(본체 broadcast-viewer.cjs 가 reason 'livecall' 로 답한다).
export function viewerRefusedText(result){return result?.reason==='livecall'?'라콜 방송 중에는 시청 화면 소리를 켤 수 없어요(방송에 다시 들어가 메아리가 돼요).':'';}
export function viewerErrorText(error){
 const text=String(error?.message||'').replace(/^Error invoking remote method '[^']*':\s*/,'').replace(/^(Error|TypeError):\s*/,'').trim();
 return text||'시청 화면에서 하지 못했어요. 잠시 뒤 다시 눌러 주세요.';
}
// 방송 설정 탭(차례 = 탭 줄 차례, 2026-11-17 A5-3: 배경 · 방제 · 편지함 · 소리 · 미리설정 — 방송 준비는 맨 앞, 매니저는 미리설정 앞. 둘 다 방송 중에는 숨긴다)
export const TABS=[
 // 방송 준비: 계정 → 빠른 준비(프리셋 — 2026-11-17 S11: 긴 설정 뒤 맨 아래에 있어 못 찾았다) → 방송 정보 → 확인할 것
 ['prep','방송 준비',['accountSection','presetSection','broadcastSetupSection','checklistSection','importSection','updatePanel']],
 ['bg','배경',['backgroundSection']],
 ['notice','방제·공지',['liveConsole','noticeSection']],
 ['play','편지함·투표',['spoonPlaySection']],
 ['audio','소리',['soundMeterSection','audioSection','mixerSection']],
 ['mgr','매니저',['managerSection']],
 // 콘텐츠 미리설정(cue-ui.js): 방송 순서를 미리 만들어 두고 한 번에 배경·채팅·녹음을 바꾼다(2026-10-09)
 ['cue','콘텐츠 미리설정',['cueSection']]
];
// 방송 중에는 방송 준비·매니저 탭을 숨긴다 — 두 칸 모두 방송 중에는 보이지 않는 칸이라(setup-only) 탭을 누르면 빈 화면이었다(매니저는 2026-11-06).
// 방송 중 매니저 지정은 채팅에서 이름을 눌러(청취자 관리 창) 한다.
export const LIVE_HIDDEN_TABS=['prep','mgr'];
// 라콜(라이브콜) 방송 모드에서 감추는 탭(2026-11-28 사용자 "필요없어 안 쓰니까"): 콘텐츠 미리설정 하나뿐 — 배경·방제·편지함·소리는 라콜에서도 그대로.
export const LIVECALL_HIDDEN_TABS=Object.freeze(['cue']);
const NO_TABS=Object.freeze([]);
// 라콜 모드의 소리 탭 머리 안내(일반 방송 글 "마이크와 PC 소리를 확인한 뒤 입력 설정을 적용해요." 대신 — 라콜에는 입력 설정이 없다)
export const LIVECALL_AUDIO_HINT='라콜 방송은 이 마이크와 PC 소리가 스푼 화면으로 나가요.';
// 방송 중 처음 탭(2026-11-17 A5-3): 배경 — 방송 중 가장 많이 만지는 곳(사용자). DJ가 고른 탭이 있으면 그 탭.
export const LIVE_DEFAULT_TAB='bg';
// 탭으로 겹친 열(stack:'tabs') 안의 다른 칸 탭: 칸 → 탭 열쇠(state.tab 에 기억한다 — 방송 설정 탭 열쇠와 겹치지 않는다). 봇 탭은 봇 칸(events)을 보인다.
export const STACK_TABS=Object.freeze({events:'bot',chat:'chat',viewer:'viewer'});
// 오른쪽 열 [단추 바꾸기]를 눌렀는데 이 화면에 봇 칸이 없을 때(2026-11-17 최종 검토)
export const QUICK_EDIT_TEXT=Object.freeze({detached:'따로 띄운 봇 창을 앞으로 가져왔어요. 그 창의 방송판 탭에서 "빠른 단추 고르기"로 바꿔요.',off:'봇 칸이 꺼져 있어요. 맨 위 ⋯ 메뉴의 "화면 구성"에서 봇 칸을 켜면 단추를 바꿀 수 있어요.'});
const STACK_TAB_NAMES=Object.freeze({bot:'봇',chat:'DJ 채팅',viewer:'시청 화면'});
// 아이콘 아래 짧은 이름(12px). 전체 이름(TABS 의 이름)은 aria-label·툴팁에 — 5-1 #3 "컴퓨터에 익숙하지 않은 DJ도 바로 알아보게"
// 시안6 묶음 탭(2026-12-11): 배경 + 방제 → 꾸미기(송출 화이트 갤러리 윗줄)
export const GROUP_TAB=Object.freeze({label:'꾸미기',full:'꾸미기 — 배경 · 방제',items:Object.freeze([['bg','배경'],['notice','방제']])});
// 송출 화이트 갤러리 윗줄 탭에서 쓰는 [미리설정]의 이름(2026-12-12 UIUX 고침 3)
export const CUE_TAB_LABEL='콘텐츠 미리설정';
export const TAB_SHORT=Object.freeze({prep:'준비',bg:'배경',notice:'방제',play:'편지함',audio:'소리',mgr:'매니저',cue:'미리설정',bot:'봇',chat:'채팅',viewer:'시청'});
// 탭 아이콘: 1.5px 단색 선 SVG(시안 a5.html 의 기호와 같은 모양) — 이모지는 쓰지 않는다
const icon=paths=>`<svg class="dock-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
export const TAB_ICONS=Object.freeze({
 prep:icon('<path d="M6 2.5h4v2H6z"/><path d="M6 3.5H3.5v10h9v-10H10"/><path d="M5.8 9.2l1.6 1.6 3.1-3.3"/>'),
 bg:icon('<rect x="2.5" y="3" width="11" height="10" rx="1"/><path d="M2.5 11l3-3 2.5 2.5L10.5 8l3 3"/>'),
 notice:icon('<path d="M3 4h10M8 4v9M5.5 13h5"/>'),
 play:icon('<path d="M2.5 4h11v8.5h-11z"/><path d="M2.5 4.5L8 9l5.5-4.5"/>'),
 audio:icon('<path d="M2 8h1.5M5 5v6M8 3v10M11 5.5v5M14 7v2"/>'),
 mgr:icon('<circle cx="6" cy="5.5" r="2.2"/><path d="M2.5 13c.3-2.2 1.7-3.4 3.5-3.4s3.2 1.2 3.5 3.4"/><path d="M10.6 3.4a2.2 2.2 0 0 1 0 4.2M11.6 9.8c1.1.5 1.7 1.6 1.9 3.2"/>'),
 cue:icon('<path d="M5.5 4.5h8M5.5 8h8M5.5 11.5h8"/><path d="M2.5 4.5h.5M2.5 8h.5M2.5 11.5h.5"/>'),
 bot:icon('<rect x="3" y="5" width="10" height="8" rx="2"/><path d="M8 2.5V5M6 9h.01M10 9h.01"/>'),
 chat:icon('<path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/>'),
 viewer:icon('<rect x="4.5" y="1.8" width="7" height="12.4" rx="1.5"/><path d="M7.2 12.2h1.6"/>')
});
// 시청 화면 도구 줄 아이콘(2026-11-17 A5-4): 탭 아이콘과 같은 1.5px 단색 선(시안 a5.html 의 새로고침·소리·따로 띄우기 기호와 같은 모양)
const VIEWER_ICONS=Object.freeze({
 home:icon('<path d="M2.5 7.5L8 3l5.5 4.5"/><path d="M4 6.5V13h8V6.5"/>'),
 reload:icon('<path d="M13 8a5 5 0 1 1-1.5-3.5M13 2.5v3h-3"/>'),
 sound:icon('<path d="M2.5 6v4h2.5l3.5 3V3L5 6z"/><path d="M11 6a3 3 0 0 1 0 4"/>'),
 chat:icon('<path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/>'),
 size:icon('<path d="M2 12.5L5.5 3.5l3.5 9M3.3 9.5h4.4"/><path d="M10 12.5l2-5 2 5M10.6 11h2.8"/>'),
 pop:icon('<path d="M9 2.5h4.5V7M13.5 2.5L8 8M12 9.5v4H2.5V4h4"/>'),
 logout:icon('<path d="M9.5 3H3.5v10h6"/><path d="M7 8h6.5M11 5.5L13.5 8 11 10.5"/>'),
 user:icon('<circle cx="8" cy="5.5" r="2.5"/><path d="M3 13.5c.6-2.6 2.6-4 5-4s4.4 1.4 5 4"/>'),
 info:icon('<circle cx="8" cy="8" r="6"/><path d="M8 7.3v3.7M8 5v.2"/>'),
 warn:icon('<path d="M8 2.5 14 13H2z"/><path d="M8 6.5v3M8 11.3v.2"/>'),
 close:icon('<path d="M4 4l8 8M12 4l-8 8"/>')
});
// 소리 막대 상태 글 앞 기호(잘 나가요 = 체크 · 소리 없음 = 느낌표 · 방송 전 = 빈 동그라미 — CSS 가 [data-state] 에 맞는 하나만 보인다)
const METER_STATE_ICONS=icon('<path d="M3.5 8.5l3 3 6-7"/>').replace('dock-icon','dock-icon vm-icon vm-icon-ok')
 +icon('<path d="M8 3.5v6M8 12.2v.3"/>').replace('dock-icon','dock-icon vm-icon vm-icon-quiet')
 +icon('<circle cx="8" cy="8" r="3.5"/>').replace('dock-icon','dock-icon vm-icon vm-icon-idle');
// 배경판 한 줄 사진 수(5-1 #5): 칸 너비 440px 이상이면 4장, 그 밖에는 3장(사용자 "한 줄에 3장")
export function bgGridColumns(panelWidth){return Number.isFinite(panelWidth)&&panelWidth>=440?4:3;}
// 아이콘 탭 줄의 한 줄 칸 수: 한 칸이 ITAB_MIN 아래로 좁아지지 않게 줄을 나누고, 줄마다 고르게(방송 전 8칸 = 4칸씩 두 줄). 너비를 모르면 한 줄.
export const ITAB_MIN=52;
export function tabColumns(count,width=0){
 const n=Math.max(1,Math.floor(count)||1),fit=Number.isFinite(width)&&width>0?Math.max(1,Math.floor((width+2)/(ITAB_MIN+2))):n;
 const rows=Math.ceil(n/Math.min(n,fit));return Math.ceil(n/rows);
}
// 탭으로 겹친 열에서 지금 보일 칸·방송 설정 화면. shown = 그 열에 보이는 칸(차례대로), tab = 기억한 탭(state.tab), live = 방송 중.
//  방송 설정 탭이면 방송 설정 칸 · 봇 탭(그 열에 봇 칸이 있을 때)이면 봇 칸. 방송 설정 화면은 고른 탭(방송 중에 숨기는 탭이면 처음 탭).
//  hide = 지금 감춘 탭(라콜 모드의 미리설정 — LIVECALL_HIDDEN_TABS): 그 탭을 고른 채였으면 처음 탭으로(기억한 탭은 그대로 둔다 — 일반 방송으로 돌아오면 다시 그 탭).
export function stackView(shown,tab,live=false,hide=[]){
 const page=TABS.some(([k])=>k===tab)&&!(live&&LIVE_HIDDEN_TABS.includes(tab))&&!hide.includes(tab)?tab:live?LIVE_DEFAULT_TAB:'prep';
 const other=Object.keys(STACK_TABS).find(p=>STACK_TABS[p]===tab&&shown.includes(p));
 return{panel:other||(shown.includes('settings')||!shown.length?'settings':shown[0]),page};
}
// 탭으로 겹친 열이면 열 안 줄(맨 위 탭 줄 + 고른 칸 하나), 아니면 null(예전처럼 칸끼리 높이 나누기). 탭 줄이 방송 설정 탭을 품으므로 방송 설정이 든 열만.
//  rail(송출 프로그램만): 탭 줄이 판 왼쪽에 서므로 줄은 하나(열 나누기는 CSS .wg-stack).
export function stackRows(col,shown,rail=false){return col?.stack==='tabs'&&shown.includes('settings')?rail?'minmax(0,1fr)':'auto minmax(0,1fr)':null;}
// 송출 화이트 갤러리(2026-11-20 과제 4 — 송출 프로그램에서만. 통합판·봇은 위의 가로 아이콘 탭 줄 그대로): 탭 겹친 열 = 왼쪽 세로 탭 줄(TAB_RAIL_WIDTH — 그림 + 이름) | 판.
//  좁은 창(몸통 너비 NARROW_FROM 아래 — 200% 배율 683px)에서는 판을 접고 탭 줄만 그림으로(TAB_RAIL_NARROW) 남긴다 — 탭을 누르면 그 탭을 고른 채 [크게 보기] 창이 열린다.
//  (LAYOUT_VERSION · 열 너비 352 · 328 · 저장 모양은 그대로 — DJ가 저장한 배치를 옮기는 길을 건드리지 않는다)
// 윗줄이 좁아져도 설정 240 + 경계 8 + 미리보기 224 + 경계 8 + 채팅 240이 들어가면 판을 유지한다.
export const TAB_RAIL_WIDTH=72,TAB_RAIL_NARROW=48,NARROW_FROM=720;
export function railOnly(bodyWidth){return Number.isFinite(bodyWidth)&&bodyWidth>0&&bodyWidth<NARROW_FROM;}
// 새 편지 수: 편지함 탭을 본 뒤에 온 편지만
export function unseenCount(ids,seen){let n=0;for(const id of ids)if(!seen.has(id))n++;return n;}
const clamp=(v,min,max,fallback)=>Number.isFinite(v)?Math.min(max,Math.max(min,Math.round(v))):fallback;
// 열 복사(탭 겹침 stack:'tabs' 은 그대로 — 그 밖의 값은 버린다)
const copyCols=cols=>cols.map(c=>({panels:[...c.panels],width:c.width,flex:c.flex,...(c.stack==='tabs'?{stack:'tabs'}:{})}));
// A5 배치인가(2026-11-17 A3 리뷰 고침 1): 탭으로 겹친 열이 있거나, 시청 화면 칸 혼자인 열이 늘어나는 열이면.
// (A5 전 판의 규칙으로는 시청 화면 칸 혼자인 열이 늘어나는 열이 된 적이 없다 — 겹친 열을 다 비워 없앤 A5 배치도 A5 로 본다)
export function isA5Layout(cols){return cols.some(c=>c.stack==='tabs'||c.flex===true&&c.panels?.length===1&&c.panels[0]==='viewer');}
// 늘어나는 열(남는 너비를 쓰는 열) 고르기:
//  A5 배치: 시청 화면이 든 열 → 방송 설정이 든 열 → DJ 채팅이 든 열 → 첫 열.
//  A5 전에 DJ가 만든 배치: 예전 규칙 그대로 — 방송 설정이 든 열 → DJ 채팅이 든 열 → 시청 화면이 없는 첫 열 → 첫 열.
function flexIndex(cols,shown=c=>c.panels,a5=isA5Layout(cols)){
 const has=k=>cols.findIndex(c=>shown(c).includes(k)),first=cols.findIndex(c=>shown(c).length);
 const order=a5?[has('viewer'),has('settings'),has('chat'),first]:[has('settings'),has('chat'),cols.findIndex(c=>shown(c).length&&!shown(c).includes('viewer')),first];
 for(const i of order)if(i>=0)return i;
 return 0;
}
const shapeOf=cols=>cols.map(c=>Array.isArray(c?.panels)?c.panels.join('+'):'').join('|');
// 저장된 배치 고르기: 모르는 칸·겹친 칸은 빼고, 빠진 칸은 마지막 열에, 빈 열은 지우고, 늘어나는 열은 하나만. 예전(v1) 배치는 너비·숨김·탭만 옮긴다.
export function normalizeLayout(raw){
 const r=raw&&typeof raw==='object'?raw:{},legacy=!Array.isArray(r.cols)&&['viewerWidth','chatWidth','eventsHeight','hidden','tab'].some(k=>k in r);
 const weights={...LAYOUT_DEFAULTS.weights};
 let cols=copyCols(LAYOUT_DEFAULTS.cols);
 // 예전 기본 배치 그대로(칸을 옮기거나 칸 높이를 바꾼 적 없음)면 A5 기본 배치로 — 한 번만(저장된 v 가 그 뒤 판이면 DJ가 고른 모양이라 그대로):
 //  0.19.48 공개판 기본(v 없음) · v3 기본(v:3). 공개판에서 v3 모양을 손으로 만든 배치(v 없음)와 v3 에서 다시 만든 공개판 모양은 DJ가 고른 것이라 그대로.
 const was=Number.isFinite(r.v)?r.v:0,shape=Array.isArray(r.cols)?shapeOf(r.cols):'';
 const sameWeights=(def,keys)=>keys.every(k=>!r.weights||r.weights[k]===undefined||r.weights[k]===def[k]);
 const oldDefault=Boolean(shape)&&(was<3&&shape===OLD_DEFAULT_PANELS.join('|')&&sameWeights(OLD_DEFAULT_WEIGHTS,['settings','chat','events'])
  ||was===3&&shape===V3_DEFAULT_PANELS.join('|')&&sameWeights(V3_DEFAULT_WEIGHTS,['settings','events']));
 if(Array.isArray(r.cols)&&!oldDefault){
  const seen=new Set();
  cols=r.cols.slice(0,8).map(c=>({panels:(Array.isArray(c?.panels)?c.panels:[]).filter(k=>PANEL_KEYS.includes(k)&&!seen.has(k)&&seen.add(k)),width:clamp(c?.width,260,1400,440),flex:c?.flex===true,...(c?.stack==='tabs'?{stack:'tabs'}:{})})).filter(c=>c.panels.length);
  for(const k of PANEL_KEYS)if(!seen.has(k)){if(cols.length)cols[cols.length-1].panels.push(k);else cols.push({panels:[k],width:PANEL_WIDTH[k],flex:false});}
  while(cols.length>MAX_COLUMNS){const extra=cols.pop();cols[cols.length-1].panels.push(...extra.panels);}
 }
 // 예전 기본 배치를 A5 로 바꿀 때도 DJ가 경계선을 끌어 정한 DJ 채팅 열 너비(OLD_CHAT_WIDTH 가 아니면)는 그대로 옮긴다.
 // (예전 방송 설정 열은 늘어나는 열이라 끌어 정한 너비가 없었고, 시청 화면 열은 이제 늘어나는 열이라 viewerWidth 는 값만 남겨 둔다)
 if(oldDefault){const from=r.cols.find(o=>Array.isArray(o?.panels)&&o.panels.includes('chat'));if(Number.isFinite(from?.width)&&from.width!==OLD_CHAT_WIDTH)cols[2].width=clamp(from.width,260,1400,SIDE_CHAT_WIDTH);}
 if(legacy){
  if(Number.isFinite(r.chatWidth)&&r.chatWidth!==OLD_CHAT_WIDTH)cols[2].width=clamp(r.chatWidth,300,900,SIDE_CHAT_WIDTH);
  // 예전 봇 칸 높이(px) → 비율(창 높이 약 860 기준)
  if(Number.isFinite(r.eventsHeight)){weights.events=clamp(r.eventsHeight/8.6,15,70,38);weights.chat=100-weights.events;}
 }
 const flexes=cols.map((c,i)=>c.flex?i:-1).filter(i=>i>=0),keep=flexes.length?flexes[0]:flexIndex(cols);
 cols.forEach((c,i)=>{c.flex=i===keep;});
 if(r.weights&&typeof r.weights==='object'&&!oldDefault)for(const k of PANEL_KEYS)weights[k]=clamp(r.weights[k],5,95,weights[k]);
 const viewerAuto=typeof r.viewerAuto==='boolean'?r.viewerAuto:!(Number.isFinite(r.viewerWidth)&&r.viewerWidth!==LAYOUT_DEFAULTS.viewerWidth);
 return{v:LAYOUT_VERSION,cols,weights,viewerWidth:clamp(r.viewerWidth,240,700,380),viewerAuto,
  hidden:Array.isArray(r.hidden)?[...new Set(r.hidden.filter(k=>PANEL_KEYS.includes(k)))]:[],
  detached:Array.isArray(r.detached)?[...new Set(r.detached.filter(k=>k==='events'))]:[],
  tab:TABS.some(([t])=>t===r.tab)||Object.values(STACK_TABS).includes(r.tab)?r.tab:null};
}
// 지금 보이는 열(숨기거나 따로 띄운 칸은 빼고, 빈 열은 빼고). 늘어나는 열이 비었으면 다른 열이 대신 늘어난다.
export function visibleColumns(s){
 const shown=c=>c.panels.filter(k=>!s.hidden.includes(k)&&!s.detached.includes(k));
 const list=s.cols.map(c=>({...c,shown:shown(c)})).filter(c=>c.shown.length);
 if(list.length&&!list.some(c=>c.flex)){const i=flexIndex(list,c=>c.shown);list.forEach((c,j)=>{c.flex=j===i;});}
 return list;
}
// 좁은 창(2026-10-11): 열들이 창보다 넓으면 고정 열을 남는 만큼 비율대로 줄인다(최소 아래 값). 그래도 넘치면 늘어나는 열 최소를 줄인다.
// 2026-11-17 A5: 고정 열 최소 300 → 240 — 200% 확대(683px)에서 옆 열 둘(왼쪽 352 · 오른쪽 328)이 가운데 시청 화면 열을 70px 아래로 밀어내지 않게.
export const MIN_FLEX=240,MIN_VIEWER_COLUMN=240+VIEWER_SIDE,MIN_FIXED=240,GUTTER=8;
// 큰 화면(5-1 #5): 기본 너비 그대로인 옆 열(왼쪽 탭 겹친 열 352 · 오른쪽 DJ 채팅 열 328)만 몸통 너비를 따라 넓힌다. 끌어 정한 너비는 그대로.
export function wideWidth(c,width=0){
 const t=Number.isFinite(width)&&width>WIDE_FROM?Math.min(1,(width-WIDE_FROM)/(WIDE_TO-WIDE_FROM)):0;
 if(!t)return c.width;
 const shown=c.shown||c.panels;
 if(c.stack==='tabs'&&c.width===STACK_WIDTH)return Math.round(STACK_WIDTH+t*(STACK_WIDE-STACK_WIDTH));
 if(c.stack!=='tabs'&&c.width===SIDE_CHAT_WIDTH&&shown.includes('chat')&&!shown.includes('viewer'))return Math.round(SIDE_CHAT_WIDTH+t*(CHAT_WIDE-SIDE_CHAT_WIDTH));
 return c.width;
}
// 보이는 열의 너비(grid-template-columns, 열 사이 경계선 8px 포함). width: 놓을 너비(몸통 안쪽, 모르면 0 — 줄이지 않는다).
// 좁은 창에서 접을 탭 겹친 열(송출 프로그램만): 그 열에 방송 설정·봇 칸만 있고(DJ 채팅·시청 화면을 탭으로 넣었으면 접지 않는다 — 접으면 그 칸이 사라진다),
//  늘어나는 열이 아니며, 다른 열이 있을 때. → 보이는 열 목록에서의 차례(없으면 -1)
const foldedIndex=(cols,width)=>railOnly(width)&&cols.length>1?cols.findIndex(c=>!c.flex&&Boolean(stackRows(c,c.shown))&&c.shown.every(k=>k==='settings'||k==='events')):-1;
export function railCollapsed(s,width=0){return foldedIndex(visibleColumns(s),width)>=0;}
// ── 라이브콜 칸(2026-11-28 라콜 방송 — 송출 프로그램만): 라콜 방송 동안만 DJ 채팅 왼쪽에 끼우는 손님 칸('call'). ──
//  저장하는 배치(state.cols · jun-studio-layout-v2)·화면 구성 목록(PANELS)·칸 옮기기에는 들어가지 않는다 — 그리기 직전에 보이는 열 목록(visibleColumns 결과)에만 씌운다.
//  CALL_WIDTH: 시안3 의 칸 너비(줄어들지 않는다). CALL_SPLIT: 채팅 칸 위에 얹을 때 위(라이브콜) : 아래(그 열의 원래 칸들).
export const CALL_WIDTH=384,CALL_SPLIT=Object.freeze([55,45]);
const callShown=c=>c.shown||c.panels;
// 열들이 들어가는 데 드는 너비(열 사이 경계선 포함). own = 고정 열을 제 너비 그대로(줄이지 않고), 아니면 최소 너비(columnTemplate 이 줄일 수 있는 한계).
//  시청 화면 열은 own 일 때 그 열의 최소 너비(MIN_VIEWER_COLUMN — 휴대폰 틀 + 소리 칸)를 지킨다. 접은 설정 칸(fold)은 아이콘 줄 너비.
const callNeed=(cols,own)=>cols.reduce((sum,c)=>sum+(c.guest?CALL_WIDTH:c.fold?TAB_RAIL_WIDTH:callShown(c).includes('viewer')&&(own||!c.flex)?MIN_VIEWER_COLUMN:c.flex?MIN_FLEX:own?c.width:Math.min(MIN_FIXED,c.width)),GUTTER*(cols.length-1));
// cols = 보이는 열 목록(visibleColumns 결과). on 이 아니면 그대로(같은 객체). on 이면 차례대로:
//  ① 자리가 넉넉하면(고정 열을 줄이지 않고도 시청 화면 열이 제 최소 너비) DJ 채팅이 든 열 바로 앞에 따로 한 열({panels:['call'],guest:true}). 채팅 칸이 안 보이면 맨 끝.
//  ② 모자라면 먼저 방송 설정 칸을 아이콘 줄로 접는다(그 열에 fold:true — 좁은 창 접기와 같은 열만: 탭 겹친 열 · 방송 설정·봇 칸뿐 · 늘어나는 열이 아님).
//     접힌 동안 탭을 누르면 그 탭을 고른 채 [크게 보기] 창이 뜬다(build 의 pressTab — 좁은 창과 같은 길).
//  ③ 접어도(접을 수 없으면 그대로) 칸마다 최소 너비로도 안 들어가거나, 끼우면 열이 MAX_COLUMNS 를 넘으면(너비를 몰라도): 접은 것은 그대로 둔 채 채팅이 든 열 맨 위에 얹는다(shown 맨 앞 'call' · callTop:true — 높이는 callRowTemplate).
//     채팅 칸이 없거나 탭으로 겹쳐 있으면(얹을 데가 없다) 따로 한 열 그대로.
//  bodyWidth 를 모르면(0) ① — 단 열 수 한도는 그때도 지킨다(③).
export function withCallColumn(cols,on,bodyWidth=0){
 if(!on||!Array.isArray(cols))return cols;
 const guest={panels:['call'],shown:['call'],width:CALL_WIDTH,flex:!cols.length,guest:true};
 const at=cols.findIndex(c=>callShown(c).includes('chat')),to=at<0?cols.length:at;
 const side=[...cols.slice(0,to),guest,...cols.slice(to)];
 const known=Number.isFinite(bodyWidth)&&bodyWidth>0,over=side.length>MAX_COLUMNS;
 if(!over&&(!known||callNeed(side,true)<=bodyWidth))return side;
 // 자리가 모자라서 온 것인가(열 수 한도 때문만이 아니라) — 그럴 때만 설정 칸을 접는다. 너비를 모르면 접지 않는다.
 const tight=known&&callNeed(side,true)>bodyWidth;
 const fi=tight?cols.findIndex(c=>!c.flex&&Boolean(stackRows(c,callShown(c)))&&callShown(c).every(k=>k==='settings'||k==='events')):-1;
 const folded=fi<0?side:side.map(c=>c===cols[fi]?{...c,fold:true}:c);
 if(!over&&known&&callNeed(folded,false)<=bodyWidth)return folded;
 if(at<0||stackRows(cols[at],callShown(cols[at])))return folded;
 // 얹을 때도 접은 것은 그대로("먼저 접고, 그래도 모자라면 얹는다" — 접기를 풀면 시청 화면 열이 다시 좁아진다)
 return cols.map((c,i)=>i===at?{...c,shown:['call',...callShown(c)],callTop:true}:i===fi?{...c,fold:true}:c);
}
// 채팅 칸 위에 얹었을 때 그 열의 칸 높이: 맨 위 라이브콜 CALL_SPLIT[0] : 나머지 칸들이 CALL_SPLIT[1] 을 원래 비율대로 나눈다(경계선 8px 포함).
export function callRowTemplate(s,shown,live=false){
 const rest=shown.filter(k=>k!=='call'),w=viewWeights(s,live),total=rest.reduce((a,k)=>a+(w[k]||50),0)||1;
 return[`minmax(0,${CALL_SPLIT[0]}fr)`,...rest.map(k=>`minmax(${PANEL_MIN_HEIGHT[k]||120}px,${Math.round(CALL_SPLIT[1]*(w[k]||50)/total*10)/10}fr)`)].join(` ${GUTTER}px `);
}
// rail(송출 프로그램만): 좁은 창이면 탭 겹친 열을 탭 줄 너비(TAB_RAIL_NARROW)로 준다 — 다른 열 규칙은 그대로.
// call(라콜 방송 동안만): 라이브콜 칸을 끼운 열 목록으로(withCallColumn) — 라이브콜 열은 늘 CALL_WIDTH, 접은 설정 칸은 이름이 보이는 아이콘 줄(TAB_RAIL_WIDTH — 시안3). 좁은 창 접기가 먼저다.
export function columnTemplate(s,width=0,{rail=false,call=false}={}){
 const cols=call?withCallColumn(visibleColumns(s),true,width):visibleColumns(s);
 if(!cols.length)return{template:'',cols};
 if(cols.length===1)return{template:'1fr',cols};
 // 시청 화면 열(고정 너비일 때)의 소리 칸: 휴대폰 틀 + 112 가 600 에 못 미치면 84(CSS 와 같은 경계)
 const folded=rail?foldedIndex(cols,width):-1,side=meterWidth(rail,s.viewerWidth+METER_WIDTH_STUDIO);
 const px=cols.map((c,i)=>c.flex?0:c.guest?CALL_WIDTH:i===folded?TAB_RAIL_NARROW:c.fold&&rail?TAB_RAIL_WIDTH:c.shown.includes('viewer')?s.viewerWidth+side:wideWidth(c,width));
 let flexMin=MIN_FLEX;
 if(Number.isFinite(width)&&width>0){
  const mins=cols.map(c=>c.flex?0:c.guest?CALL_WIDTH:c.shown.includes('viewer')?MIN_VIEWER_COLUMN:MIN_FIXED).map((m,i)=>Math.min(m,px[i]));
  const room=width-GUTTER*(cols.length-1)-MIN_FLEX,total=px.reduce((a,v)=>a+v,0);
  if(total>room){
   const spare=px.reduce((a,v,i)=>a+(v-mins[i]),0),cut=Math.min(spare,total-room);
   px.forEach((v,i)=>{if(cols[i].flex)return;const take=spare>0?Math.ceil(cut*(v-mins[i])/spare):0;px[i]=Math.max(mins[i],v-take);});
   flexMin=Math.max(0,Math.min(MIN_FLEX,width-GUTTER*(cols.length-1)-px.reduce((a,v)=>a+v,0)));
  }
 }
 // 칸을 옮긴 배치의 DJ 채팅 열(새 열 너비 440 그대로)은 남는 너비도 나눠 갖는다 — 최소는 지금 너비(px)라 노트북·좁은 창에서는 예전과 같다
 const grows=c=>!c.flex&&c.shown.includes('chat')&&!c.shown.includes('viewer')&&c.width===PANEL_WIDTH.chat;
 return{template:cols.map((c,i)=>c.flex?`minmax(${flexMin}px,1fr)`:grows(c)?`minmax(${px[i]}px,${CHAT_GROW}fr)`:px[i]+'px').join(` ${GUTTER}px `),cols,flexMin};
}
// 좁은 창(2026-11-17 S3): 칸을 옮긴 배치에서 봇 칸이 늘어나는 열(방송 설정 아래)에 있는데 창이 좁아 그 열이 최소 너비(240px)보다 좁아지면
// (200% 확대 683px 등) 봇 칸만 DJ 채팅 아래로 옮겨 보인다 — 저장하지 않는 보기라 창이 넓어지면 제자리로 돌아간다.
export function fitLayout(s,width=0){
 if(!(Number.isFinite(width)&&width>0))return s;
 const cols=visibleColumns(s),flex=cols.find(c=>c.flex);
 const chat=cols.find(c=>!c.flex&&c.shown.includes('chat')&&!c.shown.includes('viewer'));
 // 탭으로 겹친 열(A5)의 봇 칸은 높이를 나눠 쓰지 않으므로 옮기지 않는다
 if(!flex||!chat||!flex.shown.includes('events')||flex.shown.length<2||stackRows(flex,flex.shown))return s;
 if(columnTemplate(s,width).flexMin>=MIN_FLEX)return s;
 const moved=s.cols.map(c=>({...c,panels:c.panels.filter(k=>k!=='events')}));
 const to=moved.find(c=>c.panels.includes('chat'));to.panels=[...to.panels,'events'];
 return{...s,cols:moved.filter(c=>c.panels.length)};
}
// 열 안 칸 높이(grid-template-rows, 칸 사이 경계선 8px 포함)
// live: 방송 중인가. 방송 설정·봇 높이를 DJ가 바꾸지 않았으면(기본 58:42) 방송 전에는 방송 설정(준비 칸)을 넓게(66:34), 방송 중에는 준비 칸을 줄이고 봇 칸을 넓게(60:40)
// (2026-11-17 S3 "방송 중엔 방송 준비 칸을 접기"). 경계선을 끌어 바꾼 높이는 그대로 쓴다.
export const VIEW_WEIGHTS=Object.freeze({setup:Object.freeze({settings:66,events:34}),live:Object.freeze({settings:60,events:40})});
export function viewWeights(s,live=false){
 const w=s.weights,d=LAYOUT_DEFAULTS.weights;
 return w.settings===d.settings&&w.events===d.events?{...w,...VIEW_WEIGHTS[live?'live':'setup']}:w;
}
export function rowTemplate(s,shown,live=false){
 if(shown.length<2)return'minmax(0,1fr)';
 const w=viewWeights(s,live);
 return shown.map(k=>`minmax(${PANEL_MIN_HEIGHT[k]||120}px,${w[k]||50}fr)`).join(` ${GUTTER}px `);
}
// 칸 옮기기: to = 'above'|'below'(target 칸이 든 열에 쌓기) · 'left'|'right'(target 칸이 든 열 옆에 새 열) · 'swap'(두 칸 자리 바꾸기). 결과는 고른 새 배치.
export function movePanel(s,panel,to,target){
 if(!PANEL_KEYS.includes(panel)||!PANEL_KEYS.includes(target)||panel===target)return normalizeLayout(s);
 const cols=copyCols(s.cols),where=k=>{for(let i=0;i<cols.length;i++){const j=cols[i].panels.indexOf(k);if(j>=0)return[i,j];}return[-1,-1];};
 // 옮긴 뒤 늘어나는 열은 다시 고른다(flexIndex). A5 인지는 옮기기 전 배치로 본다 — A5 면 시청 화면 열, A5 전에 DJ가 만든 배치면
 // 예전 규칙(방송 설정이 든 열 → 채팅이 든 열 …)이라 자리를 바꿔도 방송 설정 칸이 남는 너비를 쓴다(2026-11-17 A3 리뷰 고침 1)
 const a5=isA5Layout(s.cols);
 const done=list=>{const kept=list.filter(c=>c.panels.length).map(c=>({...c,flex:false}));if(kept.length)kept[flexIndex(kept,undefined,a5)].flex=true;return normalizeLayout({...s,cols:kept});};
 if(to==='swap'){const [ai,aj]=where(panel),[bi,bj]=where(target);if(ai<0||bi<0)return normalizeLayout(s);cols[ai].panels[aj]=target;cols[bi].panels[bj]=panel;return done(cols);}
 const [fi,fj]=where(panel);if(fi<0)return normalizeLayout(s);
 cols[fi].panels.splice(fj,1);
 const [ti,tj]=where(target);if(ti<0)return normalizeLayout(s);
 if(to==='above'||to==='below')cols[ti].panels.splice(tj+(to==='below'?1:0),0,panel);
 else if(to==='left'||to==='right')cols.splice(ti+(to==='right'?1:0),0,{panels:[panel],width:PANEL_WIDTH[panel]||440,flex:false});
 else return normalizeLayout(s);
 return done(cols);
}
// 끌어 놓을 자리: 칸 안 어디를 가리키는가(rect 안 비율) → 'left'|'right'|'above'|'below'|'swap'
export function dropZone(x,y,rect){
 const fx=(x-rect.left)/Math.max(1,rect.width),fy=(y-rect.top)/Math.max(1,rect.height);
 if(fx<0.22)return'left';if(fx>0.78)return'right';if(fy<0.32)return'above';if(fy>0.68)return'below';return'swap';
}
// Largest phone-shaped box that fits the stage.
export function phoneBox(width,height){const w=Math.max(0,Math.min(width,height/PHONE_RATIO));return{width:Math.floor(w),height:Math.floor(w*PHONE_RATIO)};}
// Column width that fits the whole phone frame for this stage height, without side bars.
export function autoViewerWidth(stageHeight){return Math.min(700,Math.max(240,Math.ceil((stageHeight-2*STAGE_PAD-2*BEZEL)/PHONE_RATIO)+2*BEZEL+2*STAGE_PAD));}

function load(){
 try{const v2=localStorage.getItem(LAYOUT_KEY);if(v2)return normalizeLayout(JSON.parse(v2));const v1=localStorage.getItem(OLD_LAYOUT_KEY);return normalizeLayout(v1?JSON.parse(v1):{});}
 catch{return normalizeLayout({});}
}
function save(s){try{localStorage.setItem(LAYOUT_KEY,JSON.stringify(s));}catch{}}
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
function panel(key,title){
 const box=node('section','dock-panel');box.dataset.panel=key;
 // 끌기 손잡이(2026-11-17 UI 검토 S10): 칸 제목 글자가 손잡이였지만 모양이 없어 몰랐다('봇'은 12px 폭) → 제목 앞 점 여섯 개 손잡이(CSS) · 누르는 칸 32px
 const head=node('div','dock-head');const grip=node('b','dock-grip',title);grip.title='끌어서 다른 자리로 옮겨요';head.append(grip);
 const tools=node('span','dock-head-tools');const close=node('button','dock-close','✕');close.type='button';close.setAttribute('aria-label',title+' 끄기');close.dataset.hide=key;
 head.append(tools,close);const content=node('div','dock-content');box.append(head,content);return{box,head,tools,content};
}
const putText=(el,v)=>{if(el&&el.textContent!==v)el.textContent=v;};
const putAttr=(el,k,v)=>{if(el&&el.getAttribute(k)!==v)el.setAttribute(k,v);};
const putHidden=(el,v)=>{if(el&&el.hidden!==Boolean(v))el.hidden=Boolean(v);};
// 탭 숫자 배지(새 편지·봇 알림): 숫자만 보이고, 화면 읽기 프로그램에는 전체 이름 뒤에 "새 편지 2"처럼
// 읽는 이름 = 탭 이름(title) + 딱지 말(송출 화이트 갤러리 — 소리 끊김 · 켜짐) + 숫자 말("새 편지 2"). 색·그림만으로 말하지 않는다.
const sayTab=b=>putAttr(b,'aria-label',[b.title,b._mark,b._count].filter(Boolean).join(', '));
function paintBadge(button,count,word){
 const badge=button?.querySelector('.dock-tab-badge');if(!badge)return;
 const n=count>99?'99+':String(count);
 putHidden(badge,!(count>0));putText(badge,count>0?n:'');button._count=count>0?`${word} ${n}`:'';sayTab(button);
}
// 송출 화이트 갤러리 탭 딱지(.wg-tab-mark — 송출 프로그램의 탭에만 있다): m = {mark:'bang'|'on'|'off', text, say} | null
function paintMark(button,m){
 const el=button?.querySelector('.wg-tab-mark');if(!el)return;
 putHidden(el,!m?.mark);if(m?.mark){putAttr(el,'data-mark',m.mark);putText(el,m.text||'');}
 button._mark=m?.say||'';sayTab(button);
}
function button(text,handler,cls='secondary small'){const b=node('button',cls,text);b.type='button';b.onclick=handler;return b;}
// 송출 한 창(2026-12-05 사용자 "최종적으론 송출 프로그램 하나만 켜도 다 가능하게" — 설계 5.8): 본체가 페이지 위에 그리는 화면(시청 화면 · 먼치킨 화면)이 덮였나(순수 — report 가 쓴다).
//  areas = 그 화면 자리(안 보이면 null), menus = 펼친 메뉴(⋯ 메뉴 · 시청 화면 도구 줄 메뉴 · "바뀐 것" 말풍선 · 먼치킨 메뉴 — 닫혔으면 null). 사각형은 {left, top, right, bottom}.
//  가릴 화면이 없으면 false. 대화 상자 · 칸·경계선 끌기 · 창 내려감이면 true. 아니면 펼친 메뉴가 어느 화면 자리와 겹칠 때 true(좁은 창에서만 겹친다).
export function coveredBy({dragging=false,dialog=false,hidden=false,menus=[],areas=[]}={}){
 const shown=(areas||[]).filter(Boolean);if(!shown.length)return false;
 if(dragging||dialog||hidden)return true;
 return(menus||[]).some(a=>a&&shown.some(b=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top));
}
// 먼치킨 화면 자리 고르기(studio-munchkin.js pickMunchkinArea)에 넘기는 열의 칸 이름
const MUNCHKIN_HAS=Object.freeze({settings:'settings',events:'bot',viewer:'viewer',chat:'chat',call:'livecall'});
let BUILD_INFO=null;

function build(){
 const $=id=>document.getElementById(id),main=document.querySelector('main'),chat=document.querySelector('.chat-panel');
 if(!main||!chat||document.getElementById('dock'))return;
 let state=load(),dragging=false;
 // 따로 띄운 봇 창은 프로그램을 다시 켜면 닫혀 있다 — 칸을 제자리로
 if(state.detached.length){state={...state,detached:[]};save(state);}
 const dock=node('div','dock');dock.id='dock';
 // 송출 프로그램: 봇은 따로 설치한 봇 프로그램(먼치킨)에 있다.
 const separate=programOf(BUILD_INFO)==='studio',botLink=separate?createBotLink():null;

 // Top bar: brand, broadcast status and start/stop, layout and manager buttons.
 const top=node('div','dock-top');
 // 송출 ⋯ 메뉴(펼친 동안 시청 화면 자리와 겹치면 시청 화면을 잠깐 내린다 — 아래 report 의 covered. 좁은 창에서만 겹친다)
 let moreMenu=null;
 // 송출 프로그램 표시(2026-11-20 화이트 갤러리): control-desk.js 가 ⋯ 메뉴를 차릴 때 본다(몸통 표시 body[data-program] 는 상태를 받은 뒤에 붙을 수도 있다)
 // 업데이트 뒤 첫 실행(2026-11-21 마지막 고침): 지난번 기록(jun-program)이 없어 theme.js 가 표시를 못 붙였어도, build-info 로 송출임을 안 지금 몸통 표시를 붙인다
 //  — 상태를 받기 전 약 1초 "새 뼈대 + 예전 CSS"가 섞여 보이지 않게. theme.js 에 한 번 알린다(저장한 선택이 없으면 밝게). 저장은 예전처럼 studio-program.js 가 상태를 받은 뒤에.
 if(separate&&document.body.dataset.program!=='studio'){document.body.dataset.program='studio';window.dispatchEvent(new Event('jun-theme-refresh'));}
 if(separate){dock.dataset.program='studio';window.addEventListener('jun-dock-more',e=>{if(e.detail?.dock!==dock)return;arrangeStudioMore(e.detail);moreMenu=e.detail.menu;new MutationObserver(()=>schedule()).observe(moreMenu,{attributes:true,attributeFilter:['hidden']});});}
 // 송출 창 빨간 띠(liveAlerts, 2026-10-09)도 맨 위 줄로(첫 줄을 가로로 다 쓴다 — live-alerts.css). 시청 화면 칸은 그만큼 내려간다.
 // 먼치킨 이용권 띠(passBanner, 2026-11-23 — pass-ui.js mountStudioPass)도 맨 위 줄로(업데이트 띠와 같은 모양 — 둘 다 맨 위 한 줄씩, 업데이트 띠가 먼저).
 for(const part of [main.querySelector('header'),$('updateBanner'),$('liveAlerts'),document.querySelector('.command-bar'),$('passBanner')])if(part)top.append(part);
 // 맨 위 줄 얇게(2026-10-25 사용자 "상단 칸을 좀 줄이고 실제 방송 설정·채팅 크기를 키워줘"): 판 번호 줄은 이름에 마우스를 올리면 보인다(CSS 가 숨긴다)
 {const head=top.querySelector('header'),line=head?.querySelector('p');if(head&&line)head.title=line.textContent.trim();}
 const tools=node('div','dock-tools');
 // 2026-11-17 S2: 맨 위 줄의 채움(주) 단추는 "방송 시작" 하나뿐 — 봇 프로그램 열기·방송 관리 열기는 보통 단추(봇 프로그램 열기는 control-desk.js 가 ⋯ 메뉴로)
 if(botLink)botLink.openButton.className='secondary';
 const layoutButton=button('화면 구성',()=>openLayoutDialog());
 // 송출 화이트 갤러리: ⋯ 메뉴의 대리 항목(wg-studio-top.js)이 이 단추들을 찾는 표시
 if(separate){layoutButton.dataset.wgKey='layout';if(botLink)botLink.openButton.dataset.wgKey='botOpen';}
 tools.append(layoutButton,botLink?botLink.openButton:button('방송 관리 열기',()=>void Promise.resolve(window.studioWindow?.openManager?.('home')).catch(()=>{}),'secondary'));
 // 콘텐츠 quick switch: shown once the DJ has two or more contents in 방송 관리.
 const contentPick=node('select','dock-content-pick');contentPick.setAttribute('aria-label','지금 콘텐츠');contentPick.hidden=true;
 const loadContents=async()=>{try{const r=await fetch('/api/bot/contents');if(!r.ok)return;const d=await r.json();contentPick.hidden=d.profiles.length<2;contentPick.replaceChildren(...d.profiles.map(p=>{const o=node('option','',(p.active?'콘텐츠: ':'')+p.name);o.value=p.id;o.selected=p.active;return o;}));}catch{}};
 contentPick.onchange=async()=>{contentPick.disabled=true;try{const r=await fetch('/api/bot/contents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'switch',id:contentPick.value})});if(!r.ok){const d=await r.json().catch(()=>({}));if(!tellBotOffline({code:d.code,message:d.error}))alert(d.error||'콘텐츠를 바꾸지 못했어요.');}}catch{}contentPick.disabled=false;void loadContents();};
 void loadContents();setInterval(loadContents,15000);
 tools.prepend(contentPick);
 const themeButton=button('',()=>{try{localStorage.setItem('jun-theme',document.body.dataset.theme==='on'?'0':'1');}catch{}document.body.dataset.theme=document.body.dataset.theme==='on'?'off':'on';paintTheme();},'secondary dock-theme-toggle');
 function paintTheme(){const dark=document.body.dataset.theme==='on';themeButton.textContent=dark?'밝은 화면':'어두운 화면';themeButton.setAttribute('aria-label',themeButton.textContent+'으로 바꾸기');}
 paintTheme();new MutationObserver(paintTheme).observe(document.body,{attributes:true,attributeFilter:['data-theme']});tools.prepend(themeButton);
 // PC 모드(2026-11-21 PC 모드 10a, studio-mode.js — 예전 표준/가벼운 모드 두 칸): 단추 하나 "모드: {이름} ▾"는 오른쪽 묶음 맨 앞, 자동 박제가 꺼진 모드(가벼움·초경량) 표시는 소리 막대 칸 맨 아래(A5-4 — 아래 modeSlot),
 // PC 가 바쁠 때 노란 띠는 맨 위 줄 첫 줄. 시청 화면을 닫는 모드(초경량)면 시청 화면 칸을 비우고 그 자리를 다른 칸이 쓴다
 // (DJ가 정한 칸 배치·숨김은 고치지 않는다 — 다른 모드로 돌아오면 그대로).
 let modeOff=false,modeReady=false;
 // 초경량 후원 카드(2026-11-21 PC 모드 10b 고침): 초경량에서는 후원 알림이 DJ 채팅 칸 맨 위 카드로만 뜬다(시청 화면이 없다) → 그 모드 동안 DJ 채팅 칸은 늘 보인다.
 //  꺼 둔 채 초경량이 되면 켜서 보이고(DJ가 정한 숨김은 고치지 않는다 — 다른 모드로 돌아오면 그대로), 칸 ✕ · 화면 구성 스위치로 끄는 것은 막고 까닭을 알린다(copy.card.keepChat).
 let modeCard=false;
 const cardNow=()=>{try{return studioMode.effects()?.donationCard===true;}catch{return false;}};
 const keepChatText=()=>{try{return String(studioMode.copy()?.card?.keepChat||'');}catch{return '';}};
 // 가벼운 모드 표시 자리(2026-11-17 A5-4 고침 1): 한 곳에만 — 시청 화면 칸이 보이면 소리 막대 칸 맨 아래(세로 자리를 쓰지 않아 휴대폰 높이가 그대로),
 // 시청 화면 칸이 없으면(끔·'off' 모드) 예전처럼 맨 위 이름 옆(placeModeNote — apply 마다). 예전에는 이름 옆에만 있어 1366 에서 맨 위 줄이 두 줄이 됐다.
 const modeSlot=node('div','vm-mode');
 // 맨 위 줄 가운데 상태 표시창(LCD)은 모드 고르기보다 먼저 만든다 — 방송 지키기 칸(PC 가 꽉 찬 동안 "소리 먼저 지켜요", 2026-11-17 P2)을 모드 화면이 그 안에 칠한다(onProtect).
 const lcd=createLcd(document,{wg:separate});
 // 연결 신호등(2026-12-12 대격변 묶음 6 — studio-signal.js): 송출 프로그램만, 상태 표시창 끝 칸에 점 네 개(스푼·송출·인터넷·봇)
 // 설명 창이 열리면 시청 화면(본체가 얹는 화면 — 페이지 위에 그려진다)과 겹칠 때 내린다(⋯ 메뉴와 같은 길 — 아래 cover.menus)
 const signal=separate?mountSignal(lcd):null;
 if(signal)new MutationObserver(()=>schedule()).observe(signal.pop,{attributes:true,attributeFilter:['hidden']});
 // 등 옆 꼬리(송출 화이트 갤러리 — studio-lcd.js tailModel): 띠(live-alerts.js)가 알려 주는 같은 view + 방송 지키기. 꼬리가 붙으면 맨 위 줄에 has-tail(좁은 창에서 덜 급한 도구를 ⋯ 로).
 let tailView=window.junAlertView||null,tailProtect=null;
 const paintTailNow=()=>{const t=tailModel(tailView,tailProtect),row=t&&t.kind!=='protect'?tailView?.rows?.[0]:null;paintTail(lcd,t,t?.kind==='protect'?protectTitle(tailProtect?.percent):row?[row.title,row.body].filter(Boolean).join(' — '):'');top.classList.toggle('has-tail',Boolean(t));};
 let paintTabMarks=()=>{};
 if(separate){window.addEventListener('jun-alert-view',e=>{tailView=e.detail||null;paintTailNow();paintTabMarks();});paintTailNow();}
 const studioMode=setupStudioMode({tools,top,noteHost:modeSlot,toast:t=>showToast(t),onChange:s=>{const off=viewerOff(s),card=cardNow();if(off===modeOff&&card===modeCard)return;modeOff=off;modeCard=card;if(modeReady)apply();},onProtect:v=>{if(separate){tailProtect=v;paintTailNow();paintTabMarks();}else paintProtect(lcd,v);},onSkip:t=>showToast(t)});
 window.junStudioMode={set:m=>studioMode.set(m),state:()=>studioMode.state(),copy:()=>studioMode.copy(),effects:()=>studioMode.effects(),cpu:s=>{studioMode.cpu.update(s);studioMode.paint();}};
 if(botLink)botLink.openButton.before(botLink.chip);
 // 방송 도구(캐치마인드·박제)와 연결 단추(연결 복구·송출 계정 로그인)는 맨 위 줄에 둔다.
 // DJ 채팅 칸에 두면 그만큼 채팅이 보이는 자리가 줄어든다.
 const quick=node('div','dock-quick');quick.setAttribute('role','group');quick.setAttribute('aria-label','방송 도구');
 // 창이 좁으면 도구 묶음과 오른쪽 단추가 함께 둘째 줄로 내려간다.
 // 방송 시작·종료 자리(2026-11-17 UI 검토 S2): 맨 위 줄 오른쪽 끝(눈이 마지막에 머무는 자리). 방송 전 = 큰 "방송 시작"(40px 주 단추),
 // 방송 중 = 같은 자리에 "방송 중 · 00:12:34"(빨간 표, app.js paintLiveClock) + "방송 종료"(위험 단추 — 누르면 묻는 창은 그대로).
 // 단추는 옮기기만 한다(id·이벤트 그대로). 가벼운/표준 모드 고르기를 더한다면 이 자리 바로 앞(dock-tools 끝)에.
 const go=node('div','dock-go'),actions=top.querySelector('.command-actions');if(actions)go.append(actions);
 // 맨 위 줄(2026-11-17 A5-2): 왼쪽 이름 · 가운데 상태 표시창(LCD, studio-lcd.js) · 오른쪽 [모드: 이름 ▾] 캐치마인드·박제(quick) 나머지 단추(tools) 방송 시작·종료(go, 맨 끝).
 // 모드 단추는 setupStudioMode 가 tools 끝에 붙인 것을 오른쪽 묶음 맨 앞으로 옮긴다(같은 요소 — 이벤트·id 그대로). 방송 종료는 따로 떨어진 맨 오른쪽 끝에 둬 실수로 누르기 어렵다.
 top.append(lcd);
 const right=node('div','dock-right');
 // 송출 전용 아래 줄은 도구와 시작·종료 단추가 같은 격자에서 자리를 나눠 쓴다.
 if(separate){
  right.append(tools);
  const bottom=node('div','dock-bottom');bottom.append(quick,go);top.append(bottom);
 }else right.append(quick,tools,go);
 const modeBox=tools.querySelector('.mode-switch');if(modeBox)right.prepend(modeBox);top.append(right);if($('versionWarning'))top.append($('versionWarning'));

 const body=node('div','dock-body');
 // 숨긴 칸·따로 띄운 칸을 두는 숨은 보관 칸(문서 안에 남겨 app.js 가 id 로 찾을 수 있게)
 const stash=node('div','dock-stash');stash.hidden=true;
 const settings=panel('settings','방송 설정'),events=panel('events','봇'),viewer=panel('viewer','시청 화면'),chatBox=panel('chat','DJ 채팅');
 const panels={settings,events,viewer,chat:chatBox};

 // 방송 설정: existing sections grouped into tabs.
 // A div, not <nav>: older page styles restyle every nav button.
 let lcTabs=NO_TABS; // 라콜 모드에서 감춘 탭(없으면 빈 목록 — 맨 아래 window.junStudioLayout.mode 가 바꾼다)
 const tabBar=node('div','dock-tabs');tabBar.setAttribute('role','group');tabBar.setAttribute('aria-label','방송 설정 메뉴');
 const pages=new Map();
 // 탭 단추(2026-11-17 A5-3): 1.5px 선 아이콘 + 아이콘 아래 짧은 이름(12px) + 숫자 배지. 전체 이름은 aria-label·툴팁(TABS 의 이름 그대로).
 // 송출 화이트 갤러리(rail — 송출 프로그램만): 탭 줄이 세로로 선다(CSS .wg-rail) · 탭마다 딱지 자리(.wg-tab-mark — 소리 "!" · 봇 점). 좁은 창에서 접혔으면(folded) 탭을 누를 때 [크게 보기] 창을 연다(pressTab).
 const rail=separate;let folded=false,foldKind='';
 if(rail)tabBar.classList.add('wg-rail');
 const tabButton=(tabKey,full)=>{const b=node('button','dock-tab');b.type='button';b.dataset.tab=tabKey;b.innerHTML=TAB_ICONS[tabKey]+'<span class="dock-tab-label">'+TAB_SHORT[tabKey]+'</span><span class="dock-tab-badge" aria-hidden="true" hidden></span>'+(rail?'<span class="wg-tab-mark" aria-hidden="true" hidden></span>':'');b.setAttribute('aria-label',full);b.title=full;b.onclick=()=>pressTab(tabKey);tabBar.append(b);return b;};
 for(const [key,label,ids] of TABS){
  const b=tabButton(key,label);
  const page=node('div','dock-page');page.dataset.page=key;for(const id of ids){const s=$(id);if(s)page.append(s);}pages.set(key,{button:b,page});settings.content.append(page);
 }
 // 시안6(2026-12-11 — 송출 화이트 갤러리만): 윗줄의 [배경]·[방제]를 한 탭 [꾸미기]로 묶는다. 두 화면은 그대로 — 꾸미기 안 맨 위 알약 [배경]·[방제]로 오간다.
 //  방제 탭 단추는 숨기기만(CSS — 같은 단추·같은 pressTab · 고른 표시도 그대로) · 꾸미기 탭은 둘 중 하나가 골라져 있으면 골라진 모양(CSS :has).
 if(rail&&pages.has('bg')&&pages.has('notice')){
  const bgB=pages.get('bg').button;bgB.querySelector('.dock-tab-label').textContent=GROUP_TAB.label;bgB.setAttribute('aria-label',GROUP_TAB.full);bgB.title=GROUP_TAB.full;
  pages.get('notice').button.classList.add('dock-tab-grouped');
  for(const key of ['bg','notice']){
   const row=node('div','dock-subtabs');row.setAttribute('role','group');row.setAttribute('aria-label',GROUP_TAB.full);
   for(const [k,label] of GROUP_TAB.items){const s=node('button','dock-subtab',label);s.type='button';s.dataset.subtab=k;s.setAttribute('aria-pressed',String(k===key));s.onclick=()=>{if(k!==key)pressTab(k);};row.append(s);}
   pages.get(key).page.prepend(row);
  }
 }
 // 설정 입구 정리(2026-12-12 UIUX 고침 3): 송출 윗줄 탭 [미리설정]은 무엇의 설정인지 보이게 전체 이름 "콘텐츠 미리설정"(위 ⋯ 의 설정과 헷갈리지 않게 — 하는 일은 그대로)
 if(rail&&pages.has('cue'))pages.get('cue').button.querySelector('.dock-tab-label').textContent=CUE_TAB_LABEL;
 // 탭으로 겹친 열(A5 왼쪽 열)에서 방송 설정 말고 다른 칸을 고르는 탭 — 그 칸이 같은 열에 있을 때만 보인다(봇 칸을 끌어내거나 끄면 봇 탭은 사라진다)
 const stackButtons=new Map(Object.entries(STACK_TABS).map(([panelKey,tabKey])=>{const b=tabButton(tabKey,STACK_TAB_NAMES[tabKey]);b.dataset.stackPanel=panelKey;b.hidden=true;return[panelKey,b];}));
 // 탭으로 겹친 열: 그 열에 보이는 칸(없으면 null)과 열 요소 · 숫자 배지 상태(새 편지 번호·본 편지·봇 알림 수)
 let stackShown=null,stackCol=null,letters={liveId:null,ids:[]},seenLetters=new Set(),botCount=0,botState='checking',tabPeek=null;
 const tabHints={prep:'계정을 연결한 뒤 제목·공개 범위·토픽을 확인해요.',notice:'방송 중에도 제목과 공지를 바꿀 수 있어요.',play:'청취자와 투표를 하고 편지를 주고받아요.',audio:'마이크와 PC 소리를 확인한 뒤 입력 설정을 적용해요.',bg:'사진을 등록하고 방송에 쓸 배경을 골라요.',mgr:'방송을 함께 관리할 사람을 정해요.',cue:'방송 순서를 만들어 배경·채팅·녹음을 한 번에 바꿔요.'};
 const tabHint=node('p','dock-tab-help');settings.content.prepend(tabHint);
 settings.content.prepend(tabBar);settings.content.classList.add('studio-settings-content');
 // 좁은 칸에서는 탭 여러 줄 대신 같은 화면을 고르는 목록으로 공간을 확보한다.
 const tabPicker=node('label','dock-tab-picker'),tabSelect=node('select');
 tabPicker.append(node('span','','설정 메뉴'),tabSelect);tabSelect.setAttribute('aria-label','방송 설정 메뉴');
 for(const [key,label] of TABS){const option=node('option','',label);option.value=key;tabSelect.append(option);}
 tabSelect.onchange=()=>selectTab(tabSelect.value,true);settings.content.prepend(tabPicker);
 // 같은 입력 요소를 옮겨 넓게 편집한다. 닫아도 입력값과 기존 이벤트는 유지된다.
 const settingsDialog=node('dialog','dock-settings-dialog');settingsDialog.setAttribute('aria-labelledby','dock-settings-title');
 const expandedHead=node('div','dock-head'),expandedTitle=node('h2','','방송 설정');expandedTitle.id='dock-settings-title';
 expandedHead.append(expandedTitle,button('원래 화면으로',()=>settingsDialog.close()));settingsDialog.append(expandedHead);document.body.append(settingsDialog);
 const openSettings=()=>{if(settingsDialog.open)return;if(tabBar.parentElement!==settings.content)tabPicker.after(tabBar);settingsDialog.append(settings.content);settingsDialog.showModal();paintStack();};
 const expandSettings=button('크게 보기',openSettings,'secondary dock-expand-settings');
 expandSettings.title='입력 중인 내용을 그대로 두고 방송 설정을 넓게 봐요';settings.tools.append(expandSettings);
 // 닫으면 초점은 [크게 보기]로 — 좁은 창에서 판이 접혀 있으면(그 단추가 안 보인다) 고른 탭으로
 settingsDialog.addEventListener('close',()=>{settings.box.append(settings.content);apply();if(folded)(tabBar.querySelector('.dock-tab[aria-pressed="true"]')||tabBar.firstElementChild)?.focus?.();else expandSettings.focus();});
 // 필수 설정 안내가 가리키는 칸은 숨겨진 탭에서도 먼저 펼친다.
 window.addEventListener('jun-studio-reveal',event=>{
  const tab=TABS.find(([, ,ids])=>ids.includes(event.detail?.section));if(!tab)return;
  if(state.hidden.includes('settings')){state.hidden=state.hidden.filter(k=>k!=='settings');save(state);apply();}
  selectTab(tab[0],true);
  // 송출: 확인 목록이 방송 정보 칸을 가리키면 "더 정하기"(목표를 쓰는 중일 때)를 펼치고, 좁은 창에서 판이 접혀 있으면 크게 보기 창으로 보인다
  if(event.detail.section==='broadcastSetupSection')prepWg?.reveal();
  if(folded)openSettings();
 });
 // 송출 준비 판(화이트 갤러리): 프리셋 → 라이브 토픽 → 방송 제목 → 누가 들을 수 있나요 → "더 정하기"(접힘 · 지금 값 한 줄) → 송출 계정 연결. 요소는 옮기기만(wg-studio-left.js)
 //  (칸들이 문서에 붙은 뒤에 차린다 — 맨 아래 defaultTab 앞)
 let prepWg=null;

 // DJ 채팅 칸 [봇] 탭(2026-12-12 UIUX 고침 1 — botRightView): 탭 줄 [채팅 기록 · 지정 채팅 · 청취자 · 봇 · 순위 · 보관함]. 누르면 봇 칸 판(진행 · 방송판 · 신청곡 · 알림 — studio-bot-panel.js)이
 //  채팅 자리에 보인다(요소는 옮기기만 — 크게 보기 창이 방송 설정 판을 옮기는 것과 같다). 머리 한 줄 = [먼치킨 창에서 전체 열기 ↗](예전 끼운 먼치킨 화면 입구 대신) · [따로 띄우기].
 //  F1~F8 빠른 단추 띠는 채팅 칸 아래 그대로(탭과 상관없이 늘 보인다). 다른 탭을 누르면 그 탭이 보이고 봇 판은 내린다.
 let botRight=false;  // 봇 칸을 DJ 채팅 칸 [봇] 탭에 보이는 중인가(botRightView — 그릴 때마다 다시 정한다)
 const chatNav=chat.querySelector('.studio-tabs'),chatTabEl=$('chatTab'),liveDataEl=$('liveDataTab');
 const botTabBtn=node('button','chat-bot-tab-btn');botTabBtn.type='button';botTabBtn.dataset.chatBot='1';botTabBtn.setAttribute('aria-pressed','false');botTabBtn.hidden=true;
 botTabBtn.innerHTML=(rail?'<span class="wg-tab-mark" aria-hidden="true" hidden></span>':'')+'<span class="dock-tab-label">'+CHAT_BOT_TEXT.tab+'</span><span class="dock-tab-badge" aria-hidden="true" hidden></span>';botTabBtn.title=CHAT_BOT_TEXT.tab;
 const botHost=node('div','chat-bot-tab');botHost.id='chatBotTab';botHost.hidden=true;botHost.setAttribute('role','region');botHost.setAttribute('aria-label','봇');
 const botHead=node('div','cbt-head'),botBody=node('div','cbt-body');
 const fullOpen=button(CHAT_BOT_TEXT.open,()=>void Promise.resolve(openBotFromUi('home')).catch(()=>{}),'secondary small cbt-open');fullOpen.title=CHAT_BOT_TEXT.openTitle;
 botHead.append(fullOpen);botHost.append(botHead,botBody);
 function chatBotShown(){return botRight&&!botHost.hidden&&!chatBox.box.hidden;}
 // on = 봇 판을 보인다 · 끄면(봇 칸이 다른 자리로 갔을 때) 채팅 기록으로 돌아간다
 function showChatBot(on){
  // 보이기 전에 [채팅 기록]을 한 번 눌러 다른 탭(지정 채팅 · 청취자 목록 조회 등)을 제 길로 닫게 한다(그 파일들은 data-panel 단추 누름만 듣는다)
  if(on&&botHost.hidden)chatNav?.querySelector('button[data-panel="chat"]')?.click();
  putHidden(botHost,!on);putAttr(botTabBtn,'aria-pressed',String(on));placeStrip();
  if(on){for(const b of chatNav?.querySelectorAll('button')||[])if(b!==botTabBtn&&b.getAttribute('aria-pressed')!=='false')b.setAttribute('aria-pressed','false');putHidden(chatTabEl,true);putHidden(liveDataEl,true);}
  else if(chatTabEl?.hidden&&liveDataEl?.hidden!==false&&![...chat.querySelectorAll(':scope>.focus-tab')].some(f=>!f.hidden))chatNav?.querySelector('button[data-panel="chat"]')?.click();
 }
 botTabBtn.addEventListener('click',()=>showChatBot(true));
 chatNav?.addEventListener('click',e=>{const b=e.target.closest?.('button');if(b&&b!==botTabBtn&&!botHost.hidden){putHidden(botHost,true);putAttr(botTabBtn,'aria-pressed','false');placeStrip();}});
 // F1~F8 빠른 단추 띠는 하나(2026-12-12 — 둘로 보이지 않게): [봇] 탭이 보이는 동안은 그 안 "F키 단추" 자리(시안 A), 채팅 · 청취자 등을 볼 때는 채팅 칸 아래(채팅하며 바로 누르게)
 function placeStrip(){const el=quickStrip?.el;if(!el)return;const home=botRight&&!botHost.hidden&&botPanel.fSlot?botPanel.fSlot:$('quickStripHost');if(home&&el.parentElement!==home)home.append(el);}
 // 봇 판이 있을 곳: DJ 채팅 칸 [봇] 탭(botRight) 또는 봇 칸(예전 자리)
 function placeChatBot(){
  const home=botRight?botBody:events.box;if(events.content.parentElement!==home)home.append(events.content);
  // [봇] 탭 안은 한 화면 모양(시안 A — 후원 감사 · 바로 시작 · 지금 하는 것 · F키 · 봇 상태 · 접기 "자세히"), 봇 칸 자리는 예전 탭 모양
  botPanel.setLayout?.(botRight?'summary':'tabs');
  putHidden(botTabBtn,!botRight);if(!botRight&&!botHost.hidden)showChatBot(false);placeStrip();
 }
 // 봇 칸(2026-10-10 "한 창으로", 예전 "방송 이벤트" 칸): TTS·효과음 정지는 칸 제목 줄에. 칸 안은 봇 소리 안내 → 진행·신청곡·알림 탭(studio-bot-panel.js)
 // → 스푼 퀴즈·럭키박스(.game-tray, 송출이 스스로 받는 것 — 봇이 꺼져 있어도 보인다). 봇 준비 상태(.bot-preflight)는 늦게 생겨도 이 칸으로 옮긴다.
 // 결과는 안내 띠로 알린다. 송출 프로그램: 봇 프로그램이 꺼져 있으면(BOT_OFFLINE)·연결을 받지 않는 예전 먼치킨이면·봇이 이유를 알려 주면 그 글.
 const stopButton=button('TTS·효과음 정지',async()=>{window.dispatchEvent(new CustomEvent('jun-stop-sounds'));/* 콘텐츠 미리설정의 녹음도 멈춘다 */try{const r=await fetch('/api/bot/sounds/stop',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});const d=r.ok?null:await r.json().catch(()=>({}));if(r.ok)showToast('TTS와 효과음을 멈췄어요.');else if(!tellBotOffline({code:d.code,message:d.error}))showToast(typeof d.error==='string'&&d.error?d.error:'멈추지 못했어요. 다시 눌러 주세요.');}catch{showToast('멈추지 못했어요. 다시 눌러 주세요.');}},'secondary small dock-stop');
 stopButton.title='지금 나오는 TTS·효과음을 모두 멈춰요';
 // 송출 화이트 갤러리: 맨 위 줄 도구 묶음 맨 앞(같은 요소 · 같은 처리기 — 방송 종료와 떨어진 자리). 통합판은 봇 칸 제목 줄 그대로. 따로 띄운 봇 창(bot-window.html)은 그 창의 단추를 쓴다.
 if(separate)arrangeTools(quick,null,stopButton);else events.tools.append(stopButton);
 // 따로 띄우기(2026-10-25 사용자 "봇칸 창도 따로 분리할 수 있게"): 봇 칸만 작은 창으로(bot-window.html). 그 창을 닫으면 제자리로 돌아온다.
 //  (송출 좁은 창: 판이 접혀 있으면 봇 탭이 이 길을 쓴다 — pressTab)
 let popBot=null;
 if(window.studioWindow?.botWindow){
  popBot=async()=>{try{const r=await window.studioWindow.botWindow('open');if(r?.open===false)return;state.detached=[...new Set([...state.detached,'events'])];save(state);apply();}catch{showToast('봇 칸을 따로 띄우지 못했어요.');}};
  const pop=button('따로 띄우기',popBot,'secondary small dock-pop');
  pop.title='봇 칸을 작은 창으로 따로 띄워요. 그 창을 닫으면 여기로 돌아와요.';events.tools.prepend(pop);
  if(rail){const pop2=button(CHAT_BOT_TEXT.pop,popBot,'secondary small cbt-pop');pop2.title=pop.title;botHead.prepend(pop2);}
  window.studioWindow.onBotWindow?.(s=>{if(s?.open===false&&state.detached.includes('events')){state.detached=state.detached.filter(k=>k!=='events');save(state);apply();}});
 }
 const hint=node('p','hint dock-empty','퀴즈·럭키박스가 오면 여기에 표시돼요.');
 // 미니게임 단추(2026-10-09, studio-games.js): 봇 칸이 한 번에 받아 온 상태를 넣는다(스스로 묻지 않는다 — 예전 먼치킨이면 칸이 다시 스스로 묻게 한다).
 const games=setupStudioGames({poll:false});
 // 봇 창 열기: 송출 프로그램은 봇 프로그램(꺼져 있으면 켠다), 통합판은 방송 관리 창
 // 'card:<칸>'(2026-10-25 칸 따로 띄우기): 송출 프로그램은 먼치킨에 부탁하고(openBotFromUi), 통합판은 이 프로그램이 칸 창을 연다
 const openBotPage=page=>separate?openBotFromUi(page):String(page).startsWith('card:')?Promise.resolve(window.studioWindow?.openCard?.(String(page).slice(5))).then(()=>true,()=>false):Promise.resolve(window.studioWindow?.openManager?.(page)).then(()=>true,()=>false);
 const botAlert=setupBotAlert({onFix:kind=>botPanel.fix(kind),onWindow:()=>openBotPage('home')});
 const stripWatched=()=>(modeCard||!state.hidden.includes('chat'))&&(!chatBox.box.hidden||Boolean(stackShown?.includes('chat')));
 const botPanel=setupBotPanel({games,alert:botAlert,openBot:openBotPage,visible:()=>!state.hidden.includes('events')&&!state.detached.includes('events')&&(!events.box.hidden||Boolean(stackShown?.includes('events')))||chatBotShown()||stripWatched(),
  onView:v=>{const n=v.state==='linked'?v.counts.notices:0;if(n!==botCount){botCount=n;paintBadges();}if(v.state!==botState){botState=v.state;paintMarks();}}});
 events.content.append(botPanel.el);botPanel.pages.get('run').append(hint);
 // 오른쪽 열 빠른 단추 띠(A5-5): 같은 8칸을 늘 보이게. 띠가 보이는 동안은 봇 칸이 안 보여도 상태를 묻는다(stripWatched).
 // [단추 바꾸기](2026-11-17 최종 검토): 봇 칸을 잠깐 앞에 보이되 기억한 왼쪽 탭은 바꾸지 않는다(selectTab 두 번째 값 false). 봇 칸을 따로 띄웠으면 그 창을 앞으로,
 //  봇 칸을 껐으면 고르는 칸이 보이지 않으니 안내만(false = 이 화면의 고르는 칸을 열지 않는다).
 let quickStrip=null;
 {const host=$('quickStripHost');if(host)quickStrip=setupQuickStrip({panel:botPanel,host,onEdit:()=>{if(folded&&popBot&&!state.hidden.includes('events')&&!state.detached.includes('events')){void popBot();showToast(QUICK_EDIT_TEXT.detached);return false;}if(state.detached.includes('events')){void Promise.resolve(window.studioWindow?.botWindow?.('open')).catch(()=>{});showToast(QUICK_EDIT_TEXT.detached);return false;}if(state.hidden.includes('events')){showToast(QUICK_EDIT_TEXT.off);return false;}if(botRight){showChatBot(true);return true;}selectTab('bot',false);return true;}});}
 // 봇 소리(TTS·효과음)는 PC 소리를 함께 받을 때만 방송에 나간다 — 꺼져 있으면 칸 맨 위에서 알려 준다.
 if(botLink)botPanel.el.prepend(botLink.hint);
 const tray=document.querySelector('.game-tray');if(tray)events.content.append(tray);
 // 봇 알림 띠는 맨 위 줄(송출 창 빨간 띠 바로 아래, 첫 줄을 가로로 다 쓴다)
 // (맨 위 줄은 아직 문서에 붙기 전이라 id 로 찾지 않고 그 줄 안에서 찾는다)
 {const live=top.querySelector('#liveAlerts');if(live)live.after(botAlert.el);else top.prepend(botAlert.el);}
 // Parts other scripts add (bot readiness, 방송 도구) may arrive later; keep them in their place.
 const adopt=()=>{
  const box=document.querySelector('.bot-preflight');if(box&&box.parentElement!==events.content)events.content.append(box);
  const toolsTray=document.querySelector('.tools-tray');if(toolsTray&&toolsTray.parentElement!==quick)quick.prepend(toolsTray);
  // 송출 화이트 갤러리 차례: [TTS·효과음 정지] [박제] [자동 박제] [캐치마인드]
  if(separate)arrangeTools(quick,toolsTray&&toolsTray.parentElement===quick?toolsTray:null,stopButton);
  // DJ 채팅 칸(빈 화면 글 · 입력 칸 위 한 줄 — 늦게 붙는 "채팅 얼리기"도 여기서 잡는다. 이미 차렸으면 아무것도 하지 않는다)
  if(separate)arrangeChat(document);
  // 다 차렸으면(송출 — 도구 묶음 셋 · 채팅 줄 대리 단추) 문서 전체 지켜보기를 그만둔다(2026-11-21 마지막 고침 — 큰 방에서 채팅 줄마다 위 함수들이 돌던 것).
  //  그 뒤에는 도구 묶음 칸(맨 위 줄)만 좁게 본다 — 단추 차례가 바뀌면 다시 맞춘다. 통합판은 예전 그대로(문서 전체).
  if(separate&&whole&&toolsReady(toolsTray&&toolsTray.parentElement===quick?toolsTray:null)&&chatReady(document)){whole.disconnect();whole=null;new MutationObserver(adopt).observe(quick,{childList:true,subtree:true});}
 };
 let whole=new MutationObserver(adopt);whole.observe(document.body,{childList:true,subtree:true});adopt();

 // 시청 화면: a phone-shaped slot the desktop app fills with the listener account's Spoon page.
 // data-viewer-box: 본체가 시청 화면(WebContentsView)을 얹는 자리 = report() 가 보내는 rect 와 같은 칸(Task A6 이 이 자리 위에 알림을 얹는다)
 const stage=node('div','viewer-stage'),slot=node('div','viewer-slot'),screen=node('div','viewer-screen');screen.id='viewerSlot';screen.setAttribute('data-viewer-box','');slot.append(screen);
 const LOADING=window.studioWindow?.layoutSlots?'시청용 계정 화면을 불러오는 중…':'시청 화면은 먼치킨 프로그램에서 보여요.';
 const placeholder=node('p','',LOADING);screen.append(placeholder);
 // 송출 화이트 갤러리: 방송 전에는 그 자리에 먼치킨 + "아직 방송 전이에요"(진짜 시청 화면이 뜨기 전 · 없는 화면에만 보인다 — 본체가 얹는 화면 위에는 아무것도 겹치지 않는다)
 const pre=separate&&window.studioWindow?.layoutSlots?arrangePre(screen,placeholder):null;
 const paintPre=()=>pre?.paint({live:document.body.dataset.studioView==='live',detached});
 // 시청 화면 상태(따로 띄움·채팅 숨김·소리·채팅 글자)를 단추 글자에 맞춘다. 화면을 옆으로 밀어 바꾼 것도 곧 반영된다.
 let detached=false;paintPre();
 // 2초마다 오는 상태: 바뀐 글자·속성만 쓴다(2026-10-11 — 예전에는 늘 다시 써서 시청 화면 칸 아래 변화를 보는 관찰자가 자리 재기·본체 알림까지 했다).
 const setText=(el,v)=>{if(el.textContent!==v)el.textContent=v;},setAttr=(el,k,v)=>{if(el.getAttribute(k)!==v)el.setAttribute(k,v);};
 const paintViewer=s=>{
  if(!s)return;
  if(s.account&&typeof s.account==='object')paintAccount(s.account);
  // 켜고 끄는 단추 셋은 모두 "이름 + 지금 상태"(소리 꺼짐 · 채팅 보임 · 채팅 글자 보통). 처음과 다르게 바꿨으면 눌린 모양(aria-pressed)
  if(typeof s.muted==='boolean'){setText(soundNow,s.muted?'꺼짐':'켜짐');setAttr(soundButton,'aria-pressed',String(!s.muted));}
  if(typeof s.clean==='boolean'){setText(cleanNow,s.clean?'숨김':'보임');setAttr(cleanButton,'aria-pressed',String(s.clean));}
  if(typeof s.chatSize==='string'){const label=CHAT_SIZE_LABELS[s.chatSize]||CHAT_SIZE_LABELS.normal;setText(chatSizeNow,label);setAttr(chatSizeButton,'aria-label','채팅 글자 '+label);setAttr(chatSizeButton,'aria-pressed',String(s.chatSize!=='normal'));}
  // 따로 띄운 동안에는 좁은 칸에서도 "붙이기" 글을 보인다(data-detached — CSS)
  if(typeof s.pinned==='boolean'){setText(pinNow,s.pinned?'켜짐':'꺼짐');setAttr(pinButton,'aria-pressed',String(s.pinned));}
  if(typeof s.detached==='boolean'&&pinButton.hidden!==!s.detached)pinButton.hidden=!s.detached;
  if(typeof s.detached==='boolean'){detached=s.detached;setText(popLabel,detached?'붙이기':'따로 띄우기');setAttr(popButton,'data-detached',String(detached));setText(placeholder,detached?'시청 화면을 따로 띄웠어요. "붙이기"를 누르면 여기로 돌아와요.':LOADING);if(detached){if(screen.classList.contains('frozen'))screen.classList.remove('frozen');if(screen.style.backgroundImage)screen.style.backgroundImage='';}paintPre();}
 };
 // 안 되면(시청 화면이 아직 없음·주소를 못 엶) 그 까닭을 알림으로(2026-11-06 — 예전에는 눌러도 아무 일도 없는 것처럼 보였다)
 const act=action=>async()=>{try{const result=await window.studioWindow?.viewerAction?.(action);const refused=viewerRefusedText(result);if(refused)showToast(refused);paintViewer(result);if(action==='detach')schedule();}catch(error){showToast(viewerErrorText(error));}};
 // 시청 화면 아래 도구 줄(2026-11-17 A5-4, 시안 a5.html): 예전 휴대폰 왼쪽 세로 줄(viewer-rail)의 단추를 모두 이 한 줄로 옮겼다 — 같은 단추·같은 처리기(act)·data-hide.
 //  켜고 끄기는 "이름 + 지금 상태"(소리 꺼짐 · 채팅 보임 · 채팅 글자 보통 — 2026-11-17 UI 검토 S7: 상태와 할 일이 섞여 매번 다르게 읽어야 했다).
 //  줄: [끌기 손잡이 "시청 화면"] 보기(내 방송·새로고침) | 켜고 끄기(소리·채팅·채팅 글자) | 창(따로 띄우기) | 계정(시청 계정 이름 · 시청 계정 로그아웃) … 맨 끝 따로 칸 끄기(위험 모양).
 //  단추는 32px(자주 누르는 칸) · 1.5px 선 아이콘 + 짧은 이름 · 전체 이름은 title·aria-label. 칸이 좁으면 CSS 가 보이는 이름을 줄인다(읽는 이름은 그대로).
 const tool=(iconKey,label,run,title,cls='')=>{const b=button('',run,'secondary small viewer-tool'+cls),l=node('span','vt-label',label);b.innerHTML=VIEWER_ICONS[iconKey];b.append(l);b.title=title;return[b,l];};
 // name 이 [앞, 이름]이면 앞 낱말은 좁은 칸에서 숨긴다("채팅 글자" → "글자" — 읽는 이름은 aria-label 그대로)
 const toggle=(iconKey,name,now,run,title,cls='')=>{const b=button('',run,'secondary small viewer-tool viewer-toggle'+cls),v=node('b','vt-now',now),n=node('span','vt-name');if(Array.isArray(name))n.append(node('span','vt-pre',name[0]),name[1]);else n.textContent=name;b.innerHTML=VIEWER_ICONS[iconKey];b.append(n,' ',v);b.setAttribute('aria-pressed','false');b.title=title;return[b,v];};
 const [homeButton]=tool('home','내 방송',act('home'),'시청 화면을 내 방송 화면으로 돌려요.');
 const [reloadButton]=tool('reload','새로고침',act('reload'),'시청 화면을 새로 불러와요.');
 const [soundButton,soundNow]=toggle('sound','소리','꺼짐',act('sound'),'시청 화면 소리(이 PC 에서만 들려요). 방송 소리가 겹치지 않게 처음엔 꺼져 있어요. 누르면 켜고 꺼요.');
 const [cleanButton,cleanNow]=toggle('chat','채팅','보임',act('clean'),'시청 화면의 채팅을 숨기거나 보여요. 숨기면 배경 사진과 후원 이펙트만 보여요. 시청 화면을 오른쪽으로 밀어도 숨겨지고, 왼쪽으로 밀면 다시 보여요.');
 // 채팅 글자(2026-10-10): 누를 때마다 보통 → 크게 → 아주 크게. 이 PC 의 시청 화면에만 보이고, 박제는 늘 채팅 없이 찍어 그대로예요.
 const [chatSizeButton,chatSizeNow]=toggle('size',['채팅 ','글자'],CHAT_SIZE_LABELS.normal,act('chat-size'),'누를 때마다 시청 화면의 채팅 글자가 보통 → 크게 → 아주 크게로 바뀌어요. 박제에는 영향이 없어요.',' viewer-chat-size');
 chatSizeButton.setAttribute('aria-label','채팅 글자 '+CHAT_SIZE_LABELS.normal);
 const [popButton,popLabel]=tool('pop','따로 띄우기',act('detach'),'청취자 눈 미리보기 — 시청 화면을 작은 창으로 따로 띄워요(Ctrl+Shift+V). 다른 창 위에 떠서 게임·다른 일을 하면서 청취자 화면을 볼 수 있어요. 크기는 자유롭게, 비율은 휴대폰 화면으로 고정돼요. 같은 자리의 "붙이기"로 되돌려요.');
 // 청취자 눈 미리보기(2026-12-12 대격변 묶음 6): 따로 띄운 동안만 [항상 위 켜짐/꺼짐] — 처음엔 켜짐(작은 창이 다른 창 위에)
 const [pinButton,pinNow]=toggle('pop','항상 위','켜짐',act('pin'),'따로 띄운 시청 화면을 다른 창 위에 둘지 정해요. 누르면 켜고 꺼요.',' viewer-pin');pinButton.hidden=true;pinButton.setAttribute('aria-pressed','true');
 // 계정 → "로그아웃"(2026-11-06): 누르면 시청용 계정 로그아웃을 묻는다(다른 시청용 계정으로 바꿀 때). 예전 이름 "계정"은 무엇을 하는지 알 수 없었다.
 const logoutButton=button('',act('logout'),'secondary small viewer-tool viewer-logout');logoutButton.innerHTML=VIEWER_ICONS.logout;logoutButton.append(node('span','vt-name','시청 계정'),' ',node('b','vt-now','로그아웃'));logoutButton.setAttribute('aria-label','시청 계정 로그아웃');
 logoutButton.title='시청 화면의 계정에서 로그아웃해요(다른 계정으로 바꿀 때). 누르면 먼저 물어봐요. 송출 계정은 그대로예요.';
 // 시청 계정 칸(2026-12-12 A안): 로그아웃 바로 앞 · "시청 계정 이름"(좁은 칸에서는 "시청 계정"을 빼고 — 접기는 wg-studio-mid.js · CSS 몫). 글은 본체 상태로 칠한다(paintAccount)
 const loginNote=node('p','viewer-login-note viewer-acct'),acctText=node('span','wg-vt-note-text'),acctPre=node('span','wg-vt-note-pre',''),acctName=node('b','va-name','시청 계정');
 acctText.append(acctPre,acctName);loginNote.append(acctText);loginNote.title=VIEWER_ACCT_TITLE;loginNote.setAttribute('aria-label','시청 계정');
 // 휴대폰 아래 띠(로그인 전 안내 · 같은 계정 경고 — 그 밖에는 숨김). 같은 계정이면 [로그아웃](도구 줄 로그아웃과 같은 처리기)
 const acctStrip=node('div','viewer-acct-strip'),acctIcon=node('span','vas-icon'),acctWords=node('p','vas-text'),acctHead=node('b','vas-head'),acctBody=node('span','vas-body'),acctOut=button('로그아웃',act('logout'),'secondary small vas-out');
 acctStrip.hidden=true;acctStrip.setAttribute('role','status');acctIcon.setAttribute('aria-hidden','true');acctWords.append(acctHead,acctBody);acctStrip.append(acctIcon,acctWords,acctOut);acctOut.title='시청 화면의 계정에서 로그아웃해요. 누르면 먼저 물어봐요. 송출 계정은 그대로예요.';
 let acctKey='';
 const paintAccount=a=>{
  const v=viewerAccountView(a),key=JSON.stringify(v);if(key===acctKey)return;acctKey=key;
  setText(acctPre,v.pre);setText(acctName,v.name);setAttr(loginNote,'aria-label',(v.pre+v.name).trim());
  if(v.tone)loginNote.dataset.tone=v.tone;else delete loginNote.dataset.tone;
  const was=acctStrip.hidden;acctStrip.hidden=!v.strip;acctStrip.dataset.kind=v.strip||'';
  if(v.strip){acctIcon.innerHTML=VIEWER_ICONS[v.strip==='same'?'warn':'info'];setText(acctHead,v.strip==='same'?VIEWER_SAME_HEAD:VIEWER_LOGIN_HEAD);setText(acctBody,v.strip==='same'?VIEWER_SAME_BODY:VIEWER_LOGIN_BODY);acctOut.hidden=v.strip!=='same';}
  // 띠가 생기거나 사라지면 휴대폰 칸 높이가 바뀐다 → 시청 화면 자리를 다시 잰다
  if(was!==acctStrip.hidden)schedule();
 };
 // 칸 끄기는 다른 칸의 ✕ 와 같은 길(data-hide — 끄면 알림의 "되돌리기"). 위험한 단추라 줄 맨 끝에 떨어뜨려 둔다.
 const [viewerClose]=tool('close','칸 끄기',null,'시청 화면 칸을 꺼요. 맨 위 ⋯ 메뉴의 "화면 구성"에서 다시 켤 수 있어요.',' viewer-bar-close');viewerClose.dataset.hide='viewer';viewerClose.setAttribute('aria-label','시청 화면 칸 끄기');
 const group=(label,...items)=>{const g=node('div','viewer-bar-group');g.setAttribute('role','group');g.setAttribute('aria-label',label);g.append(...items);return g;};
 // 줄 맨 앞 "시청 화면" 글자가 이 칸의 끌기 손잡이다(다른 칸은 제목 줄 — 시청 화면 칸은 제목 줄을 숨겨 휴대폰을 크게 둔다)
 const barGrip=node('b','viewer-bar-title dock-grip');barGrip.append(node('span','vt-label','시청 화면'));barGrip.title='끌어서 다른 자리로 옮겨요';
 const bar=node('div','viewer-bar');bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','시청 화면 도구');
 bar.append(barGrip,group('보기',homeButton,reloadButton),group('켜고 끄기',soundButton,cleanButton,chatSizeButton),group('창',popButton,pinButton),group('계정',loginNote,logoutButton),viewerClose);
 // 송출 화이트 갤러리(wg-studio-mid.js): 같은 단추를 시안 차례로 옮기고 "소리" → "미리듣기", 작은 창용 [보기 ▾](대리 항목). 메뉴가 열리고 닫히면 자리를 다시 잰다(시청 화면과 겹치면 잠깐 내린다 — report)
 const vbar=separate?arrangeViewerBar({bar,grip:barGrip,home:homeButton,reload:reloadButton,pop:popButton,sound:soundButton,clean:cleanButton,chatSize:chatSizeButton,note:loginNote,logout:logoutButton,close:viewerClose,onMenu:()=>schedule()}):null;
 // 단축키(2026-12-12 대격변 묶음 6 — keymap.js): 청취자 눈 미리보기 Ctrl+Shift+V = [따로 띄우기]와 같은 단추 · 방송 중 메모장 Ctrl+Alt+N(다른 창이 앞에 있어도)
 window.junStudioToast=t=>showToast(t); // ⋯ [단축키] 창의 알림(control-desk.js — 봇과 같이 쓰는 파일이라 송출 알림 파일을 직접 부르지 않는다)
 if(separate){onKeyAction('studio.listenerView',()=>{popButton.click();});onKeyAction('studio.memo',()=>{void window.studioWindow?.memo?.('toggle');});}
 // 목소리 바꾸기(2026-12-12 대격변 묶음 7 — voice-change-ui.js): 송출 프로그램만 늦게 불러온다(윗줄 단추 · 소리 탭 카드 · Ctrl+Alt+V)
 if(separate)void import('./voice-change-ui.js').then(m=>m.mountVoiceChange(document,window)).catch(e=>{try{window.reportError(e);}catch{}});
 // 소리 막대(2026-11-17 A5-4): 휴대폰 오른쪽 칸(METER_WIDTH) — 마이크 · PC · 송출 막대, 아래에 상태 글(잘 나가요 · 소리 없음 · 방송 전)과 dB.
 //  칠하기는 input-mixer-ui.js(paintViewerMeters — 소리 칸 막대와 같은 값, 1초 상태마다). 송출 막대는 크기 값이 없어(지어내지 않는다) 상태 색만 — 화면 읽기 프로그램은 상태 글을 읽는다.
 const meters=node('section','viewer-meters');meters.id='viewerMeters';meters.setAttribute('aria-label','방송 소리');meters.dataset.state='idle';
 const meterRow=node('div','vm-row');
 for(const [kind,name,label] of [['mic','마이크','마이크 소리 크기'],['pc','PC','PC 소리 크기'],['out','송출','']]){
  const m=node('div','vm'),meterBar=node('span','vm-bar'),cover=node('i');m.dataset.kind=kind;meterBar.dataset.state='idle';cover.style.height='100%';meterBar.append(cover);
  if(label){meterBar.setAttribute('role','meter');meterBar.setAttribute('aria-label',label);meterBar.setAttribute('aria-valuemin','0');meterBar.setAttribute('aria-valuemax','100');meterBar.setAttribute('aria-valuenow','0');}
  else meterBar.setAttribute('aria-hidden','true');
  m.append(meterBar,node('span','vm-name',name));meterRow.append(m);
 }
 const meterState=node('p','vm-state'),meterText=node('span','vm-text','방송 전'),meterDbLine=node('p','vm-db');meterText.id='viewerMeterText';meterDbLine.id='viewerMeterDb';meterDbLine.hidden=true;
 meterState.setAttribute('role','status');meterState.innerHTML=METER_STATE_ICONS;meterState.append(meterText);
 meters.append(node('h2','vm-title','소리'),meterRow,meterState,meterDbLine);
 if(separate)arrangeMeters(meters);
 // 가벼운 모드 표시(Task 2b — "가벼운 모드 · 시청 화면 느리게 · 자동 박제 꺼짐", 글·숨김은 studio-mode.js 가 칠한다)는 소리 막대 칸 맨 아래(modeSlot — placeModeNote)
 const viewerMain=node('div','viewer-main');stage.append(slot);viewerMain.append(stage,meters);viewer.content.append(viewerMain,acctStrip,bar);
 if(window.studioWindow?.viewerAction)setInterval(async()=>{if(document.hidden)return;try{paintViewer(await window.studioWindow.viewerAction('state'));}catch{}},2000);

 // DJ 채팅: 탭(채팅·청취자·순위·보관함)은 칸 제목 줄로, 연결 단추는 맨 위 줄로, 연결 상태는 한 줄로 모은다.
 const chatToolbar=chat.querySelector('.chat-toolbar');if(chatToolbar)chatBox.tools.append(chatToolbar);
 const connection=chat.querySelector('.connection-actions');
 if(connection){
  const links=node('div','dock-connection');for(const b of connection.querySelectorAll('button'))links.append(b);quick.append(links);
  const line=node('div','dock-chat-status');for(const id of ['chatStatus','connectionRecoveryStatus']){const e=$(id);if(e)line.append(e);}
  connection.replaceWith(line);
 }
 chatBox.content.append(chat);
 // DJ 채팅 칸 [봇] 탭 단추 · 봇 판 자리를 채팅 칸에 붙인다(만드는 곳은 위 봇 칸 앞)
 // 같은 까닭으로 송출의 [채팅 기록] 탭은 보이는 이름만 "채팅"(읽는 이름 · 풍선말은 "채팅 기록" 그대로)
 {const c=rail?chatNav?.querySelector('button[data-panel="chat"]'):null;if(c&&c.textContent==='채팅 기록'){c.setAttribute('aria-label','채팅 기록');c.title='채팅 기록';c.textContent='채팅';}}
 if(rail){if(chatNav){const after=chatNav.querySelector('button[data-panel="listeners"]');if(after)after.after(botTabBtn);else chatNav.append(botTabBtn);}
  (liveDataEl||chatTabEl)?.after(botHost);}  // 통합판은 봇 칸이 늘 제 자리(botRightView 는 송출만)
 for(const p of Object.values(panels))stash.append(p.box);
 dock.append(top,body,stash);document.body.prepend(dock);document.body.classList.add('dock-ready');

 // 칸을 열에 놓는다. 열 너비는 몸통 안쪽 너비에 맞춰(좁은 창이면 고정 열을 줄여 잘리지 않게 — columnTemplate). 같은 값이면 다시 쓰지 않는다.
 let columns='',colEls=[];
 // 송출 한 창(설계 5.1): 지금 놓은 열 목록(apply — colEls 와 같은 차례) · 먼치킨 메뉴(studio-munchkin.js — 본체에 먼치킨 화면 길이 있을 때만 늦게 붙는다) · 먼치킨 화면 자리(#munchkinSlot)
 let laidCols=[],munchkin=null,mslot=null,shotViewer=false;
 const bodyWidth=()=>{try{const c=getComputedStyle(body);return body.clientWidth-(parseFloat(c.paddingLeft)||0)-(parseFloat(c.paddingRight)||0);}catch{return 0;}};
 // 지금 그릴 배치(좁은 창이면 봇 칸을 채팅 아래로 — fitLayout). 칸 자리가 바뀌면 다시 놓는다(apply), 아니면 너비만.
 const effective=()=>{const m=modeView(state,{viewerOff:modeOff,keepChat:modeCard}),r=botRightView(m,{rail,chatShown:shownOf('chat')});botRight=r!==m;return r;};
 const view=()=>fitLayout(effective(),bodyWidth()),arrange=v=>visibleColumns(v).map(c=>c.shown.join('+')).join('|');let arranged='';
 // (이 함수를 바꾸면 아래 paintCallColumns — 라콜 방송 동안 이 함수를 대신한다 — 도 같이 바꾼다)
 function paintColumns(){const v=view(),w=bodyWidth();if(arrange(v)!==arranged||(rail&&railCollapsed(v,w))!==folded){apply();return;}const t=columnTemplate(v,w,{rail}).template;if(t!==columns){columns=t;body.style.gridTemplateColumns=t;}}
 // 라이브콜 칸(라콜 방송 동안만 — 맨 아래 window.junStudioLayout.call 이 켜고 끈다): 그릴 열 목록에만 씌운다(laid — 저장하는 state 는 그대로). 꺼져 있으면 visibleColumns 그대로.
 //  일반 방송의 너비 칠하기(위 paintColumns)는 손대지 않는다 — 켜져 있는 동안만 아래 paintCallColumns 가 대신한다(paintCols 가 고른다).
 let callOn=false,callPanel=null;
 const laid=(v,w)=>callOn?withCallColumn(visibleColumns(v),true,w):visibleColumns(v);
 // 탭 겹친 열을 접은 까닭: 'narrow' = 좁은 창(예전 그대로 — 그림만 48px) · 'call' = 라이브콜 칸에 자리를 내줌(이름이 보이는 아이콘 줄 72px — 시안3) · '' = 안 접음
 const foldOf=(cols,w)=>!rail?'':foldedIndex(cols,w)>=0?'narrow':cols.some(c=>c.fold)?'call':'';
 const arrangeCall=(cols,w)=>cols.map(c=>c.shown.join('+')).join('|')+'/'+foldOf(cols,w);
 function paintCallColumns(){const v=view(),w=bodyWidth(),cols=laid(v,w);if(arrangeCall(cols,w)!==arranged){apply();return;}const t=columnTemplate(v,w,{rail,call:true}).template;if(t!==columns){columns=t;body.style.gridTemplateColumns=t;}}
 const paintCols=()=>callOn?paintCallColumns():paintColumns();
 const shownOf=k=>!(k==='viewer'&&modeOff)&&!(state.hidden.includes(k)&&!(k==='chat'&&modeCard))&&!state.detached.includes(k);
 const isLive=()=>document.body.dataset.studioView==='live';
 // 배경 탭(2026-11-17 UI 검토 S5): 방송 중 배경을 바꾸려면 폴더 연결·사진 등록 칸을 지나 한참 내려야 했다(사진 목록이 창 위에서 720px).
 //  → 지금 배경 · 묶음 · 사진 목록이 맨 위, 폴더 연결·사진 등록·자세히는 아래 접는 칸 "사진 더하기 · 폴더 연결"(방송 전에는 펼쳐 두고, 방송 중에는 접는다).
 //  요소는 옮기기만 한다(id·이벤트 그대로).
 const bgSection=$('backgroundSection'),bgMore=node('details','background-more');
 if(bgSection){
  const sum=node('summary','','사진 더하기 · 폴더 연결'),box=node('div','background-more-body');
  for(const el of [bgSection.querySelector('.background-folder'),bgSection.querySelector('.background-add'),bgSection.querySelector('.background-help'),$('backgroundRefreshRow')])if(el)box.append(el);
  bgMore.append(sum,box);
  // A5-3: 폴더 고르기(묶음) → 지금 배경 한 줄 → 알림 → 배경판(사진 목록) → 사진 더하기 · 폴더 연결
  for(const el of [$('backgroundGroups'),$('currentBackgroundText'),$('backgroundMessage'),$('backgroundList'),bgMore])if(el)bgSection.append(el);
 }
 // 방송 전 ↔ 방송 중이 바뀔 때만 펼치고 접는다(그 사이 DJ가 직접 펼친 것은 그대로). 사진이 하나도 없으면 방송 중에도 펼친다.
 const paintBgMore=()=>{if(!bgSection)return;const live=isLive(),empty=!$('backgroundList')?.querySelector('.background-card');bgMore.open=!live||empty;};
 // 가벼운 모드 표시는 한 곳에만: 시청 화면 칸이 보이면 소리 막대 칸 맨 아래, 아니면 맨 위 이름 옆
 function placeModeNote(){const host=shownOf('viewer')?meters:top.querySelector('header');if(host&&modeSlot.parentElement!==host)host.append(modeSlot);}
 function apply(){
  const v=view(),w=bodyWidth(),cols=laid(v,w),parts=[];colEls=[];arranged=callOn?arrangeCall(cols,w):arrange(v);stackShown=null;stackCol=null;
  // 송출 좁은 창: 탭 겹친 열을 탭 줄만 남기고 접는다(railCollapsed) — 맨 위 dock 에 data-rail-only(CSS 는 이 표시만 본다)
  //  라이브콜 칸에 자리를 내주려고 접을 때(foldKind 'call')는 그 표시를 붙이지 않는다(좁은 창용 줄임 — 소리 칸·채팅 줄 — 은 걸리지 않게). 열에만 wg-rail-call.
  foldKind=foldOf(cols,w);folded=foldKind!=='';if(rail){if(foldKind==='narrow')dock.dataset.railOnly='1';else delete dock.dataset.railOnly;}
  cols.forEach((c,ci)=>{
   if(ci>0){const g=node('div','dock-gutter');g.setAttribute('role','separator');g.setAttribute('aria-orientation','vertical');g.setAttribute('aria-label','칸 너비');g.tabIndex=0;resizeColumns(g,ci-1,ci,cols);parts.push(g);}
   const col=node('div','dock-col');col.dataset.col=String(ci);
   // 탭으로 겹친 열(2026-11-17 A5-3, 왼쪽 열): 맨 위 아이콘 탭 줄 + 칸들 — 고른 칸 하나만 보인다(paintStack). 칸 끌기·끄기는 칸 제목 줄에서 그대로.
   // (크게 보기 창이 열려 있는 동안 탭 줄은 그 창 안에 둔다)
   const tabbed=stackRows(c,c.shown,rail);
   if(tabbed){col.classList.add('dock-stack');if(rail)col.classList.add('wg-stack');if(folded)col.classList.add(foldKind==='call'?'wg-rail-call':'wg-rail-only');if(!settingsDialog.open)col.append(tabBar);stackShown=c.shown;stackCol=col;}
   c.shown.forEach((k,pi)=>{
    // 라이브콜 칸(손님 칸 — panels 에 없다): 채팅 칸 위에 얹혔으면 그 아래 경계선은 끌 수 없는 줄(위 55 : 아래 45 고정 — callRowTemplate)
    if(k==='call'){callPanel.box.toggleAttribute('data-stacked',c.callTop===true);col.append(callPanel.box);return;}
    if(pi>0&&!tabbed&&c.shown[pi-1]==='call'){const sp=node('div','dock-split dock-split-fixed');sp.setAttribute('aria-hidden','true');col.append(sp);}
    else if(pi>0&&!tabbed){const sp=node('div','dock-split');sp.setAttribute('role','separator');sp.setAttribute('aria-orientation','horizontal');sp.setAttribute('aria-label','칸 높이');sp.tabIndex=0;resizeRows(sp,c.shown[pi-1],k);col.append(sp);}
    panels[k].box.hidden=false;col.append(panels[k].box);
   });
   col.style.gridTemplateRows=tabbed||(c.callTop?callRowTemplate(state,c.shown,isLive()):rowTemplate(state,c.shown,isLive()));
   colEls.push(col);parts.push(col);
  });
  laidCols=cols;
  // 탭으로 겹친 열이 없으면 탭 줄은 예전처럼 방송 설정 칸 안(설정 메뉴 고르기 바로 뒤)
  // 송출(rail): 방송 설정 칸 왼쪽에 같은 세로 탭 줄(칸 상자의 첫 자식 — CSS .wg-has-rail). 크게 보기 창이 열려 있는 동안은 그 창 안 그대로.
  if(!stackShown&&!rail&&tabBar.parentElement!==settings.content)tabPicker.after(tabBar);
  if(rail){if(!stackShown&&!settingsDialog.open&&tabBar.parentElement!==settings.box)settings.box.prepend(tabBar);settings.box.classList.toggle('wg-has-rail',!stackShown);}
  for(const k of PANEL_KEYS)if(!shownOf(k)||k==='events'&&botRight){panels[k].box.hidden=true;stash.append(panels[k].box);}
  placeChatBot();
  placeModeNote();
  body.replaceChildren(...parts);columns='';paintCols();
  hint.hidden=Boolean(tray&&!tray.hidden&&tray.childElementCount);
  paintStack();
  schedule();
 }
 // 탭 누르기: 고른 탭을 기억하고(state.tab — 방송 설정 탭 · 봇 탭) 다시 칠한다
 //  remember 가 아니면(오른쪽 열 [단추 바꾸기] 등) 이번에만 보인다(tabPeek) — 기억한 탭(state.tab)·저장은 그대로. 탭을 직접 누르면 다시 기억한다.
 function selectTab(key,remember){
  if(remember){state.tab=key;tabPeek=null;save(state);}else tabPeek=key;
  paintStack();
 }
 // 탭 단추 누르기. 송출 좁은 창에서 판이 접혀 있으면: 방송 설정 탭 = 그 탭을 고른 채 [크게 보기] 창 · 봇 탭 = 지금 있는 [따로 띄우기] 길(봇 창).
 function pressTab(key){
  if(folded&&!settingsDialog.open){
   if(key===STACK_TABS.events){if(popBot)void popBot();else showToast('봇 칸을 따로 띄우지 못했어요.');return;}
   selectTab(key,true);openSettings();return;
  }
  selectTab(key,true);
 }
 // 방송 중에는 방송 준비·매니저 탭을 숨긴다(LIVE_HIDDEN_TABS). 처음 탭은 방송 전 = 방송 준비, 방송 중 = 배경(LIVE_DEFAULT_TAB) — DJ가 고른 탭이 있으면 그 탭.
 function defaultTab(){const live=document.body.dataset.studioView==='live';for(const key of LIVE_HIDDEN_TABS){putHidden(pages.get(key).button,live);const o=[...tabSelect.options].find(x=>x.value===key);if(o){o.hidden=live;o.disabled=live;}}prepWg?.paint();paintStack();}
 // 지금 고른 탭에 맞춰: 방송 설정 화면 · 탭 눌림 · 탭으로 겹친 열에서 보일 칸 · 방송 설정 칸 제목(겹친 열에서는 고른 탭 이름) · 배지 · 탭 줄 칸 수
 const settingsGrip=settings.head.querySelector('.dock-grip');
 function paintStack(){
  const stacked=Boolean(stackShown)&&!settingsDialog.open,sv=stackView(stacked?stackShown:['settings'],tabPeek??state.tab,isLive(),lcTabs);
  putText(tabHint,lcTabs!==NO_TABS&&sv.page==='audio'?LIVECALL_AUDIO_HINT:tabHints[sv.page]||'');if(tabSelect.value!==sv.page)tabSelect.value=sv.page;
  for(const [k,{button:b,page}] of pages){putAttr(b,'aria-pressed',String(k===sv.page&&(!stacked||sv.panel==='settings')));putHidden(page,k!==sv.page);}
  for(const [p,b] of stackButtons){const on=stacked&&stackShown.includes(p);putHidden(b,!on);putAttr(b,'aria-pressed',String(on&&sv.panel===p));}
  if(stacked)for(const k of stackShown)putHidden(panels[k].box,k!==sv.panel);
  // (송출: 칸을 옮긴 배치에서도 칸 왼쪽에 탭 줄이 서므로 제목은 고른 탭 이름)
  putText(settingsGrip,stacked||rail&&!settingsDialog.open?(TABS.find(([k])=>k===sv.page)||[])[1]||'방송 설정':'방송 설정');
  markLettersSeen();paintBadges();paintMarks();paintTabCols();
 }
 // 송출 탭 딱지: 소리 탭 "!"(윗줄 꼬리와 같은 view — 띠 · 꼬리 · 탭이 같은 말을 한다) · 봇 탭 초록 점(켜짐)/빈 고리(꺼짐 — 탭 이름도 "봇 꺼짐")
 function paintMarks(){
  if(!rail)return;
  const sound=soundTabMark(tailModel(tailView,tailProtect));paintMark(pages.get('audio').button,sound?{mark:'bang',text:sound.text,say:sound.say}:null);
  const bot=botTabMark(botState),bb=stackButtons.get('events');
  putText(bb.querySelector('.dock-tab-label'),bot.name);if(bb.title!==bot.name)bb.title=bot.name;paintMark(bb,bot.mark?{mark:bot.mark,say:bot.say}:null);
  // DJ 채팅 칸 [봇] 탭: 좁은 칸(328px)에 탭 여섯이 한 줄로 들어가게 보이는 이름은 늘 "봇" — 꺼짐은 빈 점 + 읽는 이름 · 풍선말 "봇 꺼짐"(title)
  if(botTabBtn.title!==bot.name)botTabBtn.title=bot.name;paintMark(botTabBtn,bot.mark?{mark:bot.mark,say:bot.say}:null);
 }
 // 새 편지 수: 편지함·투표 화면이 보이는 동안 온 편지는 본 것으로(spoon-play-ui.js 가 읽을 때마다 jun-spoon-letters 로 편지 번호를 알린다)
 //  (송출 좁은 창: 판이 접혀 있으면(folded — CSS 로만 숨는다, hidden 속성은 그대로) 보이지 않는 것 — 크게 보기 창이 열려 있을 때만 보인다)
 const playVisible=()=>!pages.get('play').page.hidden&&(settingsDialog.open||!folded&&!state.hidden.includes('settings')&&!settings.box.hidden);
 function markLettersSeen(){if(playVisible())for(const id of letters.ids)seenLetters.add(id);}
 // 추억앨범 편지함(2026-12-09 album-letters-ui.js): 새 편지(서버 state new) 수를 jun-album-letters 로 알린다 — 스푼 새 편지에 더한다(DJ 가 편지를 열면 줄어든다)
 let albumLetters=0;
 function paintBadges(){paintBadge(pages.get('play').button,unseenCount(letters.ids,seenLetters)+albumLetters,'새 편지');paintBadge(stackButtons.get('events'),botCount,'알림');paintBadge(botTabBtn,botCount,'알림');}
 addEventListener('jun-album-letters',e=>{const n=Number(e?.detail?.count);albumLetters=Number.isInteger(n)&&n>0?n:0;paintBadges();});
 addEventListener('jun-spoon-letters',e=>{const d=e?.detail||{},id=d.liveId??null;if(id!==letters.liveId)seenLetters=new Set();letters={liveId:id,ids:Array.isArray(d.ids)?d.ids.map(String):[]};markLettersSeen();paintBadges();});
 // 탭 줄 한 줄 칸 수(--itab-cols)·배경판 한 줄 사진 수(--bg-cols): 칸 너비에서(tabColumns · bgGridColumns)
 let tabColsKey='';
 function paintTabCols(){
  if(!tabBar.style?.setProperty)return;
  if(rail||!stackShown||settingsDialog.open){tabColsKey='';tabBar.style.removeProperty('--itab-cols');return;}
  // 방송 전 ↔ 방송 중(1초마다 다시 칠한다)에는 보이는 탭 수·너비가 바뀔 때만 다시 잰다
  const count=[...tabBar.children].filter(b=>!b.hidden).length,key=count+'|'+tabBar.clientWidth;if(key===tabColsKey)return;tabColsKey=key;
  let width=tabBar.clientWidth||0;try{const c=getComputedStyle(tabBar);width-=(parseFloat(c.paddingLeft)||0)+(parseFloat(c.paddingRight)||0);}catch{}
  const n=String(tabColumns(count,width));if(tabBar.style.getPropertyValue('--itab-cols')!==n)tabBar.style.setProperty('--itab-cols',n);
 }
 function paintBgCols(){
  const w=settings.content.clientWidth||0;if(w<=0)return;
  const n=String(bgGridColumns(w));if(settings.content.dataset.bgCols!==n){settings.content.dataset.bgCols=n;settings.content.style.setProperty?.('--bg-cols',n);}
 }
 // app.js 는 상태를 받을 때마다(1초) 같은 값을 다시 쓴다 — 칸 높이·배경 접는 칸은 방송 전 ↔ 방송 중이 실제로 바뀔 때만
 let seenView=document.body.dataset.studioView;
 new MutationObserver(()=>{defaultTab();const v=document.body.dataset.studioView;if(v!==seenView){seenView=v;applySizes();paintBgMore();paintPre();}}).observe(document.body,{attributes:true,attributeFilter:['data-studio-view']});
 if(tray)new MutationObserver(()=>{hint.hidden=Boolean(tray&&!tray.hidden&&tray.childElementCount);}).observe(tray,{attributes:true,childList:true});

 // Tell the desktop app where the listener view and the settings column are.
 // frozen·freezeGen = 시청 화면 · munFrozen·munGen = 먼치킨 화면(과제 8 고치기 4 — 조정자 판정 R23 ①: 덮임을 화면마다 따로) · hiding = 멈춘 그림을 받는 중인 얼리기 번호(0 = 없음)
 let frame=0,frozen=false,freezeGen=0,munFrozen=false,munGen=0,hiding=0;
 function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(report);}
 // 대화 상자가 뜨거나 경계선·칸을 끄는 동안에는 시청 화면(프로그램이 위에 그리는 화면)을 잠깐 내려야 한다.
 // 그냥 내리면 화면이 꺼진 것처럼 보여서, 내리기 직전 모습을 멈춘 그림으로 남겨 둔다.
 // 내리기는 멈춘 그림을 받은 뒤(늦어도 0.4초 뒤)에 한다 — 그사이 가림이 끝났으면(경계선을 한 번 눌렀다 뗌·대화 상자를 바로 닫음) 내리지 않는다
 // (2026-11-06: 예전에는 다시 보인 뒤에 늦은 "내리기"가 와서 시청 화면이 "불러오는 중"으로 남았다 — 다른 일이 생길 때까지 돌아오지 않았다).
 // 송출 한 창(설계 5.8): 먼치킨 화면도 같은 규칙 — 열려 있으면 그 모습을 #munchkinSlot 에 멈춘 그림으로 깔고(그림을 다 받은 뒤, 늦어도 0.4초 뒤) 내린다.
 //  시청 화면 그림은 시청 화면이 보일 때만(shotViewer — report 가 정한다).
 //  과제 8 고치기 4(조정자 판정 R23 ①): 덮인 화면만 얼린다 — which = {viewer, munchkin}. 그림을 받는 동안(hiding) report 는 아무것도 보내지 않고, 다 받으면 sendHidden 이 그때 값을 보낸다.
 //   그사이 덮임이 걷히면(report 가 hiding 을 0 으로) 내리지 않는다.
 function freeze(which,sendHidden){
  const id=++hiding,gv=which.viewer?++freezeGen:0,gm=which.munchkin?++munGen:0;if(which.viewer)frozen=true;if(which.munchkin)munFrozen=true;
  const snap=which.viewer&&shotViewer&&!detached?window.studioWindow?.viewerAction:null,snapMun=which.munchkin&&munchkin?.isOpen()&&mslot?munchkin.snapshot():null;
  let done=false;const finish=()=>{if(!done){done=true;if(id===hiding){hiding=0;sendHidden();}}};
  if(!snap&&!snapMun){finish();return;}
  setTimeout(finish,400);
  const shots=[];
  if(snap)shots.push(Promise.resolve(snap('snapshot')).then(r=>{if(frozen&&gv===freezeGen&&r?.dataUrl){screen.style.backgroundImage=`url("${r.dataUrl}")`;screen.classList.add('frozen');}}).catch(()=>{}));
  if(snapMun)shots.push(snapMun.then(url=>{if(munFrozen&&gm===munGen&&url){mslot.style.backgroundImage=`url("${url}")`;mslot.classList.add('frozen');}}).catch(()=>{}));
  Promise.all(shots).finally(finish);
 }
 // 먼치킨 화면 자리를 고를 열 목록: 몸통 안쪽 왼쪽 기준 {left, width, flex, has}(+ 열의 위·높이)
 function munchkinCols(){
  const b=body.getBoundingClientRect();let pad=0;try{pad=parseFloat(getComputedStyle(body).paddingLeft)||0;}catch{}
  const x0=b.left+pad;
  return{x0,cols:laidCols.map((c,i)=>{const r=colEls[i]?.getBoundingClientRect?.();return r&&r.width>0?{left:r.left-x0,width:r.width,top:r.top,height:r.height,flex:Boolean(c.flex),has:c.shown.map(k=>MUNCHKIN_HAS[k]||k)}:null;}).filter(Boolean)};
 }
 // 열린 동안 #munchkinSlot 을 그 자리(늘어나는 열 또는 방송 설정 ~ DJ 채팅 사이 — 열 높이 그대로)에 놓는다. 놓았으면 true.
 function placeMunchkin(){
  if(!munchkin?.isOpen()||!mslot)return false;
  const {x0,cols}=munchkinCols(),a=munchkin.area(cols,bodyWidth());if(!a||!cols.length)return false;
  const st=mslot.style,want={left:Math.round(x0+a.left)+'px',top:Math.round(cols[0].top)+'px',width:Math.round(a.width)+'px',height:Math.round(cols[0].height)+'px'};
  for(const [k,v] of Object.entries(want))if(st[k]!==v)st[k]=v;
  return true;
 }
 // 먼치킨 메뉴를 탭 줄 높이에 맞춘다(railFit). 탭 줄이 없는 배치(방송 설정 칸을 끔)면 맨 위 줄 [먼치킨 ▾]. 크게 보기 창이 열려 있는 동안(탭 줄이 그 창 안)은 그대로.
 //  고치기 1회차(조정자 판정 R15): 탭 높이는 셈하지 않고 잰다 — 보이는 탭 단추들의 맨 위 ~ 맨 아래 + 탭 줄 사이(묶음 앞 사이). 탭 단추 크기·사이는 CSS 가 정한다
 //  (넓은 줄 56px·2px, 좁은 줄 36px·1px — wg-studio-panels.css 1절). 아직 그려지지 않아 못 재면 넘기지 않는다(railFit 이 예전 셈).
 function fitMunchkin(){
  if(!munchkin||settingsDialog.open)return;
  const railShown=shownOf('settings'),tabs=[...tabBar.children].filter(b=>b.classList?.contains('dock-tab')&&!b.hidden);let railHeight=0,tabsHeight;
  if(railShown){try{
   const c=getComputedStyle(tabBar);railHeight=tabBar.clientHeight-(parseFloat(c.paddingTop)||0)-(parseFloat(c.paddingBottom)||0);
   const r=tabs.map(b=>b.getBoundingClientRect()).filter(x=>x.height>0);
   if(!tabs.length)tabsHeight=0;else if(r.length)tabsHeight=Math.max(...r.map(x=>x.bottom))-Math.min(...r.map(x=>x.top))+(parseFloat(c.rowGap)||0);
  }catch{}}
  munchkin.fit({railShown,railHeight,tabs:tabs.length,tabsHeight,narrow:dock.dataset.railOnly==='1'});
 }
 function report(){
  // 시청 창이 올인원 메뉴와 편집 창을 가리지 않게 한다.
  if(window.junLiveSlots){window.studioWindow?.layoutSlots?.(window.junLiveSlots());return;}
  const viewerOn=shownOf('viewer')&&!viewer.box.hidden;
  // 자동 너비: 높이에 맞는 가장 큰 휴대폰 + 칸 테두리(2px). 소리 막대 칸은 columnTemplate 이 더한다(VIEWER_SIDE).
  // stage = 소리 막대·도구 줄·가벼운 모드 표시를 뺀 휴대폰 자리 — 휴대폰은 그 칸에 맞는 가장 큰 크기(비율 그대로, 넓은 화면에서 남는 너비는 그대로 둔다)
  if(state.viewerAuto&&viewerOn&&stage.clientHeight){const want=autoViewerWidth(stage.clientHeight)+Math.max(0,viewer.box.offsetWidth-viewer.box.clientWidth);if(Math.abs(want-state.viewerWidth)>1)state.viewerWidth=want;}
  paintCols();
  const size=phoneBox(stage.clientWidth-2*STAGE_PAD-2*BEZEL,stage.clientHeight-2*STAGE_PAD-2*BEZEL);screen.style.width=size.width+'px';screen.style.height=size.height+'px';
  fitMunchkin();
  const post=window.studioWindow?.layoutSlots;if(!post)return;
  const rect=e=>{const r=e.getBoundingClientRect();return{x:r.left,y:r.top,width:r.width,height:r.height};};
  // 송출 한 창(설계 5.1): 열린 먼치킨 화면 자리(#munchkinSlot)도 같은 길로 — 먼치킨 메뉴를 붙였을 때만 munchkin 칸(열려 있고 덮이지 않았으면 그 사각형, 아니면 null)
  const munchOn=placeMunchkin();
  const send=slots=>post(munchkin?{...slots,munchkin:munchOn&&!munFrozen?rect(mslot):null}:slots);
  // Native views draw above the page: hide them under dialogs and while dragging.
  // 덮임(coveredBy — 과제 8 고치기 4, 조정자 판정 R23 ①: 화면마다 따로 센다): 대화 상자 · 끌기 · 창 내려감은 두 화면 다, 펼친 메뉴(⋯ · 시청 화면 도구 줄 · "바뀐 것" 말풍선 · 먼치킨 메뉴)는
  //  겹친 화면만. 시청 화면을 내리는 때는 0f94277f 그대로(대화 상자 · 끌기 · 창 내려감 · 메뉴가 시청 화면 사각형과 겹침) — 메뉴가 먼치킨 자리하고만 겹치면
  //  먼치킨 화면만 멈춘 그림으로 내리고 시청 화면은 붙인 채 둔다(예전 방식 박제는 보이는 시청 화면만 찍는다 — 메뉴를 펼친 동안 오는 후원도 찍히게. 박제가 먼저).
  const box=e=>e&&!e.hidden?e.getBoundingClientRect():null;
  const cover={dragging,dialog:Boolean(document.querySelector('dialog[open]')),hidden:document.visibilityState==='hidden',menus:[moreMenu,vbar?.menu,document.querySelector('.wg-news-tip'),signal?.pop,...(munchkin?.menus()||[])].map(box)};
  const coverViewer=coveredBy({...cover,areas:[viewerOn?box(screen):null]}),coverMun=coveredBy({...cover,areas:[munchOn?box(mslot):null]});
  const settingsRect=shownOf('settings')&&(stackCol||!settings.box.hidden)?rect(stackCol||settings.box):null;
  shotViewer=viewerOn;
  // 덮임이 걷힌 화면은 멈춘 그림을 지우고 다시 보낸다(받는 중이던 얼리기는 내리지 않는다)
  if(frozen&&!coverViewer){frozen=false;freezeGen++;hiding=0;screen.classList.remove('frozen');screen.style.backgroundImage='';}
  if(munFrozen&&!coverMun){munFrozen=false;munGen++;hiding=0;if(mslot){mslot.classList.remove('frozen');mslot.style.backgroundImage='';}}
  // 시청 화면을 내린 동안은 예전처럼 {viewer:null,settings}(stage 없음). stage(2026-11-17 A6): 시청 화면 칸(휴대폰 둘레 포함) — 팝업 알림이 이 칸 너비로(최대 560px) 휴대폰 윗부분에 겹쳐 뜬다(시안 a5.html). 휴대폰 자리(viewer)는 그대로.
  const slots=()=>frozen?{viewer:null,settings:settingsRect}:{viewer:viewerOn?rect(screen):null,settings:settingsRect,stage:viewerOn?rect(stage):null};
  const newly={viewer:coverViewer&&!frozen,munchkin:coverMun&&!munFrozen};
  if(newly.viewer||newly.munchkin){freeze(newly,()=>send(slots()));return;}
  if(hiding)return;
  send(slots());
 }
 new ResizeObserver(schedule).observe(body);new ResizeObserver(schedule).observe(stage);
 {const ro=new ResizeObserver(()=>{paintTabCols();paintBgCols();});ro.observe(tabBar);ro.observe(settings.content);}
 // 대화 상자가 열리고 닫힐 때(open 속성)·몸통 바로 아래에 대화 상자가 붙고 떨어질 때만 다시 잰다(2026-10-09).
 // 예전에는 문서 전체의 자식 변화를 보아 채팅 줄이 붙을 때마다(큰 방 초당 25줄) 자리 재기·본체 알림·시청 화면 옮기기를 했다.
 // (한 관찰자가 같은 대상을 두 번 observe 하면 앞 설정이 덮이므로 따로 둔다.)
 new MutationObserver(schedule).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 new MutationObserver(schedule).observe(document.body,{childList:true});
 new MutationObserver(schedule).observe(viewer.box,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
 addEventListener('resize',schedule);document.addEventListener('visibilitychange',schedule);
 addEventListener('pagehide',()=>window.studioWindow?.layoutSlots?.(munchkin?{viewer:null,settings:null,munchkin:null}:{viewer:null,settings:null}));

 // 경계선 끌기(마우스·화살표 키). move(start, dx, dy) 가 state 를 고친다.
 function dragHandle(handle,start,move){
  handle.addEventListener('pointerdown',e=>{
   e.preventDefault();handle.setPointerCapture(e.pointerId);dragging=true;schedule();
   const from={x:e.clientX,y:e.clientY,s:start()};
   const onMove=m=>{move(from.s,m.clientX-from.x,m.clientY-from.y);state=normalizeLayout(state);applySizes();};
   const up=()=>{handle.removeEventListener('pointermove',onMove);dragging=false;save(state);schedule();};
   handle.addEventListener('pointermove',onMove);handle.addEventListener('pointerup',up,{once:true});handle.addEventListener('pointercancel',up,{once:true});
  });
  handle.addEventListener('keydown',e=>{const step={ArrowLeft:-20,ArrowRight:20,ArrowUp:-20,ArrowDown:20}[e.key];if(!step)return;e.preventDefault();move(start(),step,step);state=normalizeLayout(state);applySizes();save(state);});
 }
 // 크기만 바뀔 때는 칸을 다시 놓지 않고 너비·높이만 다시 쓴다
 function applySizes(){const cols=laid(view(),bodyWidth());cols.forEach((c,i)=>{if(colEls[i])colEls[i].style.gridTemplateRows=stackRows(c,c.shown,rail)||(c.callTop?callRowTemplate(state,c.shown,isLive()):rowTemplate(state,c.shown,isLive()));});paintCols();schedule();}
 // 열 사이: 고정 열이면 그 열 너비를(시청 화면 열은 휴대폰 틀 너비 — 자동 끔), 왼쪽이 늘어나는 열이면 오른쪽 열을 바꾼다.
 function resizeColumns(handle,li,ri,cols){
  // 라이브콜 칸(guest — 너비 고정)과 접어 둔 설정 칸(fold)은 끌어도 바뀌지 않는다: 라이브콜 칸 오른쪽 경계선은 그 오른쪽 열(DJ 채팅)을 바꾸고, 바꿀 열이 없으면(null) 아무 일도 없다.
  const target=()=>{const L=cols[li],R=cols[ri];return L.fold||L.flex&&R.guest?null:!L.flex&&!L.guest?{c:L,sign:1}:{c:R,sign:-1};};
  const real=c=>state.cols.find(x=>x.panels.includes(c.shown[0]))||state.cols.find(x=>x.panels.some(k=>c.shown.includes(k)));
  // 바꿀 열이 없는 경계선: 끌기·키를 걸지 않는다(얼림·저장이 안 일어난다) · 초점에서 빼고 aria-disabled
  if(!target()){handle.setAttribute('aria-disabled','true');handle.tabIndex=-1;handle.classList.add('dock-gutter-fixed');return;}
  dragHandle(handle,()=>{const {c}=target(),col=real(c);return{viewer:c.shown.includes('viewer'),width:c.shown.includes('viewer')?state.viewerWidth:col?.width||440};},(s,dx)=>{
   const {c,sign}=target(),col=real(c);
   if(s.viewer){state.viewerWidth=s.width+sign*dx;state.viewerAuto=false;}else if(col)col.width=s.width+sign*dx;
  });
 }
 // 열 안 위아래 칸 사이: 두 칸의 높이 비율을 끈 만큼 옮긴다
 function resizeRows(handle,a,b){
  dragHandle(handle,()=>{const w=viewWeights(state,isLive());return{ha:panels[a].box.getBoundingClientRect().height||1,hb:panels[b].box.getBoundingClientRect().height||1,wa:w[a],wb:w[b]};},(s,dx,dy)=>{
   const total=s.wa+s.wb,h=s.ha+s.hb,na=Math.min(h-(PANEL_MIN_HEIGHT[b]||120),Math.max(PANEL_MIN_HEIGHT[a]||120,s.ha+dy));
   state.weights[a]=Math.round(total*na/h);state.weights[b]=total-state.weights[a];
  });
 }

 // 칸 옮기기(2026-10-25): 칸 제목(.dock-grip)을 끌어 다른 칸 위에 놓는다. 놓을 자리는 파란 칸으로 미리 보인다. Esc 로 그만.
 const ghost=node('div','dock-ghost'),drop=node('div','dock-drop');ghost.hidden=true;drop.hidden=true;document.body.append(ghost,drop);
 const ZONE_TEXT={left:'왼쪽에 새 줄로',right:'오른쪽에 새 줄로',above:'위에 쌓기',below:'아래에 쌓기',swap:'자리 바꾸기'};
 function dropTarget(x,y,from){
  for(const k of PANEL_KEYS){
   if(k===from||!shownOf(k))continue;const r=panels[k].box.getBoundingClientRect();
   if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom){const to=dropZone(x,y,r),col=state.cols.find(c=>c.panels.includes(k));return{target:k,to,rect:r,tab:(to==='above'||to==='below')&&col?.stack==='tabs'&&(col.panels.includes('settings')||from==='settings')};}
  }
  return null;
 }
 function paintDrop(t){
  if(!t){drop.hidden=true;return;}
  const r=t.rect,half=t.tab?[r.left,r.top,r.width,r.height]:{left:[r.left,r.top,r.width*0.35,r.height],right:[r.right-r.width*0.35,r.top,r.width*0.35,r.height],above:[r.left,r.top,r.width,r.height*0.4],below:[r.left,r.bottom-r.height*0.4,r.width,r.height*0.4],swap:[r.left,r.top,r.width,r.height]}[t.to];
  Object.assign(drop.style,{left:half[0]+'px',top:half[1]+'px',width:half[2]+'px',height:half[3]+'px'});drop.replaceChildren(node('span','',t.tab?'탭으로 넣기':ZONE_TEXT[t.to]));drop.hidden=false;
 }
 dock.addEventListener('pointerdown',e=>{
  const grip=e.target.closest?.('.dock-grip');if(!grip||e.button!==0)return;
  const box=grip.closest('.dock-panel'),from=box?.dataset.panel;if(!from||!PANEL_KEYS.includes(from))return;
  const start={x:e.clientX,y:e.clientY};let moving=false,target=null;
  const end=()=>{removeEventListener('pointermove',onMove,true);removeEventListener('pointerup',onUp,true);removeEventListener('keydown',onKey,true);ghost.hidden=true;drop.hidden=true;document.body.classList.remove('dock-dragging');if(moving){dragging=false;schedule();}};
  const onMove=m=>{
   if(!moving){if(Math.hypot(m.clientX-start.x,m.clientY-start.y)<6)return;moving=true;dragging=true;schedule();document.body.classList.add('dock-dragging');ghost.textContent=(PANELS.find(([k])=>k===from)||[])[1]||'';ghost.hidden=false;}
   ghost.style.left=m.clientX+12+'px';ghost.style.top=m.clientY+12+'px';target=dropTarget(m.clientX,m.clientY,from);paintDrop(target);
  };
  const onUp=()=>{const t=target;end();if(moving&&t){state=movePanel(state,from,t.to,t.target);save(state);apply();}};
  const onKey=k=>{if(k.key==='Escape'){target=null;end();}};
  addEventListener('pointermove',onMove,true);addEventListener('pointerup',onUp,true);addEventListener('keydown',onKey,true);
 });

 // 칸 ✕(끄기): 방송 중에 잘못 눌러 DJ 채팅이 사라져도 바로 되돌릴 수 있게 알림에 "되돌리기"(2026-11-06 — 예전에는 말없이 사라져 화면 구성을 찾아야 했다)
 dock.addEventListener('click',e=>{
  const key=e.target.closest?.('[data-hide]')?.dataset.hide;if(!key)return;
  if(key==='chat'&&modeCard){showToast(keepChatText());return;}
  state.hidden=[...new Set([...state.hidden,key])];save(state);apply();
  const name=(PANELS.find(([k])=>k===key)||[])[1]||'이';
  showToast(`${name} 칸을 껐어요. 맨 위 ⋯ 메뉴의 "화면 구성"에서 다시 켤 수 있어요.`,{label:'되돌리기',run:()=>{state.hidden=state.hidden.filter(k=>k!==key);save(state);apply();}});
 });

 // 화면 구성: turn panels on/off and restore the default layout.
 const dialog=node('dialog','studio-dialog dock-dialog');dialog.setAttribute('aria-labelledby','dockDialogTitle');
 dialog.innerHTML='<h2 id="dockDialogTitle">화면 구성</h2><p class="hint">칸 제목 앞 점 손잡이를 끌어 다른 칸 위·아래·왼쪽·오른쪽에 놓으면 자리가 바뀌어요(가운데에 놓으면 두 칸이 자리를 바꿔요). 칸 사이 경계선을 끌면 크기가 바뀌어요. 끈 칸은 여기서 다시 켜요.</p><div class="dock-checks"></div><div class="row"><button type="button" class="secondary" data-reset>기본 배치로 되돌리기</button><button type="button" data-done>닫기</button></div>';
 const checks=dialog.querySelector('.dock-checks');
 for(const [key,label] of PANELS){const l=node('label','toggle-row');const c=node('input');c.type='checkbox';c.dataset.panel=key;l.append(node('span','',label),c);checks.append(l);c.onchange=()=>{if(key==='chat'&&modeCard){c.checked=true;showToast(keepChatText());return;}state.hidden=c.checked?state.hidden.filter(k=>k!==key):[...new Set([...state.hidden,key])];save(state);apply();};}
 // 기본 배치로 되돌리기: 묻지 않고 바로 바꾸되 알림의 "되돌리기"로 방금 배치로 돌아간다(2026-11-17 S10)
 dialog.querySelector('[data-reset]').onclick=()=>{const before=normalizeLayout(state),keepDetached=state.detached;state={...normalizeLayout({}),detached:keepDetached};save(state);sync();apply();defaultTab();
  showToast('기본 배치로 되돌렸어요.',{label:'되돌리기',run:()=>{state={...before,detached:state.detached};save(state);sync();apply();defaultTab();}});};
 dialog.querySelector('[data-done]').onclick=()=>dialog.close();
 document.body.append(dialog);
 // 시청 화면 크게(2026-10-10): 경계선을 끌어 정한 시청 화면 너비를 버리고 다시 창 높이에 맞는 가장 큰 휴대폰으로(꺼 두었으면 켠다). 다른 칸은 그대로.
 const fitViewer=button('시청 화면 크게',()=>{state.viewerAuto=true;state.hidden=state.hidden.filter(k=>k!=='viewer');save(state);sync();apply();},'secondary');
 fitViewer.title='시청 화면 칸을 창 높이에 맞는 가장 큰 휴대폰 크기로 맞춰요. 남는 너비는 늘어나는 칸이 써요.';
 dialog.querySelector('[data-reset]').before(fitViewer);
 // 초경량 동안 DJ 채팅 스위치는 켜진 채 잠기고 까닭이 붙는다(aria-describedby)
 const keepNote=node('p','hint dock-keep-chat');keepNote.id='dockKeepChat';keepNote.hidden=true;checks.after(keepNote);
 const sync=()=>{checks.querySelectorAll('input').forEach(c=>{const kept=c.dataset.panel==='chat'&&modeCard;c.checked=kept||!state.hidden.includes(c.dataset.panel);c.disabled=kept;if(kept)c.setAttribute('aria-describedby','dockKeepChat');else c.removeAttribute('aria-describedby');});keepNote.textContent=modeCard?keepChatText():'';keepNote.hidden=!modeCard||!keepNote.textContent;};
 function openLayoutDialog(){sync();dialog.showModal();}

 // <livecall-slot> 라이브콜 칸 켜고 끄기(app.js 의 createCallLink 가 라콜 방송 동안만 부른다 — 송출 프로그램만).
 //  켜면 빈 칸(머리 .dock-head + 판 자리 .dock-content)을 만들어 돌려주고 칸을 다시 놓는다(apply). 끄면 다시 놓을 때 문서에서 빠지고 버린다.
 //  DJ가 저장한 배치·숨김·탭은 고치지 않는다(그릴 열 목록에만 씌운다 — laid).
 if(rail)window.junStudioLayout={call(on){
  const want=on===true;
  if(want&&!callPanel){const box=node('section','dock-panel'),head=node('div','dock-head'),host=node('div','dock-content');box.dataset.panel='call';box.setAttribute('aria-label','라이브콜');box.append(head,host);callPanel={box,head,host};}
  if(want!==callOn){callOn=want;if(modeReady)apply();}
  if(!want)callPanel=null;
  return want?callPanel:null;
 }};
 // </livecall-slot>
 // <livecall-tabs> 라콜 모드(app.js 가 고른 모드 — 방송 중에는 그 방송의 모드 — 를 알린다): 콘텐츠 미리설정 탭을 탭 줄·좁은 칸의 고르기 목록에서 뺀다.
 //  탭 줄은 [크게 보기] 창과 같은 요소라 그 창에서도 빠진다. 그 탭을 보고 있었으면 처음 탭이 보인다(paintStack — DJ 가 기억시킨 탭·저장은 그대로).
 if(rail)window.junStudioLayout.mode=(mode)=>{
  const next=mode==='livecall'?LIVECALL_HIDDEN_TABS:NO_TABS;if(next===lcTabs)return;lcTabs=next;
  for(const key of LIVECALL_HIDDEN_TABS){const on=lcTabs.includes(key);putHidden(pages.get(key).button,on);const o=[...tabSelect.options].find(x=>x.value===key);if(o){o.hidden=on;o.disabled=on;}}
  paintStack();
 };
 // </livecall-tabs>
 paintTabMarks=()=>paintMarks();
 if(rail){prepWg=arrangePrep(document);arrangeNotice(document);}
 // 송출 한 창(2026-12-05 사용자 "최종적으론 송출 프로그램 하나만 켜도 다 가능하게" — 설계 5.1·5.8): 먼치킨 메뉴(세로 탭 줄 아래 아이콘 8개 · 탭 줄이 없는 배치면 맨 위 줄 [먼치킨 ▾] —
 //  2026-12-12 UIUX 고침 1 부터 송출(rail)은 그리지 않는다(entry:false · 입구는 DJ 채팅 칸 [봇] 탭의 [먼치킨 창에서 전체 열기 ↗]))와
 //  먼치킨 화면 자리(#munchkinSlot — 본체가 그 위에 먼치킨 화면을 얹는다). 본체에 먼치킨 화면 길(studioWindow.munchkin)이 있을 때만 늦게 불러온다.
 //  먼치킨을 모르는 PC(송출만 쓰는 DJ)는 studio-munchkin.js 가 아무것도 그리지 않는다(숨은 칸만 둔다).
 if(separate&&window.studioWindow?.munchkin&&window.studioWindow?.onMunchkin)import('./studio-munchkin.js').then(m=>{
  const topHost=node('div','sm-top');topHost.hidden=true;right.prepend(topHost);
  mslot=node('div','sm-slot');mslot.id='munchkinSlot';mslot.hidden=true;mslot.setAttribute('aria-hidden','true');document.body.append(mslot);
  let store=null;try{store=localStorage;}catch{}
  munchkin=m.installMunchkin({rail:tabBar,topbar:topHost,slot:mslot,sw:window.studioWindow,storage:store,toast:t=>showToast(t),isLive,openWindow:page=>openBotFromUi(page),
   measure:()=>m.pickMunchkinArea(munchkinCols().cols,bodyWidth()),onChange:()=>schedule(),entry:!rail});
  schedule();
 }).catch(error=>console.warn('먼치킨 메뉴를 붙이지 못했어요(송출 창은 그대로):',error));  // 고치기 1회차: 조용히 사라지지 않게 한 줄 남긴다
 defaultTab();modeReady=true;apply();paintBgMore();
 // 처음 한 번 짧은 안내(2026-11-17 S10): 칸을 옮길 수 있다는 것과 되돌리는 곳. 방송 중이면 다음에 켤 때.
 //  이 표시(MOVE_TIP_KEY)는 업데이트 뒤 밝기 · "바뀐 것" 말풍선이 "예전 판을 쓴 PC" 흔적으로도 읽는다(studio-program.js · wg-studio-top.js) — 송출에서는 표시를 처음 적기 전에
 //  "새 PC" 판정(jun-studio-theme-kept · jun-studio-news-tip = new)을 먼저 적는다(2026-11-21 검토 고침 작음 d: 첫 실행 도중 꺼져도 다음 실행에 예전 PC 로 보지 않게)
 try{if(!isLive()&&!localStorage.getItem(MOVE_TIP_KEY)){if(separate)for(const k of['jun-studio-theme-kept','jun-studio-news-tip'])if(localStorage.getItem(k)===null)localStorage.setItem(k,'new');localStorage.setItem(MOVE_TIP_KEY,'1');setTimeout(()=>showToast(MOVE_TIP,{label:'알겠어요',run(){}}),1500);}}catch{}
}

// Only builds that enable it (build-info studioLayout) get the panel studio.
if(typeof document!=='undefined'&&!new URLSearchParams(location.search).has('chatOnly'))
 fetch('/api/build-info',{cache:'no-store'}).then(r=>r.json()).then(info=>{BUILD_INFO=info;if(info?.studioLayout===true)build();}).catch(()=>{});
