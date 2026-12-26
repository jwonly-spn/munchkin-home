// 매니저 명령(방송 관리 창): 매니저에게 맡길 일 켜고 끄기 · 포인트·복권 지급 한도 · 채팅 명령어 · 준 기록.
// 단추를 누르면 바로 저장한다(공통 설정 /api/bot/settings 의 managerSettings). 기록·이번 방송 매니저는 화면이 보일 때만 3초마다 새로 읽는다.
// 맨 위 스위치는 managersOn("매니저에게 맡기기")이다. enabled(기능 자체)는 끄지 않는다 — 끄면 DJ 명령까지 멈춘다.
// ctx = {root,api,escape,num,head,toast,isCurrent,navigate,openListenerCard}
// 2026-10-07: 이번 방송 안내 아래에 "매니저 지정" 칸(bot-managers-ui.js — DJ 가 고른 청취자를 스푼 API 봇이 매니저로 알아본다)을 둔다.
import {savedText} from './where-saved.js';
import {switchHtml as headSwitchHtml,paintSwitch,dockSwitch} from './board-kit.js';
import {mountBotManagers} from './bot-managers-ui.js';
import {mountPcInvite} from './manager-invite-ui.js';
import {MANAGER_NOTE,MANAGER_FIXED_NOTE} from './manager-note.js';
import {foldHtml,tipHtml,wireCalm} from './calm-ui.js';
export const MGR_STYLE_ID='mgr-ui-style';
// 프로그램 색(refined-theme.css 의 var(--…))만 쓴다 → 어두운 화면에서도 그대로 맞는다.
// 2026-11-07 화면 정리(사용자 "UI가 너무 지저분해"): 글자를 한 단계 줄이고, 한 줄 한 항목·긴 설명은 ⓘ/접는 칸(calm-ui.js), 채팅 명령어 안내는 맨 아래 접는 칸으로.
export const MGR_CSS=`
.mgr{display:grid;gap:12px;max-width:980px;font-size:14px;line-height:1.55;word-break:keep-all;overflow-wrap:break-word;}
.mgr [hidden]{display:none!important}
.mgr .panel{padding:16px 20px;margin:0}
.mgr h2{font-size:16px;font-weight:750;margin:0;display:flex;align-items:center;gap:6px}
.mgr p{margin:4px 0 0}
.mgr .mgr-sub{color:var(--muted);font-size:13px}
.mgr-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.mgr-head>div:first-child{flex:1;min-width:200px}
.mgr .mgr-btn{min-height:38px;padding:8px 16px;font-size:14px;font-weight:700}
.mgr .mgr-toggle{min-height:34px;min-width:68px;padding:5px 14px;font-size:13.5px;font-weight:700;border:1px solid var(--line);background:var(--soft);color:var(--muted);border-radius:999px!important}
.mgr .mgr-toggle[aria-pressed=true],.mgr .mgr-toggle[aria-pressed=true]:hover{background:var(--blue-soft);border-color:var(--accent);color:var(--accent)}
.mgr .mgr-toggle.big{min-width:96px;font-size:14px}
.mgr-state{color:var(--muted);font-size:12.5px;margin-top:6px}
.mgr-note{color:var(--ink);font-size:13.5px;padding:8px 14px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
.mgr-note:not(.alert):has(.mgr-live-line){display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px}
.mgr-note:not(.alert)>details[open]{flex-basis:100%}
.mgr-note b{font-weight:750}
.mgr-note.alert{border:2px solid var(--accent);background:var(--blue-soft);border-radius:12px;padding:10px 14px}
.mgr-note p+p{margin-top:4px}
.mgr-note .mgr-live-line{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin:0}
.mgr-note details{margin:0}
.mgr-note.alert details{margin:4px 0 0}
.mgr .mgr-note details.mgr-more>summary{display:inline;font-size:12.5px;font-weight:600;color:var(--accent);cursor:pointer}
.mgr-note details>p{color:var(--muted);font-size:12.5px}
.mgr-acts{list-style:none;margin:6px 0 0;padding:0;display:grid}
.mgr-act{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 14px;align-items:center;padding:9px 2px;border-bottom:1px solid var(--line)}
.mgr-act:last-child{border-bottom:0}
.mgr-act .t{font-size:14px;font-weight:700}
.mgr-act .mgr-sub{grid-column:1;font-size:12.5px}
.mgr-act .mgr-toggle{grid-row:1/span 2;grid-column:2}
.mgr-limits{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:8px 14px;margin-top:8px}
.mgr-field{display:grid;gap:4px;min-width:0;align-content:start}
.mgr-field>span{font-weight:650;font-size:13px}
.mgr .mgr-field input{font-size:14px;min-height:36px;width:100%;max-width:220px;box-sizing:border-box}
.mgr-field small{color:var(--muted);font-size:12px}
.mgr-cmds{background:var(--soft);border-radius:12px;padding:12px 14px;margin-top:4px}
.mgr-cmds ul{margin:6px 0 0;padding-left:1.1em}
.mgr-cmds li+li{margin-top:5px}
.mgr code{font-family:inherit;font-weight:750;background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:0 6px;user-select:all;overflow-wrap:break-word;word-break:keep-all}
.mgr-preview{margin:8px 0 0;padding:8px 12px;border-radius:10px;background:var(--surface);border:1px solid var(--line);white-space:pre-wrap;font-size:13px}
.mgr-preview+.mgr-preview{margin-top:6px}
.mgr details.mgr-rename{margin-top:10px}
.mgr details:not(.calm-fold)>summary{cursor:pointer;font-weight:650;color:var(--muted);font-size:13px}
.mgr details .mgr-limits{margin-top:8px}
.mgr-pill{display:inline-flex;align-items:center;font-size:12px;font-weight:700;border-radius:999px;padding:1px 9px;white-space:nowrap;background:var(--soft);color:var(--ink);border:1px solid transparent}
.mgr-pill.done{background:var(--blue-soft);color:var(--accent)}
.mgr-pill.wait{border-color:var(--accent);color:var(--accent);background:transparent}
.mgr-pill.fail{border-color:var(--line);color:var(--muted);background:transparent}
.mgr-chips{display:flex;flex-wrap:wrap;gap:4px;padding:3px;border-radius:10px;background:var(--soft);width:fit-content}
.mgr .mgr-chips button{border:0;background:transparent;border-radius:8px!important;padding:4px 12px;font-size:13px;font-weight:600;color:var(--muted);min-height:30px}
.mgr .mgr-chips button[aria-pressed=true],.mgr .mgr-chips button[aria-pressed=true]:hover{background:var(--surface);color:var(--ink);box-shadow:0 0 0 1px var(--line)}
.mgr-usage{margin-top:6px;font-size:13px;color:var(--muted)}
.mgr-usage b{color:var(--ink)}
.mgr-log{list-style:none;margin:6px 0 0;padding:0;display:grid}
.mgr-log li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 12px;align-items:center;padding:8px 2px;border-bottom:1px solid var(--line)}
.mgr-log li:last-child{border-bottom:0}
.mgr-log .main{font-size:14px;font-weight:650;display:flex;flex-wrap:wrap;gap:2px 8px;align-items:center;min-width:0;overflow-wrap:break-word;word-break:keep-all}
.mgr-log .meta{grid-column:1;color:var(--muted);font-size:12.5px;overflow-wrap:break-word;word-break:keep-all}
.mgr-log .side{grid-row:1/span 2;grid-column:2;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:flex-end}
.mgr .mgr-name{border:0;background:transparent;padding:0;min-height:0;font:inherit;font-weight:750;color:var(--ink);text-decoration:underline dotted;text-underline-offset:3px;cursor:pointer}
.mgr .mgr-name:hover{background:transparent}
.mgr .mgr-small{min-height:32px;padding:4px 12px;font-size:13px}
.mgr-empty{color:var(--muted);text-align:center;padding:12px 0;font-size:13px}
.mgr>.calm-fold{margin:0}
@media(max-width:560px){.mgr .panel{padding:14px}.mgr-log li,.mgr-act{grid-template-columns:minmax(0,1fr)}.mgr-log .side,.mgr-act .mgr-toggle{grid-row:auto;grid-column:1;justify-content:flex-start}}
`;
// 매니저에게 맡기는 일(엔진의 managerSettings.actions 와 같은 이름)
export const ACTIONS=Object.freeze([
 {key:'games',title:'게임 진행',text:'초성퀴즈·업다운·OX 서바이벌을 시작하고 끝내요.'},
 {key:'songs',title:'신청곡 정리',text:'다음 곡으로 넘기고, 신청곡을 지우고, 받기를 마감하거나 다시 열어요.'},
 {key:'events',title:'이벤트 진행',text:'하트 게이지·팀대항전·경매를 시작하고 끝내요.'},
 {key:'points',title:'포인트 지급',text:'청취자에게 포인트를 줘요(통장 스푼과 따로 쌓여요). 매니저의 포인트는 빠지지 않아요.',unit:'포인트'},
 {key:'lotto',title:'복권 지급',text:'청취자에게 복권을 줘요.',unit:'장'}
]);
const fmt=v=>Number(v||0).toLocaleString('ko-KR');
export const statusWord=s=>({done:'줬어요',pending:'확인 중',failed:'못 줬어요',refused:'한도 넘음'})[s]||'확인 중';
export const statusClass=s=>s==='done'?'done':s==='pending'?'wait':'fail';
export const amountLabel=row=>row?.action==='lotto'?`복권 ${fmt(row.amount)}장`:`${fmt(row?.amount)}포인트`;
// "매니저에게 맡기기"가 켜져 있는가(엔진과 같은 규칙)
export const masterOn=s=>s?.enabled!==false&&s?.managersOn!==false;
// 켜 둔 일인가(엔진과 같은 규칙: true 또는 {enabled:true})
export const actionOn=(settings,key)=>{const v=settings?.actions?.[key];return v===true||v?.enabled===true;};
// 포인트·복권 한도 설명 한 줄
export function limitText(settings,key){const v=settings?.actions?.[key]||{},unit=key==='lotto'?'장':'포인트';return `한 번 ${fmt(v.maxPerCommand)}${unit}, 한 방송에 매니저마다 ${fmt(v.maxPerLivePerManager)}${unit}까지`;}
// 기록 거르기: 'live' = 이번 방송, 'all' = 전체
export function filterLog(rows,filter,liveKey){const list=Array.isArray(rows)?rows:[];return filter==='live'&&liveKey?list.filter(r=>r.liveKey===liveKey):list;}
// 이번 방송에 매니저마다 준 양 한 줄(DJ는 한도가 없어서 넣지 않는다)
export function usageText(usage,settings){
 const rows=(Array.isArray(usage)?usage:[]).filter(u=>(u.points||0)+(u.lotto||0)>0);if(!rows.length)return '';
 const p=settings?.actions?.points||{},l=settings?.actions?.lotto||{};
 return rows.map(u=>[u.nickname||u.tag,u.points?`포인트 ${fmt(u.points)}/${fmt(p.maxPerLivePerManager)}`:'',u.lotto?`복권 ${fmt(u.lotto)}/${fmt(l.maxPerLivePerManager)}장`:''].filter(Boolean).join(' ')).join(' · ');
}
const timeOf=at=>at?new Date(at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}):'';
// 봇 안내와 이번 방송 매니저(입장 알림이 한 번도 없으면 눈에 띄게). 봇 프로그램의 봇은 하나뿐이라 그냥 "봇"이라고 부른다(통합판은 예전 방식의 봇과 구분하려고 "스푼 API 봇").
export function liveNoteHtml(live,escape,{bot=typeof window!=='undefined'&&window.junApp?.program==='bot'}={}){
 const l=live||{},people=(l.managers||[]).map(m=>escape(m.nickname||m.actualTag||m.tag)).join(' · ');
 const warn=l.mode==='open'&&l.running===true&&!l.joinSeen&&Number(l.listenersNow)>0;
 // 2026-11-07 정리: 맨 위에는 이번 방송 매니저 한 줄만(알림이 안 올 때만 눈에 띄는 상자). 매니저를 알아보는 방법은 "매니저를 알아보는 방법" 안에 접어 둔다.
 return `<div class="mgr-note${warn?' alert':''}" role="note">
   ${warn?`<p><b>이번 방송에서 입장 알림이 한 번도 오지 않았어요.</b> ${escape(MANAGER_NOTE)}</p><details class="mgr-more"><summary>자세히</summary><p>${escape(MANAGER_FIXED_NOTE)}</p></details>`:''}
   ${l.liveKey?`<p class="mgr-live-line">${people?'스푼이 알려 준 이번 방송 매니저: <b>'+people+'</b>':'이번 방송에서 아직 확인된 매니저가 없어요(스푼이 알려 준 매니저 기준).'}</p>`:''}
   <details class="mgr-more"><summary>매니저를 알아보는 방법</summary><p>누가 매니저인지는 스푼이 알려 준 대로 판단하고, 아래 <b>먼치킨 명령 맡길 사람</b>에 넣은 사람도 매니저로 봐요. <b>${bot?'봇':'스푼 API 봇'}</b>은 채팅만으로는 매니저를 알 수 없어서, 매니저가 명령을 못 쓰면 그 칸에 넣어 주세요.</p></details></div>`;
}
// 준 기록 한 줄. 확인 중인 줄의 "다시 확인"은 방송 관리가 켜져 있을 때만(꺼져 있으면 통장도 꺼져 있다).
export function logRowHtml(r,escape,{running=false}={}){
 const pending=r?.status==='pending';
 const err=(r?.status==='failed'||r?.status==='refused'||pending)&&r?.error?' · '+escape(r.error):'';
 const tries=r?.status==='refused'&&Number(r?.count)>1?` · ${fmt(r.count)}번 시도`:'';
 const later=pending&&!running?' · 봇이 켜지면 다시 확인할 수 있어요':'';
 return `<li data-receipt="${escape(r?.receipt)}"><span class="main"><span><button type="button" class="mgr-name" data-card="${escape(r?.targetTag)}" title="청취자 카드 보기">${escape(r?.targetNickname||r?.targetTag)}</button>님에게</span><span>${escape(amountLabel(r))}</span></span>
   <span class="meta">${escape(r?.managerNickname||r?.managerTag)} (${r?.role==='dj'?'DJ':'매니저'}) · ${escape(timeOf(r?.at))}${err}${tries}${later}</span>
   <span class="side"><span class="mgr-pill ${statusClass(r?.status)}">${statusWord(r?.status)}</span>${pending&&running?'<button type="button" class="mgr-small" data-retry>다시 확인</button>':''}</span></li>`;
}
function ensureStyle(){if(typeof document==='undefined'||document.getElementById(MGR_STYLE_ID))return;const el=document.createElement('style');el.id=MGR_STYLE_ID;el.textContent=MGR_CSS;document.head.append(el);}

export async function render({root,api,escape,head,toast,isCurrent,openListenerCard,compact=false}){
 ensureStyle();
 const title=head?head('매니저 명령','DJ는 언제나 쓸 수 있어요. 매니저는 여기서 켠 일만 할 수 있어요.'):'<h1>매니저 명령</h1>';
 root.innerHTML=title+'<section class="panel"><p class="muted">불러오는 중이에요.</p></section>';
 const [dataAtOpen,settingsDoc]=compact?await Promise.all([api('f/managers'),api('settings')]):[await api('f/managers'),await api('settings')];
 let data=compact&&settingsDoc.settings?.managerSettings?{...dataAtOpen,settings:settingsDoc.settings.managerSettings}:dataAtOpen;
 if(!isCurrent())return;
 let revision=settingsDoc.revision,groupRevisions=settingsDoc.groupRevisions,saved=structuredClone(data.settings),draft=structuredClone(data.settings);
 // pendingSaves: 저장을 기다리는 수(0일 때만 다른 창에서 바뀐 설정을 받아들인다) · generation: 저장이 실패하면 올려서 그 뒤에 눌러 둔 저장을 버린다
 let filter=data.live?.liveKey?'live':'all',timer=null,saving=Promise.resolve(),stopped=false,pendingSaves=0,generation=0;
 const keys={live:'',cmds:'',log:''};
 const $=s=>root.querySelector(s);
 const setState=text=>{const el=$('#mgr-state');if(el)el.textContent=text;};
 const typing=()=>{const el=typeof document!=='undefined'?document.activeElement:null;return!!el&&root.contains(el)&&el.tagName==='INPUT';};

 root.innerHTML=title+`<div class="mgr">
  ${headSwitchHtml('매니저에게 맡기기',false,{attrs:'id="mgr-enabled"',hint:'켜 두면 매니저가 채팅 명령으로 아래에서 켠 일을 할 수 있어요. 끄면 DJ만 써요. 누르면 바로 저장돼요.'})}
  <div id="mgr-live"></div>
  <div id="mgr-appoint"></div>
  <section class="panel"><h2>매니저가 할 수 있는 일 ${tipHtml('"매니저에게 맡기기"를 켜 두면 매니저가 채팅 명령으로 여기서 켠 일을 할 수 있어요.')}</h2><ul class="mgr-acts" id="mgr-acts"></ul><p class="mgr-state" id="mgr-state" role="status">누르면 바로 저장돼요.</p></section>
  <section class="panel"><div class="mgr-head"><div><h2>준 기록 ${tipHtml('DJ와 매니저가 포인트·복권을 준 기록이에요.')}</h2><p class="mgr-sub">${savedText('이 PC에만 남고 30일이 지나면 지워져요.')}</p></div>
   <div class="mgr-chips" role="group" aria-label="기록 거르기" id="mgr-filter"><button type="button" data-filter="live">이번 방송</button><button type="button" data-filter="all">전체</button></div></div>
   <p class="mgr-usage" id="mgr-usage"></p><ul class="mgr-log" id="mgr-log" aria-live="polite"></ul></section>
  ${foldHtml('채팅에서 쓰는 명령어',`<p class="mgr-sub">DJ와 매니저가 방송 채팅에 적어요.</p><div class="mgr-cmds" id="mgr-cmds"></div>
   <details class="mgr-rename"><summary><i class="ui-gear" aria-hidden="true"></i>명령어 이름 바꾸기</summary><div class="mgr-limits">
    <label class="mgr-field"><span>안내</span><input id="mgr-help-cmd" maxlength="30" autocomplete="off"></label>
    <label class="mgr-field"><span>포인트 지급</span><input id="mgr-points-cmd" maxlength="30" autocomplete="off"></label>
    <label class="mgr-field"><span>복권 지급</span><input id="mgr-lotto-cmd" maxlength="30" autocomplete="off"></label>
   </div><p class="mgr-sub">띄어쓰기 없이 적어요. 바꾸면 바로 저장돼요.</p></details>`,{key:'mgr-cmds'})}
 </div>`;
 wireCalm(root);

 // 맨 위 스위치는 화면 머리줄 오른쪽으로 옮긴다(모든 봇 기능 화면이 같은 자리)
 const master=root.querySelector('#mgr-enabled');dockSwitch(root,master?.closest?.('.jf-switch'));
 // 매니저 지정 칸(따로 4초마다 새로 읽는다). 화면을 떠나면 함께 멈춘다.
 const stopAppoint=mountBotManagers({box:root.querySelector('#mgr-appoint'),api,escape,toast,isCurrent,openListenerCard});
 // 매니저 함께 보기(2026-12-12 대격변 더하기 5-③): 매니저 지정 칸 바로 아래(본문 흐름 안). 먼치킨 BOT 은 엔진 길로 — 먼치킨 모바일은 web-mode.js 가 VM 길 칸을 붙인다.
 const invite=globalThis.MUNCHKIN_WEB?null:mountPcInvite(root.querySelector('#mgr-appoint'),api);
 // ── 저장: 누를 때마다 바로(한 번에 하나씩). 보낼 값은 차례가 왔을 때의 화면 값이다(그 사이 누른 것도 함께 저장).
 // 실패하면 화면을 마지막으로 저장한 값으로 돌리고, 그 뒤에 눌러 둔 저장은 버린다. 다른 곳에서 바뀌었으면 새 값을 받아 온다.
 const save=(message='저장했어요.')=>{
  const gen=generation;pendingSaves++;
  saving=saving.then(async()=>{
   try{
    if(gen===generation&&!stopped){
     const next=structuredClone(draft);setState('저장하고 있어요…');
     try{const r=await api('settings',{revision,groupRevisions,changes:{managerSettings:next}});revision=r.revision;groupRevisions=r.groupRevisions;saved=next;setState(message);}
     catch(e){
      generation++;toast(e.message);draft=structuredClone(saved);
      if(/다른 곳에서 변경/.test(e.message)){try{const latest=await api('settings');revision=latest.revision;groupRevisions=latest.groupRevisions;if(compact&&latest.settings?.managerSettings){saved=structuredClone(latest.settings.managerSettings);draft=structuredClone(saved);}}catch{}setState('다른 곳에서 바뀐 설정이 있어요. 화면을 다시 불러왔어요.');}
      else setState('저장하지 못했어요. '+e.message);
      if(isCurrent())paintSettings();
     }
    }
   }finally{pendingSaves--;}
   if(pendingSaves===0&&!stopped)await refresh(true);
  }).catch(()=>{});
  return saving;
 };

 function paintSettings(){
  const on=masterOn(draft),main=master;if(!main)return;
  paintSwitch(main,on);
  $('#mgr-acts').innerHTML=ACTIONS.map(a=>{
   const active=actionOn(draft,a.key),limit=a.unit?draft.actions?.[a.key]||{}:null;
   return `<li class="mgr-act" data-act="${a.key}"><span class="t">${escape(a.title)}</span><span class="mgr-sub">${escape(a.text)}${limit&&!active?' 기본으로 꺼져 있어요.':''}</span>
    <button type="button" class="mgr-toggle" data-toggle="${a.key}" aria-pressed="${active}" aria-label="${escape(a.title)} ${active?'켜짐':'꺼짐'}"${on?'':' disabled'}>${active?'켜짐':'꺼짐'}</button>
    ${limit&&(active||compact)?`<div class="mgr-limits">
     <label class="mgr-field"><span>한 번에 최대</span><input type="number" inputmode="numeric" min="1" step="1" data-limit="${a.key}:maxPerCommand" value="${escape(limit.maxPerCommand)}"><small>${a.unit}</small></label>
     <label class="mgr-field"><span>한 방송에 매니저마다 최대</span><input type="number" inputmode="numeric" min="1" step="1" data-limit="${a.key}:maxPerLivePerManager" value="${escape(limit.maxPerLivePerManager)}"><small>${a.unit} · 매니저 한 명이 이번 방송에 줄 수 있는 합계</small></label></div>`:''}</li>`;
  }).join('');
  for(const [id,key]of [['#mgr-help-cmd','helpCmd'],['#mgr-points-cmd','pointsCmd'],['#mgr-lotto-cmd','lottoCmd']]){const el=$(id);if(document.activeElement!==el)el.value=draft[key]||'';}
  paintCommands();
 }
 // 명령어 칸: 저장한 설정·안내가 바뀔 때만 다시 그린다(복사하려고 고른 글자가 풀리지 않게)
 const cmdsKey=()=>JSON.stringify([data.help,data.helpParts,saved]);
 function paintCommands(){
  const box=$('#mgr-cmds');if(!box)return;keys.cmds=cmdsKey();
  const s=saved,on=masterOn(s),pOn=on&&actionOn(s,'points'),lOn=on&&actionOn(s,'lotto');
  const parts=Array.isArray(data.helpParts)&&data.helpParts.length?data.helpParts:['🛠 지금 매니저가 쓸 수 있는 명령이 없어요.'];
  box.innerHTML=`<b>명령어</b><ul>
   <li><code>${escape(s.helpCmd)}</code> 매니저가 지금 쓸 수 있는 명령을 채팅에 보여 줘요.</li>
   <li><code>${escape(s.pointsCmd)} 대상 수량</code> 포인트를 줘요. 예: <code>${escape(s.pointsCmd)} jl-3 100</code> · ${pOn?'매니저는 '+escape(limitText(s,'points')):'지금은 DJ만'}</li>
   <li><code>${escape(s.lottoCmd)} 대상 수량</code> 복권을 줘요. 예: <code>${escape(s.lottoCmd)} jl-3 1</code> · ${lOn?'매니저는 '+escape(limitText(s,'lotto')):'지금은 DJ만'}</li>
  </ul><p class="mgr-sub">대상은 닉네임이나 청취자 번호로 적어요(청취자 카드·목록에서 청취자 번호를 눌러 복사). 닉네임이 같은 사람이 여럿이면 봇이 청취자 번호를 물어봐요.</p>
  <p class="mgr-sub"><code>${escape(s.helpCmd)}</code> 명령을 치면 이렇게 나와요.${parts.length>1?' 길어서 채팅 두 번에 나눠 보내요.':''}</p>
  ${parts.map(t=>`<div class="mgr-preview">${escape(t)}</div>`).join('')}`;
 }
 const liveKeyOfData=()=>JSON.stringify(data.live||{});
 function paintLive(){const box=$('#mgr-live');if(!box)return;keys.live=liveKeyOfData();box.innerHTML=liveNoteHtml(data.live,escape);}
 const logKey=()=>JSON.stringify([data.log,data.live?.liveKey??null,data.live?.usage??[],data.live?.running===true,filter]);
 function paintLog(){
  const list=$('#mgr-log');if(!list)return;keys.log=logKey();
  const live=data.live||{},rows=filterLog(data.log,filter,live.liveKey);
  $('#mgr-filter').hidden=!live.liveKey; // 방송 중이 아니면 거르기 없이 전체
  for(const b of root.querySelectorAll('#mgr-filter [data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===filter));
  const used=filter==='live'?usageText(live.usage,saved):'';$('#mgr-usage').innerHTML=used?'이번 방송에 매니저가 준 양: <b>'+escape(used)+'</b>':'';
  if(!rows.length){list.innerHTML=`<li class="mgr-empty">${filter==='live'&&live.liveKey?'이번 방송에서 준 기록이 없어요.':'아직 준 기록이 없어요.'}</li>`;return;}
  list.innerHTML=rows.slice(0,100).map(r=>logRowHtml(r,escape,{running:live.running===true})).join('');
 }
 // 화면이 보일 때만 3초마다 새로 읽는다. 바뀐 칸만 다시 그리고, 기록 위에 마우스가 있으면 기록은 그다음에 그린다(읽던 줄이 움직이지 않게).
 async function refresh(force=false){
  if(stopped||!isCurrent())return;
  let next;try{next=await api('f/managers');}catch(e){if(force)toast(e.message);return;}
  if(stopped||!isCurrent())return;
  data=next;if(!data.live?.liveKey&&filter==='live')filter='all';
  // 저장한 값과 다르면(다른 창에서 바꿈·저장하며 다듬어짐) 받아들인다. 저장을 기다리는 중이거나 칸에 적는 중이면 다음에.
  if(pendingSaves===0&&data.settings&&JSON.stringify(data.settings)!==JSON.stringify(saved)&&(force||!typing())){saved=structuredClone(data.settings);draft=structuredClone(saved);paintSettings();}
  if(force||liveKeyOfData()!==keys.live)paintLive();
  if(force||cmdsKey()!==keys.cmds)paintCommands();
  if(force||(logKey()!==keys.log&&!$('#mgr-log')?.matches?.(':hover')))paintLog();
 }
 const schedule=()=>{clearTimeout(timer);if(stopped)return;timer=setTimeout(async()=>{if(typeof document==='undefined'||document.visibilityState!=='hidden')await refresh();schedule();},3000);};

 // 매니저에게 맡기기(머리줄 스위치): 누르면 바로 저장한다
 const toggleMaster=async()=>{const on=!masterOn(draft);draft.managersOn=on;if(on)draft.enabled=true;paintSettings();await save(on?'매니저에게 맡기기를 켰어요.':'매니저에게 맡기기를 껐어요. 이제 DJ만 써요.');};
 if(master&&!master.closest?.('.mgr'))master.addEventListener('click',()=>void toggleMaster());
 root.querySelector('.mgr').addEventListener('click',async event=>{
  const t=event.target.closest?.('button');if(!t)return;
  if(t.id==='mgr-enabled'){await toggleMaster();return;}
  if(t.dataset.toggle){const k=t.dataset.toggle,v=draft.actions[k];const next=!actionOn(draft,k);draft.actions[k]=typeof v==='object'&&v?{...v,enabled:next}:next;paintSettings();const a=ACTIONS.find(x=>x.key===k);await save(`${a.title}: ${next?'매니저도 할 수 있어요.':'DJ만 할 수 있어요.'}`);return;}
  if(t.dataset.filter){filter=t.dataset.filter;paintLog();return;}
  if(t.dataset.card){try{await openListenerCard?.({api,escape,toast,tag:t.dataset.card});}catch(e){toast(e.message);}return;}
  if(t.dataset.retry!==undefined){const receipt=t.closest('[data-receipt]')?.dataset.receipt;if(!receipt)return;t.disabled=true;try{const r=await api('f/managers/retry',{receipt});toast(r.message||'다시 확인했어요.');}catch(e){toast(e.message);}await refresh(true);}
 });
 root.querySelector('.mgr').addEventListener('change',async event=>{
  const el=event.target;
  if(el.dataset?.limit){
   const [k,field]=el.dataset.limit.split(':'),n=Number(el.value);
   if(!Number.isSafeInteger(n)||n<1){toast('1 이상의 정수로 적어 주세요.');el.value=draft.actions[k][field];return;}
   draft.actions[k]={...draft.actions[k],[field]:n};await save('한도를 저장했어요.');return;
  }
  const key={'mgr-help-cmd':'helpCmd','mgr-points-cmd':'pointsCmd','mgr-lotto-cmd':'lottoCmd'}[el.id];
  if(key){const v=el.value.trim();if(!v){toast('명령어 이름을 적어 주세요.');el.value=draft[key];return;}draft[key]=v.startsWith('!')?v:'!'+v;await save('명령어 이름을 저장했어요.');}
 });

 paintSettings();paintLive();paintLog();schedule();
 return()=>{stopped=true;clearTimeout(timer);invite?.stop();stopAppoint();};
}
