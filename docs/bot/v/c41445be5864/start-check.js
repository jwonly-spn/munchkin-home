// 시작 전 점검(2026-12-12 대격변 묶음 3 — 기획서 "마이크·소리·봇 연결·매니저 권한(입장 인사에 필요)·통장 모드를 방송 전에 한 번에 봐요").
// 홈(상황판 무대) "방송 전"의 [시작 전 점검] · 바로 버튼 판의 [시작 전 점검]이 연다. 한 창에 줄마다 ✓ / 주의 / 참고 + 고치러 가는 단추 하나.
// 읽기만 한다(아무것도 바꾸지 않는다). 읽는 곳은 모두 이 PC 안: 본체 spoonLink('status') · /api/bot/status · /api/open-room · /api/effect-monitor · /api/bot/link · /api/bot/modules/bank.
// 매니저 권한: 스푼 공식 API 에는 "봇 계정이 매니저인가"를 묻는 길이 없다 — 봇 계정이 매니저일 때만 스푼이 입장 알림을 보내므로(bot-shell.js setupSteps 와 같은 판단)
//  입장 알림을 받은 적이 있거나(room.joinSeenEver) DJ 가 [매니저로 지정했어요]를 눌렀으면 ✓, 방송 중인데 입장 알림이 안 오면 주의, 그 밖에는 "방송을 켜면 알 수 있어요".
// 마이크는 송출 프로그램 일이라 송출이 켜져 있을 때 "송출 창에서 봐요"와 [송출 창 열기]만(봇은 송출의 마이크 상태를 받지 않는다).
// 청취자 정보는 읽지도 보내지도 않는다.
import {managerHow} from './manager-note.js';
import {josa} from './josa.js';

export const CHECK_TEXT=Object.freeze({
 title:'시작 전 점검',sub:'방송 전에 한 번 봐 두면 좋아요.',again:'다시 보기',close:'닫기',checking:'확인하고 있어요',
 ok:'괜찮아요',warn:'주의',info:'참고',allOk:'모두 괜찮아요. 방송을 시작해도 돼요.',
});
const MANAGER_KEY='jun-bot-manager-done';
const readLocal=k=>{try{return globalThis.localStorage?.getItem(k);}catch{return null;}};

// 모은 것 → 줄 [{key, title, state:'ok'|'warn'|'info', text, how?:[글…], fix?:{label, go}}]
//  d = {down, status, spoon, room, monitor, link, bank, managerDone}. 모르는 칸(null)은 그 줄을 "확인하지 못했어요"(주의 아님 — 참고)로.
//  go: 'page:<화면>' 은 그 화면으로 · 'studio' 는 송출 창 열기 · 'manager-done' 은 [매니저로 지정했어요] 표시.
export function checkRows(d={}){
 const rows=[],s=d.spoon||null,room=d.room||null,status=d.status||null;
 // 1. 봇 연결 · 스푼 로그인
 if(d.down)rows.push({key:'bot',title:'봇 연결',state:'warn',text:'먼치킨이 잠깐 응답하지 않아요. 곧 다시 이어져요.'});
 else if(status&&status.imported!==true)rows.push({key:'bot',title:'봇 연결',state:'warn',text:'기록을 먼저 만들어야 봇이 방송에 들어가요.',fix:{label:'홈에서 시작하기',go:'page:home'}});
 else if(!s||s.available===false)rows.push({key:'bot',title:'봇 연결 · 스푼 로그인',state:'info',text:'스푼 연결 승인을 기다리고 있어요.'});
 else if(!s.linked)rows.push({key:'bot',title:'봇 연결 · 스푼 로그인',state:'warn',text:'스푼에 연결하지 않았어요. 방송하는 DJ 계정으로 연결해 주세요.',fix:{label:'스푼 연결',go:'page:spoonlink'}});
 else if(s.relink===true)rows.push({key:'bot',title:'봇 연결 · 스푼 로그인',state:'warn',text:'스푼 연결을 다시 해야 해요.',fix:{label:'스푼 다시 연결',go:'page:spoonlink'}});
 else if(!s.enabled)rows.push({key:'bot',title:'봇 연결 · 스푼 로그인',state:'warn',text:'봇이 꺼져 있어요. 꺼져 있으면 방송에서 봇이 답하지 않아요.',fix:{label:'봇 켜러 가기',go:'page:spoonlink'}});
 else if(status&&status.running!==true&&status.connection?.mode==='paused')rows.push({key:'bot',title:'봇 연결 · 스푼 로그인',state:'warn',text:'봇을 멈춰 두었어요. 인사·명령어·포인트가 쉬고 있어요.',fix:{label:'스푼 연결 화면',go:'page:spoonlink'}});
 else rows.push({key:'bot',title:'봇 연결 · 스푼 로그인',state:'ok',text:room?.state==='live'?'지금 방송에서 봇이 일하고 있어요.':'스푼에 연결돼 있어요. 방송을 켜면 봇이 들어와요.'});
 // 2. 매니저 권한(입장 인사에 필요)
 const name=String(room?.botName||'').trim().slice(0,40)||'먼치킨',live=room?.state==='live';
 if(room?.joinSeenEver===true||room?.joinSeen===true)rows.push({key:'manager',title:'매니저 권한',state:'ok',text:live&&room?.joinSeen===true?'입장 알림을 받고 있어요. 봇이 매니저로 일해요.':'입장 알림을 받은 적이 있어요. 봇이 매니저예요.'});
 else if(live&&room?.joinWarning===true)rows.push({key:'manager',title:'매니저 권한',state:'warn',text:`입장 알림이 오지 않아요. 봇 계정 ‘${name}’${josa(name,'이','가')} 아직 매니저가 아니에요.`,how:managerHow(name,room?.follow)});
 else if(d.managerDone)rows.push({key:'manager',title:'매니저 권한',state:'ok',text:'매니저로 지정했다고 표시해 두었어요. 방송을 켜고 누가 들어오면 다시 확인돼요.'});
 else rows.push({key:'manager',title:'매니저 권한',state:'info',text:`입장 인사를 바로 하려면 봇 계정 ‘${name}’${josa(name,'을','를')} 고정 매니저로 두어야 해요. 방송을 켜고 누가 들어오면 여기서 확인돼요.`,how:managerHow(name,room?.follow),fix:{label:'매니저로 지정했어요',go:'manager-done'}});
 // 3. 통장
 if(d.bank==null)rows.push({key:'bank',title:'통장',state:'info',text:'통장 설정을 읽지 못했어요.',fix:{label:'통장 화면',go:'page:bank'}});
 else if(d.bank.enabled===false)rows.push({key:'bank',title:'통장',state:'info',text:'통장이 꺼져 있어요. 켜면 후원한 만큼 청취자마다 통장 잔액이 쌓여 룰렛·메뉴판에 쓸 수 있어요(DJ 가 받는 스푼은 그대로).',fix:{label:'통장 화면',go:'page:bank'}});
 else rows.push({key:'bank',title:'통장',state:'ok',text:'통장이 켜져 있어요. 후원한 만큼 청취자마다 통장 잔액이 쌓여요.'});
 // 4. 소리(효과음·TTS — 이 PC 의 Windows 기본 스피커로 나간다)
 const m=d.monitor;
 if(d.down||m==null)rows.push({key:'sound',title:'소리 (효과음·TTS)',state:'info',text:'소리 상태를 읽지 못했어요.',fix:{label:'효과음 화면',go:'page:sound'}});
 else if(m.connected!==true)rows.push({key:'sound',title:'소리 (효과음·TTS)',state:'warn',text:'효과음·TTS를 트는 창이 연결되지 않았어요. 이대로면 소리가 안 나요.',fix:{label:'효과음 화면',go:'page:sound'}});
 else rows.push({key:'sound',title:'소리 (효과음·TTS)',state:'ok',text:'소리를 틀 준비가 됐어요. Windows 기본 스피커와 먼치킨 음량으로 나와요.'});
 // 5. 송출 · 마이크(송출 일 — 켜져 있을 때 상태만)
 const l=d.link;
 if(!l||!l.online)rows.push({key:'studio',title:'송출 · 마이크',state:'info',text:'MUMU Studio가 꺼져 있어요. 스푼 앱으로 방송하면 괜찮아요.'});
 else rows.push({key:'studio',title:'송출 · 마이크',state:'ok',text:l.live?.liveId?'송출이 PC 방송 중이에요. 마이크는 송출 창 소리 칸에서 봐요.':'송출이 켜져 있어요. 마이크는 송출 창 소리 칸에서 봐요.',...(d.canOpenStudio?{fix:{label:'송출 창 열기',go:'studio'}}:{})});
 return rows;
}
// 맨 위 한 줄: 주의가 몇 개인지 · 주의는 없고 참고만 있으면 "참고 n개 · 문제는 없어요."(묶음 3 화면 검토 — "모두 괜찮아요" 아래에 기다림 줄이 있던 것)
export function checkSummary(rows){
 const list=rows||[],warn=list.filter(r=>r.state==='warn').length,info=list.filter(r=>r.state==='info').length;
 if(warn)return `주의 ${warn}개를 먼저 봐 주세요.`;
 return info?`참고 ${info}개 · 문제는 없어요.`:CHECK_TEXT.allOk;
}
// 줄 하나 HTML(문서 없이 — 시험에서 그대로)
export function rowHtml(r,escape){
 const mark=r.state==='ok'?'✓':r.state==='warn'?'!':'i',word=r.state==='ok'?CHECK_TEXT.ok:r.state==='warn'?CHECK_TEXT.warn:CHECK_TEXT.info;
 const how=Array.isArray(r.how)&&r.how.length?`<details class="sc-how"><summary>하는 법</summary><ol>${r.how.map(t=>`<li>${escape(t)}</li>`).join('')}</ol></details>`:'';
 return `<li class="sc-row" data-state="${escape(r.state)}" data-check="${escape(r.key)}"><span class="sc-mark" aria-hidden="true">${mark}</span>`
  +`<div class="sc-words"><b>${escape(r.title)} <span class="sc-tag">${escape(word)}</span></b><span>${escape(r.text)}</span>${how}</div>`
  +(r.fix?`<button type="button" class="wd-btn" data-fix="${escape(r.fix.go)}">${escape(r.fix.label)}</button>`:'')+'</li>';
}

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function getJson(url){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Object.assign(Error('HTTP '+r.status),{status:r.status});return r.json();}
// 지금 상태를 모은다(못 읽은 것은 null)
export async function gatherCheck({api}={}){
 const sw=globalThis.window?.studioWindow;
 const [spoon,status,room,monitor,link,bank]=await Promise.all([
  Promise.resolve(sw?.spoonLink?sw.spoonLink('status'):{available:false}).catch(()=>null),
  Promise.resolve(globalThis.window?.junApp?.status?.()||null).then(v=>v||(api?api('status'):null)).catch(()=>null),
  getJson('/api/open-room').catch(()=>null),
  getJson('/api/effect-monitor').catch(()=>null),
  getJson('/api/bot/link').catch(e=>e?.status===404?null:{online:false}),
  (api?api('modules/bank'):Promise.reject()).then(r=>r?.config&&typeof r.config==='object'?{enabled:r.config.enabled!==false}:null).catch(()=>null),
 ]);
 return{down:globalThis.document?.body?.dataset?.engine==='down',spoon,status,room,monitor,link,bank,managerDone:readLocal(MANAGER_KEY)==='1',canOpenStudio:typeof sw?.openStudio==='function'};
}

// 창 열기. navigate(화면) · toast(글)
export async function openStartCheck({api,toast=()=>{},navigate=()=>{}}={}){
 document.querySelector('dialog.sc-dialog')?.close();
 const d=document.createElement('dialog');d.className='ask-dialog mk-feel wd-dialog sc-dialog';d.setAttribute('aria-labelledby','sc-title');
 d.innerHTML=`<h2 id="sc-title">${esc(CHECK_TEXT.title)}</h2><p class="sc-sum" role="status">${esc(CHECK_TEXT.checking)}</p><ul class="sc-list"></ul>`
  +`<div class="ask-actions"><button type="button" data-sc="again">${esc(CHECK_TEXT.again)}</button><button type="button" class="primary" data-sc="close">${esc(CHECK_TEXT.close)}</button></div>`;
 d.addEventListener('close',()=>d.remove());
 document.body.append(d);
 const list=d.querySelector('.sc-list'),sum=d.querySelector('.sc-sum');
 let busy=false;
 async function paint(){
  if(busy)return;busy=true;d.querySelector('[data-sc="again"]').disabled=true;
  try{const rows=checkRows(await gatherCheck({api}));if(!d.isConnected)return;list.innerHTML=rows.map(r=>rowHtml(r,esc)).join('');sum.textContent=checkSummary(rows);sum.dataset.warn=String(rows.some(r=>r.state==='warn'));}
  catch{sum.textContent='점검하지 못했어요. 다시 보기를 눌러 주세요.';}
  finally{busy=false;const a=d.querySelector('[data-sc="again"]');if(a)a.disabled=false;}
 }
 d.addEventListener('click',e=>{
  const b=e.target?.closest?.('button');if(!b)return;
  if(b.dataset.sc==='close'){d.close();return;}
  if(b.dataset.sc==='again'){void paint();return;}
  const go=b.dataset.fix;if(!go)return;
  if(go==='manager-done'){try{localStorage.setItem(MANAGER_KEY,'1');}catch{}toast('매니저로 지정했다고 적어 두었어요.');void paint();return;}
  if(go==='studio'){d.close();if(typeof window.studioWindow?.openStudio!=='function'){toast('송출 프로그램을 직접 열어 주세요.');return;}/* 봇에는 송출 창이 없다(12/18 검토 8번) */void Promise.resolve(window.studioWindow.openStudio()).catch(()=>toast('송출 창을 열지 못했어요.'));return;}
  if(go.startsWith('page:')){d.close();void navigate(go.slice(5));}
 });
 try{d.showModal();}catch{d.setAttribute('open','');}
 d.querySelector('[data-sc="close"]')?.focus();
 await paint();
 return d;
}
