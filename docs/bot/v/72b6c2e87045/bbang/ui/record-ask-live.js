// 방송 중 !기록찾기 신청 알림(2026-12-22 지원 님 "그리고 방송 도중에 !기록찾기 들어오면 방송중인 화면에 기록찾기 신청이 왔습니다 하고 떠서 누르면 바로 할 수 있게 만들어").
//  방송 화면 채팅 칸 위에 한 줄로 떠요. 누르면 방송 화면을 떠나지 않고 작은 창에서 신청한 사람과 찾은 옛 기록을 보고 바로 이어요.
//  새 폴링은 없어요: 셸이 1초마다 읽는 봇 상태(recordAsks — !기록찾기 신청·취소 때마다 오르는 번호)가 바뀐 때만 목록(pending)을 받아요(3초에 한 번까지).
//  본인 확인 전이라 DJ가 누르기 전에는 잇지 않아요. 소리는 내지 않고 이 본 창에만 그려요(작은 창이 열리면 시청 화면 미리보기는 숨어요 — live.js viewer).
//  연결은 '청취자 기록 확인' 창과 같은 요청(merge)만 써요. 합치는 규칙은 엔진(bbang-import·bbang-records)이 정해요.
import {api} from '../api.js';
import {ico} from '../icons.js';
import {$,dialog,esc} from './common.js';

const number=n=>Number(n).toLocaleString('ko-KR');
const name=p=>(p?.nickname||'이름 없음')+(p?.tag?' @'+p.tag:'');
// 옛 기록(먼치킨 봇) 한 줄에 보일 것: 통장 · 포인트 · 애청지수 등(import.js 의 대기 목록과 같은 순서).
const rights=r=>[r.balance!=null&&number(r.balance)+'스푼',r.points!=null&&number(r.points)+'포인트',
 r.lotto!=null&&'복권 '+number(r.lotto)+'장',r.level!=null&&'애청지수 레벨 '+number(r.level),r.tickets!=null&&'룰렛권 '+number(r.tickets)+'장',
 r.keeps>0&&'룰렛 킵 '+number(r.keeps)+'개'].filter(Boolean).join(' · ')||'남은 기록 없음';
const recordName=r=>(r.nickname||'이름 없음')+' @'+r.tag+(r.botNumber&&r.botNumber!==r.tag?' · '+r.botNumber:'');
// 목록에서 바로 고를 수 있는 짝(엔진 selectedPairs 와 같은 조건) — 같은 묶음 연결로 보내요.
const paired=(r,to)=>r.selectable&&r.matches[0]?.number===to||r.pickable&&r.matches.some(m=>m.number===to&&!m.assigned);
// 직접 찾아 이을 수 있는 옛 기록: 아직 아무와도 안 이은 공식 기록만(권한·두 장부 줄은 '청취자 기록 확인' 창에서 확인).
const open=r=>r.official&&!r.manager&&r.reasons?.person==='unlinked'&&!r.number&&!r.sides;

const shown=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';

function style(){
 if(document.getElementById('recordAskStyle'))return;
 const link=document.createElement('link');
 link.id='recordAskStyle';link.rel='stylesheet';link.href=new URL('./record-ask-live.css',import.meta.url).href;
 document.head.append(link);
}

// floating: 방송 화면이 아닌 곳에 있을 때 아래 가운데에 뜨는 알림(shell.js). 방송 화면의 한 줄이 보이면 숨어요.
// 셸이 상태를 읽을 때마다 부른다: 방송마다 하나만 띄우고, 방송이 끝나거나 계정이 바뀌면 치운다.
let floatKey=null,float=null;
export function syncAsks(ctx){
 const {state,bot}=ctx,b=state?.broadcast,on=ctx.connected&&b?.state==='streaming'&&b.liveId&&bot?.accountId;
 const key=on?bot.accountId+':'+b.liveId:null;
 // 상태를 잠깐 못 읽은 것은 방송이 끝난 것이 아니다.
 if(key===floatKey||!key&&!ctx.connected&&b?.state==='streaming')return;
 float?.dispose();float=null;floatKey=key;
 if(!key)return;
 const accountId=bot.accountId;
 float=mountRecordAsks({root:document.body,current:()=>ctx},{liveId:b.liveId,accountId,floating:true,
  canAct:()=>ctx.connected&&ctx.state.broadcast.state==='streaming'&&ctx.bot.accountId===accountId});
}

export function mountRecordAsks(ctx,{liveId,accountId,canAct,floating=false}){
 style();
 const band=document.createElement('button');
 band.id=floating?'recordAskFloat':'recordAsk';band.type='button';band.hidden=true;
 if(floating)document.body.append(band);else $('.chatHead',ctx.root)?.after(band);
 // 방송 화면의 한 줄이 정말 보일 때만 비켜요. 휴대폰 홈은 채팅 화면을 지우지 않고 숨겨만 둬서, 줄이 있는지만 보면 어디에도 안 떠요.
 //  줄 자신은 신청이 없으면 숨으니 줄이 놓인 자리(#chat)로 봐요.
 const covered=()=>{
  const place=floating&&document.querySelector('#chat #recordAsk')?.parentElement;
  return !!place&&shown(place);
 };
 const key='jun.bbang.record-ask.'+accountId+'.'+liveId;
 // who: 창에서 보고 있는 청취자 번호. 순번이 아니라 번호로 기억해야 앞사람이 빠져도 다른 사람에게 잇지 않아요.
 let rows=[],asks=[],askSeen=0,askAt=0,last=0,retry=0,loading=false,linking=false,box=null,who=null,searching=false,query='';
 // hits: 지금 보이는 검색 결과. finds: 봇은 신청과 짝인 기록만 보내니 찾을 때 엔진에 물어요(무무는 모든 옛 기록을 받아 둬서 여기서 찾아요).
 let hits=[],finds=false,findAt=0,findTimer=0;
 const seen=new Set();
 try{for(const n of JSON.parse(sessionStorage.getItem(key))||[])seen.add(n);}catch{/* 처음 보는 방송이에요. */}
 const remember=()=>{try{sessionStorage.setItem(key,JSON.stringify([...seen]));}catch{/* 저장 못 해도 이번 화면에서는 같아요. */}};
 const live=()=>canAct()&&ctx.current().state.broadcast.liveId===liveId;
 async function call(action,data={}){
  const result=await api('/api/live-records?account='+accountId+'&action='+action,data);
  if(result.phase==='saving')throw Error('기록을 저장하고 있어요. 잠시 뒤 다시 눌러 주세요.');
  return result;
 }
 async function load(){
  loading=true;last=Date.now();
  try{
   const pending=await call('pending');
   if(!band.isConnected)return;
   rows=pending.rows||[];finds=pending.finds===true;askSeen=Number(pending.asks)||0;askAt=Date.now();
   // 먼저 신청한 사람이 앞에 와요. 이었거나(저절로 이은 것 포함) 취소한 사람은 빠져요.
   const order=new Map(asks.map((p,i)=>[p.number,i]));
   asks=(pending.visitors||[]).filter(p=>p.requested).sort((a,b)=>(order.get(a.number)??1e9)-(order.get(b.number)??1e9));
   // 빠진 사람은 '본 신청'에서도 지워요. 취소했다가 다시 신청하면 새 신청으로 강조해요.
   for(const n of [...seen])if(!asks.some(p=>p.number===n))seen.delete(n);
   remember();paintBand();
   if(box?.open)refreshBox();
  }catch{retry=Date.now()+10000;}
  finally{loading=false;}
 }
 function paintBand(){
  band.hidden=!asks.length||!live()||covered();
  if(band.hidden)return;
  if(!floating&&band.parentElement&&shown(band.parentElement))document.getElementById('recordAskFloat')?.setAttribute('hidden','');
  band.classList.toggle('fresh',asks.some(p=>!seen.has(p.number)));
  band.innerHTML=ico('Bell')+'<span class="grow">기록찾기 신청이 왔어요<b>'+esc(asks.length===1?name(asks[0]):number(asks.length)+'명')+'</b></span><small>눌러서 잇기</small>';
  band.title='본인 확인 전이에요. 눌러서 같은 사람인지 보고 이어 주세요.';
 }
 const optionsFor=p=>rows.filter(r=>open(r)&&paired(r,p.number));
 const current=()=>asks.find(p=>p.number===who);
 const record=r=>`<div class="askRecord"><div class="grow"><b>${esc(recordName(r))}</b><small>${esc(rights(r))}</small></div>`;
 // 검색 결과는 검색어를 적은 뒤에만, 늘 연한 [이 기록 잇기]로 보여요(찾은 기록이 아니라서 잘못 누르지 않게).
 function paintFound(){
  if(!$('.askFound',box))return;
  const q=query.trim().toLowerCase(),turn=++findAt;
  clearTimeout(findTimer);
  if(!finds||!q){showFound(q?rows.filter(open).filter(r=>[r.nickname,r.tag,'@'+r.tag,r.botNumber].some(v=>String(v||'').toLowerCase().includes(q))).slice(0,6):[],q?'찾는 기록이 없어요.':'예전 닉네임이나 고유닉을 적으면 여기에 나와요.');return;}
  // 글을 치는 동안에는 묻지 않고, 멈추면 한 번 물어요. 늦게 온 옛 답은 버려요.
  if(!hits.length)showFound([],'찾고 있어요.');
  findTimer=setTimeout(async()=>{
   let found=[],empty='찾는 기록이 없어요.';
   try{found=(await call('pending',{find:q})).found||[];}catch(error){empty=error.message;}
   if(turn===findAt)showFound(found,empty);
  },300);
 }
 function showFound(found,empty){
  hits=found;
  const list=$('.askFound',box);
  if(list)list.innerHTML=hits.map((r,i)=>record(r)+`<button class="soft" data-hit="${i}">이 기록 잇기</button></div>`).join('')||'<p class="askHint">'+esc(empty)+'</p>';
 }
 // 목록을 다시 받았을 때: 보던 사람이 그대로이고 검색칸에서 글을 치는 중이면 칸은 두고 결과·순번만 바꿔요(한글 조합이 풀리지 않게).
 function refreshBox(){
  const p=current();
  if(p&&searching&&document.activeElement===$('.askSearch input',box)){
   const turn=$('.askTurn',box);if(turn)turn.textContent=number(asks.indexOf(p)+1)+' / '+number(asks.length)+'명';
   paintFound();return;
  }
  const before=who;
  paintBox();
  // 보던 사람이 빠졌으면 다른 사람이 소리 없이 올라오지 않게 알려요.
  if(before!=null&&!asks.some(p=>p.number===before)){
   const status=$('.askStatus',box);if(status)status.textContent='보던 신청이 취소되었거나 이미 이어졌어요.'+(asks.length?' 다음 신청을 보여 드려요.':'');
  }
 }
 function paintBox(){
  const body=$('.askBody',box);
  if(!body)return;
  if(!asks.length){
   who=null;
   body.innerHTML='<p class="askDone">기다리는 신청이 없어요.</p><p role="status" class="askStatus"></p><div class="buttons row"><button class="primary" data-do="close">닫기</button></div>';
   return;
  }
  let p=current();
  if(!p){p=asks[0];searching=false;query='';}
  who=p.number;
  hits=[];
  const options=optionsFor(p),finding=searching||!options.length;
  body.innerHTML=`${asks.length>1?`<p class="askTurn">${number(asks.indexOf(p)+1)} / ${number(asks.length)}명</p>`:''}
   <div class="askWho"><small>신청한 청취자</small><b>${esc(name(p))}</b><span>본인 확인 전이에요. 같은 사람이 맞는지 보고 이어 주세요.</span></div>
   ${!finding?`<h3>${options.length===1?'찾은 옛 기록':'찾은 옛 기록 '+number(options.length)+'개 · 맞는 기록을 눌러 주세요'}</h3>
    <div class="askList">${options.map(r=>record(r)+`<button class="${options.length===1?'primary':'soft'}" data-link="${rows.indexOf(r)}">${options.length===1?'바로 잇기':'이 기록 잇기'}</button></div>`).join('')}</div>
    <button class="plain askOther" data-do="search">다른 기록 찾기</button>`:
   `<h3>${options.length?'다른 기록 찾기':'찾은 옛 기록이 없어요'}</h3>
    <label class="row field askSearch">${ico('Search')}<input type="search" placeholder="예전 닉네임, 고유닉" aria-label="옛 기록 찾기"></label>
    <div class="askList askFound"></div>
    ${options.length?'<button class="plain askOther" data-do="found">찾은 기록으로 돌아가기</button>':''}`}
   <p role="status" class="askStatus"></p>
   ${asks.length>1?'<div class="buttons row"><button class="soft" data-do="next">다음 신청 보기</button></div>':''}`;
  const search=$('.askSearch input',body);
  if(search){search.value=query;search.oninput=()=>{query=search.value;paintFound();};paintFound();}
 }
 async function link(r){
  const p=current(),status=$('.askStatus',box),body=$('.askBody',box),close=$('button[aria-label="닫기"]',box);
  if(linking||!r||!p||!live())return;
  linking=true;body.inert=true;if(close)close.disabled=true;status.textContent='기록을 잇고 있어요.';
  let message;
  try{
   const result=paired(r,p.number)?await call('merge',{generation:r.generation,pairs:[{candidate:r.candidate,to:p.number}]}):
    await call('merge',{candidate:r.candidate,generation:r.generation,to:p.number,choices:{}});
   if(result.reopenRequired)message='기록은 저장했지만 다시 열지 못했어요. 앱을 다시 켜서 저장된 기록을 확인해 주세요.';
   else{message=name(p)+' 님 기록을 이었어요.';searching=false;query='';}
  }catch(error){message=error.message;}
  finally{linking=false;if(close)close.disabled=false;}
  // 성공해도 실패해도 목록을 다시 받아요(실패한 옛 목록으로 같은 단추가 계속 실패하지 않게). 알림 글은 그 뒤에 남겨요.
  await load();
  if(box?.open){paintBox();$('.askBody',box).inert=false;const s=$('.askStatus',box);if(s)s.textContent=message;}
 }
 function openBox(){
  if(box?.open||!live())return;
  for(const p of asks)seen.add(p.number);
  remember();paintBand();
  who=asks[0]?.number??null;searching=false;query='';
  box=dialog('기록찾기 신청','<div class="askBody"></div>','recordAskBox');
  // 잇는 중에는 닫지 않아요(결과를 DJ가 꼭 보게).
  box.oncancel=e=>{if(linking)e.preventDefault();};
  box.onclick=e=>{
   const target=e.target.closest('button');
   if(!target||linking)return;
   if(target.dataset.link!=null)void link(rows[Number(target.dataset.link)]);
   else if(target.dataset.hit!=null)void link(hits[Number(target.dataset.hit)]);
   else if(target.dataset.do==='next'){const i=asks.findIndex(p=>p.number===who);who=asks[(i+1)%asks.length]?.number??null;searching=false;query='';paintBox();}
   else if(target.dataset.do==='search'){searching=true;paintBox();$('.askSearch input',box)?.focus();}
   else if(target.dataset.do==='found'){searching=false;query='';paintBox();}
   else if(target.dataset.do==='close')box.close();
  };
  box.addEventListener('close',()=>{box=null;clearTimeout(findTimer);findAt++;},{once:true});
  paintBox();
 }
 band.onclick=openBox;
 // 셸 상태는 화면을 연 때의 사본이라 새 값은 ctx.current() 로 읽어요. 이 화면을 떠나면(줄이 문서에서 빠지면) 멈춰요.
 const watch=setInterval(()=>{
  if(!band.isConnected){clearInterval(watch);if(!linking)box?.close();return;}
  const now=ctx.current(),count=now.bot?.recordAsks;
  if(!live()){band.hidden=true;if(!linking)box?.close();return;}
  if(covered()){band.hidden=true;return;}
  if(band.hidden&&asks.length)paintBand();
  // 아직 한 번도 못 받았으면(앱을 다시 켜 번호가 0부터 다시 셀 때 등) 번호와 상관없이 받아요.
  if(!loading&&!linking&&Date.now()>=retry&&Date.now()-last>=3000&&(!askAt||Number.isInteger(count)&&count!==askSeen&&now.stateAt>askAt))void load();
 },1000);
 // 화면을 열 때 목록을 한 번 받아요(12/22 — 방송 중 앱을 다시 켜면 이미 와 있던 신청이 안 뜨던 것). 그 뒤 변경은 위 번호로 받아요.
 if(live()&&!covered())void load();
 return {dispose(){clearInterval(watch);box?.close();band.remove();}};
}
