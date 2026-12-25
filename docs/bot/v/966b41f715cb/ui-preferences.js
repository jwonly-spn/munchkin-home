const allowed=k=>/^(spoon\.broadcast-options\.v1|spoon\.broadcast-presets\.v1\.\d+|jun\.focused-chat\.(?:open\.)?\d+|jun\.focused-chat-names\.(?:open\.)?\d+|studio\.quick\.(?:\d+|local)|jun-theme|munchkin\.theme|jun-density|jun-pinned|jun-zoom|jun-help|jun-bot-chat-size|jun-keys|jun-studio-memo|jun-studio-scenes|jun-feel|jun-feel-greet|jun-topic-favs|jun\.whatsNew\.seen|jun\.serverPopup\.(?:never|seen|snooze)|jun\.s2join\.seenDay|jun\.betaPoster\.(?:day|picked|address)|jun\.s2poster\.hideUntil|jun\.ambassador\.seen|jun\.lastLiveAt|jun-care-[a-z0-9-]+|jun-simple|jun-desk-dock|jun-desk-theme|jun-reminders|jun-routine|jun-chat-paint|jun-thank-sound|jun-bot-manager-done|jun-tips-seen|jun-first-setup|jun-labs|jun-decor)$/.test(k);
// 대격변 묶음 4 설정 이사(2026-12-12): 묶음 1~3 이 이 PC 에 저장하는 것(칸 나누기 판·테마·예약 알림·루틴·채팅 단어 색칠·감사 효과음·매니저 표시)과
//  묶음 4 의 말풍선 본 표시·첫 설정 표시도 백업·PC 옮기기에 함께 들어가게 위 목록에 더했다(엔진 src/ui-preferences.mjs 와 같은 목록).
const restoreKey='jun.restoreStamp';
// This token belongs to this document, not to the shared localStorage. A second
// window must reload even when the first window already applied the restore.
const documentStamp=localStorage.getItem(restoreKey);
let baseline={},pending=null,reloading=false;
// 송출 한 창 9 고치기 1(2026-12-06 — 설계 5.13 · 조정자 판정 R25): 켤 때 큰 창의 "이미 봤음" 표시는 먼치킨 창과 송출 안 먼치킨 화면
//  (메모리 칸 — 켤 때마다 빈 localStorage)이 엔진 화면 설정으로 함께 쓴다. 이 열쇠들만 엔진 값을 받기도 한다:
//  엔진에 값이 있으면 엔진 값이 이긴다 — 이 화면이 켜진 뒤 직접 쓴(지운) 값만 예외로 올린다. 엔진에 값이 없으면 이 화면 값을 올린다(예전 표시가 처음 한 번 엔진으로 옮겨짐).
//  다른 열쇠(jun-theme 등)는 예전 그대로(올리기만 — 받기는 백업 복원 때).
const seenKey=k=>/^(jun\.whatsNew\.seen|jun\.serverPopup\.(?:never|seen|snooze)|jun\.s2join\.seenDay|jun\.betaPoster\.(?:day|picked|address)|jun\.s2poster\.hideUntil|jun\.ambassador\.seen|jun\.lastLiveAt|jun-care-[a-z0-9-]+)$/.test(k);
// 봤음 열쇠마다 마지막으로 맞춘 값(켤 때 값 · 엔진에서 받은 값 · 올린 값). 지금 값이 이것과 다르면 이 화면이 켜진 뒤 직접 쓴(지운) 것.
const settledSeen={};
for(const k of Object.keys(localStorage))if(seenKey(k))settledSeen[k]=localStorage.getItem(k);
const seenHere=k=>localStorage.getItem(k)!==(Object.hasOwn(settledSeen,k)?settledSeen[k]:null);
function requireReload(){
 if(!reloading){reloading=true;location.reload();}
 throw Error('복원한 화면 설정을 불러오는 중이에요.');
}
function checkDocument(){
 const sharedStamp=localStorage.getItem(restoreKey);
 if(reloading||sharedStamp&&sharedStamp!==documentStamp)requireReload();
}
async function sync(){
 checkDocument();
 const r=await fetch('/api/ui-preferences',{cache:'no-store'});
 if(!r.ok)throw Error('화면 설정을 보관하지 못했어요. 잠시 뒤에 다시 해 주세요.');
 const saved=await r.json();checkDocument();
 const savedStamp=saved.restoreStamp?String(saved.restoreStamp):null;
 if(savedStamp&&savedStamp!==documentStamp){
  // Only the first window replaces shared values. Later windows reload without
  // discarding edits made by a window that has already loaded the restored data.
  if(localStorage.getItem(restoreKey)!==savedStamp){
   for(const k of Object.keys(localStorage))if(allowed(k))localStorage.removeItem(k);
   for(const [k,v]of Object.entries(saved.values||{}))if(allowed(k)&&typeof v==='string')localStorage.setItem(k,v);
   localStorage.setItem(restoreKey,savedStamp);
  }
  requireReload();
 }
 // 봤음 표시 받기(위 설명): 이 화면이 맞춘 뒤 손대지 않은 열쇠는 엔진 값으로. 엔진에서 지워진 것(다른 창이 지움 — 전에 엔진과 맞췄던 열쇠)은 여기서도 지운다.
 const there=saved.values&&typeof saved.values==='object'?saved.values:{};
 for(const k of Object.keys(there)){
  if(!seenKey(k)||typeof there[k]!=='string'||seenHere(k))continue;
  if(localStorage.getItem(k)!==there[k])localStorage.setItem(k,there[k]);
  settledSeen[k]=there[k];baseline[k]=there[k];
 }
 for(const k of Object.keys(settledSeen)){
  if(Object.hasOwn(there,k)||seenHere(k)||!Object.hasOwn(baseline,k))continue;
  localStorage.removeItem(k);delete settledSeen[k];delete baseline[k];
 }
 const values={};
 for(const k of Object.keys(localStorage))if(allowed(k)&&localStorage.getItem(k)!==baseline[k])values[k]=localStorage.getItem(k);
 for(const k of Object.keys(baseline))if(allowed(k)&&localStorage.getItem(k)===null)values[k]=null;
 // 이 화면이 지운 봤음 표시는 엔진에 있으면 지우게 올린다(엠베서더가 풀리면 본 표시를 지운다 — ambassador-poster.js)
 for(const k of Object.keys(settledSeen))if(localStorage.getItem(k)===null&&Object.hasOwn(there,k))values[k]=null;
 if(Object.keys(values).length){
  checkDocument();
  const w=await fetch('/api/ui-preferences',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({values,restoreStamp:saved.restoreStamp||null})});
  checkDocument();
  if(!w.ok)throw Error('화면 설정을 저장하지 못했어요. 새로고침한 뒤 다시 해 주세요.');
  for(const [k,v]of Object.entries(values)){if(v===null)delete baseline[k];else baseline[k]=v;if(seenKey(k)){if(v===null)delete settledSeen[k];else settledSeen[k]=v;}}
 }
}
export async function flushPreferences(){
 while(pending)await pending;
 const task=sync();pending=task;
 try{await task;}finally{if(pending===task)pending=null;}
}
window.addEventListener('storage',event=>{
 if(event.key===restoreKey&&event.newValue&&event.newValue!==documentStamp){try{requireReload();}catch{}}
});
const refresh=()=>{if(!pending)void flushPreferences().catch(()=>{});};
// 언제 맞추나: 켰을 때 한 번, 이 창에서 화면 설정을 바꿨을 때(2초 안에), 창으로 돌아왔을 때, 그리고 30초마다 한 번(다른 PC·백업 복원 확인).
// 창이 가려져 있으면 엔진에 묻지 않는다. 바뀐 것이 있는지는 이 창의 값만 견주어 본다(엔진에 묻지 않는다).
const SAFETY_MS=30000,windowHidden=()=>typeof document!=='undefined'&&document.visibilityState==='hidden';
const changedHere=()=>{
 for(const k of Object.keys(localStorage))if(allowed(k)&&localStorage.getItem(k)!==baseline[k])return true;
 for(const k of Object.keys(baseline))if(allowed(k)&&localStorage.getItem(k)===null)return true;
 return false;
};
// 송출 한 창 9 고치기 1(판정 R25): 이 화면이 쓴 봤음 표시는 창이 가려져 있어도 다음 확인(2초 안)에 올린다 — 송출을 바로 꺼도 다음 먼치킨 창이 또 띄우는 일이 줄게.
//  마지막 방송 시각(jun.lastLiveAt)은 방송 중 몇 초마다 바뀌어 예전처럼 창이 보일 때만.
const seenWaiting=()=>{
 for(const k of new Set([...Object.keys(localStorage),...Object.keys(settledSeen)]))if(seenKey(k)&&k!=='jun.lastLiveAt'&&seenHere(k))return true;
 return false;
};
let lastSync=Date.now();
const syncNow=()=>{lastSync=Date.now();refresh();};
syncNow();
setInterval(()=>{if(pending)return;if(seenWaiting()){syncNow();return;}if(windowHidden())return;if(changedHere()||Date.now()-lastSync>=SAFETY_MS)syncNow();},2000);
window.addEventListener('focus',()=>{if(!windowHidden()&&Date.now()-lastSync>=2000)syncNow();});
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(!windowHidden()&&Date.now()-lastSync>=2000)syncNow();});
