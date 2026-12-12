// 먼치킨 이용권 화면(2026-11-07 사용자 "2027년 1월 1일부터 이용권을 사지 않은 DJ 의 먼치킨은 바로 막기") — 배포용 봇 프로그램 · 2026-11-23 부터 송출도
//  (본체 desktop/munchkin-pass.cjs 가 막을지 정하고 view.applies 로 알린다. 개인용·심사용·운영자 PC 의 송출은 applies:false — 이 화면이 아무것도 그리지 않는다).
//  · 1월 1일 전(2026-11-23 부터 — 사용자 "결제창 … 상단에 유료화는 1월 1일 부터 이며 이전에 결제한 내역은 자동으로 1월 1일 부터 사용됩니다 로 표시 · 모든 사람들이 볼 수 있게"):
//    1월 1일을 덮는 이용권이 없으면 작은 띠 한 줄 "유료화는 1월 1일부터이며, … 사용됩니다. · [이용권 신청]"(passNotice · passNoticeBand — 하루에 한 번 닫기).
//    띠 한 줄 자리(#bot-notices — bot-shell.js)는 다른 안내 띠(로그인 안내 등)와 같이 쓴다: 띠마다 "설명 고르기 + 그리기" 함수 하나씩.
//    이용권 화면(⋯ 메뉴 › 내 계정 — album-ui.js)에는 같은 글 + [이용권 신청]을 맨 위에 늘(passTopNotice — 이용권이 있어도, 닫기 없음).
//  · 1월 1일부터 이용권이 없으면: 머리 아래 빨간 띠(passAlert — bot-shell alertFor 가 부른다) · 머리줄 "이용권 필요"(passPill) ·
//    "이용권이 필요해요" 창(openPassDialog — 이번에 켠 동안 처음 한 번 저절로, 띠의 [자세히]·머리줄을 누르면 다시).
//  신청은 브라우저의 먼치킨.com/album(account('web',{go:'apply',plan:'munchkin'}) — 먼치킨 계정으로 로그인된 채 · 2026-11-23 부터 "먼치킨" 이용권이 골라진 채로 열린다).
//  이 화면은 안내와 지금 상태만.
//  송출(2026-11-23 사용자 "1월 1일 부터는 당연히 송출도 먼치킨 봇을 결제 한 사람만 쓸 수 있다"): 같은 띠·창을 송출 창에도(mountStudioPass — 송출 창 맨 위 띠 ·
//   방송 시작 전에 막혔으면 "이용권이 필요해요" 창). 글은 STUDIO_PASS_TEXT(봇 글의 주어만 송출로), 모양은 송출 화이트 갤러리 띠(.update-banner)·묻는 창.
//  입금 확인 전 먼저 쓰기(2026-12-06 사용자 결정 — 본체 view.temp·tempUntil): 계좌이체 "입금했어요"를 누른 분은 운영자 확인 전에도 최대 2일 먼저 쓴다.
//   1월 1일부터 그 동안은 막히지 않고 안내 띠 "입금 확인 중이에요 · 확인 전에도 ○월 ○일 ○시까지 먼저 쓸 수 있어요."(한국 시각 — passTempLine)
//   · 창 첫 줄·[다시 확인] 알림도 같은 글. 확인되면(temp 없이) 보통 글, 거절되거나 그 시각이 지나면 막힌 글(본체가 막는다).
// 위쪽(PASS_TEXT·passNotice·passAlert·passPill·passDialogHtml)은 문서 없이 돈다(봇 엔진이 bot-shell.js 를 불러 송출 창 알림 띠에도 쓴다 — 노드 시험도).
const esc0=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const PASS_TEXT=Object.freeze({
 // 안내 띠(사용자 글 그대로 — 띄어쓰기·쉼표만 다듬음, 2026-11-23)
 soon:'유료화는 1월 1일부터이며, 이전에 결제한 내역은 자동으로 1월 1일부터 사용됩니다.',
 applyOpened:'브라우저에서 이용권 신청 화면을 열었어요. "PLUS 먼치킨 봇"을 골라 두었어요.',
 title:'이용권이 필요해요',
 // 같은 창을 막히지 않았을 때 열면(입금 확인 전 먼저 쓰는 중의 [자세히] 등 — 2026-12-06) 제목
 titleOk:'먼치킨 이용권',
 need:'이용권이 없어 봇이 방송에 들어가지 않아요.',
 // 창 첫 줄(막히지 않았을 때) · [다시 확인]으로 풀렸을 때 알림
 ok:'이용권을 확인했어요. 봇이 방송에서 일해요.',
 okToast:'이용권을 확인했어요. 봇이 다시 방송에 들어가요.',
 carrying:'지금 방송은 끝까지 봇이 일해요. 다음 방송부터는 이용권이 있어야 봇이 들어가요.',
 login:'먼치킨 계정으로 로그인해야 이용권을 확인할 수 있어요.',
 offline:'인터넷에 오래 닿지 않아 이용권을 확인하지 못했어요. 인터넷 연결을 확인한 뒤 [다시 확인]을 눌러 주세요.',
 free:'먼치킨은 2026년 12월 31일까지 무료였어요. 2027년 1월 1일부터는 이용권이 있어야 봇이 방송에 들어가요.',
 // 다시 묻는 간격(본체 munchkin-pass.cjs — 2026-12-06): 확인을 기다리는 신청이 있으면 3분마다(막히기 시작한 때부터 24시간까지), 없으면 30분마다. [다시 확인]은 바로.
 // wait(막혔고 기다리는 신청이 아직 안 보일 때 — 검토 Minor 2, 2026-12-06 밤): 입금 확인 전 먼저 쓰기(서버 temp — 1월 1일부터 · 한 사람에 처음 한 번)를 알린다.
 //  "입금했어요"를 누른 뒤 봇은 다음 30분 확인 때 알아요 → [다시 확인]을 누르면 바로. 봇·송출 같은 글(봇 이야기 없음).
 wait:'이용권을 신청하고 "입금했어요"를 누른 뒤 [다시 확인]을 누르면, 운영자가 확인하기 전에도 2일 먼저 쓸 수 있어요(1월 1일부터 · 처음 한 번). 운영자 확인은 최대 24시간 걸려요.',
 waiting:'입금 확인을 기다리고 있어요. 운영자가 확인하면(최대 24시간) 몇 분 안에 봇이 저절로 다시 일해요.',
 notSent:'신청은 했지만 아직 "입금했어요"를 누르지 않았어요. 이체한 뒤 신청 화면에서 눌러 주세요.',
 how:'신청은 브라우저의 먼치킨.com에서 해요. 먼치킨 계정으로 로그인된 채로 열려요.',
 // 어떤 이용권이면 되는지(2026-12-08 요금제 이름): 봇은 먼치킨 봇이 든 이용권 — PLUS (봇)·PRO. PLUS (추억앨범)만으로는 안 됨
 plans:'먼치킨 PLUS (봇)이나 먼치킨 PRO가 있으면 봇이 방송에 들어가요.',
 keep:'봇이 쉬는 동안에도 통장·키우기 같은 기록은 그대로예요.',
 // 입금 확인 전 먼저 쓰기(2026-12-06): {until} = 한국 시각 "12월 8일 15시"(passTime) — 봇·송출 같은 글
 temp:'입금 확인 중이에요 · 확인 전에도 {until}까지 먼저 쓸 수 있어요.',
 tempOver:'입금 확인 전에 먼저 쓰는 기간은 {until}까지였어요.'
});
// 송출 창(2026-11-23): 봇 글에서 주어만 송출로 바꾼 것. 안내 띠·로그인·인터넷·신청 글은 봇과 같다.
//  송출은 PC 방송 시작과 휴대폰 방송에 붙여 쓰기(박제) 둘 다 막으므로 "방송에 쓸 수 없어요"(본체 munchkin-pass.cjs STUDIO_PASS_TEXT.notice 와 같은 글자 — 그 알림을 받으면 이 창을 연다)
export const STUDIO_PASS_TEXT=Object.freeze({...PASS_TEXT,
 need:'이용권이 없어 먼치킨 LIVE를 방송에 쓸 수 없어요.',
 carrying:'지금 방송은 끊기지 않고 끝까지 이어져요. 다음 방송부터는 이용권이 있어야 송출을 쓸 수 있어요.',
 ok:'이용권을 확인했어요. 방송을 시작할 수 있어요.',
 okToast:'이용권을 확인했어요. 이제 방송을 시작할 수 있어요.',
 free:'먼치킨 LIVE는 2026년 12월 31일까지 무료였어요. 2027년 1월 1일부터는 먼치킨 이용권이 있어야 방송에 쓸 수 있어요.',
 waiting:'입금 확인을 기다리고 있어요. 운영자가 확인하면(최대 24시간) 몇 분 안에 다시 쓸 수 있어요.',
 keep:'방송 설정·프리셋·배경은 그대로예요.',
 plans:'송출은 먼치킨 PLUS (봇)·먼치킨 PRO에 무료로 함께 들어 있어요.'
});
// [이용권 신청]이 여는 신청 화면(2026-11-23): "먼치킨" 이용권이 골라진 채로(추억앨범 [신청하기]는 album-ui.js 가 고르지 않고 연다)
export const PASS_APPLY=Object.freeze({go:'apply',plan:'munchkin'});
// 화면이 본체의 이용권 상태를 다시 보는 간격: 봇 첫 화면의 느린 새로 고침(bot-shell.js refreshSlow — 이용권·연결·키우기)과 같은 값 하나. 송출 띠도 이 값을 쓴다.
export const PASS_VIEW_MS=15000;
// 안내 띠를 오늘 닫았는가(한국 날짜) · 이번에 켠 동안 "이용권이 필요해요" 창을 저절로 보였는가
export const PASS_SOON_KEY='jun-pass-soon-hidden',PASS_SHOWN_KEY='jun-pass-shown';
export const kstDay=ms=>new Date(Number(ms)+9*3600000).toISOString().slice(0,10);
// 이용권 날짜 글(봇·송출 화면 모두 이것 하나 — 2026-12-06 작업 폴더 기획\1월1일-미리해보기 ③ 6번):
//  서버의 끝(until)은 "그 순간부터 못 씀"이다(1개월 = 1/1 0시 ~ 1/31 0시). 예전에는 그 날짜(1월 31일)를 "까지"로 보여 하루 어긋났다
//  → 마지막으로 쓸 수 있는 날 = until − 1ms 의 한국 날짜(1월 30일). 23:59:59 로 끝나는 칸(베타 앨범)도 같은 날로 나온다. 어느 시간대 PC 에서도 한국 날짜.
//  dots: '2027. 1. 30.'(내 계정·추억앨범 칸) · 아니면 '2027년 1월 30일'
export const passLastDay=ms=>{const n=Number(ms);if(!Number.isFinite(n)||n<=0)return null;const d=new Date(n-1+9*3600000);return{y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate()};};
export const passDay=(ms,{dots=false}={})=>{const t=passLastDay(ms);if(!t)return'';return dots?`${t.y}. ${t.m}. ${t.d}.`:`${t.y}년 ${t.m}월 ${t.d}일`;};
// 한국 시각 글(입금 확인 전 먼저 쓰기의 끝 — 2026-12-06): '12월 8일 15시' · 분이 있으면 '12월 8일 15시 30분'. 날짜 글(passDay)과 달리 그 순간 그대로(시각까지 쓸 수 있다).
export const passTime=ms=>{const n=Number(ms);if(!Number.isFinite(n)||n<=0)return'';const d=new Date(n+9*3600000),m=d.getUTCMinutes();return`${d.getUTCMonth()+1}월 ${d.getUTCDate()}일 ${d.getUTCHours()}시${m?` ${m}분`:''}`;};
// 입금 확인 전 먼저 쓰는 중이면 그 안내 글, 아니면 ''(1월 1일부터 · 막히지 않았을 때 · 끝 시각을 알 때만). text: 송출이면 STUDIO_PASS_TEXT
export function passTempLine(view,room=null,{text:T=PASS_TEXT}={}){
 if(view?.applies!==true||view.phase!=='paid'||view.temp!==true||passBlocked(view,room))return'';
 const t=passTime(view.tempUntil);return t?T.temp.replace('{until}',t):'';
}
// 지금 막혔는가(이용권이 없어 새 방송에 봇이 들어가지 않는다). view = 본체 account('pass') · room = /api/open-room(엔진이 알면 room.pass)
//  view 가 없으면(송출 창 알림 띠 — 봇 엔진이 부른다) 엔진의 room.pass 로만 본다.
export function passBlocked(view,room){
 if(view&&typeof view==='object'&&'applies' in view)return view.applies===true&&view.block===true;
 return room?.pass?.block===true;
}
// 지금 방송은 끝까지 일하는 중인가(엔진이 알면 엔진 것 — 봇이 그 방송에 실제로 있는지 안다, 모르면 본체 것)
export const passCarrying=(view,room)=>room?.pass&&typeof room.pass==='object'?room.pass.carrying===true:view?.carrying===true;
// 안내 띠(1월 1일 전 · 1월 1일을 덮는 이용권이 없을 때): {key, text, action} | null. hiddenDay = 오늘 닫은 한국 날짜(localStorage PASS_SOON_KEY)
//  1월 1일이 지나면(본체 phase 'paid' — 서버 시각으로 맞춘 시계) 저절로 없다.
//  1월 1일부터 입금 확인 전 먼저 쓰는 중이면(2026-12-06) 그 안내 띠(passTempLine · [자세히] — 같은 하루 닫기). text: 송출이면 STUDIO_PASS_TEXT
export function passNotice(view,{hiddenDay=null,now=Date.now(),text:T=PASS_TEXT}={}){
 if(hiddenDay&&hiddenDay===kstDay(now))return null;
 const temp=passTempLine(view,null,{text:T});
 if(temp)return{key:'pass-temp',text:temp,action:{label:'자세히',go:'pass-open'}};
 if(view?.applies!==true||view.phase!=='notice'||view.soon!==true)return null;
 return{key:'pass-soon',text:T.soon,action:{label:'이용권 신청',go:'pass-apply'}};
}
// 이용권 화면(내 계정) 맨 위 띠: 1월 1일 전이면 늘(이용권이 있어도 · 로그인하지 않았어도). 막지 않는 판(applies false)·1월 1일 뒤는 null
export function passTopNotice(view){
 if(view?.applies!==true||view.phase!=='notice')return null;
 return{key:'pass-top',text:PASS_TEXT.soon,action:{label:'이용권 신청',go:'pass-apply'}};
}
// 머리 아래 알림 띠(bot-shell alertFor 의 모양): 막혔을 때만. 지금 방송을 끝까지 일하는 중이면 노란 띠(다음 방송부터 막힌다). text: 송출이면 STUDIO_PASS_TEXT
export function passAlert(view,room,{text:T=PASS_TEXT}={}){
 if(!passBlocked(view,room))return null;
 const carrying=passCarrying(view,room),reason=view?.reason;
 const text=carrying?T.carrying:reason==='login'?T.login:reason==='offline-long'?T.offline:(view?.waiting&&view?.sent)?`${T.need} ${T.waiting}`:T.need;
 return{key:'pass',tone:carrying?'warn':'bad',text,action:reason==='login'?{label:'로그인',go:'pass-login'}:{label:'이용권 신청',go:'pass-apply'},more:{label:'자세히',go:'pass-open'}};
}
// 머리줄 첫 칸: 이용권이 없어 봇이 쉬는 중(지금 방송을 끝까지 일하는 중이면 그대로 둔다)
export function passPill(view,room){return passBlocked(view,room)&&!passCarrying(view,room)?{key:'pass',text:'이용권 필요'}:null;}
// "이용권이 필요해요" 창의 내용(제목 아래). 단추: data-pass="apply|login|check|close". text: 송출이면 STUDIO_PASS_TEXT(틀·단추는 같다)
export function passDialogHtml(view,{room=null,escape=esc0,status='',text:T=PASS_TEXT}={}){
 const v=view||{},carrying=passCarrying(view,room),blocked=passBlocked(view,room);
 const temp=passTempLine(view,room,{text:T});
 const lead=!blocked?(temp||T.ok):carrying?T.carrying:v.reason==='login'?T.login:v.reason==='offline-long'?T.offline:T.need;
 const lines=[];
 // 끝난 이용권: 그 끝이 입금 확인 전 먼저 쓰기의 끝이면(2026-12-06) 그 시각으로
 if(blocked&&v.reason==='expired'&&v.until)lines.push(v.temp===true&&Number(v.tempUntil)>=Number(v.until)?T.tempOver.replace('{until}',passTime(v.tempUntil)):`이용권은 ${passDay(v.until)}까지였어요.`);
 if(blocked&&v.reason!=='login')lines.push(v.waiting?(v.sent?T.waiting:T.notSent):T.wait);
 if(blocked)lines.push(T.keep);
 const acts=[blocked&&v.reason==='login'?'<button type="button" class="primary" data-pass="login">로그인</button>':blocked?'<button type="button" class="primary" data-pass="apply">이용권 신청 ↗</button>':'',
  '<button type="button" data-pass="check">다시 확인</button>','<button type="button" data-pass="close">닫기</button>'].filter(Boolean).join('');
 return `<p class="pass-lead">${escape(lead)}</p>${lines.map(t=>`<p>${escape(t)}</p>`).join('')}`
  +(blocked?`<p class="pass-small">${escape(T.free)}<br>${escape(T.plans)}<br>${escape(T.how)}</p>`:'')
  +`<p class="pass-status" role="status">${escape(status)}</p><div class="ask-actions">${acts}</div>`;
}

// ── 화면(문서가 있을 때만) ──
const STYLE_ID='pass-ui-style';
const CSS=`
.bot-notices:empty{display:none}
.bot-notices{display:grid;gap:8px;padding:8px 30px 0}
.bot-notice-band{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:8px 10px 8px 16px;border-radius:12px;background:var(--blue-soft,#eef2ff);color:var(--ink);font-size:13.5px;line-height:1.5}
.bot-notice-band>span{flex:1 1 260px;min-width:0;font-weight:650}
.bot-notice-band>span small{font-weight:500;color:var(--muted);margin-left:8px}
.bot-notice-band button{min-height:32px;padding:0 14px;font-size:13px}
.bot-notice-band button.bot-notice-close{background:transparent;border:0;color:var(--muted);text-decoration:underline;padding:0 6px}
@media(max-width:1200px){.bot-notices{padding:8px 22px 0}}
.pass-dialog{width:min(460px,94vw)}
.pass-dialog p{margin:10px 0 0}
.pass-dialog .pass-lead{margin-top:4px;color:var(--ink);font-size:15px;font-weight:650}
.pass-dialog .pass-small{font-size:13px}
.pass-dialog .pass-status{min-height:0;font-size:13px;color:var(--bot-bad-ink,#a11d1d)}
.pass-dialog .pass-status:empty{display:none}
.pass-dialog .ask-actions{margin-top:16px}
.pass-banner .pass-banner-text{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
.pass-banner button.pass-banner-close{background:transparent;box-shadow:none;border:0;color:var(--muted);text-decoration:underline;padding:0 6px}
`;
function injectStyle(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);}
const read=(store,key)=>{try{return store.getItem(key);}catch{return null;}},write=(store,key,value)=>{try{store.setItem(key,value);}catch{}};
// 본체 다리(window.studioWindow.account). 없으면 null(브라우저 미리 보기 — 아무것도 하지 않는다)
const bridge=()=>typeof window!=='undefined'&&typeof window.studioWindow?.account==='function'?window.studioWindow.account:null;
const cleanError=e=>String(e?.message??e??'').replace(/^Error invoking remote method '[^']*':\s*/,'').replace(/^(?:Error:\s*)+/,'').trim()||'잠시 뒤 다시 해 주세요.';
async function callBridge(action,payload){const fn=bridge();if(!fn)throw Error('먼치킨 프로그램에서만 할 수 있어요.');let r;try{r=await fn(action,payload);}catch(e){throw Error(cleanError(e));}if(r&&typeof r==='object'&&r.ok===false&&!('applies' in r))throw Error(cleanError(r.error||'요청을 처리하지 못했어요.'));return r;}
// 본체의 이용권 상태(막지 않는 판·다리가 없으면 null)
export async function passView({refresh=false}={}){if(!bridge())return null;try{const v=await callBridge('pass',refresh?{refresh:true}:undefined);return v&&typeof v==='object'&&'applies' in v?v:null;}catch{return null;}}
// 안내 띠 그리기(passNotice 의 답 → 요소). onAction(go) · onClose(): 오늘은 그만(하루에 한 번 닫기)
export function passNoticeBand(desc,{onAction=()=>{},onClose=()=>{}}={}){
 if(!desc||typeof document==='undefined')return null;
 injectStyle();
 const el=document.createElement('div');el.className='bot-notice-band';el.dataset.key=desc.key;el.setAttribute('role','status');
 const text=document.createElement('span');text.textContent=desc.text;if(desc.note){const small=document.createElement('small');small.textContent=desc.note;text.append(small);}el.append(text);
 if(desc.action){const go=document.createElement('button');go.type='button';go.className='primary';go.textContent=desc.action.label;go.onclick=()=>onAction(desc.action.go,go);el.append(go);}
 const close=document.createElement('button');close.type='button';close.className='bot-notice-close';close.textContent='닫기';close.title='오늘은 그만 보여요';close.onclick=()=>onClose(desc.key);el.append(close);
 return el;
}
// 오늘 안내 띠를 닫았는가 · 닫기
export const passSoonHidden=()=>typeof localStorage==='undefined'?null:read(localStorage,PASS_SOON_KEY);
export const hidePassSoon=(now=Date.now())=>{if(typeof localStorage!=='undefined')write(localStorage,PASS_SOON_KEY,kstDay(now));};
// 이번에 켠 동안 "이용권이 필요해요" 창을 저절로 처음 보일 때인가(보였다고 적어 둔다)
export function passFirstShow(){if(typeof sessionStorage==='undefined')return false;if(read(sessionStorage,PASS_SHOWN_KEY)==='1')return false;write(sessionStorage,PASS_SHOWN_KEY,'1');return true;}
// 띠·창 단추가 하는 일(text: 송출이면 STUDIO_PASS_TEXT — 창 글만 다르다)
export async function runPassStep(go,{toast=()=>{},room=null,after=()=>{},text=PASS_TEXT}={}){
 try{
  if(go==='pass-apply'){await callBridge('web',{...PASS_APPLY});toast(text.applyOpened);}
  else if(go==='pass-login'){await callBridge('login');toast('로그인하면 이용권을 바로 다시 확인해요.');}
  else if(go==='pass-check'){const v=await passView({refresh:true});toast(!v?'지금은 확인하지 못했어요. 잠시 뒤 다시 해 주세요.':passBlocked(v,room)?'아직 이용권이 확인되지 않았어요.':passTempLine(v,room,{text})||'이용권을 확인했어요.');}
  else if(go==='pass-open')await openPassDialog({toast,room,text});
 }catch(e){toast(cleanError(e));}
 after();
}
// "이용권이 필요해요" 창. 열 때 본체에 지금 상태를 묻고, [다시 확인]은 서버에 다시 묻는다. text: 송출이면 STUDIO_PASS_TEXT · onClose: 닫히면(송출 띠를 다시 그린다)
export async function openPassDialog({toast=()=>{},room=null,view=null,text=PASS_TEXT,onClose=null}={}){
 if(typeof document==='undefined')return null;
 injectStyle();
 document.querySelectorAll('dialog.pass-dialog').forEach(d=>d.close());
 const d=document.createElement('dialog');d.className='ask-dialog pass-dialog';d.setAttribute('aria-labelledby','pass-title');
 d.innerHTML=`<h2 id="pass-title">${esc0(PASS_TEXT.title)}</h2><div data-pass-body><p>확인하고 있어요…</p></div>`;
 document.body.append(d);d.addEventListener('close',()=>{d.remove();try{onClose?.();}catch{}});d.showModal();
 const body=d.querySelector('[data-pass-body]');
 let current=view;
 const title=d.querySelector('#pass-title');
 const paint=(status='')=>{if(!d.open)return;title.textContent=current&&!passBlocked(current,room)?PASS_TEXT.titleOk:PASS_TEXT.title;body.innerHTML=passDialogHtml(current,{room,status,text});};
 body.addEventListener('click',async e=>{
  const b=e.target.closest?.('[data-pass]');if(!b||b.disabled)return;
  const act=b.dataset.pass;
  if(act==='close')return d.close();
  b.disabled=true;
  try{
   if(act==='apply'){await callBridge('web',{...PASS_APPLY});toast(text.applyOpened);}
   else if(act==='login'){await callBridge('login');current=await passView({refresh:true})||current;paint();}
   else if(act==='check'){const v=await passView({refresh:true});if(v)current=v;paint(v?(passBlocked(v,room)?'아직 이용권이 확인되지 않았어요.':''):'지금은 확인하지 못했어요. 잠시 뒤 다시 해 주세요.');if(v&&!passBlocked(v,room)){toast(passTempLine(v,room,{text})||text.okToast);d.close();}}
  }catch(err){paint(cleanError(err));}
  finally{if(b.isConnected)b.disabled=false;}
 });
 if(!current)current=await passView();
 paint();
 return d;
}

// ── 송출 창(2026-11-23 — index.html·app.js 만 부른다) ──
// 맨 위 띠 하나(studioPassBand): 1월 1일 전 안내(passNotice 그대로 — [이용권 신청] · 하루에 한 번 닫기) · 1월 1일부터 입금 확인 전 먼저 쓰는 중이면 그 안내(passNotice — [자세히] · 하루에 한 번 닫기) · 1월 1일부터 막혔으면 빨간 띠
//  (passAlert 그대로 — [이용권 신청]|[로그인] · [자세히]) · 막혔는데 방송 중이면 노란 띠(지금 방송은 끝까지 — 송출은 하는 방송을 끊지 않는다). 막지 않는 판(applies false)은 없음.
//  live: 송출이 방송 중(상태의 broadcast.state 가 idle 이 아님)
export function studioPassBand(view,{hiddenDay=null,now=Date.now(),live=false}={}){
 const soon=passNotice(view,{hiddenDay,now,text:STUDIO_PASS_TEXT});
 if(soon)return{...soon,tone:'notice',close:true};
 const a=passAlert(view,{pass:{carrying:live===true}},{text:STUDIO_PASS_TEXT});
 if(!a)return null;
 return a.tone==='warn'?{key:'pass-live',tone:'warn',text:a.text,action:null,more:a.more}:a;
}
// 송출 창에 붙인다: index.html 의 #passBanner(송출 화이트 갤러리 띠 .update-banner — studio-layout.js 가 맨 위 줄로 옮긴다)를 채우고 15초마다 본체에 다시 묻는다.
//  blocked(): 방송 시작 단추가 시작 묻는 창 전에 부른다 — 막혔으면 "이용권이 필요해요" 창을 열고 true. open(): 엔진이 이용권으로 거절했을 때(JUN_PASS_REQUIRED).
//  휴대폰 방송에 붙이지 못했다는 본체 알림(studio:notice — STUDIO_PASS_TEXT.need 와 같은 글자)을 받으면 이번에 켠 동안 처음 한 번 그 창을 연다.
//  본체 다리가 없거나(브라우저 미리 보기) 자리가 없으면 null.
export function mountStudioPass({getState=()=>null,toast=()=>{},doc=typeof document==='undefined'?null:document,win=typeof window==='undefined'?null:window,every=PASS_VIEW_MS,now=()=>Date.now()}={}){
 const el=doc?.getElementById?.('passBanner');
 if(!el||!bridge())return null;
 injectStyle();
 let view=null,shown='';
 const live=()=>{const s=getState?.()?.broadcast?.state;return typeof s==='string'&&s!=='idle';};
 const room=()=>({pass:{carrying:live()}});
 const open=(v=view)=>openPassDialog({toast,room:room(),view:v,text:STUDIO_PASS_TEXT,onClose:()=>void load()});
 const step=(go,b)=>{b.disabled=true;void runPassStep(go,{toast,room:room(),text:STUDIO_PASS_TEXT,after:()=>{if(b.isConnected)b.disabled=false;if(go!=='pass-open')void load();}});};
 const button=(label,cls,onclick)=>{const b=doc.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.onclick=()=>onclick(b);return b;};
 function paint(){
  const desc=studioPassBand(view,{hiddenDay:passSoonHidden(),now:now(),live:live()}),key=desc?JSON.stringify(desc):'';
  if(key===shown)return desc;
  shown=key;el.replaceChildren();el.hidden=!desc;el.classList.toggle('urgent',desc?.tone==='bad');
  if(!desc){delete el.dataset.key;delete el.dataset.tone;return null;}
  el.dataset.key=desc.key;el.dataset.tone=desc.tone;
  const text=doc.createElement('span');text.className='pass-banner-text';text.textContent=desc.text;el.append(text);
  if(desc.action)el.append(button(desc.action.label,'primary',b=>step(desc.action.go,b)));
  if(desc.more)el.append(button(desc.more.label,'secondary',b=>step(desc.more.go,b)));
  if(desc.close){const c=button('닫기','pass-banner-close',()=>{hidePassSoon(now());shown='';paint();});c.title='오늘은 그만 보여요';el.append(c);}
  return desc;
 }
 async function load(){view=await passView();paint();return view;}
 const timer=setInterval(()=>void load(),every);timer?.unref?.();
 win?.studioWindow?.onNotice?.((text)=>{if(text===STUDIO_PASS_TEXT.need&&passFirstShow())void load().then(v=>open(v));});
 void load();
 return{load,paint,open:()=>open(),async blocked(){const v=await load();if(!passBlocked(v,null))return false;void open(v);return true;},stop(){clearInterval(timer);}};
}
