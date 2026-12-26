// 방송 상황판·후원 감사 목록·봇 기능 화면이 함께 쓰는 작은 도구. 화면 모양은 board.css.
// 목록 그리기: 마우스가 목록 위에 있거나 아래로 내려 본 동안에는 순서를 바꾸지 않고(표시만 고침), 새 줄은 "새 항목 n개"로 알린다.
// 같은 것을 다시 받으면 화면을 건드리지 않는다: 목록은 줄이 같으면 시간 글자([data-ago])만, 칸(morph)은 모양이 같으면 글자·속성만 고친다.
export function ensureStyles(){
 if(typeof document==='undefined'||document.getElementById('jb-css'))return;
 const link=document.createElement('link');link.id='jb-css';link.rel='stylesheet';link.href='/bot/v/e31317783c19/board.css';document.head.append(link);
}
// 엔진이 잠깐 답하지 않을 때 쓰는 한 문장(프로그램 어디서나 같은 말)
export const ENGINE_DOWN_TEXT='먼치킨이 잠깐 응답하지 않아요. 곧 다시 이어져요.';
// 엔진에 닿지 못한 오류인가(엔진이 거절한 것은 status 가 있다)
export const unreachable=e=>!!e&&e.status===undefined;
const app=()=>typeof window!=='undefined'?window.junApp||null:null;
// 방송 중인데 봇만 멈춘 상태인가. 방송 관리 창이 아는 상태(window.junApp.status())로 본다. 모르면 null.
export function botPaused(status=app()?.status?.()){
 if(!status||typeof status!=='object')return null;
 return status.running!==true&&status.connection?.mode==='paused';
}
// 방송 중에 봇만 멈췄을 때 쓰는 한 문장(봇 프로그램 머리 아래 알림 띠·상황판 띠가 같은 말)
export const PAUSED_TEXT='봇을 멈춰 두었어요. 인사·명령어·포인트가 쉬고 있어요.';
// 봇 프로그램의 머리 아래 알림 띠(bot-shell.js)가 지금 [봇 다시 켜기]를 보여 주고 있는가(그러면 화면 안에는 단추를 또 두지 않는다)
const pausedStripShown=()=>{try{return typeof document!=='undefined'&&Boolean(document.querySelector?.('#bot-alerts .bot-alert-strip[data-key="paused"]'));}catch{return false;}};
// 봇이 쉬고 있을 때 화면에 적는 말과 [봇 다시 켜기]를 붙일지. 방송이 없어 쉬는 것이면 단추 없이 "방송을 켜면 저절로 켜져요".
export function restNote(status=app()?.status?.()){
 const paused=botPaused(status);
 if(paused===false)return{text:'방송을 켜면 봇이 저절로 켜져요.',resume:false};
 if(paused===true&&pausedStripShown())return{text:'봇을 멈춰 두었어요.',resume:false};
 return{text:paused?'봇을 멈춰 두었어요.':'봇이 쉬고 있어요.',resume:true};
}
export const RESUME_HTML='<button type="button" class="jf-resume" data-jf-resume>봇 다시 켜기</button>';
// 안내 글(이미 escape 한 글) 뒤에 [봇 다시 켜기]를 붙인 조각
export function restHtml(escape,lead='',status){const n=restNote(status);return `<span>${escape([n.text,lead].filter(Boolean).join(' '))}</span>${n.resume?RESUME_HTML:''}`;}
// 봇 다시 켜기: 방송 관리 창이 주는 것(window.junApp.resumeBot)을 먼저 쓰고, 없으면 엔진에 바로 부탁한다. → 켜졌는지
export async function resumeBot({api,toast}={}){
 const a=app();
 try{
  if(typeof a?.resumeBot==='function')return (await a.resumeBot())!==false;
  await api('start',{});toast?.('봇을 다시 켰어요.');return true;
 }catch(e){toast?.(unreachable(e)?ENGINE_DOWN_TEXT:e.message);return false;}
}
// box 안의 [봇 다시 켜기](data-jf-resume)를 한 번만 잇는다. after(): 켠 뒤에 화면을 새로 읽는다.
export function bindResume(box,{api,toast,after}={}){
 if(!box||box._jfResume)return;box._jfResume=true;ensureFeatureStyle();
 box.addEventListener('click',async e=>{
  const b=e.target?.closest?.('[data-jf-resume]');if(!b||b.disabled)return;
  b.disabled=true;await resumeBot({api,toast});if(b.isConnected)b.disabled=false;
  try{await after?.();}catch{}
 });
}

// ── 봇 기능 화면(미니게임·하트 게이지·팀대항전·경매·상점·신청곡·매니저 명령)이 함께 쓰는 모양 ──
// 켜기·끄기 스위치는 화면 머리줄 오른쪽에 하나: "○○ 쓰기 [켜짐]". 누르면 바로 저장한다(화면마다 저장 길은 다르다).
const FEATURE_CSS=`
.jf-switch{display:inline-flex;align-items:center;gap:10px;margin-left:auto;flex:none;font-size:15px;font-weight:700;color:var(--ink);white-space:nowrap}
.jf-switch[hidden]{display:none}
.page-head .jf-switch-b,.jf-switch .jf-switch-b{display:inline-flex;align-items:center;gap:8px;min-height:40px;min-width:92px;padding:6px 14px 6px 8px;border:1px solid var(--line);border-radius:999px!important;background:var(--soft);color:var(--muted);font-size:15px;font-weight:800;cursor:pointer}
.jf-switch-b i{position:relative;width:34px;height:20px;border-radius:999px;background:var(--switch-off,#7c7c84);flex:none;transition:background .15s}
.jf-switch-b i::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--surface);transition:transform .15s}
.page-head .jf-switch-b[aria-checked=true],.jf-switch .jf-switch-b[aria-checked=true],.jf-switch .jf-switch-b[aria-checked=true]:not(:disabled):hover{background:var(--blue-soft);border-color:var(--accent);color:var(--accent)}
.jf-switch-b[aria-checked=true] i{background:var(--accent)}
.jf-switch-b[aria-checked=true] i::after{transform:translateX(14px)}
button.jf-resume.jf-resume{min-height:36px;padding:6px 14px;font-size:14px;font-weight:800;border:0;border-radius:10px!important;background:var(--accent);color:var(--surface);white-space:nowrap;cursor:pointer}
body[data-theme=on] button.jf-resume.jf-resume{background:var(--accent);color:var(--surface)}
.jf-rest{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.jf-rest>span{flex:1 1 220px;min-width:0}
@media (max-width:640px){.jf-switch{margin-left:0}}
@media (prefers-reduced-motion:reduce){.jf-switch-b i,.jf-switch-b i::after{transition:none}}
`;
export function ensureFeatureStyle(){
 if(typeof document==='undefined'||!document.head||document.getElementById?.('jf-style'))return;
 const s=document.createElement('style');s.id='jf-style';s.textContent=FEATURE_CSS;document.head.append(s);
}
// 스위치 글(label·hint 는 이미 안전한 글). attrs: 단추에 붙일 속성(data-… 등)
export function switchHtml(label,on,{attrs='',hint=''}={}){
 return `<span class="jf-switch"${hint?` title="${hint}"`:''}><span class="jf-switch-k">${label}</span><button type="button" class="jf-switch-b" role="switch" aria-checked="${on?'true':'false'}" aria-label="${label}"${attrs?' '+attrs:''}><i aria-hidden="true"></i><span>${on?'켜짐':'꺼짐'}</span></button></span>`;
}
// 스위치 단추를 지금 값으로 칠한다(단추를 새로 만들지 않는다)
export function paintSwitch(button,on){
 if(!button)return;const v=on?'true':'false';
 if(button.getAttribute?.('aria-checked')!==v)button.setAttribute?.('aria-checked',v);
 const t=button.querySelector?.('span');if(t){if(t.textContent!==(on?'켜짐':'꺼짐'))t.textContent=on?'켜짐':'꺼짐';}
}
// 스위치를 화면 머리줄(.page-head) 오른쪽에 둔다. 머리줄이 없으면(시험·따로 띄운 창) 있던 자리에 둔다.
export function dockSwitch(root,el){
 ensureFeatureStyle();
 const head=root?.querySelector?.('.page-head');if(!head||!el||typeof head.append!=='function')return el;
 for(const old of head.querySelectorAll?.('.jf-switch')||[])if(old!==el)old.remove?.();
 if(el.parentElement!==head)head.append(el);
 return el;
}
export function ago(ms){const s=Math.max(0,Math.floor((Number(ms)||0)/1000));if(s<60)return '방금';const m=Math.floor(s/60);if(m<60)return `${m}분 전`;const h=Math.floor(m/60);return `${h}시간 ${m%60}분 전`;}
export function duration(ms){const m=Math.max(0,Math.floor((Number(ms)||0)/60000));if(m<1)return '1분 안';if(m<60)return `${m}분`;return `${Math.floor(m/60)}시간${m%60?` ${m%60}분`:''}`;}
export function clock(ms){const s=Math.max(0,Math.floor((Number(ms)||0)/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return `${h}:${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`;}
// 손님 구분 낱말 띠(DJ 화면 전용)
const PILL={first:'jb-p-new',longAbsent:'jb-p-long',regular:'jb-p-reg',returning:'jb-p-back'};
export function categoryPill(escape,{category,label,level}){return label?`<span class="jb-pill ${PILL[category]||'jb-p-soft'}"${category==='longAbsent'&&level?` data-level="${Number(level)}"`:''}>${escape(label)}</span>`:'';}
export const reduceMotion=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch{return false;}};
// 키보드(Tab)로 목록 안 단추에 와 있는지. 마우스로 누른 단추에 남은 포커스는 치지 않는다(마우스가 나가면 다시 그린다).
export function keyboardIn(box){
 try{const a=box?.ownerDocument?.activeElement;return Boolean(a&&a!==box&&box.contains(a)&&a.matches(':focus-visible'));}catch{return false;}
}
// 고정: 마우스가 목록 위에 있거나, 아래로 내려 보고 있거나, 키보드로 목록 안 단추에 와 있을 때(다시 그리면 포커스를 잃는다)
const isFrozen=ul=>{try{return ul.matches(':hover')||ul.scrollTop>4||keyboardIn(ul);}catch{return false;}};
const stateOf=html=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild;};
// 고정된 동안 바꾸는 것: 줄의 class, 눌림 표시(aria-pressed)·글자·막힘, 시간 글자([data-ago])
function patch(li,html){
 const next=stateOf(html);if(!next)return;li.className=next.className;
 const a=li.querySelectorAll('[aria-pressed]'),b=next.querySelectorAll('[aria-pressed]');
 a.forEach((el,i)=>{if(!b[i])return;el.setAttribute('aria-pressed',b[i].getAttribute('aria-pressed'));el.textContent=b[i].textContent;el.disabled=b[i].disabled;});
 const ta=li.querySelector('[data-ago]'),tb=next.querySelector('[data-ago]');if(ta&&tb)ta.textContent=tb.textContent;
}
// 줄 글에서 시간 글자([data-ago] 안의 글)만 뺀 것: 이것이 같으면 그 줄은 시간만 바뀐 것이다.
export const agoKey=html=>String(html).replace(/(<[^>]*\sdata-ago(?:=""|(?=[\s>]))[^>]*>)[^<]*/g,'$1');
// 줄 글의 시간 글자(없으면 null)
export function agoText(html){const m=/<[^>]*\sdata-ago(?:=""|(?=[\s>]))[^>]*>([^<]*)</.exec(String(html));return m?m[1]:null;}
// el 안쪽을 html 로 바꾼다. 같은 글이면 건드리지 않고, 모양(태그·자식 수)이 같으면 글자와 속성만 고친다
// (단추를 새로 만들지 않아 누르던 것·초점·"한 번 더" 표시가 그대로다). → 바뀐 것이 있었는지
export function morph(el,html){
 if(!el)return false;html=String(html??'');
 if(el._jbHtml===html)return false;
 let done=false;
 // 칸(el) 자신의 속성은 건드리지 않고 안쪽 줄기만 견주어 고친다
 try{const t=el.ownerDocument?.createElement?.('template');if(t&&el._jbHtml!==undefined&&el.childNodes){t.innerHTML=html;const next=t.content;if(sameShape(el,next)){const x=el.childNodes,y=next.childNodes;for(let i=0;i<x.length;i++)patchNode(x[i],y[i]);done=true;}}}catch{done=false;}
 if(!done)el.innerHTML=html;
 el._jbHtml=html;return true;
}
// 두 나무의 모양이 같은가: 같은 종류·같은 태그·같은 자식 수(글자와 속성 값은 달라도 된다)
export function sameShape(a,b){
 const kids=n=>n.childNodes||[],root=n=>n.nodeType===11||n.nodeType===undefined;
 if(!root(a)&&!root(b)){if(a.nodeType!==b.nodeType)return false;if(a.nodeType===1&&a.tagName!==b.tagName)return false;if(a.nodeType!==1)return true;}
 const x=kids(a),y=kids(b);if(x.length!==y.length)return false;
 for(let i=0;i<x.length;i++)if(!sameShape(x[i],y[i]))return false;
 return true;
}
// 모양이 같은 나무에 글자·속성만 옮긴다. "한 번 더 누르면…"으로 바뀌어 있는 단추(data-armed)와 일하는 중인 단추(data-busy)는 건드리지 않는다.
export function patchNode(a,b){
 if(a.nodeType===3||a.nodeType===8){if(a.nodeValue!==b.nodeValue)a.nodeValue=b.nodeValue;return;}
 if(a.nodeType===1){
  if(a.dataset?.armed||a.dataset?.busy)return;
  for(const at of [...(a.attributes||[])])if(!b.hasAttribute(at.name)&&at.name!=='style')a.removeAttribute(at.name);
  for(const at of [...(b.attributes||[])])if(a.getAttribute(at.name)!==at.value)a.setAttribute(at.name,at.value);
  if(!b.hasAttribute?.('style')&&a.hasAttribute?.('style'))a.removeAttribute('style');
 }
 const x=a.childNodes||[],y=b.childNodes||[];for(let i=0;i<x.length;i++)patchNode(x[i],y[i]);
}
// ul 에 items 를 그린다. row(item,{fresh}) → '<li data-id=…>' 글. empty: 비었을 때 글. pill: "새 항목" 단추(없어도 된다).
// 줄(id)과 순서가 그대로면 목록을 다시 만들지 않는다: 시간만 바뀐 줄은 [data-ago] 글자만, 내용이 바뀐 줄은 그 줄만 바꾼다.
export function paintList(ul,items,row,{empty='',pill=null,force=false}={}){
 if(!ul)return;
 ul._repaint=()=>paintList(ul,items,row,{empty,pill,force:true});
 if(!ul._jbBound){
  ul._jbBound=true;
  ul.addEventListener('mouseleave',()=>{if(ul.scrollTop<=4&&!keyboardIn(ul))ul._repaint?.();});
  ul.addEventListener('scroll',()=>{if(ul.scrollTop<=4&&!ul.matches(':hover')&&!keyboardIn(ul))ul._repaint?.();},{passive:true});
  // 키보드 포커스가 목록 밖으로 나가면 미뤄 둔 순서를 맞춘다.
  ul.addEventListener('focusout',e=>{if(!ul.contains(e.relatedTarget)&&ul.scrollTop<=4&&!ul.matches(':hover'))setTimeout(()=>{if(!keyboardIn(ul))ul._repaint?.();},0);});
 }
 const ids=items.map(x=>String(x.id));
 if(!force&&ul._jbSeen&&isFrozen(ul)){
  const shown=new Map([...ul.children].filter(li=>li.dataset.id!==undefined).map(li=>[li.dataset.id,li]));
  let fresh=0;for(const x of items){const li=shown.get(String(x.id));if(li)patch(li,row(x,{fresh:false}));else fresh++;}
  if(pill){pill.hidden=fresh===0;pill.textContent=`새 항목 ${fresh}개`;}
  return;
 }
 const first=!ul._jbSeen,seen=ul._jbSeen||new Set(),motion=!reduceMotion(),old=ul._jbIds;
 // 줄과 순서가 그대로: 줄마다 견주어 시간 글자만 고치거나 그 줄만 바꾼다
 if(ids.length&&Array.isArray(old)&&old.length===ids.length&&ul.children?.length===ids.length&&ids.every((id,i)=>id===old[i])){
  items.forEach((x,i)=>{
   const html=row(x,{fresh:false}),key=agoKey(html),li=ul.children[i];
   if(li._jbKey===key){const next=agoText(html),t=next===null?null:li.querySelector?.('[data-ago]');if(t&&t.textContent!==next)t.textContent=next;return;}
   const made=stateOf(html);if(!made)return;made._jbKey=key;li.replaceWith(made);
  });
  ul._jbSeen=new Set(ids);ul._jbHtml=null;if(pill)pill.hidden=true;
  return;
 }
 const rows=items.map(x=>row(x,{fresh:!first&&motion&&!seen.has(String(x.id))}));
 const html=rows.length?rows.join(''):(empty?`<li class="jb-empty">${empty}</li>`:'');
 ul._jbSeen=new Set(ids);ul._jbIds=ids;
 if(ul._jbHtml!==html){ul.innerHTML=html;ul._jbHtml=html;if(rows.length&&ul.children?.length===rows.length)rows.forEach((h,i)=>{ul.children[i]._jbKey=agoKey(h.replace(' jb-in','')); });}
 if(pill)pill.hidden=true;
}
// 걸러 보기 단추 줄(defs=[[값,글]…]): 단추가 같으면 글자·눌림만 고친다(포커스와 누르는 중인 단추를 지키려고 다시 만들지 않는다).
// counts 가 있으면 '전체' 말고는 글 뒤에 수를 붙인다. attr = data-<attr> 이름.
export function paintChips(box,defs,current,counts,attr,num=String){
 if(!box)return;const want=defs.map(([k,l])=>[k,`${l}${k!=='all'&&counts?.[k]?` ${num(counts[k])}`:''}`]),btns=[...box.querySelectorAll('button')];
 if(btns.length!==want.length||btns.some((b,i)=>b.getAttribute('data-'+attr)!==want[i][0])){box.innerHTML=want.map(([k,t])=>`<button type="button" data-${attr}="${k}" aria-pressed="${current===k}">${t}</button>`).join('');return;}
 btns.forEach((b,i)=>{if(b.textContent!==want[i][1])b.textContent=want[i][1];const p=String(current===want[i][0]);if(b.getAttribute('aria-pressed')!==p)b.setAttribute('aria-pressed',p);});
}
// 단추를 바로 눌린 모양으로 바꾼다(서버 답을 기다리지 않게). 실패하면 되돌린다.
export function pressNow(button,on,{label,row}={}){
 if(!button)return()=>{};const before=[button.getAttribute('aria-pressed'),button.textContent,row?.className];
 button.setAttribute('aria-pressed',String(on));if(label)button.textContent=label;if(row)row.classList.toggle('jb-did',on);
 return()=>{button.setAttribute('aria-pressed',before[0]);button.textContent=before[1];if(row&&before[2]!==undefined)row.className=before[2];};
}
// 두 번 눌러야 되는 단추(되돌리기 어려운 일). 처음 누르면 글자가 바뀌고 4초 안에 한 번 더 누르면 실행한다.
export function twoStep(button,ask,run){
 if(!button)return;const label=button.textContent;let timer=null;
 button.onclick=async()=>{
  if(!button.dataset.armed){button.dataset.armed='1';button.textContent=ask;button.classList.add('jb-confirm');clearTimeout(timer);timer=setTimeout(()=>{delete button.dataset.armed;button.textContent=label;button.classList.remove('jb-confirm');},4000);return;}
  clearTimeout(timer);delete button.dataset.armed;button.textContent=label;button.classList.remove('jb-confirm');button.disabled=true;
  try{await run();}finally{button.disabled=false;}
 };
}
// 화면이 숨었나(2026-11-20): 봇 본 창은 backgroundThrottling:false 라 작업 표시줄로 내려가도 document.hidden 이 늘 false —
// 본체(studio-window-watch.cjs)가 알려 준 windowHidden 도 본다. 알려 주지 않는 창(칸 창·통합판 등)은 예전처럼 document.hidden 만.
export function pageHidden(){
 try{if(typeof document!=='undefined'&&document.hidden)return true;}catch{}
 try{return globalThis.window?.studioWindow?.windowHidden?.()===true;}catch{return false;}
}
// 화면이 보이는 동안만 ms 마다 fn 을 부른다. 끝낼 때 부르는 함수를 돌려준다.
export function poller(fn,ms,{alive}){
 let timer=null,stopped=false,busy=false,first=true;
 const every=()=>Math.max(500,Number(typeof ms==='function'?ms():ms)||3000);
 const schedule=delay=>{clearTimeout(timer);if(!stopped)timer=setTimeout(tick,delay);};
 // 처음 한 번은 가려져 있어도 받는다(창을 뒤에서 열어도 빈 화면이 되지 않게). 그다음부터는 보일 때만.
 async function tick(){
  if(stopped)return;if(!alive()){stop();return;}
  if(pageHidden()&&!first){schedule(every());return;}first=false;
  if(!busy){busy=true;try{await fn();}catch{}finally{busy=false;}}
  schedule(every());
 }
 const onVisible=()=>{if(!document.hidden&&!stopped)schedule(0);};
 document.addEventListener('visibilitychange',onVisible);
 function stop(){stopped=true;clearTimeout(timer);document.removeEventListener('visibilitychange',onVisible);}
 schedule(0);
 return{stop,now:()=>schedule(0)};
}
export function safeStorage(key,value){try{if(value===undefined)return localStorage.getItem(key);localStorage.setItem(key,value);}catch{}return null;}
