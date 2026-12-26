// 화이트 갤러리 틀(2026-11-19, 작업 7) — 봇 프로그램의 윗줄·⋯ 메뉴를 새 자리로 맞춘다. bot-shell.js(봇 프로그램만)가 부른다.
//  · 윗줄 왼쪽의 작은 ON AIR 등 + 방송 시간(상황판에서는 큰 등이 무대를 떠났을 때 여기 앉고, 다른 화면에서는 방송 중일 때만 보인다. 모양은 wg-frame.css).
//  · ⋯ 메뉴: 예전에 윗줄에 있던 것(콘텐츠 고르기·새 소식·즐겨찾기·튜토리얼·디스코드·문의 — [송출(PC 방송)]은 윗줄에 남는다)을 ⋯ 안으로 모으고 정한 차례(MORE_ORDER)로 놓는다.
//    단추는 지우지 않고 그대로 옮긴다(같은 id·같은 동작). 간단 모드·화면 밝게/어둡게만 새 모양(스위치·두 칸 단추)이 원래 단추(#simple-toggle·#theme-toggle)를 대신 누른다 — 저장은 원래 단추가 한다.
//    다른 조각(내 계정 album-ui.js · 간단 모드 simple-mode.js · 오류 보고 error-report-ui.js · 튜토리얼·디스코드·문의 control-desk.js)이 늦게 붙여도 다시 차례를 맞춘다.
//  · ⋯ 안에서는 ↑↓·Home·End 로 옮겨 다니고, Esc 로 닫으면(manager.js) ⋯ 단추로 초점이 돌아간다.
// manager.html 과 통합판의 틀은 건드리지 않는다. 문서가 없는 곳(시험)에서도 불러올 수 있다.

// ⋯ 메뉴 차례. line = 묶음 사이 가는 선(이 파일이 넣는다), errors = 오류 보고 스위치(있을 때만).
//  사용성 점검 7·50(2026-12-12 — "메뉴가 20줄 넘어 스크롤 · 비슷한 것이 겹쳐요"): 접히는 묶음 셋(MORE_GROUPS — start·view·records)으로 줄였다.
//  묶음 줄([처음 시작 ▸] 등)을 누르면 그 자리에서 펼쳐지고, 묶음 안의 단추는 예전 그대로(같은 id·같은 동작) — 찾기(Ctrl+K)로도 그대로 닿는다.
//  UIUX 고침 2(2026-12-12 — 검토 s1 시안 B): 도움 줄(처음 시작·안 될 때 묶음 · 디스코드 · 문의하기)은 [도움] 한 곳 창(help-hub.js)으로 옮겼다 → ⋯ 에서는 숨는다(HELP_MOVED — 단추 자체는 그대로 있어 도움 창·찾기가 대신 누른다).
//   송출 안 먼치킨 화면(?embed=1 — 왼쪽 [도움]이 없다)에만 ⋯ 에 "도움" 한 줄(help)이 생긴다.
//  UIUX 고침 3(2026-12-12 — 검토 s2 시안 A 설정 한 창): 화면·소리·단축키 · 백업·설정 이사 묶음과 밝게/어둡게 두 칸 단추는 설정 › 이 PC(device — settings-one.js)로 옮겼다
//   → ⋯ 에서는 숨고(SETTINGS_MOVED — 원래 단추는 그대로, 설정 화면이 대신 누른다) "설정 · 화면·소리·백업" 한 줄(settings)이 그 화면을 연다.
export const MORE_ORDER=Object.freeze(['account','settings','content','line','window','health','commands','labs','report','errors','refresh','help','pins','news','keys']);
export const HELP_MOVED=Object.freeze(['start','tour','setup','sets','recommend','fix','discord','support']);
export const SETTINGS_MOVED=Object.freeze(['view','records','simple','theme','pcmode','density','zoom','feel','keymap','backups','move']);
const MOVED=Object.freeze([...HELP_MOVED,...SETTINGS_MOVED]);
// 접히는 묶음: 묶음 열쇠 → {이름, 안에 들어가는 줄 열쇠}. 묶음 줄은 MORE_ORDER 의 묶음 열쇠 자리에, 안의 줄은 그 아래 접는 칸에.
// (접히는 묶음은 UIUX 고침 3 뒤로 없다 — 틀은 남겨 둔다: 다시 묶을 일이 생기면 여기에 {이름, 줄 열쇠}를 적는다)
export const MORE_GROUPS=Object.freeze({});
export const moreGroupOf=key=>Object.keys(MORE_GROUPS).find(g=>MORE_GROUPS[g].keys.includes(key))||'';
// 선을 그을 자리: 이 열쇠의 첫 줄 앞(그 묶음에 보이는 줄이 있을 때만)
const LINE_BEFORE=Object.freeze(['window','help','pins']);
// data-tool 단추 → 열쇠(단축키 창은 맨 아래 단축키 안내 글 'keys' 와 겹치지 않게 'keymap')
const TOOL_KEYS=Object.freeze({health:'health',commands:'commands',backups:'backups',move:'move',keys:'keymap',feel:'feel',fix:'fix',setup:'setup',sets:'sets',recommend:'recommend',labs:'labs'});
const BY_ID=Object.freeze({'wg-settings':'settings','wg-help':'help','wg-simple':'simple','wg-theme':'theme','bot-pcmode':'pcmode','bot-content-row':'content','open-window':'window','problem-report':'report','error-report-toggle':'errors','density-toggle':'density','zoom-toggle':'zoom','refresh':'refresh','bot-news':'news','more-extra':'gone','simple-toggle':'gone','theme-toggle':'gone'});
// ⋯ 메뉴 안의 한 줄이 무엇인지. 모르는 것은 ''(지우지 않고 도구 묶음 끝에 둔다), 봇에서 안 쓰는 것은 'gone'(맨 뒤, CSS 가 숨긴다).
export function moreKey(el){
 if(!el)return'';
 const id=el.id||'',data=el.dataset||{},has=c=>Boolean(el.classList?.contains?.(c));
 if(BY_ID[id])return BY_ID[id];
 if(data.accountOpen!==undefined)return'account';
 if(data.wgFold)return data.wgFold;
 if(data.wgBox)return'box';
 if(TOOL_KEYS[data.tool])return TOOL_KEYS[data.tool];
 if(data.proxyFor==='discord-open')return'discord';
 if(data.proxyFor==='support-open')return'support';
 if(has('favs'))return'pins';
 if(has('tour-open'))return'tour';
 if(has('more-keys'))return'keys';
 if(has('wg-line'))return'line';
 if(el.tagName==='HR')return'gone';
 return'';
}
const rankOf=key=>key==='gone'||MOVED.includes(key)?999:key==='line'||key==='box'?-1:key===''?MORE_ORDER.indexOf('errors')+0.5:MORE_ORDER.indexOf(key);
// 정한 차례로(같은 열쇠끼리는 붙어 있던 차례 그대로). 선(line)·접는 칸(box)은 빼고 돌려준다 — arrange 가 다시 놓는다.
export function moreSorted(els){
 return[...els].filter(e=>!['line','box'].includes(moreKey(e))).map((e,i)=>({e,i,r:rankOf(moreKey(e))})).sort((a,b)=>a.r-b.r||a.i-b.i).map(x=>x.e);
}
// 작은 등의 글. air = body[data-wg-air](봇 틀이 적는 방송 시작 시각 · 시각을 모르면 'on'), live = 봇 틀이 아는 방송 중.
const pad=n=>String(n).padStart(2,'0');
export function seatView({air='',live=false,now=Date.now()}={}){
 const at=Number(air);
 if(air&&Number.isFinite(at)&&at>0){const s=Math.max(0,Math.floor((now-at)/1000));return{on:true,text:`${Math.floor(s/3600)}:${pad(Math.floor(s%3600/60))}:${pad(s%60)}`};}
 if(air==='on'||live)return{on:true,text:''};
 return{on:false,text:'방송 전'};
}
// ⋯ 안에서 ↑↓·Home·End: 줄 n개 가운데 지금 at(없으면 -1) → 다음 자리(-1 = 받지 않는 키)
export function stepFocus(n,at,key){
 if(!(n>0))return-1;
 if(key==='Home')return 0;
 if(key==='End')return n-1;
 if(key==='ArrowDown')return at<0?0:(at+1)%n;
 if(key==='ArrowUp')return at<0?n-1:(at-1+n)%n;
 return-1;
}

const svg=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONS=Object.freeze({
 user:svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
 rows:svg('<path d="M4 7h16M4 12h16M4 17h10"/>'),
 sun:svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
 layers:svg('<path d="m12 3 9 5-9 5-9-5ZM3 13l9 5 9-5"/>'),
 bell:svg('<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0"/>'),
 help:svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.4M12 17h.01"/>'),
 gear2:svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>'),
 gauge:svg('<path d="M5.2 18.5a9 9 0 1 1 13.6 0"/><path d="m12 13 3.6-4.1"/><circle cx="12" cy="13" r="1.2"/>')
});

// ── 화면(봇 프로그램의 방송 관리 창에서 한 번) ──
export function installFrame({doc=globalThis.document,win=globalThis.window}={}){
 const menu=doc?.getElementById?.('more-menu'),toggle=doc?.getElementById?.('more-toggle'),body=doc?.body;
 if(!menu||!toggle||!body||menu.dataset.wgFrame)return null;menu.dataset.wgFrame='1';
 menu.setAttribute('role','group');menu.setAttribute('aria-label','더 보기');
 const make=(tag,cls,html)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(html!==undefined)e.innerHTML=html;return e;};
 // 원래 단추를 대신 누른다 — 위로 퍼지지 않는 누름(메뉴의 '단추를 누르면 닫기'에 걸리지 않아 스위치가 바뀌는 것이 보인다). 원래 단추의 듣개(onclick)는 그대로 돈다.
 const press=real=>{if(!real)return;const Click=win?.MouseEvent||globalThis.MouseEvent;if(Click)real.dispatchEvent(new Click('click',{bubbles:false,cancelable:true}));else real.click();};
 // 간단 모드(스위치) — 원래 단추(#simple-toggle)가 없거나 숨어 있으면(봇이 아니거나 아직 판을 모름) 같이 숨는다
 const simple=make('button','wg-mi',ICONS.rows+'<span class="wg-mi-t">간단 모드</span><i class="wg-swi" aria-hidden="true"></i>');simple.type='button';simple.id='wg-simple';simple.setAttribute('role','switch');
 simple.addEventListener('click',e=>{e.stopPropagation();press(doc.getElementById('simple-toggle'));});
 // 화면 밝게/어둡게 — 원래 단추(#theme-toggle)는 누를 때마다 뒤집는다 → 지금과 다를 때만 대신 누른다
 const theme=make('div','wg-mi wg-mi-field',ICONS.sun+'<span class="wg-mi-t" id="wg-theme-t">화면</span><span class="wg-seg" role="group" aria-labelledby="wg-theme-t"><button type="button" data-wg-theme="light">밝게</button><button type="button" data-wg-theme="dark">어둡게</button></span>');theme.id='wg-theme';
 theme.addEventListener('click',e=>{const b=e.target.closest?.('[data-wg-theme]');if(!b)return;e.stopPropagation();if((b.dataset.wgTheme==='dark')!==(body.dataset.theme==='on'))press(doc.getElementById('theme-toggle'));});
 // 도움 한 줄(송출 안 먼치킨 화면·먼치킨 모바일만 — 봇 본 창은 왼쪽 아래 [도움]): 도움 한 곳 창(control-desk.js window.junOpenHelp)을 이 줄 아래에 연다
 const embedded=/[?&]embed=1(&|$)/.test(win?.location?.search||'')||Boolean(doc.documentElement?.hasAttribute?.('data-web'));/* 먼치킨 모바일(웹봇)도 왼쪽 아래 [도움]이 없다 */
 const help=make('button','wg-mi',ICONS.help+'<span class="wg-mi-t">도움</span><small>안 될 때 · 문의</small>');help.type='button';help.id='wg-help';help.dataset.wgHelp='1';help.hidden=!embedded;
 help.addEventListener('click',e=>{e.stopPropagation();const at=toggle.getBoundingClientRect?.();if(!menu.hidden)toggle.click();win?.junOpenHelp?.(toggle,at);});
 if(embedded)menu.append(help);
 // 설정 한 줄(UIUX 고침 3): 설정 창(settings-one.js)을 첫 항목(봇 말투·인사 글)으로 연다. 메뉴는 닫는다.
 const settings=make('button','wg-mi',ICONS.gear2+'<span class="wg-mi-t">설정</span><small>내 방송·연결·이 PC</small>');settings.type='button';settings.id='wg-settings';
 settings.addEventListener('click',e=>{e.stopPropagation();if(!menu.hidden)toggle.click();void win?.junApp?.navigate?.('tone');});
 menu.append(settings);
 const paintToggles=()=>{
  const real=doc.getElementById('simple-toggle'),title=real?.title||'';
  const off=!real||real.hidden;if(simple.hidden!==off)simple.hidden=off;const checked=String(body.dataset.simple==='on');if(simple.getAttribute('aria-checked')!==checked)simple.setAttribute('aria-checked',checked);if(simple.title!==title)simple.title=title;
  const dark=body.dataset.theme==='on';
  for(const b of theme.querySelectorAll('[data-wg-theme]')){const v=String((b.dataset.wgTheme==='dark')===dark);if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v);}
 };
 // 한 줄의 겉모양 맞추기(한 번씩만): 내 계정에 아이콘·덧글
 const dress=el=>{
  if(el.dataset?.wgDressed)return;
  const key=moreKey(el);
  if(key==='account'){el.dataset.wgDressed='1';el.classList.add('wg-mi');el.innerHTML=ICONS.user+'<span class="wg-mi-t">내 계정</span><small>이용권</small>';}
 };
 // 접히는 묶음(사용성 점검 7·50): 묶음 줄(누르면 펼침 — 메뉴는 열린 채) + 바로 아래 접는 칸. 메뉴를 열 때마다 접힌 채로 시작한다.
 const folds={};
 for(const [g,{label}] of Object.entries(MORE_GROUPS)){
  const head=make('button','wg-fold',`<span class="wg-mi-t">${label}</span><i class="wg-fold-arrow" aria-hidden="true"></i>`);head.type='button';head.dataset.wgFold=g;head.setAttribute('aria-expanded','false');head.id='wg-fold-'+g;
  const box=make('div','wg-fold-box');box.dataset.wgBox=g;box.id='wg-box-'+g;box.hidden=true;box.setAttribute('role','group');box.setAttribute('aria-labelledby',head.id);head.setAttribute('aria-controls',box.id);
  head.addEventListener('click',e=>{e.stopPropagation();const open=box.hidden;box.hidden=!open;head.setAttribute('aria-expanded',String(open));if(open)box.querySelector('button,select')?.focus?.({preventScroll:true});});
  folds[g]={head,box};
 }
 const foldAll=()=>{for(const {head,box} of Object.values(folds)){box.hidden=true;head.setAttribute('aria-expanded','false');}};
 let arranging=false,menuObs=null;
 function arrange(){
  if(arranging)return;arranging=true;
  try{
   // 윗줄에 있던 것 데려오기(있을 때만 — 다른 조각이 늦게 만들면 다음에)
   for(const el of [doc.querySelector('.workspace>header>.favs'),doc.querySelector('.header-actions>.tour-open')])if(el&&el.parentElement!==menu)menu.append(el);
   if(simple.parentElement!==menu&&simple.parentElement?.dataset?.wgBox===undefined)menu.append(simple);
   if(theme.parentElement!==menu&&theme.parentElement?.dataset?.wgBox===undefined)menu.append(theme);
   for(const {head} of Object.values(folds))if(head.parentElement!==menu)menu.append(head);
   for(const old of menu.querySelectorAll(':scope>hr.wg-line'))old.remove();
   // 접는 칸 안에 있던 줄도 같이 다시 놓는다(다른 조각이 숨김·글을 바꿔도 같은 자리)
   const inBoxes=Object.values(folds).flatMap(({box})=>[...box.children]);
   const sorted=moreSorted([...menu.children,...inBoxes]);
   const shown=el=>!el.hidden&&!(el.classList?.contains('desk-more-proxy')&&el.hasAttribute('data-off'));
   const filled={};
   for(const el of sorted){const g=moreGroupOf(moreKey(el));if(!g)continue;dress(el);const box=folds[g].box;box.append(el);if(shown(el))filled[g]=true;}
   let at=0;const lined=new Set();
   for(const el of sorted){
    const key=moreKey(el);
    if(moreGroupOf(key))continue;
    dress(el);
    // 도움 창으로 옮긴 줄은 숨긴다(지우지 않는다 — 다른 조각이 그 단추를 누른다)
    if(MOVED.includes(key)){if(!el.dataset.wgGone)el.dataset.wgGone='1';}
    const fold=folds[key];
    // 안에 보이는 줄이 없는 묶음 줄은 숨긴다
    if(fold){const off=!filled[key];if(el.hidden!==off)el.hidden=off;}
    const rank=rankOf(key),group=LINE_BEFORE.filter(k=>MORE_ORDER.indexOf(k)<=rank).pop();
    // 묶음의 첫 보이는 줄 앞에 가는 선 하나
    if(group&&key!=='gone'&&key!=='keys'&&!lined.has(group)&&shown(el)&&at>0){lined.add(group);const hr=make('hr','wg-line');if(menu.children[at]!==hr)menu.insertBefore(hr,menu.children[at]||null);at++;}
    if(menu.children[at]!==el)menu.insertBefore(el,menu.children[at]||null);
    at++;
    // 묶음 줄 바로 아래 접는 칸
    if(fold){if(menu.children[at]!==fold.box)menu.insertBefore(fold.box,menu.children[at]||null);at++;}
   }
   paintToggles();
   // 미뤄 둔 새 소식이 있으면 ⋯ 단추에 점
   const news=doc.getElementById('bot-news'),dot=news&&!news.hidden?'1':'';
   if((toggle.dataset.wgDot||'')!==dot){if(dot)toggle.dataset.wgDot=dot;else delete toggle.dataset.wgDot;toggle.setAttribute('aria-label',dot?'더 보기 — 새 소식이 있어요':'더 보기');}
  }finally{arranging=false;menuObs?.takeRecords();}
 }
 // 줄(누를 수 있는 것): 보이는 단추·고르는 칸
 const rows=()=>[...menu.querySelectorAll('button,select')].filter(e=>!e.disabled&&e.getClientRects().length>0);
 menu.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(e.key==='Escape'){toggle.focus();return;}
  if(e.target?.tagName==='SELECT'&&(e.key==='ArrowDown'||e.key==='ArrowUp'))return;
  const list=rows(),next=stepFocus(list.length,list.indexOf(doc.activeElement),e.key);
  if(next<0)return;e.preventDefault();list[next]?.focus();
 });
 // 열릴 때: 차례를 다시 맞추고 첫 줄로 초점(키보드로 바로 고를 수 있게)
 const onOpen=()=>{if(menu.hidden)return;foldAll();arrange();rows()[0]?.focus({preventScroll:true});};
 const Obs=win?.MutationObserver||globalThis.MutationObserver;
 if(Obs){
  // 메뉴가 닫혀 있는 동안 안쪽이 바뀌면(상태 글·숨김이 1초마다) 다시 맞추지 않는다 — 열 때 onOpen 이 맞춘다(묶음 9 — 닫힌 메뉴의 선을 1초마다 지웠다 다시 넣던 것)
  menuObs=new Obs(list=>{if(list.some(m=>m.type==='attributes'&&m.target===menu&&m.attributeName==='hidden'))onOpen();else if(!menu.hidden)arrange();});menuObs.observe(menu,{childList:true,attributes:true,attributeFilter:['hidden','data-off'],subtree:true});
  const actions=doc.querySelector('.header-actions');if(actions)new Obs(()=>arrange()).observe(actions,{childList:true});
  new Obs(()=>paintToggles()).observe(body,{attributes:true,attributeFilter:['data-theme','data-simple']});
 }
 arrange();
 return{arrange};
}

// 윗줄 왼쪽의 작은 ON AIR 등: 방송 시간은 1초마다(화면이 보일 때만), 후원이 오면 한 번 반짝.
export function installSeat({doc=globalThis.document,win=globalThis.window,seat=doc?.getElementById?.('wg-seat')}={}){
 const body=doc?.body;if(!seat||!body||seat.dataset.wgWired)return null;seat.dataset.wgWired='1';
 const clock=seat.querySelector('[data-wg-clock]'),lamp=seat.querySelector('.wg-lamp-s');
 const paint=()=>{
  const v=seatView({air:body.dataset.wgAir||'',live:body.dataset.wgLive==='1'}),on=v.on?'1':'0';
  if(seat.dataset.on!==on){seat.dataset.on=on;if(lamp){lamp.textContent=v.on?'방송 중':'방송 전';lamp.setAttribute('aria-label',lamp.textContent);}}
  if(clock&&clock.textContent!==v.text)clock.textContent=v.text;
 };
 const Obs=win?.MutationObserver||globalThis.MutationObserver;
 if(Obs)new Obs(paint).observe(body,{attributes:true,attributeFilter:['data-wg-air','data-wg-live']});
 const timer=setInterval(()=>{if(!doc.hidden&&seat.dataset.on==='1')paint();},1000);
 const still=()=>{try{return win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;}catch{return false;}};
 doc.addEventListener?.('wg-flare',()=>{if(!lamp||still())return;lamp.classList.remove('wg-flare');void lamp.offsetWidth;lamp.classList.add('wg-flare');});
 paint();
 return{paint,stop:()=>clearInterval(timer)};
}
