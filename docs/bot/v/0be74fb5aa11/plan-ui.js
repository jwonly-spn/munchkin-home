// BOT·LIVE 공통. 유료 기능을 직접 선택한 경우에만 미리보기를 띄운다.
export const plusPages = {catchmind:'캐치마인드',life:'인생게임',pick:'추억의 뽑기판',lucky:'럭키 드로우',pinball:'핀볼 룰렛',teams:'팀 대항전',stock:'냥스피',greetings:'지정 인사',managers:'봇 매니저',subscriber:'구독자 혜택',soundshop:'효과음 상점',voice:'청취자 목소리 변조',phoneremote:'휴대폰 리모컨'};
const gameBenefits=['원하는 놀이를 골라 켜기','채팅으로 함께 참여하기','저장해 둔 설정으로 이어 하기'];
const features = {
 ...Object.fromEntries(Object.entries(plusPages).map(([id,label])=>[id,[label,...gameBenefits]])),
 'manager-appoint':['봇 매니저 지정','청취자를 봇 매니저로 지정해요.'],
 'manager-invite':['매니저 함께 보기','초대 링크로 매니저와 화면을 함께 봐요.'],
 managers:['봇 매니저'],subscriber:['구독자 혜택'],soundshop:['효과음 상점'],voice:['청취자 목소리 변조'],phoneremote:['휴대폰 리모컨'],
 games:['업다운과 자동 미니게임',...gameBenefits],
 playroom:['방송 놀이','타자 대결','러시안 룰렛','리액션 뽑기와 후원 경매'],
 lotto:['복권 명령'],draw:['추첨'],entrySound:['입장 효과음'],fan:['청취자 대결'],bankDirect:['청취자 통장으로 바로 쓰기'],sticker:['스티커별 보상'],firstboard:['이름 자동 등록'],
 greetings:['인사와 후원 감사','단골에게 따로 인사하기','스티커와 수량에 맞춰 감사하기'],
 capture:['자동 박제','큰 후원 순간 자동으로 찍기','후원 카드를 사진으로 남기기','움직이는 장면을 골라 저장하기'],
 diagnosis:['지난 방송 반응 진단','지난 방송 골라 보기','봇이 답하지 않은 이유 찾기','자동화가 실행된 순서 확인하기'],
 compare:['같은 시간 비교','방송 시작 후 같은 분까지 나란히 보기','청취자와 좋아요 수 비교하기','후원과 채팅이 늘어난 시점 찾기'],
 replay:['채팅·선물 다시보기','시간 막대로 원하는 순간 찾아가기','보낸 사람이나 채팅 내용으로 찾기','기억하고 싶은 순간을 그림으로 저장하기'],
 presets:['방송 설정 묶음','제목과 공지, 배경 함께 준비하기','켜 둔 기능을 코너별로 저장하기','묶음을 골라 한 번에 바꾸기'],
 vault:['기록 서버 보관','지난 방송 통계와 묶음 보관하기','다른 PC에서 같은 계정으로 이어 보기','채팅 원문 없이 다시보기 요약만 옮기기'],
 flows:['자동화','100스푼 이상 후원하면 룰렛권을 주고 효과음 틀기','첫 팔로우에 복권과 룰렛권 함께 주기','특정 스티커를 받으면 DJ 화면에 알림 띄우기'],
 report:['지난 방송 통계','지난 방송을 날짜별로 골라 요약 보기','청취자 수를 지난 방송 평균과 비교하기','지난 방송에 비해 채팅과 후원이 얼마나 달라졌는지 보기'],
 recording:['녹화·재방송','방송 배경을 바꾼 시각 자동으로 기록하기','녹화본과 배경이 바뀌는 시각 맞추기','재방송할 때 원래 순서대로 배경 바꾸기'],
 'mobile-bot':['휴대폰 먼치킨','PC를 꺼도 휴대폰에서 봇 사용하기'],
 album:['추억앨범','최초 박제판을 내 앨범에 올리기','앨범 링크로 청취자와 추억 사진 나누기','앨범 편지함에서 사진이 담긴 편지 받기']
};
const proFeature = key => ['mobile-bot','manager-appoint','manager-invite'].includes(key);
const level = key => key==='album'||proFeature(key)?'PRO':'PLUS';
export const locked = (plan,key) => ['gauge','auction','battle','fortune','walk','fish','rank','rps'].includes(key)?false:proFeature(key)
 ? plan?.pro===false||plan?.plus===false||plan?.album===false
 : plan?.[key==='album'?'album':'plus']===false;
const legacyPlanName = p => !p?'':p.paid&&p.hasAlbum?'PRO 이용 중':p.paid?'PLUS 이용 중':p.hasAlbum?'PLUS 추억앨범 이용 중':p.trial?'12월 31일까지 무료로 써 보세요':'무료';
export const planName = p => !newBot()?legacyPlanName(p):p?.paid?(p.hasAlbum?'PRO':'PLUS'):'';
export const badge = (tier='PLUS') => '<em class="tier">'+(tier==='PRO'?'PRO':'PLUS')+'</em>';
export const payUrl = 'https://먼치킨.com/#pay';
function style(){
 if(document.getElementById('plan-style'))return;
 const s=document.createElement('style');s.id='plan-style';s.textContent=`
 ${newBot()?"@import url('/bot/v/0be74fb5aa11/bot-new/badges.css');":` .plan-tag,.plan-menu::after,.plan-link{display:inline-block;font-family:inherit;font-size:11px;font-weight:700;line-height:1.5;color:#6740d3;background:#f0ecff;padding:1px 6px;border-radius:6px;white-space:nowrap;vertical-align:middle}
 .plan-menu::after{content:attr(data-tier);margin-left:6px}
 .desk-nav-item.plan-menu{position:relative}
 .desk-nav-item.plan-menu::after{position:absolute;right:0;top:-2px;margin:0;font-size:9px;padding:0 4px}
 :is([data-theme=on],[data-theme=dark],.dark) .plan-menu::after,:is([data-theme=on],[data-theme=dark],.dark) .plan-tag{color:#d2c5ff;background:#43366b}`}
 button.plan-link{font:inherit;font-size:13px;font-weight:650;color:var(--ink,#29314a);background:transparent;border:0;cursor:pointer;padding:6px 10px;white-space:nowrap}
 dialog.plan-modal{padding:28px;border:1px solid #e3e4ec;border-radius:18px;width:min(420px,94vw);max-height:calc(92vh / var(--page-zoom,1));overflow:auto;background:white;color:#191c2b;box-shadow:0 16px 60px #12193235;box-sizing:border-box;text-align:left}
 dialog.plan-modal::backdrop{background:rgba(21,24,39,.38);backdrop-filter:blur(4px)}
 .plan-card h2{font-size:23px;font-weight:800;letter-spacing:-.65px;color:inherit;margin:9px 0 18px}
 .plan-card p{display:flex;font-size:14px;color:inherit;line-height:1.6;margin:9px 0;word-break:keep-all}
 .plan-card p b{color:#7146df;margin-right:9px}
 .plan-card small{display:block;margin-top:14px;color:#646982}
 .plan-card small:empty{display:none}
 .plan-actions{display:flex;gap:8px;margin-top:24px}
 .plan-actions button{font:inherit;font-size:14px;font-weight:700;border:0;border-radius:11px;min-height:44px;padding:0 15px;color:#222639;background:#eef0f5;cursor:pointer}
 .plan-actions button:last-child{background:#6542dc;color:white;flex:1}
 .plan-compare{position:relative;overflow:hidden;display:grid;place-items:center;min-height:130px}
 .plan-compare::before{content:'';position:absolute;inset:24px;background:repeating-linear-gradient(0deg,#af9aea55 0 12px,transparent 12px 29px);filter:blur(4px)}
 .plan-compare button{position:relative}
 :is([data-theme=on],[data-theme=dark],.dark) dialog.plan-modal{color:#f3f4ff;background:#272835;border-color:#434457}
 :is([data-theme=on],[data-theme=dark],.dark) :is(.plan-card small,.plan-card p b){color:#c6bafa}
 `;document.head.append(s);
}
const newBot=()=>globalThis.document?.body?.classList?.contains('bot-new');
export function markMenu(button,key,p){
 if(!newBot()){
  if(!button)return;
  button.classList.toggle('plan-menu',!!p);
  if(!p){delete button.dataset.tier;return;}
  style();
  const owned=key==='album'?p.hasAlbum:p.paid;
  const part=key==='report'?'지난 방송 ':key==='hotkeys'?'11개부터 ':'';
  button.dataset.tier=part+(locked(p,key)?'잠김 · ':'')+level(key)+(owned&&!button.matches('.desk-nav-item')?' · 이용 중':'');
  button.title=(features[key]?.[0]||button.textContent)+' · '+(owned?'이용 중':p.trial?'12월 31일까지 무료로 써 보세요':level(key));
  return;
 }
 if(!button)return;
 style();
 if(!button.querySelector('em.tier'))button.insertAdjacentHTML('beforeend',badge(level(key)));
}
// 한 페이지에 기본 기능과 이용권 기능이 함께 있는 경우에만 해당 단추에 붙인다.
const controls=[
 ['[data-tab="updown"],[data-tab="auto"],[data-start="updown"],[data-switch="auto.enabled"]','games'],
 ['[data-kind="russian"],[data-kind="typing"],[data-kind="reaction"],[data-kind="bid"]','playroom'],
 ['[data-tab="reward"],[data-rulefor]','sticker'],
 ['[data-opt="autoFill"]','firstboard'],
 ['[data-opt="album"]','album'],
 ['.bd-title','bankDirect'],
 ['label.field:has([data-setting="actSettings.cmdLotto"]) > span','lotto'],
 ['.tabs [data-tab="pick"]','draw'],
 ['label:has(input[name="bt-mode"][value="fan"])','fan'],
 ['[data-link="life"],[data-link="teams"],[data-link="pick"],[data-link="lucky"],[data-link="catchmind"]','playroom']
];
let watch,currentPlan;
function markControls(){
 const content=document.querySelector('#content');
 if(!content)return;
 for(const [selector,key] of controls)for(const b of content.querySelectorAll(selector)){
  markMenu(b,key);
 }
}
export function paintPlan(plan){
 if(!newBot()){
  const p=plan;
  if(!p)return;
  style();
  const anchor=document.querySelector('#bot-sounds');
  if(anchor){
   let chip=document.querySelector('#plan-name');
   if(!chip){chip=document.createElement('button');chip.type='button';chip.id='plan-name';chip.className='plan-link';chip.onclick=()=>window.junApp?.tools.show('account');anchor.before(chip);}
   if(chip.textContent!==planName(p))chip.textContent=planName(p);chip.title='내 계정 · 이용권 보기';
  }
  for(const key of ['flows','album','report','hotkeys',...Object.keys(plusPages)]){
   for(const b of document.querySelectorAll(`[data-page="${key}"],[data-desk-page="${key}"],[data-pin-page="${key}"],[data-all-page="${key}"]`))markMenu(b,key,p);
  }
  return;
 }
 currentPlan=plan;
 const content=document.querySelector('#content');
 if(content&&!watch&&typeof MutationObserver==='function'){
  watch=new MutationObserver(records=>{
   if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&!n.matches('em.tier'))))markControls();
  });
  watch.observe(content,{childList:true,subtree:true});
  content.addEventListener('click',e=>{
   for(const [selector,key] of controls){
    if(!e.target.closest(selector)||!locked(currentPlan,key)||key==='bankDirect')continue;
    e.preventDefault();e.stopImmediatePropagation();preview(key);return;
   }
  },true);
  markControls();
 }
 style();
 for(const key of ['flows','album',...Object.keys(plusPages)]){
  for(const b of document.querySelectorAll('[data-page="'+key+'"],[data-desk-page="'+key+'"],[data-pin-page="'+key+'"],[data-all-page="'+key+'"]'))markMenu(b,key);
 }
}
// 송출 본 창과 따로 띄운 콘텐츠 창에서 같은 방송 상태 알림을 받는다.
let broadcasting=false;
globalThis.addEventListener?.('jun-input-status',({detail:s})=>{
 broadcasting=!!(s?.startInProgress||s?.broadcast?.liveId||s?.broadcast?.state==='streaming'||s?.independent?.live?.busy);
});
export function preview(key){
 if(!Object.hasOwn(features,key))key='playroom';
 const live=broadcasting||globalThis.junLiveBusy?.()||globalThis.window?.top?.junLiveBusy?.();
 if(live&&!document.body.classList.contains('bot-new')){
  document.getElementById('plan-hint')?.remove();
  const hint=document.createElement('div');hint.id='plan-hint';hint.role='status';
  hint.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:10000;padding:9px 14px;border-radius:10px;background:#2d293b;color:white;font-size:13px;pointer-events:none';
  hint.textContent='방송을 마친 뒤 이용권을 확인해 주세요.';
  (document.querySelector('dialog[open]')||document.body).append(hint);
  setTimeout(()=>hint.remove(),3500);
  return;
 }
 if(document.querySelector('.plan-modal[open]'))return;
 style();
 const sample=document.body.classList.contains('bot-new')?'':({compare:'이번 방송　 38명　812개　10스푼　246개<br>지난 방송　 24명　430개　12스푼　152개',replay:'00:15　먼치　오늘도 반가워요!<br>00:28　청취자A　10스푼',presets:'밤의 수다　　　 입장 인사 · 신청곡<br>오늘의 퀴즈　　 미니게임 · 룰렛',vault:'방송 통계　 12회　　 저장됨<br>방송 묶음　 3개　　 이어 보기'})[key]||features[key][0]+'　　설정　　켜짐<br>먼치　　오늘 방송';
 const [title,...lines]=features[key],d=document.createElement('dialog');
 d.className='plan-modal';d.setAttribute('aria-labelledby','plan-title');
 d.innerHTML=`<section class="plan-card">${badge(level(key))}<h2 id="plan-title">${title}</h2>
 ${sample?'<div aria-hidden="true" style="filter:blur(3px);padding:12px;background:#9682ef20;line-height:2;border-radius:12px">'+sample+'</div>':''}
 ${lines.map(t=>'<p><b aria-hidden="true">✓</b>'+t+'</p>').join('')}
 <div class="plan-actions"><button type="button" autofocus>나중에</button><button type="button">이용권 보기 ↗</button></div>
 <small role="status"></small></section>`;
 document.body.append(d);
 const [later,view]=d.querySelectorAll('button');
 if(live){view.hidden=true;later.textContent='닫기';}
 later.onclick=()=>d.close();
 view.onclick=async()=>{try{
  if(broadcasting||globalThis.junLiveBusy?.()||window.top.junLiveBusy?.())return d.close();
  const result=await (window.studioWindow||window.top.studioWindow).account('open',{url:payUrl});
  if(result?.ok===false)throw Error();
  d.close();
 }catch{d.querySelector('[role=status]').textContent='브라우저에서 먼치킨.com/#pay를 열어 주세요.';}};
 d.onclose=()=>d.remove();d.showModal();
}
