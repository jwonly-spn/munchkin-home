// 미니게임 화면(방송 관리 창): 초성퀴즈 · 업다운 · 가위바위보.
// 방송하면서 한눈에 보도록: 진행 중인 게임은 맨 위 큰 카드, 게임마다 큰 "시작" 단추와 꼭 필요한 칸만 두고 나머지는 "더 자세히"에 둔다.
// 게임 상태는 이 화면이 보일 때만 2초마다 다시 읽는다. 정답·숫자는 "정답 보기"를 눌러야 보인다.
// render(ctx)는 방송 관리 페이지, boardWidget(el,data,ctx)는 방송 상황판의 "진행 중" 칸([정답][힌트][넘기기][끝내기]),
// boardStarts(data,scope)는 상황판의 바로 시작 단추(초성퀴즈·업다운). ctx = {root,api,escape,num,head,toast,isCurrent,navigate,openListenerCard}
// 켜기·끄기는 화면 머리줄의 스위치 하나("미니게임 쓰기"). 가위바위보는 그 칸 안의 스위치.
// 2026-11-07 화면 정리(사용자 "UI가 너무 지저분해"): 위 = 진행 중 카드·[시작]·자동 미니게임·가위바위보 한 줄씩, 게임마다 설정은 "⚙ 게임 설정" 접는 칸(작은 탭), 명령어는 맨 아래 접는 칸.
import {confirmGameStart} from './game-start.js';
import {rewardPicker} from './reward-picker.js';
import {morph,switchHtml as headSwitchHtml,paintSwitch as paintHeadSwitch,dockSwitch,restNote,RESUME_HTML,bindResume} from './board-kit.js';
import {foldHtml,tipHtml,wireCalm} from './calm-ui.js';
import {later,UNDO_TEXT} from './undo-band.js';

const STYLE_ID='gm-style';
const CSS=`
.gm{display:grid;gap:16px;max-width:980px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word;}
.gm-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-width:0}
.gm h2{margin:0;font-size:19px;font-weight:800}
.gm .gm-sub{margin:4px 0 0;color:var(--muted);font-size:15px;line-height:1.6}
.gm-head{display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px}
.gm-head>div:first-child{flex:1;min-width:220px}
.gm button{font:inherit;font-size:15px;min-height:var(--control-h,40px);padding:8px 16px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-weight:700;cursor:pointer}
.gm button.primary{background:var(--accent-fill,var(--accent));border-color:var(--accent-fill,var(--accent));color:var(--on-accent-fill,var(--on-accent,#fff))}
.gm button.gm-big{min-height:48px;padding:10px 22px;font-size:17px}
.gm button[data-armed]{border-color:var(--accent);color:var(--accent);background:var(--blue-soft)}
.gm-live{border:2px solid var(--accent)}
.gm-live h2{display:inline}
.gm-q{font-size:52px;font-weight:800;letter-spacing:.04em;line-height:1.15;margin:12px 0 6px;overflow-wrap:break-word;word-break:keep-all;font-variant-numeric:tabular-nums}
.gm-meta{display:flex;flex-wrap:wrap;gap:6px 14px;color:var(--muted);font-size:15px;margin-top:4px}
.gm-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.gm-live .gm-actions.bottom{margin-top:14px}
.gm-answer{font-size:17px;font-weight:800}
.gm-pill{display:inline-flex;align-items:center;border-radius:999px;padding:3px 11px;font-size:14px;font-weight:700;background:var(--blue-soft);color:var(--accent);margin-right:8px;vertical-align:middle}
.gm-tabs{display:flex;flex-wrap:wrap;gap:4px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:4px;width:max-content;max-width:100%}
.gm .gm-tabs button{border:0;background:transparent;color:var(--muted)}
.gm .gm-tabs button[aria-selected=true]{background:var(--accent-fill,var(--accent));color:var(--on-accent-fill,var(--on-accent))}
.gm-field{display:grid;gap:6px;margin-top:16px;min-width:0;align-content:start}
.gm-field>label,.gm-label{font-weight:700;font-size:15px}
.gm-field input[type=number],.gm-field input[type=text],.gm-field select,.gm-field textarea{font:inherit;font-size:16px;padding:9px 12px;border:1px solid var(--field-line,var(--line));background:var(--surface);color:var(--ink);min-height:44px;max-width:100%}
.gm-field input[type=number]{width:140px}
.gm-field textarea{min-height:130px;width:100%;resize:vertical;line-height:1.5}
.gm-help{font-size:14px;color:var(--muted);font-weight:500}
.gm-row2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:0 16px}
.gm-choices{display:flex;flex-wrap:wrap;gap:8px}
.gm .gm-choices button[aria-pressed=true]{border-color:var(--accent);background:var(--blue-soft);color:var(--accent)}
.gm-check{display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:15px;font-weight:600;margin-top:14px}
.gm-check input{width:20px;height:20px}
.gm details:not(.calm-fold){margin-top:18px;border-top:1px solid var(--line);padding-top:12px}
.gm details:not(.calm-fold)>summary{cursor:pointer;font-weight:700;color:var(--muted);font-size:15px}
.gm-cmds+.gm-cmds{margin-top:4px}
.gm-save{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.gm-now{padding:14px 20px}
.gm-starts{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px}
.gm .gm-starts button[data-start]{border-color:var(--accent);color:var(--accent);background:var(--blue-soft)}
.gm .gm-starts button[data-start]:disabled{border-color:var(--line);color:var(--muted);background:var(--soft);opacity:.7;cursor:default}
.gm-pane .calm-note{margin:0 0 4px}
.gm-pane .gm-field{margin-top:12px}
.gm-pane .gm-field textarea{min-height:96px}
.gm-note{padding:12px 16px;border-radius:12px;background:var(--soft);font-size:15px;line-height:1.6}
.gm-note+.gm-note{margin-top:8px}
.gm-note.gm-warn{background:var(--surface);border:1px solid var(--accent)}
#gm-alerts:empty,#gm-live:empty{display:none}
.gm-stats{margin:0;font-size:14px;color:var(--muted)}
.gm-stats b{color:var(--ink)}
.gm .reward-picker{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.gm .reward-picker label{display:inline-flex;gap:6px;align-items:center;font-size:15px;white-space:nowrap}
.gm .reward-picker [hidden]{display:none!important}
.gm .reward-picker select,.gm .reward-picker input{font:inherit;font-size:15px;min-height:40px;padding:6px 10px;border:1px solid var(--field-line,var(--line));background:var(--surface);color:var(--ink)}
.gm .reward-picker input[type=number]{width:84px}
.gm .reward-picker .rp-text input{min-width:220px}
.gm .reward-picker .rp-note{font-size:14px;color:var(--muted)}
body[data-theme=on] .gm button.primary,body[data-theme=on] .gm .gm-tabs button[aria-selected=true]{color:#211d3b}
.gm-run{word-break:keep-all;overflow-wrap:break-word;display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 16px;min-width:0;cursor:pointer}
.jb-run-in>.gm-run{border:0;border-radius:0;background:transparent;padding:0;min-height:0;flex:1 1 auto;flex-wrap:nowrap;cursor:default}
.gm-run .k{font-size:14px;color:var(--muted);font-weight:700;white-space:nowrap}
.gm-run .v{font-size:17px;font-weight:800;min-width:0;overflow-wrap:break-word;word-break:keep-all;color:var(--ink)}
.jb-run-in .gm-run .v{flex:0 1 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gm-run .t{font-size:14px;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}
.gm-w-btns{display:flex;flex-wrap:nowrap;gap:4px;margin-left:auto;flex:none}
.gm-note.jf-rest{display:flex}
.gm-auto-now{font-size:14px;font-weight:700;color:var(--accent)}
.gm-auto-now:empty{display:none}
.gm-pane[data-panel="auto"] .gm-field input[type=number]{width:120px}
@media (prefers-reduced-motion:no-preference){.gm-live{animation:gm-in .3s ease-out}}
@keyframes gm-in{from{opacity:0;transform:translateY(-4px)}}
@media (max-width:560px){.gm-q{font-size:40px}.gm-card{padding:16px}}
`;
function ensureStyle(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const clock=s=>s==null?'':`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const plainObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
// 기본값 + 저장값(묶음은 칸마다). 서버의 mergeDefaults 와 같다.
export function mergeSettings(base,saved){
 if(!plainObj(base)||!plainObj(saved))return structuredClone(saved===undefined?base:saved);
 const out=structuredClone(base);
 for(const [k,v]of Object.entries(saved)){if(['__proto__','prototype','constructor'].includes(k))continue;out[k]=plainObj(out[k])&&plainObj(v)?mergeSettings(out[k],v):structuredClone(v);}
 return out;
}
const GAME_TABS=[['chosung','초성퀴즈'],['updown','업다운'],['rps','가위바위보']];
// [초성퀴즈 시작]·[업다운 시작] 옆 한 줄: 왜 회색인지(방송 전·다른 게임 중) · 누를 수 있으면 원래 안내
export const START_WHY=Object.freeze({offAir:'방송 중에만 시작해요. 봇이 방송에 들어가면 눌러져요.',busy:'지금 다른 게임이 끝나면 시작할 수 있어요.',ready:'한 번 더 누르면 "게임 설정"에 저장한 문제 수·보상으로 시작해요.'});
// 방송 상황판 "진행 중" 줄 문구(정답·숫자는 넣지 않는다). → {k,v,t} | null
export function runningLine(active){
 if(!active)return null;
 if(active.kind==='chosung')return{k:`초성퀴즈 ${active.round}/${active.rounds}`,v:active.phase==='ask'?(active.hint||active.question):'다음 문제 준비 중',t:active.secondsLeft!=null?clock(active.secondsLeft)+' 남음':''};
 if(active.kind==='updown'){const k=active.rounds>1?`업다운 ${active.round}/${active.rounds}판`:'업다운';if(active.phase==='between')return{k,v:'다음 판 준비 중',t:''};return{k,v:active.lo===active.hi?`${active.lo}만 남음`:`${active.lo} ~ ${active.hi}`,t:`추측 ${active.tries}번${active.secondsLeft!=null?' · '+clock(active.secondsLeft)+' 남음':''}`};}
 return null;
}
// 지난 게임 한 줄(화면용)
export function lastLine(last){
 if(!last)return '';
 const names=(last.winners||[]).map(w=>w.nickname);
 if(last.kind==='updown')return names.length?`${names[0]}님이 맞혔어요 (숫자 ${last.answer})`:`아무도 못 맞혔어요 (숫자 ${last.answer})`;
 return names.length?'맞힌 사람: '+last.winners.map(w=>`${w.nickname} ${w.count}문제`).join(' · '):'맞힌 사람이 없었어요';
}
// 맨 위 알림(HTML 조각): 단축 명령어와 이름이 겹침, 주지 못한 보상. 닉네임·까닭은 escape 한다.
export function alertNotes(state,escape=esc){
 const out=[],names=(state?.shadowed||[]).map(n=>`<b>${escape(n)}</b>`);
 if(names.length)out.push(`단축 명령어 ${names.join(' · ')} 는 미니게임 명령어와 이름이 같아요. 지금은 단축 명령어가 먼저 답하고 미니게임 명령은 답하지 않아요. 둘 중 하나의 이름을 바꿔 주세요.`);
 for(const e of state?.rewardErrors||[])out.push(`보상을 주지 못했어요 · <b>${escape(e.nickname)}</b>님 · ${escape(e.reason)} · ${escape(e.reward)}<br><span class="gm-help">${escape(e.error)} 직접 챙겨 주세요.</span>`);
 return out;
}
// 화면 머리줄 제목 옆 ⓘ(2026-11-07 화면 정리 — 긴 설명 문단은 여기로). 머리줄이 없으면(시험·따로 띄운 창) 아무것도 하지 않는다. 게임·이벤트 화면들이 함께 쓴다.
// 퀴즈 기본 문제 받기 줄(2026-12-11 — 엔진 ../src/bot/quiz-online.mjs): "기본 문제: 2026년 12월 [새 문제 받기]" + 결과 한 줄.
//  미니게임·OX·밸런스 "지금 하기" 칸 맨 아래에 같은 줄(문제 한 벌이 셋을 같이 바꾼다). onChanged = 새 문제로 바뀐 뒤 그 화면이 묶음 이름·수를 다시 칠한다.
const QS_STYLE_ID='qs-style';
const QS_CSS=`.qs-line .qs-k{font-weight:700;font-size:15px;color:var(--ink)}
.qs-line .qs-k b{font-weight:800}
.qs-line [data-qs-msg]{font-size:14px}
.qs-line [data-qs-msg][data-tone=ok]{color:var(--ink)}`;
export function quizSetLineHtml(escape=esc){
 return `<div class="cg-line qs-line" data-quiz-set><span class="qs-k">기본 문제: <b data-qs-title>${escape('…')}</b></span>${tipHtml('초성퀴즈 단어·OX 문제·밸런스 질문의 기본 문제예요. 한 달에 한 번 새로 나오고, 봇을 업데이트하지 않아도 저절로 받아요. 진행 중인 판은 그 판 문제 그대로 끝나요. 내 단어·내 문제는 그대로예요.','기본 문제 설명')}<button type="button" data-qs-get>새 문제 받기</button><span class="cg-meta" data-qs-msg aria-live="polite"></span></div>`;
}
export function wireQuizSet(root,{api,onChanged=async()=>{}}={}){
 if(typeof document!=='undefined'&&!document.getElementById(QS_STYLE_ID)){const s=document.createElement('style');s.id=QS_STYLE_ID;s.textContent=QS_CSS;document.head.append(s);}
 const line=root?.querySelector?.('[data-quiz-set]');if(!line)return;
 const title=line.querySelector('[data-qs-title]'),btn=line.querySelector('[data-qs-get]'),msg=line.querySelector('[data-qs-msg]');
 const paint=s=>{if(s&&typeof s.title==='string')title.textContent=s.title;};
 wireCalm(line);
 api('quiz-set').then(paint).catch(()=>{title.textContent='—';});
 btn.addEventListener('click',async()=>{
  btn.disabled=true;msg.dataset.tone='';msg.textContent='확인하는 중이에요…';
  try{const r=await api('quiz-set',{});paint(r);msg.textContent=r.message||'';msg.dataset.tone=r.result==='changed'||r.result==='latest'?'ok':'';if(r.result==='changed')try{await onChanged();}catch{}}
  catch{msg.textContent='인터넷이 안 돼서 못 받았어요 — 지금 문제 그대로예요';}
  finally{btn.disabled=false;}
 });
}
export function headTip(root,text){const h=root?.querySelector?.('.page-head h1');if(!h||!text||h.querySelector?.('.calm-tip'))return;h.insertAdjacentHTML('beforeend',tipHtml(text,'이 화면 설명'));wireCalm(h);}
// 저장 줄(바꿨을 때만 보인다): bar = .cg-savebar, 글은 [data-status]. 저장한 뒤 "저장했어요"는 3초 보이고 숨는다.
export function saveBarStatus(bar,text,{dirty=false,busy=false}={}){
 if(!bar)return;const el=bar.querySelector?.('[data-status]');if(el)el.textContent=text;
 clearTimeout(bar._cgTimer);bar.hidden=!(dirty||busy||text);
 if(!dirty&&!busy&&text)bar._cgTimer=setTimeout(()=>{if(bar.isConnected!==false&&!bar._cgDirty)bar.hidden=true;},3000);
 bar._cgDirty=dirty;
}
// 저장하지 않은 변경 알리기(방송 관리 창의 changed·saved): 칸(area)마다 고친 것을 모아, 처음 고칠 때 changed(), 모두 저장하거나 버리면 saved().
// → 다른 화면으로 갈 때 방송 관리 창이 먼저 묻는다. 훅이 없으면(시험·따로 띄운 창) 아무것도 하지 않는다.
export function unsavedEdits(changed,saved){const on=new Set();return{mark(area='form'){const first=!on.size;on.add(area);if(first&&typeof changed==='function')changed();},clear(area){const had=on.size;if(area===undefined)on.clear();else on.delete(area);if(had&&!on.size&&typeof saved==='function')saved();},has:area=>area===undefined?on.size>0:on.has(area)};}
// 경로(a.b)에 값 넣기(묶음이 없으면 만든다)
export function setPath(obj,path,value){const keys=path.split('.');let o=obj;for(const k of keys.slice(0,-1)){if(!plainObj(o[k]))o[k]={};o=o[k];}if(value===undefined)delete o[keys.at(-1)];else o[keys.at(-1)]=value;return obj;}
// 보상 고르기 값 → 저장할 보상. 룰렛 목록을 아직 못 읽었으면(고르기에 '기본 룰렛'만 있음) 저장돼 있던 룰렛을 그대로 둔다.
export function pickerReward(value,{want='',loaded=false}={}){const v={...value};if(v.kind==='roulette'&&!loaded&&want)v.rouletteId=want;return v;}
// 가위바위보 보상 안내: 한 사람이 한 방송에 받는 장수는 모두 3장까지(수량 × 횟수). 서버의 rpsWinCap 과 같은 셈.
export function rpsCapText(reward,cap){
 const r=reward||{},n=Math.max(1,Math.min(3,Math.trunc(Number(cap))||3));
 if(r.kind==='lotto'||r.kind==='roulette'){
  const a=Math.max(1,Math.trunc(Number(r.amount))||1);if(a>3)return '가위바위보 보상은 3장까지 고를 수 있어요.';
  const times=Math.min(n,Math.floor(3/a));
  return `한 사람이 한 방송에 ${times}번, 모두 ${times*a}장까지 받아요.${times<n?' 3장을 넘지 않게 횟수를 줄였어요.':''}`;
 }
 if(r.kind==='custom')return `한 사람이 한 방송에 ${n}번까지 받아요.`;
 return '보상을 고르면 이긴 사람에게 줘요.';
}

// 초 → "1분" · "1분 30초" · "45초"
export const secText=s=>{const n=Math.max(0,Math.trunc(Number(s))||0);return n>=60?`${Math.floor(n/60)}분${n%60?` ${n%60}초`:''}`:`${n}초`;};
// 켜기·끄기 단추를 누른 뒤 알림 글
export function switchToast(path,on,stored={}){
 if(path==='enabled')return on?'미니게임을 켰어요.':'미니게임을 껐어요. 진행 중인 게임도 마쳐요.';
 if(path==='auto.enabled')return on?`자동 미니게임을 켰어요. ${secText(stored?.auto?.gapSec??60)} 뒤에 첫 게임이 나와요.`:'자동 미니게임을 껐어요. 진행 중인 게임은 끝까지 해요.';
 return on?'가위바위보를 켰어요.':'가위바위보를 껐어요.';
}
// 자동 미니게임 칸 아래 한 줄(지금 상태). state = f/games/state 답, off = 미니게임을 꺼 두었는지
export function autoLine(state,off=false){
 const a=state?.auto;if(!a?.enabled)return '';
 if(off)return '미니게임이 꺼져 있어 자동 게임도 쉬어요.';
 if(!state.running)return '봇이 방송에서 일하면 자동 게임을 시작해요.';
 if(state.active)return `자동으로 돌리는 중 · 이 게임이 끝나면 ${secText(a.gapSec)} 뒤에 다음 게임이 나와요.`;
 if(state.busy)return `지금은 ${state.busy.title} 중이에요. 끝나면 ${secText(a.gapSec)} 뒤에 다음 게임이 나와요.`;
 return a.nextIn!=null?`다음 자동 게임까지 ${secText(a.nextIn)}`:'곧 다음 자동 게임을 준비해요.';
}

// 상황판 "진행 중" 칸의 글과 단추. 정답·숫자는 넣지 않는다 — [정답]을 눌러야 DJ에게만 잠깐 보인다(알림).
export function widgetHtml(active,escape=esc){
 const line=runningLine(active);if(!line)return '';
 const quiz=active.kind==='chosung',asking=!quiz||active.phase==='ask';
 const b=(act,label,title,off=false)=>`<button type="button" class="jb-mini" data-gm-w="${act}" title="${title}"${off?' disabled':''}>${label}</button>`;
 return `<div class="gm-run"><span class="k">${escape(line.k)}</span><span class="v">${escape(line.v)}</span>${line.t?`<span class="t">${escape(line.t)}</span>`:''}<span class="gm-w-btns">${b('answer','정답',quiz?'정답을 나만 잠깐 봐요':'숫자를 나만 잠깐 봐요',!asking)}${quiz?b('hint','힌트','채팅에 힌트를 한 글자 더 줘요',!asking)+b('skip','넘기기','이 문제를 넘기고 다음 문제를 내요'):''}${b('stop','끝내기','게임을 끝내요(한 번 더 눌러야 끝나요)')}</span></div>`;
}
// 칸 안 단추: 정답(나만 보기) · 힌트 · 넘기기 · 끝내기(두 번 눌러야 끝난다). el._gm = 지금 판의 종류와 상황판이 준 도구.
async function widgetClick(el,e){
 const b=e.target?.closest?.('[data-gm-w]');if(!b||b.disabled)return;
 const {ctx={},kind,id}=el._gm||{};
 await widgetAct(b,kind,{...ctx,gameId:id});
}
// 단추 하나가 하는 일(상황판 "진행 중" 칸과 화이트 갤러리 무대의 게임 화면이 함께 쓴다 — 같은 엔진 길·같은 두 번 눌러 끝내기).
//  b = 누른 단추(data-gm-w = answer|hint|skip|stop) · kind = 지금 판(chosung|updown) · ctx = {api,toast,refresh,gameId(지금 판 번호 — 있으면 끝내기 5초 뒤 같은 판일 때만)}
export async function widgetAct(b,kind,ctx={}){
 if(!b||b.disabled)return;
 const act=b.dataset?.gmW,api=ctx.api,toast=typeof ctx.toast==='function'?ctx.toast:()=>{};
 if(typeof api!=='function')return;
 if(act==='stop'&&!b.dataset.armed){b.dataset.armed='1';b.textContent='한 번 더';clearTimeout(b._gmTimer);b._gmTimer=setTimeout(()=>{delete b.dataset.armed;b.textContent='끝내기';},4000);return;}
 if(act==='stop'){clearTimeout(b._gmTimer);delete b.dataset.armed;b.textContent='끝내기';}
 b.disabled=true;b.dataset.busy='1';
 try{
  if(act==='answer'){const a=(await api('f/games/state'))?.active;toast(a&&a.answer!==undefined&&a.answer!==null&&a.answer!==''?`${a.kind==='chosung'?'정답':'숫자'}: ${a.answer}`:'지금은 낸 문제가 없어요.');}
  else if(act==='hint'){await api('f/games/hint',{});toast('채팅에 힌트를 줬어요.');}
  else if(act==='skip'){await api('f/games/skip',{});toast('다음 문제로 넘겼어요.');}
  // 끝내기: 두 번 누른 뒤에도 5초 동안 [되돌리기](undo-band.js — 되돌리면 끝내지 않는다)
  //  누를 때의 판 번호를 기억해 두고, 5초 뒤 그 판이 끝나고 새 판이 열려 있으면 끝내지 않는다 · 이미 기다리는 중이면 새로 미루지 않는다
  else if(act==='stop'){
   const id=ctx.gameId??null,check=id==null?null:async()=>(await api('f/games/state'))?.active?.id===id;
   const r=await later({label:'게임 끝내기',key:'games:stop',check,run:()=>api('f/games/stop',{game:kind})});
   toast(r.undone?UNDO_TEXT.undone:r.dup?UNDO_TEXT.dup:r.changed?UNDO_TEXT.changed:'게임을 끝냈어요.');
  }
 }catch(err){toast(err.message);}
 finally{delete b.dataset.busy;b.disabled=false;}
 if(act!=='answer')ctx.refresh?.();
}
// 같은 것을 다시 받으면 칸을 건드리지 않고, 남은 시간·범위만 바뀌면 글자만 고친다(단추는 그대로).
export function boardWidget(el,data,ctx={}){
 ensureStyle();const html=widgetHtml(data?.active,ctx.escape||esc);
 if(!html){el.hidden=true;if(typeof el.replaceChildren==='function')el.replaceChildren();else el.innerHTML='';el._jbHtml='';return false;}
 el.hidden=false;morph(el,html);
 el._gm={ctx,kind:data.active.kind,id:data.active.id??null};
 if(!el._gmBound&&typeof el.addEventListener==='function'){el._gmBound=true;el.addEventListener('click',e=>void widgetClick(el,e));}
 return true;
}
// 상황판의 바로 시작 단추: 미니게임을 켜 두었고, 봇이 일하고 있고, 지금 하는 게임이 없을 때 초성퀴즈·업다운(저장된 설정으로 시작한다).
export function boardStarts(data,scope={}){
 if(!data||data.active||data.start?.enabled!==true||data.start.busy||scope.running!==true||scope.ready!==true)return[];
 const start=(game,done)=>async ctx=>{await ctx.api('f/games/start',{game});return done;};
 return[{key:'chosung',label:'초성퀴즈',run:start('chosung','초성퀴즈를 시작했어요.')},{key:'updown',label:'업다운',run:start('updown','업다운을 시작했어요.')}].filter(g=>!scope.lockedPages||g.key==='chosung');
}

// 켜고 끄는 단추는 누르면 바로 저장한다(그 값만 저장하고, 고치던 다른 칸은 그대로 둔다). 나머지 칸은 [저장]·[시작]을 눌러야 저장한다.
// changed·saved: 방송 관리 창이 넘겨 주면 저장하지 않은 변경을 알린다(다른 화면으로 갈 때 묻게).
export async function render({plan,preview,root,api,escape=esc,head,toast=()=>{},isCurrent=()=>true,changed,saved}){
 ensureStyle();
 let [loaded,state]=await Promise.all([api('settings'),api('f/games/state')]);
 if(!isCurrent())return;
 let revision=loaded.revision,groupRevisions=loaded.groupRevisions,dirty=false,saving=false,showAnswer=false,answerKey='',alertsHtml='',liveKey='',stopped=false;
 const draft=mergeSettings(loaded.defaults?.gameSettings||{},loaded.settings?.gameSettings||{});
 // 초성퀴즈 단어 묶음은 엔진이 실제로 쓰는 묶음으로 칠한다(예전에 묶음을 "다" 골라 저장한 DJ 는 2026-10-16 새 묶음까지 — games.mjs packsInUse)
 if(Array.isArray(state.chosungPacks)&&draft.chosung)draft.chosung.packs=[...state.chosungPacks];
 // stored: 마지막으로 저장(또는 불러온) 값. 켜기·끄기는 이 값에 그 칸만 바꿔 저장한다.
 let stored=structuredClone(draft);const edits=unsavedEdits(changed,saved);
 let tab='chosung';try{const t=localStorage.getItem('jun-games-tab');if([...GAME_TABS,['auto']].some(([k])=>k===t))tab=t;}catch{}
 let packs=state.packs||[];
 // 설정 칸의 작은 탭: 게임 셋 + 자동 미니게임
 const SET_TABS=[...GAME_TABS,['auto','자동 미니게임']];
 if(plan?.plus===false&&['updown','auto'].includes(tab))tab='chosung';
 if(!SET_TABS.some(([k])=>k===tab))tab='chosung';
 root.innerHTML=(head?head('미니게임'):'<h1>미니게임</h1>')+`<div class="gm">
  ${headSwitchHtml('미니게임 쓰기',true,{attrs:'data-switch="enabled"',hint:'끄면 명령어와 정답 확인을 모두 쉬고, 진행 중인 게임도 마쳐요. 누르면 바로 저장돼요.'})}
  <div id="gm-alerts" aria-live="polite"></div>
  <div id="gm-live"></div>
  <section class="gm-card gm-now" aria-label="지금 하기">
   <div class="cg-line gm-starts"><button type="button" class="gm-big" data-start="chosung">초성퀴즈 시작</button><button type="button" class="gm-big" data-start="updown">업다운 시작</button><span class="cg-meta" data-start-meta>한 번 더 누르면 "게임 설정"에 저장한 문제 수·보상으로 시작해요.</span></div>
   <div class="cg-line gm-auto">${headSwitchHtml('자동으로 돌리기',false,{attrs:'data-switch="auto.enabled"',hint:'누르면 바로 저장돼요.'})}${tipHtml('플리처럼 자리를 비울 때 켜 두세요. 게임이 끝나면 정한 시간 뒤에 고른 게임 가운데 하나를 봇이 알아서 시작해요. 아무도 안 맞혀도 계속 돌아요. 쉬는 시간·돌릴 게임은 "게임 설정 › 자동 미니게임"에서, 문제 수·보상은 그 게임 설정과 같아요.','자동 미니게임 설명')}<span class="cg-meta gm-auto-now" data-auto-now aria-live="polite"></span></div>
   <div class="cg-line gm-rpsline">${headSwitchHtml('가위바위보 쓰기',false,{attrs:'data-switch="rps.enabled"',hint:'누르면 바로 저장돼요.'})}${tipHtml('청취자가 봇과 한 판 해요. 포인트를 걸지 않고 재미로만 해요. 켜 두면 청취자가 언제든 할 수 있어요.','가위바위보 설명')}<span class="cg-meta gm-stats" data-rps-stats></span></div>
   ${quizSetLineHtml(escape)}
  </section>
  ${foldHtml('⚙ 게임 설정',`<div class="calm-tabs" role="tablist" aria-label="설정할 게임">${SET_TABS.map(([k,name])=>`<button type="button" role="tab" data-tab="${k}" aria-selected="${k===tab}">${name}</button>`).join('')}</div>
   <div class="gm-pane" role="tabpanel" data-panel="chosung">
    <p class="calm-note">봇이 단어의 초성을 내면, 채팅으로 먼저 맞힌 사람이 보상을 받아요.</p>
    <div class="gm-row2">
     <div class="gm-field"><label for="gm-c-rounds">문제 수</label><input id="gm-c-rounds" type="number" min="1" max="999" step="1" data-k="chosung.rounds"><span class="gm-help">1~999문제</span></div>
     <div class="gm-field"><span class="gm-label">보상 <span class="gm-help">문제마다 맞힌 사람에게</span></span><div data-reward="chosung"></div></div>
    </div>
    <div class="gm-field"><span class="gm-label">단어 묶음 ${tipHtml('고른 묶음에서 겹치지 않게 골라요. 같은 초성인 다른 단어(고른 묶음 안)도 정답으로 받아요.','단어 묶음 설명')}</span><div class="gm-choices" data-packs role="group" aria-label="단어 묶음"></div></div>
    <div class="gm-row2">
     <div class="gm-field"><label for="gm-c-limit">한 문제 제한 시간 (초)</label><input id="gm-c-limit" type="number" min="15" max="600" step="5" data-k="chosung.timeLimitSec"></div>
     <div class="gm-field"><label for="gm-c-hint">힌트가 나오는 시간 (초)</label><input id="gm-c-hint" type="number" min="0" max="600" step="5" data-k="chosung.hintAfterSec"><span class="gm-help">0이면 자동 힌트를 주지 않아요.</span></div>
    </div>
    <div class="gm-field"><label for="gm-c-words">내 단어 ${tipHtml('한글 두 글자 이상, 300개까지예요. 고른 묶음과 함께 나와요. 묶음을 모두 끄면 내 단어만 나와요.','내 단어 설명')}</label><textarea id="gm-c-words" data-k="chosung.customWords" data-list placeholder="한 줄에 하나씩 적어요"></textarea></div>
    <div class="gm-row2">
     <div class="gm-field"><label for="gm-c-label">내 단어 이름</label><input id="gm-c-label" type="text" maxlength="12" placeholder="예: 영화" data-k="chosung.customLabel"><span class="gm-help">문제 앞에 [이름]으로 보여요.</span></div>
     <div class="gm-field"><label for="gm-c-cmd">명령어</label><input id="gm-c-cmd" type="text" maxlength="20" data-k="chosung.cmd" data-cmd></div>
    </div>
   </div>
   <div class="gm-pane" role="tabpanel" data-panel="updown">
    <p class="calm-note">봇이 숫자를 하나 정하면 청취자가 숫자만 채팅해서 맞혀요. 봇이 몇 초마다 모아서 업·다운을 알려 줘요.</p>
    <div class="gm-row2">
     <div class="gm-field"><label for="gm-u-max">숫자 범위 <span class="gm-help">1부터 여기까지</span></label><input id="gm-u-max" type="number" min="10" max="100000" step="10" data-k="updown.max"></div>
     <div class="gm-field"><label for="gm-u-rounds">판 수</label><input id="gm-u-rounds" type="number" min="1" max="999" step="1" data-k="updown.rounds"><span class="gm-help">1~999판 · 맞히면 5초 뒤 새 숫자로 다음 판</span></div>
    </div>
    <div class="gm-field"><span class="gm-label">보상 <span class="gm-help">맞힌 사람에게</span></span><div data-reward="updown"></div></div>
    <div class="gm-row2">
     <div class="gm-field"><label for="gm-u-limit">제한 시간 (초)</label><input id="gm-u-limit" type="number" min="30" max="1800" step="10" data-k="updown.timeLimitSec"></div>
     <div class="gm-field"><label for="gm-u-cool">한 사람이 다시 말할 수 있는 간격 (초)</label><input id="gm-u-cool" type="number" min="0" max="60" step="1" data-k="updown.guessCooldownSec"></div>
     <div class="gm-field"><label for="gm-u-batch">모아서 알려 주는 간격 (초)</label><input id="gm-u-batch" type="number" min="1" max="10" step="1" data-k="updown.batchSec"></div>
     <div class="gm-field"><label for="gm-u-cmd">명령어</label><input id="gm-u-cmd" type="text" maxlength="20" data-k="updown.cmd" data-cmd></div>
    </div>
   </div>
   <div class="gm-pane" role="tabpanel" data-panel="rps">
    <p class="calm-note">기본으로는 보상을 주지 않아요. 한 사람이 한 방송에 받는 보상은 모두 3장까지예요.</p>
    <div class="gm-field"><span class="gm-label">이겼을 때 보상</span><div data-reward="rps"></div></div>
    <div class="gm-field"><label for="gm-r-cap">한 방송에 한 사람이 받을 수 있는 보상</label><select id="gm-r-cap" data-k="rps.rewardCapPerLive" data-number><option value="1">1번까지</option><option value="2">2번까지</option><option value="3">3번까지</option></select><span class="gm-help" data-rps-cap-note></span></div>
    <div class="gm-row2">
     <div class="gm-field"><label for="gm-r-cool">한 사람이 다시 할 수 있는 간격 (초)</label><input id="gm-r-cool" type="number" min="3" max="600" step="1" data-k="rps.cooldownSec"></div>
     <div class="gm-field"><label for="gm-r-cmd">명령어</label><input id="gm-r-cmd" type="text" maxlength="20" data-k="rps.cmd" data-cmd></div>
    </div>
    <label class="gm-check"><input type="checkbox" data-k="rps.hands"> !가위 · !바위 · !보로도 할 수 있게 해요</label>
   </div>
   <div class="gm-pane" role="tabpanel" data-panel="auto">
    <p class="calm-note">자동 미니게임을 켜 두면, 게임이 끝나고 이 시간 뒤에 고른 게임 가운데 하나가 나와요.</p>
    <div class="gm-row2">
     <div class="gm-field"><label for="gm-a-gap">게임 사이 쉬는 시간 (초)</label><input id="gm-a-gap" type="number" min="10" max="3600" step="10" data-k="auto.gapSec"><span class="gm-help">60이면 게임이 끝나고 1분 뒤에 다음 게임이 나와요.</span></div>
     <div class="gm-field"><span class="gm-label">돌릴 게임</span><div class="gm-choices" data-auto-games role="group" aria-label="자동으로 돌릴 게임"></div><span class="gm-help">고른 게임 가운데 하나를 무작위로 골라요. 밸런스 게임은 밸런스 게임 화면에서 켜 둔 때만 나와요.</span></div>
    </div>
   </div>`,{key:'games-settings',sub:'문제 수 · 단어 · 보상 · 시간'})}
  <div class="gm-save cg-savebar" data-savebar hidden><button type="button" class="primary" data-save>저장</button><span class="gm-help" data-status aria-live="polite"></span></div>
  ${foldHtml('청취자가 쓰는 명령어',`<div class="cg-cmds"><p>게임 시작 단추는 두 번 눌러요. 채팅 명령어는 한 번에 실행돼요.</p><div class="gm-cmds" data-cmds="chosung"></div><div class="gm-cmds" data-cmds="updown"></div><div class="gm-cmds" data-cmds="rps"></div></div>`,{key:'games-cmds',plain:true})}
 </div>`;
 wireCalm(root);headTip(root,'채팅으로 함께 하는 짧은 게임이에요. 한 번에 하나만 진행돼요.');
 const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
 // 미니게임 스위치는 화면 머리줄 오른쪽으로 옮긴다(모든 봇 기능 화면이 같은 자리)
 dockSwitch(root,$('[data-switch="enabled"]')?.closest('.jf-switch'));
 bindResume($('.gm'),{api,toast,after:()=>poll()});
 const get=path=>path.split('.').reduce((o,k)=>o?.[k],draft);
 const set=(path,value)=>{setPath(draft,path,value);};
 // 저장 줄은 바꿨을 때만 보인다(화면 아래에 붙어 있다)
 const bar=$('[data-savebar]'),status=(text,busy=false)=>saveBarStatus(bar,text,{dirty,busy});
 const touch=()=>{dirty=true;edits.mark();status('저장하지 않은 변경이 있어요. 시작을 누르면 함께 저장해요.');paintCmds();paintSwitch();paintCapNote();};

 // 칸 ↔ 설정
 for(const input of $$('[data-k]')){
  const path=input.dataset.k,value=get(path);
  if(input.type==='checkbox')input.checked=path==='enabled'?value!==false:value===true;
  else if('list' in input.dataset)input.value=(Array.isArray(value)?value:[]).join('\n');
  else input.value=value??'';
  input.addEventListener(input.type==='checkbox'||input.tagName==='SELECT'?'change':'input',()=>{
   if(input.type==='checkbox')set(path,input.checked);
   else if('list' in input.dataset)set(path,input.value.split(/[\n,]/).map(s=>s.trim()).filter(Boolean));
   else if(input.type==='number'||'number' in input.dataset)set(path,input.value===''?undefined:Number(input.value));
   else if('cmd' in input.dataset)set(path,input.value.trim()||undefined);   // 비우면 기본 명령어
   else set(path,input.value.trim());
   touch();
  });
 }
 // 단어 묶음 고르기
 const packBox=$('[data-packs]');
 const paintPacks=()=>{const on=new Set(get('chosung.packs')||[]);packBox.innerHTML=packs.map(p=>`<button type="button" data-pack="${escape(p.key)}" aria-pressed="${on.has(p.key)}">${escape(p.name)} <span class="gm-help">${Number(p.count)||0}</span></button>`).join('');};
 paintPacks();
 wireQuizSet(root,{api,onChanged:async()=>{const next=await api('f/games/state');if(stopped||!isCurrent())return;state=next;packs=next.packs||[];paintPacks();}});
 packBox.addEventListener('click',e=>{const b=e.target.closest('[data-pack]');if(!b)return;const list=new Set(get('chosung.packs')||[]);if(list.has(b.dataset.pack))list.delete(b.dataset.pack);else list.add(b.dataset.pack);set('chosung.packs',packs.map(p=>p.key).filter(k=>list.has(k)));paintPacks();touch();});
 // 자동 미니게임으로 돌릴 게임(하나는 남긴다)
 // 밸런스 게임(2026-11-14)은 따로 된 화면의 기능 — 그 화면에서 켜 둔 때만 자동으로 나온다(처음엔 고르지 않은 상태)
 const autoBox=$('[data-auto-games]'),AUTO=[['chosung','초성퀴즈'],['updown','업다운'],['balance','밸런스 게임']];
 const paintAutoGames=()=>{const on=new Set(get('auto.games')||[]);autoBox.innerHTML=AUTO.map(([k,name])=>`<button type="button" data-auto-game="${k}" aria-pressed="${on.has(k)}">${name}</button>`).join('');};
 paintAutoGames();
 autoBox.addEventListener('click',e=>{const b=e.target.closest('[data-auto-game]');if(!b)return;const list=new Set(get('auto.games')||[]);if(list.has(b.dataset.autoGame)){if(list.size<=1){toast('게임을 하나 이상 골라 주세요.');return;}list.delete(b.dataset.autoGame);}else list.add(b.dataset.autoGame);set('auto.games',AUTO.map(([k])=>k).filter(k=>list.has(k)));paintAutoGames();touch();});
 // 보상 고르기(캐치마인드와 같은 고르기). 가위바위보는 3장까지.
 // 저장된 보상은 DJ가 고르기를 바꿀 때만 바꾼다(룰렛 목록은 나중에 읽혀서, 처음 값을 그대로 옮기면 '기본 룰렛'으로 바뀐다).
 const readPicker=p=>{const sel=p.el.querySelector('.rp-roulette select'),loaded=!!sel&&[...sel.options].some(o=>'ticket' in o.dataset);return pickerReward(p.value(),{want:sel?.dataset.want||'',loaded});};
 for(const [kind]of GAME_TABS){
  const p=rewardPicker({storageKey:'jun-reward-games-'+kind,initial:get(kind+'.reward')||{kind:'none'}});
  // 칸 이름("보상")이 위에 있으니 고르기 안의 같은 글자는 뺀다
  const first=p.el.querySelector('label')?.firstChild;if(first?.nodeType===3)first.textContent='';
  if(kind==='rps'){const amount=p.el.querySelector('.rp-amount input');if(amount){amount.max='3';if(Number(amount.value)>3)amount.value='3';}}
  $(`[data-reward="${kind}"]`).append(p.el);
  p.el.addEventListener('input',()=>{set(kind+'.reward',readPicker(p));touch();});
 }
 function paintCapNote(){const el=$('[data-rps-cap-note]');if(el)el.textContent=rpsCapText(get('rps.reward'),get('rps.rewardCapPerLive'));}
 // 청취자가 쓰는 명령어(지금 설정의 이름으로)
 function paintCmds(){
  const c=escape(get('chosung.cmd')||'!초성퀴즈'),u=escape(get('updown.cmd')||'!업다운'),r=escape(get('rps.cmd')||'!가위바위보'),box=k=>$(`[data-cmds="${k}"]`);
  box('chosung').innerHTML=`<b>초성퀴즈</b><ul><li>정답은 그냥 채팅으로 적어요 (예: <code>고양이</code>)</li><li><code>${c}</code> 지금 문제를 다시 봐요</li><li>DJ·매니저: <code>${c} 시작 5 동물</code> · <code>${c} 힌트</code> · <code>${c} 넘기기</code> · <code>${c} 종료</code></li></ul>`;
  box('updown').innerHTML=`<b>업다운</b><ul><li>숫자만 채팅해요 (예: <code>50</code>)</li><li><code>${u}</code> 지금 범위를 봐요</li><li>DJ·매니저: <code>${u} 시작 500</code> · <code>${u} 시작 100 3판</code> · <code>${u} 종료</code></li></ul>`;
  box('rps').innerHTML=`<b>가위바위보</b><ul><li><code>${r} 가위</code> · <code>${r} 바위</code> · <code>${r} 보</code></li>${get('rps.hands')?'<li><code>!가위</code> · <code>!바위</code> · <code>!보</code></li>':''}<li>져도 잃는 것이 없어요. 이기면 고른 보상만 받아요.</li></ul>`;
 }
 // 켜기·끄기 단추: 저장된 값(stored)을 보여 준다(누르면 바로 저장되니 저장된 값이 곧 지금 값)
 function paintSwitch(){for(const b of $$('[data-switch]')){const path=b.dataset.switch,on=path.split('.').reduce((o,k)=>o?.[k],stored)!==false;paintHeadSwitch(b,on);}}
 if(plan?.plus===false){
  for(const b of $$('[data-tab="updown"],[data-tab="auto"],[data-start="updown"],[data-switch="auto.enabled"]')){
   if(b.dataset.start)b.textContent='🔒 업다운';
   b.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();preview('games');},true);
  }
 }
 function paintTabs(){for(const b of $$('[data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===tab));for(const p of $$('[data-panel]'))p.hidden=p.dataset.panel!==tab;}
 paintCmds();paintSwitch();paintTabs();paintCapNote();dirty=false;
 for(const b of $$('[data-tab]'))b.addEventListener('click',()=>{tab=b.dataset.tab;try{localStorage.setItem('jun-games-tab',tab);}catch{}paintTabs();});

 async function save(){
  if(saving)return false;saving=true;status('저장하고 있어요.',true);
  const sent=structuredClone(draft);
  try{
   const r=await api('settings',{revision,groupRevisions,changes:{gameSettings:sent}});revision=r.revision;groupRevisions=r.groupRevisions;stored=structuredClone(sent);
   // 저장하는 동안 더 고쳤으면 그것은 아직 저장 전이다
   if(JSON.stringify(draft)===JSON.stringify(sent)){dirty=false;edits.clear();status('저장했어요.');}else status('저장했어요. 그 뒤에 고친 것은 아직 저장하지 않았어요.');
   paintSwitch();return true;
  }
  catch(e){status('저장하지 못했어요.');toast(e.message);return false;}
  finally{saving=false;}
 }
 // 켜기·끄기: 저장된 값에 그 칸만 바꿔 바로 저장한다(고치던 다른 칸은 저장하지 않고 그대로 둔다)
 async function saveSwitch(path,button){
  if(saving)return;saving=true;button.disabled=true;
  const on=!(path.split('.').reduce((o,k)=>o?.[k],stored)!==false),next=setPath(structuredClone(stored),path,on);
  try{
   const r=await api('settings',{revision,groupRevisions,changes:{gameSettings:next}});revision=r.revision;groupRevisions=r.groupRevisions;stored=next;set(path,on);
   toast(switchToast(path,on,stored));
  }catch(e){toast(e.message);}
  finally{saving=false;button.disabled=false;paintSwitch();paintCmds();paintCapNote();}
  if(path==='enabled'||path==='auto.enabled')try{state=await api('f/games/state');}catch{}
  paintLive();
 }
 $('[data-save]').addEventListener('click',()=>void save());
 for(const b of $$('[data-switch]'))b.addEventListener('click',()=>void saveSwitch(b.dataset.switch,b));
 const confirmStart=confirmGameStart();
 for(const b of $$('[data-start]'))b.addEventListener('click',async()=>{
  if(!confirmStart(b))return;
  b.disabled=true;
  try{if(dirty&&!await save())return;state=await api('f/games/start',{game:b.dataset.start});showAnswer=false;toast(b.dataset.start==='chosung'?'초성퀴즈를 시작했어요.':'업다운을 시작했어요.');}
  catch(e){toast(e.message);}finally{paintLive();}
 });

 async function act(route,body={}){try{state=await api('f/games/'+route,body);}catch(e){toast(e.message);}paintLive();}
 // 진행 중 카드: 단추는 게임·문제가 바뀔 때만 다시 그리고(누르는 중에 사라지지 않게), 글자만 2초마다 바꾼다.
 function paintLive(){
  if(stopped||!root.isConnected)return;
  const box=$('#gm-live'),a=state.active,busy=state.busy,off=get('enabled')===false;
  for(const b of $$('[data-start]'))b.disabled=!state.running||!!a||!!busy||off;
  // 회색 [시작] 옆에 까닭 한 줄(사용성 점검 14 — 방송 전엔 왜 못 누르는지 안 보였다)
  {const meta=$('[data-start-meta]'),why=off?'':!state.running?START_WHY.offAir:busy?START_WHY.busy:START_WHY.ready;if(meta&&why&&meta.textContent!==why)meta.textContent=why;}
  const rps=state.rps||{};$('[data-rps-stats]').innerHTML=rps.played?`이번 방송 <b>${Number(rps.played)}판</b> · 청취자 승 ${Number(rps.win)} · 봇 승 ${Number(rps.lose)} · 비김 ${Number(rps.draw)}${rps.rewarded?` · 보상 ${Number(rps.rewarded)}번`:''}`:'';
  const alerts=$('#gm-alerts'),html=alertNotes(state,escape).map(n=>`<div class="gm-note gm-warn">${n}</div>`).join('');if(alerts&&html!==alertsHtml){alertsHtml=html;alerts.innerHTML=html;}
  const autoNow=$('[data-auto-now]'),autoText=autoLine({...state,auto:{...(state.auto||{}),enabled:stored?.auto?.enabled===true}},off);if(autoNow&&autoNow.textContent!==autoText)autoNow.textContent=autoText;
  // 새 게임·새 문제가 나오면 "정답 보기"를 다시 닫는다(다음 문제 정답이 바로 보이지 않게)
  const round=a?(a.id||a.kind)+':'+(a.round??''):'';if(round!==answerKey){answerKey=round;showAnswer=false;}
  if(!a){
   liveKey='';const notes=[];
   if(off)notes.push('<div class="gm-note">미니게임이 꺼져 있어요. 오른쪽 위 "미니게임 쓰기"를 켜 주세요.</div>');
   else if(!state.running){const rest=restNote();notes.push(`<div class="gm-note jf-rest"><span>${escape(rest.text)} 봇이 켜져 있을 때 게임을 시작할 수 있어요.</span>${rest.resume?RESUME_HTML:''}</div>`);}
   else if(busy)notes.push(`<div class="gm-note">지금은 ${escape(busy.title)} 중이에요. 끝난 뒤에 시작할 수 있어요.</div>`);
   if(state.last)notes.push(`<div class="gm-note">지난 게임 · <b>${escape(state.last.title)}</b> · ${escape(lastLine(state.last))}</div>`);
   // 같은 안내면 다시 그리지 않는다(누르던 [봇 다시 켜기]가 사라지지 않게)
   const html=notes.join('');if(box._gmNotes!==html){box._gmNotes=html;box.innerHTML=html;}return;
  }
  box._gmNotes=null;
  const key=(a.id||a.kind)+':'+(a.kind==='chosung'?a.phase+':'+a.round:'');
  if(key!==liveKey){
   liveKey=key;
   const buttons=a.kind==='chosung'?(a.phase==='ask'?'<button type="button" data-act="hint">힌트 주기</button><button type="button" data-act="skip">다음 문제</button>':'<button type="button" data-act="skip">바로 다음 문제</button>'):'';
   box.innerHTML=`<section class="gm-card gm-live" aria-live="polite"><div class="gm-head"><div><span class="gm-pill">진행 중</span><h2 data-info="title"></h2></div><div class="gm-actions">${buttons}<button type="button" data-act="stop">끝내기</button></div></div>
    <div class="gm-q" data-info="q"></div><div class="gm-meta" data-info="meta"></div><div class="gm-meta" data-info="who"></div>
    <div class="gm-actions bottom"><button type="button" data-act="answer" aria-pressed="false"></button><span class="gm-answer" data-info="answer"></span></div></section>`;
   box.querySelector('[data-act="hint"]')?.addEventListener('click',()=>void act('hint'));
   box.querySelector('[data-act="skip"]')?.addEventListener('click',()=>void act('skip'));
   const stop=box.querySelector('[data-act="stop"]'),kind=a.kind;
   stop.addEventListener('click',()=>{
    // 실수로 끝내지 않게 두 번 누르기
    if(!stop.dataset.armed){stop.dataset.armed='1';stop.textContent='한 번 더 누르면 끝나요';clearTimeout(stop.timer);stop.timer=setTimeout(()=>{delete stop.dataset.armed;stop.textContent='끝내기';},4000);return;}
    clearTimeout(stop.timer);void act('stop',{game:kind});
   });
   box.querySelector('[data-act="answer"]').addEventListener('click',()=>{showAnswer=!showAnswer;paintInfo();});
  }
  paintInfo();
 }
 function paintInfo(){
  const box=$('#gm-live'),a=state.active;if(!a||!box)return;
  const put=(k,v)=>{const el=box.querySelector(`[data-info="${k}"]`);if(el&&el.textContent!==v)el.textContent=v;};
  const asking=a.kind==='chosung'?a.phase==='ask':a.phase!=='between',word=a.kind==='chosung'?'정답':'숫자';
  if(a.kind==='chosung'){
   put('title',`초성퀴즈 ${a.round}/${a.rounds}`);
   put('q',asking?(a.hint||a.question):`${a.question} → ${a.answer??''}`);
   put('meta',[a.label?`[${a.label}]`:'',asking?`남은 시간 ${clock(a.secondsLeft)}`:`다음 문제 ${a.nextIn??0}초 뒤`,asking?`힌트 ${a.hints}/${a.maxHints}`:(a.roundWinner?`${a.roundWinner}님 정답`:'아무도 못 맞혔어요'),`보상 ${a.reward}`].filter(Boolean).join(' · '));
   put('who',a.winners?.length?'맞힌 사람: '+a.winners.map(w=>`${w.nickname} ${w.count}문제`).join(' · '):'아직 맞힌 사람이 없어요');
  }else{
   // 여러 판(2026-10-16): 제목에 몇 번째 판, 판 사이에는 다음 판까지 남은 초, 맞힌 사람(판 수)
   put('title',a.rounds>1?`업다운 ${a.round}/${a.rounds}판`:'업다운');
   put('q',!asking?'다음 판 준비 중':a.lo===a.hi?`${a.lo}`:`${a.lo} ~ ${a.hi}`);
   put('meta',[`1~${a.max}`,asking?`추측 ${a.tries}번`:'',asking?`남은 시간 ${clock(a.secondsLeft)}`:`다음 판 ${a.nextIn??0}초 뒤`,`보상 ${a.reward}`].filter(Boolean).join(' · '));
   put('who',a.rounds>1&&a.winners?.length?'맞힌 사람: '+a.winners.map(w=>`${w.nickname} ${w.count}판`).join(' · '):'청취자는 숫자만 채팅해요. 봇이 모아서 업·다운을 알려 줘요.');
  }
  const reveal=box.querySelector('[data-act="answer"]');
  if(reveal){reveal.hidden=!asking;reveal.setAttribute('aria-pressed',String(showAnswer));reveal.textContent=showAnswer?`${word} 숨기기`:`${word} 보기`;}
  put('answer',asking&&showAnswer?`${word}: ${a.answer??''}`:'');
 }
 paintLive();

 // 이 화면이 보일 때만 2초마다 다시 읽는다
 const poll=async()=>{if(stopped)return;if(!isCurrent()||!root.isConnected){cleanup();return;}if(document.hidden)return;try{const next=await api('f/games/state');if(!stopped&&isCurrent()){state=next;paintLive();}}catch{}};
 const timer=setInterval(()=>void poll(),2000);
 const onVisible=()=>{if(!document.hidden)void poll();};document.addEventListener('visibilitychange',onVisible);
 function cleanup(){if(stopped)return;stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);}
 return cleanup;
}
