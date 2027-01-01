// 첫 방송 때 매니저 지정 안내(2026-12-29 지원 님이 고르신 2안). 봇이 방송에 들어온 뒤에 한 번 떠요.
//  [지정했어요]를 누르면 바로 닫히고 아무것도 기다리지 않아요. [나중에 하기]는 그 방송에서만 쉬고 다음 방송에 다시 알려요.
import {managerPic} from './pics.js';
import {dress} from './dress.js';

export const AIR_TEXT={title:'먼치킨이 방송에 들어왔어요',sub:'스푼에서 매니저로 지정해 주세요.\n그래야 인사가 바로 나가요.',each:'고정 매니저로 해 두지 않으면\n방송마다 다시 지정해야 해요.'};
const SETTLE_MS=350;

/** 지금 띄울까. air 지금 방송 번호('' 이면 방송 아님) · first 첫 방송인 DJ · ok 이미 매니저 · closed 닫은 방송 번호 · busy 다른 창이나 글 쓰는 중 */
export const airDue=({air='',first=false,ok=false,closed='',busy=false}={})=>!!air&&first&&!ok&&closed!==air&&!busy;

/** 봇 PC의 첫 방송인가(view = 엔진 /api/bot/guide): 새로 만든 기록이고, 이 방송이 처음이거나 앞 방송에서 [나중에 하기]를 눌렀을 때. 쓰던 DJ에게는 뜨지 않아요 */
export const firstAir=(view,air,closed='')=>view?.record==='open'&&view.state!==null&&(view.firstLive===null||view.firstLive===air||!!closed);

export function openAir({host=document.body,botName='먼치킨',dark=()=>false,onOk=()=>{},onLater=()=>{}}={}){
  const box=document.createElement('dialog');let closed=false,at=Infinity;
  box.className='mgAirBox mgSkin';box.setAttribute('aria-labelledby','mgAirTitle');
  box.innerHTML=`<div class="mgStage" aria-hidden="true">${managerPic(botName)}</div><div class="mgDesk"><section class="mgStep"><h2 id="mgAirTitle" tabindex="-1">${AIR_TEXT.title}</h2><p class="mgSub">${AIR_TEXT.sub}</p><p class="mgSmall">${AIR_TEXT.each}</p><button type="button" class="mgMain" data-air="ok">지정했어요</button><button type="button" class="mgPlain" data-air="later">나중에 하기</button></section></div>`;
  function shut(tell){if(closed)return;closed=true;if(box.open)box.close();box.remove();if(tell)void Promise.resolve().then(tell).catch(()=>{});}
  box.addEventListener('click',e=>{
    const key=e.target.closest('button')?.dataset.air;
    // 뜨는 순간에 다른 것을 누르던 손이 닫지 않게 해요
    if(key&&Date.now()-at>=SETTLE_MS)shut(key==='ok'?onOk:onLater);
  });
  box.addEventListener('cancel',e=>{e.preventDefault();shut(onLater);});
  box.addEventListener('close',()=>shut(onLater));
  void dress(box,dark).then(()=>{
    if(closed)return;
    host.append(box);at=Date.now();
    try{box.showModal();}catch{box.setAttribute('open','');}
    box.querySelector('h2').focus({preventScroll:true});
  });
  return {close(){shut();},get closed(){return closed;}};
}
