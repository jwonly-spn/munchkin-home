// 고장 스스로 찾기(2026-12-12 대격변 묶음 4 — 기획서 "'소리가 안 나요', '인사가 안 나가요'를 누르면 원인(매니저 권한 등)을 차례로 점검해요").
// 여는 곳: [도움] › 봇이 방송에 안 들어와요(UIUX 고침 2 — 예전 ⋯ 메뉴 [안 될 때 (고장 찾기)]) · 찾기(Ctrl K) "안 돼요" · 도우미 · 봇 연결 창 아래 글.
// 화면: "어떤 게 안 돼요?" 단추 다섯 개 + 그 밖의 문제 → 누르면 그 문제의 원인을 위에서부터 차례로 보고, 처음 걸린 곳에서 멈춰 고치는 단추 하나를 보여 준다.
//  끝까지 괜찮으면 "찾은 문제가 없어요" + [문제 보고 파일 만들기]·[문의하기].
// 읽기만 한다(아무것도 바꾸지 않는다 — 고치는 단추를 눌러야 그 화면으로 간다). 읽는 곳은 모두 이 PC 안: 시작 전 점검(start-check.js gatherCheck)이 모으는 것 + GET /api/bot/settings.
// 청취자 정보는 읽지도 보내지도 않는다(설정의 인사 글·신청곡 켜짐만 본다).
import {gatherCheck} from './start-check.js';
import {blockedNote,managerHow} from './manager-note.js';
import {josa} from './josa.js';
import {onPhone} from './where-saved.js';

export const FIX_TEXT=Object.freeze({
 title:'안 될 때 (고장 찾기)',
 ask:'어떤 게 안 돼요?',
 askSub:'누르면 먼치킨이 원인을 차례로 살펴봐요. 아무것도 바꾸지 않아요.',
 checking:'살펴보고 있어요',
 found:'여기서 막혔어요.',
 none:'찾은 문제가 없어요.',
 noneSub:'그래도 안 되면 문제 보고 파일을 만들어 상담원에게 보내 주세요.',
 // 상태를 못 읽은 줄이 있으면 "문제 없음"이라고 하지 않는다(2026-12-12 사용성 점검 4번 — 스푼 승인 대기 중인데 "찾은 문제가 없어요"가 나왔음)
 unknown:'확인하지 못했어요.',
 unknownSub:'읽지 못한 상태가 있어요. 잠시 뒤 [다시 살펴보기]를 눌러 주세요. 계속 그러면 상담원에게 물어봐 주세요.',
 back:'다른 문제 고르기',again:'다시 살펴보기',close:'닫기',
 report:'문제 보고 파일 만들기',ask2:'상담원에게 문의',
 notYet:'앞에서 막혀 아직 안 봤어요.',
 other:'그 밖의 문제',otherSub:'문제 보고 파일을 만들어 상담원에게 보내면 함께 찾아 드려요.',
});
// 고를 문제(차례 = 많이 묻는 차례). key 는 diagnose 의 갈래.
export const SYMPTOMS=Object.freeze([
 {key:'join',label:'봇이 방송에 안 들어와요'},
 {key:'greet',label:'입장 인사가 안 나가요'},
 {key:'sound',label:'효과음·TTS 소리가 안 나요'},
 {key:'command',label:'!명령어에 답이 없어요'},
 {key:'songs',label:'신청곡이 안 받아져요'},
]);

// 먼치킨 모바일(휴대폰 방송 — html[data-web])엔 효과음·TTS 를 틀 PC 가 없다 → "소리가 안 나요"는 고를 것에서 뺀다(2026-12-12 모바일 정리)
export const PHONE_HIDDEN_SYMPTOMS=Object.freeze(['sound']);
export const symptomsFor=(phone=onPhone())=>phone?SYMPTOMS.filter(s=>!PHONE_HIDDEN_SYMPTOMS.includes(s.key)):SYMPTOMS;

const ok=(key,title,text)=>({key,title,state:'ok',text});
const bad=(key,title,text,fix,how)=>({key,title,state:'bad',text,...(fix?{fix}:{}),...(how?{how}:{})});
const info=(key,title,text,fix,how)=>({key,title,state:'info',text,...(fix?{fix}:{}),...(how?{how}:{})});
// 상태를 읽지 못한 줄(참고로 두되 "문제 없음"이라고 말하지 않게 표시)
const unread=(key,title,text,fix)=>({...info(key,title,text,fix),unread:true});

// 봇이 방송에 들어갈 준비(모든 문제의 앞 단계) — 시작 전 점검 1번과 같은 판단 + 방 상태(못 들어감·다른 계정·방송 꺼짐)
function botChain(d,{needLive=true}={}){
 const rows=[],s=d.spoon||null,status=d.status||null,room=d.room||null;
 if(d.down)return[bad('engine','먼치킨 응답','먼치킨이 잠깐 응답하지 않아요. 10초쯤 뒤에 다시 살펴봐 주세요.')];
 if(status&&status.imported!==true)return[bad('records','기록','아직 기록을 만들지 않았어요. 기록이 있어야 봇이 방송에 들어가요.',{label:'홈에서 시작하기',go:'page:home'})];
 rows.push(ok('records','기록','기록이 준비돼 있어요.'));
 if(!s||s.available===false)return[...rows,unread('spoon','스푼 연결','스푼 연결 상태를 읽지 못했어요. 스푼 승인 대기 중이거나 잠깐 끊겼을 수 있어요. 잠시 뒤 다시 살펴봐 주세요.')];
 if(!s.linked)return[...rows,bad('spoon','스푼 연결','스푼에 연결하지 않았어요. 방송하는 DJ 계정으로 연결해 주세요.',{label:'스푼 연결하기',go:'connect'})];
 if(s.relink===true)return[...rows,bad('spoon','스푼 연결','스푼 연결을 다시 해야 해요. 새 권한이 생겨 한 번 더 "허용"이 필요해요.',{label:'스푼 다시 연결',go:'connect'})];
 rows.push(ok('spoon','스푼 연결','스푼에 연결돼 있어요.'));
 if(!s.enabled)return[...rows,bad('enabled','봇 켜기','봇이 꺼져 있어요. 꺼져 있으면 방송에 들어가지 않아요.',{label:'봇 켜러 가기',go:'page:spoonlink'})];
 if(status&&status.running!==true&&status.connection?.mode==='paused')return[...rows,bad('enabled','봇 켜기','봇을 멈춰 두었어요. 인사·명령어·포인트가 쉬고 있어요.',{label:'스푼 연결 화면',go:'page:spoonlink'})];
 rows.push(ok('enabled','봇 켜기','봇이 켜져 있어요.'));
 if(!needLive)return rows;
 const w=room?.wrongAccount;
 // 스푼이 방송을 먼저 끝냈는데 송출은 아직 방송 중으로 앎(kind 'ended') — 계정은 맞다(bot-shell.js LIVE_ENDED_TEXT 와 같은 안내, 다시 연결하라고 하지 않음)
 if(w&&typeof w==='object'&&w.kind==='ended')return[...rows,bad('ended','방송 들어가기','스푼에서 방송이 끝났어요. 송출에서 "방송 종료"를 누른 뒤 다시 시작하면 봇이 따라 들어가요.')];
 if(w&&typeof w==='object'&&w.kind){const n=typeof w.name==='string'&&w.name.trim()?`(${w.name.trim().slice(0,30)})`:'';return[...rows,bad('account','방송 계정',`스푼에 연결한 계정${n}이 방송하는 DJ 계정과 달라요. 방송하는 DJ 계정으로 다시 연결해 주세요.`,{label:'스푼 다시 연결',go:'connect'})];}
 if(room?.state==='blocked'||(Number.isFinite(room?.blockedSince)&&room?.state!=='live'))return[...rows,bad('room','방송 들어가기',blockedNote(room?.botName),{label:'다시 들어가기',go:'room-retry'})];
 if(room?.state!=='live')return[...rows,info('room','방송 들어가기','지금은 스푼 방송이 꺼져 있어요. 방송을 켜면 30초쯤 안에 봇이 들어와요. 켰는데도 안 들어오면 여기서 다시 살펴봐 주세요.')];
 rows.push(ok('room','방송 들어가기','봇이 지금 방송에 들어와 있어요.'));
 return rows;
}
const stopped=rows=>rows.some(r=>r.state==='bad'||r.state==='info'&&r.key==='room');

// 문제 하나를 살펴본다 → 줄 [{key,title,state:'ok'|'bad'|'info',text,fix?:{label,go},how?:[글…]}]. 막힌 곳(bad)에서 멈춘다.
//  d = gatherCheck 결과 + settings(GET /api/bot/settings 의 settings — 못 읽으면 null)
//  go: 'page:<화면>' · 'tool:<도구>' · 'connect'(스푼 연결 주의를 거쳐) · 'room-retry'(방송에 다시 들어가기) · 'studio'(송출 창)
export function diagnose(kind,d={}){
 const settings=d.settings&&typeof d.settings==='object'?d.settings:null,room=d.room||null;
 if(kind==='join')return botChain(d);
 if(kind==='greet'){
  const rows=botChain(d);if(rows.some(r=>r.state==='bad'))return rows;
  const name=String(room?.botName||'').trim().slice(0,40)||'먼치킨',live=room?.state==='live';
  if(live&&room?.joinWarning===true)return[...rows,bad('manager','봇 매니저',`봇 계정 ‘${name}’${josa(name,'이','가')} 아직 매니저가 아니에요. 매니저여야 스푼이 입장 알림을 보내 줘요.`,null,managerHow(name,room?.follow))];
  if(room?.joinSeenEver===true||room?.joinSeen===true)rows.push(ok('manager','봇 매니저','입장 알림을 받은 적이 있어요. 봇이 매니저예요.'));
  else rows.push(info('manager','봇 매니저',`봇 계정 ‘${name}’${josa(name,'을','를')} 고정 매니저로 두어야 입장 인사가 나가요. 방송 중에 누가 들어오면 여기서 확인돼요.`,null,managerHow(name,room?.follow)));
  if(!settings)return[...rows,unread('join-text','입장 인사 글','인사 설정을 읽지 못했어요.',{label:'입장 설정 열기',go:'page:entry'})];
  const join=Array.isArray(settings.autoSettings?.join)?settings.autoSettings.join.filter(r=>r&&r.enabled!==false&&String(r.text||'').trim()):[];
  const named=Array.isArray(settings.greetingRules)?settings.greetingRules.filter(r=>r&&r.enabled!==false&&String(r.text||'').trim()).length:0;
  if(!join.length&&!named)return[...rows,bad('join-text','입장 인사 글','입장 인사 글이 하나도 없어요. 글이 있어야 봇이 인사해요.',{label:'입장 인사 쓰러 가기',go:'page:entry'})];
  rows.push(ok('join-text','입장 인사 글',join.length?`입장 인사 글이 ${join.length}개 있어요.`:`조건별 지정 인사가 ${named}개 있어요.`));
  const cool=Number(settings.autoSettings?.reentryCooldownSec??60);
  if(cool>0)rows.push(info('cooldown','다시 들어온 사람',`같은 사람이 ${cool>=60?Math.round(cool/60)+'분':cool+'초'} 안에 다시 들어오면 인사를 쉬어요. 바로 나갔다 들어온 사람에게 인사가 없으면 이것 때문이에요.`,{label:'입장 설정 열기',go:'page:entry'}));
  return rows;
 }
 if(kind==='sound'){
  const rows=[],m=d.monitor;
  if(d.down||m==null)return[unread('player','소리 트는 창','소리 상태를 읽지 못했어요. 잠시 뒤 다시 살펴봐 주세요.',{label:'효과음 화면',go:'page:sound'})];
  if(m.enabled===false)return[bad('player','소리 트는 창','효과음·TTS 틀기가 꺼져 있어요.',{label:'효과음 화면',go:'page:sound'})];
  if(m.connected!==true)return[bad('player','소리 트는 창','효과음·TTS를 트는 창이 연결되지 않았어요. 효과음 화면을 한 번 열면 다시 이어져요.',{label:'효과음 화면 열기',go:'page:sound'})];
  rows.push(ok('player','소리 트는 창','소리를 틀 준비가 돼 있어요.'));
  if(Number(m.dropped)>0)rows.push(info('dropped','밀린 소리',`한꺼번에 몰려 건너뛴 소리가 ${Number(m.dropped).toLocaleString('ko-KR')}개 있어요. 너무 많이 몰리면 일부를 건너뛰어요.`));
  rows.push(info('speaker','PC 스피커','먼치킨 소리는 Windows 기본 스피커로 나가요. Windows 소리 설정의 출력 장치와 음량 믹서에서 먼치킨 음량을 확인해 주세요.',null,['작업 표시줄 오른쪽 아래 스피커 아이콘을 오른쪽 클릭해요.','"볼륨 믹서 열기"를 눌러요.','먼치킨 음량이 0이 아닌지, 출력 장치가 맞는지 봐요.','송출로 방송한다면 송출 창 소리 칸에서 "PC 소리"가 켜져 있는지도 봐요.']));
  return rows;
 }
 if(kind==='command'){
  const rows=botChain(d);if(stopped(rows))return rows;
  rows.push(info('name','명령어 이름','청취자가 친 글과 명령어 이름이 한 글자라도 다르면 답하지 않아요. 띄어쓰기도 봐요.',{label:'명령어 찾기',go:'tool:commands'}));
  rows.push(info('who','쓸 수 있는 사람·쉬는 시간','명령어마다 쓸 수 있는 사람과 쉬는 시간이 있어요. 매니저만 쓰게 했거나 방금 쓴 명령어면 답하지 않아요.',{label:'단축 명령어 화면',go:'page:hotkeys'}));
  return rows;
 }
 if(kind==='songs'){
  const rows=botChain(d,{needLive:false});if(rows.some(r=>r.state==='bad'))return rows;
  const s=settings?.songSettings;
  if(!settings)return[...rows,unread('songs-on','신청곡 켜기','신청곡 설정을 읽지 못했어요.',{label:'신청곡 화면',go:'page:songs'})];
  if(!s||s.enabled!==true)return[...rows,bad('songs-on','신청곡 켜기','신청곡이 꺼져 있어요. 켜야 청취자가 신청할 수 있어요.',{label:'신청곡 켜러 가기',go:'page:songs'})];
  rows.push(ok('songs-on','신청곡 켜기',`신청곡이 켜져 있어요. 청취자는 ${String(s.cmd||'!신청곡')} 제목 으로 신청해요.`));
  rows.push(info('limit','한 사람이 신청할 수 있는 곡',(Number(s.perPerson??1)>0?`한 사람이 한 번에 ${Number(s.perPerson??1)}곡까지 기다릴 수 있어요. 기다리는 곡이 차면 새 신청을 받지 않아요.${s.freeTags?.length?' 제한 없이 신청하게 고른 청취자는 몇 곡이든 돼요.':''}`:'한 사람이 몇 곡이든 신청할 수 있어요.')+' 신청을 마감했으면 다시 열어야 해요.',{label:'신청곡 화면',go:'page:songs'}));
  return rows;
 }
 return[];
}
// 맨 위 한 줄
//  막힌 곳이 없어도 읽지 못한 줄(unread)이 있으면 "확인하지 못했어요"
export function diagnoseSummary(rows){
 const hit=(rows||[]).find(r=>r.state==='bad');
 if(hit)return`${FIX_TEXT.found} ${hit.title}`;
 const miss=(rows||[]).find(r=>r.unread===true);
 return miss?`${FIX_TEXT.unknown} ${miss.title}`:FIX_TEXT.none;
}
export const diagnoseUnread=rows=>(rows||[]).some(r=>r.unread===true);

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function fixRowHtml(r,escape=esc){
 const mark=r.state==='ok'?'✓':r.state==='bad'?'!':'i',word=r.state==='ok'?'괜찮아요':r.state==='bad'?'여기가 문제예요':r.unread?'확인 못 함':'참고';
 const how=Array.isArray(r.how)&&r.how.length?`<details class="sc-how"><summary>하는 법</summary><ol>${r.how.map(t=>`<li>${escape(t)}</li>`).join('')}</ol></details>`:'';
 return `<li class="sc-row" data-state="${r.state==='bad'?'warn':escape(r.state)}" data-fixrow="${escape(r.key)}"><span class="sc-mark" aria-hidden="true">${mark}</span>`
  +`<div class="sc-words"><b>${escape(r.title)} <span class="sc-tag">${escape(word)}</span></b><span>${escape(r.text)}</span>${how}</div>`
  +(r.fix?`<button type="button" class="wd-btn${r.state==='bad'?' primary':''}" data-go="${escape(r.fix.go)}">${escape(r.fix.label)}</button>`:'')+'</li>';
}

// 창 열기. api(경로) · navigate(화면) · openTool(도구) · toast(글) · start(처음 고를 문제 — 없으면 고르기부터)
export function openFixFinder({api,navigate=()=>{},openTool=()=>{},toast=()=>{},start=null}={}){
 document.querySelector('dialog.ff-dialog')?.close();
 const d=document.createElement('dialog');d.className='ask-dialog mk-feel wd-dialog sc-dialog ff-dialog';d.setAttribute('aria-labelledby','ff-title');
 d.innerHTML=`<h2 id="ff-title">${esc(FIX_TEXT.title)}</h2><div class="ff-body"></div><div class="ask-actions ff-foot"></div>`;
 d.addEventListener('close',()=>d.remove());
 document.body.append(d);
 const body=d.querySelector('.ff-body'),foot=d.querySelector('.ff-foot');
 let kind=null,busy=false;
 const canReport=Boolean(window.studioWindow?.problemReport);
 function pick(){
  kind=null;
  body.innerHTML=`<p class="ff-ask"><b>${esc(FIX_TEXT.ask)}</b><span>${esc(FIX_TEXT.askSub)}</span></p><div class="ff-pick">${symptomsFor().map(s=>`<button type="button" class="ff-sym" data-sym="${esc(s.key)}">${esc(s.label)}</button>`).join('')}<button type="button" class="ff-sym ff-other" data-sym="other">${esc(FIX_TEXT.other)}</button></div>`;
  foot.innerHTML=`<button type="button" class="primary" data-ff="close">${esc(FIX_TEXT.close)}</button>`;
  body.querySelector('.ff-sym')?.focus();
 }
 function other(){
  kind='other';
  body.innerHTML=`<p class="ff-ask"><b>${esc(FIX_TEXT.other)}</b><span>${esc(FIX_TEXT.otherSub)}</span></p>`;
  foot.innerHTML=`<button type="button" data-ff="back">${esc(FIX_TEXT.back)}</button>${canReport?`<button type="button" data-ff="report">${esc(FIX_TEXT.report)}</button>`:''}<button type="button" class="primary" data-ff="support">${esc(FIX_TEXT.ask2)}</button>`;
 }
 async function look(k){
  if(busy)return;busy=true;kind=k;
  const label=SYMPTOMS.find(s=>s.key===k)?.label||'';
  body.innerHTML=`<p class="ff-ask"><b>${esc(label)}</b><span class="sc-sum" role="status">${esc(FIX_TEXT.checking)}</span></p><ul class="sc-list ff-list"></ul>`;
  foot.innerHTML=`<button type="button" data-ff="back">${esc(FIX_TEXT.back)}</button><button type="button" data-ff="again" disabled>${esc(FIX_TEXT.again)}</button><button type="button" class="primary" data-ff="close">${esc(FIX_TEXT.close)}</button>`;
  try{
   const [g,settings]=await Promise.all([gatherCheck({api}),(api?api('settings'):Promise.reject()).then(r=>r?.settings||null).catch(()=>null)]);
   if(!d.isConnected||kind!==k)return;
   const rows=diagnose(k,{...g,settings}),sum=body.querySelector('.sc-sum'),list=body.querySelector('.ff-list');
   list.innerHTML=rows.map(r=>fixRowHtml(r)).join('');
   const hit=rows.some(r=>r.state==='bad');
   sum.textContent=diagnoseSummary(rows);sum.dataset.warn=String(hit);
   if(!hit){const p=document.createElement('div');p.className='ff-none';p.innerHTML=`<span>${esc(diagnoseUnread(rows)?FIX_TEXT.unknownSub:FIX_TEXT.noneSub)}</span><span class="ff-none-acts">${canReport?`<button type="button" class="wd-btn" data-ff="report">${esc(FIX_TEXT.report)}</button>`:''}<button type="button" class="wd-btn" data-ff="support">${esc(FIX_TEXT.ask2)}</button></span>`;body.append(p);}
   (body.querySelector('[data-go].primary')||foot.querySelector('[data-ff="close"]'))?.focus();
  }catch{const sum=body.querySelector('.sc-sum');if(sum)sum.textContent='살펴보지 못했어요. 다시 살펴보기를 눌러 주세요.';}
  finally{busy=false;const a=foot.querySelector('[data-ff="again"]');if(a)a.disabled=false;}
 }
 async function go(where){
  if(where==='connect'){d.close();const c=window.junConnectHelp;if(c?.connect)c.connect();else void navigate('spoonlink');return;}
  if(where==='room-retry'){try{const r=await fetch('/api/open-room/reconnect',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(x=>x.json()).catch(()=>null);toast(r?.ok?'방송에 다시 들어가 보고 있어요. 30초쯤 뒤 다시 살펴봐 주세요.':'지금은 다시 들어갈 방송이 없어요.');}catch{toast('다시 들어가지 못했어요.');}return;}
  if(where==='studio'){d.close();if(typeof window.studioWindow?.openStudio!=='function'){toast('송출 프로그램을 직접 열어 주세요.');return;}/* 봇에는 송출 창이 없다(12/18 검토 8번) */void Promise.resolve(window.studioWindow.openStudio()).catch(()=>toast('송출 창을 열지 못했어요.'));return;}
  if(where.startsWith('tool:')){d.close();openTool(where.slice(5));return;}
  if(where.startsWith('page:')){d.close();void navigate(where.slice(5));}
 }
 d.addEventListener('click',e=>{
  const b=e.target?.closest?.('button');if(!b||!d.contains(b))return;
  if(b.dataset.sym){if(b.dataset.sym==='other')other();else void look(b.dataset.sym);return;}
  if(b.dataset.go){void go(b.dataset.go);return;}
  const a=b.dataset.ff;
  if(a==='close')d.close();
  else if(a==='back')pick();
  else if(a==='again'&&kind&&kind!=='other')void look(kind);
  else if(a==='report'){d.close();document.getElementById('problem-report')?.click();}
  else if(a==='support'){d.close();void import('./support-choice.js').then(m=>m.chooseSupport?.({notify:toast})).catch(()=>toast('문의 창을 열지 못했어요.'));}
 });
 if(start&&SYMPTOMS.some(s=>s.key===start)){pick();void look(start);}else pick();
 try{d.showModal();}catch{d.setAttribute('open','');}
 return d;
}
