// 2026-12-05 사용자 "최종적으론 송출 프로그램 하나만 켜도 다 가능하게" / 송출 한 창(설계 5.13): 먼치킨의 큰 창(업데이트 소식·서버 안내·지도 참가 안내·베타 모집·
//  시즌 포스터·엠베서더 축하·운영자 메시지 창·돌봄 창·PC 모드 안내)을 누가 띄울지. 두 곳에서 두 번 뜨지 않게 엔진이 한 곳에서 정한다(GET /api/startup-owner).
//  · studio: 송출 창 안 먼치킨 화면(?embed=1)의 화면 열쇠가 살아 있다 → 송출 안 화면이 띄운다 · 먼치킨 창은 이번 차례를 건너뛴다(본 표시를 적지 않아 다음에 다시 센다).
//  · wait: 먼치킨이 송출과 함께 켜지는 중 → 먼치킨 창은 2초마다 다시 묻다가 60초가 지나면 스스로 띄운다.
//  · bot(또는 묻지 못함): 먼치킨 창이 지금처럼 띄운다 · 송출 안 화면은 띄우지 않는다.
//  고치기 2(2026-12-06 — 조정자 판정 R29): 켤 때 창은 한 실행에 한 번. 엔진(봇 엔진 — 켜져 있는 동안 = 이번 실행)이 "켤 때 차례를 이미 돌렸음"(ran)을 가진다.
//   주인이 확인된 화면(먼치킨 창은 bot · 송출 안 화면은 studio)이 켤 때 창을 실제로 띄우면 적고(startupRun.mark), 이미 적혀 있으면 송출 안 화면은 켤 때 창을 모두 건너뛴다(startupRun.skip).
//   먼치킨 창은 지금 그대로. 나중에 오는 일(운영자 메시지 바뀜 알림·방송 끝 돌봄·첫 방송 뒤 물음)은 표시와 상관없이 주인대로.
//  봇 화면 파일이라 다른 파일을 부르지 않는다(송출 창에서도 PC 모드 안내 파일이 이 파일을 부른다). 문서 없이 돈다(시험이 가짜 시계로 부른다).
export const OWNER_WAIT_MS=60000,OWNER_POLL_MS=2000,PREFS_WAIT_MS=3000;
const OWNERS=Object.freeze(['studio','wait','bot']);

// 송출 안 먼치킨 화면인가(embed-mode.js isEmbed 와 같은 규칙 — 주소의 embed 값이 정확히 '1')
export function embedPage(search=globalThis.location?.search){
 if(typeof search!=='string')return false;
 try{return new URLSearchParams(search).get('embed')==='1';}catch{return false;}
}

// 엔진에 묻는다 → {owner:'studio'|'wait'|'bot', ran: 이번 실행에 켤 때 차례를 이미 돌렸나(없으면 false)}. 답이 없거나(송출 프로그램 엔진은 이 길이 없다 — 404) 모양이 틀리면 던진다.
export async function askStartup(fetchImpl=globalThis.fetch){
 const r=await fetchImpl('/api/startup-owner',{cache:'no-store'});
 if(!r?.ok)throw Error('startup-owner '+(r?.status??''));
 const body=await r.json(),owner=body?.owner;
 if(!OWNERS.includes(owner))throw Error('startup-owner');
 return{owner,ran:body?.ran===true};
}
// 주인만 → 'studio'|'wait'|'bot'
export async function askOwner(fetchImpl=globalThis.fetch){return(await askStartup(fetchImpl)).owner;}
// 이번 실행에 켤 때 차례를 돌렸다고 엔진에 적는다(POST /api/startup-owner {ran:true} — 되돌리는 길은 없다). 못 적으면 던진다.
export async function markStartup(fetchImpl=globalThis.fetch){
 const r=await fetchImpl('/api/startup-owner',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ran:true}),cache:'no-store'});
 if(!r?.ok)throw Error('startup-owner '+(r?.status??''));
 return true;
}
// 이 화면의 켤 때 표시(판정 R29). skip(): 송출 안 화면이 아직 스스로 적지 않았는데 엔진에 이미 적혀 있으면 true — 같은 실행의 다른 화면(먼치킨 창 · 앞서 열었던 송출 안 화면)이
//  이미 돌렸다 → 켤 때 창을 띄우지 않는다. 먼치킨 창은 늘 false(지금 그대로). 묻지 못하면 false(띄울지는 주인 확인이 정한다).
//  mark(): 이 화면이 켤 때 창을 띄웠다 → 엔진에 적는다(이 화면에서 한 번만 · 실패해도 조용히). 적은 화면은 그 뒤 skip 이 늘 false.
export function startupOnce({embed=()=>embedPage(),ask=()=>askStartup(),mark=()=>markStartup()}={}){
 let marked=false;
 return Object.freeze({
  async skip(){
   if(marked)return false;
   let inside=false;try{inside=embed()===true;}catch{}
   if(!inside)return false;
   try{return(await ask())?.ran===true;}catch{return false;}
  },
  mark(){if(marked)return;marked=true;try{void Promise.resolve(mark()).catch(()=>{});}catch{}},
  get marked(){return marked;}
 });
}
// 이 화면(먼치킨 창 또는 송출 안 화면 — 페이지마다 하나)의 켤 때 표시: manager.js 문지기·운영자 메시지 창·돌봄 창·PC 모드 안내가 같이 쓴다
export const startupRun=startupOnce();

// 이 화면이 지금 큰 창을 띄울 곳인가. api() → 'studio'|'wait'|'bot'(또는 {owner}) · embed: 송출 안 화면인가 · now·wait: 시계(시험은 가짜).
export async function bigWindowHere({api=()=>askOwner(),embed=embedPage(),now=()=>Date.now(),wait=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 const ask=async()=>{try{const v=await api();const o=typeof v==='string'?v:v?.owner;return OWNERS.includes(o)?o:null;}catch{return null;}};
 if(embed)return (await ask())==='studio';
 const start=now();
 for(;;){
  const owner=await ask();
  if(owner==='studio')return false;
  if(owner!=='wait')return true;   // bot · 묻지 못함 → 지금 그대로
  if(now()-start>=OWNER_WAIT_MS)return true;
  await wait(OWNER_POLL_MS);
 }
}

// 화면 설정 맞추기(ui-preferences.js flushPreferences — "이미 봤음" 표시가 엔진 화면 설정에 있다)를 기다린다. 3초가 넘거나 실패해도 그냥 간다.
export function prefsFirst(flush,{wait=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 if(typeof flush!=='function')return Promise.resolve();
 return Promise.race([Promise.resolve().then(flush).then(()=>{},()=>{}),Promise.resolve(wait(PREFS_WAIT_MS)).then(()=>{},()=>{})]);
}

// 켤 때 문지기(startup-gate.js)를 감싼다: 차례 전에 화면 설정 맞추기(최대 3초 — 겹쳐 부르면 하나를 함께 기다린다) → 문지기 차례 → 이 화면이 띄울 곳인가.
//  아니면 잡은 차례를 돌려놓고 false(본 표시를 적지 않는다 — 다음에 켤 때 다시 센다). 문지기의 다른 일(take·hold·release·settled)은 그대로.
//  고치기 2(판정 R29): startup(이 화면의 켤 때 표시 — startupOnce) — 같은 실행에 다른 화면이 이미 돌렸으면(송출 안 화면만) 띄울 곳이 아니다 · 띄우게 되면 돌렸다고 적는다.
//  고치기 2(판정 R30): claim(kind) — 바로 잡는 창("꼭 매니저로" 큰 창 — bot-shell.js): 문지기 take 로 바로 잡은 뒤(가장 중요 — 묻는 동안 다른 창이 앞지르지 않게) 같은 물음.
//   아니면 돌려놓는다(숨은 채 차례를 쥐지 않는다).
//  pass(kind) → true 면 주인을 묻지 않고 이 화면이 띄운다(먼치킨 모바일의 고르기·서버 안내 창 — 12/12 합친 판 확인 · 없으면 늘 묻는다).
export function ownedGate(gate,{here=()=>bigWindowHere(),flush=null,startup=null,pass=()=>false,wait=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 let flushing=null;
 const prefs=()=>flushing||(flushing=prefsFirst(flush,{wait}).finally(()=>{flushing=null;}));
 const keep=async kind=>{
  let mine=false;
  try{if(pass(kind)===true)return true;}catch{}
  try{mine=(await startup?.skip?.())!==true&&(await here())===true;}catch{mine=false;}
  if(mine){try{startup?.mark?.();}catch{}return true;}
  gate.release(kind);
  return false;
 };
 return Object.assign(Object.create(gate),{
  async turn(kind){
   await prefs();
   if(!(await gate.turn(kind)))return false;
   return keep(kind);
  },
  async claim(kind){
   if(!gate.take(kind))return false;
   return keep(kind);
  }
 });
}
