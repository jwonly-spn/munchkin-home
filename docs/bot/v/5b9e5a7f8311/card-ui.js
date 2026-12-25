// 칸 창(card.html?key=<칸>, 2026-10-25 방송판 3단계 "칸 하나를 작은 창으로 꺼내 늘 위에"): 먼치킨 본체(desktop/card-window.cjs)가 연다.
// 상황판 화면(board-ui.js)을 그 칸 하나만(solo) 그린다 — 단추·두 번 누르기·새로 받기는 상황판과 같다. 위쪽 줄: 칸 이름 · 📌 늘 위(본체에 묻고 바꾼다).
import {render} from './board-ui.js';
import {cellName,isCell} from './board-scenes.js';
import {openListenerCard} from './feature-pages.js';
import {createToast,engineDownError} from './shell-search.js';

const $=s=>document.querySelector(s);
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>Number(v||0).toLocaleString('ko-KR');
const toast=createToast(()=>$('#toast'));
async function api(route,body){
 let r,data;
 try{r=await fetch('/api/bot/'+route,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});}catch{throw engineDownError();}
 try{data=await r.json();}catch{throw r.ok?Error('답을 읽지 못했어요. 다시 눌러 주세요.'):engineDownError();}
 if(!r.ok){const error=Error(data.error||'요청을 처리하지 못했어요.');Object.assign(error,{status:r.status,code:data.code});throw error;}
 return data;
}
// 칸 안의 '›'(그 화면 열기)는 칸 창에서 숨긴다. 기다리는 일 알림 등이 화면을 부르면 먼치킨 관리 창을 연다(열 수 있는 화면만).
const navigate=async page=>{try{await window.studioWindow?.openManager?.(page);}catch{try{await window.studioWindow?.openManager?.('home');}catch{}}};

// 화이트 갤러리 테마 층(2026-11-19): 봇 프로그램의 칸 창만 — 통합판·심사용 칸 창은 예전 그대로. 지난번 값(localStorage 'jun-program', manager.js 가 적는다)으로 먼저 입히고 build-info 로 바로잡는다.
function wgTheme(on){const body=document.body,link=document.querySelector('link[href="/bot/v/5b9e5a7f8311/wg-theme.css"]');if(on){body.dataset.program='bot';if(!link){const l=document.createElement('link');l.rel='stylesheet';l.href='/bot/v/5b9e5a7f8311/wg-theme.css';document.head.append(l);}}else{delete body.dataset.program;link?.remove();}}
try{if(localStorage.getItem('jun-program')==='bot')wgTheme(true);}catch{}
fetch('/api/build-info').then(r=>r.json()).then(info=>wgTheme(info?.features?.program==='bot')).catch(()=>{});

const key=new URLSearchParams(location.search).get('key');
if(!isCell(key)){$('#cw-root').innerHTML='<p class="muted" style="padding:16px">이 칸은 열 수 없어요. 창을 닫아 주세요.</p>';}
else{
 const name=cellName(key);document.title=`먼치킨 · ${name}`;$('#cw-title').textContent=name;
 // 📌 늘 위: 본체가 아는 지금 값을 받고, 누르면 바꾼다(칸마다 기억 — 다음에 이 칸 창을 열 때도 그대로)
 const pin=$('#cw-top'),bridge=window.studioWindow;
 const paint=on=>{pin.setAttribute('aria-pressed',String(on));pin.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="flex:none;vertical-align:-3px;margin-right:6px"><path d="M9 4h6l-1 6 3 3H7l3-3-1-6Zm3 9v7"/></svg>'+(on?'늘 위':'늘 위 꺼짐');pin.title=on?'다른 창 위에 늘 떠 있어요(누르면 꺼요)':'다른 창에 가려질 수 있어요(누르면 늘 위로)';};
 if(typeof bridge?.cardWindow==='function'){
  pin.hidden=false;
  bridge.cardWindow('status').then(s=>paint(s?.top===true)).catch(()=>{pin.hidden=true;});
  pin.onclick=async()=>{const next=pin.getAttribute('aria-pressed')!=='true';pin.disabled=true;try{const s=await bridge.cardWindow(next);paint(s?.top===true);toast(s?.top?'늘 위에 떠 있어요.':'늘 위를 껐어요.');}catch(e){toast(e?.message||'바꾸지 못했어요.');}finally{pin.disabled=false;}};
 }
 void render({root:$('#cw-root'),api,escape,num,toast,solo:key,isCurrent:()=>true,navigate,openListenerCard:opts=>openListenerCard({...opts,navigate})});
}
