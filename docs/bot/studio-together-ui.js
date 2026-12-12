// 봇 프로그램 대시보드의 "송출과 같이 쓰기" 칸(2026-10-10 "한 창으로"). 먼치킨 송출과 한 번이라도 이어진 PC 에서만 보인다(봇만 쓰는 DJ 는 그대로).
//  · 확인 세 줄: 송출 연결됨 · 먼치킨이 매니저(입장 알림을 받음) · 봇 소리가 방송에 나가요(송출이 알려 준 분리 입력의 PC 소리). 모르면 '확인 중'으로.
//  · 방송이 시작되면 봇 창을 작업 표시줄로 내려요(처음엔 켬 — 송출이 방송을 끝내면 다시 올린다)
//    송출 한 창 11(2026-12-06 설계 5.9·9장 6): 송출 창에 먼치킨 화면이 열릴 때도 이 설정으로 내리고, 방송이 끝나고 송출을 닫아야 올린다 — 설명 글도 그렇게
//  · 방송이 시작되면 저절로: 하트 게이지 시작(목표) · 팀대항전 시작(팀 수). (상점 알리기는 2026-11-05 상점과 함께 뺐다)
//  · 이미 있는 매니저 채팅 명령어(보기만)
// 엔진 길: GET·POST /api/bot/studio-together(src/bot/studio-together.mjs — 송출 프로그램은 이 길을 부를 수 없다). 바꾸면 바로 저장한다.
// 위쪽(togetherHtml·CHECK_TEXT)은 문서 없이 돈다(노드 시험에서 바로 불러 쓴다).
export const TOGETHER_TITLE='송출과 같이 쓰기';
export const CHECK_TEXT=Object.freeze({
 studio:{ok:'송출과 이어져 있어요',warn:'먼치킨 LIVE가 꺼져 있어요',unknown:'송출 연결을 확인하고 있어요'},
 manager:{ok:'먼치킨이 매니저예요 (입장 알림을 받아요)',warn:'입장 알림이 아직 안 와요 · 먼치킨을 이 방송의 매니저로 지정해 주세요',unknown:'먼치킨이 매니저인지는 방송을 켜면 알 수 있어요'},
 sound:{ok:'봇 소리가 방송에 나가요',warn:'봇 소리가 방송에 나가지 않아요 · 송출의 소리 칸에서 PC 소리를 켜 주세요',unknown:'봇 소리가 방송에 나가는지는 송출의 소리 칸에서 확인해 주세요'}
});
const MARK={ok:'✓',warn:'!',unknown:'·'};
const esc0=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('ko-KR');
// 칸 안쪽(보이지 않을 때는 빈 글). v = GET /api/bot/studio-together
export function togetherHtml(v,{escape=esc0}={}){
 if(!v||v.available!==true||v.seen!==true)return '';
 const c=v.checks||{},a=v.auto,on=b=>b?' checked':'';
 const checks=['studio','manager','sound'].map(k=>{const s=['ok','warn'].includes(c[k])?c[k]:'unknown';return`<li data-state="${s}"><span class="st-mark" aria-hidden="true">${MARK[s]}</span>${escape(CHECK_TEXT[k][s])}</li>`;}).join('');
 const auto=a?`<div class="st-row"><label><input type="checkbox" data-st="gaugeAuto"${on(a.gauge?.autoStart)}${a.gauge?.enabled?'':' disabled'}> 하트 게이지 시작</label><label class="st-inline">목표 <input type="number" data-st="gaugeGoal" min="10" max="1000000" step="10" value="${escape(a.gauge?.goal??1000)}"${a.gauge?.enabled?'':' disabled'}> 개</label>${a.gauge?.enabled?'':'<span class="muted">하트 게이지가 꺼져 있어요</span>'}</div>`+
  `<div class="st-row"><label><input type="checkbox" data-st="teamsAuto"${on(a.teams?.autoStart)}${a.teams?.enabled?'':' disabled'}> 팀대항전 시작</label><select data-st="teamCount" aria-label="팀 수"${a.teams?.enabled?'':' disabled'}>${[2,3,4].map(n=>`<option value="${n}"${a.teams?.teamCount===n?' selected':''}>${n}팀</option>`).join('')}</select>${a.teams?.enabled?'':'<span class="muted">팀대항전이 꺼져 있어요</span>'}</div>`
  :'<p class="muted">기록을 시작하면 정할 수 있어요.</p>';
 const cmds=Array.isArray(v.commands)&&v.commands.length?`<details class="st-cmds"><summary>매니저가 쓸 수 있는 채팅 명령어</summary><p class="muted">DJ와 매니저가 스푼 채팅에 그대로 쳐요. 매니저는 "매니저 명령"에서 허락한 일만 할 수 있어요.</p><ul>${v.commands.map(r=>`<li><code>${escape(r.cmd)}</code><span>${escape(r.text)}</span></li>`).join('')}</ul></details>`:'';
 return`<section class="panel st-card" aria-label="${TOGETHER_TITLE}"><div class="panel-head"><div><h2>${TOGETHER_TITLE}</h2><p class="muted">먼치킨 LIVE 창 하나로 방송할 수 있게 도와줘요. 게임·신청곡·알림은 송출 창 왼쪽 아래 "봇" 칸에서 바로 진행해요.</p></div></div>`+
  `<ul class="st-checks">${checks}</ul>`+
  `<label class="st-row st-min"><input type="checkbox" data-st="minimizeOnLive"${on(v.minimizeOnLive!==false)}> 방송이 시작되면 봇 창을 작업 표시줄로 내려요 <span class="muted">(송출 창에 먼치킨 화면이 열릴 때도 내려요. 방송이 끝나고 송출을 닫으면 다시 올려요)</span></label>`+
  `<h3>방송이 시작되면 저절로</h3>${auto}${cmds}</section>`;
}
// 바꾼 칸 → 엔진에 보낼 것
export function patchOf(input){
 const key=input?.dataset?.st;if(!key)return null;
 if(input.type==='checkbox')return{[key]:input.checked===true};
 const n=Number(input.value);
 if(key==='gaugeGoal')return Number.isSafeInteger(n)?{gaugeGoal:n}:null;
 if(key==='teamCount')return Number.isSafeInteger(n)?{teamCount:n}:null;
 return null;
}
// root: 칸을 넣을 자리(#studio-together). → 멈추는 함수
export function mountStudioTogether({root,toast=()=>{},escape=esc0,isCurrent=()=>true,intervalMs=10000}={}){
 if(!root)return()=>{};
 let stopped=false,busy=false,html='';
 const alive=()=>!stopped&&isCurrent()&&root.isConnected!==false;
 const call=async(body)=>{const r=await fetch('/api/bot/studio-together',body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'저장하지 못했어요.');return d;};
 // 칸 안에서 무언가를 고치는 중이면(입력 칸에 커서) 다시 그리지 않는다
 const paint=v=>{const next=togetherHtml(v,{escape});if(next===html)return;if(root.contains?.(document.activeElement)&&document.activeElement?.dataset?.st)return;html=next;root.innerHTML=next;root.hidden=!next;};
 async function refresh(){if(busy||!alive())return;busy=true;try{paint(await call());}catch{}finally{busy=false;}}
 root.addEventListener('change',async e=>{
  const p=patchOf(e.target);if(!p||!alive())return;
  e.target.disabled=true;
  try{const v=await call(p);html='';e.target.disabled=false;e.target.blur?.();paint(v);toast('저장했어요.');}
  catch(error){e.target.disabled=false;toast(error.message);html='';void refresh();}
 });
 const timer=setInterval(()=>{if(typeof document!=='undefined'&&document.visibilityState==='hidden')return;void refresh();},intervalMs);
 void refresh();
 return()=>{stopped=true;clearInterval(timer);};
}
