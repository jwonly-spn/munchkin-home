// 통장 멤버 등급 목록(2026-11-22 사용자 "VIP 등급 … 이름을 사용자가 마음대로 변경하고 추가도 할 수 있게") — 0.23.1.
// 설정 tierDefinitions(JSON 글) = [{id,name,emoji,threshold,rate,enabled}], 낮은 등급부터. 비었거나 목록으로 읽지 못하면 예전 4칸 키
//  (silverThreshold·silverRate·silverEnabled … — 값이 없으면 처음 값)로 만든다. 예전 키는 지우지 않는다(되돌릴 때 안전).
// 함께 쓰는 곳: 봇 본체(module-host — 통장 설정을 읽을 때 목록 채우기 · DJ 화면 장부의 등급 글)와 방송 관리 화면(통장 설정 탭 "멤버 등급 · 주간 이자" 표).
//  통장 모듈(app/modules/bank/index.js tierRows)도 같은 규칙으로 읽는다 — 시험 tests/features/bank-tier-list 가 둘을 맞춰 본다.
// 이 파일은 import 없음(화면·본체·시험이 그대로 읽는다).
export const LEGACY_TIERS=[
 {id:'silver',name:'실버',emoji:'🥈',threshold:1000,rate:1},
 {id:'gold',name:'골드',emoji:'🥇',threshold:5000,rate:2},
 {id:'diamond',name:'다이아',emoji:'💎',threshold:10000,rate:3},
 {id:'black',name:'블랙',emoji:'🖤',threshold:30000,rate:4},
];
const clean=(v,max)=>String(v==null?'':v).replace(/[\r\n\t]+/g,' ').replace(/\s{2,}/g,' ').trim().slice(0,max);
const int=v=>Math.max(0,Math.floor(Number(v)||0));
const clamp=(v,min,max,fallback)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;};
const on=v=>v!==false&&v!==0&&v!=='0'&&v!=='false';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// 저장해 둔 목록(값이 없거나 목록으로 읽지 못하면 null)
export function savedTiers(config){
 const raw=config?.tierDefinitions;if(raw===undefined||raw===null||raw==='')return null;
 let rows=null;try{rows=typeof raw==='string'?JSON.parse(raw):raw;}catch{}
 return Array.isArray(rows)?rows:null;
}
// 다듬은 목록: 번호는 겹치지 않게('none' 은 "등급 없음" 자리라 쓰지 않는다) · 시작 잔액은 아래 칸보다 낮아지지 않게(예전 Math.max 그대로)
//  · 이름·이모지는 메뉴 이름처럼 80자에서 자른다 · 이율 0~100 · 켜짐 값이 없으면 켜짐
export function tierRows(config={}){
 const c=config||{};
 let rows=savedTiers(c);
 if(!rows)rows=LEGACY_TIERS.map(t=>({id:t.id,name:t.name,emoji:t.emoji,threshold:c[t.id+'Threshold']===undefined?t.threshold:c[t.id+'Threshold'],rate:c[t.id+'Rate']===undefined?t.rate:clamp(c[t.id+'Rate'],0,100,t.rate),enabled:c[t.id+'Enabled']}));
 const seen=new Set();let floor=0;
 return rows.filter(row=>row&&typeof row==='object').map((row,index)=>{
  let id=clean(row.id,80).replace(/[^a-zA-Z0-9_-]/g,'');if(!id||id==='none'||seen.has(id))id=`tier_${index+1}`;while(seen.has(id))id+='_';seen.add(id);
  floor=Math.max(floor,int(row.threshold));
  return{id,name:clean(row.name,80)||`등급 ${index+1}`,emoji:clean(row.emoji,80),threshold:floor,rate:clamp(row.rate,0,100,0),enabled:on(row.enabled)};
 });
}
// DJ 화면 장부의 등급 글: 잔액이 시작 잔액 이상인 가장 높은 등급 이름(켜고 끔은 예전처럼 보지 않는다), 아래면 '일반'
export function ledgerTier(balance,rows){const b=Number(balance)||0;for(let i=rows.length-1;i>=0;i--)if(b>=rows[i].threshold)return rows[i].name;return '일반';}
// [+ 등급 추가]가 더하는 빈 줄: 지금 가장 높은 시작 잔액보다 1 높고 이율은 그 등급과 같게(등급이 없으면 0·0). 이름·이모지는 DJ 가 적는다.
//  번호는 tier-<짧은 무작위>(겹치지 않게) — 이름을 바꿔도 그대로다.
export function newTier(rows=[],rand=()=>Math.random().toString(36).slice(2,8)){
 const ids=new Set(rows.map(r=>r&&r.id)),tidy=v=>'tier-'+String(v??'').toLowerCase().replace(/[^a-z0-9]/g,'');
 let id=tidy(rand());while(ids.has(id)||id==='tier-')id=tidy(Math.random().toString(36).slice(2,8));
 const top=rows.reduce((a,r)=>!a||int(r.threshold)>=int(a.threshold)?r:a,null);
 return{id,name:'',emoji:'',threshold:top?int(top.threshold)+1:0,rate:top?clamp(top.rate,0,100,0):0,enabled:true};
}
export const TIER_EMPTY='등급이 없어요. 지금은 모든 청취자가 "등급 없음"이고 이자도 붙지 않아요.';
// 통장 설정 표(메뉴판 표처럼 줄마다 [지우기], 표 아래 [+ 등급 추가]는 manager.js). 칸 이름은 화면에서 숨기고 읽기 프로그램에만 읽힌다(.bank-tier-table .field>span).
export function tierTableHtml(rows=[]){
 if(!rows.length)return `<p class="empty bank-tier-empty">${esc(TIER_EMPTY)}</p>`;
 const body=rows.map((t,i)=>{const n=i+1;return `<tr data-tier-row="${i}" data-tier-id="${esc(t.id)}">`
  +`<td class="bt-on"><label class="field check"><span>등급 ${n} 사용</span><input type="checkbox" data-tier="enabled"${t.enabled!==false?' checked':''}></label></td>`
  +`<td class="bt-emoji"><label class="field"><span>등급 ${n} 이모지</span><input type="text" data-tier="emoji" value="${esc(t.emoji)}" autocomplete="off"></label></td>`
  +`<td class="bt-name"><label class="field"><span>등급 ${n} 이름</span><input type="text" data-tier="name" value="${esc(t.name)}" placeholder="등급 이름" autocomplete="off"></label></td>`
  +`<td class="bt-num"><label class="field"><span>등급 ${n} 시작 잔액</span><input type="number" data-tier="threshold" value="${esc(t.threshold)}" min="0" step="any"></label></td>`
  +`<td class="bt-num"><label class="field"><span>등급 ${n} 주간 이율</span><input type="number" data-tier="rate" value="${esc(t.rate)}" min="0" max="100" step="any"></label></td>`
  +`<td class="bt-act"><button type="button" data-tier-remove="${i}" aria-label="${esc(removeLabel(t.name,n))}">지우기</button></td></tr>`;}).join('');
 return '<div class="table-wrap"><table class="bank-tier-table"><thead><tr><th class="bt-on">사용</th><th class="bt-emoji">이모지</th><th class="bt-name">등급 이름</th><th class="bt-num">시작 잔액 (스푼)</th><th class="bt-num">주간 이율 (%)</th><th class="bt-act">관리</th></tr></thead><tbody>'+body+'</tbody></table></div>';
}
// 표의 칸 → 목록(저장·줄 더하기·지우기 전에 지금 적은 값을 모은다)
export function collectTiers(root){
 return [...root.querySelectorAll('[data-tier-row]')].map(row=>{
  const t={id:row.dataset.tierId||'',name:'',emoji:'',threshold:0,rate:0,enabled:true};
  for(const e of row.querySelectorAll('[data-tier]'))t[e.dataset.tier]=e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value):String(e.value).trim();
  return t;
 });
}
// 저장 직전 줄 정리(2026-11-22 고침 1회차): 시작 잔액이 낮은 줄부터. 같은 값은 지금 차례 그대로, 번호(id)는 줄과 함께 옮겨 간다.
//  [+ 등급 추가]는 맨 아래에 줄을 더하므로, 아래·중간 등급(예: 새내기 100스푼)을 적어도 저장하면 제자리로 간다. 받은 목록은 고치지 않는다.
const sortKey=v=>{const n=Number(v);return Number.isFinite(n)?n:0;};
export function sortTiers(rows=[]){return rows.map((t,i)=>[t,i]).sort((a,b)=>sortKey(a[0]?.threshold)-sortKey(b[0]?.threshold)||a[1]-b[1]).map(([t])=>t);}
// 되돌리기 안전(고침 1회차): 저장할 때 기본 4칸(id silver·gold·diamond·black)의 시작 잔액·이율·켜짐을 예전 키에도 함께 적을 값.
//  0.23.0 으로 되돌려도 금액·이율·켜짐은 맞다(이름·더한 등급만 안 보인다). 지운 기본 줄의 예전 키는 그대로 둔다.
//  예전 키 4칸이 위로 갈수록 커지는 차례(0.23.0 의 저장 검사)를 지킬 수 없거나, 저장 검사에 걸릴 값이 있으면 예전 키는 건드리지 않는다({}).
export function legacyTierKeys(rows=[],config={}){
 const out={};
 for(const t of LEGACY_TIERS){
  const row=rows.find(r=>r&&r.id===t.id);if(!row)continue;
  const threshold=Number(row.threshold),rate=Number(row.rate);
  if(!Number.isFinite(threshold)||threshold<0||!Number.isFinite(rate)||rate<0||rate>100||(row.enabled!==undefined&&typeof row.enabled!=='boolean'))return{};
  out[t.id+'Threshold']=threshold;out[t.id+'Rate']=rate;out[t.id+'Enabled']=row.enabled!==false;
 }
 const chain=LEGACY_TIERS.map(t=>Number(Object.hasOwn(out,t.id+'Threshold')?out[t.id+'Threshold']:config?.[t.id+'Threshold']??t.threshold));
 return chain.some((x,i)=>i&&x<chain[i-1])?{}:out;
}
// [지우기] 단추 이름표(읽기 프로그램): 등급 이름이 있으면 "새싹 등급 지우기", 비면 지금처럼 "등급 2 지우기"
export function removeLabel(name,n){const s=String(name??'').trim();return s?`${s} 등급 지우기`:`등급 ${n} 지우기`;}
// 줄을 지운 뒤 키보드 초점: 같은 자리(다음 줄)의 [지우기], 없으면 [+ 등급 추가]
export function focusAfterRemove(box,index,fallback){(box?.querySelector(`[data-tier-remove="${index}"]`)||fallback)?.focus?.();}
