// 방송 제어실의 탐색·설정 찾기. 기존 입력 요소와 저장 처리는 그대로 쓴다.
import {installFrameGuard} from './frame-guard.js';
// 머리줄·탭 줄이 밀려 잘린 채 남지 않게(2026-10-26 "OX 위가 잘렸어요") — 방송 관리 창·송출 창 모두
installFrameGuard(document,window);
// 송출 한 창(2026-12-05 사용자 "최종적으론 송출 프로그램 하나만 켜도 다 가능하게" — 설계 5.5): 송출 창 안에 끼워 넣은 먼치킨 화면(?embed=1)인지
import {isEmbed} from './embed-mode.js';
// 아이콘 그림 표(paths·icon·GROUP_ICON)는 송출 창 먼치킨 메뉴와 함께 쓰려고 desk-icons.js 로 옮겼다(송출 한 창 2026-12-05 — 모양 그대로)
import {deskIcon as icon,GROUP_ICON} from './desk-icons.js';
import {onKeyAction,paintKeyHints} from './keymap.js';
const node=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text)e.textContent=text;return e;};
const button=(label,fn,cls='')=>{const b=node('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;};
const normalize=text=>String(text||'').toLocaleLowerCase().replace(/\s+/g,'');
// 화면 크게 보기 배율(body CSS zoom — manager.js --page-zoom). 몸 아래에 붙여 left·top 을 정하는 칸은 화면 좌표를 이 값으로 나눠 쓴다.
const pageZoom=()=>{const z=Number(document.body?.currentCSSZoom);return Number.isFinite(z)&&z>0?z:1;};
// 왼쪽 아이콘 줄: [아이콘 열쇠, 이름, 누르면 열 화면, 메뉴 묶음]. 콘텐츠는 게임·이벤트 묶음(마지막으로 본 탭)을 연다.
// 아이콘 이름 = 묶음 이름(2026-11-17 UI 검토 B8 — 예전 '상황판' 아이콘은 전체 메뉴에서 '방송 중' 묶음이라 명령어 모음·리포트를 열어도 '상황판'에 불이 들어왔다)
const RAIL=Object.freeze([['home','홈','home',''],['board','방송 중','board','operate'],['games','콘텐츠','events','fun'],['people','청취자','people','listeners'],['sound','인사·소리','sound','voice'],['gear','설정','spoonlink','settings']]);
// 봇 프로그램(2026-11-19 화이트 갤러리): 로고(→ 홈) · 찾기 · 방송 · 콘텐츠 · 인사·소리 · 청취자 · 설정. 다섯째 값 = 아이콘(없으면 첫 값). 통합판은 위 RAIL 그대로.
const RAIL_BOT=Object.freeze([['board','방송','board','operate','air'],['games','콘텐츠','play','fun'],['sound','인사·소리','sound','voice'],['people','청취자','people','listeners'],['gear','설정','tone','settings']]);
const isBot=()=>document.body.dataset.program==='bot';
// 봇 프로그램 왼쪽 아래 [도움] 메뉴: [열쇠, 이름, 덧글]
const HELP_MENU=Object.freeze([['guide','사용 안내','처음 준비 순서 · 방송 중에 보는 법'],['ask','물어보기','기능 쓰는 법을 먼치킨 도우미에게']]);
// 간단 모드(2026-11-07 — simple-mode.js 가 body[data-simple=on] 으로 알린다): 아이콘 줄·펼침·전체 메뉴에 자주 쓰는 화면만(shell-search.js SIMPLE_PAGES).
// revealAll: 전체 메뉴 창에서 [모든 메뉴 보기]를 누른 동안(창을 닫으면 다시 자주 쓰는 메뉴만).
const simpleNow=()=>document.body.dataset.simple==='on';
let revealAll=false;
// 새 기능 작은 표시(방 대항전·추억앨범 — shell-search.js NEW_PAGES)
const newTag=(b,text)=>{const t=node('span','desk-new',text||'새 기능');t.title='새로 생긴 기능이에요. 아직 쓰는 DJ가 적어 비어 보일 수 있어요.';b.append(t);return b;};

function manager(){
 if(!document.body.classList.contains('manager-app')||document.body.classList.contains('chat-only'))return;
 const aside=document.querySelector('body>aside'),main=document.getElementById('content');
 if(!aside||!main||!window.junApp)return;
 document.body.classList.add('desk-manager');
 // 끼워 넣기(송출 창 안 — embed-mode.js)면 왼쪽 아이콘 줄(로고·찾기·묶음 아이콘·봇 연결·도움)을 붙이지 않는다 — 송출 창이 이미 갖고 있다. 전체 메뉴 창·Ctrl+K 는 그대로(머리 줄 [찾기]도 연다).
 const embed=isEmbed();
 const menu=node('dialog','desk-menu');menu.setAttribute('aria-labelledby','desk-menu-title');
 const head=node('div','desk-menu-head'),title=node('h2','','전체 메뉴');title.id='desk-menu-title';
 head.append(title,button('닫기',()=>menu.close()));menu.append(head,aside);document.body.append(menu);
 // 모든 메뉴 한눈에(2026-10-25 사용자 "특정 탭에 들어가기 위해서 너무 많은 클릭을 유도"): 예전에는 묶음 탭 → 메뉴 → 화면 위 탭까지 눌러야 했다.
 // → 묶음마다 칸을 나눠 모든 메뉴를 펼치고, 게임·이벤트·상황판·감사 같은 묶음 화면은 그 안의 탭(미니게임·OX·신청곡…)까지 바로 보인다. 한 번 누르면 그 화면.
 const allMenu=node('div','desk-allmenu');allMenu.setAttribute('aria-label','모든 메뉴');
 (aside.querySelector('.workspace-groups')||aside.querySelector('#navigation'))?.before(allMenu);
 // 간단 모드 한 줄(봇 프로그램만): 켜져 있으면 [모든 메뉴 보기]·[간단 모드 끄기], 꺼져 있으면 [간단 모드 켜기]
 const simpleBar=node('div','desk-simple-bar');simpleBar.hidden=true;allMenu.after(simpleBar);
 const paintSimpleBar=()=>{
  const s=window.junApp?.simple;if(!s?.available?.()){simpleBar.hidden=true;allMenu.removeAttribute('data-reveal');return;}
  const on=s.on();if(!on)revealAll=false;simpleBar.hidden=false;allMenu.toggleAttribute('data-reveal',on&&revealAll);
  const text=node('span','');text.innerHTML=on?(revealAll?'<b>간단 모드</b> · 지금은 모든 메뉴를 펼쳐 보고 있어요. 흐린 것은 간단 모드에서 숨는 메뉴예요.':'<b>간단 모드</b> · 자주 쓰는 메뉴만 보여요. 숨긴 화면도 위 찾기 칸(Ctrl+K)으로 열 수 있어요.'):'메뉴가 많다면 자주 쓰는 것만 보이게 할 수 있어요.';
  const again=()=>{void paintAll();};
  const reveal=on?button(revealAll?'자주 쓰는 메뉴만':'모든 메뉴 보기',()=>{revealAll=!revealAll;again();}):null;if(reveal)reveal.dataset.simpleReveal=revealAll?'off':'on';
  const toggle=button(on?'간단 모드 끄기':'간단 모드 켜기',()=>{revealAll=false;s.set(!on);again();});toggle.dataset.simpleSet=on?'0':'1';
  simpleBar.replaceChildren(text,...(reveal?[reveal]:[]),toggle);
 };
 const paintAll=()=>{paintSimpleBar();return import('./shell-search.js').then(m=>{allMenu.replaceChildren(...allMenuSections(m,document.body.dataset.workspacePage));}).catch(()=>{});};
 allMenu.addEventListener('click',e=>{const b=e.target.closest?.('[data-all-page]');if(!b)return;menu.close();window.junApp.navigate(b.dataset.allPage);});
 menu.addEventListener('close',()=>{if(revealAll){revealAll=false;void paintAll();}});
 const openMenu=()=>{void paintAll();if(!menu.open)menu.showModal();const search=menu.querySelector('#shell-search');search?.focus();search?.select();};
 const nav=node('nav','desk-nav');nav.setAttribute('aria-label','주요 화면');
 const brand=button('먼치킨',()=>window.junApp.navigate('home'),'desk-brand');
 // 2026-12-12 새 로고(빵떡 얼굴 고양이 + 먼치킨 + BOT): 그림은 CSS 배경(<i> — 단추 안 span 은 좁은 창에서 글로 숨겨지므로 · tokens.css .brand-lockup — 밝게/어둡게에 따라 바로 바뀐다 · 좁은 자리는 고양이만). 이름 글 '먼치킨'은 읽어 주는 프로그램에만 남긴다.
 //  휴대폰(먼치킨 모바일 — web-shim.js 가 모듈보다 먼저 html[data-web] 를 붙인다)은 아래 글자 MOBILE 로고(2026-12-12 지원 님 "모바일 로고도 새로 만들어줘").
 const onWeb=document.documentElement?.hasAttribute?.('data-web')===true;
 const mark=node('i','brand-lockup');mark.dataset.brand=onWeb?'mobile':'bot';mark.setAttribute('aria-hidden','true');brand.textContent='';brand.append(mark,node('span','desk-brand-name','먼치킨'));brand.setAttribute('aria-label',onWeb?'먼치킨 모바일 홈':'먼치킨 BOT 홈');nav.append(brand);
 // 2026-11-05 사용자 "소리에 마우스를 올리면 룰렛·운세·펀딩이 나와" → 아이콘 하나 = 메뉴 묶음 하나(shell-search.js MENU_GROUPS). 누르면 그 묶음의 대표 화면, 마우스를 올리면 그 묶음 전체.
 // [아이콘 열쇠, 이름, 누르면 열 화면, 불이 들어오는 묶음(없으면 그 화면일 때만)]
 // 2026-11-19: 봇 프로그램은 다른 줄(RAIL_BOT)이고 판은 켠 뒤에 알 수도 있어서(첫 실행) drawRail 이 다시 그린다 — 아래에서 body[data-program] 을 지켜본다.
 const all=button('',openMenu,'desk-nav-item');
 let bindFly=()=>{};
 const drawRail=()=>{
  const bot=isBot();
  for(const old of nav.querySelectorAll('[data-desk-key]'))old.remove();
  const items=(bot?RAIL_BOT:RAIL).map(([key,label,target,group,art])=>{
   const b=button('',()=>window.junApp.navigate(target),'desk-nav-item');b.innerHTML=icon(art||key)+`<span>${label}</span>`;b.dataset.deskKey=key;b.dataset.deskPage=target;if(group)b.dataset.deskGroup=group;bindFly(b);return b;
  });
  // 찾기(봇) = 전체 메뉴 창(찾기 칸 + 묶음별 모든 화면). 봇에서는 로고 바로 아래, 통합판은 예전처럼 묶음 아이콘 다음 [전체 메뉴].
  all.innerHTML=bot?icon('search')+'<span>찾기</span>':icon('menu')+'<span>전체 메뉴</span>';all.title='모든 화면과 설정 찾기 · Ctrl+K';all.classList.toggle('desk-nav-find',bot);if(bot)brand.title='홈';else brand.removeAttribute('title');
  // 시안6(2026-12-11): 봇 줄 맨 위에 [홈](로고와 같은 일 — 휴대폰 웹봇은 탭 줄 첫 칸)
  const find=document.querySelector('.mk-find');if(find)find.hidden=!bot;
  if(bot){const h=button('',()=>window.junApp.navigate('home'),'desk-nav-item desk-nav-home');h.innerHTML=icon('home')+'<span>홈</span>';h.dataset.deskKey='home';h.dataset.deskPage='home';items.unshift(h);}
  brand.after(...(bot?[all,...items]:[...items,all]));
 };
 drawRail();
 // 시안6(2026-12-11): 머리줄 왼쪽 [기능 찾기 Ctrl K] 칸 — 누르면 왼쪽 줄 [찾기]와 같은 창(봇 프로그램만 보임 · 휴대폰은 머리줄 돋보기)
 if(!embed){const find=document.createElement('button');find.type='button';find.className='mk-find';find.innerHTML=icon('search')+'<span>기능 찾기</span><kbd data-key-hint="bot.search">Ctrl K</kbd>';find.setAttribute('aria-label','기능 찾기 (Ctrl+K)');find.hidden=!isBot();find.addEventListener('click',openMenu);const head=document.querySelector('.workspace > header');head?.prepend(find);}
 let shell=null;import('./shell-search.js').then(m=>{shell=m;update();}).catch(()=>{});
 bindFly=installFlyouts(nav);
 // 키우기·추억앨범(2026-11-05 사용자 결정): 아래쪽(봇 연결·찾기·도움말 위)에 두 칸. 이 판에 없는 화면(#navigation 에 단추가 없는 것 — 추억앨범은 봇 프로그램만)은 숨긴다.
 // 유용한 도구(2026-11-28 — 먼치킨 송출·SoundDeck 받기, 봇 프로그램만): 추억앨범 바로 아래 · 봇 연결·도움 위.
 const extra=node('div','desk-nav-extra');
 for(const [key,label,title] of [['kiugi','키우기','키우기 — 몬스터·보스·영토 지도·냥'],['album','추억앨범','추억앨범 — 내 방송의 박제판과 추억을 모아 두는 사이트'],['toolbox','유용한 도구','SoundDeck 받기']]){
  const b=button('',()=>window.junApp.navigate(key),'desk-nav-item');b.innerHTML=icon(key)+`<span>${label}</span>`;b.dataset.deskPage=key;b.title=title;b.hidden=true;extra.append(b);
 }
 // 찾기 칸은 2026-11-05 뺐다 — 전체 메뉴와 같은 창을 열어서(맨 위 찾기 칸, Ctrl+K) 같은 단추가 둘이었다.
 const foot=node('div','desk-nav-foot');
 // [사용 안내](2026-11-17 UI 검토 B9 — 예전 이름 '도움말'은 바로 위 '도우미'와 이름만 보고는 다른 점을 알 수 없었다):
 //  "처음 오셨나요?" 사용 안내 창(help-ui.js)으로 가는 입구는 이 단추 하나(⋯ 메뉴·전체 메뉴 창의 같은 줄은 뺐다). 묻고 답하는 [물어보기](help-bot.js)는 바로 위.
 const help=button('',()=>window.junApp?.tools?.show?.('help'),'desk-nav-item');help.innerHTML=icon('help')+'<span>사용 안내</span>';help.title='처음 준비 순서 · 방송 중에 보는 법 · 봇이 안 들어올 때';foot.append(help);
 // 봇 프로그램(2026-11-19): [사용 안내]·[물어보기] 두 단추 대신 [도움] 하나 — 누르면 둘을 담은 작은 메뉴. 통합판은 예전 두 단추 그대로.
 const helpMenu=button('',()=>{},'desk-nav-item desk-help-btn');helpMenu.innerHTML=icon('help')+'<span>도움</span>';helpMenu.title='봇이 안 들어올 때 · 사용 안내 · 물어보기 · 문의';
 installHelpMenu(helpMenu,{guide:()=>window.junApp?.tools?.show?.('help'),ask:()=>{if(window.junHelpBot?.open)return void window.junHelpBot.open();void import('./help-bot.js').then(m=>m.open()).catch(()=>{});}});
 foot.append(helpMenu);
 const drawFoot=()=>{const bot=isBot();help.hidden=bot;helpMenu.hidden=!bot;const ask=foot.querySelector('.hb-rail');if(ask)ask.hidden=bot;};
 drawFoot();
 nav.append(extra,foot);if(!embed)document.body.prepend(nav);
 // 창 높이가 낮으면(노트북 768·화면 크게 보기) 칸 높이를 단계로 줄여 넘치지 않게(그래도 넘치면 줄만 스크롤 — CSS)
 const fitNav=installNavFit(nav);
 // 봇 연결(2026-10-25 사용자 "봇 연결이 안 될 때·재연결 단추를 왼쪽 아래에 · 누르면 하는 방법도"): 찾기·도움말 위. 고칠 일이 있으면 빨간 점, 누르면 다시 연결(원클릭)·하는 방법.
 if(!embed)import('./connect-help.js').then(m=>{m.installConnectButton(foot,(svg,label,fn)=>{const b=button('',fn,'desk-nav-item');b.innerHTML=svg+`<span>${label}</span>`;return b;});fitNav();}).catch(()=>{});
 // 먼치킨 도우미(2026-11-14 사용자 "먼치킨 프로그램 내에 챗봇이 있으면 좋겠어"): 도움말 바로 위. 누르면 작은 대화 창 — 기능 이름을 치면 쓰는 법과 [이 화면 열기].
 if(!embed)import('./help-bot.js').then(m=>{m.installHelpBot(foot,(svg,label,fn)=>{const b=button('',fn,'desk-nav-item');b.innerHTML=svg+`<span>${label}</span>`;return b;},help);drawFoot();fitNav();}).catch(()=>{});
 // 튜토리얼(2026-10-25 사용자 "모든 탭에 튜토리얼 보기 — 게임 튜토리얼처럼 다음 누르면서"): 머리줄에 늘 있는 단추 하나 = 지금 화면의 튜토리얼
 tourButton(document.querySelector('.header-actions'),'prepend');
 // 머리줄 한 줄로(2026-11-07): 즐겨찾기는 들어가는 만큼만, 나머지는 "+n ▾" 메뉴. 본문이 좁아 머리에서 빠진 디스코드·문의하기는 ⋯ 메뉴 안에서.
 installPinFit();installMoreProxies();installHeaderFit();
 menu.addEventListener('click',e=>{if(e.target.closest('#navigation button[data-page],[data-search],[data-tool]'))menu.close();});
 // 기능 찾기 키(처음 Ctrl+K — 2026-12-12 대격변 묶음 1부터 keymap.js 한 곳에서 DJ 가 바꿀 수 있다): 전체 메뉴 창을 먼저 연다(manager.js 찾기 칸보다 앞).
 //  전체 메뉴 말고 다른 대화상자가 열려 있으면 안 받는다(false → manager.js 가 기본 동작만 막는다).
 onKeyAction('bot.search',()=>{if(document.querySelector('dialog[open]:not(.desk-menu)'))return false;openMenu();},{first:true});
 paintKeyHints();
 if(embed)addEventListener('jun-embed-search',openMenu);
 let settingsHead=null,refreshFilters=()=>{},frame=0;
 const paint=()=>{
  const page=document.body.dataset.workspacePage,inGroup=shell?.groupOf?.(page)||null;
  // 묶음 아이콘은 그 묶음의 어느 화면에 있어도 불(방송 중 묶음의 홈은 홈 아이콘이 맡는다)
  // 봇 프로그램은 홈 아이콘이 없다 — 로고가 홈이고, 홈에 있을 때 로고에 표시
  {const v=isBot()&&page==='home'?'page':null;if(v){if(brand.getAttribute('aria-current')!==v)brand.setAttribute('aria-current',v);}else if(brand.hasAttribute('aria-current'))brand.removeAttribute('aria-current');}
  nav.querySelectorAll('[data-desk-page]').forEach(b=>{const g=b.dataset.deskGroup,on=g?inGroup===g&&page!=='home':b.dataset.deskPage===page;const v=on?'page':'false';if(b.getAttribute('aria-current')!==v)b.setAttribute('aria-current',v);});
  // 키우기·추억앨범 칸: 이 판의 메뉴에 그 화면이 있을 때만(판을 안 뒤 manager.js 가 메뉴를 지우면 같이 숨는다). 간단 모드면 자주 쓰는 화면만(추억앨범은 숨는다).
  let changed=false;const simple=simpleNow()&&shell?.simplePage;
  for(const b of extra.children){const hide=!document.querySelector(`#navigation [data-page="${b.dataset.deskPage}"]`)||Boolean(simple&&!shell.simplePage(b.dataset.deskPage));if(b.hidden!==hide){b.hidden=hide;changed=true;}}
  // 묶음 아이콘(상황판·콘텐츠·청취자·인사·소리·설정): 간단 모드에서 남는 화면이 없는 묶음(청취자)은 숨긴다
  const keep=simple?new Set(shell.allMenuRows({has:k=>Boolean(document.querySelector(`#navigation [data-page="${k}"]`)),simple:true}).map(g=>g.key)):null;
  for(const b of nav.querySelectorAll('[data-desk-group]')){const hide=Boolean(keep&&!keep.has(b.dataset.deskGroup));if(b.hidden!==hide){b.hidden=hide;changed=true;}}
  const none=![...extra.children].some(b=>!b.hidden);if(extra.hidden!==none)extra.hidden=none;
  if(changed)fitNav();
  // 첫 화면 제목은 메뉴 이름 그대로 '홈'(2026-11-17 UI 검토 B8 — 예전에는 여기서 '나의 방송 제어실'로 바꿔, 같은 화면 이름이 홈·나의 방송 제어실·대시보드 셋이었다)
  const questionCell=main.querySelector('[data-cell=miss]');
  if(questionCell&&!questionCell.querySelector('.desk-quiet')){
   const empty=node('section','desk-quiet');empty.append(node('span','desk-check','✓'),node('h2','','놓친 질문이 없어요'),node('p','','질문이 들어오면 여기서 확인하고 답할 수 있어요.'));questionCell.append(empty);
  }
  const grid=main.querySelector('.jb-grid');
  if(grid){
   // 기본 장면에만 B 배치를 적용한다. DJ가 고른 순서·크기·기능 칸은 기존 배치대로 보존한다.
   // 칸 크기를 직접 정한 장면(jb-free — 2026-11-05 칸 끌어 크기 바꾸기)은 상황판이 칸 자리를 계산하므로 B 배치를 쓰지 않는다.
   const keys=[...grid.children].filter(e=>e.dataset.cell).map(e=>[e.dataset.cell,e.dataset.size]);
   const standard=['nums','running','miss','starts','notices','joins','thanks'];
   grid.classList.toggle('desk-default-board',!grid.classList.contains('jb-free')&&keys.length===standard.length&&keys.every(([k,s],i)=>k===standard[i]&&s==='l'));
  }
  const pageHead=main.querySelector('.page-head');
  for(const panel of main.querySelectorAll('section.panel')){
   const hints=[...panel.children].filter(e=>e.matches('p.st-hint:not([id])'));
   if(hints.length&&hints.reduce((n,e)=>n+e.textContent.length,0)>170&&!panel.querySelector(':scope>.desk-guide')){
    const guide=node('details','desk-guide');guide.append(node('summary','','설정 안내'));hints[0].before(guide);guide.append(...hints);
   }
  }
  if(pageHead!==settingsHead){settingsHead=pageHead;refreshFilters=()=>{};}
  if(pageHead&&!main.querySelector('.desk-settings-bar')&&!['home','board','people','report','thanklist','songs','firstboard','pick'].includes(page)&&main.querySelectorAll('input:not([type=hidden]),textarea,select').length>=4){
   refreshFilters=installSettingsFinder(main,pageHead);
  }
  refreshFilters();
 };
 const update=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(paint);};
 new MutationObserver(update).observe(main,{childList:true,subtree:true});
 addEventListener('jun-page',()=>{if(menu.open)menu.close();update();});update();
 // 판을 나중에 알았을 때(첫 실행 — manager.js applyProgram 이 body[data-program] 을 붙인다) 왼쪽 줄을 그 판의 것으로
 let railBot=isBot();new MutationObserver(()=>{const now=isBot();if(now===railBot)return;railBot=now;drawRail();drawFoot();fitNav();update();}).observe(document.body,{attributes:true,attributeFilter:['data-program']});
 // 간단 모드를 켜고 끄면(⋯ 메뉴·전체 메뉴·다른 창) 아이콘 줄과 열려 있는 전체 메뉴를 다시 그린다
 addEventListener('jun-simple',()=>{update();if(menu.open)void paintAll();});
}

// 모든 메뉴 칸(묶음마다 한 칸, shell-search.js allMenuRows). 이 판에 있는 화면만(#navigation 에 단추가 있는 것 — 판마다 지운 화면·바꾼 이름을 그대로 따른다).
function allMenuSections({allMenuRows,BOT_QUIET_PAGES=[],simplePage=()=>true,NEW_TAG,botGroupLabel=null},current){
 const nav=key=>document.querySelector(`#navigation [data-page="${key}"]`);
 // 메뉴 이름만(꼬리표 "스푼 승인 대기 중"·배지 같은 덧붙인 글은 뺀다)
 const name=k=>{const b=nav(k)?.cloneNode(true);if(!b)return'';b.querySelectorAll('.wait-tag,.badge,small,kbd').forEach(e=>e.remove());return b.textContent.trim();};
 // 간단 모드: 자주 쓰는 화면만([모든 메뉴 보기]를 누른 동안은 모두 — 간단 모드에 있는 줄은 data-simple 로 표시해 나머지를 흐리게)
 const on=simpleNow(),mark=(b,key)=>{window.junApp?.markPlan?.(b,key);if(on&&simplePage(key))b.dataset.simple='1';return b;};
 const groups=allMenuRows({has:k=>Boolean(nav(k)),label:name,quiet:k=>document.body.dataset.program==='bot'&&BOT_QUIET_PAGES.includes(k),simple:on&&!revealAll});
 // 2026-11-05 사용자 "전체 메뉴가 너무 복잡해": 묶음마다 칸 하나(아이콘·이름·한 줄 설명), 묶음 화면의 탭(미니게임·OX·신청곡…)은 줄 대신 그 아래 작은 단추로 모은다.
 // 게임·이벤트처럼 따로 화면이 없는 묶음 이름도 누르면 그 묶음(마지막으로 본 탭)을 연다.
 return groups.map(g=>{
  const box=node('section','desk-all-group'),head=node('div','desk-all-head'),words=node('div',''),list=node('div','desk-all-list');
  box.dataset.group=g.key;head.innerHTML=icon(GROUP_ICON[g.key]||'menu');words.append(node('h3','',isBot()&&botGroupLabel?botGroupLabel(g.key)||g.label:g.label));if(g.desc)words.append(node('p','',g.desc));head.append(words);box.append(head,list);
  let chips=null;
  for(const r of g.rows){
   if(r.kind==='tab'){
    if(!chips){chips=node('div','desk-all-chips');list.append(chips);}
    const c=button(r.text,()=>{},'desk-all-chip');c.dataset.allPage=r.key;if(r.key===current)c.setAttribute('aria-current','page');if(r.fresh)newTag(c,NEW_TAG);chips.append(mark(c,r.key));continue;
   }
   chips=null;
   const b=button(r.text,()=>{},'desk-all-item'+(r.kind==='page'?'':' desk-all-family'));b.dataset.allPage=r.key;if(r.key===current)b.setAttribute('aria-current','page');if(r.fresh)newTag(b,NEW_TAG);list.append(mark(b,r.key));
  }
  return box;
 });
}

// 왼쪽 아이콘 줄 펼침(2026-10-25 사용자 "전체 메뉴도 특정 탭에 들어가려면 너무 많은 클릭" → "저거보다 더 좋은 방식은?"):
// 아이콘에 마우스를 올리거나(키보드로 가면) 그 묶음의 화면·탭이 옆에 바로 뜬다 — 한 번 누르면 그 화면(전체 메뉴 창을 열 필요가 없다).
// 아이콘을 누르면 예전처럼 그 화면. 펼칠 목록은 shell-search.js allMenuRows(전체 메뉴와 같은 목록)에서 고른다.
// 2026-11-05: 아이콘 하나 = 묶음 하나(예전 "소리" 아이콘은 봇 설정 12개 — 룰렛·운세·펀딩까지 — 를 펼쳤다).
const FLYOUTS={
 board:{title:'방송 중',pick:m=>m.groups('operate').filter(r=>r.key!=='home')},
 // UIUX 고침 5(2026-12-12 — 검토 s3 카드판): 예전 두 겹 20줄 → 한 겹. [모든 콘텐츠 보기](카드판 play) · ★ 내가 쓰는 것(즐겨찾기 'jun-pinned' 가운데 콘텐츠) · 관리 화면.
 //  게임 하나하나는 카드판에서(묶음 탭 줄도 그대로). "새 기능" 표시는 카드판에만.
 games:{title:'콘텐츠',pick:m=>{
  const cb=m.board;if(!cb)return m.groups('fun');
  const pins=(()=>{try{const v=JSON.parse(localStorage.getItem('jun-pinned')||'[]');return Array.isArray(v)?v:[];}catch{return[];}})().filter(k=>cb.isContentKey(k)&&m.has(k));
  const manage=cb.CONTENT_MANAGE.map(([k])=>k).filter(k=>m.has(k)&&!pins.includes(k));
  return[...(m.has('play')?[{key:'play',text:'모든 콘텐츠 보기',kind:'page'}]:[]),
   ...(pins.length?[{key:'',text:cb.PLAY_TEXT.mine,kind:'head'},...pins.map(k=>({key:k,text:m.label(k),kind:'page'}))]:[]),
   ...(manage.length?[{key:'',text:cb.PLAY_TEXT.manage,kind:'head'},...manage.map(k=>({key:k,text:m.label(k),kind:'page'}))]:[])];
 }},
 people:{title:'청취자',pick:m=>m.groups('listeners')},
 sound:{title:'인사·소리',pick:m=>m.groups('voice')},
 gear:{title:'설정',pick:m=>m.groups('settings')}
};
function installFlyouts(nav){
 let fly=null,showTimer=0,hideTimer=0,openKey=null,menu=null;
 const close=()=>{clearTimeout(showTimer);clearTimeout(hideTimer);fly?.remove();fly=null;openKey=null;};
 const later=()=>{clearTimeout(hideTimer);hideTimer=setTimeout(close,220);};
 const load=()=>menu||(menu=Promise.all([import('./shell-search.js'),import('./content-board.js').catch(()=>null)]).then(([s,board])=>{
  const nav2=key=>document.querySelector(`#navigation [data-page="${key}"]`);
  const name=k=>{const b=nav2(k)?.cloneNode(true);if(!b)return'';b.querySelectorAll('.wait-tag,.badge,small,kbd').forEach(e=>e.remove());return b.textContent.trim();};
  // 간단 모드면 자주 쓰는 화면만(shell-search.js SIMPLE_PAGES)
  const rows=()=>s.allMenuRows({has:k=>Boolean(nav2(k)),label:name,quiet:k=>document.body.dataset.program==='bot'&&s.BOT_QUIET_PAGES.includes(k),simple:simpleNow()});
  return{groups:key=>rows().find(g=>g.key===key)?.rows||[],newTag:s.NEW_TAG,has:k=>Boolean(nav2(k)),label:name,board};
 }));
 async function open(item){
  const def=FLYOUTS[item.dataset.deskKey];if(!def)return;
  const m=await load().catch(()=>null);if(!m)return;
  const rows=def.pick(m);if(!rows.length)return;
  const fresh=!fly;close();openKey=item.dataset.deskKey;
  const name=item.querySelector('span')?.textContent||def.title;
  fly=node('div','desk-fly');fly.setAttribute('role','menu');fly.setAttribute('aria-label',name);
  fly.append(node('p','desk-fly-title',name));
  const current=document.body.dataset.workspacePage;
  for(const r of rows){
   if(r.kind==='head'){fly.append(node('p','desk-fly-sub',r.text));continue;}
   // 게임·이벤트처럼 따로 화면이 없는 묶음 이름도 누르면 그 묶음(마지막으로 본 탭)
   const b=button(r.text,()=>{close();window.junApp.navigate(r.key);},'desk-all-item'+(r.kind==='tab'?' desk-all-sub':r.kind==='page'?'':' desk-all-family'));
   b.setAttribute('role','menuitem');if(r.key===current)b.setAttribute('aria-current','page');if(r.fresh)newTag(b,m.newTag);window.junApp?.markPlan?.(b,r.key);fly.append(b);
  }
  // 화면 크게 보기(body zoom 115%·130%)를 켜면 getBoundingClientRect·innerHeight 는 화면 픽셀인데 fly 의 left·top 은 배율이 다시 곱해진다 →
  // 배율로 나눠 놓는다(2026-11-06 — 130% 에서 펼침이 아이콘에서 30% 떨어져 떠서 마우스를 옮기는 사이에 닫혔다).
  const z=pageZoom(),rect=item.getBoundingClientRect(),vh=innerHeight/z;
  fly.style.left=Math.round(rect.right/z+6)+'px';fly.style.top=Math.round(Math.max(8,Math.min(rect.top/z,vh-40-Math.min(rows.length*30+50,vh-16))))+'px';
  fly.addEventListener('mouseenter',()=>clearTimeout(hideTimer));fly.addEventListener('mouseleave',later);
  fly.addEventListener('keydown',e=>{if(e.key==='Escape'){close();item.focus();}});
  document.body.append(fly);
  // 처음 펼칠 때만 메뉴 쪽에서 살짝 밀려 나오며 스프링으로 자리 잡는다(옆 메뉴로 옮겨 갈 때는 바로 바뀐다 — 2026-12-13 지원 님 "툭 나타남")
  const h=document.documentElement;
  if(fresh&&h.dataset.motion!=='reduce'&&(!h.dataset.pcMode||h.dataset.pcMode==='best')&&fly.animate){
   const spring=getComputedStyle(h).getPropertyValue('--mk-spring').trim()||'cubic-bezier(.22,1,.36,1)';
   fly.style.transformOrigin='left top';
   fly.animate([{opacity:0},{opacity:1}],{duration:140,easing:'cubic-bezier(.22,1,.36,1)'});
   fly.animate([{transform:'translateX(-6px) scale(.97)'},{transform:'none'}],{duration:500,easing:spring});
  }
 }
 const bind=item=>{
  if(!FLYOUTS[item.dataset.deskKey])return;
  item.setAttribute('aria-haspopup','menu');
  item.addEventListener('mouseenter',()=>{clearTimeout(hideTimer);clearTimeout(showTimer);showTimer=setTimeout(()=>void open(item),openKey?0:140);});
  item.addEventListener('mouseleave',()=>{clearTimeout(showTimer);later();});
  item.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();void open(item).then(()=>fly?.querySelector('button')?.focus());}});
  item.addEventListener('click',close);
 };
 for(const item of nav.querySelectorAll('[data-desk-key]'))bind(item);
 addEventListener('jun-page',close);addEventListener('blur',close);addEventListener('jun-simple',close);
 return bind;
}
// 펼침 메뉴 안에서 ↑↓·Home·End 로 옮길 자리(옮기는 키가 아니면 -1) — [도움] 메뉴와 송출 ⋯ 메뉴가 같이 쓴다
const flyStep=(n,at,key)=>n<1?-1:key==='ArrowDown'?(at+1)%n:key==='ArrowUp'?(at-1+n)%n:key==='Home'?0:key==='End'?n-1:-1;
// [도움] 메뉴(봇 프로그램): 단추 오른쪽에 뜨는 작은 메뉴 — 사용 안내 · 물어보기. ↑↓·Home·End 로 옮기고 Esc·바깥 누르기로 닫는다(닫으면 단추로 초점).
function installHelpMenu(trigger,run){
 let fly=null,from=trigger;
 trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');
 const close=(back=false)=>{if(!fly)return;fly.remove();fly=null;trigger.setAttribute('aria-expanded','false');if(back)from?.focus?.();from=trigger;};
 // UIUX 고침 2(2026-12-12 — 검토 s1 시안 B): 봇 프로그램의 [도움]은 도움 한 곳 창(help-hub.js — 봇이 안 들어와요 · 방송 전에 해 둘 것 · 사용 안내 · 물어보기 · 튜토리얼 · 처음 설정 · 카카오톡/디스코드 문의).
 //  anchor: 송출 안 먼치킨 화면(왼쪽 줄이 없다)은 ⋯ 의 "도움" 줄이 그 자리 아래(오른쪽 위)에 연다.
 const open=async(anchor=null,anchorRect=null)=>{
  from=anchor||trigger;
  fly=node('div','help-hub-fly');fly.setAttribute('role','dialog');fly.setAttribute('aria-label','도움');
  const mine=fly;
  try{const m=await import('./help-hub.js');if(fly!==mine)return;m.fillHelpHub(fly,{close:()=>close(),run:{...m.defaultHelpRun(window),guide:run.guide,ask:run.ask}});}
  catch{for(const [key,label,sub] of HELP_MENU){const b=button('',()=>{close();run[key]?.();},'desk-all-item desk-help-item');b.dataset.help=key;b.append(node('b','',label),node('small','',sub));fly.append(b);}}
  fly.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.stopPropagation();close(true);return;}
   const list=[...fly.querySelectorAll('button:not(:disabled)')],to=flyStep(list.length,list.indexOf(document.activeElement),e.key);
   if(to>=0){e.preventDefault();list[to].focus();}
  });
  document.body.append(fly);
  // 단추 오른쪽, 아래를 단추 아래에 맞춘다(화면 크게 보기 배율로 나눈다 — 펼침과 같은 셈). 끼워 넣기(⋯ 에서)는 그 줄 아래 오른쪽 끝에 맞춘다.
  const z=pageZoom(),rect=(anchor&&anchorRect)||from.getBoundingClientRect(),vh=innerHeight/z,vw=innerWidth/z;
  if(anchor){fly.style.right=Math.round(Math.max(8,vw-rect.right/z))+'px';const top=Math.round(Math.max(8,rect.bottom/z+6));fly.style.top=top+'px';fly.style.setProperty('--hh-max',Math.max(240,vh-top-8)+'px');}/* 모양(help-hub.css)이 늦게 와도 오른쪽 끝을 ⋯ 에 맞춘다 — 높이는 CSS max-height */
  else{fly.style.left=Math.round(rect.right/z+6)+'px';fly.style.top=Math.round(Math.max(8,Math.min(rect.bottom/z,vh-8)-fly.offsetHeight))+'px';}
  trigger.setAttribute('aria-expanded','true');(fly.querySelector('.hh-urgent')||fly.querySelector('button'))?.focus();
 };
 trigger.addEventListener('click',()=>{if(fly)close();else void open();});
 // 송출 안 먼치킨 화면의 ⋯ "도움" 줄(wg-frame.js)이 부르는 길 — rect: ⋯ 메뉴를 닫기 전에 잰 ⋯ 단추 자리(닫히는 동안 ⋯ 단추가 잠깐 다른 자리에 있다)
 window.junOpenHelp=(anchor,rect=null)=>{if(fly)close();void open(anchor||null,rect||anchor?.getBoundingClientRect?.()||null);};
 document.addEventListener('pointerdown',e=>{if(fly&&!fly.contains(e.target)&&!trigger.contains(e.target)&&!e.target.closest?.('[data-wg-help]'))close();},true);
 addEventListener('jun-page',()=>close());addEventListener('blur',()=>close());
}

// 왼쪽 아이콘 줄 높이 맞추기(2026-11-05 — 키우기·추억앨범 칸을 더해 노트북 768 화면에서 넘쳤다): 넘치면 desk-fit-1 → 2 → 3 으로 칸·글씨를 줄인다.
// 창 크기·화면 크게 보기(배율)·칸이 숨거나 생길 때마다 다시 잰다. 3단계로도 넘치면 줄만 스크롤한다(control-desk.css .desk-nav overflow).
const NAV_FIT_LEVELS=3;
function installNavFit(nav){
 let frame=0;
 const fit=()=>{
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>{
   for(let i=1;i<=NAV_FIT_LEVELS;i++)nav.classList.remove('desk-fit-'+i);
   for(let level=1;level<=NAV_FIT_LEVELS&&nav.scrollHeight>nav.clientHeight+1;level++){if(level>1)nav.classList.remove('desk-fit-'+(level-1));nav.classList.add('desk-fit-'+level);}
  });
 };
 addEventListener('resize',fit);
 // 화면 크게 보기는 body 의 --page-zoom 을 바꾼다(manager.js) — body 의 style 이 바뀌면 다시 잰다
 new MutationObserver(fit).observe(document.body,{attributes:true,attributeFilter:['style','data-zoom']});
 fit();
 return fit;
}

// 이 화면 설정 찾기(2026-11-05 가볍게 — 사용자 "설정 화면이 읽기 어렵고 복잡해 보여"): 예전에는 화면마다 큰 찾기 칸·"n개 구역"·구역 단추 줄이 맨 위에 붙어 다녔다.
// → 머리 오른쪽의 작은 돋보기(누르면 펼쳐진다 — control-desk.css). 머리 아래 얇은 줄(.desk-settings-bar, 위에 붙지 않는다)에는 구역이 4개 이상일 때만 바로가기, 찾는 동안에는 찾은 구역 수·찾은 설정.
// 칸(section.panel)이 없는 화면(기능 화면)은 돋보기도 숨긴다. 줄 상태 data-state: quiet(안 보임) · jumps · find.
const JUMP_MIN=4;
function installSettingsFinder(root,head){
 const bar=node('section','desk-settings-bar');bar.setAttribute('aria-label','이 화면 설정 바로가기');bar.dataset.state='quiet';
 const find=node('div','desk-find'),label=node('label','desk-setting-search');label.title='이 화면의 설정 찾기';
 label.innerHTML=icon('search');const input=node('input');input.type='search';input.placeholder='이 화면의 설정 찾기';input.setAttribute('aria-label','이 화면의 설정 찾기');label.append(input);find.append(label);
 const tools=node('div','desk-setting-tools'),count=node('span','desk-setting-count');count.setAttribute('role','status');
 const reset=button('모두 보기',()=>{input.value='';filter();input.focus();},'desk-filter-reset');reset.hidden=true;
 tools.append(count,reset);const jumps=node('nav','desk-section-jumps');jumps.setAttribute('aria-label','설정 구역 바로가기');bar.append(tools,jumps);head.append(find);head.after(bar);
 const empty=node('p','desk-filter-empty','맞는 설정이 없어요. 다른 말로 찾거나 모두 보기를 눌러 주세요.');empty.hidden=true;bar.after(empty);
 let panels=[],signature='',opened=new Set(),resultSignature='',resultFields=[];
 const results=node('nav','desk-find-results');results.setAttribute('aria-label','찾은 설정 바로가기');bar.append(results);
 function resetOpened(){for(const d of opened)if(d.isConnected)d.open=false;opened.clear();}
 function filter(){
  const q=normalize(input.value);reset.hidden=!q;let matches=0;
  if(!q)resetOpened();
  for(const panel of panels){
   const text=normalize(panel.textContent+' '+[...panel.querySelectorAll('input,select,textarea')].map(e=>e.getAttribute('aria-label')||e.getAttribute('placeholder')||'').join(' '));
   const match=!q||text.includes(q);panel.toggleAttribute('data-desk-filtered',!match);if(match)matches++;
   if(q&&match)for(const d of panel.querySelectorAll('details'))if(!d.open&&normalize(d.textContent).includes(q)){d.open=true;opened.add(d);}
  }
  const message=q?`${matches}개 구역`:`${panels.length}개 구역`;if(count.textContent!==message)count.textContent=message;
  empty.hidden=!q||matches>0;
  const many=jumps.children.length>=JUMP_MIN,state=q?'find':many?'jumps':'quiet';if(bar.dataset.state!==state)bar.dataset.state=state;
  jumps.hidden=Boolean(q)||!many;find.hidden=!panels.length&&!q;
  for(const b of jumps.children)b.hidden=Boolean(panels[Number(b.dataset.section)]?.hasAttribute('data-desk-filtered'));
  const fields=[...root.querySelectorAll('.field,td[data-label],.bank-switches>label')];
  const found=fields.filter(f=>q&&normalize((f.getAttribute('data-label')||'')+' '+f.textContent+' '+[...f.querySelectorAll('input,select,textarea')].map(e=>e.getAttribute('aria-label')||'').join(' ')).includes(q));
  for(const field of fields)field.toggleAttribute('data-desk-match',found.includes(field));
  const names=found.slice(0,10).map(f=>f.getAttribute('data-label')||f.querySelector(':scope>span')?.textContent||f.querySelector('input,select,textarea')?.getAttribute('aria-label')||'설정');
  const key=q+'|'+names.join('|');
  if(key!==resultSignature||found.slice(0,10).some((field,i)=>field!==resultFields[i])){resultSignature=key;resultFields=found.slice(0,10);results.replaceChildren();resultFields.forEach((field,i)=>results.append(button(names[i],()=>{
   for(let e=field.parentElement;e&&e!==root;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true;
   field.scrollIntoView({block:'center'});field.querySelector('input,select,textarea,button')?.focus({preventScroll:true});
  })))}
 }
 input.addEventListener('input',filter);input.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();input.value='';filter();}});
 return()=>{
  const next=[...root.querySelectorAll('section.panel')].filter(e=>!e.parentElement.closest('section.panel')&&!e.closest('dialog'));
  const nextSignature=next.map((e,i)=>`${i}:${e.querySelector('h2,h3')?.textContent||''}:${e.isConnected}`).join('|');
  if(nextSignature!==signature||next.some((e,i)=>e!==panels[i])){
   signature=nextSignature;panels=next;jumps.replaceChildren();
   panels.forEach((p,i)=>{const title=p.querySelector('h2,h3')?.textContent?.trim();if(!title)return;const b=button(title,()=>{p.removeAttribute('data-desk-filtered');p.scrollIntoView({block:'start',behavior:'auto'});const target=p.querySelector('h2,h3');target.tabIndex=-1;target.focus({preventScroll:true});},'');b.dataset.section=String(i);jumps.append(b);});
  }
  // 필터를 쓴 상태에서 항목을 더하거나 탭을 바꿔도 새 요소를 빠뜨리지 않는다.
  filter();
 };
}

// 즐겨찾기 넘침(2026-11-07 사용자 사진 — 즐겨찾기가 머리 오른쪽에서 잘리고 단추가 둘째 줄로 내려갔다):
// manager.js paintPinned 가 #pin-list 를 다시 그릴 때마다·머리 너비가 바뀔 때마다 재서, 들어가는 칩만 보이고 나머지는 "+n ▾" 메뉴에 넣는다.
// 칩은 지우지 않고 data-pin-over 로 숨긴다(누르기·지금 화면 표시는 manager.js 그대로). 메뉴 안 단추도 data-pin-page 라 같은 길로 연다.
function installPinFit(){
 const favs=document.querySelector('.workspace>header>.favs'),list=document.getElementById('pin-list'),pin=document.getElementById('pin-page');
 if(!favs||!list||!pin||favs.dataset.pinFit)return;favs.dataset.pinFit='1';
 const more=button('',e=>{e.stopPropagation();setOpen(menu.hidden);},'pin-more');more.id='pin-more';more.hidden=true;
 more.setAttribute('aria-haspopup','menu');more.setAttribute('aria-expanded','false');more.setAttribute('aria-controls','pin-more-menu');
 const menu=node('div','pin-more-menu');menu.id='pin-more-menu';menu.hidden=true;menu.setAttribute('role','menu');menu.setAttribute('aria-label','더 많은 즐겨찾기');
 list.after(more);favs.append(menu);
 function setOpen(open){
  menu.hidden=!open;more.setAttribute('aria-expanded',String(open));
  if(open){menu.style.left=Math.max(0,more.offsetLeft)+'px';menu.querySelector('button')?.focus({preventScroll:true});}
 }
 menu.addEventListener('click',e=>{const b=e.target.closest?.('[data-pin-page]');if(!b)return;setOpen(false);void window.junApp?.navigate?.(b.dataset.pinPage);});
 menu.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();setOpen(false);more.focus();}});
 document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!more.contains(e.target))setOpen(false);},true);
 addEventListener('jun-page',()=>setOpen(false));addEventListener('blur',()=>setOpen(false));
 let frame=0,painting=false;
 const fit=()=>{
  painting=true;
  const chips=[...list.querySelectorAll('[data-pin-page]')];
  for(const c of chips)c.removeAttribute('data-pin-over');
  more.hidden=true;
  let hidden=[];
  if(chips.length){
   const gap=parseFloat(getComputedStyle(favs).columnGap)||4,listGap=parseFloat(getComputedStyle(list).columnGap)||4;
   const avail=favs.clientWidth-(pin.hidden?0:pin.offsetWidth+gap);
   const widths=chips.map(c=>c.offsetWidth);
   const total=widths.reduce((a,w,i)=>a+w+(i?listGap:0),0);
   if(total>avail+0.5){
    more.hidden=false;more.textContent=`즐겨찾기 ${chips.length} ▾`;const wide=more.offsetWidth;
    more.textContent=`+${chips.length} ▾`;const narrow=more.offsetWidth;
    let used=0,k=0;
    for(let i=0;i<chips.length;i++){const w=widths[i]+(i?listGap:0);if(used+w+gap+narrow>avail)break;used+=w;k++;}
    hidden=chips.slice(k);for(const c of hidden)c.setAttribute('data-pin-over','');
    more.textContent=k?`+${hidden.length} ▾`:`즐겨찾기 ${hidden.length} ▾`;
    if(!k&&wide>avail)more.textContent=`★ ${hidden.length} ▾`;
   }
  }
  const current=hidden.some(c=>c.classList.contains('active'));more.classList.toggle('has-current',current);
  more.title=hidden.length?`즐겨찾기 ${hidden.length}개 더 보기`+(current?' (지금 보는 화면 포함)':''):'';
  more.setAttribute('aria-label',more.title||'즐겨찾기 더 보기');
  const items=hidden.map(c=>{const b=button(c.textContent.trim(),()=>{},c.classList.contains('active')?'active':'');b.dataset.pinPage=c.dataset.pinPage;b.setAttribute('role','menuitem');if(c.classList.contains('active'))b.setAttribute('aria-current','page');return b;});
  if(items.length)menu.replaceChildren(node('p','pin-more-title','즐겨찾기'),...items);else{menu.replaceChildren();setOpen(false);}
  painting=false;
 };
 const later=()=>{if(painting)return;cancelAnimationFrame(frame);frame=requestAnimationFrame(fit);};
 new MutationObserver(later).observe(list,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
 new MutationObserver(later).observe(pin,{attributes:true,attributeFilter:['hidden'],childList:true,characterData:true,subtree:true});
 if(typeof ResizeObserver==='function')new ResizeObserver(later).observe(favs);else addEventListener('resize',later);
 later();
}
// 머리줄이 넘치면(긴 봇 상태 "방송 중 · 봇 준비 중"·소리 경고 "방금 소리 3개를 못 틀었어요"·콘텐츠 고르기가 한꺼번에 보일 때 등 — 본문 너비만으로는 알 수 없다)
// 단계마다 줄인다: desk-tight-1 튜토리얼 ? 만·디스코드·문의하기는 ⋯ 안 → 2 소리 글 짧게·소리 정지 ■·콘텐츠 칸 좁게 → 3 두 줄(잘리지 않게). 모양은 control-desk.css.
const HEAD_FIT_LEVELS=3;
function installHeaderFit(){
 const head=document.querySelector('.workspace>header');if(!head||head.dataset.deskFit)return;head.dataset.deskFit='1';
 let frame=0;
 const over=()=>head.scrollWidth>head.clientWidth+1;
 const fit=()=>{
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>{
   for(let i=1;i<=HEAD_FIT_LEVELS;i++)head.classList.remove('desk-tight-'+i);
   for(let level=1;level<=HEAD_FIT_LEVELS&&over();level++)head.classList.add('desk-tight-'+level);
  });
 };
 if(typeof ResizeObserver==='function')new ResizeObserver(fit).observe(head);else addEventListener('resize',fit);
 const watch={childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','data-state']};
 for(const box of [document.getElementById('bar-slot'),head.querySelector('.header-actions')])if(box)new MutationObserver(fit).observe(box,watch);
 fit();
}
// 본문이 좁으면(desk-workspace 900px 아래 — control-desk.css) 머리의 디스코드·문의하기는 숨고 ⋯ 메뉴 맨 위에 같은 단추가 보인다(누르면 원래 단추를 누른다).
function installMoreProxies(){
 const menu=document.getElementById('more-menu');if(!menu||menu.dataset.deskProxy)return;menu.dataset.deskProxy='1';
 const made=[];
 for(const [id,label] of [['support-open','문의하기'],['discord-open','디스코드']]){
  const real=document.getElementById(id);if(!real)continue;
  const b=button(label,()=>real.click(),'desk-more-proxy');b.dataset.proxyFor=id;b.title=real.title||label;
  const sync=()=>b.toggleAttribute('data-off',real.hidden);sync();
  new MutationObserver(sync).observe(real,{attributes:true,attributeFilter:['hidden']});
  made.push(b);
 }
 if(made.length)menu.prepend(...made);
}

// 튜토리얼 단추(tour.js 를 누를 때 불러온다). where: 'prepend'|'append'
function tourButton(host,where='append'){
 if(!host||document.querySelector('.tour-open'))return;
 if(!document.querySelector('link[href="/bot/v/e31317783c19/tour.css"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='/bot/v/e31317783c19/tour.css';document.head.append(l);}
 const b=button('튜토리얼',()=>{import('./tour.js').then(m=>m.startPageTour()).catch(()=>{});},'tour-open');b.title='이 화면의 단추와 칸을 하나씩 비추며 알려 줘요';
 host[where](b);
}
// 송출 맨 위 줄 "⋯ 더 보기"(2026-11-15 UI 검토): 1366 노트북에서 단추 11개가 한 줄에 몰려 글자가 11.5px 까지 줄었다.
// 방송 중에 거의 안 누르는 것(튜토리얼·어두운 화면·화면 구성·송출 계정 로그인)만 이 메뉴로 옮긴다 — 단추는 그대로(같은 id·같은 동작).
// 2026-11-17 UI 검토 S8: 맨 위 줄의 봇 입구가 셋(상황판·봇 상태·봇 프로그램 열기)이었다 → 봇 상태 하나만 남기고(누르면 봇 연결 창 → 봇 프로그램 열기)
//  "봇 상황판"·"봇 프로그램 열기"도 이 메뉴로. 방송 도구(캐치마인드·박제·자동 박제)와 끊겼을 때 누르는 [연결 다시 잇기]는 맨 위 줄에 그대로 둔다.
function moreMenu(dock){
 const tools=dock.querySelector('.dock-tools');if(!tools||dock.querySelector('.dock-more'))return;
 const byText=(scope,text)=>[...scope.querySelectorAll('button')].find(b=>b.textContent.trim()===text);
 // 움직임·소리(2026-12-12 대격변 묶음 1): 송출 창의 것(시작 3·2·1 · 폭죽 · 소리) — 봇과 주소가 달라 설정도 따로라 송출 ⋯ 에 따로 둔다(feel-ui.js)
 const feel=button('움직임·소리',()=>{import('./feel-ui.js').then(m=>m.openFeelDialog()).catch(()=>{});},'secondary small');feel.dataset.wgKey='feel';
 // 방송 중 메모장 · 단축키(2026-12-12 대격변 묶음 6 — 송출 창 키는 송출 창에서 바꾼다: 봇 칸과 주소가 달라 저장소도 따로)
 const memo=button('방송 중 메모장',()=>{void window.studioWindow?.memo?.('toggle');},'secondary small');memo.dataset.wgKey='memo';
 const keys=button('단축키',()=>{import('./keys-ui.js').then(m=>m.openKeysDialog({toast:t=>window.junStudioToast?.(t)})).catch(()=>{});},'secondary small');keys.dataset.wgKey='keys';
 const items=[dock.querySelector('.tour-open'),dock.querySelector('.dock-theme-toggle'),byText(tools,'화면 구성'),feel,memo,keys,document.getElementById('openBroadcastLogin'),byText(tools,'봇 프로그램 열기')].filter(Boolean);
 if(!items.length)return;
 const wrap=node('div','dock-more');
 const menu=node('div','dock-more-menu');menu.hidden=true;menu.setAttribute('role','group');menu.setAttribute('aria-label','더 보기');
 const toggle=button('⋯',()=>setOpen(menu.hidden),'secondary dock-more-toggle');
 toggle.setAttribute('aria-haspopup','true');toggle.setAttribute('aria-expanded','false');
 // 메뉴 안 이름을 그대로 단추 설명으로("더 보기 — 튜토리얼 · 어두운 화면 · …")
 const label=()=>{const t='더 보기 — '+[...menu.querySelectorAll('button')].map(b=>b.textContent.trim()).join(' · ');toggle.setAttribute('aria-label',t);toggle.title=t;};
 const add=b=>{b.classList.remove('small');menu.append(b);b.addEventListener('click',()=>setOpen(false));label();};
 for(const b of items)add(b);
 // 상황판 단추는 방송 도구(studio-tools.js)가 조금 늦게 만든다 — 생기면 "봇 상황판"으로 이름을 밝혀 이 메뉴 끝으로(봇 프로그램의 상황판을 연다)
 const board=()=>dock.querySelector('.dock-quick .tools-tray button.tools-board');
 const takeBoard=()=>{const b=board();if(!b)return false;b.lastChild.textContent='봇 상황판';b.title='봇 프로그램(먼치킨)의 방송 상황판을 열어요.';add(b);const open=byText(menu,'봇 프로그램 열기');if(open)b.before(open);label();return true;};
 if(!takeBoard()){const watch=new MutationObserver(()=>{if(takeBoard())watch.disconnect();});watch.observe(dock,{childList:true,subtree:true});addEventListener('pagehide',()=>watch.disconnect(),{once:true});}
 function setOpen(open){menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(open)menu.querySelector('button')?.focus();}
 document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!wrap.contains(e.target))setOpen(false);});
 menu.addEventListener('keydown',e=>{if(e.key==='Escape'){setOpen(false);toggle.focus();}});
 wrap.append(toggle,menu);
 // 봇 연결 표시(봇 입구 하나) 앞에 둔다. 통합판은 맨 끝 "방송 관리 열기" 앞에.
 const chip=tools.querySelector('.bot-link-chip');(chip||tools.lastElementChild)?.before(wrap);
 // 송출 프로그램(2026-11-20 화이트 갤러리): ⋯ 는 방송 종료 뒤 맨 끝, 줄은 모두 대리 항목(진짜 단추를 눌러 준다 — 송출 쪽 화면 코드가 차린다: studio-layout.js 가 jun-dock-more 를 듣는다. 봇에는 그 코드가 없다).
 //  차례: 작은 창 대리 | 연결 다시 잇기 · 먼치킨 봇 · 봇 프로그램 열기 | 팝업 알림 고르기 · 화면 구성 · 어두운 화면 · 튜토리얼 | 업데이트 · 오류 보고 · 문제 보고 · 상담원 | 예전 설정 | 그 밖. ↑↓·Home·End 는 flyStep, Esc 는 위 그대로.
 if(document.body.dataset.program==='studio'||dock.dataset.program==='studio'){dock.querySelector('.dock-right')?.append(wrap);window.dispatchEvent(new CustomEvent('jun-dock-more',{detail:{dock,wrap,menu,toggle,setOpen,step:flyStep}}));}
}
function studio(){
 const dock=document.getElementById('dock');if(!dock||dock.dataset.deskReady)return;dock.dataset.deskReady='1';
 tourButton(dock.querySelector('.dock-quick'),'append');
 moreMenu(dock);
 const prep=dock.querySelector('.dock-page[data-page=prep]');
 if(prep){
  // 2026-11-17 UI 검토 S11: 머리 문구("좋은 방송의 시작.")와 1·2·3 단계 대신 맨 위 줄 "준비 n/5"와 같은 다섯 가지 진행 표시 하나(app.js paintPrepProgress)
  const intro=node('section','desk-prep');intro.id='prepProgress';intro.setAttribute('aria-label','방송 준비 진행');prep.prepend(intro);
 }
 const stage=dock.querySelector('.viewer-screen');if(stage){const logo=node('img','desk-viewer-mark');logo.src='/bot/logo-small.png';logo.alt='';stage.prepend(logo);}
}

// 초기 앱 준비만 기다린다. 채팅을 받을 때마다 전체 문서를 다시 살피지 않는다.
let initialObserver;
function boot(){
 if(document.body.classList.contains('manager-app')){
  if(!window.junApp||!document.getElementById('content')?.firstElementChild)return false;
  manager();return true;
 }
 if(document.getElementById('dock')){studio();return true;}
 return document.body.classList.contains('chat-only');
}
if(!boot()){
 initialObserver=new MutationObserver(()=>{if(boot())initialObserver.disconnect();});initialObserver.observe(document.body,{childList:true,subtree:true});
 addEventListener('pagehide',()=>initialObserver.disconnect(),{once:true});
}
