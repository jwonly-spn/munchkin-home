// 봇 기능 화면 목록(방송 관리 창). key = 페이지 이름, feature = 엔진 쪽 기능 이름(/api/bot/f/<feature>/…, 상황판 data.features[feature]).
// 화면 파일은 public 바로 아래에 둔다(서버가 그 자리 파일만 내준다). 각 파일: render(ctx),
// 있으면 boardWidget(el,data,ctx)(상황판 "진행 중" 줄 — 진행 중인 이벤트만) · boardNotice(data)(기다리는 일 알림 {text,page,action}).
// render 의 ctx.changed()·ctx.saved(): 저장하지 않은 변경이 생기면 changed, 저장하거나 버리면 saved → 다른 화면으로 갈 때 방송 관리 창이 묻는다.
// 켜고 끄는 단추는 누르면 바로 저장한다(모든 기능 화면이 같은 규칙). 공용 "채팅 명령어 안내" 표는 기능 화면에 붙이지 않는다(화면마다 명령어 칸이 있다).
// '감사인사'(thanks) 페이지가 이미 있어서 후원 감사 목록의 페이지 이름은 thanklist 다.
// group = 왼쪽 메뉴 묶음(shell-search.js MENU_GROUPS 와 같은 열쇠): operate 방송 중 · fun 콘텐츠 · voice 인사·소리 · listeners 청취자 · settings 설정 · kiugi 키우기.
// 2026-11-05: 게임·이벤트 묶음(미니게임·OX·럭키 드로우·하트 게이지·팀대항전·경매·효과음 상점·냥스피)은 방송 중 → 콘텐츠, 매니저 명령은 봇 설정 → 설정.
// 키우기(kiugi)는 2026-11-05 부터 자기 묶음 하나(메뉴 이름은 늘 "키우기" — 예전처럼 캐릭터 이름을 따르지 않는다). 추억앨범(album)은 엔진 기능이 아니라 창 화면(album-ui.js)이라 여기 없다.
import * as board from './board-ui.js';
import * as thanks from './thanks-ui.js';
import * as people from './people-ui.js';
import * as report from './report-ui.js';
import * as songs from './songs-ui.js';
import * as managers from './managers-ui.js';
import * as games from './games-ui.js';
import * as ox from './ox-ui.js';
import * as balance from './balance-ui.js';
import * as lucky from './lucky-ui.js';
import * as gauge from './gauge-ui.js';
import * as teams from './teams-ui.js';
import * as shop from './shop-ui.js';
import * as auction from './auction-ui.js';
import * as soundshop from './soundshop-ui.js';
import * as stock from './stock-ui.js';
import * as life from './life-ui.js';
import * as kiugi from './kiugi-ui.js';
import * as mood from './mood-ui.js';
import * as firstboard from './firstboard-ui.js';
import * as sticker from './sticker-ui.js';
import * as reactions from './reaction-log-ui.js';
import * as playroom from './playroom-ui.js';
import * as flows from './flows-ui.js';
import * as mkshop from './mkshop-ui.js';
import * as pick from './pick-ui.js';
import * as battle from './battle-ui.js';
import * as subscriber from './subscriber-ui.js';
import * as tone from './tone-ui.js';

export const FEATURE_PAGES=Object.freeze([
 {key:'board',feature:'board',name:'방송 상황판',group:'operate',module:board},
 {key:'thanklist',feature:'thanks',name:'후원 감사 목록',group:'operate',module:thanks},
 {key:'report',feature:'report',name:'방송 요약 리포트',group:'operate',module:report},
 {key:'songs',feature:'songs',name:'신청곡',group:'operate',module:songs},
 {key:'people',feature:'people',name:'청취자 카드',group:'listeners',module:people},
 // 상점(포인트로 사기)은 2026-10-23 껐고 2026-11-05 뺐다 — 이 화면은 메뉴판 신청 목록만(방송 상황판 묶음의 탭)
 {key:'shop',feature:'shop',name:'메뉴판 신청',group:'operate',module:shop},
 {key:'games',feature:'games',name:'미니게임',group:'fun',module:games},
 // OX 서바이벌(2026-10-22): 게임·이벤트 묶음의 탭(미니게임 바로 뒤)
 {key:'ox',feature:'ox',name:'OX 서바이벌',group:'fun',module:ox},
 // 밸런스 게임(2026-11-14): 게임·이벤트 묶음의 탭(OX 서바이벌 바로 뒤)
 {key:'balance',feature:'balance',name:'밸런스 게임',group:'fun',module:balance},
 // 럭키 드로우(2026-10-25): 게임·이벤트 묶음의 탭(OX 서바이벌 바로 뒤)
 {key:'lucky',feature:'lucky',name:'럭키 드로우',group:'fun',module:lucky},
 {key:'gauge',feature:'gauge',name:'하트 게이지',group:'fun',module:gauge},
 {key:'teams',feature:'teams',name:'팀대항전',group:'fun',module:teams},
 {key:'auction',feature:'auction',name:'경매',group:'fun',module:auction},
 // 방송 분위기(2026-10-22): 숫자 돌파 축하 · 방송 시간 · 웃음 카운터 · 금지어 — 메뉴 한 줄, 화면 안에 탭 넷
 {key:'mood',feature:'mood',name:'방송 분위기',group:'operate',module:mood},
 {key:'soundshop',feature:'soundshop',name:'효과음 상점',group:'fun',module:soundshop},
 // 냥스피(2026-10-22): 게임·이벤트 묶음의 마지막 탭
 {key:'stock',feature:'stock',name:'냥스피',group:'fun',module:stock},
 // 인생게임(2026-11-28): 게임·이벤트 묶음의 탭(냥스피 바로 뒤) — 플리방송에서 청취자가 채팅으로 일하고 승진하는 게임(처음엔 꺼짐)
 {key:'life',feature:'life',name:'인생게임',group:'fun',module:life},
 {key:'managers',feature:'managers',name:'매니저 명령',group:'settings',module:managers},
 {key:'kiugi',feature:'kiugi',name:'키우기',group:'kiugi',module:kiugi},
 // 최초 박제판(2026-10-27): 콘텐츠 묶음 — 시즌마다 박제판을 만들고 방송 중에 이름을 적는다
 {key:'firstboard',feature:'firstboard',name:'최초 박제판',group:'fun',module:firstboard},
 // 2026-12-09 스티커 앨범·스티커별 보상(sticker-ui.js) — 최초 박제판 옆
 {key:'sticker',feature:'sticker',name:'스티커 앨범',group:'fun',module:sticker},
 // 자동화(2026-12-12 대격변 묶음 5 블록 조립 자동화 — flows-ui.js): "이럴 때 → 이렇게" 카드 · 흩어진 스티커 보상·반복 문구·인사도 한 화면에
 {key:'diagnosis',feature:'diagnosis',name:'봇 반응 진단',group:'operate',module:reactions},
 {key:'playroom',feature:'playroom',name:'방송 놀이',group:'fun',module:playroom},
 {key:'flows',feature:'flows',name:'자동화',group:'fun',module:flows},
 // 먼치킨 가게(2026-12-12 대격변 묶음 5 — mkshop-ui.js): DJ끼리 테마·배치·효과음·내 명령어·자동화 묶음 나누기(서버 스위치가 꺼져 있으면 "곧 열려요")
 {key:'mkshop',feature:'mkshop',name:'먼치킨 가게',group:'fun',module:mkshop},
 // 뽑기판(2026-11-10): 콘텐츠 묶음 — 9~100칸 판을 만들어 청취자가 !뽑기 번호로 연다(추억앨범이 이어진 먼치킨은 앨범에도 실시간으로)
 {key:'pick',feature:'pick',name:'뽑기판',group:'fun',module:pick},
 // 방 대항전(2026-11-06): 콘텐츠 묶음 — 다른 먼치킨 방과 가위바위보(봇 프로그램만 — manager.js BOT_ONLY_PAGES)
 {key:'battle',feature:'battle',name:'방 대항전',group:'fun',module:battle},
 // 구독자 혜택(2026-11-07): 인사·소리 묶음 끝 — 구독 단계마다 입장 인사·하루 첫 입장 보상(명령어 없음)
 {key:'subscriber',feature:'subscriber',name:'구독자 혜택',group:'voice',module:subscriber},
 // 봇 말투(2026-11-14): 설정 묶음 — 모든 봇 채팅에 말투(기본·귀엽게·담백하게·반말)·낱말 바꾸기 + DJ 가 쓴 봇 글 한곳에서 보기
 {key:'tone',feature:'tone',name:'봇 말투',group:'settings',module:tone}
]);
export const FEATURE_PAGE_MAP=Object.freeze(Object.fromEntries(FEATURE_PAGES.map(p=>[p.key,p])));
// 청취자 카드는 상황판 등 여러 화면에서 연다.
export const openListenerCard=(...args)=>people.openListenerCard(...args);
