// Shared broadcast shield UI. Uses only the existing profile via /api/bot;
// unfinished requests retain their id so a retry cannot double-apply them.
// 2026-11-07 화면 정리: 설명은 제목 옆 ⓘ, 위 = 지금 실드·빠른 단추, 그 아래 수량 고치기(더하기·빼기 | 바로 정하기) 한 칸, 바뀐 기록·명령어는 접는 칸(처음엔 닫힘).
//  이 파일은 시험이 import 없이 읽으므로 calm-ui.js 는 화면에서만 늦게 불러 접는 칸 기억·ⓘ 를 붙인다.
export async function renderShield({root,api,escape:e,num,head,toast,isCurrent}){
 let stopped=false,busy=false,refreshing=false,timer,snapshot,pending=null,pendingProfile=null,sequence=0,setArmed=0;
 // 봇 프로그램에는 팬페이지가 없다.
 const bot=globalThis.junApp?.program==='bot'||(typeof document!=='undefined'&&document.body?.dataset?.program==='bot');
 const live=()=>!stopped&&isCurrent()&&root.querySelector('#shield-view');
 root.innerHTML=head('실드 관리')+`
 <div id="shield-view">
  <section class="panel shield-summary">
   <div><h2>지금 실드</h2><div class="shield-value"><output id="shield-count" aria-label="지금 실드 수량">—</output><span>개</span></div><p id="shield-refresh-state" class="muted" role="status">수량을 확인하고 있어요</p></div>
   <div class="shield-summary-actions"><div class="shield-quick" aria-label="실드 빠르게 고치기">${[-10,-1,1,10].map(n=>`<button type="button" data-shield-delta="${n}" disabled>${n>0?'+':''}${n}</button>`).join('')}<button id="shield-refresh" type="button" class="shield-refresh" title="새로고침" aria-label="새로고침">↻</button></div><p class="calm-note">0보다 작아질 수도 있어요. 프로그램을 다시 켜거나 새 방송을 해도 수량은 그대로예요.</p></div>
  </section>
  <section id="shield-pending-box" class="notice warning" hidden><p id="shield-pending-text" role="status"></p><button id="shield-retry" type="button">이 요청이 됐는지 다시 확인</button></section>
  <section class="panel shield-edit"><div class="shield-columns">
   <div><h2>더하기 · 빼기</h2><div class="shield-fields"><label class="field"><span>수량 (1~1000)</span><input id="shield-amount" type="number" min="1" max="1000" step="1" value="1" inputmode="numeric"></label><label class="field"><span>메모 (선택)</span><input id="shield-note" maxlength="200" placeholder="예: 이벤트 보상"></label></div><div class="toolbar"><button id="shield-add" type="button" class="primary" disabled>더하기</button><button id="shield-subtract" type="button" disabled>빼기</button></div></div>
   <div><h2>수량을 바로 정하기 <span class="calm-tip" data-calm-tip="적은 수량으로 바꿔요. 단추를 두 번 눌러야 바뀌어요." data-calm-label="바로 정하기 설명"></span></h2><label class="field"><span>바꿀 수량</span><input id="shield-set-value" type="number" min="-1000000000" max="1000000000" step="1" placeholder="실드 수량" inputmode="numeric"></label><div class="toolbar"><button id="shield-set" type="button" disabled>이 수량으로 바꾸기</button></div></div>
  </div></section>
  <details class="calm-fold" data-calm-key="shield-history"><summary><span>실드가 바뀐 기록</span><span class="calm-sub">최근 200건</span></summary><div class="calm-fold-body"><div id="shield-history" class="table-wrap"><p class="empty">기록을 확인하고 있어요</p></div></div></details>
  <details class="calm-fold plain shield-help" data-calm-key="shield-cmds" data-own-commands="1"><summary><span>채팅 명령어 · 메뉴판</span></summary><div class="calm-fold-body cg-cmds"><p><code>!실드</code> 지금 실드 수량과 내 통장 잔액 보기 · <code>!실드 도움말</code> 명령어 안내</p><p><code>!실드 +100</code> / <code>!실드 -100</code>은 통장 100스푼을 써요(<b>통장 · 메뉴판 → 통장 설정</b>의 "실드 바로 쓰기"로 켜고 꺼요). <b>DJ는 잔액과 상관없이 무료</b>예요. <code>!실드 설정 10</code>은 DJ만 쓸 수 있어요. <code>!쉴드</code>도 같은 명령이에요.</p><p id="shield-chat-state" class="muted"></p><p>청취자가 사게 하려면 <b>통장 · 메뉴판 → 메뉴판 편집</b>에서 보상 종류가 <b>실드 증가</b>나 <b>실드 감소</b>인 메뉴를 만들어 주세요.</p><p class="muted">통장 메뉴와 같은 실드 수량을 써요. 룰렛의 ‘방어권’과는 다른 것이에요.${bot?'':' 팬페이지에는 동기화 설정에 맞춰 이 수량을 보내요.'}</p></div></details>
 </div>`;
 // 접는 칸 기억·ⓘ(calm-ui.js)는 화면에서만 늦게 붙인다(시험은 import 없이 이 파일을 읽는다)
 if(typeof document!=='undefined'&&typeof document.createElement==='function')import('./calm-ui.js').then(m=>{if(!live())return;m.wireCalm(root);const h=root.querySelector('.page-head h1');if(h&&!h.querySelector('.calm-tip'))h.append(m.tip('방송 전체가 함께 쓰는 실드 수량을 보고 고쳐요. 청취자가 스푼을 후원하면 통장에 바로 들어가서, 채팅에 !실드 +100 · !실드 -100 으로 바로 실드를 올리고 내릴 수 있어요(통장에서 그만큼 빠져요 · DJ 는 무료).','이 화면 설명'));}).catch(()=>{});
 const $=id=>root.querySelector('#'+id);
 const changeButtons=()=>root.querySelectorAll('[data-shield-delta],#shield-add,#shield-subtract,#shield-set');
 const storageKey=()=>snapshot?'jun-shield-pending-v1:'+snapshot.profileId:null;
 function controls(){if(!live())return;changeButtons().forEach(b=>b.disabled=busy||!!pending||!snapshot||pendingProfile!==snapshot.profileId||snapshot.canManage===false);$('shield-retry').disabled=busy||!pending||pendingProfile!==snapshot?.profileId||snapshot?.canManage===false;$('shield-pending-box').hidden=!pending;}
 function restorePending(){
  if(pendingProfile===snapshot.profileId)return;
  try{const saved=sessionStorage.getItem(storageKey()),parsed=saved?JSON.parse(saved):null;pending=parsed?.profileId===snapshot.profileId&&typeof parsed.requestId==='string'?parsed:null;pendingProfile=snapshot.profileId;}
  catch{controls();throw Error('임시 요청 기록을 읽지 못해 새로 고치는 것을 잠깐 멈췄어요. 새로고침을 눌러 주세요.');}
  pendingMessage();
 }
 function paint(data){
  if(!live())return;
  if(data.feature!=='jun-shield-v1'||!Number.isSafeInteger(data.count)||!Array.isArray(data.history))throw Error('실드 수량을 확인하지 못했어요.');
  snapshot=data;restorePending();
  $('shield-count').textContent=num(data.count);
  $('shield-refresh-state').textContent=(data.canManage===false?'다른 DJ 계정이 연결돼 있어 보기만 할 수 있어요 · ':'')+new Date().toLocaleTimeString('ko-KR')+'에 확인했어요';
  // listenerDirect(2026-11-11): 통장 설정 "실드 바로 쓰기" — 끄면 청취자의 !실드 +100 은 통장을 쓰지 않고 "DJ만" 안내(DJ 는 그대로)
  $('shield-chat-state').textContent=(data.chatReady?'지금 방송에서 !실드 명령을 쓸 수 있어요.':'!실드 명령은 방송 중에 쓸 수 있어요. 이 화면에서 수량을 고치는 것은 방송 전에도 돼요.')+(data.listenerDirect===false?' 지금은 통장 설정에서 "실드 바로 쓰기"를 꺼 둬서 청취자는 바꿀 수 없고 DJ만 바꿔요.':'');
  const source={manual:'이 화면',chat:'채팅 명령',bank:'통장 메뉴'};
  $('shield-history').innerHTML=data.history.length?`<table><thead><tr><th>때</th><th>어디서 · 누가</th><th>바뀐 수량</th><th>전 → 후</th><th>메모</th></tr></thead><tbody>${data.history.map(r=>`<tr><td>${e(new Date(r.at).toLocaleString('ko-KR'))}</td><td>${e(source[r.source]||r.source)}<br><span class="muted">${e(r.actor)}</span></td><td class="numeric">${r.delta>0?'+':''}${num(r.delta)}</td><td class="numeric">${num(r.before)} → ${num(r.count)}</td><td class="shield-note-cell">${e(r.note||'—')}</td></tr>`).join('')}</tbody></table>`:'<p class="empty">아직 바뀐 기록이 없어요.</p>';
  controls();
 }
 async function refresh(){
  if(!live()||refreshing||busy)return;refreshing=true;const request=++sequence;
  try{const data=await api('shield');if(request===sequence&&live())paint(data);}
  catch(error){if(request===sequence&&live()){$('shield-refresh-state').textContent='다시 확인하지 못했어요 · 마지막으로 확인한 수량이에요.';toast(error.message);}}
  finally{refreshing=false;}
 }
 function pendingMessage(){if(live())$('shield-pending-text').textContent='방금 요청이 됐는지 아직 확인하지 못했어요. 새로 고치지 말고 아래 단추로 먼저 확인해 주세요. (요청한 수량: '+(pending?.value??'—')+')';}
 async function submit(kind,value){
  if(!live()||busy||pending||!snapshot||pendingProfile!==snapshot.profileId||snapshot.canManage===false)return;
  const limit=kind==='set'?snapshot.setLimit:snapshot.deltaLimit;
  if(!Number.isSafeInteger(value)||Math.abs(value)>limit||(kind==='adjust'&&value===0)){toast(kind==='set'?'바꿀 수량을 숫자로 적어 주세요.':'수량은 1에서 1000 사이의 숫자로 적어 주세요.');return;}
  // 수량을 바로 정하는 것은 두 번 눌러 확인한다(5초 안에 한 번 더).
  if(kind==='set'){const button=$('shield-set');if(Date.now()-setArmed>5000||button.dataset.value!==String(value)){setArmed=Date.now();button.dataset.value=String(value);button.textContent=`한 번 더 누르면 ${num(snapshot.count)}개 → ${num(value)}개`;if(typeof setTimeout==='function')setTimeout(()=>{if(live()&&Date.now()-setArmed>=5000)button.textContent='이 수량으로 바꾸기';},5100);return;}setArmed=0;button.textContent='이 수량으로 바꾸기';}
  pending={kind,value,requestId:crypto.randomUUID(),expectedRevision:snapshot.revision,profileId:snapshot.profileId,note:$('shield-note').value.trim()};
  try{sessionStorage.setItem(storageKey(),JSON.stringify(pending));}catch{pending=null;toast('같은 요청이 두 번 들어가지 않게 적어 두지 못해서 고치지 않았어요. 다시 눌러 주세요.');return;}
  await retry();
 }
 async function retry(){
  if(!pending||busy||!live()||pendingProfile!==snapshot?.profileId||snapshot?.canManage===false)return;
  busy=true;++sequence;controls();pendingMessage();
  const request=pending,key=storageKey();
  try{
   const result=await api('shield/change',request);
   if(!result.ok)throw Error('실드가 바뀌었는지 확인하지 못했어요.');
   try{sessionStorage.removeItem(key);}catch{}
   pending=null;
   if(live()){paint(result.shield);$('shield-note').value='';toast(result.status==='duplicate'?'이미 들어간 요청이에요. 두 번 넣지 않았어요.':`실드를 ${num(result.before)}개에서 ${num(result.count)}개로 바꿨어요.`);}
  }catch(error){
   if(error.status>=400&&error.status<500){try{sessionStorage.removeItem(key);}catch{}pending=null;}
   if(live()){toast(error.message);pendingMessage();}
  }finally{busy=false;if(live()){controls();await refresh();}}
 }
 root.querySelectorAll('[data-shield-delta]').forEach(b=>b.addEventListener('click',()=>void submit('adjust',Number(b.dataset.shieldDelta))));
 const amount=()=>{const input=$('shield-amount'),v=input.valueAsNumber;if(!input.checkValidity()||!Number.isSafeInteger(v)||v<1){input.reportValidity();toast('수량은 1에서 1000 사이의 숫자로 적어 주세요.');return null;}return v;};
 $('shield-add').onclick=()=>{const v=amount();if(v!==null)void submit('adjust',v);};
 $('shield-subtract').onclick=()=>{const v=amount();if(v!==null)void submit('adjust',-v);};
 $('shield-set').onclick=()=>void submit('set',$('shield-set-value').valueAsNumber);
 $('shield-refresh').onclick=()=>void refresh();$('shield-retry').onclick=()=>void retry();
 await refresh();
 if(live()){
  pendingMessage();controls();
  timer=setInterval(()=>{if(!document.hidden)void refresh();},3000);
 }
 return()=>{stopped=true;++sequence;clearInterval(timer);};
}
