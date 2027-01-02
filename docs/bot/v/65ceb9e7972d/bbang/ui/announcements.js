import {has,look} from '../look-name.js';
import {cleanPopups, liveCan, popupChoice, remoteSeen, needsPass, needsJoin, popupKey,
  markPopupSeen, markPopupSnoozed, markPopupNever, renderServerPopup} from '../../server-popup.js';
import {bigWindowOpen, holdForLive, noteLive, readLastLive, SETTLE_MS} from '../../startup-gate.js';

// 기존 운영자 안내 목록과 본 기록을 공유한다. 봇 화면에서만 할 수 있는 동작은 제외한다.
// kiugi: {api, state()} — 바로 참가하는 안내가 있을 때만 키우기 상태를 묻는다
export async function eventForStudio(host, storage, now, kiugi=null) {
  const status=await host.account?.('status');
  const key=await popupKey(status?.member?.id);
  const rows=key ? await host.popups('list',{key}) : await host.popups('list');
  if(!Array.isArray(rows))throw Error('이벤트를 불러오지 못했어요.');
  let list=cleanPopups(rows,now()).filter(liveCan);
  let pass,retry=false;
  if(needsPass(list)){
    try{
      pass=await host.account('pass');
      if(pass?.applies!==false && pass?.fresh===false)pass=await host.account('pass',{refresh:true});
    }catch{pass=null;}
    // 이용권을 확인하지 못한 사람에게 구매 안내를 잘못 띄우지 않는다.
    if(!pass || pass.fresh!==true || pass.applies===false){
      retry=pass?.applies!==false;
      list=list.filter(p=>p.target==='all');
    }
  }
  let join=null;
  if(kiugi && needsJoin(list)){
    // 상태를 못 받으면 그 안내만 건너뛰고 잠시 뒤 다시 묻는다
    try{join=await kiugi('GET','f/kiugi/state');}catch{retry=true;}
  }
  const popup=popupChoice(list,{now:now(),storage,pass,join,remote:remoteSeen(list)});
  return {popup,key,retry,kiugi:join&&{api:kiugi,state:join}};
}

async function follow(host,action){
  if(action==='discord')return host.openDiscord();
  if(action==='kiugi-site')return host.openKiugi();
  if(action==='pay'){
    const result=await host.account('web',{go:'apply'});
    if(!result?.ok)throw Error(result?.error || '이용권 화면을 열지 못했어요.');
  }
}

// 방송 중인가: 방송 상태(broadcast.state)로만 본다(2026-12-21 — 방송을 마친 뒤에도 liveId 가 남으면 안내창이 영영 안 떴다)
export function broadcasting(ctx){
  const s=ctx.state, b=s?.broadcast;
  return Boolean(ctx.starting || ctx.bot?.remote || s?.independent?.live?.busy || s?.startInProgress ||
    b?.state!=='idle');
}
// 글자 칸에 커서만 있는 것은 막지 않는다. 마지막으로 글자를 친 뒤 TYPING_MS 안일 때만 "쓰는 중"으로 본다.
export const TYPING_MS=4000;
const TYPING_SEL='input,textarea,[contenteditable=true]';
const typingDocs=new WeakMap();
// "글 쓰는 중" 기준은 여기 한 곳이다(안내창·업데이트 소식·게시판 자동 열기·핫픽스 큰 창이 같이 쓴다).
//  문서마다 한 번만 키 입력을 듣기 시작하고(처음 부른 쪽의 시계로 적는다), 돌려준 함수가 지금 쓰는 중인지 알려 준다.
export function watchTyping(doc,now=Date.now){
  if(!doc||typeof doc!=='object')return ()=>false;
  let seen=typingDocs.get(doc);
  if(!seen){
    seen={last:-Infinity};
    const typed=e=>{if(e?.target?.matches?.(TYPING_SEL))seen.last=now();};
    doc.addEventListener?.('keydown',typed,true);
    doc.addEventListener?.('input',typed,true);
    typingDocs.set(doc,seen);
  }
  return ()=>Boolean(doc.activeElement?.matches?.(TYPING_SEL)) && now()-seen.last<TYPING_MS;
}

// 무무가 이미 받는 상태만 보고 표시한다. 방송 중이거나 다른 창을 쓰고 있으면 읽음 처리도 미룬다.
export function announcements(ctx,{win=window,doc=document,now=Date.now,render=renderServerPopup,kiugiApi=()=>import('../screens/kiugi.js').then(m=>m.kiugiApi(ctx))}={}){
  const start=now();
  // 방송 안내(notices)는 무무 송출의 것이라 먼치킨 봇에서는 묻지 않는다. 운영자 안내창(popups)은 봇에서도 그대로 뜬다
  let host, active, checking=false, issues=has.mumuNews, event=true, sawLive=false, valid=false;
  const retryMs=60000;
  let noticeRetry=0,eventRetry=0;
  const acknowledged=new Set();
  const typing=watchTyping(doc,now);
  const available=()=>valid && ctx.connected && !doc.hidden && !broadcasting(ctx) && !ctx.setupPending && !ctx.leaving && !ctx.saving &&
    !ctx.state.updateReserved && !active && !bigWindowOpen(doc) && !doc.querySelector('.muBye') &&
    !typing();

  function display(popup,issue,key,kiugi){
    const previous=doc.activeElement;
    const app=doc.querySelector('#app');
    let card;
    const onClose=()=>{
      const byApp=Boolean(card?.byApp);
      app.inert=false;
      active=null;
      previous?.focus?.({preventScroll:true});
      if(issue){
        issues=true;
        if(valid && ctx.connected && !broadcasting(ctx)){
          acknowledged.add(popup.id);
          void Promise.resolve().then(()=>host.notices('seen',popup.id)).catch(()=>{});
        }
      }else if(!byApp){
        // 사용자가 닫았을 때만 "본 것"으로 적는다(2026-12-21). 방송 시작·연결 끊김으로 무무가 닫은 창은 나중에 다시 띄운다.
        event=false;
        markPopupSeen(popup.id,{storage,now:now()});
        if(key)void Promise.resolve().then(()=>host.popups('seen',{key,id:popup.id})).catch(()=>{});
      }
    };
    const storage=win.localStorage;
    active=card=render(popup,{doc,onClose,kiugi,act:a=>follow(host,a),snooze:id=>markPopupSnoozed(id,{storage,now:now()}),never:id=>markPopupNever(id,{storage,now:now()})});
    const brand=active.box?.querySelector('.s2p-eyebrow');
    if(brand)brand.textContent=look.caps;
    app.inert=true;
  }

  async function check(){
    if(issues && now()>=noticeRetry){
      issues=false;
      let result;
      try{result=await host.notices?.('list');}catch{}
      if(host.notices && !Array.isArray(result?.pending)){
        issues=true;
        noticeRetry=now()+retryMs;
      }
      if(!available()){issues=true;return;}
      const issue=result?.pending?.find(n=>Number.isSafeInteger(n?.id) && n.title && !acknowledged.has(n.id));
      if(issue){
        display({id:issue.id,kicker:'방송 안내',title:issue.title,body:issue.body,action:'close',button:'알겠어요'},true);
        return;
      }
    }
    if(now()<eventRetry || !event || !host.popups || (!sawLive && holdForLive({lastLiveAt:readLastLive(win.localStorage),now:now()})))return;
    const accountId=ctx.bot.accountId;
    const {popup,key,retry,kiugi}=await eventForStudio(host,win.localStorage,now,async(...a)=>(await kiugiApi())(...a));
    if(ctx.bot.accountId!==accountId)return;
    if(!available() || (issues && now()>=noticeRetry))return;
    if(popup)display(popup,false,key,kiugi);
    else if(retry)eventRetry=now()+retryMs;
    else event=false;
  }

  return function update(healthy=true){
    valid=healthy;
    if(!valid || !ctx.connected || broadcasting(ctx)){
      if(valid && ctx.state?.broadcast && broadcasting(ctx)){
        sawLive=true;
        noteLive({state:'live'},{now:now(),storage:win.localStorage});
      }
      if(active){active.byApp=true;active.close();if(active)active.byApp=false;}
      return;
    }
    if(!host && (win.studioWindow?.popups || win.studioWindow?.notices)){
      host=win.studioWindow;
      if(has.mumuNews)host.onNotices?.(()=>{issues=true;noticeRetry=0;});
    }
    if(!host || checking || ((!issues || now()<noticeRetry) && (!event || !host.popups || now()<eventRetry)) || now()-start<SETTLE_MS || !available())return;
    checking=true;
    void check().catch(()=>{eventRetry=now()+retryMs;}).finally(()=>{checking=false;});
  };
}
