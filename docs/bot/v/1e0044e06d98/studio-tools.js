import {preview} from './plan-ui.js';
// 방송 도구(송출 창): 캐치마인드(그림판) · 박제(후원 이펙트 캡쳐 장면 고르기). 사연함은 2026-10-08 뺐다.
// 송출 프로그램(따로 설치한 판)에서는 상황판은 봇 프로그램(먼치킨)에서 연다.
// 캐치마인드는 /api/bot/catchmind 를 그대로 부르고, 송출 엔진이 이 PC의 봇 프로그램으로 넘긴다.
// 봇과 연결되지 않았으면(꺼짐·연결을 받지 않는 예전 판) 송출 엔진이 혼자 맡는다(답의 mode:'local'): 보상 고르기를 숨기고 LOCAL_REWARD_TEXT 를 보인다.
// 그림판(도형·채우기, catch-board.js)과 그 옆 채팅 칸(catch-chat.js, 2026-10-09): 그림판 창이 송출 창 전체를 덮어 DJ 채팅이 가려지므로 창 안에 같은 채팅을 함께 보여 준다.
import {rewardPicker} from './reward-picker.js';
import {programOf,openBotFromUi,tellBotOffline} from './studio-program.js';
import {createCatchBoard} from './catch-board.js';
import {createCatchChat} from './catch-chat.js';
import {chatFeed} from './chat-feed.js';
import {confirmAction} from './dialogs.js';
import {fold,note,tip} from './calm-ui.js';
// 박제 묶음 이름(2026-10-25 사용자 "시간까진 필요 없으니까 쏜 사람 닉네임 + 몇스푼 or 몇 하트만, 몇 장인지도 필요 없어"): "밤톨 500스푼" · "밤톨 500하트" · "직접"
// 이어서 온 후원(2026-12-01 긴새벽 DJ "2천 스푼은 박제가 안 됐다" — 찍는 중에 온 2천이 3천 묶음에 들어갔는데 이름엔 3천만 보였다):
//  두 건까지는 양을 잇고("밤톨 3,000스푼 + 2,000스푼"), 셋 넘으면 "외 n건". 첫 기록(events[0])은 묶음을 시작한 후원·직접 박제 자신이다.
const amountLabel=e=>{const n=Number(e?.amount)||0;return `${n.toLocaleString('ko-KR')}${e?.unit==='heart'?'하트':'스푼'}`;};
export const sessionLabel=x=>{const n=Number(x?.amount)||0,amount=n>0?` ${amountLabel(x)}`:'',more=Array.isArray(x?.events)?x.events.slice(1):[];
 const tail=!more.length?'':more.length<=2?more.map(e=>` + ${amountLabel(e)}`).join(''):` 외 ${more.length}건`;
 return `${String(x?.nickname||'').trim()||'직접'}${amount}${tail}`;};
const node=(tag,className='',text='')=>{const el=document.createElement(tag);if(className)el.className=className;if(text)el.textContent=text;return el;};
const button=(text,fn,className='small secondary')=>{const b=node('button',className,text);b.type='button';b.onclick=fn;return b;};
// 지금 찍기·시험 박제를 못 한 까닭(본체 studio:capture 의 reason, 2026-11-06)
//  lightText = 시청 화면을 닫는 모드(초경량)라 못 찍었을 때의 글(본체 글 copy.capture.ultra — setupStudioTools 가 넘긴다)
export function notShotText(reason,lightText=''){
 if(reason==='busy')return'후원 박제를 찍는 중이라 이번에는 찍지 않았어요. 끝난 뒤(몇 초 뒤) 다시 눌러 주세요.';
 if(reason==='disk')return'PC 저장 공간이 2GB보다 적어 찍지 않았어요. 필요 없는 파일을 지운 뒤 다시 눌러 주세요.';
 if(reason==='light'&&lightText)return lightText;
 return'시청 화면이 없어 찍지 못했어요. 시청 화면을 켜고(화면 구성) 시청용 계정으로 로그인해 주세요.';
}
// PC 모드(2026-11-21 PC 모드 10a 고침 1회차 — 예전 가벼운 모드, 2026-11-17 Task 2b): 자동 박제를 끄는 모드(가벼움·초경량)면 자동 박제 스위치를 잠근다(설정은 그대로).
//  가벼움은 지금 찍기·시험 박제가 된다(2026-11-17 최종 검토 — 결정). 초경량은 찍을 시청 화면이 없어 박제 창의 두 단추를 막고 까닭 한 줄을 보인다.
//  글은 본체가 준 것(PC_MODE_COPY.capture — window.junStudioMode.copy()): light = 스위치에 마우스를 올리면 · ultra = 스위치 · 막힌 까닭 · 못 찍었을 때.
// 송출 혼자서 하는 캐치마인드(먼치킨과 연결되지 않았을 때): 보상이 없다.
export const LOCAL_REWARD_TEXT='보상은 DJ가 직접 챙겨 주세요(먼치킨 BOT과 연결되지 않았어요)';
const BOT_NOTE='그림은 방송 배경으로 올라가요(PC 프로그램으로 방송 중일 때). 맨 먼저 정답을 채팅에 쓴 청취자가 보상을 받고, 10초 뒤 원래 배경으로 돌아와요. 시작하면 이 창은 닫히고 진행 상태는 버튼에 표시돼요. 이 창이 열려 있는 동안은 시청 화면이 가려져요. 채팅은 이 창의 채팅 칸에서 함께 보여요(정답이 들어간 채팅은 초록색).';
const LOCAL_NOTE='그림은 방송 배경으로 올라가요(PC 프로그램으로 방송 중일 때). 맨 먼저 정답을 채팅에 쓴 청취자를 이 창과 버튼에 보여 주고, 10초 뒤 원래 배경으로 돌아와요. 채팅에 안내 글은 쓰지 않으니 시작·정답자는 DJ가 말로 알려 주세요. "준비만 하기"는 DJ가 채팅에 !캐치마인드 를 쓰면 시작돼요(이 창의 채팅 칸에서 보내도 돼요).';
// GET /api/bot/catchmind 답 → 송출 혼자 하는 판인가(mode:'local'). 통합판·봇 연결은 mode 가 없거나 'bot'.
export const catchLocal=s=>s?.mode==='local';
// 보상 안내 한 줄: 켜져 있지만 연결되지 않는 먼치킨(old·mismatch)이면 그 이유(notice, 예: 먼치킨을 최신 버전으로 업데이트하면 연결돼요)를,
// 꺼져 있으면(none) 켜면 보상도 줄 수 있다고 함께 적는다.
export function localRewardText(s){
 const state=s?.peerState,why=state==='old'||state==='mismatch'?String(s?.notice||'').trim():state==='none'||state==='off'?'먼치킨(봇 프로그램)을 켜면 보상도 줄 수 있어요.':'';
 return why?`${LOCAL_REWARD_TEXT} ${why}`:LOCAL_REWARD_TEXT;
}
async function post(path,body){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{})});const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(d.error||'요청이 실패했어요.'),{status:r.status,code:d.code});return d;}
async function get(path){const r=await fetch(path);const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(d.error||'요청이 실패했어요.'),{status:r.status,code:d.code});return d;}

// 방송 도구 단추 앞 선 아이콘(2026-11-15 UI 검토 — 그림 문자 📋🎨📸 대신 봇 화면 메뉴와 같은 선 그림). 글자는 그대로라 화면 읽기 프로그램도 같은 이름을 읽는다.
const TOOL_ICONS={
 board:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M10 10v10"/></svg>',
 catch:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l4-1 11-11-3-3L5 16Z"/><path d="M14 7l3 3"/></svg>',
 capture:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4Z"/><circle cx="12" cy="13" r="3.5"/></svg>'};
// 위쪽 도구 단추에 마우스를 올리면 뜻 한 줄(사용성 점검 38 — "자동 박제"·"캐치마인드"가 무엇인지 몰라 손을 못 댔다)
export const TOOL_TIPS=Object.freeze({capture:'박제 = 지금 방송 화면을 사진으로 남겨요',auto:'자동 박제 = 큰 후원 순간을 저절로 사진으로 남겨요. 누르면 끄고 켜요(꺼도 박제 창의 "지금 찍기"는 돼요)',catch:'캐치마인드 = DJ가 그린 그림을 청취자가 채팅으로 맞히는 게임'});
function toolLabel(b,ico,text){b.textContent='';const i=node('span','tool-ico');i.setAttribute('aria-hidden','true');i.innerHTML=TOOL_ICONS[ico];b.append(i,String(text));}
export function setupStudioTools({getState=()=>null}={}){
 const toolbar=document.querySelector('.chat-toolbar');if(!toolbar)return;
 const separate=()=>programOf(getState())==='studio';
 const tray=node('div','tools-tray');toolbar.after(tray);
 const catchButton=button('캐치마인드',()=>openCatch());toolLabel(catchButton,'catch','캐치마인드');catchButton.classList.add('tools-catch');catchButton.title=TOOL_TIPS.catch;
 const captureButton=button('박제',()=>openCapture());toolLabel(captureButton,'capture','박제');captureButton.classList.add('tools-capture');captureButton.title=TOOL_TIPS.capture;
 // 송출 프로그램(2026-11-20 화이트 갤러리): 박제 단추는 새로 찍힌 장면 수를 딱지로, 자동 박제는 스위치 모양(켜짐 · 꺼짐 · 쉼) — 하는 일·값은 그대로. 통합판은 예전 글 그대로.
 const wg=()=>document.body.dataset.program==='studio';
 // 방송 상황판: 방송하면서 볼 화면(지금 챙길 것·청취자·하트·후원)을 따로 띄운다.
 const boardButton=button('상황판',()=>void Promise.resolve(window.studioWindow?.openManager?.('board')).catch(()=>{}),'small secondary tools-board');toolLabel(boardButton,'board','상황판');
 // 송출 프로그램: 상황판 → 봇 프로그램의 상황판. 통합판은 위(방송 관리 창) 그대로.
 const inOne={board:boardButton.onclick};
 boardButton.onclick=()=>separate()?void openBotFromUi('board'):inOne.board();
 // 자동 박제 켜고 끄기(2026-10-09 사용자 "자동박제 켜고 끄는 기능 — 콘텐츠 할 땐 끄고 할 거야"): 박제 단추 바로 옆에서 한 번에.
 // 박제 창의 "후원이 오면 자동으로 찍기"와 같은 설정(effect-capture.json enabled)이고 서로 맞춘다. 꺼도 "지금 찍기"·"시험 이펙트로 박제해 보기"는 된다.
 const autoButton=button('자동 박제',()=>void toggleAuto(),'small secondary capture-auto');autoButton.disabled=true;autoButton.setAttribute('aria-pressed','false');
 autoButton.title=TOOL_TIPS.auto;
 tray.append(boardButton,catchButton,captureButton,autoButton);

 // ---------- 캐치마인드 ----------
 const catchDialog=node('dialog','studio-dialog tools-dialog catch-dialog');catchDialog.setAttribute('aria-label','캐치마인드');document.body.append(catchDialog);
 let catchBuilt=false,catchTimer=null,cm={};
 function buildCatch(){
  catchBuilt=true;
  // 긴 안내는 제목 옆 ⓘ 로(2026-11-07 화면 정리 — 예전에는 창 맨 아래 긴 문단이라 창이 넘쳐 내려 봐야 했다). 판(봇·송출 혼자)에 따라 글이 바뀐다.
  const noteTip=tip(BOT_NOTE,'캐치마인드 도움말'),title=node('h2','','캐치마인드 ');title.append(noteTip);
  const head=node('div','section-heading catch-head');head.append(title,button('닫기',()=>catchDialog.close()));
  const status=node('p','hint','');status.setAttribute('role','status');
  // 그림판: 펜·지우개·도형 다섯·채우기(catch-board.js). 방송 배경으로 보내는 그림은 그림 칸 그대로(도형 미리 보기는 겹친 칸에만).
  const board=createCatchBoard();
  const answer=node('input');answer.type='text';answer.maxLength=30;answer.placeholder='정답 (예: 사과)';answer.setAttribute('aria-label','정답');
  const hint=node('input');hint.type='text';hint.maxLength=40;hint.placeholder='힌트 (선택, 예: 과일)';hint.setAttribute('aria-label','힌트');
  // 그림판 옆 채팅 칸: 송출 창 DJ 채팅과 같은 줄(chat-feed.js). 정답 칸에 적은 글이 들어간 채팅은 초록색.
  const chat=createCatchChat({feed:chatFeed,getAnswer:()=>answer.value.trim()});
  const count=node('span','hint','');answer.addEventListener('input',()=>{count.textContent=answer.value.trim()?`정답 ${[...answer.value.trim()].length}글자`:'';chat.refresh();});
  const picker=rewardPicker({storageKey:'jun-reward-catch'});
  // 송출 혼자 하는 판(먼치킨과 연결되지 않음): 보상 고르기 대신 이 안내. 송출 프로그램은 첫 답을 받을 때까지 보상 고르기를 숨겨 둔다.
  const rewardNote=node('p','hint catch-reward-note',LOCAL_REWARD_TEXT);rewardNote.setAttribute('role','note');rewardNote.hidden=true;picker.el.hidden=separate();
  const form=node('div','catch-form');const row1=node('div','row');row1.append(answer,count);const row2=node('div','row');row2.append(hint);form.append(row1,row2,picker.el,rewardNote);
  const image=board.image;
  const reward=()=>cm.local?{kind:'none'}:picker.value();
  // 직접 적은 안내(오류·시작했어요)는 다음 확인이 기본 안내로 덮지 않는다(dataset.auto: 기본 안내일 때만 '1').
  const say=text=>{status.dataset.auto='';status.textContent=text;};
  // 실패 글은 8초 동안 다음 확인(준비됨 등)이 덮지 않는다(예: 그림은 준비됐지만 시작하지 못한 까닭).
  const busy=async(btn,fn)=>{btn.disabled=true;cm.failure=null;try{await fn();}catch(e){say(e.message);cm.failure={text:e.message,at:Date.now()};tellBotOffline(e);}finally{btn.disabled=false;await poll();}};
  const startBtn=button('그림 보내고 시작',()=>busy(startBtn,async()=>{if(!answer.value.trim())throw Error('정답을 적어 주세요.');const r=await post('/api/bot/catchmind',{action:'start',image:image(),answer:answer.value.trim(),hint:hint.value.trim(),reward:reward()});say(catchLocal(r)?'시작했어요! 보상 없이 진행해요.':'시작했어요!');catchDialog.close();void catchLabel();}),'small primary');
  const prepBtn=button('준비만 하기',()=>busy(prepBtn,async()=>{if(!answer.value.trim())throw Error('정답을 적어 주세요.');const r=await post('/api/bot/catchmind',{action:'prepare',image:image(),answer:answer.value.trim(),hint:hint.value.trim(),reward:reward()});say(catchLocal(r)?'준비됐어요. DJ가 채팅에 !캐치마인드 를 치면 시작돼요.':'준비됐어요. 채팅에 !캐치마인드 를 치면 시작돼요.');}));
  const revealBtn=button('정답 공개하고 끝내기',()=>busy(revealBtn,()=>post('/api/bot/catchmind',{action:'reveal'})));
  const cancelBtn=button('취소 (배경 되돌리기)',()=>busy(cancelBtn,()=>post('/api/bot/catchmind',{action:'cancel'})));
  prepBtn.title='그림·정답만 준비해 두고, 채팅에 !캐치마인드 를 치면 시작돼요';
  const actions=node('div','row wrap catch-actions');actions.append(startBtn,prepBtn,revealBtn,cancelBtn);
  const note=noteTip.querySelector('.calm-tip-pop');
  // 넓은 창: 왼쪽 그림판, 오른쪽 채팅·정답·시작 단추(그리면서 채팅을 본다). 좁은 창(catch.css): 채팅 → 그림판 → 정답·단추 한 줄로.
  const side=node('div','catch-side');side.append(chat.el,form,actions);
  const layout=node('div','catch-layout');layout.append(board.el,side);
  catchDialog.append(head,status,layout);
  // 단축키(펜 B·지우개 E·동그라미 O·세모 T·네모 R·다이아몬드 D·별 S·채우기 F, Ctrl+Z·Ctrl+Y). 글 칸에 쓰는 중이면 그대로 둔다.
  catchDialog.addEventListener('keydown',e=>{if(board.keydown(e))e.preventDefault?.();});
  catchDialog.addEventListener('keyup',e=>board.keyup(e));
  cm={status,startBtn,prepBtn,revealBtn,cancelBtn,picker,rewardNote,note,local:false,chat,board};
 }
 // 봇이 맡는 판인지 송출 혼자 하는 판인지에 따라 보상 고르기·안내를 바꾼다.
 function paintMode(s){
  const local=catchLocal(s);cm.local=local;
  cm.picker.el.hidden=local;cm.rewardNote.hidden=!local;if(local)cm.rewardNote.textContent=localRewardText(s);
  cm.note.textContent=local?LOCAL_NOTE:BOT_NOTE;
 }
 async function poll(){
  if(!catchDialog.open)return;
  try{const s=await get('/api/bot/catchmind');const r=s.round,local=catchLocal(s);paintMode(s);cm.chat.setRound(r);
   const rewardText=label=>local?'보상은 DJ가 직접':`보상 ${label}`;
   cm.revealBtn.hidden=cm.cancelBtn.hidden=!r;cm.startBtn.hidden=cm.prepBtn.hidden=Boolean(r);
   const failed=cm.failure&&Date.now()-cm.failure.at<8000?cm.failure.text:'';
   if(!r&&failed){cm.status.dataset.auto='';cm.status.textContent=failed;return;}
   if(r)cm.failure=null;
   if(r)cm.status.textContent=r.status==='live'?`진행 중 · 정답 ${r.answerLength}글자 · ${rewardText(r.rewardLabel)}`:`정답자 ${r.winner?.nickname||''} · 정답 "${r.answer}" · 잠시 뒤 배경이 돌아와요${local?' · 보상은 DJ가 직접 챙겨 주세요':''}`;
   else if(s.prepared)cm.status.textContent=`준비됨 · 정답 ${s.prepared.answerLength}글자 · ${rewardText(s.prepared.rewardLabel)} · 채팅 !캐치마인드 또는 아래 버튼으로 시작`;
   else if(s.error)cm.status.textContent=s.error;
   else if(!cm.status.textContent||cm.status.dataset.auto==='1'){cm.status.dataset.auto='1';cm.status.textContent=local?'그림을 그리고 정답을 정한 뒤 시작해요. 정답자는 이 창과 버튼에 보여요.':separate()?'그림을 그리고 정답·보상을 정한 뒤 시작해요.':'그림을 그리고 정답·보상을 정한 뒤 시작해요. 봇(방송 관리)이 실행 중이어야 해요.';return;}
   cm.status.dataset.auto='';
  }catch(e){cm.status.textContent=e.message;cm.status.dataset.auto='';}
 }
 function openCatch(){if(plusLocked)return preview("catchmind");if(!catchBuilt)buildCatch();catchDialog.showModal();cm.chat.scrollToEnd();void poll();clearInterval(catchTimer);catchTimer=setInterval(poll,2000);}
 catchDialog.addEventListener('close',()=>{clearInterval(catchTimer);cm.board?.cancel();});
 // 진행 상태를 버튼 이름에 보여 준다(창을 닫아 두고도 알 수 있게). 정답자가 나오면 이름도(송출 혼자 하는 판은 채팅에 알리지 않으므로).
 async function catchLabel(){try{const s=await get('/api/bot/catchmind');const r=s.round;toolLabel(catchButton,'catch',r?(r.status==='live'?`캐치마인드 진행 중 · ${r.answerLength}글자`:r.winner?.nickname?`정답자: ${r.winner.nickname}`:'캐치마인드 · 정답자 나옴'):s.prepared?'캐치마인드 · 준비됨':'캐치마인드');}catch{}}
 setInterval(catchLabel,3000);void catchLabel();

 // ---------- 박제 ----------
 // 2026-11-07 사용자 "UI가 너무 지저분" + "가로가 긴 화면일 땐 내가 선택해도 박제를 제대로 못보고": 큰 창으로 다시 그렸다.
 //  왼쪽 = 박제 묶음 목록(여러 개 골라 지우기)·지금 찍기·⚙ 박제 설정(접는 칸, 처음엔 닫힘·이 PC 가 기억), 오른쪽 = 지금 장면을 9:16 으로 크게 + 장면 작은 그림들.
 //  작은 그림을 누르면 크게 보이고, 저장할 장면은 작은 그림 왼쪽 위 체크(또는 큰 그림 아래 "이 장면 고르기")로 고른다. ← → 로 넘기고 스페이스로 고른다.
 //  큰 그림은 작은 그림(가로 240)을 바로 보이고, 잠깐 뒤 찍은 원본(capture('frame'))으로 바꾼다(최근 몇 장만 기억).
 const capDialog=node('dialog','studio-dialog tools-dialog cap-dialog');capDialog.setAttribute('aria-label','박제');document.body.append(capDialog);
 const capture=(a,p)=>window.studioWindow?.capture?window.studioWindow.capture(a,p):Promise.reject(Error('먼치킨 프로그램에서만 쓸 수 있어요.'));
 let plusLocked=false,capBuilt=false,cap={},selectedSession=null,autoOn=null;
 // 지우려고 고른 박제 묶음(id). 목록을 다시 그려도 체크가 남는다.
 const picked=new Set();
 const paintPicked=()=>{if(!cap.dropSessions)return;const n=picked.size,count=cap.list.querySelectorAll('.capture-item').length;cap.dropSessions.textContent=n?`고른 묶음 지우기 (${n})`:'고른 묶음 지우기';cap.dropSessions.disabled=!n;cap.pickSessions.textContent=count&&n>=count?'선택 풀기':'묶음 전체 선택';cap.sessionActions.hidden=!count;};
 // 자동 박제 단추 모습: 켜짐/꺼짐을 글자로 늘 보여 주고, 꺼지면 흐리게(capture-auto[data-on="0"]). 박제 창 칸·설정 접는 칸 제목 옆 글도 같이 맞춘다.
 // 자동 박제를 끄는 모드(studio-mode.js 가 jun-studio-mode 로 알린다): 자동 박제는 꺼진 것으로 보이고 단추는 잠근다(DJ가 정한 값은 그대로 — 다른 모드로 돌아오면 그 값)
 //  그 알림은 송출 틀이 켜질 때 한 번 나가는데 이 도구는 그 뒤에 켜진다 → 듣기를 건 바로 뒤에 지금 모드를 먼저 읽는다(window.junStudioMode — studio-layout.js).
 let lightMode=false,viewerClosed=false;
 const captureText=key=>String(window.junStudioMode?.copy?.()?.capture?.[key]||'');
 const takeMode=s=>{lightMode=s?.light===true;viewerClosed=lightMode&&s?.lightViewer==='off';};
 // 박제 창의 [지금 찍기]·[시험 박제]: 시청 화면을 닫는 모드(초경량)면 막고 까닭 한 줄(찍은 장면 보기·고르기·저장은 그대로)
 function paintShoot(){
  if(!cap.nowBtn)return;
  const why=viewerClosed?captureText('ultra'):'';
  for(const b of [cap.nowBtn,cap.testBtn]){if(b.dataset.busy==='1')continue;b.disabled=viewerClosed;if(why)b.setAttribute('aria-describedby',cap.offNote.id);else b.removeAttribute('aria-describedby');}
  cap.offNote.textContent=why;cap.offNote.hidden=!why;
 }
 window.addEventListener('jun-studio-mode',e=>{takeMode(e.detail);if(autoOn!==null)paintAuto(autoOn);paintShoot();});
 takeMode(window.junStudioMode?.state?.());
 function paintAuto(on){
  autoOn=on===true;const shown=autoOn&&!lightMode&&!plusLocked;autoButton.disabled=lightMode;
  if(wg()){const word=plusLocked?'잠김':lightMode?'쉼':shown?'켜짐':'꺼짐';if(autoButton.dataset.wgState!==word||!autoButton.querySelector('em')){autoButton.textContent='';const em=node('em','',word);autoButton.append(node('span','','자동 박제'),node('i'),em);autoButton.dataset.wgState=word;}autoButton.classList.add('wg-sw');autoButton.setAttribute('role','switch');autoButton.setAttribute('aria-checked',String(shown));}
  else if(plusLocked)autoButton.textContent='자동 박제 잠김';else autoButton.textContent=shown?'자동 박제 켜짐':'자동 박제 꺼짐';
  autoButton.title=lightMode?captureText(viewerClosed?'ultra':'light'):TOOL_TIPS.auto;
  autoButton.setAttribute('aria-pressed',String(shown));autoButton.dataset.on=shown?'1':'0';
  if(wg())autoButton.removeAttribute('aria-pressed'); // 스위치(role=switch)는 aria-checked 로만 말한다
  if(cap.enabled&&document.activeElement!==cap.enabled)cap.enabled.checked=autoOn;
  for(const el of [cap.enabled,cap.minAmount,cap.heartOn,cap.minHearts,cap.cardOn,cap.seconds,cap.sharp])if(el)el.disabled=plusLocked;
  cap.settingsFold?.setSub?.(plusLocked?'자동 박제 잠김 · PLUS':autoOn?'자동 박제 켜짐':'자동 박제 꺼짐');
 }
 async function toggleAuto(){
  if(plusLocked)return preview('capture');
  if(autoOn===null)return;const next=!autoOn;autoButton.disabled=true;
  try{const s=await capture('settings',{enabled:next});paintAuto(s?.enabled!==false);if(cap.status)cap.status.textContent=next?'자동 박제를 켰어요. 모션이 있는 후원이 오면 찍어요.':'자동 박제를 껐어요. 찍는 중이던 것은 곧 끝나요.';}
  catch(e){autoButton.disabled=false;if(cap.status)cap.status.textContent=e.message;}
 }
 // 큰 그림 원본(PNG) 기억: 최근 몇 장만(한 장이 몇 MB 라 많이 들고 있지 않는다). 창을 닫으면 비운다.
 const bigCache=new Map(),BIG_KEEP=4;
 const rememberBig=(key,url)=>{bigCache.delete(key);bigCache.set(key,url);while(bigCache.size>BIG_KEEP)bigCache.delete(bigCache.keys().next().value);};
 function buildCapture(){
  capBuilt=true;
  const head=node('div','section-heading cap-head');head.append(node('h2','','박제'),button('닫기',()=>capDialog.close()));
  const status=node('p','hint cap-status','');status.setAttribute('role','status');
  // 휴대폰 고화질을 못 쓸 때의 까닭(설정을 닫아 두어도 보이게 맨 위에)
  const modeNote=node('p','hint cap-warn','');modeNote.hidden=true;
  // ── ⚙ 박제 설정: 한 줄에 하나(이름 왼쪽, 칸 오른쪽) ──
  const settings=node('div','capture-settings');
  const setRow=(name,control,{wide=false,title=''}={})=>{const r=node('label','cap-set'+(wide?' wide':''));r.append(node('span','cap-set-name',name),control);if(title)r.title=title;settings.append(r);return r;};
  const enabled=node('input');enabled.type='checkbox';
  // 2026-10-15 사용자 "모션 없는 건 자동으로 박제할 필요 없어": 찍는 동안 모션 이펙트가 안 뜨면 남기지 않는다(effect-capture.cjs MOTION_JS)
  setRow('후원이 오면 자동으로 찍기',enabled,{title:'모션 없이 좋아요처럼 떠오르는 작은 스티커는 남기지 않아요'});
  const minAmount=node('input');minAmount.type='number';minAmount.min='0';minAmount.step='1';setRow('최소 스푼',minAmount);
  // 하트지원도 찍기(2026-10-14): 하트는 스푼으로 세지 않고 따로 최소 개수를 정한다(처음 100개).
  const heartOn=node('input');heartOn.type='checkbox';setRow('하트지원도 찍기',heartOn);
  const minHearts=node('input');minHearts.type='number';minHearts.min='1';minHearts.step='1';setRow('최소 하트 ',minHearts);
  // 후원 카드(2026-11-04 사용자 "이런 것도 자동 캡쳐되게" → "카드만 잘라 저장"): 프로필·닉네임·스티커가 든 흰 카드만 잘라 박제 폴더의 "후원 카드"에 저장(모션 없는 후원도).
  const cardOn=node('input');cardOn.type='checkbox';setRow('후원 카드도 저장',cardOn,{title:'후원이 오면 시청 화면의 흰 후원 카드(프로필·닉네임·스티커)만 잘라 박제 폴더의 "후원 카드"에 저장해요. 모션 없는 후원도 저장돼요.'});
  const seconds=node('input');seconds.type='number';seconds.min='2';seconds.max='30';setRow('찍는 시간(초) ',seconds);
  // 기본(휴대폰 고화질): 시청 화면이 휴대폰처럼 늘 3배로 그려져 있어 방송 화면을 건드리지 않고 3배로 찍는다.
  // 예전 시청 화면 방식은 보이는 그대로, 또는 DJ가 고른 경우만 3배(찍을 때마다 시청 화면이 잠깐씩 커진다).
  // 휴대폰 고화질을 켜고 끄면 시청 화면을 다시 불러온다.
  const sharp=node('select');for(const [v,l] of [['phone','휴대폰 고화질 3배 (방송 화면 흔들림 없음) · 기본'],['view','예전 시청 화면 · 보이는 크기 그대로'],['sharp','예전 시청 화면 · 3배 (찍을 때 화면이 잠깐씩 커져요)']]){const o=node('option','',l);o.value=v;sharp.append(o);}
  setRow('선명도',sharp,{wide:true});
  // 선명도(시청 화면 방식 phone·예전 방식 고화질 sharp)는 선명도를 직접 바꿨을 때만 보낸다(다른 칸을 바꿀 때 시청 화면이 다시 불리지 않고,
  // 휴대폰 방식을 고를 때 예전 방식의 고화질 선택도 그대로 남는다).
  const saveSettings=async mode=>{
   const v=sharp.value,pick=mode===true?{phone:v==='phone',...(v==='phone'?{}:{sharp:v==='sharp'})}:{};
   try{const saved=await capture('settings',{enabled:enabled.checked,minAmount:Number(minAmount.value),heartEnabled:heartOn.checked,minHearts:Number(minHearts.value),cardEnabled:cardOn.checked,seconds:Number(seconds.value),...pick});paintAuto(saved?.enabled!==false);if(mode===true)void refresh(true);}catch(e){status.textContent=e.message;}
  };
  for(const i of [enabled,minAmount,heartOn,minHearts,cardOn,seconds])i.addEventListener('change',()=>saveSettings(false));
  sharp.addEventListener('change',()=>saveSettings(true));
  // 이 창이 열려 있으면 시청 화면이 가려지므로, 닫고 찍은 뒤 다시 연다.
  // 2026-10-09 사용자 "후원을 해야 볼 수 있어서 후원 없이도 시험하게": 후원 박제와 같은 방식(채팅 숨김·9:16 무대·3배)으로 지금 시청 화면을 찍는다(이펙트만 없음).
  // 다 찍은 뒤 이 창을 다시 연다 — 그사이 다른 창(캐치마인드 등)을 열었으면 그 위에 덮지 않는다(2026-11-06). 못 찍었으면 바로 다시 열어 까닭을 보인다.
  const shoot=(action,btn,done)=>async()=>{if(viewerClosed)return;btn.disabled=true;btn.dataset.busy='1';const secs=Number(seconds.value||8);capDialog.close();await new Promise(r=>setTimeout(r,500));let ok=false;try{const r=await capture(action);ok=r.ok===true;status.textContent=ok?done:notShotText(r?.reason,viewerClosed?captureText('ultra'):'');}catch(e){status.textContent=e.message;}delete btn.dataset.busy;btn.disabled=false;paintShoot();setTimeout(()=>{if(!capDialog.open&&!document.querySelector('dialog[open]'))openCapture();},ok?secs*1000+1500:0);};
  const nowBtn=button('지금 찍기',()=>{});nowBtn.onclick=shoot('now',nowBtn,'찍었어요. 목록에서 골라 주세요.');nowBtn.title='지금 시청 화면을 몇 초 동안 찍어요(이 창은 잠깐 닫혔다 다시 열려요).';
  // 시험 박제(2026-10-09 사용자 '후원 없이 찍어 봤자 실제 후원 땐 오류가 있을 수 있다, 화면이 끊기거나 깜박여 모션을 못 볼 수도'):
  // 스푼이 후원 이펙트를 그리는 칸에 움직이는 시험 이펙트를 띄우고 후원 때와 같은 과정으로 찍는다. 찍는 동안 시청 화면이 끊기거나 깜박이는지 보면 된다.
  const testBtn=button('🎆 시험 이펙트로 박제해 보기',()=>{});testBtn.onclick=shoot('test',testBtn,'시험 박제를 찍었어요. 찍는 동안 시청 화면이 끊기거나 깜박이지 않았는지, 목록의 장면에 배경 사진·이펙트·네 모서리 표시가 다 보이는지 확인해 주세요.');testBtn.title='후원이 왔을 때처럼 스푼 이펙트 자리에 시험 이펙트를 띄우고 찍어요. 이 PC 화면에만 보이고 방송에는 나가지 않아요.';
  const testRow=node('div','calm-actions cap-test');testRow.append(testBtn);
  const more=fold('자세히',{key:'studio-capture-more',plain:true,children:[...[
   '휴대폰 화면처럼 배경 사진이 가득 찬 9:16 칸과 후원 이펙트를 1179×2097 PNG 무손실로 찍어요. 최근 8묶음을 보관해요.',
   '기본(휴대폰 고화질)은 시청 화면이 휴대폰처럼 화면은 작아도 속은 3배 해상도로 그려져 있어서, 방송 화면을 건드리지 않고 3배 고화질로 찍히고 시청 화면이 가려져 있어도 찍혀요.',
   '"후원 카드도 저장"을 켜 두면 후원마다 흰 후원 카드(프로필·닉네임·스티커)만 잘라 "박제\\후원 카드" 폴더에 바로 저장해요(모션 없는 후원도).',
   '예전 시청 화면 방식에서는 이 창(또는 다른 창)이 시청 화면을 가리는 동안 찍히지 않으니, 고르기가 끝나면 닫아 주세요.'].map(t=>node('p','hint cap-more-line',t))]});
  const settingsFold=fold('⚙ 박제 설정',{key:'studio-capture-settings',children:[note('후원이 오면 시청 화면을 몇 초 동안 연속으로 찍어 두어요. 고른 장면은 배경 사진 폴더의 "박제" 폴더에 저장돼요.'),settings,testRow,more]});
  settingsFold.classList.add('cap-settings');settingsFold.addEventListener('toggle',()=>{if(settingsFold.open)settingsFold.scrollIntoView?.({block:'nearest'});});
  // ── 왼쪽: 박제 묶음 ──
  const sideHead=node('div','cap-side-head');sideHead.append(node('h3','','박제 묶음'),nowBtn);
  // 초경량이라 찍기를 막았을 때 까닭 한 줄(제목 줄 바로 아래 — paintShoot 가 글·숨김을 맞춘다)
  const offNote=node('p','hint cap-off-note');offNote.id='capOffNote';offNote.hidden=true;
  // 묶음 여러 개를 골라 한 번에 지우기(2026-10-25 사용자 "이것도 한번에 선택해서 지울 수 있게"): 묶음마다 앞에 체크 칸, 위에 "전체 선택"·"고른 묶음 지우기".
  const list=node('div','capture-list calm-list');
  const pickSessions=button('묶음 전체 선택',()=>{const boxes=[...list.querySelectorAll('.capture-item input')],all=boxes.length&&boxes.every(c=>c.checked);for(const c of boxes){c.checked=!all;c.checked?picked.add(c.value):picked.delete(c.value);}paintPicked();});
  const dropSessions=button('고른 묶음 지우기',()=>void dropPicked(),'small danger');
  const sessionActions=node('div','calm-actions capture-session-actions');sessionActions.append(pickSessions,node('span','calm-spacer'),dropSessions);
  const side=node('aside','cap-side');side.append(sideHead,offNote,sessionActions,list,settingsFold);
  // ── 오른쪽: 크게 보기 + 장면 작은 그림 ──
  const big=node('img','cap-big');big.alt='';big.hidden=true;big.draggable=false;
  const empty=node('p','cap-empty','왼쪽에서 묶음을 고르면 여기에 크게 보여요.');
  const counter=node('span','cap-counter','');counter.hidden=true;
  const prevBtn=button('‹',()=>void stepFrame(-1),'cap-nav prev'),nextBtn=button('›',()=>void stepFrame(1),'cap-nav next');
  prevBtn.setAttribute('aria-label','이전 장면');nextBtn.setAttribute('aria-label','다음 장면');prevBtn.title='이전 장면 (←)';nextBtn.title='다음 장면 (→)';prevBtn.hidden=nextBtn.hidden=true;
  const stage=node('div','cap-stage');stage.append(big,empty,counter,prevBtn,nextBtn);
  // 큰 그림 아래: 지금 장면 고르기(스페이스)
  const pickBtn=button('이 장면 고르기',()=>togglePick(),'small secondary cap-pick');pickBtn.setAttribute('aria-pressed','false');pickBtn.disabled=true;pickBtn.title='저장할 장면으로 고르기 (스페이스)';
  const focusCol=node('div','cap-focus');focusCol.append(stage,pickBtn);
  const grid=node('div','frames-grid');grid.setAttribute('aria-label','장면 작은 그림');
  const view=node('div','cap-view');view.append(focusCol,grid);
  // 아래 단추 줄: 고른 수 · 전체 선택 · 저장(주 단추) · 영상 … 떨어진 곳에 묶음 지우기
  const count=node('span','cap-count','');
  const pickAll=button('전체 선택',()=>{const boxes=[...grid.querySelectorAll('input')],all=boxes.length&&boxes.every(c=>c.checked);for(const c of boxes)c.checked=!all;paintPick();});
  // 묶음 통째로 지우기(2026-11-06): 예전 이름 "이 장면들 지우기"는 체크한 장면만 지우는 것처럼 읽혔지만 묶음 전체를 묻지 않고 지웠다 → 이름을 바꾸고 한 번 묻는다.
  const delBtn=button('이 묶음 지우기',async()=>{if(!selectedSession)return;const label=[...cap.list.querySelectorAll('button[data-id]')].find(b=>b.dataset.id===selectedSession)?.textContent||'';if(!await confirmAction(`${label?`'${label}' 묶음`:'이 묶음'}의 장면을 모두 지울까요?\n저장하지 않은 장면은 되돌릴 수 없어요.`,'묶음 지우기'))return;try{await capture('delete',{id:selectedSession});picked.delete(selectedSession);selectedSession=null;clearView();cap.sig=null;await refresh();}catch(e){status.textContent=e.message;}},'small danger');
  const saveBtn=button('고른 장면 저장',()=>save(false),'small primary'),videoBtn=button('영상으로 저장',()=>save(true));
  videoBtn.title='이 묶음의 장면을 이어 영상으로 저장해요(고른 장면이 있으면 그 장면만)';
  const actions=node('div','calm-actions cap-bar');actions.append(count,pickAll,saveBtn,videoBtn,node('span','calm-spacer'),delBtn);
  const result=node('p','hint cap-result','');
  const linkBtn=button('이 폴더를 배경 사진 폴더로 연결',async()=>{try{await post('/api/backgrounds/folder',{path:linkBtn.dataset.path});linkBtn.hidden=true;result.textContent+=' · 배경 폴더로 연결했어요. 배경 목록의 "박제" 묶음에서 골라 쓸 수 있어요.';}catch(e){status.textContent=e.message;}});linkBtn.hidden=true;
  const resultRow=node('div','calm-actions cap-result-row');resultRow.append(result,linkBtn);
  const main=node('section','cap-main');main.append(view,actions,resultRow);
  const body=node('div','cap-body');body.append(side,main);
  capDialog.append(head,status,modeNote,body);
  cap={status,nowBtn,testBtn,offNote,enabled,minAmount,heartOn,minHearts,cardOn,seconds,sharp,modeNote,list,grid,result,linkBtn,sessionActions,pickSessions,dropSessions,settingsFold,big,empty,counter,prevBtn,nextBtn,pickBtn,count,actions,frames:[],cur:null,total:0,more:null,hiTimer:null};
  if(autoOn!==null)settingsFold.setSub(autoOn?'자동 박제 켜짐':'자동 박제 꺼짐');paintPick();paintShoot();
  async function dropPicked(){
   const ids=[...picked];if(!ids.length){status.textContent='지울 묶음에 체크해 주세요.';return;}
   if(!await confirmAction(`고른 박제 묶음 ${ids.length}개를 지울까요?\n저장하지 않은 장면은 되돌릴 수 없어요.`,'지우기'))return;
   dropSessions.disabled=true;let failed=0;
   for(const id of ids){try{await capture('delete',{id});picked.delete(id);if(selectedSession===id){selectedSession=null;clearView();}}catch{failed++;}}
   status.textContent=failed?`${ids.length-failed}개를 지웠어요. ${failed}개는 지우지 못했어요(찍는 중이면 끝난 뒤 다시 해 주세요).`:`박제 묶음 ${ids.length}개를 지웠어요.`;
   cap.sig=null;await refresh();
  }
  async function save(video){
   if(!selectedSession){status.textContent='먼저 장면 묶음을 고르세요.';return;}
   const frames=[...grid.querySelectorAll('input:checked')].map(c=>Number(c.value));
   if(!frames.length&&!video){status.textContent='저장할 장면에 체크해 주세요.';return;}
   saveBtn.disabled=videoBtn.disabled=true;status.textContent=video?'영상을 만드는 중…':'저장하는 중…';
   try{const r=await capture('save',{id:selectedSession,frames,video});status.textContent='저장했어요.';result.textContent=`저장 위치: ${r.folder}${r.saved.length?` · 사진 ${r.saved.length}장`:''}${r.movie?` · 영상 ${r.movie}`:''}${r.videoLater?' · 영상은 PC가 한가해지면 같은 폴더에 만들어요':''}`;linkBtn.hidden=r.linked;linkBtn.dataset.path=r.base;}
   catch(e){status.textContent=e.message;}
   saveBtn.disabled=videoBtn.disabled=false;
  }
  // 키보드: ← → 장면 넘기기, 스페이스 = 지금 장면 고르기(글 칸·고르기 칸·단추에 있을 때는 그대로 둔다)
  capDialog.addEventListener('keydown',e=>{
   const t=e.target,tag=t?.tagName||'';
   if((tag==='INPUT'&&t.type!=='checkbox')||tag==='SELECT'||tag==='TEXTAREA')return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){if(cap.cur==null)return;e.preventDefault?.();void stepFrame(e.key==='ArrowRight'?1:-1);}
   else if(e.key===' '&&!['BUTTON','SUMMARY','INPUT'].includes(tag)){if(cap.cur==null)return;e.preventDefault?.();togglePick();}
  });
 }
 // 지금 장면(cap.cur)의 고르기 칸
 const curBox=()=>cap.frames.find(f=>f.index===cap.cur)?.box||null;
 // 고른 수·"이 장면 고르기" 단추·작은 그림 표시를 맞춘다
 function paintPick(){
  if(!cap.grid)return;const boxes=[...cap.grid.querySelectorAll('input')],n=boxes.filter(c=>c.checked).length,box=curBox();
  cap.count.textContent=n?`${n}장 골랐어요`:boxes.length?'저장할 장면을 골라 주세요':'';
  cap.pickBtn.disabled=!box;cap.pickBtn.setAttribute('aria-pressed',String(Boolean(box?.checked)));cap.pickBtn.textContent=box?.checked?'✓ 고른 장면':'이 장면 고르기';
  for(const f of cap.frames)f.el.classList.toggle('picked',f.box.checked);
 }
 // 큰 그림 양옆 ‹ › : 처음·끝이면 막는다(뒤에 더 불러올 장면이 있으면 › 는 열어 둔다)
 function paintNav(){if(!cap.prevBtn)return;const on=cap.cur!=null,pos=cap.frames.findIndex(f=>f.index===cap.cur);cap.prevBtn.hidden=cap.nextBtn.hidden=!on;cap.prevBtn.disabled=pos<=0;cap.nextBtn.disabled=pos>=cap.frames.length-1&&!cap.more;}
 function togglePick(){const box=curBox();if(!box)return;box.checked=!box.checked;paintPick();}
 // 크게 보기: 작은 그림을 바로, 잠깐(0.25초) 머물면 원본으로 바꾼다
 function showBig(index){
  const f=cap.frames.find(x=>x.index===index);if(!f)return;cap.cur=index;
  for(const x of cap.frames)x.el.classList.toggle('on',x.index===index);
  f.el.scrollIntoView?.({block:'nearest',inline:'nearest'});
  const key=`${selectedSession}:${index}`,hi=bigCache.get(key);
  cap.empty.hidden=true;cap.big.hidden=false;cap.big.alt=`장면 ${index+1}`;
  if(hi||f.thumb)cap.big.src=hi||f.thumb;else cap.big.removeAttribute?.('src');
  cap.counter.hidden=false;cap.counter.textContent=`${index+1} / ${cap.total||cap.frames.length}`;
  paintNav();paintPick();
  clearTimeout(cap.hiTimer);if(hi)return;
  const id=selectedSession;
  cap.hiTimer=setTimeout(async()=>{try{const r=await capture('frame',{id,index});if(!r?.dataUrl)return;rememberBig(`${id}:${index}`,r.dataUrl);if(id===selectedSession&&cap.cur===index&&capDialog.open)cap.big.src=r.dataUrl;}catch{}},250);
 }
 async function stepFrame(d){
  if(cap.cur==null)return;let pos=cap.frames.findIndex(f=>f.index===cap.cur)+d;
  if(pos>=cap.frames.length&&cap.more){const id=selectedSession;await cap.more();if(id!==selectedSession)return;}
  pos=Math.max(0,Math.min(cap.frames.length-1,pos));if(cap.frames[pos])showBig(cap.frames[pos].index);
 }
 // 오른쪽을 비운다(묶음을 지웠거나 아직 고르지 않았을 때)
 function clearView(){
  if(!cap.grid)return;clearTimeout(cap.hiTimer);cap.grid.replaceChildren();cap.frames=[];cap.cur=null;cap.total=0;cap.more=null;
  cap.big.hidden=true;cap.big.removeAttribute?.('src');cap.empty.hidden=false;cap.counter.hidden=true;cap.prevBtn.hidden=cap.nextBtn.hidden=true;paintPick();
 }
 // 장면은 나눠서 불러온다(2026-10-09 — 큰 묶음을 한꺼번에 열면 프로그램이 멈췄다): 처음 몇십 장, "장면 더 보기"로 다음.
 // 작은 그림 하나 = 그림 단추(누르면 크게) + 왼쪽 위 고르기 칸(저장할 장면).
 const frameTile=f=>{
  const el=node('div','cap-frame');el.dataset.index=String(f.index);
  const box=node('input','cap-check');box.type='checkbox';box.value=String(f.index);box.setAttribute('aria-label',`장면 ${f.index+1} 고르기`);box.title='저장할 장면으로 고르기';
  const show=node('button','cap-thumb');show.type='button';show.setAttribute('aria-label',`장면 ${f.index+1} 크게 보기`);show.onclick=()=>showBig(f.index);
  if(f.thumb){const img=node('img');img.src=f.thumb;img.alt='';img.loading='lazy';img.draggable=false;show.append(img);}else show.append(node('span','hint',`장면 ${f.index+1}`));
  box.addEventListener('change',()=>paintPick());
  el.append(show,box);return {index:f.index,thumb:f.thumb||null,el,box};
 };
 function appendFrames(d){
  cap.grid.querySelector('.frames-more')?.remove();
  const tiles=d.frames.map(frameTile);cap.frames.push(...tiles);cap.total=d.total;
  cap.grid.append(...tiles.map(t=>t.el));
  cap.more=null;
  if(d.next!=null){
   let busy=null;
   const loadMore=()=>busy||(busy=(async()=>{moreBtn.disabled=true;try{const n=await capture('frames',{id:d.session.id,offset:d.next});if(selectedSession===d.session.id)appendFrames(n);}catch(e){cap.status.textContent=e.message;moreBtn.disabled=false;busy=null;}})());
   const moreBtn=button(`장면 더 보기 (${d.next}/${d.total})`,()=>void loadMore());
   moreBtn.classList.add('frames-more');cap.grid.append(moreBtn);cap.more=loadMore;
  }
  paintNav();paintPick();
 }
 async function showFrames(id){
  selectedSession=id;clearView();cap.grid.replaceChildren(node('p','hint','장면을 불러오는 중…'));
  for(const b of cap.list.querySelectorAll('button[data-id]')){b.classList.toggle('on',b.dataset.id===id);b.closest?.('.capture-item')?.classList.toggle('on',b.dataset.id===id);}
  try{const d=await capture('frames',{id,offset:0});if(selectedSession!==id)return;cap.grid.replaceChildren();appendFrames(d);if(cap.frames.length&&cap.cur==null)showBig(cap.frames[0].index);}
  catch(e){cap.grid.replaceChildren(node('p','hint',e.message));}
 }
 // force: 선명도를 막 바꾼 뒤처럼, 고르기 칸에 초점이 있어도 실제 상태(예: 휴대폰 방식을 못 써 예전 방식)로 맞춘다.
 async function refresh(force){
  if(!capBuilt)return;
  try{const s=await capture('status');plusLocked=s.locked===true;
   const focus=force===true?null:document.activeElement;
   if(focus!==cap.enabled)cap.enabled.checked=s.settings.enabled;paintAuto(s.settings.enabled!==false);if(focus!==cap.minAmount)cap.minAmount.value=s.settings.minAmount;if(focus!==cap.heartOn)cap.heartOn.checked=s.settings.heartEnabled!==false;if(focus!==cap.minHearts)cap.minHearts.value=s.settings.minHearts??100;if(focus!==cap.cardOn)cap.cardOn.checked=s.settings.cardEnabled!==false;if(focus!==cap.seconds)cap.seconds.value=s.settings.seconds;if(focus!==cap.sharp){const m=s.phoneMode;cap.sharp.value=m?.available&&m.wanted&&!m.failed&&m.supported!==false?'phone':s.settings.sharp?'sharp':'view';}
   {const m=s.phoneMode?.available?s.phoneMode:null,phoneOpt=[...cap.sharp.options].find(o=>o.value==='phone');if(phoneOpt){phoneOpt.disabled=!m||m.supported===false;phoneOpt.hidden=!m;}
    // 휴대폰 방식이 없는 판(따로 여는 보기 창)에서는 "예전 시청 화면"이라는 말을 빼고 보여 준다.
    for(const o of cap.sharp.options)if(o.value!=='phone'){o.dataset.label??=o.textContent;o.textContent=m?o.dataset.label:o.dataset.label.replace('예전 시청 화면 · ','');}
    const why=!m?'':m.supported===false?'이 프로그램 버전에서는 휴대폰 고화질을 쓸 수 없어 예전 시청 화면으로 보여요.':m.wanted&&m.failed?`이 PC의 그래픽 장치에서 휴대폰 고화질이 동작하지 않아 이번에는 예전 시청 화면으로 보여요(${m.failed}). 다시 고르면 한 번 더 시도해요.`:'';
    cap.modeNote.textContent=why;cap.modeNote.hidden=!why;}
   const sig=s.sessions.map(x=>x.id+':'+x.frames).join('|')+'|'+s.ready;
   if(sig===cap.sig){if(s.capturing)cap.status.textContent='지금 찍는 중…';return;}cap.sig=sig;
   // 없어진 묶음은 고른 것에서 뺀다
   const ids=new Set(s.sessions.map(x=>x.id));for(const id of [...picked])if(!ids.has(id))picked.delete(id);
   if(selectedSession&&!ids.has(selectedSession)){selectedSession=null;clearView();}
   cap.list.replaceChildren(...s.sessions.map(x=>{
    const label=sessionLabel(x),item=node('div','capture-item calm-row'),box=node('input');box.type='checkbox';box.value=x.id;box.checked=picked.has(x.id);box.setAttribute('aria-label',`${label} 고르기`);box.title='지울 묶음으로 고르기';
    box.addEventListener('change',()=>{box.checked?picked.add(x.id):picked.delete(x.id);paintPicked();});
    const b=button(label,()=>showFrames(x.id),'cap-session calm-grow');b.dataset.id=x.id;if(x.id===selectedSession){b.classList.add('on');item.classList.add('on');}
    item.append(box,b);if(!x.seen)item.append(node('span','calm-tag ok','새'));return item;}));
   if(!s.sessions.length)cap.list.append(node('p','hint cap-list-empty',s.ready?'아직 찍은 장면이 없어요. 후원이 오면 자동으로 찍어요.':'시청 화면을 열고 방송 계정과 다른 스푼 계정으로 로그인해 주세요.'));
   cap.empty.textContent=s.sessions.length?'왼쪽에서 묶음을 고르면 여기에 크게 보여요.':'찍은 장면이 생기면 여기에 크게 보여요.';
   paintPicked();
   if(s.capturing)cap.status.textContent='지금 찍는 중…';
   // 처음 열었을 때(고른 묶음이 없으면) 맨 위(가장 최근) 묶음의 첫 장면을 바로 보인다
   if(!selectedSession&&s.sessions.length&&capDialog.open)void showFrames(s.sessions[0].id);
  }catch(e){cap.status.textContent=e.message;}
 }
 function openCapture(){if(!capBuilt)buildCapture();capDialog.showModal();void refresh().then(()=>capture('seen').then(badge).catch(()=>{}));}
 let capTimer=null;capDialog.addEventListener('close',()=>{clearInterval(capTimer);clearTimeout(cap.hiTimer);bigCache.clear();});
 capDialog.addEventListener('open',()=>{});
 async function badge(){
  try{const s=await capture('status');plusLocked=s.locked===true;const unseen=s.sessions.filter(x=>!x.seen).length;if(wg()){toolLabel(captureButton,'capture','박제');if(unseen){const badge=node('span','wg-badge',String(unseen));badge.setAttribute('aria-hidden','true');captureButton.append(badge);}captureButton.setAttribute('aria-label',unseen?`박제 — 새로 찍힌 장면 ${unseen}개`:'박제');}else toolLabel(captureButton,'capture',unseen?`박제 (${unseen})`:'박제');paintAuto(s.settings?.enabled!==false);if(capDialog.open)await refresh();}catch{}
 }
 setInterval(badge,5000);void badge();
}
