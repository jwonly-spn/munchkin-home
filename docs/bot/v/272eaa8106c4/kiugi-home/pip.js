// 키우기 시즌 3 작은 창: 폭탄 투표 · 폭탄 결과 · 드래곤볼 획득 그림이 어느 메뉴에서나 저절로 뜨고 끝나면 저절로 닫혀요.
//  bottom            화면 아래에서 띄울 거리(px). 챗봇 단추를 가리지 않는 자리를 앱이 정한다
//  isHidden()        창이 숨었는지. 참이면 묻기와 그림을 모두 쉰다(안 주면 board-kit.js pageHidden)
//  isLive()          방송 중인지. 거짓이면 엔진에 묻지 않는다(안 주면 늘 묻는다)
import {pageHidden} from '../board-kit.js';
import {shell} from './util.js';

const PLACE_KEY='jun.kiugi.pip',IDLE_MS=5000,EDGE=8,HOLD_MS=600;
// 창 크기가 바뀌어도 밖으로 나가지 않게 오른쪽·아래 거리로 기억한다
export function keepInside({right,bottom},{w,h,W,H},edge=EDGE){
 const clamp=(v,max)=>Math.min(Math.max(edge,Number.isFinite(v)?v:edge),Math.max(edge,max));
 return {right:clamp(right,W-w-edge),bottom:clamp(bottom,H-h-edge)};
}
export function mountSeasonPip({doc=document,api,bottom=76,isLive=()=>true,isHidden=pageHidden}){
 const win=doc.defaultView||window,host=doc.createElement('section');
 host.className='kh-pip';host.setAttribute('aria-label','키우기 작은 창');host.hidden=true;doc.body.append(host);
 const {box}=shell(host,doc);
 box.className='kh pip';box.hidden=true;
 let stopped=false,busy=false,timer=null,at={right:null,bottom:null};
 // size: 예전에 직접 바꿔 둔 창 배율 · k: 지금 배율(화면이 좁으면 들어가는 만큼만)
 let size=1,k=1,free=false;
 try{const v=JSON.parse(win.localStorage.getItem(PLACE_KEY));if(v&&Number.isFinite(v.right)&&Number.isFinite(v.bottom)){at={right:v.right,bottom:v.bottom};if(v.size>0)size=v.size;free=v.free===true;}}catch{}
 // 화면 배율(zoom)을 쓰는 앱에서도 마우스와 같은 자로 잰다
 const zoom=()=>host.offsetWidth?host.getBoundingClientRect().width/host.offsetWidth/k||1:1;
 const wall=()=>{const z=zoom();return {w:host.offsetWidth*k,h:host.offsetHeight*k,W:win.innerWidth/z,H:win.innerHeight/z,z};};
 // 처음 뜨는 자리는 채팅의 '보내기' 단추를 가리지 않아요. 단추 오른쪽에 들어가면 그 자리에, 좁으면 단추 위에 놓여요.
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
 const unseen=()=>doc.hidden===true||isHidden()===true;
 // 서버 판정만 재생한다. 화면을 닫거나 복귀해도 투표 시각은 바뀌지 않는다.
 let card=null,paint=null,frameTimer=null,third=null,clock=0,readAt=0;
 // 그림이 떠 있는 동안 놀이 작은 창은 비켜 있다가 저절로 돌아온다(bbang/ui/game-pip.js)
 function mark(on){if(on===('s3' in host.dataset))return;if(on)host.dataset.s3='';else delete host.dataset.s3;doc.dispatchEvent(new win.Event('kh-pip'));}
 function hideCard(){
  clearInterval(frameTimer);frameTimer=null;third=null;mark(false);
  if(card){card.hidden=true;host.hidden=true;host.setAttribute('aria-label','키우기 작은 창');}
 }
 function renderCard(){
  if(!third||unseen()||!isLive()){hideCard();return;}
  const t=clock+performance.now()-readAt;
  // 고에 성공하면 바로 다음 투표가 이어져요. 새 그림을 받는 동안 결과를 그대로 두어 창이 깜빡이지 않게 해요.
  if(t>=third.until+(third.type==='result'?HOLD_MS:0)){hideCard();return;}
  paint(third,Math.min(t,third.until));
 }
 async function season(data){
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
  host.hidden=false;host.style.zIndex='2147483000';host.style.pointerEvents='none';
  card.hidden=false;mark(true);lay();frameTimer??=setInterval(renderCard,40);renderCard();
 }
 let jan=false;
 async function poll(){
  clearTimeout(timer);if(stopped)return;
  if(!busy&&!unseen()){
   busy=true;
   try{
    const data=isLive()?await api('GET','f/kiugi/fight/local'):null;
    if(stopped)return;
    jan=!!data&&Object.hasOwn(data,'season3');
    await season(data);
   }catch{/* 다음에 다시 묻는다 */}
   finally{busy=false;}
   if(stopped)return;
  }else if(unseen()&&third)hideCard();
  const left=third?.type==='result'?third.until-(clock+performance.now()-readAt)+30:700;
  timer=setTimeout(poll,jan?Math.min(700,left>0?left:100):IDLE_MS);
 }
 const onSize=()=>lay(),look=()=>{if(unseen()){if(third)hideCard();}else void poll();};
 win.addEventListener('resize',onSize);win.addEventListener('focus',look);doc.addEventListener('visibilitychange',look);
 const seen=typeof ResizeObserver==='function'?new ResizeObserver(lay):null;seen?.observe(host);
 void poll();
 return {dispose(){
  stopped=true;hideCard();clearTimeout(timer);seen?.disconnect();
  win.removeEventListener('resize',onSize);win.removeEventListener('focus',look);doc.removeEventListener('visibilitychange',look);host.remove();
 },check:poll};
}
