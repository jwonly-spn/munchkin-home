// 밸런스 게임 화면(방송 관리 창 · 게임·이벤트 묶음의 탭, 2026-11-14 사용자 고른 기능 "봇이 '짜장 vs 짬뽕'처럼 묻고 청취자가 !1·!2로 고르면 결과를 막대로").
// 위에서부터: 진행 중 카드(지금 질문 · 1번·2번 표 막대 · 남은 시간 · [지금 마감]) → [밸런스 게임 시작]과 이번 판 한 줄 → 내 질문(한 줄에 한 질문, ▶ 이 질문 내기)
//  → "⚙ 진행 방법" 접는 칸(낼 질문: 내 질문 + 기본 질문 · 기본 질문만 · 내 질문만 · 기본 질문 묶음 · 고르는 시간 · 명령어) → 지난 결과 → 명령어 접는 칸. 저장 줄은 바꿨을 때만.
// 진행 상태는 이 화면이 보일 때만 2초마다 다시 읽는다. 청취자 이름은 보이지 않는다(표 수만).
// render(ctx)는 방송 관리 페이지, boardWidget(el,data,ctx)는 방송 상황판의 "진행 중" 칸, boardStarts(data,scope)는 상황판의 바로 시작 단추.
import {morph,switchHtml as headSwitchHtml,paintSwitch as paintHeadSwitch,dockSwitch,restNote,RESUME_HTML,bindResume} from './board-kit.js';
import {mergeSettings,unsavedEdits,setPath,clock,headTip,saveBarStatus,quizSetLineHtml,wireQuizSet} from './games-ui.js';
import {foldHtml,tipHtml,wireCalm} from './calm-ui.js';

const STYLE_ID='bl-style';
const CSS=`
.bl{display:grid;gap:16px;max-width:980px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word}
.bl-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-width:0}
.bl h2{margin:0;font-size:19px;font-weight:800}
.bl-head{display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px}
.bl-head>div:first-child{flex:1;min-width:220px}
.bl button{font:inherit;font-size:15px;min-height:40px;padding:8px 16px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-weight:700;cursor:pointer}
.bl button.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff)}
.bl button.bl-big{min-height:48px;padding:10px 22px;font-size:17px}
.bl button:disabled{opacity:.55;cursor:default}
.bl-live{border:2px solid var(--accent)}
.bl-pill{display:inline-flex;align-items:center;border-radius:999px;padding:3px 11px;font-size:14px;font-weight:700;background:var(--blue-soft);color:var(--accent);margin-right:8px;vertical-align:middle}
.bl-live h2{display:inline}
.bl-qhead{font-size:17px;font-weight:700;color:var(--muted);margin:12px 0 0}
.bl-vs{font-size:24px;font-weight:800;line-height:1.35;margin:6px 0 10px}
.bl-bars{display:grid;gap:8px}
.bl-bar{display:grid;grid-template-columns:minmax(0,10em) minmax(0,1fr) auto;gap:10px;align-items:center;font-size:15px}
.bl-bar .n{font-weight:800;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bl-bar .track{height:14px;border-radius:999px;background:var(--soft);overflow:hidden}
.bl-bar .fill{display:block;height:100%;background:var(--accent);border-radius:999px;transition:width .3s}
.bl-bar .c{font-variant-numeric:tabular-nums;color:var(--muted);white-space:nowrap}
.bl-meta{display:flex;flex-wrap:wrap;gap:6px 14px;color:var(--muted);font-size:15px;margin-top:10px;font-variant-numeric:tabular-nums}
.bl-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.bl-list{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-direction:column;border:1px solid var(--line);border-radius:12px;overflow:hidden}
.bl-list:has(.bl-empty){border:0}
.bl-q{display:grid;grid-template-columns:26px minmax(0,1fr) auto minmax(0,1fr) auto;gap:6px 8px;align-items:center;padding:6px 10px;background:var(--surface);border-top:1px solid var(--line)}
.bl-q:first-child{border-top:0}
.bl-q .bl-n{font-weight:800;color:var(--muted);text-align:right;font-size:14px}
.bl-q .bl-v{font-weight:800;color:var(--muted);font-size:14px}
.bl-q input{font:inherit;font-size:15px;padding:6px 10px;border:1px solid var(--field-line,var(--line));border-radius:8px;background:var(--surface);color:var(--ink);min-height:38px;min-width:0;width:100%;box-sizing:border-box}
.bl-q input.bl-hd{grid-column:2/5;font-size:14px;color:var(--muted)}
.bl-tools{display:flex;gap:2px}
.bl .bl-tools button{min-width:32px;min-height:32px;padding:2px 6px;font-size:14px;color:var(--muted);border-color:transparent;background:transparent}
.bl .bl-tools button:not(:disabled):hover{border-color:var(--line);background:var(--soft)}
.bl .bl-tools button[data-q-del]:not(:disabled):hover{color:#b42318}
.bl-q .bl-tools{grid-row:1/3;grid-column:5;flex-wrap:wrap;justify-content:flex-end;max-width:72px}
@media (max-width:640px){.bl-q{grid-template-columns:24px minmax(0,1fr) auto}.bl-q .bl-v{display:none}.bl-q input[data-q-a]{grid-column:2}.bl-q input[data-q-b]{grid-column:2}.bl-q input.bl-hd{grid-column:2}.bl-q .bl-tools{grid-column:3;grid-row:1/4}}
.bl-empty{padding:12px 16px;border-radius:12px;background:var(--soft);font-size:15px}
.bl-now{padding:14px 20px}
.bl-head h2 .bl-help{font-weight:600;margin-left:4px}
.bl-field{display:grid;gap:6px;margin-top:16px;min-width:0;align-content:start}
.bl-field>label,.bl-label{font-weight:700;font-size:15px}
.bl-field input[type=number],.bl-field input[type=text],.bl-field textarea{font:inherit;font-size:16px;padding:9px 12px;border:1px solid var(--field-line,var(--line));background:var(--surface);color:var(--ink);min-height:44px;max-width:100%}
.bl-field input[type=number]{width:140px}
.bl-field textarea{min-height:130px;width:100%;resize:vertical;line-height:1.5;box-sizing:border-box}
.bl-help{font-size:14px;color:var(--muted);font-weight:500}
.bl-row2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:0 16px}
.bl-card details.calm-fold.plain{margin-top:8px}
.bl-note{padding:12px 16px;border-radius:12px;background:var(--soft);font-size:15px;line-height:1.6}
.bl-note+.bl-note{margin-top:8px}
.bl-note.bl-warn{background:var(--surface);border:1px solid var(--accent)}
#bl-alerts:empty,#bl-live:empty{display:none}
.bl-save{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.bl-hist{margin:8px 0 0;padding-left:1.1em;font-size:14px;color:var(--muted)}
.bl-hist li+li{margin-top:4px}
.bl-radios{display:grid;gap:8px}
.bl-radios label{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;font-size:15px;font-weight:600}
.bl-radios input[type=radio]{width:18px;height:18px}
.bl-packs{display:flex;flex-wrap:wrap;gap:8px}
.bl-packs label{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:5px 12px;font-size:14px;font-weight:600;background:var(--surface);cursor:pointer}
.bl-packs label:has(input:checked){border-color:var(--accent);background:var(--blue-soft);color:var(--accent)}
.bl-packs input{width:16px;height:16px}
.bl-packs .n{color:var(--muted);font-weight:500}
.bl-cmds code{font-family:inherit;font-weight:800;background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:1px 7px;user-select:all}
.bl-cmds ul{margin:8px 0 0;padding-left:1.1em}
.bl-cmds li+li{margin-top:6px}
body[data-theme=on] .bl button.primary{color:#211d3b}
.bl-run{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 16px;min-width:0}
.jb-run-in>.bl-run{border:0;border-radius:0;background:transparent;padding:0;min-height:0;flex:1 1 auto;flex-wrap:nowrap}
.bl-run .k{font-size:14px;color:var(--muted);font-weight:700;white-space:nowrap}
.bl-run .v{font-size:17px;font-weight:800;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bl-run .t{font-size:14px;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}
.bl-w-btns{display:flex;flex-wrap:nowrap;gap:4px;margin-left:auto;flex:none}
@media (max-width:560px){.bl-vs{font-size:20px}.bl-card{padding:16px}}
`;
function ensureStyle(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=(v1,v2)=>{const t=(Number(v1)||0)+(Number(v2)||0);if(!t)return[0,0];const p=Math.round((Number(v1)||0)*100/t);return[p,100-p];};

// 상황판·진행 중 칸 한 줄 → {k,v,t} | null (이름은 없다 — 표 수만)
export function runningLine(active){
 if(!active)return null;
 const [v1,v2]=Array.isArray(active.votes)?active.votes:[0,0];
 return{k:'밸런스 게임',v:`${active.a} ${Number(v1)||0} : ${Number(v2)||0} ${active.b}`,t:active.phase==='ask'&&active.secondsLeft!=null?clock(active.secondsLeft)+' 남음':'결과를 알리는 중'};
}
// 지난 결과 한 줄(화면용)
export function resultLine(h){
 if(!h)return '';
 const [v1,v2]=Array.isArray(h.votes)?h.votes:[0,0],[p1,p2]=pct(v1,v2);
 if(!(v1+v2))return `${h.a} vs ${h.b} · 아무도 안 골랐어요`;
 return `${h.a} ${v1}표(${p1}%) vs ${h.b} ${v2}표(${p2}%) · ${h.winner===1?h.a+' 승리':h.winner===2?h.b+' 승리':'무승부'}`;
}
// 한 번에 붙여 넣기: 한 줄에 "1번 | 2번 | 질문(없어도 돼요)" 또는 "1번 vs 2번". 빈 줄은 건너뛰고, 모양이 틀린 줄 번호는 bad 로.
export function parseBulk(text){
 const questions=[],bad=[];
 String(text??'').split(/\r?\n/).forEach((line,i)=>{
  if(!line.trim())return;
  let parts=line.split(/\s*[|｜]\s*/).map(s=>s.replace(/\s+/g,' ').trim());
  if(parts.length<2)parts=line.split(/\s*\bvs\b\.?\s*/i).map(s=>s.replace(/\s+/g,' ').trim());
  if(parts.length<2||parts.length>3||!parts[0]||!parts[1]||parts[0]===parts[1]){bad.push(i+1);return;}
  questions.push({a:parts[0].slice(0,24),b:parts[1].slice(0,24),q:(parts[2]||'').slice(0,40)});
 });
 return{questions,bad};
}
// 질문 목록 → 붙여 넣기 글(같은 모양)
export const questionsText=list=>(Array.isArray(list)?list:[]).map(x=>[x.a,x.b,...(x.q?[x.q]:[])].join(' | ')).join('\n');

// ── 상황판 칸: 한 줄 + [마감] ──
export function widgetHtml(active,escape=esc){
 const line=runningLine(active);if(!line)return '';
 const btn=active.phase==='ask'?`<button type="button" class="jb-mini" data-bl-w="stop" title="지금 마감하고 결과를 채팅에 알려요">마감</button>`:'';
 return `<div class="bl-run"><span class="k">${escape(line.k)}</span><span class="v">${escape(line.v)}</span>${line.t?`<span class="t">${escape(line.t)}</span>`:''}<span class="bl-w-btns">${btn}</span></div>`;
}
async function widgetClick(el,e){
 const b=e.target?.closest?.('[data-bl-w]');if(!b||b.disabled)return;
 const {ctx={}}=el._bl||{},api=ctx.api,toast=typeof ctx.toast==='function'?ctx.toast:()=>{};if(typeof api!=='function')return;
 b.disabled=true;
 try{await api('f/balance/stop',{});toast('밸런스 게임을 마감했어요.');}catch(err){toast(err.message);}
 finally{b.disabled=false;}
 ctx.refresh?.();
}
export function boardWidget(el,data,ctx={}){
 ensureStyle();const html=widgetHtml(data?.active,ctx.escape||esc);
 if(!html){el.hidden=true;if(typeof el.replaceChildren==='function')el.replaceChildren();else el.innerHTML='';el._jbHtml='';return false;}
 el.hidden=false;morph(el,html);el._bl={ctx};
 if(!el._blBound&&typeof el.addEventListener==='function'){el._blBound=true;el.addEventListener('click',e=>void widgetClick(el,e));}
 return true;
}
// 상황판의 바로 시작 단추: 켜 두었고, 낼 질문이 있고, 봇이 일하고, 다른 게임이 없을 때
export function boardStarts(data,scope={}){
 if(!data||data.active||data.start?.enabled!==true||data.start.busy||!(Number(data.start.questions)>0)||scope.running!==true||scope.ready!==true)return[];
 return[{key:'balance',label:'밸런스 게임',run:async ctx=>{await ctx.api('f/balance/start',{});return '밸런스 게임을 시작했어요.';}}];
}

// 켜고 끄는 단추는 누르면 바로 저장한다. 나머지 칸은 [저장]·[시작]을 눌러야 저장한다(시작은 바뀐 것을 먼저 저장).
export async function render({root,api,escape=esc,head,toast=()=>{},isCurrent=()=>true,changed,saved}){
 ensureStyle();
 let [loaded,state]=await Promise.all([api('settings'),api('f/balance/state')]);
 if(!isCurrent())return;
 let revision=loaded.revision,groupRevisions=loaded.groupRevisions,dirty=false,saving=false,stopped=false,liveKey='',alertsHtml='';
 const draft=mergeSettings(loaded.defaults?.balanceSettings||{},loaded.settings?.balanceSettings||{});
 if(!Array.isArray(draft.questions))draft.questions=[];
 let stored=structuredClone(draft);const edits=unsavedEdits(changed,saved);
 root.innerHTML=(head?head('밸런스 게임'):'<h1>밸런스 게임</h1>')+`<div class="bl">
  ${headSwitchHtml('밸런스 게임 쓰기',false,{attrs:'data-switch="enabled"',hint:'끄면 !1 · !2 를 받지 않고, 진행 중인 질문도 결과 없이 마쳐요. 누르면 바로 저장돼요.'})}
  <div id="bl-alerts" aria-live="polite"></div>
  <div id="bl-live"></div>
  <section class="bl-card bl-now" aria-label="지금 하기">
   <div class="cg-line"><button type="button" class="primary bl-big" data-start>밸런스 게임 시작</button><span class="cg-meta" data-plan></span></div>
   ${quizSetLineHtml(escape)}
  </section>
  <section class="bl-card">
   <div class="bl-head"><div><h2>내 질문 <span class="bl-help" data-qcount></span> ${tipHtml('1번과 2번에 고를 것을 적어요. 위 칸(질문 글)은 없어도 돼요 — 적으면 "❓ 평생 하나만 먹는다면?"처럼 한 줄 더 나가요. 기본 질문과 섞으면 내 질문을 먼저 내요. ▶ 를 누르면 그 질문을 바로 내요.','내 질문 설명')}</h2></div><button type="button" data-add>+ 질문 더하기</button></div>
   <ol class="bl-list" data-qlist></ol>
   ${foldHtml('여러 질문 한 번에 붙여 넣기',`<div class="bl-field"><label for="bl-bulk">한 줄에 질문 하나: <code>1번 | 2번 | 질문 글</code></label><textarea id="bl-bulk" data-bulk placeholder="짜장면 | 짬뽕 | 중국집에서 하나만?&#10;여름 vs 겨울"></textarea><span class="bl-help">질문 글은 없어도 돼요. "여름 vs 겨울"처럼 적어도 돼요.</span></div>
    <div class="bl-actions" style="margin-top:10px"><button type="button" data-bulk-add>목록 끝에 더하기</button><button type="button" data-bulk-replace>목록을 이것으로 바꾸기</button><button type="button" data-bulk-copy>지금 목록을 여기에 꺼내기</button></div>`,{key:'bl-bulk',plain:true})}
  </section>
  ${foldHtml('⚙ 진행 방법',`
   <div class="bl-field"><span class="bl-label">낼 질문</span><div class="bl-radios" data-pool>
    <label><input type="radio" name="bl-pool" value="mix"> 내 질문 + 기본 질문 <span class="bl-help">내 질문을 먼저 차례대로, 그 뒤 기본 질문을 무작위로</span></label>
    <label><input type="radio" name="bl-pool" value="bank"> 기본 질문만 <span class="bl-help">고른 묶음에서 무작위로</span></label>
    <label><input type="radio" name="bl-pool" value="mine"> 내 질문만 <span class="bl-help">위 목록 차례대로</span></label>
   </div></div>
   <div class="bl-field" data-packs-wrap><span class="bl-label">기본 질문 묶음 <span class="bl-help" data-packs-count></span></span><div class="bl-packs" data-packs></div></div>
   <div class="bl-row2">
    <div class="bl-field"><label for="bl-sec">고르는 시간 (초)</label><input id="bl-sec" type="number" min="5" max="600" step="1" data-k="voteSec"><span class="bl-help">질문이 채팅에 나간 때부터 세요(5~600초).</span></div>
    <div class="bl-field"><label for="bl-cmd">명령어 ${tipHtml('고르기는 늘 !1 · !2 예요. 이 명령어로는 지금 질문을 다시 보고, DJ·매니저는 시작·끝을 해요.','명령어 설명')}</label><input id="bl-cmd" type="text" maxlength="20" data-k="cmd" data-cmd></div>
   </div>
   <p class="bl-help" style="margin:14px 0 0">자동으로 계속 내려면 미니게임 › ⚙ 게임 설정 › 자동 미니게임에서 "밸런스 게임"을 골라요.</p>`,{key:'bl-settings',sub:'낼 질문 · 묶음 · 고르는 시간'})}
  <div class="bl-save cg-savebar" data-savebar hidden><button type="button" class="primary" data-save>저장</button><span class="bl-help" data-status aria-live="polite"></span></div>
  ${foldHtml('청취자가 쓰는 명령어',`<div class="cg-cmds bl-cmds" data-cmds></div>`,{key:'bl-cmds',plain:true})}
 </div>`;
 wireCalm(root);headTip(root,'봇이 "짜장면 vs 짬뽕"처럼 질문을 채팅에 올리면 청취자가 !1 · !2 로 골라요. 시간이 다 되면 몇 명이 무엇을 골랐는지 막대로 보여 줘요.');
 const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
 dockSwitch(root,$('[data-switch="enabled"]')?.closest('.jf-switch'));
 bindResume($('.bl'),{api,toast,after:()=>poll()});
 const get=path=>path.split('.').reduce((o,k)=>o?.[k],draft);
 const bar=$('[data-savebar]'),status=(text,busy=false)=>saveBarStatus(bar,text,{dirty,busy});
 const touch=()=>{dirty=true;edits.mark();status('저장하지 않은 변경이 있어요. 시작을 누르면 함께 저장해요.');paintCmds();paintCount();};

 for(const input of $$('[data-k]')){
  const path=input.dataset.k;input.value=get(path)??'';
  input.addEventListener('input',()=>{
   if(input.type==='number')setPath(draft,path,input.value===''?undefined:Number(input.value));
   else if('cmd' in input.dataset)setPath(draft,path,input.value.trim()||undefined);
   else setPath(draft,path,input.value.trim());
   touch();
  });
 }
 // 낼 질문 · 기본 질문 묶음(라디오·체크는 바로 draft 에, 저장은 [저장]·[시작])
 let PACKS=Array.isArray(state.packs)?state.packs:[];
 if(!Array.isArray(draft.packs))draft.packs=PACKS.map(p=>p.id);
 if(!['mix','bank','mine'].includes(draft.pool))draft.pool='mix';
 const paintPackBoxes=()=>{$('[data-packs]').innerHTML=PACKS.map(p=>`<label><input type="checkbox" value="${escape(p.id)}"${draft.packs.includes(p.id)?' checked':''}> ${escape(p.label)} <span class="n">${p.count}</span></label>`).join('');};
 paintPackBoxes();
 function paintPool(){
  for(const r of $$('[name="bl-pool"]'))r.checked=r.value===draft.pool;
  const wrap=$('[data-packs-wrap]');if(wrap)wrap.hidden=draft.pool==='mine';
  const n=PACKS.filter(p=>draft.packs.includes(p.id)).reduce((s,p)=>s+p.count,0);
  $('[data-packs-count]').textContent=`고른 묶음 ${n}개 · 모두 ${PACKS.reduce((s,p)=>s+p.count,0)}개`;
  paintPlan();
 }
 // [시작] 옆 한 줄: 이번 판을 어떻게 낼지
 function paintPlan(){
  const el=$('[data-plan]');if(!el)return;const mine=(draft.questions||[]).filter(x=>String(x.a||'').trim()&&String(x.b||'').trim()).length;
  const pool=draft.pool==='bank'?'기본 질문만':draft.pool==='mine'?`내 질문 ${mine}개만`:`내 질문 ${mine}개 + 기본 질문`;
  el.textContent=`${pool} · ${draft.voteSec??30}초 동안 골라요`;
 }
 paintPool();
 wireQuizSet(root,{api,onChanged:async()=>{const next=await api('f/balance/state');if(stopped||!isCurrent())return;PACKS=Array.isArray(next.packs)?next.packs:[];paintPackBoxes();paintPool();}});
 for(const r of $$('[name="bl-pool"]'))r.addEventListener('change',()=>{draft.pool=r.value;paintPool();touch();});
 $('[data-packs]').addEventListener('change',()=>{const on=new Set($$('[data-packs] input:checked').map(x=>x.value));draft.packs=PACKS.map(p=>p.id).filter(id=>on.has(id));paintPool();touch();});
 // 질문 목록: 줄 모양이 바뀔 때(더하기·지우기·순서·붙여 넣기)만 다시 그리고, 글을 고칠 때는 값만 바꾼다
 const list=$('[data-qlist]');
 const filled=x=>String(x.a||'').trim()&&String(x.b||'').trim();
 function paintCount(){const n=draft.questions.length,blank=draft.questions.filter(x=>!filled(x)).length;$('[data-qcount]').textContent=`${n}개${blank?` · 빈 질문 ${blank}개는 저장할 때 빠져요`:''} · 300개까지`;paintPlan();}
 function paintList(){
  const qs=draft.questions;
  list.innerHTML=qs.length?qs.map((x,i)=>`<li class="bl-q" data-i="${i}"><span class="bl-n">${i+1}</span><input type="text" maxlength="24" data-q-a value="${escape(x.a||'')}" placeholder="1번 (예: 짜장면)" aria-label="${i+1}번 질문의 1번"><span class="bl-v">vs</span><input type="text" maxlength="24" data-q-b value="${escape(x.b||'')}" placeholder="2번 (예: 짬뽕)" aria-label="${i+1}번 질문의 2번"><div class="bl-tools"><button type="button" data-q-play title="이 질문을 바로 내요" aria-label="${i+1}번 질문 바로 내기">▶</button><button type="button" data-q-up title="위로" aria-label="${i+1}번 위로"${i===0?' disabled':''}>↑</button><button type="button" data-q-down title="아래로" aria-label="${i+1}번 아래로"${i===qs.length-1?' disabled':''}>↓</button><button type="button" data-q-del title="지우기" aria-label="${i+1}번 지우기">✕</button></div><input type="text" class="bl-hd" maxlength="40" data-q-q value="${escape(x.q||'')}" placeholder="질문 글 (없어도 돼요 · 예: 중국집에서 하나만?)" aria-label="${i+1}번 질문 글"></li>`).join('')
   :'<li class="bl-empty">아직 내 질문이 없어요. 기본 질문만으로도 할 수 있어요. [+ 질문 더하기]를 누르거나 아래에 한 번에 붙여 넣어 주세요.</li>';
  paintCount();
 }
 paintList();
 const rowOf=e=>{const li=e.target.closest?.('.bl-q');return li?Number(li.dataset.i):-1;};
 list.addEventListener('input',e=>{const i=rowOf(e),x=draft.questions[i];if(!x)return;if('qA' in e.target.dataset)x.a=e.target.value;else if('qB' in e.target.dataset)x.b=e.target.value;else if('qQ' in e.target.dataset)x.q=e.target.value;touch();});
 list.addEventListener('click',e=>{
  const b=e.target.closest?.('button');if(!b)return;const i=rowOf(e),qs=draft.questions;if(!qs[i])return;
  if('qPlay' in b.dataset){void play(b,qs[i]);return;}
  if('qUp' in b.dataset&&i>0)[qs[i-1],qs[i]]=[qs[i],qs[i-1]];
  else if('qDown' in b.dataset&&i<qs.length-1)[qs[i+1],qs[i]]=[qs[i],qs[i+1]];
  else if('qDel' in b.dataset)qs.splice(i,1);
  else return;
  paintList();touch();
 });
 $('[data-add]').addEventListener('click',()=>{if(draft.questions.length>=300){toast('질문은 300개까지 넣을 수 있어요.');return;}draft.questions.push({a:'',b:'',q:''});paintList();touch();list.querySelector('.bl-q:last-child [data-q-a]')?.focus();});
 const bulk=$('[data-bulk]');
 const takeBulk=replace=>{
  const {questions,bad}=parseBulk(bulk.value);
  if(!questions.length){toast(bad.length?`${bad.join(', ')}번째 줄을 확인해 주세요. "1번 | 2번 | 질문 글" 모양이에요.`:'붙여 넣은 질문이 없어요.');return;}
  const next=replace?questions:[...draft.questions,...questions];
  if(next.length>300){toast(`질문은 300개까지예요. 지금 ${next.length}개가 돼요.`);return;}
  draft.questions=next;paintList();touch();bulk.value='';
  toast(`${questions.length}개를 ${replace?'목록으로 바꿨어요':'더했어요'}.${bad.length?` ${bad.join(', ')}번째 줄은 모양이 틀려 뺐어요.`:''} 저장을 눌러 주세요.`);
 };
 $('[data-bulk-add]').addEventListener('click',()=>takeBulk(false));
 $('[data-bulk-replace]').addEventListener('click',()=>takeBulk(true));
 $('[data-bulk-copy]').addEventListener('click',()=>{bulk.value=questionsText(draft.questions.filter(filled));});
 function paintCmds(){
  const c=escape(get('cmd')||'!밸런스');
  $('[data-cmds]').innerHTML=`<ul><li><code>!1</code> · <code>!2</code> 로 골라요. 한 사람 한 표예요. 다시 치면 마지막에 친 것으로 바뀌어요.</li><li>고를 때마다 봇이 대꾸하지 않아요. 시간이 다 되면 결과를 한 번에 알려요.</li><li><code>${c}</code> 지금 질문을 다시 봐요</li><li>DJ·매니저: <code>${c}</code>(시작) · <code>${c} 끝</code>(바로 결과) · <code>${c} 짜장면 vs 짬뽕</code>(적은 질문으로 바로 시작)</li></ul>`;
 }
 function paintSwitch(){for(const b of $$('[data-switch]'))paintHeadSwitch(b,stored.enabled===true);}
 paintCmds();paintSwitch();dirty=false;

 // 저장: 빈 질문은 빼고 보낸다
 async function save(){
  if(saving)return false;
  if(draft.pool!=='mine'&&!(draft.packs||[]).length){toast('기본 질문 묶음을 하나 이상 골라 주세요.');return false;}
  if(!(Number.isInteger(draft.voteSec)&&draft.voteSec>=5&&draft.voteSec<=600)){toast('고르는 시간을 5~600초로 적어 주세요.');return false;}
  saving=true;status('저장하고 있어요.',true);
  const sent=structuredClone(draft);sent.questions=sent.questions.filter(filled).map(x=>({a:String(x.a).trim(),b:String(x.b).trim(),q:String(x.q||'').trim()}));
  try{
   const r=await api('settings',{revision,groupRevisions,changes:{balanceSettings:sent}});revision=r.revision;groupRevisions=r.groupRevisions;stored=structuredClone(sent);
   if(sent.questions.length!==draft.questions.length){draft.questions=structuredClone(sent.questions);paintList();}
   if(JSON.stringify(draft)===JSON.stringify(sent)){dirty=false;edits.clear();status('저장했어요.');}else status('저장했어요. 그 뒤에 고친 것은 아직 저장하지 않았어요.');
   paintSwitch();try{state=await api('f/balance/state');}catch{}paintLive();return true;
  }
  catch(e){status('저장하지 못했어요.');toast(e.message);return false;}
  finally{saving=false;}
 }
 async function saveSwitch(button){
  if(saving)return;saving=true;button.disabled=true;
  const on=stored.enabled!==true,next={...structuredClone(stored),enabled:on};
  try{const r=await api('settings',{revision,groupRevisions,changes:{balanceSettings:next}});revision=r.revision;groupRevisions=r.groupRevisions;stored=next;draft.enabled=on;toast(on?'밸런스 게임을 켰어요.':'밸런스 게임을 껐어요. 진행 중인 질문은 결과 없이 마쳐요.');}
  catch(e){toast(e.message);}
  finally{saving=false;button.disabled=false;paintSwitch();}
  try{state=await api('f/balance/state');}catch{}paintLive();
 }
 $('[data-save]').addEventListener('click',()=>void save());
 for(const b of $$('[data-switch]'))b.addEventListener('click',()=>void saveSwitch(b));
 $('[data-start]').addEventListener('click',async e=>{
  const b=e.currentTarget;b.disabled=true;
  try{if(dirty&&!await save())return;state=await api('f/balance/start',{});toast('밸런스 게임을 시작했어요.');}
  catch(err){toast(err.message);}finally{paintLive();}
 });
 // ▶ 이 질문 바로 내기(저장하지 않은 질문도 그대로 낸다 — 목록 저장은 따로)
 async function play(button,x){
  if(!filled(x)){toast('1번과 2번을 적어 주세요.');return;}
  button.disabled=true;
  try{state=await api('f/balance/start',{question:{a:String(x.a).trim(),b:String(x.b).trim(),q:String(x.q||'').trim()}});toast('이 질문으로 시작했어요.');}
  catch(err){toast(err.message);}finally{button.disabled=false;paintLive();}
 }

 async function act(route){try{state=await api('f/balance/'+route,{});}catch(e){toast(e.message);}paintLive();}
 // 진행 중 카드: 단추는 질문·단계가 바뀔 때만 다시 그리고, 글자·막대는 2초마다 고친다
 function paintLive(){
  if(stopped||!root.isConnected)return;
  const box=$('#bl-live'),a=state.active,off=stored.enabled!==true;
  $('[data-start]').disabled=!state.running||!!a||!!state.busy||off;
  for(const b of $$('[data-q-play]'))b.disabled=!state.running||!!a||!!state.busy||off;
  const alerts=$('#bl-alerts'),names=(state.shadowed||[]).map(n=>`<b>${escape(n)}</b>`);
  const html=names.length?`<div class="bl-note bl-warn">단축 명령어 ${names.join(' · ')} 는 밸런스 게임 명령어와 이름이 같아요. 지금은 단축 명령어가 먼저 답하고 밸런스 게임은 답하지 않아요. 둘 중 하나의 이름을 바꿔 주세요.</div>`:'';
  if(alerts&&html!==alertsHtml){alertsHtml=html;alerts.innerHTML=html;}
  if(!a){
   liveKey='';const notes=[];
   if(off)notes.push('<div class="bl-note">밸런스 게임이 꺼져 있어요. 오른쪽 위 "밸런스 게임 쓰기"를 켜 주세요.</div>');
   else if(!state.running){const rest=restNote();notes.push(`<div class="bl-note jf-rest"><span>${escape(rest.text)} 봇이 켜져 있을 때 시작할 수 있어요.</span>${rest.resume?RESUME_HTML:''}</div>`);}
   else if(state.busy)notes.push(`<div class="bl-note">지금은 ${escape(state.busy.title)} 중이에요. 끝난 뒤에 시작할 수 있어요.</div>`);
   const hist=(state.history||[]).slice(0,6);
   if(hist.length)notes.push(`<div class="bl-note">지난 결과<ul class="bl-hist">${hist.map(h=>`<li>${escape(new Date(h.at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))} · ${escape(resultLine(h))}${h.auto?' · 자동':''}</li>`).join('')}</ul></div>`);
   const out=notes.join('');if(box._blNotes!==out){box._blNotes=out;box.innerHTML=out;}return;
  }
  box._blNotes=null;
  const key=a.id+':'+a.phase;
  if(key!==liveKey){
   liveKey=key;
   box.innerHTML=`<section class="bl-card bl-live" aria-live="polite"><div class="bl-head"><div><span class="bl-pill" data-info="pill"></span><h2>지금 질문</h2></div><div class="bl-actions">${a.phase==='ask'?'<button type="button" class="primary" data-act="stop" title="지금 마감하고 결과를 채팅에 알려요">지금 마감</button>':''}</div></div>
    <div class="bl-qhead" data-info="q"></div><div class="bl-vs" data-info="vs"></div>
    <div class="bl-bars"><div class="bl-bar"><span class="n" data-info="a"></span><span class="track"><span class="fill" data-info="fa"></span></span><span class="c" data-info="ca"></span></div><div class="bl-bar"><span class="n" data-info="b"></span><span class="track"><span class="fill" data-info="fb"></span></span><span class="c" data-info="cb"></span></div></div>
    <div class="bl-meta" data-info="meta"></div></section>`;
   box.querySelector('[data-act="stop"]')?.addEventListener('click',()=>void act('stop'));
  }
  paintInfo();
 }
 function paintInfo(){
  const box=$('#bl-live'),a=state.active;if(!a||!box)return;
  const put=(k,v)=>{const el=box.querySelector(`[data-info="${k}"]`);if(el&&el.textContent!==v)el.textContent=v;};
  const [v1,v2]=Array.isArray(a.votes)?a.votes:[0,0],[p1,p2]=pct(v1,v2);
  put('pill',a.phase==='ask'?'고르는 중':'결과를 알리는 중');
  put('q',a.q?`❓ ${a.q}`:'');put('vs',`${a.a} vs ${a.b}`);
  put('a',`1️⃣ ${a.a}`);put('b',`2️⃣ ${a.b}`);put('ca',`${v1}표 (${p1}%)`);put('cb',`${v2}표 (${p2}%)`);
  for(const [k,p]of [['fa',p1],['fb',p2]]){const el=box.querySelector(`[data-info="${k}"]`);if(el&&el.style.width!==p+'%')el.style.width=p+'%';}
  put('meta',[a.phase==='ask'?`남은 시간 ${clock(a.secondsLeft)}`:'',`고른 사람 ${a.voters}명`,a.auto?'자동 미니게임으로 시작':''].filter(Boolean).join(' · '));
 }
 paintLive();

 const poll=async()=>{if(stopped)return;if(!isCurrent()||!root.isConnected){cleanup();return;}if(document.hidden)return;try{const next=await api('f/balance/state');if(!stopped&&isCurrent()){state=next;paintLive();}}catch{}};
 const timer=setInterval(()=>void poll(),2000);
 const onVisible=()=>{if(!document.hidden)void poll();};document.addEventListener('visibilitychange',onVisible);
 function cleanup(){if(stopped)return;stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);}
 return cleanup;
}
