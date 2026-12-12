// 방송 분위기 화면(방송 관리 → 방송 중 → 방송 분위기, 2026-10-22 사용자 요청)과 방송 상황판의 알림 한 줄(boardNotice).
// 엔진: /api/bot/f/mood (src/bot/features/mood.mjs). 탭 넷 — 숫자 돌파 축하 · 방송 시간 · 웃음 카운터 · 금지어. 탭마다 켜기·끄기(누르면 바로 저장).
// 탭 안의 칸은 [저장]을 눌러야 저장된다. 화면이 보이는 동안 3초마다 숫자만 새로 받는다(적던 칸은 그대로).
// render(ctx) ctx = {root,api,escape,head,toast,isCurrent,changed?,saved?} · boardNotice(data): data = 상황판의 features.mood
import {switchHtml,paintSwitch,ensureFeatureStyle} from './board-kit.js';
import {tipHtml,wireCalm} from './calm-ui.js';
import {headTip} from './games-ui.js';
// 2026-11-07 화면 정리: 탭은 작은 탭(켜진 탭은 점), 탭 설명은 제목 옆 ⓘ, 위 = 지금 숫자(·금지어 목록) → 아래 "⚙ 설정" 접는 칸(처음엔 닫힘), 긴 안내는 한 줄.

const STYLE_ID='md-style',POLL_MS=3000,TAB_KEY='jun-mood-tab',AUDIO_MAX=5*1024*1024;
const TABS=[['milestone','숫자 돌파 축하'],['time','방송 시간'],['laugh','웃음 카운터'],['banned','금지어']];
const ABOUT={
 milestone:'지금 청취자 수나 이번 방송 하트(좋아요+하트지원)가 정한 숫자를 처음 넘으면 봇이 채팅으로 축하해요. 숫자마다 방송에 한 번이에요.',
 time:'방송 시작부터 정한 간격마다 봇이 "방송 n시간째"를 채팅으로 알려요. 쉬어 가기 알림은 채팅으로 보내지 않고 이 화면과 상황판에만 보여요.',
 laugh:'채팅에 ㅋㅋ·ㅎㅎ(두 글자 이상)가 들어 있으면 웃음 한 번으로 세요. 숫자만 세고 채팅 내용·사람은 남기지 않아요.',
 banned:'청취자 채팅에 금지어가 들어 있으면 봇이 정중히 경고해요. 띄어쓰기·대소문자는 무시해요.'
};
const CSS=`
.md{display:grid;gap:14px;max-width:980px;font-size:15px;word-break:keep-all;overflow-wrap:break-word}
.md [hidden]{display:none!important}
.md-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-width:0}
.md-tabs{display:flex;flex-wrap:wrap;gap:4px;padding:3px;border-radius:10px;background:var(--soft);width:fit-content;max-width:100%}
.md .md-tabs button{border:0;background:none;color:var(--muted);border-radius:8px;padding:4px 14px;font-weight:600;font-size:14px;min-height:34px;cursor:pointer;display:inline-flex;gap:8px;align-items:center;white-space:nowrap}
.md .md-tabs button[aria-pressed=true]{background:var(--surface);color:var(--ink);box-shadow:0 1px 3px #0000001a}
.md-card h2{display:flex;align-items:center;gap:8px}
.md-hits{margin-top:14px}
.md-hits h3{display:flex;align-items:center;gap:10px;margin:0}
.md-dot{width:8px;height:8px;border-radius:50%;background:var(--line)}
.md-dot.on{background:var(--accent)}
.md-head{display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px}
.md-head>div{flex:1;min-width:220px}
.md h2{margin:0;font-size:19px;font-weight:800;color:var(--ink)}
.md-sub{color:var(--muted);margin:6px 0 0}
.md-live{display:flex;flex-wrap:wrap;gap:6px 18px;margin:14px 0 0;padding:12px 14px;border-radius:12px;background:var(--soft);color:var(--muted)}
.md-live b{color:var(--ink);font-size:17px;font-variant-numeric:tabular-nums}
.md-big{font-size:44px;font-weight:800;color:var(--ink);font-variant-numeric:tabular-nums;line-height:1.1}
.md-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:16px}
@media (max-width:640px){.md-grid{grid-template-columns:minmax(0,1fr)}}
.md-field{display:grid;gap:6px;font-weight:700;color:var(--ink);align-content:start;min-width:0}
.md-field small{font-weight:500;color:var(--muted);font-size:13px}
.md .md-field input:not([type=checkbox]):not([type=file]),.md .md-field textarea,.md-step input:not([type=file]){font:inherit;font-size:16px;font-weight:500;padding:10px 12px;border:1px solid var(--field-line,var(--line));border-radius:10px;background:var(--surface);color:var(--ink);min-height:44px;width:100%;box-sizing:border-box}
.md textarea{resize:vertical;min-height:72px}
.md-check{display:flex;align-items:center;gap:10px;font-weight:600;margin-top:14px;color:var(--ink)}
.md-check input{width:20px;height:20px}
.md h3{margin:18px 0 8px;font-size:16px;color:var(--ink)}
.md-steps{display:grid;gap:8px}
.md-step{display:grid;grid-template-columns:110px minmax(0,1fr) auto auto;gap:8px;align-items:center}
@media (max-width:640px){.md-step{grid-template-columns:90px minmax(0,1fr)}.md-step .md-snd,.md-step .md-x{grid-column:1/-1}}
.md-snd{display:flex;gap:6px;align-items:center;font-size:13px;color:var(--muted);flex-wrap:wrap}
.md-vol{display:inline-flex;align-items:center;gap:4px;font-weight:600}
.md .md-step .md-vol input{width:72px;min-height:36px;padding:4px 8px;font-size:14px}
.md-btn{min-height:44px;padding:10px 18px;border-radius:11px;font-size:16px;font-weight:700;white-space:nowrap;cursor:pointer;background:var(--soft);border:1px solid var(--line);color:var(--ink)}
.md-btn.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff)}
.md-btn.small{min-height:36px;padding:6px 12px;font-size:14px}
.md-btn:disabled{opacity:.5;cursor:not-allowed}
.md-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:18px}
.md .md-live{margin-top:12px}
.md-note{font-size:14px;color:var(--muted);margin:8px 0 0}
.md-rest{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;background:var(--blue-soft);border:2px solid var(--accent);border-radius:14px;padding:14px 18px;font-size:17px;font-weight:700;color:var(--ink)}
.md-rest span{flex:1;min-width:200px}
.md-list{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:2px;max-height:320px;overflow:auto}
.md-list li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;padding:9px 4px;border-bottom:1px solid var(--line)}
.md-list li:last-child{border-bottom:0}
.md-list .m{color:var(--muted);font-size:14px;white-space:nowrap}
`;
function style(){if(typeof document==='undefined')return;ensureFeatureStyle();if(document.getElementById(STYLE_ID))return;const el=document.createElement('style');el.id=STYLE_ID;el.textContent=CSS;document.head.append(el);}
const esc0=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('ko-KR');
const clock=t=>t?new Date(t).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'}):'—';
// 방송 시간 글(엔진 durationText 와 같은 모양): 90분 → "1시간 30분"
export function durationText(min){const m=Math.max(0,Math.round(Number(min)||0)),h=Math.floor(m/60),r=m%60;return h?(r?`${h}시간 ${r}분`:`${h}시간`):`${r}분`;}
// 을/를: 받침이 있으면 '을'(방송 시간을), 없으면 '를'(웃음 카운터를)
const eul=w=>{const c=String(w).charCodeAt(String(w).length-1)-0xAC00;return c>=0&&c<11172&&c%28?'을':'를';};
const ago=ms=>{const s=Math.max(0,Math.round((Number(ms)||0)/1000));return s<60?'방금':s<3600?`${Math.floor(s/60)}분 전`:`${Math.floor(s/3600)}시간 전`;};

// ── 방송 상황판의 기다리는 일 알림(board-ui.js 의 boardNotice 약속): 쉬어 가기 · 최근 10분 금지어 ──
export function boardNotice(data){
 if(!data||data.error)return null;const out=[];
 if(data.rest&&Number(data.rest.minutes)>0)out.push({text:`☕ 방송 ${durationText(data.rest.minutes)}째예요. 잠깐 물 한 잔 어때요?`,page:'mood',action:'확인'});
 if(Number(data.bannedRecent)>0)out.push({text:`금지어가 최근 10분 동안 ${fmt(data.bannedRecent)}번 나왔어요.`,page:'mood',action:'보기'});
 return out.length?out:null;
}

export async function render({root,api,escape=esc0,head,toast=()=>{},isCurrent=()=>true,changed,saved}){
 style();
 let data=null,draft=null,tab='milestone',timer=null,busy=false,dirty=false,failedOnce=false,formKey='',preview=null;
 try{const t=localStorage.getItem(TAB_KEY);if(TABS.some(([k])=>k===t))tab=t;}catch{}
 const alive=()=>isCurrent();
 root.innerHTML=(head?head('방송 분위기'):'<h1>방송 분위기</h1>')
  +'<div class="md" id="md-box"><section class="md-card"><p class="md-note">불러오는 중이에요.</p></section></div>';
 headTip(root,'숫자 돌파 축하 · 방송 시간 알림 · 웃음 카운터 · 금지어. 탭마다 켜고 끌 수 있고, 처음엔 모두 꺼져 있어요.');
 const box=root.querySelector('#md-box');
 const mark=()=>{if(!dirty){dirty=true;changed?.();}};
 const clear=()=>{if(dirty){dirty=false;saved?.();}};
 async function load(){
  // 가진 설정 판(rev)을 같이 보낸다: 같으면 엔진이 설정(효과음 파일 포함)을 다시 보내지 않는다 → 3초마다 숫자만 받는다.
  let next;try{next=await api(data?.settings&&data.groupRevision?'f/mood?rev='+encodeURIComponent(data.groupRevision):'f/mood');failedOnce=false;}
  catch(e){if(!alive())return;if(!data)box.innerHTML=`<section class="md-card"><p class="md-note">${escape(e.message)}</p></section>`;else if(!failedOnce){failedOnce=true;toast(e.message);}return;}
  if(!alive())return;
  if(next.settings===undefined){if(data?.settings&&next.groupRevision===data.groupRevision)next.settings=data.settings;else{try{next=await api('f/mood');}catch{return;}if(!alive())return;}}
  const fresh=!data||next.groupRevision!==data.groupRevision;data=next;
  if(!draft||fresh&&!dirty)draft=structuredClone(data.settings);
  paint();
 }
 function schedule(){clearTimeout(timer);if(!alive())return;timer=setTimeout(async()=>{if(!alive())return;if(!document.hidden&&!busy)await load();schedule();},POLL_MS);}
 async function act(button,fn,ok){
  busy=true;if(button)button.disabled=true;let good=false;
  try{await fn();good=true;if(ok)toast(ok);}catch(e){toast(e.message);}finally{busy=false;if(button?.isConnected)button.disabled=false;}
  if(alive())await load();return good;
 }
 const saveValue=value=>api('settings',{group:'moodSettings',value,groupRevisions:{moodSettings:data.groupRevision}});

 // ── 그리기: 틀(쉬어 가기 띠·탭 줄·카드)은 탭이 바뀌거나 저장된 설정이 바뀔 때만 다시 만든다. 숫자 칸은 받을 때마다 바꾼다. ──
 function paint(){
  const key=`${tab}:${data.groupRevision}:${dirty?1:0}`;
  if(!box.querySelector('.md-tabs')||formKey!==key&&!dirty){formKey=key;frame();}
  paintTabs();paintLive();
 }
 function frame(){
  box.innerHTML=`<div class="md-rest" data-rest hidden></div>
   <div class="md-tabs" role="tablist">${TABS.map(([k,label])=>`<button type="button" role="tab" data-tab="${k}" aria-pressed="${k===tab}"><i class="md-dot" data-dot="${k}"></i>${label}</button>`).join('')}</div>
   <section class="md-card"><div class="md-head"><div><h2>${TABS.find(([k])=>k===tab)[1]} ${tipHtml(ABOUT[tab],'이 탭 설명')}</h2></div>
    ${switchHtml(TABS.find(([k])=>k===tab)[1]+' 쓰기',draft[tab]?.enabled===true,{attrs:'data-act="onoff"',hint:'누르면 바로 저장돼요.'})}</div>
    <div class="md-live" data-live></div>
    ${tab==='banned'?'<div class="md-hits"><h3>이번 방송에 나온 금지어 <button type="button" class="md-btn small" data-act="clear">목록 비우기</button></h3><ul class="md-list" data-hits></ul><p class="calm-note">이 목록은 따로 저장하지 않아서, 방송이 끝나면 사라져요.</p></div>':''}
    <details class="calm-fold cg-in-card" data-calm-key="mood-settings"><summary><span><i class="ui-gear" aria-hidden="true"></i>설정</span><span class="calm-sub" data-savenote-sub></span></summary><div class="calm-fold-body">
    <div data-form>${form()}</div>
    <div class="md-actions"><button type="button" class="md-btn primary" data-act="save">저장</button><span class="md-note" data-savenote></span></div>
    </div></details>
   </section>`;
  wireCalm(box);
  bind();
 }
 function paintTabs(){
  for(const [k]of TABS){const d=box.querySelector(`[data-dot="${k}"]`);if(d)d.classList.toggle('on',data.settings?.[k]?.enabled===true);}
  paintSwitch(box.querySelector('[data-act="onoff"]'),data.settings?.[tab]?.enabled===true);
  const note=box.querySelector('[data-savenote]');if(note){const t=dirty?'저장하지 않은 변경이 있어요':'';if(note.textContent!==t)note.textContent=t;}
  const sub=box.querySelector('[data-savenote-sub]');if(sub){const t=dirty?'저장하지 않은 변경이 있어요':'';if(sub.textContent!==t)sub.textContent=t;}
 }
 function paintLive(){
  const rest=box.querySelector('[data-rest]');
  if(rest){const r=data.rest;rest.hidden=!r;if(r){const html=`<span>☕ 방송 ${escape(durationText(r.minutes))}째예요. 물 한 잔 마시며 잠깐 쉬어 가요. <small>(${escape(ago(r.ago))} · 채팅으로는 보내지 않았어요)</small></span><button type="button" class="md-btn small" data-act="rest-ok">확인</button>`;if(rest.dataset.html!==html){rest.dataset.html=html;rest.innerHTML=html;rest.querySelector('[data-act="rest-ok"]').onclick=e=>act(e.currentTarget,()=>api('f/mood/rest-ok',{}),null);}}}
  const live=box.querySelector('[data-live]');if(!live)return;
  const off=!data.onAir?'<span>방송 중이 아니에요. 방송이 시작되면 숫자가 보여요.</span>':'';
  let html='';
  if(tab==='milestone'){const m=data.milestone;html=off||`<span>지금 청취자 <b>${m.listenersNow==null?'—':fmt(m.listenersNow)}</b>명</span><span>이번 방송 하트 <b>${m.heartsNow==null?'—':fmt(m.heartsNow)}</b>개</span><span>넘은 단계: 청취자 ${m.listeners.length?m.listeners.map(fmt).join(', '):'아직 없음'} · 하트 ${m.hearts.length?m.hearts.map(fmt).join(', '):'아직 없음'}</span>`;}
  if(tab==='time'){const t=data.time;html=off||`<span>방송 시작 <b>${clock(t.startedAt)}</b></span><span>지금 <b>${t.elapsedMs==null?'—':escape(durationText(Math.floor(t.elapsedMs/60000)))}</b>째</span><span>다음 채팅 알림 <b>${clock(t.nextChatAt)}</b></span><span>다음 쉬어 가기 <b>${clock(t.nextRestAt)}</b></span>`;}
  if(tab==='laugh'){const l=data.laugh;html=`<span>오늘 웃음 <span class="md-big">${fmt(l.count)}</span>번</span>${l.next?`<span>다음 알림 <b>${fmt(l.next)}</b>번</span>`:'<span>저절로 알리지 않아요</span>'}`;}
  if(tab==='banned'){const b=data.banned;html=`<span>이번 방송 <b>${fmt(b.rows.length)}</b>번 · 최근 10분 <b>${fmt(b.recent)}</b>번</span><span>스푼 API 로는 채팅을 지울 수 없어요. 봇은 경고 글만 보내요.</span>`;}
  if(live.dataset.html!==html){live.dataset.html=html;live.innerHTML=html;}
  if(tab==='banned'){const list=box.querySelector('[data-hits]');if(list){const rows=data.banned.rows;const h=rows.length?rows.map(r=>`<li><span><b>${escape(r.nickname)}</b> · ${escape(r.word)}${r.warned?'':' <small>(경고 쉼)</small>'}</span><span class="m">${clock(r.at)}</span></li>`).join(''):'<li><span>아직 없어요</span></li>';if(list.dataset.html!==h){list.dataset.html=h;list.innerHTML=h;}}}
 }

 // ── 탭마다 칸(지금 고치는 값 draft 로 그린다) ──
 const v=(path)=>path.split('.').reduce((o,k)=>o?.[k],draft);
 const textField=(path,label,help,{area=false,max=300}={})=>`<label class="md-field">${label}${area?`<textarea data-k="${path}" data-t="text" maxlength="${max}" rows="3">${escape(v(path)??'')}</textarea>`:`<input data-k="${path}" data-t="text" maxlength="${max}" value="${escape(v(path)??'')}">`}${help?`<small>${help}</small>`:''}</label>`;
 const numField=(path,label,help,min,max)=>`<label class="md-field">${label}<input type="number" data-k="${path}" data-t="int" min="${min}" max="${max}" value="${escape(v(path)??'')}">${help?`<small>${help}</small>`:''}</label>`;
 const checkField=(path,label)=>`<label class="md-check"><input type="checkbox" data-k="${path}" data-t="bool"${v(path)!==false?' checked':''}>${label}</label>`;
 function stepRows(kind){
  const rows=draft.milestone?.[kind]||[];
  return `<div class="md-steps">${rows.map((r,i)=>`<div class="md-step"><input type="number" min="1" data-step="${kind}" data-i="${i}" data-f="at" value="${escape(r.at??'')}" aria-label="숫자">
   <input data-step="${kind}" data-i="${i}" data-f="text" maxlength="300" placeholder="빈칸이면 아래 기본 글" value="${escape(r.text??'')}" aria-label="이 단계만의 글">
   <span class="md-snd">${r.audioData?`🔊 ${escape(r.fileName||'효과음')} <label class="md-vol">음량<input type="number" min="0" max="100" data-step="${kind}" data-i="${i}" data-f="volume" value="${escape(r.volume??80)}" aria-label="음량"></label><button type="button" class="md-btn small" data-snd-play="${kind}:${i}">▶ 들어 보기</button><button type="button" class="md-btn small" data-snd-del="${kind}:${i}">소리 빼기</button>`:`<label class="md-btn small">소리 넣기<input type="file" accept="audio/*" hidden data-snd="${kind}:${i}"></label>`}</span>
   <button type="button" class="md-btn small md-x" data-del="${kind}:${i}">지우기</button></div>`).join('')}</div>
   ${rows.length<20?`<button type="button" class="md-btn small" data-add="${kind}" style="margin-top:8px">+ 숫자 더하기</button>`:''}`;
 }
 function form(){
  if(tab==='milestone')return `<h3>청취자 수</h3>${stepRows('listeners')}<h3>이번 방송 하트(좋아요+하트지원)</h3>${stepRows('hearts')}
   <div class="md-grid">${textField('milestone.listenerText','청취자 돌파 기본 글','{count} 자리에 숫자가 들어가요.',{area:true})}${textField('milestone.heartText','하트 돌파 기본 글','{count} 자리에 숫자가 들어가요.',{area:true})}</div>
   <p class="calm-note">청취자 수는 스푼 앱에 보이는 숫자와 봇이 센 숫자 중 큰 쪽으로 봐요. 방송 중간에 켜거나 숫자를 더하면, 이미 넘은 숫자는 조용히 넘어가요(지켜본 돌파만 축하해요).</p><p class="calm-note" data-pc-only>소리는 5MB까지 · 먼치킨을 켠 이 PC 스피커로 나와요(PC 소리가 방송에 들어가야 청취자도 들어요).</p>`;
  if(tab==='time')return `${checkField('time.chat','채팅으로 "방송 n시간째" 알리기')}
   <div class="md-grid">${numField('time.everyMin','채팅 알림 간격(분)','60 = 1시간마다 · 10~720',10,720)}${textField('time.text','알림 글','{time} 자리에 "2시간" 같은 시간이 들어가요.',{area:true})}</div>
   ${checkField('time.rest','DJ 에게만 "쉬어 가기" 알림(채팅으로 보내지 않아요)')}
   <div class="md-grid">${numField('time.restEveryMin','쉬어 가기 간격(분)','120 = 2시간마다 · 10~720',10,720)}</div>
   <p class="calm-note">방송 시작 시각은 스푼 방송 정보로 정해요. 봇을 방송 중간에 켜도 지난 알림을 몰아서 보내지 않아요.</p>`;
  if(tab==='laugh')return `<div class="md-grid">${numField('laugh.every','몇 번마다 채팅으로 알릴까요','300 = 300번·600번…마다 · 0 이면 저절로 알리지 않아요',0,1000000)}${textField('laugh.text','알림 글','{count} 자리에 웃음 수가 들어가요.',{area:true})}
   ${textField('laugh.cmd','청취자 명령어(! 빼고)','청취자가 치면 지금 웃음 수를 답해요.',{max:30})}${numField('laugh.cooldownSec','명령어 쉬는 시간(초, 사람마다)','같은 사람이 다시 칠 때까지 · 0~3600',0,3600)}</div>`;
  if(tab==='banned')return `<div class="md-grid"><label class="md-field">금지어 (줄마다 하나, 50개까지)<textarea data-k="banned.words" data-t="lines" rows="6">${escape((draft.banned?.words||[]).join('\n'))}</textarea><small>띄어쓰기·대소문자는 무시해요. 한 말에 30글자까지.</small></label>
   ${textField('banned.text','경고 글','{nickname} 자리에 닉네임이 들어가요. 같은 사람에게는 1분에 한 번만 보내요.',{area:true})}</div>
   ${checkField('banned.includeStaff','DJ·매니저 채팅도 보기')}`;
  return '';
 }
 function set(path,value){const ks=path.split('.');let o=draft;for(const k of ks.slice(0,-1))o=o[k]??={};o[ks.at(-1)]=value;}
 function refill(){const f=box.querySelector('[data-form]');if(f){f.innerHTML=form();bindForm();paintLive();}}
 function bind(){
  for(const b of box.querySelectorAll('[data-tab]'))b.onclick=()=>{if(b.dataset.tab===tab)return;if(dirty&&!confirm('저장하지 않은 변경이 있어요. 버리고 다른 탭으로 갈까요?'))return;tab=b.dataset.tab;try{localStorage.setItem(TAB_KEY,tab);}catch{}draft=structuredClone(data.settings);clear();formKey='';paint();};
  const onoff=box.querySelector('[data-act="onoff"]');
  if(onoff)onoff.onclick=()=>{const was=data.settings?.[tab]?.enabled===true,label=TABS.find(([k])=>k===tab)[1];
   void act(onoff,async()=>{await saveValue({...data.settings,[tab]:{...data.settings[tab],enabled:!was}});if(draft[tab])draft[tab].enabled=!was;},was?`${label}${eul(label)} 껐어요.`:`${label}${eul(label)} 켰어요.`);};
  // 금지어 목록 비우기(금지어 탭의 지금 목록 칸)
  const clr=box.querySelector('[data-act="clear"]');if(clr)clr.onclick=()=>void act(clr,()=>api('f/mood/banned-clear',{}),'목록을 비웠어요.');
  box.querySelector('[data-act="save"]').onclick=e=>{const value={...structuredClone(draft),[tab]:{...draft[tab],enabled:data.settings?.[tab]?.enabled===true}};
   void act(e.currentTarget,async()=>{await saveValue(value);clear();formKey='';},'저장했어요.');};
  bindForm();
 }
 function bindForm(){
  const f=box.querySelector('[data-form]');if(!f)return;
  f.oninput=f.onchange=e=>{
   const el=e.target;
   if(el.dataset.k){const t=el.dataset.t;set(el.dataset.k,t==='int'?(el.value===''?0:Number(el.value)):t==='bool'?el.checked:t==='lines'?el.value.split('\n').map(s=>s.trim()).filter(Boolean):el.value);mark();paintTabs();return;}
   if(el.dataset.step){const row=draft.milestone[el.dataset.step][Number(el.dataset.i)];if(row){if(el.dataset.f==='at')row.at=Number(el.value)||0;else if(el.dataset.f==='volume')row.volume=Math.max(0,Math.min(100,Math.round(Number(el.value)||0)));else row.text=el.value;mark();paintTabs();}return;}
   if(el.dataset.snd&&e.type==='change'){const [kind,i]=el.dataset.snd.split(':'),file=el.files?.[0];if(!file)return;
    if(file.size>AUDIO_MAX){toast('효과음 파일은 5MB까지 넣을 수 있어요.');el.value='';return;}
    const reader=new FileReader();reader.onload=()=>{const row=draft.milestone[kind][Number(i)];if(!row)return;row.audioData=String(reader.result);row.fileName=file.name.slice(0,300);row.volume=row.volume??80;mark();refill();paintTabs();};reader.onerror=()=>toast('소리 파일을 읽지 못했어요.');reader.readAsDataURL(file);}
  };
  f.onclick=e=>{
   const add=e.target.closest?.('[data-add]'),del=e.target.closest?.('[data-del]'),sdel=e.target.closest?.('[data-snd-del]'),splay=e.target.closest?.('[data-snd-play]');
   // 들어 보기: 이 화면에서만(방송 소리로는 나가지 않는다) — 파일이 제대로 들어갔는지·음량 확인용
   if(splay){const [kind,i]=splay.dataset.sndPlay.split(':'),row=draft.milestone[kind]?.[Number(i)];if(!row?.audioData)return;try{preview?.pause();preview=new Audio(row.audioData);preview.volume=Math.max(0,Math.min(1,(row.volume??80)/100));preview.play().catch(()=>toast('이 소리 파일은 틀 수 없어요. 다른 파일(mp3·wav)로 넣어 주세요.'));}catch{toast('이 소리 파일은 틀 수 없어요.');}return;}
   if(add){const list=draft.milestone[add.dataset.add]??=[];const last=list.at(-1)?.at||0;list.push({at:last?last*2:10});mark();refill();paintTabs();return;}
   if(del){const [kind,i]=del.dataset.del.split(':');draft.milestone[kind].splice(Number(i),1);mark();refill();paintTabs();return;}
   if(sdel){const [kind,i]=sdel.dataset.sndDel.split(':'),row=draft.milestone[kind][Number(i)];if(row){delete row.audioData;delete row.fileName;delete row.volume;}mark();refill();paintTabs();return;}
  };
 }

 await load();
 schedule();
 return()=>{clearTimeout(timer);timer=null;try{preview?.pause();}catch{}preview=null;};
}
