import {lidHtml} from './listener-id.js';
import {tipHtml,wireCalm} from './calm-ui.js';
import {managerHow,BOT_NAME_DEFAULT} from './manager-note.js';
// 매니저 지정(방송 관리 → 봇 설정 → 매니저 명령 화면 안의 칸, 2026-10-07 사용자): DJ 가 고른 청취자를 봇이 매니저로 알아본다(엔진 src/bot/bot-managers.mjs).
// 스푼 API 봇은 채팅만으로는 누가 매니저인지 알 수 없다(입장 알림은 봇 계정이 매니저일 때만 온다) → 운세·매니저 명령에서 매니저를 못 알아봤다.
// 최근 채팅한 사람·지금 방송에 있는 사람에서 골라 넣고, 목록에서 뺀다. 닉네임(또는 jl-번호)으로 기록에서 찾을 수도 있다. 누르면 바로 저장된다.
// 엔진: GET bot-managers(?q=찾을 말) · POST bot-managers {action:'add'|'remove', userId, q}
// 화면이 보일 때만 4초마다 새로 읽고, 바뀐 칸만 다시 그린다(찾는 칸에 적던 글은 건드리지 않는다).
export const BM_STYLE_ID='bm-ui-style';
// 프로그램 색(refined-theme.css 의 var(--…))만 쓴다 → 어두운 화면에서도 그대로 맞는다.
// 2026-11-07 화면 정리: 글자를 한 단계 줄이고, 설명은 제목 옆 ⓘ, 찾기 칸과 목록 고르기를 한 줄에, 고를 사람 목록은 높이를 정해 그 안에서 내린다.
export const BM_CSS=`
.bm h3{font-size:13px;font-weight:700;color:var(--muted);margin:12px 0 0}
.bm .bm-count{color:var(--muted);font-weight:650;font-size:13px;margin-left:4px}
.bm-warn{color:var(--muted);font-size:12.5px;margin-top:2px}
.bm-spoon{margin:6px 0 0;padding:8px 12px;border-radius:10px;background:var(--soft);font-size:13px;color:var(--ink)}
.bm-spoon .bm-spoon-how{display:inline-block;margin:0 0 0 4px}
.bm-spoon details.bm-spoon-how>summary{display:inline;padding:0;font-size:13px;line-height:1.6;cursor:pointer;color:var(--accent);font-weight:700;text-decoration:underline;text-underline-offset:3px}
.bm-spoon .bm-spoon-how[open]{display:block;margin:6px 0 0}
.bm-spoon ol{margin:6px 0 0;padding-left:20px;line-height:1.6}
.bm-list{list-style:none;margin:4px 0 0;padding:0;display:grid;grid-auto-rows:max-content}
.bm-list li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center;min-height:44px;padding:5px 2px;border-bottom:1px solid var(--line)}
.bm-list li:last-child{border-bottom:0}
.bm-list .who{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;min-width:0;font-size:14px;font-weight:650;overflow-wrap:break-word;word-break:keep-all}
.bm-list .tag{color:var(--muted);font-size:12.5px;font-weight:600}
.bm-list .side{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:flex-end}
.bm-list .bm-empty{display:block;min-height:0;color:var(--muted);text-align:left;padding:8px 2px;font-size:13px;border-bottom:0}
#bm-pick{max-height:320px;overflow:auto}
.bm-pick{margin-top:12px;border-top:1px solid var(--line);padding-top:4px;display:grid;gap:8px}
.bm-pick-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.bm .bm-search{display:flex;flex:0 1 300px;min-width:180px}
.bm .bm-search span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.bm .bm-search input{font-size:14px;min-height:36px;width:100%;box-sizing:border-box}
.bm .bm-add{border-color:var(--accent);color:var(--accent);background:var(--blue-soft)}
@media(max-width:560px){.bm-list li{grid-template-columns:minmax(0,1fr)}.bm-list .side{justify-content:flex-start}}
`;
// 2026-11-17 UI 검토 B10: 이 칸은 '먼치킨 명령을 맡길 사람'이다 — 알림 띠·큰 창의 '먼치킨 봇을 스푼 매니저로 지정'(스푼 앱에서 하는 일)과 같은 낱말 '매니저로 지정'을 쓰지 않는다.
// 2026-11-23: 스푼 안의 봇 계정은 "먼치킨 봇(@junlive)"이라 부른다("먼치킨 계정"은 로그인 계정 — 먼치킨.com·추억앨범과 같은 계정).
//  (엔진 열쇠·저장 모양 bot-managers 는 그대로)
export const BM_TEXT=Object.freeze({
 title:'먼치킨 명령 맡길 사람',
 note:'스푼 API 봇은 채팅만으로는 누가 매니저인지 알 수 없어요. 여기에 넣은 사람은 봇이 매니저로 알아보고 매니저 명령을 맡겨요. 스푼 앱의 매니저 설정은 바뀌지 않아요.',
 warn:'명령을 맡긴 사람은 운세·통장 지급·룰렛 지급처럼 "DJ·매니저 전용" 명령을 모두 쓸 수 있어요. 믿을 수 있는 사람만 넣어 주세요.',
 off:'지금은 스푼 API 봇이 일하지 않아 이 목록을 쓰지 않아요. 스푼 API 봇으로 방송할 때 매니저로 알아봐요.',
 none:'아직 명령을 맡긴 사람이 없어요. 아래에서 골라 넣어 주세요.',
 spoon:'먼치킨 봇(@junlive)을 스푼 매니저로 지정하는 것은 이 화면이 아니라 스푼 앱에서 해요.',
 spoonHow:'하는 법'
});
// 봇 프로그램의 봇은 하나뿐이라 "스푼 API 봇" 대신 그냥 "봇"이라고 부른다(2026-10-19 결정). 통합판은 예전 방식의 봇과 구분하려고 위 글 그대로.
export const BM_TEXT_BOT=Object.freeze({
 ...BM_TEXT,
 note:'봇은 채팅만으로는 누가 매니저인지 알 수 없어요. 여기에 넣은 사람은 봇이 매니저로 알아보고 매니저 명령을 맡겨요. 스푼 앱의 매니저 설정은 바뀌지 않아요.',
 off:'지금은 봇이 꺼져 있어 이 목록을 쓰지 않아요. 봇을 켜고 방송하면 매니저로 알아봐요.'
});
const botProgram=()=>typeof window!=='undefined'&&window.junApp?.program==='bot';
export const bmText=(bot=botProgram())=>bot?BM_TEXT_BOT:BM_TEXT;
export const PICK_TABS=Object.freeze([['chat','최근 채팅한 사람'],['here','지금 방송에 있는 사람']]);
const norm=v=>String(v??'').normalize('NFC').trim().toLowerCase();
// 찾는 말로 거르기(닉네임·jl-번호). 같은 사람은 한 번만.
export function filterPeople(rows,text){
 const q=norm(text),seen=new Set(),out=[];
 for(const p of Array.isArray(rows)?rows:[]){if(!p||seen.has(p.userId))continue;if(q&&!norm(p.nickname).includes(q)&&!norm(p.tag).includes(q))continue;seen.add(p.userId);out.push(p);}
 return out;
}
// 고를 사람: 찾는 말이 있으면 최근 채팅·지금 방송·기록에서 찾은 사람을 모두 거르고, 없으면 고른 탭의 목록
export function pickRows(data,tab,text){
 const d=data||{};
 if(norm(text))return filterPeople([...(d.chatters||[]),...(d.listeners||[]),...(d.found||[])],text);
 return filterPeople(tab==='here'?d.listeners:d.chatters,'');
}
const whoHtml=(p,escape)=>`<span class="who"><button type="button" class="mgr-name" data-bm-card="${escape(p?.tag)}" title="청취자 카드 보기">${escape(p?.nickname||p?.tag)}</button>${lidHtml(p?.tag,{escape})}${p?.present?'<span class="calm-tag">지금 방송에 있어요</span>':''}</span>`;
// 지정한 매니저 한 줄([빼기])
export function appointedRowHtml(p,escape){return `<li data-bm-id="${escape(p?.userId)}">${whoHtml(p,escape)}<span class="side"><button type="button" class="mgr-small" data-bm-remove="${escape(p?.userId)}" aria-label="${escape(p?.nickname||p?.tag)} 에게 맡긴 명령 빼기">빼기</button></span></li>`;}
// 고를 사람 한 줄([명령 맡기기] 또는 "맡김" — 2026-11-17 B10, 예전 [매니저로 지정]·"지정됨")
export function pickRowHtml(p,escape){return `<li data-bm-id="${escape(p?.userId)}">${whoHtml(p,escape)}<span class="side">${p?.appointed?'<span class="mgr-pill done">맡김</span>':`<button type="button" class="mgr-small bm-add" data-bm-add="${escape(p?.userId)}" aria-label="${escape(p?.nickname||p?.tag)} 에게 먼치킨 명령 맡기기">명령 맡기기</button>`}</span></li>`;}
export function appointedHtml(rows,escape){const list=Array.isArray(rows)?rows:[];return list.length?list.map(p=>appointedRowHtml(p,escape)).join(''):`<li class="bm-empty">${escape(BM_TEXT.none)}</li>`;}
// 고를 사람이 없을 때 한 줄
export function pickEmptyText(data,tab,text,{bot=botProgram()}={}){
 if(norm(text))return bot?'찾는 청취자가 없어요. 봇이 켜진 방송에서 채팅하거나 들어온 사람만 찾을 수 있어요.':'찾는 청취자가 없어요. 스푼 API 봇 방송에서 채팅하거나 들어온 사람만 찾을 수 있어요.';
 if(!data?.live)return '방송 중일 때 최근 채팅한 사람과 지금 방송에 있는 사람이 보여요. 닉네임으로 찾을 수도 있어요.';
 return tab==='here'?'지금 방송에 있는 사람을 아직 확인하지 못했어요.':'이번 방송에서 아직 채팅한 사람이 없어요.';
}
export function pickHtml(data,tab,text,escape){const rows=pickRows(data,tab,text);return rows.length?rows.map(p=>pickRowHtml(p,escape)).join(''):`<li class="bm-empty">${escape(pickEmptyText(data,tab,text))}</li>`;}
export function sectionHtml(escape,{bot=botProgram()}={}){
 const live=globalThis.window?.junApp?.program==='studio';
 const T=live?{...BM_TEXT,note:'최근 채팅이나 청취자 목록에서 명령을 맡길 사람을 골라요. 스푼 앱의 매니저 설정은 바뀌지 않아요.'}:bmText(bot);
 return `<section class="panel bm" aria-labelledby="bm-title"><h2 id="bm-title">${escape(T.title)}<span class="bm-count" id="bm-count"></span> ${tipHtml(T.note)}</h2>
  <div class="bm-spoon"${live?' hidden':''}>${escape(T.spoon)} <details class="bm-spoon-how"><summary>${escape(T.spoonHow)}</summary><ol>${managerHow(BOT_NAME_DEFAULT).slice(0,2).map(t=>'<li>'+escape(t)+'</li>').join('')}</ol></details></div>
  <p class="bm-warn">${escape(T.warn)}</p>
  <div class="mgr-note" id="bm-off" role="note" hidden>${escape(T.off)}</div>
  <h3>명령을 맡긴 사람</h3><ul class="bm-list" id="bm-rows" aria-live="polite"></ul>
  <div class="bm-pick"><h3>골라서 넣기</h3>
   <div class="bm-pick-bar"><label class="bm-search"><span>닉네임으로 찾기</span><input id="bm-q" type="search" maxlength="50" autocomplete="off" placeholder="${live?'닉네임 또는 고유닉으로 찾기':'닉네임이나 청취자 번호로 찾기'}"></label>
   <div class="mgr-chips" role="group" aria-label="고를 사람 목록" id="bm-tabs">${PICK_TABS.map(([k,t])=>`<button type="button" data-bm-tab="${k}">${escape(t)}</button>`).join('')}</div></div>
   <ul class="bm-list" id="bm-pick" aria-live="polite"></ul></div></section>`;
}
function ensureStyle(){if(typeof document==='undefined'||document.getElementById(BM_STYLE_ID))return;const el=document.createElement('style');el.id=BM_STYLE_ID;el.textContent=BM_CSS;document.head.append(el);}

// box 안에 칸을 그리고 움직인다. → 멈추기 함수
export function mountBotManagers({box,api,escape,toast,isCurrent=()=>true,openListenerCard}){
 if(!box)return()=>{};
 ensureStyle();box.innerHTML=sectionHtml(escape);wireCalm(box);
 const $=s=>box.querySelector(s),input=$('#bm-q');
 let data=null,tab='chat',stopped=false,timer=null,searchTimer=null,busy=false;const keys={rows:'',pick:''};
 const alive=()=>!stopped&&isCurrent();
 function paint(force=false){
  if(!data||!alive())return;
  $('#bm-off').hidden=data.applies!==false;
  $('#bm-count').textContent=data.rows?.length?`${data.rows.length}명`:'';
  const rk=JSON.stringify(data.rows||[]);if(force||rk!==keys.rows){keys.rows=rk;$('#bm-rows').innerHTML=appointedHtml(data.rows,escape);}
  for(const b of box.querySelectorAll('[data-bm-tab]'))b.setAttribute('aria-pressed',String(b.dataset.bmTab===tab));
  $('#bm-tabs').hidden=Boolean(norm(input.value));
  const text=input.value,pk=JSON.stringify([pickRows(data,tab,text),tab,text,data.live]);if(force||pk!==keys.pick){keys.pick=pk;$('#bm-pick').innerHTML=pickHtml(data,tab,text,escape);}
 }
 async function load(force=false){
  if(!alive())return;
  const q=input.value.trim();let next;
  try{next=await api('bot-managers'+(q?'?q='+encodeURIComponent(q):''));}catch(e){if(force)toast?.(e.message);return;}
  if(!alive()||input.value.trim()!==q)return;data=next;paint(force);
 }
 const schedule=()=>{clearTimeout(timer);if(stopped)return;timer=setTimeout(async()=>{if(typeof document==='undefined'||document.visibilityState!=='hidden')if(!busy)await load();schedule();},4000);};
 async function change(action,userId,button){
  if(busy)return;busy=true;if(button)button.disabled=true;
  const nameIn=d=>[...(d?.rows||[]),...(d?.chatters||[]),...(d?.listeners||[]),...(d?.found||[])].find(p=>String(p.userId)===String(userId))?.nickname;
  try{
   const before=nameIn(data),r=await api('bot-managers',{action,userId:Number(userId),q:input.value.trim()});
   if(!alive())return;data=r;paint(true);
   const name=r.row?.nickname||before||nameIn(r)||'청취자';
   if(action==='add')toast?.(r.done==='same'?`${name}님에게는 이미 먼치킨 명령을 맡겼어요.`:`${name}님에게 먼치킨 명령을 맡겼어요. 바로 매니저로 알아봐요.`);
   else if(r.done==='removed')toast?.(`${name}님에게 맡긴 명령을 뺐어요.`,{label:'되돌리기',run:()=>change('add',userId)});
  }catch(e){toast?.(e.message);if(button)button.disabled=false;}
  finally{busy=false;}
 }
 box.addEventListener('click',async event=>{
  const t=event.target.closest?.('button');if(!t||!box.contains(t))return;
  if(t.dataset.bmTab){tab=t.dataset.bmTab;paint();return;}
  if(t.dataset.bmAdd){await change('add',t.dataset.bmAdd,t);return;}
  if(t.dataset.bmRemove){await change('remove',t.dataset.bmRemove,t);return;}
  if(t.dataset.bmCard){try{await openListenerCard?.({api,escape,toast,tag:t.dataset.bmCard});}catch(e){toast?.(e.message);}}
 });
 // 찾기: 적는 동안 바로 거르고, 기록에서 찾기는 멈춘 뒤 0.3초에
 input.addEventListener('input',()=>{paint();clearTimeout(searchTimer);searchTimer=setTimeout(()=>void load(),300);});
 void load(true).then(schedule);
 return()=>{stopped=true;clearTimeout(timer);clearTimeout(searchTimer);};
}
