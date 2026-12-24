// 송출 프로그램(먼치킨 송출, 개인용으로 따로 설치하는 판) 전용 화면 조각.
//  · 봇 프로그램(먼치킨) 열기, 연결 표시, 봇이 꺼져 있을 때 안내(BOT_OFFLINE)
//  · 봇 소리(TTS·효과음)가 방송에 나가는지(PC 소리) 알려 주기
//  · 송출이 맡아 둔 보상(지급 대기·지급 못 한 보상)
//  · 예전 통합판(JUN LIVE)에서 송출 설정 가져오기
// 통합판(program 없음)·봇 프로그램에서는 아무것도 만들지 않는다. 송출과 봇은 이 PC 안에서만 이어진다(/api/link).
// 맨 위에서는 아무것도 실행하지 않는다(시험에서 그냥 불러올 수 있게).
import {failedRewardList} from './failed-rewards.js';
import {confirmAction} from './dialogs.js';

export const BOT_OFFLINE_TEXT='봇 프로그램(먼치킨)이 꺼져 있어요. 켠 뒤 다시 눌러 주세요.';
export const SOUND_HINT_TEXT='봇 소리(TTS·효과음)가 방송에 나가지 않아요';
// 송출 프로그램의 이름(본체 정체성 표의 송출 이름과 같다). 통합판은 화면에 적힌 먼치킨 그대로다.
export const STUDIO_NAME='먼치킨 LIVE';

// 판 이름: /api/status·/api/build-info 의 program(없으면 features.program). 모르면 통합판으로 본다.
export function programOf(info){const p=info?.program??info?.features?.program;return p==='bot'||p==='studio'?p:'combined';}
export const isStudio=info=>programOf(info)==='studio';
export const isBotOffline=error=>error?.code==='BOT_OFFLINE';
const bridge=()=>typeof window!=='undefined'?window.studioWindow:undefined;
// 본체(IPC)가 던진 오류 글에서 "Error invoking remote method '…': Error: " 같은 앞부분을 뗀다(DJ에게는 우리 글만).
export const ipcText=error=>String(error?.message??error??'').replace(/^Error invoking remote method '[^']*': /,'').replace(/^[A-Za-z]*Error: /,'');

async function call(path,body){
 const r=await fetch(path,body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const d=await r.json().catch(()=>({}));
 if(!r.ok)throw Object.assign(Error(d.error||'요청이 실패했어요.'),{status:r.status,code:d.code});
 return d;
}

// 봇과의 사이(엔진 link-routes.mjs 의 peerState): linked · none(꺼짐) · old(연결을 받지 않는 예전 먼치킨) · mismatch(연결 정보가 다름) · off · checking
export const PEER_STATES=Object.freeze(['linked','none','old','mismatch','off','checking']);
// 머리줄 칩 글자
export const PEER_CHIP=Object.freeze({linked:'봇 연결됨',none:'봇 꺼짐',old:'봇 업데이트 필요',mismatch:'봇 연결 안 됨',off:'봇 꺼짐',checking:'봇 연결 확인 중'});
// GET /api/link → {online, peer, peerState, notice(연결되지 않은 이유 안내), queued(봇이 켜지면 보낼 보상 수), items(그 목록), failed(지급 못 한 보상)}
// 예전 엔진(peerState 없음)은 online 으로 linked/none 을 정한다.
export function linkView(raw){
 const box=raw?.outbox&&typeof raw.outbox==='object'?raw.outbox:{};
 const rows=v=>Array.isArray(v)?v.filter(r=>r&&typeof r.receipt==='string'&&r.receipt):[];
 const items=rows(box.items),failed=rows(box.failed),online=raw?.online===true;
 const peerState=PEER_STATES.includes(raw?.peerState)?raw.peerState:online?'linked':'none';
 return{online,peerState,notice:typeof raw?.notice==='string'?raw.notice:'',peer:raw?.peer&&typeof raw.peer==='object'?raw.peer:null,queued:Number.isSafeInteger(box.size)?box.size:items.length,items,failed};
}
export const loadLink=async()=>linkView(await call('/api/link'));
// 지급 못 한 보상 하나를 다시 보내거나(retry) 지운다(dismiss).
export const outboxAction=(action,receipt)=>call('/api/link/outbox',{action,receipt});

// 봇 프로그램의 화면 열기(page = 방송 관리 화면 이름). 꺼져 있으면 본체가 봇 프로그램을 켠다(studio:open-bot).
// → {ok, opened:'link'(켜져 있던 봇이 창을 엶)|'launch'(봇 프로그램을 켬)}
export async function openBot(page='home'){
 const b=bridge();
 if(b?.openBot){
  let r;try{r=await b.openBot(page);}catch(error){throw Object.assign(Error(ipcText(error)||'봇 프로그램을 열지 못했어요.'),{code:error?.code});}
  if(r&&r.ok===false)throw Object.assign(Error(r.error||'봇 프로그램을 열지 못했어요.'),{code:r.code});
  return r||{ok:true};
 }
 return call('/api/link/open-bot',{page});
}
const launched=r=>r?.opened==='launch'||r?.started===true;

// 화면 아래 잠깐 뜨는 안내(송출 창에는 #toast 가 없어서 따로 만든다).
// action({label, run}, 2026-11-06): 알림 안에 단추 하나(예: 칸을 끈 뒤 "되돌리기") — 단추가 있으면 조금 더 오래 둔다.
export function showToast(message,action=null){
 if(typeof document==='undefined'||!message)return;
 let box=document.getElementById('studioToast');
 if(!box){box=document.createElement('div');box.id='studioToast';box.className='studio-toast';box.setAttribute('role','status');document.body.append(box);}
 box.textContent=message;
 const withAction=Boolean(action&&typeof action.run==='function');
 if(withAction){const b=document.createElement('button');b.type='button';b.className='small secondary studio-toast-action';b.textContent=action.label||'되돌리기';b.onclick=()=>{box.classList.remove('show');try{action.run();}catch{}};box.append(b);}
 box.classList.toggle('has-action',withAction);
 placeToast(box);box.classList.add('show');
 clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>box.classList.remove('show'),withAction?8000:4500);
}
// 알림 자리(2026-11-06): 송출 창의 시청 화면은 프로그램이 페이지 위에 그리는 진짜 스푼 화면이라, 페이지 알림이 그 밑에 깔리면 보이지 않는다
// (기본 배치는 시청 화면이 가운데 — 아래 가운데 알림의 가운데가 가려졌다). 알림 너비(w)가 시청 화면(viewer: 왼쪽·오른쪽 끝)과 겹치면
// 양옆 가운데 더 넓은 쪽 한가운데로 옮긴다 → {center, max} · 옮길 필요가 없거나 옆이 너무 좁으면 null(가운데 그대로).
// 송출 한 창(2026-12-05 — 설계 5.8): 피할 칸이 여럿이면(시청 화면 · 먼치킨 화면 — 배열) 한 칸으로 합쳐(가장 왼쪽 ~ 가장 오른쪽) 그 양옆에서 찾는다.
export function toastSpot(viewer,windowWidth,width){
 if(Array.isArray(viewer)){const list=viewer.filter(r=>r&&r.right>r.left);viewer=list.length?{left:Math.min(...list.map(r=>r.left)),right:Math.max(...list.map(r=>r.right))}:null;}
 const W=Number(windowWidth)||0,w=Math.min(Number(width)||0,W);
 if(!viewer||!(viewer.right>viewer.left)||!W)return null;
 const from=W/2-w/2,to=W/2+w/2;
 if(viewer.right<=from||viewer.left>=to)return null;
 const leftRoom=Math.max(0,viewer.left),rightRoom=Math.max(0,W-viewer.right),room=Math.max(leftRoom,rightRoom);
 if(room<200)return null;
 return leftRoom>=rightRoom?{center:Math.round(leftRoom/2),max:Math.floor(leftRoom-24)}:{center:Math.round(viewer.right+rightRoom/2),max:Math.floor(rightRoom-24)};
}
function placeToast(box){
 box.style.left='';box.style.maxWidth='';
 try{
  // 시청 화면 · 열린 먼치킨 화면(#munchkinSlot — 닫혀 있으면 숨은 칸)
  const rects=[];
  for(const id of ['viewerSlot','munchkinSlot']){const slot=document.getElementById(id),r=slot?.getBoundingClientRect?.();if(r&&r.width&&r.height&&!slot.closest?.('[hidden]'))rects.push({left:r.left,right:r.right});}
  if(!rects.length)return;
  const spot=toastSpot(rects,globalThis.innerWidth,box.offsetWidth||560);
  if(spot){box.style.left=spot.center+'px';box.style.maxWidth=spot.max+'px';}
 }catch{}
}
// 봇 프로그램이 꺼져 있어서 안 된 것이면 안내를 띄우고 true.
export function tellBotOffline(error){if(!isBotOffline(error))return false;showToast(error.message||BOT_OFFLINE_TEXT);return true;}
export async function openBotFromUi(page='home'){
 try{const r=await openBot(page);if(launched(r))showToast('봇 프로그램을 켜고 있어요. 잠시만 기다려 주세요.');return true;}
 catch(error){showToast(error?.message||'봇 프로그램을 열지 못했어요.');return false;}
}

// 봇 소리는 송출이 PC 소리를 함께 받을 때만 방송에 나간다. 분리 입력에서 PC 소리를 끄거나 음소거했으면 알려 준다.
// (단일 입력은 루프백 장치가 PC 소리를 받는지 알 수 없어 알리지 않는다.)
export function soundHint(state,link){
 const s=state?.inputMixer?.settings;
 return Boolean(link?.online&&s?.mode==='split'&&(s.pcEnabled===false||s.pcMuted===true));
}
// "PC 소리 켜기": 소리 칸을 열고 PC 소리 칸으로 옮겨 준다. 켜고 적용하는 것은 DJ가 직접 한다.
export function showPcSound(){
 document.querySelector('.dock-tabs button[data-tab="audio"]')?.click();
 const mode=document.getElementById('inputMode'),target=mode?.value==='split'?document.getElementById('pcEnabled'):mode;
 document.getElementById('mixerSection')?.scrollIntoView?.({block:'center'});target?.focus?.();
}

function node(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;}
function button(text,fn,className='secondary small'){const b=node('button',className,text);b.type='button';b.addEventListener('click',fn);return b;}

// 송출 창 맨 위 줄의 봇 연결 표시(누르면 자세히), "봇 프로그램 열기", 방송 이벤트 칸의 소리 안내.
// 송출 상태는 app.js 가 1초마다 보내는 jun-input-status 로 받고, /api/link 는 창이 보일 때 5초마다 읽는다.
export function createBotLink({intervalMs=5000}={}){
 let link=null,state=null,loaded=false,busy=false,failedSig='';
 const chip=button('',()=>openDialog(),'bot-link-chip');chip.dataset.state='checking';
 const dot=node('span','bot-link-dot');dot.setAttribute('aria-hidden','true');
 const chipText=node('span','','봇 연결 확인 중');chip.append(dot,chipText);
 const openButton=button('봇 프로그램 열기',()=>void openBotFromUi('home'),'primary');
 const soundLine=onClick=>{const p=node('p','studio-sound-hint');p.hidden=true;p.setAttribute('role','status');p.append(node('span','',SOUND_HINT_TEXT),button('PC 소리 켜기',onClick));return p;};
 const hint=soundLine(()=>showPcSound());
 const dialog=node('dialog','studio-dialog bot-link-dialog');dialog.setAttribute('aria-labelledby','botLinkTitle');
 const title=node('h2','','봇 프로그램 (먼치킨)');title.id='botLinkTitle';
 const status=node('p','hint');status.setAttribute('role','status');
 const dialogHint=soundLine(()=>{dialog.close();showPcSound();});
 const queued=node('p','hint');queued.hidden=true;
 const failedTitle=node('h3','','지급 못 한 보상');failedTitle.hidden=true;
 const failedNote=node('p','hint','봇 프로그램에 보내지 못한 보상이에요. 다시 보내거나, 주지 않을 거면 지워 주세요.');failedNote.hidden=true;
 const failedBox=node('div','bot-link-failed');
 const actions=node('div','row');actions.append(button('봇 프로그램 열기',()=>{dialog.close();void openBotFromUi('home');},'primary small'),button('닫기',()=>dialog.close()));
 dialog.append(title,status,dialogHint,queued,failedTitle,failedNote,failedBox,actions);
 // 같은 값이면 다시 쓰지 않는다(묶음 9 — 1초마다 같은 글·표시를 다시 써서 송출 화면이 다시 그려지던 것)
 const put=(el,key,value)=>{if(el&&el[key]!==value)el[key]=value;};
 function paint(){
  const online=Boolean(link?.online),failed=link?.failed||[],waiting=link?.queued||0,peer=link?.peerState||(online?'linked':'none');
  // data-state: online(이어짐) · offline(꺼짐) · unlinked(켜져 있지만 연결되지 않음: 예전 먼치킨·연결 정보 다름) · checking
  put(chip.dataset,'state',!loaded?'checking':online?'online':['old','mismatch'].includes(peer)?'unlinked':'offline');
  put(chipText,'textContent',!loaded?'봇 연결 확인 중':(online?PEER_CHIP.linked:PEER_CHIP[peer]||PEER_CHIP.none)+(failed.length?` · 못 준 보상 ${failed.length}`:waiting?` · 지급 대기 ${waiting}`:''));
  put(chip,'title',online?'봇 프로그램(먼치킨)과 이어져 있어요. 누르면 자세히 보여요.':peer==='old'?'켜져 있는 먼치킨이 송출과 연결되지 않는 버전이에요. 누르면 자세히 보여요.':peer==='mismatch'?'먼치킨과 연결하지 못했어요. 누르면 자세히 보여요.':'봇 프로그램(먼치킨)이 꺼져 있어요. 누르면 자세히 보여요.');
  const quiet=soundHint(state,link);put(hint,'hidden',!quiet);put(dialogHint,'hidden',!quiet);
  put(status,'textContent',!loaded?'봇 프로그램과 연결을 확인하고 있어요.'
   :online?`봇 프로그램과 이어져 있어요.${link.peer?.appVersion?` (${link.peer.appVersion})`:''}${link.peer?.running===true?' 방송 관리가 실행 중이에요.':''}`
   :peer==='old'?`${link.notice||'켜져 있는 먼치킨이 송출과 연결되지 않는 버전이에요. 먼치킨을 최신 버전으로 업데이트하면 연결돼요.'} 그동안 캐치마인드는 보상 없이 송출 혼자 진행하고, TTS 정지는 먼치킨에서 눌러 주세요.`
   :peer==='mismatch'?`${link.notice||'먼치킨과 연결하지 못했어요.'} 그동안 캐치마인드는 보상 없이 송출 혼자 진행해요.`
   :'봇 프로그램이 꺼져 있어요. 맡아 둔 보상은 켜지면 지급돼요. 캐치마인드는 보상 없이 송출 혼자 진행하고, TTS 정지는 먼치킨을 켠 뒤에 쓸 수 있어요.');
  put(queued,'hidden',!waiting);put(queued,'textContent',`봇 프로그램이 켜지면 지급할 보상 ${waiting}개가 있어요.`);
  failedTitle.hidden=failedNote.hidden=!failed.length;
  // 목록은 바뀌었을 때만 다시 그린다(누르는 중에 단추가 사라지지 않게).
  const sig=JSON.stringify(failed.map(r=>[r.receipt,r.failedAt,r.error]));
  if(sig!==failedSig){failedSig=sig;failedBox.replaceChildren(...(failed.length?[failedRewardList(failed,{retry:r=>outboxAction('retry',r),dismiss:r=>outboxAction('dismiss',r),done:()=>void refresh(),toast:showToast,confirm:confirmAction})]:[]));}
 }
 async function refresh(){
  if(busy)return;busy=true;
  try{link=await loadLink();}catch{link=null;}
  finally{busy=false;loaded=true;}
  paint();
 }
 function openDialog(){if(!dialog.isConnected)document.body.append(dialog);paint();dialog.showModal();void refresh();}
 const onStatus=event=>{state=event.detail;paint();};
 window.addEventListener('jun-input-status',onStatus);
 // 송출 본 창은 visibilityState 가 늘 visible 이라 본체가 알려 준 windowHidden 도 본다(묶음 9 — 작업 표시줄로 내려도 1초마다 묻던 것. 창을 다시 띄우면 다음 박자에 바로)
 const timer=setInterval(()=>{if(document.visibilityState!=='hidden'&&globalThis.window?.studioWindow?.windowHidden?.()!==true)void refresh();},intervalMs);
 void refresh();
 return{chip,openButton,hint,dialog,refresh,paint,dispose(){clearInterval(timer);window.removeEventListener('jun-input-status',onStatus);}};
}

// 예전 통합판(JUN LIVE)에서 가져온 것 → 화면 이름
const IMPORT_NAMES=[[/input-mixer\.json$/,'마이크·PC 소리'],[/backgrounds\//,'배경'],[/viewer-screen\.json$/,'시청 화면'],[/effect-capture\.json$/,'박제'],[/ui-preferences\.json$/,'송출 프리셋'],[/window-layout\.json$/,'창 위치'],[/ffmpeg/i,'오디오 엔진'],[/(native-broadcast|independent-live)\.json$/,'끝나지 않은 방송 기록']];
export function importSummary(result){
 const names=[];
 for(const item of Array.isArray(result?.items)?result.items:[]){
  if(item?.ok===false||item?.skipped===true)continue;
  const hit=IMPORT_NAMES.find(([re])=>re.test(String(item?.path||'').replace(/\\/g,'/')));
  if(hit&&!names.includes(hit[1]))names.push(hit[1]);
 }
 if(names.length)return`가져왔어요: ${names.join(', ')}. "화면 새로 고침"을 눌러 주세요.`;
 return result?.message||'가져올 설정이 없었어요.';
}
const when=t=>new Date(t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
// 방송하지 않을 때(소리 확인도 하지 않을 때)만 가져올 수 있다.
export const importIdle=s=>Boolean(s&&!s.startInProgress&&!s.stopping&&s.broadcast?.state==='idle'&&!s.broadcast?.liveId&&!s.audioActive);

// 방송 준비 → "예전 통합판(JUN LIVE)에서 송출 설정 가져오기"(송출 프로그램만). 본체(studio:import, importSettings)가
// 예전 통합판(JUN LIVE) 기록 폴더를 읽기만 하고 복사한다. 본체가 직접 한 번 더 묻고(취소하면 {ok:false, cancelled:true}),
// 지금 설정을 안전 백업한 뒤 프로그램을 다시 켜며 가져온다(이 화면은 그동안 닫힌다).
// importSettings('status') → {available, last:{at, mode, count}|null}, importSettings('run') → {ok, cancelled?, items?, message?}
export function setupStudioImport({getState=()=>null}={}){
 const section=document.getElementById('importSection');if(!section)return null;
 const status=document.getElementById('importStatus'),run=document.getElementById('importButton'),reload=document.getElementById('importReload');
 let info=null,asked=false,running=false,done=false,note='';
 const importer=()=>bridge()?.importSettings;
 function paint(){
  const s=getState();
  if(!isStudio(s)||!importer()){section.hidden=true;return;}
  section.hidden=false;
  if(!asked){asked=true;void load();}
  if(running)return;
  const free=importIdle(s);
  run.disabled=done||!info?.available||!free;
  if(done)return;
  status.textContent=note||(!info?'예전 통합판(JUN LIVE) 기록을 찾고 있어요…'
   :!info.available?'이 PC에서 예전 통합판(JUN LIVE)의 송출 설정을 찾지 못했어요.'
   :!free?'방송을 마친 뒤에 가져올 수 있어요.'
   :info.last?.at?`${when(info.last.at)}에 가져온 적이 있어요. 다시 가져오면 지금 송출 설정이 예전 설정으로 바뀌어요.`
   :'예전 통합판(JUN LIVE)의 송출 설정을 그대로 가져올 수 있어요.');
 }
 async function load(){try{info=await importer()('status');}catch{info={available:false};}paint();}
 run.addEventListener('click',async()=>{
  if(running||run.disabled)return;
  note='';
  if(!importIdle(getState())){paint();return;}
  running=true;run.disabled=true;status.textContent='가져올지 묻는 창을 확인해 주세요.';
  try{
   const r=await importer()('run');
   if(r?.cancelled===true)return;
   if(r?.ok===false)throw Error(r.message||r.error||'');
   done=true;
   const items=Array.isArray(r?.items)&&r.items.length;
   status.textContent=items?importSummary(r):'가져오는 중이에요. 프로그램이 잠깐 닫혔다가 다시 켜져요.';
   reload.hidden=!items;
  }catch(error){note=`가져오지 못했어요. ${ipcText(error)}`.trim();}
  finally{running=false;paint();}
 });
 reload.addEventListener('click',()=>location.reload());
 window.addEventListener('jun-input-status',paint);paint();
 return{paint};
}

// 화이트 갤러리(2026-11-20): 송출 프로그램 표시(body[data-program=studio] — wg-studio.css 의 범위)와 지난번 program(jun-program — theme.js 가 다음에 켤 때 첫 그림 전에 읽는다).
// 표시가 바뀌면 theme.js 에 알린다(jun-theme-refresh — 저장한 선택이 없을 때 송출은 밝게, 통합판은 어둡게). 통합판·봇에서는 표시도 저장도 하지 않는다.
const themeRefresh=()=>window.dispatchEvent(new Event('jun-theme-refresh'));
// 업데이트 뒤 화면 밝기(2026-11-21 사용자 "다 추천대로" — 편리함 점검 정할 것 1): 이미 쓰던 PC 는 어둡게 그대로, 새로 까는 PC 만 밝게.
//  지금 공개판(0.20.0~0.22.x)은 "고른 적 없으면 어둡게"였고 새 판은 "고른 적 없으면 밝게"다 → 어두운 화면을 보던 DJ 대부분(고른 적 없음)이 갑자기 밝아진다.
//  흔적: OLD_TRACE_KEY(jun-studio-move-tip) — 0.20.0(어둡게가 기본이 된 판)부터 송출을 켜면 처음 한 번 적는 칸 옮기기 안내 표시. 흔적이 있고 jun-theme 이 없으면 한 번만 jun-theme='1'(어둡게).
//  흔적이 없는 새 PC 는 아무것도 쓰지 않는다(밝게). 직접 고른 값(jun-theme '0' · '1')은 그대로. 한 번 본 뒤에는 THEME_KEPT_KEY 를 적어 다시 보지 않는다.
//  흔적은 이 파일을 처음 읽을 때(HAD_OLD_AT_LOAD — 모든 화면 파일이 읽힐 때, studio-layout.js 가 설정 정보를 받은 뒤 같은 표시를 적기 전) 잰다.
//  app.js 는 첫 상태를 받은 뒤(await refreshStatus) setupStudioSide 를 부르므로 그때 재면 늦다(잼: 새 PC 를 예전 PC 로 봤다). 읽기 하나뿐이라 시험에서 그냥 불러와도 된다.
export const OLD_TRACE_KEY='jun-studio-move-tip',THEME_KEPT_KEY='jun-studio-theme-kept';
export const hadOldStudio=(storage)=>{try{return storage?.getItem?.(OLD_TRACE_KEY)!=null;}catch{return false;}};
export const HAD_OLD_AT_LOAD=(()=>{try{return hadOldStudio(globalThis.window?.localStorage);}catch{return false;}})();
// → 'dark'(어둡게로 적음) | 'chosen'(예전 PC · 직접 고른 값 그대로) | 'new'(새 PC — 밝게) | null(이미 봤음 · 저장소를 못 씀)
export function keepOldTheme(storage,hadOld){
 try{
  if(storage.getItem(THEME_KEPT_KEY)!==null)return null;
  const result=!hadOld?'new':storage.getItem('jun-theme')===null?'dark':'chosen';
  if(result==='dark')storage.setItem('jun-theme','1');
  storage.setItem(THEME_KEPT_KEY,result);
  return result;
 }catch{return null;}
}
function markStudio(hadOld=false){
 document.body.dataset.program='studio';
 try{if(localStorage.getItem('jun-program')!=='studio')localStorage.setItem('jun-program','studio');}catch{}
 try{keepOldTheme(localStorage,hadOld);}catch{}
 themeRefresh();
}
// 송출이 아니라고 알게 되면(지난번 기록이 틀렸을 때) 표시를 지운다. 틀린 기록('studio')만 지우고 다른 값은 건드리지 않는다.
function unmarkStudio(){
 let stale=false;try{stale=localStorage.getItem('jun-program')==='studio';if(stale)localStorage.removeItem('jun-program');}catch{}
 if(document.body.dataset.program!=='studio'&&!stale)return;
 if(document.body.dataset.program==='studio')delete document.body.dataset.program;
 themeRefresh();
}
// app.js 가 부른다: 송출 프로그램이면 머리글 이름을 먼치킨 송출로 적고, 예전 방송 관리 바로가기(.bot-manager-link)를 숨기고, 설정 가져오기 칸을 연다.
export function setupStudioSide({getState=()=>null}={}){
 if(typeof document==='undefined'||new URLSearchParams(location.search).has('chatOnly'))return null;
 let applied=false,cleared=false;
 // 예전 판을 쓴 흔적(이 파일을 처음 읽을 때 잰 값) — 위 keepOldTheme
 const hadOld=HAD_OLD_AT_LOAD;
 // 표시를 지운 뒤(cleared) 상태가 다시 송출이면 다시 붙인다 · 붙였는데 표시가 떼져 있어도 다시(2026-11-21 마지막 고침 — 예전에는 applied 가 참이라 다시 안 붙었다)
 const apply=()=>{const state=getState();if(state&&!isStudio(state)){if(!cleared){cleared=true;applied=false;unmarkStudio();}return;}if(!isStudio(state))return;cleared=false;if(applied&&document.body.dataset.program==='studio')return;applied=true;markStudio(hadOld);document.body.classList.add('program-studio');const name=document.querySelector('header h1');if(name)name.textContent=STUDIO_NAME;for(const el of document.querySelectorAll('.bot-manager-link'))el.hidden=true;};
 window.addEventListener('jun-input-status',apply);apply();
 return setupStudioImport({getState});
}
