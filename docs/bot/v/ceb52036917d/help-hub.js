// [도움] 한 곳(UIUX 고침 2 — 2026-12-12 지원 님 "추천대로", 검토 s1 시안 B): 봇 프로그램의 도움 입구를 하나로 모은다.
//  예전에는 셋이었다 — 왼쪽 아래 [도움](사용 안내·물어보기) · ⋯ "처음 시작·안 될 때"(튜토리얼·3분 첫 설정·시작 세트·추천 설정 다시 적용·고장 찾기) · ⋯·머리줄 디스코드·문의하기.
//  이제 왼쪽 아래 [도움](송출 안 먼치킨 화면은 ⋯ 의 "도움" 한 줄) → 이 창 하나:
//   맨 위 "봇이 방송에 안 들어와요"(고장 찾기 fix-finder) → 방송 전에 해 둘 것(홈 맨 위 카드 · 다 끝냈으면 다시 보기) → 사용 안내 · 물어보기 · 튜토리얼 ·
//   3분 첫 설정 · 시작 세트 · 추천 설정 다시 적용 · 먼치킨 디스코드 모임 → 아래 [카카오톡 문의] · [디스코드 문의](support-choice.js — 주소는 본체 support-config.json).
//  하는 일은 모두 예전 단추와 같은 길(tools.show · help-bot · tour · studioWindow)을 부른다 — 새 기능은 없다. 청취자 정보는 읽지 않는다.
//  위쪽(HELP_HUB_TEXT·helpHubRows)은 문서 없이 돈다(노드 시험이 바로 부른다).

export const HELP_HUB_TEXT=Object.freeze({
 title:'도움',sub:'무엇을 도와드릴까요?',
 urgent:'봇이 방송에 안 들어와요',urgentSub:'지금 상태를 바로 점검하고 고치는 법을 알려 줘요',
 setup:'방송 전에 해 둘 것',setupLeft:(d,t,next)=>`${d} / ${t} 끝${next?' · 다음: '+next:''}`,setupDone:'다 끝냈어요 · 눌러서 다시 보기',setupUnknown:'기록 준비부터 매니저 지정까지 세 단계',
 guide:'사용 안내',guideSub:'방송 전 준비 · 방송 중에 보는 법',
 ask:'먼치킨 도우미에게 물어보기',askSub:'"룰렛 칸은 어디서 바꿔요?"처럼 물어봐요',
 tour:'이 화면 튜토리얼',tourSub:'지금 화면의 단추를 하나씩 비춰 줘요',
 guideAgain:'처음 안내 다시 보기',guideAgainSub:'스푼 연결과 인사·감사 말을 하나씩 다시 골라요',
 firstSetup:'3분 첫 설정',firstSetupSub:'방송 화면·후원 통장·입장 인사를 원할 때 맞춰요',
 sets:'시작 세트',setsSub:'방송 종류에 맞춘 묶음을 한 번에 켜요',
 recommend:'추천 설정 다시 적용',recommendSub:'처음 고른 추천 설정으로 다시 맞춰요',
 community:'먼치킨 디스코드 모임',communitySub:'다른 DJ 와 소식·질문을 나눠요',
 kakao:'카카오톡 문의',discord:'디스코드 문의',kakaoSoon:'카카오톡 문의 (준비 중)',
 close:'닫기'
});

// 창에 그릴 줄(맨 위 급한 칸 다음 차례). setup = window.junApp.setupCount() 결과({done,total,all,next} 또는 null).
//  has(key): 이 판에서 그 줄을 쓸 수 있는지(예: 튜토리얼 단추가 없는 화면, 디스코드 모임 단추가 없는 판) — 없으면 뺀다.
export function helpHubRows({setup=null,has=()=>true}={}){
 const t=HELP_HUB_TEXT,rows=[];
 rows.push({key:'setup',label:t.setup,sub:setup?(setup.all?t.setupDone:t.setupLeft(setup.done,setup.total,setup.next)):t.setupUnknown,todo:Boolean(setup&&!setup.all)});
 rows.push({key:'guide',label:t.guide,sub:t.guideSub});
 rows.push({key:'ask',label:t.ask,sub:t.askSub});
 rows.push({key:'tour',label:t.tour,sub:t.tourSub});
 const guide=typeof window!=='undefined'&&window.junGuide;
 rows.push({key:'firstSetup',label:guide?t.guideAgain:t.firstSetup,sub:guide?t.guideAgainSub:t.firstSetupSub});
 rows.push({key:'sets',label:t.sets,sub:t.setsSub});
 rows.push({key:'recommend',label:t.recommend,sub:t.recommendSub});
 rows.push({key:'community',label:t.community,sub:t.communitySub});
 return rows.filter(r=>has(r.key));
}

// 기본 동작(봇 창 — window.junApp·studioWindow). 시험·다른 화면은 run 을 넘겨 바꾼다.
export function defaultHelpRun(win=globalThis.window){
 const app=()=>win?.junApp,tool=k=>app()?.tools?.show?.(k);
 return{
  fix:()=>tool('fix'),
  setup:()=>app()?.showSetup?.(),
  guide:()=>tool('help'),
  ask:()=>{if(win?.junHelpBot?.open)return void win.junHelpBot.open();void import('./help-bot.js').then(m=>m.open()).catch(()=>{});},
  tour:()=>{const b=win?.document?.querySelector('.tour-open');if(b)b.click();else void import('./tour.js').then(m=>m.startPageTour()).catch(()=>{});},
  firstSetup:()=>tool('setup'),
  sets:()=>tool('sets'),
  recommend:()=>tool('recommend'),
  community:()=>win?.document?.getElementById('discord-open')?.click(),
  kakao:()=>void import('./support-choice.js').then(m=>m.openWay('kakao',{win})).catch(()=>{}),
  discord:()=>void import('./support-choice.js').then(m=>m.openWay('discord',{win})).catch(()=>{})
 };
}

const svg=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON_ALERT=svg('<path d="M12 3 2 20h20Z"/><path d="M12 10v4M12 17h.01"/>');
const ICON_GO=svg('<path d="m9 6 6 6-6 6"/>');

function ensureCss(doc){
 if(!doc?.head||doc.querySelector('link[data-help-hub-css]'))return;
 const l=doc.createElement('link');l.rel='stylesheet';l.href='/bot/v/ceb52036917d/help-hub.css';l.dataset.helpHubCss='1';doc.head.append(l);
}

// 창 안쪽을 그린다(겉 칸 panel 은 부르는 쪽이 만들고 자리를 잡는다). close() = 줄을 누른 뒤 창을 닫는 길.
export function fillHelpHub(panel,{doc=globalThis.document,win=globalThis.window,run=defaultHelpRun(win),close=()=>{},setup=win?.junApp?.setupCount?.()??null,kakaoReady=null}={}){
 ensureCss(doc);
 const t=HELP_HUB_TEXT,el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const press=(key)=>()=>{close();try{run[key]?.();}catch{}};
 panel.classList.add('help-hub');panel.replaceChildren();
 const head=el('div','hh-head');head.append(el('b','hh-title',t.title),el('span','hh-sub',t.sub));
 const urgent=el('button','hh-urgent');urgent.type='button';urgent.dataset.help='fix';urgent.innerHTML=ICON_ALERT;
 const uw=el('span','hh-words');uw.append(el('b','',t.urgent),el('small','',t.urgentSub));urgent.append(uw);urgent.addEventListener('click',press('fix'));
 const list=el('div','hh-list');list.setAttribute('role','group');list.setAttribute('aria-label',t.title);
 const has=k=>k==='tour'?true:k==='community'?Boolean(doc.getElementById('discord-open')):true;
 for(const r of helpHubRows({setup,has})){
  const b=el('button','hh-row');b.type='button';b.dataset.help=r.key;if(r.todo)b.dataset.todo='1';
  const w=el('span','hh-words');w.append(el('b','',r.label),el('small','',r.sub));b.append(w);b.insertAdjacentHTML('beforeend',ICON_GO);
  b.addEventListener('click',press(r.key));list.append(b);
 }
 const foot=el('div','hh-foot');
 const kakao=el('button','hh-ask',t.kakao);kakao.type='button';kakao.dataset.help='kakao';kakao.addEventListener('click',press('kakao'));
 const discord=el('button','hh-ask',t.discord);discord.type='button';discord.dataset.help='discord';discord.addEventListener('click',press('discord'));
 foot.append(kakao,discord);
 // 카카오톡 채널 주소가 아직 없으면(본체 support-config.json) 막아 둔다 — 문의 고르기 창과 같은 판단
 if(kakaoReady!==false){
  const ready=typeof kakaoReady==='boolean'?Promise.resolve(kakaoReady):import('./support-choice.js').then(m=>m.kakaoReady(win)).catch(()=>false);
  void ready.then(ok=>{if(!ok){kakao.disabled=true;kakao.textContent=t.kakaoSoon;}});
 }else{kakao.disabled=true;kakao.textContent=t.kakaoSoon;}
 panel.append(head,urgent,list,foot);
 return panel;
}
