// 럭키 드로우 화면(방송 관리 창 · 게임·이벤트 묶음의 탭, 2026-10-25 사용자 "지금 방에 있는 사람들 중 한 명을 뽑는 거야 …").
// 위에서부터: 진행 중 카드(방식·당첨자·남은 사람·마지막 공개, [다음 공개]·[자동 켜기/끄기]·[끝내기]) → 진행 방법(뽑는 방식·당첨 인원·탈락 방식·자동 간격·매니저 빼기·보상) → 저장.
// 진행 상태는 이 화면이 보일 때만 2초마다 다시 읽는다.
// render(ctx)는 방송 관리 페이지, boardWidget(el,data,ctx)는 방송 상황판의 "진행 중" 칸, boardStarts(data,scope)는 상황판의 바로 시작 단추.
import {rewardPicker} from './reward-picker.js';
import {morph,switchHtml as headSwitchHtml,paintSwitch as paintHeadSwitch,dockSwitch,restNote,RESUME_HTML,bindResume} from './board-kit.js';
import {mergeSettings,unsavedEdits,setPath,pickerReward,headTip,saveBarStatus} from './games-ui.js';
import {foldHtml,tipHtml,wireCalm} from './calm-ui.js';
// 2026-11-07 화면 정리: 위 = 진행 중 카드·[시작]과 이번 판 한 줄(방식·방에 있는 사람) → "⚙ 진행 방법" 접는 칸 → 명령어 접는 칸. 저장 줄은 바꿨을 때만.

const STYLE_ID='lucky-style';
const CSS=`
.lk{display:grid;gap:16px;max-width:980px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word}
.lk [hidden]{display:none!important}
.lk-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-width:0}
.lk h2{margin:0;font-size:19px;font-weight:800}
.lk .lk-sub{margin:4px 0 0;color:var(--muted);font-size:15px;line-height:1.6}
.lk-head{display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px}
.lk-head>div:first-child{flex:1;min-width:220px}
.lk button{font:inherit;font-size:15px;min-height:40px;padding:8px 16px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-weight:700;cursor:pointer}
.lk button.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff)}
.lk button.lk-big{min-height:48px;padding:10px 22px;font-size:17px}
.lk button[data-armed],.lk button[aria-pressed=true]{border-color:var(--accent);color:var(--accent);background:var(--blue-soft)}
.lk button:disabled{opacity:.55;cursor:default}
.lk-live{border:2px solid var(--accent)}
.lk-pill{display:inline-flex;align-items:center;border-radius:999px;padding:3px 11px;font-size:14px;font-weight:700;background:var(--blue-soft);color:var(--accent);margin-right:8px;vertical-align:middle}
.lk-live h2{display:inline}
.lk-shown{font-size:24px;font-weight:800;line-height:1.35;margin:12px 0 6px}
.lk-meta{display:flex;flex-wrap:wrap;gap:6px 14px;color:var(--muted);font-size:15px;margin-top:6px;font-variant-numeric:tabular-nums}
.lk-names{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;max-height:180px;overflow:auto}
.lk-names span{border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:14px;background:var(--soft)}
.lk-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.lk-field{display:grid;gap:6px;margin-top:16px;min-width:0;align-content:start}
.lk-field>label,.lk-label{font-weight:700;font-size:15px}
.lk-field input[type=number],.lk-field input[type=text]{font:inherit;font-size:16px;padding:9px 12px;border:1px solid var(--field-line,var(--line));background:var(--surface);color:var(--ink);min-height:44px;max-width:100%}
.lk-field input[type=number]{width:120px}
.lk-help{font-size:14px;color:var(--muted);font-weight:500}
.lk-radios{display:grid;gap:8px}
.lk-radios label{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;font-size:15px;font-weight:600}
.lk-radios input[type=radio]{width:18px;height:18px}
.lk-radios input[type=number]{font:inherit;font-size:16px;width:84px;min-height:38px;padding:4px 8px;border:1px solid var(--field-line,var(--line));background:var(--surface);color:var(--ink)}
.lk-check{display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:15px;font-weight:600;margin-top:16px}
.lk-check input{width:20px;height:20px}
.lk details:not(.calm-fold){margin-top:16px;border-top:1px solid var(--line);padding-top:12px}
.lk details:not(.calm-fold)>summary{cursor:pointer;font-weight:700;color:var(--muted);font-size:15px}
.lk-now{padding:14px 20px}
.lk-now .cg-meta b{font-size:15px}
.lk-row2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:0 16px}
.lk-cmds{margin-top:18px;background:var(--soft);border-radius:14px;padding:14px 16px;font-size:15px}
.lk-cmds code{font-family:inherit;font-weight:800;background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:1px 7px;user-select:all}
.lk-cmds ul{margin:8px 0 0;padding-left:1.1em}
.lk-cmds li+li{margin-top:6px}
.lk-note{padding:12px 16px;border-radius:12px;background:var(--soft);font-size:15px;line-height:1.6}
.lk-note+.lk-note{margin-top:8px}
.lk-note.lk-warn{background:var(--surface);border:1px solid var(--accent)}
#lk-alerts:empty,#lk-live:empty{display:none}
.lk-save{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.lk .reward-picker{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.lk .reward-picker label{display:inline-flex;gap:6px;align-items:center;font-size:15px;white-space:nowrap}
.lk .reward-picker [hidden]{display:none!important}
.lk .reward-picker select,.lk .reward-picker input{font:inherit;font-size:15px;min-height:40px;padding:6px 10px;border:1px solid var(--field-line,var(--line));background:var(--surface);color:var(--ink)}
.lk .reward-picker input[type=number]{width:84px}
.lk .reward-picker .rp-text input{min-width:220px}
.lk .reward-picker .rp-note{font-size:14px;color:var(--muted)}
.lk-hist{margin:8px 0 0;padding-left:1.1em;font-size:14px;color:var(--muted)}
body[data-theme=on] .lk button.primary{color:#211d3b}
.lk-run{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 16px;min-width:0}
.jb-run-in>.lk-run{border:0;border-radius:0;background:transparent;padding:0;min-height:0;flex:1 1 auto;flex-wrap:nowrap}
.lk-run .k{font-size:14px;color:var(--muted);font-weight:700;white-space:nowrap}
.lk-run .v{font-size:17px;font-weight:800;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lk-run .t{font-size:14px;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}
.lk-w-btns{display:flex;flex-wrap:nowrap;gap:4px;margin-left:auto;flex:none}
@media (max-width:560px){.lk-shown{font-size:20px}.lk-card{padding:16px}}
`;
function ensureStyle(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>Number(v||0).toLocaleString('ko-KR');

// 방식 한 줄(화면·상황판)
export function modeLabel(a){
 if(!a)return '';
 if(a.mode==='last')return a.dropMode==='one'?'마지막 생존 · 한 명씩':'마지막 생존';
 return a.target?`먼저 뽑힌 ${n(a.target)}명`:'먼저 나온 순서대로';
}
// 상황판·진행 중 칸 한 줄 → {k,v,t} | null
export function runningLine(active){
 if(!active)return null;
 const k=`럭키 드로우 · ${modeLabel(active)}`;
 const winners=Array.isArray(active.winners)?active.winners.length:Number(active.winners)||0;
 const v=active.mode==='last'?`남은 ${n(active.remain)}명`:`당첨 ${n(winners)}${active.target?'/'+n(active.target):''}명`+(active.last?` · ${active.last}`:'');
 const t=active.auto?(active.nextIn!=null?`자동 · ${active.nextIn}초 뒤`:'자동'):'다음 공개를 기다려요';
 return{k,v,t};
}
// 지난 판 한 줄
export function resultLine(last){
 if(!last)return '';
 const w=Array.isArray(last.winners)?last.winners.length:Number(last.winners)||0;
 return [last.mode==='last'?'마지막 생존':last.target?`먼저 뽑힌 ${n(last.target)}명`:'먼저 나온 순서대로',`방 ${n(last.pool)}명`,`당첨 ${n(w)}명`,...(last.rewarded!=null?[`보상 ${n(last.rewarded)}명`]:[])].join(' · ');
}

// ── 상황판 칸: 한 줄 + [다음] · [자동] · [끝내기](두 번) ──
export function widgetHtml(active,escape=esc){
 const line=runningLine(active);if(!line)return '';
 const b=(act,label,title,extra='')=>`<button type="button" class="jb-mini" data-lk-w="${act}" title="${title}"${extra}>${label}</button>`;
 return `<div class="lk-run"><span class="k">${escape(line.k)}</span><span class="v">${escape(line.v)}</span><span class="t">${escape(line.t)}</span><span class="lk-w-btns">${b('next','다음','다음 결과를 하나 공개해요')}${b('auto',active.auto?'자동 끄기':'자동','몇 초마다 계속 공개해요',` aria-pressed="${active.auto?'true':'false'}"`)}${b('stop','끝내기','끝내고 지금까지 당첨자에게 보상해요(한 번 더 눌러야 끝나요)')}</span></div>`;
}
async function widgetClick(el,e){
 const btn=e.target?.closest?.('[data-lk-w]');if(!btn||btn.disabled)return;
 const {ctx={}}=el._lk||{},api=ctx.api,toast=typeof ctx.toast==='function'?ctx.toast:()=>{};if(typeof api!=='function')return;
 const act=btn.dataset.lkW;
 if(act==='stop'&&!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='한 번 더';clearTimeout(btn._t);btn._t=setTimeout(()=>{delete btn.dataset.armed;btn.textContent='끝내기';},4000);return;}
 btn.disabled=true;
 try{
  if(act==='auto'){const on=btn.getAttribute('aria-pressed')!=='true';await api('f/lucky/auto',{on});toast(on?'자동 공개를 켰어요.':'자동 공개를 껐어요.');}
  else{await api('f/lucky/'+act,{});toast(act==='stop'?'럭키 드로우를 끝냈어요.':'다음 결과를 공개했어요.');}
 }catch(err){toast(err.message);}
 finally{btn.disabled=false;}
 ctx.refresh?.();
}
export function boardWidget(el,data,ctx={}){
 ensureStyle();const html=widgetHtml(data?.active,ctx.escape||esc);
 if(!html){el.hidden=true;if(typeof el.replaceChildren==='function')el.replaceChildren();else el.innerHTML='';el._jbHtml='';return false;}
 el.hidden=false;morph(el,html);el._lk={ctx};
 if(!el._lkBound&&typeof el.addEventListener==='function'){el._lkBound=true;el.addEventListener('click',e=>void widgetClick(el,e));}
 return true;
}
// 상황판의 바로 시작 단추: 켜 두었고, 봇이 일하고, 다른 게임이 없을 때(저장한 방식으로)
export function boardStarts(data,scope={}){
 if(!data||data.active||data.start?.enabled!==true||data.start.busy||scope.running!==true||scope.ready!==true)return[];
 return[{key:'lucky',label:'럭키 드로우',run:async ctx=>{await ctx.api('f/lucky/start',{});return '럭키 드로우를 시작했어요.';}}];
}

export async function render({root,api,escape=esc,head,toast=()=>{},isCurrent=()=>true,changed,saved}){
 ensureStyle();
 let [loaded,state]=await Promise.all([api('settings'),api('f/lucky/state')]);
 if(!isCurrent())return;
 let revision=loaded.revision,groupRevisions=loaded.groupRevisions,dirty=false,saving=false,stopped=false,liveKey='',alertsHtml='';
 const draft=mergeSettings(loaded.defaults?.luckySettings||{},loaded.settings?.luckySettings||{});
 let stored=structuredClone(draft);const edits=unsavedEdits(changed,saved);
 root.innerHTML=(head?head('럭키 드로우'):'<h1>럭키 드로우</h1>')+`<div class="lk">
  ${headSwitchHtml('럭키 드로우 쓰기',false,{attrs:'data-switch="enabled"',hint:'끄면 명령어를 받지 않고, 진행 중인 판도 보상 없이 마쳐요. 누르면 바로 저장돼요.'})}
  <div id="lk-alerts" aria-live="polite"></div>
  <div id="lk-live"></div>
  <section class="lk-card lk-now" aria-label="지금 하기">
   <div class="cg-line"><button type="button" class="primary lk-big" data-start>럭키 드로우 시작</button><span class="cg-meta"><b data-plan></b><br><span data-room></span></span></div>
  </section>
  ${foldHtml('⚙ 진행 방법',`
   <div class="lk-field"><span class="lk-label">뽑는 방식</span><div class="lk-radios" data-mode>
    <label><input type="radio" name="lk-mode" value="first"> 먼저 나온 순서대로 당첨 <span class="lk-help">공개할 때마다 한 명씩 당첨</span></label>
    <label><input type="radio" name="lk-mode" value="last"> 마지막까지 남은 사람이 당첨 <span class="lk-help">공개할 때마다 탈락, 한 명 남으면 당첨</span></label>
   </div></div>
   <div class="lk-field" data-first-wrap><span class="lk-label">당첨 인원</span><div class="lk-radios">
    <label><input type="radio" name="lk-win" value="count"> 먼저 뽑힌 <input type="number" min="1" max="50" step="1" data-winners aria-label="당첨 인원"> 명이 당첨 <span class="lk-help">다 뽑으면 저절로 끝나요</span></label>
    <label><input type="radio" name="lk-win" value="open"> 정하지 않음 <span class="lk-help">DJ 가 끝낼 때까지 계속 뽑아요</span></label>
   </div></div>
   <div class="lk-field" data-last-wrap><span class="lk-label">탈락 방식</span><div class="lk-radios">
    <label><input type="radio" name="lk-drop" value="batch"> 많을 땐 여러 명씩 ${tipHtml('한 번에 10명까지, 마지막 5명부터는 한 명씩 — 채팅이 덜 올라가요.','여러 명씩 설명')}</label>
    <label><input type="radio" name="lk-drop" value="one"> 늘 한 명씩 ${tipHtml('사람이 많으면 오래 걸리고 채팅이 많이 올라가요.','한 명씩 설명')}</label>
   </div></div>
   <div class="lk-row2">
    <div class="lk-field"><label for="lk-auto">자동 공개 간격 (초)</label><input id="lk-auto" type="number" min="3" max="30" step="1" data-k="autoSec"><span class="lk-help">자동으로 공개할 때 이 간격마다(3~30초).</span></div>
   </div>
   <label class="lk-check"><input type="checkbox" data-k="excludeManagers"> 매니저는 빼고 뽑아요</label>
   <div class="lk-field"><span class="lk-label">보상 <span class="lk-help">당첨된 사람에게 한 번씩 · 선물을 직접 적을 수도 있어요</span></span><div data-reward></div></div>
   <div class="lk-field"><span class="lk-label">명령어 이름 ${tipHtml('다음·자동·멈춤 명령어는 럭키 드로우가 진행 중일 때만 DJ·매니저 것을 받아요.','명령어 이름 설명')}</span>
    <div class="lk-row2">
     <div class="lk-field"><label for="lk-cmd">시작·상황</label><input id="lk-cmd" type="text" maxlength="20" data-k="cmd" data-cmd></div>
     <div class="lk-field"><label for="lk-next">다음 결과</label><input id="lk-next" type="text" maxlength="20" data-k="nextCmd" data-cmd></div>
     <div class="lk-field"><label for="lk-autocmd">자동 공개</label><input id="lk-autocmd" type="text" maxlength="20" data-k="autoCmd" data-cmd></div>
     <div class="lk-field"><label for="lk-stop">자동 멈춤</label><input id="lk-stop" type="text" maxlength="20" data-k="stopCmd" data-cmd></div>
    </div></div>`,{key:'lucky-settings',sub:'뽑는 방식 · 인원 · 보상 · 명령어'})}
  <div class="lk-save cg-savebar" data-savebar hidden><button type="button" class="primary" data-save>저장</button><span class="lk-help" data-status aria-live="polite"></span></div>
  ${foldHtml('채팅 명령어',`<div class="cg-cmds" data-cmds></div>`,{key:'lucky-cmds',plain:true})}
 </div>`;
 wireCalm(root);headTip(root,'지금 방에 있는 청취자 가운데 뽑아요. 먼저 나온 사람이 당첨이거나, 마지막까지 남은 사람이 당첨이에요. DJ 가 하나씩 공개하거나 자동으로 계속 공개해요.');
 const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
 dockSwitch(root,$('[data-switch="enabled"]')?.closest('.jf-switch'));
 bindResume($('.lk'),{api,toast,after:()=>poll()});
 const get=path=>path.split('.').reduce((o,k)=>o?.[k],draft);
 // 저장 줄은 바꿨을 때만 보인다(화면 아래에 붙어 있다)
 const bar=$('[data-savebar]'),status=(text,busy=false)=>saveBarStatus(bar,text,{dirty,busy});
 const touch=()=>{dirty=true;edits.mark();status('저장하지 않은 변경이 있어요. 시작을 누르면 함께 저장해요.');paintCmds();};

 for(const input of $$('[data-k]')){
  const path=input.dataset.k,value=get(path);
  if(input.type==='checkbox')input.checked=value===true;else input.value=value??'';
  input.addEventListener(input.type==='checkbox'?'change':'input',()=>{
   if(input.type==='checkbox')setPath(draft,path,input.checked);
   else if(input.type==='number')setPath(draft,path,input.value===''?undefined:Number(input.value));
   else if('cmd' in input.dataset)setPath(draft,path,input.value.trim()||undefined);
   else setPath(draft,path,input.value.trim());
   touch();
  });
 }
 if(!['first','last'].includes(draft.mode))draft.mode='first';
 if(!['count','open'].includes(draft.winMode))draft.winMode='count';
 if(!['batch','one'].includes(draft.dropMode))draft.dropMode='batch';
 function paintMode(){
  for(const r of $$('[name="lk-mode"]'))r.checked=r.value===draft.mode;
  for(const r of $$('[name="lk-win"]'))r.checked=r.value===draft.winMode;
  for(const r of $$('[name="lk-drop"]'))r.checked=r.value===draft.dropMode;
  const w=$('[data-winners]');if(w&&document.activeElement!==w)w.value=draft.winners??1;
  $('[data-first-wrap]').hidden=draft.mode!=='first';$('[data-last-wrap]').hidden=draft.mode!=='last';
  // [시작] 옆 한 줄: 이번 판을 어떻게 뽑을지
  const plan=$('[data-plan]');if(plan)plan.textContent=modeLabel({mode:draft.mode,dropMode:draft.dropMode,target:draft.mode==='first'&&draft.winMode==='count'?draft.winners:0});
 }
 paintMode();
 for(const r of $$('[name="lk-mode"]'))r.addEventListener('change',()=>{draft.mode=r.value;paintMode();touch();});
 for(const r of $$('[name="lk-win"]'))r.addEventListener('change',()=>{draft.winMode=r.value;paintMode();touch();});
 for(const r of $$('[name="lk-drop"]'))r.addEventListener('change',()=>{draft.dropMode=r.value;paintMode();touch();});
 $('[data-winners]').addEventListener('input',e=>{const v=e.target.value;draft.winners=v===''?undefined:Number(v);if(draft.winMode!=='count'){draft.winMode='count';paintMode();}touch();});
 // 보상(미니게임과 같은 고르기 + 직접 적는 선물)
 const picker=rewardPicker({storageKey:'jun-reward-lucky',initial:get('reward')||{kind:'none'},customLabel:'선물 직접 적기 (DJ가 전달)'});
 {const first=picker.el.querySelector('label')?.firstChild;if(first?.nodeType===3)first.textContent='';}
 $('[data-reward]').append(picker.el);
 picker.el.addEventListener('input',()=>{const sel=picker.el.querySelector('.rp-roulette select'),ok=!!sel&&[...sel.options].some(o=>'ticket' in o.dataset);setPath(draft,'reward',pickerReward(picker.value(),{want:sel?.dataset.want||'',loaded:ok}));touch();});
 function paintCmds(){
  const c=escape(get('cmd')||'!럭키드로우'),nx=escape(get('nextCmd')||'!다음'),au=escape(get('autoCmd')||'!자동'),st=escape(get('stopCmd')||'!멈춤');
  $('[data-cmds]').innerHTML=`<ul><li>DJ·매니저: <code>${c}</code> 저장한 방식으로 시작 · <code>${c} 3명</code> 먼저 뽑힌 3명 · <code>${c} 끝까지</code> · <code>${c} 마지막</code> · <code>${c} 마지막 한명씩</code></li><li>진행 중: <code>${nx}</code> 하나 공개 · <code>${au}</code> 계속 공개(<code>${au} 3</code> 이면 3초마다) · <code>${st}</code> 자동 멈춤 · <code>${c} 끝</code> 그만두기</li><li>청취자: <code>${c}</code> 지금 상황 보기</li></ul>`;
 }
 function paintRoom(){const el=$('[data-room]');if(el)el.textContent=state.running?`지금 방에 뽑을 수 있는 청취자 ${n(state.room)}명${draft.excludeManagers?' (매니저 빼고)':''} · DJ·봇 계정은 늘 빠져요`:'봇이 방송에서 일할 때 방에 있는 사람을 셀 수 있어요.';}
 function paintSwitch(){for(const b of $$('[data-switch]'))paintHeadSwitch(b,stored.enabled===true);}
 paintCmds();paintSwitch();paintRoom();dirty=false;

 async function save(){
  if(saving)return false;
  if(draft.mode==='first'&&draft.winMode==='count'&&!(Number.isInteger(draft.winners)&&draft.winners>=1&&draft.winners<=50)){toast('당첨 인원을 1~50 으로 적어 주세요.');return false;}
  if(!(Number.isInteger(draft.autoSec)&&draft.autoSec>=3&&draft.autoSec<=30)){toast('자동 공개 간격을 3~30초로 적어 주세요.');return false;}
  saving=true;status('저장하고 있어요.',true);
  const sent=structuredClone(draft);
  try{
   const r=await api('settings',{revision,groupRevisions,changes:{luckySettings:sent}});revision=r.revision;groupRevisions=r.groupRevisions;stored=structuredClone(sent);
   if(JSON.stringify(draft)===JSON.stringify(sent)){dirty=false;edits.clear();status('저장했어요.');}else status('저장했어요. 그 뒤에 고친 것은 아직 저장하지 않았어요.');
   paintSwitch();try{state=await api('f/lucky/state');}catch{}paintLive();return true;
  }
  catch(e){status('저장하지 못했어요.');toast(e.message);return false;}
  finally{saving=false;}
 }
 async function saveSwitch(button){
  if(saving)return;saving=true;button.disabled=true;
  const on=stored.enabled!==true,next={...structuredClone(stored),enabled:on};
  try{const r=await api('settings',{revision,groupRevisions,changes:{luckySettings:next}});revision=r.revision;groupRevisions=r.groupRevisions;stored=next;draft.enabled=on;toast(on?'럭키 드로우를 켰어요.':'럭키 드로우를 껐어요. 진행 중인 판은 보상 없이 마쳐요.');}
  catch(e){toast(e.message);}
  finally{saving=false;button.disabled=false;paintSwitch();}
  try{state=await api('f/lucky/state');}catch{}paintLive();
 }
 $('[data-save]').addEventListener('click',()=>void save());
 for(const b of $$('[data-switch]'))b.addEventListener('click',()=>void saveSwitch(b));
 $('[data-start]').addEventListener('click',async e=>{
  const b=e.currentTarget;b.disabled=true;
  try{if(dirty&&!await save())return;state=await api('f/lucky/start',{});toast('럭키 드로우를 시작했어요.');}
  catch(err){toast(err.message);}finally{paintLive();}
 });

 async function act(route,body={}){try{state=await api('f/lucky/'+route,body);}catch(e){toast(e.message);}paintLive();}
 function paintLive(){
  if(stopped||!root.isConnected)return;
  paintRoom();
  const box=$('#lk-live'),a=state.active,off=stored.enabled!==true;
  $('[data-start]').disabled=!state.running||!!a||!!state.busy||off||!!state.paying;
  const alerts=$('#lk-alerts'),html=(state.rewardErrors||[]).map(e=>`<div class="lk-note lk-warn">보상을 주지 못했어요 · <b>${escape(e.nickname)}</b>님 · ${escape(e.reward)}<br><span class="lk-help">${escape(e.error)} 직접 챙겨 주세요.</span></div>`).join('');
  if(alerts&&html!==alertsHtml){alertsHtml=html;alerts.innerHTML=html;}
  if(!a){
   liveKey='';const notes=[];
   if(off)notes.push('<div class="lk-note">럭키 드로우가 꺼져 있어요. 오른쪽 위 "럭키 드로우 쓰기"를 켜 주세요.</div>');
   else if(!state.running){const rest=restNote();notes.push(`<div class="lk-note jf-rest"><span>${escape(rest.text)} 봇이 켜져 있을 때 시작할 수 있어요.</span>${rest.resume?RESUME_HTML:''}</div>`);}
   else if(state.busy)notes.push(`<div class="lk-note">지금은 ${escape(state.busy.title)} 중이에요. 끝난 뒤에 시작할 수 있어요.</div>`);
   if(state.paying)notes.push('<div class="lk-note">지난 판 보상을 주고 있어요.</div>');
   if(state.last){const names=state.last.winners||[];notes.push(`<div class="lk-note">지난 판 · ${escape(resultLine(state.last))}${names.length?`<div class="lk-names">${names.map(x=>`<span>🍀 ${escape(x)}</span>`).join('')}</div>`:''}</div>`);}
   const hist=(state.history||[]).slice(state.last?1:0,6);
   if(hist.length)notes.push(`<div class="lk-note">이전 판<ul class="lk-hist">${hist.map(h=>`<li>${escape(new Date(h.at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))} · ${escape(resultLine(h))}</li>`).join('')}</ul></div>`);
   const out=notes.join('');if(box._lkNotes!==out){box._lkNotes=out;box.innerHTML=out;}return;
  }
  box._lkNotes=null;
  if(a.id!==liveKey){
   liveKey=a.id;
   box.innerHTML=`<section class="lk-card lk-live" aria-live="polite"><div class="lk-head"><div><span class="lk-pill" data-info="pill"></span><h2 data-info="title"></h2></div><div class="lk-actions"><button type="button" class="primary" data-act="next">다음 공개</button><button type="button" data-act="auto" aria-pressed="false">자동 공개</button><button type="button" data-act="stop">끝내기</button></div></div>
    <div class="lk-shown" data-info="shown"></div><div class="lk-meta" data-info="meta"></div><div class="lk-names" data-info="names"></div></section>`;
   box.querySelector('[data-act="next"]').addEventListener('click',()=>void act('next'));
   box.querySelector('[data-act="auto"]').addEventListener('click',e=>void act('auto',{on:e.currentTarget.getAttribute('aria-pressed')!=='true'}));
   const stop=box.querySelector('[data-act="stop"]');
   stop.addEventListener('click',()=>{
    if(!stop.dataset.armed){stop.dataset.armed='1';stop.textContent='한 번 더 누르면 끝나요';clearTimeout(stop.timer);stop.timer=setTimeout(()=>{delete stop.dataset.armed;stop.textContent='끝내기';},4000);return;}
    clearTimeout(stop.timer);void act('stop');
   });
  }
  paintInfo();
 }
 function paintInfo(){
  const box=$('#lk-live'),a=state.active;if(!a||!box)return;
  const put=(k,v)=>{const el=box.querySelector(`[data-info="${k}"]`);if(el&&el.textContent!==v)el.textContent=v;};
  put('pill',a.auto?'자동 공개 중':'하나씩 공개');
  put('title',`럭키 드로우 · ${modeLabel(a)}`);
  const shown=a.lastShown;
  put('shown',!shown?'[다음 공개]를 누르면 첫 결과가 나가요':shown.kind==='win'?`🎉 ${shown.names.join(', ')}님 당첨`:`💨 탈락 ${shown.names.join(', ')}`);
  put('meta',[a.mode==='last'?`남은 사람 ${n(a.remain)}명`:`당첨 ${n(a.winners.length)}${a.target?'/'+n(a.target):''}명 · 남은 사람 ${n(a.remain)}명`,`방 ${n(a.pool)}명에서`,a.gone?`나간 사람 ${n(a.gone)}명 건너뜀`:'',a.auto?`${a.autoSec}초마다${a.nextIn!=null?` · ${a.nextIn}초 뒤`:''}`:'',a.retrying?'안내가 밀려 곧 다시 보내요':'',`보상 ${a.reward}`].filter(Boolean).join(' · '));
  const auto=box.querySelector('[data-act="auto"]');if(auto){auto.setAttribute('aria-pressed',String(a.auto===true));auto.textContent=a.auto?'자동 끄기':'자동 공개';}
  const names=box.querySelector('[data-info="names"]'),html=(a.winners||[]).map(x=>`<span>🍀 ${escape(x)}</span>`).join('');
  if(names&&names._html!==html){names._html=html;names.innerHTML=html;}
 }
 paintLive();

 const poll=async()=>{if(stopped)return;if(!isCurrent()||!root.isConnected){cleanup();return;}if(document.hidden)return;try{const next=await api('f/lucky/state');if(!stopped&&isCurrent()){state=next;paintLive();}}catch{}};
 const timer=setInterval(()=>void poll(),2000);
 const onVisible=()=>{if(!document.hidden)void poll();};document.addEventListener('visibilitychange',onVisible);
 function cleanup(){if(stopped)return;stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);}
 return cleanup;
}
