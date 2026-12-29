// 냥스피 화면(방송 관리 → 게임·이벤트 → 냥스피, 2026-10-22 · 2026-10-23 이름·원·대출·공매도·상장폐지·방송 모양).
//  청취자가 가짜 주식을 원으로 사고팔아요. 원은 DJ 키우기의 냥을 바꿔 생기고(1냥 = rate 원), !출금 해야 다시 냥이 돼요.
// 화면 순서: (머리줄 스위치 "냥스피 쓰기") → 지금 시세(종목마다 작은 선 그래프·▲▼, 거래 정지, 지금 뉴스 내기·장 초기화) → 이번 방송 주식왕·오늘의 파산자 → 최근 뉴스
//  → 방송 모양(소통방·플리방) → 설정 → 대출·공매도·상장폐지 → 청취자가 쓰는 명령어.
// render(ctx) ctx = {root,api,escape,head,toast,isCurrent,changed?,saved?}
// 2026-11-07 화면 정리: 위 = 지금 시세(방송 중에 보는 것) → 주식왕·뉴스 나란히 → ⚙ 설정(접는 칸, 안에 작은 탭 기본·종목·대출·공매도) → 명령어(접는 칸). 긴 설명은 ⓘ.
import {switchHtml as headSwitchHtml,paintSwitch,dockSwitch} from './board-kit.js';
import {tipHtml,wireCalm} from './calm-ui.js';
import {josa} from './josa.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>Number(v||0).toLocaleString('ko-KR');
const num=v=>{const x=Number(v);return Number.isFinite(x)?Math.trunc(x):NaN;};
const signed=v=>(v>0?'+':v<0?'−':'')+fmt(Math.abs(v));
const mins=ms=>ms==null?'—':ms<60000?'1분 안':`${Math.ceil(ms/60000)}분 뒤`;
// 작은 선 그래프(최근 값들): 오르면 초록, 내리면 빨강
export function sparkline(values,{width=120,height=32}={}){
 const v=(Array.isArray(values)?values:[]).filter(Number.isFinite);if(v.length<2)return`<svg class="sk-spark" width="${width}" height="${height}" aria-hidden="true"></svg>`;
 const min=Math.min(...v),max=Math.max(...v),span=max-min||1,step=width/(v.length-1);
 const pts=v.map((x,i)=>`${(i*step).toFixed(1)},${(height-2-(x-min)/span*(height-4)).toFixed(1)}`).join(' ');
 const dir=v.at(-1)>v[0]?'up':v.at(-1)<v[0]?'down':'flat';
 return`<svg class="sk-spark ${dir}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
const CSS=`
.sk-ui{max-width:980px;font-size:15px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word}
.sk-ui .panel{margin-bottom:16px}
.sk-ui h2{margin:0;font-size:18px;font-weight:800;display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.sk-ui .sk-sub{color:var(--muted);font-size:15px;margin:6px 0 0;line-height:1.6}
.sk-ui button{min-height:var(--control-h,40px);font-size:15px;padding:8px 14px}
.sk-ui .sk-big{min-height:44px;padding:10px 20px;font-size:16px;font-weight:700}
.sk-ui .sk-pill{display:inline-flex;align-items:center;border-radius:999px;padding:3px 11px;font-size:15px;font-weight:700;background:var(--soft);color:var(--muted);white-space:nowrap}
.sk-ui .sk-pill.on{background:var(--blue-soft);color:var(--accent)}
.sk-ui .sk-stats{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}
.sk-ui .sk-stat{background:var(--soft);border-radius:12px;padding:10px 16px;min-width:120px}
.sk-ui .sk-stat b{display:block;font-size:22px}
.sk-ui .sk-table{list-style:none;margin:12px 0 0;padding:0}
.sk-ui .sk-table li{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;gap:14px;align-items:center;padding:8px 4px;border-bottom:1px solid var(--line)}
.sk-ui .sk-table li:last-child{border-bottom:0}
.sk-ui .sk-table li.off{opacity:.55}
.sk-ui .sk-name{font-size:16px;font-weight:700;display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.sk-ui .sk-price{font-size:18px;font-weight:800;text-align:right;min-width:60px}
.sk-ui .sk-chg{font-weight:800;min-width:64px;text-align:right}
.sk-ui .up{color:#127a3a}.sk-ui .down{color:#b3261e}.sk-ui .flat{color:var(--muted)}
body[data-theme=on] .sk-ui .up{color:#7ee2a0}body[data-theme=on] .sk-ui .down{color:#ffb4ab}
.sk-ui .sk-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.sk-ui .sk-danger{border-color:#97300f;color:#97300f}
body[data-theme=on] .sk-ui .sk-danger{border-color:#ffbea8;color:#ffbea8}
.sk-ui .sk-rows{list-style:none;margin:10px 0 0;padding:0}
.sk-ui .sk-rows li{display:flex;justify-content:space-between;gap:12px;padding:8px 4px;border-bottom:1px solid var(--line);font-size:16px}
.sk-ui .sk-rows li:last-child{border-bottom:0}
.sk-ui .sk-quiet{color:var(--muted);text-align:center;padding:14px 0;margin:0}
.sk-ui .sk-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:12px;margin-top:12px}
.sk-ui .sk-f{display:grid;gap:6px;font-weight:700;font-size:15px;min-width:0;align-content:start}
.sk-ui .sk-f select{min-height:44px;font-size:16px;width:100%}
.sk-ui input:not([type=checkbox]):not([type=radio]){font-size:16px;min-height:44px;width:100%;box-sizing:border-box}
.sk-ui input[type=radio]{width:18px;height:18px;margin:0;flex:none}
.sk-ui .sk-check{display:inline-flex;align-items:center;gap:8px;font-weight:700}
.sk-ui .sk-stocks{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:10px}
.sk-ui .sk-savebar{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:12px;margin-top:16px;padding-top:14px;border-top:1px solid var(--line)}
.sk-ui .sk-cmds{background:var(--soft);border-radius:14px;padding:14px 16px}
.sk-ui .sk-cmds ul{margin:8px 0 0;padding-left:1.1em;line-height:1.9}
.sk-ui .sk-modes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px;margin-top:12px}
.sk-ui .sk-mode{display:grid;gap:6px;border:2px solid var(--line);border-radius:14px;padding:14px 16px;cursor:pointer}
.sk-ui .sk-mode.on{border-color:var(--accent);background:var(--blue-soft)}
.sk-ui .sk-mode b{font-size:16px;display:flex;align-items:center;gap:8px}
.sk-ui .sk-mode span{color:var(--muted);line-height:1.6}
.sk-ui .sk-pill.warn{background:#fde7e4;color:#97300f}
body[data-theme=on] .sk-ui .sk-pill.warn{background:#4a1c14;color:#ffbea8}
.sk-ui input:disabled{opacity:.55}
.sk-ui code{font-family:inherit;font-weight:800;background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:1px 7px}
/* ── 차분한 화면 정리(2026-11-07) ── */
.sk-ui{max-width:1120px}
.sk-ui .panel{margin-bottom:12px}
.sk-ui h2{font-size:16px;gap:8px}
.sk-ui h3{margin:0 0 8px;font-size:14px;font-weight:800;display:flex;align-items:center;gap:6px}
.sk-ui .sk-pill{font-size:12.5px;padding:2px 9px}
.sk-ui .sk-stats{gap:8px}
.sk-ui .sk-stat{padding:8px 12px;min-width:104px;font-size:13px;color:var(--muted)}
.sk-ui .sk-stat b{font-size:18px;color:var(--ink)}
.sk-ui .sk-name{font-size:15px}
.sk-ui .sk-name .sk-pill{font-size:12px;padding:1px 7px}
.sk-ui .sk-acts{align-items:center}
.sk-ui .sk-acts .sk-gap{flex:1}
.sk-ui .sk-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:12px;margin-bottom:12px}
.sk-ui .sk-two>.panel{margin:0}
.sk-ui .calm-tip>button{min-height:0;width:20px;height:20px;padding:0;font-size:12px}
.sk-ui .calm-tabs>button{min-height:var(--control-h,32px);padding:5px 13px;font-size:var(--text-sm,14px)}
.sk-ui .calm-fold{margin:0 0 12px}
.sk-ui .calm-fold-body .sk-cmds{background:none;padding:0}
.sk-ui .calm-fold-body .sk-cmds ul{margin-top:0}
.sk-ui .sk-opt{display:inline-flex;align-items:center;gap:6px}
.sk-ui .sk-head{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.sk-ui .sk-delist{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px}
.sk-ui .sk-delist select{min-height:40px;width:auto;max-width:180px;font-size:14px}
.sk-ui .sk-mode span{font-size:13.5px;line-height:1.5}
.sk-ui .calm-note{margin:4px 0 0}
`;
function ensureStyle(){if(typeof document==='undefined'||document.getElementById('stock-ui-css'))return;const s=document.createElement('style');s.id='stock-ui-css';s.textContent=CSS;document.head.append(s);}
// 소통방 간격 칸(플리방이면 PLAY 값을 쓰고 이 칸은 잠가요 — 저장된 값은 그대로라 소통방으로 돌아오면 다시 써요)
const PACE=[['tickMin','시세가 바뀌는 간격(분)',1,10],['boardMin','시세판 자동 알림(분, 0 = 끔)',0,120],['newsPct','뉴스 확률(%)',0,30]];
const FIELDS=[...PACE,['feePct','수수료(%) · 사고팔기·입금·청약 (출금은 10% 고정)',0,5],['rate','1냥은 몇 원',1,1000],['welcomeGrant','처음 하는 사람 시작 지원금(원, 0 = 안 줌)',0,1000000]];
const RISK=[['loanRate','대출 이자(30분마다 %)',0,20],['rebuildGrant','파산한 사람 재기 지원금(원, 바로 계좌로)',0,100000]];
const PLAY={tickMin:2,boardMin:5,newsPct:15};

export async function render({root,api,escape=esc,head,toast=()=>{},isCurrent=()=>true,changed,saved:savedHook,onSaved}){
 ensureStyle();const e=escape,afterSave=typeof savedHook==='function'?savedHook:typeof onSaved==='function'?onSaved:null,hooks=typeof changed==='function'&&!!afterSave;
 root.innerHTML=(head?head('냥스피','청취자가 가짜 주식을 원으로 사고팔아요. 원은 냥스피 안에서만 쓰는 돈이에요.'):'<h1>냥스피</h1>')+'<div class="sk-ui"><section class="panel"><p class="sk-quiet">불러오는 중이에요.</p></section></div>';
 const wrap=root.querySelector('.sk-ui');
 let saved=null,model=null,revisions=null,live=null,dirty=false,timer=null,stopped=false,confirming=false,delistPick=null,delistAsk=false;
 let trendPick=null,trendMinutes=30,trendBusy=false,liveGeneration=0;
 const alive=()=>!stopped&&isCurrent()&&wrap.isConnected;
 async function loadSettings(){const d=await api('settings');revisions=d.groupRevisions;saved={...(d.defaults?.stockSettings||{}),...(d.settings?.stockSettings||{})};if(!Array.isArray(saved.stocks))saved.stocks=[];model=structuredClone(saved);dirty=false;}
 async function loadLive(){const generation=liveGeneration;try{const next=await api('f/stock/state');if(generation===liveGeneration)live=next;}catch(err){if(generation===liveGeneration)live={error:err.message};}}
 try{await Promise.all([loadSettings(),loadLive()]);}
 catch(err){if(alive())wrap.innerHTML=`<section class="panel"><p class="sk-quiet">${e(err.message)}</p></section>`;return()=>{stopped=true;};}
 if(!alive())return()=>{stopped=true;};

 // 시즌 2 부터 봇은 계좌 돈으로만(엔진 state.cashOnly — 2026-12-23): 냥·입금·출금을 말하는 글과 칸을 보이지 않는다
 const cash=live?.cashOnly===true;
 // 설정 안내(예전에는 카드마다 긴 문단 — 이제 ⓘ 안에)
 const MARKET_HELP='값에는 위아래 한계가 없어요. 처음 값(1,000~15,000원)으로 돌아오는 힘도 없어서 100만 원 넘게 오를 수도, 0원이 될 수도 있어요. 종목마다 보이지 않는 흐름(잠잠·오름·내림·급등·급락)이 이어지다 갑자기 바뀌고, 시장 전체와 같은 업종(반도체·자동차·인터넷 …)이 함께 움직여요.\n청취자가 사면 값이 오르고 팔면 내려요(수급 — 많이 살수록 비싸게 체결돼요). 가끔 실적 발표를 미리 알리고 그때 크게 움직여요. 1주가 100만 원을 넘으면 1주를 10주로 나눠요(액면분할). 0원이 되면 상장폐지되고 그 자리에 새 회사가 10분 동안 공모주 청약(!청약)을 받은 뒤 상장해요.\n첫 자리(산삼전자 — 상장폐지되면 그 자리의 새 회사)만 30분마다 배당(가진 값의 1%)을 줘요.';
 const GRANT_HELP=cash?'처음 하는 사람은 시작 지원금을 계좌로 한 번 받아요.\n청취자는 언제든 !파산신청 으로 주식·빚·계좌 돈을 모두 지우고, 처음 하는 사람처럼 시작 지원금으로 바로 다시 시작할 수 있어요.':'처음 하는 사람은 시즌마다 한 번 시작 지원금을 계좌로 받아요. 잃어도 되지만 이 돈은 !출금 으로 냥이 되지 않아요(그 위로 번 돈만 뺄 수 있어요). !상환 지원금 으로 계좌 돈에서 지원금을 돌려주면 그 뒤로는 계좌 돈을 모두 뺄 수 있어요.\n청취자는 언제든 !파산신청 으로 주식·빚·계좌 돈을 모두 지우고, 처음 하는 사람처럼 시작 지원금으로 바로 다시 시작할 수 있어요(이 돈도 출금은 안 돼요).';
 const LOAN_HELP='가진 주식 값의 절반까지 빌려요. 30분마다 이자가 붙어요. 빚이 있어도 주식은 팔 수 있어요. 주식 값이 빚의 1.3배 아래로 떨어지면 봇이 주식을 모두 팔아 빚을 갚고(반대매매), 그래도 모자라면 파산해요. 파산하면 재기 지원금이 바로 계좌로 들어가요.';
 const SHORT_HELP='값이 내리면 버는 거래예요. 값이 두 배가 되면 증거금을 모두 잃고 저절로 정리돼요.';
 const DELIST_HELP='값이 처음 값의 15% 아래로 떨어지면 거래가 멈추고, 다음 시세에도 그대로면 그 주식은 휴지가 돼요(그 자리에 새 회사가 공모주 청약을 받아요). 거래가 멈춘 종목도 가끔 기사회생해 값이 오르고 거래가 다시 열려요(거래가 멈춘 종목의 절반쯤이 살아나요). 이 칸을 꺼 두어도 값이 0원이 되면 바로 상장폐지돼요.';
 const SET_TABS=[['base','기본'],['stocks','종목'],['risk','대출·공매도·상장폐지']];
 let setTab='base';try{const t=localStorage.getItem('calm:tab:stock-set');if(SET_TABS.some(x=>x[0]===t))setTab=t;}catch{}
 wrap.innerHTML=`<section class="panel" id="sk-market"></section>
  <section class="panel" id="sk-trend" hidden></section>
  <div class="sk-two"><section class="panel" id="sk-king"></section>
  <section class="panel" id="sk-news"></section></div>
  <details class="calm-fold" data-calm-key="stock-settings" id="sk-settings"><summary><span><i class="ui-gear" aria-hidden="true"></i>설정</span><span class="calm-sub" id="sk-set-sub"></span></summary><div class="calm-fold-body">
   <div class="calm-tabs" role="tablist" aria-label="냥스피 설정">${SET_TABS.map(([id,l])=>`<button type="button" role="tab" data-set-tab="${id}" aria-selected="${id===setTab}">${l}</button>`).join('')}</div>
   <div class="calm-pane" data-set-pane="base"${setTab==='base'?'':' hidden'}>
    <h3>방송 모양 ${tipHtml('방송 분위기에 맞게 골라 주세요. 저장을 눌러야 바뀌어요.')}</h3><div class="sk-modes" id="sk-modes"></div>
    <p class="sk-sub" id="sk-pace-note"></p>
    <h3 style="margin-top:16px">값과 돈 ${tipHtml(MARKET_HELP,'시세 안내')} ${tipHtml(GRANT_HELP,'시작 지원금 안내')}</h3>
    <div class="sk-fields">${FIELDS.map(([k,l,min,max])=>`<label class="sk-f"${cash&&k==='rate'?' hidden style="display:none"':''}>${e(cash&&k==='feePct'?'수수료(%) · 사고팔기·청약':l)}<input id="sk-${k}" type="number" min="${min}" max="${max}" step="1"></label>`).join('')}</div>
    <div class="sk-fields"><label class="sk-check"><input type="checkbox" id="sk-rumors"> 뉴스 전에 소문 내기(70% 맞아요)</label><label class="sk-check"><input type="checkbox" id="sk-dividend"> 산삼전자 배당 주기</label></div></div>
   <div class="calm-pane" data-set-pane="stocks"${setTab==='stocks'?'':' hidden'}><h3>쓰는 종목 <span class="sk-pill">2개 이상</span></h3><div class="sk-stocks" id="sk-stocks"></div></div>
   <div class="calm-pane" data-set-pane="risk"${setTab==='risk'?'':' hidden'}>
    <p class="calm-note" style="margin-top:0">처음엔 모두 꺼져 있어요. 켜면 더 짜릿하지만 크게 잃을 수도 있어요.</p>
    <div class="sk-fields"><span class="sk-opt"><label class="sk-check"><input type="checkbox" id="sk-loan"> 대출 (!대출 · !상환 · !파산)</label>${tipHtml(LOAN_HELP,'대출 안내')}</span><span class="sk-opt"><label class="sk-check"><input type="checkbox" id="sk-short"> 공매도 (!공매도 · !청산)</label>${tipHtml(SHORT_HELP,'공매도 안내')}</span><span class="sk-opt"><label class="sk-check"><input type="checkbox" id="sk-delist"> 상장폐지</label>${tipHtml(DELIST_HELP,'상장폐지 안내')}</span></div>
    <div class="sk-fields">${RISK.map(([k,l,min,max])=>`<label class="sk-f">${e(l)}<input id="sk-${k}" type="number" min="${min}" max="${max}" step="1"></label>`).join('')}</div></div>
   <div class="sk-savebar"><span id="sk-dirty" class="sk-sub"></span><button type="button" id="sk-save" class="primary sk-big">저장</button></div></div></details>
  <details class="calm-fold" data-calm-key="stock-cmds"><summary><span>청취자가 쓰는 명령어</span><span class="calm-sub">!시세 · !매수 · !매도 · !내주식 …</span></summary><div class="calm-fold-body"><div class="sk-cmds" id="sk-cmds"></div></div></details>`;
 wireCalm(wrap);
 const $=s=>wrap.querySelector(s);
 for(const b of wrap.querySelectorAll('[data-set-tab]'))b.onclick=()=>{setTab=b.dataset.setTab;try{localStorage.setItem('calm:tab:stock-set',setTab);}catch{}
  for(const x of wrap.querySelectorAll('[data-set-tab]'))x.setAttribute('aria-selected',String(x===b));for(const p of wrap.querySelectorAll('[data-set-pane]'))p.hidden=p.dataset.setPane!==setTab;};
 // 접는 칸 제목 옆 한 줄: 지금 방송 모양·수수료·환율(바꾸고 저장 안 했으면 그렇게)
 const setSub=()=>{const m=model||saved||{},t=dirty?'저장하지 않은 변경이 있어요':`${m.mode==='play'?'플리방':'소통방'}${cash?'':` · 1냥 = ${fmt(m.rate||10)}원`} · 수수료 ${fmt(m.feePct)}%`;const el=$('#sk-set-sub');if(el&&el.textContent!==t)el.textContent=t;};
 const holder=document.createElement('span');holder.innerHTML=headSwitchHtml('냥스피 쓰기',false,{attrs:'id="sk-toggle"',hint:'켜면 방송 중에 청취자가 원으로 주식을 사고팔 수 있어요(DJ 키우기가 켜져 있어야 해요). 누르면 바로 저장돼요.'});
 const sw=holder.firstElementChild;dockSwitch(root,sw);if(!sw.parentElement||sw.parentElement===holder)wrap.prepend(sw);
 const toggle=sw.querySelector('#sk-toggle');
 const markDirty=()=>{const first=!dirty;dirty=true;$('#sk-dirty').textContent='저장하지 않은 변경이 있어요.';setSub();if(first&&hooks)changed();};

 // 지금 상장폐지(2026-10-28 사용자 — 개인용 먼치킨에만: live.djDelist): 종목 고르기 → 한 번 더 눌러 확인
 function delistBox(){
  if(!live?.djDelist)return'';
  const list=live.stocks||[];if(!list.some(s=>s.id===delistPick))delistPick=list[0]?.id||null;
  const name=list.find(s=>s.id===delistPick)?.name||'';
  return`<span class="sk-delist"><select id="sk-delist-pick" aria-label="상장폐지할 종목">${list.map(s=>`<option value="${e(s.id)}"${s.id===delistPick?' selected':''}>${e(s.emoji)} ${e(s.name)}</option>`).join('')}</select>${delistAsk?`<button type="button" class="sk-danger" id="sk-delist-yes">정말 ${e(name)} 상장폐지</button><button type="button" id="sk-delist-no">취소</button>`:'<button type="button" id="sk-delist-now">지금 상장폐지</button>'}</span>`;
 }
 function paintTrend(){
  const box=$('#sk-trend');box.hidden=!live?.djTrend||live?.rest===true;
  if(box.hidden||trendBusy||box.contains(document.activeElement))return;
  const list=live.stocks||[];if(!list.some(s=>s.id===trendPick))trendPick=list[0]?.id||null;
  const active=list.filter(s=>s.trend);
  box.innerHTML=`<div class="sk-head"><h2>시세 흐름 <span class="sk-pill">개인용</span></h2>${tipHtml('다음 시세부터 고른 방향으로 서서히 움직여요. 중간에 반대로 움직일 수도 있고, 뉴스의 급등락은 그대로 반영돼요. 지금 가격이나 보유 주식은 즉시 바뀌지 않아요.\n누르면 바로 적용돼요. 장이 움직이는 시간만 세며, 시간이 끝나면 원래 흐름으로 돌아가요. 상장폐지나 장 초기화 때도 해제돼요.','시세 흐름 안내')}</div>
   <div class="sk-fields"><label class="sk-f">종목<select id="sk-trend-pick">${list.map(s=>`<option value="${e(s.id)}"${s.id===trendPick?' selected':''}>${e(s.emoji)} ${e(s.name)}${s.enabled?'':' (쓰지 않음)'}</option>`).join('')}</select></label>
   <label class="sk-f">적용 시간<select id="sk-trend-minutes">${[15,30,60].map(m=>`<option value="${m}"${m===trendMinutes?' selected':''}>${m}분</option>`).join('')}</select></label></div>
   <div class="sk-acts"><button type="button" data-trend="1">↗ 서서히 상승</button><button type="button" data-trend="-1">↘ 서서히 하락</button><button type="button" data-trend="0">원래 흐름으로</button></div>
   <ul class="sk-rows" aria-live="polite">${active.length?active.map(s=>`<li><span>${e(s.emoji)} ${e(s.name)}</span><b class="${s.trend.dir>0?'up':'down'}">${s.trend.dir>0?'상승':'하락'} · ${Math.ceil(s.trend.remaining/60000)}분 남음</b></li>`).join(''):'<li>적용 중인 흐름이 없어요.</li>'}</ul>`;
  wireCalm(box);
  $('#sk-trend-pick').onchange=ev=>{trendPick=ev.target.value;};
  $('#sk-trend-minutes').onchange=ev=>{trendMinutes=Number(ev.target.value);};
  for(const b of box.querySelectorAll('[data-trend]'))b.onclick=async()=>{
   if(trendBusy)return;const dir=Number(b.dataset.trend),id=trendPick,minutes=trendMinutes;
   trendBusy=true;liveGeneration++;for(const c of box.querySelectorAll('button,select'))c.disabled=true;
   try{live=await api('f/stock/trend',{id,dir,minutes});if(alive()){toast(dir===0?'원래 흐름으로 돌아가요.':`${dir>0?'상승':'하락'} 흐름을 ${minutes}분 동안 적용해요.`);paintAll();}}
   catch(err){if(alive())toast(err.message);}
   finally{trendBusy=false;if(alive()){for(const c of box.querySelectorAll('button,select'))c.disabled=false;if(box.contains(document.activeElement))document.activeElement.blur();paintTrend();}}
  };
 }
 function paintMarket(){
  const box=$('#sk-market');
  // ⓘ 안내를 펼쳐 읽는 동안에는 5초마다 다시 그리지 않는다(다시 그리면 안내가 닫힌다)
  if(box.querySelector('.calm-tip-pop:not([hidden])'))return;
  if(live?.error){box.innerHTML=`<h2>지금 시세</h2><p class="sk-quiet">${e(live.error)}</p>`;return;}
  // 시즌 2 부터 쉼(2026-11-28 — 엔진 state.rest): 시세·단추 없이 안내만(계좌 보존 여부는 엔진 기준)
  if(live?.rest===true){box.innerHTML=`<h2>지금 시세 <span class="sk-pill warn">시즌 2부터 쉼</span></h2><p class="calm-note">냥스피는 키우기 시즌 2(12월 1일)부터 쉬어요. ${live.accountsPreserved?'기존 계좌 기록은 그대로 보관해요.':'청취자의 주식·계좌·빚 기록은 시즌 2가 열릴 때 모두 초기화됐어요.'} 채팅으로 냥스피 명령을 치면 "쉬어요" 안내만 나가요.</p>`;return;}
  const on=saved.enabled===true,state=!on?'오른쪽 위 "냥스피 쓰기"를 켜면 청취자가 주식을 사고팔 수 있어요.':!live?.open?'켜져 있어요. 방송을 켜고 봇이 들어가면 장이 열려요(방송이 없으면 값이 멈춰 있어요).':live?.bank===false?'장이 열렸지만 DJ 키우기가 꺼져 있어 사고팔 수 없어요. 키우기를 켜 주세요.':'장이 열렸어요. 값이 몇 분마다 바뀌어요.';
  // 종목 줄: 업종·새 회사(상장폐지 뒤 들어온 회사)·액면분할·청약 중(남은 시간·경쟁률)·실적 발표까지 남은 시간
  const rows=(live?.stocks||[]).map(s=>{const dir=s.pct>0?'up':s.pct<0?'down':'flat',pills=[
    s.sector?`<span class="sk-pill">${e(s.sector)}</span>`:'',s.fresh?'<span class="sk-pill on">새 회사</span>':'',s.dividend?'<span class="sk-pill">배당</span>':'',
    s.split>1?`<span class="sk-pill">액면분할 ×${fmt(s.split)}</span>`:'',s.halt?'<span class="sk-pill warn">거래 정지</span>':'',
    s.ipo?`<span class="sk-pill warn">청약 중 · ${e(mins(s.ipo.remaining))} · 경쟁률 ${e(s.ipo.ratio)} : 1</span>`:'',s.earnIn!=null?`<span class="sk-pill">실적 발표 ${e(mins(s.earnIn))}</span>`:'',s.enabled?'':'<span class="sk-pill">쓰지 않음</span>'].filter(Boolean).join(' ');
   return`<li class="${s.enabled?'':'off'}"><div class="sk-name">${e(s.emoji)} ${e(s.name)} ${pills}</div>${sparkline(s.hist)}<div class="sk-price">${s.ipo?'공모가 ':''}${fmt(s.price)}</div><div class="sk-chg ${s.ipo?'flat':dir}">${s.ipo?'─':`${s.pct>0?'▲':s.pct<0?'▼':'─'} ${Math.abs(s.pct)}%`}</div></li>`;}).join('');
  const resetHelp=`장 초기화: 모든 사람의 주식을 지금 값으로 팔아 계좌로 돌려주고(수수료 없음 · 빚은 그 값에서 빼요 · 공모주 청약금도 돌려줘요), 모든 종목을 처음 회사·처음 값에서 다시 시작해요.${live?.djDelist?'\n지금 상장폐지: 고른 종목을 바로 휴지로 만들어요(가진 주식은 사라지고 공매도는 정리, 그 자리에 새 회사가 공모주 청약을 받아요 · 개인용 먼치킨에만 있어요).':''}`;
  box.innerHTML=`<h2>지금 시세 <span class="sk-pill${live?.open?' on':''}">${live?.open?'장 열림':'장 닫힘'}</span></h2><p class="calm-note">${e(state)}</p>
   <div class="sk-stats"><div class="sk-stat">이번 방송 거래<b>${fmt(live?.trades)}번</b></div><div class="sk-stat">주식 가진 사람<b>${fmt(live?.holders)}명</b></div><div class="sk-stat">다음 시세<b>${e(mins(live?.nextTickIn))}</b></div><div class="sk-stat">다음 배당<b>${e(mins(live?.nextDivIn))}</b></div>${live?.loans?.people?`<div class="sk-stat">빌린 사람<b>${fmt(live.loans.people)}명 · ${fmt(live.loans.total)}원</b></div>`:''}${live?.shorts?`<div class="sk-stat">공매도한 사람<b>${fmt(live.shorts)}명</b></div>`:''}<div class="sk-stat">방송 모양<b>${live?.mode==='play'?'플리방':'소통방'}</b></div>${live?.mood?`<div class="sk-stat">시장 분위기<b>${e(live.mood)}</b></div>`:''}</div>
   <ul class="sk-table">${rows}</ul>
   <div class="sk-acts"><button type="button" id="sk-news-now"${live?.open?'':' disabled'}><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="flex:none;vertical-align:-3px;margin-right:6px"><path d="M4 5h13v14H6a2 2 0 0 1-2-2V5Zm13 4h3v8a2 2 0 0 1-2 2M7 9h7m-7 4h7"/></svg>지금 뉴스 내기</button>${live?.owed?`<span class="calm-tag warn" title="키우기가 켜지면 들어가요">아직 넣지 못한 돈 ${fmt(live.owed)}건</span>`:''}<span class="sk-gap"></span>${delistBox()}${confirming?'<button type="button" class="sk-danger" id="sk-reset-yes">정말 초기화</button><button type="button" id="sk-reset-no">취소</button>':'<button type="button" id="sk-reset">장 초기화</button>'}${tipHtml(resetHelp,'장 초기화 안내')}</div>`;
  wireCalm(box);
  const pick=$('#sk-delist-pick');if(pick)pick.onchange=()=>{delistPick=pick.value;delistAsk=false;paintMarket();};
  const dl=$('#sk-delist-now');if(dl)dl.onclick=()=>{delistAsk=true;paintMarket();};
  const dlNo=$('#sk-delist-no');if(dlNo)dlNo.onclick=()=>{delistAsk=false;paintMarket();};
  const dlYes=$('#sk-delist-yes');if(dlYes)dlYes.onclick=async()=>{dlYes.disabled=true;try{live=await api('f/stock/delist',{id:delistPick});delistAsk=false;toast(`${live.delisted?.name||''}${josa(live.delisted?.name||'','을','를')} 상장폐지했어요${live.delisted?.people?` · 가진 사람 ${fmt(live.delisted.people)}명`:''}.`);paintAll();}catch(err){toast(err.message);dlYes.disabled=false;}};
  const news=$('#sk-news-now');if(news)news.onclick=async()=>{news.disabled=true;try{live=await api('f/stock/news',{});toast('뉴스를 냈어요.');paintAll();}catch(err){toast(err.message);news.disabled=false;}};
  const r=$('#sk-reset');if(r)r.onclick=()=>{confirming=true;paintMarket();};
  const no=$('#sk-reset-no');if(no)no.onclick=()=>{confirming=false;paintMarket();};
  const yes=$('#sk-reset-yes');if(yes)yes.onclick=async()=>{yes.disabled=true;try{live=await api('f/stock/reset',{});confirming=false;toast(`장을 초기화했어요. ${fmt(live.refunded)}명의 주식을 계좌 돈으로 돌려줬어요.`);paintAll();}catch(err){toast(err.message);yes.disabled=false;}};
 }
 function paintKing(){
  const rows=(live?.ranking||[]).filter(r=>r.profit!==0);
  const king=$('#sk-king');if(king.querySelector('.calm-tip-pop:not([hidden])'))return;
  king.innerHTML=`<div class="sk-head"><h2>이번 방송 주식왕</h2>${tipHtml('이번 방송에서 판 돈·배당 − 산 돈(수수료 포함) + 지금 주식 값 − 방송 시작 때 주식 값이에요(빚은 빼요).','주식왕 셈')}</div>${rows.length?`<ul class="sk-rows">${rows.map((r,i)=>`<li><span>${i+1}. ${e(r.nickname)}</span><b class="${r.profit>0?'up':'down'}">${e(signed(r.profit))}원</b></li>`).join('')}</ul>`:'<p class="sk-quiet">아직 없어요.</p>'}${(live?.broke||[]).length?`<h2 style="margin-top:18px">🪦 오늘의 파산자</h2><ul class="sk-rows">${live.broke.map(b=>`<li><span>${e(b.nickname)}</span></li>`).join('')}</ul>`:''}`;
  wireCalm(king);
 }
 function paintNews(){
  const rows=live?.news||[];
  $('#sk-news').innerHTML=`<h2>최근 뉴스</h2>${rows.length?`<ul class="sk-rows">${rows.map(x=>`<li><span>${e(x.text)}</span><b class="${x.pct>0?'up':'down'}">${x.pct>0?'+':'−'}${Math.abs(x.pct)}%</b></li>`).join('')}</ul>`:'<p class="sk-quiet">아직 뉴스가 없어요.</p>'}`;
 }
 function paintSettings(){
  for(const [k]of FIELDS){const input=$('#sk-'+k);input.value=model[k]??'';input.oninput=()=>{model[k]=num(input.value);markDirty();};}
  for(const [k]of RISK){const input=$('#sk-'+k);input.value=model[k]??'';input.oninput=()=>{model[k]=num(input.value);markDirty();};}
  for(const k of ['rumors','dividend']){const box=$('#sk-'+k);box.checked=model[k]!==false;box.onchange=()=>{model[k]=box.checked;markDirty();};}
  for(const k of ['loan','short','delist']){const box=$('#sk-'+k);box.checked=model[k]===true;box.onchange=()=>{model[k]=box.checked;markDirty();paintCmds();};}
  paintModes();
  const list=live?.stocks||[];
  $('#sk-stocks').innerHTML=list.map(s=>`<label class="sk-check"><input type="checkbox" data-stock="${e(s.id)}"${model.stocks.includes(s.id)?' checked':''}> ${e(s.emoji)} ${e(s.name)}</label>`).join('');
  for(const box of wrap.querySelectorAll('[data-stock]'))box.onchange=()=>{const id=box.dataset.stock,order=list.map(s=>s.id);model.stocks=order.filter(x=>x===id?box.checked:model.stocks.includes(x));markDirty();};
 }
 // 방송 모양: 소통방(DJ 가 적은 간격 그대로) · 플리방(값 2분 · 시세판 5분 · 뉴스 15%로 볼거리 많게)
 function paintModes(){
  const play=model.mode==='play';
  $('#sk-modes').innerHTML=`<label class="sk-mode${play?'':' on'}"><b><input type="radio" name="sk-mode" value="talk"${play?'':' checked'}> 💬 소통방</b><span>DJ 와 이야기가 많은 방송이에요. 지금처럼 아래 칸에 적은 간격 그대로 움직여요(처음 값: 값은 3분마다, 시세판은 15분마다). 채팅을 가리지 않게 조용히.</span></label>
   <label class="sk-mode${play?' on':''}"><b><input type="radio" name="sk-mode" value="play"${play?' checked':''}> 🎵 플리방</b><span>음악만 틀어 두는 조용한 방송이에요. 볼거리를 늘려요: 값은 ${PLAY.tickMin}분마다, 시세판은 ${PLAY.boardMin}분마다 저절로, 뉴스는 ${PLAY.newsPct}% 확률로 더 자주. 아래 간격 칸은 쓰지 않아요.</span></label>`;
  for(const r of wrap.querySelectorAll('input[name=sk-mode]'))r.onchange=()=>{model.mode=r.value;markDirty();paintModes();};
  for(const [k]of PACE){const input=$('#sk-'+k);input.disabled=play;if(play)input.title='플리방에서는 정해진 값을 써요';else input.removeAttribute('title');}
  $('#sk-pace-note').textContent=play?`🎵 플리방이라 아래 간격 세 칸 대신 값 ${PLAY.tickMin}분 · 시세판 ${PLAY.boardMin}분 · 뉴스 ${PLAY.newsPct}%로 움직여요.`:'';
 }
 // 시즌 2 부터 쉬는 동안(엔진 live.rest)은 맨 위에 한 줄 — 아래 명령을 쳐도 "쉬어요" 안내만 나간다(2026-11-28 검토 작음 4)
 function paintCmds(){cmdsRest=live?.rest===true;
  const m=model||saved;
  $('#sk-cmds').innerHTML=`${cmdsRest?'<p class="calm-note">키우기 시즌 2(12월 1일)부터 냥스피는 쉬어요. 아래 명령을 치면 "쉬어요" 안내만 나가요.</p>':''}<ul><li><code>!시세</code> 시세판 · <code>!시세 2</code> 나머지 종목 · <code>!시세 산삼</code> 한 종목</li><li><code>!매수 종목 수량</code> 사기 · <code>!매수 종목 전부</code> 계좌 돈만큼 · <code>!매수 종목 절반</code> · <code>!매수 종목 30%</code> 계좌 돈의 그만큼${cash?'':'(냥은 안 바꿔요)'}</li><li><code>!매도 종목 수량</code> 팔기 · <code>!매도 종목 전부</code> 모두 팔기 · <code>!매도 종목 절반</code> · <code>!매도 종목 30%</code> 가진 주식의 그만큼</li><li><code>!내주식</code> 내 주식·수익·계좌 · <code>!주식왕</code> 이번 방송 1~3등</li>${cash?'':'<li><code>!입금 냥</code> · <code>!입금 전부</code> 냥을 원으로(계좌에) · <code>!출금 금액</code> · <code>!출금 전부</code> 계좌 돈을 냥으로(수수료 10% 고정)</li>'}<li><code>!청약 종목 금액</code> · <code>!청약 종목 전부</code> 새로 상장하는 공모주 신청(상장폐지된 자리에 새 회사가 들어올 때 10분 동안 · 넘치면 비율대로 나눠 받고 남은 돈은 계좌로)</li>${Number(m.welcomeGrant)>0?`<li><code>!파산신청</code> 언제든 주식·빚·계좌를 지우고 처음처럼 지원금 ${fmt(m.welcomeGrant)}원으로 다시${cash?'':' · <code>!상환 지원금</code> 지원금 돌려주고 출금 풀기'}</li>`:''}${m.loan===true?'<li><code>!대출 금액</code> 빌리기 · <code>!상환 금액</code> · <code>!상환 전부</code> 갚기 · <code>!파산</code> 오늘의 파산자 (빚이 있어도 팔 수 있어요)</li>':''}${m.short===true?'<li><code>!공매도 종목 수량</code> 공매도(전부·절반·30%도 — 계좌 돈의 그만큼) · <code>!청산 종목 전부</code> 정리(절반·30%도)</li>':''}</ul><p class="sk-sub">${cash?`계좌 돈으로만 사고팔아요. 판 돈·배당은 계좌로 들어가요. 사고팔기·청약 수수료 ${fmt(saved.feePct)}%(최소 1, 따로 얹어요).`:`1냥 = ${fmt(saved.rate||10)}원. 예) <code>!입금 10</code> → 100원 · <code>!출금 100</code> → 10냥. 수량을 적어 살 때 계좌 돈이 모자라면 가진 냥을 바로 바꿔 써요(전부·절반·N%는 계좌 돈으로만). 판 돈·배당은 계좌로 들어가고, 계좌 돈은 !출금 해야 냥이 돼요. 사고팔기·입금·청약 수수료 ${fmt(saved.feePct)}%(최소 1, 따로 얹어요) · 출금 수수료는 늘 10%예요.`} 쉬는 시간 없이 바로바로 거래할 수 있어요(같은 사람이 잇달아 거래하면 답은 모아서 한 번에). 많이 사고팔면 값이 움직여서, 사자마자 팔면 수수료만큼 잃어요. ${cash?'원은':'원·냥은'} 현금·스푼으로 바꿀 수 없어요.</p>`;
 }
 function paintTop(){paintSwitch(toggle,saved.enabled===true);}
 function paintAll(){paintTop();paintMarket();paintTrend();paintKing();paintNews();}
 let painted='',cmdsRest=false;
 async function refresh(){
  clearTimeout(timer);if(!alive())return;
  if(!document.hidden&&!trendBusy){await loadLive();if(!alive())return;}
  const now=JSON.stringify(live);
  if(now!==painted&&!confirming&&!trendBusy){painted=now;paintMarket();paintTrend();paintKing();paintNews();if((live?.rest===true)!==cmdsRest)paintCmds();}
  timer=setTimeout(refresh,5000);
 }
 async function save(value,okText){const r=await api('settings',{group:'stockSettings',value,groupRevisions:revisions});revisions=r.groupRevisions||revisions;await loadSettings();toast(okText);}
 toggle.onclick=async()=>{toggle.disabled=true;try{const unsaved=dirty?model:null,opening=saved.enabled!==true;await save({...saved,enabled:opening},opening?'냥스피를 켰어요.':'냥스피를 껐어요.');if(unsaved){model={...unsaved,enabled:saved.enabled};dirty=true;}if(!alive())return;await loadLive();paintAll();paintCmds();$('#sk-dirty').textContent=dirty?'저장하지 않은 변경이 있어요.':'';setSub();}catch(err){toast(err.message);}finally{toggle.disabled=false;}};
 $('#sk-save').onclick=async()=>{
  if(model.stocks.length<2){toast('종목은 2개 이상 골라 주세요.');return;}
  const b=$('#sk-save');b.disabled=true;
  try{await save(structuredClone(model),'저장했어요.');if(hooks)afterSave();await loadLive();if(alive()){paintAll();paintSettings();paintCmds();$('#sk-dirty').textContent='';setSub();}}catch(err){toast(err.message);}finally{b.disabled=false;}
 };
 painted=JSON.stringify(live);paintAll();paintSettings();paintCmds();setSub();timer=setTimeout(refresh,5000);
 return()=>{stopped=true;clearTimeout(timer);};
}
