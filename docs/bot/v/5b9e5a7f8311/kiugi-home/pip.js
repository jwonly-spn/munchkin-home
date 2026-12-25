// 보스전 작은 창: 보스가 나오면 어느 메뉴에서나 저절로 뜨고, 결과를 6초쯤 보여 준 뒤 저절로 닫혀요.
//  extra(el, fight)  있으면 장면 아래 칸을 만들고 판마다 부른다. 돌려준 함수는 그 판이 끝나면 부른다
//  bottom            화면 아래에서 띄울 거리(px). 챗봇 단추를 가리지 않는 자리를 앱이 정한다
//  isHidden()        창이 숨었는지. 참이면 묻기와 장면을 모두 쉰다(안 주면 board-kit.js pageHidden)
//  isLive()          방송 중인지. 거짓이면 엔진에 묻지 않는다(안 주면 늘 묻는다)
import {fightWatch,fightQuality} from '../kiugi-ui.js';
import {pcEffects} from '../pc-mode.js';
import {pageHidden} from '../board-kit.js';
import {loadScene} from './scene.js';
import {esc,shell,freshFight,fightLine,NO_FIGHT} from './util.js';

const PLACE_KEY='jun.kiugi.pip',IDLE_MS=5000,OPEN_MS=2000,RESULT_MS=6000,EDGE=8;
// 창 크기가 바뀌어도 밖으로 나가지 않게 오른쪽·아래 거리로 기억한다
export function keepInside({right,bottom},{w,h,W,H},edge=EDGE){
 const clamp=(v,max)=>Math.min(Math.max(edge,Number.isFinite(v)?v:edge),Math.max(edge,max));
 return {right:clamp(right,W-w-edge),bottom:clamp(bottom,H-h-edge)};
}
export function mountBossPip({doc=document,api,icon,openBoss=()=>{},isBossScreen=()=>false,extra,bottom=76,isLive=()=>true,isHidden=pageHidden}){
 const win=doc.defaultView||window,host=doc.createElement('section');
 host.className='kh-pip';host.setAttribute('aria-label','보스전 작은 창');host.hidden=true;doc.body.append(host);
 const {box}=shell(host,doc);
 box.className='kh pip';
 box.innerHTML=`<div class="r piphead"><b>${icon('Cat')}보스전</b><span class="s mut cut" data-line></span><button type="button" class="sm bare end" data-big>크게 보기</button><button type="button" class="sm bare" data-x aria-label="작은 창 닫기">✕</button></div><div class="scene sea"><div class="kg-fight" hidden></div><p class="pipwait" data-wait></p></div><div class="under" hidden><slot name="pip-extra"></slot></div>`;
 const $=q=>box.querySelector(q),head=$('.piphead'),scene=$('.scene');
 let now=NO_FIGHT,closed='',stopped=false,busy=false,away=false,timer=null,lineTimer=null,extraEl=null,extraOff=null,extraId='',at={right:null,bottom:null};
 try{const v=JSON.parse(win.localStorage.getItem(PLACE_KEY));if(v&&Number.isFinite(v.right)&&Number.isFinite(v.bottom))at=v;}catch{}
 const watch=fightWatch({box:$('.kg-fight'),doc,load:loadScene(scene,{names:4}),sound:{on:false},api:async()=>now,everyMs:1000,avail:()=>scene.clientHeight||190,
  auto:()=>pcEffects()?.bossAutoplay!==false,quality:()=>fightQuality(pcEffects())});
 // 화면 배율(zoom)을 쓰는 앱에서도 마우스와 같은 자로 잰다
 const zoom=()=>host.offsetWidth?host.getBoundingClientRect().width/host.offsetWidth||1:1;
 const wall=()=>{const z=zoom();return {w:host.offsetWidth,h:host.offsetHeight,W:win.innerWidth/z,H:win.innerHeight/z};};
 function lay(){
  if(host.hidden)return;
  const wide=win.innerWidth<=1320;
  const p=keepInside({right:at.right??(wide?22:34),bottom:at.bottom??bottom},wall());
  host.style.right=p.right+'px';host.style.bottom=p.bottom+'px';
 }
 function dropExtra(){try{extraOff?.();}catch{}extraOff=null;extraEl?.remove();extraEl=null;extraId='';$('.under').hidden=true;}
 function line(){const t=fightLine(now);if($('[data-line]').textContent!==t)$('[data-line]').textContent=t;const w=now.id?`${now.boss?.name||'보스'} 장면을 준비하고 있어요`:'';if($('[data-wait]').textContent!==w)$('[data-wait]').textContent=w;}
 const unseen=()=>doc.hidden===true||isHidden()===true;
 // 창이 숨으면 작은 창과 장면을 치우고, 돌아오면 바로 다시 묻는다
 function look(){
  const gone=unseen();if(gone===away)return;away=gone;
  if(away)show();else{now=freshFight(now,{keepMs:RESULT_MS});void poll();}
 }
 function show(){
  const on=!away&&!!now.id&&now.id!==closed&&!isBossScreen();
  if(!now.id||now.id===closed)dropExtra();
  if(on&&typeof extra==='function'&&extraId!==now.id){
   dropExtra();extraId=now.id;extraEl=doc.createElement('div');extraEl.slot='pip-extra';host.append(extraEl);$('.under').hidden=false;
   try{extraOff=extra(extraEl,now)||null;}catch{}
  }
  if(on===!host.hidden){if(on)line();return;}
  host.hidden=!on;
  if(on){line();lay();void watch.start();lineTimer??=setInterval(()=>{now=freshFight(now,{keepMs:RESULT_MS});if(now.id)line();else show();},500);}
  else{watch.stop();clearInterval(lineTimer);lineTimer=null;}
 }
 async function poll(){
  clearTimeout(timer);if(stopped)return;
  if(!busy&&!unseen()){
   busy=true;
   try{now=isLive()?freshFight(await api('GET','f/kiugi/fight/local'),{keepMs:RESULT_MS}):NO_FIGHT;}catch{now=freshFight(now,{keepMs:RESULT_MS});}
   finally{busy=false;}
   if(stopped)return;show();
  }
  timer=setTimeout(poll,now.id?OPEN_MS:IDLE_MS);
 }
 // 윗줄을 잡고 옮기기
 let from=null;
 head.onpointerdown=e=>{
  if(e.button||e.target.closest('button'))return;
  e.preventDefault();const z=zoom(),s=host.style;from={x:e.clientX/z,y:e.clientY/z,right:parseFloat(s.right),bottom:parseFloat(s.bottom)};head.setPointerCapture?.(e.pointerId);
 };
 head.onpointermove=e=>{if(!from)return;const z=zoom();at=keepInside({right:from.right-(e.clientX/z-from.x),bottom:from.bottom-(e.clientY/z-from.y)},wall());lay();};
 head.onpointerup=head.onpointercancel=()=>{if(!from)return;from=null;try{win.localStorage.setItem(PLACE_KEY,JSON.stringify(at));}catch{}};
 $('[data-x]').onclick=()=>{closed=now.id;show();};
 $('[data-big]').onclick=()=>openBoss();
 const onSize=()=>lay(),onVisible=look;
 win.addEventListener('resize',onSize);win.addEventListener('focus',look);doc.addEventListener('visibilitychange',onVisible);
 // 메뉴를 옮기면 기다리지 않고 바로 숨기거나 띄운다
 const quick=setInterval(()=>{look();if(now.id&&!away)show();},400);
 const size=typeof ResizeObserver==='function'?new ResizeObserver(lay):null;size?.observe(host);
 void poll();
 return {dispose(){
  stopped=true;clearTimeout(timer);clearInterval(lineTimer);clearInterval(quick);watch.stop();dropExtra();size?.disconnect();
  win.removeEventListener('resize',onSize);win.removeEventListener('focus',look);doc.removeEventListener('visibilitychange',onVisible);host.remove();
 },check:poll};
}
