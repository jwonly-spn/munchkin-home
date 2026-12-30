// 없는 기능의 칸을 감추는 표(2026-12-23). look.has 가 모두 true 인 무무에서는 아무 일도 하지 않아요.
//  부르는 일(장치 찾기 · 믹서 · 청취자 화면 …)은 각 화면 코드가 has 를 보고 아예 시작하지 않고, 여기서는 남은 자리만 감춰요.
import {look,has} from './look-name.js';

// 기능 → 감출 자리. 줄 앞머리의 번호는 기획\봇모바일-20261223\기능표 번호예요.
export const PARTS={
  air:['#resume','.easeBox .switch:has(#saveHistory)','.easeBox .switch:has(#recover)','.easeBox .switch:has(#preview)',
    // 방송을 직접 켜지 않는 쪽은 늘 봇 계정으로 답해요(공식 길로는 DJ 계정이 답할 수 없어요). 설정의 '누가 채팅에 답할까요?'를 감춰요
    'h3:has(+.sSegment [data-op^="reply:"])','.sSegment:has([data-op^="reply:"])','.sSegment:has([data-op^="reply:"])+.sRow'],                                            // 방송-14 · 16 · 17. 처음 방송 켜기(#muFirst)는 ui/support.js 가 봇의 처음 안내로 바꿔요
  edit:['#editLive'],                                          // 방송-18
  viewer:['#v13'],                                             // 방송-01~08
  mixer:['#checkMix'],
  capture:['#v13 #vSnap','#recDetail section:has(>#recScenes)'], // 방송-09 · 박제한 장면
  backgrounds:['.letter+.acts [data-do^="show:"]'],            // 편지를 방송 화면에 띄우기
  recording:['#recordingError','#airReplay','#toReplay','[data-keep]'], // 방송-44 · 기록-12
  spoon:['#boost','#spoonAim','#quizBox','#luckyBox','#myItems'], // 방송-13 · 스푼-01~04
  moderate:['.personDialog [data-slot=manager]','.personDialog [data-slot=banChat]','.personDialog [data-slot=block]'], // 채팅-14~16
  profile:['.personDialog .personProfile'],                    // 채팅-12
  guard:['#signal','.pcPanel .pcVitals'],                      // 종료-01~15 · 방송-43
  bossCast:['.bossNotice'],                                    // 보스-01 · 02
  voice:['.psCard[data-kind=voice]'],                         // 포인트 상점 › 넣을 것 고르기의 목소리 변조
  botImport:['[data-do=botLinks]'],                            // 청취자 › 먼치킨 봇 기록 잇기
  // 먼치킨 모바일에서만 빼는 칸(기능표에서 봇은 두고 모바일만 '뺌'인 줄). look.has.mobile 이 참일 때만 감춰요.
  mobile:[
    '[data-op="section:1"]','[data-op="section:2"]','[data-op="section:3"]',  // 소리 · 단축키 · 휴대폰 연결(설정-16 · 21 · 22 · 27 · 28)
    '[data-op="section:4"]','.sRail h3:has(+[data-op="section:3"])',         // 데이터와 백업 칸 전체와, 두 칸이 모두 빠져 혼자 남는 제목 ‘기기와 기록’
    '.moveNav [data-do=audio]','.moveNav [data-do=hotkeys]','.moveNav [data-do=phone]',
    '#pcShortcut','.sRow:has(>[data-op=performance])',                        // 설정-30 · 사양-01~03
    '.sRow:has(>[data-op=tools])','.sRow:has(>[data-op=easeChat])',           // 설정-38 · 채팅-03 · 17~22
    '#moveHere','.sRow:has(>[data-op=import])','.sRow:has(>[data-op=reimport])','.sRow:has(>[data-op=export])',  // 설정-11 · 12 · 14 · 가져오기-01 · 03 · 18
    '.sRow:has([data-op=backup])','.sRow:has(>[data-op=vault])',              // 설정-15 · 43 · 기록보관-01 · 02
    '.moveRow:has(>[data-do=find])','.moveRow:has(>[data-do=return])','.moveGroup:has([data-do=save])','h3:has(+.moveGroup [data-do=save])',
    'dialog.recordGuide','.muUpdateBar','.sNews [data-install]',              // 기록안내-01 · 업데이트-01~03
    '#chat .chatTitle','#searchChat','#chatOptions','#chatAll','#chatSaved','#log','#chatSavedPane','#jump','#sendStatus','#quickLines','#chat .compose',  // 채팅-01~11 · 24
    '#editJobs','[data-job=sfx]','#songPause',                                // 방송-29 · 22 · 35
    '.botItem[data-page=effects]','.botAudio','.soundGrid','.botVoice','#tts-tools', // 봇-30 · 봇말-05 · 29~37
    '.pDialog [data-act=deck]','.pDialog [data-act=tools]','.pField:has(>[name=music])', // 놀이-09 · 11 · 도구-01 · 03 · 08~11
    '[data-act^="retry:"]','[data-act^="other:"]','.glass.other','.sound[title="소리 크기"]',  // 놀이-신청곡-08 · 09
    '.stgSwitch:has(>[data-field=ytAuto])','.stgSwitch:has(>[data-field=ytLevel])',
    '.recTransport','.recFilter select'                                       // 기록-08 · 09
  ]
};
// 칸이 빠진 자리에 구멍이 나지 않게 남은 칸을 넓혀요.
const REFLOW={
  viewer:'.liveGrid{grid-template-columns:minmax(0,1fr) clamp(380px,35vw,500px)!important}',
  mixer:'body:has(#onAir){--bar:0px!important}#onAir{--bar:0px!important;padding-bottom:18px!important}'
};
// 기능 → 전체 메뉴와 챗봇에서 뺄 이름
export const MENUS={
  air:['방송제목','방송주제','공개범위','방송태그','방송공지','송출프리셋','방송 시작','방송 종료','방송 시작이 안 돼요','처음 시작하기',
    '작성 중인 방송 복구','설정 결과 미리보기'],
  viewer:['시청 계정','계정과 부계정'],
  mixer:['마이크 테스트','PC 음악이 안 들려요','마이크가 안 들려요','소리가 끊겨요','소리가 두 번 들려요','목소리 효과','방송 중 음소거','소리 전체 점검','방송모드',
    '음소거 깜빡 방지','자리 비움','마이크 변경 보호','방송 소리 미리 듣기','누르는 동안 마이크 끄기'],
  backgrounds:['배경사진','방송 배경 슬라이드'],
  recording:[look.name+'녹방','자동 리방','녹방 저장 공간'],
  call:['라콜 방송'],
  content:['콘텐츠 방송'],
  spoon:['스푼목표','스푼투표함','사연함'],
  moderate:['스푼매니저','스푼 매니저 해제','매니저 차이'],
  guard:['방송 끝내기 전 확인','종료 예약','초경량 방송 화면','끊김 원인과 해결 방법','방송 건강 보고서','기능별 사용량과 줄이는 방법'],
  voice:['목소리 변조 팔기'],
  greetKinds:['첫방문인사','재방문인사','단골인사','플랜감사'],
  catchmind:['캐치마인드'],
  mobile:['소리','단축키','휴대폰 연결','휴대폰 리모컨','먼치킨 모바일','PC 사양 설정','유용한도구','바로버튼판','외부음악','기록 서버 보관','채팅 다시보기',
    '효과음','효과음 상점','입장 효과음','입장 효과음 간격','산 뒤 채팅 알림','후원 글 읽기','글 읽기 목소리','목소리 변조 팔기','타이머 알림 소리',
    '기록 가져오기','업데이트 실패','중요한 채팅 보관','채팅 단어 강조','채팅이 몰릴 때 반복 줄이기','자주 쓰는 채팅',
    '데이터와 백업','읽은 위치 표시','입장할 때 청취자 메모 보기','후원 리액션 관리',
    '바로 버튼 키 바꾸기','자동 백업 보관','지금 화면 따로 띄우기','미니 바','뒤가 비치는 창 켜고 끄기','창 장면 열기']
};
// 이 제품에 없는 것. mobile 은 거꾸로예요: PC 에는 아예 없고, 휴대폰 화면에서 look.has.mobile=true 일 때만 감춰요.
export const missing=[...Object.keys(has).filter(k=>k!=='mobile'&&!has[k]),...(has.mobile===true?['mobile']:[])];
const away=new Set(missing.flatMap(k=>MENUS[k]||[]));
/** 전체 메뉴 · 챗봇에 이 이름을 보여도 되나 */
export const offered=name=>!away.has(name);

// 이용권 설명처럼 쉼표로 늘어놓은 글에서 없는 기능의 낱말만 빼요.
const WORDS={'PC 송출':'air','라이브콜':'call','배경 슬라이드':'backgrounds','목소리 효과':'mixer','PC 음악 제어':'mixer','직접 박제':'capture','자동 박제':'capture',
  '청취자 변조':'voice','자동 리방':'recording',[look.name+' 녹방']:'recording','방문별·지정 인사':'greetKinds'};
export const listed=text=>text.split(', ').filter(w=>!WORDS[w]||has[WORDS[w]]).join(', ');

/** 켤 때 한 번. 이름이 무무와 다르면 먼저 그려진 창 제목 · 아이콘 · 챗봇 단추도 갈아입혀요. */
export function dress(doc=document){
  if(doc.title!==look.title)doc.title=look.title;
  const icon=doc.querySelector('link[rel=icon]');
  if(icon&&icon.getAttribute('href')!==look.icon)icon.setAttribute('href',look.icon);
  const bot=doc.querySelector('#muChatbot');
  if(bot&&bot.title!==look.chatbot){
    bot.title=look.chatbot;bot.querySelector('img').src=look.art.face;bot.lastChild.textContent=look.chatbot;
  }
  if(!missing.length)return;
  const hide=missing.flatMap(k=>PARTS[k]||[]);
  // 자리마다 따로 적어요: 한 줄로 묶으면 :has 를 모르는 오래된 휴대폰에서 나머지까지 안 감춰져요.
  const css=hide.map(s=>s+'{display:none!important}').join('')+missing.map(k=>REFLOW[k]||'').join('');
  const style=doc.createElement('style');style.id='lookParts';style.textContent=css;doc.head.append(style);
}
