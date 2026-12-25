// 자동 미니게임: 방송 화면의 단추 하나 + 고르는 작은 창. 방송 화면은 mountAutoGames 와 update 두 줄만 불러요.
import {esc,dialog,label} from './common.js';
import {gamePic} from './game-pics.js';

export const AUTO=[['chosung','초성 퀴즈'],['updown','업다운'],['balance','밸런스 게임'],['typing','타자 대결']];
const names=Object.fromEntries(AUTO);
const rests=[[30,'30초'],[60,'1분'],[180,'3분'],[300,'5분']];
const clock=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const play='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5Z" fill="currentColor"/></svg>';
const stopIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';
const check='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** host: 단추를 넣을 빈 칸. 첫 상태가 오기 전에는 단추를 못 눌러요.
 *  save(config): {enabled,gapSec,games} 를 저장해요. stopNow(): 자동으로 나온 놀이를 끝내요.
 *  allowed(): 자동 미니게임은 통째로 PLUS 예요(이용권이 없으면 엔진도 안 돌아요). upsell(): 이용권 안내를 열어요. canAct(): 방송 중인지. problem(글): 오류 알림. */
export function mountAutoGames(host,{save,stopNow,allowed=()=>true,upsell=()=>{},canAct=()=>true,problem=()=>{}}){
 host.className='autoGames';
 let auto={enabled:false,gapSec:60,games:['chosung','updown'],nextIn:null,runs:0},now=null,box=null,drawn='',nextAt=0,busy=false,ready=false;
 // now: {id,round,total} — 지금 자동으로 나온 놀이
 function draw(){
  const left=nextAt?Math.max(0,Math.ceil((nextAt-Date.now())/1000)):null,pics=(auto.games||[]).filter(id=>names[id]);
  let html;
  if(!auto.enabled)html=`<button type="button" class="agOpen" data-ag="open"${ready?'':' disabled'}><span class="agPics">${AUTO.map(([id])=>gamePic(id,'au1')).join('')}</span><b>자동 미니게임</b>${label('PLUS')}${allowed()?play:''}</button>`;
  else{
   const playing=now&&names[now.id];
   html=`<div class="agOn${playing?' playing':''}"><button type="button" class="agNow" data-ag="open" aria-label="자동 미니게임 바꾸기">${playing?gamePic(now.id,'au2'):`<span class="agPics">${pics.map((id,i)=>gamePic(id,'au3'+i)).join('')}</span>`}<span><b>${playing?esc(names[now.id])+' 하는 중':'다음 놀이'}</b>${playing?(now.total?`<small>${now.round} / ${now.total}</small>`:''):`<strong role="timer"></strong>`}</span></button><button type="button" class="agStop" data-ag="stop">${stopIcon}멈추기</button>${playing?'':'<i class="agBar"><i></i></i>'}</div>`;
  }
  if(html!==drawn){
   const kept=host.contains(document.activeElement)?document.activeElement.dataset.ag:'';
   host.innerHTML=drawn=html;if(kept)host.querySelector(`[data-ag="${kept}"]`)?.focus({preventScroll:true});
  }
  // 초와 막대만 따로 바꿔요. 1초마다 단추를 새로 그리면 누르던 것이 끊겨요.
  const time=host.querySelector('[role=timer]'),bar=host.querySelector('.agBar i');
  if(time)time.textContent=left==null?'곧 시작해요':clock(left);
  if(bar)bar.style.width=(left==null?100:Math.min(100,Math.max(0,100-left/auto.gapSec*100))).toFixed(1)+'%';
 }
 function open(){
  if(box?.open)return;
  let games=(auto.games||[]).filter(id=>names[id]),gap=auto.gapSec||60,own=!rests.some(([s])=>s===gap);
  box=dialog('자동 미니게임',`<div class="agGames" role="group" aria-label="할 놀이"></div><h3>쉬는 시간</h3><div class="agRests" role="group" aria-label="쉬는 시간"></div><button type="button" class="primary agGo"></button>`,'agDialog');
  const paint=()=>{
   box.querySelector('.agGames').innerHTML=AUTO.map(([id,name])=>`<button type="button" data-game="${id}" aria-pressed="${games.includes(id)}">${gamePic(id,'au4')}<b>${esc(name)}</b><i>${check}</i></button>`).join('');
   box.querySelector('.agRests').innerHTML=rests.map(([s,t])=>`<button type="button" data-rest="${s}" aria-pressed="${!own&&gap===s}">${t}</button>`).join('')+`<button type="button" data-rest="own" aria-pressed="${own}">직접</button>`+(own?`<label class="agOwn"><input type="number" inputmode="numeric" min="10" max="3600" value="${gap}" aria-label="쉬는 시간(초)">초</label>`:'');
   const go=box.querySelector('.agGo');go.innerHTML=play+(auto.enabled?'이렇게 바꾸기':'시작하기');go.disabled=!games.length||busy;
  };
  paint();
  box.addEventListener('click',async e=>{
   const game=e.target.closest('[data-game]')?.dataset.game,rest=e.target.closest('[data-rest]')?.dataset.rest;
   if(game){games=games.includes(game)?games.filter(x=>x!==game):[...games,game];paint();box.querySelector(`[data-game="${game}"]`)?.focus();}
   if(rest){own=rest==='own';if(!own)gap=+rest;paint();box.querySelector(own?'.agOwn input':`[data-rest="${rest}"]`)?.focus();}
   if(e.target.closest('.agGo')&&!busy){
    if(!canAct())return problem('방송을 켜면 시작할 수 있어요.');
    busy=true;paint();
    try{await save({enabled:true,gapSec:gap,games:AUTO.map(([id])=>id).filter(id=>games.includes(id))});box.close();}
    catch(err){problem(err.message);}finally{busy=false;if(box?.open)paint();}
   }
  });
  box.addEventListener('input',e=>{if(e.target.matches('.agOwn input'))gap=Math.min(3600,Math.max(10,Math.round(+e.target.value)||60));});
  box.addEventListener('close',()=>{box=null;host.querySelector('[data-ag=open]')?.focus();},{once:true});
 }
 host.addEventListener('click',async e=>{
  const act=e.target.closest('[data-ag]')?.dataset.ag;
  if(act==='open')return allowed()?open():upsell();
  if(act!=='stop'||busy)return;
  busy=true;
  try{await save({enabled:false,gapSec:auto.gapSec,games:auto.games});await stopNow?.();}catch(err){problem(err.message);}finally{busy=false;}
 });
 const tick=setInterval(()=>{if(host.isConnected&&!document.hidden&&nextAt)draw();},1000);
 draw();
 return {
  /** f/games/state 의 auto(지금 도는 놀이는 auto.now). 3초마다 와도 초는 이쪽에서 이어 세요. */
  update(next){
   ready=true;auto={...auto,...next};now=next?.now||null;
   const at=next?.nextIn==null?0:Date.now()+next.nextIn*1000;
   if(!at||Math.abs(at-nextAt)>1500)nextAt=at;
   draw();
  },
  open,
  dispose(){clearInterval(tick);box?.close();host.replaceChildren();}
 };
}
