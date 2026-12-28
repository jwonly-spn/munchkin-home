// 하트 게이지 화면(방송 관리 → 하트 게이지)과 방송 상황판의 "진행 중" 한 줄(boardWidget).
// 엔진: /api/bot/f/gauge (src/bot/features/gauge.mjs). 화면이 보이는 동안 3초마다 새로 읽고, 숫자만 그 자리에서 바꾼다(적던 칸은 그대로).
// 색은 프로그램 색(var(--…))만 쓴다 → 어두운 모드에서도 그대로 맞는다.
// 켜기·끄기는 화면 머리줄의 스위치 하나("하트 게이지 쓰기"). boardStarts(data,scope)는 상황판의 바로 시작 단추(저장된 목표·보상으로).
import {savedText} from './where-saved.js';
import {switchHtml as headSwitchHtml,dockSwitch,restNote,RESUME_HTML,bindResume} from './board-kit.js';
import {lidHtml} from './listener-id.js';
import {foldHtml,wireCalm} from './calm-ui.js';
import {headTip} from './games-ui.js';
import {rewardChoices} from './season-kind.js';
// 2026-11-07 화면 정리: 설명은 제목 옆 ⓘ, "더 자세히"는 새 게이지 칸 아래 "⚙ 설정" 접는 칸, 명령어·지난 게이지는 맨 아래 접는 칸, 개인정보 안내는 한 줄.
const STYLE_ID='hg-style',POLL_MS=3000;
const CSS=`
.hg{display:grid;gap:14px;max-width:980px;font-size:15px;word-break:keep-all;overflow-wrap:break-word;}
.hg [hidden]{display:none!important}
.hg-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-width:0}
.hg-head{display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px}
.hg-head>div{flex:1;min-width:220px}
.hg h2{margin:0;font-size:19px;font-weight:800;display:flex;align-items:center;gap:10px;flex-wrap:wrap;color:var(--ink)}
.hg-sub{color:var(--muted);font-size:15px;margin:6px 0 0;overflow-wrap:break-word;word-break:keep-all}
.hg-btn{min-height:44px;padding:10px 18px;border-radius:11px;font-size:16px;font-weight:700;white-space:nowrap;cursor:pointer}
.hg-btn.ghost{background:var(--soft);border:1px solid var(--line);color:var(--ink)}
.hg-btn.warn{background:var(--blue-soft);border:2px solid var(--accent);color:var(--ink)}
.hg-btn:disabled{opacity:.5;cursor:not-allowed}
.hg-pill{display:inline-flex;align-items:center;font-size:14px;font-weight:700;border-radius:999px;padding:3px 11px;background:var(--blue-soft);color:var(--accent);white-space:nowrap}
.hg-pill.off{background:var(--soft);color:var(--muted)}
.hg-big{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin-top:16px}
.hg-big b{font-size:52px;font-weight:800;line-height:1.05;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:var(--ink)}
.hg-big small{font-size:20px;font-weight:700;color:var(--muted)}
.hg-big .hg-pct{margin-left:auto;font-size:30px;font-weight:800;color:var(--accent);font-variant-numeric:tabular-nums}
.hg-bar{display:block;height:16px;border-radius:999px;background:var(--soft);overflow:hidden;margin-top:10px}
.hg-bar>span{display:block;height:100%;border-radius:999px;background:var(--accent);transition:width .4s ease}
.hg-meta{display:flex;flex-wrap:wrap;gap:6px 18px;margin:12px 0 0;font-size:15px;color:var(--muted)}
.hg-meta b{color:var(--ink);font-size:17px}
.hg-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.hg-row2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:14px;margin-top:16px}
@media (max-width:600px){.hg-row2{grid-template-columns:minmax(0,1fr)}.hg-big b{font-size:42px}}
.hg-field{display:grid;gap:6px;font-weight:700;font-size:15px;min-width:0;color:var(--ink);align-content:start}
.hg .hg-field input:not([type=checkbox]),.hg .hg-field select{font:inherit;font-size:16px;font-weight:500;padding:10px 12px;border:1px solid var(--field-line,var(--line));border-radius:10px;background:var(--surface);color:var(--ink);min-height:44px;width:100%;box-sizing:border-box}
.hg-field.check{display:flex;align-items:center;gap:10px;font-weight:600}
.hg-field.check input{width:var(--target-min,20px);height:var(--target-min,20px);min-height:var(--target-min,0)}
.hg-group{margin-top:16px}
.hg-help{font-size:14px;font-weight:500;color:var(--muted)}
.hg-choices{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.hg .hg-choices button{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:10px;padding:9px 16px;font-weight:700;font-size:15px;min-height:44px;cursor:pointer}
.hg .hg-choices button[aria-pressed=true]{border-color:var(--accent);background:var(--blue-soft);color:var(--accent)}
.hg-reward{display:flex;flex-wrap:wrap;gap:12px;margin-top:12px}
.hg-reward .hg-field{flex:0 1 240px}
.hg-reward [data-for=text]{flex:1 1 280px}
.hg details:not(.calm-fold){margin-top:16px;border-top:1px solid var(--line);padding-top:12px}
.hg details:not(.calm-fold)>summary{cursor:pointer;font-weight:700;color:var(--muted);font-size:15px;min-height:32px}
.hg-card details.calm-fold.plain{margin-top:10px}
.hg>.calm-note{margin:0 4px}
.hg-adv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:12px}
@media (max-width:600px){.hg-adv{grid-template-columns:minmax(0,1fr)}}
.hg-cmds{background:var(--soft);border-color:transparent}
.hg-cmds b{font-size:16px;color:var(--ink)}
.hg-cmds code{font-family:inherit;font-weight:800;background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:1px 7px;user-select:all;color:var(--ink)}
.hg-cmds ul{margin:8px 0 0;padding-left:1.1em;font-size:15px;color:var(--ink)}
.hg-cmds li+li{margin-top:6px}
.hg-list{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:2px;max-height:360px;overflow:auto}
.hg-list li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 4px;border-bottom:1px solid var(--line);font-size:16px}
.hg-list li:last-child{border-bottom:0}
.hg-list .n{font-weight:700;min-width:0;overflow-wrap:break-word;word-break:keep-all;color:var(--ink)}
.hg-list .n small{font-weight:500;color:var(--muted);font-size:13px;margin-left:6px}
.hg-list .m{color:var(--muted);font-size:14px;white-space:nowrap;font-variant-numeric:tabular-nums}
.hg-note{font-size:14px;color:var(--muted);margin:0}
.hg-hint{font-size:15px;color:var(--muted);margin:12px 0 0;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.hg-hint.warn{color:var(--ink);background:var(--blue-soft);border-radius:10px;padding:10px 12px}
.hg-hint:empty{display:none}
.hg-hist{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:8px;font-size:15px}
.hg-hist li{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;color:var(--ink)}
.hg-hist li span:last-child{color:var(--muted)}
/* 상황판 "진행 중" 칸: 테두리·바탕은 상황판 칸(.jb-run) 한 겹만. 좁으면 숫자가 다음 줄로 내려가고, 숫자는 잘리지 않는다 */
.hg-run.hg-run{word-break:keep-all;overflow-wrap:break-word;display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 16px;min-width:0;width:100%;text-align:left;font:inherit;color:var(--ink);cursor:pointer;min-height:48px;box-sizing:border-box}
.jb-run-in>.hg-run.hg-run{border:0;border-radius:0;background:transparent;padding:0;min-height:0;flex:1 1 auto;flex-wrap:nowrap}
.hg-run .k{font-size:14px;color:var(--muted);font-weight:700;white-space:nowrap}
.hg-run .v{font-size:16px;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}
.hg-run .hg-bar{flex:1 1 60px;height:10px;margin:0;min-width:40px}
@media (prefers-reduced-motion:reduce){.hg-bar>span{transition:none}}
`;
function style(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const el=document.createElement('style');el.id=STYLE_ID;el.textContent=CSS;document.head.append(el);}
const fmt=n=>Number(n||0).toLocaleString('ko-KR');
const esc0=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pctOf=(p,goal)=>goal>0?Math.max(0,Math.min(100,Math.floor(p*100/goal))):0;
const day=t=>t?new Date(t).toLocaleDateString('ko-KR',{month:'long',day:'numeric'}):'';
const MILESTONE_CHOICES=[['25,50,75','25% · 50% · 75%에 한 번씩'],['50','50%에만'],['','안내하지 않기']];
const END_WHY={dj:'DJ가 끝냈어요',ended:'방송이 끝나 접었어요',newLive:'다른 방송이 시작돼 접었어요',goal:'달성했어요'};
const endWhy=g=>g.endReason==='dj'&&g.endedBy==='manager'?'매니저가 끝냈어요':END_WHY[g.endReason]||'끝났어요';
const STATE_WORD={granted:'줬어요',queued:'다음에 봇을 켜면 들어가요',pending:'주는 중',failed:'못 줬어요'};
// '직접 정하기' 보상은 봇이 주지 않고 DJ가 전달할 목록에 넣는다
const STATE_WORD_CUSTOM={granted:'전달할 목록에 넣었어요',manual:'DJ가 직접 전달',pending:'목록에 넣는 중',failed:'목록에 못 넣었어요'};

// 방송 상황판 "진행 중" 한 줄. 진행 중(또는 방금 달성)일 때만 보이고, 아니면 칸을 숨긴다. → 보이면 true
// 상황판이 2~3초마다 다시 불러도 같은 상태면 막대 길이와 숫자만 바꾼다(단추를 새로 만들지 않아 누르던 것·초점이 그대로).
export function boardWidget(el,data,ctx={}){
 if(!el)return false;style();
 const d=data&&typeof data==='object'?data:{},escape=ctx.escape||esc0;
 if(d.active!==true){el.hidden=true;el.innerHTML='';if(el.dataset)delete el.dataset.hgStatus;return false;}
 const done=d.status==='done',pct=done?100:pctOf(d.progress,d.goal),value=`${fmt(done?d.goal:d.progress)} / ${fmt(d.goal)}`,label=`하트 게이지 ${done?'달성':pct+'%'}`;
 el.hidden=false;
 const row=el.dataset?.hgStatus===d.status?el.querySelector?.('.hg-run'):null;
 if(row){
  const fill=row.querySelector('.hg-bar>span'),v=row.querySelector('.v');
  if(fill&&fill.style.width!==pct+'%')fill.style.width=pct+'%';if(v&&v.textContent!==value)v.textContent=value;if(row.getAttribute('aria-label')!==label)row.setAttribute('aria-label',label);
 }else{
  el.innerHTML=`<button type="button" class="hg-run" title="하트 게이지 화면 열기" aria-label="${escape(label)}"><span class="k">${done?'하트 게이지 달성':'하트 게이지'}</span><span class="hg-bar" aria-hidden="true"><span style="width:${pct}%"></span></span><span class="v">${escape(value)}</span></button>`;
  if(el.dataset)el.dataset.hgStatus=String(d.status||'');
 }
 const button=el.querySelector?.('.hg-run');if(button&&typeof ctx.navigate==='function')button.onclick=()=>ctx.navigate('gauge');
 return true;
}

// 저장하지 않은 변경 알리기(방송 관리 창의 changed·saved): 칸(area)마다 고친 것을 모아, 처음 고칠 때 changed(), 모두 저장하거나 버리면 saved().
export function unsavedEdits(changed,saved){const on=new Set();return{mark(area='form'){const first=!on.size;on.add(area);if(first&&typeof changed==='function')changed();},clear(area){const had=on.size;if(area===undefined)on.clear();else on.delete(area);if(had&&!on.size&&typeof saved==='function')saved();},has:area=>area===undefined?on.size>0:on.has(area)};}
// 화면 머리줄의 켜기·끄기 스위치(누르면 바로 저장된다). 모든 봇 기능 화면이 같은 모양(board-kit.js).
export function switchHtml(on){return headSwitchHtml('하트 게이지 쓰기',on,{attrs:'data-act="onoff"',hint:'끄면 채팅 명령어에 답하지 않고 하트도 세지 않아요. 누르면 바로 저장돼요.'});}
// 상황판의 바로 시작 단추: 켜 두었고 봇이 일하고 있고 진행 중인 게이지가 없을 때(지난 보상이 남아 있으면 화면에서 확인하고 시작한다).
// 저장된 목표·약속·보상으로 시작한다(설정은 바꾸지 않는다).
export function boardStarts(data,scope={}){
 const s=data?.start;if(!data||data.active||s?.enabled!==true||s.owed||scope.running!==true||scope.ready!==true)return[];
 const goal=fmt(s.goal),title=String(s.title||'').trim();
 return[{key:'gauge',label:'하트 게이지',ask:`목표 ${goal}개${title?` · ${title}`:''} · 한 번 더 누르면 시작해요`.slice(0,60),run:async ctx=>{await ctx.api('f/gauge/start',{remember:false});return '하트 게이지를 시작했어요.';}}];
}

// 두 번 눌러야 하는 단추(되돌릴 수 없는 일): 처음 누르면 글이 바뀌고 4초 안에 한 번 더 누르면 실행.
// need(): 물어볼 필요가 있을 때만 두 번(없으면 바로 실행). confirmText 는 글 또는 글을 만드는 함수.
// 누르는 동안 단추를 잠그는 일은 fn 이 한다(act(단추,…)).
function twoStep(button,confirmText,fn,need=()=>true){
 const label=button.textContent;
 const reset=()=>{clearTimeout(button.hgTimer);button.dataset.armed='';button.textContent=label;button.classList.remove('warn');};
 button.onclick=()=>{
  if(button.dataset.armed!=='1'&&need()){button.dataset.armed='1';button.textContent=typeof confirmText==='function'?confirmText():confirmText;button.classList.add('warn');clearTimeout(button.hgTimer);button.hgTimer=setTimeout(reset,4000);return;}
  reset();return fn();
 };
}

// 켜기·끄기는 누르면 바로 저장한다. 새 게이지 칸(목표·약속·보상)은 [게이지 시작], "더 자세히"는 [설정 저장]을 눌러야 저장한다.
// changed·saved: 방송 관리 창이 넘겨 주면 저장하지 않은 변경을 알린다(다른 화면으로 갈 때 묻게).
export async function render({root,api,escape=esc0,head,toast=()=>{},isCurrent=()=>true,changed,saved}){
 style();
 let data=null,timer=null,stopped=false,mode='',setupOpen=false,busy=false,failedOnce=false;
 const alive=()=>!stopped&&isCurrent(),edits=unsavedEdits(changed,saved);
 root.innerHTML=(head?head('하트 게이지'):'<h1>하트 게이지</h1>')+'<div class="hg" id="hg-box"><section class="hg-card"><p class="hg-note">불러오는 중이에요.</p></section></div>';
 headTip(root,'목표 하트를 정하면 봇이 진행 상황을 알려 주고, 다 모이면 하트를 보낸 사람에게 보상을 줘요.');
 const box=root.querySelector('#hg-box'),$=s=>box.querySelector(s);
 bindResume(box,{api,toast,after:()=>load()});
 // 새 게이지 칸에 적으면 'setup', "더 자세히" 칸이면 'adv'
 const onEdit=e=>{const t=e.target;if(t?.closest?.('#hg-setup'))edits.mark(t.closest('details')?'adv':'setup');};
 box.addEventListener?.('input',onEdit);box.addEventListener?.('change',onEdit);
 async function load(){
  let next;try{next=await api('f/gauge');failedOnce=false;}
  catch(e){if(!alive())return;if(!data)box.innerHTML=`<section class="hg-card"><p class="hg-hint warn">${escape(e.message)}</p></section>`;else if(!failedOnce){failedOnce=true;toast(e.message);}return;}
  if(!alive())return;data=next;paint();
 }
 function schedule(){clearTimeout(timer);if(!alive())return;timer=setTimeout(async()=>{if(!alive())return;if(!document.hidden&&!busy)await load();schedule();},POLL_MS);}
 // → 성공하면 true
 async function act(button,fn,ok){
  busy=true;if(button)button.disabled=true;let good=false;
  try{await fn();good=true;if(ok)toast(ok);}catch(e){toast(e.message);}finally{busy=false;if(button&&button.isConnected)button.disabled=false;}
  if(alive())await load();
  return good;
 }
 const kindOf=g=>!g?'idle':g.status==='live'?(g.sameLive?'live':'idle'):g.status;

 // ── 그리기 ──
 function paint(){
  const g=data.current,kind=kindOf(g),next=`${kind}:${g?.id||''}:${setupOpen?1:0}:${data.enabled?1:0}`;
  if(next!==mode){const keep=readForm();mode=next;box.innerHTML=layout(kind,g);wireCalm(box);dockSwitch(root,box.querySelector('.jf-switch'));bind(kind,g);if(keep)writeForm(keep);if(!box.querySelector('#hg-setup'))edits.clear();}
  update(kind,g);
 }
 function layout(kind,g){
  const parts=[switchHtml(data.enabled!==false)];
  if(kind==='live')parts.push(liveCard(g));
  else if(kind==='done')parts.push(doneCard(g));
  else if(kind==='cancelled')parts.push(endedCard(g));
  if(kind==='idle'||kind==='cancelled'||setupOpen)parts.push(setupCard());
  if(data.history?.length)parts.push(historyCard());
  parts.push(commandsCard());
  parts.push('<p class="calm-note">'+savedText('하트를 보낸 사람 이름과 하트 수는 이 PC에 저장돼요.<br>먼치킨 모바일을 쓰면 먼치킨 서버에도 저장해 이어 줘요.')+' 다음 게이지를 시작하거나 다른 방송이 시작되면 이름은 지우고 숫자만 남겨요. 아직 못 준 보상이 있으면 그 명단은 7일까지 남겨요.</p>');
  return parts.join('');
 }
 const rewardText=g=>g.reward?.kind==='custom'?`'${escape(g.reward.text)}' (DJ가 직접 전달)`:`${escape(g.rewardLabel)}씩`;
 const who=g=>(g.minHearts||1)>1?`하트를 ${fmt(g.minHearts)}개 이상 보낸 사람`:'하트를 보낸 사람';
 function liveCard(g){
  return `<section class="hg-card"><div class="hg-head"><div><h2>하트 게이지 <span class="hg-pill">진행 중</span></h2><p class="hg-sub">${g.title?`달성하면 ${escape(g.title)} · `:''}보상 ${rewardText(g)}</p></div><button type="button" class="hg-btn ghost" data-act="end">게이지 끝내기</button></div>
   <div class="hg-big"><b data-v="progress">0</b><small>/ ${escape(fmt(g.goal))} 하트</small><span class="hg-pct" data-v="pct">0%</span></div>
   <span class="hg-bar" role="progressbar" aria-label="하트 게이지" aria-valuemin="0" aria-valuemax="100" data-v="bar"><span data-v="fill" style="width:0%"></span></span>
   <p class="hg-meta"><span>하트를 보낸 사람 <b data-v="senders">0</b>명</span>${(g.minHearts||1)>1?`<span>보상은 ${escape(fmt(g.minHearts))}개 이상 보낸 사람에게</span>`:''}<span>${g.milestones?.length?`중간 안내 ${g.milestones.map(m=>m+'%').join(' · ')}`:'중간 안내 없음'}</span>${g.includePaid?'':'<span>하트지원은 세지 않아요</span>'}</p>
   <div class="hg-actions"><button type="button" class="primary hg-btn" data-act="announce">채팅에 진행 알리기</button></div>
   <details class="calm-fold plain" data-v="peopleBox"><summary>하트를 보낸 사람 보기</summary><ol class="hg-list" data-v="people"></ol></details></section>`;
 }
 function doneCard(g){
  return `<section class="hg-card"><div class="hg-head"><div><h2>${g.sameLive?'':'지난 방송 '}하트 게이지 달성했어요 <span class="hg-pill">달성</span></h2><p class="hg-sub">하트 ${escape(fmt(g.goal))}개가 모였어요${g.title?` · ${escape(g.title)}`:''}</p></div>${setupOpen?'':'<button type="button" class="primary hg-btn" data-act="new">새 게이지 시작</button>'}</div>
   <p class="hg-meta"><span>보상 ${rewardText(g)}</span><span>${who(g)} <b data-v="total">0</b>명${g.reward?.kind==='custom'?'':' 가운데 <b data-v="given">0</b>명에게 줬어요'}</span></p>
   <p class="hg-hint" data-v="grantNote"></p>
   <details class="calm-fold plain" data-v="peopleBox"${g.reward?.kind==='custom'?' open':''}><summary>보상 받을 사람 보기</summary><ol class="hg-list" data-v="people"></ol></details></section>`;
 }
 function endedCard(g){
  return `<section class="hg-card"><h2>지난 하트 게이지 <span class="hg-pill off">끝남</span></h2><p class="hg-sub">${escape(endWhy(g))} · ${escape(fmt(g.progress))} / ${escape(fmt(g.goal))} · 보상은 주지 않았어요</p></section>`;
 }
 function setupCard(){
  const s=data.settings||{},r=s.reward||{kind:'lotto',amount:1},ms=(s.milestones||[]).join(','),known=MILESTONE_CHOICES.some(([v])=>v===ms);
  // 2026-10-09 룰렛 지우기: 고를 수 있는 룰렛은 켜 둔 룰렛만. 저장된 룰렛이 지운(꺼 둔) 룰렛이면 남겨 "다시 골라 주세요"로, 룰렛이 하나도 없으면 '룰렛권'을 고를 수 없게(이미 룰렛권이면 남긴다)
  const ids=Array.isArray(data.rouletteIds)?data.rouletteIds:null,list=data.roulettes?.length?data.roulettes:ids?[]:[{id:'basic',name:'기본 룰렛',ticketName:'룰렛권'}],want=r.rouletteId||'basic';
  const roulettes=(r.kind==='roulette'&&!list.some(x=>x.id===want)?[{id:want,name:ids&&!ids.includes(want)?'지운 룰렛 · 다시 골라 주세요':'꺼 둔 룰렛 · 다시 골라 주세요'},...list]:list).map(x=>`<option value="${escape(x.id)}"${x.id===want?' selected':''}>${escape(x.name)}</option>`).join('');
  const kinds=rewardChoices([['lotto','복권'],['roulette','룰렛권'],['points','포인트'],['nyang','냥'],['custom','직접 정하기']],r.kind==='nyang').filter(([k])=>k!=='roulette'||list.length||r.kind==='roulette');
  return `<section class="hg-card" id="hg-setup"><div class="hg-head"><div><h2>새 하트 게이지</h2><p class="hg-sub">시작한 뒤에 들어오는 하트만 세요.</p></div>${setupOpen?'<button type="button" class="hg-btn ghost" data-act="close">닫기</button>':''}<button type="button" class="primary hg-btn" data-act="start">게이지 시작</button></div>
   <p class="hg-hint warn" data-v="reason"></p><p class="hg-hint warn" data-v="owedNote"></p>
   <div class="hg-row2"><label class="hg-field">목표 하트<input type="number" id="hg-goal" min="10" max="1000000" step="10" inputmode="numeric" value="${escape(s.goal??1000)}"></label>
    <label class="hg-field">달성하면 DJ가 할 것<input id="hg-title" maxlength="40" placeholder="예: 노래 한 곡 불러요" value="${escape(s.title||'')}"></label></div>
   <div class="hg-group" role="group" aria-labelledby="hg-reward-label"><span class="hg-field" id="hg-reward-label">보상 <span class="hg-help">${(s.minHearts||1)>1?`하트를 ${fmt(s.minHearts)}개 이상 보낸 사람 모두에게`:'하트를 1개 이상 보낸 사람 모두에게'}</span></span>
    <div class="hg-choices">${kinds.map(([k,l])=>`<button type="button" data-kind="${k}" aria-pressed="${r.kind===k}">${l}</button>`).join('')}</div>
    <div class="hg-reward"><label class="hg-field" data-for="amount"><span data-amount-label>${r.kind==='points'?'몇 포인트씩':r.kind==='nyang'?'몇 냥씩':'몇 장씩'}</span><input type="number" id="hg-amount" min="1" max="${r.kind==='points'||r.kind==='nyang'?100000:1000}" step="1" inputmode="numeric" value="${escape(r.amount||1)}"></label>
     <label class="hg-field" data-for="roulette">룰렛<select id="hg-roulette">${roulettes}</select></label>
     <label class="hg-field" data-for="text">보상 내용<input id="hg-text" maxlength="60" placeholder="예: 다음 방송 신청곡 먼저 듣기" value="${escape(r.kind==='custom'?r.text||'':'')}"></label></div>
    <p class="hg-help" data-v="rewardHelp"></p></div>
   <details class="calm-fold cg-in-card" data-calm-key="gauge-settings"><summary><span><i class="ui-gear" aria-hidden="true"></i>설정</span><span class="calm-sub">중간 안내 · 하트지원 · 최소 하트 · 명령어</span></summary><div class="calm-fold-body"><div class="hg-adv">
    <label class="hg-field">중간 안내<select id="hg-ms">${MILESTONE_CHOICES.map(([v,l])=>`<option value="${v}"${v===ms?' selected':''}>${l}</option>`).join('')}${known?'':`<option value="${escape(ms)}" selected>지금 설정 (${escape(ms.split(',').filter(Boolean).map(m=>m+'%').join(' · ')||'없음')})</option>`}</select></label>
    <label class="hg-field">하트지원도 세기<select id="hg-paid"><option value="1"${s.includePaidHearts!==false?' selected':''}>세요</option><option value="0"${s.includePaidHearts===false?' selected':''}>세지 않아요</option></select></label>
    <label class="hg-field">보상 받을 최소 하트<input type="number" id="hg-min" min="1" max="100000" step="1" value="${escape(s.minHearts||1)}"></label>
    <label class="hg-field">중간 안내 사이 간격(초)<input type="number" id="hg-gap" min="0" max="3600" step="10" value="${escape(s.announceCooldownSec??60)}"></label>
    <label class="hg-field">명령어 이름<input id="hg-cmd" maxlength="30" value="${escape(s.cmd||'!하트게이지')}"></label>
   </div><div class="hg-actions"><button type="button" class="hg-btn ghost" data-act="save">저장</button></div></div></details></section>`;
 }
 function commandsCard(){
  const c=escape(data.command||'!하트게이지');
  return foldHtml('청취자가 쓰는 명령어',`<div class="cg-cmds"><ul><li><code>${c}</code> 지금 하트가 얼마나 모였는지 봐요</li><li>DJ·매니저: <code>${c} 시작 3000 노래 불러요</code> · <code>${c} 종료</code></li></ul><p>매니저가 시작·종료할 수 있는지는 "매니저 명령"에서 바꿀 수 있어요.</p></div>`,{key:'gauge-cmds',plain:true});
 }
 function historyCard(){
  return foldHtml(`지난 게이지 ${Math.min(5,data.history.length)}개`,`<ul class="hg-hist">${data.history.slice(0,5).map(h=>`<li><span>${escape(day(h.startAt))} · 목표 ${escape(fmt(h.goal))}${h.title?` · ${escape(h.title)}`:''}</span><span>${h.status==='done'?`달성 · ${escape(fmt(h.granted??h.contributors))}명에게 ${escape(h.reward)}${h.failed?` · 못 준 ${escape(fmt(h.failed))}명`:''}`:`${escape(endWhy(h))} · ${escape(fmt(h.progress))}개`}</span></li>`).join('')}</ul>`,{key:'gauge-history',plain:true});
 }

 // ── 그 자리에서 바꾸기(3초마다) ──
 function update(kind,g){
  const set=(k,v)=>{const el=box.querySelector(`[data-v="${k}"]`);if(el&&el.textContent!==v)el.textContent=v;};
  if(kind==='live'){
   const pct=pctOf(g.progress,g.goal);set('progress',fmt(g.progress));set('pct',pct+'%');set('senders',fmt(g.senders));
   const fill=box.querySelector('[data-v="fill"]');if(fill)fill.style.width=pct+'%';box.querySelector('[data-v="bar"]')?.setAttribute('aria-valuenow',String(pct));
   people(g,false);
  }
  if(kind==='done'){
   const x=g.grants||{};set('total',fmt(x.total));set('given',fmt(x.granted||0));
   const note=box.querySelector('[data-v="grantNote"]');
   if(note){
    const custom=g.reward?.kind==='custom',lines=[];if(x.pending)lines.push(custom?'전달할 목록에 넣고 있어요.':`${fmt(x.pending)}명에게 주고 있어요.`);if(x.queued)lines.push(`룰렛권 ${fmt(x.queued)}명 몫은 다음에 봇이 켜질 때 들어가요(룰렛이 켜져 있어야 해요).`);
    if(custom&&x.manual)lines.push('보상 받을 사람이 많아 "직접 전달할 보상" 목록에는 넣지 않았어요. 아래 명단을 보고 전달해 주세요.');else if(custom&&x.total)lines.push('봇은 채팅으로 알리기만 해요. 아래 사람들에게 직접 전달해 주세요.');
    const html=(x.failed?`<span>${fmt(x.failed)}명${custom?'을 전달할 목록에 넣지':'에게 보상을 주지'} 못했어요.</span><button type="button" class="hg-btn ghost" data-act="retry">다시 주기</button>`:'')+lines.map(l=>`<span>${escape(l)}</span>`).join('');
    if(note.dataset.html!==html){note.dataset.html=html;note.innerHTML=html;note.classList.toggle('warn',!!x.failed);const retry=note.querySelector('[data-act="retry"]');if(retry)retry.onclick=()=>act(retry,()=>api('f/gauge/retry',{}),'다시 주고 있어요.');}
   }
   people(g,true);
  }
  if(box.querySelector('#hg-setup')){
   // 꺼져 있을 때는 켜는 자리(머리줄 스위치)를 알려 주고, 봇이 쉬고 있을 때는 [봇 다시 켜기]를 함께 보인다
   const off=data.enabled===false,rest=!off&&data.running===false?restNote():null,why=box.querySelector('[data-v="reason"]');
   const html=off?escape('하트 게이지가 꺼져 있어요. 오른쪽 위 "하트 게이지 쓰기"를 켜 주세요.'):rest?`<span>${escape(rest.text)} 봇이 켜져 있을 때 시작할 수 있어요.</span>${rest.resume?RESUME_HTML:''}`:escape(data.reason||'');
   if(why&&why.dataset.html!==html){why.dataset.html=html;why.innerHTML=html;}
   const start=box.querySelector('[data-act="start"]');if(start&&!busy)start.disabled=!data.canStart;
   set('owedNote',owedText(g));
  }
 }
 // 지난 게이지에 아직 못 준 보상(새로 시작하면 그 명단이 지워진다)
 const owedCount=()=>Number(data?.current?.owed?.total)||0;
 function owedText(g){
  const x=g?.grants||{},lines=[];if(!owedCount())return '';
  if(x.failed)lines.push(`지난 게이지에서 ${fmt(x.failed)}명에게 보상을 주지 못했어요. 위의 "다시 주기"를 먼저 눌러 보세요.`);
  if(x.pending)lines.push(`지난 게이지 보상을 아직 ${fmt(x.pending)}명에게 주고 있어요. 잠시 뒤에 시작해 주세요.`);
  if(x.manual)lines.push(`지난 게이지에서 DJ가 직접 전달할 사람이 ${fmt(x.manual)}명 있어요.`);
  lines.push('그대로 시작하면 그 명단은 지워져요.');
  return lines.join(' ');
 }
 function people(g,withState){
  const wrap=box.querySelector('[data-v="peopleBox"]'),list=box.querySelector('[data-v="people"]');if(!wrap||!list)return;
  const rows=g.people||[],words=g.reward?.kind==='custom'?STATE_WORD_CUSTOM:STATE_WORD,total=Math.max(rows.length,Number(withState?g.grants?.total:g.senders)||0);
  const summary=wrap.querySelector('summary'),label=`${withState?'보상 받을 사람':'하트를 보낸 사람'} ${fmt(total)}명 보기`;if(summary.textContent!==label)summary.textContent=label;
  if(!wrap.open)return;
  // 화면에는 많이 보낸 순으로 300명까지(나머지는 수만)
  const html=(rows.length?rows.map(p=>`<li><span class="n">${escape(p.nickname)}${lidHtml(p.tag,{escape})}</span><span class="m">하트 ${escape(fmt(p.hearts))}${withState&&p.state?` · ${escape(words[p.state]||p.state)}`:''}</span></li>`).join(''):'<li><span class="n">아직 없어요</span></li>')+(total>rows.length?`<li><span class="n">외 ${escape(fmt(total-rows.length))}명</span></li>`:'');
  if(list.dataset.html!==html){const top=list.scrollTop;list.dataset.html=html;list.innerHTML=html;list.scrollTop=top;}
 }

 // ── 단추 ──
 function bind(kind,g){
  // 켜기·끄기: 저장된 설정에서 켜짐만 바꿔 바로 저장한다(새 게이지 칸·"더 자세히"에 적던 것은 다시 그려도 그대로 둔다)
  const onoff=root.querySelector('[data-act="onoff"]');
  if(onoff)onoff.onclick=()=>{const on=data.enabled!==false;void act(onoff,()=>api('settings',{group:'gaugeSettings',value:{...data.settings,enabled:!on},groupRevisions:{gaugeSettings:data.groupRevision}}),on?'하트 게이지를 껐어요. 채팅 명령어에 답하지 않아요.':'하트 게이지를 켰어요.');};
  box.querySelector('[data-act="announce"]')?.addEventListener('click',e=>act(e.currentTarget,()=>api('f/gauge/announce',{}),'채팅에 올렸어요.'));
  // 끝내기: 그때 이미 목표를 채웠다면 엔진이 달성으로 마치고 보상을 준다
  const reached=()=>{const c=data?.current;return!!c&&c.status==='live'&&Number(c.progress)>=Number(c.goal);};
  const end=box.querySelector('[data-act="end"]');if(end)twoStep(end,()=>reached()?'목표를 채웠어요. 달성으로 마칠까요? 한 번 더 눌러 주세요':'보상 없이 끝낼까요? 한 번 더 눌러 주세요',()=>act(end,async()=>{const r=await api('f/gauge/cancel',{});toast(r?.result==='done'?'이미 목표를 채워서 달성으로 마쳤어요. 보상을 줄게요.':'하트 게이지를 끝냈어요.');}));
  box.querySelector('[data-act="new"]')?.addEventListener('click',()=>{setupOpen=true;paint();box.querySelector('#hg-goal')?.focus();});
  box.querySelector('[data-act="close"]')?.addEventListener('click',()=>{setupOpen=false;paint();});
  box.querySelector('details[data-v="peopleBox"]')?.addEventListener('toggle',()=>{if(data?.current)people(data.current,kind==='done');});
  if(!box.querySelector('#hg-setup'))return;
  const choices=[...box.querySelectorAll('.hg-choices button')];
  for(const b of choices)b.onclick=()=>{pickKind(b.dataset.kind);edits.mark('setup');};
  showReward();
  // 시작: 지난 게이지에 못 준 보상이 있으면 한 번 더 눌러야 시작한다(그 명단이 지워진다는 것을 알고 시작하게)
  const start=box.querySelector('[data-act="start"]');
  // "더 자세히"에서 고치고 저장하지 않았으면 시작할 때 먼저 저장한다(시작하면 이 칸이 닫혀 적던 것이 사라지므로)
  twoStep(start,()=>`지난 보상 명단(${fmt(owedCount())}명)이 지워져요. 한 번 더 눌러 주세요`,()=>{const f=readForm(),force=owedCount()>0,adv=edits.has('adv')?advValue():null;return act(start,async()=>{if(adv){await api('settings',{group:'gaugeSettings',value:adv,groupRevisions:{gaugeSettings:data.groupRevision}});edits.clear('adv');}await api('f/gauge/start',{goal:Number(f.goal),title:f.title,reward:{kind:f.kind,amount:Number(f.amount)||1,rouletteId:f.roulette||'basic',text:f.text},...(force?{force:true}:{})});setupOpen=false;edits.clear('setup');},'하트 게이지를 시작했어요.');},()=>owedCount()>0);
  box.querySelector('[data-act="save"]').onclick=e=>{const next=advValue();
   void act(e.currentTarget,async()=>{await api('settings',{group:'gaugeSettings',value:next,groupRevisions:{gaugeSettings:data.groupRevision}});mode='';},'설정을 저장했어요.').then(good=>{if(good)edits.clear('adv');});};
 }
 // "더 자세히" 칸 → 저장할 설정(켜짐은 맨 위 단추가 따로 바로 저장한다)
 function advValue(){const v=$('#hg-ms').value;return{...data.settings,milestones:v?v.split(',').map(Number):[],includePaidHearts:$('#hg-paid').value==='1',minHearts:Number($('#hg-min').value),announceCooldownSec:Number($('#hg-gap').value),cmd:$('#hg-cmd').value.trim()};}
 // 보상 고르기: 누른 것만 눌린 모양으로, 그 보상에 맞는 칸만 보인다
 function pickKind(kind){for(const b of box.querySelectorAll('.hg-choices button'))b.setAttribute('aria-pressed',String(b.dataset.kind===kind));showReward();}
 function showReward(){
  const k=box.querySelector('.hg-choices button[aria-pressed="true"]')?.dataset.kind||'lotto';
  // 냥은 수를 적는 칸이 없다(한 사람에 50냥 — 2026-10-09 사용자 결정, 모든 방송 같은 값)
  for(const el of box.querySelectorAll('.hg-reward [data-for]'))el.hidden=!(el.dataset.for==='amount'&&k!=='custom'&&k!=='nyang'||el.dataset.for==='roulette'&&k==='roulette'||el.dataset.for==='text'&&k==='custom');
  const amountLabel=box.querySelector('[data-amount-label]'),amountInput=box.querySelector('#hg-amount');if(amountLabel)amountLabel.textContent=k==='points'?'몇 포인트씩':k==='nyang'?'몇 냥씩':'몇 장씩';if(amountInput)amountInput.max=k==='points'||k==='nyang'?'100000':'1000';
  const help=box.querySelector('[data-v="rewardHelp"]');if(help)help.textContent=k==='custom'?'봇은 채팅으로 알리기만 하고, DJ가 직접 전달해요. 현금·스푼·실물은 보상으로 걸지 말아 주세요.':k==='roulette'?'룰렛권은 봇이 쉬고 있으면 다음에 켜질 때 들어가요.':k==='nyang'?'한 사람에 50냥씩(모든 방송 같은 값) · 키우기 기록에 바로 들어가요(받은 만큼 애정도도 올라요).':k==='points'?'포인트는 청취자 통장의 포인트 칸에 바로 들어가요.':'복권은 애청지수 복권으로 바로 들어가요.';
 }
 // 다시 그릴 때(켜기·끄기, 설정 저장, 상태가 바뀔 때) 적던 값과 "더 자세히" 열림을 지킨다
 const ADV=[['#hg-ms','ms'],['#hg-paid','paid'],['#hg-min','min'],['#hg-gap','gap'],['#hg-cmd','cmd']];
 function readForm(){
  if(!box.querySelector('#hg-setup'))return null;const v=id=>box.querySelector(id)?.value??'';
  return{goal:v('#hg-goal'),title:v('#hg-title'),amount:v('#hg-amount'),roulette:v('#hg-roulette'),text:v('#hg-text'),kind:box.querySelector('.hg-choices button[aria-pressed="true"]')?.dataset.kind||'lotto',
   adv:edits.has('adv')?Object.fromEntries(ADV.map(([id,k])=>[k,v(id)])):null,open:!!box.querySelector('#hg-setup details')?.open};
 }
 function writeForm(f){
  if(!box.querySelector('#hg-setup'))return;const put=(id,val)=>{const el=box.querySelector(id);if(el)el.value=val;};
  put('#hg-goal',f.goal);put('#hg-title',f.title);put('#hg-amount',f.amount);put('#hg-text',f.text);if(f.roulette)put('#hg-roulette',f.roulette);
  if(f.adv)for(const [id,k]of ADV)put(id,f.adv[k]);
  if(f.open)box.querySelector('#hg-setup details')?.setAttribute('open','');
  pickKind(f.kind);
 }

 // 다른 창에 가려졌다가 다시 보이면 바로 새로 읽는다
 const onVisible=()=>{if(!document.hidden&&alive()&&!busy)void load();};
 document.addEventListener('visibilitychange',onVisible);
 await load();schedule();
 return()=>{stopped=true;clearTimeout(timer);document.removeEventListener('visibilitychange',onVisible);};
}
