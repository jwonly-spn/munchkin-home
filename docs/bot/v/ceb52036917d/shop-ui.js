// 메뉴판 신청 화면(방송 관리 → 방송 상황판 묶음의 탭 "메뉴판 신청")과 방송 상황판의 알림 한 줄(boardNotice).
// 포인트 상점(물건 고치기·상점 열기·알리기·구매 확인)은 2026-10-23 껐고 2026-11-05 뺐다(엔진 features/shop.mjs).
// 화면 순서: 메뉴판 신청(오늘 리액션 구매 · "했어요") → 예전에 상점에서 산 칭호(있을 때만, 지우기) → 통장 메뉴판 열기.
// render(ctx) ctx = {root,api,escape,head,toast,isCurrent,navigate} · boardNotice(data): data = 상황판의 features.shop {todo:[…]}
// 상황판 "진행 중" 줄에는 칸을 두지 않는다(진행 중인 이벤트가 아니라 기다리는 일이라서). 메뉴판 "했어요" 목록은 이 화면에만 있다.
import {lidHtml} from './listener-id.js';
import {headTip} from './games-ui.js';
// 2026-11-07 화면 정리: 설명은 제목 옆 ⓘ 하나(같은 말을 두 번 쓰지 않는다), 목록은 한 줄에 한 사람, 통장 메뉴판 열기는 한 줄.
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>Number(v||0).toLocaleString('ko-KR');
const clock=t=>t?new Date(t).toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'}):'';
const CSS=`
.shop-ui{max-width:980px;font-size:15px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word;}
.shop-ui .panel{margin-bottom:16px}
.shop-ui h2{margin:0;font-size:18px;font-weight:800;display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.shop-ui .shop-sub{color:var(--muted);font-size:15px;margin:6px 0 0;line-height:1.6}
.shop-ui button{min-height:40px;font-size:15px;padding:8px 14px}
.shop-ui .shop-pill{display:inline-flex;align-items:center;border-radius:999px;padding:3px 11px;font-size:15px;font-weight:700;background:var(--soft);color:var(--muted);white-space:nowrap}
.shop-ui .shop-pill.on{background:var(--blue-soft);color:var(--accent)}
.shop-ui .shop-count{background:var(--soft);color:var(--muted);border-radius:999px;padding:0 10px;font-size:15px;font-weight:700}
.shop-ui .shop-rows{list-style:none;margin:10px 0 0;padding:0}
.shop-ui .shop-rows li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 4px;border-bottom:1px solid var(--line)}
.shop-ui .shop-rows li:last-child{border-bottom:0}
.shop-ui .shop-rows li>div{display:flex;flex-wrap:wrap;align-items:center;gap:2px 12px;min-width:0}
.shop-ui .shop-rows .n{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:16px;font-weight:700;min-width:0;overflow-wrap:break-word;word-break:keep-all}
.shop-ui .shop-rows .c{font-size:14px;color:var(--muted);overflow-wrap:break-word;word-break:keep-all}
.shop-ui .shop-bankline{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:12px 16px}
.shop-ui .shop-bankline .shop-sub{margin:0;flex:1 1 220px}
.shop-ui .shop-rows li.did .n,.shop-ui .shop-rows li.did .c{opacity:.45}
.shop-ui .shop-acts{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
.shop-ui .shop-chk{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--surface);color:var(--muted);font-weight:700;white-space:nowrap}
.shop-ui .shop-chk::before{content:"";width:15px;height:15px;border-radius:5px;border:2px solid var(--line);box-sizing:border-box}
.shop-ui .shop-chk[aria-pressed=true]{background:var(--blue-soft);border-color:var(--accent);color:var(--accent)}
.shop-ui .shop-chk[aria-pressed=true]::before{border-color:var(--accent);background:var(--accent)}
.shop-ui .shop-item-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.shop-ui .shop-quiet{color:var(--muted);text-align:center;padding:14px 0;margin:0}
`;
function ensureStyle(){if(typeof document==='undefined'||document.getElementById('shop-ui-css'))return;const s=document.createElement('style');s.id='shop-ui-css';s.textContent=CSS;document.head.append(s);}

// ── 방송 상황판의 기다리는 일 알림 한 줄(board-ui.js 의 boardNotice 약속) ──
// data = 상황판의 features.shop {todo:[{id,nickname,itemName,quantity,at,handled}]}. 기다리는 일이 없으면 null.
// 글자 그대로 넣는 한 문장(상황판이 escape 한다). 누르면 메뉴판 신청 화면이 열린다("했어요"는 그 화면에서).
export function boardNotice(data){
 const todo=Array.isArray(data?.todo)?data.todo:[],open=todo.filter(r=>r&&!r.handled).length;
 if(!open)return null;
 return{text:`메뉴판 신청 ${fmt(open)}건이 기다리고 있어요.`,page:'shop',action:'메뉴판 보기'};
}

// ── 방송 관리 페이지 ──
export async function render({root,api,escape=esc,head,toast=()=>{},isCurrent=()=>true,navigate}){
 ensureStyle();const e=escape;
 root.innerHTML=(head?head('메뉴판 신청'):`<h1>${e('메뉴판 신청')}</h1>`)+
  '<div class="shop-ui"><div id="shop-live"><section class="panel"><p class="shop-quiet">불러오는 중이에요.</p></section></div><section class="panel" id="shop-titles" hidden></section>'+
  '<section class="panel shop-bankline"><p class="shop-sub">메뉴판(파는 것·값)은 통장 화면에서 고쳐요.</p><button type="button" id="shop-bank">통장 메뉴판 열기</button></section></div>';
 headTip(root,'청취자가 통장 메뉴판에서 리액션(노래·성대모사·미션 등)을 사면 여기에 모여요. 해 줬으면 "했어요"를 눌러요.');
 const wrap=root.querySelector('.shop-ui');
 let live=null,timer=null,stopped=false,confirming='',painted='';
 const alive=()=>!stopped&&isCurrent()&&wrap.isConnected;
 const $=s=>wrap.querySelector(s);
 async function loadLive(){try{live=await api('f/shop/state');}catch(err){live={error:err.message};}}
 function paintLive(){
  const box=$('#shop-live');if(!box)return;
  if(live?.error){box.innerHTML=`<section class="panel"><p class="shop-quiet">${e(live.error)}</p></section>`;return;}
  const todo=live?.todo;
  if(Array.isArray(todo)){const open=todo.filter(r=>!r.handled),done=todo.filter(r=>r.handled).slice(0,5);
   box.innerHTML=`<section class="panel"><h2>오늘 메뉴판 신청 <span class="shop-count">${open.length}</span></h2>${open.length||done.length?`<ul class="shop-rows">${[...open,...done].map(r=>`<li class="${r.handled?'did':''}" data-id="${e(r.id)}"><div><div class="n">${e(r.nickname)} <span class="shop-pill on">${e(r.itemName)}${r.quantity>1?' ×'+e(r.quantity):''}</span></div><div class="c">${e(clock(r.at))} · ${lidHtml(r.tag,{escape:e})}</div></div><button type="button" class="shop-chk" aria-pressed="${r.handled?'true':'false'}" data-todo>했어요</button></li>`).join('')}</ul>`:'<p class="shop-quiet">오늘은 아직 없어요.</p>'}</section>`;}
  else box.innerHTML=`<section class="panel"><h2>메뉴판 신청</h2><p class="shop-quiet">${live?.running?'통장이 켜져 있을 때 보여요.':'방송을 켜고 봇이 들어가면 오늘 메뉴판 신청이 여기에 모여요.'}</p></section>`;
  for(const b of box.querySelectorAll('[data-todo]'))b.onclick=async()=>{const li=b.closest('li'),next=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(next));li.classList.toggle('did',next);try{await api('f/shop/todo',{id:li.dataset.id,done:next});await refresh(true);}catch(err){toast(err.message);b.setAttribute('aria-pressed',String(!next));li.classList.toggle('did',!next);}};
 }
 // 예전에 포인트 상점에서 산 칭호: 남아 있을 때만 보인다(인사 문구의 {칭호}로 들어간다). 지우면 포인트는 돌려주지 않는다.
 function paintTitles(){
  const box=$('#shop-titles'),rows=live?.titles||[];if(!box)return;
  box.hidden=!rows.length;if(box.hidden)return;
  box.innerHTML=`<h2>칭호를 가진 사람 <span class="shop-count">${rows.length}</span></h2><p class="calm-note">예전에 상점에서 칭호를 산 사람이에요. 인사 문구의 칭호 칸에 들어가요. 지우면 포인트는 돌려주지 않아요.</p><ul class="shop-rows">${rows.slice(0,100).map(r=>`<li data-tag="${e(r.tag)}"><div><div class="n">${e(r.nickname)} <span class="shop-pill on">${e(r.text)}</span></div><div class="c">${lidHtml(r.tag,{escape:e})}</div></div><div class="shop-acts">${confirming==='title:'+r.tag?'<button type="button" class="shop-danger" data-title="yes">정말 지우기</button><button type="button" data-title="no">취소</button>':'<button type="button" data-title="ask">지우기</button>'}</div></li>`).join('')}</ul>`;
  for(const b of box.querySelectorAll('[data-title]'))b.onclick=async()=>{const tag=b.closest('li').dataset.tag;if(b.dataset.title==='ask'){confirming='title:'+tag;paintTitles();return;}if(b.dataset.title==='no'){confirming='';paintTitles();return;}b.disabled=true;try{live=await api('f/shop/title',{tag});confirming='';toast('칭호를 지웠어요.');paintTitles();}catch(err){toast(err.message);b.disabled=false;}};
 }
 // 3초마다(화면이 보일 때만) 새로 그린다. 마우스가 목록 위에 있으면 줄이 움직이지 않게 다음 번으로 미룬다.
 async function refresh(force=false){
  clearTimeout(timer);if(!alive())return;
  if(force||!document.hidden){await loadLive();if(!alive())return;}
  const now=JSON.stringify(live);
  if(now!==painted&&(force||!$('#shop-live')?.matches(':hover'))){painted=now;paintLive();paintTitles();}
  timer=setTimeout(()=>refresh(),3000);
 }
 $('#shop-bank').onclick=()=>navigate?.('bank');
 await loadLive();
 if(!alive())return()=>{stopped=true;};
 painted=JSON.stringify(live);paintLive();paintTitles();timer=setTimeout(()=>refresh(),3000);
 return()=>{stopped=true;clearTimeout(timer);};
}
