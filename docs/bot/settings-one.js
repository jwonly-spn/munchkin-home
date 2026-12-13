// 설정 한 창(UIUX 고침 3 — 2026-12-12 지원 님 "추천대로", 검토 s2 시안 A · 같은 날 "시안과 다르면 싫어" → 시안 그대로 앱 위에 뜨는 창 하나).
//  설정 화면(내 방송 · 연결 · 이 PC)을 열면 앱 위에 큰 창 하나가 뜬다(뒤는 어둡게 · 오른쪽 위 ✕ · Esc).
//   창 왼쪽 = 맨 위 [설정 찾기] + 묶음 목록, 오른쪽 = 고른 항목의 설정 — 원래 설정 화면(#content)을 그대로 창 안으로 옮겨 보여 준다(기능은 그대로).
//   닫으면(✕ · 뒤 어두운 곳 · Esc) 창을 열기 전에 보던 화면으로 돌아간다(저장하지 않은 것이 있으면 원래처럼 묻는다).
//  "이 PC" 넷(소리·효과음 크기 · 화면·밝기·움직임 · 단축키 · 백업·설정 이사)과 "연결"의 먼치킨 LIVE 는 한 화면(device)의 부분(part)이다.
//   단추는 새로 만들지 않고 원래 단추(#theme-toggle·#simple-toggle·#bot-pcmode·#density-toggle·#zoom-toggle)·도구 창(feel·keys·backups·move)을 대신 누르고,
//   소리는 머리줄 클릭음 단추·[움직임·소리] 창과 같은 값(mk-feel.js sound·volume), LIVE 는 홈 LIVE 한 줄과 같은 길(studio-together · openStudio).
//  머리줄 클릭음·밝게/어둡게 단추는 그대로 둔다(지원 님이 정함). 송출 안(?embed=1)에서는 창이 그 칸 안에 맞게 뜬다.
//  봇 프로그램에서만(manager.js 가 부른다). 위쪽(SETTINGS_ONE·settingsRows·isSettingsPage·deviceHtml)은 문서 없이 돈다(노드 시험이 부른다).

export const DEVICE_NAME='화면·소리·백업';
// device 화면의 부분: [열쇠, 이름, 한 줄 설명]
export const DEVICE_PARTS=Object.freeze([
 ['sound','소리·효과음 크기','누를 때 나는 소리와 먼치킨 소리 크기를 정해요.'],
 ['view','화면·밝기·움직임','밝기·글자 크기·줄 간격·움직임을 정해요.'],
 ['keys','단축키','키보드 단축키를 보고 바꿔요.'],
 ['backup','백업·설정 이사','지금 백업하거나 새 PC 로 설정을 옮겨요.'],
 ['live','먼치킨 LIVE','PC 방송 프로그램 먼치킨 LIVE 와 함께 써요.']
].map(Object.freeze));
const PART_OF=Object.fromEntries(DEVICE_PARTS.map(p=>[p[0],p]));
// 묶음 · 항목. page = 여는 화면 · part = device 의 부분 · label = 창 목록 이름(없으면 그 화면 이름)
//  시안에 없는 화면은 가장 가까운 묶음에: 기타 기능 → 내 방송 · 휴대폰 리모컨·사용 승인·팬페이지 동기화 → 연결
export const SETTINGS_ONE=Object.freeze([
 Object.freeze({key:'mine',label:'내 방송',items:Object.freeze([{page:'tone',label:'봇 말투·인사 글'},{page:'contents'},{page:'managers'},{page:'misc'}])}),
 Object.freeze({key:'link',label:'연결',items:Object.freeze([{page:'spoonlink',label:'스푼 연결'},{page:'phonebot',label:'휴대폰·먼치킨 모바일'},{page:'phoneremote'},{page:'device',part:'live'},{page:'access'},{page:'sync'}])}),
 Object.freeze({key:'pc',label:'이 PC',items:Object.freeze([{page:'device',part:'sound'},{page:'device',part:'view'},{page:'device',part:'keys'},{page:'device',part:'backup'}])})
]);
// 맨 처음 고르는 항목(왼쪽 줄 [설정] · ⋯ 설정 한 줄)
export const SETTINGS_FIRST='tone';
// 설정 찾기 칸이 보는 낱말(항목 이름 + 이 낱말). 열쇠 = 화면 이름 또는 device:부분
export const SETTINGS_WORDS=Object.freeze({
 tone:'말투 반말 존댓말 귀엽게 이모지 봇 성격 인사 글 낱말 바꾸기',
 contents:'방송 종류 노래 소통 게임 방송 종류별 프리셋',
 managers:'매니저 권한 고정 매니저 매니저 명령어',
 misc:'기타 자동 공지 시간 알림 출석',
 spoonlink:'스푼 연결 로그인 봇 계정 API 켜기 끄기 승인',
 phonebot:'휴대폰 방송 부계정 먼치킨 모바일',
 phoneremote:'휴대폰 리모컨 QR 폰으로',
 access:'사용 승인 기기 허락',
 sync:'팬페이지 동기화',
 'device:live':'먼치킨 LIVE 송출 PC 방송 라이브',
 'device:sound':'소리 클릭음 먼치킨 소리 크기 볼륨 효과음 TTS',
 'device:view':'화면 밝게 어둡게 다크 모드 테마 간단 모드 PC 모드 가볍게 촘촘하게 편하게 글자 크기 화면 크게 움직임 효과 유리 바탕',
 'device:keys':'단축키 키보드 F1',
 'device:backup':'백업 되살리기 되돌리기 설정 이사 새 PC 다른 PC 내보내기'
});
export const SETTINGS_TEXT=Object.freeze({
 title:'설정',find:'설정 찾기',close:'설정 닫기',empty:'맞는 설정이 없어요. 위 [기능 찾기]에서도 찾아볼 수 있어요.',waiting:'승인 대기'
});
const norm=t=>String(t??'').toLowerCase().replace(/[\s·.,/!?()[\]\-_~:'"]+/g,'');
const idOf=it=>it.part?`${it.page}:${it.part}`:it.page;
export const isSettingsPage=key=>SETTINGS_ONE.some(g=>g.items.some(it=>it.page===key));
// names: {화면 열쇠: 이름} → [{key,label,rows:[{id,page,part,label}]}] (빈 묶음은 뺀다). q 가 있으면 이름·낱말에 든 것만.
export function settingsRows(names={},q=''){
 const want=norm(q);
 return SETTINGS_ONE.map(g=>({key:g.key,label:g.label,rows:g.items.filter(it=>Object.hasOwn(names,it.page))
  .map(it=>({id:idOf(it),page:it.page,part:it.part||'',label:it.part?PART_OF[it.part][1]:it.label||String(names[it.page])}))
  .filter(r=>!want||norm(r.label+' '+(SETTINGS_WORDS[r.id]||'')+' '+g.label).includes(want))})).filter(g=>g.rows.length);
}
// device 의 지금 부분(창 목록에서 고른 것 — 처음은 화면·밝기·움직임)
let part='view';
export const devicePart=()=>part;
export function setDevicePart(p){if(PART_OF[p])part=p;return part;}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

// ── 설정 창 열고 닫기 움직임(2026-12-13 지원 님 "아이폰 … 쫀득한 애니메이션") ──
//  열 때: 뒤가 스르르 어두워지고 창이 살짝 작은 데서 스프링으로 커지며 제자리(끝에서 1% 넘쳤다 자리 잡음 — mk-feel.css --mk-spring).
//  닫을 때: 더 빠르고 넘침 없이 — 본문은 이미 제자리로 돌아가니, 창 겉모습만 복사해(속은 비움) 작아지며 흐려지게 한 뒤 지운다.
//  움직임 줄이기(html[data-motion=reduce])·느린 PC 모드면 그냥 열고 닫는다.
const moveOk=doc=>{const h=doc?.documentElement;if(!h||h.dataset?.motion==='reduce')return false;const m=h.dataset?.pcMode;return !m||m==='best';};
const springOf=doc=>{try{return globalThis.getComputedStyle(doc.documentElement).getPropertyValue('--mk-spring').trim()||'cubic-bezier(.22,1,.36,1)';}catch{return'cubic-bezier(.22,1,.36,1)';}};
function popIn(box){
 const doc=box.ownerDocument,back=box.querySelector('.set-back'),card=box.querySelector('.set-box');
 if(!moveOk(doc)||typeof card?.animate!=='function')return;
 back?.animate([{opacity:0},{opacity:1}],{duration:200,easing:'cubic-bezier(.22,1,.36,1)'});
 card.animate([{opacity:0},{opacity:1}],{duration:160,easing:'cubic-bezier(.22,1,.36,1)'});
 card.animate([{transform:'translateY(10px) scale(.96)'},{transform:'none'}],{duration:500,easing:springOf(doc)});
}
function popOut(box,shot=null){
 const doc=box.ownerDocument,card=box.querySelector('.set-box');
 if(!moveOk(doc)||typeof card?.animate!=='function'||box.hidden)return;
 try{
  const g=box.cloneNode(true);
  g.classList.add('mk-ghost');g.inert=true;g.setAttribute('aria-hidden','true');
  for(const el of g.querySelectorAll('[id],[role=dialog],[aria-modal]')){el.removeAttribute('id');el.removeAttribute('role');el.removeAttribute('aria-modal');}
  // 속(설정 화면)은 이미 새 화면으로 바뀌는 중이라 비우고, ✕·뒤·Esc 로 닫을 때 찍어 둔 모습(shot)이 있으면 그것을 넣어 창이 빈 채로 닫히지 않게
  const slot=g.querySelector('.set-slot');slot?.replaceChildren();
  if(shot&&slot){shot.id='content';slot.append(shot);}// 모양 규칙(.set-slot>#content)을 받게 — 이 복사본은 문서 맨 뒤라 진짜 본문 칸이 늘 먼저 찾힌다
  const pane=box.querySelector('.set-side'),gp=g.querySelector('.set-side');if(pane&&gp)gp.scrollTop=pane.scrollTop;
  doc.body.append(g);
  const opt={duration:150,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'};
  g.querySelector('.set-back')?.animate([{opacity:1},{opacity:0}],opt);
  const a=g.querySelector('.set-box')?.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(4px) scale(.97)'}],opt);
  const done=()=>g.remove();
  if(a)a.finished.then(done,done);setTimeout(done,400);
 }catch{}
}

// ── 설정 창: 설정 화면이면 #content 를 창 안 오른쪽으로 옮기고, 아니면 제자리로 돌려놓는다 ──
export function installSettingsWindow({root,names,navigate,getPage,doc=globalThis.document}={}){
 if(!root||!doc?.body)return()=>{};
 let q='',open=false,prev='home',spot=null,box=null;
 const build=()=>{
  if(box)return box;
  box=doc.createElement('div');box.className='set-modal';box.hidden=true;
  box.innerHTML=`<div class="set-back" data-set-close></div><div class="set-box" role="dialog" aria-modal="true" aria-label="${SETTINGS_TEXT.title}">`
   +`<aside class="set-side"><input type="search" class="set-find" placeholder="${SETTINGS_TEXT.find}" aria-label="${SETTINGS_TEXT.find}" autocomplete="off" spellcheck="false"><nav class="set-list" aria-label="${SETTINGS_TEXT.title}"></nav></aside>`
   +`<section class="set-pane"><button type="button" class="set-x" data-set-close aria-label="${SETTINGS_TEXT.close}" title="${SETTINGS_TEXT.close}">${X}</button><div class="set-slot"></div></section></div>`;
  doc.body.append(box);
  const input=box.querySelector('.set-find');
  input.addEventListener('input',()=>{q=input.value;list();});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){const first=box.querySelector('.set-list [data-set-id]');if(first){e.preventDefault();first.click();}}});
  box.addEventListener('click',e=>{
   if(e.target.closest?.('[data-set-close]')){close();return;}
   const b=e.target.closest?.('[data-set-id]');if(!b)return;
   // 고른 줄 표시는 누르는 순간 옮긴다(화면이 바뀌기를 기다리지 않게)
   for(const x of box.querySelectorAll('.set-list [aria-current]'))x.removeAttribute('aria-current');b.setAttribute('aria-current','page');
   const p=b.dataset.setPage,pt=b.dataset.setPart;
   if(pt)setDevicePart(pt);
   // 저장 안 한 변경 묻기에서 취소하면 화면이 그대로니, 끝난 뒤 실제 화면 기준으로 목록 표시를 다시 그린다
   if(p!==getPage()||pt)Promise.resolve(navigate(p)).catch(()=>{}).finally(()=>list());
  });
  return box;
 };
 // 닫을 때(✕·뒤 어두운 곳·Esc): 닫히는 창에 남길 지금 모습을 찍어 둔다(설정 화면은 작아 복사가 가볍다)
 let shot=null;
 const close=()=>{
  try{shot=moveOk(doc)?root.cloneNode(true):null;if(shot){for(const n of shot.querySelectorAll('[id]'))n.removeAttribute('id');for(const n of shot.querySelectorAll('video,audio,iframe,object,embed'))n.remove();}}catch{shot=null;}
  void navigate(prev&&!isSettingsPage(prev)?prev:'home');
 };
 const waiting=()=>Boolean(doc.querySelector('#navigation [data-page="spoonlink"] .wait-tag'));
 const list=()=>{
  if(!box)return;
  const key=getPage(),groups=settingsRows(names,q);
  const html=groups.length?groups.map(g=>`<p class="set-group">${esc(g.label)}</p>`+g.rows.map(r=>{
   const cur=r.page===key&&(!r.part||r.part===part);
   return `<button type="button" data-set-id="${esc(r.id)}" data-set-page="${esc(r.page)}"${r.part?` data-set-part="${esc(r.part)}"`:''}${cur?' aria-current="page"':''}><span>${esc(r.label)}</span>${r.page==='spoonlink'&&waiting()?`<em class="set-tag">${SETTINGS_TEXT.waiting}</em>`:''}</button>`;
  }).join('')).join(''):`<p class="set-empty">${SETTINGS_TEXT.empty}</p>`;
  const nav=box.querySelector('.set-list');if(nav.innerHTML!==html)nav.innerHTML=html;
 };
 // early = 화면을 그리기 시작할 때(jun-page-start — 창을 누르는 순간 열고 닫아 그리는 동안 빈 칸이 보이지 않게, 2026-12-13)
 const sync=(early=false)=>{
  const key=getPage(),want=isSettingsPage(key)&&Object.hasOwn(names,key);
  if(want){
   build();
   if(!open){
    spot=doc.createComment('설정 창이 열린 동안 #content 자리');root.before(spot);
    box.querySelector('.set-slot').append(root);box.hidden=false;doc.body.dataset.setOpen='1';open=true;
    popIn(box);
    q='';box.querySelector('.set-find').value='';
    // 밖(기능 찾기 등)에서 이 PC 화면을 열면 화면·밝기·움직임부터(찾기 낱말이 그 칸 것) — 창 목록에서 고른 것은 창이 열린 동안만
    if(key==='device'&&part!=='view'){setDevicePart('view');if(!early)void navigate('device');}
   }
   box.querySelector('.set-pane').scrollTop=0;
   list();
  }else{
   prev=key;
   if(open){popOut(box,shot);shot=null;spot?.replaceWith(root);spot=null;box.hidden=true;delete doc.body.dataset.setOpen;open=false;}
  }
 };
 const onKey=e=>{
  if(!open||e.key!=='Escape'||e.defaultPrevented)return;
  // 글 칸·다른 창(도구 창 등)이 먼저 받는다
  if(e.target?.closest?.('input,textarea,select,[contenteditable="true"]')&&!e.target.classList?.contains('set-find'))return;
  if(doc.querySelector('dialog[open],.tool-dialog:not([hidden]),.modal-backdrop:not([hidden])'))return;
  e.preventDefault();close();
 };
 const onPage=()=>sync();
 const obs=new MutationObserver(()=>{if(open)list();});
 obs.observe(root,{childList:true});
 const onStart=()=>sync(true);
 addEventListener('jun-page',onPage);addEventListener('jun-page-start',onStart);doc.addEventListener('keydown',onKey);
 sync();
 return()=>{obs.disconnect();removeEventListener('jun-page',onPage);removeEventListener('jun-page-start',onStart);doc.removeEventListener('keydown',onKey);};
}
// 예전 이름(manager.js 는 이 이름으로 부른다)
export const installSettingsNav=installSettingsWindow;

// ── 이 PC·먼치킨 LIVE(device) 화면: 고른 부분 하나만 ──
const row=(id,label,sub,control)=>`<div class="set-row" data-set-row="${id}"><div class="set-row-words"><b>${label}</b><small>${sub}</small></div><div class="set-row-do">${control}</div></div>`;
const open=(tool,label)=>`<button type="button" data-set-tool="${tool}">${label}</button>`;
const flip=(id,label)=>`<button type="button" data-set-press="${id}">${label}</button>`;
const sw=(attr,label)=>`<button type="button" class="set-switch" role="switch" ${attr} aria-label="${label}"><i aria-hidden="true"></i></button>`;
export function deviceHtml(p='view'){
 const panel=body=>`<section class="panel set-panel">${body}</section>`;
 if(p==='sound')return panel(
  row('click','누를 때 나는 소리(클릭음)','단추를 누를 때 나는 작은 소리예요. 머리줄 클릭음 단추와 같아요. 방송에 나가는 소리는 아니에요.',sw('data-set-feel="sound"','누를 때 나는 소리'))
  +row('volume','먼치킨 소리 크기','클릭음·알림처럼 이 PC 에서만 나는 먼치킨 소리의 크기예요.','<input type="range" class="set-range" min="0" max="1" step="0.05" data-set-feel="volume" aria-label="먼치킨 소리 크기">')
  +row('feel','소리 더 보기','헤드셋·스피커에 맞추기 · 들어 보기',open('feel','열기'))
  +row('sound','방송 효과음·TTS 크기','방송에 나가는 효과음과 읽어 주기 크기는 효과음·TTS 화면에서 정해요.','<button type="button" data-set-go="sound">효과음·TTS 열기</button>'));
 if(p==='keys')return panel(
  row('keys','단축키','키보드 단축키를 보고 바꿔요.',open('keys','열기'))
  +row('deck','바로 버튼 판 F1~F8','방송 중에 자주 누르는 단추 8개를 F1~F8 로 눌러요.','<button type="button" data-set-go="quickdeck">바로 버튼 판 열기</button>'));
 if(p==='backup')return panel(
  row('backups','백업','지금 백업하거나 예전 때로 되돌려요.',open('backups','열기'))
  +row('move','설정 이사','새 PC 로 옮길 설정 파일을 만들거나 넣어요.',open('move','열기')));
 if(p==='live')return panel(
  row('live','먼치킨 LIVE','<span data-set-live>확인하고 있어요</span>','<button type="button" data-set-studio>먼치킨 LIVE 열기</button>')
  +row('get','먼치킨 LIVE 받기','먼치킨 LIVE 는 먼치킨 설치본 안에 들어 있어요. 받는 곳·쓰는 법은 유용한 도구에 있어요.','<button type="button" data-set-go="toolbox">유용한 도구 열기</button>'));
 return panel(
  row('theme','밝게 / 어둡게','머리줄 오른쪽 해·달 단추와 같아요.','<span class="set-seg" role="group" aria-label="밝게 / 어둡게"><button type="button" data-set-theme="light">밝게</button><button type="button" data-set-theme="dark">어둡게</button></span>')
  +row('simple','간단 모드','자주 쓰는 메뉴만 보여요. 숨긴 화면도 기능 찾기(Ctrl+K)로 열 수 있어요.',sw('data-set-press="simple-toggle"','간단 모드'))
  +row('pcmode','PC 모드','PC 가 느릴 때 봇 화면을 가볍게 해요.',flip('bot-pcmode','고르기'))
  +row('density','줄 간격','목록을 편하게 또는 촘촘하게 봐요.','<span class="set-seg" role="group" aria-label="줄 간격"><button type="button" data-set-density="off">편하게</button><button type="button" data-set-density="on">촘촘하게</button></span>')
  +row('zoom','화면 크기','글자와 단추를 크게 키워요.','<span class="set-seg" role="group" aria-label="화면 크기"><button type="button" data-set-zoom="1">보통</button><button type="button" data-set-zoom="1.15">115%</button><button type="button" data-set-zoom="1.3">130%</button></span>')
  +row('feel','움직임','움직임 줄이기 · 유리 바탕 · 방송 시작 의식',open('feel','열기')));
}
// root(#content)에 그린다. head(이름) = 화면 제목 줄. tools.show(kind) = 도구 창. navigate = 다른 화면 열기.
export function renderDevice(root,{head=t=>`<header class="page-head"><h1>${esc(t)}</h1></header>`,tools=null,navigate=null,doc=globalThis.document,win=globalThis.window}={}){
 if(!root)return()=>{};
 const p=part,info=PART_OF[p];
 root.innerHTML=head(info[1]).replace('</h1>',`</h1><p class="set-sub">${esc(info[2])}</p>`)+deviceHtml(p);
 const body=doc.body,real=id=>doc.getElementById(id);
 const press=el=>{if(!el)return;const Click=win?.MouseEvent||globalThis.MouseEvent;if(Click)el.dispatchEvent(new Click('click',{bubbles:false,cancelable:true}));else el.click();};
 let feel=null,offFeel=()=>{},stopped=false,liveTimer=0;
 const paint=()=>{
  if(!root.isConnected)return;
  const dark=body?.dataset?.theme==='on';
  for(const b of root.querySelectorAll('[data-set-theme]'))b.setAttribute('aria-pressed',String((b.dataset.setTheme==='dark')===dark));
  const dense=body?.dataset?.density==='on'?'on':'off',zoom=body?.dataset?.zoom||'1';
  for(const b of root.querySelectorAll('[data-set-density]'))b.setAttribute('aria-pressed',String(b.dataset.setDensity===dense));
  for(const b of root.querySelectorAll('[data-set-zoom]'))b.setAttribute('aria-pressed',String(b.dataset.setZoom===zoom));
  // 송출 안에 끼운 화면은 밝게/어둡게를 송출이 정한다(html[data-theme-host] — theme-quick.js) → 그 줄은 숨긴다
  const hide=(id,h)=>{const r=root.querySelector(`[data-set-row=${id}]`);if(r)r.hidden=Boolean(h);};
  hide('theme',doc.documentElement?.dataset?.themeHost);hide('density',!real('density-toggle'));hide('zoom',!real('zoom-toggle'));
  for(const b of root.querySelectorAll('[data-set-press]')){
   const r=real(b.dataset.setPress),line=b.closest('.set-row');
   const off=!r||r.hidden;
   if(line)line.hidden=Boolean(off);
   if(off)continue;
   if(b.classList.contains('set-switch'))b.setAttribute('aria-checked',String(body?.dataset?.simple==='on'));
   else if(b.dataset.setPress==='bot-pcmode'){const t=r.querySelector('.wg-mi-t')?.textContent||'',s=r.querySelector('small')?.textContent||'';b.textContent=s||t||'고르기';}
   else{const t=(r.querySelector('.wg-mi-t')?.textContent||r.textContent||'').trim();if(t)b.textContent=t;}
  }
  for(const b of root.querySelectorAll('[data-set-tool]')){const line=b.closest('.set-row');if(line)line.hidden=!tools?.show;}
  for(const b of root.querySelectorAll('[data-set-go]')){const line=b.closest('.set-row');if(line)line.hidden=!navigate||!doc.querySelector(`#navigation [data-page="${b.dataset.setGo}"]`);}
  if(feel){
   const s=root.querySelector('[data-set-feel=sound]');if(s)s.setAttribute('aria-checked',String(feel.getFeel().sound!=='off'));
   const v=root.querySelector('[data-set-feel=volume]');if(v&&doc.activeElement!==v)v.value=String(feel.getFeel().volume);
  }
 };
 // 소리: 머리줄 클릭음 단추·[움직임·소리] 창과 같은 값(mk-feel.js)
 if(p==='sound')void import('./mk-feel.js').then(m=>{if(stopped)return;feel=m;offFeel=m.onFeelChange(()=>paint());paint();}).catch(()=>{});
 // LIVE: 홈 LIVE 한 줄과 같은 길(엔진 studio-together 의 link.online·link.live)
 const paintLive=async()=>{
  const el=root.querySelector('[data-set-live]');if(!el||stopped)return;
  let t='먼치킨 LIVE 가 꺼져 있어요.';
  try{const r=await fetch('/api/bot/studio-together',{cache:'no-store'});const v=r.ok?await r.json():null;const l=v?.link||{};t=l.live===true?'먼치킨 LIVE 로 방송하고 있어요.':l.online===true?'먼치킨 LIVE 가 켜져 있어요.':t;}catch{}
  if(!stopped&&el.isConnected)el.textContent=t;
  if(!stopped)liveTimer=setTimeout(paintLive,10000);
 };
 if(p==='live')void paintLive();
 root.addEventListener('click',e=>{
  const t=e.target.closest?.('[data-set-theme]');
  if(t){if((t.dataset.setTheme==='dark')!==(body?.dataset?.theme==='on'))press(real('theme-toggle'));setTimeout(paint,30);return;}
  const d=e.target.closest?.('[data-set-density]');
  if(d){if((body?.dataset?.density==='on'?'on':'off')!==d.dataset.setDensity)press(real('density-toggle'));setTimeout(paint,30);return;}
  const z=e.target.closest?.('[data-set-zoom]');
  if(z){/* 원래 단추는 보통 → 115% → 130% 차례로 돈다: 맞을 때까지(많아야 두 번) 누른다 */for(let i=0;i<3&&(body?.dataset?.zoom||'1')!==z.dataset.setZoom;i++)press(real('zoom-toggle'));setTimeout(paint,30);return;}
  const pr=e.target.closest?.('[data-set-press]');
  if(pr){const r=real(pr.dataset.setPress);if(pr.dataset.setPress==='bot-pcmode')r?.click();else press(r);setTimeout(paint,30);return;}
  const f=e.target.closest?.('[data-set-feel=sound]');
  if(f&&feel){feel.setFeel({sound:feel.getFeel().sound==='off'?'auto':'off'});paint();return;}
  const g=e.target.closest?.('[data-set-go]');
  if(g){void navigate?.(g.dataset.setGo);return;}
  const st=e.target.closest?.('[data-set-studio]');
  if(st){st.disabled=true;Promise.resolve(win?.studioWindow?.openStudio?.()).catch(()=>{}).finally(()=>{st.disabled=false;});return;}
  const o=e.target.closest?.('[data-set-tool]');
  if(o)tools?.show?.(o.dataset.setTool);
 });
 root.addEventListener('change',e=>{const v=e.target.closest?.('[data-set-feel=volume]');if(v&&feel)feel.setFeel({volume:Number(v.value)});});
 // 다른 곳(머리줄 해·달 단추 등)에서 바꿔도 따라간다
 const obs=new MutationObserver(paint);if(body)obs.observe(body,{attributes:true,attributeFilter:['data-theme','data-simple','data-density','data-zoom']});
 paint();
 return()=>{stopped=true;clearTimeout(liveTimer);obs.disconnect();offFeel();};
}
