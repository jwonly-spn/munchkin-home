// 지급 빠르게(2026-12-12 대격변 묶음 3): 채팅에서 청취자 닉네임을 누르면 뜨는 작은 창 — 룰렛권·복권·포인트·통장을 주고 빼기.
//  · 하는 일은 DJ 가 채팅에 치는 명령과 같다(엔진 POST /api/bot/dj-give → dj-give.mjs 가 !룰렛지급 등을 DJ 의 채팅 한 줄처럼 처리 — 새 권한 없음).
//    고를 수 있는 일은 그 봇에 그 명령이 있을 때만(GET /api/bot/dj-give). 봇이 방송에서 일하지 않으면 고를 수 없고 [청취자 카드]만.
//  · 수를 적고 [○○ 주기]를 누르는 것이 확인이다 → 그 뒤 5초 [되돌리기](undo-band.js — 되돌리면 아예 하지 않는다).
//  · 기능 찾기(Ctrl+K)에서 "룰렛지급 보리 3"처럼 적어도 같은 창이 뜬다(giveSearchRows). 닉네임 후보는 이번 방송 채팅에 보인 사람만 —
//    이 화면의 메모리에만 두고(저장·밖으로 보내기 없음) 방송이 바뀌면 버린다.
//  봇 화면 규칙: dialogs.js 를 쓰지 않는다(묻는 창은 calm 과 같은 <dialog class="ask-dialog">) · 글 칸 Enter 는 한글 조합 중이 아닐 때만.
import {laterToast} from './undo-band.js';

export const GIVE_TEXT=Object.freeze({
 card:'청취자 카드',cancel:'취소',off:'봇이 방송에서 일할 때만 줄 수 있어요.',loading:'고를 수 있는 일을 확인하고 있어요',
 none:'이 봇에서 쓸 수 있는 지급 명령이 없어요.',amount:'수',roulette:'룰렛',how:'DJ가 채팅에 치는 명령과 같아요. 누른 뒤 5초 안에 되돌릴 수 있어요.',
 sent:'봇에게 보냈어요. 곧 채팅에 답이 올라가요.',failed:'봇이 처리하지 못했어요. 작동 기록을 봐 주세요.',
});
// 단위마다 빠른 수 단추
const QUICK={'장':[1,5,10],'포인트':[10,100,1000],'스푼':[10,100,1000]};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>Number(v||0).toLocaleString('ko-KR');
// "복권 3장 주기" · "룰렛권 2장 빼기" · "통장에 100스푼 넣기"
export function giveLabel(a,amount){
 if(!a)return '';
 const n=Number(amount)>0?num(amount)+a.unit:'';
 if(a.id==='bank-give')return n?`통장에 ${n} 넣기`:a.label;
 if(a.id==='bank-take')return n?`통장에서 ${n} 빼기`:a.label;
 const [thing,verb]=a.label.split(' ');if(!n)return a.label;return thing===a.unit?`${n} ${verb}`:`${thing} ${n} ${verb}`;
}
// 받은 일·결과 → 알릴 글(봇의 답 첫 줄 — 채팅에 올라간 것과 같은 글)
export function resultText(r){
 if(r?.ok===false)return (Array.isArray(r.replies)&&r.replies[0]?String(r.replies[0]).replace(/\s*\n\s*/g,' · ')+' — ':'')+GIVE_TEXT.failed;
 const first=Array.isArray(r?.replies)?r.replies.find(Boolean):'';
 return first?String(first).replace(/\s*\n\s*/g,' · ').slice(0,160):GIVE_TEXT.sent;
}

// ── 이번 방송 채팅에 보인 사람(메모리만) ──
let people=[],peopleLive=null,peopleAt=0,options=null,optionsAt=0;
export function rememberPeople(rows,liveId=null){
 if(liveId!==peopleLive){people=[];peopleLive=liveId;}
 const byTag=new Map(people.map(p=>[p.tag,p]));
 for(const r of Array.isArray(rows)?rows:[]){
  const tag=String(r?.tag||'').trim().toLowerCase(),nickname=String(r?.nickname||'').trim().slice(0,100);
  if(!/^jl-\d{1,15}$/.test(tag)||!nickname)continue;
  byTag.delete(tag);byTag.set(tag,{tag,nickname});
 }
 people=[...byTag.values()].slice(-300);
 return people;
}
export const chatPeople=()=>people.slice();
// 채팅 줄을 받아 사람 목록을 새로(2초 안에 다시 부르면 그대로)
export async function loadPeople(fetchImpl=(...a)=>fetch(...a)){
 if(Date.now()-peopleAt<2000)return people;peopleAt=Date.now();
 try{const r=await fetchImpl('/api/open-chat?only=listener',{cache:'no-store'});const d=await r.json();rememberPeople(d?.rows,d?.liveId??null);}catch{}
 return people;
}
export async function loadOptions(api,{fresh=false}={}){
 if(!fresh&&options&&Date.now()-optionsAt<5000)return options;
 try{options=await api('dj-give');optionsAt=Date.now();}catch{options={ready:false,actions:[],roulettes:[]};optionsAt=Date.now();}
 return options;
}
export const knownOptions=()=>options;

// ── 기능 찾기(Ctrl+K) 줄 ──
// 낱말 → 일. 앞에서부터 처음 맞는 것(빼기 낱말이 있으면 빼기 쪽).
const TAKE=/(빼|회수|차감|뺏)/,GIVE_WORD=/(지급|주기|줘|넣|선물)/;
export function wordActions(text){
 const t=String(text||'').replace(/^!/,'');
 if(/룰렛/.test(t))return [TAKE.test(t)?'roulette-take':'roulette-give'];
 if(/복권/.test(t))return['lotto-give'];
 if(/포인트/.test(t))return['points-give'];
 if(/통장/.test(t))return [TAKE.test(t)?'bank-take':'bank-give'];
 if(GIVE_WORD.test(t))return['roulette-give','lotto-give','points-give','bank-give'];
 if(TAKE.test(t))return['roulette-take','bank-take'];
 return[];
}
const squash=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[\s._·\-]+/g,'');
// text = 찾기 칸 글 · list = 채팅에 보인 사람 · actions = 고를 수 있는 일 → [{give:{action,tag,nickname,amount},name,hint}] (6줄까지)
//  지급 낱말(룰렛·복권·포인트·통장·지급·빼기 …)이 있을 때만 줄을 만든다. 닉네임이 없으면 최근에 채팅한 사람부터.
//  "룰렛"·"복권"처럼 화면 이름만 적었으면(주기·빼기 낱말도, 닉네임·수도 없으면) 줄을 만들지 않는다 — Enter 가 그 화면을 열게.
export function giveSearchRows(text,{list=people,actions=options?.actions||[]}={}){
 const words=String(text||'').trim().split(/\s+/).filter(Boolean);if(!words.length||!actions.length)return[];
 let amount=0;const rest=[],said=[];
 for(const w of words){if(wordActions(w).length){said.push(w);continue;}if(/^\d{1,10}$/.test(w)&&!amount){amount=Number(w);continue;}rest.push(w);}
 // 낱말을 모아 한 번에 본다("룰렛 빼기" = 룰렛권 빼기)
 const ids=wordActions(said.join(''));
 if(!ids.length)return[];
 const verb=words.some(w=>GIVE_WORD.test(w)||TAKE.test(w));if(!verb&&!rest.length&&!amount)return[];
 const acts=ids.map(id=>actions.find(a=>a.id===id)).filter(Boolean);if(!acts.length)return[];
 const q=squash(rest.join(''));
 const who=(q?list.filter(p=>squash(p.nickname).includes(q)):list.slice()).reverse();
 const out=[];
 for(const p of who){for(const a of acts){if(out.length>=6)return out;const n=amount>0&&amount<=a.max?amount:0;out.push({give:{action:a.id,tag:p.tag,nickname:p.nickname,amount:n},name:`${p.nickname}님 ${giveLabel(a,n)}`,hint:'지급 · 채팅에 보인 사람'});}}
 return out;
}

// ── 창 ──
// row = {tag, nickname} · action/amount = 처음 고른 것(기능 찾기에서 왔을 때) · openCard = [청취자 카드](없으면 단추 없음)
export async function openGiveMenu({api,toast=()=>{},row,action='',amount=0,openCard=null,valid=null}={}){
 const tag=String(row?.tag||'').trim().toLowerCase(),nickname=String(row?.nickname||'').trim()||'청취자';
 if(!/^jl-\d{1,15}$/.test(tag)){if(typeof openCard==='function')return openCard(row);return;}
 document.querySelector('dialog.gv-dialog')?.close();
 const d=document.createElement('dialog');d.className='ask-dialog mk-feel wd-dialog gv-dialog';d.setAttribute('aria-labelledby','gv-title');
 d.innerHTML=`<h2 id="gv-title">${esc(nickname)}님${valid?` · ${esc(tag)}`:''}</h2><p class="gv-sub" data-gv-sub>${esc(GIVE_TEXT.loading)}</p><div class="gv-body" data-gv-body></div>`
  +`<div class="ask-actions gv-actions">${typeof openCard==='function'?`<button type="button" class="gv-card" data-gv="card">${esc(GIVE_TEXT.card)}</button><span class="calm-spacer"></span>`:''}<button type="button" data-gv="cancel">${esc(GIVE_TEXT.cancel)}</button><button type="button" class="primary" data-gv="go" disabled>${esc(GIVE_TEXT.loading)}</button></div>`;
 document.body.append(d);
 const prev=document.activeElement;
 const close=()=>{try{d.close();}catch{}d.remove();try{if(prev?.isConnected)prev.focus({preventScroll:true});}catch{}};
 d.addEventListener('close',()=>{if(d.isConnected)d.remove();});
 try{d.showModal();}catch{d.setAttribute('open','');}
 // 수 칸 처음 값은 1(사용성 점검 21 — 비어 있어 확인 단추가 흐렸다). 찾기에서 수를 적고 왔으면 그 수.
 const st={action:'',amount:Number(amount)>0?Number(amount):1,roulette:''};
 const $=s=>d.querySelector(s),go=$('[data-gv="go"]');
 const opts=await loadOptions(api,{fresh:true});
 if(!d.isConnected)return;
 const acts=Array.isArray(opts?.actions)?opts.actions:[],roulettes=Array.isArray(opts?.roulettes)?opts.roulettes:[];
 st.action=acts.some(a=>a.id===action)?action:(acts[0]?.id||'');st.roulette=roulettes[0]?.id||'';
 const cur=()=>acts.find(a=>a.id===st.action)||null;
 function paint(){
  const a=cur();
  $('[data-gv-sub]').textContent=!opts?.ready?GIVE_TEXT.off:!acts.length?GIVE_TEXT.none:GIVE_TEXT.how;
  if(!a){$('[data-gv-body]').innerHTML='';go.disabled=true;go.textContent=GIVE_TEXT.cancel;go.hidden=true;return;}
  go.hidden=false;
  const quick=QUICK[a.unit]||[1,5,10];
  $('[data-gv-body]').innerHTML=`<div class="gv-acts" role="group" aria-label="할 일">${acts.map(x=>`<button type="button" class="gv-act" data-gv-act="${esc(x.id)}" aria-pressed="${x.id===a.id}">${esc(x.label)}</button>`).join('')}</div>`
   +(a.roulette&&roulettes.length>1?`<label class="gv-row"><span>${esc(GIVE_TEXT.roulette)}</span><select data-gv-roulette>${roulettes.map(r=>`<option value="${esc(r.id)}"${r.id===st.roulette?' selected':''}>${esc(r.name)}</option>`).join('')}</select></label>`:'')
   +`<div class="gv-row"><label for="gv-amount">${esc(GIVE_TEXT.amount)}</label><span class="gv-amount"><input id="gv-amount" type="number" inputmode="numeric" min="1" max="${a.max}" step="1" value="${st.amount>0&&st.amount<=a.max?st.amount:''}" data-gv-amount><em>${esc(a.unit)}</em></span>`
   +`<span class="gv-quick">${quick.filter(n=>n<=a.max).map(n=>`<button type="button" data-gv-quick="${n}">${num(n)}</button>`).join('')}</span></div>`;
  label();
 }
 function label(){
  const a=cur(),n=st.amount;const ok=Boolean(a)&&Number.isSafeInteger(n)&&n>=1&&n<=a.max;
  go.disabled=!ok;go.textContent=a?giveLabel(a,ok?n:0):GIVE_TEXT.cancel;
 }
 paint();
 setTimeout(()=>{try{$('[data-gv-amount]')?.focus();}catch{}},0);
 d.addEventListener('input',e=>{if(e.target.matches?.('[data-gv-amount]')){st.amount=Math.trunc(Number(e.target.value));label();}});
 d.addEventListener('change',e=>{if(e.target.matches?.('[data-gv-roulette]'))st.roulette=String(e.target.value||'');});
 d.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.matches?.('[data-gv-amount]')){e.preventDefault();if(!go.disabled)go.click();}});
 d.addEventListener('click',e=>{
  const b=e.target.closest?.('button');if(!b||!d.contains(b))return;
  if(b.dataset.gvAct){st.action=b.dataset.gvAct;paint();try{$('[data-gv-amount]')?.focus();}catch{}return;}
  if(b.dataset.gvQuick){st.amount=Number(b.dataset.gvQuick);const i=$('[data-gv-amount]');if(i)i.value=String(st.amount);label();return;}
  const what=b.dataset.gv;
  if(what==='cancel'){close();return;}
  if(what==='card'){close();void openCard?.(row);return;}
  if(what==='go'&&!go.disabled){
   if(valid&&!valid(tag)){close();return toast('청취자를 다시 선택해 주세요.');}
   const a=cur(),body={action:a.id,tag,amount:st.amount,...(a.roulette?{roulette:st.roulette}:{})};
   close();
   void laterToast({label:`${nickname}님 ${giveLabel(a,st.amount)}`,run:()=>api('dj-give',body),toast,done:resultText});
  }
 });
}
