// OX 서바이벌 화면(방송 관리 창 · 게임·이벤트 묶음의 탭, 2026-10-22 사용자 "OX 퀴즈: DJ가 문제 목록을 미리 넣어 두면 봇이 하나씩 내요…").
// 위에서부터: 진행 중 카드(지금 문제·정답·남은 시간·생존자 수·생존자 명단, [지금 마감]/[다음 문제 내기]·[끝내기]) → 문제 목록(더하기·고치기·지우기·순서, 한 번에 붙여 넣기)
//  → 진행 방법(낼 문제: 내 문제+기본 문제·기본 문제만·내 문제만 · 기본 문제 묶음 · 끝내는 방법: 문제 수 / 한 명 남을 때까지 · 답 받는 시간·자동 다음 문제·쉬는 시간·보상·명령어) → 저장.
//  (2026-10-24 사용자 "문제 좀 여러 개 많이 만들어 · 총 몇 문제 낼지 아니면 생존자 한 명만 남을 때까지 정할 수 있게") 진행 상태는 이 화면이 보일 때만 2초마다 다시 읽는다.
// 정답은 DJ 가 넣은 것이라 진행 중 카드에 그대로 보인다(채팅에는 결과 때만 나간다).
// render(ctx)는 방송 관리 페이지, boardWidget(el,data,ctx)는 방송 상황판의 "진행 중" 칸, boardStarts(data,scope)는 상황판의 바로 시작 단추.
import {rewardPicker} from './reward-picker.js';
import {morph,switchHtml as headSwitchHtml,paintSwitch as paintHeadSwitch,dockSwitch,restNote,RESUME_HTML,bindResume} from './board-kit.js';
import {mergeSettings,unsavedEdits,setPath,pickerReward,clock,headTip,saveBarStatus,quizSetLineHtml,wireQuizSet} from './games-ui.js';
import {foldHtml,tipHtml,wireCalm} from './calm-ui.js';
// 2026-11-07 화면 정리: 위 = 진행 중 카드·[시작]과 이번 판 한 줄 → 내 문제(한 줄에 한 문제) → "⚙ 진행 방법" 접는 칸 → 명령어 접는 칸. 저장 줄은 바꿨을 때만.

const STYLE_ID='ox-style';
const CSS=`
.ox{display:grid;gap:16px;max-width:980px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word}
.ox-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-width:0}
.ox h2{margin:0;font-size:19px;font-weight:800}
.ox .ox-sub{margin:4px 0 0;color:var(--muted);font-size:15px;line-height:1.6}
.ox-head{display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px}
.ox-head>div:first-child{flex:1;min-width:220px}
.ox button{font:inherit;font-size:15px;min-height:40px;padding:8px 16px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-weight:700;cursor:pointer}
.ox button.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff)}
.ox button.ox-big{min-height:48px;padding:10px 22px;font-size:17px}
.ox button[data-armed]{border-color:var(--accent);color:var(--accent);background:var(--blue-soft)}
.ox button:disabled{opacity:.55;cursor:default}
.ox-live{border:2px solid var(--accent)}
.ox-pill{display:inline-flex;align-items:center;border-radius:999px;padding:3px 11px;font-size:14px;font-weight:700;background:var(--blue-soft);color:var(--accent);margin-right:8px;vertical-align:middle}
.ox-live h2{display:inline}
.ox-qbig{font-size:26px;font-weight:800;line-height:1.35;margin:12px 0 6px}
.ox-ans{font-size:17px;font-weight:800}
.ox-meta{display:flex;flex-wrap:wrap;gap:6px 14px;color:var(--muted);font-size:15px;margin-top:6px;font-variant-numeric:tabular-nums}
.ox-meta b{color:var(--ink)}
.ox-names{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;max-height:180px;overflow:auto}
.ox-names span{border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:14px;background:var(--soft)}
.ox-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.ox-list{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-direction:column;border:1px solid var(--line);border-radius:12px;overflow:hidden}
.ox-list:has(.ox-empty){border:0}
.ox-q{display:grid;grid-template-columns:26px minmax(0,1.6fr) minmax(0,1fr) auto auto;gap:6px 8px;align-items:center;padding:6px 10px;background:var(--surface);border-top:1px solid var(--line)}
.ox-q:first-child{border-top:0}
.ox-q .ox-n{font-weight:800;color:var(--muted);text-align:right;font-size:14px}
.ox-q input{font:inherit;font-size:15px;padding:6px 10px;border:1px solid var(--field-line,var(--line));border-radius:8px;background:var(--surface);color:var(--ink);min-height:38px;min-width:0;width:100%;box-sizing:border-box}
.ox-q input.ox-ex{font-size:14px;color:var(--muted)}
.ox-ab{display:flex;gap:4px}
.ox .ox-ab button{min-width:40px;min-height:36px;padding:4px 8px;font-size:16px}
.ox .ox-ab button[aria-pressed=true]{border-color:var(--accent);background:var(--accent);color:var(--on-accent)}
.ox-tools{display:flex;gap:2px}
.ox .ox-tools button{min-width:32px;min-height:32px;padding:2px 6px;font-size:14px;color:var(--muted);border-color:transparent;background:transparent}
.ox .ox-tools button:not(:disabled):hover{border-color:var(--line);background:var(--soft)}
.ox .ox-tools button[data-q-del]:not(:disabled):hover{color:#b42318}
@media (max-width:900px){.ox-q{grid-template-columns:26px minmax(0,1fr) auto}.ox-q input[data-q-text]{grid-column:2;grid-row:1}.ox-q .ox-ab{grid-column:3;grid-row:1}.ox-q input.ox-ex{grid-column:2;grid-row:2}.ox-q .ox-tools{grid-column:3;grid-row:2;justify-content:flex-end}}
.ox-empty{padding:12px 16px;border-radius:12px;background:var(--soft);font-size:15px}
.ox-now{padding:14px 20px}
.ox-head h2 .ox-help{font-weight:600;margin-left:4px}
.ox-field{display:grid;gap:6px;margin-top:16px;min-width:0;align-content:start}
.ox-field>label,.ox-label{font-weight:700;font-size:15px}
.ox-field input[type=number],.ox-field input[type=text],.ox-field textarea{font:inherit;font-size:16px;padding:9px 12px;border:1px solid var(--field-line,var(--line));background:var(--surface);color:var(--ink);min-height:44px;max-width:100%}
.ox-field input[type=number]{width:140px}
.ox-field textarea{min-height:130px;width:100%;resize:vertical;line-height:1.5;box-sizing:border-box}
.ox-help{font-size:14px;color:var(--muted);font-weight:500}
.ox-row2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:0 16px}
.ox-check{display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:15px;font-weight:600;margin-top:16px}
.ox-check input{width:20px;height:20px}
.ox details:not(.calm-fold){margin-top:16px;border-top:1px solid var(--line);padding-top:12px}
.ox details:not(.calm-fold)>summary{cursor:pointer;font-weight:700;color:var(--muted);font-size:15px}
.ox-card details.calm-fold.plain{margin-top:8px}
.ox-cmds{margin-top:18px;background:var(--soft);border-radius:14px;padding:14px 16px;font-size:15px}
.ox-cmds code{font-family:inherit;font-weight:800;background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:1px 7px;user-select:all}
.ox-cmds ul{margin:8px 0 0;padding-left:1.1em}
.ox-cmds li+li{margin-top:6px}
.ox-note{padding:12px 16px;border-radius:12px;background:var(--soft);font-size:15px;line-height:1.6}
.ox-note+.ox-note{margin-top:8px}
.ox-note.ox-warn{background:var(--surface);border:1px solid var(--accent)}
#ox-alerts:empty,#ox-live:empty{display:none}
.ox-save{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.ox .reward-picker{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.ox .reward-picker label{display:inline-flex;gap:6px;align-items:center;font-size:15px;white-space:nowrap}
.ox .reward-picker [hidden]{display:none!important}
.ox .reward-picker select,.ox .reward-picker input{font:inherit;font-size:15px;min-height:40px;padding:6px 10px;border:1px solid var(--field-line,var(--line));background:var(--surface);color:var(--ink)}
.ox .reward-picker input[type=number]{width:84px}
.ox .reward-picker .rp-text input{min-width:220px}
.ox .reward-picker .rp-note{font-size:14px;color:var(--muted)}
.ox-hist{margin:8px 0 0;padding-left:1.1em;font-size:14px;color:var(--muted)}
.ox-radios{display:grid;gap:8px}
.ox-radios label{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;font-size:15px;font-weight:600}
.ox-radios input[type=radio]{width:18px;height:18px}
.ox-radios input[type=number]{font:inherit;font-size:16px;width:84px;min-height:38px;padding:4px 8px;border:1px solid var(--field-line,var(--line));background:var(--surface);color:var(--ink)}
.ox-packs{display:flex;flex-wrap:wrap;gap:8px}
.ox-packs label{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:5px 12px;font-size:14px;font-weight:600;background:var(--surface);cursor:pointer}
.ox-packs label:has(input:checked){border-color:var(--accent);background:var(--blue-soft);color:var(--accent)}
.ox-packs input{width:16px;height:16px}
.ox-packs .n{color:var(--muted);font-weight:500}
body[data-theme=on] .ox button.primary,body[data-theme=on] .ox .ox-ab button[aria-pressed=true]{color:#211d3b}
.ox-run{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 16px;min-width:0}
.jb-run-in>.ox-run{border:0;border-radius:0;background:transparent;padding:0;min-height:0;flex:1 1 auto;flex-wrap:nowrap}
.ox-run .k{font-size:14px;color:var(--muted);font-weight:700;white-space:nowrap}
.ox-run .v{font-size:17px;font-weight:800;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ox-run .t{font-size:14px;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}
.ox-w-btns{display:flex;flex-wrap:nowrap;gap:4px;margin-left:auto;flex:none}
@media (max-width:560px){.ox-qbig{font-size:21px}.ox-card{padding:16px}.ox-q{grid-template-columns:24px minmax(0,1fr)}.ox-ab{grid-column:2}}
`;
function ensureStyle(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// 상황판·진행 중 칸 한 줄 → {k,v,t} | null (명단·정답은 넣지 않는다)
export function runningLine(active){
 if(!active)return null;
 const k=`OX 서바이벌 Q${active.round}${active.total?'/'+active.total:''}`;
 if(active.phase==='ask')return{k,v:active.survivors==null?`답 ${Number(active.answered)||0}명`:`생존 ${active.survivors}명 · 답 ${Number(active.answered)||0}명`,t:active.secondsLeft!=null?clock(active.secondsLeft)+' 남음':''};
 return{k,v:`생존 ${Number(active.survivors)||0}명`,t:active.phase==='between'&&active.nextIn!=null?`다음 문제 ${active.nextIn}초 뒤`:'다음 문제를 기다려요'};
}
// 지난 판 한 줄(화면용)
export function resultLine(last){
 if(!last)return '';
 return [last.mode==='last'?`한 명 남을 때까지 · ${last.asked}문제`:`${last.total}문제 중 ${last.asked}문제`,`참가 ${Number(last.players)||0}명`,`최종 생존 ${Number(last.survivors)||0}명`,...(last.rewarded!=null?[`보상 ${last.rewarded}명`]:[])].join(' · ');
}
// 한 번에 붙여 넣기: 한 줄에 "문제 | O | 해설(없어도 돼요)". 정답은 O·X(대소문자·전각 상관없이). 빈 줄은 건너뛰고, 모양이 틀린 줄 번호는 bad 로.
export function parseBulk(text){
 const questions=[],bad=[];
 String(text??'').split(/\r?\n/).forEach((line,i)=>{
  if(!line.trim())return;
  const parts=line.split('|').map(s=>s.replace(/\s+/g,' ').trim()),ans=String(parts[1]??'').normalize('NFKC').toUpperCase();
  if(parts.length<2||!parts[0]||(ans!=='O'&&ans!=='X')){bad.push(i+1);return;}
  questions.push({text:parts[0].slice(0,100),answer:ans,explain:(parts.slice(2).join(' | ')||'').slice(0,60)});
 });
 return{questions,bad};
}
// 문제 목록 → 붙여 넣기 글(같은 모양)
export const questionsText=list=>(Array.isArray(list)?list:[]).map(q=>[q.text,q.answer,...(q.explain?[q.explain]:[])].join(' | ')).join('\n');

// ── 상황판 칸: 한 줄 + [마감]/[다음] · [끝내기](두 번) ──
export function widgetHtml(active,escape=esc){
 const line=runningLine(active);if(!line)return '';
 const b=(act,label,title)=>`<button type="button" class="jb-mini" data-ox-w="${act}" title="${title}">${label}</button>`;
 return `<div class="ox-run"><span class="k">${escape(line.k)}</span><span class="v">${escape(line.v)}</span>${line.t?`<span class="t">${escape(line.t)}</span>`:''}<span class="ox-w-btns">${active.phase==='ask'?b('next','마감','지금 답을 마감하고 결과를 알려요'):b('next','다음','바로 다음 문제를 내요')}${b('stop','끝내기','끝내고 지금 생존자에게 보상해요(한 번 더 눌러야 끝나요)')}</span></div>`;
}
async function widgetClick(el,e){
 const b=e.target?.closest?.('[data-ox-w]');if(!b||b.disabled)return;
 const {ctx={}}=el._ox||{},api=ctx.api,toast=typeof ctx.toast==='function'?ctx.toast:()=>{};if(typeof api!=='function')return;
 if(b.dataset.oxW==='stop'&&!b.dataset.armed){b.dataset.armed='1';b.textContent='한 번 더';clearTimeout(b._t);b._t=setTimeout(()=>{delete b.dataset.armed;b.textContent='끝내기';},4000);return;}
 b.disabled=true;
 try{await api('f/ox/'+(b.dataset.oxW==='stop'?'stop':'next'),{});toast(b.dataset.oxW==='stop'?'OX 서바이벌을 끝냈어요.':'다음으로 넘겼어요.');}catch(err){toast(err.message);}
 finally{b.disabled=false;}
 ctx.refresh?.();
}
export function boardWidget(el,data,ctx={}){
 ensureStyle();const html=widgetHtml(data?.active,ctx.escape||esc);
 if(!html){el.hidden=true;if(typeof el.replaceChildren==='function')el.replaceChildren();else el.innerHTML='';el._jbHtml='';return false;}
 el.hidden=false;morph(el,html);el._ox={ctx};
 if(!el._oxBound&&typeof el.addEventListener==='function'){el._oxBound=true;el.addEventListener('click',e=>void widgetClick(el,e));}
 return true;
}
// 상황판의 바로 시작 단추: 켜 두었고, 문제가 있고, 봇이 일하고, 다른 게임이 없을 때
export function boardStarts(data,scope={}){
 if(!data||data.active||data.start?.enabled!==true||data.start.busy||!(Number(data.start.questions)>0)||scope.running!==true||scope.ready!==true)return[];
 return[{key:'ox',label:'OX 서바이벌',run:async ctx=>{await ctx.api('f/ox/start',{});return 'OX 서바이벌을 시작했어요.';}}];
}

// 켜고 끄는 단추는 누르면 바로 저장한다. 나머지 칸은 [저장]·[시작]을 눌러야 저장한다(시작은 바뀐 것을 먼저 저장).
export async function render({root,api,escape=esc,head,toast=()=>{},isCurrent=()=>true,changed,saved}){
 ensureStyle();
 let [loaded,state]=await Promise.all([api('settings'),api('f/ox/state')]);
 if(!isCurrent())return;
 let revision=loaded.revision,groupRevisions=loaded.groupRevisions,dirty=false,saving=false,stopped=false,liveKey='',alertsHtml='';
 const draft=mergeSettings(loaded.defaults?.oxSettings||{},loaded.settings?.oxSettings||{});
 if(!Array.isArray(draft.questions))draft.questions=[];
 let stored=structuredClone(draft);const edits=unsavedEdits(changed,saved);
 root.innerHTML=(head?head('OX 서바이벌'):'<h1>OX 서바이벌</h1>')+`<div class="ox">
  ${headSwitchHtml('OX 서바이벌 쓰기',false,{attrs:'data-switch="enabled"',hint:'끄면 !O · !X 를 받지 않고, 진행 중인 판도 보상 없이 마쳐요. 누르면 바로 저장돼요.'})}
  <div id="ox-alerts" aria-live="polite"></div>
  <div id="ox-live"></div>
  <section class="ox-card ox-now" aria-label="지금 하기">
   <div class="cg-line"><button type="button" class="primary ox-big" data-start>OX 서바이벌 시작</button><span class="cg-meta" data-plan></span></div>
   ${quizSetLineHtml(escape)}
  </section>
  <section class="ox-card">
   <div class="ox-head"><div><h2>내 문제 <span class="ox-help" data-qcount></span> ${tipHtml('위에서부터 차례로 내요(기본 문제와 섞으면 내 문제를 먼저 내요). 정답이 O 인지 X 인지 꼭 골라 주세요. 해설은 결과 때 한 줄로 나가요(없어도 돼요). 내 문제가 없어도 기본 문제로 할 수 있어요.','내 문제 설명')}</h2></div><button type="button" data-add>+ 문제 더하기</button></div>
   <ol class="ox-list" data-qlist></ol>
   ${foldHtml('여러 문제 한 번에 붙여 넣기',`<div class="ox-field"><label for="ox-bulk">한 줄에 문제 하나: <code>문제 | O | 해설</code></label><textarea id="ox-bulk" data-bulk placeholder="고양이는 밤에 잘 본다 | O | 눈에 빛을 모으는 막이 있어요&#10;바나나는 나무에서 자란다 | X"></textarea><span class="ox-help">해설은 없어도 돼요. 정답은 O 또는 X 로 적어요.</span></div>
    <div class="ox-actions" style="margin-top:10px"><button type="button" data-bulk-add>목록 끝에 더하기</button><button type="button" data-bulk-replace>목록을 이것으로 바꾸기</button><button type="button" data-bulk-copy>지금 목록을 여기에 꺼내기</button></div>`,{key:'ox-bulk',plain:true})}
  </section>
  ${foldHtml('⚙ 진행 방법',`
   <div class="ox-field"><span class="ox-label">낼 문제</span><div class="ox-radios" data-pool>
    <label><input type="radio" name="ox-pool" value="mix"> 내 문제 + 기본 문제 <span class="ox-help">내 문제를 먼저 내고, 그 뒤 기본 문제를 무작위로</span></label>
    <label><input type="radio" name="ox-pool" value="bank"> 기본 문제만 <span class="ox-help">고른 묶음에서 무작위로</span></label>
    <label><input type="radio" name="ox-pool" value="mine"> 내 문제만 <span class="ox-help">위 목록 차례대로</span></label>
   </div></div>
   <div class="ox-field" data-packs-wrap><span class="ox-label">기본 문제 묶음 <span class="ox-help" data-packs-count></span></span><div class="ox-packs" data-packs></div></div>
   <div class="ox-field"><span class="ox-label">끝내는 방법</span><div class="ox-radios" data-end>
    <label><input type="radio" name="ox-end" value="count"> 문제 <input type="number" min="1" max="100" step="1" data-count aria-label="낼 문제 수"> 개 내고 끝</label>
    <label><input type="radio" name="ox-end" value="last"> 한 명 남을 때까지 ${tipHtml('남은 사람이 한 문제에 모두 틀리면 그 문제는 없던 일로 해요(100문제까지).','한 명 남을 때까지 설명')}</label>
   </div></div>
   <div class="ox-row2">
    <div class="ox-field"><label for="ox-sec">한 문제 답 받는 시간 (초)</label><input id="ox-sec" type="number" min="5" max="120" step="1" data-k="answerSec"><span class="ox-help">문제가 채팅에 나간 때부터 세요(5~120초).</span></div>
    <div class="ox-field"><label for="ox-gap">결과 뒤 다음 문제까지 (초)</label><input id="ox-gap" type="number" min="3" max="60" step="1" data-k="gapSec"><span class="ox-help">자동으로 다음 문제를 낼 때만 써요.</span></div>
   </div>
   <label class="ox-check"><input type="checkbox" data-k="autoNext"> 결과가 나오면 자동으로 다음 문제를 내요 ${tipHtml('끄면 DJ 가 [다음 문제 내기]를 눌러야 다음 문제가 나가요.','자동 다음 문제 설명')}</label>
   <div class="ox-field"><span class="ox-label">보상 <span class="ox-help">끝까지 살아남은 사람 모두에게 한 번씩</span></span><div data-reward></div></div>
   <div class="ox-field"><label for="ox-cmd">진행 명령어 ${tipHtml('답은 늘 !O · !X 예요. 이 명령어로는 지금 문제를 보고, DJ·매니저는 시작·다음·종료를 해요.','진행 명령어 설명')}</label><input id="ox-cmd" type="text" maxlength="20" data-k="cmd" data-cmd></div>`,{key:'ox-settings',sub:'낼 문제 · 끝내는 방법 · 시간 · 보상'})}
  <div class="ox-save cg-savebar" data-savebar hidden><button type="button" class="primary" data-save>저장</button><span class="ox-help" data-status aria-live="polite"></span></div>
  ${foldHtml('청취자가 쓰는 명령어',`<div class="cg-cmds" data-cmds></div>`,{key:'ox-cmds',plain:true})}
 </div>`;
 wireCalm(root);headTip(root,'먼치킨 기본 문제나 넣어 둔 문제를 봇이 하나씩 내요. 청취자는 !O · !X 로 답하고, 첫 문제부터 계속 맞힌 사람만 살아남아요.');
 const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
 dockSwitch(root,$('[data-switch="enabled"]')?.closest('.jf-switch'));
 bindResume($('.ox'),{api,toast,after:()=>poll()});
 const get=path=>path.split('.').reduce((o,k)=>o?.[k],draft);
 // 저장 줄은 바꿨을 때만 보인다(화면 아래에 붙어 있다)
 const bar=$('[data-savebar]'),status=(text,busy=false)=>saveBarStatus(bar,text,{dirty,busy});
 const touch=()=>{dirty=true;edits.mark();status('저장하지 않은 변경이 있어요. 시작을 누르면 함께 저장해요.');paintCmds();paintCount();};

 // 진행 방법 칸 ↔ 설정
 for(const input of $$('[data-k]')){
  const path=input.dataset.k,value=get(path);
  if(input.type==='checkbox')input.checked=value!==false;else input.value=value??'';
  input.addEventListener(input.type==='checkbox'?'change':'input',()=>{
   if(input.type==='checkbox')setPath(draft,path,input.checked);
   else if(input.type==='number')setPath(draft,path,input.value===''?undefined:Number(input.value));
   else if('cmd' in input.dataset)setPath(draft,path,input.value.trim()||undefined);
   else setPath(draft,path,input.value.trim());
   touch();
  });
 }
 // 낼 문제 · 기본 문제 묶음 · 끝내는 방법(라디오·체크는 바로 draft 에, 저장은 [저장]·[시작])
 let PACKS=Array.isArray(state.packs)?state.packs:[];
 if(!Array.isArray(draft.packs))draft.packs=PACKS.map(p=>p.id);
 if(!['mix','bank','mine'].includes(draft.pool))draft.pool='mix';
 if(!['count','last'].includes(draft.endMode))draft.endMode='count';
 const paintPackBoxes=()=>{$('[data-packs]').innerHTML=PACKS.map(p=>`<label><input type="checkbox" value="${escape(p.id)}"${draft.packs.includes(p.id)?' checked':''}> ${escape(p.label)} <span class="n">${p.count}</span></label>`).join('');};
 paintPackBoxes();
 function paintPool(){
  for(const r of $$('[name="ox-pool"]'))r.checked=r.value===draft.pool;
  for(const r of $$('[name="ox-end"]'))r.checked=r.value===draft.endMode;
  const c=$('[data-count]');if(c&&document.activeElement!==c)c.value=draft.count??10;
  const wrap=$('[data-packs-wrap]');if(wrap)wrap.hidden=draft.pool==='mine';
  const n=PACKS.filter(p=>draft.packs.includes(p.id)).reduce((s,p)=>s+p.count,0);
  $('[data-packs-count]').textContent=`고른 묶음 ${n}문제 · 모두 ${PACKS.reduce((s,p)=>s+p.count,0)}문제`;
  paintPlan();
 }
 // [시작] 옆 한 줄: 이번 판을 어떻게 낼지(저장하지 않은 것도 시작할 때 함께 저장한다)
 function paintPlan(){
  const el=$('[data-plan]');if(!el)return;const mine=(draft.questions||[]).filter(q=>String(q.text||'').trim()).length;
  const pool=draft.pool==='bank'?'기본 문제만':draft.pool==='mine'?`내 문제 ${mine}개만`:`내 문제 ${mine}개 + 기본 문제`;
  el.textContent=`${pool} · ${draft.endMode==='last'?'한 명 남을 때까지':`${draft.count??10}문제 내고 끝`}`;
 }
 paintPool();
 wireQuizSet(root,{api,onChanged:async()=>{const next=await api('f/ox/state');if(stopped||!isCurrent())return;PACKS=Array.isArray(next.packs)?next.packs:[];paintPackBoxes();paintPool();}});
 for(const r of $$('[name="ox-pool"]'))r.addEventListener('change',()=>{draft.pool=r.value;paintPool();touch();});
 for(const r of $$('[name="ox-end"]'))r.addEventListener('change',()=>{draft.endMode=r.value;paintPool();touch();});
 $('[data-count]').addEventListener('input',e=>{const v=e.target.value;draft.count=v===''?undefined:Number(v);if(draft.endMode!=='count'){draft.endMode='count';paintPool();}touch();});
 $('[data-packs]').addEventListener('change',()=>{const on=new Set($$('[data-packs] input:checked').map(x=>x.value));draft.packs=PACKS.map(p=>p.id).filter(id=>on.has(id));paintPool();touch();});
 // 문제 목록: 줄 모양이 바뀔 때(더하기·지우기·순서·붙여 넣기)만 다시 그리고, 글을 고칠 때는 값만 바꾼다(적는 중에 칸이 사라지지 않게)
 const list=$('[data-qlist]');
 function paintCount(){const n=draft.questions.length,blank=draft.questions.filter(q=>!String(q.text||'').trim()).length;$('[data-qcount]').textContent=`${n}문제${blank?` · 빈 문제 ${blank}개는 저장할 때 빠져요`:''} · 100문제까지`;paintPlan();}
 function paintList(){
  const qs=draft.questions;
  list.innerHTML=qs.length?qs.map((q,i)=>`<li class="ox-q" data-i="${i}"><span class="ox-n">${i+1}</span><input type="text" maxlength="100" data-q-text value="${escape(q.text||'')}" placeholder="문제를 적어요" aria-label="${i+1}번 문제"><input type="text" class="ox-ex" maxlength="60" data-q-explain value="${escape(q.explain||'')}" placeholder="해설 (없어도 돼요)" aria-label="${i+1}번 해설"><div class="ox-ab" role="group" aria-label="${i+1}번 정답">${['O','X'].map(a=>`<button type="button" data-q-ans="${a}" aria-pressed="${q.answer===a}">${a}</button>`).join('')}</div><div class="ox-tools"><button type="button" data-q-up title="위로" aria-label="${i+1}번 위로"${i===0?' disabled':''}>↑</button><button type="button" data-q-down title="아래로" aria-label="${i+1}번 아래로"${i===qs.length-1?' disabled':''}>↓</button><button type="button" data-q-del title="지우기" aria-label="${i+1}번 지우기">✕</button></div></li>`).join('')
   :'<li class="ox-empty">아직 문제가 없어요. [+ 문제 더하기]를 누르거나 아래에 한 번에 붙여 넣어 주세요.</li>';
  paintCount();
 }
 paintList();
 const rowOf=e=>{const li=e.target.closest?.('.ox-q');return li?Number(li.dataset.i):-1;};
 list.addEventListener('input',e=>{const i=rowOf(e),q=draft.questions[i];if(!q)return;if('qText' in e.target.dataset)q.text=e.target.value;else if('qExplain' in e.target.dataset)q.explain=e.target.value;touch();});
 list.addEventListener('click',e=>{
  const b=e.target.closest?.('button');if(!b)return;const i=rowOf(e),qs=draft.questions;if(!qs[i])return;
  if(b.dataset.qAns){qs[i].answer=b.dataset.qAns;for(const x of b.parentElement.querySelectorAll('[data-q-ans]'))x.setAttribute('aria-pressed',String(x===b));touch();return;}
  if('qUp' in b.dataset&&i>0)[qs[i-1],qs[i]]=[qs[i],qs[i-1]];
  else if('qDown' in b.dataset&&i<qs.length-1)[qs[i+1],qs[i]]=[qs[i],qs[i+1]];
  else if('qDel' in b.dataset)qs.splice(i,1);
  else return;
  paintList();touch();
 });
 $('[data-add]').addEventListener('click',()=>{if(draft.questions.length>=100){toast('문제는 100개까지 넣을 수 있어요.');return;}draft.questions.push({text:'',answer:'O',explain:''});paintList();touch();list.querySelector('.ox-q:last-child [data-q-text]')?.focus();});
 const bulk=$('[data-bulk]');
 const takeBulk=replace=>{
  const {questions,bad}=parseBulk(bulk.value);
  if(!questions.length){toast(bad.length?`${bad.join(', ')}번째 줄을 확인해 주세요. "문제 | O | 해설" 모양이에요.`:'붙여 넣은 문제가 없어요.');return;}
  const next=replace?questions:[...draft.questions,...questions];
  if(next.length>100){toast(`문제는 100개까지예요. 지금 ${next.length}개가 돼요.`);return;}
  draft.questions=next;paintList();touch();bulk.value='';
  toast(`${questions.length}문제를 ${replace?'목록으로 바꿨어요':'더했어요'}.${bad.length?` ${bad.join(', ')}번째 줄은 모양이 틀려 뺐어요.`:''} 저장을 눌러 주세요.`);
 };
 $('[data-bulk-add]').addEventListener('click',()=>takeBulk(false));
 $('[data-bulk-replace]').addEventListener('click',()=>takeBulk(true));
 $('[data-bulk-copy]').addEventListener('click',()=>{bulk.value=questionsText(draft.questions.filter(q=>String(q.text||'').trim()));});
 // 보상 고르기(미니게임과 같은 고르기). 룰렛 목록을 아직 못 읽었으면 저장된 룰렛을 그대로 둔다.
 const picker=rewardPicker({storageKey:'jun-reward-ox',initial:get('reward')||{kind:'lotto',amount:1}});
 {const first=picker.el.querySelector('label')?.firstChild;if(first?.nodeType===3)first.textContent='';}
 $('[data-reward]').append(picker.el);
 picker.el.addEventListener('input',()=>{const sel=picker.el.querySelector('.rp-roulette select'),ok=!!sel&&[...sel.options].some(o=>'ticket' in o.dataset);setPath(draft,'reward',pickerReward(picker.value(),{want:sel?.dataset.want||'',loaded:ok}));touch();});
 function paintCmds(){
  const c=escape(get('cmd')||'!OX');
  $('[data-cmds]').innerHTML=`<ul><li><code>!O</code> · <code>!X</code> 로 답해요 (<code>!o</code> · <code>!오</code> · <code>!엑스</code> 도 돼요). 문제마다 처음 친 답만 세요.</li><li>2번 문제부터는 살아남은 사람의 답만 세요. 탈락한 사람의 답은 봇이 조용히 넘겨요.</li><li><code>${c}</code> 지금 문제를 다시 봐요</li><li>DJ·매니저: <code>${c} 시작</code> · <code>${c} 다음</code> · <code>${c} 종료</code></li></ul>`;
 }
 function paintSwitch(){for(const b of $$('[data-switch]'))paintHeadSwitch(b,stored.enabled===true);}
 paintCmds();paintSwitch();dirty=false;

 // 저장: 빈 문제는 빼고 보낸다
 async function save(){
  if(saving)return false;
  if(draft.pool!=='mine'&&!(draft.packs||[]).length){toast('기본 문제 묶음을 하나 이상 골라 주세요.');return false;}
  if(draft.endMode==='count'&&!(Number.isInteger(draft.count)&&draft.count>=1&&draft.count<=100)){toast('낼 문제 수를 1~100 으로 적어 주세요.');return false;}
  saving=true;status('저장하고 있어요.',true);
  const sent=structuredClone(draft);sent.questions=sent.questions.filter(q=>String(q.text||'').trim());
  try{
   const r=await api('settings',{revision,groupRevisions,changes:{oxSettings:sent}});revision=r.revision;groupRevisions=r.groupRevisions;stored=structuredClone(sent);
   if(sent.questions.length!==draft.questions.length){draft.questions=structuredClone(sent.questions);paintList();}
   if(JSON.stringify(draft)===JSON.stringify(sent)){dirty=false;edits.clear();status('저장했어요.');}else status('저장했어요. 그 뒤에 고친 것은 아직 저장하지 않았어요.');
   paintSwitch();try{state=await api('f/ox/state');}catch{}paintLive();return true;
  }
  catch(e){status('저장하지 못했어요.');toast(e.message);return false;}
  finally{saving=false;}
 }
 async function saveSwitch(button){
  if(saving)return;saving=true;button.disabled=true;
  const on=stored.enabled!==true,next={...structuredClone(stored),enabled:on};
  try{const r=await api('settings',{revision,groupRevisions,changes:{oxSettings:next}});revision=r.revision;groupRevisions=r.groupRevisions;stored=next;draft.enabled=on;toast(on?'OX 서바이벌을 켰어요.':'OX 서바이벌을 껐어요. 진행 중인 판은 보상 없이 마쳐요.');}
  catch(e){toast(e.message);}
  finally{saving=false;button.disabled=false;paintSwitch();}
  try{state=await api('f/ox/state');}catch{}paintLive();
 }
 $('[data-save]').addEventListener('click',()=>void save());
 for(const b of $$('[data-switch]'))b.addEventListener('click',()=>void saveSwitch(b));
 $('[data-start]').addEventListener('click',async e=>{
  const b=e.currentTarget;b.disabled=true;
  try{if(dirty&&!await save())return;state=await api('f/ox/start',{});toast('OX 서바이벌을 시작했어요.');}
  catch(err){toast(err.message);}finally{paintLive();}
 });

 async function act(route){try{state=await api('f/ox/'+route,{});}catch(e){toast(e.message);}paintLive();}
 // 진행 중 카드: 단추는 문제·단계가 바뀔 때만 다시 그리고, 글자는 2초마다 고친다
 function paintLive(){
  if(stopped||!root.isConnected)return;
  const box=$('#ox-live'),a=state.active,off=stored.enabled!==true;
  $('[data-start]').disabled=!state.running||!!a||!!state.busy||off||!!state.paying;
  const alerts=$('#ox-alerts'),html=(state.rewardErrors||[]).map(e=>`<div class="ox-note ox-warn">보상을 주지 못했어요 · <b>${escape(e.nickname)}</b>님 · ${escape(e.reward)}<br><span class="ox-help">${escape(e.error)} 직접 챙겨 주세요.</span></div>`).join('');
  if(alerts&&html!==alertsHtml){alertsHtml=html;alerts.innerHTML=html;}
  if(!a){
   liveKey='';const notes=[];
   if(off)notes.push('<div class="ox-note">OX 서바이벌이 꺼져 있어요. 오른쪽 위 "OX 서바이벌 쓰기"를 켜 주세요.</div>');
   else if(!state.running){const rest=restNote();notes.push(`<div class="ox-note jf-rest"><span>${escape(rest.text)} 봇이 켜져 있을 때 시작할 수 있어요.</span>${rest.resume?RESUME_HTML:''}</div>`);}
   else if(state.busy)notes.push(`<div class="ox-note">지금은 ${escape(state.busy.title)} 중이에요. 끝난 뒤에 시작할 수 있어요.</div>`);
   if(state.paying)notes.push('<div class="ox-note">지난 판 보상을 주고 있어요.</div>');
   if(state.last){const names=state.last.names||[];notes.push(`<div class="ox-note">지난 판 · ${escape(resultLine(state.last))}${names.length?`<div class="ox-names">${names.map(n=>`<span>${escape(n)}</span>`).join('')}</div>`:''}</div>`);}
   const hist=(state.history||[]).slice(state.last?1:0,6);
   if(hist.length)notes.push(`<div class="ox-note">이전 판<ul class="ox-hist">${hist.map(h=>`<li>${escape(new Date(h.at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))} · ${escape(resultLine({...h,names:[]}))}</li>`).join('')}</ul></div>`);
   const out=notes.join('');if(box._oxNotes!==out){box._oxNotes=out;box.innerHTML=out;}return;
  }
  box._oxNotes=null;
  const key=a.id+':'+a.phase+':'+a.round;
  if(key!==liveKey){
   liveKey=key;
   const nextLabel=a.phase==='ask'?'지금 마감':'다음 문제 내기',nextHint=a.phase==='ask'?'지금 답을 마감하고 결과를 알려요':'쉬는 시간 없이 바로 다음 문제를 내요';
   box.innerHTML=`<section class="ox-card ox-live" aria-live="polite"><div class="ox-head"><div><span class="ox-pill" data-info="pill"></span><h2 data-info="title"></h2></div><div class="ox-actions"><button type="button" class="primary" data-act="next" title="${nextHint}">${nextLabel}</button><button type="button" data-act="stop">끝내기</button></div></div>
    <div class="ox-qbig" data-info="q"></div><div class="ox-ans" data-info="ans"></div><div class="ox-meta" data-info="meta"></div><div class="ox-names" data-info="names"></div></section>`;
   box.querySelector('[data-act="next"]').addEventListener('click',()=>void act('next'));
   const stop=box.querySelector('[data-act="stop"]');
   stop.addEventListener('click',()=>{
    // 실수로 끝내지 않게 두 번 누르기
    if(!stop.dataset.armed){stop.dataset.armed='1';stop.textContent='한 번 더 누르면 끝나요';clearTimeout(stop.timer);stop.timer=setTimeout(()=>{delete stop.dataset.armed;stop.textContent='끝내기';},4000);return;}
    clearTimeout(stop.timer);void act('stop');
   });
  }
  paintInfo();
 }
 function paintInfo(){
  const box=$('#ox-live'),a=state.active;if(!a||!box)return;
  const put=(k,v)=>{const el=box.querySelector(`[data-info="${k}"]`);if(el&&el.textContent!==v)el.textContent=v;};
  const asking=a.phase==='ask',n=asking?a.round:a.showing;
  put('pill',asking?'답 받는 중':a.phase==='between'?'쉬는 중':'기다리는 중');
  put('title',`${asking?'지금':'다음'} 문제 Q${n}${a.total?'/'+a.total:''}${a.mode==='last'?' · 한 명 남을 때까지':''}`);
  put('q',a.question||'');
  put('ans',`정답 ${a.answer}${a.explain?` · ${a.explain}`:''}`);
  const meta=[asking?`남은 시간 ${clock(a.secondsLeft)}`:a.phase==='between'?`다음 문제 ${a.nextIn??0}초 뒤`:'[다음 문제 내기]를 누르면 나가요',asking?`이번 문제 답 ${a.answered}명`:'',a.survivors==null?'첫 문제에서 생존자를 정해요':`생존 ${a.survivors}명`,a.resolved?`참가 ${a.players}명`:'',`보상 ${a.reward}`].filter(Boolean).join(' · ');
  put('meta',meta);
  const names=box.querySelector('[data-info="names"]'),html=(a.names||[]).map(x=>`<span>${escape(x)}</span>`).join('');
  if(names&&names._html!==html){names._html=html;names.innerHTML=html;}
 }
 paintLive();

 const poll=async()=>{if(stopped)return;if(!isCurrent()||!root.isConnected){cleanup();return;}if(document.hidden)return;try{const next=await api('f/ox/state');if(!stopped&&isCurrent()){state=next;paintLive();}}catch{}};
 const timer=setInterval(()=>void poll(),2000);
 const onVisible=()=>{if(!document.hidden)void poll();};document.addEventListener('visibilitychange',onVisible);
 function cleanup(){if(stopped)return;stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);}
 return cleanup;
}
