// 한 번만 말풍선(2026-12-12 대격변 묶음 4 — 기획서 "처음 보는 기능에만 작은 안내가 한 번 떠요").
// 기능별 목록(TIPS): 그 단추가 화면에 처음 보이면 옆에 작은 말풍선 하나 → [알겠어요]·Esc·다른 곳 누르기·그 단추 누르기 → 사라지고 다시 안 뜬다.
// 지키는 것: 방송 중(body[data-live=on])·창(dialog)이나 펼친 메뉴가 열린 동안·창이 가려진 동안엔 안 띄움 · 한 번에 하나 · 켤 때마다 셋까지, 40초 사이를 두고.
//  [말풍선 그만 보기]를 누르면 모두 끈다(찾기 "말풍선 다시 보기"로 처음부터).
// 본 표시 = localStorage 'jun-tips-seen'(본 열쇠 목록 JSON · 'off' = 모두 끔) — 화면 설정 목록에 있어 백업·PC 옮기기에 함께 간다.
// 움직임: 나타날 때 160ms(opacity·transform) · 움직임 줄이기면 없음(mk-feel.css 맨 아래 규칙 + 아래 CSS). 청취자 정보는 없다.

import {bigWindowOpen,whenCalm} from './startup-gate.js';

export const TIPS_KEY='jun-tips-seen';
export const TIP_TEXT=Object.freeze({ok:'알겠어요',off:'말풍선 그만 보기',offDone:'말풍선을 껐어요. 찾기에서 "말풍선 다시 보기"로 다시 켤 수 있어요.',reset:'말풍선을 처음부터 다시 보여 드려요.'});
// 차례 = 먼저 보여 줄 차례. sel = 대상(처음 찾은 보이는 것) · text = 한두 문장
export const TIPS=Object.freeze([
 {key:'search',sel:'#shell-search',text:'Ctrl+K로 화면·설정을 찾아요. 닉네임을 치면 룰렛권·포인트도 바로 줄 수 있어요.'},
 {key:'desk',sel:'#wd-open',text:'지금 창 배치를 장면으로 저장하고 Ctrl+Alt+1~5로 열어요. 칸 따로 띄우기·미니 바도 여기 있어요.'},
 {key:'quickdeck',sel:'#navigation [data-page="quickdeck"]',text:'바로 버튼 판이에요. 큰 단추 8칸과 F1~F8로 방송 중 자주 하는 일을 바로 해요.'},
 {key:'remind',sel:'#rm-open',text:'정한 시각에 내 화면에만 알려 줘요. 방송에는 안 나가요.'},
 {key:'paint',sel:'.bc-paint-btn',text:'질문·명령어·내가 정한 단어를 색으로 나눠 채팅에서 바로 보여요.'},
 {key:'sound',sel:'#sound-quick',text:'누를 때 나는 작은 소리를 여기서 끄고 켜요. 방송에는 안 나가요.'},
 {key:'theme',sel:'#theme-quick',text:'한 번 누르면 밝게·어둡게가 바뀌어요.'},
]);
export const MAX_PER_RUN=3,GAP_MS=40000,LOOK_MS=3000;

// 본 표시 읽기·쓰기(문서 없이 — 시험에서 그대로)
export function readSeen(store=globalThis.localStorage){
 let raw=null;try{raw=store?.getItem(TIPS_KEY);}catch{}
 if(raw==='off')return{off:true,keys:new Set()};
 try{const a=JSON.parse(raw||'[]');return{off:false,keys:new Set(Array.isArray(a)?a.filter(k=>typeof k==='string').slice(0,100):[])};}catch{return{off:false,keys:new Set()};}
}
export function markSeen(key,store=globalThis.localStorage){const s=readSeen(store);if(s.off)return;s.keys.add(String(key));try{store?.setItem(TIPS_KEY,JSON.stringify([...s.keys]));}catch{}}
export function turnOff(store=globalThis.localStorage){try{store?.setItem(TIPS_KEY,'off');}catch{}}
export function resetTips(store=globalThis.localStorage){try{store?.removeItem(TIPS_KEY);}catch{}}
// 보여 줄 다음 말풍선: 안 본 것 가운데 대상이 보이는 첫 것. visible(sel) → 요소|null
export function nextTip(seen,visible,tips=TIPS){
 if(seen?.off)return null;
 for(const t of tips){if(seen?.keys?.has(t.key))continue;const el=visible(t.sel);if(el)return{tip:t,el};}
 return null;
}
// 지금 띄워도 되나(방송 중·창·메뉴·가려짐이면 안 됨)
export function quietNow(doc=globalThis.document){
 if(!doc?.body)return false;
 if(doc.visibilityState==='hidden')return false;
 if(doc.body.dataset.live==='on')return false;
 // 큰 창(업데이트 소식·첫 설정·안내 창 — startup-gate.js bigWindowOpen)이나 펼친 메뉴가 떠 있으면 미룬다(사용성 점검 10)
 if(bigWindowOpen(doc)||doc.querySelector('.hk-import[open],#more-menu:not([hidden]),.wd-menu:not([hidden]),.rm-menu:not([hidden])'))return false;
 return true;
}
const shown=el=>{if(!el?.isConnected)return null;const r=el.getBoundingClientRect();if(r.width<4||r.height<4||r.bottom<0||r.top>(globalThis.innerHeight||0))return null;const cs=getComputedStyle(el);return cs.visibility==='hidden'||cs.display==='none'?null:el;};
const findVisible=sel=>{for(const el of document.querySelectorAll(sel)){const ok=shown(el);if(ok)return ok;}return null;};

let css=false;
function ensureCss(){
 if(css)return;css=true;
 const s=document.createElement('style');s.id='first-tip-css';
 s.textContent=`.ft-tip{position:fixed;z-index:9000;max-width:280px;padding:10px 12px 10px;border-radius:var(--radius-md,10px);background:var(--ink,#1d1a26);color:var(--surface,#fff);box-shadow:0 8px 28px rgba(0,0,0,.22);font-size:var(--text-sm,13px);line-height:1.5;word-break:keep-all;animation:ft-in .16s ease-out}
.ft-tip p{margin:0 0 8px}.ft-tip .ft-acts{display:flex;gap:6px;justify-content:flex-end;align-items:center}
.ft-tip button{font:inherit;font-size:12px;min-height:0;height:26px;padding:0 10px;border-radius:var(--radius-sm,6px);border:1px solid transparent;cursor:pointer}
.ft-tip .ft-ok{background:var(--surface,#fff);color:var(--ink,#1d1a26)}.ft-tip .ft-off{background:transparent;color:inherit;opacity:.75;text-decoration:underline;text-underline-offset:2px;padding:0 4px}
.ft-tip .ft-off:hover{opacity:1}.ft-tip button:focus-visible{outline:2px solid var(--accent,#7c5cff);outline-offset:2px}
.ft-tip::before{content:'';position:absolute;width:10px;height:10px;background:inherit;transform:rotate(45deg);left:var(--ft-x,20px);top:-5px}
.ft-tip[data-side=top]::before{top:auto;bottom:-5px}
@keyframes ft-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
html[data-motion=reduce] .ft-tip{animation:none}
@media (prefers-reduced-motion:reduce){.ft-tip{animation:none}}`;
 document.head.append(s);
}

let current=null;
function close(markKey=true){
 if(!current)return;const c=current;current=null;
 if(markKey)markSeen(c.key);
 c.box.remove();document.removeEventListener('pointerdown',c.away,true);document.removeEventListener('keydown',c.key2,true);c.el.removeEventListener('click',c.hit,true);
 removeEventListener('resize',c.place);
}
// 말풍선 하나를 그 요소 옆에 띄운다 → 띄웠는가
export function showTip(tip,el,{toast=()=>{}}={}){
 if(current||!el)return false;
 ensureCss();
 const box=document.createElement('div');box.className='ft-tip';box.setAttribute('role','status');box.dataset.tip=tip.key;
 const p=document.createElement('p');p.textContent=tip.text;
 const acts=document.createElement('div');acts.className='ft-acts';
 const off=document.createElement('button');off.type='button';off.className='ft-off';off.textContent=TIP_TEXT.off;
 const ok=document.createElement('button');ok.type='button';ok.className='ft-ok';ok.textContent=TIP_TEXT.ok;
 acts.append(off,ok);box.append(p,acts);
 const place=()=>{
  const r=el.getBoundingClientRect(),w=Math.min(280,(innerWidth||800)-16);box.style.maxWidth=w+'px';
  const bw=box.offsetWidth||w,bh=box.offsetHeight||80;
  let left=Math.round(r.left+r.width/2-24);left=Math.max(8,Math.min(left,(innerWidth||800)-bw-8));
  let top=Math.round(r.bottom+10),side='bottom';if(top+bh>(innerHeight||600)-8){top=Math.max(8,Math.round(r.top-bh-10));side='top';}
  box.style.left=left+'px';box.style.top=top+'px';box.dataset.side=side;box.style.setProperty('--ft-x',Math.max(10,Math.min(bw-20,Math.round(r.left+r.width/2-left-5)))+'px');
 };
 const away=e=>{if(!box.contains(e.target))close(true);};
 const key2=e=>{if(e.key==='Escape'){close(true);}};
 const hit=()=>close(true);
 ok.addEventListener('click',()=>close(true));
 off.addEventListener('click',()=>{close(false);turnOff();toast(TIP_TEXT.offDone);});
 document.body.append(box);place();
 current={key:tip.key,box,el,away,key2,hit,place};
 // 띄운 그 순간의 누르기는 받지 않게 다음 차례에 듣는다
 setTimeout(()=>{if(current?.box===box){document.addEventListener('pointerdown',away,true);document.addEventListener('keydown',key2,true);el.addEventListener('click',hit,true);addEventListener('resize',place);}},0);
 return true;
}

// 지금 방송 중인가(엔진 /api/open-room — 첫 설정도 같은 길). 못 읽으면 방송 중으로 친다(띄우지 않는 쪽)
const liveNow=()=>fetch('/api/open-room',{cache:'no-store'}).then(r=>r.ok?r.json():{state:'live'}).then(r=>r?.state==='live').catch(()=>true);

// 켤 때 한 번 부른다. 3초마다 살펴(창이 가려지면 쉼) 띄울 것이 있으면 하나.
export function installFirstTips({toast=()=>{},doc=globalThis.document}={}){
 if(!doc?.body)return{stop(){}};
 let count=0,lastAt=Date.now()-GAP_MS+8000,timer=0;
 const look=()=>{
  timer=setTimeout(look,LOOK_MS);
  if(current){void liveNow().then(live=>{if(live&&current)close(false);});return;}
  if(count>=MAX_PER_RUN||Date.now()-lastAt<GAP_MS||!quietNow(doc))return;
  const found=nextTip(readSeen(),findVisible);if(!found)return;
  // 방송 중인지는 엔진에 직접 묻는다(body.dataset.live 는 홈 화면이 돌 때만 바뀌어 다른 화면에선 옛 값 — 묶음 4 검토)
  void liveNow().then(live=>{if(live||current||!quietNow(doc)||!found.el.isConnected)return;if(showTip(found.tip,found.el,{toast})){count++;lastAt=Date.now();}});
 };
 // 켤 때 큰 창들(소식·첫 설정 등)의 차례가 다 지나고 닫힌 뒤부터 살핀다(사용성 점검 10 — 큰 창과 한꺼번에 뜨지 않게)
 let stopped=false;
 void whenCalm({doc}).catch(()=>true).then(()=>{if(!stopped){lastAt=Date.now()-GAP_MS+8000;timer=setTimeout(look,LOOK_MS);}});
 // 방송이 시작되면 띄운 말풍선은 본 것으로 치지 않고 걷는다
 const onLive=()=>{if(current&&doc.body.dataset.live==='on')close(false);};
 const onImport=e=>{if(e.target.closest?.('.hk-import'))close(false);};
 doc.addEventListener?.('focusin',onImport);
 doc.addEventListener?.('input',onImport);
 globalThis.addEventListener?.('jun-status',onLive);
 return{stop(){stopped=true;clearTimeout(timer);close(false);doc.removeEventListener?.('focusin',onImport);doc.removeEventListener?.('input',onImport);globalThis.removeEventListener?.('jun-status',onLive);}};
}
