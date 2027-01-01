// 예약 알림 저장(2026-12-12 대격변 묶음 3 — 기획서 "'10분 뒤 퀴즈 시작', '30분 뒤 신청곡 마감' 같은 알림을 DJ 화면에만 띄워요").
// 채팅으로는 보내지 않는다. 이 PC 에만(localStorage) — 먼치킨 본 창(remind-ui.js)이 울리고, 미니 바(mini.js)는 울린 알림을 보여 준다(같은 주소라 저장소가 같다).
// 남은 시간은 늘 "마감 시각(at) − 지금"으로 센다 — 창을 내리거나 쉬는 동안 화면 시계가 멈춰도 알림 시각은 그대로다.
//  jun-reminders        [{id, text, at, made}]   기다리는 알림(마감 시각 at · 만든 시각 made)
//  jun-reminders-fired  [{id, text, at, firedAt}] 울렸는데 DJ 가 아직 [확인]을 안 누른 알림(미니 바·다시 연 창이 보여 준다 · 30분 지나면 저절로 지움)
// 이 파일은 문서 없이 돈다(노드 시험에서 바로 부른다).

export const REMIND_KEY='jun-reminders',FIRED_KEY='jun-reminders-fired';
export const REMIND_MAX=20,REMIND_TEXT_MAX=60,REMIND_MIN_MAX=24*60,FIRED_KEEP_MS=30*60000;
// 빠른 시간 단추(분) · 글 예시
export const QUICK_MINUTES=Object.freeze([5,10,30]);
export const REMIND_EXAMPLES=Object.freeze(['퀴즈 시작','신청곡 마감','룰렛 시간','물 마시기']);

const cleanText=v=>String(v??'').normalize('NFC').replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,REMIND_TEXT_MAX);
const fin=v=>Number.isFinite(v)&&v>0?v:0;
const cleanOne=r=>{if(!r||typeof r!=='object')return null;const text=cleanText(r.text),at=fin(Number(r.at));if(!at||typeof r.id!=='string'||!/^[a-z0-9]{4,24}$/.test(r.id))return null;return{id:r.id,text:text||'알림',at,made:fin(Number(r.made))||at,...(fin(Number(r.firedAt))?{firedAt:Number(r.firedAt)}:{})};};
function readList(storage,key){try{const v=JSON.parse(storage?.getItem(key)||'[]');return Array.isArray(v)?v.map(cleanOne).filter(Boolean):[];}catch{return[];}}
function writeList(storage,key,list){try{storage?.setItem(key,JSON.stringify(list));}catch{}return list;}
export const readReminders=storage=>readList(storage,REMIND_KEY).sort((a,b)=>a.at-b.at);
export const readFired=(storage,now=Date.now())=>readList(storage,FIRED_KEY).filter(r=>now-(r.firedAt||r.at)<FIRED_KEEP_MS).sort((a,b)=>b.firedAt-a.firedAt);
const newId=()=>(Date.now().toString(36)+Math.random().toString(36).slice(2,8)).slice(0,20);
// 알림 하나 더하기 → 새 알림(틀리면 Error — 화면이 그 글을 알린다)
export function addReminder(storage,{text,minutes},now=Date.now()){
 const m=Math.round(Number(minutes));
 if(!Number.isFinite(m)||m<1||m>REMIND_MIN_MAX)throw Error(`1분에서 ${REMIND_MIN_MAX/60}시간 사이로 적어 주세요.`);
 const list=readReminders(storage);
 if(list.length>=REMIND_MAX)throw Error(`알림은 ${REMIND_MAX}개까지 둘 수 있어요. 지난 알림을 지워 주세요.`);
 const r={id:newId(),text:cleanText(text)||'알림',at:now+m*60000,made:now};
 writeList(storage,REMIND_KEY,[...list,r].sort((a,b)=>a.at-b.at));return r;
}
export function removeReminder(storage,id){const list=readReminders(storage),next=list.filter(r=>r.id!==id);writeList(storage,REMIND_KEY,next);return next.length!==list.length;}
// 시간이 된 알림을 기다리는 줄에서 울린 줄로 옮긴다 → 이번에 울린 알림들
export function takeDue(storage,now=Date.now()){
 const list=readReminders(storage),due=list.filter(r=>r.at<=now);if(!due.length)return[];
 writeList(storage,REMIND_KEY,list.filter(r=>r.at>now));
 const fired=due.map(r=>({...r,firedAt:now}));
 writeList(storage,FIRED_KEY,[...fired,...readFired(storage,now).filter(f=>!due.some(d=>d.id===f.id))].slice(0,REMIND_MAX));
 return fired;
}
// 울린 알림 [확인] → 지움
export function ackFired(storage,id,now=Date.now()){const list=readFired(storage,now),next=id?list.filter(r=>r.id!==id):[];writeList(storage,FIRED_KEY,next);return next;}
// 다음에 울릴 때까지(ms) · 없으면 null
export function nextDueIn(storage,now=Date.now()){const r=readReminders(storage)[0];return r?Math.max(0,r.at-now):null;}
// 남은 시간 글: "9분 12초" · "1시간 5분" · "곧"
export function leftText(ms){
 const s=Math.max(0,Math.ceil(Number(ms)/1000));if(s<=0)return'곧';
 const h=Math.floor(s/3600),m=Math.floor(s%3600/60),sec=s%60;
 if(h)return `${h}시간${m?` ${m}분`:''}`;
 return m?`${m}분${sec?` ${sec}초`:''}`:`${sec}초`;
}
// 마감 시각 글: "오후 9:30"
export function clockText(at){const d=new Date(at);if(!Number.isFinite(d.getTime()))return'';const h=d.getHours(),m=String(d.getMinutes()).padStart(2,'0');return `${h<12?'오전':'오후'} ${h%12||12}:${m}`;}
