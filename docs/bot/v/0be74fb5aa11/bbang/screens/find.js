import {has,look} from '../look-name.js';
import {offered} from '../look-parts.js';
import {features,featurePage,featureTarget,specificTopic} from '../ui/ease-features.js';
import {readEase,preferences,rememberMenu} from '../ui/ease-store.js';
import {specs} from './play-fields.js';
import {games,moved,allowed,genreWords} from './play-catalog.js';
import {dialog,$,label,notify,esc} from '../ui/common.js';
import {ico} from '../icons.js';
import {enterKey} from '../../calm-ui.js';

export const sections=[has.air?'계정과 부계정':'스푼 계정','소리','단축키','휴대폰 연결','데이터와 백업','이용권','알림과 화면','도움·문의','프로그램 정보'];
const pages={studio:[look.home,'Radio'],bot:['봇','Bot'],people:['청취자','Users'],records:['기록','History'],play:['놀이','Gamepad2'],bank:['통장','Wallet'],menu:['메뉴판','Utensils'],settings:['설정','Gear']};
const entries=[];
function add(page,target,name,words='',tier=''){
 if(!offered(name))return;
 entries.push({page,target,name,tier,words:[name,...words.split(' ')].filter(Boolean)});
}
for(const [page,target,name,tier='PLUS'] of [
 ['settings','3','휴대폰 리모컨'],['settings','3','먼치킨 모바일','PRO'],
 ['records','vault','기록 서버 보관'],['records','','지난 방송'],['records','compare','같은 시간 비교'],
 ['records','replay','채팅 다시보기'],['records','gifts','선물 다시보기'],['bot','effects:entries','입장 효과음'],['bot','effects:effects','효과음 상점'],['bot','effects:tts','후원 글 읽기',''],
 ['bot','stickers','스티커 보상'],['people','delegate','봇 매니저','PRO'],['people','benefits','구독자 혜택']
])add(page,target,name,target==='effects:tts'?'tts 글읽기':name==='먼치킨 모바일'?'휴대폰먼치킨 모바일봇 폰봇':'',tier);
// 후원 글 읽기 목소리(12/19 봇과 같게): 목소리 종류 · 고급 목소리 받기 · Azure 키
add('bot','effects:tts','글 읽기 목소리','tts목소리 목소리종류 목소리바꾸기 azure 애저 azure키 애저키 supertone supertonic 슈퍼톤 고급목소리 목소리받기 윈도우목소리');
add('people','shop','메뉴판 신청','메뉴판 관리 신청 목록');
add('menu','voice','목소리 변조 팔기','청취자 목소리변조 청취자변조 변조메뉴 변조판매 !변조','PLUS');
add('bot','diagnosis','봇 반응 진단','봇 반응 확인');
add('settings','6','PC 사양 설정','PC모드 성능 저사양 중사양 고사양 최고사양 메모리 램 2GB 최적화 자동박제 끊김 CPU 방송건강 건강상태 자동설정 자동관리 자동사양관리 방송전점검 방송송출상태 송출상태 무음복구');
add('bot','board','후원 감사 목록','감사 명단');
add('records','gifts','후원 기록','선물내역 후원내역 후원다시보기 받은스푼','PLUS');
['포인트 주기','통장 스푼 주기','복권 주기','룰렛권 주기'].forEach((name,i)=>add('people','give:'+i,name,name.replace('주기','지급').replaceAll(' ','')));
for(const [page,[name]] of Object.entries(pages))add(page,'',name,({studio:'방송준비 방송시작 송출 방송켜기',records:'통계 오늘요약 반응진단 방송기록',play:'게임 미니게임 놀거리',bot:'봇반응 챗봇',people:'청취자목록 팬목록 사람찾기 청취자카드 메모'})[page]);
// 먼치킨 봇: 설정의 데이터와 백업 칸에 이사 파일 단추가 있어요(munchkin/move-pc.js)
if(!has.botImport&&!has.mobile){
 add('settings','4','다른 PC로 옮기기','이사 이사파일 PC바꾸기 컴퓨터바꾸기 컴퓨터이사 새컴퓨터 새PC 기록이사');
 add('settings','4','청취자 기록 초기화','기록초기화 전체초기화 초기화 리셋 기록지우기 전체삭제');
 entries.at(-2).whole=true; // ‘바꾸기’를 떼고 찾으면 PC 설정이 먼저 나와서, 낱말을 그대로 치면 이 자리가 먼저예요
}
// 주요공지 게시판(2026-12-19): "주요공지"·"공지"로 찾으면 게시판이 열린다(분류 단추에는 넣지 않는다)
pages.notices=['주요공지','Board'];
pages.kiugi=['키우기','Cat'];
pages.album=['추억앨범','Images'];
add('play','auto','자동 미니게임','자동진행 자동게임 게임자동 다음게임','PLUS');
add('notices','','주요공지',`공지 공지사항 공지게시판 게시판 공지글 소식 ${look.name}소식 새소식 업데이트소식 안내`);
sections.forEach((name,i)=>add('settings',String(i),name,[
 has.air?'로그인 재연결 내계정 답장끄기 시청계정 처음설정 초기설정 온보딩':'로그인 재연결 내계정 계정 부계정 스푼연결 연결끊기',
 '음량 볼륨 오디오 마이크 마이크가안돼요 소리가안나요 목소리가안들려요 내목소리가안들려요 입력장치 효과음 클릭소리 마이크테스트 에코 목소리 변조 싱크 소리확인 PC소리',
 '키보드 바로가기키 핫키 키설정','핸드폰 모바일 폰연결 동기화',
 '서버보관 기록옮기기 기록가져오기 백업하기 가져오기 옮겨오기 내보내기 복구 복원 되돌리기 구니 에디봇 에디냥 zizi 다른봇자동찾기 기록폴더 CSV',
 '가격 요금 구독 결제 플러스 프로 plus pro','알림 공지알림 화면효과 밝게 어둡게 테마 다크모드 라이트모드 밝기 화면밝기 아이리스 밀크화이트 스페이스블랙 색상 배색 흑백 모노 무채색 컬러 흰색 검정색 움직임 모션 금지어 분위기 돌파축하',
 '문의하기 고객센터 오류 신고 도움말','버전 업데이트 정보'][i]));
for(const [page,rows] of Object.entries({
 studio:['title 방송제목 제목 제목바꾸기 방제','topicBtn 방송주제 주제 카테고리','scope 공개범위 팬공개 구독자공개 비공개','openGallery 배경사진 방송사진 사진바꾸기 배경바꾸고싶어요 배사 배경이미지 배경바꾸기 갤러리','tags 방송태그 태그 해시태그','greeting 방송공지 공지사항 공지 공지바꾸기','slot 송출프리셋 프리셋','goalAdd 스푼목표 목표추가','managerAdd 스푼매니저 매니저추가','spoon 스푼투표함 투표','mailbox 사연함 사연',`keepExpand ${look.name}녹방 방송저장 방송녹화 녹화 재방송 녹방`],
 bot:['greet:join 입장인사 들어오면인사 자동인사 인사바꾸기 들어올때 입장멘트 환영인사 인사말','greet:leave 퇴장인사 나갈때 작별인사','greet:first 첫방문인사 처음온분 신규인사','greet:again 재방문인사 다시온분','greet:regular 단골인사 단골','gift:gift 후원감사 스푼받으면 후원받으면 선물감사 감사인사 후원멘트','gift:donor 수량별감사 수량별','gift:condition 세부조건 조건별감사','heart:like 좋아요 좋아요감사','heart:heart 하트지원 하트감사','heart:follow 팔로우감사 팔로우보상 팔로워','heart:plan 플랜감사 구독감사','stickers 스티커 스티커앨범','effects 효과음 후원소리','repeat:at 예약메시지 예약 시간예약','repeat:repeat 반복메시지 반복채팅 자동메시지','commands 내명령어 커스텀명령어 명령어추가','named 지정인사 개인인사','flows 자동화 자동실행','tone 봇말투 말투 반말 존댓말','misc 기타명령 기타명령어'],
 people:['mode:1 순위 랭킹 애청지수 출석 레벨','mode:2 지급기록 누가받았는지 지급내역 포인트내역','mode:3 통장설정 은행 잔액 메뉴판 통장스푼 출석알림 출석끄기 자동출석 출석포인트 자동출석간격 연속출석 레벨보상 레벨난이도 하트지원 복권등수 복권경험치 채팅포인트 좋아요포인트 자동등록 명령어이름 내정보명령어 랭킹명령어 복권지급 복권줄사람 채팅문구','managers 매니저권한 봇매니저 매니저관리','tools 청취자도구 여러명'],
 play:['deck 바로버튼판 F1 F8 빠른실행','commands 외부음악 예약명령 반복명령','tools 유용한도구 SoundDeck','shop 먼치킨가게 가게 설정공유','sets 방송설정묶음 설정묶음']
}))for(const row of rows){
 const [target,name,...words]=row.split(' ');
 add(page,target,name,words.join(' '),['keepExpand','greet:first','greet:again','greet:regular','gift:donor','gift:condition','named','flows','sets'].includes(target)?'PLUS':'');
}
// 봇에만 있는 자리(2026-12-23)
if(!has.air)for(const [page,target,name,words,tier] of [
 ['settings','0','봇 계정 닉네임','봇닉네임 봇이름 봇계정이름'],['settings','2','바로 버튼 키 바꾸기','단축키바꾸기 F키바꾸기 핫키변경'],['settings','4','자동 백업 보관','백업보관 백업개수 백업기간'],
 ['settings','6','화면 크기와 채팅 글자 크기','글자크기 글씨크기 확대 크게보기 글자작아요'],['bot','repeat','예약 알림','알림맞추기 나에게알림 리마인더 알람'],['bot','commands','명령어 여러 줄 붙여넣기','명령어한번에 명령어복사 엑셀붙여넣기'],
 ['settings','mk-window:pip','지금 화면 따로 띄우기','작은창 창띄우기 피아이피 pip 채팅만보기 항상위'],['settings','mk-window:mini','미니 바','한줄 작게보기 창내리기 미니창'],['settings','mk-window:pass','뒤가 비치는 창 켜고 끄기','투명 창 통과 마우스 통과 클릭 통과 반투명'],['settings','mk-window:open','창 장면 열기','창배치 장면저장 배치저장 창메뉴'],
 ['people','','여러 명 기록 지우기','청취자한번에지우기 여러명삭제'],['people','','옛 기록 한 번에 잇기','빠르게잇기 기록잇기 기록연결 여러명합치기'],['records','replay','방송 순간 그림으로 저장','후원순간 채팅캡처 채팅그림','PLUS']
])add(page,target,name,words,tier||'');
const aliases={songs:'노래 노래신청 음악 자동재생 신청곡목록 유튜브',ox:'오엑스',chosung:'초성퀴즈',kiugi:'먼치 산책 캐릭터',battle:'방대결 청취자대결 청취자대전',fish:'어항 낚시',firstboard:'박제판',rps:'가바보',stock:'주식',letters:'편지 사진편지',draw:'럭키드로우 당첨자',shield:'쉴드',fortune:'궁합',rank:'순위알림',catchmind:'그림퀴즈',lotto:'로또',roulette:'룰렛돌리기'};
// 키우기는 놀이가 아니라 왼쪽 메뉴의 화면으로 연다(2026-12-21)
for(const game of games.filter(g=>!Object.hasOwn(moved,g.id)))add(game.id==='kiugi'?'kiugi':'play',game.id==='kiugi'?'':game.id,game.name,(aliases[game.id]||'')+' '+genreWords(game)+' '+specs(game).map(f=>f.slice(f.indexOf(' ')+1)).join(' '),game.tier);
// 앱을 켜 둔 채 1월 1일 0시를 넘겨도 이름이 시즌에 맞게 바뀌어요. 즐겨찾기에 옛 이름으로 저장돼 있어도 찾아요
const season=games.find(g=>g.id==='kiugi'),pet=entries.find(e=>e.page==='kiugi'&&e.name===season?.name),current=name=>pet&&/^키우기 시즌 \d+$/.test(name)?pet.name:name;
if(pet){Object.defineProperty(pet,'name',{enumerable:true,get:()=>season.name});pet.words[0]='키우기 시즌 2';pet.words.push('키우기 시즌 3','시즌3','드래곤볼','세배','복주머니');}
// 12/19 봇과 같게 넣은 봇 화면 칸(후원이 몰릴 때 · 효과음 상점 칸 · 기타 명령의 목록과 소리)
for(const [target,name,words] of [
 ['gift:gift','후원이 몰릴 때','후원폭주 후원몰릴때 후원묶기 한채팅 후원글모으기'],
 ['effects:effects','산 뒤 채팅 알림','효과음구매알림 산뒤알림 구매알림'],
 ['effects:entries','입장 효과음 간격','입장효과음쉬는시간 다시들어왔을때 입장소리간격'],
 ['misc:timer','타이머 알림 소리','타이머 타이머소리 타이머알람 타이머알림'],
 ['misc:dday','디데이 목록','디데이 dday 기념일목록'],
 ['misc:memo','메모 목록','메모목록 메모명령 메모명령어 채팅메모'],
 ['commands:all','명령어 모음','전체명령어 명령어목록'],
 ['board','상황판','방송상황판 봇인사 놓친질문 감사목록 질문으로볼말 감사문구예시']
])add('bot',target,name,words);
// LIVE에서 쓰던 메뉴 이름도 해당 무무 도구를 먼저 찾아요.
add('album','','추억앨범','앨범 열기 내앨범 받은편지 편지읽기 편지함설정','PRO');
for(const [page,target,words] of [
 ['bot','greet:join','입장·퇴장·예약 문구'],['bot','gift:gift','후원·좋아요·팬 등록 감사'],
 ['bot','effects:tts','효과음·TTS'],['bot','commands','내 명령어·단축키'],['bot','misc','기타 기능'],
 ['people','mode:3','통장·메뉴판'],['people','managers','매니저 명령'],['play','sets','방송 종류별 설정'],
 ['records','','방송 리포트'],['play','','방송 놀이'],['play','','미니게임'],['play','ox','OX 서바이벌']
])entries.find(e=>e.page===page&&e.target===target)?.words.push(words);

const clean=s=>s.toLowerCase().replace(/[^\p{L}\d]/gu,'');
const initial=s=>s.replace(/[가-힣]/g,c=>'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0)-44032)/588)]);
const destinations=[
 {처음설정:'setup',초기설정:'setup'},
 {마이크테스트:'check',소리확인:'check',에코:'echo',목소리:'voice',변조:'voice',싱크:'syncMode',효과음:'effectsVolume',클릭소리:'click'},
 {},{동기화:has.air?'sSyncOn':'sSyncAt'},
 {복구:'recover',복원:'recover',되돌리기:'recover',내보내기:'export',백업:'backup'},
 {},{방송전점검:'performance',송출상태:'performance',건강:'performance',자동설정:'performance',cpu:'performance',무음복구:'performance',사양:'performance',성능:'performance',pc모드:'performance',메모리:'performance',최적화:'performance',금지어:'banned',움직임:'softMotion',모션:'softMotion',돌파:'milestone',알림:'notify',
  밝기:'theme',테마:'theme',다크:'theme',라이트:'theme',밝게:'theme',어둡게:'theme',
  아이리스:'theme',밀크화이트:'theme',스페이스블랙:'theme',색상:'palette',배색:'palette',흑백:'palette',모노:'palette',무채색:'palette',컬러:'palette',흰색:'palette',검정색:'palette'}
];
export function settingField(index,text){
 const query=clean(text);
 return Object.entries(destinations[index]||{}).find(([word])=>query.includes(word))?.[1];
}
for(const f of features)if(has.guard||f.route!=='guard')add(featurePage(f.id),featureTarget(f.id),f.name,f.keywords.split(' ').filter(w=>w.length>=3).join(' '));
export function usageMenu(name){
 if(name==='계정과 부계정')name=sections[0]; // 봇에는 부계정이 없어 이름이 달라요
 const row=entries.find(e=>e.name===current(name));
 if(!row)return;
 const target=({'봇 매니저':'botManagers','매니저권한':'delegate','청취자도구':''})[name]??row.target;
 if(name==='기록 서버 보관')return {...row,id:'settings',page:'설정',target:'4'};
 return {...row,id:row.page,page:pages[row.page][0],target};
}
export function search(text){
 const exact=clean(text),intent=specificTopic(exact);
 const q=clean(text).replace(/(해주세요|하고싶어요|어디있어|어디서|어떻게|하고싶어|바꾸고싶어|찾아줘|보여줘|알려줘|해줘|어디|설정하기|바꾸기|변경|하기|켜기|끄기|좀)$/,'')||clean(text);
 const score=word=>{
  const k=clean(word);
  if(!q||k===q)return 100;
  if(k.startsWith(q))return 80-k.length;
  if(k.includes(q))return 65-k.length;
  if(q.includes(k)&&k.length>1)return 80+k.length;
  return initial(k).includes(q)?40-k.length:0;
 };
 return entries.map(e=>({...e,score:exact&&clean(e.name)===exact?120:e.whole&&e.words.some(w=>clean(w)===exact)?115:intent===e.name?110:Math.max(...e.words.map(score))})).filter(e=>e.score).sort((a,b)=>b.score-a.score);
}
export function find(ctx,value=''){
 if($('dialog[open]'))return;
 const groups={common:'자주 쓰는 기능',pinned:'즐겨찾기',recent:'최근 사용',...Object.fromEntries(['studio','bot','play','kiugi','album','people','records','settings'].map(k=>[k,pages[k][0]]))};
 const groupButtons=Object.entries(groups).map(([key,name])=>'<button data-group="'+key+'">'+name+'</button>').join('');
 const box=dialog('전체 메뉴','<div class="row">'+ico('Search')+'<input aria-label="찾기" placeholder="입장 인사 바꾸기, 소리가 안 나요…"><button class="plain" aria-label="닫기">Esc</button></div><div class="menuGroups" role="group" aria-label="기능 분류">'+groupButtons+'</div><div role="alert"></div><section aria-label="찾은 기능"></section>','sFind');
 const input=$('input',box),list=$('section',box);
 $('.row button',box).onclick=()=>box.close();
 let rows,index,group='common';
 const groupsBox=$('.menuGroups',box);
 groupsBox.onclick=e=>{
  const button=e.target.closest('button[data-group]');
  if(!button)return;
  group=button.dataset.group;
  input.value='';draw();
 };
 function draw(){
  $('[role=alert]',box).textContent='';index=0;
  const term=input.value.trim();
  for(const el of groupsBox.children)el.setAttribute('aria-pressed',!term&&group===el.dataset.group);
  const pins=readEase(ctx,'pinned',[]).map(current);
  const named=items=>items.map(name=>entries.find(row=>row.name===name)).filter(Boolean);
  rows=term?search(term):group==='pinned'?named(pins):group==='recent'?named([...new Set(readEase(ctx,'recent',[]).map(current))]):group!=='common'?entries.filter(e=>e.page===group):[
   ['입장인사','입장 인사 바꾸기'],['놀이','놀이 시작'],['배사','배경 바꾸기'],
   ['포인트주기','포인트 주기'],['매니저관리','매니저 관리'],['설정','설정'],
   ['마이크테스트','마이크 확인','check'],['처음설정','처음 설정 다시 하기','setup']
  ].filter(([key,,action])=>(action!=='setup'||ctx.state.broadcast.state==='idle')&&(has.backgrounds||key!=='배사')&&(has.mixer||key!=='마이크테스트')).map(([key,name,action])=>({...search(key)[0],name,menuName:search(key)[0]?.name,action}));
  // 방송 중 '공지'는 지금 방송 공지 고치기가 먼저, 주요공지 게시판은 그다음(2026-12-19)
  if(term&&ctx.state.broadcast.state!=='idle')rows=[...rows].sort((a,b)=>b.score-a.score||(a.page==='notices')-(b.page==='notices'));
  list.classList.toggle('browse',!term);
  const category=!term&&group!=='common';
  if(!term&&group==='common'&&pins.length)rows=[...named(pins),...rows.filter(row=>!pins.includes(row.name))];
  list.innerHTML=rows.map(({page,name,tier},i)=>{
   const key=rows[i].menuName||name;
   const added=pins.includes(key),title=esc(name+(added?' 즐겨찾기 해제':' 즐겨찾기'));
   return '<div class="findRow"><button class="plain" data-index="'+i+'">'+(category?'':ico(pages[page][1]))+'<span class="grow">'+esc(name)+' '+label(tier)+'</span>'+(category?'':'<small>'+pages[page][0]+'</small>')+ico('Enter')+'</button><button class="plain starMenu" data-pin="'+esc(key)+'" aria-pressed="'+added+'" aria-label="'+title+'" title="'+title+'">'+(added?'★':'☆')+'</button></div>';
  }).join('')||'<p>'+(group==='pinned'&&!term?'기능 옆의 별을 누르면 여기에 모여요.':group==='recent'&&!term?(preferences(ctx).remember?'전체 메뉴에서 열어 본 기능이 여기에 모여요.':'편의 설정에서 최근 사용 기록을 켜 주세요.'):'다른 말로 찾아보세요. 예를 들어 마이크, 녹화, 포인트를 입력해 보세요.')+'</p>';
  highlight();
 }
 function highlight(){
  for(const [i,b] of [...list.querySelectorAll('[data-index]')].entries())b.classList.toggle('sCurrent',index===i);
  list.children[index]?.scrollIntoView({block:'nearest'});
 }
 list.onclick=e=>{
  const b=e.target.closest('button');
  if(!b||!box.open)return;
  if(b.dataset.pin){
   const y=list.scrollTop;
   try{rememberMenu(ctx,b.dataset.pin,true);draw();list.scrollTop=y;}catch(err){notify(err.message);}
   return;
  }
  const item=rows[b.dataset.index];
  if(!item)return;
  if(!allowed(item,ctx.bot)){
   const alert=$('[role=alert]',box);
   alert.textContent=item.tier+' 이용권이 있으면 쓸 수 있어요. 설정 → 이용권에서 볼 수 있어요. ';
   const open=document.createElement('button');
   open.className='soft';open.textContent='이용권 보기';
   open.onclick=()=>{box.close();ctx.navigate('settings','5');};
   alert.append(open);
   return;
  }
  const field=item.action||item.page==='settings'&&settingField(item.target,input.value);
  try{rememberMenu(ctx,item.menuName||item.name);}catch(error){notify(error.message);}
  box.close();ctx.navigate(item.page,field&&!item.target?.startsWith('ease-')?item.target+':'+field:item.target);
 };
 input.onkeydown=e=>{
  if(!rows.length)return;
  // 엔터를 여기서 끝낸다. 창이 닫히면 '전체 메뉴' 단추로 돌아가는데, 같은 엔터가 그 단추까지 눌러 창이 다시 열렸다(12/22).
  if(enterKey(e)){e.preventDefault();list.children[index].querySelector('[data-index]').click();return;}
  if(!e.isComposing&&['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault();index=(index+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length;highlight();
  }
 };
 input.value=value;input.oninput=draw;draw();input.focus();
}
