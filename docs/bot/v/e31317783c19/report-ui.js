import {badge} from './plan-ui.js';
// 방송 요약 리포트 화면(방송 관리 창). 짧은 편지 → 큰 숫자 4개 → 막대 목록 → 자세히(흐름·사람별 표·정확도).
// 이름이 든 칸은 DJ만 보는 화면이다. 그림·파일 내보내기는 없다. 방송 중인 리포트만 30초마다(화면이 보일 때) 다시 불러온다.
// 2026-10-08 스푼 다섯 번째 답변: 손님 구분(처음·오랜만·단골)과 머문 시간(사람마다·몇 분 있다 나갔나·보통 머문 시간)은 보여 주지 않는다.
// ctx = {root,api,escape,num,head,toast,isCurrent,navigate,openListenerCard}
import {recordBar} from './plus-records.js';
import {savedText,onPhone} from './where-saved.js';
const STYLE_ID='report-ui-style';
const REFRESH_MS=30000,FLOW_STEP=5*60000,SERIES_STEP=10*60000;
const MODE_TEXT={open:'스푼 API 봇으로 셌어요.',web:'스푼 웹 화면으로 셌어요.',phone:'휴대폰 방송 봇으로 셌어요.'};
// 알림 띠·늘고 준 색은 상황판과 같은 곳(board.css 의 --jb-… 토큰, 어두운 화면 값 포함)에서 가져온다.
const CSS=`
.rp{font-size:15px;color:var(--ink);container:rp/inline-size}
.rp .panel{margin-bottom:14px;min-width:0}
.rp-top{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:14px}
.rp-top label{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-weight:700;font-size:15px;min-width:0}
.rp-top select{min-height:42px!important;font-size:15px!important;max-width:min(100%,520px)}
.rp-btn{min-height:42px;padding:9px 16px;font-size:15px;font-weight:700;border-radius:11px;border-width:1px;border-style:solid;cursor:pointer;white-space:nowrap}
.rp-btn:not(.primary){border-color:var(--line);background:var(--soft);color:var(--ink)}
.rp-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 12px}
.rp-head h2{margin:0;font-size:20px;font-weight:800}
.rp-head small{font-size:15px;color:var(--muted);font-weight:500}
.rp-big{font-size:19px;line-height:1.75;margin:12px 0 0;max-width:820px}
.rp-big b{color:var(--accent)}
.rp-nums{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:18px}
@container rp (max-width:760px){.rp-nums{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container rp (max-width:340px){.rp-nums{grid-template-columns:minmax(0,1fr)}}
.rp-nums>div{background:var(--soft);border-radius:14px;padding:14px 16px;min-width:0;container-type:inline-size}
.rp-nums b{display:flex;flex-wrap:wrap;align-items:baseline;column-gap:3px;font-size:40px;font-size:clamp(24px,20cqi,40px);font-weight:800;line-height:1.1;letter-spacing:-.02em;font-variant-numeric:tabular-nums;overflow-wrap:normal;word-break:keep-all}
.rp-nums b small{font-size:18px;font-size:clamp(14px,.45em,18px);font-weight:700;color:var(--muted);letter-spacing:0}
.rp-nums>div>span{display:block;font-size:15px;color:var(--muted);margin-top:4px}
.rp-nums em{display:block;font-style:normal;font-size:15px;color:var(--muted);margin-top:2px}
.rp-up{color:var(--jb-good);font-weight:700}.rp-down{color:var(--jb-alert-ink);font-weight:700}
.rp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}
.rp-stk{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;padding:0;list-style:none}
.rp-stk li{display:flex;align-items:center;gap:8px;padding:6px 12px 6px 6px;border-radius:12px;background:var(--soft);font-size:14px}
.rp-stk img,.rp-stk .rp-stk-ph{width:36px;height:36px;object-fit:contain;border-radius:8px}
.rp-stk .rp-stk-ph{display:grid;place-items:center;background:var(--surface);font-size:11px;color:var(--muted)}
.rp-stk b{font-weight:800}.rp-stk em{font-style:normal;font-size:11px;font-weight:800;color:var(--accent)}
@media(max-width:900px){.rp-grid{grid-template-columns:minmax(0,1fr)}}
.rp .rp-h{font-size:18px;font-weight:800;margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.rp-sub{font-size:15px;color:var(--muted);margin:10px 0 0;line-height:1.6}
.rp-only{font-size:14px;font-weight:700;border-radius:999px;padding:2px 10px;background:var(--blue-soft);color:var(--accent)}
.rp-bars{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:10px}
.rp-bars li{display:grid;grid-template-columns:minmax(92px,140px) minmax(0,1fr) 64px;gap:12px;align-items:center;font-size:16px}
.rp-track{height:16px;background:var(--soft);border-radius:999px;overflow:hidden}
.rp-track span{display:block;height:100%;background:var(--accent);border-radius:999px}
.rp-bars em{font-style:normal;font-weight:700;text-align:right;font-variant-numeric:tabular-nums}
.rp-pill{display:inline-flex;align-items:center;font-size:14px;font-weight:700;border-radius:999px;padding:2px 10px;white-space:nowrap}
.rp-p-unknown{background:var(--soft);color:var(--muted)}.rp-p-live{background:var(--jb-alert);color:var(--jb-alert-ink)}
.rp-list{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:2px}
.rp-list li{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px 12px;padding:9px 0;border-bottom:1px solid var(--line);font-size:16px}
.rp-list li:last-child{border-bottom:0}
.rp-name{font-weight:700;font-size:17px;display:inline-flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0;overflow-wrap:anywhere}
button.rp-name{border:0!important;background:transparent!important;padding:0;color:inherit;cursor:pointer;text-align:left;min-height:0}
button.rp-name:hover{color:var(--accent)}
.rp-val{color:var(--muted);font-size:15px;white-space:nowrap;font-variant-numeric:tabular-nums}
.rp-empty{color:var(--muted);font-size:15px;padding:8px 0}
.rp-more>summary{cursor:pointer;font-size:17px;font-weight:800;padding:2px 0}
.rp-more[open]>summary{margin-bottom:12px}
.rp-more h3{font-size:16px;font-weight:800;margin:18px 0 0}
.rp-cols{display:flex;align-items:flex-end;gap:1px;height:110px;border-bottom:1px solid var(--line);margin-top:8px}
.rp-cols span{flex:1 1 0;min-width:0;background:var(--accent);border-radius:3px 3px 0 0}
.rp-cols.out{align-items:flex-start;border-bottom:0;border-top:1px solid var(--line);height:70px;margin-top:0}
.rp-cols.out span{background:var(--muted);opacity:.6;border-radius:0 0 3px 3px}
.rp-axis{display:flex;justify-content:space-between;gap:8px;font-size:14px;color:var(--muted);margin-top:4px;font-variant-numeric:tabular-nums}
.rp-key{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:14px;color:var(--muted);margin-top:6px}
.rp-key i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;background:var(--accent);vertical-align:-1px}.rp-key i.out{background:var(--muted);opacity:.6}
.rp-line{width:100%;height:140px;display:block;margin-top:8px}
.rp-line path.area{fill:var(--blue-soft);stroke:none}.rp-line path.stroke{fill:none;stroke:var(--accent);stroke-width:2.5;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.rp-three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
@media(max-width:900px){.rp-three{grid-template-columns:minmax(0,1fr)}}
.rp-table{overflow:auto;max-width:100%;border:1px solid var(--line);border-radius:12px;margin-top:10px;max-height:540px;overscroll-behavior:contain}
.rp details.rp-more{overflow:hidden}
.rp-table table{width:100%;border-collapse:collapse;font-size:15px}
.rp-table th{position:sticky;top:0;background:var(--soft);color:var(--muted);font-size:14px;text-align:left;padding:9px 10px;white-space:nowrap}
.rp-table td{padding:8px 10px;border-top:1px solid var(--line);white-space:nowrap}
.rp-table .n{text-align:right;font-variant-numeric:tabular-nums}
.rp-acc{margin:8px 0 0;padding-left:1.2em;line-height:1.75;font-size:15px}
.rp-keep{font-size:15px;color:var(--muted);margin:4px 2px 24px;line-height:1.6}
.rp-confirm{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin-top:12px;padding:12px 14px;background:var(--soft);border-radius:12px;font-size:15px}
.rp-banner{background:var(--jb-alert);color:var(--jb-alert-ink);border-radius:12px;padding:10px 14px;font-size:15px;margin-top:12px}
@media(max-width:520px){.rp-bars li{grid-template-columns:84px minmax(0,1fr) 52px;gap:8px}.rp-big{font-size:17px}}
`;
function style(){
 if(typeof document==='undefined')return;
 // 색 토큰(board.css)은 상황판 화면과 같은 link(id jb-css)로 한 번만 붙인다
 if(!document.getElementById('jb-css')){const l=document.createElement('link');l.id='jb-css';l.rel='stylesheet';l.href='/bot/v/e31317783c19/board.css';document.head.append(l);}
 if(document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);
}

// ── 글로 바꾸기(화면 없이 시험할 수 있게 따로 둔다) ──
const n0=v=>Number.isFinite(Number(v))?Number(v):0;
// 센 값이 있는가(null·비움은 "모름" — 프로그램을 다시 켠 뒤의 지난 방송은 끝까지·나간 사람 수를 모른다)
const known=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v));
const comma=v=>Math.round(n0(v)).toLocaleString('ko-KR');
export function durationText(ms){const m=Math.floor(n0(ms)/60000);if(m<1)return'1분 미만';const h=Math.floor(m/60),r=m%60;return h?(r?`${h}시간 ${r}분`:`${h}시간`):`${m}분`;}
export function hhmm(at){if(!Number.isFinite(at))return'';const d=new Date(at);return`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;}
export function dateText(at){if(!Number.isFinite(at))return'';const d=new Date(at);return`${d.getMonth()+1}월 ${d.getDate()}일(${'일월화수목금토'[d.getDay()]})`;}
// 맨 위 편지: 숫자만 넣는다(이름 없음)
export function letterHtml(r,{live=false}={}){
 if(!r||!n0(r.visitors))return live?'아직 기록된 청취자가 없어요. 청취자 목록을 받으면 여기에 채워져요.':'이 방송에는 기록된 청취자가 없어요.';
 const parts=[],peak=n0(r.peak?.count);
 const came=`${live?'지금까지':'이번 방송에는'} <b>${comma(r.visitors)}명</b>이 다녀갔`;
 parts.push(peak?`${came}고, 가장 많을 때는 <b>${comma(peak)}명</b>이 함께 들었어요.`:`${came}어요.`);
 if(live&&Number.isFinite(r.listenersNow))parts.push(`지금 <b>${comma(r.listenersNow)}명</b>이 듣고 있어요.`);
 else if(!live&&known(r.untilEnd))parts.push(`끝까지 함께한 사람은 <b>${comma(r.untilEnd)}명</b>이에요.`);
 const like=r.series?.like||[],paid=r.series?.paidHeart||[],hearts=like.map((v,i)=>n0(v)+n0(paid[i]));
 const top=hearts.reduce((best,v,i)=>v>best.v?{v,i}:best,{v:0,i:-1});
 if(top.i>=0&&hearts.filter(v=>v>0).length>1)parts.push(`하트는 ${hhmm(n0(r.series.from)+top.i*n0(r.series.step))}부터 10분 동안 가장 많이(${comma(top.v)}개) 왔어요.`);
 return parts.join(' ');
}
// 지난 평균과 비교한 방향: 1 위, -1 아래, 0 비슷(차이가 3% 안이거나 min 보다 작을 때. 시간은 1분 = 60000)
export function compareDir(value,avg,{min=0.5}={}){
 if(!Number.isFinite(avg)||!Number.isFinite(value))return null;
 const d=value-avg;if(Math.abs(d)<=Math.max(Math.abs(avg)*0.03,0.5)||Math.abs(d)<min)return 0;return d>0?1:-1;
}
// 지난 평균과 비교한 짧은 글(▲▼). 비슷하면 "비슷해요".
export function compareHint(value,avg,fmt=comma,opts={}){
 const dir=compareDir(value,avg,opts);if(dir===null)return'';
 if(!dir)return`비슷해요 · 평균 ${fmt(avg)}`;
 return`<span class="${dir>0?'rp-up':'rp-down'}">${dir>0?'▲':'▼'} ${fmt(Math.abs(value-avg))}</span> · 평균 ${fmt(avg)}`;
}
const TIME_MIN={min:60000};
// 정확도 한 줄: 청취자 목록을 받은 정도는 봇이 켜져 있던 동안을 기준으로 적는다(봇을 늦게 켠 것은 따로 적는다 — "방송의 100%"라고 하지 않는다)
export function coverageText(a){const p=Math.round(n0(a?.coverage)*100);return p>=100?'봇이 켜져 있던 동안 청취자 목록을 빠짐없이 받았어요.':`봇이 켜져 있던 동안 청취자 목록을 ${p}% 받았어요.`;}
// 막대 칸이 너무 많으면 묶는다(최대 72칸)
export function squeeze(values,step,max=72){const list=Array.isArray(values)?values:[];if(list.length<=max)return{values:list,step};const k=Math.ceil(list.length/max),out=[];for(let i=0;i<list.length;i+=k){const part=list.slice(i,i+k).filter(v=>v!==null&&v!==undefined);out.push(part.length?part.reduce((a,b)=>a+n0(b),0):null);}return{values:out,step:step*k};}

// ── 화면 ──
export async function render({plan,preview,broadcastBusy,root,api,escape,num=comma,head,toast,isCurrent=()=>true,openListenerCard}){
 style();
 const e=v=>escape(v),open=new Set(),state={list:null,live:null,view:null,timer:null,alive:true,load:0};
 root.innerHTML=(head?head('방송 요약 리포트',onPhone()?savedText('방송이 끝나면 저절로 만들어져요. 모든 기록은 이 PC에만 있어요.'):'방송이 끝나면 이 PC에 요약이 남아요. 채팅 원문은 서버로 보내지 않아요.'):'<h1>방송 요약 리포트</h1>')+'<div class="rp" id="rp-root"><section class="panel"><p class="muted">불러오는 중이에요.</p></section></div>';
 const box=root.querySelector('#rp-root');
 if(box.before&&typeof window!=='undefined'&&!onPhone())box.before(recordBar({api,plan,toast,selection:()=>({liveKey:state.live||root.dataset?.reportLive}),live:new URLSearchParams(location.search).has('live'),busy:()=>broadcastBusy?.()||state.list?.current!=null}));
 const current=()=>state.alive&&isCurrent()&&box.isConnected;
 const pill=(key,text)=>`<span class="rp-pill rp-p-${e(key)}">${e(text??key)}</span>`;
 const nameBtn=p=>openListenerCard?`<button type="button" class="rp-name" data-tag="${e(p.tag)}" title="청취자 카드 열기">${e(p.nickname)}</button>`:`<span class="rp-name">${e(p.nickname)}</span>`;
 const bars=rows=>{const max=Math.max(1,...rows.map(r=>n0(r.value)));return`<ul class="rp-bars">${rows.map(r=>`<li><span>${r.label}</span><span class="rp-track" aria-hidden="true"><span style="width:${Math.round(n0(r.value)/max*100)}%"></span></span><em>${num(r.value)}${r.unit??'명'}</em></li>`).join('')}</ul>`;};
 const cols=(values,{cls='',label='',tip})=>{const list=values.map(v=>v===null?0:n0(v)),max=Math.max(1,...list);return`<div class="rp-cols ${cls}" role="img" aria-label="${e(label)} 막대, 가장 많을 때 ${comma(max)}">${list.map((v,i)=>`<span style="height:${v?Math.max(3,Math.round(v/max*100)):0}%" title="${e(tip?tip(i,v):'')}"></span>`).join('')}</div>`;};
 const axis=(from,step,count)=>{if(!count)return'';const end=from+step*count,mid=from+step*Math.floor(count/2);return`<div class="rp-axis" aria-hidden="true"><span>${hhmm(from)}</span>${count>4?`<span>${hhmm(mid)}</span>`:''}<span>${hhmm(end)}</span></div>`;};
 const line=(values)=>{
  const pts=values.map((v,i)=>[i,v]).filter(([,v])=>v!==null&&v!==undefined);if(pts.length<2)return'<p class="rp-empty">청취자 수를 그릴 만큼 기록이 없어요.</p>';
  const max=Math.max(1,...pts.map(([,v])=>n0(v))),w=Math.max(1,values.length-1),x=i=>(i/w*1000).toFixed(1),y=v=>(130-n0(v)/max*120).toFixed(1);
  const d='M'+pts.map(([i,v])=>`${x(i)},${y(v)}`).join(' L');
  return`<svg class="rp-line" viewBox="0 0 1000 140" preserveAspectRatio="none" role="img" aria-label="청취자 수 흐름, 가장 많을 때 ${max}명"><path class="area" d="${d} L${x(pts.at(-1)[0])},140 L${x(pts[0][0])},140 Z"></path><path class="stroke" d="${d}"></path></svg>`;
 };
 function head2(v){
  const r=v.report,start=n0(r.startedAt),end=n0(r.endedAt||r.end);
  return`<div class="rp-head"><h2>${e(dateText(start))} 방송 리포트</h2><small>${e(hhmm(start))}~${v.live?'지금':e(hhmm(end))} · ${e(durationText(n0(r.durationMs)))}${r.title?` · ${e(r.title)}`:''}</small>${v.live?pill('live','방송 중 · 지금까지'):''}</div>`;
 }
 // 방송 중(지금까지)에는 지난 방송 전체와 견주지 않는다(방송 중에 보면 늘 적어 보여서)
 function numbers(v){
  const r=v.report,avg=v.compare?.avg||{},has=v.compare?.n>0&&!v.live,hearts=n0(r.totals?.hearts),spoon=n0(r.totals?.spoon);
  const tile=(value,unit,label,hint)=>`<div><b>${value}${unit?`<small>${unit}</small>`:''}</b><span>${label}</span>${has&&hint?`<em>${hint}</em>`:''}</div>`;
  return`<div class="rp-nums">${tile(num(r.visitors),'명','다녀간 사람',compareHint(n0(r.visitors),avg.visitors,v=>comma(v)+'명'))}${tile(num(r.totals?.chat),'개','채팅',compareHint(n0(r.totals?.chat),avg.chat))}${tile(num(hearts),'개','하트',compareHint(hearts,avg.hearts))}${tile(num(spoon),'스푼','후원',compareHint(spoon,avg.spoon))}</div>${has?`<p class="rp-sub">작은 글씨는 지난 ${v.compare.n}번 방송 평균과 비교한 값이에요.</p>`:''}`;
 }
 // 함께한 사람(숫자만): 채팅·하트·후원한 사람 수, 매니저, 끝까지 있던 사람·나간 사람 수.
 // 손님 구분·머문 시간·후원하고 금방 나간 사람·들락날락은 없다(2026-10-08).
 function whoCard(v){
  const r=v.report,x=r.extra||{},t=r.totals||{};
  // 새로 팔로우한 사람(2026-10-22 — 스푼 API 봇의 새 팔로우, 방송마다 사람마다 첫 팔로우 · 먼치킨이 매니저일 때만 센다): 센 것이 있을 때만
  const rows=[{label:'채팅한 사람',value:n0(t.chatters)},{label:'하트 보낸 사람',value:n0(t.heartPeople)},{label:'후원한 사람',value:n0(t.donors)},...(n0(t.follow)?[{label:'새로 팔로우한 사람',value:n0(t.follow)}]:[])];
  const extras=[x.managers?`매니저 ${num(x.managers)}명`:'',known(r.untilEnd)?`${v.live?'지금 있는 사람':'끝까지 함께한 사람'} ${num(r.untilEnd)}명`:'',!v.live&&known(r.left)?`중간에 나간 사람 ${num(r.left)}명`:''].filter(Boolean).join(' · ');
  return`<section class="panel"><h2 class="rp-h">함께한 사람</h2>${rows.some(x=>x.value)?bars(rows):'<p class="rp-empty">아직 없어요.</p>'}${extras?`<p class="rp-sub">${extras}</p>`:''}</section>`;
 }
 const comparePreview='<section class="panel plan-compare"><button type="button" data-compare>지난 방송과 비교하기'+(globalThis.document?.body?.classList?.contains('bot-new')?badge():' · PLUS')+'</button></section>';
 box.addEventListener?.('click',ev=>{if(ev.target.closest?.('[data-compare]'))preview('report');});
 function compareCard(v){
  if(plan?.plus===false)return comparePreview;
  const c=v.compare||{n:0},a=c.avg||{},r=v.report;
  if(v.live)return`<section class="panel"><h2 class="rp-h">지난 방송과 비교</h2><p class="rp-empty">방송이 끝나면 지난 방송과 비교해요.</p></section>`;
  if(!c.n)return`<section class="panel"><h2 class="rp-h">지난 방송과 비교</h2><p class="rp-empty">비교할 지난 방송이 아직 없어요.</p></section>`;
  const mark=(value,avg,opts)=>{const d=compareDir(value,avg,opts);return d>0?'<span class="rp-up">▲</span>':d<0?'<span class="rp-down">▼</span>':'';};
  const row=(label,avg,value,fmt=x=>comma(x),opts)=>Number.isFinite(avg)?`<li><span>${label}</span><span class="rp-val">평균 ${e(fmt(avg))} → 이번 ${e(fmt(value))} ${mark(value,avg,opts)}</span></li>`:'';
  return`<section class="panel"><h2 class="rp-h">지난 ${c.n}번과 비교</h2><ul class="rp-list">${row('다녀간 사람',a.visitors,n0(r.visitors),x=>comma(x)+'명')}${row('가장 많을 때',a.peak,n0(r.peak?.count),x=>comma(x)+'명')}${row('채팅',a.chat,n0(r.totals?.chat))}${row('하트',a.hearts,n0(r.totals?.hearts))}${row('후원',a.spoon,n0(r.totals?.spoon),x=>comma(x)+'스푼')}</ul></section>`;
 }
 function thanksCard(v){
  const t=v.names?.thanks;if(!t)return'';
  const list=(rows,val)=>rows.length?`<ul class="rp-list">${rows.map((p,i)=>`<li><span class="rp-name">${i+1}. ${nameBtn(p)}</span><span class="rp-val">${val(p)}</span></li>`).join('')}</ul>`:'<p class="rp-empty">없어요.</p>';
  return`<section class="panel"><div class="rp-head" style="justify-content:space-between"><h2 class="rp-h">고마운 사람 <span class="rp-only">DJ만 봐요</span></h2>${v.canAnnounce?'<button type="button" class="rp-btn" data-announce>채팅으로 순위 안내</button>':''}</div><div id="rp-confirm"></div><div class="rp-grid"><div><h3 class="rp-h" style="font-size:16px;margin-top:12px">후원</h3>${list(t.spoon,p=>`${num(p.spoon)}스푼`)}</div><div><h3 class="rp-h" style="font-size:16px;margin-top:12px">하트</h3>${list(t.heart,p=>`${num(p.hearts)}개${p.paidHeart?` · 유료 ${num(p.paidHeart)}`:''}`)}</div></div><p class="rp-sub">리포트를 그대로 밖에 올리지는 마세요. 순위 안내는 닉네임만 채팅에 올려요(금액은 빼요).</p></section>`;
 }
 function namesNote(v){
  if(v.names)return'';
  return`<section class="panel"><p class="rp-empty">${v.namesGone?'이름이 든 부분은 7일이 지나 지웠어요. 숫자만 남아 있어요.':'사람별 기록이 없어 합계만 보여 줘요.'}</p></section>`;
 }
 function flowDetails(v){
  const r=v.report,f=r.flow||{},s=r.series||{};
  const li=squeeze(f.listeners||[],n0(f.step)),io=squeeze(f.in||[],n0(f.step)),oo=squeeze(f.out||[],n0(f.step));
  const from=n0(f.from),avgOut=(f.out||[]).reduce((a,b)=>a+n0(b),0)/Math.max(1,(f.out||[]).length);
  const worst=(f.out||[]).reduce((best,v,i)=>n0(v)>best.v?{v:n0(v),i}:best,{v:0,i:-1});
  const drop=worst.i>=0&&worst.v>=3&&worst.v>=2*avgOut?`<p class="rp-sub">${e(hhmm(from+worst.i*n0(f.step)))}쯤 ${num(worst.v)}명이 나갔어요. 같은 때 일어난 일을 보여 줄 뿐 원인이라고 단정하지 않아요.</p>`:'';
  const hearts=(s.like||[]).map((v,i)=>n0(v)+n0(s.paidHeart?.[i]));
  const every=(step,base)=>step>base?`${Math.round(step/60000)}분마다`:`${Math.round(base/60000)}분마다`;
  const tipCols=(values,step,label,unit,cls)=>cols(values,{cls,label,tip:(i,v)=>`${hhmm(from+i*step)}~ ${label} ${comma(v)}${unit}`});
  const tipSeries=(values,label,unit)=>{const q=squeeze(values,n0(s.step)),start=n0(s.from);return`${cols(q.values,{label,tip:(i,v)=>`${hhmm(start+i*q.step)}~ ${label} ${comma(v)}${unit}`})}${axis(start,q.step,q.values.length)}<p class="rp-key">${every(q.step,SERIES_STEP)} · 모두 ${comma(values.reduce((a,b)=>a+n0(b),0))}${unit}</p>`;};
  return`<details class="panel rp-more" data-key="flow"${open.has('flow')?' open':''}><summary>자세히 · 방송 흐름</summary>
  <h3>청취자 수</h3>${line(li.values)}${axis(from,li.step,li.values.length)}<p class="rp-key">${every(li.step,FLOW_STEP)} 가장 많았던 수 · 가장 많을 때 ${num(r.peak?.count)}명${r.peak?.at?` (${e(hhmm(r.peak.at))})`:''}${Number.isFinite(r.avgListeners)?` · 평균 ${num(r.avgListeners)}명`:''}</p>
  <h3>들어온 사람 · 나간 사람</h3>${tipCols(io.values,io.step,'들어옴','명','')}${tipCols(oo.values,oo.step,'나감','명','out')}${axis(from,io.step,io.values.length)}<p class="rp-key"><span><i></i>들어옴 ${comma((f.in||[]).reduce((a,b)=>a+n0(b),0))}번</span><span><i class="out"></i>나감 ${comma((f.out||[]).reduce((a,b)=>a+n0(b),0))}번</span><span>${every(io.step,FLOW_STEP)}</span>${n0(r.accuracy?.baseline)?`<span>봇을 켰을 때 이미 있던 ${num(r.accuracy.baseline)}명은 들어옴에 넣지 않았어요</span>`:''}</p>${drop}
  <div class="rp-three"><div><h3>하트</h3>${tipSeries(hearts,'하트','개')}</div><div><h3>후원</h3>${tipSeries(s.spoon||[],'후원','스푼')}</div><div><h3>채팅</h3>${tipSeries(s.chat||[],'채팅','개')}</div></div>
  </details>`;
 }
 function peopleDetails(v){
  const list=v.names?.people;if(!list)return'';
  // 사람마다 채팅·하트·후원만(들어온 횟수·끝까지 있었는지는 사람마다 보여 주지 않는다 — 2026-10-08)
  const rows=list.map(p=>`<tr><td>${nameBtn(p)}${p.manager?' <span class="rp-pill rp-p-unknown">매니저</span>':''}</td><td class="n">${num(p.chat)}</td><td class="n">${num(p.hearts)}</td><td class="n">${num(p.spoon)}</td></tr>`).join('');
  return`<details class="panel rp-more" data-key="people"${open.has('people')?' open':''}><summary>자세히 · 사람별 표 <span class="rp-only">DJ만 봐요</span></summary><p class="rp-sub">후원·하트·채팅이 많은 순서예요.${v.names.total>list.length?` 전체 ${num(v.names.total)}명 중 ${num(list.length)}명까지 보여요.`:''} 이름을 누르면 청취자 카드가 열려요.</p><div class="rp-table"><table><thead><tr><th>이름</th><th class="n">채팅</th><th class="n">하트</th><th class="n">후원</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
 }
 function accuracyDetails(v){
  const r=v.report,a=r.accuracy||{},items=[];
  if(MODE_TEXT[a.mode])items.push(MODE_TEXT[a.mode]);
  if(a.presenceOk===false)items.push('청취자 목록을 받지 못해 처음 채팅·하트를 보낸 때부터 방송 끝까지로 셌어요.');
  else{items.push(coverageText(a));if(a.gaps?.length)items.push(`청취자 목록을 못 받은 때: ${a.gaps.slice(0,3).map(([x,y])=>`${hhmm(x)}~${hhmm(y)}`).join(', ')}${a.gaps.length>3?` 외 ${a.gaps.length-3}번`:''}`);}
  if(n0(a.pauses))items.push(`방송 중에 봇을 ${num(a.pauses)}번 멈췄다 다시 켰어요. 멈춘 동안은 세지 않았고, 멈추기 전과 다시 켠 뒤에 모두 있던 사람은 한 번 들어온 것으로 셌어요.`);
  items.push(a.joinSeen?'입장 알림을 받았어요. 들어온 시각은 입장 알림으로 셌어요.':`입장 알림을 받지 못해 청취자 목록에 처음 보인 때를 들어온 시각으로 셌어요.${a.mode==='open'?' 스푼 API 봇은 봇 계정이 매니저일 때만 입장 알림이 와요.':''}`);
  items.push(`나간 시각은 청취자 목록(${num(a.listSec??a.pollSec)}초마다)에서 몇 번 연달아 안 보인 때로 셌어요. 실제와 ±${num(a.errorSec)}초쯤 차이 날 수 있어요.${a.mode==='open'?' 스푼 호출 한도가 줄면 목록을 받는 간격이 길어져요.':''}`);
  if(Number.isFinite(a.reconnects))items.push(a.reconnects?`연결을 다시 맺은 횟수: ${num(a.reconnects)}번. 그 사이 하트·후원은 빠졌을 수 있어 합계는 "약"이에요.`:'연결이 끊긴 적 없어요.');
  if(n0(a.baseline))items.push(`봇을 켰을 때 이미 있던 ${num(a.baseline)}명은 들어온 시각을 몰라 봇을 켠 때부터 셌어요.`);
  if(n0(a.botLateMs)>=120000)items.push(`봇이 방송 시작 ${num(Math.round(a.botLateMs/60000))}분 뒤에 켜져 그 전 일은 빠졌어요.`);
  if(Number.isFinite(a.spoonTotal))items.push(`스푼이 센 누적 청취자 ${num(a.spoonTotal)}명 · 먼치킨이 확인한 사람 ${num(r.visitors)}명`);
  if(n0(r.visitors)&&!known(r.untilEnd))items.push('프로그램을 다시 켠 뒤라 이 방송의 끝까지 함께한 사람·나간 사람 수는 셀 수 없었어요.');
  const until=v.names?.until;
  // 사람마다 들어오고 나간 시각은 방송 중에만 메모리에서 세고 저장하지 않는다(2026-10-08 — live-ledger)
  const keep=[savedText('기록은 이 PC에 저장돼요.'),...(onPhone()?[]:['먼치킨 모바일을 쓰면 먼치킨 서버에도 저장해 이어 줘요.','채팅 글은 보내지 않아요.']),'청취자마다 온 날짜·머문 시간은 남기지 않아요. 들어오고 나간 시각은 방송 중에만 세고 저장하지 않아요.',v.retention||'',until?`이 방송의 이름은 늦어도 ${dateText(until)}까지 지워져요.`:'','후원 한마디는 저장하지 않아요.','청취자가 지워 달라고 하면 청취자 카드에서 그 사람 기록을 한 번에 지울 수 있어요.','리포트는 그림·파일로 내보내지 않아요.'].filter(Boolean);
  return`<details class="panel rp-more" data-key="accuracy"${open.has('accuracy')?' open':''}><summary>자세히 · 정확도와 보관</summary><div class="rp-grid"><div><h3>이 리포트를 이렇게 셌어요</h3><ul class="rp-acc">${items.map(t=>`<li>${e(t)}</li>`).join('')}</ul></div><div><h3>보관과 지우기</h3><ul class="rp-acc">${keep.map(t=>`<li>${e(t)}</li>`).join('')}</ul></div></div></details>`;
 }
 function picker(){
  const rows=state.list?.rows||[];if(rows.length<2&&!state.view?.live&&!root.dataset?.reportLive)return'';
  const label=x=>`${dateText(x.startedAt)} ${hhmm(x.startedAt)}${x.title?` · ${x.title}`:''}${x.live?' · 방송 중':''}`;
  return`<div class="rp-top"><label>다른 방송 보기 <select id="rp-pick">${state.live?'':'<option disabled selected>방송을 골라 주세요</option>'}${rows.map(x=>`<option value="${e(x.liveKey)}"${x.liveKey===state.live?' selected':''}>${e(label(x))}</option>`).join('')}</select></label>${state.view?.live?'<button type="button" class="rp-btn" data-refresh>지금까지 다시 보기</button>':''}</div>`;
 }
 function paint(){
  const v=state.view;if(!v||!current())return;
  const scroller=typeof document!=='undefined'?document.scrollingElement:null,top=scroller?.scrollTop;
  box.querySelectorAll('details[data-key]').forEach(d=>{if(d.open)open.add(d.dataset.key);else open.delete(d.dataset.key);});
  const quality=v.report?.accuracy&&v.report.accuracy.presenceOk!==false&&n0(v.report.accuracy.coverage)<0.8?`<div class="rp-banner">봇이 켜져 있던 동안 청취자 목록을 ${Math.round(n0(v.report.accuracy.coverage)*100)}%만 받았어요. 숫자가 실제보다 적을 수 있어요.</div>`:'';
  // 차분한 화면(2026-11-07): "함께한 사람"과 "지난 방송과 비교"는 나란히 한 줄(좁으면 위아래) — 짧은 칸 둘이 한 줄씩 길게 쌓이지 않게
  box.innerHTML=picker()+`<section class="panel">${head2(v)}<p class="rp-big">${letterHtml(v.report,{live:v.live})}</p>${quality}${numbers(v)}</section>`
   +`<div class="rp-grid rp-pair">${whoCard(v)}${compareCard(v)}</div>`
   +(v.names?thanksCard(v):namesNote(v))
   +'<div data-stickers></div>'
   +flowDetails(v)+peopleDetails(v)+accuracyDetails(v)
   +`<p class="rp-keep">${e(v.retention||'')}</p>`;
  if(scroller&&Number.isFinite(top))scroller.scrollTop=top;
  bind();
  void stickers(state.live);
 }
 // 받은 스티커(2026-12-09 — features/sticker.mjs live): 그 방송에 받은 것이 있을 때만 칸이 보인다. 스티커 기능이 없는(예전) 엔진이면 조용히 없음.
 async function stickers(lk){
  const slot=box.querySelector('[data-stickers]');if(!slot||!lk)return;
  let s;try{s=await api('f/sticker/live?live='+encodeURIComponent(lk));}catch{return;}
  if(!current()||state.live!==lk||!slot.isConnected||!s?.items?.length)return;
  const img=x=>x.thumb?`<img src="${e(x.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:`<span class="rp-stk-ph">${e(x.label.slice(0,4))}</span>`;
  slot.innerHTML=`<section class="panel"><h2 class="rp-h">받은 스티커 ${s.total}종</h2><ul class="rp-stk">${s.items.slice(0,40).map(x=>`<li>${img(x)}<span>${e(x.label)} <b>×${n0(x.count).toLocaleString('ko-KR')}</b>${x.isNew?' <em>NEW</em>':''}</span></li>`).join('')}</ul>${s.items.length>40?`<p class="rp-sub">그 밖에 ${s.items.length-40}종 더 받았어요.</p>`:''}</section>`;
  slot.querySelectorAll('img').forEach(i=>i.addEventListener('error',()=>i.remove(),{once:true}));
 }
 function bind(){
  box.querySelector('[data-retry-report]')?.addEventListener('click',()=>void (state.live?load(state.live):first()));
  box.querySelector('#rp-pick')?.addEventListener('change',ev=>void load(ev.target.value));
  box.querySelector('[data-refresh]')?.addEventListener('click',()=>void load(state.live,{quiet:true}));
  box.querySelectorAll('details[data-key]').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)open.add(d.dataset.key);else open.delete(d.dataset.key);}));
  box.querySelectorAll('[data-tag]').forEach(b=>b.addEventListener('click',()=>{try{const r=openListenerCard?.({api,escape,toast,tag:b.dataset.tag});if(r?.catch)r.catch(err=>toast?.(err.message));}catch(err){toast?.(err.message);}}));
  const ask=box.querySelector('[data-announce]');
  if(ask)ask.addEventListener('click',()=>{
   const slot=box.querySelector('#rp-confirm');if(!slot)return;
   slot.innerHTML='<div class="rp-confirm"><span>봇이 채팅에 후원·하트 순위를 닉네임으로 올려요(금액은 빼요). 올릴까요?</span><button type="button" class="primary rp-btn" data-announce-yes>올리기</button><button type="button" class="rp-btn" data-announce-no>그만두기</button></div>';
   slot.querySelector('[data-announce-no]').onclick=()=>{slot.innerHTML='';};
   slot.querySelector('[data-announce-yes]').onclick=async ev=>{ev.target.disabled=true;try{const r=await api('f/report/announce',{live:state.live});if(!current())return;slot.innerHTML='';toast?.(r.sent>1?`채팅에 순위를 ${r.sent}줄로 올렸어요.`:'채팅에 순위를 올렸어요.');}catch(err){if(current()){ev.target.disabled=false;toast?.(err.message);}}};
  });
 }
 async function load(lk,{quiet=false}={}){
  const id=++state.load;state.live=lk;
  if(root.dataset?.screen==='report')root.dataset.reportLive=lk;
  if(!quiet)box.innerHTML=picker()+'<section class="panel"><p class="muted">리포트를 만드는 중이에요.</p></section>';
  if(!quiet)bind();
  try{const v=await api('f/report/view?live='+encodeURIComponent(lk));if(!current()||id!==state.load)return;state.view=v;paint();}
  catch(err){if(!current()||id!==state.load)return;if(quiet){toast?.(err.message);return;}box.innerHTML=picker()+`<section class="panel error">${e(err.message)} <button type="button" class="rp-btn" data-retry-report>다시 시도</button></section>`;bind();}
 }
 // 리포트 목록을 받아 방송 중인 것(없으면 가장 최근 것)을 연다. 아직 하나도 없으면 안내만 두고 false.
 // quiet: 다시 확인할 때(실패해도 화면을 바꾸지 않는다)
 async function first({quiet=false}={}){
  try{
   const list=await api('f/report/list');if(!current())return false;
   state.list=list;const rows=list.rows||[];
   if(!rows.length){if(!quiet||!box.querySelector('[data-rp-none]'))box.innerHTML='<section class="panel" data-rp-none><h2 class="rp-h">'+(plan?.plus===false?'오늘은 아직 리포트가 없어요':'아직 리포트가 없어요')+'</h2><p class="rp-sub">봇이 함께한 방송이 끝나면 여기에 저절로 생겨요. 방송 중에도 지금까지의 리포트를 볼 수 있어요. 이 화면을 열어 두면 방송이 시작될 때 저절로 보여요.</p></section>'+(plan?.plus===false?comparePreview:'');return false;}
   const live=rows.find(x=>x.live);
   const wanted=root.dataset?.reportLive;
   const selected=wanted?rows.find(x=>String(x.liveKey)===wanted):live||rows[0];
   if(!selected){
    box.innerHTML='<section class="panel" data-rp-none>이 방송의 요약은 아직 없어요.</section>'+picker();
    bind();
    return false;
   }
   await load(selected.liveKey);return true;
  }catch(err){if(current()&&!quiet){box.innerHTML=`<section class="panel error">${e(err.message)} <button type="button" class="rp-btn" data-retry-report>다시 시도</button></section>`;bind();}return false;}
 }
 await first();
 // 30초마다(창이 보일 때): 리포트가 아직 없으면(방송 전에 연 경우) 목록을 다시 확인하고, 방송 중인 리포트면 다시 불러온다.
 // 순위 안내를 물어보는 중이면 그 칸이 사라지지 않게 건너뛴다.
 const asking=()=>!!box.querySelector?.('#rp-confirm')?.firstElementChild;
 let checking=false;
 state.timer=setInterval(()=>{
  if(!current()){stop();return;}if(typeof document!=='undefined'&&document.hidden)return;
  if(!state.view){if(!checking){checking=true;void first({quiet:true}).finally(()=>{checking=false;});}return;}
  if(state.view.live&&!asking())void load(state.live,{quiet:true});
 },REFRESH_MS);
 if(!current())stop();
 function stop(){state.alive=false;clearInterval(state.timer);}
 return stop;
}
