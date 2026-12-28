// 시안의 표시 순서와 실제 LIVE 기능 이름. 같은 엔진을 공유하는 놀이도 따로 고른다.
// 이름과 무관하게 진행자가 고르는 방식으로 묶는다. 카드 순번·아이콘·저장 ID는 그대로 둔다.
import {has} from '../look-name.js';
export const families=['게임','추첨·이벤트','소통·진행'];
export const genres=[
 [0,'순발력','chosung updown catchmind typing','빨리 맞히기 스피드 퀴즈 순발력게임'],
 [0,'서바이벌','ox russian','생존 탈락 마지막한명 서바이벌게임'],
 [0,'선택과 대결','balance rps fan teams battle','투표 대전 승부 경쟁 편가르기'],
 [0,'육성·시뮬레이션','kiugi life stock fish','키우기 성장 수집 꾸준히'],
 [1,'추첨과 행운','roulette dice pick lucky reaction draw lotto pinball','뽑기 랜덤 당첨 돌리기'],
 [1,'경매','auction bid','입찰 낙찰'],
 [1,'함께 채우기','funding shield gauge firstboard','목표 달성 다같이 모으기'],
 [2,'청취자 참여','songs letters fortune','신청 사연 소통'],
 [2,'진행 도구','auto rank slides','자동 진행 방송도구']
].map(([family,name,ids,keywords],id)=>({id,family,name,ids:ids.split(' '),keywords}));
export const categories=genres.map(g=>g.name);
const rows=[
 ['chosung','초성 퀴즈',0,'선택한 단어 묶음과 내 단어에서 문제를 내요.','games','gameSettings','chosung.timeLimitSec 제한 시간(초)|chosung.rounds 문제 수|chosung.hintAfterSec 힌트 간격(초)|chosung.cmd 명령어'],
 ['ox','OX 퀴즈',0,'O 또는 X를 보내고, 맞힌 사람만 다음 문제로 넘어가요.','ox','oxSettings','endMode 끝내는 방법|count 문제 수|answerSec 제한 시간(초)|autoNext 자동 진행|gapSec 쉬는 시간(초)|cmd 명령어'],
 ['balance','밸런스 게임',2,'두 가지 중 더 좋은 쪽을 골라요.','balance','balanceSettings','@a 첫 번째|@b 두 번째|voteSec 시간(초)|cmd 명령어'],
 ['roulette','룰렛',1,'룰렛권으로 오늘의 행운을 돌려요.','roulette'],
 ['dice','주사위',1,'채팅으로 주사위를 던져요.','misc','miscSettings','diceCmd 명령어|diceMsg 결과 안내'],
 ['funding','펀딩',3,'통장 스푼을 보태 목표를 채워요.','funding','fundingOptions'],
 ['shield','실드',3,'통장으로 실드를 더하거나 빼요.','shield'],
 ['kiugi','키우기 시즌 3',4,'세배로 복주머니를 받고 드래곤볼을 모아요.','kiugi','kiugiSettings','boss.relay 보스 중계'],
 ['rank','순위 알림',5,'이번 방송과 누적 순위를 확인해요.','playroom','playroomSettings'],
 ['updown','업다운',0,'더 큰지 작은지 보고 숫자를 맞혀요.','games','gameSettings','updown.max 최대 숫자|updown.timeLimitSec 시간(초)|updown.rounds 문제 수|updown.guessCooldownSec 다시 말하기 간격(초)'],
 ['catchmind','캐치마인드',0,'DJ가 고른 그림을 보고 정답을 맞혀요.','catchmind',null,'@answer 정답|@hint 힌트'],
 ['typing','타자 대결',0,'문장이 저절로 나와요. 먼저 따라 치면 이겨요.','playroom','playroomSettings',''],
 ['pick','추억의 뽑기판',1,'숫자를 골라 숨은 선물을 찾아요.','pick','pickSettings','price 뽑기권 한 장(스푼)|freePer 한 사람당 횟수|bankPay 통장으로 내기|showNames 이름 표시'],
 ['lucky','럭키 드로우',1,'참가자 중 당첨자를 한 명씩 뽑아요.','lucky','luckySettings','winners 당첨 인원|autoSec 공개 간격(초)|excludeManagers 매니저 제외'],
 ['russian','러시안 룰렛',1,'마지막 한 명이 이겨요. 참가할 때 포인트를 걸 수 있어요.','playroom','playroomSettings','limit 최대 인원|stake 참가 포인트'],
 ['reaction','리액션 뽑기',1,'무작위로 반응을 뽑아요.','playroom','playroomSettings','reactions.0.text 뽑히면 보낼 문구|reactions.1.text 다른 문구'],
 ['rps','가위바위보',2,'봇과 가위바위보 한 판을 해요.','games','gameSettings','rps.cmd 명령어|rps.cooldownSec 쉬는 시간(초)|rps.hands !가위 !바위 !보'],
 ['fan','청취자 대결',2,'청취자끼리 대결하고 서로 응원해요.','battle'],
 ['teams','팀 대항전',2,'팀을 골라 응원을 모아요.','teams','teamSettings','teamCount 팀 수|teamNames.0 첫 팀|teamNames.1 둘째 팀|teamNames.2 셋째 팀|teamNames.3 넷째 팀|chatWeight 채팅 점수|heartWeight 하트 점수'],
 ['auction','포인트 경매',2,'채팅으로 입찰하고 최고가에 낙찰받아요.','auction','auctionSettings','@item 경매 물품|startPrice 시작가|durationMin 시간(분)|minStep 최소 입찰 단위|extendSec 연장 시간(초)'],
 ['gauge','하트 게이지',3,'하트를 눌러 목표를 채워요.','gauge','gaugeSettings','goal 하트 목표|title 달성 문구|minHearts 최소 기여|includePaidHearts 하트지원 포함'],
 ['firstboard','최초 박제판',3,'첫 후원과 하트로 빈칸을 채워요.','firstboard'],
 ['fortune','운세',4,'오늘의 운세와 궁합을 확인해요.','fortune'],
 ['letters','추억앨범 편지함',4,'청취자가 사진 한 장과 글을 보내요.','album'],
 ['life','인생게임',4,'일하고 승진하며 내 삶을 꾸려요.','life','lifeSettings','workCmds.0 명령어|promoteCmd 승진|infoCmd 내 인생|shopCmd 쇼핑'],
 ['stock','냥스피',4,'시세를 보고 가상 주식을 사고팔아요.','stock','stockSettings','tickMin 시세 간격(분)|boardMin 안내 간격(분)|feePct 수수료(%)|rumors 소문'],
 ['fish','낚시와 어항',4,'낚은 물고기로 어항을 채워요.','playroom','playroomSettings'],
 ['slides','방송 배경 슬라이드',5,'여러 배경이 순서대로 바뀌어요.','playroom','playroomSettings','seconds 전환 간격(초)'],
 ['battle','방 대항전',2,'다른 방송과 대표팀을 꾸려 겨뤄요.','battle'],
 ['bid','후원 경매',2,'시작 뒤 보낸 후원을 합산해요.','playroom','playroomSettings','@item 경매 물품'],
 ['draw','추첨',1,'청취자 중에서 뽑아요.','lucky','luckySettings','pickCmd 명령어'],
 ['lotto','복권',1,'!복권 을 치면 봇이 숫자 세 개를 뽑아요.','activity','actSettings','cmdLotto 명령어'],
 ['auto','자동 미니게임',5,'게임이 끝나면 다음 놀이를 시작해요.','games','gameSettings','auto.gapSec 쉬는 시간(초)'],
 ['songs','신청곡',5,'청취자가 신청한 곡을 순서대로 들어요.','songs','songSettings','enabled 신청곡 사용|ytAuto 자동 재생|perPerson 한 사람당 한도|boostPrice 앞당기기 포인트|announceNext 다음 곡 안내|refundOnRemove 지울 때 환급|carryOver 다음 방송에 이어 듣기|maxQueue 대기 한도|ytMaxMin 한 곡 최대 길이(분)|ytLevel 소리 크기 맞추기|blocked 차단할 제목·가수(쉼표로 구분)|cmd 명령어'],
 ['pinball','핀볼 룰렛',1,'구슬이 굴러가고 한 명이 당첨돼요. 청취자도 같이 봐요.','pinball','pinballSettings','']
];
const plus=new Set('catchmind life russian pick lucky updown typing reaction fan teams bid stock draw lotto auto pinball'.split(' '));
// 놀이 화면 배치(12/22): DJ가 단추로 시작하는 묶음(①)과 켜 두면 청취자가 하는 묶음(②). 기획\무무-0124-20261222\놀이화면-설계.md.
const host=new Set('chosung updown catchmind typing ox russian balance teams battle draw reaction auction bid gauge funding slides pinball'.split(' '));
export const games=rows.map(([id,name,art,desc,page,group,fields=''],i)=>({
 id,name,art,cat:genres.find(g=>g.ids.includes(id)).id,desc,page,group,fields:fields.split('|').filter(Boolean),tier:id==='letters'?'PRO':plus.has(id)?'PLUS':'',
 self:['dice','kiugi','rps','fortune','life','stock','fish','rank','auto','lotto','draw','pinball'].includes(id),
 host:host.has(id),
 index:i<9?i:i<27?i+3:i+4
})).filter(g=>(has.backgrounds||g.id!=='slides')&&(has.catchmind||g.id!=='catchmind'));
export function allowed(item,bot){
 if(item.tier==='PRO')return bot.plan?.pro===true||((item.id==='letters'||item.target==='letters'||item.id==='album'||item.page==='album')&&bot.plan?.album===true);
 return !item.tier||(bot.plan?.plus??bot.plus)!==false;
}

// 목록에서만 뺀 놀이(12/22)와 새 자리. 자동 미니게임은 방송 화면으로 갔어요(null).
// 엔진 이름과 예전 연결 때문에 위의 줄은 그대로 둬요.
export const moved={fan:'battle',lucky:'draw',auto:null};
// 예전에 저장한 즐겨찾기 · 내 놀이를 새 자리로 바꿔요. 겹치면 앞의 것만 남겨요.
export const moveIds=list=>[...new Set((Array.isArray(list)?list:[]).flatMap(id=>Object.hasOwn(moved,id)?(moved[id]?[moved[id]]:[]):[id]))];

const terms={
 battle:'청취자 대결 청취자대전 방대결',draw:'럭키 드로우 당첨자 제비뽑기 랜덤',pinball:'구슬 마블 추첨 당첨자 제비뽑기 랜덤 레이스',
 songs:'노래 음악 곡신청 대기열 신청곡목록 유튜브',chosung:'글자 맞추기 퀴즈',ox:'오엑스 참거짓',
 catchmind:'그림퀴즈 그리기',lucky:'당첨자 추첨 제비뽑기 랜덤',balance:'양자택일 선택 투표',
 roulette:'룰렛돌리기 돌림판',teams:'팀전 팀대결',kiugi:'캐릭터 산책',fish:'어항 낚시',
 firstboard:'박제판',rps:'가바보',updown:'숫자맞히기',letters:'편지 사진편지',shield:'쉴드'
};
const normalized=s=>s.normalize('NFC').toLowerCase().replace(/\s+/g,'');
const byId=new Map(games.map(g=>[g.id,g]));
// 앱을 켜 둔 채 1월 1일 0시를 넘겨도 바뀌게, 0시 전에만 시즌 2 글을 읽을 때마다 골라요
{const g=byId.get('kiugi'),s3={name:g.name,desc:g.desc},s2={name:'키우기 시즌 2',desc:'먼치와 산책하고 훈련과 영토전에 참여해요.'};
 for(const k of ['name','desc'])Object.defineProperty(g,k,{enumerable:true,get:()=>(Date.now()<Date.parse('2027-01-01T00:00:00+09:00')?s2:s3)[k]});}
export const catalog=genres.flatMap(row=>row.ids.filter(id=>!Object.hasOwn(moved,id)).map(id=>byId.get(id)).filter(Boolean));
export const genreWords=g=>[families[genres[g.cat].family],categories[g.cat],genres[g.cat].keywords].join(' ');
export function matchesGame(g,text){
 const keywords=normalized([g.name,g.desc,genreWords(g),terms[g.id]].join(' '));
 return text.trim().split(/\s+/).every(t=>keywords.includes(normalized(t)))||keywords.includes(normalized(text));
}
