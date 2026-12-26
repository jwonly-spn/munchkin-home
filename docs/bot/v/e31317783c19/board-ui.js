import {startCountdown} from './game-start.js';
// 방송 상황판 화면(방송 관리 창 'board', 송출 창의 '📋 상황판' 단추로도 열린다. 봇 프로그램은 기록이 있고 스푼 API 봇이 켜져 있으면 이 화면으로 시작한다).
// 방송 중: 숫자 세 개 한 줄(지금 청취자·하트·후원) → 진행 중인 이벤트(두 줄 안쪽) → 놓친 질문(있을 때만, 두 개까지) → 바로 시작 단추 한 줄
//  → (기다리는 일 알림 한 줄) → 방금 들어온 사람 · 후원 감사 두 칸.
// 더 보기: 방에 있는 사람·방금 나간 사람·후원 순위·청취자 흐름·연결 자세히. 설정: 봇 인사·감사 문구.
// 2026-10-08 스푼 다섯 번째 답변: 방금 들어온 사람을 처음·오랜만·단골로 가르지 않고, 사람마다 머문 시간·오늘의 MVP 칸도 두지 않는다.
// 화면이 보이는 동안만 1초(더 보기는 2초)마다 새로 받는다(2026-10-08: 들어온·나간 사람을 2~3초 안에 — 엔진 안에서만 묻고 스푼 호출은 늘지 않는다). 같은 것을 받으면 화면을 건드리지 않는다(board-kit.js 의 paintList·morph).
// 두 번 연달아 받지 못하면 숫자를 흐리게 하고 시계를 멈춘 뒤 한 문장으로 알린다. 이름과 숫자는 이 PC 안에서만 쓴다.
// ctx = {root,api,escape,num,head,toast,isCurrent,navigate,openListenerCard}
//
// 다른 기능 화면 파일(feature-pages.js 의 module)이 상황판에 내놓는 세 가지:
//  · boardWidget(el,data,ctx) → "진행 중" 줄의 칸 하나. 지금 진행 중인 이벤트(신청곡 대기열·게임 판·하트 게이지·팀전·경매)만 그리고,
//    없으면 el 을 비우고 false. 칸의 테두리·바탕과 그 화면을 여는 '›' 단추는 상황판(.jb-run)이 그린다 — 칸 안에는 테두리 있는 상자를 또 두지 않는다.
//  · boardNotice(data) → DJ를 기다리는 일(메뉴판 신청, 기록 삭제 요청 등)의 알림 {text, page, action?} 하나(또는 그 배열), 없으면 null.
//    text = 짧은 한 문장(글자 그대로 넣는다, HTML 아님), page = 누르면 열 화면 이름(FEATURE_PAGES 의 key), action = 단추 글(없으면 '보기').
//    상황판이 "놓친 질문"과 같은 모양의 알림 줄 하나로 모아 보여 준다. 진행 중 줄에는 넣지 않는다.
//  · boardStarts(data,scope) → 켜 두었지만 지금은 하고 있지 않은 것을 상황판에서 바로 시작하는 단추 [{key,label,ask?,run(ctx)}], 없으면 [].
//    scope = 상황판 한 번에 받기의 scope({ready,running}). run 은 시작하고 알림 글을 돌려준다(못 하면 오류). 두 번 눌러야 시작한다.
//    시작 단추일 뿐이다 — 할 일을 모아 보여 주는 목록이 아니다.
import {savedText} from './where-saved.js';
import {ensureStyles,ago,duration,clock,paintList,keyboardIn,pressNow,poller,morph,ENGINE_DOWN_TEXT,PAUSED_TEXT,unreachable,resumeBot} from './board-kit.js';
import {boardWidget as thanksWidget,canSendByBot} from './thanks-ui.js';
import {onKeyAction} from './keymap.js';
import {focusStore,paintStar,refreshStars,personTags,normName,starPerson,dropErased} from './focused-chat.js';
import {MANAGER_NOTE} from './manager-note.js';
import {lidHtml} from './listener-id.js';
import {BUILTIN_CELLS,FEATURE_CELLS,SIZES,SIZE_LABEL,SCENE_MAX,SCENE_NAME_MAX,cellName,isCell,presetScene,defaultLayout,newSceneId,moveCard,
 GRID_COLS,WIDTH_MIN,WIDTH_MAX,HEIGHT_MIN,HEIGHT_MAX,HEIGHT_STEP,SIZE_COLS,hasBox,cardWidth,cardHeight,copyCard,withBox,boxText,packCards,dropIndex} from './board-scenes.js';
// 차분한 화면(2026-11-07 — 긴 안내는 ⓘ, 자주 안 보는 것은 접는 칸): calm-ui.js · 모양은 calm.css + calm-onair.css
import {tipHtml,foldHtml,wireCalm,enterKey} from './calm-ui.js';
// 상황판 탭 한 줄(2026-11-17 UI 검토 B1): 방송 중 · 더 보기 · 신청곡 · 후원 감사 · 메뉴판 신청 · 설정 — 같은 묶음 화면 위 탭 줄(manager.js)과 같은 줄
import {BOARD_TABS,boardRow,PAGE_FAMILIES,simpleTabs} from './shell-search.js';
import {exampleLine} from './phrase-example.js';
// 화이트 갤러리 무대(2026-11-19 — 봇 프로그램만): 상황판을 열면 알림 하나만 크게 보이는 무대가 먼저, 지금의 탭·칸 줄은 [목록 n ›] 안에 그대로
import {mountStage,STRIP_SHOWN} from './board-stage-ui.js';
import {boardProblem,runningGames} from './board-moment.js';
import {pcEffects} from './pc-mode.js';
import {cardActLater,UNDO_TEXT} from './undo-band.js';

const TABS=BOARD_TABS;
// 상황판을 열 때의 탭(2026-11-17 B1 — 예전에는 마지막에 본 탭(localStorage 'jun-board-tab')을 열어서, 설정을 고치고 나간 뒤 방송 중에 다시 열면
//  숫자·질문 대신 설정 칸이 먼저 나왔다): 늘 '방송 중'. 같은 묶음 화면 위 탭 줄의 [더 보기]·[설정]을 눌러 온 때만 그 탭(openBoardTab — 한 번만 쓴다).
let pendingTab=null;
// 새로 받는 간격(ms): 상황판(라이브) 탭은 PC 모드를 따른다(최고·균형 1초 · 가벼움·초경량 2초 — pc-mode.js). 따로 띄운 창(solo)은 적어도 1.5초, 더 보기 탭은 2초.
export function boardPollMs({tab,solo=false,effects=pcEffects()}={}){const ms=Number(effects?.boardMs)||1000;return tab==='more'?2000:solo?Math.max(1500,ms):ms;}
export function openBoardTab(tab){pendingTab=TABS.some(t=>t[0]===tab)?tab:null;}
export function startTab({solo=false,requested=null}={}){return !solo&&TABS.some(t=>t[0]===requested)?requested:'live';}
// 상황판을 열 때의 보기(2026-11-19 화이트 갤러리): 봇 프로그램의 본 창은 '무대'(stage), 그 밖(통합판·칸 창)과 탭을 골라 온 때([더 보기]·[설정])는 예전 그대로 '목록'(list — 탭·칸 줄).
//  보기는 저장하지 않는다 — 창을 열면 늘 무대.
export function startView({solo=false,staged=false,requested=null}={}){return staged&&!solo&&!requested?'stage':'list';}
// 탭 한 줄 HTML: 상황판 안의 탭은 data-tab, 같은 묶음 화면은 data-family(누르면 그 화면). pages = 이 판에 있는 묶음 화면 [[열쇠,이름]…].
export function tabRowHtml(escape,pages,current='live'){
 return boardRow(pages).map(([k,l])=>k.startsWith('board:')?`<button type="button" data-tab="${escape(k.slice(6))}" aria-current="${k.slice(6)===current?'page':'false'}">${k==='board:settings'?'<i class="ui-gear" aria-hidden="true"></i>':''}${escape(l)}</button>`:`<button type="button" data-family="${escape(k)}">${escape(l)}</button>`).join('');
}
// 이 판에 있는 상황판 묶음 화면(메뉴에 그 화면 단추가 있는 것 · 간단 모드면 자주 쓰는 것만)
function familyPages(){
 if(typeof document==='undefined')return[];
 const has=k=>Boolean(document.querySelector(`#navigation [data-page="${k}"]`));
 return simpleTabs(PAGE_FAMILIES.board.pages.filter(([k])=>k!=='board'&&has(k)),'board',document.body?.dataset?.simple==='on');
}
// 방금 들어온 사람은 처음에 이만큼(나머지는 "n명 더 보기" — 2026-11-17 B3: 칸마다 스크롤 막대가 생기지 않게 높이를 묶는다)
export const JOINS_SHOWN=6;

// 진행 중 줄에 칸을 만들지 않는 화면: 상황판이 직접 그리는 것(상황판·후원 감사), 기다리는 일만 있는 것(청취자 카드·상점 — boardNotice 로 알림 줄에)
export const NOT_RUNNING=new Set(['board','thanklist','people','shop']);
const MODE={open:'스푼 연결 봇',web:'예전 방식 봇 (PC 방송)',phone:'휴대폰 방송 봇'};
const ENDPOINT={'GET /v1/live':'방송 정보','GET /v1/live/listeners':'청취자 목록','GET /v1/live/fans':'팬 목록','POST /v1/live/chat':'채팅 보내기','GET /v1/live/events':'실시간 알림'};
// (예전 'jun-board-tab' — 마지막에 본 탭을 기억하던 열쇠. 2026-11-17 B1 부터 읽지도 쓰지도 않는다: 상황판은 늘 '방송 중'으로 연다.)
// 스푼 API 봇 방송에서 입장 알림을 아직 못 받았을 때 "방금 들어온 사람" 칸 위의 한 줄(봇은 그동안 청취자 목록을 보고 입장 인사를 보낸다 — runtime.listJoins)
// 매니저 안내 두 문장(manager-note.js — 2026-10-20 여섯 곳을 하나로)
export const JOIN_LIST_HINT=MANAGER_NOTE;

// 다른 기능의 상황판 칸이 쓰는 한 줄 모양: 이름 · (막대) · 값
export function runLine(escape,{label,value,percent=null}){
 const p=Number(percent),bar=percent===null||percent===undefined||!Number.isFinite(p)?'':`<span class="jb-bar" aria-hidden="true"><span style="width:${Math.max(0,Math.min(100,p)).toFixed(1)}%"></span></span>`;
 return `<span class="jb-run-k">${escape(label)}</span>${bar}<span class="jb-run-v">${escape(value)}</span>`;
}
// ── 화면 조각(문서 없이 글만 만든다: 시험에서 그대로 확인) ──
// 지정 채팅 ☆ 단추(focused-chat.js). 글로만 그리고, 그린 뒤 refreshStars 가 지금 지정 상태로 칠한다(누르기는 상황판이 맡는다).
// tag 는 채팅 줄이 싣고 오는 고유닉(줄의 actualTag: 스푼의 지금 고유닉 또는 jl-번호)이어야 지정 채팅에 그 사람 채팅이 모인다(기록의 고유닉 tag 가 아니라).
export function starHtml(escape,tag,nickname,aka=[]){
 const tags=personTags({tag,aka});if(!tags.length)return '';
 return `<button type="button" class="fc-star" data-fc-tag="${escape(tags[0])}"${tags.length>1?` data-fc-aka="${escape(tags.slice(1).join(' '))}"`:''} data-fc-name="${escape(normName(nickname))}" aria-pressed="false" aria-label="지정 채팅에 넣기">☆</button>`;
}
// 상황판 줄(방금 들어온 사람·방에 있는 사람)의 ☆: 채팅이 오는 고유닉(actualTag), 모르면 기록의 고유닉
export const rowStar=(escape,p)=>starHtml(escape,p?.actualTag||p?.tag,p?.nickname);
// 기다리는 일 알림: 화면 파일들의 boardNotice(data) 를 모은다. → [{key,text,page,action}]
export function collectNotices(pages,features){
 const out=[];
 for(const p of Array.isArray(pages)?pages:[]){
  const fn=p?.module?.boardNotice;if(typeof fn!=='function')continue;
  const info=features?.[p.feature];if(info?.error)continue;
  let got;try{got=fn(info);}catch{continue;}
  for(const n of [].concat(got??[]))if(n&&typeof n.text==='string'&&n.text.trim()&&typeof n.page==='string'&&n.page)out.push({key:p.key,text:n.text.trim().slice(0,160),page:n.page,action:typeof n.action==='string'&&n.action.trim()?n.action.trim().slice(0,20):'보기'});
 }
 return out;
}
// 알림 줄 안쪽(없으면 빈 글): "놓친 질문"과 같은 모양, 한 줄에 글 하나 + 그 화면을 여는 단추
export function noticesHtml(escape,list){
 if(!Array.isArray(list)||!list.length)return '';
 return `<ul>${list.map(n=>`<li><span>${escape(n.text)}</span><button type="button" class="jb-link" data-notice="${escape(n.page)}">${escape(n.action)}</button></li>`).join('')}</ul>`;
}
// 방금 들어온 사람 한 줄: 이름(누르면 청취자 카드) · (☆) / jl 번호 · 시간 · [봇 인사] [인사함]. 처음·오랜만·단골 같은 띠는 붙이지 않는다(2026-10-08).
// 2026-11-07 차분한 화면: jl 번호를 시간과 같은 둘째 줄에 둔다(좁은 칸에서 이름 · jl · 시간이 세 줄로 쪼개지지 않게).
// 구독 단계 작은 띠(2026-11-07 구독자 혜택 — 엔진이 켰을 때만 plan 을 싣는다). 없으면 빈 글.
export function subPill(escape,p){const n=Number(p?.plan);return Number.isSafeInteger(n)&&n>0&&n<=9?`<span class="jb-pill jb-p-sub">구독 ${escape(String(n))}단계</span>`:'';}
export function joinRowHtml(escape,j,{fresh=false}={},greet=false,star=''){
 const meta=[`<span data-ago>${ago(j.ago)}</span>`,j.source==='list'?'목록에서 확인':'',j.botGreeted?'<span class="jb-botok">봇이 인사함</span>':j.greetedBy==='auto'?'채팅으로 인사함':''].filter(Boolean).join(' · ');
 return `<li class="jb-row${j.greeted?' jb-did':''}${fresh?' jb-in':''}" data-id="${escape(j.id)}"><div class="jb-main"><div class="jb-n"><button type="button" class="jb-name" data-card="${escape(j.tag)}" data-nick="${escape(j.nickname)}">${escape(j.nickname)}</button>${star}</div><div class="jb-c">${lidHtml(j.tag,{jl:j.actualTag,escape})}${subPill(escape,j)}<span class="jb-c-t">${meta}</span></div></div>`+
  // [봇 인사 보내기](봇이 채팅에 인사를 보내는 단추 — 테두리·종이비행기) · [인사함](내가 직접 인사했다는 회색 체크 표시 — 테두리 없음). 2026-11-17 B1: 둘이 같은 모양이라 헷갈렸다.
  `<div class="jb-acts">${greet&&!j.botGreeted?`<button type="button" class="jb-greet" data-greet="${escape(j.id)}" title="일반 인사 문구만 몇 초 뒤에 봇이 채팅에 보내요"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 3 10.5l7 2.5 2.5 7L21 3Zm-11 10 5-5"/></svg>봇 인사 보내기</button>`:''}<button type="button" class="jb-chk" aria-pressed="${j.greeted?'true':'false'}" data-greeted="${escape(j.id)}" data-did="인사했어요" aria-label="${escape(j.nickname)}님 인사함" title="내가 직접 인사했으면 표시해요">인사함</button></div></li>`;
}
// 놓친 질문 칸 안쪽(없으면 빈 글): 두 개까지만 보이고 나머지는 "질문 n개 더"(누르면 받은 만큼 모두 — all)
export const QUESTIONS_SHOWN=2;
export function questionsHtml(escape,num,b,{all=false}={}){
 const list=Array.isArray(b?.questions)?b.questions:[];if(!list.length)return '';
 const shown=all?list:list.slice(0,QUESTIONS_SHOWN),total=Math.max(Number(b.questionCount)||0,list.length),more=total-shown.length;
 const tail=more>0?(shown.length<list.length?`<button type="button" class="jb-link jb-qmore" data-qmore="all">질문 ${num(more)}개 더</button>`:`<p class="jb-sub">질문 ${num(more)}개 더 있어요.</p>`):all&&list.length>QUESTIONS_SHOWN?'<button type="button" class="jb-link jb-qmore" data-qmore="less">접기</button>':'';
 return `<ul>${shown.map(q=>`<li data-id="${escape(q.id)}"><span class="jb-pill jb-p-q">놓친 질문</span><span><b>${escape(q.nickname)}</b> “${escape(q.text)}” <small>${ago(q.ago)}</small></span><button type="button" class="jb-chk" aria-pressed="false" data-answered="${escape(q.id)}" aria-label="${escape(q.nickname)}님 질문 답함">답함</button><button type="button" class="jb-link" data-dismiss="${escape(q.id)}" aria-label="${escape(q.nickname)}님 질문 지우기">지우기</button></li>`).join('')}</ul>${tail}`;
}
// ── 화이트 갤러리 목록 보기(2026-11-19 작업 6 — 봇 프로그램의 본 창만. 문서 없이 글만 만든다: 시험이 그대로 확인) ──
// 칸 제목 한 줄: 이름 + (수). 질문·기다리는 일 칸처럼 예전에 제목이 없던 칸에 붙인다.
export const listHead=(escape,title,count='')=>`<div class="jb-sec-head wg-h"><h2>${escape(title)}${count!==''&&count!==null&&count!==undefined?` <span class="jb-count">${escape(String(count))}</span>`:''}</h2></div>`;
// 질문 칸: 제목 "질문 n" + 줄들. 없으면 조용한 한 줄(칸 자리가 생겼다 없어졌다 하지 않게).
export function listQuestionsHtml(escape,num,b,body){
 const n=Math.max(Number(b?.questionCount)||0,Array.isArray(b?.questions)?b.questions.length:0);
 // 줄 끝 차례는 보이는 대로 [지우기] → [답함](누르는 차례 = 보이는 차례). 통합판의 questionsHtml 은 예전 차례 그대로.
 const rows=String(body||'').replace(/(<button type="button" class="jb-chk"[^>]*data-answered=[^>]*>답함<\/button>)(<button type="button" class="jb-link"[^>]*data-dismiss=[^>]*>지우기<\/button>)/g,'$2$1');
 return listHead(escape,'질문',n?num(n):'')+(rows||'<p class="wg-quiet">놓친 질문이 없어요</p>');
}
// 숫자 줄 옆 짧은 글: "최고 31 · 누적 58" / "1분 동안 +20" / "후원한 사람 3명". 숫자만 먹색(<b>), 이름은 덧글 색.
export function listHints(num,b){
 const l=b?.listeners||{},t=b?.totals||{},kv=(k,v,title='')=>`<span${title?` title="${title}"`:''}>${k}<b>${v}</b></span>`;
 return{
  listeners:(l.peak?kv('최고',num(l.peak)):'')+(l.spoonTotal!==null&&l.spoonTotal!==undefined?kv('누적',num(l.spoonTotal),'스푼이 센 누적 청취자'):'')+(t.follow?kv('새 팔로우','+'+num(t.follow),'이번 방송에서 새로 팔로우한 사람(먼치킨이 매니저일 때 셈)'):''),
  hearts:kv('1분 동안','+'+num(t.heartsLastMin),'최근 1분 동안 받은 하트')+(t.paidHeart?kv('하트지원',num(t.paidHeart)+'개',`하트지원(유료 하트) ${num(t.paidHeart)}개 포함`):''),
  spoon:t.donors?kv('후원한 사람',num(t.donors)+'명'):'<span>아직 없어요</span>'
 };
}
// 방금 들어온 사람 제목 오른쪽 글: "10분 동안 12명" + (청취자가 5분 전보다 +3명 · −2명 — 예전 숫자 칸의 ▲▼)
export function joinsMeta(num,b){
 const n=Number(b?.joinCounts?.all)||0,d=b?.listeners?.delta5m;
 const delta=d===null||d===undefined||!Number(d)?'':`<span title="청취자가 5분 전보다 ${num(Math.abs(d))}명 ${d>0?'늘었어요':'줄었어요'}">5분 전보다 <b>${d>0?'+':'−'}${num(Math.abs(d))}명</b></span>`;
 return `<span>10분 동안 <b>${num(n)}명</b></span>${delta}`;
}
// 윗줄 오른쪽: 장면 ▾ · [칸 고르기](= 설정 탭 "화면 배치"의 장면 고르기 · [칸 고르기]와 같은 표시 data-scene · data-edit — 같은 듣개가 받는다)
export function sceneTopHtml(escape,layout){
 const list=Array.isArray(layout?.scenes)?layout.scenes:[],cur=list.find(s=>s.id===layout?.current)||list[0];
 return `<label class="wg-scene"><span>장면</span><select data-scene aria-label="장면 고르기">${list.map(s=>`<option value="${escape(s.id)}"${s.id===cur?.id?' selected':''}>${escape(s.name)}</option>`).join('')}</select></label>`
  +'<button type="button" class="wg-tool" data-edit title="이 장면에 띄울 칸과 크기·차례를 골라요"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M9.5 9.5v10"/></svg>칸 고르기</button>';
}
// 연결 상태 한 줄 + 단추 둘. b = 상황판의 features.board, chips = 윗줄 칩이 지금 보이는 상태 {sound:{state,text}, studio:{state,text}}(없으면 그 낱말을 뺀다 — 새로 묻지 않는다).
//  정상: ● 모두 정상 + 확인된 것들(봇 · 입장 알림 · 매니저 · 소리 · 송출) / 문제: ● 그 문제 글 / 방송 전·쉬는 중: ○ 그 글
//  status = {down?: 엔진이 답하지 않을 때의 글, error?: 상황판을 불러오지 못한 까닭} — 있으면 "모두 정상"이라고 하지 않는다(지난 응답의 정상 낱말도 적지 않는다).
export function connHtml(escape,b,chips={},status={}){
 const link=b?.link||{},ok=[],bad=[],stale=status?.down||status?.error;
 if(stale)bad.push(String(stale));
 else if(link.state==='warn'||link.state==='error')bad.push(String(link.message||'연결을 확인해 주세요.'));else if(link.state==='ok')ok.push('봇');
 if(!stale&&link.state==='ok'&&link.mode==='open'&&link.joinSeen===true)ok.push('입장 알림','매니저');
 const s=chips?.sound;if(!stale&&(s?.state==='ok'||s?.state==='play'))ok.push('소리');else if(s?.state==='warn'||s?.state==='bad')bad.push(String(s.text||'소리를 확인해 주세요.'));
 const st=chips?.studio;if(!stale&&(st?.state==='on'||st?.state==='live'))ok.push('송출');
 const tone=bad.length?'warn':link.state==='ok'?'ok':'idle',title=bad.length?bad[0]:link.state==='ok'?'모두 정상':String(link.message||'확인하고 있어요');
 const sub=[...bad.slice(1),ok.join(' · ')].filter(Boolean).join(' · ');
 return listHead(escape,'연결 상태')+`<p class="wg-conn-line" data-tone="${tone}"><i aria-hidden="true"></i><span>${escape(title)}</span>${sub?`<span class="wg-conn-sub">${escape(sub)}</span>`:''}</p>`
  +'<div class="wg-conn-acts"><button type="button" class="jb-ghost jb-sm" data-regrade title="스푼 연결을 다시 맺어요"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/></svg>다시 연결</button><button type="button" class="jb-ghost jb-sm" data-notice="sound" title="효과음·TTS 화면에서 못 튼 소리를 봐요">놓친 소리 보기</button></div>';
}
// 바로 시작 단추: 화면 파일들의 boardStarts(data,scope) 를 모은다. → [{id:'games:chosung',page,label,ask,run}]
export function collectStarts(pages,data){
 const out=[],scope=data?.scope||{};
 for(const p of Array.isArray(pages)?pages:[]){
  if(scope.lockedPages?.includes(p?.key))continue;
  const fn=p?.module?.boardStarts;if(typeof fn!=='function')continue;
  const info=data?.features?.[p.feature];if(!info||info.error)continue;
  let got;try{got=fn(info,scope);}catch{continue;}
  for(const s of [].concat(got??[]))if(s&&typeof s.key==='string'&&s.key&&typeof s.label==='string'&&s.label.trim()&&typeof s.run==='function')out.push({id:`${p.key}:${s.key}`,page:p.key,label:s.label.trim().slice(0,20),ask:typeof s.ask==='string'&&s.ask.trim()?s.ask.trim().slice(0,60):'한 번 더 누르면 시작해요',run:s.run});
 }
 return out;
}
// 대기 때의 바로 시작 줄([{id,label}] — 이름과 자리만, 누르는 일은 없다): 지금 하는 게임이 없다고 치고 collectStarts 를 부른다.
// 화이트 갤러리 무대의 아래 줄이 게임 중에도(게임 도중에 상황판을 열어도) 대기 때와 같은 단추를 같은 자리에 그리는 데 쓴다 —
// 진행 중인 것은 눌린 모양, 지금 시작할 수 없는 것은 흐리게(board-stage-ui.js stripItems). 엔진에 묻지 않고 받은 자료만 고쳐 본다.
export function idleCatalog(pages,data){
 const f=data?.features;if(!f||typeof f!=='object')return[];
 const calm={};
 for(const [k,v] of Object.entries(f)){
  if(!v||typeof v!=='object'||v.error){calm[k]=v;continue;}
  // 진행 중이면 엔진이 시작 정보(start)를 안 주는 기능도 있다(하트 게이지·팀전) — 하고 있으니 켜 둔 것이다
  const start=v.start&&typeof v.start==='object'?{...v.start,busy:false}:v.active?{enabled:true}:null;
  calm[k]={...v,...('active' in v?{active:typeof v.active==='boolean'?false:null}:{}),...(start?{start}:{})};
  if(k==='pick'&&v.board?.state==='live')calm[k].board={...v.board,state:'ready'};
 }
 return collectStarts(pages,{...data,features:calm}).map(s=>({id:s.id,label:s.label}));
}
// 바로 시작 줄 안쪽(없으면 빈 글). 단추 글은 글자 그대로 넣는다.
export function startsHtml(escape,list){
 if(!Array.isArray(list)||!list.length)return '';
 return `<span class="jb-starts-k">바로 시작</span>${list.map(s=>`<button type="button" class="jb-start" data-start="${escape(s.id)}">${escape(s.label)}</button>`).join('')}`;
}
// 숫자 칸 옆의 짧은 글(문서 없이 글만 만든다)
export function numberHints(num,b){
 const l=b?.listeners||{},t=b?.totals||{};
 const delta=l.delta5m===null||l.delta5m===undefined?'':l.delta5m>0?`<span class="jb-up" title="5분 전보다 ${num(l.delta5m)}명 늘었어요">▲ ${num(l.delta5m)}</span>`:l.delta5m<0?`<span class="jb-down" title="5분 전보다 ${num(-l.delta5m)}명 줄었어요">▼ ${num(-l.delta5m)}</span>`:'';
 const first=[delta,l.peak?`최고 ${num(l.peak)}`:''].filter(Boolean).join(' · ');
 return{
  // 새 팔로우(2026-10-22 — 스푼 API 봇, 방송마다 사람마다 첫 팔로우 · 먼치킨이 매니저일 때만): 있을 때만
  listeners:(first?`<span>${first}</span>`:'')+(l.spoonTotal!==null&&l.spoonTotal!==undefined?`<span title="스푼이 센 누적 청취자">누적 ${num(l.spoonTotal)}</span>`:'')+(t.follow?`<span title="이번 방송에서 새로 팔로우한 사람(먼치킨이 매니저일 때 셈)">새 팔로우 <span class="jb-up">+${num(t.follow)}</span></span>`:''),
  hearts:`<span title="최근 1분 동안 받은 하트">1분 <span class="jb-up">+${num(t.heartsLastMin)}</span></span>`+(t.paidHeart?`<span title="하트지원(유료 하트) ${num(t.paidHeart)}개 포함">지원 ${num(t.paidHeart)}</span>`:''),
  spoon:t.donors?`<span>후원 ${num(t.donors)}명</span>`:'<span>아직 없어요</span>'
 };
}
// 숫자 칸 짧은 글을 한 줄 글로(숫자 칸 title — 낮은 창·좁은 칸 창에서 짧은 글이 말줄임으로 잘려도 마우스를 올리면 다 보인다, 2026-11-17 최종 검토)
export function hintTitle(box){try{return [...(box?.children||[])].map(c=>String(c.textContent||'').trim()).filter(Boolean).join(' · ');}catch{return'';}}
// 방금 나간 사람: 언제 나갔는지만(머문 시간은 보여 주지 않는다 — 2026-10-08)
export function leaveText(l){return `${ago(l?.ago)} 나감`;}
// 연결 자세히(더 보기). now 는 시험에서 정할 수 있다.
export function linkRowsHtml(escape,num,m,now=Date.now()){
 const l=m?.link||{},rows=[['봇',MODE[l.mode]||'확인 중'],['상태',l.state==='ok'?'연결 정상':l.message||'—'],['다시 연결',l.reconnects?`이번 방송 ${num(l.reconnects)}번${l.lastReconnect?.at?` · 마지막 ${ago(now-l.lastReconnect.at)}${l.lastReconnect.text?` (${l.lastReconnect.text})`:''}`:''}`:'없어요']];
 if(l.mode==='open')rows.push(['입장 알림',l.joinSeen?'받고 있어요':'아직 없어요 · 봇 계정이 이 방송의 매니저여야 바로 와요(아니면 청취자 목록으로 2~3초 안에 인사해요)']);
 rows.push(['청취자 목록',l.lastPresenceAt?`${ago(now-l.lastPresenceAt)} 확인 · ${l.mode==='open'?'2~3초마다 새로 받아요(스푼 호출 한도가 모자라면 더 천천히)':'30초마다 확인해요'}`:'아직 받지 않았어요']);
 for(const r of l.rates||[])rows.push([`남은 호출 · ${ENDPOINT[r.endpoint]||r.endpoint}`,[r.dailyRemaining!==null&&r.dailyRemaining!==undefined?`오늘 ${num(r.dailyRemaining)}번${r.dailyLimit?` / ${num(r.dailyLimit)}번`:''}`:'',r.remaining!==null&&r.remaining!==undefined?`지금 ${num(r.remaining)}번`:''].filter(Boolean).join(' · ')||'—']);
 return rows.map(([k,v])=>`<dt>${escape(k)}</dt><dd>${escape(v)}</dd>`).join('');
}
// "방송 기록에서 뺄 계정"(기타 설정 miscSettings.presenceIgnoreTags) 칸의 글 ↔ 고유닉 목록. 줄바꿈·쉼표·띄어쓰기로 나누고 @는 떼고, 겹치면 하나만.
export const IGNORE_MAX=20;
export function parseIgnoreTags(text){const out=[];for(const part of String(text??'').split(/[\s,，]+/)){const t=part.replace(/^@+/,'').trim().toLowerCase();if(t&&!out.includes(t))out.push(t);}return out;}
export const formatIgnoreTags=list=>(Array.isArray(list)?list:[]).map(t=>{const x=String(t).replace(/^@+/,'');return /^jl-\d+$/i.test(x)?x:'@'+x;}).join('\n');
// 더 보기의 "밀린 포인트 작업"(GET /api/bot/points): 통장에 아직 전하지 못한 포인트 확정·되돌리기. 없으면 빈 글(칸을 숨긴다).
const POINT_OP={commit:'포인트 확정',refund:'포인트 되돌리기'};
export function pointsHtml(escape,num,v){
 const pending=Number(v?.pending)||0,stuck=Number(v?.stuck)||0;if(pending+stuck<=0)return '';
 const rows=(Array.isArray(v?.rows)?v.rows:[]).slice(0,5);
 return `<div class="jb-sec-head"><h2>밀린 포인트 작업 <span class="jb-count">${num(pending+stuck)}건</span></h2><button type="button" class="jb-ghost jb-sm" data-points-retry style="margin-left:auto">지금 다시 해 보기</button></div>`
  +`<p class="jb-sub">통장에 아직 전하지 못한 포인트 작업이에요. ${stuck?`${num(stuck)}건은 여러 번 실패해서 30분마다 다시 해 봐요.`:'곧 저절로 다시 해 봐요.'}</p>`
  +`<ul class="jb-simple">${rows.map(r=>`<li><span>${escape(r.reason||POINT_OP[r.op]||'포인트 작업')}${r.error?` <small class="jb-sub" style="margin:0">${escape(r.error)}</small>`:''}</span><span>${r.stuck?'멈춤':'기다리는 중'}</span></li>`).join('')}</ul>`;
}
// 설정 탭에 적고 저장하지 않은 것(방송 관리 창의 changed·saved): 처음 고칠 때 changed(), 저장하면 saved() → 다른 화면으로 갈 때 묻는다.
// 저장하는 동안 또 고쳤으면(seq 가 바뀜) 그 저장으로 풀지 않는다. mark 는 처음 고쳤을 때만 true.
export function settingsEdits(changed,saved){let on=false,seq=0;return{mark(){seq++;if(on)return false;on=true;if(typeof changed==='function')changed();return true;},clear(at=seq){if(!on||at!==seq)return false;on=false;if(typeof saved==='function')saved();return true;},has:()=>on,get seq(){return seq;}};}
// 설정 탭의 "문구에 넣기" 단추: 누르면 그 칸(data-f)의 커서 자리에 {key}를 넣는다. vars = [[key, 한글 이름]]
// 2026-11-17 B11: 칸 아래에 "넣을 수 있는 말" 칩 + 그 아래 "예: 밤톨님 어서 오세요!" 미리 보기 한 줄(phrase-example.js — 저장되는 문구는 그대로)
export function varChips(field,vars,escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))){
 return `<div class="jb-vars" role="group" aria-label="넣을 수 있는 말"><span>넣을 수 있는 말</span>${vars.map(([key,label])=>`<button type="button" data-var="${escape(key)}" data-var-for="${escape(field)}" title="누르면 {${escape(key)}} 가 들어가요">${escape(label)}</button>`).join('')}</div>`;
}
export const exampleHtml=(escape,field,text)=>`<small class="jb-example" data-example-for="${escape(field)}" aria-live="off">${escape(exampleLine(text))}</small>`;
// ── 방송판(2026-10-25 사용자 "OBS 처럼 창 눌러서 어떤 기능을 띄울지 DJ 가 선택 — 냥스피·게임 이벤트·키우기 이벤트 전부") ──
// 장면마다 칸 차례·크기(public/board-scenes.js). 기능 칸의 글·단추는 엔진이 만든다(상황판 한 번에 받기의 cards — src/bot/board-cards.mjs).
// 기능 칸 안쪽: 이름 · 진행 중 표시 · '›'(그 화면) / 상태 줄 몇 개 / (막대) / 단추(confirm 이 있는 단추는 두 번 눌러야 한다)
export function cardHtml(escape,key,card){
 if(!card)return `<div class="jb-fc-head"><h3>${escape(cellName('f:'+key))}</h3></div><ul class="jb-fc-lines"><li>불러오는 중이에요</li></ul>`;
 const st=card.state==='live'?'진행 중':card.state==='off'?'꺼짐':'';
 const bar=Number.isFinite(card.bar)?`<span class="jb-bar jb-fc-bar" aria-hidden="true"><span style="width:${Math.max(0,Math.min(100,card.bar)).toFixed(1)}%"></span></span>`:'';
 const acts=(card.acts||[]).map(a=>`<button type="button" class="jb-fc-b" data-card-act="${escape(key+':'+a.id)}">${escape(a.label)}</button>`).join('');
 return `<div class="jb-fc-head"><h3>${escape(card.title)}</h3>${st?`<span class="jb-fc-st" data-st="${escape(card.state)}">${st}</span>`:''}<button type="button" class="jb-go" data-go="${escape(card.page)}" title="${escape(card.title)} 화면 열기" aria-label="${escape(card.title)} 화면 열기">›</button></div>`
  +`<ul class="jb-fc-lines">${(card.lines||[]).map(l=>`<li>${escape(l)}</li>`).join('')}</ul>${bar}${acts?`<div class="jb-fc-acts">${acts}</div>`:''}`;
}
// 장면 줄: [장면 ▾] [칸 고르기] · 고르는 동안 [＋ 칸 더하기][새 장면][이름 바꾸기][처음 모양으로][장면 지우기][다 했어요] · 이름 적는 동안 [이름 칸][확인][취소]
export function sceneBarHtml(escape,layout,{editing=false,naming=null,delArmed=false}={}){
 const list=Array.isArray(layout?.scenes)?layout.scenes:[],cur=list.find(s=>s.id===layout?.current)||list[0];
 if(naming)return `<label class="jb-scene"><span>${naming==='new'?'새 장면 이름':'장면 이름'}</span><input data-scene-name maxlength="${SCENE_NAME_MAX}" value="${naming==='new'?'':escape(cur?.name||'')}" placeholder="예: 게임 방송"></label><button type="button" class="jb-btn jb-btn-sm" data-scene-ok>확인</button><button type="button" class="jb-ghost jb-sm" data-scene-cancel>취소</button>`;
 const select=`<label class="jb-scene"><span>장면</span><select data-scene aria-label="장면 고르기">${list.map(s=>`<option value="${escape(s.id)}"${s.id===cur?.id?' selected':''}>${escape(s.name)}</option>`).join('')}</select></label>`;
 if(!editing)return select+'<button type="button" class="jb-ghost jb-sm" data-edit title="이 장면에 띄울 칸과 크기·차례를 골라요">칸 고르기</button>';
 // 차분한 화면(2026-11-07): 보이는 차례는 [장면][＋ 칸 더하기][새 장면][이름 바꾸기][다 했어요] · · · [처음 모양으로][장면 지우기]
 //  — 지우기·되돌리기는 오른쪽 끝으로 떨어뜨린다(calm-onair.css 의 order). 글의 차례(키보드 차례)는 그대로.
 return select+'<button type="button" class="jb-ghost jb-sm" data-add aria-expanded="false">＋ 칸 더하기</button>'
  +`<button type="button" class="jb-ghost jb-sm" data-scene-new${list.length>=SCENE_MAX?' disabled':''}>새 장면</button><button type="button" class="jb-ghost jb-sm" data-scene-rename>이름 바꾸기</button><span class="jb-spacer" aria-hidden="true"></span>`
  +(cur&&presetScene(cur.id)?'<button type="button" class="jb-ghost jb-sm" data-scene-reset title="이 장면을 처음 칸으로 되돌려요">처음 모양으로</button>':'')
  +`<button type="button" class="jb-ghost jb-sm${delArmed?' jb-confirm':''}" data-scene-del${list.length<=1?' disabled':''}>${delArmed?'한 번 더 누르면 지워요':'장면 지우기'}</button>`
  +'<button type="button" class="jb-btn jb-btn-sm" data-edit-done>다 했어요</button>';
}
// ＋ 칸 더하기: 이 장면에 아직 없는 칸(상황판 칸 · 기능 칸)
export function pickerHtml(escape,scene){
 const have=new Set((scene?.cards||[]).map(c=>c[0])),group=(title,list)=>{const left=list.filter(([k])=>!have.has(k));return left.length?`<div class="jb-pick-g"><h3>${title}</h3>${left.map(([k,name])=>`<button type="button" class="jb-fc-b" data-add-cell="${escape(k)}">＋ ${escape(name)}</button>`).join('')}</div>`:'';};
 return (group('기능',FEATURE_CELLS)+group('상황판',BUILTIN_CELLS))||'<p class="jb-sub">모든 칸이 이 장면에 있어요.</p>';
}
// 고르는 동안 칸마다 위에 붙는 줄: ⠿ 이름(끌어 옮기기) · 작게·보통·크게 · (높이 자동) · ◀ ▶ · 빼기
// box = 칸의 셋째 칸(직접 정한 크기 {w,h}). 작게·보통·크게를 누르면 너비를 4·6·12칸으로 되돌린다(직접 정한 너비를 지운다 — 높이는 그대로).
// 직접 정한 너비가 셋 가운데 하나와 같으면 그 단추가 눌려 보이고, 아니면 "7칸"처럼 지금 너비를 적는다.
// 2026-11-17 UI 검토 B7: 칸마다 단추 6개(작게·보통·크게·◀·▶·빼기 — 칸 7개면 42개)를 두 개로 — [빼기] · [⋯](누르면 크기·차례 작은 칸).
//  자리는 ⠿ 이름을 끌어 옮긴다. 차례 단추는 목록 방향에 맞게 ↑ 앞으로 · ↓ 뒤로. 칸 고르는 동안에도 3칸 배치는 그대로 보인다(control-desk.css).
export function editBarHtml(escape,key,size,i,n,box=null){
 const card=box?[key,size,box]:[key,size],w=cardWidth(card),h=cardHeight(card),own=hasBox(card)&&box.w!==undefined,name=escape(cellName(key));
 const pressed=s=>own?w===SIZE_COLS[s]:size===s;
 return `<span class="jb-ce-name" draggable="true" data-drag="${i}" title="끌어서 옮겨요">⠿ ${name}</span><span class="jb-ce-acts"><button type="button" data-cell-del aria-label="${name} 칸 빼기">빼기</button>`
  +`<details class="jb-ce-more"><summary aria-label="${name} 칸 크기·차례 바꾸기" title="크기·차례">⋯</summary><div class="jb-ce-menu" role="group" aria-label="${name} 칸 크기·차례">`
  +`<span class="jb-ce-k">크기</span><span class="jb-ce-row">${SIZES.map(s=>`<button type="button" data-cell-size="${s}" aria-pressed="${pressed(s)}">${SIZE_LABEL[s]}</button>`).join('')}`
  +(own&&!SIZES.some(s=>w===SIZE_COLS[s])?`<span class="jb-ce-w" title="모서리를 끌어 정한 너비">${w}칸</span>`:'')
  +(h?`<button type="button" data-cell-auto title="지금 ${h}px · 누르면 내용에 맞춰요">높이 자동</button>`:'')
  +`</span><span class="jb-ce-k">차례</span><span class="jb-ce-row"><button type="button" data-cell-move="-1"${i<=0?' disabled':''} aria-label="${name} 칸 앞으로">↑ 앞으로</button><button type="button" data-cell-move="1"${i>=n-1?' disabled':''} aria-label="${name} 칸 뒤로">↓ 뒤로</button></span></div></details></span>`;
}
// 칸 크기·자리 바꾸기(2026-11-05 사용자 "상황판 칸을 웹 창처럼 자유롭게 줄이고 늘리게"):
// 칸에 마우스를 올리면 오른쪽 아래 모서리(끌기·화살표 키·두 번 누르면 높이 자동) · 오른쪽 끝(너비) · 아래 끝(높이) · 왼쪽 위 ⠿(끌어 옮기기)가 보인다.
export const RESIZE_TIP='끌어서 크기를 바꿔요 · 화살표 키로도(Shift 는 크게) · 두 번 누르면 높이를 내용에 맞춰요';
export function handlesHtml(escape,key){
 const name=escape(cellName(key));
 return `<span class="jb-rz jb-rz-e" data-rz="e" aria-hidden="true" title="끌어서 너비를 바꿔요"></span><span class="jb-rz jb-rz-s" data-rz="s" aria-hidden="true" title="끌어서 높이를 바꿔요"></span>`
  +`<button type="button" class="jb-rz-se" data-rz="se" aria-label="${name} 칸 크기 바꾸기 — 화살표 키로 바꿔요(Shift 는 크게), Delete 는 높이 자동" title="${RESIZE_TIP}"></button>`
  +`<span class="jb-mv" draggable="true" data-move="${escape(key)}" title="끌어서 ${name} 칸 자리를 옮겨요" aria-hidden="true">⠿</span>`;
}
// 기본 장면(제어실 3칸 배치 — control-desk 의 desk-default-board)을 처음 고칠 때 칸마다 정할 너비: 지금 보이는 배치와 비슷하게.
// 상황판 너비가 넓으면 숫자 2 · 가운데 7 · 방금 들어온 사람 3칸, 보통이면 숫자 12 · 가운데 8 · 방금 들어온 사람 4칸(나머지는 한 줄).
export function deskWidths(gridWidth){
 if(gridWidth>=1040)return{nums:2,joins:3,other:7};
 if(gridWidth>=720)return{nums:12,joins:4,other:8};
 return{nums:12,joins:12,other:12};
}
// 화이트 갤러리 목록 보기(봇)의 기본 장면을 처음 고칠 때 칸마다 정할 너비: 숫자 한 줄 전체 · 방금 들어온 사람 5칸 · 나머지 7칸(보이는 62:38 과 비슷하게)
export const listWidths=()=>({nums:12,joins:5,other:7});
// 그때의 칸 차례(보이는 차례): 숫자 → 후원 감사 → 방금 들어온 사람(오른쪽 맨 위에 놓인다) → 질문 → 진행 중 → 기다리는 일 → 바로 시작. 그 밖의 칸은 뒤에 그대로.
const LIST_ORDER=['nums','thanks','joins','miss','running','notices','starts'];
export function listOrder(cards){const rank=c=>{const i=LIST_ORDER.indexOf(c?.[0]);return i<0?LIST_ORDER.length:i;};return cards.map((c,i)=>[c,i]).sort((a,b)=>rank(a[0])-rank(b[0])||a[1]-b[1]).map(x=>x[0]);}
// 칸을 더할 때의 크기: 숫자·진행 중·질문·바로 시작·기다리는 일은 크게, 나머지는 보통
export const addSize=key=>['nums','running','miss','starts','notices'].includes(key)?'l':'m';
// 칸 따로 띄우기(2026-10-25 3단계): 칸 창(card.html)은 상황판을 이 장면 하나(그 칸만, 크게)로 그린다. 칸 고르기·장면 줄·탭은 없다.
export const soloLayout=key=>({v:1,current:'solo',scenes:[{id:'solo',name:cellName(key),cards:[[key,'l']]}],quick:[],hotkeys:'off'});
// 칸 ↗ 단추(칸 오른쪽 위 — 마우스를 올리거나 칸 안에 포커스가 있을 때 보인다)
export const popHtml=(escape,key)=>`<button type="button" class="jb-pop" data-pop="${escape(key)}" title="${escape(cellName(key))} 칸을 작은 창으로 따로 띄우기(늘 위)" aria-label="${escape(cellName(key))} 칸을 작은 창으로 따로 띄우기">↗</button>`;

// 장면 줄 끝의 ⓘ(2026-11-07 — 예전에는 상황판 맨 아래 한 줄 글): 이름·숫자는 이 PC 에만, 칸 크기·자리 바꾸는 법
export const boardTip=(pop=false)=>savedText('이름과 숫자는 이 PC에 저장돼요.\n먼치킨 모바일을 쓰면 먼치킨 서버에도 저장해 이어 줘요.')+'\n칸 모서리를 끌면 크기를, ⠿ 를 끌면 자리를 바꿔요.'+(pop?'\n↗ 를 누르면 그 칸을 작은 창으로 따로 띄워요.':'');
// 상태 줄 오른쪽 글: 연결 정상, 또는 봇이 쉬는 까닭. 아직 방송이 없으면 왼쪽("방송을 기다리고 있어요")과 같은 말이라 비운다.
export function statusRight(escape,b){
 const link=b?.link||{};if(link.state==='ok')return '<span class="jb-ok">연결 정상</span>';
 if(link.state!=='idle'||!link.message)return '';
 const waiting=b?.onAir!==true&&b?.liveNow!==true&&!b?.liveKey;
 return waiting?'':`<span>${escape(link.message)}</span>`;
}

export async function render(ctx){
 const {root,api,escape,num,toast,isCurrent,navigate,openListenerCard}=ctx;
 // solo: 칸 창(card.html — 칸 하나만). 그 밖에는 칸마다 ↗ 단추(먼치킨 본체가 칸 창을 열 수 있을 때만 — 송출 프로그램·브라우저에는 없다)
 const solo=isCell(ctx.solo)?ctx.solo:null,canPop=!solo&&typeof window!=='undefined'&&typeof window.studioWindow?.openCard==='function';
 ensureStyles();
 if(!document.querySelector('link[href="/bot/v/e31317783c19/focused-chat.css"]')){const link=document.createElement('link');link.rel='stylesheet';link.href='/bot/v/e31317783c19/focused-chat.css';document.head.append(link);}
 let pages=[];try{({FEATURE_PAGES:pages}=await import('./feature-pages.js'));}catch{pages=[];}
 if(!isCurrent())return;
 const requested=pendingTab;pendingTab=null;
 let tab=startTab({solo:Boolean(solo),requested}),last=null,lastMore=null,settingsDoc=null,startedAt=null,clockOn=false,fails=0,down='',questionsAll=false,joinsAll=false,starts=new Map();
 // 방송판: 지금 장면들(layout) · 칸 고르는 중(editing) · 장면 이름 적는 중(naming 'new'|'rename') · 장면 지우기 한 번 누름(delArmed) · 저장 대기·저장 중 · 끄는 칸 차례(dragFrom) · 기능 칸 내용(cardsNow)
 let layout=null,editing=false,naming=null,delArmed=false,delTimer=0,saveTimer=0,saving=false,dragFrom=-1,cardsNow={};
 // 칸 크기 바꾸기(rz: 끄는 중) · 칸 놓기 예약(layoutFrame) · 저장되면 알릴 글(saveNote)
 let rz=null,layoutFrame=0,saveNote='',tagTimer=0;
 // 장면을 이 화면에서 고칠 때마다·저장이 끝날 때마다 하나씩 는다. 그 전에 묻기 시작한 상황판 답의 장면은 쓰지 않는다(고친 크기가 잠깐 예전으로 돌아가지 않게).
 let layoutEpoch=0;
 root.innerHTML=`<div class="jb${solo?' jb-solo':''}" aria-live="off">
  <div class="jb-top"><h1 class="jb-sr">방송 상황판</h1><div class="jb-tabs" role="group" aria-label="상황판 화면">${solo?'':tabRowHtml(escape,familyPages(),tab)}</div><div class="jb-status" data-status><span class="jb-live off"><i></i>상황을 불러오는 중이에요</span></div></div>
  <section data-panel="live" aria-label="방송 중" ${tab==='live'?'':'hidden'}>
   <div class="jb-banner" data-banner role="status" hidden></div>
   <div class="jb-scenerow" data-scenerow hidden><div class="jb-scenebar" data-scenebar role="toolbar" aria-label="장면 고치기"></div></div>
   <div class="jb-card jb-picker" data-picker hidden></div>
   <div class="jb-grid" data-grid>
    <div class="jb-cell" data-cell="nums" data-size="l"><div class="jb-nums">
     <div class="jb-card jb-num"><div class="jb-num-main"><h3>지금 청취자</h3><b data-n="listeners">—</b></div><div class="jb-hint" data-h="listeners"></div></div>
     <div class="jb-card jb-num"><div class="jb-num-main"><h3>하트</h3><b data-n="hearts">0</b></div><div class="jb-hint" data-h="hearts"></div></div>
     <div class="jb-card jb-num"><div class="jb-num-main"><h3>후원</h3><b data-n="spoon">0<small>스푼</small></b></div><div class="jb-hint" data-h="spoon"></div></div>
    </div></div>
    <div class="jb-cell" data-cell="running" data-size="l"><div class="jb-running" data-running aria-label="진행 중" hidden></div></div>
    <div class="jb-cell" data-cell="miss" data-size="l"><div class="jb-miss" data-miss hidden></div></div>
    <div class="jb-cell" data-cell="starts" data-size="l"><div class="jb-starts" data-starts role="group" aria-label="바로 시작" hidden></div></div>
    <div class="jb-cell" data-cell="notices" data-size="l"><div class="jb-miss jb-notice" data-notices role="status" aria-label="기다리는 일" hidden></div></div>
    <div class="jb-cell" data-cell="joins" data-size="l"><div class="jb-card" data-sec="joins">
     <div class="jb-sec-head"><h2>방금 들어온 사람 <span class="jb-count" data-c="joins"></span></h2></div>
     <p class="jb-sub calm-note" data-joinhint title="누르면 다 보여요" hidden></p>
     <p class="jb-sub" data-joinempty hidden></p>
     <ul class="jb-rows" data-list="joins"></ul>
     <button type="button" class="jb-link jb-rows-more" data-jmore hidden></button>
    </div></div>
    <div class="jb-cell" data-cell="thanks" data-size="l"><div class="jb-card" data-sec="thanks"></div></div>
   </div>
   <div class="jb-park" data-park hidden></div>
   <p class="jb-sr" data-rz-say role="status" aria-live="polite"></p>
  </section>
  <section data-panel="more" aria-label="더 보기" ${tab==='more'?'':'hidden'}>
   <div class="jb-more">
    <div class="jb-card">
     <div class="jb-sec-head"><h2>지금 방에 있는 사람 <small data-c="people"></small></h2></div>
     <button type="button" class="jb-newpill" data-pill="people" hidden></button>
     <ul class="jb-rows" data-list="people"></ul>
    </div>
    <div class="jb-stack">
     <div class="jb-card" data-points hidden></div>
     <div class="jb-card"><div class="jb-sec-head"><h2>방금 나간 사람 <small>최근 10분</small></h2></div><ul class="jb-simple" data-list="leaves"></ul></div>
     <div class="jb-card"><div class="jb-sec-head"><h2>이번 방송 후원 순위</h2></div><ul class="jb-simple" data-list="donors"></ul></div>
     <div class="jb-card jb-flow"><div class="jb-sec-head"><h2>청취자 흐름 <small>1분마다</small></h2></div><div data-flow></div></div>
     <div class="jb-card"><div class="jb-sec-head"><h2>연결 자세히</h2></div><dl class="jb-dl" data-link></dl></div>
    </div>
   </div>
   <p class="calm-note jb-more-note">방금 들어온·나간 사람과 질문 글은 저장하지 않아요. 프로그램을 끄거나 새 방송이 시작되면 사라져요.</p>
  </section>
  <section data-panel="settings" aria-label="설정" ${tab==='settings'?'':'hidden'}>
   ${solo?'':`<div class="jb-card jb-form jb-layout"><div class="jb-sec-head"><h2>화면 배치</h2>${tipHtml(boardTip(canPop),'상황판 도움말')}</div><p class="jb-sub">장면을 고르거나 [칸 고르기]로 [방송 중] 탭에 띄울 칸을 더하고 빼요.</p><div class="jb-scenebar" data-scenepick role="toolbar" aria-label="장면"></div></div>`}
   <div class="jb-card jb-form" data-form><p class="jb-sub">설정을 불러오는 중이에요.</p></div>
   ${foldHtml('저장과 보관',`<ul class="jb-simple">
    <li><span>방금 들어온·나간 사람, 질문 글, 후원 한마디</span><span>저장 안 함</span></li>
    <li><span>후원 감사 목록(닉네임·금액·감사 표시)</span><span>다음 방송까지, 길어도 7일</span></li>
    <li><span>방송마다 청취자별 수(채팅·하트·후원)</span><span>방송이 끝나고 7일</span></li>
    <li><span>청취자마다 온 날짜·들어오고 나간 시각·머문 시간</span><span>남기지 않음(방송 중에만 셈)</span></li></ul>
    <p class="jb-sub">${savedText('모두 이 PC에 저장돼요.<br>먼치킨 모바일을 쓰면 먼치킨 서버에도 저장해 이어 줘요.')}</p>`,{key:'board-keep',sub:savedText('이 PC에 저장돼요')})}
  </section>
 </div>`;
 const el=root.querySelector('.jb'),$=s=>el.querySelector(s);
 // ⓘ·접는 칸(열고 닫은 것을 이 PC 에 기억) · 짧은 안내(누르면 다 보임)
 try{wireCalm(el);}catch{}
 el.addEventListener('click',e=>{const n=e.target?.closest?.('p.calm-note');if(n&&el.contains(n))n.classList.toggle('open');});
 const alive=()=>isCurrent()&&el.isConnected;
 // 설정 탭에 적던 것: 다른 화면으로 갈 때 방송 관리 창이 묻고, 설정 탭을 다시 열어도 지우지 않는다(저장하면 풀린다)
 const edits=settingsEdits(ctx.changed,ctx.saved);
 // 기록을 지운 청취자가 지정 채팅 목록에 남아 있으면(지우기 전 백업을 복원한 경우) 뺀다.
 void dropErased(tags=>api('f/guard/check',{tags}));
 const cardOf=(tag,nickname)=>{if(typeof openListenerCard==='function')void Promise.resolve(openListenerCard({api,escape,num,toast,tag,nickname})).catch(e=>toast(e.message));};
 const wctx={api,escape,num,toast,navigate,openListenerCard,refresh:()=>poll.now(),runLine:o=>runLine(escape,o)};

 // ── 보기 둘(2026-11-19 화이트 갤러리 — 봇 프로그램의 본 창만): 무대(stage — 알림 하나만 크게, board-stage-ui.js) · 목록(list — 아래의 탭·칸 줄 전부, 예전 그대로) ──
 // 무대 칸과 "‹ 상황판" 줄은 봇 프로그램일 때만 만든다(통합판·칸 창에는 아무것도 더하지 않는다). 봇 표시(body[data-program=bot])가 화면보다 늦게 붙어도 다음에 받을 때 만든다.
 let view='list',stage=null,stageHost=null,backRow=null,conn=null,connHome=null;
 const isBot=()=>{try{return document.body?.dataset?.program==='bot';}catch{return false;}};
 function setView(next,{focus=false}={}){
  if(!stage)return;
  view=next==='stage'?'stage':'list';el.dataset.view=view;
  for(const c of el.children){if(c===stageHost)c.hidden=view!=='stage';else if(c===backRow)c.hidden=view!=='list';else c.style.display=view==='stage'?'none':'';}
  stage.setActive(view==='stage');
  if(view==='stage'){if(tab!=='live')selectTab('live');try{root.scrollTop=0;}catch{}paintStage();if(focus)stage.focusList();}
  else{schedule();if(focus)try{backRow.querySelector('button')?.focus({preventScroll:true});}catch{}}
 }
 function ensureStage(){
  if(stage||solo||!isBot())return;
  stageHost=document.createElement('div');stageHost.dataset.stagehost='';
  backRow=document.createElement('div');backRow.className='wg-backrow';backRow.hidden=true;
  // 목록 보기 맨 윗줄(작업 6): ‹ 상황판 · 방 제목(상황판이 이미 받는 live.title) · · · 장면 ▾ · [칸 고르기](설정 탭의 같은 단추와 같은 이름 — 작업 7)
  backRow.innerHTML='<button type="button" class="wg-back" data-view-back><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>상황판</button><span class="wg-room" data-room></span><span class="wg-sp" aria-hidden="true"></span><div class="wg-tools" data-scenetop role="toolbar" aria-label="장면"></div>';
  el.prepend(stageHost,backRow);
  // 목록 보기에만 있는 것: 연결 상태 칸(방금 들어온 사람 칸 아래, 그 칸이 없거나 자리를 직접 정한 장면이면 칸 줄 아래) · "방금 나간 사람 보기"(더 보기 탭) · 숫자 이름 "청취자"
  conn=document.createElement('section');conn.className='wg-conn';conn.dataset.conn='';conn.setAttribute('aria-label','연결 상태');
  connHome=document.createElement('div');connHome.className='wg-connhome';connHome.dataset.connhome='';$('[data-grid]').after(connHome);connHome.append(conn);
  $('[data-jmore]')?.insertAdjacentHTML('afterend','<button type="button" class="jb-link jb-rows-more wg-leaves" data-tab="more">방금 나간 사람 보기</button>');
  {const h=$('.jb-num h3');if(h)h.textContent='청취자';}
  el.dataset.wgtab=tab;
  // room: 봇 틀(bot-shell.js)이 받은 방 상태 — 봇 계정 닉네임(botName)·팔로우 상태(follow)를 머리줄 알림 띠와 같은 곳에서 읽는다
  // 바로 버튼 판·시작 전 점검(2026-12-12 대격변 묶음 3): 이 판에 그 화면이 있을 때만(봇 프로그램 개인용·배포용 — manager.js BOT_ONLY_PAGES)
  const deck=Boolean(document.querySelector('#navigation [data-page="quickdeck"]'));
  const openCheck=deck?()=>{void import('./start-check.js').then(m=>m.openStartCheck({api,toast,navigate})).catch(()=>toast('시작 전 점검을 열지 못했어요.'));}:undefined;
  // one(2026-12-12 대격변 묶음 3 "후원 카드 한 번에"): 봇 이름으로 채팅을 보낼 수 있는 판(봇 프로그램)에서만 · Alt+Enter = 뜬 카드의 [감사 인사 보내기]
  stage=mountStage(stageHost,{one:canSendByBot(),deck,openCheck,pages,wctx,api,toast,navigate,escape,num,refresh:()=>poll.now(),onList:()=>setView('list',{focus:true}),room:()=>{try{return window.junApp?.room?.()||null;}catch{return null;}}});
  setView(editing||naming||tab!=='live'?'list':startView({solo:Boolean(solo),staged:true,requested}));
  // 무대가 화면보다 늦게 붙었으면(첫 응답 뒤) 목록 보기 모양으로 한 번 다시 그린다
  placeConn();paintSceneBar();if(last?.features?.board&&!last.features.board.error)paintCells(last);
 }
 // 연결 상태 칸의 자리: 칸 줄(CSS 로 놓는 장면)에 방금 들어온 사람 칸이 있으면 그 칸 아래, 아니면 칸 줄 아래
 function placeConn(){
  if(!conn)return;const g=$('[data-grid]'),j=g?.querySelector(':scope>.jb-cell[data-cell="joins"]'),host=j&&!g.classList.contains('jb-free')?j:connHome;
  if(host&&conn.parentElement!==host)host.append(conn);
 }
 // 윗줄 칩(bot-shell.js 가 그린 소리·송출 상태)을 그대로 읽는다 — 새로 묻지 않는다
 const chipOf=id=>{try{const n=document.getElementById(id);return n?{state:n.dataset.state||'',text:String((n.querySelector('.bot-wide')||n).textContent||'').trim()}:null;}catch{return null;}};
 // 엔진이 답하지 않거나(down) 상황판 칸을 못 받았으면(error) 그 글로 — 지난 응답의 "모두 정상"을 남기지 않는다
 function paintConn(b,error=''){if(!conn||conn.querySelector('button:disabled'))return;setHtml(conn,connHtml(escape,b,{sound:chipOf('bot-sound'),studio:chipOf('bot-studio')},{down,error}));}
 // 무대에 올릴 것: 받은 상황판 그대로 + 문제 하나(엔진이 답하지 않음 · 봇 멈춤 · 연결 · 매니저 아님 — 알림 띠와 같은 조건, board-moment.js) + 바로 시작 단추
 function paintStage(){
  if(!stage)return;
  const b=last?.features?.board;
  const problem=boardProblem(last,{down})||(last&&(!b||b.error)?{kind:'link',title:`상황판을 불러오지 못했어요. ${b?.error||'잠시 뒤에 다시 확인할게요.'}`,action:null}:null);
  stage.update(last,problem,{starts:[...starts.values()],catalog:b?.onAir===true?idleCatalog(pages,last):[]});
 }

 // ── 방송 중 ──
 function paintStatus(b){
  const title=b.live?.title?`<span class="jb-st-title" title="${escape(b.live.title)}">${escape(b.live.title)}</span>`:'';
  // 봇을 멈춰도 스푼 방송이 이어지면(liveNow) '방송 중 · 봇 멈춤'
  const onAir=b.onAir===true,paused=!onAir&&b.liveNow===true;
  startedAt=Number.isFinite(b.live?.startedAt)?b.live.startedAt:null;clockOn=onAir||paused;
  const time=startedAt?` · <span data-clock>${clock(Date.now()-startedAt)}</span>`:'';
  const left=onAir?`<span class="jb-live"><i></i>방송 중${time}</span>`:paused?`<span class="jb-live off"><i></i>방송 중 · 봇 멈춤${time}</span>`:`<span class="jb-live off"><i></i>${b.liveKey?'방송 중이 아니에요':'방송을 기다리고 있어요'}</span>`;
  // 봇만 멈춘 방송이면 까닭은 아래 알림 띠에(단추와 함께) 한 번만 적는다
  setHtml($('[data-status]'),left+title+(paused?'':statusRight(escape,b)));
  {const room=backRow?.querySelector('[data-room]'),t=String(b.live?.title||'');if(room&&room.textContent!==t){room.textContent=t;room.title=t;}}
  paintBanner(b);
 }
 // 같은 글이면 건드리지 않는다
 function setHtml(box,html){if(box&&box._jbHtml!==html){box.innerHTML=html;box._jbHtml=html;}}
 // 알림 띠: 엔진이 답하지 않음 → 봇만 멈춘 방송([봇 다시 켜기]) → 연결 문제. 단추가 든 띠는 글이 바뀔 때만 다시 그린다.
 function paintBanner(b){
  const banner=$('[data-banner]'),link=b?.link||{},paused=b?.onAir!==true&&b?.liveNow===true,problem=link.state==='warn'||link.state==='error';
  const html=down?`<span>${escape(down)}</span>`
   :paused?`<span>${escape(PAUSED_TEXT)}</span><button type="button" class="jb-btn jb-btn-sm" data-resume>봇 다시 켜기</button>`
   :problem?`<span>${escape(link.message||'연결을 확인해 주세요.')}</span>${link.regrade===true?'<button type="button" class="jb-btn jb-btn-sm" data-regrade>봇 다시 연결</button>':''}`:'';
  setHtml(banner,html);banner.hidden=!html;banner.dataset.tone=down?'down':paused?'pause':'warn';
 }
 function paintNumbers(b){
  const l=b.listeners||{},t=b.totals||{},hints=stage?listHints(num,b):numberHints(num,b);
  setHtml($('[data-n="listeners"]'),l.now===null||l.now===undefined?'—':`${num(l.now)}<small>명</small>`);
  setHtml($('[data-n="hearts"]'),num(t.hearts));
  setHtml($('[data-n="spoon"]'),`${num(t.spoon)}<small>스푼</small>`);
  for(const k of ['listeners','hearts','spoon']){const box=$(`[data-h="${k}"]`);setHtml(box,hints[k]);const card=box?.closest?.('.jb-num');if(card){const t=hintTitle(box);if(card.title!==t)card.title=t;}}
 }
 // 진행 중: 다른 기능(하트 게이지·팀전·경매·신청곡·게임…)의 상황판 칸. 칸이 비면 숨기고, 모두 비면 줄을 숨긴다.
 // 칸마다 안쪽(기능이 그린다)과 그 화면을 여는 '›' 단추(상황판이 그린다)가 있다.
 function paintRunning(data){
  const box=$('[data-running]');
  for(const p of pages){
   if(NOT_RUNNING.has(p.key)||typeof p.module?.boardWidget!=='function')continue;
   let slot=box.querySelector(`[data-widget="${p.key}"]`);
   if(!slot){
    slot=document.createElement('div');slot.className='jb-run';slot.dataset.widget=p.key;slot.hidden=true;
    const inner=document.createElement('div');inner.className='jb-run-in';
    const go=document.createElement('button');go.type='button';go.className='jb-go';go.dataset.go=p.key;go.textContent='›';go.title=`${p.name||''} 화면 열기`.trim();go.setAttribute('aria-label',go.title);
    slot.append(inner,go);box.append(slot);
   }
   const inner=slot.firstElementChild,info=data.features?.[p.feature];let shown=false;
   if(!info?.error){try{const r=p.module.boardWidget(inner,info,{...wctx,page:p.key,feature:p.feature,list:Boolean(stage)});shown=r!==false&&inner.innerHTML.trim()!=='';}catch{shown=false;}}
   if(!shown&&inner.innerHTML){inner.innerHTML='';inner._jbHtml='';}
   if(inner.hidden)inner.hidden=false;
   if(slot.hidden===shown)slot.hidden=!shown;
  }
  const none=![...box.children].some(x=>!x.hidden);if(box.hidden!==none)box.hidden=none;
 }
 // 바로 시작: 켜 두었지만 지금은 하고 있지 않은 것의 시작 단추 한 줄. 단추가 그대로면 다시 그리지 않는다("한 번 더" 표시가 풀리지 않게).
 function paintStarts(data){
  const box=$('[data-starts]'),list=data.features?.board?.onAir===true?collectStarts(pages,data):[];
  starts=new Map(list.map(s=>[s.id,s]));
  const key=list.map(s=>s.id+'|'+s.label).join('\n');
  if(box._jbKey!==key){box._jbKey=key;box.innerHTML=startsHtml(escape,list);}
  if(box.hidden!==!list.length)box.hidden=!list.length;
 }
 // 기다리는 일(메뉴판 신청·기록 삭제 요청…): 알림 줄 하나. 바뀐 것이 없거나 마우스·키보드가 줄 안에 있으면 다시 그리지 않는다.
 function paintNotices(data){
  const box=$('[data-notices]'),notes=collectNotices(pages,data.features),body=noticesHtml(escape,notes),html=body&&stage?listHead(escape,'기다리는 일',num(notes.length))+body:body;
  if(!html){box.hidden=true;if(box.innerHTML)box.innerHTML='';box._jbHtml='';return;}
  if(box._jbHtml===html&&!box.hidden)return;
  let busy=false;try{busy=!box.hidden&&Boolean(box._jbHtml)&&(box.matches(':hover')||keyboardIn(box));}catch{busy=false;}
  if(busy)return;
  box.innerHTML=html;box._jbHtml=html;box.hidden=false;
 }
 function paintJoins(b){
  const counts=b.joinCounts||{all:0},all=b.joins||[];
  if(stage)setHtml($('[data-c="joins"]'),joinsMeta(num,b));else $('[data-c="joins"]').textContent=`최근 10분 ${num(counts.all)}명`;
  const hint=$('[data-joinhint]'),noJoin=b.onAir&&b.link?.mode==='open'&&!b.link?.joinSeen;hint.hidden=!noJoin;
  if(noJoin)hint.textContent=JOIN_LIST_HINT;
  // 방송 전에는 칸 대신 한 문장
  const waiting=!b.onAir&&!all.length,empty=$('[data-joinempty]');
  empty.hidden=!waiting;if(waiting)empty.textContent=b.liveNow?'봇을 켜면 여기에 보여요.':'방송이 시작되면 여기에 보여요.';
  const list=$('[data-list="joins"]');list.hidden=waiting;
  // 처음에는 JOINS_SHOWN 명만(2026-11-17 B3 — 칸 안 스크롤 막대 대신 "n명 더 보기", 바깥 화면 스크롤 하나만). 펼친 뒤에는 모두.
  const shown=joinsAll?all:all.slice(0,JOINS_SHOWN),more=$('[data-jmore]'),rest=all.length-shown.length;
  // 빈 칸 글(2026-11-06): "아직 없어요"는 방에 아무도 없다는 뜻으로 읽혔다(청취자 10명이 듣고 있어도) → 최근 10분 동안 새로 들어온 사람이 없다고 말한다
  paintList(list,shown,(j,o)=>joinRowHtml(escape,j,o,b.greet?.available===true,rowStar(escape,j)),{empty:'최근 10분 동안 새로 들어온 사람이 없어요'});
  if(more){const text=rest>0?`${num(rest)}명 더 보기`:joinsAll&&all.length>JOINS_SHOWN?'접기':'';if(more.textContent!==text)more.textContent=text;more.hidden=waiting||!text;}
  stars(list);
 }
 // ☆ 단추를 지금 지정 상태로 칠한다(목록을 다시 그리거나 고친 직후).
 function stars(box){try{refreshStars(box);}catch{}}
 // 놓친 질문: 바뀐 것이 없거나 마우스·포커스가 칸 안에 있으면 다시 그리지 않는다(누르는 중인 단추가 바뀌지 않게). 질문이 모두 없어지면 바로 숨긴다.
 function paintQuestions(b){
  const box=$('[data-miss]'),body=questionsHtml(escape,num,b,{all:questionsAll}),html=stage?listQuestionsHtml(escape,num,b,body):body;
  if(!body)questionsAll=false;
  if(!html){box.hidden=true;if(box.innerHTML)box.innerHTML='';box._jbHtml='';return;}
  if(box._jbHtml===html&&!box.hidden)return;
  let busy=false;try{busy=!box.hidden&&Boolean(box._jbHtml)&&(box.matches(':hover')||box.contains(document.activeElement));}catch{busy=false;}
  if(busy)return;
  box.innerHTML=html;box._jbHtml=html;box.hidden=false;
 }
 // ── 방송판 장면 ──
 const sceneNow=()=>layout.scenes.find(s=>s.id===layout.current)||layout.scenes[0];
 // 받은 장면을 쓴다(송출 봇 칸에서 장면을 바꾼 것도 따라온다). 칸을 고르는 중·저장을 기다리는 중에는 내 것을 그대로 둔다.
 function adoptLayout(next,epoch){
  if(solo){if(!layout){layout=soloLayout(solo);applyLayout();}return;}
  if(layout&&epoch!==undefined&&epoch!==layoutEpoch)return;
  const incoming=next&&Array.isArray(next.scenes)&&next.scenes.length?next:defaultLayout();
  if(layout&&(editing||naming||saving||saveTimer||rz||dragFrom>=0))return;
  if(layout&&JSON.stringify(layout)===JSON.stringify(incoming))return;
  layout=JSON.parse(JSON.stringify(incoming));applyLayout();
 }
 // 칸 상자: 상황판 칸은 처음부터 있고(장면에 없으면 data-park 에 넣어 둔다 — 그려 두는 함수들이 그대로 찾게), 기능 칸은 장면에 있을 때만 만든다
 function cellOf(key){
  if(!isCell(key))return null;
  let c=el.querySelector(`.jb-cell[data-cell="${key}"]`);
  if(!c&&key.startsWith('f:')){c=document.createElement('div');c.className='jb-cell jb-fcell';c.dataset.cell=key;const card=document.createElement('div');card.className='jb-card jb-fc';c.append(card);}
  return c;
 }
 function applyLayout(){
  if(!layout)return;
  const grid=$('[data-grid]'),park=$('[data-park]'),want=new Set();let i=0;
  for(const [key] of sceneNow().cards){const c=cellOf(key);if(!c)continue;want.add(key);if(grid.children[i]!==c)grid.insertBefore(c,grid.children[i]||null);i++;}
  for(const c of [...grid.children])if(!want.has(c.dataset.cell)){if(c.classList.contains('jb-fcell')){ro?.unobserve(c);c.remove();}else{for(const p of ['left','top','width'])c.style.removeProperty(p);c._jbPlaced=false;park.append(c);}}
  if(canPop)for(const c of grid.children)if(!c.querySelector(':scope>.jb-pop'))c.insertAdjacentHTML('beforeend',popHtml(escape,c.dataset.cell));
  // 크기 바꾸기 손잡이(칸 창에는 없다)
  if(!solo)for(const c of grid.children)if(!c.querySelector(':scope>.jb-rz-se'))c.insertAdjacentHTML('beforeend',handlesHtml(escape,c.dataset.cell));
  grid.classList.toggle('jb-editing',editing);
  syncBoxes();
  paintEdit();paintSceneBar();if(last)paintCards(last);syncEmpty();
  for(const c of grid.children)ro?.observe(c);
  relayout();
 }
 // 칸마다 크기 표시(data-size · 직접 정한 너비 data-w · 높이 data-h)와 놓는 방식: 직접 크기를 정한 칸이 하나라도 있으면 jb-free(칸을 자리 계산으로 놓는다),
 // 없으면 예전 모양 그대로(CSS 칸 줄). jb-free 에서는 제어실의 기본 3칸 배치(desk-default-board)를 쓰지 않는다.
 function syncBoxes(){
  const grid=$('[data-grid]'),sc=sceneNow(),free=!solo&&sc.cards.some(hasBox);
  for(const card of sc.cards){
   const c=grid.querySelector(`:scope>.jb-cell[data-cell="${card[0]}"]`);if(!c)continue;
   if(c.dataset.size!==card[1])c.dataset.size=card[1];
   const w=hasBox(card)&&card[2].w!==undefined?String(card[2].w):'',h=cardHeight(card);
   if((c.dataset.w||'')!==w){if(w)c.dataset.w=w;else delete c.dataset.w;}
   if(h){if(c.dataset.h!==String(h)){c.dataset.h=String(h);c.style.height=h+'px';}}
   else if(c.dataset.h!==undefined){delete c.dataset.h;c.style.removeProperty('height');}
  }
  if(grid.classList.contains('jb-free')!==free)grid.classList.toggle('jb-free',free);
  if(free)grid.classList.remove('desk-default-board');
  placeConn();
 }
 // ── 칸 놓기(jb-free): 차례대로 그 너비가 들어가는 가장 위 자리에(packCards). 창이 좁으면 모두 한 줄 전체로 쌓는다(높이는 그대로) ──
 const NARROW_PX=720,NUMS_STACK_PX=420;
 const gapOf=grid=>{const cs=getComputedStyle(grid);const g=parseFloat(cs.columnGap);return Number.isFinite(g)?g:8;};
 const pxText=v=>`${Math.round(v*100)/100}px`;
 function measure(){const grid=$('[data-grid]'),W=grid.clientWidth,gap=gapOf(grid);return{grid,W,gap,unit:(W-gap*(GRID_COLS-1))/GRID_COLS,narrow:W<NARROW_PX};}
 // 직접 정하지 않은 너비: 작게 4 · 보통 6 · 크게 12칸(예전처럼 상황판이 좁으면 작게도 6칸)
 const widthNow=(card,W)=>hasBox(card)&&card[2].w!==undefined?card[2].w:card[1]==='s'&&W<=900?6:cardWidth(card);
 function schedule(){if(!layoutFrame&&typeof requestAnimationFrame==='function')layoutFrame=requestAnimationFrame(relayout);}
 function relayout(){
  if(layoutFrame){cancelAnimationFrame(layoutFrame);layoutFrame=0;}
  const grid=$('[data-grid]');if(!grid||!layout)return;
  if(!grid.classList.contains('jb-free')){
   if(grid._jbFree){grid._jbFree=false;grid.classList.remove('jb-laid');grid.style.removeProperty('height');for(const c of grid.children){for(const p of ['left','top','width'])c.style.removeProperty(p);delete c.dataset.narrow;c._jbPlaced=false;}}
   return;
  }
  const {W,gap,unit,narrow}=measure();if(!W)return; // 다른 탭(숨은 상황판)
  grid._jbFree=true;
  const byKey=new Map(sceneNow().cards.map(c=>[c[0],c])),items=[];
  for(const c of grid.children){
   const card=byKey.get(c.dataset.cell);if(!card)continue;
   const w=narrow?GRID_COLS:Math.min(GRID_COLS,widthNow(card,W)),px=w*unit+(w-1)*gap,text=pxText(px);
   if(c.style.width!==text)c.style.width=text;
   const thin=px<NUMS_STACK_PX;if(c.hasAttribute('data-narrow')!==thin)c.toggleAttribute('data-narrow',thin);
   items.push({c,w});
  }
  // 숨은 칸(비어 있는 칸)은 자리를 차지하지 않는다. 너비를 다 정한 뒤 높이를 한 번에 읽는다.
  const shown=items.filter(x=>x.c.offsetParent!==null).map(x=>({...x,h:x.c.offsetHeight}));
  for(const x of items)if(x.c.offsetParent===null)x.c._jbPlaced=false;
  const {places,height}=packCards(shown,{cols:GRID_COLS,gap});
  shown.forEach((x,i)=>{
   const left=pxText(places[i].col*(unit+gap)),top=pxText(places[i].top);
   // 숨어 있다가 나타난 칸은 움직이지 않고 제자리에 바로 놓는다(구석에서 날아오지 않게)
   if(!x.c._jbPlaced){x.c._jbPlaced=true;x.c.classList.add('jb-place');requestAnimationFrame(()=>requestAnimationFrame(()=>x.c.classList.remove('jb-place')));}
   if(x.c.style.left!==left)x.c.style.left=left;if(x.c.style.top!==top)x.c.style.top=top;
  });
  const total=pxText(height);if(grid.style.height!==total)grid.style.height=total;
  // 처음 놓을 때는 움직이지 않고, 그 뒤 자리가 바뀌면 부드럽게 옮긴다
  if(!grid.classList.contains('jb-laid'))requestAnimationFrame(()=>{if(grid.classList.contains('jb-free'))grid.classList.add('jb-laid');});
 }
 const ro=!solo&&typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
 // 장면 줄(2026-11-17 B1): 장면 고르기·[칸 고르기]는 [설정] 탭의 "화면 배치" 칸에. [방송 중] 탭에는 칸을 고르는 동안(·장면 이름을 적는 동안)만 고치기 줄이 보인다.
 function paintSceneBar(){
  const bar=$('[data-scenebar]'),row=$('[data-scenerow]'),scenePick=$('[data-scenepick]');if(!layout||!bar)return;
  const fixing=Boolean(editing||naming);
  if(row&&row.hidden===fixing)row.hidden=!fixing;
  setHtml(bar,fixing?sceneBarHtml(escape,layout,{editing,naming,delArmed}):'');
  if(scenePick)setHtml(scenePick,sceneBarHtml(escape,layout,{}));
  // 목록 보기 윗줄의 장면 ▾ · [칸 고르기](고치는 동안에는 아래 고치기 줄이 맡는다)
  {const top=backRow?.querySelector('[data-scenetop]');if(top){setHtml(top,fixing?'':sceneTopHtml(escape,layout));if(top.hidden!==fixing)top.hidden=fixing;}}
  if(naming){const input=bar.querySelector('[data-scene-name]');if(input&&document.activeElement!==input){input.focus();try{input.select();}catch{}}}
  const pick=$('[data-picker]');if(pick&&!pick.hidden)setHtml(pick,pickerHtml(escape,sceneNow()));
 }
 // 칸 고르는 동안 칸마다 위에 붙는 줄(⠿ 이름 · 크기 · ◀ ▶ · 빼기)
 function paintEdit(){
  const cells=[...$('[data-grid]').children],byKey=new Map(sceneNow().cards.map(c=>[c[0],c]));
  cells.forEach((c,i)=>{
   let bar=c.querySelector(':scope>.jb-cell-edit');
   if(!editing){bar?.remove();return;}
   if(!bar){bar=document.createElement('div');bar.className='jb-cell-edit';c.prepend(bar);}
   setHtml(bar,editBarHtml(escape,c.dataset.cell,c.dataset.size||'m',i,cells.length,byKey.get(c.dataset.cell)?.[2]||null));
  });
  if(!editing)$('[data-picker]').hidden=true;
 }
 // 기능 칸: 엔진이 만든 내용을 morph 로(누르는 중이거나 "한 번 더" 로 바뀐 단추는 그대로)
 function paintCards(data){
  cardsNow=data?.cards&&typeof data.cards==='object'?data.cards:{};
  for(const c of $('[data-grid]').querySelectorAll(':scope>.jb-fcell')){
   const key=c.dataset.cell.slice(2),box=c.querySelector('.jb-fc'),card=cardsNow[key],st=card?.state||'off';
   morph(box,cardHtml(escape,key,card));if(box.dataset.state!==st)box.dataset.state=st;
  }
 }
 // 상황판 칸이 비면(질문·바로 시작·기다리는 일이 없을 때) 그 칸 자리를 비운다 — 칸 고르는 동안에는 "비어 있어요"로 보인다
 function syncEmpty(){
  for(const c of $('[data-grid]').children){if(c.classList.contains('jb-fcell'))continue;const kid=[...c.children].find(k=>!k.classList.contains('jb-cell-edit')),empty=kid?.hidden===true;if(c.classList.contains('jb-empty')!==empty)c.classList.toggle('jb-empty',empty);}
 }
 // 고친 장면: 바로 그리고 0.5초 뒤 저장한다(잇달아 고치면 한 번)
 function commit(){layoutEpoch++;applyLayout();clearTimeout(saveTimer);saveTimer=setTimeout(()=>{saveTimer=0;void saveLayout();},500);}
 async function saveLayout(){
  if(saving){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{saveTimer=0;void saveLayout();},500);return;}
  saving=true;const sent=JSON.stringify(layout),note=saveNote;saveNote='';
  try{const r=await api('f/board/layout',{layout});if(alive()&&r?.layout&&JSON.stringify(layout)===sent&&!saveTimer&&!rz){layout=r.layout;applyLayout();}if(alive()&&note)toast(note);}
  catch(e){if(alive())toast(unreachable(e)?ENGINE_DOWN_TEXT:e.message);}
  finally{saving=false;layoutEpoch++;}
 }
 function paintLive(data,epoch){
  last=data;const b=data.features?.board;
  if(!b||b.error){setHtml($('[data-status]'),'<span class="jb-live off"><i></i>상황판을 불러오지 못했어요</span>');const banner=$('[data-banner]');banner.hidden=false;setHtml(banner,`<span>${escape(b?.error||'잠시 뒤에 다시 확인할게요.')}</span>`);banner.dataset.tone='warn';ensureStage();paintConn(null,`상황판을 불러오지 못했어요. ${b?.error||'잠시 뒤에 다시 확인할게요.'}`);paintStage();return;}
  adoptLayout(b.layout,epoch);
  paintCells(data);
  ensureStage();paintStage();
 }
 function paintCells(data){
  const b=data.features.board;
  paintStatus(b);paintNumbers(b);paintRunning(data);paintQuestions(b);paintStarts(data);paintNotices(data);paintJoins(b);
  try{thanksWidget($('[data-sec="thanks"]'),data.features?.thanks,wctx);}catch{}
  paintCards(data);syncEmpty();
  // 목록 보기(봇): 무대가 이미 보여 주는 것은 접어 둔다 — 진행 중 게임이 하나뿐이면 그 칸(무대의 게임 화면), 바로 시작이 아래 줄에 다 들어가면 그 칸.
  //  게임이 둘 이상이거나(무대의 "다른 게임 n ›") 시작 단추가 아래 줄보다 많으면 여기서 보인다. 칸은 지우지 않는다(board.css 가 숨김).
  if(stage){el.toggleAttribute('data-wg-games',runningGames(data).length>1);el.toggleAttribute('data-wg-starts',starts.size>STRIP_SHOWN);paintConn(b);}
 }
 // 받지 못했을 때: 두 번 연달아 못 받으면 숫자를 흐리게 하고 시계를 멈춘 뒤 알림 띠에 한 문장으로 알린다. 다시 받으면 푼다.
 function reached(error){
  if(!error){fails=0;if(down){down='';delete el.dataset.down;paintBanner(last?.features?.board||null);paintConn(last?.features?.board||null);paintStage();}return;}
  if(++fails<2||down)return;
  down=unreachable(error)?ENGINE_DOWN_TEXT:String(error.message||ENGINE_DOWN_TEXT);el.dataset.down='1';clockOn=false;paintBanner(last?.features?.board||null);paintConn(last?.features?.board||null);paintStage();
 }

 // ── 더 보기 ──
 function flow(samples){
  const rows=(Array.isArray(samples)?samples:[]).filter(s=>Array.isArray(s)&&Number.isFinite(s[0])&&Number.isFinite(s[1]));
  if(rows.length<2)return '<p class="jb-sub">1분마다 모은 숫자가 두 개 넘게 쌓이면 보여요.</p>';
  const t0=rows[0][0],t1=rows.at(-1)[0],max=Math.max(1,...rows.map(s=>s[1])),span=Math.max(1,t1-t0);
  const pts=rows.map(([t,n])=>`${((t-t0)/span*100).toFixed(2)},${(38-n/max*34).toFixed(2)}`).join(' ');
  return `<svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="청취자 수 흐름. 가장 많을 때 ${max}명, 지금 ${rows.at(-1)[1]}명"><line x1="0" y1="38" x2="100" y2="38"></line><polyline points="${pts}"></polyline></svg><p class="jb-sub">가장 많을 때 ${num(max)}명 · 마지막 ${num(rows.at(-1)[1])}명 · ${duration(t1-t0)} 동안</p>`;
 }
 function paintMore(m){
  lastMore=m;const people=m.people||[];
  // "방송 중에만 보여요"는 사람 목록 한 곳에만(제목에서 되풀이하지 않는다)
  $('[data-c="people"]').textContent=m.onAir?`${num(people.length)}명`:'';
  paintList($('[data-list="people"]'),people.map(p=>({...p,id:p.tag})),p=>`<li class="jb-row" data-id="${escape(p.tag)}"><div class="jb-main"><div class="jb-n"><button type="button" class="jb-name" data-card="${escape(p.tag)}" data-nick="${escape(p.nickname)}">${escape(p.nickname)}</button>${rowStar(escape,p)}${lidHtml(p.tag,{jl:p.actualTag,escape})}${p.manager?'<span class="jb-pill jb-p-soft">매니저</span>':''}${subPill(escape,p)}</div></div></li>`,{empty:m.onAir?'아직 목록을 받지 못했어요':'방송 중에만 보여요',pill:$('[data-pill="people"]')});
  stars($('[data-list="people"]'));

  const simple=(list,items,line,empty)=>{$(`[data-list="${list}"]`).innerHTML=items.length?items.map(line).join(''):`<li><span class="jb-sub" style="margin:0">${empty}</span></li>`;};
  simple('leaves',m.leaves||[],l=>`<li><span>${escape(l.nickname)}</span><span>${leaveText(l)}</span></li>`,'아직 없어요');
  simple('donors',m.donors||[],(d,i)=>`<li><span>${i+1}. ${escape(d.nickname)}</span><span>${[d.spoon?`${num(d.spoon)}스푼`:'',d.paidHeart?`하트지원 ${num(d.paidHeart)}개`:''].filter(Boolean).join(' · ')}</span></li>`,'아직 후원이 없어요');
  $('[data-flow]').innerHTML=flow(m.samples);$('[data-link]').innerHTML=linkRowsHtml(escape,num,m);
  paintPoints(m.points);
 }
 // 밀린 포인트 작업: 있을 때만. 누르는 중(단추가 막힌 동안)에는 다시 그리지 않는다.
 function paintPoints(v){
  const box=$('[data-points]');if(!box||box.querySelector('[data-points-retry]:disabled'))return;
  const html=v?pointsHtml(escape,num,v):'';box.hidden=!html;if(box._jbHtml!==html){box.innerHTML=html;box._jbHtml=html;}
 }

 // ── 설정 ──
 async function loadSettings(){
  const box=$('[data-form]');
  if(edits.has()&&box.querySelector('[data-f]'))return;
  try{
   const doc=await api('settings');if(!alive())return;settingsDoc=doc;
   const v={...(doc.defaults?.boardSettings||{}),...(doc.settings?.boardSettings||{})},ignore=doc.settings?.miscSettings?.presenceIgnoreTags||doc.defaults?.miscSettings?.presenceIgnoreTags||[];
   // 차분한 화면(2026-11-07): 칸마다 이름 + ⓘ(긴 설명) + 짧은 한 줄. 자주 안 바꾸는 "질문으로 볼 말"은 접는 칸.
   box.innerHTML=`<div class="jb-sec-head"><h2>상황판 설정</h2>${tipHtml('방송 중에 쓰는 봇 인사와 감사 문구 예시를 정해요.\n고친 뒤 [저장]을 눌러야 바뀌어요.')}</div>
    <div class="jb-field"><span class="jb-fl"><label for="jb-greet-text">봇 인사 문구</label>${tipHtml("'봇 인사'를 누르면 봇이 몇 초 뒤에 이 문구를 보내요.\n처음 왔는지, 며칠 만인지 같은 방문 기록은 넣을 수 없어요.")}</span><input id="jb-greet-text" data-f="greetText" maxlength="200" value="${escape(v.greetText||'')}">${varChips('greetText',[['nickname','닉네임']])}${exampleHtml(escape,'greetText',v.greetText||'')}</div>
    <label class="jb-field"><span>1분에 보낼 수 있는 봇 인사</span><select data-f="greetPerMin">${[0,1,2,3].map(n=>`<option value="${n}" ${Number(v.greetPerMin)===n?'selected':''}>${n?`${n}번`:'보내지 않기'}</option>`).join('')}</select></label>
    <div class="jb-field"><span class="jb-fl"><label for="jb-thank-text">감사 문구 예시</label>${tipHtml('봇이 보내지 않고 후원 감사 목록 화면에만 보여요.')}</span><textarea id="jb-thank-text" data-f="thankTemplates">${escape((v.thankTemplates||[]).join('\n'))}</textarea><small>한 줄에 하나씩 적어요.</small>${varChips('thankTemplates',[['nickname','닉네임'],['amount','후원 금액']])}${exampleHtml(escape,'thankTemplates',(v.thankTemplates||[]).join('\n'))}</div>
    <div class="jb-field"><span class="jb-fl"><label for="jb-ignore-tags">방송 기록에서 뺄 계정</label>${tipHtml('시청 화면 계정처럼 방송을 계속 켜 두는 내 다른 계정의 jl 번호를 적어 주세요(방금 들어온 사람 목록에서 jl 번호를 눌러 복사).\n지금 청취자·방금 들어온 사람·리포트·팀전에서 세지 않아요.')}</span><textarea id="jb-ignore-tags" data-f="presenceIgnoreTags" placeholder="jl-12" spellcheck="false">${escape(formatIgnoreTags(ignore))}</textarea><small>내 다른 계정의 jl 번호 · 한 줄에 하나씩, ${IGNORE_MAX}개까지</small></div>
    ${foldHtml('더 자세히',`<div class="jb-field"><span class="jb-fl"><label for="jb-question-words">질문으로 볼 말</label>${tipHtml('언제·뭐·어디 같은 묻는 말은 "…요?", "…까" 처럼 묻는 말투로 끝날 때만 질문으로 봐요.\n그 밖에 더 적은 말은 들어 있기만 하면 질문으로 봐요.\n물음표로 끝나거나 DJ를 부르는 채팅도 질문이에요.')}</span><input id="jb-question-words" data-f="questionWords" value="${escape((v.questionWords||[]).join(', '))}"><small>쉼표로 나눠 적어요.</small></div>`,{key:'board-settings-more',plain:true})}
    <div class="jb-save"><button type="button" class="jb-btn" data-save>저장</button><span class="jb-sub" data-saved style="margin:0"></span></div>`;
   try{wireCalm(box);}catch{}
  }catch(e){if(alive())box.innerHTML=`<p class="jb-sub">${escape(e.message)}</p>`;}
 }
 async function saveSettings(button){
  const box=$('[data-form]'),field=k=>box.querySelector(`[data-f="${k}"]`)?.value??'';
  const value={greetText:field('greetText').trim(),greetPerMin:Number(field('greetPerMin')),thankTemplates:field('thankTemplates').split('\n').map(s=>s.trim()).filter(Boolean),questionWords:field('questionWords').split(/[,，]/).map(s=>s.trim()).filter(Boolean)};
  const ignore=parseIgnoreTags(field('presenceIgnoreTags')),note=box.querySelector('[data-saved]');
  if(ignore.length>IGNORE_MAX){const text=`방송 기록에서 뺄 계정은 ${IGNORE_MAX}개까지 적을 수 있어요.`;if(note)note.textContent=text;toast(text);return;}
  button.disabled=true;const at=edits.seq;
  try{
   if(!settingsDoc)settingsDoc=await api('settings');
   // 기타 설정은 묶음째 바뀌므로 지금 값 전체에 이 목록만 바꿔 보낸다(목록이 그대로면 보내지 않는다).
   const before=settingsDoc.settings?.miscSettings?.presenceIgnoreTags||[],changes={boardSettings:value};
   if(JSON.stringify(before)!==JSON.stringify(ignore))changes.miscSettings={...(settingsDoc.defaults?.miscSettings||{}),...(settingsDoc.settings?.miscSettings||{}),presenceIgnoreTags:ignore};
   const r=await api('settings',{changes,revision:settingsDoc.revision,groupRevisions:settingsDoc.groupRevisions});
   settingsDoc={...settingsDoc,revision:r.revision,groupRevisions:r.groupRevisions,settings:{...settingsDoc.settings,...changes}};
   const ignoreBox=box.querySelector('[data-f="presenceIgnoreTags"]');if(ignoreBox)ignoreBox.value=formatIgnoreTags(ignore);
   const clean=edits.clear(at)||!edits.has();if(note)note.textContent=clean?'저장했어요.':'저장했어요. 그 뒤에 고친 것은 아직 저장하지 않았어요.';toast('상황판 설정을 저장했어요.');
  }catch(e){if(note)note.textContent=e.message;toast(e.message);}finally{button.disabled=false;}
 }

 // ── 탭·단추 ──
 // 고른 탭은 저장하지 않는다(2026-11-17 B1 — 다시 열면 늘 '방송 중', startTab)
 function selectTab(next){
  tab=next;if(stage)el.dataset.wgtab=next;
  for(const b of el.querySelectorAll('.jb-tabs [data-tab]'))b.setAttribute('aria-current',b.dataset.tab===next?'page':'false');
  for(const s of el.querySelectorAll('[data-panel]'))s.hidden=s.dataset.panel!==next;
  if(next==='settings')void loadSettings();else poll.now();
 }
 // 탭 줄: ←·→ 로 옆 단추로 간다(누르기는 Enter·Space). 상황판 안의 탭과 같은 묶음 화면 단추를 한 줄로 오간다.
 el.addEventListener('keydown',e=>{
  const t=e.target.closest?.('.jb-tabs button');if(!t||!['ArrowRight','ArrowLeft'].includes(e.key))return;
  const all=[...el.querySelectorAll('.jb-tabs button')],i=all.indexOf(t),n=all[(i+(e.key==='ArrowRight'?1:all.length-1))%all.length];
  e.preventDefault();n?.focus();
 });
 // 칸 고르기의 [⋯](크기·차례) 창: 한 번에 하나만 열고, 왼쪽 칸에서 열면 화면 밖으로 나가지 않게 오른쪽으로 편다(toggle 은 거품이 없어 capture 로 받는다).
 el.addEventListener('toggle',e=>{
  const d=e.target;if(!d?.matches?.('details.jb-ce-more')||!d.open)return;
  el.querySelectorAll('details.jb-ce-more[open]').forEach(o=>{if(o!==d)o.open=false;});
  const m=d.querySelector('.jb-ce-menu');if(!m)return;delete m.dataset.side;
  const r=m.getBoundingClientRect(),box=el.getBoundingClientRect();if(r.left<Math.max(0,box.left)+4)m.dataset.side='right';
 },true);
 const disarm=b=>{clearTimeout(b._jbTimer);b._stopCountdown?.();delete b._stopCountdown;if(!b.dataset.armed)return;delete b.dataset.armed;b.textContent=b.dataset.label||b.textContent;b.classList.remove('jb-confirm');};
 const askStart=(button,id)=>{
  if(id==='games:chosung')button._stopCountdown=startCountdown(button,()=>disarm(button));
  else button._jbTimer=setTimeout(()=>disarm(button),4000);
 };
 el.addEventListener('click',async e=>{
  const target=e.target.closest?.('button');if(!target||!el.contains(target))return;
  const d=target.dataset;
  // 목록 보기 맨 위 "‹ 상황판": 무대로 돌아간다([목록 n ›]은 무대가 onList 로 알린다)
  if(d.viewBack!==undefined){setView('stage',{focus:true});return;}
  // ── 칸 ↗: 먼치킨 본체가 그 칸만 있는 작은 창(늘 위)을 연다 ──
  if(d.pop){if(!canPop||!isCell(d.pop))return;try{const r=await window.studioWindow.openCard(d.pop);if(r&&!r.reused)toast(`${cellName(d.pop)} 칸을 작은 창으로 띄웠어요. 창 위의 [늘 위] 단추로 늘 위를 켜고 꺼요.`);}catch(err){toast(err?.message||'칸 창을 열지 못했어요.');}return;}
  // ── 방송판: 기능 칸의 '›' · 단추 / 장면 줄 / 칸 고르기 ──
  if(target.closest('.jb-fcell')&&d.go){if(typeof navigate==='function')void navigate(d.go);return;}
  if(d.cardAct){
   const [key,act]=d.cardAct.split(':'),a=cardsNow[key]?.acts?.find(x=>x.id===act);if(!a)return;
   if(a.confirm&&!target.dataset.armed){
    for(const other of el.querySelectorAll('[data-card-act][data-armed],[data-start][data-armed]'))disarm(other);
    target.dataset.armed='1';target.dataset.label=target.textContent;target.textContent=a.confirm;target.classList.add('jb-confirm');
    askStart(target,d.cardAct);return;
   }
   disarm(target);target.disabled=true;target.dataset.busy='1';
   // 끝내기·취소·박제 칸은 5초 미루고 [되돌리기] 띠(undo-band.js — 되돌리면 r 이 null)
   try{const r=await cardActLater(api,{key,act,name:cardsNow[key]?.title||'',...(typeof cardsNow[key]?.subject==='string'?{subject:cardsNow[key].subject}:{})});if(r===null)toast(UNDO_TEXT.undone);if(r?.done)toast(r.done);if(r?.cards&&last&&alive()){last={...last,cards:r.cards};paintCards(last);}}
   catch(err){toast(unreachable(err)?ENGINE_DOWN_TEXT:err.message);}
   delete target.dataset.busy;if(target.isConnected)target.disabled=false;poll.now();return;
  }
  if(layout&&target.closest('[data-scenebar],[data-scenepick],[data-scenetop],[data-picker],.jb-cell-edit')){
   const sc=sceneNow(),cell=target.closest('.jb-cell'),idx=cell?[...$('[data-grid]').children].indexOf(cell):-1;
   // [칸 고르기]는 [설정] 탭에 있다 → 누르면 [방송 중] 탭으로 가서 지금 배치 그대로 칸 위에 고치는 줄을 띄운다
   if(d.edit!==undefined){editing=true;naming=null;setView('list');if(tab!=='live')selectTab('live');applyLayout();try{root.scrollTop=0;}catch{}return;}
   if(d.editDone!==undefined){editing=false;naming=null;delArmed=false;applyLayout();if(saveTimer){clearTimeout(saveTimer);saveTimer=0;void saveLayout();}toast('장면을 저장했어요.');return;}
   if(d.add!==undefined){const pick=$('[data-picker]');pick.hidden=!pick.hidden;target.setAttribute('aria-expanded',String(!pick.hidden));if(!pick.hidden)setHtml(pick,pickerHtml(escape,sc));return;}
   if(d.addCell){if(isCell(d.addCell)&&!sc.cards.some(c=>c[0]===d.addCell)){sc.cards.push([d.addCell,addSize(d.addCell)]);commit();toast(`${cellName(d.addCell)} 칸을 더했어요.`);}return;}
   // 작게·보통·크게: 너비를 4·6·12칸으로(끌어 정한 너비는 지우고, 정한 높이는 그대로)
   if(d.cellSize&&idx>=0){if(SIZES.includes(d.cellSize)&&sc.cards[idx]){const c=sc.cards[idx];sc.cards[idx]=withBox(c.length>2?[c[0],d.cellSize,c[2]]:[c[0],d.cellSize],{w:null});commit();}return;}
   if(d.cellAuto!==undefined&&idx>=0){if(sc.cards[idx]){sc.cards[idx]=withBox(sc.cards[idx],{h:0});commit();toast(`${cellName(sc.cards[idx][0])} 칸 높이를 내용에 맞췄어요.`);}return;}
   // 기본 배치를 처음 고치면 차례가 바뀔 수 있어(freeFromDesk — 봇 목록 보기) 칸 이름으로 자리를 다시 찾는다
   if(d.cellMove&&idx>=0){const key=sc.cards[idx]?.[0];freeFromDesk();const i=sc.cards.findIndex(c=>c[0]===key);if(i>=0){sc.cards=moveCard(sc.cards,i,i+Number(d.cellMove));commit();}return;}
   if(d.cellDel!==undefined&&idx>=0){const [key]=sc.cards.splice(idx,1)[0]||[];commit();if(key)toast(`${cellName(key)} 칸을 뺐어요. [＋ 칸 더하기]로 다시 넣을 수 있어요.`);return;}
   if(d.sceneNew!==undefined){if(layout.scenes.length>=SCENE_MAX)return;naming='new';paintSceneBar();return;}
   if(d.sceneRename!==undefined){naming='rename';paintSceneBar();return;}
   if(d.sceneCancel!==undefined){naming=null;paintSceneBar();return;}
   if(d.sceneOk!==undefined){
    const name=String(el.querySelector('[data-scene-name]')?.value??'').normalize('NFC').replace(/[\u0000-\u001f\u007f]/g,'').trim();
    if(!name){toast('장면 이름을 적어 주세요.');return;}
    if([...name].length>SCENE_NAME_MAX){toast(`장면 이름은 ${SCENE_NAME_MAX}자까지예요.`);return;}
    if(naming==='new'){const id=newSceneId(layout.scenes);layout.scenes.push({id,name,cards:sc.cards.map(copyCard)});layout.current=id;toast(`'${name}' 장면을 만들었어요. 지금 장면의 칸을 그대로 가져왔어요.`);}
    else{sc.name=name;toast('장면 이름을 바꿨어요.');}
    naming=null;commit();return;
   }
   if(d.sceneReset!==undefined){const p=presetScene(sc.id);if(p){sc.cards=p.cards;commit();toast(`'${sc.name}' 장면을 처음 칸으로 되돌렸어요.`);}return;}
   if(d.sceneDel!==undefined){
    if(layout.scenes.length<=1)return;
    if(!delArmed){delArmed=true;paintSceneBar();clearTimeout(delTimer);delTimer=setTimeout(()=>{delArmed=false;paintSceneBar();},4000);return;}
    clearTimeout(delTimer);delArmed=false;const gone=sc.name;layout.scenes=layout.scenes.filter(s=>s.id!==sc.id);layout.current=layout.scenes[0].id;commit();toast(`'${gone}' 장면을 지웠어요.`);return;
   }
  }
  // 진행 중 줄: '›'는 그 화면을 연다. 다른 기능의 칸 안쪽 단추는 그 칸이 맡는다. 후원 감사 칸은 이름 누르기(청취자 카드)만 여기서.
  if(target.closest('[data-running]')){if(d.go&&typeof navigate==='function')void navigate(d.go);return;}
  // 알림 띠의 [봇 다시 켜기]
  if(d.resume!==undefined){target.disabled=true;await resumeBot({api,toast});if(target.isConnected)target.disabled=false;poll.now();return;}
  // 알림 띠의 [다시 연결](입장 알림 경고): 스트림만 다시 연다 — 머리줄 알림 띠의 같은 단추(bot-shell.js 'regrade')와 같다.
  if(d.regrade!==undefined){
   target.disabled=true;
   try{const r=await fetch('/api/open-room/reconnect',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'다시 연결하지 못했어요.');toast(j.ok?'스푼 연결을 다시 맺었어요. 봇 계정이 매니저면 이제 들어온 사람에게 바로 인사해요.':'지금은 다시 연결할 방송이 없어요.');}
   catch(err){toast(unreachable(err)?ENGINE_DOWN_TEXT:err.message);}
   if(target.isConnected)target.disabled=false;poll.now();return;
  }
  // 바로 시작: 처음 누르면 물어보고(4초), 한 번 더 누르면 시작한다
  if(d.start){
   const item=starts.get(d.start);if(!item)return;
   if(!target.dataset.armed){
    for(const other of el.querySelectorAll('[data-start][data-armed]'))disarm(other);
    target.dataset.armed='1';target.dataset.label=target.textContent;target.textContent=item.ask;target.classList.add('jb-confirm');
    askStart(target,d.start);return;
   }
   disarm(target);target.disabled=true;
   try{const text=await item.run({...wctx,page:item.page});if(text)toast(text);}catch(err){toast(unreachable(err)?ENGINE_DOWN_TEXT:err.message);}
   if(target.isConnected)target.disabled=false;poll.now();return;
  }
  if(d.qmore){questionsAll=d.qmore==='all';const box=$('[data-miss]');box._jbHtml='';if(last?.features?.board){box.hidden=true;paintQuestions(last.features.board);}return;}
  // 지정 채팅 ☆: 지정 채팅(통합판은 송출 창, 봇 프로그램은 오른쪽 채팅 칸)에 넣거나 뺀다(이 PC에 DJ 계정별로 저장, 봇 프로그램은 기록 주인 번호별 따로)
  if(target.classList.contains('fc-star')){try{focusStore().toggle(starPerson(target));}catch(err){toast(err.message);}try{paintStar(target);}catch{}return;}
  if(target.closest('[data-sec="thanks"]')){if(d.card)cardOf(d.card,d.nick);return;}
  // 기다리는 일 알림: 그 화면을 연다
  if(d.notice){if(typeof navigate==='function')void navigate(d.notice);return;}
  if(d.tab){selectTab(d.tab);return;}
  // 탭 줄의 같은 묶음 화면(신청곡·후원 감사·메뉴판 신청)
  if(d.family){if(typeof navigate==='function')void navigate(d.family);return;}
  // 방금 들어온 사람 "n명 더 보기"·"접기"
  if(d.jmore!==undefined){joinsAll=!joinsAll;if(last?.features?.board)paintJoins(last.features.board);return;}
  if(d.pill){const ul=$(`[data-list="${d.pill}"]`);if(ul){ul.scrollTop=0;ul._repaint?.();}return;}
  if(d.card){cardOf(d.card,d.nick);return;}
  if(d.save!==undefined){void saveSettings(target);return;}
  // 문구에 넣기: 그 칸의 커서 자리에 넣고, 고친 것으로 센다
  if(d.var&&d.varFor){
   const box=el.querySelector(`[data-f="${d.varFor}"]`);if(!box)return;
   const value=`{${d.var}}`,start=box.selectionStart??box.value.length,end=box.selectionEnd??start;
   box.value=box.value.slice(0,start)+value+box.value.slice(end);box.focus();try{box.setSelectionRange(start+value.length,start+value.length);}catch{}
   box.dispatchEvent(new Event('input',{bubbles:true}));return;
  }
  if(d.pointsRetry!==undefined){
   target.disabled=true;
   try{const r=await api('points/retry',{}),left=(Number(r.pending)||0)+(Number(r.stuck)||0);toast(left?`아직 ${num(left)}건이 남았어요. 통장(봇)이 켜져 있는지 확인해 주세요.`:'밀린 포인트 작업을 모두 마쳤어요.');target.disabled=false;paintPoints(r);}
   catch(err){target.disabled=false;toast(err.message);}
   return;
  }
  if(d.greeted){
   const on=target.getAttribute('aria-pressed')!=='true',undo=pressNow(target,on,{row:target.closest('li')});
   try{await api('f/board',{action:'greeted',id:d.greeted,on});}catch(err){undo();toast(err.message);}poll.now();return;
  }
  if(d.greet){
   target.disabled=true;
   try{await api('f/board',{action:'greet',id:d.greet});target.remove();toast('봇이 몇 초 뒤에 인사해요.');}catch(err){target.disabled=false;toast(err.message);}poll.now();return;
  }
  if(d.answered||d.dismiss){
   const li=target.closest('li');if(li)li.hidden=true;
   try{await api('f/board',{action:d.answered?'answered':'dismiss',id:d.answered||d.dismiss});}catch(err){if(li)li.hidden=false;toast(err.message);}poll.now();
  }
 });

 // 설정 칸을 고치면 방송 관리 창에 알린다(처음 한 번)
 for(const type of ['input','change'])el.addEventListener(type,e=>{if(!e.target?.closest?.('[data-form]')||!e.target.matches?.('[data-f]'))return;const ex=el.querySelector(`[data-example-for="${e.target.dataset.f}"]`);if(ex)ex.textContent=exampleLine(e.target.value);if(edits.mark()){const note=$('[data-form] [data-saved]');if(note)note.textContent='저장하지 않은 변경이 있어요.';}});
 // 방송판: 장면 고르기 · 장면 이름 칸(Enter 확인 · Esc 취소) · 칸 끌어 옮기기
 el.addEventListener('change',e=>{const s=e.target?.closest?.('[data-scene]');if(!s||!layout||!layout.scenes.some(x=>x.id===s.value))return;layout.current=s.value;delArmed=false;commit();});
 el.addEventListener('keydown',e=>{if(!e.target?.matches?.('[data-scene-name]'))return;if(enterKey(e)){e.preventDefault();el.querySelector('[data-scene-ok]')?.click();}else if(e.key==='Escape'){e.preventDefault();naming=null;paintSceneBar();}});
 // 칸 끌어 옮기기: 칸 고르는 동안은 칸 위 줄의 ⠿ 이름, 언제든 칸 왼쪽 위 ⠿(jb-mv). 놓을 칸의 앞·뒤에 파란 막대로 놓일 자리를 보여 준다.
 const grid=$('[data-grid]'),dropOff=()=>{for(const x of grid.querySelectorAll('[data-drop]'))delete x.dataset.drop;for(const x of grid.querySelectorAll('.jb-dragging'))x.classList.remove('jb-dragging');};
 grid.addEventListener('dragstart',e=>{
  const h=e.target?.closest?.('[data-drag],.jb-mv');if(!h||!layout||rz)return;
  if(h.matches('[data-drag]')&&!editing)return;
  const cell=h.closest('.jb-cell');if(!cell||cell.parentElement!==grid)return;
  dragFrom=[...grid.children].indexOf(cell);cell.classList.add('jb-dragging');
  try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',cell.dataset.cell);if(h.classList.contains('jb-mv')){const r=cell.getBoundingClientRect();e.dataTransfer.setDragImage(cell,Math.max(0,e.clientX-r.left),Math.max(0,e.clientY-r.top));}}catch{}
 });
 // 놓을 자리: 넓은 칸(상황판 너비의 3/4 넘게)은 위·아래 반쪽, 나머지는 왼쪽·오른쪽 반쪽으로 앞·뒤를 정한다
 const dropSide=(c,e)=>{const r=c.getBoundingClientRect(),g=grid.getBoundingClientRect();return r.width>g.width*0.74?(e.clientY>r.top+r.height/2?'bottom':'top'):(e.clientX>r.left+r.width/2?'right':'left');};
 grid.addEventListener('dragover',e=>{
  if(dragFrom<0)return;const c=e.target?.closest?.('.jb-cell');if(!c||c.parentElement!==grid)return;e.preventDefault();
  try{e.dataTransfer.dropEffect='move';}catch{}
  const side=[...grid.children].indexOf(c)===dragFrom?'':dropSide(c,e);
  if((c.dataset.drop||'')!==side){for(const x of grid.querySelectorAll('[data-drop]'))if(x!==c)delete x.dataset.drop;if(side)c.dataset.drop=side;else delete c.dataset.drop;}
 });
 grid.addEventListener('drop',e=>{
  if(dragFrom<0||!layout)return;e.preventDefault();
  const c=e.target?.closest?.('.jb-cell'),t=c&&c.parentElement===grid?[...grid.children].indexOf(c):-1,from=dragFrom,side=c?.dataset.drop||(c?dropSide(c,e):'');
  dragFrom=-1;dropOff();if(t<0||t===from)return;
  // 기본 배치를 처음 고치면 차례가 바뀔 수 있어(freeFromDesk — 봇 목록 보기) 칸 이름으로 자리를 다시 찾는다. 차례가 그대로면(통합판) 예전과 같은 자리.
  const keys=[...grid.children].map(x=>x.dataset.cell),fromKey=keys[from],toKey=keys[t];
  freeFromDesk();
  const sc=sceneNow(),now=sc.cards.map(x=>x[0]),f=now.indexOf(fromKey),t2=now.indexOf(toKey);if(f<0||t2<0)return;
  const to=dropIndex(f,t2,side==='right'||side==='bottom');if(to===f)return;
  sc.cards=moveCard(sc.cards,f,to);if(!editing)saveNote=`${cellName(sc.cards[to][0])} 칸 자리를 저장했어요.`;commit();
 });
 grid.addEventListener('dragend',()=>{dragFrom=-1;dropOff();});

 // ── 칸 크기 바꾸기: 오른쪽 아래 모서리(너비·높이)·오른쪽 끝(너비)·아래 끝(높이)을 끈다. 너비는 12칸 줄의 칸 단위, 높이는 10px 단위로 맞춘다.
 // 끄는 동안 바로 그 크기로 그리고(다른 칸도 따라 움직인다) "6칸 × 320px" 를 보여 주고, 손을 떼면 한 번 저장한다(0.5초 뒤).
 // 화면 크게 보기(body zoom)에서는 마우스가 움직인 거리를 배율로 나눈다.
 const zoomOf=el=>{const z=Number(el?.currentCSSZoom);if(Number.isFinite(z)&&z>0)return z;try{const r=el.getBoundingClientRect();return el.offsetWidth&&r.width?r.width/el.offsetWidth:1;}catch{return 1;}};
 const clampTo=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const say=text=>{const p=$('[data-rz-say]');if(p){p.textContent='';p.textContent=text;}};
 // 제어실 기본 3칸 배치를 처음 고칠 때: 지금 보이는 모양과 비슷한 너비를 칸마다 정해 jb-free 로 바꾼다(높이는 내용대로)
 function freeFromDesk(){
  if(!grid.classList.contains('desk-default-board')||!layout)return false;
  // 봇의 목록 보기는 기본 장면을 숫자 한 줄 + 62:38 두 줄로 보인다 → 지금 보이는 모양과 비슷하게(통합판은 예전 3칸 배치 그대로 deskWidths)
  const plan=stage?listWidths():deskWidths(grid.clientWidth),sc=sceneNow();
  sc.cards=sc.cards.map(c=>withBox(c,{w:plan[c[0]]??plan.other}));
  // 차례도 보이는 대로(봇 목록 보기만): 숫자 → 후원 감사 → 방금 들어온 사람 → 질문 → 진행 중 → 기다리는 일 → 바로 시작. 칸 상자도 그 차례로 옮기되
  //  지금 잡고 있는 칸(끄는 중·초점이 있는 칸)은 그 자리에 두고 나머지를 그 앞뒤로 놓는다(끌기·초점이 풀리지 않게).
  if(stage){
   sc.cards=listOrder(sc.cards);
   const cells=sc.cards.map(c=>grid.querySelector(`:scope>.jb-cell[data-cell="${c[0]}"]`)).filter(Boolean);
   let held=rz?.cell||null;try{held=held||document.activeElement?.closest?.('.jb-cell')||null;}catch{}
   const at=cells.indexOf(held);
   if(at<0)for(const c of cells)grid.append(c);
   else{for(const c of cells.slice(0,at))grid.insertBefore(c,held);let ref=held;for(const c of cells.slice(at+1)){ref.after(c);ref=c;}}
  }
  grid.classList.remove('desk-default-board');syncBoxes();relayout();return true;
 }
 // 칸의 지금 너비(칸 수): 직접 정했으면 그 값, 아니면 보이는 너비로 잰다
 const widthOfCell=(cell,card,m)=>hasBox(card)&&card[2].w!==undefined?card[2].w:clampTo(Math.round((cell.offsetWidth+m.gap)/(m.unit+m.gap)),WIDTH_MIN,WIDTH_MAX);
 function sizeTag(cell,text){
  let tag=cell.querySelector(':scope>.jb-size-tag');
  if(!tag){tag=document.createElement('span');tag.className='jb-size-tag';tag.setAttribute('aria-hidden','true');cell.append(tag);}
  tag.textContent=text;clearTimeout(tag._jbTimer);
  if(!rz||rz.cell!==cell)tagLater(tag,1400);
 }
 // 크기 글은 칸마다 따로 잠시 뒤에 지운다(다른 칸을 이어서 끌어도 앞 칸의 글이 남지 않게)
 function tagLater(tag,ms){clearTimeout(tag._jbTimer);tag._jbTimer=setTimeout(()=>tag.remove(),ms);tagTimer=tag._jbTimer;}
 // 한 칸에 크기를 정한다(patch {w?,h?}) → 그린다. 바뀌었으면 true.
 function setBox(key,patch){
  const sc=sceneNow(),i=sc.cards.findIndex(c=>c[0]===key);if(i<0)return false;
  const next=withBox(sc.cards[i],patch);if(JSON.stringify(next)===JSON.stringify(sc.cards[i]))return false;
  sc.cards[i]=next;syncBoxes();relayout();return true;
 }
 grid.addEventListener('pointerdown',e=>{
  const h=e.target?.closest?.('[data-rz]');if(!h||e.button!==0||!layout||solo)return;
  const cell=h.closest('.jb-cell');if(!cell||cell.parentElement!==grid)return;
  const card=sceneNow().cards.find(c=>c[0]===cell.dataset.cell);if(!card)return;
  e.preventDefault();const m=measure();
  rz={key:card[0],cell,dir:h.dataset.rz,x:e.clientX,y:e.clientY,zoom:zoomOf(grid),w:widthOfCell(cell,card,m),h:cardHeight(card)||Math.round(cell.offsetHeight),narrow:m.narrow,unit:m.unit+m.gap,changed:false,id:e.pointerId,handle:h,warned:false};
  try{h.setPointerCapture(e.pointerId);}catch{}
 });
 grid.addEventListener('pointermove',e=>{
  if(!rz||e.pointerId!==rz.id)return;
  const dx=(e.clientX-rz.x)/rz.zoom,dy=(e.clientY-rz.y)/rz.zoom,patch={};
  // 모서리를 옆으로만 끌면 너비만, 위아래로만 끌면 높이만 바꾼다(한 번 움직인 쪽은 끝까지 따라간다 — 높이를 모르게 고정하지 않게)
  if(rz.dir!=='s'){
   if(rz.narrow){if(!rz.warned&&Math.abs(dx)>20){rz.warned=true;say('창이 좁아서 칸이 한 줄로 쌓여 있어요. 지금은 높이만 바꿀 수 있어요.');}}
   else{const w=clampTo(Math.round(rz.w+dx/rz.unit),WIDTH_MIN,WIDTH_MAX);if(w!==rz.w)rz.wMoved=true;if(rz.wMoved)patch.w=w;}
  }
  if(rz.dir!=='e'){if(Math.abs(dy)>=HEIGHT_STEP/2)rz.hMoved=true;if(rz.hMoved)patch.h=clampTo(Math.round((rz.h+dy)/HEIGHT_STEP)*HEIGHT_STEP,HEIGHT_MIN,HEIGHT_MAX);}
  if(!rz.changed){
   if(patch.w===undefined&&patch.h===undefined)return; // 아직 움직이지 않음
   rz.changed=true;
   // 기본 3칸 배치를 처음 고치면 칸마다 너비를 정해 두고, 이 칸의 시작 너비도 그 값으로
   if(freeFromDesk()){const c2=sceneNow().cards.find(c=>c[0]===rz.key);if(c2&&hasBox(c2)&&c2[2].w!==undefined){rz.w=c2[2].w;if(patch.w!==undefined)patch.w=clampTo(Math.round(rz.w+dx/rz.unit),WIDTH_MIN,WIDTH_MAX);}}
   rz.cell.classList.add('jb-resizing');el.dataset.rzdir=rz.dir;
  }
  setBox(rz.key,patch);
  const card=sceneNow().cards.find(c=>c[0]===rz.key);
  if(card)sizeTag(rz.cell,boxText(rz.narrow?GRID_COLS:widthOfCell(rz.cell,card,measure()),cardHeight(card)));
 });
 function endResize(e){
  if(!rz||(e&&e.pointerId!==rz.id))return;
  const done=rz;rz=null;
  try{done.handle.releasePointerCapture(done.id);}catch{}
  done.cell.classList.remove('jb-resizing');delete el.dataset.rzdir;
  const tag=done.cell.querySelector(':scope>.jb-size-tag');if(tag)tagLater(tag,1200);
  if(!done.changed)return;
  const card=sceneNow().cards.find(c=>c[0]===done.key);
  if(card)say(`${cellName(card[0])} 칸 ${boxText(done.narrow?GRID_COLS:widthOfCell(done.cell,card,measure()),cardHeight(card))}`);
  paintEdit();saveNote='칸 크기를 저장했어요.';commit();
 }
 grid.addEventListener('pointerup',endResize);grid.addEventListener('pointercancel',endResize);grid.addEventListener('lostpointercapture',endResize);
 // 모서리 두 번 누르기: 높이를 내용에 맞춘다
 grid.addEventListener('dblclick',e=>{
  const h=e.target?.closest?.('.jb-rz-se,.jb-rz-s');if(!h||!layout)return;const cell=h.closest('.jb-cell');if(!cell)return;
  e.preventDefault();
  if(setBox(cell.dataset.cell,{h:0})){paintEdit();saveNote=`${cellName(cell.dataset.cell)} 칸 높이를 내용에 맞췄어요.`;commit();}
  else toast('이미 내용에 맞춘 높이예요.');
 });
 // 키보드: 모서리 단추에서 ←→ 너비 1칸(Shift 3칸) · ↑↓ 높이 10px(Shift 50px) · Delete·Backspace 높이 자동
 grid.addEventListener('keydown',e=>{
  const h=e.target?.closest?.('.jb-rz-se');if(!h||!layout||e.altKey||e.ctrlKey||e.metaKey)return;
  const keyName=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Delete','Backspace'].includes(keyName))return;
  const cell=h.closest('.jb-cell');if(!cell)return;e.preventDefault();
  freeFromDesk();
  const card=sceneNow().cards.find(c=>c[0]===cell.dataset.cell);if(!card)return;
  const m=measure(),patch={};
  if(keyName==='ArrowLeft'||keyName==='ArrowRight'){
   if(m.narrow){say('창이 좁아서 칸이 한 줄로 쌓여 있어요. 지금은 높이만 바꿀 수 있어요.');return;}
   patch.w=clampTo(widthOfCell(cell,card,m)+(keyName==='ArrowRight'?1:-1)*(e.shiftKey?3:1),WIDTH_MIN,WIDTH_MAX);
  }else if(keyName==='ArrowUp'||keyName==='ArrowDown'){
   const base=cardHeight(card)||Math.round(cell.offsetHeight/HEIGHT_STEP)*HEIGHT_STEP;
   patch.h=clampTo(base+(keyName==='ArrowDown'?1:-1)*(e.shiftKey?50:10),HEIGHT_MIN,HEIGHT_MAX);
  }else patch.h=0;
  if(!setBox(card[0],patch)){say(keyName==='Delete'||keyName==='Backspace'?'이미 내용에 맞춘 높이예요.':'더 바꿀 수 없는 크기예요.');return;}
  const now=sceneNow().cards.find(c=>c[0]===card[0]),text=boxText(m.narrow?GRID_COLS:widthOfCell(cell,now,measure()),cardHeight(now));
  sizeTag(cell,text);say(`${cellName(card[0])} 칸 ${text}`);paintEdit();saveNote='칸 크기를 저장했어요.';commit();
 });
 ro?.observe(grid);
 adoptLayout(null);
 ensureStage();

 // ── 새로 받기: 보이는 동안만 ──
 const poll=poller(async()=>{
  try{
   if(tab==='live'){const epoch=layoutEpoch,data=await api('board');if(alive()){reached(null);paintLive(data,epoch);}}
   else if(tab==='more'){
    // 밀린 포인트 작업(GET /api/bot/points)도 함께(못 받으면 그 칸만 숨긴다).
    const [m,points]=await Promise.all([api('f/board/more'),api('points').catch(()=>null)]);
    if(alive()){reached(null);paintMore({...m,points});}
   }
  }catch(e){if(alive())reached(e);}
 },()=>boardPollMs({tab,solo}),{alive});
 // 방송 시간은 1초마다(화면에서만 센다)
 const tick=setInterval(()=>{if(!alive()){clearInterval(tick);return;}if(document.hidden||!clockOn||!startedAt)return;const text=clock(Date.now()-startedAt);for(const c of el.querySelectorAll('[data-clock]'))if(c.textContent!==text)c.textContent=text;},1000);
 if(tab==='settings')void loadSettings();
 // 화면을 떠날 때 저장을 기다리던 장면은 바로 저장한다
 const offThanks=onKeyAction('bot.thanks',()=>stage?.sendNow?.()?undefined:false);
 return()=>{poll.stop();clearInterval(tick);offThanks();stage?.destroy();clearTimeout(delTimer);for(const t of el.querySelectorAll('.jb-size-tag'))clearTimeout(t._jbTimer);ro?.disconnect();if(layoutFrame){cancelAnimationFrame(layoutFrame);layoutFrame=0;}rz=null;if(saveTimer){clearTimeout(saveTimer);saveTimer=0;void saveLayout();}};
}
