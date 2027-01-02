import {games} from './catalog.js';

export const rail=[['홈','House','home'],['봇','Bot','bot'],['놀이','Gamepad2','fun'],['키우기','Cat','pets'],['추억앨범','Images','album'],['청취자','Users','crowd'],['기록','History','records']];
export const reactions=['thanks','entry','greetings'];
// 각 묶음의 첫 항목이 처음 열 화면이다. 기존 주소와 단축키도 같은 표로 위치를 찾는다.
export const sections={
 home:[['홈','home','board']],
 bot:[['반응',...reactions],['명령어','manual','hotkeys'],['자동화','flows'],['소리','quickdeck','sound']],
 fun:[['놀이','play',...new Set(games.map(g=>g.page).filter(k=>!['play','kiugi','battle'].includes(k)))],['신청곡','songs']],
 pets:[['키우기','kiugi','battle']],
 album:[['추억앨범','album']],
 crowd:[['청취자','people','openlinks'],['통장','bank','shop','thanklist','subscriber'],['매니저','managers']],
 records:[['기록','report','diagnosis']],
 prefs:[['설정','spoonlink','device','contents','tone','phoneremote','toolbox','mood','mkshop','access']]
};
export function position(key){
 for(const [group,tabs] of Object.entries(sections)){
  const tab=tabs.find(t=>t.slice(1).includes(key));
  if(tab)return {group,tabs,tab};
 }
 return null;
}
export function remember(key,kind){
 const pos=position(key);
 if(!pos||pos.group==='home')return;
 // 키우기는 지난번에 보던 탭을 화면이 스스로 기억한다(jun.bot.petTab)
 if(['kiugi','battle'].includes(key)){key='kiugi';kind=undefined;}
 if(key==='report')kind=recordPage(kind);
 try{
  localStorage.setItem('jun.bot.last.'+pos.group,pos.tab[1]);
  localStorage.setItem('jun.bot.tab.'+pos.tab[1],JSON.stringify({key,kind}));
 }catch{}
}
export function destination(group,tab,names){
 const tabs=sections[group];
 try{
  const selected=tab||localStorage.getItem('jun.bot.last.'+group);
  const t=tabs.find(t=>t[1]===selected)||tabs[0];
  const data=JSON.parse(localStorage.getItem('jun.bot.tab.'+t[1]));
  if(data?.key==='report')data.kind=recordPage(data.kind);
  if(data?.key==='battle')return {key:t[1]};
  return data&&t.slice(1).includes(data.key)&&Object.hasOwn(names,data.key)?data:{key:t[1]};
 }catch{return {key:tab||tabs[0][1]};}
}

// 창을 닫은 뒤에는 아래에 있던 방송 기록만 복원한다.
export function recordPage(kind){
 const [part,...id]=String(kind||'').split(':');
 return ['compare','replay','vault','presets'].includes(part)?['summary',...id].join(':'):kind;
}
export function placeName({key,kind,search}){
 if(search)return '검색 결과';
 if(key==='play')return String(kind).split(':')[0]==='all'?'전체 놀이':'내 놀이';
 if(key==='report')return ({moments:'후원 순간 저장',card:'방송 끝 카드'})[String(kind).split(':')[0]]||'방송 요약';
 if(key==='diagnosis')return '봇 반응 점검';
 if(key==='battle')return '방 대항전';
 return games.find(g=>g.id===kind)?.name||position(key)?.tab[0]||'이전 화면';
}
// 저장 경고나 잠금으로 막힌 이동은 기록하지 않는다. 실제로 전환할 때만 호출한다.
export function trail(){
 const stack=[];
 let current;
 const last=()=>stack.at(-1);
 return {
  last,clear(){stack.length=0;current=undefined;},
  setKind(kind){if(current)current.kind=kind;},
  enter(key,{kind,classic=false,returnTo,fromSearch}={},scroll={}){
   if(key==='report')kind=recordPage(kind);
   if(returnTo&&returnTo===last())stack.pop();
   else if(current&&position(current.key)){
    const same=current.key===key&&current.classic===classic&&current.kind===kind;
    if(fromSearch||!same){
     stack.push({...current,scroll,search:fromSearch});
     if(stack.length>50)stack.shift();
    }
   }
   current={key,kind,classic};
  }
 };
}
