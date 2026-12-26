// 먼치킨 가게 화면(2026-12-12 대격변 묶음 5 — 기획서 "먼치킨 가게 — DJ끼리 배치·테마·효과음 묶음을 나눠요". 무료 나눔).
// 엔진: /api/bot/f/mkshop/… (src/bot/features/mkshop.mjs). 모양: mkshop.css(이 화면이 처음 그릴 때 <link> 한 번).
// 흐름: 종류 탭 · 인기/새것 → 카드 [미리 보기](받기 전에 무엇이 바뀌는지) → [받기] → 5초 되돌리기 띠(undo-band.js) → 받은 뒤 [받기 전으로 되돌리기].
//  [신고]·[지우기]는 꾹 눌러 확인(calm-ui.js holdToConfirm — 빨강은 이 둘만). [올리기]는 실험실 '먼치킨 가게에 올리기'를 켰을 때만(labs.js) ·
//  먼치킨 회원만(2026-12-12 지원 님 "가게는 회원만 올리게 해"): 로그인 안 했으면 [올리기] 자리에 "회원만 올릴 수 있어요" + [로그인](서버 mk-shop 도 막는다). 받기·미리 보기는 누구나.
//  테마·배치는 화면 쪽 저장(localStorage)이라 이 화면이 직접 넣고, 되돌릴 때도 이 화면이 원래 값으로 돌려놓는다.
//  가게가 닫혀 있으면(서버 스위치 꺼짐·서버 없음) "먼치킨 가게는 곧 열려요." 한 줄만 — 예시 카드는 보여 주지 않는다.
//  예시 이름은 서버가 준 DJ 닉네임만 쓴다(이 화면이 지어내지 않음). 청취자 정보는 다루지 않는다.
import {laterToast} from './undo-band.js';
import {holdToConfirm} from './calm-ui.js';
import {labOn,onLabsChange} from './labs.js';
import {onPhone} from './where-saved.js';
import {readTheme,saveTheme,THEME_KEY,TEXT_SIZES,ROUNDS,SEASONS} from './desk-theme.js';
// 기다리는 글·실패 글(2026-12-12 사용성 점검 2번 — "불러오는 중이에요"가 15초 넘게 가다 끊겨 고장처럼 보였음 · 가게 답 기다리기는 shop-client SHOP_TIMEOUT_MS 15초)
export const SHOP_WAIT='먼치킨 가게에 연결하는 중이에요. 길어도 15초 안에 끝나요.';
// 실패 까닭: 쉬운 한국어 글이면 그대로(큰 글과 같은 말이면 빼고), 아니면 할 일 한 줄
export function shopFailHint(message){
 const m=String(message||'').replace(/^먼치킨 가게에 연결하지 못했어요\.\s*/,'').trim();
 return /[가-힣]/.test(m)&&!/[A-Za-z]{4,}/.test(m)?m:'인터넷 연결을 확인하고 [다시 해 보기]를 눌러 주세요.';
}
import {makeShareCode,readShareCode} from './desk-share.js';
import {readDock,writeDock,DOCK_KEY} from './desk-dock-store.js';
import {newSceneId,SCENE_MAX} from './board-scenes.js';

const CSS_ID='mkshop-css',NAME_KEY='jun-mkshop-name';
const esc0=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const KINDS=Object.freeze([['all','전체'],['theme','테마'],['layout','배치'],['sounds','효과음'],['flows','자동화'],['commands','내 명령어'],['starter','시작 세트']]);
const KIND_NAME=Object.fromEntries(KINDS);
const UP_KINDS=Object.freeze([['theme','테마'],['layout','배치'],['sounds','효과음'],['commands','내 명령어'],['flows','자동화']]);
// 먼치킨 모바일(휴대폰 방송 — 2026-12-12 지원 님 결정): 가게는 남기고 효과음 묶음만 뺀다(받기·올리기·탭·카드 — 방송에 소리를 틀 PC 가 없다)
export const PHONE_NO_KINDS=Object.freeze(['sounds']);
export const shopKinds=(list,phone=onPhone())=>phone?list.filter(([id])=>!PHONE_NO_KINDS.includes(id)):list;
export const shopItems=(items,phone=onPhone())=>phone?items.filter(it=>!PHONE_NO_KINDS.includes(it?.kind)):items;
const num=v=>Number(v||0).toLocaleString('ko-KR');
const kb=v=>{const n=Number(v||0);return n>=1048576?(n/1048576).toFixed(1)+'MB':Math.max(1,Math.round(n/1024))+'KB';};
function css(){
 if(typeof document==='undefined'||document.getElementById(CSS_ID))return;
 const l=document.createElement('link');l.id=CSS_ID;l.rel='stylesheet';l.href='/bot/v/e31317783c19/mkshop.css';document.head.append(l);
}
// 문장마다 줄을 나눠 보여 준다(사이트·앱 글 규칙)
const sentences=(s,escape)=>String(s||'').replace(/([.?!])\s+/g,'$1\n').split('\n').filter(Boolean).map(x=>`<span class="ms-line">${escape(x)}</span>`).join('');

// ── 화면 쪽 저장(테마·배치) 넣기와 되돌리기 ──
// → 되돌릴 때 쓸 원래 값 {theme?:raw, dock?:raw, board?:layout}
export async function applyClient(api,client){
 const undo={},done=[];
 if(client?.theme){undo.theme=localStorage.getItem(THEME_KEY);saveTheme({...readTheme(),...client.theme});done.push('테마');}
 if(client?.layout?.code){
  const got=readShareCode(client.layout.code);
  if(got.theme&&!client.theme){undo.theme??=localStorage.getItem(THEME_KEY);saveTheme({...readTheme(),...got.theme});done.push('테마');}
  if(got.dock){undo.dock=localStorage.getItem(DOCK_KEY);writeDock(got.dock);done.push('칸 나누기 판');}
  if(got.board){
   const r=await api('f/board/layout');const layout=r?.layout;
   if(layout&&Array.isArray(layout.scenes)){
    const room=SCENE_MAX-layout.scenes.length;
    if(room>0){undo.board=structuredClone(layout);const next=structuredClone(layout);for(const s of got.board.scenes.slice(0,room)){const id=newSceneId(next.scenes);next.scenes.push({id,name:(s.name+' (받음)').slice(0,20),cards:s.cards});}await api('f/board/layout',{layout:next});done.push('상황판 장면');}
    else done.push('상황판 장면은 자리가 가득 차(12개) 넣지 않았어요');
   }
  }
 }
 return{undo,done};
}
export async function undoClient(api,undo){
 if(!undo)return;
 const back=(key,raw)=>{try{if(raw===null)localStorage.removeItem(key);else localStorage.setItem(key,raw);}catch{}};
 if('theme' in undo){back(THEME_KEY,undo.theme);saveTheme(readTheme());}
 if('dock' in undo)back(DOCK_KEY,undo.dock);
 if(undo.board)await api('f/board/layout',{layout:undo.board});
}

export async function render({root,api,escape=esc0,head,toast=()=>{},isCurrent=()=>true}){
 css();
 let tab='all',sort='pop',page=0,view='shop',data=null,mine=null,busy=false,last=null;
 const alive=()=>isCurrent();
 // 회원인지(본체 계정 다리 account('status') 의 loggedIn) — 다리가 없으면(휴대폰 먼치킨·미리 보기) null 로 두고 예전처럼(올리기는 서버가 막는다)
 let member=null;
 const acct=()=>typeof window!=='undefined'&&typeof window.studioWindow?.account==='function'?window.studioWindow.account:null;
 async function checkMember(){const a=acct();if(!a)return;let v=null;try{const s=await a('status');if(s&&typeof s==='object'&&'loggedIn' in s)v=s.loggedIn===true;}catch{v=null;}if(v!==member){member=v;if(alive())paint();}}
 async function login(){const a=acct();if(!a)return;try{await a('login');void checkMember();toast('로그인 창을 열었어요. 로그인하면 바로 올릴 수 있어요.');}catch(e){toast(e.message);}}
 root.innerHTML=(head?head('먼치킨 가게'):'<h1>먼치킨 가게</h1>')+'<div class="ms" id="ms-box"><p class="ms-quiet" role="status">'+SHOP_WAIT+'</p></div>';
 const box=root.querySelector('#ms-box');
 const stopLabs=onLabsChange(()=>{if(alive())paint();else stopLabs();});
 function stop(){
  stopLabs();
  window.removeEventListener('jun-page',off);
  window.removeEventListener('jun-account',onAccount);
  window.removeEventListener('focus',onAccount);
 }
 function off(){if(!alive())stop();}
 window.addEventListener('jun-page',off);

 async function load(){
  try{data=await api(`f/mkshop/list?kind=${encodeURIComponent(tab)}&sort=${sort}&page=${page}`);}
  catch(e){data={open:false,why:'error',message:e.message,items:[]};}
  if(alive())paint();
 }
 async function loadMine(){
  try{mine=await api('f/mkshop/mine');}catch(e){mine={open:false,why:'error',message:e.message,items:[]};}
  if(alive())paint();
 }

 // ── 그리기 ──
 function closedHtml(d){
  if(d?.why==='offline'||d?.why==='error')return`<section class="ms-empty"><p class="ms-big">먼치킨 가게에 연결하지 못했어요.</p><p class="ms-quiet">${escape(shopFailHint(d.message))}</p><button type="button" class="ms-btn" data-reload>다시 해 보기</button></section>`;
  return`<section class="ms-empty"><p class="ms-big">먼치킨 가게는 곧 열려요.</p><p class="ms-quiet"><span class="ms-line">다른 DJ가 만든 테마·배치${onPhone()?'':'·효과음'}을 여기서 받을 수 있게 돼요.</span><span class="ms-line">열리면 따로 업데이트하지 않아도 바로 보여요.</span></p></section>`;
 }
 function cardHtml(it){
  const meta=[it.author?`<span>${escape(it.author)}</span>`:'',`<span>받은 수 ${num(it.downloads)}</span>`,`<span>좋아요 ${num(it.likes)}</span>`].filter(Boolean).join('<i aria-hidden="true">·</i>');
  return`<article class="ms-card" data-id="${escape(it.id)}">`
   +`<div class="ms-card-top"><span class="ms-kind">${escape(KIND_NAME[it.kind]||'묶음')}</span>${it.mine?'<span class="ms-kind mine">내가 올림</span>':''}</div>`
   +`<h3>${escape(it.title)}</h3>`+(it.note?`<p class="ms-note">${escape(it.note)}</p>`:'<p class="ms-note ms-none">설명이 없어요.</p>')
   +`<p class="ms-meta">${meta}</p>`
   +`<div class="ms-acts"><button type="button" class="ms-btn" data-ms-open>미리 보기</button>`
   +(it.mine?'':`<button type="button" class="ms-btn ghost" data-like aria-label="좋아요">좋아요</button><button type="button" class="ms-btn danger-text" data-report>신고</button>`)
   +'</div></article>';
 }
 function paint(){
  const canUp=labOn('shopUpload');
  const tabs=`<div class="ms-tabs calm-tabs" role="tablist" aria-label="묶음 종류">${shopKinds(KINDS).map(([id,l])=>`<button type="button" role="tab" data-tab="${id}" aria-selected="${view==='shop'&&tab===id}">${l}</button>`).join('')}</div>`;
  const tools=`<div class="ms-tools"><span class="ms-seg" role="group" aria-label="정렬">${[['pop','인기'],['new','새것']].map(([id,l])=>`<button type="button" data-sort="${id}" aria-pressed="${sort===id}">${l}</button>`).join('')}</span>`
   +`<span class="ms-gap"></span><button type="button" class="ms-btn ghost" data-mine aria-pressed="${view==='mine'}">내가 올린 것</button>`
   +(canUp?(member===false?'<span class="ms-member">회원만 올릴 수 있어요</span><button type="button" class="ms-btn ghost" data-login>로그인</button>':'<button type="button" class="ms-btn primary" data-up>올리기</button>'):'')+'</div>';
  let html='';
  if(last)html+=`<div class="ms-done" role="status"><span><b>'${escape(last.title)}'</b>을 받았어요.</span><button type="button" class="ms-btn ghost" data-undo>받기 전으로 되돌리기</button><button type="button" class="ms-x" data-hide aria-label="이 알림 닫기">닫기</button></div>`;
  if(view==='mine'){
   html+=`<div class="ms-bar"><button type="button" class="ms-btn ghost" data-back>← 가게로</button><b>내가 올린 것</b></div>`;
   if(!mine)html+='<p class="ms-quiet" role="status">'+SHOP_WAIT+'</p>';
   else if(mine.open===false)html+=closedHtml(mine);
   else if(!shopItems(mine.items).length)html+=`<section class="ms-empty"><p class="ms-big">아직 올린 묶음이 없어요.</p>${canUp?'':'<p class="ms-quiet">올리기는 설정 › 실험실에서 "먼치킨 가게에 올리기"를 켜면 생겨요.</p>'}</section>`;
   else html+=`<ul class="ms-mine">${shopItems(mine.items).map(it=>`<li data-id="${escape(it.id)}"><span class="ms-kind">${escape(KIND_NAME[it.kind]||'묶음')}</span><b>${escape(it.title)}</b><span class="ms-quiet">받은 수 ${num(it.downloads)} · 좋아요 ${num(it.likes)} · ${kb(it.size)}${it.status==='hidden'?' · 신고가 많아 숨겨졌어요':''}</span><button type="button" class="ms-btn danger-text" data-del>지우기</button></li>`).join('')}</ul>`;
   box.innerHTML=html;bind();return;
  }
  if(!data){box.innerHTML='<p class="ms-quiet" role="status">'+SHOP_WAIT+'</p>';return;}
  if(data.open===false){box.innerHTML=html+closedHtml(data);bind();return;}
  html+=tabs+tools;
  const items=shopItems(data.items);
  if(!items.length)html+=`<section class="ms-empty"><p class="ms-big">아직 올라온 ${tab==='all'?'':escape(KIND_NAME[tab])+' '}묶음이 없어요.</p>${canUp?'<p class="ms-quiet">내 것을 먼저 나눠 보세요.</p>':''}</section>`;
  else html+=`<div class="ms-grid">${items.map(cardHtml).join('')}</div>`;
  if(page>0||data.more)html+=`<div class="ms-pages">${page>0?'<button type="button" class="ms-btn ghost" data-page="-1">앞 쪽</button>':''}<span class="ms-quiet">${page+1}쪽</span>${data.more?'<button type="button" class="ms-btn ghost" data-page="1">다음 쪽</button>':''}</div>`;
  box.innerHTML=html;bind();
 }
 function bind(){
  const on=(sel,fn)=>box.querySelectorAll(sel).forEach(el=>el.addEventListener('click',e=>fn(el,e)));
  on('[data-reload]',()=>{if(view==='mine'){mine=null;paint();void loadMine();return;}data=null;paint();void load();});
  on('[data-tab]',el=>{tab=el.dataset.tab;page=0;view='shop';data=null;paint();void load();});
  on('[data-sort]',el=>{sort=el.dataset.sort;page=0;data=null;paint();void load();});
  on('[data-page]',el=>{page=Math.max(0,page+Number(el.dataset.page));data=null;paint();void load();});
  on('[data-mine]',()=>{view='mine';mine=null;paint();void loadMine();});
  on('[data-back]',()=>{view='shop';paint();});
  on('[data-up]',()=>openUpload());
  on('[data-login]',()=>void login());
  on('[data-hide]',()=>{last=null;paint();});
  on('[data-undo]',()=>void undoLast());
  on('[data-ms-open]',el=>openPreview(el.closest('[data-id]').dataset.id));
  on('[data-like]',async el=>{const id=el.closest('[data-id]').dataset.id;try{const r=await api('f/mkshop/like',{id});toast(r.already?'이미 좋아요를 눌렀어요.':'좋아요를 눌렀어요.');if(!r.already){el.disabled=true;el.textContent='좋아요 함';}}catch(e){toast(e.message);}});
  box.querySelectorAll('[data-report]').forEach(el=>holdToConfirm(el,async()=>{const id=el.closest('[data-id]').dataset.id;try{const r=await api('f/mkshop/report',{id,why:''});toast(r.already?'이미 신고했어요.':'신고했어요. 신고가 쌓이면 저절로 숨겨지고 운영자가 확인해요.');el.disabled=true;}catch(e){toast(e.message);}},{onShort:()=>toast('신고는 꾹 눌러 주세요.')}));
  box.querySelectorAll('[data-del]').forEach(el=>holdToConfirm(el,async()=>{const id=el.closest('[data-id]').dataset.id;try{await api('f/mkshop/del',{id});toast('지웠어요.');mine=null;paint();void loadMine();}catch(e){toast(e.message);}},{onShort:()=>toast('지우기는 꾹 눌러 주세요.')}));
 }

 // ── 미리 보기 → 받기 ──
 function dialog(title){
  const d=document.createElement('dialog');d.className='ask-dialog ms-dialog';d.setAttribute('aria-label',title);
  d.innerHTML=`<h2 class="ms-dtitle">${escape(title)}</h2><div class="ms-dbody"></div><div class="ms-dfoot"></div>`;
  d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();return d;
 }
 async function openPreview(id){
  const d=dialog('받기 전에 확인해요'),bodyEl=d.querySelector('.ms-dbody'),foot=d.querySelector('.ms-dfoot');
  bodyEl.innerHTML='<p class="ms-quiet">묶음을 받아 살펴보는 중이에요.</p>';
  foot.innerHTML='<button type="button" class="ms-btn ghost" data-close>닫기</button>';
  foot.querySelector('[data-close]').onclick=()=>d.close();
  let r;try{r=await api('f/mkshop/get',{id});}catch(e){bodyEl.innerHTML=`<p class="ms-bad">${escape(e.message)}</p>`;return;}
  if(!d.open)return;
  bodyEl.innerHTML=`<p class="ms-dsub"><span class="ms-kind">${escape(r.kindName||'묶음')}</span><b>${escape(r.bundle?.title)}</b></p>`
   +(r.bundle?.note?`<p class="ms-quiet">${sentences(r.bundle.note,escape)}</p>`:'')
   +`<p class="ms-label">받으면 이렇게 바뀌어요</p><ul class="ms-lines">${(r.lines||[]).map(l=>`<li>${escape(l)}</li>`).join('')}</ul>`
   +'<p class="ms-quiet ms-small"><span class="ms-line">받기 바로 전에 지금 설정을 저절로 백업해요.</span><span class="ms-line">받은 뒤에도 되돌릴 수 있어요.</span></p>';
  foot.innerHTML='<button type="button" class="ms-btn ghost" data-close>닫기</button><button type="button" class="ms-btn primary" data-take>받기</button>';
  foot.querySelector('[data-close]').onclick=()=>d.close();
  foot.querySelector('[data-take]').onclick=()=>{d.close();void take(id,r.bundle?.title||'묶음');};
  foot.querySelector('[data-take]').focus();
 }
 async function take(id,title){
  if(busy){toast('받는 중이에요. 잠시만 기다려 주세요.');return;}
  busy=true;
  try{
   await laterToast({label:`'${title}' 받기`,key:'mkshop:'+id,toast,run:async()=>{
    const r=await api('f/mkshop/apply',{id});
    let client={undo:{},done:[]};try{client=await applyClient(api,r.client);}catch(e){toast(e.message);}
    if(r.undo||Object.keys(client.undo).length){last={title,token:r.undo,client:client.undo};}
    window.dispatchEvent(new Event('jun-settings-saved'));
    if(r.backup&&!r.backup.ok&&r.undo)toast(r.backup.message);
    return r;
   },done:r=>(r.lines||[]).join(' ')});
  }finally{busy=false;}
  if(alive()){data=null;paint();void load();}
 }
 async function undoLast(){
  if(!last)return;
  const l=last;
  try{
   if(l.token)await api('f/mkshop/undo',{token:l.token});
   await undoClient(api,l.client);
   window.dispatchEvent(new Event('jun-settings-saved'));
   toast(`'${l.title}' 받기 전으로 되돌렸어요.`);last=null;paint();
  }catch(e){toast(e.message);}
 }

 // ── 올리기(실험실) ──
 async function openUpload(){
  if(!labOn('shopUpload'))return;
  if(member===false){toast('회원만 올릴 수 있어요. 먼치킨 계정으로 로그인해 주세요.');return;}
  const d=dialog('먼치킨 가게에 올리기'),bodyEl=d.querySelector('.ms-dbody'),foot=d.querySelector('.ms-dfoot');
  bodyEl.innerHTML='<p class="ms-quiet">내 설정을 불러오는 중이에요.</p>';
  let pick;try{pick=await api('f/mkshop/pick');}catch(e){bodyEl.innerHTML=`<p class="ms-bad">${escape(e.message)}</p>`;foot.innerHTML='<button type="button" class="ms-btn ghost" data-close>닫기</button>';foot.querySelector('[data-close]').onclick=()=>d.close();return;}
  if(pick.web){bodyEl.innerHTML='<p class="ms-quiet">먼치킨 모바일에서는 올리기를 하지 않아요. 먼치킨 BOT에서 올려 주세요.</p>';foot.innerHTML='<button type="button" class="ms-btn ghost" data-close>닫기</button>';foot.querySelector('[data-close]').onclick=()=>d.close();return;}
  let kind='theme';
  const savedName=(()=>{try{return localStorage.getItem(NAME_KEY)||'';}catch{return '';}})();
  function checks(list,key,label){
   if(!list.length)return`<p class="ms-quiet">${label}이 아직 없어요.</p>`;
   return`<div class="ms-checks">${list.map(x=>`<label class="ms-check"><input type="checkbox" data-pick="${key}" value="${escape(x.v)}"><span>${escape(x.t)}</span></label>`).join('')}</div>`;
  }
  function what(){
   if(kind==='theme'){const t=readTheme();return`<p class="ms-quiet">지금 쓰는 테마를 올려요.</p><p class="ms-swatch"><i style="background:${escape(t.accent)}"></i>강조색 ${escape(t.accent)} · 글자 ${escape(TEXT_SIZES.find(x=>x[0]===t.text)?.[1]||'보통')} · ${escape(ROUNDS.find(x=>x[0]===t.round)?.[1]||'보통')} 모서리${t.season?' · '+escape(SEASONS.find(x=>x.id===t.season)?.name||'')+' 테마':''}</p>`;}
   if(kind==='layout')return'<p class="ms-quiet">지금 상황판 장면과 칸 나누기 판을 배치 코드로 만들어 올려요. 창 자리(장면)는 넣지 않아요.</p>';
   if(kind==='commands')return checks(pick.commands.map(c=>({v:c.trigger,t:`${c.trigger}${c.sound?' 🔊':''} — ${c.response||'(소리만)'}`})),'commands','내 명령어');
   if(kind==='sounds')return checks(pick.sounds.map(s=>({v:s.id,t:`${s.name} (${s.cmd})`})),'sounds','효과음 상점 효과음');
   return checks(pick.flows.map(f=>({v:f.id,t:f.title})),'flows','자동화 카드');
  }
  function paintUp(){
   bodyEl.innerHTML=`<div class="ms-seg ms-upkinds" role="group" aria-label="올릴 것">${shopKinds(UP_KINDS).map(([id,l])=>`<button type="button" data-k="${id}" aria-pressed="${kind===id}">${l}</button>`).join('')}</div>`
    +`<div class="ms-what">${what()}</div>`
    +`<label class="ms-field"><span>제목</span><input data-title maxlength="40" placeholder="예: 봄밤 라디오 테마"></label>`
    +`<label class="ms-field"><span>설명(선택)</span><textarea data-note maxlength="200" rows="2" placeholder="어떤 방송에 어울리는지 짧게 적어요."></textarea></label>`
    +`<label class="ms-field"><span>올리는 이름(내 DJ 닉네임)</span><input data-name maxlength="30" value="${escape(savedName)}"></label>`
    +'<p class="ms-hint"><span class="ms-line">청취자 이름·고유닉은 제목·설명·명령어에 넣지 말아 주세요.</span><span class="ms-line">넣으면 올라가지 않아요.</span></p>'
    +'<div class="ms-out" aria-live="polite"></div>';
   bodyEl.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{kind=b.dataset.k;paintUp();});
  }
  async function gather(){
   const title=bodyEl.querySelector('[data-title]').value.trim(),note=bodyEl.querySelector('[data-note]').value.trim(),authorName=bodyEl.querySelector('[data-name]').value.trim();
   if(!title)throw Error('제목을 적어 주세요.');
   const b={kind,title,note,authorName};
   if(kind==='theme')b.theme=readTheme();
   if(kind==='layout'){let board=null;try{board=(await api('f/board/layout'))?.layout||null;}catch{}b.layoutCode=makeShareCode({board,dock:readDock()});}
   for(const k of ['commands','sounds','flows'])if(kind===k){b[k]=[...bodyEl.querySelectorAll(`[data-pick="${k}"]:checked`)].map(i=>i.value);if(!b[k].length)throw Error('올릴 것을 하나 이상 골라 주세요.');}
   try{localStorage.setItem(NAME_KEY,authorName);}catch{}
   return b;
  }
  paintUp();
  foot.innerHTML='<button type="button" class="ms-btn ghost" data-close>닫기</button><button type="button" class="ms-btn primary" data-send>올리기</button>';
  foot.querySelector('[data-close]').onclick=()=>d.close();
  const send=foot.querySelector('[data-send]');
  send.onclick=async()=>{
   const out=bodyEl.querySelector('.ms-out');
   try{send.disabled=true;out.textContent='올리는 중이에요.';const b=await gather();await api('f/mkshop/put',b);toast('올렸어요. 이제 다른 DJ도 받을 수 있어요.');d.close();if(view==='mine'){mine=null;void loadMine();}}
   catch(e){out.innerHTML=`<p class="ms-bad">${escape(e.message)}</p>`;void checkMember();}
   finally{send.disabled=false;}
  };
 }

 // 로그인·로그아웃하면(내 계정 창 jun-account) 창으로 돌아오면 다시 확인 — 이 화면이 닫힌 뒤에는 듣기를 푼다
 const onAccount=()=>{if(!alive()){stop();return;}void checkMember();};
 if(typeof window!=='undefined'){addEventListener('jun-account',onAccount);addEventListener('focus',onAccount);}
 void checkMember();
 paint();
 await load();
 return stop;
}
