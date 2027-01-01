// 경매 화면(방송 관리): 진행 중이면 큰 숫자(지금 최고가·남은 시간)와 [지금 끝내기], 아니면 새 경매 시작.
// 방송하면서 보는 화면이라 큰 글씨·적은 단추. 화면이 보일 때만 2초마다 새로 읽고, 남은 시간은 1초마다 줄인다.
// boardWidget(el,data,ctx): 방송 상황판의 "진행 중" 줄. 경매가 없으면 아무것도 그리지 않는다.
// ctx = {root,api,escape,num,head,toast,isCurrent,navigate,openListenerCard}
// 켜기·끄기는 화면 머리줄의 스위치 하나("경매 쓰기").
import {morph,switchHtml as headSwitchHtml,dockSwitch,restNote,RESUME_HTML,bindResume} from './board-kit.js';
import {foldHtml,tipHtml,wireCalm} from './calm-ui.js';
import {headTip} from './games-ui.js';
// 2026-11-07 화면 정리: 설명은 제목 옆 ⓘ, 경매 설정·지난 경매·명령어는 접는 칸(처음엔 닫힘), 긴 안내는 한 줄.
const STYLE_ID='auction-ui-style';
// 색은 프로그램 토큰(var(--…))만 쓴다(어두운 화면에서도 맞게).
export const AUCTION_CSS=`
.au-page{display:grid;gap:14px;max-width:980px;word-break:keep-all;overflow-wrap:break-word}
.au-page>div:empty{display:none}
.au-card{background:var(--surface,var(--paper));border:1px solid var(--line);border-radius:16px;padding:18px 20px;font-size:15px;color:var(--ink);min-width:0}
.au-top{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start}
.au-top>div:first-child{flex:1;min-width:220px}
.au-card h2{margin:6px 0 0;font-size:20px;font-weight:800;overflow-wrap:break-word;word-break:keep-all}
.au-sub{margin:4px 0 0;color:var(--muted);font-size:15px}
.au-btn{min-height:44px;padding:10px 18px;font-size:16px;font-weight:700;border-radius:11px;cursor:pointer}
.au-ghost{background:var(--soft);color:var(--ink);border:1px solid var(--line)}
.au-btn[disabled]{opacity:.5;cursor:not-allowed}
.au-nums{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:16px}
.au-num{background:var(--soft);border-radius:14px;padding:14px 16px;min-width:0}
.au-num span{display:block;font-size:15px;color:var(--muted);font-weight:600}
.au-num b{display:block;font-size:48px;font-weight:800;line-height:1.1;letter-spacing:-.02em;font-variant-numeric:tabular-nums;overflow-wrap:break-word;word-break:keep-all}
.au-num b small{font-size:20px;color:var(--muted);margin-left:4px}
.au-num em{display:block;font-style:normal;font-size:17px;font-weight:700;margin-top:4px;overflow-wrap:break-word;word-break:keep-all}
.au-pill{display:inline-flex;align-items:center;font-size:14px;font-weight:700;border-radius:999px;padding:3px 11px;background:var(--blue-soft,var(--soft));color:var(--accent);white-space:nowrap}
.au-pill.dim{background:var(--soft);color:var(--muted)}
.au-bids{list-style:none;margin:14px 0 0;padding:0}
.au-bids li{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:12px;align-items:center;padding:10px 4px;border-bottom:1px solid var(--line);font-size:16px}
.au-bids li:last-child{border-bottom:0}
.au-bids .n{font-weight:700;font-size:17px;overflow-wrap:break-word;word-break:keep-all;min-width:0}
.au-bids .a{font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
.au-bids li.old .n,.au-bids li.old .a{opacity:.55}
.au-field{display:grid;gap:6px;margin-top:16px;min-width:0;align-content:start}
.au-field label{font-weight:700;font-size:15px}
.au-page .au-field input:not([type=checkbox]){font:inherit;font-size:16px;padding:10px 12px;border:1px solid var(--field-line,var(--line));border-radius:10px;background:var(--surface,var(--paper));color:var(--ink);min-height:44px;width:100%;box-sizing:border-box}
.au-help{font-size:14px;color:var(--muted);margin:0}
.au-gap{margin-top:12px}
.au-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}
.au-cmdgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:0 14px}
@media(max-width:560px){.au-row,.au-nums{grid-template-columns:minmax(0,1fr)}.au-num b{font-size:40px}}
.au-card details:not(.calm-fold){margin-top:16px;border-top:1px solid var(--line);padding-top:12px}
.au-card details:not(.calm-fold)>summary{cursor:pointer;font-weight:700;color:var(--muted);font-size:15px}
.au-card details.calm-fold.plain{margin-top:10px}
.au-page>div>.calm-fold+.calm-fold{margin-top:8px}
.au-cmds{margin-top:16px;background:var(--soft);border-radius:14px;padding:14px 16px;font-size:15px}
.au-cmds code{font-family:inherit;font-weight:800;background:var(--surface,var(--paper));border:1px solid var(--line);border-radius:6px;padding:1px 7px;user-select:all}
.au-cmds ul{margin:8px 0 0;padding-left:1.1em}.au-cmds li+li{margin-top:5px}
.au-note{margin:12px 0 0;padding:10px 14px;border-radius:12px;background:var(--soft);font-size:15px}
.au-confirm{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;margin-top:14px;padding:12px 14px;border-radius:12px;background:var(--soft);border:1px solid var(--accent);font-size:16px;font-weight:600}
.au-confirm .au-q{flex:1 1 220px;min-width:0}
.au-foot{display:flex;flex-wrap:wrap;gap:10px 14px;margin-top:14px;align-items:center}
.au-list{list-style:none;margin:10px 0 0;padding:0}
.au-list li{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between;padding:10px 4px;border-bottom:1px solid var(--line);font-size:16px}
.au-list li:last-child{border-bottom:0}
.au-check{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:14px;font-size:15px;font-weight:600}
.au-check input{width:20px;height:20px}
/* 상황판 "진행 중" 칸: 좁으면 줄을 바꾸되 낱말·금액은 끊지 않는다. 테두리·바탕은 상황판 칸(.jb-run) 한 겹만 */
.au-run{word-break:keep-all;overflow-wrap:break-word;display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;min-width:0;background:var(--surface,var(--paper));border:1px solid var(--line);border-radius:14px;padding:12px 16px;color:var(--ink)}
.jb-run-in>.au-run{border:0;border-radius:0;background:transparent;padding:0;min-height:0;flex:1 1 auto;flex-wrap:nowrap;cursor:pointer}
.au-run .k{font-size:14px;color:var(--muted);font-weight:700;white-space:nowrap}
.au-run .v{font-size:16px;font-weight:800;min-width:0;flex:1 1 12em;overflow-wrap:break-word;word-break:keep-all}
.jb-run-in .au-run .v{flex:1 1 auto;display:flex;align-items:baseline;gap:5px;white-space:nowrap;overflow:hidden}
.jb-run-in .au-run .au-item{flex:0 1 auto;min-width:1.5em;overflow:hidden;text-overflow:ellipsis}
.jb-run-in .au-run .au-amt,.jb-run-in .au-run .v small,.jb-run-in .au-run .au-left{flex:none;white-space:nowrap}
.au-run .au-amt{white-space:nowrap;font-variant-numeric:tabular-nums}
.au-run .v small{font-size:14px;font-weight:600;color:var(--muted);margin-left:4px}
.au-run .au-left{font-size:14px;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}
.au-note.jf-rest{display:flex}
.au-link{border:0;background:transparent;color:var(--accent);font:inherit;font-weight:700;cursor:pointer;padding:4px 6px;min-height:40px}
.au-run .au-link.au-link{background:transparent;border:0;color:var(--accent)}
.au-newbar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:14px 0 0}
.au-newbar[hidden]{display:none}
@media (prefers-reduced-motion:no-preference){.au-bids li.in{animation:au-in .35s ease-out}@keyframes au-in{from{opacity:0;transform:translateY(-6px)}}}
`;
export function ensureStyle(doc=globalThis.document){if(!doc?.head||doc.getElementById(STYLE_ID))return;const s=doc.createElement('style');s.id=STYLE_ID;s.textContent=AUCTION_CSS;doc.head.append(s);}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('ko-KR');
const when=t=>t?new Date(t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'';
export function leftText(ms){const s=Math.max(0,Math.ceil(Number(ms||0)/1000));if(s<60)return `${s}초`;const m=Math.floor(s/60),r=s%60;return r?`${m}분 ${r}초`:`${m}분`;}
export function clockText(ms){const s=Math.max(0,Math.ceil(Number(ms||0)/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;}
export const BID_STATE={high:'최고',won:'낙찰',refunding:'돌려주는 중',queued:'돌려주는 중',refunded:'돌려줌',problem:'확인 필요'};
// 아직 끝내지 못한 포인트 처리 안내(돌려주기·확인 중인 입찰·낙찰 확정). 없으면 빈 글
export function waitingText(w={}){
 const parts=[];if(w.refunds)parts.push(`돌려줄 포인트 ${fmt(w.refunds)}건`);if(w.pending)parts.push(`확인 중인 입찰 ${fmt(w.pending)}건`);if(w.commits)parts.push(`낙찰 포인트 확정 ${fmt(w.commits)}건`);
 const head=parts.length?`아직 마치지 못한 포인트 처리가 있어요 · ${parts.join(' · ')}. 통장이 켜져 있으면 1분마다 자동으로 다시 해요.`:'';
 const tail=w.problems?`${head?' ':''}여러 번 실패한 것이 ${fmt(w.problems)}건 있어요. 통장 거래 내역을 확인해 주세요.`:'';
 return head+tail;
}

// 상황판 "진행 중" 줄 한 칸(경매가 없으면 빈 글)
// 금액(1,250포인트)은 한 덩어리(au-amt)로 두어 "1,250포인 / 트"처럼 끊기지 않게 한다
export function widgetHtml(data){
 if(!data?.active)return '';
 const price=data.amount!=null?`<span class="au-amt">${fmt(data.amount)}포인트</span><small>${esc(data.nickname)}님</small>`:'<small>아직 입찰이 없어요</small>';
 // 남은 시간: 2분 넘게 남았으면 분까지만(칸이 좁고, 3초마다 글자가 바뀌지 않게), 그보다 적으면 초까지
 const ms=Number(data.leftMs)||0,left=data.status==='interrupted'?'멈춤':data.status==='settling'?'정리 중':`남은 ${ms>=120000?`${Math.ceil(ms/60000)}분`:leftText(ms)}`;
 return `<div class="run au-run" role="button" tabindex="0" title="경매 화면 열기" data-au-open><span class="k">경매</span><span class="v"><span class="au-item">${esc(data.item)}</span> · ${price}</span><span class="au-left">${left}</span></div>`;
}
// 새 경매 칸에 보일 값: 적던 값(typed)이 있으면 그대로, 없으면 지난 경매 → 설정 기본값
export function idleValues(typed,last={},settings={}){
 if(typed)return{...typed};
 const l=last||{},s=settings||{};
 return{item:l.item||'',startPrice:l.startPrice??s.startPrice,durationMin:l.durationMin??s.durationMin,minStep:l.minStep??s.minStep,extendSec:l.extendSec??s.extendSec};
}
// 저장하지 않은 변경 알리기(방송 관리 창의 changed·saved): 칸(area)마다 고친 것을 모아, 처음 고칠 때 changed(), 모두 저장하거나 버리면 saved().
export function unsavedEdits(changed,saved){const on=new Set();return{mark(area='form'){const first=!on.size;on.add(area);if(first&&typeof changed==='function')changed();},clear(area){const had=on.size;if(area===undefined)on.clear();else on.delete(area);if(had&&!on.size&&typeof saved==='function')saved();},has:area=>area===undefined?on.size>0:on.has(area)};}
// 화면 머리줄의 켜기·끄기 스위치(누르면 바로 저장된다). 모든 봇 기능 화면이 같은 모양(board-kit.js).
export function switchHtml(on){return headSwitchHtml('경매 쓰기',on,{attrs:'data-au-switch',hint:'끄면 채팅의 경매 명령어(입찰 포함)에 답하지 않아요. 누르면 바로 저장돼요.'});}
// 같은 것을 다시 받으면 칸을 건드리지 않고, 최고가·남은 시간만 바뀌면 글자만 고친다.
export function boardWidget(el,data,ctx={}){
 if(!el)return false;ensureStyle(el.ownerDocument);
 const html=widgetHtml(data);
 if(!html){el.innerHTML='';el._jbHtml='';el.hidden=true;return false;}
 el.hidden=false;morph(el,html);
 const open=el.querySelector?.('[data-au-open]');
 if(open&&typeof ctx.navigate==='function'){const go=()=>ctx.navigate('auction');open.onclick=go;open.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}};}
 return true;
}

// 켜기·끄기(채팅 명령어)는 누르면 바로 저장한다. 새 경매 칸은 [경매 시작], "경매 설정"은 [설정 저장]을 눌러야 저장한다.
// changed·saved: 방송 관리 창이 넘겨 주면 저장하지 않은 변경을 알린다(다른 화면으로 갈 때 묻게).
export async function render({root,api,escape=esc,head,toast=()=>{},isCurrent=()=>true,changed,saved}){
 const doc=root.ownerDocument||globalThis.document;ensureStyle(doc);
 let cmdsKey='';
 let data=null,mode='',liveKey='',offset=0,timer=null,clock=null,closed=false,confirm='',custom=[],histKey='',seenIds=new Set(),onoffKey='';
 // 설정 칸: 불러온 판(revision·groupRevisions)과 그때 값. 적는 중(cfgDirty)이 아니면 설정이 바뀔 때 다시 그린다.
 let cfgDoc=null,cfgSeen='',cfgDirty=false;
 // 고친 칸: 'new' = 새 경매 칸, 'cfg' = 경매 설정 칸
 const edits=unsavedEdits(changed,saved);
 root.innerHTML=(head?head('경매'):'<h1>경매</h1>')
  +'<div class="au-page"><div id="au-onoff"></div><div id="au-main"><section class="au-card"><p class="au-sub">불러오는 중이에요…</p></section></div><div id="au-deliver"></div><div id="au-config"></div><div id="au-history"></div><div id="au-cmds"></div></div>';
 headTip(root,'청취자가 포인트로 입찰해요. 포인트는 게임·이벤트 보상으로 모이고, 통장 스푼과 따로예요. 더 높은 입찰이 나오면 앞사람 포인트는 바로 돌려줘요.');
 const $=s=>root.querySelector(s),alive=()=>!closed&&isCurrent()&&root.isConnected!==false;
 bindResume($('#au-main'),{api,toast,after:()=>refresh({force:true})});
 $('#au-main')?.addEventListener?.('input',e=>{if(mode==='idle'&&e.target?.closest?.('[aria-label="새 경매"]'))edits.mark('new');});
 const serverNow=()=>Date.now()+offset;
 const stop=()=>{closed=true;clearTimeout(timer);clearInterval(clock);};
 async function loadCustom(){try{custom=((await api('rewards/custom')).rows||[]).filter(r=>String(r.id||'').startsWith('reward:auction:'));}catch{custom=[];}}
 async function refresh({force=false}={}){
  let d;try{d=await api('f/auction');}catch(e){if(!data){$('#au-main').innerHTML=`<section class="au-card"><p class="au-note">${escape(e.message)}</p></section>`;}return;}
  if(!alive())return;
  offset=(Number(d.now)||Date.now())-Date.now();data=d;
  const hk=JSON.stringify([d.history?.[0]?.id||'',d.history?.length||0]);if(force||hk!==histKey){histKey=hk;await loadCustom();if(!alive())return;paintDeliver();}
  paintOnOff();paintMain(force);paintHistory();paintCmds();
  if(!cfgDoc||(!cfgDirty&&JSON.stringify(d.settings||{})!==cfgSeen))await showConfig();
 }
 // 맨 위 켜기·끄기: 저장된 설정에서 켜짐만 바꿔 바로 저장한다(새 경매 칸·설정 칸에 적던 것은 그대로 둔다)
 function paintOnOff(){
  const on=data?.settings?.enabled!==false,box=$('#au-onoff');if(!box||onoffKey===String(on))return;onoffKey=String(on);
  box.innerHTML=switchHtml(on);
  const sw=box.querySelector('.jf-switch');dockSwitch(root,sw);
  const b=sw?.querySelector('[data-au-switch]');if(b)b.onclick=()=>void saveSwitch(b,on);
 }
 async function saveSwitch(b,on){
  b.disabled=true;
  try{
   if(!cfgDoc)await showConfig();
   const r=await api('settings',{group:'auctionSettings',value:{...(cfgDoc?.values||data?.settings||{}),enabled:!on},revision:cfgDoc?.revision,groupRevisions:cfgDoc?.groupRevisions});
   // 적던 설정 칸을 나중에 저장할 때 판이 맞도록 판 번호와 켜짐 값을 함께 고친다
   if(cfgDoc){cfgDoc.revision=r?.revision??cfgDoc.revision;cfgDoc.groupRevisions=r?.groupRevisions??cfgDoc.groupRevisions;cfgDoc.values={...cfgDoc.values,enabled:!on};}
   toast(on?'경매를 껐어요. 채팅 명령어에 답하지 않고 입찰도 받지 않아요.':'경매를 켰어요.');
  }catch(err){
   if(/다른 곳에서 변경/.test(String(err?.message||''))){toast('다른 곳에서 경매 설정이 바뀌었어요. 최신 설정을 다시 불러왔어요. 한 번 더 눌러 주세요.');if(!cfgDirty)cfgDoc=null;}
   else toast(err?.message||'저장하지 못했어요.');
  }
  if(b.isConnected)b.disabled=false;
  if(alive())await refresh();
 }
 async function showConfig(){
  let s;try{s=await api('settings');}catch{return;}
  if(!alive())return;
  cfgDoc={revision:s.revision,groupRevisions:s.groupRevisions,values:{...(s.defaults?.auctionSettings||data?.settings||{}),...(s.settings?.auctionSettings||{})}};
  paintConfig();
 }
 // 실패하면 적던 칸은 그대로 둔다(강제로 다시 그리지 않는다)
 async function act(fn,ok){let good=false;try{await fn();good=true;if(ok)toast(ok);}catch(e){toast(e.message);}confirm='';await refresh({force:good});}

 // 진행 중인 경매 카드: 모양(경매·상태·확인 칸·최고가가 있는지)이 바뀔 때만 새로 그리고, 나머지는 숫자·글만 고친다.
 // 마우스가 입찰 목록 위에 있으면 목록만 그대로 두고(새 입찰 n개 안내), 큰 숫자·남은 시간·확인 문구는 늘 고친다.
 function paintMain(force){
  const c=data.current;
  // 경매가 시작되면 새 경매 칸이 닫힌다(적던 것은 사라진다)
  if(c){if(mode==='idle')edits.clear('new');const shape=liveShape(c);if(force||mode!=='live'||shape!==liveKey)paintLive();else updateLive();}
  else if(force||mode!=='idle')paintIdle();
  else updateReady();
 }
 const liveShape=c=>JSON.stringify([c.id,c.status,confirm,!!c.high]);
 const bidId=b=>b.at+':'+b.tag;
 function bidRows(list){return list.map(b=>{const isNew=!seenIds.has(bidId(b));return `<li class="${b.state==='high'||b.state==='won'?'':'old'}${isNew&&seenIds.size?' in':''}"><span class="n">${escape(b.nickname||'(지운 기록)')}</span><span class="a">${fmt(b.amount)}포인트</span><span class="au-pill${b.state==='high'||b.state==='won'?'':' dim'}">${escape(BID_STATE[b.state]||'')}</span></li>`;}).join('');}
 function bidsHtml(c,open=false){const shown=c.bids.slice(0,8),rest=c.bids.slice(8);
  return (shown.length?`<ul class="au-bids" aria-label="입찰">${bidRows(shown)}</ul>`:'')+(rest.length?`<details${open?' open':''}><summary>입찰 모두 보기 (${fmt(c.bids.length)})</summary><ul class="au-bids">${bidRows(rest)}</ul></details>`:'');}
 const highHtml=c=>c.high?`${fmt(c.high.amount)}<small>포인트</small>`:'—';
 const whoText=c=>c.high?`${c.high.nickname||'(지운 기록)'}님`:'아직 입찰이 없어요';
 const metaText=c=>`입찰 ${fmt(c.bidCount)}번 · 다음은 ${fmt(c.next)}포인트부터`;
 const endQuestion=c=>c.high?`${c.high.nickname||'(지운 기록)'}님에게 ${fmt(c.high.amount)}포인트로 낙찰할까요?`:'아직 입찰이 없어요. 경매를 마칠까요?';
 function paintLive(){
  mode='live';const c=data.current,cm=data.commands||{},open=c.status==='open'||c.status==='interrupted',box=$('#au-main');liveKey=liveShape(c);
  const pill=c.status==='interrupted'?'<span class="au-pill dim">멈춤</span>':c.status==='settling'?'<span class="au-pill dim">정리 중</span>':'<span class="au-pill">진행 중</span>';
  const left=c.status==='open'?`<b data-au-end="${Number(c.endAt)||0}">${clockText(c.endAt-serverNow())}</b>`:`<b>${c.status==='interrupted'?clockText(c.leftMs):'—'}</b>`;
  const wasOpen=!!box.querySelector('[data-au-bidbox] details')?.open;
  box.innerHTML=`<section class="au-card" aria-label="진행 중인 경매">
   <div class="au-top"><div>${pill}<h2>${escape(c.item)}</h2><p class="au-sub">${fmt(c.startPrice)}포인트부터 · ${fmt(c.minStep)}포인트씩 올려요${c.by?` · 연 사람 ${escape(c.by)}`:''}</p></div>
    ${open?'<button type="button" class="primary au-btn" data-au="end-ask">지금 끝내기</button>':''}</div>
   ${confirm==='end'&&open?`<div class="au-confirm" role="group" aria-label="끝내기 확인"><span class="au-q" data-au-q>${escape(endQuestion(c))}</span><button type="button" class="primary au-btn" data-au="end">${c.high?'낙찰하기':'마치기'}</button><button type="button" class="au-btn au-ghost" data-au="no">아니요</button></div>`:''}
   <div class="au-nums"><div class="au-num"><span>지금 최고가</span><b data-au-high>${highHtml(c)}</b><em data-au-who>${escape(whoText(c))}</em></div>
    <div class="au-num"><span>남은 시간</span>${left}<em data-au-meta>${escape(metaText(c))}</em></div></div>
   ${c.status==='interrupted'?`<p class="au-note jf-rest"><span>봇이 멈춰 있어요. 10분 안에 다시 켜면 남은 시간부터 이어서 해요. 그보다 늦거나 방송이 끝나면 취소하고 포인트를 돌려줘요.</span>${RESUME_HTML}</p>`:''}
   ${c.status==='settling'?'<p class="au-note">낙찰 포인트를 통장에 확정하고 있어요. 통장이 꺼져 있으면 켜졌을 때 마저 해요.</p>':''}
   <div data-au-bidbox data-key="${escape(bidsKey(c))}">${bidsHtml(c,wasOpen)}</div>
   <p class="au-newbar" data-au-newbar hidden><span class="au-pill">새 입찰 <span data-au-newn>0</span>개</span><span class="au-help">마우스를 목록 밖으로 옮기면 보여요.</span></p>
   <div class="au-foot">${open?'<button type="button" class="au-btn au-ghost" data-au="cancel-ask">경매 취소</button>':''}<span class="au-help">청취자: <b>${escape(cm.bid||'!입찰')} 금액</b> · ${c.extendSec?`마감 ${c.extendSec}초 안에 입찰이 들어오면 남은 시간이 다시 ${c.extendSec}초가 돼요.`:'시간은 늘어나지 않아요.'}</span></div>
   ${confirm==='cancel'&&open?`<div class="au-confirm" role="group" aria-label="취소 확인"><span class="au-q">취소하면 낙찰자 없이 끝나고, 건 포인트는 모두 돌려줘요.</span><button type="button" class="primary au-btn" data-au="cancel">취소하기</button><button type="button" class="au-btn au-ghost" data-au="no">아니요</button></div>`:''}
  </section>`;
  seenIds=new Set(c.bids.map(bidId));
  const bidbox=box.querySelector('[data-au-bidbox]');if(bidbox)bidbox.onmouseleave=()=>{if(alive()&&mode==='live'&&data?.current)paintBids(data.current);};
  wire(box);
 }
 // 숫자·글만 고친다(단추는 그대로라 누르던 단추가 사라지지 않는다)
 function updateLive(){
  const c=data.current,box=$('#au-main'),set=(sel,fn)=>{const el=box.querySelector(sel);if(el)fn(el);};
  set('[data-au-high]',el=>{el.innerHTML=highHtml(c);});
  set('[data-au-who]',el=>{el.textContent=whoText(c);});
  set('[data-au-meta]',el=>{el.textContent=metaText(c);});
  set('[data-au-q]',el=>{el.textContent=endQuestion(c);});
  if(c.status==='open')set('[data-au-end]',el=>{el.dataset.auEnd=String(Number(c.endAt)||0);el.textContent=clockText(c.endAt-serverNow());});
  paintBids(c);
 }
 function paintBids(c){
  const box=$('#au-main'),bidbox=box.querySelector('[data-au-bidbox]'),bar=box.querySelector('[data-au-newbar]');if(!bidbox)return;
  const fresh=c.bids.filter(b=>!seenIds.has(bidId(b))).length;
  if(bidbox.matches?.(':hover')&&bidbox.children.length){if(bar){bar.hidden=!fresh;const n=bar.querySelector('[data-au-newn]');if(n)n.textContent=fmt(fresh);}return;}
  if(bar)bar.hidden=true;
  // 목록이 바뀌었을 때만 다시 그린다(새 줄은 살짝 나타난다)
  const key=bidsKey(c);
  if(bidbox.dataset.key!==key){bidbox.innerHTML=bidsHtml(c,!!bidbox.querySelector('details')?.open);bidbox.dataset.key=key;}
  seenIds=new Set(c.bids.map(bidId));
 }
 function bidsKey(c){return JSON.stringify(c.bids.map(b=>[bidId(b),b.nickname,b.amount,b.state]));}
 // 다시 그릴 때(설정 저장·다시 해 보기 뒤) 새 경매 칸에 적던 값과 "더 자세히" 열림은 그대로 둔다
 const IDLE_FIELDS=[['item','#au-item'],['startPrice','#au-price'],['durationMin','#au-min'],['minStep','#au-step'],['extendSec','#au-ext']];
 function typedIdle(){if(mode!=='idle'||!edits.has('new')||!$('#au-item'))return null;return Object.fromEntries(IDLE_FIELDS.map(([k,id])=>[k,$(id)?.value??'']));}
 function paintIdle(){
  const typed=typedIdle(),open=mode==='idle'&&!!$('#au-main details')?.open;
  mode='idle';liveKey='';const d=data,cm=d.commands||{};
  const v=idleValues(typed,d.last,d.settings);
  const h=d.history?.[0],recent=h&&serverNow()-(Number(h.endedAt)||0)<10*60000;
  const result=!recent?'':h.status==='ended'&&h.winner?`<p class="au-note">방금 끝난 경매 · <b>${escape(h.item)}</b> → ${escape(h.winner.nickname||'(지운 기록)')}님 ${fmt(h.winner.amount)}포인트. 아래 "낙찰 물건 전달"에서 챙겨 주세요.</p>`
   :`<p class="au-note">방금 끝난 경매 · <b>${escape(h.item)}</b> · ${h.status==='ended'?'입찰한 사람이 없었어요.':escape(h.reason||'취소했어요.')}</p>`;
  $('#au-main').innerHTML=`<section class="au-card" aria-label="새 경매">
   <div class="au-top"><div><h2>새 경매 ${tipHtml('물건을 정하고 시작하면 봇이 채팅에 알리고 입찰을 받아요.','새 경매 설명')}</h2></div><button type="button" class="primary au-btn" id="au-start">경매 시작</button></div>
   <p class="au-note" id="au-ready" hidden></p>${result}
   <div class="au-field"><label for="au-item">물건 ${tipHtml('노래·사연 읽기처럼 방송 속 보상으로 정해 주세요. 현금·스푼·상품권·실물은 올릴 수 없어요.','물건 설명')}</label><input id="au-item" maxlength="40" placeholder="예: 신청곡 먼저 불러 주기" value="${escape(v.item)}"></div>
   <div class="au-row"><div class="au-field"><label for="au-price">시작가 (포인트)</label><input id="au-price" type="number" min="1" step="1" inputmode="numeric" value="${escape(v.startPrice)}"></div>
    <div class="au-field"><label for="au-min">시간 (분, 최대 30분)</label><input id="au-min" type="number" min="1" max="30" step="1" inputmode="numeric" value="${escape(v.durationMin)}"></div></div>
   <details class="calm-fold plain"${open?' open':''}><summary>더 자세히 (최소 올림 · 마감 연장)</summary><div class="au-row">
    <div class="au-field"><label for="au-step">한 번에 올릴 최소 포인트</label><input id="au-step" type="number" min="1" step="1" inputmode="numeric" value="${escape(v.minStep)}"></div>
    <div class="au-field"><label for="au-ext">마감 직전 입찰 때 늘릴 시간 (초)</label><input id="au-ext" type="number" min="0" max="120" step="1" inputmode="numeric" value="${escape(v.extendSec)}"><p class="au-help">남은 시간이 이보다 짧을 때 입찰이 들어오면 남은 시간을 이만큼으로 늘려요. 0이면 늘리지 않아요.</p></div></div></details>
   <p class="calm-note">포인트는 현금·스푼·물건으로 바꿀 수 없고, 청취자끼리 주고받을 수 없어요. 방송이 경매보다 먼저 끝나면 취소하고 모두 돌려줘요.</p>
  </section>`;
  updateReady();
  $('#au-start').onclick=async e=>{
   const item=$('#au-item').value.trim();if(!item){toast('물건을 적어 주세요.');$('#au-item').focus();return;}
   e.currentTarget.disabled=true;
   await act(()=>api('f/auction/start',{item,startPrice:Number($('#au-price').value),durationMin:Number($('#au-min').value),minStep:Number($('#au-step').value),extendSec:Number($('#au-ext').value)}),'경매를 시작했어요. 봇이 채팅에 알렸어요.');
  };
 }
 function updateReady(){
  const r=data?.ready||{},el=$('#au-ready'),btn=$('#au-start');if(!el||!btn)return;
  // 봇이 쉬고 있으면(방송 중에 멈춘 것이면 [봇 다시 켜기]와 함께) 그 말을, 통장이 꺼져 있으면 그 말을 적는다
  const rest=!r.running?restNote():null,msg=rest?`${rest.text} 봇이 켜져 있어야 경매를 시작할 수 있어요.`:!r.bank?'통장을 켜야 경매를 시작할 수 있어요.':'';
  const html=msg?`<span>${escape(msg)}</span>${rest?.resume?RESUME_HTML:''}`:'';
  if(el.dataset.html!==html){el.dataset.html=html;el.innerHTML=html;el.classList.toggle('jf-rest',!!rest?.resume);}
  el.hidden=!msg;btn.disabled=!!msg;
 }
 function paintDeliver(){
  const box=$('#au-deliver'),rows=custom.filter(r=>!r.done).slice(0,30);
  if(!rows.length){box.innerHTML='';return;}
  box.innerHTML=`<section class="au-card"><h2>낙찰 물건 전달 <span class="au-pill">${rows.length}</span></h2><p class="au-sub">봇은 채팅으로 안내만 해요. 전했으면 "전달함"을 눌러 주세요.</p>
   <ul class="au-list">${rows.map(r=>`<li><span><b>${escape(r.nickname||'(지운 기록)')}</b> · ${escape(r.text)} <span class="au-help">${escape(when(r.at))}</span></span><button type="button" class="au-btn au-ghost" data-done="${escape(r.id)}">전달함</button></li>`).join('')}</ul></section>`;
  for(const b of box.querySelectorAll('[data-done]'))b.onclick=async()=>{b.disabled=true;try{await api('rewards/custom',{id:b.dataset.done,done:true});toast('전달함으로 표시했어요.');}catch(e){toast(e.message);}await loadCustom();if(alive())paintDeliver();};
 }
 // 청취자가 쓰는 명령어(맨 아래 접는 칸): 명령어 이름이 바뀔 때만 다시 그린다
 function paintCmds(){
  const cm=data?.commands||{},box=$('#au-cmds'),key=JSON.stringify(cm);if(!box||key===cmdsKey)return;cmdsKey=key;
  box.innerHTML=foldHtml('청취자가 쓰는 명령어',`<div class="cg-cmds"><ul>
    <li><code>${escape(cm.bid)} 금액</code> 입찰해요. 더 높은 입찰이 나오면 건 포인트를 돌려받아요.</li>
    <li><code>${escape(cm.status)}</code> 지금 경매를 봐요.</li>
    <li>DJ·매니저: <code>${escape(cm.start)} [시작가] [분] 물건</code> · <code>${escape(cm.end)}</code> · <code>${escape(cm.cancel)}</code></li></ul></div>`,{key:'auction-cmds',plain:true});wireCalm(box);
 }
 function paintHistory(){
  const d=data,box=$('#au-history'),w=d.waiting||{};
  const key=JSON.stringify([d.history,w]);if(box.dataset.key===key)return;box.dataset.key=key;
  const note=waitingText(w),wait=note?`<section class="au-card"><p class="au-note">${escape(note)}</p><div class="au-foot"><button type="button" class="au-btn au-ghost" data-au="retry">지금 다시 해 보기</button></div></section>`:'';
  const rows=(d.history||[]).map(h=>`<li><span>${escape(when(h.endedAt))} · <b>${escape(h.item)}</b></span><span>${h.status==='ended'?(h.winner?`<span class="au-pill">낙찰</span> ${escape(h.winner.nickname||'(지운 기록)')} · ${fmt(h.winner.amount)}포인트`:'<span class="au-pill dim">입찰 없음</span>'):`<span class="au-pill dim">취소</span> ${escape(h.reason||'')}`}${h.rewardError?` <span class="au-help">전달 목록에 넣지 못했어요</span>`:''}</span></li>`).join('');
  const open=box.querySelector('details')?.open?' open':'';
  box.innerHTML=wait+(rows?`<details class="calm-fold plain"${open}><summary>지난 경매 ${d.history.length}개</summary><ul class="au-list">${rows}</ul><p class="calm-note">낙찰자 이름은 7일 뒤 지워지고 물건·금액만 남아요.</p></details>`:'');
  wire(box);
 }
 // 설정 칸: 불러온 값으로 그리고, 저장할 때 그때의 판(revision)을 보낸다 → 그 사이 다른 곳에서 바뀌었으면 서버가 거절한다.
 function paintConfig(){
  const s=cfgDoc?.values||data?.settings||{},box=$('#au-config'),wasOpen=!!box.querySelector('details')?.open;
  cfgSeen=JSON.stringify(data?.settings||{});cfgDirty=false;edits.clear('cfg');
  const cmdField=([k,label])=>`<div class="au-field"><label for="cf-${k}">${label}</label><input id="cf-${k}" maxlength="20" value="${escape(s[k])}"></div>`;
  const numField=([k,label,min,max])=>`<div class="au-field"><label for="cf-${k}">${label}</label><input id="cf-${k}" type="number" min="${min}"${max?` max="${max}"`:''} step="1" inputmode="numeric" value="${escape(s[k])}"></div>`;
  box.innerHTML=`<details class="calm-fold" data-calm-key="auction-settings"${wasOpen?' open':''}><summary><span><i class="ui-gear" aria-hidden="true"></i>경매 설정</span><span class="calm-sub">명령어 · 한도 · 채팅으로 시작할 때 기본값</span></summary><div class="calm-fold-body">
   <div class="au-cmdgrid">${[['bidCmd','입찰'],['statusCmd','경매 보기'],['startCmd','시작 (DJ·매니저)'],['endCmd','끝내기 (DJ·매니저)'],['cancelCmd','취소 (DJ·매니저)']].map(cmdField).join('')}</div>
   <div class="au-row">${[['maxBid','한 번에 걸 수 있는 최고 포인트',1],['startPrice','시작가 (포인트)',1],['durationMin','시간 (분)',1,30],['minStep','최소 올림 (포인트)',1],['extendSec','마감 직전 연장 (초)',0,120]].map(numField).join('')}</div>
   <label class="au-check"><input type="checkbox" id="cf-minuteNotice"${s.minuteNotice!==false?' checked':''}> 1분 남았을 때 채팅에 알리기</label>
   <div class="au-foot"><button type="button" class="primary au-btn" id="cf-save">저장</button></div></div></details>`;
  wireCalm(box);
  box.oninput=box.onchange=()=>{cfgDirty=true;edits.mark('cfg');};
  // 단추는 먼저 잡아 둔다(기다린 뒤에는 e.currentTarget 이 비어 있다)
  const btn=$('#cf-save');
  btn.onclick=async()=>{
   // 켜짐은 맨 위 단추가 따로 바로 저장한다 → 지금 값(cfgDoc.values: 그 단추가 고친 켜짐까지) 그대로
   const value={...(cfgDoc?.values||s),minuteNotice:$('#cf-minuteNotice').checked};
   for(const k of ['bidCmd','statusCmd','startCmd','endCmd','cancelCmd'])value[k]=$('#cf-'+k).value.trim();
   for(const k of ['maxBid','startPrice','durationMin','minStep','extendSec'])value[k]=Number($('#cf-'+k).value);
   btn.disabled=true;let reload=false;
   try{await api('settings',{group:'auctionSettings',value,revision:cfgDoc?.revision,groupRevisions:cfgDoc?.groupRevisions});toast('경매 설정을 저장했어요.');reload=true;}
   catch(err){
    // 다른 곳(다른 창·콘텐츠 바꾸기)에서 먼저 바뀌었다: 최신 설정을 다시 불러와 보여 준다. 그 밖의 오류는 적은 값을 그대로 둔다.
    if(/다른 곳에서 변경/.test(String(err?.message||''))){toast('다른 곳에서 경매 설정이 바뀌었어요. 최신 설정을 다시 불러왔어요. 확인한 뒤 다시 저장해 주세요.');reload=true;}
    else toast(err?.message||'저장하지 못했어요.');
   }
   btn.disabled=false;if(!alive())return;
   // 저장한 값은 서버가 고친 모양(예: 입찰 → !입찰)으로 다시 그린다
   if(reload){cfgDoc=null;cfgDirty=false;await refresh({force:true});}
  };
 }
 function wire(box){
  for(const b of box.querySelectorAll('[data-au]'))b.onclick=()=>{
   const what=b.dataset.au;
   if(what==='end-ask'||what==='cancel-ask'){confirm=what.slice(0,-4);paintLive();return;}
   if(what==='no'){confirm='';paintLive();return;}
   b.disabled=true;
   if(what==='end')return act(()=>api('f/auction/end',{}),'경매를 마쳤어요.');
   if(what==='cancel')return act(()=>api('f/auction/cancel',{}),'경매를 취소했어요. 건 포인트는 돌려줘요.');
   if(what==='retry')return act(()=>api('f/auction/retry',{}),'다시 해 봤어요.');
  };
 }
 const loop=async()=>{timer=null;if(!alive())return stop();if(doc?.visibilityState!=='hidden')await refresh();if(alive())timer=setTimeout(loop,2000);else stop();};
 clock=setInterval(()=>{if(!alive())return stop();for(const el of root.querySelectorAll('[data-au-end]'))el.textContent=clockText(Number(el.dataset.auEnd)-serverNow());},1000);
 await refresh({force:true});
 if(alive())timer=setTimeout(loop,2000);else stop();
 return stop;
}
