// 처음 안내를 언제 띄울지 정하고 봇 PC 프로그램에 잇는 부품(2026-12-23). 화면은 guide.js, 멈춘 곳은 엔진 /api/bot/guide 가 맡아요.
//  새로 만든 기록이면 추천 설정을 먼저 넣고 안내를 열어요. 그래서 어디에서 닫거나 꺼져도 인사·좋아요 답·후원 답은 나가요.
//  저절로 뜨는 것은 엔진이 auto 라고 한 기록뿐이에요. 못 읽었거나 망설여지면 띄우지 않아요.
//  [나중에 하기]를 누른 뒤에는 저절로 뜨지 않고 한 줄만 보여요. 그냥 꺼졌으면 다음에 켤 때 그 장면부터 다시 열어요.
//
// installGuide({api, spoon, gate, host, toast, dark, onApplied, fresh, isOpen, calm}) → {open()}
//  api(route, body?)  /api/bot/<route>        spoon(kind)  window.studioWindow.spoonLink
//  gate  켤 때 큰 창 차례(startup-gate.js). 없으면 다른 큰 창이 없을 때만 열어요
//  fresh  기록이 없는 새 PC에서 새 기록을 만드는 함수. 없으면 누가 만들 때(jun-status)까지 기다려요
//  window.junApp.guide  wait 정하는 중 · shown 이번에 띄웠음 · none 띄우지 않음(care-ui.js 가 같은 연결을 또 묻지 않게 봐요)
//  take  다른 PC의 이사 파일을 받는 부품 {get(say) → 참이면 받았음, reopen() 화면을 새로 열기}. 있으면 빈 기록의 연결 장면에 단추가 보여요
//  onApplied()  설정이 바뀐 뒤 화면을 다시 그릴 때
import {openGuide} from './guide.js';
import {dress} from './dress.js';
import {bigWindowOpen, whenCalm} from '../../startup-gate.js';
import {applyScreen} from '../../first-choice-ui.js';

const POLL_MS=1500;
const time=v=>{const n=typeof v==='number'?v:Date.parse(v||'');return Number.isFinite(n)?n:0;};
// 이 기록보다 먼저 연결된 스푼: 쓰던 DJ의 기록만 사라졌을 수 있어 저절로 띄우지 않아요
export const oldLink=(spoon,view)=>!!(spoon?.linked&&time(spoon.linkedAt)&&time(view?.createdAt)&&time(spoon.linkedAt)<time(view.createdAt));

// 본체가 알려 준 연결 상태 → 안내의 link 값. asked: 이 안내에서 [스푼 연결하기]를 눌렀나
export function linkState(spoon,asked=false,online=true){
 if(spoon?.linked&&!spoon.relink)return {state:'done'};
 if(spoon?.connecting)return {state:'waiting'};
 if(spoon?.relink)return {state:'retry',text:'스푼 연결이 끊겼어요.\n다시 연결해 주세요.'};
 if(!asked)return {state:'idle'};
 if(!online)return {state:'retry',text:'인터넷이 끊겼어요.\n연결된 뒤 다시 눌러 주세요.'};
 if(spoon?.lastResult==='timeout')return {state:'retry',text:'10분이 지나 멈췄어요.\n다시 눌러 주세요.'};
 return {state:'retry',text:'연결이 끝나지 않았어요.\n방송하는 스푼 계정으로 [허용]을 눌러 주세요.'};
}

export function installGuide({api,spoon=globalThis.studioWindow?.spoonLink,gate=null,host=()=>document.body,toast=()=>{},dark=()=>false,onApplied=()=>{},fresh=null,take=null,isOpen=()=>bigWindowOpen(document),calm=whenCalm}={}){
 let now=null,line=null,opening=false,looked=false,wait=false,tries=0;
 const app=window.junApp||(window.junApp={});
 const ask=kind=>Promise.resolve().then(()=>spoon?.(kind)).catch(()=>null);
 // 켤 때 묻는 것은 3초까지만 기다려요. 인터넷이 막혀 답이 없어도 안내는 떠야 해요
 const soon=kind=>Promise.race([ask(kind),new Promise(done=>setTimeout(done,3000,null))]);
 const hideLine=()=>{line?.remove();line=null;};

 async function showLine(view){
  hideLine();
  const node=line=document.createElement('div');node.className='mgLine';
  node.innerHTML=`<button type="button" data-mg="open">${view.state==='going'||view.state==='later'?'하던 안내 이어 하기':'처음 안내 열기'}</button><button type="button" data-mg="hide" aria-label="이 줄 닫기">✕</button>`;
  node.onclick=e=>{
   const key=e.target.closest('button')?.dataset.mg;
   if(key==='open')void open();
   if(key==='hide'){hideLine();void api('guide',{do:'hide'}).catch(()=>{});}
  };
  await dress(node,dark);
  if(line===node&&!now)host().append(node);
 }

 // 추천 설정을 먼저 넣고 시작했다고 적어요. 켤 때는 다른 큰 창을 기다리기 전에 해서, 안내를 못 봐도 첫 방송에서 세 답이 나가요
 async function prepare(view){
  // 추천 설정이 먼저 저장돼야 안내를 시작해요
  if(view.untouched){
   const got=await api('first-choice',{choice:'recommended'});
   if(got?.screen)await applyScreen(got.screen);
   try{onApplied();}catch{}
  }
  // 예전 기록과 이미 끝낸 안내는 다시 보기만 하고 아무것도 적지 않아요
  const track=view.untouched||view.state!==null&&view.state!=='done';
  if(track)await api('guide',{do:'begin'});
  return track;
 }

 async function run(view){
  let track=await prepare(view),taken=false;
  const note=(act,step)=>track?api('guide',{do:act,...step&&{step}}):Promise.resolve(null);
  hideLine();
  const canLink=typeof spoon==='function';
  let asked=false,pending=false,held=null,turnedOn=false,wasDone=false,last='',timer=0,shown;
  const first=canLink?await soon('status'):null;
  if(canLink)wasDone=linkState(first).state==='done';
  const stop=()=>{clearInterval(timer);if(now===shown)now=null;try{onApplied();}catch{}};
  async function look(){
   if(pending)return;
   const s=await ask('status');
   if(pending||now!==shown||!s)return;
   const next=linkState(s,asked,navigator.onLine!==false),key=JSON.stringify(next);
   // 연결을 여는 데 실패한 까닭은 상태가 정말 바뀔 때까지 남겨 둬요
   if(held!==null){if(held==='')held=key;if(key===held)return;held=null;}
   // 쓰던 DJ가 일부러 끈 봇은 다시 보기만 해서는 켜지 않아요
   if(next.state==='done'&&!s.enabled&&!turnedOn&&(track||asked)){turnedOn=true;void ask('on');}
   if(key===last)return;
   last=key;shown.setLink(next);
   if(next.state==='done'&&!wasDone){
    wasDone=true;
    // 연결하면 이름을 알 수 있어요
    try{const v=await api('guide');if(now===shown){shown.setAccount(v.account);shown.setRecords(v.records);}}catch{}
   }
  }
  now=shown=openGuide({
   host:host(),scenes:view.scenes.filter(s=>canLink||s!=='link'),start:track?view.step:undefined,account:view.account,records:view.records,botName:view.botName,
   link:canLink?linkState(first):undefined,dark,api,
   onMove:take&&view.empty?async say=>{
    if(!await take.get(say))return null;
    taken=track=true;last='';
    try{await note('begin');const v=await api('guide');return {account:v.account,scenes:v.scenes.filter(s=>!v.said.includes(s)),records:v.people>0?{people:v.people,from:'file'}:null};}catch{return {};}
   }:null,
   async onLink(){
    pending=true;last='';held=null;
    try{
     const s=await spoon('connect');
     if(!s)throw Error('스푼 연결을 열지 못했어요.\n다시 눌러 주세요.');
     asked=true;
    }catch(e){
     // 본체가 돌려준 오류 앞의 영어 머리글은 떼요
     held='';throw Error(String(e?.message||'').replace(/^Error invoking remote method '[^']*': (?:\w*Error: )?/,''));
    }finally{pending=false;}
   },
   onStep:step=>note('step',step),
   async onLater(step){stop();try{const v=await note('later',step);if(v?.offer&&v.state==='later')await showLine(v);}catch{toast('멈춘 곳을 저장하지 못했어요. 고른 답은 그대로 있어요.');}if(taken)void take.reopen();},
   async onDone(){stop();try{await note('done');}catch{toast('안내를 끝낸 것을 저장하지 못했어요. 다음에 한 번 더 나올 수 있어요.');}if(taken)void take.reopen();}
  });
  // 이번 실행에서는 같은 스푼 연결 권하기 창을 또 띄우지 않아요(care-ui.js)
  app.guide='shown';
  if(canLink){timer=setInterval(look,POLL_MS);void look();}
 }

 // 사람이 직접 연 안내(한 줄 · 설정 · 도움)
 async function open(){
  if(now||opening)return;
  if(window.junHasUnsavedChanges?.()){toast('편집 중인 내용을 먼저 저장해 주세요.');return;}
  opening=true;
  try{
   const view=await api('guide');
   if(view.record!=='open')throw Error('기록이 열린 뒤에 다시 눌러 주세요.');
   await run(view);
  }catch(e){toast(e?.message||'안내를 열지 못했어요. 다시 눌러 주세요.');}
  finally{opening=false;}
 }

 // 켤 때 한 번
 async function check(){
  if(looked||wait||opening||now)return;
  wait=true;
  const free=gate?.hold?.('choice')||(()=>{});
  try{
   let view=await api('guide');
   if(view.record==='none'&&fresh){await fresh();view=await api('guide');}
   // 아직 기록이 없거나 안 열렸어요. 열리면(jun-status) 그때 다시 봐요
   if(view.record!=='open')return;
   looked=true;
   if(view.auto&&typeof spoon==='function'){const s=await soon('check')||await soon('status');if(oldLink(s,view))view={...view,auto:false,offer:true};}
   if(!view.auto){if(view.offer)await showLine(view);return;}
   await prepare(view);
   view=await api('guide');
   if(!view.auto){if(view.offer)await showLine(view);return;}
   const mine=gate?await (gate.claim?gate.claim('choice'):gate.take('choice')):!isOpen();
   free();
   if(!mine||isOpen()){
    // 다른 큰 창이 먼저 떴으면 닫힌 뒤에. 그사이 방송을 켰으면 한 줄만 남겨요
    const quiet=await calm({doc:document,...gate&&{gate}});
    if(now||opening)return;
    view=await api('guide');
    if(!quiet||!view.auto){if(view.offer)await showLine(view);return;}
   }
   if(now||opening)return;
   opening=true;
   try{await run(view);}finally{opening=false;}
  }catch{app.guide='none';looked=looked&&(now||++tries>3);/* 못 읽었거나 저장이 안 되면 띄우지 않아요. 다음 소식이나 다음 실행에 다시 봐요 */}
  finally{free();wait=false;if(looked&&app.guide!=='shown')app.guide='none';}
 }
 const news=e=>{if(wait)return;if(looked){window.removeEventListener('jun-status',news);return;}if(e.detail?.imported!==false)void check();};
 window.addEventListener('jun-status',news);
 void check();
 return {open,get opened(){return !!now;}};
}
