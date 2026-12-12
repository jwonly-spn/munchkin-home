// 원버튼 루틴(2026-12-12 대격변 묶음 3 — 기획서 "오프닝을 누르면 … 인사 채팅("!룰렛, !신청곡 쓰세요" 안내), 신청곡 열기가 차례로 돼요. 클로징은 신청곡 마감, 끝 인사, 오늘 카드 순서예요").
// 바로 버튼 판(quick-deck.js) 맨 위 [오프닝]·[클로징] · 단축키 bot.opening·bot.closing(처음 키 없음 — 지도 규칙 4).
// 단계는 DJ 가 켜고 끈다(이 PC 화면 설정 'jun-routine' — 백업·이사에 같이 들어감). 인사 글은 DJ 가 적는 글(청취자 정보 없음).
// 하는 일은 모두 봇이 원래 하는 길만: 신청곡 열기·마감 = POST /api/bot/f/songs/open {open} (신청곡 화면·송출 봇 칸과 같은 길) ·
//  인사 = POST /api/open-chat/send {text}(봇 이름으로 채팅 — 오른쪽 채팅 칸과 같은 길, 200자) · 오늘 카드 = 방송 요약 리포트 화면 열기.
// 송출 일(송출 시작·배경 바꾸기)은 봇이 송출에 시킬 길이 없어 넣지 않았다(송출 시작은 DJ 가 송출 창에서 — 실수로 방송이 켜지지 않게).
// 청취자가 치는 !명령을 대신 치지 않는다(인사 글에 "!룰렛" 을 안내로 적을 뿐 — 봇이 보낸 채팅은 명령으로 읽지 않는다).

export const ROUTINE_KEY='jun-routine';
export const CHAT_MAX=200;
// 받침에 따라 을/를(묶음 3 화면 검토 — 괄호로 둘 다 적던 것)
export const objJosa=w=>{const c=String(w||'').charCodeAt(String(w||'').length-1)-0xac00;return c>=0&&c<11172&&c%28?'을':'를';};
export const routineDoneText=name=>`${name}${objJosa(name)} 마쳤어요.`;
export const ROUTINE_TEXT=Object.freeze({opening:'오프닝',closing:'클로징',running:'진행 중',done:'끝났어요',failed:'못 했어요',skipped:'건너뜀',waiting:'기다림'});
// 단계 정의 [열쇠, 이름, 처음 켜짐, 글 칸?]
export const ROUTINE_STEPS=Object.freeze({
 opening:Object.freeze([
  Object.freeze({id:'songsOpen',label:'신청곡 열기',on:true}),
  Object.freeze({id:'greet',label:'인사 채팅',on:true,text:true}),
 ]),
 closing:Object.freeze([
  Object.freeze({id:'songsClose',label:'신청곡 마감',on:true}),
  Object.freeze({id:'bye',label:'끝 인사 채팅',on:true,text:true}),
  Object.freeze({id:'report',label:'오늘 카드(방송 요약) 열기',on:true}),
 ]),
});
// 처음 글(DJ 가 바꾼다). 글 맨 앞이 !가 아니게 — 명령어처럼 보이지 않게.
export const ROUTINE_DEFAULT_TEXT=Object.freeze({
 greet:'어서 오세요! 오늘도 함께해 주셔서 고마워요. 룰렛은 !룰렛, 노래 신청은 !신청곡 으로 해 주세요.',
 bye:'오늘도 와 주셔서 고마워요. 다음 방송에서 또 만나요!',
});

const clip=(v,max)=>[...String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim()].slice(0,max).join('');
// 저장된 것 → 늘 같은 모양 {opening:{songsOpen:{on},greet:{on,text}}, closing:{…}}
export function cleanRoutine(raw){
 const src=raw&&typeof raw==='object'?raw:{},out={};
 for(const [kind,steps] of Object.entries(ROUTINE_STEPS)){
  const k=src[kind]&&typeof src[kind]==='object'?src[kind]:{};out[kind]={};
  for(const s of steps){
   const v=k[s.id]&&typeof k[s.id]==='object'?k[s.id]:{};
   out[kind][s.id]={on:typeof v.on==='boolean'?v.on:s.on,...(s.text?{text:clip(typeof v.text==='string'?v.text:ROUTINE_DEFAULT_TEXT[s.id],CHAT_MAX)||ROUTINE_DEFAULT_TEXT[s.id]}:{})};
  }
 }
 return out;
}
export function readRoutine(){try{return cleanRoutine(JSON.parse(globalThis.localStorage?.getItem(ROUTINE_KEY)||'{}'));}catch{return cleanRoutine({});}}
export function saveRoutine(r){const c=cleanRoutine(r);try{globalThis.localStorage?.setItem(ROUTINE_KEY,JSON.stringify({v:1,...c}));}catch{}return c;}
// 이번에 할 단계 [{id,label,text?}] (꺼 둔 단계는 뺀다)
export function plan(kind,routine=readRoutine()){
 return(ROUTINE_STEPS[kind]||[]).filter(s=>routine[kind]?.[s.id]?.on!==false).map(s=>({id:s.id,label:s.label,...(s.text?{text:routine[kind][s.id].text}:{})}));
}

// 단계 하나 하기. io = {api(route,body), send(text), navigate(page)} → 끝난 글(못 하면 throw)
export async function runStep(step,io){
 if(step.id==='songsOpen'||step.id==='songsClose'){const open=step.id==='songsOpen';const r=await io.api('f/songs/open',{open});return String(r?.message||'')||(open?'신청곡을 받아요.':'신청곡을 마감했어요.');}
 if(step.id==='greet'||step.id==='bye'){const t=clip(step.text,CHAT_MAX);if(!t)throw Error('보낼 글이 비어 있어요.');await io.send(t);return '봇 이름으로 보냈어요.';}
 if(step.id==='report'){await io.navigate('report');return '방송 요약 리포트를 열었어요.';}
 throw Error('모르는 단계예요.');
}

// 하는 중인 루틴(한 번에 하나) — 화면(바로 버튼 판)이 onRoutine 으로 진행을 그린다
let current=null;
const watchers=new Set();
export const onRoutine=fn=>{watchers.add(fn);try{fn(current);}catch{}return()=>watchers.delete(fn);};
const tell=()=>{for(const fn of[...watchers]){try{fn(current);}catch{}}};
export const routineNow=()=>current;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
// 루틴 돌리기 → {kind, steps:[{id,label,state:'done'|'failed'|'skipped', note}]}. 이미 돌고 있으면 null.
//  한 단계가 못 해도 다음 단계로 간다(인사가 못 나가도 신청곡은 열리게) — 끝에 못 한 것을 모아 알린다.
export async function runRoutine(kind,{api,send,navigate,toast=()=>{},gapMs=400}={}){
 if(current||!ROUTINE_STEPS[kind])return null;
 const steps=plan(kind).map(s=>({...s,state:'waiting',note:''}));
 const name=ROUTINE_TEXT[kind];
 if(!steps.length){toast(`${name}에 켜 둔 단계가 없어요. 바로 버튼 판 › 단추 고르기에서 켜 주세요.`);return{kind,steps};}
 current={kind,steps,at:Date.now()};tell();
 try{
  for(let i=0;i<steps.length;i++){
   const s=steps[i];s.state='running';tell();
   try{s.note=await runStep(s,{api,send,navigate});s.state='done';}
   catch(e){s.state='failed';s.note=String(e?.message||'하지 못했어요.').slice(0,120);}
   tell();
   if(i<steps.length-1)await pause(gapMs);
  }
 }finally{
  const bad=steps.filter(s=>s.state==='failed');
  toast(bad.length?`${name}: ${bad.map(s=>`${s.label} — ${s.note}`).join(' · ')}`:routineDoneText(name));
  current={...current,end:Date.now()};tell();
  const done=current;setTimeout(()=>{if(current===done){current=null;tell();}},6000);
 }
 return{kind,steps};
}
// 봇 이름으로 채팅 한 줄(오른쪽 채팅 칸과 같은 길)
export async function sendBotChat(text){
 let r,data;
 try{r=await fetch('/api/open-chat/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})});}catch{throw Error('먼치킨이 잠깐 응답하지 않아요.');}
 try{data=await r.json();}catch{data={};}
 if(!r.ok)throw Error(typeof data?.error==='string'&&data.error?data.error:'채팅을 보내지 못했어요. 방송 중인지 확인해 주세요.');
 return data;
}
