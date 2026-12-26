// 스티커 화면(방송 관리 → 콘텐츠 → 스티커, 2026-12-09 — 기획\스티커-20261209\설계.md 5-5).
// 엔진: /api/bot/f/sticker/book (src/bot/features/sticker.mjs). 탭 두 개: 도감(카테고리마다 접기 · 찾기 · 거르기) · 보상(스티커마다 보상 걸기).
// 색은 프로그램 색(var(--…))만 → 어두운 모드에서도 맞는다. 켜고 끄는 단추는 누르면 바로 저장(모든 기능 화면 규칙).
import {switchHtml,dockSwitch} from './board-kit.js';
import {headTip} from './games-ui.js';

const STYLE_ID='sk-style',OPEN_KEY='jl-sticker-open',esc0=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CSS=`
.sk{display:grid;gap:14px;max-width:1120px;font-size:15px;word-break:keep-all;overflow-wrap:break-word}
.sk [hidden]{display:none!important}
.sk-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:16px 18px;min-width:0}
.sk-sub{color:var(--muted);font-size:14px;margin:4px 0 0}
.sk-warn{color:var(--muted);font-size:14px;margin:0;padding:10px 12px;border-radius:10px;background:var(--soft)}
.sk-top{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px}
.sk-top b{font-size:20px;font-weight:800;color:var(--ink)}
.sk-bar{flex:1 1 220px;height:10px;border-radius:999px;background:var(--soft);overflow:hidden}
.sk-bar>span{display:block;height:100%;border-radius:999px;background:var(--accent)}
.sk-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}
.sk-tools input{flex:1 1 200px;min-height:40px;padding:8px 12px;border-radius:10px;border:1px solid var(--field-line,var(--line));background:var(--surface);color:var(--ink);font-size:15px}
.sk-chip{min-height:36px;padding:6px 14px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-size:14px;font-weight:700;cursor:pointer}
.sk-chip[aria-pressed="true"]{background:var(--blue-soft);border-color:var(--accent);color:var(--accent)}
.sk-main{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:14px;align-items:start}
@media (max-width:900px){.sk-main{grid-template-columns:1fr}.sk-side{order:-1;position:static}.sk-side .sk-empty{display:none}}
.sk-side{position:sticky;top:12px}
.sk-cat{border:1px solid var(--line);border-radius:14px;background:var(--surface);margin-bottom:10px}
.sk-cat>summary{display:flex;gap:10px;align-items:center;padding:12px 14px;cursor:pointer;font-weight:800;color:var(--ink);list-style:none}
.sk-cat>summary::-webkit-details-marker{display:none}
.sk .sk-cat>summary::before{content:'';flex:none;width:7px;height:7px;margin:0 4px 0 2px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(-45deg);transition:transform .15s}
.sk .sk-cat[open]>summary::before{transform:rotate(45deg)}
@media (prefers-reduced-motion:reduce){.sk .sk-cat>summary::before{transition:none}}
.sk-cat>summary span{margin-left:auto;font-size:13px;font-weight:700;color:var(--muted)}
.sk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;padding:0 12px 12px}
.sk-cell{position:relative;display:grid;justify-items:center;gap:4px;padding:10px 6px 8px;border-radius:12px;border:1px solid transparent;background:var(--soft);cursor:pointer;color:var(--ink);font:inherit;text-align:center;min-width:0}
.sk-cell:hover,.sk-cell[aria-current="true"]{border-color:var(--accent);background:var(--blue-soft)}
.sk-cell img,.sk-cell .sk-ph{width:64px;height:64px;object-fit:contain}
.sk-ph{display:grid;place-items:center;font-size:12px;color:var(--muted);border-radius:10px;background:var(--surface);overflow:hidden;padding:2px}
.sk-cell.no img,.sk-cell.no .sk-ph{opacity:.42;filter:grayscale(.7)}
.sk-cell em{font-style:normal;font-size:13px;font-weight:700;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;max-width:100%}
.sk-cell small{font-size:12px;color:var(--muted)}
.sk-n{position:absolute;top:6px;right:6px;font-size:12px;font-weight:800;background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:1px 7px;color:var(--ink)}
.sk-g{position:absolute;top:5px;left:6px;font-size:15px}
.sk-new{font-size:11px;font-weight:800;color:var(--accent);letter-spacing:.02em}
.sk-pick{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 14px;border-radius:12px;background:var(--blue-soft);border:2px solid var(--accent);font-weight:700}
.sk-pick button{margin-left:auto}
.sk-btn{min-height:42px;padding:8px 16px;border-radius:11px;font-size:15px;font-weight:700;cursor:pointer;background:var(--accent);color:#fff;border:0;white-space:nowrap}
.sk-btn.ghost{background:var(--soft);border:1px solid var(--line);color:var(--ink)}
.sk-btn:disabled{opacity:.5;cursor:not-allowed}
.sk-detail{display:grid;gap:8px;justify-items:center;text-align:center}
.sk-detail img,.sk-detail .sk-ph{width:140px;height:140px;object-fit:contain}
.sk-detail h3{margin:0;font-size:18px;color:var(--ink)}
.sk-dl{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;text-align:left;font-size:14px;width:100%;margin:4px 0}
.sk-dl dt{color:var(--muted);white-space:nowrap}.sk-dl dd{margin:0;color:var(--ink);font-weight:600}
.sk-rules{display:grid;gap:8px}
.sk-rule{display:grid;grid-template-columns:48px minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 12px;border-radius:12px;background:var(--soft)}
.sk-rule img,.sk-rule .sk-ph{width:48px;height:48px;object-fit:contain}
.sk-rule b{display:block;color:var(--ink)}.sk-rule span{font-size:13px;color:var(--muted)}
.sk-rule .sk-acts{display:flex;gap:6px;align-items:center}
.sk-form{display:grid;gap:12px}
.sk-row{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center}
.sk-row>label:first-child{min-width:120px;font-weight:700;color:var(--ink)}
.sk-row input[type=number]{width:84px;min-height:38px;padding:6px 8px;border-radius:9px;border:1px solid var(--field-line,var(--line));background:var(--surface);color:var(--ink);font-size:15px}
.sk-row select{width:auto;flex:0 1 auto;min-height:38px;padding:6px 8px;border-radius:9px;border:1px solid var(--field-line,var(--line));background:var(--surface);color:var(--ink);font-size:15px;max-width:100%}
.sk-row .sk-sub{flex-basis:100%;margin:0}
.sk-mini img,.sk-mini .sk-ph{width:56px;height:56px;object-fit:contain}
.sk-rule .jf-switch-k{display:none}
`;
function style(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);}
const won=n=>Number(n||0).toLocaleString('ko-KR');
const kst=ms=>Number.isFinite(ms)?new Date(ms).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'';
const kday=ms=>Number.isFinite(ms)?new Date(ms).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'numeric',day:'numeric'}):'';
// 규칙 한 줄 요약(화면)
export function ruleSummary(r,fundings=[]){
 const out=[];
 if(r.bankPct>0)out.push(`통장 ${r.bankPct}% 더`);
 if(r.roulette)out.push(`룰렛권 ${r.roulette.amount}장`);
 if(r.lotto)out.push(`복권 ${r.lotto.amount}장`);
 if(r.direct?.target==='funding')out.push(`${(fundings.find(f=>f.id===r.direct.fundingId)?.title)||'펀딩'} ${r.direct.pct}%`);
 if(r.direct?.target==='masil')out.push(`마실 ${r.direct.pct}%`);
 if(r.coupon)out.push(`쿠폰 ${r.coupon.pct}%`);
 return out.length?out.join(' · '):'보상 없음';
}
// 거르기 · 찾기: 판매 중(처음) | 다 보기 | 받은 것 | 보상 걸림
export function visible(s,{filter,query,book,rules}){
 const got=book?.[s.code],rule=rules.find(r=>r.code===s.code);
 if(filter==='selling'&&s.state!=='selling')return false;
 if(filter==='got'&&!got)return false;
 if(filter==='reward'&&!rule)return false;
 const q=String(query||'').trim();
 if(q&&!(s.label.includes(q)||String(s.price)===q.replace(/[^0-9]/g,'')))return false;
 return true;
}
const pic=(s,escape,size='')=>s?.thumb?`<img src="${escape(s.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-alt="${escape(s.label)}"${size}>`:`<span class="sk-ph">${escape(s?.label||'?')}</span>`;

export async function render({root,api,escape=esc0,head,toast=()=>{},isCurrent=()=>true,changed=()=>{},saved=()=>{}}){
 style();
 let data=null,tab='book',filter='selling',query='',sel=null,picking=false,edit=null,roulettes=null,busy=false;
 let open=new Set();try{const v=JSON.parse(localStorage.getItem(OPEN_KEY)||'null');if(Array.isArray(v))open=new Set(v.map(String));}catch{}
 const alive=()=>isCurrent();
 root.innerHTML=(head?head('스티커 앨범'):'<h1>스티커 앨범</h1>')+'<div class="sk" id="sk-box"><section class="sk-card"><p class="sk-sub">불러오는 중이에요.</p></section></div>';
 headTip(root,'스푼 스티커를 카테고리별로 모아 보고, 스티커마다 보상(통장 % 더·룰렛권·복권·펀딩/마실·쿠폰)을 걸 수 있어요. 새 스티커가 나오면 업데이트 없이 저절로 보여요.');
 const box=root.querySelector('#sk-box'),$=s=>box.querySelector(s);
 const all=()=>(data?.catalog?.categories||[]).flatMap(c=>c.stickers.map(s=>({...s,catTitle:c.title})));
 const byCode=code=>all().find(s=>s.code===code)||null;
 const rules=()=>data?.settings?.rules||[];
 async function load(){
  try{data=await api('f/sticker/book');}catch(e){if(alive()&&!data)box.innerHTML=`<section class="sk-card"><p class="sk-warn">${escape(e.message)}</p></section>`;return;}
  if(alive())paint();
 }
 async function saveSettings(next,ok){
  if(busy)return false;busy=true;
  try{await api('settings',{group:'stickerSettings',value:next,groupRevisions:{stickerSettings:data.groupRevision}});if(ok)toast(ok);await load();return true;}
  catch(e){toast(e.message);return false;}finally{busy=false;}
 }
 const keepOpen=()=>{try{localStorage.setItem(OPEN_KEY,JSON.stringify([...open]));}catch{}};

 // ── 그리기 ──
 function paint(){
  const sw=switchHtml('스티커 쓰기',data.enabled,{attrs:'data-onoff'});
  box.innerHTML=`<div class="calm-tabs" role="tablist">${[['book','앨범'],['reward','보상']].map(([id,l])=>`<button type="button" role="tab" data-tab="${id}" aria-selected="${id===tab}">${l}</button>`).join('')}</div>`
   +(data.enabled?'':`<p class="sk-warn">스티커가 꺼져 있어요. 켜면 받은 스티커를 세고 보상을 줘요.</p>`)
   +(data.catalog?'':`<p class="sk-warn">스티커 목록을 아직 못 받았어요. 인터넷이 이어지면 저절로 보여요.</p>`)
   +(tab==='book'?bookHtml():rewardHtml())+`<span data-sw hidden>${sw}</span>`;
  const swEl=box.querySelector('[data-sw] .jf-switch');if(swEl)dockSwitch(root,swEl);
  bind();
 }
 function cellHtml(s){
  const got=data.book?.[s.code],rule=rules().find(r=>r.code===s.code),isNew=got&&data.liveKey&&got.first?.liveKey===data.liveKey;
  return `<button type="button" class="sk-cell${got?'':' no'}" data-code="${escape(s.code)}" aria-current="${sel===s.code}" title="${escape(s.label)} · ${won(s.price)}스푼">`
   +(rule?'<span class="sk-g" aria-label="보상 걸림">🎁</span>':'')+(got?`<span class="sk-n">×${won(got.count)}</span>`:'')
   +pic(s,escape)+`<em>${escape(s.label)}</em><small>${won(s.price)}스푼</small>`
   +(isNew?'<span class="sk-new">NEW</span>':s.fresh?'<span class="sk-new">새로 나왔어요</span>':'')+'</button>';
 }
 function bookHtml(){
  const sel0=data.selling||{total:0,got:0},pct=sel0.total?Math.round(sel0.got/sel0.total*100):0,ctx={filter,query,book:data.book||{},rules:rules()};
  let html=picking?`<div class="sk-pick">🎁 보상을 걸 스티커를 눌러 주세요<button type="button" class="sk-btn ghost" data-pickstop>그만</button></div>`:'';
  html+=`<section class="sk-card"><div class="sk-top"><b>판매 중 ${won(sel0.total)}개 중 ${won(sel0.got)}개 모았어요</b><span class="sk-bar" aria-hidden="true"><span style="width:${pct}%"></span></span></div>`
   +`<div class="sk-tools"><input type="search" data-q placeholder="이름이나 스푼 수로 찾기" value="${escape(query)}" aria-label="스티커 찾기">`
   +[['selling','판매 중'],['all','다 보기'],['got','받은 것'],['reward','보상 걸림']].map(([id,l])=>`<button type="button" class="sk-chip" data-filter="${id}" aria-pressed="${filter===id}">${l}</button>`).join('')+'</div></section>';
  const groups=[],ended=[];
  for(const c of data.catalog?.categories||[]){
   const rows=c.stickers.filter(s=>visible(s,ctx));
   const now=rows.filter(s=>s.state==='selling'),old=rows.filter(s=>s.state!=='selling');ended.push(...old);
   if(now.length){const got=now.filter(s=>data.book?.[s.code]).length;groups.push(foldHtml('c'+c.id,c.title,`${got}/${now.length}`,now));}
  }
  if(ended.length)groups.push(foldHtml('ended','판매가 끝난 스티커',`${ended.length}개`,ended,true));
  // 목록에 없는 이름으로 받은 것(도감 열쇠 '?이름')
  const odd=filter==='selling'||filter==='reward'?[]:Object.entries(data.book||{}).filter(([k])=>k.startsWith('?')).map(([k,v])=>({code:k,label:k.slice(1),price:v.count?Math.round((v.spoons||0)/v.count):0,thumb:'',state:'ended'})).filter(s=>!query||s.label.includes(query));
  if(odd.length)groups.push(foldHtml('odd','목록에 없는 스티커',`${odd.length}개`,odd,true));
  const list=groups.length?groups.join(''):`<section class="sk-card"><p class="sk-sub">${filter==='got'?'아직 받은 스티커가 없어요.':filter==='reward'?'아직 보상을 건 스티커가 없어요.':'찾는 스티커가 없어요.'}</p></section>`;
  return html+`<div class="sk-main"><div>${list}</div><div class="sk-side">${detailHtml()}</div></div>`;
 }
 function foldHtml(key,title,count,rows,closedFirst=false){
  const isOpen=open.has(key)||(!closedFirst&&open.size===0&&key===firstKey());
  return `<details class="sk-cat" data-cat="${escape(key)}"${isOpen||query?' open':''}><summary><b>${escape(title)}</b><span>${escape(count)}</span></summary>`
   +(isOpen||query?`<div class="sk-grid">${rows.map(cellHtml).join('')}</div>`:'<div class="sk-grid" data-lazy></div>')+'</details>';
 }
 function firstKey(){const c=data.catalog?.categories?.find(c=>c.stickers.some(s=>s.state==='selling'));return c?'c'+c.id:'';}
 function detailHtml(){
  const s=sel&&(byCode(sel)||(sel.startsWith('?')?{code:sel,label:sel.slice(1),price:0,thumb:'',state:'ended'}:null));
  if(!s)return `<section class="sk-card sk-empty"><p class="sk-sub">스티커를 누르면 여기에 자세히 보여요.</p></section>`;
  const got=data.book?.[s.code],rule=rules().find(r=>r.code===s.code);
  const period=s.start||s.end?`${s.start?kst(s.start):''} ~ ${s.end?kst(s.end):'계속'}`:'';
  return `<section class="sk-card sk-detail">${s.image||s.thumb?`<img src="${escape(s.image||s.thumb)}" alt="" referrerpolicy="no-referrer" data-alt="${escape(s.label)}">`:pic(s,escape)}<h3>${escape(s.label)}</h3>`
   +`<dl class="sk-dl">${s.price?`<dt>값</dt><dd>${won(s.price)}스푼</dd>`:''}${s.catTitle?`<dt>카테고리</dt><dd>${escape(s.catTitle)}</dd>`:''}${period?`<dt>판매</dt><dd>${escape(period)}</dd>`:''}`
   +`<dt>받은 수</dt><dd>${got?won(got.count)+'개':'아직 없어요'}</dd>${got&&Number.isFinite(got.spoons)?`<dt>받은 스푼</dt><dd>${won(got.spoons)}스푼</dd>`:''}${got?.first?.at?`<dt>처음 받은 날</dt><dd>${kday(got.first.at)}</dd>`:''}`
   +`${rule?`<dt>보상</dt><dd>${escape(ruleSummary(rule,data.fundings))}</dd>`:''}</dl>`
   +(s.code.startsWith('?')?'':`<button type="button" class="sk-btn" data-rulefor="${escape(s.code)}">${rule?'보상 고치기':'🎁 보상 걸기'}</button>`)+'</section>';
 }
 function rewardHtml(){
  const list=rules();
  let html=`<section class="sk-card"><div class="sk-top"><b>스티커 보상</b><span style="margin-left:auto">${switchHtml('채팅에 보상 알리기',data.settings.chat,{attrs:'data-chat'})}</span></div>`
   +`<p class="sk-sub">보상을 건 스티커를 받으면, 통장 입금은 그대로 하고 정한 보상을 바로 더 줘요.<br>스티커 여러 개를 한 번에 보내면 룰렛권·복권·쿠폰은 개수만큼 곱해요.</p>`
   +`<div class="sk-tools"><button type="button" class="sk-btn" data-pickstart>＋ 스티커 고르기</button></div></section>`;
  html+=edit?editHtml():'';
  html+=list.length?`<section class="sk-card"><div class="sk-rules">${list.map(r=>{const s=byCode(r.code)||{code:r.code,label:r.title||r.code,thumb:''};
   return `<div class="sk-rule">${pic(s,escape)}<div><b>${escape(s.label)} · ${won(r.price)}스푼</b><span>${escape(ruleSummary(r,data.fundings))}</span></div><div class="sk-acts">${switchHtml('이 보상 쓰기',r.on!==false,{attrs:`data-ruleon="${escape(r.code)}"`})}<button type="button" class="sk-btn ghost" data-rulefor="${escape(r.code)}">고치기</button></div></div>`;}).join('')}</div></section>`
   :`<section class="sk-card"><p class="sk-sub">아직 보상을 건 스티커가 없어요.<br>[＋ 스티커 고르기]를 눌러 시작해요.</p></section>`;
  return html;
 }
 function editHtml(){
  const r=edit,s=byCode(r.code)||{code:r.code,label:r.title||r.code,thumb:''},on=v=>v?' checked':'';
  const rl=(roulettes||[{id:'basic',name:'기본 룰렛'}]).map(x=>`<option value="${escape(x.id)}"${(r.roulette?.rouletteId||'basic')===x.id?' selected':''}>${escape(x.name||x.id)}</option>`).join('');
  const fd=(data.fundings||[]).map(f=>`<option value="${escape(f.id)}"${r.direct?.fundingId===f.id?' selected':''}>${escape(f.title)}</option>`).join('');
  return `<section class="sk-card" data-edit><div class="sk-top"><span class="sk-mini">${pic(s,escape)}</span><b>${escape(s.label)} · ${won(r.price)}스푼</b></div><div class="sk-form" style="margin-top:12px">`
   +`<div class="sk-row"><label for="sk-bank">통장 더 넣기</label><input id="sk-bank" type="number" min="0" max="100" value="${r.bankPct||0}" data-f="bankPct"> %<p class="sk-sub">후원 스푼의 몇 %를 통장에 더 넣어요(0 = 안 함). 100스푼에 10%면 통장에 110스푼.</p></div>`
   +`<div class="sk-row"><label><input type="checkbox" data-f="rouletteOn"${on(r.roulette)}> 룰렛권</label><input type="number" min="1" max="1000" value="${r.roulette?.amount||1}" data-f="rouletteN" aria-label="룰렛권 장 수">장 <select data-f="rouletteId" aria-label="룰렛">${rl}</select></div>`
   +`<div class="sk-row"><label><input type="checkbox" data-f="lottoOn"${on(r.lotto)}> 복권</label><input type="number" min="1" max="1000" value="${r.lotto?.amount||1}" data-f="lottoN" aria-label="복권 장 수">장</div>`
   +`<div class="sk-row"><label for="sk-direct">펀딩·마실에 바로</label><select id="sk-direct" data-f="direct"><option value="">안 함</option><option value="funding"${r.direct?.target==='funding'?' selected':''}${fd?'':' disabled'}>펀딩에 더하기</option><option value="masil"${r.direct?.target==='masil'?' selected':''}>마실(실드 빼기)</option></select>`
   +`<select data-f="fundingId" aria-label="펀딩"${r.direct?.target==='funding'?'':' hidden'}>${fd}</select><input type="number" min="1" max="100" value="${r.direct?.pct||10}" data-f="directPct" aria-label="펀딩·마실 %"${r.direct?'':' hidden'}><span data-f="directPctL"${r.direct?'':' hidden'}>%</span><p class="sk-sub">통장은 그대로 두고, 후원 스푼의 % 만큼 펀딩·마실에 바로 넣어요.</p></div>`
   +`<div class="sk-row"><label><input type="checkbox" data-f="couponOn"${on(r.coupon)}> 쿠폰</label><input type="number" min="1" max="100" value="${r.coupon?.pct||10}" data-f="couponPct" aria-label="쿠폰 %"> % 더<p class="sk-sub">이번 방송 안에 그 청취자가 통장으로 !펀딩 +·!실드 - 를 하면 % 더 들어가요(한 사람 10장까지).</p></div>`
   +`<div class="sk-row"><button type="button" class="sk-btn" data-save>저장</button><button type="button" class="sk-btn ghost" data-cancel>취소</button>${rules().some(x=>x.code===r.code)?'<button type="button" class="sk-btn ghost" data-remove>보상 빼기</button>':''}</div></div></section>`;
 }
 function readEdit(){
  const f=n=>box.querySelector(`[data-edit] [data-f="${n}"]`),num=(n,min,max)=>Math.max(min,Math.min(max,Math.floor(Number(f(n)?.value)||0)));
  const d=f('direct')?.value||'';
  return{...edit,bankPct:num('bankPct',0,100),roulette:f('rouletteOn')?.checked?{amount:num('rouletteN',1,1000),rouletteId:f('rouletteId')?.value||'basic'}:null,
   lotto:f('lottoOn')?.checked?{amount:num('lottoN',1,1000)}:null,
   direct:d==='funding'?{target:'funding',fundingId:f('fundingId')?.value||'',pct:num('directPct',1,100)}:d==='masil'?{target:'masil',pct:num('directPct',1,100)}:null,
   coupon:f('couponOn')?.checked?{pct:num('couponPct',1,100)}:null};
 }
 function startEdit(code){
  const s=byCode(code),old=rules().find(r=>r.code===code);
  edit=old?structuredClone(old):{code,title:s?.label||code,price:s?.price||1,category:null,on:true,bankPct:0,roulette:null,lotto:{amount:1},direct:null,coupon:null};
  picking=false;tab='reward';changed();paint();
  if(!roulettes)api('rewards/options').then(d=>{roulettes=Array.isArray(d?.roulettes)&&d.roulettes.length?d.roulettes:null;if(alive()&&edit&&tab==='reward')paint();}).catch(()=>{});
 }
 function bind(){
  box.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;paint();});
  box.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;paint();});
  const q=$('[data-q]');if(q){q.oninput=()=>{query=q.value;const pos=q.selectionStart;paint();const n=$('[data-q]');n?.focus();try{n?.setSelectionRange(pos,pos);}catch{}};}
  box.querySelectorAll('details[data-cat]').forEach(d=>d.addEventListener('toggle',()=>{const k=d.dataset.cat;if(d.open){open.add(k);keepOpen();if(d.querySelector('[data-lazy]')){paint();return;}}else{open.delete(k);keepOpen();}}));
  box.querySelectorAll('[data-code]').forEach(b=>b.onclick=()=>{const code=b.dataset.code;if(picking&&!code.startsWith('?')){startEdit(code);return;}sel=code;paint();if(innerWidth<=900)box.querySelector('.sk-detail')?.scrollIntoView({block:'nearest'});});
  box.querySelectorAll('img[data-alt]').forEach(img=>img.addEventListener('error',()=>{const ph=document.createElement('span');ph.className='sk-ph';ph.textContent=img.dataset.alt||'?';img.replaceWith(ph);},{once:true}));
  box.querySelectorAll('[data-rulefor]').forEach(b=>b.onclick=()=>startEdit(b.dataset.rulefor));
  $('[data-pickstart]')?.addEventListener('click',()=>{picking=true;tab='book';filter='selling';paint();});
  $('[data-pickstop]')?.addEventListener('click',()=>{picking=false;paint();});
  const onoff=root.querySelector('.page-head [data-onoff]')||$('[data-onoff]');
  if(onoff)onoff.onclick=()=>void saveSettings({...data.settings,enabled:!data.enabled},data.enabled?'스티커를 껐어요.':'스티커를 켰어요.');
  const chat=$('[data-chat]');if(chat)chat.onclick=()=>void saveSettings({...data.settings,chat:!data.settings.chat},'채팅 알림을 바꿨어요.');
  box.querySelectorAll('[data-ruleon]').forEach(b=>b.onclick=()=>{const code=b.dataset.ruleon;void saveSettings({...data.settings,rules:rules().map(r=>r.code===code?{...r,on:r.on===false}:r)},'보상을 바꿨어요.');});
  const ed=$('[data-edit]');
  if(ed){
   ed.addEventListener('input',()=>changed());ed.addEventListener('change',()=>changed());
   const dir=ed.querySelector('[data-f="direct"]');dir?.addEventListener('change',()=>{const v=dir.value;ed.querySelector('[data-f="fundingId"]').hidden=v!=='funding';for(const n of ['directPct','directPctL'])ed.querySelector(`[data-f="${n}"]`).hidden=!v;});
   ed.querySelector('[data-cancel]').onclick=()=>{edit=null;saved();paint();};
   ed.querySelector('[data-remove]')?.addEventListener('click',async()=>{const code=edit.code;if(await saveSettings({...data.settings,rules:rules().filter(r=>r.code!==code)},'보상을 뺐어요.')){edit=null;saved();paint();}});
   ed.querySelector('[data-save]').onclick=async()=>{
    const r=readEdit();
    if(!(r.bankPct>0||r.roulette||r.lotto||r.direct||r.coupon)){toast('보상을 하나 이상 골라 주세요.');return;}
    if(r.direct?.target==='funding'&&!r.direct.fundingId){toast('넣을 펀딩을 골라 주세요.');return;}
    const next=rules().some(x=>x.code===r.code)?rules().map(x=>x.code===r.code?r:x):[...rules(),r];
    if(await saveSettings({...data.settings,rules:next},'보상을 저장했어요.')){edit=null;saved();sel=r.code;paint();}
   };
  }
 }
 await load();
}
