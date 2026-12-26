// 시안 선택 전용. ?design=focus|desk|lounge 일 때만 실행한다.
// 기존 화면 요소를 이동하므로 이벤트·요청·jl 번호 칩을 그대로 사용한다.
const design=new URLSearchParams(location.search).get('design');
const concepts={focus:['A','포커스'],desk:['B','컨트롤 데스크'],lounge:['C','라운지']};
if(concepts[design]){
 document.body.dataset.concept=design;
 const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href='/bot/v/ceb52036917d/design-concepts.css';document.head.append(sheet);
 const el=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text)e.textContent=text;return e;};
 const paths={home:'M3 11 12 3l9 8v10h-6v-7H9v7H3Z',board:'M3 3h18v18H3Zm0 6h18M9 9v12',people:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8m8 2a4 4 0 0 1 4 4v4',games:'m12 3 3 6 6 1-4.5 4.5 1 6.5L12 18l-5.5 3 1-6.5L3 10l6-1Z',sound:'M4 14V9m5 11V4m6 13V7m5 7V9',menu:'M4 6h16M4 12h16M4 18h16'};
 const icon=key=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>';
 function manager(){
  if(!window.junApp||document.querySelector('.concept-nav'))return;
  const aside=document.querySelector('body>aside');if(!aside)return;
  const menu=el('dialog','concept-menu'),head=el('div','concept-menu-head','모든 메뉴'),close=el('button','','닫기');close.type='button';close.onclick=()=>menu.close();head.append(close);menu.append(head,aside);document.body.append(menu);
  const nav=el('nav','concept-nav');nav.setAttribute('aria-label','주요 작업');
  const brand=el('div','concept-brand');const logo=el('img');logo.src='/bot/logo-small.png';logo.alt='';brand.append(logo,el('strong','','먼치킨'));nav.append(brand);
  for(const [key,label] of [['home','방송 홈'],['board','상황판'],['people','청취자'],['games','콘텐츠'],['sound','소리']]){
   const b=el('button','');b.type='button';b.innerHTML=icon(key)+'<span>'+label+'</span>';b.dataset.conceptPage=key;b.onclick=()=>window.junApp.navigate(key);nav.append(b);
  }
  const all=el('button','concept-all');all.type='button';all.innerHTML=icon('menu')+'<span>전체 메뉴</span>';all.onclick=()=>menu.showModal();nav.append(all,el('span','concept-version',concepts[design][0]+' · '+concepts[design][1]));document.body.prepend(nav);
  menu.addEventListener('click',e=>{if(e.target.closest('#navigation button[data-page], [data-search], [data-tool]'))menu.close();});
  addEventListener('jun-page',()=>{if(menu.open)menu.close();paintManager();});
  document.addEventListener('keydown',e=>{
   if(e.isComposing||e.defaultPrevented||!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||e.code!=='KeyK')return;
   if(document.querySelector('dialog[open]:not(.concept-menu)'))return;
   e.preventDefault();if(!menu.open)menu.showModal();const search=menu.querySelector('#shell-search');search?.focus();search?.select();
  },true);
 }
 function paintManager(){
  const page=document.body.dataset.workspacePage;
  document.querySelectorAll('[data-concept-page]').forEach(b=>b.setAttribute('aria-current',b.dataset.conceptPage===page?'page':'false'));
  const main=document.querySelector('#content');if(!main)return;
  const pageHead=main.querySelector('.page-head');
  if(page==='home'&&pageHead&&!pageHead.dataset.conceptDone){
   pageHead.dataset.conceptDone='1';const heading=pageHead.querySelector('h1');if(heading)heading.textContent={focus:'방송, 한눈에.',desk:'나의 방송 제어실',lounge:'오늘도, 좋은 방송.'}[design];
   const sub=main.querySelector('.page-head .muted');if(sub)sub.textContent='방송 현황을 확인하고, 필요한 일을 바로 시작해요.';
   const live=main.querySelector('#live-overview');if(live&&!live.querySelector('.concept-eyebrow'))live.prepend(el('p','concept-eyebrow','지금 내 방송'));
  }
  const questions=main.querySelector('[data-cell=miss]');
  if(questions&&!questions.querySelector('.concept-quiet')){
   const quiet=el('section','concept-quiet');quiet.append(el('span','concept-quiet-mark','✓'),el('h2','','놓친 질문이 없어요'),el('p','','질문이 들어오면 여기서 확인하고 답할 수 있어요.'));questions.append(quiet);
  }
 }
 function studio(){
  const dock=document.querySelector('#dock');if(!dock||dock.dataset.conceptDone)return;dock.dataset.conceptDone='1';
  const body=dock.querySelector('.dock-body'),left=dock.querySelector('.dock-left'),events=dock.querySelector('[data-panel=events]'),chat=dock.querySelector('[data-panel=chat]'),viewer=dock.querySelector('[data-panel=viewer]');
  const gutters=body.querySelectorAll(':scope>.dock-gutter');gutters[0]?.classList.add('concept-g1');gutters[1]?.classList.add('concept-g2');
  if(design!=='lounge'){body.append(events);left.querySelector('.dock-split')?.classList.add('concept-unused-split');}
  if(design==='lounge'){const command=dock.querySelector('.command-bar');if(command){const footer=el('footer','concept-broadcast-footer');footer.append(command);dock.append(footer);}}
  const stage=viewer.querySelector('.viewer-screen');if(stage){const mark=el('img','concept-viewer-mark');mark.src='/bot/logo-small.png';mark.alt='';stage.prepend(mark);}
  const prep=dock.querySelector('.dock-page[data-page=prep]');
  if(prep){
   const intro=el('section','concept-prep-intro');intro.append(el('p','concept-eyebrow','방송 시작 전'),el('h2','',design==='focus'?'차근차근 준비해요.':design==='desk'?'방송 준비 점검':'방송을 열어 볼까요?'),el('p','','계정과 방송 정보를 확인한 뒤 소리를 점검해요.'));
   const steps=el('nav','concept-prep-steps');steps.setAttribute('aria-label','방송 준비 단계');
   [['accountSection','계정 연결'],['broadcastSetupSection','방송 정보'],['audioSection','소리 점검']].forEach(([id,label],i)=>{const b=el('button','',(i+1)+'  '+label);b.type='button';b.onclick=()=>{window.dispatchEvent(new CustomEvent('jun-studio-reveal',{detail:{section:id}}));document.getElementById(id)?.scrollIntoView({block:'start'});};steps.append(b);});intro.append(steps);prep.prepend(intro);
   if(design==='focus'){
    const account=prep.querySelector('#accountSection');if(account)account.classList.add('concept-account');
    const rest=el('details','concept-prep-rest'),summary=el('summary','','방송 정보·미리설정·준비 점검');rest.append(summary);
    for(const card of [...prep.children])if(card!==intro&&card!==account)rest.append(card);prep.append(rest);
    addEventListener('jun-studio-reveal',e=>{const section=document.getElementById(e.detail?.section);if(section&&rest.contains(section))rest.open=true;});
    steps.addEventListener('click',e=>{if(e.target.closest('button')===steps.children[1]){rest.open=true;document.getElementById('broadcastSetupSection')?.scrollIntoView({block:'start'});}});
   }
  }
  const badge=el('span','concept-studio-badge',concepts[design][0]+' · '+concepts[design][1]);dock.querySelector('.dock-top header')?.append(badge);
 }
 let frame=0;const update=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(document.body.classList.contains('manager-app')){manager();paintManager();}else studio();});};
 new MutationObserver(update).observe(document.body,{childList:true,subtree:true});update();
}
