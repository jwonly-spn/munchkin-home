import {badge,locked} from '../plan-ui.js';
import {icon} from './ui.js';

// 한 화면에 여러 놀이가 있는 경우에도 즐겨찾기와 바로 가기는 놀이별로 구분한다.
export const groups=[
 ['같이 하는 게임',[
  ['chosung','games','초성퀴즈','Lightbulb','초성으로 단어 맞히기'],
  ['rps','games','가위바위보','HandHeart','봇과 한 판 겨루기'],
  ['ox','ox','OX 서바이벌','Target','마지막까지 살아남기'],
  ['balance','balance','밸런스 게임','Scale','두 가지 중 하나 고르기'],
  ['fish','playroom','낚시','Fish','어종과 최고 기록 모으기'],
  ['updown','games','업다운','ArrowDownUp','범위를 좁혀 숫자 맞히기',true],
  ['teams','teams','팀대항전','Users','채팅과 하트로 점수 모으기',true],
  ['auto','games','자동 미니게임','Repeat','쉬는 동안 다음 게임 이어 가기',true],
  ['typing','playroom','타자 대결','Keyboard','문장을 먼저 따라 쓰기',true],
  ['russian','playroom','러시안 룰렛','CircleDot','마지막 한 명 남기',true]
 ]],
 ['뽑기와 보상',[
  ['roulette','roulette','룰렛','Disc3','확률에 따라 보상 뽑기'],
  ['auction','auction','포인트 경매','Gavel','포인트로 입찰하기'],
  ['dice','misc','주사위','Dice5','채팅에서 숫자 뽑기'],
  ['pick','pick','뽑기판','Grid3X3','번호를 골라 선물 찾기',true],
  ['lucky','lucky','럭키 드로우','Dices','지금 듣는 사람 중에서 뽑기',true],
  ['lotto','activity','복권','Ticket','숫자 세 개로 경험치 받기',true],
  ['bid','playroom','후원 경매','Gift','시작부터 누적 후원 순위',true],
  ['soundshop','soundshop','효과음 상점','AudioLines','채팅으로 효과음 사기',true],
  ['reaction','playroom','리액션','Shuffle','문구와 소리를 함께 뽑기',true],
  ['draw','misc','추첨','UserRoundCheck','청취자 한 명 뽑기',true]
 ]],
 ['모으기',[
  ['shield','shield','실드','ShieldCheck','방송 실드 수 관리'],
  ['funding','funding','펀딩','Goal','목표 스푼 모으기'],
  ['gauge','gauge','하트 게이지','Heart','함께 하트 채우기'],
  ['firstboard','firstboard','최초 박제판','Trophy','첫 후원자 이름 남기기'],
  ['sticker','sticker','스티커 앨범','Sticker','스티커별로 받을 보상 정하기'],
  ['activity','activity','애청지수','Star','레벨과 경험치 관리']
 ]],
 ['오래 하는 놀이',[
  ['fortune','fortune','운세','Sparkles','오늘의 운세와 궁합'],
  ['kiugi','kiugi','키우기','Cat','몬스터 키우기 · 보스 토벌 · 영지전'],
  ['stock','stock','냥스피','ChartCandlestick','모의 주식 시장',true],
  ['life','life','인생게임','BriefcaseBusiness','일하고 승진하는 채팅 놀이',true]
 ]],
 ['진행 도구',[
  ['clock','playroom','예약 메시지','AlarmClock','시각 또는 간격 정하기'],
  ['music','playroom','외부 음악','Music2','이 PC의 재생 제어']
 ]]
].map(([title,rows])=>[title,rows.map(([id,page,name,image,description,paid=false])=>({id,page,name,image,description,paid}))]);
// 옛 검색 번호와 진행 중인 영지전은 키우기의 관리 화면을 열어요.
export const games=[...groups.flatMap(([,list])=>list),{id:'battle',page:'battle',name:'영지전',description:'키우기에서 다른 방송과 겨루기',image:'Swords',paid:false}];
export const game=id=>games.find(g=>g.id===id);
export const gameFor=(page,id)=>games.find(g=>g.page===page&&g.id===id)||games.find(g=>g.page===page);
export const blocked=(g,plan)=>g.paid&&locked(plan,g.page);
export const label=(g,plan)=>g.name+(g.paid?' '+badge():'')+(blocked(g,plan)?icon('Lock'):'');
export const initial=['chosung','ox','balance','roulette','gauge','rps'];
export const storageKey='jun.bot.picks';
export function picks(){
 try{
  const a=JSON.parse(localStorage.getItem(storageKey));
  if(Array.isArray(a))return [...new Set(a.map(id=>id==='battle'?'kiugi':id).filter(id=>game(id)))];
 }catch{}
 return [...initial];
}
export function savePicks(ids){localStorage.setItem(storageKey,JSON.stringify(ids));}
export const openGame=(navigate,id,options={})=>navigate(game(id).page,{...options,kind:id});

export function otherRounds(room){
 const rows=[];
 if(room?.typing)rows.push(['typing',room.typing]);
 if(room?.bidTitle)rows.push(['bid',room.bidTitle]);
 if(room?.russian?.started)rows.push(['russian','진행 중']);
 return rows.map(([key,text])=>({key,title:game(key).name,text}));
}
