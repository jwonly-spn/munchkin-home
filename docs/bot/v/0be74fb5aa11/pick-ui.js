// 뽑기판 화면(방송 관리 창 'pick' · 콘텐츠 묶음, 2026-11-10 사용자 "먼치킨에 이런 뽑기판을 만들고 싶어, 실시간으로 추억앨범에서도 볼 수 있고"
//  + "최소 9칸부터 최대 100칸까지 자유롭게 설정할 수 있게"). 엔진: src/bot/features/pick.mjs
// 위에서부터: 판(만들기 → 미리 보기 → [시작] / 진행 중 판 — 분홍 칸·번호, 연 칸은 회색에 상품·꽝 + 닉네임 작게 / 끝난 판)
//  → 뽑기권 가진 사람 → "⚙ 뽑는 방법" 접는 칸(스푼(+통장 스푼으로도)·냥·누구나 · 닉네임 보이기 · 추억앨범 · 채팅 알림 · 명령어 이름) → 청취자가 쓰는 명령어 → 지난 판.
// 칸은 채팅(!뽑기 13)으로만 열린다 — 이 화면의 칸은 보기만(2026-11-10 사용자 결정 "대신 열기 전부 빼기": 칸 눌러 열기·DJ만 방법 없음).
// 방송이 끝나도 판은 그대로 남고 다음 방송에서 이어진다(엔진 onAir — 방송이 끝난 동안 추억앨범에서만 잠시 숨긴다).
// "당첨 자리 보기"는 이 화면에서만(엔진에 ?reveal=1 로 물을 때만 온다 — 방송판·송출·추억앨범에는 가지 않는다), 처음엔 꺼짐.
// 봇 화면이라 dialogs.js(송출 전용)를 불러오지 않는다 — 묻는 창은 calm-ui.js confirmBox.
// render(ctx) 는 방송 관리 페이지, boardWidget(el,data) 는 방송 상황판 "진행 중" 칸, boardStarts(data,scope) 는 바로 시작 단추.
import {nyangOpen} from './season-kind.js';
import {rewardPicker} from './reward-picker.js';
import {morph,switchHtml as headSwitchHtml,paintSwitch as paintHeadSwitch,dockSwitch,restNote,RESUME_HTML,bindResume,twoStep} from './board-kit.js';
import {mergeSettings,unsavedEdits,setPath,pickerReward,headTip,saveBarStatus} from './games-ui.js';
import {foldHtml,tipHtml,wireCalm,confirmBox} from './calm-ui.js';

export const CELLS_MIN=9,CELLS_MAX=100,TITLE_MAX=20,BLANK_MAX=8,PRIZE_NAME_MAX=20,PRIZES_MAX=30;
export const DRAFT_DEFAULT=Object.freeze({title:'추억의 뽑기판',cells:30,blank:'꽝',prizes:Object.freeze([{name:'1등',count:1},{name:'2등',count:2},{name:'3등',count:3}])});
const STYLE_ID='pick-style';
const CSS=`
.pk{display:grid;gap:16px;max-width:1080px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word;
 --pk-pink:#ffdbe7;--pk-pink-2:#ffc9db;--pk-pink-ink:#a3134b;--pk-pink-line:#f3abc4;--pk-open:#eceef2;--pk-open-ink:#5b6270;--pk-win-ink:#b4235a;--pk-rv:#7a1238}
body[data-theme=on] .pk{--pk-pink:#4b2236;--pk-pink-2:#5c2943;--pk-pink-ink:#ffb8d2;--pk-pink-line:#7a3a59;--pk-open:#2b2e37;--pk-open-ink:#b9bfcb;--pk-win-ink:#ff9cc2;--pk-rv:#ffd6e6}
.pk [hidden]{display:none!important}
.pk-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-width:0}
.pk h2{margin:0;font-size:19px;font-weight:800}
.pk h3{margin:0 0 8px;font-size:15px;font-weight:800}
.pk .pk-sub{margin:4px 0 0;color:var(--muted);font-size:14px;line-height:1.6}
.pk button{font:inherit;font-size:14px;min-height:var(--control-h,38px);padding:7px 14px;border:1px solid var(--btn-line,var(--line));border-radius:10px;background:var(--btn-bg,var(--surface));color:var(--btn-ink,var(--ink));font-weight:700;cursor:pointer}
.pk button.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent,var(--surface))}
.pk button.pk-big{min-height:46px;padding:10px 22px;font-size:16px}
/* 위험 단추(.pk-danger — 끝내기·판 지우기)는 한 번 누른 뒤에도 위험 단추 색 그대로(tokens.css) — 2026-11-17 Task 1 남은 일 M1: 예전에는 파랗게 바뀌었다 */
.pk button[aria-pressed=true],.pk button[data-armed]:not(.pk-danger){border-color:var(--accent);color:var(--accent);background:var(--blue-soft)}
.pk button:disabled{opacity:.55;cursor:default}
.pk-head{display:flex;flex-wrap:wrap;align-items:flex-start;gap:10px 16px}
.pk-head>div:first-child{flex:1 1 260px;min-width:0}
.pk-pill{display:inline-flex;align-items:center;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:800;background:var(--pk-pink);color:var(--pk-pink-ink);margin-right:8px;vertical-align:middle}
.pk-pill.done{background:var(--pk-open);color:var(--pk-open-ink)}
.pk-head h2{display:inline;vertical-align:middle}
.pk-actions{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.pk-chips{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 0}
.pk-chips span{border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:13px;background:var(--soft);font-variant-numeric:tabular-nums}
.pk-chips span.gone{opacity:.55;text-decoration:line-through}
.pk-wrap{container-type:inline-size;margin-top:14px}
.pk-grid{display:grid;grid-template-columns:repeat(var(--cols,6),minmax(0,1fr));gap:8px}
@container (max-width:620px){.pk-grid:is([data-cols="8"],[data-cols="9"],[data-cols="10"]){grid-template-columns:repeat(6,minmax(0,1fr))}}
@container (max-width:420px){.pk-grid:not([data-cols="3"]):not([data-cols="4"]){grid-template-columns:repeat(5,minmax(0,1fr))}.pk-grid{gap:6px}}
.pk-cell{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:0;min-height:54px;aspect-ratio:6/5;padding:4px;border-radius:14px;border:1px solid var(--pk-pink-line);background:var(--pk-pink);color:var(--pk-pink-ink);text-align:center;line-height:1.15;overflow:hidden}
.pk-cell .pk-no{font-size:clamp(14px,4.5cqi,22px);font-weight:800;font-variant-numeric:tabular-nums}
.pk-cell.is-open{background:var(--pk-open);border-color:var(--line);color:var(--pk-open-ink)}
.pk-cell.is-open .pk-no{font-size:12px;font-weight:700;opacity:.7;line-height:1}
.pk-cell.is-open .pk-got{font-size:clamp(12px,3.4cqi,16px);font-weight:800;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pk-cell.is-win .pk-got{color:var(--pk-win-ink)}
.pk-cell .pk-who{font-size:12px;font-weight:600;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.85}
.pk-cell .pk-rv{font-size:12px;font-weight:800;color:var(--pk-rv);background:#ffffffb3;border-radius:6px;padding:0 5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
body[data-theme=on] .pk-cell .pk-rv{background:#00000055}
.pk-grid.is-preview .pk-cell{cursor:default;aspect-ratio:auto;min-height:40px;border-radius:10px}
.pk-grid.is-preview .pk-cell .pk-no{font-size:15px}
.pk-wrap[data-preview]{max-width:620px}
.pk-cols2{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,300px);gap:16px;align-items:start}
@media (max-width:860px){.pk-cols2{grid-template-columns:minmax(0,1fr)}}
.pk-list{list-style:none;margin:0;padding:0;display:grid;gap:4px;max-height:320px;overflow:auto}
.pk-list li{display:flex;align-items:center;gap:8px;justify-content:space-between;padding:6px 8px;border-radius:10px;background:var(--soft);font-size:14px;min-width:0}
.pk-list li span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pk-list li small{color:var(--muted);white-space:nowrap;font-variant-numeric:tabular-nums}
.pk-empty{color:var(--muted);font-size:14px}
.pk-row3{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr);gap:10px 14px;margin-top:14px}
@media (max-width:640px){.pk-row3{grid-template-columns:minmax(0,1fr)}}
.pk-field{display:grid;gap:5px;min-width:0;align-content:start}
.pk-field>span,.pk-label{font-weight:700;font-size:14px}
.pk input[type=text],.pk input[type=number]{font:inherit;font-size:15px;padding:8px 11px;border:1px solid var(--field-line,var(--line));border-radius:10px;background:var(--surface);color:var(--ink);min-height:40px;max-width:100%;min-width:0}
.pk input[type=number]{width:100%}
.pk-prizes{display:grid;gap:8px;margin-top:14px}
.pk-prize{display:grid;grid-template-columns:minmax(0,1.2fr) 96px minmax(0,2fr) auto;gap:8px;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:12px;background:var(--soft)}
@media (max-width:760px){.pk-prize{grid-template-columns:minmax(0,1fr) 90px auto}.pk-prize>[data-reward]{grid-column:1/-1;grid-row:2}.pk-prize>.pk-del{grid-column:3;grid-row:1}}
.pk-prize .pk-del{min-height:34px;padding:4px 10px}
.pk .reward-picker{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.pk .reward-picker label{display:inline-flex;gap:5px;align-items:center;font-size:13px;white-space:nowrap}
.pk .reward-picker select,.pk .reward-picker input{font:inherit;font-size:14px;min-height:34px;padding:4px 8px;border:1px solid var(--field-line,var(--line));border-radius:8px;background:var(--surface);color:var(--ink)}
.pk .reward-picker input[type=number]{width:76px}
.pk .reward-picker .rp-text input{min-width:150px}
.pk .reward-picker .rp-note{flex-basis:100%;font-size:12px;color:var(--muted)}
.pk .reward-picker .rp-note:empty{display:none}
.pk-sum{margin:12px 0 0;font-size:15px;font-weight:700}
.pk-sum.bad{color:#b42318}
body[data-theme=on] .pk-sum.bad{color:#f2a3a3}
.pk-note{padding:12px 16px;border-radius:12px;background:var(--soft);font-size:14px;line-height:1.6}
.pk-note.warn{background:var(--surface);border:1px solid var(--accent)}
.pk-note+.pk-note{margin-top:8px}
#pk-alerts:empty{display:none}
.pk-radios{display:grid;gap:10px}
.pk-radios label{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;font-size:15px;font-weight:600}
.pk-radios input[type=radio]{width:18px;height:18px}
.pk-radios input[type=number]{width:96px;min-height:36px;padding:4px 8px}
.pk-check{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:15px;font-weight:600;margin-top:12px}
.pk-check input{width:19px;height:19px}
.pk-radios .pk-check.pk-sub{margin:-4px 0 0 26px;font-size:14px}
.pk-radios .pk-check.pk-sub.off{opacity:.55}
.pk-air{margin:12px 0 0;padding:10px 14px;border-radius:12px;background:var(--soft);font-size:14px;line-height:1.6}
.pk-air b{font-weight:800}
.pk-help{font-size:13px;color:var(--muted);font-weight:500}
.pk-row2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:10px 16px;margin-top:12px}
.pk-hist{margin:6px 0 0;padding-left:1.1em;font-size:14px;color:var(--muted)}
.pk-album{margin-top:12px;font-size:13px;color:var(--muted)}
.pk-run-btn{border:0;background:none;padding:0;font:inherit;color:inherit;text-align:left;cursor:pointer}
@media (max-width:560px){.pk-card{padding:16px}.pk-cell{border-radius:11px}}
`;
function ensureStyle(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>Number(v||0).toLocaleString('ko-KR');
const chars=s=>[...String(s??'')].length;

// 열 수: 칸 수의 제곱근(3~10) — 30칸이면 6열 5줄(그림처럼). 창이 좁으면 CSS 가 줄인다.
export function gridCols(cells){const c=Math.ceil(Math.sqrt(Math.max(1,Number(cells)||1)));return Math.max(3,Math.min(10,c));}
// 판 요약 한 줄: "30칸 중 당첨 6칸 · 꽝 24칸"
export function draftSummary(d){
 const total=(d?.prizes||[]).reduce((s,p)=>s+(Number(p?.count)||0),0),cells=Number(d?.cells)||0;
 return{total,cells,ok:Number.isInteger(cells)&&cells>=CELLS_MIN&&cells<=CELLS_MAX&&total<=cells,text:`${n(cells)}칸 중 당첨 ${n(total)}칸 · ${d?.blank||'꽝'} ${n(Math.max(0,cells-total))}칸`};
}
// 칸 하나(글만 — 시험에서 그대로 본다). info = 연 칸 {prize,name} | null, reveal = 당첨 자리(이 화면에서만) | null
//  칸은 보기만(누르는 단추가 아니다 — 칸은 채팅 !뽑기 로만 열린다, 2026-11-10 "대신 열기 전부 빼기")
export function cellHtml(no,info,{blank='꽝',reveal=null,escape=esc}={}){
 if(info){const win=Boolean(info.prize);return`<div class="pk-cell is-open${win?' is-win':''}" data-no="${no}" title="${no}번 칸 · ${escape(win?info.prize:blank)}${info.name?` · ${escape(info.name)}`:''}"><span class="pk-no">${no}</span><span class="pk-got">${escape(win?info.prize:blank)}</span>${info.name?`<span class="pk-who">${escape(info.name)}</span>`:''}</div>`;}
 const rv=reveal?`<span class="pk-rv">${escape(reveal)}</span>`:'';
 return`<div class="pk-cell" data-no="${no}" title="${no}번 칸"><span class="pk-no">${no}</span>${rv}</div>`;
}
// 판 칸 전체(진행 중·끝난 판·미리 보기)
export function gridHtml(board,{reveal=null,preview=false,escape=esc}={}){
 const cells=Number(board?.cells)||0,cols=gridCols(cells),opened=board?.opened||{},rows=[];
 for(let i=1;i<=cells;i++)rows.push(cellHtml(i,opened[String(i)]||null,{blank:board?.blank||'꽝',reveal:reveal?.[i-1]||null,escape}));
 return`<div class="pk-grid${preview?' is-preview':''}" data-cols="${cols}" style="--cols:${cols}">${rows.join('')}</div>`;
}
// 뽑는 방법 한 줄(화면)
export function modeText(s){
 if(s?.mode==='nyang')return nyangOpen()?`냥 ${n(s.nyangPrice)}냥에 한 번`:'지난 시즌 판';
 if(s?.mode==='free')return Number(s.freePer)>0?`누구나 · 한 사람 ${n(s.freePer)}번`:'누구나 · 제한 없음';
 return`${n(s?.price)}스푼마다 뽑기권 1장${s?.bankPay!==false?' · 없으면 통장 스푼':''}`;
}
// 저장된 뽑는 방법 읽기(엔진 modeOf 와 같다): 예전 'dj'(DJ만 — 뺀 방법)·모르는 값은 spoon
export const MODES=Object.freeze(['spoon','nyang','free']);
export const modeOf=m=>MODES.includes(m)?m:'spoon';
// 상황판 "진행 중" 한 줄 → {k,v,t} | null
export function runningLine(b){
 if(!b||b.state!=='live')return null;
 return{k:`뽑기판 · ${b.title}`,v:`남은 칸 ${n(b.left)} · 남은 당첨 ${n(b.prizeLeft)}`,t:b.last?`최근 ${b.last.n}번 ${b.last.prize||b.blank||'꽝'}`:''};
}
export function boardWidget(el,data){
 const line=runningLine(data?.board);
 if(!line){el.hidden=true;if(typeof el.replaceChildren==='function')el.replaceChildren();else el.innerHTML='';el._jbHtml='';return false;}
 el.hidden=false;morph(el,`<span class="jb-run-k">${esc(line.k)}</span><span class="jb-run-v">${esc(line.v)}</span>${line.t?`<span class="jb-run-k">${esc(line.t)}</span>`:''}`);
 return true;
}
// 상황판 바로 시작: 켜 두었고, 봇이 일하고, 시작 전 판이 있을 때
export function boardStarts(data,scope={}){
 if(data?.enabled===false||data?.board?.state!=='ready'||scope.running!==true||scope.ready!==true)return[];
 return[{key:'pick',label:'뽑기판',run:async ctx=>{await ctx.api('f/pick/start',{});return '뽑기판을 시작했어요.';}}];
}
// 청취자가 쓰는 명령어(이 화면의 칸)
// DJ·매니저도 !뽑기 는 청취자와 같은 규칙(자기 이름으로 · 뽑기권·통장·냥·횟수 모두 같다) — 대신 열기는 없다
export function commandsHtml(saved,escape=esc){
 const s={...saved,mode:modeOf(saved?.mode)},c=escape(s.cmd||'!뽑기'),b=escape(s.boardCmd||'!뽑기판'),bank=s.mode==='spoon'&&s.bankPay!==false;
 const how=`<li><code>${c} 13</code> 13번 칸 열기 · <code>${c}</code> 아무 칸이나 · <code>${b}</code> 남은 칸·당첨·${s.mode==='spoon'?`내 뽑기권${bank?'·통장':''}`:'내 차례'} 보기</li>`;
 const pay=s.mode==='spoon'?`<li>스푼 ${escape(n(s.price))}개를 보낼 때마다 뽑기권 1장(남은 스푼은 다음 후원과 합쳐요)</li>${bank?`<li>뽑기권이 없으면 통장 스푼 ${escape(n(s.price))}개로 바로 열어요(뽑기권이 있으면 뽑기권 먼저)</li>`:''}`
  :s.mode==='nyang'?`<li>한 번에 ${escape(n(s.nyangPrice))}냥(DJ 키우기 냥)</li>`:`<li>${Number(s.freePer)>0?`한 사람 ${escape(n(s.freePer))}번까지`:'누구나 마음껏'}</li>`;
 return`<b>청취자 · DJ · 매니저</b><ul>${how}${pay}</ul><b>DJ·매니저</b><ul><li><code>${b} 시작</code> · <code>${b} 끝</code></li><li><code>${GRANT_CMD} 닉네임 2</code> 그 사람에게 뽑기권 2장(닉네임 대신 jl 번호 · 장수 1~999, 없으면 1장 · 시작 전 판에도 줄 수 있어요)</li><li><code>${TAKE_CMD} 닉네임 2</code> 잘못 준 뽑기권 2장 빼기(장수 대신 전부 · 가진 만큼만 빼요)</li></ul>`;
}
export const GRANT_CMD='!뽑기권지급',TAKE_CMD='!뽑기권회수';
// 뽑는 방법의 냥 칸(2026-11-28): 키우기 시즌 2(엔진 nyangClosed)부터는 잠근 칸 — 열어 둔 화면이 0시를 지나면 이 칸만 바꿔 그린다(data-nyang-row)
export function nyangRowHtml(shut){
 if(!nyangOpen())return'<span data-nyang-row hidden></span>';   // 1월 1일부터 냥은 어디에도 보이지 않는다
 return shut?'<label class="off" data-nyang-row><input type="radio" name="pk-mode" value="nyang" disabled> 냥으로 <span class="pk-help">키우기 시즌 2(12월 1일)부터는 냥으로 뽑을 수 없어요 — 스푼(통장)이나 누구나로 골라 주세요</span></label>'
  :'<label data-nyang-row><input type="radio" name="pk-mode" value="nyang"> 냥으로 · 한 번에 <input type="number" min="1" step="1" data-k="nyangPrice" aria-label="한 번에 드는 냥"> 냥 <span class="pk-help">DJ 키우기 냥(키우기를 켜야 해요 · 키우기 시즌 2 전까지만)</span></label>';
}

export async function render({root,api,escape=esc,head,toast=()=>{},isCurrent=()=>true,changed,saved}){
 ensureStyle();
 let [loaded,state]=await Promise.all([api('settings'),api('f/pick/state')]);
 if(!isCurrent())return;
 let revision=loaded.revision,groupRevisions=loaded.groupRevisions,dirty=false,saving=false,stopped=false,reveal=false;
 const draftS=mergeSettings(loaded.defaults?.pickSettings||{},loaded.settings?.pickSettings||{});
 draftS.mode=modeOf(draftS.mode); // 예전 'dj'(DJ만 — 뺀 방법)는 스푼으로
 // 키우기 시즌 2(12월 1일)부터 냥 판 없음(2026-11-28 — 엔진 state.nyangClosed): 저장된 냥 판은 스푼 판으로 보이고(엔진도 그렇게 읽는다) 냥 칸은 잠근다
 let nyangShut=state?.nyangClosed===true,wasNyang=nyangShut&&draftS.mode==='nyang';
 if(wasNyang)draftS.mode='spoon';
 let stored=structuredClone(draftS);const edits=unsavedEdits(changed,saved);
 root.innerHTML=(head?head('뽑기판'):'<h1>뽑기판</h1>')+`<div class="pk cg-page">
  ${headSwitchHtml('뽑기판 쓰기',false,{attrs:'data-switch="enabled"',hint:'끄면 !뽑기 명령을 받지 않고 뽑기권도 쌓이지 않아요. 판은 그대로 남아요. 누르면 바로 저장돼요.'})}
  <div id="pk-alerts" aria-live="polite"></div>
  <div id="pk-main"></div>
  ${foldHtml('⚙ 뽑는 방법',`
   <div class="pk-field"><span class="pk-label">뽑는 방법 ${tipHtml('칸은 채팅 !뽑기 13 으로만 열려요. DJ·매니저도 청취자와 같은 규칙이에요. DJ·매니저는 !뽑기권지급 닉네임 장수 로 뽑기권을 주고, !뽑기권회수 닉네임 장수 로 뺄 수 있어요.','뽑는 방법 설명')}</span><div class="pk-radios" data-mode>
    <label><input type="radio" name="pk-mode" value="spoon"> 스푼 후원으로 뽑기권 · <input type="number" min="1" step="1" data-k="price" aria-label="뽑기권 1장에 드는 스푼"> 스푼마다 1장 <span class="pk-help">남은 스푼은 다음 후원과 합쳐요</span></label>
    <label class="pk-check pk-sub" data-bank-row><input type="checkbox" data-k="bankPay"> 통장 스푼으로도 뽑기 <span class="pk-help">뽑기권이 없으면 통장 스푼을 같은 값만큼 빼고 바로 열어요(뽑기권이 있으면 뽑기권 먼저 · 통장을 꺼 두면 쓰지 않아요)</span></label>
    ${nyangRowHtml(nyangShut)}
    <label><input type="radio" name="pk-mode" value="free"> 누구나 · 한 사람 <input type="number" min="0" step="1" data-k="freePer" aria-label="한 사람이 뽑는 수"> 번 <span class="pk-help">0 이면 제한 없음</span></label>
   </div></div>
   <label class="pk-check"><input type="checkbox" data-k="announce"> 시작·끝·뽑기권 생김을 채팅에 알려요 <span class="pk-help">칸을 연 결과는 늘 알려요</span></label>
   <label class="pk-check"><input type="checkbox" data-k="album"> 추억앨범에 실시간으로 보여요 <span class="pk-help" data-album-help></span></label>
   <label class="pk-check"><input type="checkbox" data-k="showNames"> 추억앨범에 연 사람 닉네임도 보여요 <span class="pk-help">채팅·이 화면에는 늘 보여요</span></label>
   <div class="pk-row2">
    <div class="pk-field"><label for="pk-cmd">칸 열기 명령어</label><input id="pk-cmd" type="text" maxlength="20" data-k="cmd" data-cmd></div>
    <div class="pk-field"><label for="pk-bcmd">판 보기 명령어</label><input id="pk-bcmd" type="text" maxlength="20" data-k="boardCmd" data-cmd></div>
   </div>`,{key:'pick-settings',sub:'스푼(통장) · 누구나 · 추억앨범'})}
  <div class="cg-savebar" data-savebar hidden><button type="button" class="primary" data-save>저장</button><span data-status aria-live="polite"></span></div>
  ${foldHtml('청취자가 쓰는 명령어',`<div class="cg-cmds" data-cmds></div>`,{key:'pick-cmds',plain:true,open:true})}
  ${foldHtml('지난 판',`<div data-hist></div>`,{key:'pick-hist',plain:true})}
 </div>`;
 wireCalm(root);headTip(root,'칸 수(9~100)와 상품을 정해 판을 만들고 [시작]을 누르면 당첨 자리를 섞어요. 청취자는 !뽑기 13 처럼 번호를 골라 열어요. 방송이 끝나도 판은 그대로 남아 다음 방송에서 이어져요. 추억앨범이 이어진 먼치킨이면 앨범에도 실시간으로 보여요.');
 const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
 dockSwitch(root,$('[data-switch="enabled"]')?.closest('.jf-switch'));
 bindResume($('.pk'),{api,toast,after:()=>poll()});
 const get=path=>path.split('.').reduce((o,k)=>o?.[k],draftS);
 const bar=$('[data-savebar]'),status=(text,busy=false)=>saveBarStatus(bar,text,{dirty,busy});
 const touch=()=>{dirty=true;edits.mark('settings');status('저장하지 않은 변경이 있어요.');paintCmds();};

 // ── ⚙ 뽑는 방법(저장 줄) ──
 for(const input of $$('[data-k]')){
  const path=input.dataset.k,value=get(path);
  if(input.type==='checkbox')input.checked=value!==false;else input.value=value??'';
  input.addEventListener(input.type==='checkbox'?'change':'input',()=>{
   if(input.type==='checkbox')setPath(draftS,path,input.checked);
   else if(input.type==='number')setPath(draftS,path,input.value===''?undefined:Number(input.value));
   else setPath(draftS,path,input.value.trim()||undefined);
   touch();
  });
 }
 // 통장 스푼으로도 뽑기는 스푼 판에서만(다른 방법을 고르면 흐리게 — 값은 그대로 둔다)
 const paintMode=()=>{for(const r of $$('[name="pk-mode"]'))r.checked=r.value===draftS.mode;$('[data-bank-row]')?.classList.toggle('off',draftS.mode!=='spoon');};
 paintMode();
 for(const r of $$('[name="pk-mode"]'))r.addEventListener('change',()=>{draftS.mode=r.value;paintMode();touch();paintMain(true);});
 function paintCmds(){$('[data-cmds]').innerHTML=commandsHtml(draftS,escape);}
 function paintSwitch(){for(const b of $$('[data-switch]'))paintHeadSwitch(b,stored.enabled===true);}
 paintCmds();paintSwitch();dirty=false;
 async function saveSettings(){
  if(saving)return false;
  for(const [k,label,min] of [['price','뽑기권 1장에 드는 스푼',1],['nyangPrice','한 번에 드는 냥',1],['freePer','한 사람이 뽑는 수',0]])if(!(Number.isInteger(draftS[k])&&draftS[k]>=min)){toast(`${label}를 ${min} 이상의 정수로 적어 주세요.`);return false;}
  saving=true;status('저장하고 있어요.',true);const sent=structuredClone(draftS);
  try{
   const r=await api('settings',{revision,groupRevisions,changes:{pickSettings:sent}});revision=r.revision;groupRevisions=r.groupRevisions;stored=structuredClone(sent);
   if(JSON.stringify(draftS)===JSON.stringify(sent)){dirty=false;edits.clear('settings');status('저장했어요.');}else status('저장했어요. 그 뒤에 고친 것은 아직 저장하지 않았어요.');
   paintSwitch();try{state=await api('f/pick/state'+(reveal?'?reveal=1':''));}catch{}paintAll();return true;
  }catch(e){status('저장하지 못했어요.');toast(e.message);return false;}
  finally{saving=false;}
 }
 async function saveSwitch(button){
  if(saving)return;saving=true;button.disabled=true;
  const on=stored.enabled!==true,next={...structuredClone(stored),enabled:on};
  try{const r=await api('settings',{revision,groupRevisions,changes:{pickSettings:next}});revision=r.revision;groupRevisions=r.groupRevisions;stored=next;draftS.enabled=on;toast(on?'뽑기판을 켰어요.':'뽑기판을 껐어요. 판은 그대로 남아요.');}
  catch(e){toast(e.message);}
  finally{saving=false;button.disabled=false;paintSwitch();}
  try{state=await api('f/pick/state'+(reveal?'?reveal=1':''));}catch{}paintAll();
 }
 $('[data-save]').addEventListener('click',()=>void saveSettings());
 for(const b of $$('[data-switch]'))b.addEventListener('click',()=>void saveSwitch(b));

 // ── 판 만들기(시작 전) ──
 let draft=null,draftKey='',pickers=[];
 const fromBoard=b=>b?{title:b.title,cells:b.cells,blank:b.blank,prizes:(b.prizes||[]).map(p=>({id:p.id,name:p.name,count:p.count,reward:p.reward}))}:structuredClone({...DRAFT_DEFAULT,prizes:DRAFT_DEFAULT.prizes.map(p=>({...p,reward:{kind:'none'}}))});
 const boardKey=()=>{const b=state.board;return b?`${b.id}:${b.state}`:'none';};
 function builderHtml(b){
  return`<section class="pk-card" aria-label="판 만들기"><div class="pk-head"><div><span class="pk-pill done">${b?'시작 전':'새 판'}</span><h2>판 만들기</h2><p class="pk-sub">칸 수와 상품을 정하고 [시작]을 누르면 당첨 자리를 섞어요. 상품마다 보상을 고르면 그 칸을 연 사람에게 바로 줘요.</p></div>
   <div class="pk-actions">${b?'<button type="button" class="pk-danger" data-remove>판 지우기</button>':''}</div></div>
   <div class="pk-row3">
    <label class="pk-field"><span>판 이름</span><input type="text" maxlength="${TITLE_MAX}" data-b="title"></label>
    <label class="pk-field"><span>칸 수 <span class="pk-help">${CELLS_MIN}~${CELLS_MAX}</span></span><input type="number" min="${CELLS_MIN}" max="${CELLS_MAX}" step="1" data-b="cells"></label>
    <label class="pk-field"><span>꽝 글자</span><input type="text" maxlength="${BLANK_MAX}" data-b="blank"></label>
   </div>
   <div class="pk-prizes" data-prizes></div>
   <div class="pk-actions" style="margin-top:10px"><button type="button" data-add-prize>＋ 상품 더하기</button></div>
   <p class="pk-sum" data-sum></p>
   <div class="pk-wrap" data-preview></div>
   <div class="pk-actions" style="margin-top:14px"><button type="button" class="primary pk-big" data-start>시작</button><button type="button" data-save-board>판 저장</button><span class="pk-help" data-start-note></span></div>
  </section>`;
 }
 function paintPrizes(){
  const box=$('[data-prizes]');if(!box)return;pickers=[];box.replaceChildren();
  draft.prizes.forEach((p,i)=>{
   const row=document.createElement('div');row.className='pk-prize';row.dataset.i=String(i);
   row.innerHTML=`<input type="text" maxlength="${PRIZE_NAME_MAX}" placeholder="상품 이름 (예: 1등)" aria-label="${i+1}번째 상품 이름" data-p="name"><label class="pk-field" style="grid-template-columns:auto 1fr;align-items:center;gap:6px"><span class="pk-help">칸</span><input type="number" min="1" step="1" aria-label="${i+1}번째 상품 칸 수" data-p="count"></label><div data-reward></div><button type="button" class="pk-del" data-del="${i}" aria-label="${i+1}번째 상품 빼기" title="이 상품 빼기">✕</button>`;
   const name=row.querySelector('[data-p="name"]'),count=row.querySelector('[data-p="count"]');name.value=p.name||'';count.value=p.count??'';
   name.addEventListener('input',()=>{p.name=name.value;boardTouched();});
   count.addEventListener('input',()=>{p.count=count.value===''?'':Number(count.value);boardTouched();});
   const picker=rewardPicker({storageKey:'jun-reward-pick',initial:p.reward||{kind:'none'},customLabel:'선물 직접 적기 (DJ가 전달)'});
   picker.el.addEventListener('input',()=>{const sel=picker.el.querySelector('.rp-roulette select'),ok=!!sel&&[...sel.options].some(o=>'ticket' in o.dataset);p.reward=pickerReward(picker.value(),{want:sel?.dataset.want||'',loaded:ok});boardTouched();});
   row.querySelector('[data-reward]').append(picker.el);pickers.push(picker);box.append(row);
  });
  if(!draft.prizes.length)box.innerHTML='<p class="pk-empty">상품이 없어요. 모두 꽝인 판이에요 — ＋ 상품 더하기로 넣어 주세요.</p>';
  const add=$('[data-add-prize]');if(add)add.disabled=draft.prizes.length>=PRIZES_MAX;
 }
 function paintDraft(){
  const sum=draftSummary(draft),el=$('[data-sum]');
  if(el){el.textContent=sum.total>sum.cells?`당첨 칸(${n(sum.total)})이 전체 칸(${n(sum.cells)})보다 많아요`:!sum.ok?`칸 수는 ${CELLS_MIN}~${CELLS_MAX} 사이로 정해 주세요`:sum.text;el.classList.toggle('bad',!sum.ok);}
  const pv=$('[data-preview]');if(pv&&sum.cells>=CELLS_MIN&&sum.cells<=CELLS_MAX)morph(pv,gridHtml({cells:sum.cells,blank:draft.blank},{preview:true,escape}));
  const note=$('[data-start-note]');if(note)note.textContent=stored.enabled!==true?'뽑기판을 켜야 시작할 수 있어요(오른쪽 위).':!state.running?'봇이 쉬는 동안 시작하면 봇이 방송에서 켜질 때 시작 안내를 채팅에 알려요.':draftS.mode==='nyang'&&!state.nyangOk?'냥으로 뽑으려면 키우기를 켜 주세요.':'';
 }
 let boardDirty=false;
 const boardTouched=()=>{boardDirty=true;edits.mark('board');paintDraft();};
 function draftBody(){return{title:String(draft.title||'').trim(),cells:Number(draft.cells),blank:String(draft.blank||'').trim(),prizes:draft.prizes.map(p=>({...(p.id?{id:p.id}:{}),name:String(p.name||'').trim(),count:Number(p.count),reward:p.reward||{kind:'none'}}))};}
 function checkDraft(){
  const d=draftBody();
  if(chars(d.title)>TITLE_MAX)return`판 이름은 ${TITLE_MAX}자까지 적어 주세요.`;
  if(!Number.isInteger(d.cells)||d.cells<CELLS_MIN||d.cells>CELLS_MAX)return`칸 수는 ${CELLS_MIN}~${CELLS_MAX} 사이로 정해 주세요.`;
  for(const [i,p]of d.prizes.entries()){if(!p.name)return`${i+1}번째 상품 이름을 적어 주세요.`;if(!Number.isInteger(p.count)||p.count<1)return`${i+1}번째 상품의 칸 수를 1 이상으로 적어 주세요.`;}
  const sum=draftSummary(d);if(sum.total>d.cells)return`당첨 칸(${n(sum.total)})이 전체 칸(${n(d.cells)})보다 많아요.`;
  return'';
 }
 async function saveBoard(){
  const bad=checkDraft();if(bad){toast(bad);return false;}
  try{state=await api('f/pick/save',{board:draftBody()});boardDirty=false;edits.clear('board');draftKey=boardKey();return true;}
  catch(e){toast(e.message);return false;}
 }
 function wireBuilder(){
  for(const input of $$('[data-b]')){
   const k=input.dataset.b;input.value=draft[k]??'';
   input.addEventListener('input',()=>{draft[k]=input.type==='number'?(input.value===''?'':Number(input.value)):input.value;boardTouched();});
  }
  paintPrizes();paintDraft();
  $('[data-add-prize]')?.addEventListener('click',()=>{if(draft.prizes.length>=PRIZES_MAX)return;draft.prizes.push({name:'',count:1,reward:{kind:'none'}});paintPrizes();boardTouched();root.querySelector('.pk-prize:last-child [data-p="name"]')?.focus();});
  $('[data-prizes]')?.addEventListener('click',e=>{const b=e.target?.closest?.('[data-del]');if(!b)return;draft.prizes.splice(Number(b.dataset.del),1);paintPrizes();boardTouched();});
  $('[data-save-board]')?.addEventListener('click',async e=>{const b=e.currentTarget;b.disabled=true;try{if(await saveBoard()){toast('판을 저장했어요.');paintAll(true);}}finally{b.disabled=false;}});
  $('[data-start]')?.addEventListener('click',async e=>{
   const b=e.currentTarget;b.disabled=true;
   try{
    if(dirty&&!await saveSettings())return;
    if((boardDirty||!state.board)&&!await saveBoard())return;
    const r=await api('f/pick/start',{});state=r;reveal=false;
    toast(r.said===false&&stored.announce!==false?'뽑기판을 시작했어요. 봇이 쉬고 있어 봇이 방송에서 켜지면 채팅에 알려요.':'뽑기판을 시작했어요.');
    paintAll(true);
   }catch(err){toast(err.message);}finally{b.disabled=false;}
  });
  $('[data-remove]')?.addEventListener('click',()=>void removeBoard());
 }
 async function removeBoard(){
  if(!await confirmBox('이 뽑기판을 지울까요?\n연 칸·뽑기권 기록도 함께 지워져요. 추억앨범에 보이던 판도 내려가요.','지우기'))return;
  try{state=await api('f/pick/remove',{});boardDirty=false;edits.clear('board');draft=null;toast('뽑기판을 지웠어요.');paintAll(true);}catch(e){toast(e.message);}
 }

 // ── 진행 중·끝난 판 ──
 function liveHtml(b){
  const live=b.state==='live';
  return`<section class="pk-card" aria-label="${live?'진행 중인 뽑기판':'끝난 뽑기판'}"><div class="pk-head"><div><span class="pk-pill${live?'':' done'}">${live?'진행 중':'끝남'}</span><h2 data-i="title"></h2><p class="pk-sub" data-i="meta"></p></div>
   <div class="pk-actions">${live?`<button type="button" data-reveal aria-pressed="false" title="이 화면에만 보여요(채팅·송출·추억앨범에는 안 가요)">당첨 자리 보기</button><button type="button" data-announce>채팅에 알리기</button><button type="button" data-shuffle>다시 섞기</button><button type="button" class="pk-danger" data-end>끝내기</button>`
    :`<button type="button" class="primary" data-new>새 판</button><button type="button" class="pk-danger" data-remove>판 지우기</button>`}</div></div>
   ${live?'<p class="pk-air" data-i="air" hidden></p>':''}
   <div class="pk-chips" data-i="chips"></div>
   <div class="pk-cols2"><div><div class="pk-wrap" data-grid></div>${live?`<p class="pk-help" style="margin:8px 0 0">칸은 채팅 ${escape(stored.cmd||'!뽑기')} 13 으로 열려요.</p>`:''}</div>
    <div><h3>뽑기권 가진 사람</h3><ul class="pk-list" data-tickets></ul></div></div>
   <p class="pk-album" data-i="album"></p>
  </section>`;
 }
 function wireLive(){
  $('[data-reveal]')?.addEventListener('click',async e=>{reveal=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',String(reveal));try{state=await api('f/pick/state'+(reveal?'?reveal=1':''));}catch{}paintLiveInfo();});
  $('[data-announce]')?.addEventListener('click',async e=>{const b=e.currentTarget;b.disabled=true;try{await api('f/pick/announce',{});toast('채팅에 뽑기판을 알렸어요.');}catch(err){toast(err.message);}finally{b.disabled=false;}});
  $('[data-shuffle]')?.addEventListener('click',async()=>{if(!await confirmBox('당첨 자리를 다시 섞을까요?\n아직 연 칸이 없을 때만 섞을 수 있어요.','다시 섞기'))return;try{state=await api('f/pick/shuffle',{});toast('당첨 자리를 다시 섞었어요.');}catch(e){toast(e.message);}try{state=await api('f/pick/state'+(reveal?'?reveal=1':''));}catch{}paintLiveInfo();});
  const end=$('[data-end]');if(end)twoStep(end,'한 번 더 누르면 끝나요',async()=>{try{state=await api('f/pick/end',{});reveal=false;toast('뽑기판을 끝냈어요.');paintAll(true);}catch(e){toast(e.message);}});
  $('[data-new]')?.addEventListener('click',async()=>{try{state=await api('f/pick/new',{});draft=null;toast('같은 칸·상품으로 새 판을 만들었어요. 고친 뒤 [시작]을 눌러 주세요.');paintAll(true);}catch(e){toast(e.message);}});
  $('[data-remove]')?.addEventListener('click',()=>void removeBoard());
 }
 function paintLiveInfo(){
  const b=state.board;if(!b||b.state==='ready')return;
  const put=(k,v)=>{const el=$(`[data-i="${k}"]`);if(el&&el.textContent!==v)el.textContent=v;};
  put('title',b.title);
  put('meta',b.state==='live'?`${n(b.cells)}칸 중 당첨 ${n(b.total)}칸 · 남은 칸 ${n(b.left)} · 남은 당첨 ${n(b.prizeLeft)} · ${b.rest?(nyangOpen()?'냥 판 · 시즌 2에서 쉬어요':'지난 시즌 판 · 쉬고 있어요'):modeText(stored)}`:`연 칸 ${n(b.openedCount)} / ${n(b.cells)} · 나온 당첨 ${n(b.won)} / ${n(b.total)}`);
  const chips=$('[data-i="chips"]');if(chips)morph(chips,(b.prizes||[]).map(p=>`<span class="${p.left?'':'gone'}" title="${escape(p.label&&p.label!=='없음'?`보상: ${p.label}`:'보상 없음')}">${escape(p.name)} ${n(p.count-p.left)}/${n(p.count)}</span>`).join('')||'<span>상품 없음 · 모두 꽝</span>');
  const grid=$('[data-grid]');if(grid)morph(grid,gridHtml(b,{reveal:reveal&&Array.isArray(b.reveal)?b.reveal:null,escape}));
  // 방송이 끝난 동안(봇이 이 방송에서 켜진 적이 없거나 방송이 끝남): 판은 그대로 남고 다음 방송에서 이어진다 · 추억앨범에서만 잠시 숨긴다
  const air=$('[data-i="air"]');if(air){const off=b.state==='live'&&state.onAir!==true;air.hidden=!off;if(off)morph(air,`<b>⏸ 방송이 끝나도 이 판은 그대로 남아요 · 다음 방송에서 이어져요</b><br>봇이 다음 방송에서 켜지면 채팅에 "지난 방송에서 이어지는 뽑기판"을 한 번 알려요${state.albumLinked&&stored.album!==false?' · 추억앨범에서는 그때까지 잠시 숨겨요':''}.`);}
  const rv=$('[data-reveal]');if(rv)rv.setAttribute('aria-pressed',String(reveal));
  const sh=$('[data-shuffle]');if(sh)sh.disabled=!b.canShuffle;
  const an=$('[data-announce]');if(an)an.disabled=b.rest===true;
  const tk=$('[data-tickets]');
  if(tk){const rows=(b.tickets||[]).filter(t=>t.have>0||t.used>0).slice(0,60);
   morph(tk,rows.length?rows.map(t=>`<li><span>${escape(t.name||'청취자')}</span><small>${stored.mode==='spoon'?`뽑기권 ${n(t.have)}장 · ${n(t.spoon)}스푼${t.bank?` · 통장 ${n(t.bank)}스푼`:''}${t.granted?` · 받은 ${n(t.granted)}장`:''}`:`${n(t.used)}번 뽑음${t.have?` · 뽑기권 ${n(t.have)}장`:''}`}</small></li>`).join(''):`<li class="pk-empty" style="background:none">${stored.mode==='spoon'?`아직 없어요. ${n(stored.price)}스푼마다 1장씩 생겨요.`:'아직 없어요.'}</li>`);}
  const al=$('[data-i="album"]');if(al){const a=state.album;al.textContent=a?`📚 ${a.name}${a.host?` (${a.host})`:''} · ${a.text||(a.on?'판이 바뀌면 곧 보여요':'추억앨범에 보내지 않아요')}`:'';al.hidden=!a;}
 }
 // ── 그리기 ──
 function paintAlerts(){
  const box=$('#pk-alerts'),notes=[];
  if(stored.enabled!==true)notes.push('<div class="pk-note">뽑기판이 꺼져 있어요. 오른쪽 위 "뽑기판 쓰기"를 켜 주세요.</div>');
  // 방송 중인데 봇이 쉬는 때만(방송이 끝난 동안은 판 카드의 "다음 방송에서 이어져요"가 알린다)
  else if(!state.running&&state.onAir===true&&state.board?.state==='live'){const rest=restNote();notes.push(`<div class="pk-note jf-rest"><span>${escape(rest.text)} 봇이 켜져 있을 때 청취자가 열 수 있어요.</span>${rest.resume?RESUME_HTML:''}</div>`);}
  // 시즌 2 전에 냥으로 연 판이 쉬는 중(엔진 state.restText — 2026-11-28 보통 1): 조용히 통장 판으로 바뀌지 않는다
  if(state.restText)notes.push(`<div class="pk-note warn"><b>${escape(state.restText)}</b><br><span class="pk-help">${nyangOpen()?'시즌 2 전에 냥으로 연':'지난 시즌에 연'} 판이라 !뽑기 를 받지 않아요(통장 스푼도 빼지 않아요). 연 칸·준 보상은 그대로예요. [끝내기] 뒤 [새 판]을 만들어 시작하면 통장 판이 돼요.</span></div>`);
  else if(nyangOpen()&&wasNyang&&stored.mode==='spoon')notes.push('<div class="pk-note">키우기 시즌 2(12월 1일)부터 냥으로 뽑기는 없어졌어요. 새 판은 스푼(뽑기권·통장)으로 뽑아요.</div>');
  if(nyangOpen()&&stored.mode==='nyang'&&!state.nyangOk)notes.push('<div class="pk-note warn">냥으로 뽑는 판이에요. DJ 키우기가 꺼져 있거나 다음 시즌을 준비하는 중이라 지금은 냥을 받을 수 없어요.</div>');
  for(const e of state.rewardErrors||[])notes.push(`<div class="pk-note warn">${e.manual?'보상을 직접 챙겨 주세요':'보상을 주지 못했어요'} · ${n(e.n)}번 칸 <b>${escape(e.prize)}</b> · <b>${escape(e.nickname)}</b>님 · ${escape(e.reward)}<br><span class="pk-help">${escape(e.error)}</span></div>`);
  morph(box,notes.join(''));
 }
 function paintHist(){
  const h=state.history||[],box=$('[data-hist]');if(!box)return;
  morph(box,h.length?`<ul class="pk-hist">${h.slice(0,10).map(x=>`<li>${escape(new Date(x.at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))} · ${n(x.cells)}칸 · 연 칸 ${n(x.opened)} · 당첨 ${n(x.won)}/${n(x.prizes)}${x.reason==='removed'?' · 지움':''}</li>`).join('')}</ul>`:'<p class="pk-empty">아직 끝난 판이 없어요.</p>');
 }
 let mainKey='';
 function paintMain(force=false){
  const box=$('#pk-main'),b=state.board,key=boardKey();
  const building=!b||b.state==='ready';
  if(building){
   // 고치는 중인 판은 2초마다 새로 읽어도 덮어쓰지 않는다(판이 바뀌었을 때만 — 지움·새 판·채팅으로 시작 등 — 새로)
   if(!draft||draftKey!==key){draft=fromBoard(b);draftKey=key;if(boardDirty){boardDirty=false;edits.clear('board');}}
   else if(force&&!boardDirty)draft=fromBoard(b);
   if(mainKey!=='build:'+key||force){mainKey='build:'+key;box.innerHTML=builderHtml(b);wireBuilder();}
   else paintDraft();
  }else{
   if(mainKey!=='live:'+key){mainKey='live:'+key;box.innerHTML=liveHtml(b);wireLive();}
   paintLiveInfo();
  }
  const help=$('[data-album-help]');if(help)help.textContent=state.albumLinked?'':'추억앨범이 이어진 먼치킨에서만 보여요';
 }
 // 0시를 지나 시즌 2 가 열리면(엔진 nyangClosed — 화면을 연 뒤에) 냥 칸을 잠그고 냥 판을 스푼으로 보인다(2026-11-28 검토 작음 5 — 화면을 다시 열지 않아도)
 function syncShut(){
  if(!(state?.nyangClosed===true&&!nyangShut))return;
  nyangShut=true;const row=$('[data-nyang-row]');if(row)row.outerHTML=nyangRowHtml(true);
  if(draftS.mode==='nyang'){wasNyang=true;draftS.mode='spoon';}if(stored.mode==='nyang'){wasNyang=true;stored.mode='spoon';}
  paintMode();paintCmds();
 }
 function paintAll(force=false){if(stopped||!root.isConnected)return;syncShut();paintAlerts();paintMain(force);paintHist();}
 paintAll(true);

 const poll=async()=>{if(stopped)return;if(!isCurrent()||!root.isConnected){cleanup();return;}if(document.hidden)return;/* 2026-11-14: '대신 열기'를 뺄 때 남은 opening 이 2초마다 ReferenceError(오류 보고 6대·1,795번) → 화면이 저절로 안 바뀌던 것 */try{const next=await api('f/pick/state'+(reveal?'?reveal=1':''));if(!stopped&&isCurrent()){state=next;paintAll();}}catch{}};
 const timer=setInterval(()=>void poll(),2000);
 const onVisible=()=>{if(!document.hidden)void poll();};document.addEventListener('visibilitychange',onVisible);
 function cleanup(){if(stopped)return;stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);}
 return cleanup;
}
