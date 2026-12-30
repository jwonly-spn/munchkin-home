// 사용 승인 page (personal build only): approve, block and label devices on the
// owner's approval server, and switch beta auto-approval on or off.
import {foldHtml,tipHtml,wireCalm} from './calm-ui.js';
import {mountSeason3Admin} from './season3-admin-ui.js';
const STATE_NAMES={pending:'승인 대기',approved:'승인됨',revoked:'차단됨'};

// ── 먼치킨이 팔로우할 DJ(2026-10-07) ── 스푼 공식 API 는 봇 계정(먼치킨)이 그 방송의 매니저일 때만 입장 알림을 주고, 고정 매니저는 DJ 를 팔로우한 계정만 될 수 있다.
// 공식 API 에 팔로우가 없고 웹 방식 자동 팔로우는 스푼이 금지 → 운영자가 먼치킨 봇(@junlive)으로 스푼 앱에서 직접 팔로우하고 여기서 체크한다(표시는 승인 서버에).
// 2026-10-20 스푼 v1.1.0 에 팔로우 API(POST /v1/live/follow, 권한 dj.follow)가 생겨, 새 판은 DJ 가 새 권한에 동의하면 방송을 켤 때 봇이 저절로 팔로우한다.
//  이 목록(서버 junlive_follows)은 그대로 둔다 — 새 권한에 아직 동의하지 않았거나 예전 판을 쓰는 DJ 용.
// 아래 함수들은 문서 없이 돈다(노드 시험에서 바로 불러 쓴다). 목록 한 줄 = access-admin.mjs normalizeDj 의 모양.
// 운영자 본인 계정(본계정 hanijun · 먼치킨 봇 계정 junlive): 팔로우할 대상이 아니라 접어 둔다.
export const OWNER_TAGS=['hanijun','junlive'];
export const FOLLOW_NOTE='스푼 앱에서 먼치킨 봇(@junlive)으로 DJ를 팔로우한 뒤 여기서 체크해 주세요. 먼치킨이 DJ를 팔로우해야 DJ가 먼치킨을 고정 매니저로 둘 수 있어요. 새 판은 DJ가 새 권한에 동의하면 방송을 켤 때 봇이 저절로 팔로우해요(이 목록은 그 전·예전 판을 쓰는 DJ용).';
// 한 줄이 어디에 들어가나: owner(운영자) · review(심사용 PC만) · blocked(쓸 수 있는 PC 없음 — 차단만) · approved(승인된 PC 있음) · pending(승인 대기만)
export function djKind(d,owners=OWNER_TAGS){
 if(owners.includes(d.tag))return'owner';
 if(d.approved>0)return'approved';
 if(d.pending>0)return'pending';
 return d.revoked>0||!d.review?'blocked':'review';
}
const KIND_TEXT={owner:'운영자',review:'심사용',blocked:'차단됨',approved:'승인됨',pending:'승인 대기'};
export function djStatusText(d,owners=OWNER_TAGS){const k=djKind(d,owners);return KIND_TEXT[k]+(k==='approved'&&d.revoked>0?` · 차단 ${d.revoked}대`:'');}
// 찾기: 고유닉(앞의 @ 빼고)·지금 닉네임·예전 닉네임·메모 중 하나에 들어 있으면
export function djMatches(d,q){
 const s=String(q??'').trim().replace(/^@/,'').toLowerCase();if(!s)return true;
 return[d.tag,d.nickname,...(d.nicknames||[]),d.note].some(v=>String(v??'').toLowerCase().includes(s));
}
// 목록 나누기·줄 세우기 → {main, folded, counts:{todo, done, folded}}. counts 는 찾기와 관계없이 전체로 센다.
// main(팔로우할 DJ): 아직 안 한 승인 DJ(먼저 등록한 순) → 아직 안 한 승인 대기 DJ(먼저 등록한 순) → 팔로우한 DJ(최근에 체크한 순).
// folded(접어 둠): 운영자 → 심사용 → 차단됨(각각 먼저 등록한 순).
// 팔로우함 = 운영자가 체크했거나(followedAt) 봇이 방송에 들어가 저절로 팔로우했거나(botAt — 2026-10-28 사용자 "봇이 알아서 팔로우 했으면 팔로우 체크 해줘")
export const followedWhen=d=>Math.max(Number(d?.followedAt)||0,Number(d?.botAt)||0);
export function followSections(list,{q='',owners=OWNER_TAGS}={}){
 const all=Array.isArray(list)?list:[],main=[],folded=[],counts={todo:0,done:0,folded:0};
 const order={owner:0,review:1,blocked:2},rank=d=>followedWhen(d)?2:djKind(d,owners)==='approved'?0:1;
 for(const d of all){
  const k=djKind(d,owners),inMain=k==='approved'||k==='pending';
  if(!inMain)counts.folded++;else if(followedWhen(d))counts.done++;else counts.todo++;
  if(djMatches(d,q))(inMain?main:folded).push(d);
 }
 const byTag=(a,b)=>a.tag<b.tag?-1:a.tag>b.tag?1:0;
 main.sort((a,b)=>rank(a)-rank(b)||(rank(a)===2?(followedWhen(b)-followedWhen(a)):(a.created-b.created))||byTag(a,b));
 folded.sort((a,b)=>order[djKind(a,owners)]-order[djKind(b,owners)]||a.created-b.created||byTag(a,b));
 return{main,folded,counts};
}

// ── 판 안내(2026-10-20, 1.0.0 준비 W4) ── 문제 있는 판을 쓰는 PC 에 승인을 확인할 때마다 글을 보인다(앱: 승인 창·본 창 띠, 업데이트를 바로 확인).
// 판 번호(이 판보다 낮으면)와 글이 모두 있어야 보낸다. 둘 중 하나를 비우면 보내지 않는다.
export const NOTICE_HINT='이 판보다 낮은 먼치킨을 쓰는 PC 에 승인을 확인할 때마다 아래 글을 보여 주고, 그 PC 는 새 버전을 바로 확인해요. 판 번호나 글을 비우면 보내지 않아요.';
export function noticeForm(s,escape){
 const below=typeof s.noticeBelow==='string'?s.noticeBelow:'',message=typeof s.noticeMessage==='string'?s.noticeMessage:'',on=Boolean(below&&message);
 return`<details class="notice-admin"${on?' open':''}><summary>판 안내 ${on?'<span class="pill">보내는 중</span>':'<span class="pill">꺼짐</span>'}</summary><p class="muted">${escape(NOTICE_HINT)}</p>
  <div class="toolbar"><label>이 판보다 낮으면 <input id="notice-below" value="${escape(below)}" maxlength="12" placeholder="예: 1.0.1" aria-label="이 판보다 낮은 판에 안내" style="width:110px"></label><button id="notice-save" class="primary" type="button">저장</button><button id="notice-off" type="button">안내 끄기</button></div>
  <textarea id="notice-message" maxlength="300" rows="3" aria-label="안내 글" placeholder="예: 이 판에 문제가 있어요. 먼치킨을 껐다 켜서 새 버전을 설치해 주세요." style="width:100%">${escape(message)}</textarea></details>`;
}
export function bindNotice(box,{api,toast,settings}){
 const save=async(body,done)=>{try{await api('access-admin/settings',body);toast(done);await settings();}catch(e){toast(e.message);}};
 box.querySelector('#notice-save').onclick=()=>void save({noticeBelow:box.querySelector('#notice-below').value,noticeMessage:box.querySelector('#notice-message').value},'판 안내를 저장했어요.');
 box.querySelector('#notice-off').onclick=()=>void save({noticeBelow:null,noticeMessage:''},'판 안내를 껐어요.');
}

export async function renderAccessAdmin({root,api,escape,num,head,toast,isCurrent}){
 let status=await api('access-admin');if(!isCurrent())return;
 let view='pending',q='',page=0;
 // 팔로우할 DJ: 마지막으로 받은 목록({djs, follows, reason, error, more})과 찾는 글
 let follow=null,followQ='';
 // 2026-11-07 화면 정리: 관리자 키 칸은 알맞은 너비로(저장 단추와 한 줄), 설명은 ⓘ. 승인 목록을 먼저, 팔로우할 DJ 는 그 아래, 키 바꾸기는 맨 아래 접는 칸.
 const keyForm=()=>`<section class="panel acc-key-panel"><h2>관리자 키 입력</h2><div class="toolbar acc-key"><input id="access-key" type="password" autocomplete="off" placeholder="관리자 키" aria-label="관리자 키"><button id="access-key-save" class="primary">저장</button></div><p class="calm-note">승인 서버를 만들 때 받은 관리자 키를 한 번만 넣어 주세요. 이 PC의 Windows 계정으로 암호화해 저장하고, 화면에는 다시 보여주지 않아요.</p></section>`;
 const paint=async()=>{
  if(!status.configured){root.innerHTML=head('사용 승인','먼치킨을 쓸 수 있는 PC를 승인하거나 막아요.')+keyForm();wireCalm(root);
   root.querySelector('#access-key').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();root.querySelector('#access-key-save').click();}};
   root.querySelector('#access-key-save').onclick=async()=>{const b=root.querySelector('#access-key-save');b.disabled=true;try{status=await api('access-admin/key',{key:root.querySelector('#access-key').value});toast('관리자 키를 저장했어요.');await paint();}catch(e){toast(e.message);b.disabled=false;}};return;}
  root.innerHTML=head('사용 승인','먼치킨을 쓸 수 있는 PC를 승인하거나 막아요. 요청 코드는 사용자가 시작 화면에서 보는 코드예요.')+
   `<section class="panel" id="access-settings"><p class="muted">설정을 불러오는 중…</p></section>
   <section class="panel acc-devices"><div class="acc-bar"><div class="tabs" id="access-tabs">${Object.entries(STATE_NAMES).map(([k,l])=>`<button data-access-view="${k}" class="${k===view?'active':''}">${l}</button>`).join('')}</div>
   <div class="toolbar"><input id="access-search" type="search" placeholder="닉네임·고유닉·요청 코드·메모 검색" aria-label="검색" value="${escape(q)}"><button id="access-refresh">새로고침</button></div></div><div id="access-list"></div></section>
   <section class="panel" id="season3-admin"></section>
   <section class="panel" id="follow-admin"><div class="panel-head"><div><h2>먼치킨이 팔로우할 DJ ${tipHtml(FOLLOW_NOTE)}</h2></div>
   <div class="toolbar"><input id="follow-search" type="search" placeholder="닉네임·고유닉·메모 찾기" aria-label="팔로우할 DJ 찾기" value="${escape(followQ)}"><button id="follow-refresh">새로고침</button></div></div><div id="follow-list"><p class="muted">불러오는 중…</p></div></section>
   ${foldHtml('⚙ 관리자 키 바꾸기','<p class="calm-note">키를 지우면 이 PC에서 승인 관리를 할 수 없어요. 승인 서버의 기기 목록은 그대로예요.</p><button id="access-key-remove">이 PC에서 관리자 키 지우기</button>',{key:'access-key'})}`;
  wireCalm(root);
  root.querySelectorAll('[data-access-view]').forEach(b=>b.onclick=()=>{view=b.dataset.accessView;page=0;root.querySelectorAll('[data-access-view]').forEach(x=>x.classList.toggle('active',x===b));void list();});
  let timer;root.querySelector('#access-search').oninput=e=>{q=e.target.value;page=0;clearTimeout(timer);timer=setTimeout(list,250);};
  root.querySelector('#access-refresh').onclick=()=>{void settings();void list();};
  root.querySelector('#access-key-remove').onclick=async()=>{if(!confirm('이 PC에서 관리자 키를 지울까요?'))return;try{status=await api('access-admin/key',{remove:true});await paint();}catch(e){toast(e.message);}};
  root.querySelector('#follow-search').oninput=e=>{followQ=e.target.value;paintFollows();};
  root.querySelector('#follow-refresh').onclick=()=>void follows();
  void mountSeason3Admin({box:root.querySelector('#season3-admin'),api,escape,num,toast});
  await Promise.all([settings(),list(),follows()]);
 };
 // 팔로우할 DJ: 받기 → 그리기. 승인 서버가 새 동작을 모르면(follows:false) 목록만 보이고 체크·메모는 막는다.
 const follows=async()=>{
  const box=root.querySelector('#follow-list');if(!box)return;box.innerHTML='<p class="muted">불러오는 중…</p>';
  try{const r=await api('access-admin/djs');if(!box.isConnected)return;follow=r;paintFollows();}
  catch(e){if(box.isConnected)box.innerHTML=`<p class="error">${escape(e.message)}</p>`;}
 };
 const paintFollows=()=>{
  const box=root.querySelector('#follow-list');if(!box||!follow)return;
  const on=follow.follows===true,s=followSections(follow.djs,{q:followQ});
  const day=t=>t?new Date(t).toLocaleDateString('ko-KR'):'—',when=t=>t?new Date(t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}):'—',short=t=>new Date(t).toLocaleDateString('ko-KR',{month:'numeric',day:'numeric'});
  const row=d=>{const k=escape(d.tag),others=(d.nicknames||[]).filter(n=>n!==d.nickname);return`<tr><td><label${d.botAt?' title="봇이 이 DJ 방송에 들어가 봇 계정으로 저절로 팔로우했어요"':''}><input type="checkbox" data-follow="${k}"${d.followedAt||d.botAt?' checked':''}${on&&!d.botAt?'':' disabled'} aria-label="${escape(d.nickname)}님을 팔로우함"> ${d.botAt?`봇이 팔로우함 <span class="muted">${escape(short(d.botAt))}</span>`:d.followedAt?`팔로우함 <span class="muted">${escape(short(d.followedAt))}</span>`:'<span class="muted">아직</span>'}</label></td><td>${escape(d.nickname)}${others.length?` <span class="muted">(${escape(others.join(', '))})</span>`:''}</td><td class="id">@${k} <button type="button" data-copy="${k}" aria-label="@${k} 고유닉 복사">복사</button></td><td class="numeric">${num(d.devices)}대</td><td class="muted">${day(d.created)}</td><td class="muted">${when(d.seen)}</td><td>${escape(djStatusText(d))}</td><td><input data-note="${k}" value="${escape(d.note)}" maxlength="80" placeholder="메모" aria-label="${escape(d.nickname)} 메모"${on?'':' disabled'}></td></tr>`;};
  const table=rows=>`<div class="table-wrap"><table><thead><tr><th>팔로우</th><th>닉네임</th><th>고유닉</th><th>기기</th><th>처음 등록</th><th>마지막 접속</th><th>승인</th><th>메모</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>`;
  const warn=on?'':`<p class="error">${escape(follow.reason==='old'?follow.error:'팔로우 표시를 불러오지 못해 목록만 보여요. '+(follow.error||''))}</p>`;
  box.innerHTML=warn+`<p class="muted">아직 팔로우하지 않은 DJ ${num(s.counts.todo)}명 · 팔로우함 ${num(s.counts.done)}명</p>`+
   (s.main.length?table(s.main):`<p class="empty mk-art mk-art-rest">${followQ.trim()?'찾는 DJ가 없어요.':'아직 등록한 DJ가 없어요.'}</p>`)+
   (s.folded.length?`<details><summary>목록에서 뺀 계정 ${num(s.folded.length)}개 <span class="muted">· 운영자·심사용·차단된 PC</span></summary>${table(s.folded)}</details>`:'')+
   (follow.more?'<p class="muted">처음 1,000명까지만 보여요.</p>':'');
  box.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.copy);toast(`@${b.dataset.copy} 고유닉을 복사했어요. 스푼 앱 검색에 붙여 넣어 주세요.`);}catch{toast('복사하지 못했어요. 고유닉을 직접 골라 복사해 주세요.');}});
  // 체크하면 바로 서버에 저장하고 줄을 다시 세운다(팔로우한 DJ 는 아래로 내려가 다음 할 DJ 가 위로 온다)
  box.querySelectorAll('[data-follow]').forEach(i=>i.onchange=async()=>{
   const d=follow.djs.find(x=>x.tag===i.dataset.follow),want=i.checked;if(!d)return;i.disabled=true;
   try{const r=await api('access-admin/follow',{tag:d.tag,followed:want});Object.assign(d,{followedAt:r.followedAt,note:r.note});toast(want?`${d.nickname}님을 팔로우함으로 표시했어요.`:`${d.nickname}님의 팔로우 표시를 풀었어요.`);paintFollows();}
   catch(e){toast(e.message);i.checked=!want;i.disabled=false;}
  });
  // 메모는 칸을 벗어나거나 Enter 를 누르면 저장
  box.querySelectorAll('[data-note]').forEach(i=>i.onchange=async()=>{
   const d=follow.djs.find(x=>x.tag===i.dataset.note);if(!d)return;i.disabled=true;
   try{const r=await api('access-admin/follow',{tag:d.tag,note:i.value});Object.assign(d,{followedAt:r.followedAt,note:r.note});i.value=r.note;toast('메모를 저장했어요.');}
   catch(e){toast(e.message);i.value=d.note;}
   i.disabled=false;
  });
 };
 const settings=async(change)=>{
  const box=root.querySelector('#access-settings');if(!box)return;
  try{
   const s=await api('access-admin/settings',change);if(!box.isConnected)return;
   // 심사용 안내·통계는 심사용을 아는 승인 서버(설정에 reviewPending 이 있음)일 때만 보인다. 서버를 고치기 전 화면은 예전 그대로.
   const review=Number.isFinite(s.reviewPending);
   box.innerHTML=`<div class="panel-head"><div><h2>자동 승인 ${s.autoApprove?'<span class="pill">켜짐</span>':'<span class="pill">꺼짐</span>'}</h2><p class="muted">${s.autoApprove?'베타 기간: 닉네임·고유닉을 입력한 새 PC는 바로 승인돼요. 차단한 PC는 다시 승인되지 않아요.':'정식 운영: 새 PC는 승인 대기로 들어오고, 여기서 승인해야 쓸 수 있어요.'}${review?' 심사용 PC는 이 스위치와 관계없이 바로 승인돼요. 막으려면 목록에서 차단해 주세요.':''}</p></div><button id="access-auto" class="${s.autoApprove?'':'primary'}">${s.autoApprove?'자동 승인 끄기':'자동 승인 켜기'}</button></div>
    <div class="stats"><div class="stat"><span>승인 대기</span><strong>${num(s.pending)}</strong></div><div class="stat"><span>승인됨</span><strong>${num(s.approved)}</strong></div><div class="stat"><span>차단됨</span><strong>${num(s.revoked)}</strong></div>${review?`<div class="stat"><span>심사용 대기</span><strong>${num(s.reviewPending)}</strong></div>`:''}</div>`;
   box.querySelector('#access-auto').onclick=()=>{if(s.autoApprove&&!confirm('자동 승인을 끌까요? 이제부터 새로 설치한 사람은 직접 승인해야 쓸 수 있어요. 이미 승인된 사람은 그대로예요.'))return;void settings({autoApprove:!s.autoApprove});};
   // 판 안내(2026-10-20): 승인 서버가 이 칸을 아는 판일 때만(설정 답에 noticeMessage). 모르는 서버에서는 칸을 보이지 않는다(저장해도 버려진다).
   if(typeof s.noticeMessage==='string'){box.insertAdjacentHTML('beforeend',noticeForm(s,escape));bindNotice(box,{api,toast,settings:()=>settings()});}
  }catch(e){if(e.status===403){status={...status,configured:false};toast(e.message);await paint();return;}box.innerHTML=`<p class="error">${escape(e.message)}</p>`;}
 };
 const list=async()=>{
  const box=root.querySelector('#access-list');if(!box)return;const asked=view+'|'+q+'|'+page;box.innerHTML='<p class="muted">불러오는 중…</p>';
  try{
   const r=await api('access-admin/devices?'+new URLSearchParams({state:view,q,page}));
   if(!box.isConnected||asked!==view+'|'+q+'|'+page)return;
   const actions=d=>[d.state!=='approved'?`<button class="primary" data-set="approved" data-id="${d.id}">${d.state==='revoked'?'다시 허용':'승인'}</button>`:'',d.state!=='revoked'?`<button data-set="revoked" data-id="${d.id}">차단</button>`:''].join('');
   const when=t=>t?new Date(t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}):'—';
   box.innerHTML=r.devices.length?`<div class="table-wrap"><table><thead><tr><th>닉네임</th><th>고유닉</th><th>요청 코드</th><th>메모</th><th>신청</th><th>마지막 확인</th><th>관리</th></tr></thead><tbody>${r.devices.map(d=>`<tr data-row="${d.id}"><td>${escape(d.nickname)||'<span class="muted">미입력</span>'}${d.review?' <span class="pill">심사용</span>':''}</td><td class="id">${escape(d.tag)}</td><td class="id">${escape(d.code)}</td><td><input data-label="${d.id}" value="${escape(d.label)}" maxlength="80" aria-label="메모" placeholder="메모"></td><td class="muted">${when(d.created)}</td><td class="muted">${when(d.seen)}</td><td>${actions(d)}<button data-set="${d.state}" data-id="${d.id}">메모 저장</button></td></tr>`).join('')}</tbody></table></div>
    <div class="pager"><span>${page+1} 페이지</span><div><button id="access-prev" ${page<=0?'disabled':''}>이전</button><button id="access-next" ${r.more?'':'disabled'}>다음</button></div></div>`:`<p class="empty">${q?'검색 결과가 없어요.':STATE_NAMES[view]+' 기기가 없어요.'}</p>`;
   box.querySelector('#access-prev')?.addEventListener('click',()=>{page--;void list();});
   box.querySelector('#access-next')?.addEventListener('click',()=>{page++;void list();});
   box.querySelectorAll('[data-set]').forEach(b=>b.onclick=async()=>{
    const d=r.devices.find(x=>x.id===b.dataset.id),state=b.dataset.set;
    if(state==='revoked'&&d.state!=='revoked'&&!confirm(`${d.nickname||d.code}님의 PC를 차단할까요? 다음 확인부터 먼치킨을 쓸 수 없어요.`))return;
    b.disabled=true;
    try{await api('access-admin/device',{id:d.id,state,label:box.querySelector(`[data-label="${d.id}"]`).value,revision:d.revision});toast(state===d.state?'메모를 저장했어요.':state==='approved'?'승인했어요.':'차단했어요.');void settings();await list();}
    catch(e){toast(e.message);b.disabled=false;}
   });
  }catch(e){box.innerHTML=`<p class="error">${escape(e.message)}</p>`;}
 };
 await paint();
}
