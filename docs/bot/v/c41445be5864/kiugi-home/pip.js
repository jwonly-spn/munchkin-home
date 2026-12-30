// 보스전 작은 창: 보스가 나오면 어느 메뉴에서나 저절로 뜨고, 결과를 6초쯤 보여 준 뒤 저절로 닫혀요.
//  extra(el, fight)  있으면 장면 아래 칸을 만들고 판마다 부른다. 돌려준 함수는 그 판이 끝나면 부른다
//  bottom            화면 아래에서 띄울 거리(px). 챗봇 단추를 가리지 않는 자리를 앱이 정한다
//  isHidden()        창이 숨었는지. 참이면 묻기와 장면을 모두 쉰다(안 주면 board-kit.js pageHidden)
//  isLive()          방송 중인지. 거짓이면 엔진에 묻지 않는다(안 주면 늘 묻는다)
import {fightWatch,fightQuality} from '../kiugi-ui.js';
import {pcEffects} from '../pc-mode.js';
import {pageHidden} from '../board-kit.js';
import {pipDrag} from '../pip-size.js';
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
 // size: 직접 바꾼 창 배율 · k: 지금 배율(화면이 좁으면 들어가는 만큼만) · free: 직접 옮긴 창은 휴대폰에서도 아래 줄에 붙지 않아요
 let size=1,k=1,free=false,drag=null;
 try{const v=JSON.parse(win.localStorage.getItem(PLACE_KEY));if(v&&Number.isFinite(v.right)&&Number.isFinite(v.bottom)){at={right:v.right,bottom:v.bottom};if(v.size>0)size=v.size;free=v.free===true;}}catch{}
 const watch=fightWatch({box:$('.kg-fight'),doc,load:loadScene(scene,{names:4}),sound:{on:false},api:async()=>now,everyMs:1000,avail:()=>scene.clientHeight||190,
  auto:()=>pcEffects()?.bossAutoplay!==false,quality:()=>fightQuality(pcEffects())});
 // 화면 배율(zoom)을 쓰는 앱에서도 마우스와 같은 자로 잰다
 const zoom=()=>host.offsetWidth?host.getBoundingClientRect().width/host.offsetWidth/k||1:1;
 const wall=()=>{const z=zoom();return {w:host.offsetWidth*k,h:host.offsetHeight*k,W:win.innerWidth/z,H:win.innerHeight/z,z};};
 // 처음 뜨는 자리는 채팅의 '보내기' 단추를 가리지 않아요. 단추 오른쪽에 들어가면 그 자리에, 좁으면 단추 위에 놓여요.
 // DJ가 직접 옮기거나 크기를 바꾼 창은 그대로 둬요.
 function beside({W,H,z}){
  if(free||at.right!==null)return null;
  const b=doc.querySelector('#send')?.getBoundingClientRect();
  if(!b?.width||b.bottom<=0||b.top/z>=H)return null;
  const left=W-b.right/z-EDGE*2,own=host.offsetWidth;
  if(left>=own+34)return null;
  return {beside:left>=own*.75,left,over:H-b.top/z+EDGE};
 }
 const room=W=>{const b=beside({...wall(),W});return b?.beside?b.left:Infinity;};
 function fit(){
  const {w,h,W,H}=wall(),want=Math.min(size,(W-EDGE*2)*k/w,(H-EDGE*2)*k/h,room(W)*k/w);
  if(want>0&&Math.abs(want-k)>.002){k=want;host.style.zoom=k===1?'':k;}
 }
 function lay(){
  if(host.hidden)return;
  if(host.dataset.free!==String(free))host.dataset.free=String(free);
  fit();const wide=win.innerWidth<=1320;
  const w=wall(),b=beside(w),p=keepInside({right:at.right??(b?.beside?EDGE:wide?22:34),bottom:at.bottom??(b&&!b.beside?Math.max(bottom,b.over):bottom)},w);
  host.style.right=p.right/k+'px';host.style.bottom=p.bottom/k+'px';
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
  if(third){if(away)hideCard();return;}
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
 // 시즌3은 같은 위치에서 서버 판정만 재생한다. 화면을 닫거나 복귀해도 투표 시각은 바뀌지 않는다.
 let card=null,paint=null,frameTimer=null,third=null,clock=0,readAt=0,jan=false;
 // 시즌3 그림이 떠 있는 동안 놀이 작은 창은 비켜 있다가 저절로 돌아온다(bbang/ui/game-pip.js)
 function mark(on){if(on===('s3' in host.dataset))return;if(on)host.dataset.s3='';else delete host.dataset.s3;doc.dispatchEvent(new win.Event('kh-pip'));}
 function hideCard(){
  clearInterval(frameTimer);frameTimer=null;third=null;mark(false);
  if(card){card.hidden=true;host.hidden=true;box.hidden=false;host.style.zIndex='';host.style.pointerEvents='';host.setAttribute('aria-label','보스전 작은 창');}
 }
 function renderCard(){
  if(!third||unseen()||!isLive()){hideCard();return;}
  const at=clock+performance.now()-readAt;
  if(at>=third.until){hideCard();return;}
  paint(third,at);
 }
 async function season(data){
  jan=!!data&&Object.hasOwn(data,'season3');
  if(!data?.season3){if(third)hideCard();return;}
  if(!paint){
   const {season3Painter}=await import('./season3-scene.js');
   if(stopped)return;
   card=doc.createElement('canvas');
   card.style.cssText='width:100%;border-radius:14px;box-shadow:0 8px 30px #0004;vertical-align:top';
   box.parentNode.append(card);
   paint=season3Painter(card);
  }
  third=data.season3;clock=data.clock;readAt=performance.now();
  const label=third.type==='vote'?'폭탄 투표 · 고 '+third.go+'표 · 스톱 '+third.stop+'표':third.type==='result'?'폭탄 결과':'드래곤볼 획득';
  host.setAttribute('aria-label',label);
  box.hidden=true;host.hidden=false;host.style.zIndex='2147483000';host.style.pointerEvents='none';
  card.hidden=false;mark(true);lay();frameTimer??=setInterval(renderCard,40);renderCard();
 }
 async function poll(){
  clearTimeout(timer);if(stopped)return;
  if(!busy&&!unseen()){
   busy=true;
   try{
    const data=isLive()?await api('GET','f/kiugi/fight/local'):null;
    if(stopped)return;
    await season(data);
    now=jan||!data?NO_FIGHT:freshFight(data,{keepMs:RESULT_MS});
   }catch{now=freshFight(now,{keepMs:RESULT_MS});}
   finally{busy=false;}
   if(stopped)return;show();
  }
  timer=setTimeout(poll,jan?700:now.id?OPEN_MS:IDLE_MS);
 }
 // 윗줄과 장면을 잡고 옮기기 · 가장자리로 크기 바꾸기
 const spot=()=>{const w=wall(),b=host.getBoundingClientRect();return {...w,k,right:w.W-b.right/w.z,bottom:w.H-b.bottom/w.z};};
 const resize=v=>{size=k=v;host.style.zoom=k;};
 drag=pipDrag({doc,root:box,grab:[head,scene],measure:spot,
  start(kind){const was=spot();free=true;at={right:was.right,bottom:was.bottom};lay();if(kind==='size')resize(k*was.w/wall().w);},
  move(to){at=keepInside(to,wall());lay();},
  size(v){resize(v);return wall();},
  end(){lay();try{win.localStorage.setItem(PLACE_KEY,JSON.stringify({...at,...(size===1?{}:{size}),free}));}catch{}}
 });
 $('[data-x]').onclick=()=>{closed=now.id;show();};
 $('[data-big]').onclick=()=>openBoss();
 const onSize=()=>lay(),onVisible=look;
 win.addEventListener('resize',onSize);win.addEventListener('focus',look);doc.addEventListener('visibilitychange',onVisible);
 // 메뉴를 옮기면 기다리지 않고 바로 숨기거나 띄운다
 const quick=setInterval(()=>{look();if(now.id&&!away)show();},400);
 const seen=typeof ResizeObserver==='function'?new ResizeObserver(lay):null;seen?.observe(host);
 void poll();
 return {dispose(){
  stopped=true;hideCard();clearTimeout(timer);clearInterval(lineTimer);clearInterval(quick);watch.stop();dropExtra();seen?.disconnect();drag.dispose();
  win.removeEventListener('resize',onSize);win.removeEventListener('focus',look);doc.removeEventListener('visibilitychange',onVisible);host.remove();
 },check:poll};
}
