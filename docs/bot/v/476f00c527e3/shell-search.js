// 방송 관리 창 틀(manager.js)의, 문서 없이 도는 조각: 메뉴 묶음 · 봇 상태 글 · 저장 줄 글 · 알림(토스트) · 짧은 날짜 · 메뉴·설정 찾기.
// 노드 시험(tests/split/munchkin-frame.test.mjs)에서 바로 불러 쓴다. 화면을 만지는 일은 manager.js 가 한다.

// ── 왼쪽 메뉴 묶음. 열쇠(operate·fun·voice·listeners·settings·kiugi·album·toolbox)는 feature-pages.js 의 group 과 같다. 순서 = 화면에 보이는 순서. ──
// 2026-10-04 사용자: "카테고리가 너무 많다" → 비슷한 화면은 메뉴 한 줄 + 화면 위 탭(PAGE_FAMILIES)으로 묶는다.
// 2026-10-22: 방송 분위기(mood)는 "방송 중" 묶음 — 게임·이벤트 다음.
// 2026-10-07: "콘텐츠"(fun) 묶음. 봇 설정의 "콘텐츠별 설정"(contents)과는 다른 것이다.
// 2026-11-05: 키우기(kiugi)·추억앨범(album)은 맨 끝에 묶음 하나씩(왼쪽 아이콘 줄 아래쪽에도 단추). 키우기 메뉴 이름은 늘 "키우기"(캐릭터 이름을 따르지 않는다).
//  추억앨범은 봇 프로그램에만 있다(다른 판은 manager.js hiddenPages 가 메뉴를 지운다 — album-ui.js).
// 이준 산책(walk)은 통합판에만 남는다(봇 프로그램은 manager.js BOT_HIDDEN_PAGES 로 메뉴를 지운다).
// 2026-11-05 사용자 "소리에 마우스를 올리면 룰렛·운세·펀딩처럼 소리와 상관없는 게 나와 — 콘텐츠 탭을 만들어 옮기든지" + "전체 메뉴가 복잡해":
//  예전 "봇 설정" 한 묶음(12개)을 셋으로 나눴다 — 콘텐츠(게임·이벤트·룰렛·운세·펀딩·실드·최초 박제판) · 인사·소리(입장·감사·효과음·단축 명령어) · 설정(기타·방송 종류별·매니저 + 예전 "프로그램").
//  열쇠: voice 가 새로 생기고 content(봇 설정)는 없어졌다. desc = 전체 메뉴 칸의 한 줄 설명.
// 2026-11-07: 명령어 모음(manual — DJ 설명서: 청취자용·DJ·매니저용 명령어 한 쪽, 복사·인쇄)은 "방송 중" 묶음 끝.
export const MENU_GROUPS=Object.freeze([
 {key:'operate',label:'방송 중',desc:'방송하면서 보는 화면',pages:['home','board','quickdeck','mood','report','manual','diagnosis']},
 // 뽑기판(pick, 2026-11-10)은 최초 박제판 바로 뒤 · 스티커(sticker, 2026-12-09 도감·스티커별 보상)는 최초 박제판과 뽑기판 사이
 // 모든 콘텐츠(play — 카드판, 2026-12-12 UIUX 고침 5)는 콘텐츠 묶음 맨 앞(봇 프로그램만 — manager.js hiddenPages)
 {key:'fun',label:'콘텐츠',desc:'청취자와 함께 노는 것',pages:['play','playroom','events','battle','roulette','fortune','funding','shield','firstboard','sticker','flows','mkshop','pick','walk']},
 // 구독자 혜택(subscriber, 2026-11-07)은 인사 묶음(감사·지정 인사) 바로 뒤
 {key:'voice',label:'인사·소리',desc:'봇 인사·효과음·읽어 주기',pages:['entry','greet','subscriber','sound','hotkeys']},
 {key:'listeners',label:'청취자',desc:'청취자 기록과 통장',pages:['people','bank','activity','openlinks']},
 // 봇 말투(tone, 2026-11-14)는 기타 기능 바로 뒤 · 휴대폰 리모컨(phoneremote, 2026-11-14)은 매니저 다음(봇 프로그램 개인용·배포용에만 — manager.js BOT_ONLY_PAGES)
 // 이 PC(device — 화면·소리·백업, 2026-12-12 UIUX 고침 3 설정 한 창)는 설정 묶음 맨 끝(봇 프로그램만 — manager.js hiddenPages)
 {key:'settings',label:'설정',desc:'연결과 봇 기본 설정',pages:['spoonlink','misc','tone','contents','managers','phoneremote','access','phonebot','sync','device']},
 {key:'kiugi',label:'키우기',desc:'몬스터를 키워 보스를 잡고 영토를 넓혀요',pages:['kiugi']},
 {key:'album',label:'추억앨범',desc:'내 방송의 추억을 모아요',pages:['album']},
 // 유용한 도구(toolbox, 2026-11-28): 먼치킨 송출·SoundDeck 받기(먼치킨.com/tools) — 추억앨범 뒤 맨 끝(왼쪽 아이콘 줄 아래쪽에도 단추). 봇 프로그램에만(manager.js BOT_ONLY_PAGES).
 {key:'toolbox',label:'유용한 도구',desc:'SoundDeck 받기',pages:['toolbox']}
].map(g=>Object.freeze({...g,pages:Object.freeze(g.pages)})));
// 봇 프로그램이 부르는 묶음 이름(2026-12-06 1.0.0 다듬기 이름1 — B8·S13 남은): 봇 왼쪽 아이콘 줄(control-desk.js RAIL_BOT)은 '방송 중' 묶음을 '방송'이라 부른다.
//  송출 창 안 먼치킨 메뉴(studio-munchkin.js)·끼워 넣기 머리 줄(embed-mode.js)·봇 전체 메뉴 창 묶음 제목도 이 이름 — 통합판은 MENU_GROUPS 이름 그대로.
export const BOT_GROUP_NAMES=Object.freeze({operate:'방송'});
export const botGroupLabel=key=>BOT_GROUP_NAMES[key]||MENU_GROUPS.find(g=>g.key===key)?.label||'';
// 화면 열쇠 → 그 화면이 든 메뉴 묶음 열쇠(묶음 탭 화면은 그 묶음 메뉴가 든 묶음). 없으면 null. 왼쪽 아이콘 줄의 불(aria-current)이 쓴다.
export function groupOf(key){const f=Object.values(PAGE_FAMILIES).find(x=>x.menu===key||x.pages.some(([k])=>k===key));const menu=f?f.menu:key;return MENU_GROUPS.find(g=>g.pages.includes(menu))?.key||null;}
// manager.js 가 쓰는 모양({묶음 열쇠: [화면 열쇠…]}, 고칠 수 있는 사본)
export const menuGroups=()=>Object.fromEntries(MENU_GROUPS.map(g=>[g.key,[...g.pages]]));
// ── 화면 묶음: 메뉴에는 한 줄(menu)만 두고, 그 묶음의 화면을 열면 화면 위에 탭(pages)이 뜬다. ──
// menu 가 묶음의 첫 화면과 같으면(상황판) 그 화면 자체가 메뉴이고, 다르면(events·greet) 메뉴를 누를 때 마지막으로 본 탭을 연다.
// 묶음 안 화면은 메뉴에 단추가 없지만(숨김) 주소·찾기·즐겨찾기·다른 화면의 "›" 단추로는 그대로 열린다.
export const PAGE_FAMILIES=Object.freeze({
 // 2026-10-23 사용자 "게임 이벤트에서 메뉴판 상점 이건 빼자": 상점(shop)은 게임·이벤트에서 빼고, 남은 "메뉴판 신청" 목록을 상황판 묶음의 탭으로
 board:Object.freeze({menu:'board',label:'방송 상황판',pages:Object.freeze([['board','상황판'],['songs','신청곡'],['thanklist','후원 감사'],['shop','메뉴판 신청']])}),
 // 밸런스 게임(balance, 2026-11-14)은 OX 서바이벌 바로 뒤 · 인생게임(life, 2026-11-28 채팅 게임 — 화면은 feature-pages.js·life-ui.js)은 냥스피 바로 뒤
 events:Object.freeze({menu:'events',label:'게임·이벤트',pages:Object.freeze([['games','미니게임'],['ox','OX 서바이벌'],['balance','밸런스 게임'],['lucky','럭키 드로우'],['gauge','하트 게이지'],['teams','팀대항전'],['auction','경매'],['soundshop','효과음 상점'],['stock','냥스피'],['life','인생게임']])}),
 greet:Object.freeze({menu:'greet',label:'감사·지정 인사',pages:Object.freeze([['thanks','감사인사'],['greetings','지정 인사']])})
});
// 상황판 탭 한 줄(2026-11-17 UI 검토 B1 — 예전에는 묶음 탭(상황판·신청곡·후원 감사·메뉴판 신청) · 상황판 탭(방송 중·더 보기·설정) · 장면 줄이 세 줄로 쌓였다):
//  상황판 안의 탭(방송 중·더 보기·설정)과 같은 묶음 화면(신청곡·후원 감사·메뉴판 신청)을 한 줄로. 상황판 화면(board-ui.js)과 그 묶음 화면 위 탭 줄(manager.js)이 같은 줄을 그린다.
//  열쇠: 'board:<탭>' = 상황판의 그 탭, 그 밖 = 그 화면. pages = 이 판에 있는 묶음 화면 [[열쇠,이름]…](상황판 자신은 빼고 쓴다 — simpleTabs 로 거른 뒤).
export const BOARD_TABS=Object.freeze([['live','방송 중'],['more','더 보기'],['settings','설정']]);
export function boardRow(pages=[]){
 const own=BOARD_TABS.map(([k,l])=>['board:'+k,l]),rest=(Array.isArray(pages)?pages:[]).filter(([k])=>k!=='board');
 return[own[0],own[1],...rest,own[2]];
}
// 메뉴에만 있는 열쇠(화면이 따로 없고 묶음의 탭으로 간다): events, greet
export const FAMILY_MENUS=Object.freeze(Object.values(PAGE_FAMILIES).filter(f=>!f.pages.some(([k])=>k===f.menu)).map(f=>f.menu));
// 화면 열쇠 → 그 화면이 든 묶음 열쇠(없으면 null). 메뉴 열쇠(events)를 주면 그 묶음.
export function familyOf(key){for(const [name,f]of Object.entries(PAGE_FAMILIES))if(f.menu===key||f.pages.some(([k])=>k===key))return name;return null;}
// 메뉴 단추가 숨는 화면(묶음의 탭으로만 보이는 것): 상황판 묶음의 신청곡·후원 감사, events·greet 묶음의 모든 탭
export const familyMember=key=>{const f=familyOf(key);return Boolean(f)&&PAGE_FAMILIES[f].menu!==key;};
// 묶음 메뉴를 눌렀을 때 열 화면: 마지막으로 본 탭(있고 이 판에 있으면), 아니면 첫 탭. has(key) = 이 판에 있는 화면인지.
export function familyTarget(name,last,has=()=>true){const f=PAGE_FAMILIES[name];if(!f)return null;const keys=f.pages.map(([k])=>k).filter(k=>has(k));return keys.includes(last)?last:keys[0]||null;}
// 봇 프로그램에서 메뉴·찾기·고정에 내놓지 않는 화면(주소로는 열린다). 기록 이어받기(records)를 2026-11-05 모든 판에서 뺀 뒤로는 없다.
export const BOT_QUIET_PAGES=Object.freeze([]);
// ── 간단 모드(2026-11-07 — 사용자 11/5·11/7 "UI 너무 복잡", 보고서 12번): 메뉴(왼쪽 아이콘 줄·펼침·전체 메뉴·묶음 화면 위 탭)에 자주 쓰는 화면만 보인다. ──
// 화면을 지우거나 막지 않는다 — 메뉴 찾기(Ctrl+K)·즐겨찾기·다른 화면의 › 단추·전체 메뉴의 [모든 메뉴 보기]로는 모든 화면이 그대로 열린다.
// 켜고 끄는 곳: ⋯ 메뉴 · 전체 메뉴 아래(simple-mode.js). 값은 이 PC 화면 설정 'jun-simple'(백업·PC 옮기기에 함께 간다 — ui-preferences).
// 처음 값: 새로 시작한 기록(새 설치 — 기록을 시작하기 전)은 켜짐, 이미 쓰던 기록은 꺼짐(쓰던 사람의 화면이 갑자기 바뀌지 않게). 봇 프로그램에만 있다.
export const SIMPLE_KEY='jun-simple';
// 남기는 화면: 대시보드·방송 상황판(+후원 감사 탭)·명령어 모음 · 게임·이벤트의 미니게임·룰렛 · 입장·감사·지정 인사·효과음·TTS·단축 명령어 · 키우기 · 스푼 연결
//  + 청취자 카드·통장(2026-11-08 사용자 "응 넣어") + 유용한 도구(2026-11-28 — 받기 안내라 누구에게나 필요)
//  + 모든 콘텐츠(play — 왼쪽 콘텐츠 단추가 여는 카드판)·화면·소리·백업(device — ⋯ 의 설정 한 줄이 여는 화면) — 2026-12-12 UIUX 고침 3·5
export const SIMPLE_PAGES=Object.freeze(['home','board','thanklist','manual','play','events','games','roulette','entry','greet','thanks','greetings','sound','hotkeys','kiugi','spoonlink','people','bank','toolbox','device']);
export const simplePage=key=>SIMPLE_PAGES.includes(key);
// 아직 쓰는 사람이 없어 비어 보이는 새 기능(방 대항전 · 추억앨범 베타): 간단 모드에서는 숨고, 전체 메뉴에서는 이름 옆에 "새 기능" 작은 표시.
// (이용권은 ⋯ 메뉴 › 내 계정 안에 있어 간단 모드에서도 그대로 보인다.)
// 뽑기판(pick, 2026-11-10)도 새 기능 · 인생게임(life, 2026-11-28 — 처음엔 꺼짐, DJ 가 켬)도
// 스티커(sticker, 2026-12-09)도 새 기능
export const NEW_PAGES=Object.freeze(['battle','album','pick','life','sticker','flows','mkshop']);
export const NEW_TAG='새 기능';
// 저장된 값 → true(켜짐) · false(꺼짐) · null(아직 정하지 않음)
export const readSimple=value=>value==='1'?true:value==='0'?false:null;
// 처음 정할 때(값이 없을 때): 기록이 아직 없으면(새 설치) 켜고, 기록이 있으면 끈다. 심사용은 늘 꺼진 채(스푼이 모든 기능을 보게).
export const simpleDefault=({imported,flavor}={})=>imported===false&&flavor!=='review';
// 묶음 화면 위 탭(게임·이벤트 등): 간단 모드면 자주 쓰는 탭과 지금 보는 탭만
export const simpleTabs=(tabs,current,on)=>on?tabs.filter(([k])=>simplePage(k)||k===current):tabs;
// 모든 메뉴 한눈에(2026-10-25 사용자 "전체 메뉴도 특정 탭에 들어가기 위해서 너무 많은 클릭을 유도"): 예전에는 묶음 탭 → 메뉴 → 화면 위 탭까지 눌러야 했다.
// → 묶음마다 칸 하나, 그 안에 모든 메뉴. 묶음 화면(PAGE_FAMILIES)은 묶음 이름 아래 그 탭들(미니게임·OX·신청곡…)을 바로 — 어떤 화면이든 한 번에 연다.
// has(key): 이 판에 있는 화면인지(메뉴 단추가 있는지) · label(key): 지금 메뉴 이름(바꾼 이름 그대로) · quiet(key): 메뉴에 내놓지 않는 화면.
// simple: 간단 모드 — SIMPLE_PAGES 만(묶음은 남는 탭이 있을 때만). 새 기능(NEW_PAGES)의 줄에는 fresh:true.
// 결과: [{key, label, rows:[{key, text, kind:'page'|'family'|'title'|'tab', fresh?}]}] — 'title' 은 누를 수 없는 묶음 이름(게임·이벤트처럼 따로 화면이 없는 묶음).
export function allMenuRows({has=()=>true,label=k=>k,quiet=()=>false,simple=false}={}){
 const out=[],shown=k=>has(k)&&!quiet(k)&&(!simple||simplePage(k)),mark=(row,key)=>NEW_PAGES.includes(key)?{...row,fresh:true}:row;
 for(const g of MENU_GROUPS){
  const rows=[];
  for(const key of g.pages){
   if(!has(key)||quiet(key))continue;
   const fam=Object.values(PAGE_FAMILIES).find(f=>f.menu===key);
   if(!fam){if(!simple||simplePage(key))rows.push(mark({key,text:label(key),kind:'page'},key));continue;}
   const own=fam.pages.some(([k])=>k===key),tabs=fam.pages.filter(([k])=>k!==key&&shown(k));
   if(simple&&!(own?simplePage(key):tabs.length))continue;
   rows.push({key,text:label(key)||fam.label,kind:own?'family':'title'});
   for(const [k,text] of tabs)rows.push(mark({key:k,text,kind:'tab'},k));
  }
  if(rows.length)out.push({key:g.key,label:g.label,desc:g.desc||'',rows});
 }
 return out;
}

// ── 봇 상태(왼쪽 아래 한 줄 + 단추). 머리줄 알약·알림 띠(bot-shell.js)와 같은 낱말을 쓴다. ──
export const ENGINE_DOWN_TEXT='먼치킨이 잠깐 응답하지 않아요. 곧 다시 이어져요.';
export const PAUSE_ASK_TEXT='한 번 더 누르면 이번 방송 동안 봇이 쉬어요';
export const PAUSED_TOAST='이번 방송 동안 봇이 쉬어요.',RESUMED_TOAST='봇을 다시 켰어요.';
// status = /api/bot/status. down = 엔진이 답하지 않는다. bot = 봇 프로그램(spoon = 스푼 API 봇 상태, attention = 확인이 필요한 방 상태의 짧은 글).
// 결과: {key, text, button:null|{action:'pause'|'resume', label, primary}} — 방송이 없으면 단추가 없다.
export function runState(status,{down=false,bot=false,spoon=null,attention=''}={}){
 if(down||!status)return{key:'down',text:'연결 확인 중',button:null};
 if(status.running)return{key:'running',text:'봇 켜짐',button:{action:'pause',label:'봇 멈추기',primary:false}};
 if(status.starting)return{key:'starting',text:'봇을 켜는 중',button:null};
 if(!status.imported)return{key:'setup',text:'시작하기를 먼저 끝내 주세요',button:null};
 if(bot&&spoon){
  if(spoon.available===false)return{key:'locked',text:'스푼 승인 대기 중',button:null};
  if(!spoon.linked)return{key:'unlinked',text:'스푼 연결 안 됨',button:null};
  if(!spoon.enabled)return{key:'off',text:'봇 꺼짐',button:null};
 }
 if(status.connection?.mode==='paused')return{key:'paused',text:'봇 멈춤',button:{action:'resume',label:'봇 다시 켜기',primary:true}};
 if(bot&&attention)return{key:'attention',text:String(attention),button:null};
 // 통합판: 송출·채팅 연결을 기다리는 까닭을 그대로 보여 준다. 봇 프로그램은 "스푼 연결을 해 주세요" 같은 긴 글을 여기 두지 않는다(머리줄·알림 띠가 맡는다).
 if(!bot&&status.connection?.error)return{key:'attention',text:String(status.connection.error),button:null};
 return{key:'waiting',text:'방송을 기다리는 중',button:null};
}
// 봇 멈추기 단추 한 개의 모양(2026-11-17 UI 검토 B4 — 전체 메뉴 창의 #toggle-run 과 머리줄 [소리 정지] 옆 #bot-pause 가 같이 쓴다).
//  s = runState 결과, armed = 한 번 누른 뒤 4초 안(한 번 더 누르면 멈춘다), top = 머리줄 단추(자리가 좁아 묻는 글을 짧게 — 뜻은 같다).
//  결과: {hidden, action:'pause'|'resume', armed, primary, label}. 단추가 없는 때(방송이 없거나 봇이 꺼짐)는 {hidden:true}.
export const PAUSE_ASK_SHORT='한 번 더 누르면 멈춰요';
export function pauseView(s,{armed=false,top=false}={}){
 if(!s?.button)return{hidden:true};
 const asking=s.button.action==='pause'&&armed===true;
 return{hidden:false,action:s.button.action,armed:asking,primary:Boolean(s.button.primary),label:asking?(top?PAUSE_ASK_SHORT:PAUSE_ASK_TEXT):s.button.label};
}
// 상태 확인이 실패·성공할 때마다 부른다: 두 번 잇달아 실패하면 'down'.
export function engineState(fails,ok){const next=ok?0:fails+1;return{fails:next,engine:next>=2?'down':'ok'};}
export function engineDownError(){return Object.assign(Error(ENGINE_DOWN_TEXT),{code:'ENGINE_DOWN'});}
// 지금 돌아가는 기능(엔진 기능 이름). 메뉴 이름 앞 점을 초록으로 켠다. status.features 가 없으면 빈 목록.
export function runningFeatures(status){
 const rows=Array.isArray(status?.features?.features)?status.features.features:[],on=[];
 for(const f of rows){
  const d=f?.data;if(!f?.enabled||!d||typeof d!=='object')continue;
  if(f.name==='songs'?(d.playing===true||Number(d.waiting)>0):f.name==='games'||f.name==='ox'||f.name==='balance'||f.name==='lucky'||f.name==='pick'?Boolean(d.active):f.name==='gauge'||f.name==='teams'?d.status==='live':f.name==='auction'?d.current?.status==='open':false)on.push(f.name);
 }
 return on;
}

// ── 저장 줄(화면 아래) 글: 모든 설정 화면이 같은 말을 쓴다. ──
export const SAVE_TEXT=Object.freeze({idle:'바꾼 내용이 없어요',dirty:'저장하지 않은 변경이 있어요',done:'저장했어요',failed:reason=>'저장하지 못했어요: '+String(reason||'다시 눌러 주세요'),button:'저장'});

// ── 알림(토스트). toast(message) 는 4.5초, toast(message,{label,run}) 은 단추와 함께 6초(되돌리기 등). ──
// box() = 알림 칸(#toast). 단추를 누르면 알림을 닫고 run() 을 부른다(실패하면 그 까닭을 알림으로).
export function createToast(box,{setTimer=setTimeout,clearTimer=clearTimeout}={}){
 let timer=null;
 // 열려 있는 창(대화 상자) 위에서도 보이게 맨 위 층에 올린다(popover). 못 올리는 환경이면 예전처럼 화면 아래에만 보인다.
 const lift=el=>{try{if(typeof el.showPopover!=='function')return;if(el.popover!=='manual')el.popover='manual';if(el.matches?.(':popover-open'))el.hidePopover();el.showPopover();}catch{}};
 const drop=el=>{el.classList.remove('show');try{if(el.matches?.(':popover-open'))el.hidePopover();}catch{}};
 const toast=(message,action=null)=>{
  const el=box();if(!el)return;
  const live=Boolean(action&&typeof action.run==='function'&&action.label);
  clearTimer(timer);el.textContent=String(message??'');
  if(live){
   const button=el.ownerDocument.createElement('button');button.type='button';button.textContent=String(action.label);
   button.onclick=()=>{clearTimer(timer);drop(el);try{const r=action.run();if(r&&typeof r.catch==='function')r.catch(e=>toast(e?.message||'다시 눌러 주세요.'));}catch(e){toast(e?.message||'다시 눌러 주세요.');}};
   el.append(button);
  }
  el.classList.toggle('has-action',live);el.classList.add('show');lift(el);
  timer=setTimer(()=>drop(el),live?6000:4500);
 };
 return toast;
}

// ── 짧은 날짜(표 안): 오늘이면 "오늘 04:37", 올해면 "10.2 19:37", 그 전이면 "2025.10.2". ──
export function shortDate(value,now=new Date()){
 const d=new Date(value);if(!value||Number.isNaN(d.getTime()))return'—';
 const two=n=>String(n).padStart(2,'0'),time=two(d.getHours())+':'+two(d.getMinutes());
 if(d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth()&&d.getDate()===now.getDate())return'오늘 '+time;
 if(d.getFullYear()===now.getFullYear())return`${d.getMonth()+1}.${d.getDate()} ${time}`;
 return`${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()}`;
}

// ── 메뉴·설정 찾기(왼쪽 위 찾기 칸, Ctrl+K): 화면 이름·관련 낱말·설정 칸 이름으로 화면을 찾는다. ──
// 표는 고정된 글이다(엔진에 묻지 않는다). words = 그 화면을 떠올릴 때 치는 낱말, fields = 그 화면 안의 설정 칸(결과에 작은 글씨로 보인다).
// 화면 이름은 manager.js 의 names 를 받아 쓴다 → 이 판에 없는 화면·숨긴 화면은 결과에 나오지 않는다.
export const SEARCH_INDEX=Object.freeze([
 {page:'home',words:['홈','대시보드','나의 방송 제어실','처음','시작하기','방송 현황','달력','통계','가져오기','에디봇','ZIZI','지지','에디냥'],fields:['새 기록으로 시작','다른 봇 기록 가져오기(에디봇·ZIZI·에디냥)','월별 후원 달력']},
 {page:'board',words:['상황판','방송 중','지금 방송','청취자 수','하트','후원','입장'],fields:['방금 들어온 사람','놓친 질문','진행 중인 이벤트']},
 {page:'thanklist',words:['후원 감사','감사 목록','후원자','스푼'],fields:['감사 문구 보기','감사한 사람 표시']},
 {page:'songs',words:['신청곡','노래','대기열','다음 곡','선곡','현재 곡','지난 곡','지금 곡','곡 찾기'],fields:['앞당기기 포인트','신청 명령어','다음 곡 안내']},
 {page:'games',words:['미니게임','게임','게임 고르기','게임 시작','초성퀴즈','퀴즈','업다운','가위바위보'],fields:['초성퀴즈 문제','업다운 범위','게임 보상']},
 {page:'lucky',words:['럭키','럭키 드로우','럭키드로우','추첨','뽑기','당첨','최후의 1인','생존'],fields:['뽑는 방식','당첨 인원','탈락 방식','자동 공개 간격','당첨 보상']},
 {page:'ox',words:['OX','오엑스','OX 퀴즈','OX 서바이벌','서바이벌','퀴즈','생존'],fields:['OX 문제 목록','답 받는 시간','생존 보상']},
 {page:'balance',words:['밸런스','밸런스 게임','밸런스게임','양자택일','둘 중 하나','vs','!1','!2','짜장 짬뽕'],fields:['밸런스 질문 목록','기본 질문 묶음','고르는 시간']},
 {page:'gauge',words:['하트 게이지','게이지','목표','하트'],fields:['목표 하트 수','달성 보상']},
 {page:'teams',words:['팀대항전','팀전','팀','대결'],fields:['팀 이름','팀 수','승리 보상']},
 {page:'auction',words:['경매','입찰','낙찰'],fields:['시작가','입찰 단위','경매 시간']},
 {page:'shop',words:['메뉴판 신청','리액션','했어요','메뉴판'],fields:['메뉴판 신청']},
 {page:'report',words:['요약','리포트','방송 요약'],fields:['지난 방송 요약','같은 시간 비교','채팅·선물 다시보기','캡처','방송 설정 묶음','기록 서버 보관']},
 // 바로 버튼 판(2026-12-12 대격변 묶음 3): 큰 단추 8칸·F1~F8 · 오프닝·클로징 · 시작 전 점검
 {page:'quickdeck',words:['바로 버튼 판','바로 버튼','바로 시작','스트림덱','F1','F키','오프닝','클로징','루틴','원버튼','시작 전 점검','점검','방송 준비','소리 정지'],fields:['단추 8칸 고르기','F키 받는 범위','오프닝 인사 글','클로징 인사 글']},
 // 명령어 모음(2026-11-07): 청취자용·DJ·매니저용 명령어 한 쪽 — 방송 공지에 붙일 짧은 글 복사·인쇄
 {page:'manual',words:['명령어 모음','설명서','사용 설명서','명령어 인쇄','명령어 복사','방송 공지','공지에 붙이기','청취자 명령어','DJ 명령어'],fields:['방송 공지용 짧은 글 복사','인쇄','파일로 저장']},
 {page:'mood',words:['방송 분위기','분위기','돌파','청취자 돌파','하트 돌파','방송 시간','몇 시간째','쉬어 가기','휴식','웃음','ㅋㅋ','금지어','욕설','경고'],fields:['숫자 돌파 축하','방송 시간 알림','쉬어 가기 알림','웃음 카운터','금지어 목록']},
 {page:'entry',words:['입장','입장 인사','어서 오세요','나가는 인사','퇴장 인사','퇴장 인사 끄기','퇴장 인사 쓰기','호출 한도','쿨타임'],fields:['입장 인사 문구','퇴장 인사 쓰기','입장 인사 쉬는 시간','다시 들어왔을 때 인사 쉬는 시간']},
 {page:'thanks',words:['감사인사','감사','좋아요','하트 감사','후원 감사','스티커 조건','선물','수량','콤보','감사 소리','팔로우'],fields:['좋아요 감사 문구','후원 감사 문구','반복 문구']},
 {page:'greetings',words:['지정 인사','특정 청취자','jl 번호 인사','고유닉 인사'],fields:['청취자별 인사 문구']},
 {page:'subscriber',words:['구독자 혜택','구독','구독자','플랜','구독 보상','하루 첫 입장'],fields:['구독 단계 입장 인사','하루 첫 입장 보상']},
 {page:'hotkeys',words:['내 명령어 만들기','내 명령어','명령어 만들기','단축 명령어','단축명령어','명령어','매크로','!공지','자동 응답','쿨타임','구니','다른 봇에서 데이터 가져오기','명령어 옮기기','여러 줄 붙여넣기'],fields:['명령어 이름','명령어 답','명령어 쉬는 시간','쓸 수 있는 사람']},
 {page:'sound',words:['효과음','TTS','티티에스','음성','소리','읽어 주기','목소리','Azure','애저','스푼 음향','무료 고급 목소리','Supertonic','슈퍼토닉','목소리 받기'],fields:['후원 효과음','후원 읽어 주기(TTS)','목소리','무료 고급 목소리','효과음 음량','기본 효과음 넣기']},
 {page:'stock',words:['냥스피','먼치킨 증권','증권','주식','원','돈','시세','매수','매도','출금','대출','공매도','주식왕','배당','플리방','소통방','청약','공모주','실적 발표','액면분할','새 회사'],fields:['방송 모양','시세가 바뀌는 간격','뉴스 확률','소문','배당','수수료','1냥은 몇 원','대출','공매도','상장폐지','장 초기화']},
 // 인생게임(2026-11-28): 채팅 인생 게임 — !일(!출근·!샤갈)로 벌고 !승진(20단계) · 바카라(!플·!뱅·!타이) · 쇼핑 · 먼치킨.com/life 연결 번호(!연결)
 //  ("쉬는 시간"·"쿨타임"은 넣지 않는다 — 그 낱말은 입장·단축 명령어·산책 칸 이름으로 모아 찾는다)
 //  2026-11-28 밤 이름 바꿈(인생역전 → 인생게임, 사용자 결정): 옛 이름 '인생역전'·'인생 역전'도 낱말에 남겨 옛 이름으로 찾아도 나온다
 {page:'life',words:['인생게임','인생 게임','인생역전','인생 역전','채팅 게임','!일','!출근','!샤갈','출근','일하기','!승진','승진','직급','알바생','세계 최고 부자','바카라','!플','!뱅','!타이','플레이어','뱅커','타이','!쇼핑','!구매','쇼핑','칭호','파산','!내인생','내 인생','!이름','!연결','연결 번호','계정 연결','먼치킨.com/life','속도 단계','게임 쉼'],fields:['인생게임 켜기','명령어 이름','속도 단계','오늘 놀이','계정 연결']},
 {page:'soundshop',words:['효과음 상점','입장 효과음','입장효과음','포인트 효과음','박수','목소리 변조','변조','!변조','음성 변조','!로봇','청취자 목소리'],fields:['효과음 명령어','입장 효과음 목록','입장 효과음을 산 사람','청취자 목소리 변조']},
 {page:'funding',words:['펀딩','목표 금액','모금'],fields:['펀딩 목표','펀딩 안내 문구']},
 {page:'shield',words:['실드','방어','쉴드'],fields:['실드 개수','실드 문구']},
 {page:'roulette',words:['룰렛','돌림판','확률','룰렛권','보관함','킵','대박','룰렛 꾸미기','꾸미기','룰렛 판','룰렛 색','룰렛 소리','퀴즈 소리','정답 소리','째깍'],fields:['룰렛 항목','꾸미기(판·색·소리)','항목 확률','룰렛 명령어','청취자 보관함']},
 {page:'walk',words:['산책','도감','산책 기록','쿨타임'],fields:['산책 쉬는 시간','산책 보상','산책 명령어']},
 // 산책·펫·대결·표정은 모두 키우기 화면 안에 있다(2026-10-14~10-19에 더해졌다) → 봇 프로그램에서 "산책"을 쳐도 키우기가 나오게 한다.
 // 방 대항전(2026-11-06): 다른 먼치킨 방과 가위바위보 — 신청하기 · 무작위 상대 · 방 골라 신청 · 받은 신청
 // 영지전(2026-11-15 키우기 시즌 2): 같은 화면 — 하나빼기 · 몬스터 대전 · 식민지
 {page:'battle',words:['방 대항전','대항전','방대항전','다른 방','다른 방송','가위바위보 대결','DJ 대결','청취자 대결','응원','!응원','도전','신청 받기','영지전','하나빼기','몬스터 대전','!빼기','!출전','식민지'],fields:['신청하기','무작위 상대 찾기','방 골라 도전하기','받은 신청','가위·바위·보 단추','두 손 내기','빼기 단추']},
 // 뽑기판(2026-11-10): 9~100칸 · 상품·꽝 · 스푼(통장)·냥·누구나 · 뽑기권 지급 · 실시간 추억앨범
 {page:'pick',words:['뽑기판','뽑기','칸 뽑기','번호 뽑기','당첨 칸','꽝','상품','뽑기권','!뽑기','!뽑기판','!뽑기권지급','뽑기권 지급','!뽑기권회수','뽑기권 회수','추억앨범 뽑기판'],fields:['칸 수','판 이름','상품과 칸 수','꽝 글자','상품 보상','뽑는 방법(스푼·냥·누구나)','뽑기권 1장에 드는 스푼','통장 스푼으로도 뽑기','닉네임 보이기','추억앨범에 실시간으로','당첨 자리 보기']},
 {page:'firstboard',words:['박제판','최초 박제판','최초박제판','박제','시즌 스푼','시즌 스티커','최초','배사','박제판 배사'],fields:['박제판 그림 올리기','이름 칸 만들기','스티커 이름·스푼 수','저절로 넣기','최초 박제 채팅 알림','그림 저장','배사로 올리기']},
 // 먼치킨 가게(2026-12-12 대격변 묶음 5 — mkshop-ui.js)
 {page:'mkshop',words:['가게','먼치킨 가게','상점','테마 받기','배치 받기','효과음 묶음','명령어 받기','자동화 받기','나누기','올리기','다른 DJ'],fields:['테마','배치','효과음 묶음','내 명령어','자동화']},
 // 자동화(2026-12-12 대격변 묶음 5 — flows-ui.js)
 {page:'diagnosis',words:['봇 반응 진단','왜','답장','대답','기록','쿨타임','조건','권한','자동화 기록','채팅 진단','지난 방송 진단'],fields:['실행 기록','단계별 시간']},
 {page:'playroom',words:['방송 놀이','낚시','어항','타자','반복','예약','리액션','낚싯대','러시안 룰렛','!참가','!시작','!탕','후원경매','외부음악','전체순위'],fields:['문구와 소리','타자 대결']},
 {page:'flows',words:['자동화','블록','블록 조립','이럴 때','조건','자동으로','스티커 오면','후원 오면','감사 채팅','반복 문구','입장하면','팔로우하면','효과음 자동','말로 만들기','자동화 틀','분기','변수','기다리기','웹훅','외부 호출','가짜 채팅','단계 시험'],fields:['새 카드','시험','이미 쓰고 있는 자동화']},
 {page:'sticker',words:['스티커','스티커 앨범','받은 스티커','신스푼','새 스티커','스티커 목록','스티커 보상','스티커별 보상','스티커 쿠폰','쿠폰'],fields:['판매 중','받은 것','보상 걸림','통장 % 더','룰렛권','복권','펀딩·마실에 바로','쿠폰','채팅에 보상 알리기']},
 {page:'kiugi',words:['키우기','DJ 키우기','몬스터','몬스터 영토전','보스','보스 토벌','참전','중계','영토','지도','영토 지도','산책','훈련','대표','도감','냥','대결','시즌','키우기 사이트','사이트','아이디','아이디변경','키우기 이름'],fields:['보스 중계','미리 보기','영토 지도 참가','청취자 몬스터','키우기 이름','아이디 금지어']},
 // 추억앨범(2026-11-05, 봇 프로그램만): 내 앨범 사이트 · 신청 · 연장 · 최초 박제판 저절로 올리기
 {page:'album',words:['추억앨범','앨범','내 앨범','박제관','앨범 사이트','앨범 신청','신청하기','연장','이용권','먼치킨.com','주소 이름','청취자 댓글','미리 보기','베타'],fields:['추억앨범 미리 보기','추억앨범 신청하기','내 앨범 열기','연장하기','최초 박제판 저절로 올리기','입금 확인 기다리는 신청']},
 // 유용한 도구(2026-11-28, 봇 프로그램만): 먼치킨 송출 받기 · SoundDeck 받기 · 무료 덤 안내(먼치킨.com/tools)
 {page:'toolbox',words:['유용한 도구','도구','SoundDeck','사운드덱','사운드 덱','효과음판','단축키 효과음','다운로드','받기','PLUS'],fields:['SoundDeck 받기','자세히 보기(먼치킨.com/tools)']},
 {page:'fortune',words:['운세','오늘의 운세','방송운','생년월일','태어난 시간','사는 곳','태어난 곳'],fields:['DJ 생년월일','DJ 태어난 시간','DJ 사는 곳']},
 {page:'misc',words:['기타','주사위','타이머','디데이','D-day','추첨','메모','퇴장 감지','기타 모듈'],fields:['주사위 명령어','타이머 알림음','디데이 목록','청취자 추첨 명령어']},
 // 봇 말투(2026-11-14): 모든 봇 채팅의 말투·낱말 바꾸기 · DJ 가 쓴 봇 글 한곳에서 보기
 {page:'tone',words:['봇 말투','말투','어투','반말','존댓말','귀엽게','귀여운 말투','담백하게','이모지 빼기','이모지','낱말 바꾸기','단어 바꾸기','문구','봇 문구','봇 글','봇 채팅 글','문구 고치기','글 고치기'],fields:['말투 고르기','미리 보기','낱말 바꾸기','내가 쓴 봇 글 한곳에서 보기']},
 {page:'contents',words:['방송 종류별 설정','콘텐츠별 설정','콘텐츠','방송 종류','프로필'],fields:['방송 종류 바꾸기','방송 종류별 봇 설정','콘텐츠 바꾸기']},
 {page:'managers',words:['매니저','매니저 명령','매니저 지정','명령 맡기기','먼치킨 명령 맡길 사람','봇 매니저','부매니저','포인트 지급'],fields:['먼치킨 명령 맡길 사람','매니저가 쓸 수 있는 명령','포인트 지급 한도']},
 {page:'people',words:['청취자','청취자 카드','기록 지우기','기록 지키기','삭제 요청'],fields:['청취자 찾기','이 청취자 기록 모두 지우기']},
 {page:'bank',words:['통장','잔액','메뉴판','메뉴','이자','VIP','등급','거래 내역','입금'],fields:['청취자 잔액 수정','메뉴판 편집','주간 이자','VIP 등급 기준','멤버 등급 이름','후원 입금 안내']},
 {page:'activity',words:['애청지수','레벨','경험치','복권','출석','랭킹','채팅 포인트','출석 포인트','좋아요 포인트','포인트 쌓기'],fields:['복권 가격','복권 게이지','레벨 보상','자동 출석','활동 점수','추첨 기준','애청지수 모두 지우기','포인트 · 채팅·출석·좋아요로 쌓기']},
 {page:'openlinks',words:['기록 잇기','예전 기록','예전 고유닉','jl','이어 주기','기록연결'],fields:['빠르게 잇는 도우미','청취자 신청 보기']},
 {page:'spoonlink',words:['스푼 API 봇','지금 열기','스푼 연결','봇 계정','먼치킨 봇','봇 닉네임','봇 켜기','봇 끄기','연결 끊기','오픈 API','휴대폰 먼치킨','먼치킨 모바일','휴대폰 기록'],fields:['봇 계정 닉네임','스푼 연결','기록 주인 확인','PC·휴대폰 기록 하나로']},
 {page:'access',words:['사용 승인','승인','기기','차단'],fields:['자동 승인','승인 대기 기기']},
 {page:'phonebot',words:['휴대폰 방송 봇','부계정','폰 방송'],fields:[]},
 // 휴대폰 리모컨(2026-11-14, 봇 프로그램만): 같은 와이파이의 휴대폰에서 방송판 단추를 누른다
 {page:'phoneremote',words:['휴대폰 리모컨','리모컨','폰 리모컨','핸드폰 리모컨','휴대폰으로 조작','QR','큐알','QR 코드','와이파이','휴대폰으로 게임 시작'],fields:['휴대폰 리모컨 켜기','QR 코드','주소 복사','열쇠 새로 만들기']},
 {page:'sync',words:['팬페이지 동기화','팬페이지'],fields:[]},
 // 모든 콘텐츠(play, 2026-12-12 UIUX 고침 5): ★ 내가 쓰는 것 + 게임 카드판 + 관리 화면
 {page:'play',words:['콘텐츠','모든 콘텐츠','콘텐츠 목록','게임 목록','카드판','내가 쓰는 것','자주 쓰는 콘텐츠','게임 고르기'],fields:['★ 내가 쓰는 것','미니게임','운·뽑기·상점','대결·키우기·인생게임','관리 화면']},
 // 이 PC(device, 2026-12-12 UIUX 고침 3): 예전 ⋯ 메뉴의 화면·소리·단축키·백업 묶음과 밝게/어둡게가 옮겨 간 설정 화면
 {page:'device',words:['설정','이 PC','화면 설정','밝게','어둡게','밝은 화면','어두운 화면','다크 모드','테마','간단 모드','PC 모드','가볍게','촘촘하게','편하게','줄 간격','화면 크게','글자 크게'],fields:['밝게 / 어둡게','간단 모드','PC 모드','줄 간격','화면 크게 보기','움직임·소리','단축키','백업','설정 이사']},
 {tool:'backups',name:'백업',words:['백업','복원','되돌리기','PC 바꾸기','PC 옮기기','컴퓨터 바꾸기','새 PC','기록 옮기기','백업 파일'],fields:['설정 이사 창 열기','지금 백업하기','이때로 되돌리기']},
 {tool:'health',name:'봇이 한 일',words:['봇이 한 일','작동 기록','처리 기록','오류','문제 신고'],fields:[]},
 // 단축키·움직임·소리(2026-12-12 대격변 묶음 1): 키보드 단축키 바꾸기(keys-ui.js) · 움직임 줄이기·먼치킨 소리 세트·유리 바탕 등(feel-ui.js)
 {tool:'keys',name:'단축키',words:['단축키','키보드','키 바꾸기','단축키 바꾸기','핫키','hotkey','Ctrl','컨트롤','키 설정','겹치는 키'],fields:['키 바꾸기','처음 키로','안 씀']},
 {tool:'feel',name:'움직임·소리',words:['움직임','움직임 줄이기','애니메이션','효과','먼치킨 소리','소리 세트','클릭 소리','눌림 소리','유리','유리 바탕','투명','방송 시작 의식','카운트다운','3 2 1','첫 인사','폭죽','축하'],fields:['움직임 줄이기','먼치킨 소리','유리 바탕','방송 시작 의식','하루 첫 인사']},
 // 처음 쓰는 사람·운영(2026-12-12 대격변 묶음 4): 3분 첫 설정(first-setup.js) · 고장 찾기(fix-finder.js) · 설정 이사·내보내기(settings-move-ui.js) · 말풍선 다시 보기(first-tip.js)
 {tool:'setup',name:'3분 첫 설정',words:['첫 설정','처음 설정','3분','기본 설정','방송 종류','설정 도우미','처음 맞추기','초기 설정'],fields:['어떤 방송','통장 쓰기','입장 인사']},
 {tool:'fix',name:'안 될 때 (고장 찾기)',words:['고장','안 돼요','안돼요','안 나와요','문제','소리가 안 나요','인사가 안 나가요','봇이 안 들어와요','명령어가 안 돼요','신청곡이 안 돼요','오류','점검'],fields:['봇이 방송에 안 들어와요','입장 인사가 안 나가요','효과음 소리가 안 나요','명령어에 답이 없어요','신청곡이 안 받아져요']},
 {tool:'move',name:'설정 이사·내보내기',words:['이사','설정 이사','새 PC','새 컴퓨터','PC 바꾸기','설정 내보내기','내 설정','설정 파일','이사 파일','옮기기 파일','설정 저장','설정 넣기','내보내기','가져오기'],fields:['이사 파일 만들기','설정 파일로 받기','설정 파일 넣기']},
 // 내가 만드는 재미(2026-12-12 대격변 묶음 5): 시작 세트(starter-sets-ui.js) · 실험실(labs-ui.js)
 {tool:'sets',name:'시작 세트',words:['시작 세트','기본 세트','처음 DJ','노래 DJ','토크 DJ','추천 설정','세트','방송 세트'],fields:['처음 DJ','노래 DJ','토크 DJ']},
 // 추천 설정 다시 적용(2026-12-12 사용성 점검 39 — first-choice-ui.js confirmRecommended): 확인 뒤 지금 설정을 추천 값으로 덮어씀
 {tool:'recommend',name:'추천 설정 다시 적용',words:['추천 설정','추천 설정 다시','추천대로','추천 값','다시 적용','추천으로 덮어쓰기'],fields:[]},
 {tool:'labs',name:'실험실',words:['실험실','실험','새 기능','먼저 써 보기','베타 기능','미리 켜기'],fields:['돌아가는 룰렛 판','먼치킨 가게에 올리기']},
 {tool:'tips',name:'말풍선 다시 보기',words:['말풍선','도움 말풍선','안내 말풍선','팁','처음 안내'],fields:[]},
 {tool:'commands',name:'명령어 찾기',words:['명령어 찾기','명령어 목록','채팅 명령어','겹치는 명령어'],fields:[]},
 // 내 계정(2026-11-05, ⋯ 메뉴 — album-ui.js openAccountDialog): 봇 프로그램만(manager.js 가 toolAllowed 로 고른다)
 //  2026-11-23: 이용권 신청 길을 12월을 기다리지 않고 지금부터 연다 — 맨 위 유료화 안내 + [이용권 신청]
 {tool:'account',name:'내 계정',words:['내 계정','먼치킨 계정','계정','로그인','로그아웃','비밀번호','비밀번호 바꾸기','닉네임','회원','카카오','이용권','먼치킨 이용권','먼치킨 PLUS','먼치킨 PRO','PLUS','PRO','이용권 신청','결제','유료화'],fields:['비밀번호 바꾸기','로그아웃','이용 기간','이용권 신청']},
 // 운영자 메시지(2026-11-28, op-messages-ui.js): 윗줄 ⋯ 옆 봉투 단추의 알림칸 — 최근 7일 운영자 메시지(봇 프로그램만 — manager.js 가 toolAllowed 로 고른다)
 {tool:'opmsgs',name:'운영자 메시지',words:['운영자 메시지','운영자 연락','쪽지','알림칸','받은 메시지','먼치킨 운영자','봉투'],fields:['최근 7일 메시지','확인했어요']},
 // 먼치킨 도우미(2026-11-14, help-bot.js): 기능 이름을 물으면 쓰는 법을 알려 주는 작은 대화 창
 {tool:'helpbot',name:'물어보기 (먼치킨 도우미)',words:['도우미','먼치킨 도우미','챗봇','질문','물어보기','어떻게 써요','쓰는 법','모르겠어요'],fields:['기능 쓰는 법 물어보기']},
 {tool:'help',name:'사용 안내 (처음 오셨나요?)',words:['사용 안내','처음 오셨나요','도움말','시작하기','사용법','처음 쓰기','봇이 안 들어와요','안 들어와요','매니저 지정','고정 매니저','입장 알림','방송 전에','디스코드'],fields:['방송 전에 해 둘 것','봇이 방송에 안 들어와요']}
]);
// 글 맞추기: 띄어쓰기·가운뎃점·기호를 빼고 소문자로.
export const searchKey=text=>String(text??'').toLowerCase().replace(/[\s·.,/!?()[\]\-_~:'"]+/g,'');
// query 로 찾는다. names = {화면 열쇠: 이름}(이 판에 있는 화면만), allowed(page) = 메뉴에 보이는 화면인지, tools = 도구 창도 찾을지,
// toolAllowed(tool) = 이 판에 있는 도구 창인지(내 계정은 봇 프로그램만).
// 결과: [{page|tool, name, hint}] — hint 는 이름이 아니라 설정 칸·관련 낱말로 찾았을 때 그 글.
export function searchPages(query,{names={},allowed=()=>true,tools=true,toolAllowed=()=>true,limit=8,index=SEARCH_INDEX}={}){
 const q=searchKey(query);if(!q)return[];
 const rows=[],seen=new Set();
 const push=(entry,name,score,hint='')=>rows.push({...(entry.page?{page:entry.page}:{tool:entry.tool}),name,hint,score});
 const visit=(entry,name)=>{
  if(entry.page==='hotkeys'&&['다른봇','다른봇에서데이터가져오기','데이터가져오기','가져오기','구니','구니명령어','구니명령어옮기기','명령어옮기기','옮기기','여러줄붙여넣기'].includes(q)){
   rows.push({page:entry.page,name:'다른 봇에서 데이터 가져오기',hint:'내 명령어 만들기',importCommands:true,score:0});
   return;
  }
  const key=searchKey(name);
  if(key.startsWith(q))return push(entry,name,0);
  if(key.includes(q))return push(entry,name,1);
  const word=(entry.words||[]).find(w=>searchKey(w).startsWith(q))||(entry.words||[]).find(w=>searchKey(w).includes(q));
  if(word){const same=searchKey(word)===q;return push(entry,name,same?2:3,same?'':word);}
  const field=(entry.fields||[]).find(f=>searchKey(f).includes(q));
  if(field)push(entry,name,4,field);
 };
 for(const entry of index){
  if(entry.page){if(!Object.hasOwn(names,entry.page)||!allowed(entry.page))continue;seen.add(entry.page);visit(entry,names[entry.page]);}
  else if(tools&&entry.tool&&toolAllowed(entry.tool))visit(entry,entry.name);
 }
 // 표에 없는 화면(나중에 생긴 화면)도 이름으로는 찾는다.
 for(const [page,name]of Object.entries(names))if(!seen.has(page)&&allowed(page))visit({page},name);
 return rows.sort((a,b)=>a.score-b.score).slice(0,limit).map(({score,...row})=>row);
}
