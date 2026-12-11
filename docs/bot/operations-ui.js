import {flushPreferences} from './ui-preferences.js';
import {lidHtml,jlOf,recordTagOf} from './listener-id.js';
// 위쪽 도구 창(대화 상자): 봇이 한 일 · 명령어 찾기 · 백업 · 통장 거래 내역 · 방송 종료 요약 · 청취자 기록 · 룰렛 확률 모의.
// 모습은 tools.css(처음 열 때 한 번 붙인다). 방송 관리 창의 다른 조각은 window.junApp 으로만 부른다(없어도 그대로 돈다).
const TITLES={health:'봇이 한 일',commands:'명령어 찾기',backups:'백업',ledger:'통장 거래 내역',reports:'방송 종료 요약',person:'청취자 기록',probability:'룰렛 확률 모의 확인'};
const NARROW=new Set(['commands','backups','health','reports','probability']);
const KINDS={gift:'후원',message:'채팅',join:'입장',like:'하트','paid-heart':'하트지원',leave:'퇴장',follow:'팔로우'};
const STEPS={live:'방송 기록',ledger:'방송 기록',activity:'애청지수',command:'명령어',bank:'통장',greeting:'인사',sync:'팬페이지'};
const RESULTS={done:'끝',pending:'기다리는 중','identity-pending':'청취자 확인 중',review:'확인 필요'};
const PERMISSIONS={all:'누구나',manager:'DJ·매니저',dj:'DJ','기능별 권한':''};
const app=()=>typeof window!=='undefined'&&window.junApp?window.junApp:null;
// 봇 프로그램(먼치킨)인가. 통합판·모를 때는 false.
const botProgram=()=>app()?.program==='bot';

// ---------- 봇이 한 일 ----------
// 확인이 필요한 사건: 문제 글이 남았거나 "확인 필요"로 멈춘 것.
export const eventProblem=r=>Boolean(r&&(r.problem||r.status==='review'));
// 맨 위 한 줄 판정. level: ok | warn
export function healthVerdict(health={},events=[]){
 const problems=events.filter(eventProblem).length,failed=Number(health?.sendFailed)||0,waiting=events.filter(r=>r&&!eventProblem(r)&&r.status&&r.status!=='done').length;
 if(problems)return{level:'warn',text:`확인할 것이 ${problems}건 있어요.`};
 if(failed)return{level:'warn',text:`채팅에 올리지 못한 답이 ${failed}개 있어요.`};
 return{level:'ok',text:waiting?`놓친 것이 없어요. 지금 처리 중인 것이 ${waiting}건 있어요.`:'놓친 것이 없어요.'};
}
// 사건 하나에서 봇이 한 일: "방송 기록 ✓ · 애청지수 ✓ · 명령어 하는 중". 건너뛴 단계(늦게 처리한 사건의 답·인사 — 2026-10-11)는 "건너뜀".
export function stepText(steps){
 return Object.entries(steps&&typeof steps==='object'?steps:{}).map(([key,value])=>(STEPS[key]||key)+(value==='done'?' ✓':value==='skipped'?' 건너뜀':' 하는 중')).join(' · ');
}

// ---------- 명령어 찾기 ----------
// 명령어가 속한 기능(엔진 이름) → 방송 관리 화면 이름. 열 화면이 없으면 null.
const COMMAND_PAGES={thanks:'thanklist',guard:'people',letters:'album'},BOT_HIDDEN=new Set(['sync','phonebot']);
export function commandPage(page,{program}={}){
 if(typeof page!=='string'||!page||page==='catchmind')return null;
 const key=COMMAND_PAGES[page]||page;
 return program==='bot'&&BOT_HIDDEN.has(key)?null:key;
}
// 관리·점검에 쓰는 명령(지급·회수·연결 검사·예전 이름 맡아 두기): 평소에는 접어 두고, 찾을 때는 함께 찾는다.
// 권한 말은 "DJ·매니저"로 통일했다(2026-10-19, 예전 "관리자 전용") → "DJ·매니저 전용"이 붙은 명령이 접히는 명령이다. 옛 글도 같이 알아본다.
export const adminCommand=r=>r?.permission==='호환 이름 예약'||/DJ·매니저 전용|관리자|연결 검사|진단|재시도|수동 확인|대기 확인|동기화|이전 선택 방식/.test(String(r?.preview||''));
// 보여 줄 명령: 봇 프로그램이 송출 프로그램과 이어 쓰지 않으면 캐치마인드 명령은 뺀다(겹친 이름으로 알릴 때만 남긴다).
export function commandRows(commands,{program,studioLink=false,conflicts=[]}={}){
 const rows=Array.isArray(commands)?commands:[];
 if(program!=='bot'||studioLink)return rows;
 return rows.filter(r=>r.page!=='catchmind'||conflicts.includes(r.name));
}
export function commandMatches(r,query){
 const q=String(query||'').trim().toLowerCase().replace(/^!/,'');
 return !q||[r.name,r.source,r.preview].join(' ').toLowerCase().includes(q);
}
const permissionText=p=>{const text=String(p??'');return Object.hasOwn(PERMISSIONS,text)?PERMISSIONS[text]:text.replace(/^전체/,'누구나');};

function ensureStyle(){
 if(typeof document==='undefined'||!document.head||typeof document.getElementById!=='function'||document.getElementById('tools-css'))return;
 const link=document.createElement('link');link.id='tools-css';link.rel='stylesheet';link.href='/bot/tools.css';document.head.append(link);
}
// 되돌릴 수 없는 단추는 두 번 누른다: 처음 누르면 글이 바뀌고(arm), 6초 안에 한 번 더 눌러야 한다(isArmed).
const isArmed=button=>{const at=Number(button.dataset.armed||0);return at>0&&Date.now()-at<6000;};
function disarm(button){
 if(button.dataset.label!==undefined){button.textContent=button.dataset.label;delete button.dataset.label;}
 delete button.dataset.armed;button.classList?.remove('ops-armed');
}
function arm(button,again){
 if(button.dataset.label===undefined)button.dataset.label=button.textContent;
 button.dataset.armed=String(Date.now());button.textContent=again;button.classList?.add('ops-armed');
 setTimeout(()=>{if(button.dataset.armed&&!isArmed(button))disarm(button);},6100);
}

// fileApi(2026-11-30 압축 백업 .munchkin): send(route,파일) = 파일 그대로 올리기 · save(route,값) = 파일(Blob) 그대로 받기. 화면 틀(manager.js)이 준다.
export function operationsUI({api,fileApi,escape:e,num,toast}){
 let dialog;
 const statusLabel=s=>({pending:'확인 중',completed:'완료',failed:'적용 실패',failed_refunded:'실패 후 환불',refunded:'환불 완료',duplicate:'이미 처리됨',done:'완료'})[s]||s||'';
 const time=v=>v?new Date(v).toLocaleString('ko-KR'):'아직 없음';
 // 짧은 시각: 오늘이면 시·분·초만, 아니면 날짜와 시·분
 const clock=v=>{if(!v)return'—';const d=new Date(v);if(Number.isNaN(d.getTime()))return'—';return d.toDateString()===new Date().toDateString()?d.toLocaleTimeString('ko-KR'):d.toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'});};
 const day=v=>{const d=new Date(v);if(Number.isNaN(d.getTime()))return'';return d.toLocaleString('ko-KR',{...(d.getFullYear()===new Date().getFullYear()?{}:{year:'numeric'}),month:'long',day:'numeric',hour:'numeric',minute:'2-digit'});};
 const size=bytes=>{const mb=Number(bytes)/1024/1024;return mb>0?(mb>=0.1?mb.toFixed(1):'0.1')+'MB':'';};
 function open(kind){ensureStyle();dialog?.remove();const current=document.createElement('dialog');dialog=current;current.className='operations-dialog ops-'+kind+(NARROW.has(kind)?' ops-narrow':'');current.innerHTML=`<div class="panel-head ops-head"><h2>${TITLES[kind]||''}</h2><button data-close aria-label="닫기">닫기 ×</button></div><div class="operations-body">불러오는 중…</div>`;document.body.append(current);current.querySelector('[data-close]').onclick=()=>current.close();current.addEventListener('close',()=>current.remove());current.showModal();return current.querySelector('.operations-body');}
 function download(value,name){saveBlob(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),name);}
 function saveBlob(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 // 백업 파일(.munchkin — 압축). 예전 판은 .json 이었고 가져오기는 둘 다 받는다.
 const backupFile=id=>fileApi.save('backups/export-file',{id});
 // 방송 관리 화면 열기(대화 상자는 닫는다). 틀(junApp)이 없으면 메뉴 단추를 대신 누른다.
 function goto(page,close){close?.();const a=app();if(a?.navigate)return void a.navigate(page);const nav=document.querySelector?.('#navigation [data-page="'+page+'"]');if(nav)nav.click();else location.href='/bot/manager.html?page='+page;}
 async function show(kind,tag=''){
  const target=open(kind);
  const opened=dialog,isCurrent=()=>opened===dialog&&opened.open&&target.isConnected;
  const notify=message=>{if(isCurrent())toast(message);};
  const close=()=>opened.close();
  try{
   if(kind==='probability'){
    target.innerHTML='<div class="toolbar"><label>모의 횟수 <input id="simulation-count" type="number" min="100" max="100000" step="100" value="10000"></label><button id="simulation-run">분포 확인</button></div><div id="simulation-result"></div>';
    target.querySelector('#simulation-run').onclick=async event=>{event.target.disabled=true;try{const r=await api('probability-preview',{draws:Number(target.querySelector('#simulation-count').value)});if(!isCurrent())return;target.querySelector('#simulation-result').innerHTML='<p class="notice">'+e(r.note)+'</p>'+r.rows.map(row=>'<h3>'+e(row.name)+'</h3><div class="table-wrap"><table><thead><tr><th>항목</th><th>설정 확률</th><th>기대 횟수</th><th>모의 횟수</th></tr></thead><tbody>'+row.items.map(i=>'<tr><td>'+e(i.name)+'</td><td>'+num(i.probability)+'%</td><td>'+num(i.expected)+'</td><td>'+num(i.observed)+'</td></tr>').join('')+'</tbody></table></div>').join('');}catch(err){notify(err.message);}finally{event.target.disabled=false;}};
   }else if(kind==='reports'){
    const data=await api('reports');if(!isCurrent())return;
    target.innerHTML='<div class="toolbar"><button data-open-report class="primary">방송 요약 리포트 보기</button></div><p class="muted">봇이 받아서 처리한 것만 센 요약이에요. 스푼 전체 통계와는 다를 수 있어요. 자세한 것은 방송 요약 리포트에서 봐요.</p>'+data.rows.map(r=>`<section class="panel"><h3>${time(r.endedAt)}</h3><div class="health-grid"><div><small>후원 합계</small><b>${num(r.spoons)} 스푼</b></div><div><small>채팅 / 입장</small><b>${num(r.messages)} / ${num(r.joins)}</b></div><div><small>봇이 확인한 청취자</small><b>${num(r.uniqueListeners)}명</b></div></div></section>`).join('')+(data.rows.length?'':'<p class="empty">다음 방송을 끝내면 요약이 여기에 남아요.</p>');
    // 새 방송 요약 리포트는 방송 관리의 '방송 요약 리포트' 화면(page=report)에서 본다.
    const openReport=target.querySelector('[data-open-report]');if(openReport)openReport.onclick=()=>{opened.close();const nav=document.querySelector?.('#navigation [data-page="report"]');if(nav)nav.click();else location.href='/bot/manager.html?page=report';};
   }else if(kind==='person')await person(target,tag,{isCurrent,notify});
   else if(kind==='ledger')await ledger(target,tag,{isCurrent,notify});
   else if(kind==='backups')await backups(target,{isCurrent,notify,close});
   else{
    const [data,status]=await Promise.all([api('operations'),api('status')]);if(!isCurrent())return;
    if(kind==='commands')commands(target,data,status,{close});else health(target,data,status,{notify});
   }
  }catch(err){if(isCurrent())target.textContent=err.message;}
 }

 // ---------- 청취자 기록(예전 창) ----------
 async function person(target,tag,{isCurrent,notify}){
  const r=await api('listener?tag='+encodeURIComponent(tag));if(!isCurrent())return;
  // 봇 프로그램에는 이준 산책이 없다(산책은 키우기 안에 있다) → 산책 칸과 도감을 보이지 않는다
  const walk=!botProgram();
  target.innerHTML=`<h3>${e(r.bank?.nickname||tag)}</h3><p class="muted">청취자 ${lidHtml(tag,{escape:e})} · 보기만 해요. 기록을 합치거나 바꾸지 않아요.</p><div class="health-grid"><div><small>통장 잔액</small><b>${num(r.bank?.balance||0)} 스푼</b></div><div><small>누적 후원</small><b>${num(r.bank?.donated||0)} 스푼</b></div><div>${walk?`<small>산책 / 룰렛권</small><b>${num(r.walk?.totalWalks||0)}회 / ${num(r.roulette?.tickets||0)}장</b>`:`<small>룰렛권</small><b>${num(r.roulette?.tickets||0)}장</b>`}</div></div><div class="toolbar"><button id="person-ledger">입금·구매 내역</button><button id="person-identity">번호 연결 확인</button></div>${walk?`<h3>산책 도감 · 얻은 기록</h3>${(r.walk?.sections||[]).map(section=>`<section class="panel"><h3>${e(section.label)}</h3><div class="collection-grid">${section.rows.map(x=>`<div><b>${e(x.name)}</b><small>${e(x.value)}</small></div>`).join('')||'<span class="muted">아직 얻은 기록이 없어요.</span>'}</div></section>`).join('')||'<p class="muted">산책 기록이 없어요.</p>'}`:''}<h3>애청지수</h3><p>${r.activity?'레벨 '+num(r.activity.level)+' · 경험치 '+num(r.activity.exp)+' · 복권 '+num(r.activity.lotto):'등록된 기록이 없어요.'}</p>`;
  target.querySelector('#person-ledger').onclick=()=>show('ledger',tag);
  target.querySelector('#person-identity').onclick=async()=>{try{
   const identities=await api('identities');if(!isCurrent())return;
   const rows=identities.rows.filter(p=>p.tag===tag||p.canonical===tag);
   // 봇 프로그램은 스푼 웹 화면을 읽지 않아 "스푼에서 다시 확인"이 없다.
   const refresh=!botProgram();
   const box=document.createElement('section');box.className='notice';
   box.innerHTML='<h3>청취자 번호와 기록</h3>'+rows.map(p=>'<p>지금 '+(jlOf(p.tag)?lidHtml(p.tag,{escape:e}):'@'+e(p.tag))+' · 기록 열쇠 @'+e(p.canonical)+' · 확인 '+time(p.observedAt)+'</p>'+(refresh?'<button data-refresh-id="'+p.id+'">스푼에서 다시 확인</button>':'')).join('')+(rows.length?'':'<p>아직 계정 연결 기록이 없어요. 방송에서 이 청취자의 채팅·후원을 받은 뒤에 확인해 주세요.</p>');
   target.querySelector('#identity-detail')?.remove();box.id='identity-detail';target.append(box);
   box.querySelectorAll('[data-refresh-id]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const r=await api('identities/refresh',{id:Number(b.dataset.refreshId)});notify('지금 고유닉 @'+r.person.tag+' 확인 · 잔액은 그대로예요');}catch(err){notify(err.message);}finally{b.disabled=false;}});
  }catch(err){notify(err.message);}};
 }

 // ---------- 통장 거래 내역 ----------
 async function ledger(target,tag,{isCurrent,notify}){
  target.innerHTML=`<div class="toolbar"><label>청취자 <input id="ledger-tag" value="${e(jlOf(tag)||tag)}" placeholder="jl 번호(비우면 모든 청취자)"></label><label>시작일 <input id="ledger-from" type="date"></label><label>종료일 <input id="ledger-to" type="date"></label><button id="ledger-find" class="primary">찾기</button><button id="ledger-export">이 쪽 파일로 저장</button></div><div id="ledger-rows"></div>`;
  let page=1,last,loadId=0,traceId=0;
  const load=async()=>{
   if(!isCurrent())return;
   const request=++loadId;traceId++;last=null;
   const exportButton=target.querySelector('#ledger-export');exportButton.disabled=true;
   target.querySelector('#ledger-trace')?.remove();
   target.querySelector('#ledger-rows').innerHTML='<p class="muted" role="status">거래 내역을 불러오는 중…</p>';
   const q=new URLSearchParams({tag:recordTagOf(target.querySelector('#ledger-tag').value),from:target.querySelector('#ledger-from').value,to:target.querySelector('#ledger-to').value,page});
   let response;try{response=await api('ledger?'+q);}catch(err){if(isCurrent()&&request===loadId){target.querySelector('#ledger-rows').textContent=err.message;notify(err.message);}return;}
   if(!isCurrent()||request!==loadId)return;
   last=response;page=last.page;exportButton.disabled=false;
   target.querySelector('#ledger-rows').innerHTML=`<p class="muted">입금·구매·환불 ${num(last.total)}건 · 보기만 해요(잔액은 바뀌지 않아요).</p><div class="table-wrap"><table><thead><tr><th>시각 / 청취자</th><th>내역</th><th>변동</th><th>잔액 (전 → 후)</th><th></th></tr></thead><tbody>${last.rows.map(r=>`<tr><td>${time(r.at)}<br>${e(r.nickname)}</td><td>${e(r.type)} ${e(r.item)}${statusLabel(r.status)?`<br><small class="muted">${e(statusLabel(r.status))}</small>`:''}</td><td class="numeric">${r.delta===null?'—':(r.delta>0?'+':'')+num(r.delta)+(r.unit==='포인트'?' 포인트':'')}</td><td class="numeric">${r.before===null?'—':num(r.before)} → ${r.after===null?'—':num(r.after)}${r.unit==='포인트'?' <small class="muted">포인트</small>':''}</td><td class="ops-more"><button data-trace="${e(r.id)}">자세히</button></td></tr>`).join('')||'<tr><td colspan="5">이 기간에는 기록이 없어요.</td></tr>'}</tbody></table></div><div class="pager"><button id="ledger-prev" ${last.page<=1?'disabled':''}>이전</button><span>${last.page} / ${last.pages}</span><button id="ledger-next" ${last.page>=last.pages?'disabled':''}>다음</button></div>`;
   target.querySelectorAll('[data-trace]').forEach(b=>b.onclick=async()=>{
    const detailRequest=++traceId,pageRequest=loadId;const currentTrace=()=>isCurrent()&&detailRequest===traceId&&pageRequest===loadId;
    target.querySelector('#ledger-trace')?.remove();
    try{
     const d=await api('ledger/detail?id='+encodeURIComponent(b.dataset.trace));if(!currentTrace())return;
     target.querySelector('#ledger-trace')?.remove();
     const box=document.createElement('section');box.className='notice ops-trace';box.id='ledger-trace';
     box.innerHTML='<h3>이 거래 자세히</h3><p>어디서 왔나요: '+(d.event?e(KINDS[d.event.kind]||d.event.kind)+' · '+e(RESULTS[d.event.status]||d.event.status):'예전 기록이거나 직접 고친 것')+'</p><p>통장 잔액: '+num(d.transaction.balanceBefore)+' → '+num(d.transaction.balanceAfter)+'</p><p>보상 지급: '+e(statusLabel(d.purchase?.deliveryStatus)||'해당 없음')+(d.purchase?.deliveryResult?.error?' · '+e(d.purchase.deliveryResult.error):'')+'</p><p>영수증 '+d.receipts.length+'건 · 환불 '+d.refunds.filter(r=>r.type.includes('refund')).length+'건</p><small class="muted">거래 번호</small><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+e(d.sourceEventId||d.transaction.id)+'</pre>'+(d.purchase&&!d.purchase.refundedAt&&['pending','failed'].includes(d.purchase.deliveryStatus)?'<button id="recover-purchase">보상 영수증 다시 확인</button>':'');
     target.append(box);box.scrollIntoView?.({block:'nearest'});
     box.querySelector('#recover-purchase')?.addEventListener('click',async event=>{event.target.disabled=true;try{const r=await api('ledger/recover',{id:d.purchase.id});if(!currentTrace())return;notify(r.ok?'영수증을 확인했어요.':'아직 확인이 필요해요: '+r.status);await load();}catch(err){notify(err.message);}finally{event.target.disabled=false;}});
    }catch(err){if(currentTrace())notify(err.message);}
   });
   target.querySelector('#ledger-prev').onclick=()=>{if(!last)return;page=last.page-1;void load().catch(err=>notify(err.message));};
   target.querySelector('#ledger-next').onclick=()=>{if(!last)return;page=last.page+1;void load().catch(err=>notify(err.message));};
  };
  target.querySelector('#ledger-find').onclick=()=>{page=1;void load().catch(err=>notify(err.message));};
  target.querySelector('#ledger-export').onclick=()=>last&&download(last,'먼치킨-거래내역.json');
  await load();
 }

 // ---------- 백업 ----------
 // 맨 위에 [지금 백업하기]와 목록, 그 아래에 가끔 쓰는 것 셋(백업 파일 가져오기 · 보관 규칙 · 안전 백업)을 접어 둔다.
 async function backups(target,{isCurrent,notify,close}){
  const data=await api('backups');if(!isCurrent())return;
  let previewId=0,creating=false;
  // 봇이 방송에서 일하는 동안에는 직접 백업·되돌리기를 할 수 없다(엔진도 거절한다). 틀이 알려 준 마지막 상태로 미리 막는다.
  const busy=()=>{const s=app()?.status?.();return Boolean(s&&(s.running||s.starting||s.stopping));};
  // 아직 기록을 시작하지 않은 PC(첫 실행): 백업할 것이 없다. 예전 PC의 백업 파일을 가져오는 칸을 펼쳐 둔다.
  const fresh=()=>app()?.status?.()?.imported===false;
  const blocked=()=>busy()||fresh();
  const createNote=()=>fresh()?'아직 기록이 없어요. 기록을 시작하면 백업할 수 있어요. 예전 PC에서 저장한 백업 파일이 있으면 아래에서 가져오세요.':busy()?'방송이 끝나면 저절로 백업해요. 지금은 방송 중이라 직접 백업할 수 없어요.':`방송이 끝날 때마다 저절로 백업해요. ${botProgram()?'통장·설정·애청지수·룰렛·키우기':'통장·설정·애청지수·산책·룰렛'}을 이 PC에 함께 보관해요.`;
  // 옮기기 파일 단추가 왜 눌리지 않는지(2026-11-06 — 방송 중에는 회색 단추만 보이고 까닭이 없었다)
  const moveNote=()=>busy()?' 방송 중에는 만들 수 없어요. 방송이 끝나면 눌러 주세요.':'';
  const safety=typeof window!=='undefined'&&window.studioWindow?.dataSafety;
  // PC 옮기기(2026-11-04): 한 번 누르면 백업을 만들고 바로 파일로 저장한다. 새 PC 처음 화면의 "다른 PC 기록 옮겨 오기"가 이 파일로 시작한다(manager.js moveIn).
  // 2026-11-07 화면 정리: 맨 위는 [지금 백업하기]와 목록. 가끔 쓰는 "PC를 바꾸나요?"(옮기기 파일)는 목록 아래 접는 칸으로 — 백업 파일 가져오기 칸 바로 위.
  target.innerHTML=`<div class="ops-create"><button id="backup-create" class="primary"${blocked()?' disabled':''}>지금 백업하기</button><p class="muted" id="backup-create-note">${createNote()}</p></div>
   <div class="backup-list ops-backups">${data.rows.length?'<div class="ops-backups-head"><span>날짜</span><span>종류</span><span>크기</span><span></span></div>':''}${data.rows.map(r=>`<section><b>${e(day(r.createdAt)||time(r.createdAt))}</b><span>${e(r.label)}</span><span class="ops-size">${e(size(r.bytes))}</span><span class="ops-actions"><button data-preview="${e(r.id)}">이때로 되돌리기</button><button data-export-backup="${e(r.id)}">파일로 저장</button></span></section>`).join('')||'<p class="empty">아직 백업이 없어요. 방송을 한 번 끝내면 여기에 생겨요.</p>'}</div>
   <div id="restore-preview"></div>
   ${fresh()?'':`<details class="ops-fold ops-move"><summary>PC를 바꾸나요? (옮기기 파일 만들기)</summary><p>[옮기기 파일 만들기]를 누르면 지금 기록(통장·애청지수·키우기·설정·효과음)을 파일 하나로 저장해요. 새 PC에 먼치킨을 설치하고 처음 화면의 <b>다른 PC에서 쓰던 먼치킨 기록이 있나요?</b>에서 그 파일을 고르면 그대로 이어져요.</p><p class="muted">청취자 기록이 들어 있어요. USB로 옮기는 게 가장 안전하고, 인터넷에 올리거나 남에게 주지 마세요.</p><div class="toolbar"><button id="move-create" class="primary"${blocked()?' disabled':''}>옮기기 파일 만들기</button><span class="muted" id="move-create-note">${moveNote()}</span></div></details>`}
   <details class="ops-fold"${fresh()&&!data.rows.length?' open':''}><summary>PC를 바꿀 때 (백업 파일 가져오기)</summary><p>예전 PC의 목록에서 <b>파일로 저장</b>한 백업 파일을 여기에 넣으면 목록에 더해져요. 되돌리기는 목록에서 내용을 확인한 뒤에 해요.</p><label class="ops-file"><span>백업 파일 고르기</span><input id="backup-import" type="file" accept=".munchkin,.json,application/json"></label><p class="muted">스푼 로그인 정보는 백업에 들어가지 않아요. Azure 키처럼 잠가 둔 값은 같은 Windows 계정에서만 쓸 수 있어, 새 PC에서는 다시 넣어 주세요.</p></details>
   <details class="ops-fold"><summary>자동 백업 보관 규칙</summary><div class="toolbar"><label>자동 백업을 적어도 <input id="backup-keep" type="number" min="3" max="100" value="${data.policy.keep}"> 개,</label><label><input id="backup-days" type="number" min="1" max="365" value="${data.policy.days}"> 일 동안 남겨요</label><button id="backup-policy">보관 규칙 저장</button><button id="backup-prune">오래된 자동 백업 정리</button></div><p class="muted">직접 만든 백업은 저절로 지우지 않아요. 복원 직전 안전 백업은 최근 5개만 남겨요. 자동 백업은 개수와 기간을 모두 넘긴 것만 정리해요.</p></details>
   ${safety?'<details class="ops-fold"><summary>안전 백업 (프로그램이 안 열릴 때)</summary><p>날마다 처음 켤 때와 업데이트 전후에 프로그램이 따로 안전 백업을 만들어 둬요. 기록이 망가져 프로그램이 열리지 않아도 시작 화면에서 되돌릴 수 있어요.</p><p class="muted">날마다 만든 것은 최근 14개, 업데이트 때 만든 것은 3개씩만 남겨요. 직접 만든 안전 백업은 지우지 않아요.</p><p class="muted" id="safety-usage" role="status" hidden></p><div class="toolbar"><button data-safety="backup">안전 백업 지금 만들기</button><button data-safety="folder">안전 백업 폴더 열기</button><button data-safety="recover">기록 복구 화면 열기</button></div><p class="muted">PC 고장에 대비하려면 안전 백업 폴더를 외장 저장장치에 복사해 두세요. 백업에는 청취자 기록이 들어 있으니 다른 사람에게 주지 마세요.</p></details>':''}`;
  // 방송이 시작되거나 끝나면(틀이 알려 준다) 단추와 안내를 그에 맞게 바꾼다. 창을 닫으면 그만 듣는다.
  const sync=()=>{
   if(!isCurrent())return void window.removeEventListener?.('jun-status',sync);
   const button=target.querySelector('#backup-create'),note=target.querySelector('#backup-create-note');
   if(button&&!creating)button.disabled=blocked();if(note)note.textContent=createNote();
   const moveButton=target.querySelector('#move-create');if(moveButton&&!creating)moveButton.disabled=blocked();const moveNoteEl=target.querySelector('#move-create-note');if(moveNoteEl)moveNoteEl.textContent=moveNote();
  };
  if(typeof window!=='undefined')window.addEventListener?.('jun-status',sync);
  target.querySelectorAll('[data-safety]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const r=await window.studioWindow.dataSafety(b.dataset.safety);if(b.dataset.safety==='backup'&&r.ok){notify('안전 백업을 따로 만들어 두었어요.');void safetyUsage();}}catch(err){notify(err.message);}finally{b.disabled=false;}});
  // 안전 백업이 몇 개·얼마나 차지하는지 한 줄(2026-10-20). 본체가 크기(usage)를 알려 주면 크기도. 모르면 줄을 숨긴 채 둔다.
  async function safetyUsage(){
   if(!safety)return;let s=null;try{s=await window.studioWindow.dataSafety('status');}catch{return;}
   const line=target.querySelector('#safety-usage');if(!isCurrent()||!line||!Array.isArray(s?.rows))return;
   const bytes=Number(s.usage?.bytes),count=Number.isSafeInteger(s.usage?.count)?s.usage.count:s.rows.length;
   line.textContent=`지금 안전 백업 ${num(count)}개${Number.isFinite(bytes)&&bytes>0?` · ${size(bytes)}`:''}`;line.hidden=false;
  }
  void safetyUsage();
  target.querySelector('#backup-import').onchange=async event=>{const f=event.target.files[0];if(!f)return;try{if(f.size>210*1024*1024)throw Error('백업 파일이 너무 커요(210MB까지).');await fileApi.send('backups/import-file',f);if(!isCurrent())return;notify('백업 파일을 목록에 더했어요. 목록에서 "이때로 되돌리기"를 눌러 내용을 확인해 주세요.');await show('backups');}catch(err){notify(/먼치킨 전체 백업 파일을 선택|형식 오류/.test(err.message)?'백업 파일이 아니에요. 먼치킨에서 "파일로 저장"한 파일을 골라 주세요.':err.message);}};
  target.querySelector('#backup-policy').onclick=async()=>{try{await api('backups/policy',{keep:Number(target.querySelector('#backup-keep').value),days:Number(target.querySelector('#backup-days').value)});notify('보관 규칙을 저장했어요.');}catch(err){notify(err.message);}};
  // 정리: 먼저 몇 개가 지워지는지 알려 주고, 한 번 더 눌러야 지운다.
  const prune=target.querySelector('#backup-prune');
  prune.onclick=async()=>{try{
   if(isArmed(prune)){disarm(prune);await api('backups/prune',{confirm:true});if(isCurrent()){notify('오래된 자동 백업을 정리했어요.');await show('backups');}return;}
   const r=await api('backups/prune',{});if(!isCurrent())return;
   if(!r.count)return notify('정리할 자동 백업이 없어요.');
   arm(prune,`오래된 자동 백업 ${r.count}개를 지워요 · 한 번 더 눌러 주세요`);
  }catch(err){notify(err.message);}};
  target.querySelectorAll('[data-export-backup]').forEach(b=>b.onclick=async()=>{try{saveBlob(await backupFile(b.dataset.exportBackup),'먼치킨-전체백업-'+b.dataset.exportBackup+'.munchkin');}catch(err){notify(err.message);}});
  const move=target.querySelector('#move-create');
  if(move)move.onclick=async()=>{creating=true;target.querySelectorAll('button').forEach(b=>b.disabled=true);try{await flushPreferences();const made=await api('backups/create',{move:true});if(!isCurrent())return;const file=await backupFile(made.id);saveBlob(file,`먼치킨 기록 옮기기 ${new Date().toLocaleDateString('sv-SE')}.munchkin`);notify('옮기기 파일을 저장했어요. 새 PC 처음 화면에서 이 파일을 골라 주세요.');await show('backups');}catch(err){creating=false;notify(err.message);target.querySelectorAll('button').forEach(b=>b.disabled=false);sync();}};
  target.querySelector('#backup-create').onclick=async()=>{creating=true;target.querySelectorAll('button').forEach(b=>b.disabled=true);try{await flushPreferences();await api('backups/create',{});if(!isCurrent())return;notify('지금 기록을 백업했어요.');await show('backups');}catch(err){creating=false;notify(err.message);target.querySelectorAll('button').forEach(b=>b.disabled=false);sync();}};
  target.querySelectorAll('[data-preview]').forEach(b=>b.onclick=async()=>{
   const request=++previewId;const currentPreview=()=>isCurrent()&&request===previewId;
   target.querySelector('#restore-preview').innerHTML='<p class="muted" role="status">이 백업에 무엇이 들어 있는지 보고 있어요…</p>';
   try{
    const p=await api('backups/preview',{id:b.dataset.preview});if(!currentPreview())return;
    target.querySelector('#restore-preview').innerHTML=`<section class="notice ops-restore"><h3>${e(day(p.createdAt)||time(p.createdAt))} 백업으로 되돌릴까요?</h3><p>이 백업에는 청취자 ${num(p.users)}명 · 통장 잔액 합계 ${num(p.balance)}스푼 · 기록 ${num(p.records)}건이 들어 있어요.</p><p>되돌리면 통장·설정·애청지수 같은 모든 기록이 그때 모습으로 바뀌어요. 그 뒤에 받은 후원과 바꾼 설정은 사라져요.</p><p class="muted">되돌리기 직전의 지금 기록은 "복원 직전 안전 백업"으로 따로 남겨 둬요.${busy()?' 방송 중에는 되돌릴 수 없어요. 방송이 끝난 뒤에 눌러 주세요.':''}</p><div class="toolbar"><button id="restore-confirm" class="primary"${busy()?' disabled':''}>이때로 되돌리기</button><button id="restore-cancel">그만두기</button></div></section>`;
    target.querySelector('#restore-cancel').onclick=()=>{if(currentPreview()){previewId++;target.querySelector('#restore-preview').innerHTML='';}};
    const confirmButton=target.querySelector('#restore-confirm');
    confirmButton.onclick=async()=>{
     if(!currentPreview())return;
     if(!isArmed(confirmButton))return arm(confirmButton,'한 번 더 누르면 되돌려요');
     disarm(confirmButton);confirmButton.disabled=true;
     try{
      const r=await api('backups/restore',{id:p.id,fingerprint:p.fingerprint});
      /* 기록 지키기: 지운 청취자 기록을 다시 지운 결과(notice)·다시 지우지 못한 안내(reapplyError)는 새로고침 전에 보여 준다 */
      const extra=[r?.notice,r?.reapplyError].filter(x=>typeof x==='string'&&x).join('\n');if(extra&&typeof alert==='function')alert('되돌렸어요.\n'+extra);
      notify('되돌렸어요. 화면을 새로 불러와요.');location.reload();
     }catch(err){notify(err.message);confirmButton.disabled=false;}
    };
    target.querySelector('#restore-preview').scrollIntoView?.({block:'nearest'});
   }catch(err){if(currentPreview()){target.querySelector('#restore-preview').textContent=err.message;notify(err.message);}}
  });
 }

 // ---------- 명령어 찾기 ----------
 function commands(target,data,status,{close}){
  const program=app()?.program,studioLink=app()?.build?.features?.studioLink===true;
  /* 봇 기능 명령과 이름이 같은 단축 명령어(업데이트 전부터 있던 것): 단축 명령어가 답한다(runtime.coreCommand) */
  const first=(status.hotkeyFirst||[]).map(r=>r.name),conflicts=data.conflicts||[];
  const all=commandRows(data.commands,{program,studioLink,conflicts}),hiddenCount=all.filter(adminCommand).length;
  const tools=program==='bot'&&!studioLink?'기록 잇기':'캐치마인드·기록 잇기';
  const notice=conflicts.length||first.length?`<p class="notice">같은 이름 ${conflicts.length}개: ${conflicts.map(e).join(', ')||'없음'} · 통장·룰렛 같은 기능 명령과 ${tools}는 단축 명령어보다 먼저 답해요. 신청곡·게임 같은 봇 기능 명령은 같은 이름의 단축 명령어가 먼저 답해요.${first.length?` 지금 단축 명령어에 가려진 봇 기능 명령: ${first.map(e).join(', ')} · 둘 중 하나의 이름을 바꿔 주세요.`:''}</p>`:'';
  target.innerHTML=`${notice}<div class="ops-search"><input id="command-search" type="search" aria-label="명령어 찾기" placeholder="명령어나 기능 이름으로 찾기 (예: 통장, 룰렛)"><label class="ops-check"><input id="command-admin" type="checkbox"> 관리용 명령 보기${hiddenCount?` (${hiddenCount}개)`:''}</label></div><div id="command-results" class="ops-commands"></div>`;
  const search=target.querySelector('#command-search'),admin=target.querySelector('#command-admin'),results=target.querySelector('#command-results');
  const render=()=>{
   const q=search.value,showAdmin=admin?.checked===true||Boolean(String(q||'').trim());
   const rows=all.filter(r=>commandMatches(r,q)&&(showAdmin||!adminCommand(r)));
   let group=null;
   results.innerHTML=rows.map(r=>{
    const page=commandPage(r.page,{program}),meta=[r.enabled?'':'꺼짐',permissionText(r.permission),r.cooldown!=null?'쉬는 시간 '+r.cooldown+'초':''].filter(Boolean).join(' · ');
    const head=r.source!==group?`<h3 class="ops-group">${e(group=r.source)}</h3>`:'';
    const text=e(r.preview).replaceAll('{nickname}','청취자').replaceAll('{tag}','listener');
    return `${head}<div class="ops-command${r.enabled?'':' off'}"><b>${e(r.name)}</b><span class="ops-desc" title="${text}">${text}</span><small>${e(meta)}${adminCommand(r)?' <span class="pill">관리용</span>':''}</small>${page?`<button data-open-page="${e(page)}">설정 열기</button>`:'<span></span>'}</div>`;
   }).join('')||(all.length?'<p class="empty">찾는 명령어가 없어요. 단축 명령어에서 새로 만들 수 있어요.</p><div class="toolbar"><button data-open-page="hotkeys" class="primary">단축 명령어 열기</button></div>':'<p class="empty">아직 명령어가 없어요. 기록을 시작하면 쓸 수 있는 명령어가 여기에 보여요.</p>');
   results.querySelectorAll('[data-open-page]').forEach(b=>b.onclick=()=>goto(b.dataset.openPage,close));
  };
  search.oninput=render;if(admin)admin.onchange=render;render();search.focus?.();
 }

 // ---------- 봇이 한 일 ----------
 function health(target,data,status,{notify}){
  const h=status.health||{},events=data.events||[],verdict=healthVerdict(h,events),problems=events.filter(eventProblem);
  let showAll=false;
  target.innerHTML=`<p class="ops-verdict" data-level="${verdict.level}">${e(verdict.text)}</p>
   <p class="ops-times">마지막으로 받은 때 <b>${clock(h.lastReceivedAt)}</b> · 처리한 때 <b>${clock(h.lastProcessedAt)}</b> · 채팅에 답한 때 <b>${clock(h.lastSentAt)}</b></p>
   <p class="muted">받은 것 ${num(h.received||0)} · 처리한 것 ${num(h.processed||0)} · 채팅에 답한 것 ${num(h.sent||0)} · 답하지 못한 것 ${num(h.sendFailed||0)} · 보낼 차례를 기다리는 답 ${num(h.queuedReplies||0)} — 이번에 봇을 켠 뒤부터 센 수예요. 조용해서 받은 것이 없는 것은 고장이 아니에요.</p>
   <div class="ops-list-head"><h3 id="health-title"></h3><button id="health-toggle"></button></div><div id="health-rows"></div>
   <details class="ops-fold"><summary>문제가 계속될 때</summary><p>문제를 알릴 때 이 파일을 함께 보내 주시면 원인을 찾기 쉬워요.</p><button id="diagnostic-export">문제 신고용 파일 저장</button></details>`;
  const paint=()=>{
   const rows=showAll?events:problems;
   target.querySelector('#health-title').textContent=showAll?`최근에 한 일 ${events.length}건`:`확인할 것 ${problems.length}건`;
   target.querySelector('#health-toggle').textContent=showAll?'확인할 것만 보기':'모두 보기';
   target.querySelector('#health-rows').innerHTML=rows.length?`<div class="table-wrap"><table><thead><tr><th>시각</th><th>청취자 / 종류</th><th>봇이 한 일</th><th>결과</th></tr></thead><tbody>${rows.map(r=>`<tr${eventProblem(r)?' class="ops-problem"':''}><td class="ops-time">${clock(r.at)}</td><td>${e(r.nickname)}<br><small class="muted">${e(KINDS[r.kind]||r.kind)}</small></td><td>${e(stepText(r.steps))||'<span class="muted">—</span>'}</td><td>${e(r.problem||RESULTS[r.status]||r.status)}</td></tr>`).join('')}</tbody></table></div>`
    :`<p class="empty">${showAll?'아직 받은 것이 없어요.':'놓친 것이 없어요.'}</p>`;
  };
  target.querySelector('#health-toggle').onclick=()=>{showAll=!showAll;paint();};
  target.querySelector('#diagnostic-export').onclick=async()=>{try{download(await api('diagnostics'),'먼치킨-문제신고.json');}catch(err){notify(err.message);}};
  paint();
 }
 return{show};
}
