// 송출 창 왼쪽 아래 "봇" 칸과 맨 위 "봇" 알림 띠(2026-10-10 사용자 승인 "한 창으로": 송출을 함께 쓰는 DJ 가 봇 창을 오가지 않고 방송하게).
// 예전 "방송 이벤트" 칸 자리. 탭 셋:
//  · 진행: 지금 하는 것(하트 게이지 막대·팀대항전 점수·경매 지금 값·사탕 바구니)과 끝내기(두 번), 미니게임 단추(studio-games.js — 한 번 누르면 시작, 2026-10-09 사용자),
//          "바로 시작"(두 번 눌러 시작 — 봇 상황판과 같다): 하트 게이지(저장된 목표) · 팀대항전(저장된 팀 수) · 경매(물건·시작가·분 칸) ·
//          트릭 오어 트릿 지금(DJ 키우기를 켰을 때만)
//  · 신청곡: 지금 곡과 기다리는 곡(곡 이름·신청한 사람 닉네임), 큰 "다음 곡 ▶", 신청 마감·열기, 맨 앞 곡 빼기(두 번)
//  · 알림: 놓친 질문(답함·지우기) · 메뉴판 신청(처리) · 상점 구매 확인 수(봇 창에서) · 감사 전 후원(감사함). 방금 들어온 사람은 넣지 않는다(사용자 결정).
// 엔진 길: GET·POST /api/bot/studio/panel(송출 프로그램은 송출 엔진이 로컬 연결로 먼치킨에 넘긴다 — link.mjs BOT_API_ROUTES), 알림 띠는 /api/bot/studio/bot-alert.
// 받은 이름·글은 화면에만 그리고 저장하지 않는다(localStorage 에도 쓰지 않는다). 송출의 청취자 정보(웹 채팅·청취자 카드)와 짝짓지 않는다.
// 화면이 보일 때만 묻는다: 무언가 진행 중이거나 신청곡·알림 탭을 보는 중이면 2초, 아니면 5초. 칸을 닫아 두면 알림 띠만 5초마다.
// 2026-10-11 다듬기:
//  · 창이 작업 표시줄로 내려가 있으면 묻지 않는다(본체가 알려 준 windowHidden — 본 창은 visibilityState 가 늘 visible). 예전 먼치킨이면 1분마다.
//  · 누르는 일마다 요청 번호(rid)를 붙인다. 답이 늦으면(먼치킨이 처리하고 있어요) 같은 단추를 다시 눌러도 같은 번호를 보내 두 번 하지 않는다.
//  · 묻기가 실패하면(백업 중·답이 늦음) "켜 주세요"로 바꾸지 않고 지금 화면을 두고 그 까닭을 한 줄로.
//  · 진행 중 줄·알림 목록은 제자리에서 고친다(2초마다 단추를 새로 만들어 누름이 사라지던 것). 늦게 온 답이 새 답을 덮지 않게 차례 번호.
//  · 알림 띠의 닫기는 그 종류(key)를 30분 동안 숨긴다(메모리에만).
// 맨 위에서는 아무것도 실행하지 않는다(시험에서 그냥 불러올 수 있게).
import {showToast,tellBotOffline,BOT_OFFLINE_TEXT} from './studio-program.js';
// "꼭 매니저로" 큰 창(2026-11-15 사용자 "볼 수밖에 없게"): PC 방송 중에는 먼치킨 창이 내려가 있을 수 있어 송출 창에도 띄운다(방송 중 매니저 아님 — key 'join').
//  매니저 알림('join'·'manager')은 띠의 닫기로 30분 숨기지도 않는다.
import {createPopGate,showManagerPop} from './manager-pop.js';
export const MANAGER_ALERT_KEYS=Object.freeze(['join','manager']);

// 2026-10-25 방송판(사용자 "송출 프로그램에서도 봇의 모든 기능이 원클릭으로"): 봇 상황판과 같은 기능 칸·장면 + 빠른 단추 F1~F8.
//  예전 먼치킨(방송판 칸을 모르는 판)이면 이 탭을 숨기고 진행 탭으로.
// 2026-11-17 UI 검토 S8: 진행 중인 것(하트 게이지 등)이 나오기 전에 탭·빠른 단추·장면 고르기가 먼저 나와 노트북에서 세 번 내려야 했다
//  → 처음 탭은 "진행", 방송판의 빠른 단추·장면 고르기는 아래 접는 칸으로, 진행·신청곡 탭에 같은 단추가 있는 기능 칸 단추는 그 탭으로 가는 단추 하나로(DUP_ACTS).
export const PANEL_TABS=Object.freeze([['run','진행'],['board','방송판'],['songs','신청곡'],['notice','알림']]);
// 방송판 기능 칸 단추 가운데 진행·신청곡 탭에도 같은 일(같은 기능 길)을 하는 단추가 있는 것 → 칸에서는 빼고 "진행 탭에서"·"신청곡 탭에서" 단추 하나로.
//  (games 는 진행 탭에 미니게임 단추가 있을 때만 — studio-games.js) 이 밖의 단추(경매 취소·사탕·젤리 대결·OX·럭키 드로우·뽑기판 등)는 방송판에만 있어 그대로 둔다.
export const DUP_ACTS=Object.freeze({gauge:Object.freeze(['start','cancel']),teams:Object.freeze(['start','end']),auction:Object.freeze(['end']),kiugi:Object.freeze(['trick']),songs:Object.freeze(['next','open']),games:Object.freeze(['chosung','updown','hint','skip','stop'])});
export const DUP_TAB=Object.freeze({songs:['songs','신청곡 탭에서']});
// 칸 단추 목록에서 다른 탭과 겹치는 것을 뺀다 → {acts, moved:[탭 키, 단추 글]|null}
export function cardActs(key,acts,{games=true}={}){
 const list=Array.isArray(acts)?acts:[],dup=key==='games'&&!games?[]:DUP_ACTS[key]||[];
 const keep=list.filter(a=>!dup.includes(a?.id)),moved=keep.length<list.length?DUP_TAB[key]||['run','진행 탭에서']:null;
 return{acts:keep,moved};
}
export const QUICK_SLOTS=8;
// 빠른 단추 F1~F8 받는 범위(사용자 "옵션으로 선택할 수 있게"): 송출 창이 앞에 있을 때만(처음 값) · 다른 창이 앞에 있어도 · 안 씀
export const HOTKEY_MODES=Object.freeze([['focus','송출 창이 앞에 있을 때만 (추천)'],['global','다른 창이 앞에 있어도 (그동안 다른 프로그램은 F1~F8 을 못 써요)'],['off','단축키 안 씀']]);
export const OFF_NOTE='봇 프로그램(먼치킨)을 켜 주세요. 켜면 게임·신청곡·알림을 여기서 바로 진행할 수 있어요.';
export const OUTDATED_NOTE='봇 프로그램을 업데이트하면 여기서 바로 진행할 수 있어요.';
export const CHECKING_NOTE='봇 프로그램과 연결을 확인하고 있어요.';
export const TROUBLE_NOTE='봇 칸을 새로 고치지 못했어요. 잠시 뒤 다시 확인할게요.';
export const START_ASK='한 번 더 누르면 시작해요';
export const STOP_ASK='한 번 더 누르면 끝나요';
export const ARM_MS=4000;
// 같은 단추를 다시 누를 때 같은 요청 번호를 쓰는 시간(봇이 기억하는 60초와 같다) · 알림 띠 닫기를 기억하는 시간 · 예전 먼치킨에게 묻는 간격
export const RETRY_KEEP_MS=60000,ALERT_DISMISS_MS=30*60000,OUTDATED_MS=60000;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('ko-KR');
export const clock=s=>s==null||!Number.isFinite(Number(s))?'':`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
// 얼마 전인가(ms)
export function ago(ms){const s=Math.max(0,Math.floor(Number(ms||0)/1000));if(s<10)return '방금';if(s<60)return `${s}초 전`;const m=Math.floor(s/60);if(m<60)return `${m}분 전`;return `${Math.floor(m/60)}시간 전`;}

// GET /api/bot/studio/panel 의 답 → 화면이 쓰는 모양. state: linked(이어짐) · off(먼치킨이 꺼짐) · old·mismatch(연결 안 됨) · outdated(이 칸을 모르는 예전 먼치킨) · checking.
// 통합판(같은 엔진)의 답에는 linked 칸이 없다.
export function panelView(raw){
 const r=raw&&typeof raw==='object'?raw:{},linked=r.linked!==false&&r.available===true;
 const state=r.outdated===true?'outdated':linked?'linked':['old','mismatch','checking'].includes(r.peerState)?r.peerState:'off';
 const list=v=>Array.isArray(v)?v:[],obj=v=>v&&typeof v==='object'?v:null,n=obj(r.notices)||{};
 const note=state==='off'?OFF_NOTE:state==='outdated'?String(r.notice||'').trim()||OUTDATED_NOTE:state==='checking'?CHECKING_NOTE:['old','mismatch'].includes(state)?String(r.notice||'').trim()||OFF_NOTE:
  r.records===false?String(r.reason||'').trim():'';
 return{state,note,records:r.records!==false,running:r.running===true,ready:state==='linked'&&r.ready===true,reason:String(r.reason||''),at:Number(r.at)||0,games:r.games??null,
  gauge:obj(r.gauge),teams:obj(r.teams),auction:obj(r.auction),shop:obj(r.shop),kiugi:obj(r.kiugi),songs:obj(r.songs),
  notices:{questions:list(n.questions),questionCount:Number(n.questionCount)||0,menu:list(n.menu),menuCount:Number(n.menuCount)||0,review:Number(n.review)||0,thanks:list(n.thanks),thanksWaiting:Number(n.thanksWaiting)||0},
  counts:{songs:Number(r.counts?.songs)||0,notices:Number(r.counts?.notices)||0},alert:obj(r.alert),board:boardOf(r.board)};
}
// 방송판(봇이 만든 기능 칸·장면·빠른 단추) → 화면이 쓰는 모양. 예전 먼치킨은 board 가 없다(null).
function boardOf(b){
 if(!b||typeof b!=='object'||!b.cards||typeof b.cards!=='object'||Array.isArray(b.cards))return null;
 const list=v=>Array.isArray(v)?v:[];
 return{cards:b.cards,scenes:list(b.scenes).filter(s=>s&&typeof s.id==='string').map(s=>({id:s.id,name:String(s.name||''),cards:list(s.cards).filter(c=>Array.isArray(c)&&typeof c[0]==='string')})),
  scene:String(b.scene||''),follow:b.follow!==false,quick:list(b.quick).slice(0,QUICK_SLOTS).map(q=>Array.isArray(q)&&typeof q[0]==='string'&&typeof q[1]==='string'?q:null),
  hotkeys:['focus','global','off'].includes(b.hotkeys)?b.hotkeys:'focus',quickActions:list(b.quickActions).filter(a=>a&&typeof a.key==='string'&&typeof a.act==='string'&&typeof a.label==='string')};
}
// 송출 봇 칸이 보여 줄 장면의 기능 칸 → {name, list:[{key,size,card}], fallback}
//  소리 칸('sound' — 바로 버튼 '소리 정지'용, 2026-12-12)은 송출 창에 [TTS·효과음 정지] 단추가 따로 있어 칸으로는 보이지 않는다.
//  장면에 기능 칸이 하나도 없으면(예: '기본' 장면 — 상황판 칸만 있다) 켜 둔 기능을 모두 보인다(fallback).
export function sceneCards(v){
 const b=v?.board;if(!b)return{name:'',list:[],fallback:false};
 const sc=b.scenes.find(s=>s.id===b.scene)||b.scenes[0],have=(sc?.cards||[]).filter(([k])=>b.cards[k]);
 if(have.length)return{name:sc.name,list:have.map(([key,size])=>({key,size:['s','m','l'].includes(size)?size:'m',card:b.cards[key]})),fallback:false};
 return{name:sc?.name||'',list:Object.entries(b.cards).filter(([k,c])=>c&&c.state!=='off'&&k!=='sound').map(([key,card])=>({key,size:'m',card})),fallback:true};
}
// 빠른 단추 8칸 → [{n, key, act, label, enabled}](비어 있는 칸은 key null). enabled = 그 단추가 지금 칸에 있다(없으면 봇이 거절한다)
// 시즌 1 의 사탕·젤리 대결은 이미 골라 둔 칸에만 남긴다(quick-deck.js 와 같음)
export const quickChoices=(list,sel='')=>list.filter(a=>a.key+':'+a.act!=='kiugi:bet'||sel==='kiugi:bet');
export function quickRows(v){
 const b=v?.board;if(!b)return[];
 const name=(k,a)=>b.quickActions.find(x=>x.key===k&&x.act===a)?.label||'';
 return Array.from({length:QUICK_SLOTS},(_,i)=>{
  const q=b.quick[i];if(!q)return{n:i+1,key:null,act:null,label:'',enabled:false};
  const [key,act]=q,card=b.cards[key];
  return{n:i+1,key,act,label:name(key,act)||`${card?.title||key} · ${act}`,enabled:v.state==='linked'&&Boolean(card?.acts?.some(a=>a.id===act))};
 });
}
// 오른쪽 열 빠른 단추 띠(A5-5, 2026-11-17): 같은 8칸을 늘 보이는 4×2 띠로. 누르기·F 키·고르는 칸은 모두 봇 칸(setupBotPanel)의 것을 그대로 쓴다.
//  head: {text} — "봇 켜짐, 알림 n개"(꺼져 있거나 방송판을 모르는 예전 먼치킨이면 null) · note: 한 줄 안내 · slots: 8칸(fkey 는 단축키를 껐으면 '')
//  running = 그 단추의 기능 칸이 지금 진행 중이다(board.cards[key].state==='live')
// 한 화면 모양(setLayout('summary'))의 후원 감사 카드 글
export const THANKS_OK='확인했어요',THANKS_OK_TITLE='채팅 없이 감사함으로 표시해요(알림 탭의 [감사함]과 같은 일)',THANKS_EMPTY='아직 감사할 후원이 없어요. 후원이 오면 여기 떠요.';
export const STRIP_OFF_NOTE='먼치킨 BOT을 켜면 여기서 봇을 다룰 수 있어요';
export const STRIP_OLD_NOTE='먼치킨 BOT을 업데이트하면 여기서 봇을 다룰 수 있어요';
export function stripView(v){
 const state=v?.state,b=v?.board;
 if(state!=='linked'||!v.records)return{state,head:null,note:state==='outdated'?STRIP_OLD_NOTE:STRIP_OFF_NOTE,slots:[]};
 if(!b)return{state,head:null,note:STRIP_OLD_NOTE,slots:[]};
 const n=Number(v.counts?.notices)||0,keys=b.hotkeys!=='off';
 const slots=quickRows(v).map(r=>({n:r.n,key:r.key,act:r.act,label:r.label,enabled:r.enabled,fkey:keys?`F${r.n}`:'',running:Boolean(r.key&&b.cards[r.key]?.state==='live')}));
 return{state,head:{text:n>0?`봇 켜짐, 알림 ${n}개`:'봇 켜짐',notices:n},note:'',slots};
}
// 지금 진행 중인가(묻는 간격을 짧게)
export const busyNow=v=>Boolean(v?.gauge?.active||v?.teams?.active||v?.auction?.active||v?.kiugi?.boss||v?.games?.active||Object.values(v?.board?.cards||{}).some(c=>c?.state==='live'));
// 진행 중인 줄 → [{key, icon, title, value, sub, percent?, stop?:{action, label, ask}}]
export function runningRows(v){
 const rows=[];if(v?.state!=='linked')return rows;
 const g=v.gauge;
 if(g?.active){const done=g.status==='done';rows.push({key:'gauge',icon:'❤',title:done?'하트 게이지 달성':`하트 게이지 ${g.percent}%`,value:`${fmt(done?g.goal:g.progress)} / ${fmt(g.goal)}`,sub:g.title?`달성하면 ${g.title}`:'',percent:done?100:Math.max(0,Math.min(100,Number(g.percent)||0)),stop:done?null:{action:'gauge-stop',label:'끝내기',ask:STOP_ASK}});}
 const t=v.teams;
 if(t?.active){const open=['live','paused'].includes(t.status);rows.push({key:'teams',icon:'⚔',title:t.status==='settling'?'팀대항전 보상 주는 중':t.status==='paused'?'팀대항전 (봇이 쉬는 중)':'팀대항전',
  value:(t.teams||[]).map(x=>`${x.lead?'👑 ':''}${x.name} ${fmt(x.score)}`).join(' · '),sub:'',stop:open?{action:'teams-end',label:'끝내기',ask:'한 번 더 누르면 끝나고 보상을 줘요'}:null});}
 const a=v.auction;
 if(a?.active){const open=['open','interrupted'].includes(a.status);rows.push({key:'auction',icon:'🔨',title:`경매 · ${a.item}`,
  value:a.amount!=null?`지금 ${fmt(a.amount)}포인트 (${a.nickname}님)`:`${fmt(a.next)}포인트부터 · 아직 입찰 없음`,
  sub:a.status==='interrupted'?'봇이 쉬는 동안 멈췄어요':a.status==='settling'?'마무리하는 중':`${clock(Math.round((a.leftMs||0)/1000))} 남음 · 입찰 ${fmt(a.bidCount)}번`,
  stop:open?{action:'auction-end',label:'끝내기',ask:'한 번 더 누르면 낙찰해요'}:null});}
 const k=v.kiugi;
 if(k?.boss){const left=Math.max(0,Math.ceil(((Number(k.boss.until)||0)-(v.at||0))/1000)),join=k.boss.phase==='join';rows.push({key:'boss',icon:'👹',title:k.boss.name||'보스',value:join?`참전 ${fmt(k.boss.joined)}명`:'싸우는 중',sub:join?(left?`${left}초 남음`:'곧 시작해요'):'채팅으로 중계해요',stop:null});}
 return rows;
}
// "바로 시작" 단추(켜 둔 것 가운데 지금 하고 있지 않은 것) → [{key, label, ask, action, form?, disabled, title}]
export function startChips(v){
 if(v?.state!=='linked'||!v.records)return[];
 const ready=v.ready===true,out=[];
 const g=v.gauge;if(g?.enabled&&!g.active)out.push({key:'gauge',label:'하트 게이지',ask:`목표 ${fmt(g.goal)}개 · ${START_ASK}`,action:'gauge-start',disabled:!ready||g.owed===true,title:g.owed?'지난 하트 게이지 보상이 남아 있어요. 먼치킨의 하트 게이지 화면에서 확인해 주세요.':`저장된 목표 하트 ${fmt(g.goal)}개로 시작해요.`});
 const t=v.teams;if(t?.enabled&&!t.active)out.push({key:'teams',label:'팀대항전',ask:`${t.teamCount}팀 · ${START_ASK}`,action:'teams-start',disabled:!ready,title:`저장된 ${t.teamCount}팀${t.names?.length?`(${t.names.join('·')})`:''}으로 시작해요.`});
 const a=v.auction;if(a?.enabled&&!a.active)out.push({key:'auction',label:'경매',form:true,action:'auction-start',disabled:!ready||a.bank!==true,title:a.bank!==true?'통장이 켜져 있어야 경매를 열 수 있어요.':'물건·시작가·시간을 적고 시작해요.'});
 // (DJ 키우기 트릭 오어 트릿 단추는 2026-11-15 시즌 1 과 함께 없앴다 — 시즌 2 보스는 방송 시작 30분 뒤부터 30분마다 저절로만 나온다)
 return out;
}
// "방송이 시작되면 저절로" 하지 못한 까닭(2026-10-11 — 봇 창에만 남던 것을 송출 창에도). → 글 목록
export function autoNotes(v){
 if(v?.state!=='linked')return[];
 const g=v.gauge,out=[];
 if(g&&!g.active&&typeof g.autoError==='string'&&g.autoError.trim())out.push(`하트 게이지를 저절로 시작하지 못했어요: ${g.autoError.trim()}`);
 return out;
}
// 알림 띠: GET /api/bot/studio/bot-alert 의 alert → {key, tone, text, actions:[{fix,label}]} | null
export function alertView(raw){
 const a=raw&&typeof raw==='object'?raw:null;if(!a||typeof a.text!=='string'||!a.text.trim())return null;
 const actions=(Array.isArray(a.actions)?a.actions:[]).filter(x=>x&&['reconnect','sound','spoon','window'].includes(x.fix)&&typeof x.label==='string').slice(0,3);
 const how=Array.isArray(a.how)?a.how.filter(t=>typeof t==='string'&&t.trim()).slice(0,4):[];
 return{key:String(a.key||''),tone:a.tone==='bad'?'bad':'warn',text:a.text.trim(),actions,how,sig:`${a.key}|${a.text}`};
}

async function call(path,body){
 const r=await fetch(path,body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const d=await r.json().catch(()=>({}));
 if(!r.ok)throw Object.assign(Error(d.error||'요청이 실패했어요.'),{status:r.status,code:d.code});
 return d;
}
function node(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;}
const put=(el,html)=>{if(el._bp===html)return false;el._bp=html;el.innerHTML=html;return true;};
// 바뀐 때만 바꾼다(제자리에서 고치기)
const setText=(el,text)=>{const t=String(text??'');if(el.textContent!==t)el.textContent=t;};
const setAttr=(el,name,value)=>{if(value===null||value===undefined||value===false){if(el.getAttribute(name)!==null)el.removeAttribute(name);return;}const v=String(value);if(el.getAttribute(name)!==v)el.setAttribute(name,v);};
const setData=(el,key,value)=>{if(value===null||value===undefined){if(key in el.dataset)delete el.dataset[key];return;}const v=String(value);if(el.dataset[key]!==v)el.dataset[key]=v;};
const setHidden=(el,hidden)=>{if(el.hidden!==Boolean(hidden))el.hidden=Boolean(hidden);};
// 줄 목록을 제자리에서: key 가 같은 줄은 그대로 두고(단추도 그대로) make(item) 로 만든 줄의 set(item) 만 다시 부른다. 순서가 바뀐 줄만 옮긴다.
function syncList(box,items,make){
 const old=box._rows||new Map(),next=new Map();
 items.forEach((item,i)=>{let row=old.get(item.key);if(!row)row=make(item);row.set(item);next.set(item.key,row);const at=box.children[i];if(at!==row.el){if(at)at.before(row.el);else box.append(row.el);}});
 for(const [key,row] of old)if(!next.has(key))row.el.remove();
 box._rows=next;
}
// 요청 번호: 글자·숫자 20자 안팎(봇이 60초 기억한다 — 같은 번호면 두 번 하지 않는다)
function newRid(){
 try{const a=new Uint8Array(12);globalThis.crypto.getRandomValues(a);return Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');}
 catch{return Date.now().toString(36)+Math.random().toString(36).slice(2,12).padEnd(10,'0');}
}

// 맨 위 "봇" 알림 띠. onFix(fix) → 고치기(봇 칸이 한다), onWindow() → 봇 창 열기. 닫기는 그 종류(key)를 30분 동안 숨긴다(메모리에만).
export function setupBotAlert({onFix=async()=>{},onWindow=async()=>{},now=()=>Date.now(),dismissMs=ALERT_DISMISS_MS,pop=showManagerPop}={}){
 const el=node('aside','bot-alert');el.hidden=true;el.setAttribute('role','alert');el.setAttribute('aria-live','polite');
 // 2026-11-17 S9: "봇 알림"으로 송출 창 빨간 띠(방송 소리)와 가른다 — 11/14 DJ가 방송 소리가 끊겼을 때 봇의 "다시 연결"을 세 번 눌렀다(봇 채팅 연결이지 방송 소리가 아니다).
 const tag=node('b','bot-alert-k','봇 알림'),text=node('span','bot-alert-text'),acts=node('span','bot-alert-acts'),close=node('button','bot-alert-close','닫기');
 close.type='button';close.setAttribute('aria-label','봇 알림 닫기');el.append(tag,text,acts,close);
 let shown=null;const dismissed=new Map(),popGate=createPopGate({preOnce:false});
 const isDismissed=key=>{if(MANAGER_ALERT_KEYS.includes(key))return false;const until=dismissed.get(key);if(until===undefined)return false;if(until>now())return true;dismissed.delete(key);return false;};
 close.addEventListener('click',()=>{if(shown&&!MANAGER_ALERT_KEYS.includes(shown.key))dismissed.set(shown.key,now()+dismissMs);el.hidden=true;});
 function render(raw){
  const a=alertView(raw);
  // 방송 중 매니저 아님: 큰 창(곧바로 · 닫았는데 그대로면 10분마다 · 3번까지 — manager-pop.js)
  const mode=popGate.tick(a?.key==='join'?'join':null,now());
  if(mode&&typeof pop==='function'&&!globalThis.document?.querySelector?.('.mgp-back'))pop({mode,how:a.how,onClose:()=>popGate.closed(now())});
  if(!a){shown=null;el.hidden=true;return null;}
  if(isDismissed(a.key)){shown=a;el.hidden=true;return a;}
  el.dataset.tone=a.tone;close.hidden=MANAGER_ALERT_KEYS.includes(a.key);
  if(shown?.sig!==a.sig||acts.childElementCount!==a.actions.length||el.hidden){
   setText(text,a.text);setAttr(text,'title',a.text);
   const same=acts.childElementCount===a.actions.length&&a.actions.every((x,i)=>acts.children[i]?.dataset.fix===x.fix&&acts.children[i].textContent===x.label);
   // 단추는 모두 보통 단추(예전 첫 단추는 파란 주 단추라 빨간 방송 띠의 단추보다 눈에 띄었다)
   if(!same)acts.replaceChildren(...a.actions.map((x,i)=>{const b=node('button','secondary',x.label);b.type='button';b.dataset.fix=x.fix;
    b.addEventListener('click',async()=>{if(b.disabled)return;b.disabled=true;try{await(x.fix==='window'?onWindow():onFix(x.fix));}finally{b.disabled=false;}});return b;}));
  }
  shown=a;el.hidden=false;return a;
 }
 return{el,render,get shown(){return shown;},get dismissed(){return[...dismissed.keys()].filter(isDismissed);}};
}

// "봇" 칸. games: setupStudioGames({poll:false}) 의 묶음 · alert: setupBotAlert 의 띠(없어도 된다) · openBot(page): 봇 창 열기(송출 프로그램은 openBotFromUi, 통합판은 방송 관리 창)
// visible(): 칸이 보이는가(닫아 두었으면 알림 띠만 묻는다). hidden(): 창이 내려가 있거나 숨었는가(그동안은 아무것도 묻지 않는다).
// ownHotkeys: F1~F8 받는 범위를 본체에 알리는 칸인가(송출 창의 봇 칸). 따로 띄운 봇 창(bot-window.js)은 false — 본체 설정은 송출 창 칸이 맡고, 그 창이 앞에 있을 때 누른 키만 받는다.
// onView(view): 칸을 다시 그릴 때마다(2026-11-17 A5-3 — 송출 창 왼쪽 탭 줄 '봇'의 알림 수 배지)
export function setupBotPanel({games=null,alert=null,openBot=async()=>true,toast=showToast,visible=()=>true,ownHotkeys=true,onView=()=>{},
 hidden=()=>document.visibilityState==='hidden'||globalThis.window?.studioWindow?.windowHidden?.()===true,intervalMs=2000,idleMs=5000,outdatedMs=OUTDATED_MS,now=()=>Date.now()}={}){
 let view=panelView({peerState:'checking'}),tab='run',lastAt=-Infinity,lastAlertAt=-Infinity,loading=false,alertLoading=false,acting=false,stopped=false,auctionOpen=false,trouble='';
 // 방송판: 빠른 단추 고르는 칸이 열렸는가 · 지금 단축키 범위(본체에 알린 값) · '늘 받기' 키를 받는 끈
 let quickOpen=false,hotkeyMode=null,offHotkey=null;
 // 칸을 다시 그릴 때마다 부르는 함수들(오른쪽 열 빠른 단추 띠 — setupQuickStrip)
 const hooks=new Set();
 // 차례 번호: 늦게 온 답이 더 새 답을 덮지 않게(칸 답·누른 답은 viewSeq, 알림 띠는 alertSeq — 칸 답에도 알림이 실린다)
 let viewSeq=0,viewApplied=0,alertSeq=0,alertApplied=0;
 // 답이 늦은 일(같은 단추를 다시 누르면 같은 요청 번호): {sig, rid, at}
 let retry=null;
 const armed=new Map();
 const el=node('div','bp');el.dataset.state='checking';
 const note=node('div','bp-note');note.setAttribute('role','status');note.hidden=true;
 // 2026-11-17 S2: 송출 창의 채움(주) 단추는 "방송 시작" 하나 — 봇 프로그램 켜기는 보통 단추
 const noteText=node('span'),noteButton=node('button','secondary small','봇 프로그램 켜기');noteButton.type='button';note.append(noteText,noteButton);
 noteButton.addEventListener('click',()=>void openBot('home'));
 const tabs=node('div','bp-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','봇 칸');
 const tabButtons=new Map(PANEL_TABS.map(([key,label])=>{const b=node('button','bp-tab');b.type='button';b.dataset.bpTab=key;b.setAttribute('role','tab');b.append(node('span','',label));const badge=node('span','bp-badge');badge.hidden=true;b.append(badge);b._badge=badge;tabs.append(b);return[key,b];}));
 const pages=new Map(PANEL_TABS.map(([key])=>{const p=node('div','bp-page');p.dataset.bpPage=key;p.setAttribute('role','tabpanel');return[key,p];}));
 // 진행 탭: 진행 중인 줄 → 미니게임 → 바로 시작 → 경매 칸 → 까닭 한 줄 → 저절로 시작하지 못한 까닭 → (퀴즈·럭키박스 안내: 칸을 만든 쪽이 붙인다)
 const runs=node('div','bp-runs'),starts=node('div','bp-starts'),reason=node('p','hint bp-reason'),autoNote=node('p','hint bp-auto');starts.setAttribute('role','group');starts.setAttribute('aria-label','바로 시작');reason.hidden=true;autoNote.hidden=true;autoNote.setAttribute('role','status');
 const form=node('form','bp-auction');form.hidden=true;form.setAttribute('aria-label','경매 시작');
 form.innerHTML='<label>물건<input name="item" maxlength="40" placeholder="예: 신청곡 먼저 듣기" autocomplete="off"></label><label>시작가<input name="startPrice" type="number" min="1" step="1" inputmode="numeric"></label><label>분<input name="durationMin" type="number" min="1" max="30" step="1" inputmode="numeric"></label><span class="bp-auction-acts"><button type="submit" class="primary small">경매 시작</button><button type="button" class="secondary small" data-bp-cancel>취소</button></span>';
 const field=name=>form.querySelector(`input[name="${name}"]`);
 pages.get('run').append(runs,...(games?.el?[games.el]:[]),starts,form,reason,autoNote);
 const songsBox=node('div','bp-songs'),noticeBox=node('div','bp-notices');pages.get('songs').append(songsBox);pages.get('notice').append(noticeBox);
 // 방송판 탭: 한 줄 안내 → 기능 칸 → 접는 칸 "빠른 단추 · 장면"(빠른 단추(F1~F8) · 장면 고르기·[빠른 단추 고르기]·[칸 고르기](먼치킨의 방송 상황판) · 빠른 단추 고르는 칸)
 const quickBar=node('div','bp-quick');quickBar.setAttribute('role','group');quickBar.setAttribute('aria-label','빠른 단추');
 const sceneRow=node('div','bp-scene'),sceneLabel=node('label','bp-scene-l'),sceneSel=node('select');sceneSel.setAttribute('aria-label','송출 봇 칸 장면');sceneLabel.append(node('span','','장면'),sceneSel);
 const quickEdit=node('button','secondary small','빠른 단추 고르기');quickEdit.type='button';quickEdit.dataset.bpQuickEdit='1';quickEdit.setAttribute('aria-expanded','false');
 const editScenes=node('button','bp-link','칸 고르기');editScenes.type='button';editScenes.dataset.bpPage='board';editScenes.title='먼치킨의 방송 상황판에서 장면마다 띄울 칸을 골라요';
 sceneRow.append(sceneLabel,quickEdit,editScenes);sceneRow.hidden=true;
 const quickForm=node('div','bp-quick-form');quickForm.hidden=true;
 const boardNote=node('p','hint bp-board-note');boardNote.hidden=true;
 const cardsBox=node('div','bp-cards');
 const boardMore=node('details','bp-more'),boardMoreSum=node('summary','','빠른 단추 · 장면');boardMore.append(boardMoreSum,quickBar,sceneRow,quickForm);
 pages.get('board').append(boardNote,cardsBox,boardMore);
 el.append(note,tabs,...pages.values());
 // 한 화면 모양(2026-12-12 UIUX 고침 1 — 지원 님이 고른 시안 A · 송출 DJ 채팅 칸 [봇] 탭): setLayout('summary')
 //  후원 감사 카드(감사 전 후원 맨 앞 하나 · [확인했어요] = 알림 탭 [감사함]과 같은 일) | 바로 시작(미니게임 · 바로 시작 단추 — 같은 요소를 옮긴다) · 지금 하는 것(신청곡 대기 · 진행 중인 줄)
 //  → F키 단추(오른쪽 열 빠른 단추 띠를 칸을 만든 쪽이 fSlot 에 옮겨 넣는다) → 봇 상태 한 줄 → 접기 "방송판 · 신청곡 · 알림 자세히"(예전 탭 그대로 — 장면 고르기 · 빠른 단추 고르기 · 신청곡 마감·빼기 · 놓친 질문 · 메뉴판).
 //  모든 단추는 같은 칸(el) 안이라 누르는 길(아래 click)이 그대로다. 'tabs' 로 되돌리면 예전 자리로.
 const sum=node('div','bp-sum');sum.hidden=true;
 const thx=node('section','bp-thx'),thxK=node('span','bp-thx-k'),thxName=node('b','bp-thx-name'),thxSub=node('small','bp-thx-sub'),thxOk=node('button','primary bp-thx-ok',THANKS_OK),thxEmpty=node('p','bp-thx-empty',THANKS_EMPTY);
 thx.setAttribute('aria-label','후원 감사');thx.setAttribute('aria-live','polite');thxOk.type='button';thxOk.title=THANKS_OK_TITLE;thx.append(thxK,thxName,thxSub,thxOk,thxEmpty);
 const side=node('div','bp-sum-side'),startK=node('span','bp-sum-k','바로 시작'),startBox=node('div','bp-sum-starts'),nowK=node('span','bp-sum-k','지금 하는 것'),nowLine=node('p','bp-sum-now'),nowBox=node('div','bp-sum-runs');
 side.append(startK,startBox,nowK,nowLine,nowBox);
 const sumTop=node('div','bp-sum-top');sumTop.append(thx,side);
 const fBox=node('section','bp-sum-f'),fSlot=node('div','bp-sum-fslot');fBox.setAttribute('aria-label','F키 단추');fBox.append(node('span','bp-sum-k','F키 단추'),fSlot);
 const statusLine=node('p','bp-sum-status');statusLine.setAttribute('role','status');
 const more=node('details','bp-sum-more'),moreSum=node('summary');more.append(moreSum);
 sum.append(sumTop,fBox,statusLine,more);el.append(sum);
 let layout='tabs';
 function setLayout(mode){
  const on=mode==='summary';if((layout==='summary')===on)return;layout=on?'summary':'tabs';el.dataset.layout=layout;
  const runKids=[runs,...(games?.el?[games.el]:[]),starts,form,reason,autoNote];
  if(on){startBox.append(...(games?.el?[games.el]:[]),starts,form,reason,autoNote);nowBox.append(runs);more.append(tabs);for(const p of pages.values())more.append(p);if(tab==='run')selectTab(view.board?'board':'songs');}
  else{pages.get('run').append(...runKids);sum.before(tabs);for(const p of pages.values())sum.before(p);}
  setHidden(sum,!on);setHidden(tabButtons.get('run'),on);paint();
 }
 function paintSummary(){
  if(layout!=='summary')return;
  const linked=view.state==='linked'&&view.records;
  // 후원 감사: 감사 전 후원(새것부터) 맨 앞 하나 · 그 뒤에 기다리는 수 · 없으면 조용한 빈 칸
  const t=linked?view.notices.thanks[0]:null,wait=linked?view.notices.thanksWaiting:0;
  setHidden(thx,!linked);setData(thx,'state',t?'on':'empty');
  setText(thxK,t&&wait>1?`후원 감사 · 다음 ${fmt(wait-1)}`:'후원 감사');
  setHidden(thxName,!t);setHidden(thxSub,!t);setHidden(thxOk,!t);setHidden(thxEmpty,Boolean(t));
  if(t){setText(thxName,`${t.nickname}님 ${t.amount}`);setText(thxSub,`${ago(t.ago)} · 아직 감사 표시 전이에요`);setData(thxOk,'act','thank');setData(thxOk,'key',t.key);thxOk.disabled=acting;}
  // 지금 하는 것: 신청곡 대기 · 다음 곡(봇 답 그대로) + 진행 중인 줄(하트 게이지 · 팀대항전 · 경매 · 보스 — 끝내기 단추 그대로)
  const sg=linked?view.songs:null,parts=[];
  if(sg?.enabled){parts.push(`신청곡 대기 ${fmt(sg.waiting??sg.queue?.length??0)}곡`);const q=sg.queue?.[0];if(q)parts.push(`다음: ${q.nickname} 「${q.label}」`);}
  const busy=runningRows(view).length>0;
  setHidden(nowK,!linked);setHidden(nowLine,!linked||(!parts.length&&busy));setText(nowLine,parts.length?parts.join(' · '):'지금 진행 중인 것이 없어요');
  // 봇 상태 한 줄
  const st=view.state==='linked'?(view.ready?'방송에 들어가 있어요':'방송을 기다리고 있어요'):view.state==='off'?'꺼져 있어요':view.state==='checking'?'확인하는 중이에요':'연결이 안 돼 있어요';
  const n=view.state==='linked'?view.counts.notices:0;
  setText(statusLine,`봇 상태: ${st}${n>0?` · 알림 ${fmt(n)}개`:''}`);
  // F키 단추 칸: 봇이 이어져 있을 때만(2026-12-13 사용성 점검 66번 — 꺼져 있으면 위 안내 줄과 띠가 같은 글을 두 번 보였음. 띠는 칸 안에 그대로 있다)
  setHidden(fBox,!linked);
  setHidden(more,!linked);setText(moreSum,`방송판 · 신청곡 · 알림 자세히${n>0?` (알림 ${fmt(n)})`:''}`);
 }

 function selectTab(key){tab=key;for(const [k,b] of tabButtons){const on=k===key;b.setAttribute('aria-selected',String(on));b.classList.toggle('on',on);pages.get(k).hidden=!on;}}
 for(const [key,b] of tabButtons)b.addEventListener('click',()=>{selectTab(key);void refresh();});
 // 두 번 누르기: 처음 누르면 글이 바뀌고 4초 뒤 되돌아간다
 const isArmed=key=>now()-(armed.get(key)??-Infinity)<ARM_MS;
 const arm=key=>{armed.clear();armed.set(key,now());paint();setTimeout(()=>{if(!isArmed(key)){armed.delete(key);paint();}},ARM_MS+20);};

 // 진행 중인 줄 하나(제자리에서 고친다): 그림 · 제목·막대·값·한 줄 · 끝내기(두 번)
 function runRow(){
  const row=node('div','bp-run'),icon=node('span','bp-run-i'),m=node('div','bp-run-m'),title=node('b'),bar=node('span','bp-bar'),fill=node('span'),value=node('span','bp-run-v'),sub=node('small'),stop=node('button','secondary small');
  icon.setAttribute('aria-hidden','true');bar.setAttribute('aria-hidden','true');bar.append(fill);m.append(title,bar,value,sub);stop.type='button';row.append(icon,m,stop);
  return{el:row,set(r){
   setData(row,'key',r.key);setText(icon,r.icon);setText(title,r.title);
   setHidden(bar,r.percent===undefined);if(r.percent!==undefined)setAttr(fill,'style',`width:${r.percent}%`);
   setText(value,r.value);setHidden(sub,!r.sub);setText(sub,r.sub||'');
   setHidden(stop,!r.stop);
   if(r.stop){const key='stop:'+r.key,on=isArmed(key);setData(stop,'act',r.stop.action);setData(stop,'arm',key);setData(stop,'ask',r.stop.ask);
    setAttr(stop,'class','secondary small'+(on?' bp-armed':''));setText(stop,on?r.stop.ask:r.stop.label);stop.disabled=acting;}
   else{setData(stop,'act',null);setData(stop,'arm',null);setData(stop,'ask',null);}
  }};
 }
 function paintRuns(){
  const rows=runningRows(view);
  syncList(runs,rows,runRow);
  runs.hidden=!rows.length;
 }
 function paintStarts(){
  const chips=startChips(view);
  put(starts,chips.length?`<span class="bp-k">바로 시작</span>${chips.map(c=>{const on=isArmed('start:'+c.key)||c.form&&auctionOpen;return`<button type="button" class="secondary small${on?' bp-armed':''}" data-act="${esc(c.action)}" data-arm="start:${esc(c.key)}"${c.ask?` data-ask="${esc(c.ask)}"`:''}${c.form?' data-form="1"':''} title="${esc(c.title||'')}"${c.disabled||acting?' disabled':''}>${esc(isArmed('start:'+c.key)?c.ask:c.label)}</button>`;}).join('')}`:'');
  starts.hidden=!chips.length;
  const a=view.auction,canForm=chips.some(c=>c.form&&!c.disabled);if(!canForm)auctionOpen=false;
  if(form.hidden===auctionOpen){form.hidden=!auctionOpen;if(auctionOpen){if(!field('startPrice').value)field('startPrice').value=String(a?.startPrice||100);if(!field('durationMin').value)field('durationMin').value=String(a?.durationMin||5);field('item').focus?.();}}
  const why=view.state==='linked'&&view.records&&!view.ready?(view.reason||'먼치킨 BOT이 켜져 있고 방송 중일 때 시작할 수 있어요.'):'';reason.hidden=!why;setText(reason,why);
  const auto=autoNotes(view).join(' ');autoNote.hidden=!auto;setText(autoNote,auto);
 }
 function paintSongs(){
  const s=view.songs;
  if(view.state!=='linked'||!view.records){put(songsBox,'');return;}
  if(!s){put(songsBox,'<p class="hint">신청곡을 불러오지 못했어요.</p>');return;}
  if(!s.enabled){put(songsBox,'<p class="hint">신청곡이 꺼져 있어요. 먼치킨의 신청곡 화면에서 켜 주세요.</p>');return;}
  const p=s.playing,first=s.queue?.[0];
  put(songsBox,`<div class="bp-now"><span class="bp-k">지금 곡</span>${p?`<b>${esc(p.label)}</b><small>신청 ${esc(p.nickname)}</small>`:'<span class="hint">아직 없어요</span>'}</div>`+
   `<div class="bp-song-acts"><button type="button" class="primary bp-next" data-act="song-next"${acting||!(first||p)?' disabled':''}>다음 곡 ▶</button><button type="button" class="secondary small" data-act="songs-open" data-open="${s.open?'0':'1'}"${acting?' disabled':''}>${s.open?'신청 마감':'신청 열기'}</button><span class="bp-song-state">${s.open?'신청을 받고 있어요':'신청을 마감했어요'}</span></div>`+
   (s.queue?.length?`<ol class="bp-list">${s.queue.map((x,i)=>`<li><span class="bp-li-m"><b>${esc(x.label)}</b><small>${x.boosted?'⏫ ':''}${esc(x.nickname)}</small></span>${i===0?`<button type="button" class="secondary small${isArmed('song:'+x.id)?' bp-armed':''}" data-act="song-remove" data-id="${esc(x.id)}" data-arm="song:${esc(x.id)}" data-ask="한 번 더 누르면 지워요"${acting?' disabled':''}>${isArmed('song:'+x.id)?'한 번 더 누르면 지워요':'지우기'}</button>`:''}</li>`).join('')}</ol>${s.waiting>s.queue.length?`<p class="hint">그 밖에 ${fmt(s.waiting-s.queue.length)}곡이 더 기다려요.</p>`:''}`:'<p class="hint">기다리는 신청곡이 없어요.</p>'));
 }
 // 알림 탭(제자리에서 고친다 — "몇 초 전"이 바뀌어도 단추는 그대로): 놓친 질문 · 메뉴판 신청 · 상점 구매 확인 · 후원 감사
 const sections=(()=>{
  const sec=(title)=>{const box=node('section','bp-sec'),h=node('h3'),count=node('span','bp-count'),list=node('ul','bp-list');h.append(node('span','',title+' '),count);box.append(h,list);return{box,count,list};};
  const review=node('section','bp-sec'),rp=node('p','bp-review'),rt=node('span'),rb=node('button','secondary small','봇 창에서 확인');rb.type='button';rb.dataset.bpWindow='1';rp.append(rt,rb);review.append(rp);
  return{questions:sec('놓친 질문'),menu:sec('메뉴판 신청'),thanks:sec('후원 감사'),review:{box:review,text:rt},empty:node('p','hint','기다리는 알림이 없어요.')};
 })();
 // 알림 줄 하나: 닉네임(굵게) · 내용 · 얼마 전 · 단추들 [{label, cls, data}]
 function noticeRow(){
  const li=node('li'),m=node('span','bp-li-m'),who=node('b'),what=node('span'),when=node('small'),acts=node('span','bp-li-a');
  m.append(who,what,when);li.append(m,acts);
  return{el:li,set(r){
   setText(who,r.who);setText(what,r.what);setText(when,r.when);
   if(acts.childElementCount!==r.buttons.length)acts.replaceChildren(...r.buttons.map(()=>{const b=node('button');b.type='button';return b;}));
   r.buttons.forEach((x,i)=>{const b=acts.children[i];setAttr(b,'class',x.cls);setText(b,x.label);for(const [k,v] of Object.entries(x.data))setData(b,k,v);b.disabled=acting;});
  }};
 }
 function paintNotices(){
  if(view.state!=='linked'||!view.records){if(noticeBox.childElementCount)noticeBox.replaceChildren();return;}
  const n=view.notices,show=[];
  if(n.questions.length){setText(sections.questions.count,fmt(n.questionCount));syncList(sections.questions.list,n.questions.map(q=>({key:'q:'+q.id,who:q.nickname,what:` “${q.text}” `,when:ago(q.ago),
   buttons:[{label:'답함',cls:'secondary small',data:{act:'question',id:q.id,done:'answered'}},{label:'지우기',cls:'bp-link',data:{act:'question',id:q.id,done:'dismiss'}}]})),noticeRow);show.push(sections.questions.box);}
  if(n.menu.length){setText(sections.menu.count,fmt(n.menuCount));syncList(sections.menu.list,n.menu.map(m=>({key:'m:'+m.id,who:m.nickname,what:` ${m.item}${m.quantity>1?` ×${fmt(m.quantity)}`:''} `,when:ago(m.ago),
   buttons:[{label:'처리',cls:'secondary small',data:{act:'menu-done',id:m.id}}]})),noticeRow);show.push(sections.menu.box);}
  if(n.review){setText(sections.review.text,`상점 구매 확인 ${fmt(n.review)}건이 기다리고 있어요.`);show.push(sections.review.box);}
  if(n.thanks.length){setText(sections.thanks.count,fmt(n.thanksWaiting));syncList(sections.thanks.list,n.thanks.map(t=>({key:'t:'+t.key,who:t.nickname,what:` ${t.amount} `,when:ago(t.ago),
   buttons:[{label:'감사함',cls:'secondary small',data:{act:'thank',key:t.key}}]})),noticeRow);show.push(sections.thanks.box);}
  if(!show.length)show.push(sections.empty);
  // 보일 칸이 바뀐 때만 다시 붙인다(누르는 사이에 단추가 떨어지지 않게)
  const kids=noticeBox.children;if(kids.length!==show.length||show.some((s,i)=>kids[i]!==s))noticeBox.replaceChildren(...show);
 }
 // ── 방송판 ──
 // 기능 칸 하나(제자리에서 고친다): 이름 · 진행 중/꺼짐 · '›'(먼치킨에서 그 화면) / 상태 줄 / 막대 / 단추(되돌릴 수 없는 일은 두 번)
 function cardRow(){
  const box=node('div','bp-card'),head=node('div','bp-card-h'),title=node('b'),st=node('span','bp-card-st'),pop=node('button','bp-go bp-pop','↗'),go=node('button','bp-go','›'),lines=node('ul','bp-card-lines'),bar=node('span','bp-bar'),fill=node('span'),acts=node('div','bp-card-acts');
  const goTab=node('button','bp-link bp-go-tab');goTab.type='button';goTab.hidden=true;
  go.type='button';pop.type='button';bar.append(fill);bar.setAttribute('aria-hidden','true');head.append(title,st,pop,go);box.append(head,lines,bar,acts,goTab);
  return{el:box,set(r){
   const c=r.card||{};setData(box,'state',c.state||'off');setData(box,'size',r.size);setText(title,c.title||'');
   setHidden(st,c.state!=='live'&&c.state!=='off');setText(st,c.state==='live'?'진행 중':c.state==='off'?'꺼짐':'');
   // ↗ 칸 따로 띄우기(2026-10-25): 먼치킨이 이 칸만 있는 작은 창(늘 위)을 연다
   setData(pop,'bpPage','card:f:'+r.key);setAttr(pop,'aria-label',`${c.title||''} 칸을 작은 창으로 따로 띄우기`);setAttr(pop,'title',`${c.title||''} 칸을 작은 창으로 따로 띄우기(늘 위)`);
   setData(go,'bpPage',c.page||'board');setAttr(go,'aria-label',`먼치킨에서 ${c.title||''} 화면 열기`);setAttr(go,'title',`먼치킨에서 ${c.title||''} 화면 열기`);
   put(lines,(Array.isArray(c.lines)?c.lines:[]).map(l=>`<li>${esc(l)}</li>`).join(''));
   const p=Number(c.bar);setHidden(bar,!Number.isFinite(p));if(Number.isFinite(p))setAttr(fill,'style',`width:${Math.max(0,Math.min(100,p))}%`);
   // 진행·신청곡 탭과 겹치는 단추는 빼고 그 탭으로 가는 단추 하나(cardActs)
   const {acts:list,moved}=cardActs(r.key,c.acts,{games:Boolean(games?.el)});
   setHidden(goTab,!moved);if(moved){setData(goTab,'bpGoTab',moved[0]);setText(goTab,moved[1]);setAttr(goTab,'title',`같은 단추가 ${moved[1].replace('에서','에 있어요')}`);}
   if(acts.childElementCount!==list.length||list.some((a,i)=>acts.children[i]?.dataset.cact!==a.id))acts.replaceChildren(...list.map(()=>{const b=node('button');b.type='button';return b;}));
   list.forEach((a,i)=>{const b=acts.children[i],armKey=`card:${r.key}:${a.id}`,on=Boolean(a.confirm)&&isArmed(armKey);
    setAttr(b,'class','secondary small'+(on?' bp-armed':''));setData(b,'act','card');setData(b,'card',r.key);setData(b,'cact',a.id);setData(b,'arm',a.confirm?armKey:null);setData(b,'ask',a.confirm||null);setText(b,on?a.confirm:a.label);b.disabled=acting;});
   setHidden(acts,!list.length);
  }};
 }
 // 빠른 단추 고르는 칸(열 때 한 번 만든다 — 2초마다 다시 그리면 고르던 것이 사라진다)
 function quickFormHtml(){
  const b=view.board,rows=quickRows(view),opts=sel=>`<option value="">비워 두기</option>${quickChoices(b.quickActions,sel).map(a=>`<option value="${esc(a.key+':'+a.act)}"${sel===a.key+':'+a.act?' selected':''}>${esc(a.label)}</option>`).join('')}`;
  return `<p class="hint">자주 쓰는 일을 골라 두면 한 번 눌러 바로 해요(두 번 누르지 않아요). 키보드 F1~F8 로도 눌러요.</p><div class="bp-quick-slots">${rows.map(r=>`<label><kbd>F${r.n}</kbd><select data-bp-slot="${r.n}">${opts(r.key?r.key+':'+r.act:'')}</select></label>`).join('')}</div>`
   +`<fieldset class="bp-hotkeys"><legend>F1~F8 단축키</legend>${HOTKEY_MODES.map(([k,label])=>`<label><input type="radio" name="bp-hotkeys" value="${k}"${b.hotkeys===k?' checked':''}> ${esc(label)}</label>`).join('')}</fieldset>`
   +'<span class="bp-quick-acts"><button type="button" class="primary small" data-bp-quick-save="1">저장</button><button type="button" class="secondary small" data-bp-quick-cancel="1">닫기</button></span>';
 }
 function paintBoard(){
  const b=view.board,linked=view.state==='linked'&&view.records;
  // 예전 먼치킨: 방송판 탭을 숨긴다(진행 탭으로)
  setHidden(tabButtons.get('board'),view.state==='linked'&&!b);
  if(!linked||!b){put(quickBar,'');if(cardsBox.childElementCount){cardsBox.replaceChildren();cardsBox._rows=new Map();}setHidden(sceneRow,true);setHidden(quickForm,true);quickOpen=false;setHidden(boardNote,true);return;}
  setHidden(sceneRow,false);
  // 장면: 처음은 "봇과 같은 장면"(봇 상황판에서 고른 장면을 따라간다) · 고르는 중(펼친 상태)이면 다시 그리지 않는다
  const curName=b.scenes.find(s=>s.id===b.scene)?.name||'',sig=JSON.stringify([b.scenes.map(s=>[s.id,s.name]),b.follow,b.scene]);
  if(sceneSel._sig!==sig&&globalThis.document?.activeElement!==sceneSel){sceneSel._sig=sig;sceneSel.innerHTML=`<option value="">봇과 같은 장면${b.follow&&curName?` (${esc(curName)})`:''}</option>${b.scenes.map(s=>`<option value="${esc(s.id)}"${!b.follow&&s.id===b.scene?' selected':''}>${esc(s.name)}</option>`).join('')}`;if(b.follow)sceneSel.value='';}
  // 빠른 단추: 채운 칸만(하나도 없으면 한 줄 안내)
  const rows=quickRows(view).filter(r=>r.key),keys=b.hotkeys!=='off';
  put(quickBar,rows.length?rows.map(r=>`<button type="button" class="secondary small bp-q" data-act="card" data-card="${esc(r.key)}" data-cact="${esc(r.act)}" data-quick="${r.n}"${r.enabled&&!acting?'':' disabled'} title="${esc(r.enabled?r.label:'지금은 할 수 없어요')}">${keys?`<kbd>F${r.n}</kbd>`:''}${esc(r.label)}</button>`).join(''):'<p class="hint">자주 쓰는 단추를 골라 두면 여기서 한 번에(F1~F8 로도) 눌러요.</p>');
  setAttr(quickEdit,'aria-expanded',String(quickOpen));setHidden(quickForm,!quickOpen);if(quickOpen&&!boardMore.open)boardMore.open=true;
  if(quickOpen&&!quickForm.childElementCount)quickForm.innerHTML=quickFormHtml();
  // 기능 칸
  const sc=sceneCards(view),note=sc.fallback?(sc.list.length?`'${sc.name}' 장면에는 기능 칸이 없어 켜 둔 기능을 모두 보여요.`:'켜 둔 봇 기능이 없어요. 먼치킨에서 켜 주세요.'):'';
  setHidden(boardNote,!note);setText(boardNote,note);
  syncList(cardsBox,sc.list,cardRow);
 }
 // 빠른 단추(화면 단추·F1~F8): 지금 할 수 있을 때만 — 한 번에(두 번 누르기 없이)
 function quickPress(n){
  if(view.state!=='linked'||!view.board)return;
  const q=quickRows(view)[n-1];
  if(!q?.key){toast(`F${n} 에 넣은 단추가 없어요. 봇 칸 › 방송판 › 빠른 단추 고르기에서 정해요.`);return;}
  if(!q.enabled){toast(`${q.label}: 지금은 할 수 없어요.`);return;}
  void act({action:'card',key:q.key,act:q.act},'하지 못했어요. 다시 눌러 주세요.');
 }
 // 단축키 범위를 본체에 알린다(바뀔 때만). '늘 받기'는 본체가 키 번호를 보내 주고, 그 밖에는 이 창이 키를 직접 받는다(아래 onKey).
 // 2026-12-05 송출 한 창(설계 5.8 — 과제 7): '송출 창이 앞에 있을 때만'(focus)에도 본체가 보내는 키 번호를 받는다 — 송출 창 가운데 먼치킨 화면에 커서가 있으면
 //  키가 그 화면으로 가 이 창의 keydown 이 못 받는데, 본체가 그 화면의 F1~F8 을 이 창 키 번호로 넘긴다(munchkin-embed.cjs before-input-event).
 //  한 번 누름은 한쪽(이 창 keydown 또는 먼치킨 화면)에만 가므로 두 번 되지 않는다. '안 씀'(off)이면 받기를 끊는다.
 function syncHotkeys(){
  const mode=view.state==='linked'&&view.board?view.board.hotkeys:'off',sw=globalThis.window?.studioWindow;
  if(mode===hotkeyMode)return;hotkeyMode=mode;
  if(!ownHotkeys)return;
  try{const p=sw?.hotkeys?.(mode);if(p&&typeof p.then==='function')p.then(r=>{if(mode==='global'&&r&&r.ok===false)toast('F1~F8 가운데 다른 프로그램이 쓰는 키가 있어 그 키는 받지 못해요.');},()=>{});}catch{}
  const want=mode==='global'||mode==='focus';
  if(want&&!offHotkey&&typeof sw?.onHotkey==='function'){try{offHotkey=sw.onHotkey(n=>quickPress(n));}catch{offHotkey=null;}}
  else if(!want&&offHotkey){try{offHotkey();}catch{}offHotkey=null;}
 }
 const onKey=e=>{if(hotkeyMode!=='focus'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;const m=/^F([1-8])$/.exec(String(e.key||''));if(!m)return;e.preventDefault?.();quickPress(Number(m[1]));};
 globalThis.document?.addEventListener?.('keydown',onKey);
 function paint(){
  el.dataset.state=view.state;
  // 봇 프로그램이 꺼져 있으면(off, 2026-11-06) 빈 탭 넷(방송판·진행·신청곡·알림) 대신 진행 탭 내용만 — 켜 달라는 줄 아래에
  // "켜져 있을 때 쓸 수 있어요"와 스푼 퀴즈·럭키박스 안내가 보인다(예전에는 빈 방송판 탭이 칸을 차지했다). 켜지면 고른 탭으로 돌아온다.
  const off=view.state==='off';setHidden(tabs,off);
  for(const [k,p] of pages)setHidden(p,off?k!=='run':k!==tab);
  // 안내 줄: 연결 상태 안내가 먼저, 이어져 있는데 묻기가 실패했으면 그 까닭
  // 송출 프로그램(화이트 갤러리): 꺼져 있을 때 글은 오른쪽 빠른 단추 띠와 같은 한 줄(STRIP_OFF_NOTE)
  const wg=globalThis.document?.body?.dataset?.program==='studio';
  const text=(wg&&off?STRIP_OFF_NOTE:view.note)||(view.state==='linked'||view.state==='checking'?trouble:'');
  note.hidden=!text;setText(noteText,text);
  noteButton.hidden=Boolean(!view.note&&trouble)||!['off','old','mismatch','outdated'].includes(view.state);noteButton.textContent=view.state==='off'?'봇 프로그램 켜기':'봇 프로그램 열기';
  const badge=(key,count)=>{const b=tabButtons.get(key)._badge;b.hidden=!(count>0);setText(b,count>99?'99+':String(count));setAttr(tabButtons.get(key),'aria-label',`${PANEL_TABS.find(([k])=>k===key)[1]}${count>0?` ${count}개`:''}`);};
  badge('songs',view.state==='linked'?view.counts.songs:0);badge('notice',view.state==='linked'?view.counts.notices:0);
  paintBoard();paintRuns();paintStarts();paintSongs();paintNotices();paintSummary();
  // 한 화면 모양: 꺼져 있어도 위 탭 줄은 접기 안에 있으니 run 쪽 숨김 규칙만 다르다(진행 탭 단추는 늘 숨김 — 그 내용은 위 바로 시작 · 지금 하는 것)
  if(layout==='summary'){setHidden(tabs,false);setHidden(tabButtons.get('run'),true);for(const [k,p] of pages)setHidden(p,k==='run'||k!==tab);}
  try{onView(view);}catch{}
  for(const fn of [...hooks]){try{fn(view);}catch{}}
 }
 // raw: 칸 답 · seq: 그 답을 물을 때의 차례(늦게 온 옛 답은 버린다) · aseq: 알림 띠 차례
 function apply(raw,{seq=++viewSeq,aseq=++alertSeq}={}){
  if(seq<viewApplied)return view;viewApplied=seq;
  view=panelView(raw);lastAt=now();trouble='';
  if(games){if(view.state==='outdated')games.setPolling?.(true);else{games.setPolling?.(false);if(view.state==='linked'&&view.games)games.feed?.(view.games);else games.feed?.({available:false,linked:false,peerState:view.state==='off'?'none':view.state,notice:view.note});}}
  if(alert&&aseq>=alertApplied){alertApplied=aseq;alert.render(view.state==='linked'?view.alert:null);}
  // 예전 먼치킨(방송판 칸 없음)이면 진행 탭으로
  if(tab==='board'&&view.state==='linked'&&!view.board)selectTab(layout==='summary'?'songs':'run');
  syncHotkeys();
  paint();return view;
 }
 async function refresh(){
  if(loading||acting)return view;loading=true;
  const seq=++viewSeq,aseq=++alertSeq;
  try{apply(await call('/api/bot/studio/panel'),{seq,aseq});}
  // 묻기가 실패했다(백업 중·먼치킨이 답하지 않음 등): "켜 주세요"로 바꾸지 않고 지금 화면을 두고 까닭을 한 줄로(꺼진 것은 송출 엔진이 빈 답(200)으로 알린다)
  catch(error){if(seq>=viewApplied){trouble=error?.status?String(error.message||'').trim()||TROUBLE_NOTE:TROUBLE_NOTE;lastAt=now();paint();}}
  finally{loading=false;lastAlertAt=now();}
  return view;
 }
 async function refreshAlert(){
  if(!alert||alertLoading)return null;alertLoading=true;lastAlertAt=now();
  const aseq=++alertSeq;
  try{const r=await call('/api/bot/studio/bot-alert');if(aseq>=alertApplied){alertApplied=aseq;return alert.render(r.linked===false||r.outdated?null:r.alert);}return alert.shown;}
  catch(error){if(error?.code==='BOT_BUSY')return alert.shown;if(aseq>=alertApplied){alertApplied=aseq;return alert.render(null);}return alert.shown;}
  finally{alertLoading=false;}
 }
 async function act(body,fallback){
  if(acting)return;acting=true;armed.clear();paint();
  // 같은 일을 답이 늦은 뒤 다시 누르면 같은 요청 번호(봇이 두 번 하지 않는다)
  const sig=JSON.stringify(body),t=now(),again=retry&&retry.sig===sig&&t-retry.at<RETRY_KEEP_MS;
  const rid=again?retry.rid:newRid();if(!again)retry={sig,rid,at:t};
  const seq=++viewSeq,aseq=++alertSeq;
  try{
   const r=await call('/api/bot/studio/panel',{...body,rid});
   if(r.text)toast(r.text);acting=false;
   // 아직 하는 중이면(처리하고 있어요) 같은 단추를 다시 눌러도 같은 번호로 — 끝난 답이면 잊는다
   if(r.pending!==true&&retry?.rid===rid)retry=null;
   apply(r,{seq,aseq});if(r.pending===true)lastAt=-Infinity;
  }
  catch(error){
   acting=false;
   if(error.code!=='BOT_BUSY'&&retry?.rid===rid)retry=null;
   if(error.code==='BOT_OUTDATED'){apply({available:false,linked:true,outdated:true,notice:error.message},{seq,aseq});toast(error.message);}
   else if(error.code==='BOT_BUSY'){toast(error.message||fallback);lastAt=-Infinity;paint();}
   else{if(!tellBotOffline(error))toast(error.message||fallback);paint();void refresh();}
  }
  finally{acting=false;}
 }
 async function fix(kind){
  const aseq=++alertSeq;
  try{const r=await call('/api/bot/studio/bot-alert',{fix:kind});if(r.text)toast(r.text);if(alert&&aseq>=alertApplied){alertApplied=aseq;alert.render(r.alert);}}
  catch(error){if(!tellBotOffline(error))toast(error.message||'하지 못했어요. 다시 눌러 주세요.');if(error?.code==='FIX_GONE')void refreshAlert();}
 }
 el.addEventListener('click',e=>{
  const b=e.target?.closest?.('button');if(!b||b.closest?.('.bp')!==el||b.disabled||b.hidden)return;
  if(b.dataset.bpWindow){void openBot('home');return;}
  if(b.dataset.bpGoTab){selectTab(b.dataset.bpGoTab);void refresh();return;}
  // 방송판: '›'·[칸 고르기](먼치킨에서 그 화면) · 빠른 단추 고르기·저장·닫기 · 빠른 단추(한 번에)
  if(b.dataset.bpPage){void openBot(b.dataset.bpPage);return;}
  if(b.dataset.bpQuickEdit){quickOpen=!quickOpen;quickForm.replaceChildren();paint();return;}
  if(b.dataset.bpQuickCancel){quickOpen=false;quickForm.replaceChildren();paint();return;}
  if(b.dataset.bpQuickSave){
   const quick=[...quickForm.querySelectorAll('[data-bp-slot]')].map(s=>{const v=String(s.value||'');return v?v.split(':').slice(0,2):null;});
   const hotkeys=quickForm.querySelector('input[name="bp-hotkeys"]:checked')?.value||'focus';
   quickOpen=false;quickForm.replaceChildren();
   return act({action:'quick',quick,hotkeys},'빠른 단추를 저장하지 못했어요.');
  }
  if(b.dataset.quick){quickPress(Number(b.dataset.quick));return;}
  const action=b.dataset.act;if(!action)return;
  if(b.dataset.form){auctionOpen=!auctionOpen;paint();return;}
  if(b.dataset.ask&&!isArmed(b.dataset.arm)){arm(b.dataset.arm);return;}
  armed.delete(b.dataset.arm);
  const body={action};
  if(b.dataset.id)body.id=b.dataset.id;if(b.dataset.key)body.key=b.dataset.key;if(b.dataset.done)body.done=b.dataset.done;if(b.dataset.open)body.open=b.dataset.open==='1';
  if(b.dataset.card){body.key=b.dataset.card;body.act=b.dataset.cact;}
  return act(body,'하지 못했어요. 다시 눌러 주세요.');
 });
 form.addEventListener('click',e=>{if(e.target?.closest?.('[data-bp-cancel]')){auctionOpen=false;paint();}});
 // 방송판 장면: 송출만 따로 고르거나("" = 봇 상황판과 같은 장면) — 봇 상황판의 장면과 같은 기록에 적는다
 sceneSel.addEventListener('change',()=>{const id=sceneSel.value||null;sceneSel._sig='';sceneSel.blur?.();void act({action:'scene',id},'장면을 바꾸지 못했어요.');});
 form.addEventListener('submit',e=>{
  e.preventDefault?.();
  const item=String(field('item').value||'').trim(),startPrice=Number(field('startPrice').value),durationMin=Number(field('durationMin').value);
  if(!item){toast('경매에 올릴 물건을 적어 주세요.');return;}
  auctionOpen=false;
  // 시작하면 칸을 비우고, 못 하면(거절) 적은 그대로 다시 연다
  return act({action:'auction-start',item,startPrice,durationMin},'경매를 시작하지 못했어요.').then(()=>{if(view.auction?.active){field('item').value='';field('startPrice').value='';field('durationMin').value='';}else{auctionOpen=true;paint();}});
 });
 // 화면이 보일 때만 묻는다(1초마다 볼 때인지 확인). 칸을 닫아 두면 알림 띠만. 창이 내려가 있으면 아무것도. 예전 먼치킨이면 1분마다.
 const tick=()=>{
  if(stopped||acting)return;
  try{if(hidden())return;}catch{}
  const t=now();
  if(visible()){const gap=view.state==='outdated'?outdatedMs:busyNow(view)||tab!=='run'?intervalMs:idleMs;if(t-lastAt>=gap-50)void refresh();}
  else if(t-lastAlertAt>=idleMs-50)void refreshAlert();
 };
 const timer=setInterval(tick,1000);
 selectTab('run');paint();if(visible())void refresh();else void refreshAlert();
 // 빠른 단추 고르는 칸(방송판 탭의 '빠른 단추 고르기')을 연다 — 오른쪽 열 띠의 [단추 바꾸기]가 부른다
 function editQuick(){quickOpen=true;quickForm.replaceChildren();selectTab('board');if(layout==='summary')more.open=true;paint();void refresh();}
 function subscribe(fn){hooks.add(fn);try{fn(view);}catch{}return()=>hooks.delete(fn);}
 const api={el,tabs,pages,refresh,refreshAlert,apply,paint,fix,tick,act,selectTab,get view(){return view;},get tab(){return tab;},get trouble(){return trouble;},get retry(){return retry?{...retry}:null;},quickPress,editQuick,subscribe,setLayout,fSlot,get layout(){return layout;},
  dispose(){stopped=true;clearInterval(timer);globalThis.document?.removeEventListener?.('keydown',onKey);try{offHotkey?.();}catch{}offHotkey=null;if(hotkeyMode==='global'&&ownHotkeys){try{void globalThis.window?.studioWindow?.hotkeys?.('off');}catch{}}hotkeyMode=null;}};
 el._bpApi=api;return api;
}
// 오른쪽 열 빠른 단추 띠를 host 에 만든다. panel = setupBotPanel 의 돌려준 값(subscribe · quickPress · editQuick). onEdit = 고르는 칸을 열기 전에 봇 칸을 앞으로 보이게 하는 일(선택).
export function setupQuickStrip({panel,host,onEdit=()=>{}}){
 const el=node('section','bp-strip');el.setAttribute('aria-label','봇 빠른 단추');
 const head=node('div','bp-strip-head'),status=node('span','bp-strip-status'),edit=node('button','secondary small','단추 바꾸기');
 edit.type='button';edit.dataset.stripEdit='1';edit.setAttribute('aria-label','빠른 단추 바꾸기');
 head.append(status,edit);
 const grid=node('div','bp-strip-grid'),note=node('p','bp-strip-note');note.setAttribute('role','status');
 el.append(head,grid,note);host.append(el);
 let sig=null;
 // onEdit 이 false 를 돌려주면(봇 칸을 따로 띄움·끔 — 이 화면에서는 고르는 칸이 안 보인다) 이 화면의 고르는 칸을 열지 않는다
 edit.addEventListener('click',()=>{let go=true;try{go=onEdit()!==false;}catch{}if(go)panel.editQuick?.();});
 function paint(v){
  const s=stripView(v),next=JSON.stringify([s.head?.text||'',s.note,s.slots.map(x=>[x.fkey,x.label,x.enabled,x.running])]);
  el.dataset.state=s.state||'off';
  if(next===sig)return;sig=next;
  head.hidden=!s.head;note.hidden=!s.note;note.textContent=s.note;grid.hidden=!s.slots.length;
  status.textContent=s.head?.text||'';
  grid.replaceChildren(...s.slots.map(x=>{
   const b=node('button','secondary small bp-strip-slot'+(x.running?' is-running':'')+(x.label?'':' is-empty'));
   b.type='button';b.dataset.stripSlot=String(x.n);b.disabled=Boolean(x.label)&&!x.enabled;
   const label=x.label||'비어 있음',full=x.fkey?`${x.fkey} ${label}`:label;
   b.title=x.running?`${label}: 진행 중`:x.enabled||!x.label?full:`${label}: 지금은 할 수 없어요`;b.setAttribute('aria-label',x.running?`${full}, 진행 중`:full);
   // F 키와 이름은 한 글 덩어리(좁은 칸에서 2줄까지 — 넘치면 말줄임, 전체 이름은 title·aria-label)
   const text=node('span','bp-strip-text');if(x.fkey)text.append(node('kbd','',x.fkey));text.append(node('span','bp-strip-label',label));b.append(text);
   if(x.running){const dot=node('span','bp-strip-run');dot.setAttribute('aria-hidden','true');b.append(dot);}
   b.addEventListener('click',()=>panel.quickPress(x.n));
   return b;
  }));
 }
 const off=panel.subscribe(paint);
 return{el,paint,dispose(){try{off?.();}catch{}el.remove?.();}};
}
// 송출 창 연결 안내와 같은 글(시험이 견준다)
export const PANEL_OFFLINE_TEXT=BOT_OFFLINE_TEXT;
