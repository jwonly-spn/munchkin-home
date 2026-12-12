// 후원 감사 목록 화면(방송 관리 창 'thanklist')과 방송 상황판의 '후원 감사' 칸(boardWidget).
// 한 줄 = 후원 한 번(같은 사람이 20초 안에 이어 보낸 것은 한 줄): 닉네임 · 금액 · 한마디(메모리만) · [감사함].
// 감사한 줄은 흐려져 아래로 간다(마우스가 목록 위에 있는 동안에는 순서를 바꾸지 않는다).
// ctx = {root,api,escape,num,head,toast,isCurrent,navigate,openListenerCard}
import {savedText} from './where-saved.js';
import {ensureStyles,ago,paintList,paintChips,pressNow,poller,twoStep,ENGINE_DOWN_TEXT} from './board-kit.js';

const FILTERS=[['waiting','아직'],['all','전체']];
// 후원 목록 제목 옆 수: 지금 보이는 목록의 수. '아직'으로 거를 때 감사한 줄이 있으면 전체 수도 함께.
export function rowsCountText(data,filter,num=String){
 const total=Number(data?.total)||0,waiting=Number.isFinite(Number(data?.waiting))?Number(data.waiting):total;
 return filter==='waiting'&&waiting!==total?`아직 ${num(waiting)}건 · 전체 ${num(total)}건`:`${num(total)}건`;
}
// 아직 감사하지 않은 사람 수: 엔진이 모든 줄로 센 값(waitingPeople)을 먼저 쓴다(상황판에는 30줄만 온다)
export function waitingCount(data){
 if(Number.isSafeInteger(data?.waitingPeople)&&data.waitingPeople>=0)return data.waitingPeople;
 return new Set((Array.isArray(data?.rows)?data.rows:[]).filter(r=>!r.thanked).map(r=>r.tag)).size;
}
// 후원 한 줄(문서 없이 글만 만든다: 시험에서 그대로 확인)
// send: 문구마다 [봇으로 보내기]도 둔다(봇 프로그램: 봇 이름으로 채팅에 올리고 그 줄을 감사함으로 표시한다)
export function thanksRowHtml(escape,r,{fresh=false}={},{lines=null,suggest=false,send=false}={}){
 // 조각마다 span(2026-11-19 화이트 갤러리 목록: 한마디는 왼쪽·시간은 오른쪽 끝으로 나눠 놓는다 — 통합판은 예전처럼 " · " 로 이어 보인다)
 const meta=[r.note?`<span class="jb-say">“${escape(r.note)}”</span>`:'',`<span data-ago>${ago(r.ago)}</span>`,r.thanked&&r.by==='auto'?'<span class="jb-by">채팅으로 감사함</span>':''].filter(Boolean).join('<span class="jb-dot"> · </span>');
 const more=suggest?`<button type="button" class="jb-ghost jb-sm" data-lines="${escape(r.key)}" aria-expanded="${lines?'true':'false'}">문구 보기</button>`:'';
 const list=lines?`<ul class="jb-lines">${lines.length?lines.map(t=>`<li><span>${escape(t)}</span>${send?`<button type="button" class="jb-ghost jb-sm" data-send="${escape(t)}" data-key="${escape(r.key)}">봇으로 보내기</button>`:''}<button type="button" class="jb-ghost jb-sm" data-copy="${escape(t)}">복사</button></li>`).join(''):'<li><span>설정에 감사 문구가 없어요.</span></li>'}</ul>`:'';
 return `<li class="jb-row${r.thanked?' jb-did':''}${fresh?' jb-in':''}" data-id="${escape(r.key)}"><div class="jb-main"><div class="jb-n"><button type="button" class="jb-name" data-card="${escape(r.tag)}" data-nick="${escape(r.nickname)}">${escape(r.nickname)}</button><span class="jb-pill jb-p-gift">${escape(r.amountText)}</span>${r.events>1?`<span class="jb-count">${r.events}번</span>`:''}</div><div class="jb-c${r.note?' jb-quote':''}">${meta}</div></div>`+
  `<div class="jb-acts">${more}<button type="button" class="jb-chk" aria-pressed="${r.thanked?'true':'false'}" data-thank="${escape(r.key)}" data-did="감사했어요" aria-label="${escape(r.nickname)}님 감사함">감사함</button></div>${list}</li>`;
}
async function toggleThanks(api,toast,button,refresh){
 const on=button.getAttribute('aria-pressed')!=='true',undo=pressNow(button,on,{row:button.closest('li')});
 try{await api('f/thanks/'+(on?'check':'uncheck'),{key:button.dataset.thank});}catch(e){undo();toast?.(e.message);}refresh?.();
}
// 봇 프로그램인가(봇 이름으로 채팅을 보낼 수 있는 판). 방송 관리 창이 알려 준다(window.junApp.program).
export const canSendByBot=()=>typeof window!=='undefined'&&window.junApp?.program==='bot';
// 감사 문구를 봇 이름으로 채팅에 올리고(POST /api/open-chat/send), 그 후원 줄을 감사함으로 표시한다. → 알림 글
// tone:true(2026-11-14): 봇 문구라 봇 말투(봇 설정 › 봇 말투)를 다른 봇 글처럼 입힌다(DJ 가 채팅 칸에 직접 쓴 글은 그대로)
export async function sendThanks({text,key,api,fetchImpl=(...a)=>fetch(...a)}){
 let r,data={};
 try{r=await fetchImpl('/api/open-chat/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:String(text??'').slice(0,200),tone:true})});}
 catch{throw Error(ENGINE_DOWN_TEXT);}
 try{data=await r.json();}catch{}
 if(!r.ok)throw Error(data.code==='CHAT_UNAVAILABLE'?'지금은 보낼 수 없어요. 봇이 방송에 들어가 있는지 확인해 주세요.':data.error||'보내지 못했어요.');
 let checked=true;if(key){try{await api('f/thanks/check',{key});}catch{checked=false;}}
 return (data.queued?'보낼 글에 넣었어요. 곧 봇 이름으로 올라가요.':'봇 이름으로 보냈어요.')+(checked?'':' 감사함 표시는 직접 눌러 주세요.');
}

// 상황판 칸에는 처음에 이만큼만(나머지는 "n개 더 보기" — 2026-11-17 UI 검토 B3: 후원이 몰리면 칸 안 스크롤 막대가 생기고 [바로 시작]이 화면 밖으로 밀렸다)
export const THANKS_SHOWN=5;
// 칸 아래 단추 글: 남은 수가 있으면 "n개 더 보기", 펼쳐 둔 채면 "접기", 아니면 빈 글(단추를 숨긴다)
export function moreLabel(total,shown,open,num=String){const rest=total-shown;return rest>0?`${num(rest)}개 더 보기`:open&&total>THANKS_SHOWN?'접기':'';}
// 방송 상황판의 '후원 감사' 칸. data = GET /api/bot/board 의 features.thanks
export function boardWidget(el,data,ctx={}){
 if(!el)return false;
 const {escape,navigate}=ctx;
 if(!el._jbThanks){
  el._jbThanks=true;el._jbAll=false;
  el.innerHTML=`<div class="jb-sec-head"><h2>후원 감사 <span class="jb-count" data-c="thanks"></span></h2>${typeof navigate==='function'?'<button type="button" class="jb-link" data-go="thanklist" style="margin-left:auto">전체 보기</button>':''}</div><button type="button" class="jb-newpill" data-pill="thanks" hidden></button><ul class="jb-rows" data-list="thanks"></ul><button type="button" class="jb-link jb-rows-more" data-tmore hidden></button>`;
  // 이름 누르기(청취자 카드)는 상황판 화면이 맡는다. 여기서는 감사함·전체 보기·더 보기만.
  el.addEventListener('click',e=>{
   const b=e.target.closest?.('button');if(!b||!el.contains(b))return;const c=el._jbCtx||{};
   if(b.dataset.thank)void toggleThanks(c.api,c.toast,b,c.refresh);
   else if(b.dataset.go)void c.navigate?.(b.dataset.go);
   else if(b.dataset.pill==='thanks'){const ul=el.querySelector('[data-list="thanks"]');ul.scrollTop=0;ul._repaint?.();}
   else if(b.dataset.tmore!==undefined){el._jbAll=!el._jbAll;if(el._jbLast!==undefined)boardWidget(el,el._jbLast,c);}
  });
 }
 el._jbCtx=ctx;el._jbLast=data;
 const rows=Array.isArray(data?.rows)?data.rows:[],waiting=waitingCount(data),shown=el._jbAll?rows:rows.slice(0,THANKS_SHOWN);
 el.querySelector('[data-c="thanks"]').textContent=data?.error?'불러오지 못했어요':waiting?`감사 전 ${waiting}명`:rows.length?'모두 감사했어요':'';
 paintList(el.querySelector('[data-list="thanks"]'),shown.map(r=>({...r,id:r.key})),(r,o)=>thanksRowHtml(escape,r,o),{empty:data?.onAir?'아직 후원이 없어요':'이번 방송의 후원이 여기에 보여요',pill:el.querySelector('[data-pill="thanks"]')});
 const more=el.querySelector('[data-tmore]');if(more){const text=moreLabel(rows.length,shown.length,el._jbAll,ctx.num||String);if(more.textContent!==text)more.textContent=text;more.hidden=!text;}
 return true;
}

// 후원 감사 목록 화면
export async function render(ctx){
 const {root,api,escape,num,toast,isCurrent,openListenerCard}=ctx;
 ensureStyles();
 let filter='waiting',last=null;const lines=new Map();
 // 봇 프로그램: 상황판 [목록 ›] 보기와 같은 겉모양(board.css 봇 범위 .jb[data-view=list] — 상자 없이 여백과 제목으로, 2026-11-19 화이트 갤러리)
 root.innerHTML=`<div class="jb"${canSendByBot()?' data-view="list"':''} aria-live="off">
  <div class="jb-top"><h1>후원 감사 목록</h1><span class="jb-note">이번 방송 · ${savedText('이 PC에만 있어요')}</span></div>
  <div class="jb-nums">
   <div class="jb-card jb-num"><div class="jb-num-main"><h3>아직 감사 전</h3><b data-n="waiting">0<small>명</small></b></div><div class="jb-hint" data-h="waiting"></div></div>
   <div class="jb-card jb-num"><div class="jb-num-main"><h3>이번 방송 후원</h3><b data-n="spoon">0<small>스푼</small></b></div><div class="jb-hint" data-h="spoon"></div></div>
   <div class="jb-card jb-num"><div class="jb-num-main"><h3>후원한 사람</h3><b data-n="donors">0<small>명</small></b></div><div class="jb-hint"><span>이번 방송</span></div></div>
  </div>
  <div class="jb-card jb-gap">
   <div class="jb-sec-head"><h2>후원 목록 <span class="jb-count" data-c="rows"></span></h2><div class="jb-chips" role="group" aria-label="후원 목록 거르기" data-chips></div><button type="button" class="jb-ghost" data-all>모두 감사함</button></div>
   <button type="button" class="jb-newpill" data-pill hidden></button>
   <ul class="jb-rows" data-list style="max-height:none"></ul>
  </div>
  <p class="jb-sub">DJ가 채팅에 후원한 사람의 닉네임을 쓰면 30분 안의 후원은 저절로 '감사함'이 돼요. 한마디는 저장하지 않아서 프로그램을 끄면 사라져요. 이 목록은 다음 방송이 시작되면 비워지고, 방송이 없어도 7일이 지나면 비워져요.</p>
 </div>`;
 const el=root.querySelector('.jb'),$=s=>el.querySelector(s),alive=()=>isCurrent()&&el.isConnected;
 function paint(data){
  last=data;const rows=(data.rows||[]).filter(r=>filter==='all'||!r.thanked),waiting=waitingCount(data);
  $('[data-n="waiting"]').innerHTML=`${num(waiting)}<small>명</small>`;
  $('[data-h="waiting"]').innerHTML=data.waiting?`<span>${num(data.waiting)}건 남음</span>`:data.total?'<span>모두 감사했어요</span>':'<span>아직 없어요</span>';
  $('[data-n="spoon"]').innerHTML=`${num(data.sum?.spoon)}<small>스푼</small>`;
  $('[data-h="spoon"]').innerHTML=data.sum?.heart?`<span title="하트지원(유료 하트)">지원 ${num(data.sum.heart)}개</span>`:'';
  $('[data-n="donors"]').innerHTML=`${num(data.donors)}<small>명</small>`;
  $('[data-c="rows"]').textContent=rowsCountText(data,filter,num);
  // 거르기 단추는 한 번만 만들고 그다음부터는 눌림만 고친다(3초마다 다시 만들면 키보드 포커스를 잃는다)
  paintChips($('[data-chips]'),FILTERS,filter,null,'filter',num);
  $('[data-all]').hidden=!data.waiting;
  const ul=$('[data-list]'),open=new Set(rows.map(r=>r.key));for(const k of lines.keys())if(!open.has(k))lines.delete(k);
  const send=canSendByBot()&&data.onAir===true;
  paintList(ul,rows.map(r=>({...r,id:r.key})),(r,o)=>thanksRowHtml(escape,r,o,{lines:lines.get(r.key)||null,suggest:true,send}),{empty:filter==='waiting'&&data.total?'모두 감사했어요':data.onAir?'아직 후원이 없어요':'방송이 시작되면 여기에 보여요',pill:$('[data-pill]')});
 }
 const poll=poller(async()=>{const data=await api('f/thanks/list');if(alive())paint(data);},3000,{alive});
 twoStep($('[data-all]'),'한 번 더 누르면 모두 감사함',async()=>{try{const r=await api('f/thanks/checkAll',{});toast(`${num(r.changed)}건을 감사함으로 표시했어요.`);}catch(e){toast(e.message);}poll.now();});
 el.addEventListener('click',async e=>{
  const b=e.target.closest?.('button');if(!b||!el.contains(b)||b.dataset.all!==undefined)return;const d=b.dataset;
  if(d.filter){filter=d.filter;if(last)paint(last);const ul=$('[data-list]');ul._repaint?.();return;}
  if(d.pill!==undefined&&b.classList.contains('jb-newpill')){const ul=$('[data-list]');ul.scrollTop=0;ul._repaint?.();return;}
  if(d.card){if(typeof openListenerCard==='function')void Promise.resolve(openListenerCard({api,escape,num,toast,tag:d.card,nickname:d.nick})).catch(err=>toast(err.message));return;}
  if(d.thank){void toggleThanks(api,toast,b,()=>poll.now());return;}
  if(d.lines){
   const key=d.lines;
   if(lines.has(key))lines.delete(key);
   else{try{const r=await api('f/thanks/suggest?key='+encodeURIComponent(key));lines.set(key,Array.isArray(r.lines)?r.lines:[]);}catch(err){toast(err.message);return;}}
   if(last)paint(last);$('[data-list]')._repaint?.();return;
  }
  if(d.send!==undefined){
   b.disabled=true;
   try{toast(await sendThanks({text:d.send,key:d.key,api}));lines.delete(d.key);}catch(err){toast(err.message);}
   if(b.isConnected)b.disabled=false;poll.now();return;
  }
  if(d.copy!==undefined){try{await navigator.clipboard.writeText(d.copy);toast('복사했어요.');}catch{toast('복사하지 못했어요. 글을 직접 골라 복사해 주세요.');}}
 });
 return()=>poll.stop();
}
