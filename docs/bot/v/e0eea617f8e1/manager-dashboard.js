import {createHistoryView} from './dashboard-history.js';
const DOWN_TEXT='먼치킨이 잠깐 응답하지 않아요. 곧 다시 이어져요.';
// 바뀐 것이 없으면 다시 그리지 않는다(5초마다 받아도 화면이 깜박이거나 고른 글이 풀리지 않게). 바꿨으면 true.
const put=(el,html)=>{if(!el||el.__html===html)return false;el.__html=html;el.innerHTML=html;return true;};
const clock=at=>new Date(at).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
// 봇이 한 일 줄: 봇 기능이 남긴 줄은 맨 앞이 영문 열쇠(auction · …)라 화면 이름으로 바꿔 보여 준다.
// 2026-11-06: 나중에 생긴 기능(키우기·OX·럭키 드로우·효과음 상점·냥스피·최초 박제판·방 대항전)이 빠져 "kiugi · 트릭 오어 트릿…"처럼 영문 열쇠가 그대로 보였다 → 모두 넣는다.
const FEATURE_NAMES={djtools:'DJ 채팅 도구',russian:'러시안 룰렛',playroom:'방송 놀이',flows:'자동화',mkshop:'먼치킨 가게',decor:'꾸미기',pointearn:'채팅·출석·좋아요 포인트',letters:'추억앨범 편지함',sticker:'스티커 앨범',board:'상황판',thanks:'후원 감사',people:'청취자 카드',guard:'기록 지키기',report:'방송 요약',songs:'신청곡','songs-auto':'신청곡 자동 재생','songs-loop':'쉬는 노래','songs-youtube':'신청곡 유튜브 찾기',games:'미니게임',gauge:'하트 게이지',teams:'팀전',auction:'경매',shop:'상점',managers:'매니저 명령',mood:'방송 분위기',focus:'지정 채팅',ox:'OX 서바이벌',balance:'밸런스 게임',lucky:'럭키 드로우',pick:'뽑기판',pinball:'핀볼 룰렛',soundshop:'효과음 상점',pointshop:'포인트 상점','pointshop-rows':'포인트 상점',stock:'냥스피',kiugi:'키우기',firstboard:'최초 박제판',battle:'방 대항전',subscriber:'구독자 혜택',care:'오늘 먼치킨이 한 일',tone:'봇 말투',life:'인생게임',voice:'목소리 변조',typing:'타자 대결'};
export function logText(row){const text=String(row?.text??'');if(row?.module!=='feature')return text;const m=/^([a-z][a-z-]*) · /.exec(text);return m&&FEATURE_NAMES[m[1]]?FEATURE_NAMES[m[1]]+text.slice(m[1].length):text;}
// 봇 프로그램의 방송 상태 열쇠: 엔진 요약(open-overview)은 예전 요약과 같은 칸(state 'streaming'|'idle')에 스푼 API 봇 상태(openState 'live'|'waiting'|'off')를 더해 준다.
export const openKey=live=>live?.openState||{streaming:'live',idle:'waiting'}[live?.state]||live?.state||'';
// 봇 프로그램의 방송 현황 칸. live = 스푼 API 로 받은 방송 요약(title, listeners, totalListeners, startedAt, totalSpoons, totalLikes, effectsConnected).
// bot = /api/bot/status(봇을 멈췄는지). 송출·마이크·순위 이야기는 없다(이 프로그램에 없는 기능).
// 봇 상태·소리 상태 말은 바로 위 머리줄(bot-shell.js statePill·soundChip)이 맡는다 — 이 칸에서 또 보이지 않는다(칸의 data-state 에만 남긴다).
export const DASH_TITLE='방송 상황판';
export const OFF_TEXT='스푼 계정을 연결하고 봇을 켜면 여기에 방송 현황이 보여요.';
export function openLiveHtml(live,bot,{escape:e,num}){
 const key=openKey(live),active=key==='live',count=n=>n===null||n===undefined?'미확인':num(n);
 const state=active?(bot?.running===false?(bot.connection?.mode==='paused'?'paused':'starting'):'live'):key==='waiting'?'waiting':key==='off'?'off':'';
 const sub=active?[live?.startedAt?'방송 시작 '+clock(live.startedAt):'',live?.totalListeners!==null&&live?.totalListeners!==undefined?'누적 청취자 '+num(live.totalListeners)+'명':''].filter(Boolean).join(' · ')||'봇이 방송에 들어가 있어요.':key==='off'?OFF_TEXT:'방송을 켜면 청취자·후원·좋아요를 보여 줘요.';
 // 사용성 점검 36(2026-12-12): 봇이 아직 꺼져 있으면(스푼 연결 전) 빈 숫자 줄(— — —) 대신 안내 한 줄만 · 이름은 탭과 같은 "방송 상황판" 하나로
 const stats=key==='off'?'':`<div class="stats live-stats">${[['지금 청취자',live?.listeners,'명'],['이번 방송 후원',live?.totalSpoons,'스푼'],['이번 방송 좋아요',live?.totalLikes,'개']].map(([label,value,unit])=>`<div class="stat"><span>${label}</span><strong>${active?count(value):'—'}${active&&value!==null&&value!==undefined?'<small>'+unit+'</small>':''}</strong></div>`).join('')}</div>`;
 return `<section class="panel dash-live" data-state="${state}"><div class="panel-head"><div><h2>${e(live?.title||DASH_TITLE)}</h2><p class="muted">${e(sub)}</p></div><button type="button" class="primary" data-dash-go="board" aria-label="방송 상황판 크게 보기">크게 보기 →</button></div>${stats}${live?.error?`<p class="muted error">${e(live.error)}</p>`:''}</section>`;
}
// 대시보드의 "봇이 방금 한 일"에서 빼는 줄: 봇을 켜고 멈추고 방송 기록을 백업한 줄(방송 중에 볼 까닭이 없다). ⋯ › 봇이 한 일 창에는 그대로 있다.
// 예전 판이 남긴 같은 줄(…했습니다)도 뺀다.
const QUIET_LOG=/^(봇을 켰어요|봇을 멈췄어요|방송 기록을 백업했어요|방송 관리 기능을 (시작했습니다|멈췄습니다)|방송 종료 기록을 백업했습니다)/;
export const dashLogs=(logs,max=12)=>(Array.isArray(logs)?logs:[]).filter(x=>!(x?.module==='host'&&QUIET_LOG.test(String(x?.text??'')))).slice(0,max);
// openBot:true(봇 프로그램) — 방송 현황을 스푼 API 기준으로 그리고(openLiveHtml), 송출 창으로 가는 길·스푼 웹 순위는 없다. navigate: 상황판·실드 단추.
export function attachDashboard({root,api,escape:e,num,stat,toast,isCurrent,inspectLedger,openBot=false,navigate=null}){
 let stopped=false,timer,busy=false,rerun=false,epoch=0,fails=0;
 const history=createHistoryView({root:root.querySelector('#history-overview'),api,escape:e,num,toast,openBot,onChange:()=>{epoch++;if(busy)rerun=true;else{clearTimeout(timer);void refresh();}}});
 const count=n=>n===null||n===undefined?'미확인':num(n);
 // 확인이 필요한 처리(두 판이 같은 표, 말만 다르다). 봇 프로그램은 없으면 칸을 숨긴다(옆의 "봇이 방금 한 일"이 한 줄 전체를 쓴다).
 function pendingRows(bot,polite){
  const pending=root.querySelector('#pending-body');
  if(openBot){const panel=root.querySelector('#pending-panel'),none=!bot.pending.length;if(panel&&panel.hidden!==none)panel.hidden=none;}
  if(!put(pending,bot.pending.length?`<div class="table-wrap pending-table"><table><thead><tr><th>청취자</th><th>수량</th><th>상태</th></tr></thead><tbody>${bot.pending.map(x=>`<tr><td>${e(x.nickname)}</td><td>${num(x.count)}</td><td>${e(x.problem||x.status)}${x.attempts>=5?'<br><small>저절로 다시 하기를 멈췄어요 · 직접 확인해 주세요</small>':x.retryAt?'<br><small>다음 확인 '+e(new Date(x.retryAt).toLocaleTimeString('ko-KR'))+'</small>':''}${x.tag?'<button data-pending-ledger="'+e(x.tag)+'">거래 확인</button>':''}${x.retryable?'<button data-retry-event="'+e(x.key)+'" data-revision="'+e(x.revision)+'">다시 처리</button>':''}</td></tr>`).join('')}</tbody></table></div>${(bot.pendingCount||0)>bot.pending.length?'<p class="muted">최근 '+bot.pending.length+(polite?'건을 보여 줘요.':'건을 표시합니다.')+'</p>':''}`:`<p class="empty">${polite?'확인이 필요한 처리가 없어요.':'확인이 필요한 처리가 없습니다.'}</p>`))return;
  pending.querySelectorAll('[data-pending-ledger]').forEach(b=>b.onclick=()=>inspectLedger?.(b.dataset.pendingLedger));
  pending.querySelectorAll('[data-retry-event]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('events/retry',{key:b.dataset.retryEvent,revision:b.dataset.revision});toast(polite?'확인된 영수증을 기준으로 다시 처리해요.':'확인된 영수증을 기준으로 다시 처리합니다.');await refresh();}catch(error){toast(error.message);b.disabled=false;}});
 }
 function render(data){
  history.render(data.history);
  if(openBot)return renderOpen(data);
  const live=data.live||{},bot=data.bot,bank=data.bank,active=live.state==='streaming',h=data.host;
  document.body.dataset.live=active?'on':'off';
  const state={idle:'방송 대기',starting:'방송 연결 중',streaming:'방송 중',stopping:'방송 종료 중',failed:'송출 확인 필요'}[live.state]||'연결 확인 중';
  const ranks=h?`<div class="toolbar host-ranks"><strong>${e(h.host.nickname)} @${e(h.host.tag)}</strong><span class="muted">이번 달</span>${[['choice','초이스'],['like','좋아요'],['time','방송시간']].map(([key,label])=>{const r=h.ranks?.[key];return`<span>${label} <b>${e(r?.status==='ranked'?r.rank+'위':r?.status==='unranked'?'순위 없음':r?.status==='outside-range'?'조회 범위 밖':'미확인')}</b></span>`;}).join('')}<span class="muted">${h.refreshing?'조회 중':h.updatedAt?e(new Date(h.updatedAt).toLocaleTimeString('ko-KR'))+' 확인':''}</span></div>`:'';
  put(root.querySelector('#live-overview'),`<section class="panel"><div class="panel-head"><div><h2>${e(live.title||'방송 현황')}</h2><p class="muted">${e(live.nickname||'스푼 계정 연결 대기')}${live.liveId?' · 방송 '+e(live.liveId):''}</p></div><a class="studio-open-primary" href="/">방송 송출 · 채팅 열기 →</a></div><div class="toolbar connection-status"><span class="pill">${state}</span><span class="pill">채팅 ${live.chatConnected?'연결됨':'대기'}</span><span class="pill">마이크 송출 ${live.audioActive?'연결됨':'대기'}</span><span class="pill">효과음 PC 재생 ${live.effectsConnected?'연결됨':'대기'}</span><span class="pill">봇 ${bot.running?'켜짐':bot.connection?.mode==='paused'?'멈춤':bot.connection?.error?'확인 필요':'대기'}</span></div>${ranks}<div class="stats live-stats">${[['현재 청취자',live.listeners,'명'],['이번 방송 후원',live.totalSpoons,'스푼'],['이번 방송 좋아요',live.totalLikes,'개']].map(([label,value,unit])=>`<div class="stat"><span>${label}</span><strong>${active?count(value):'—'}${active&&value!==null&&value!==undefined?'<small>'+unit+'</small>':''}</strong></div>`).join('')}</div><p class="muted ${live.error?'error':''}">${e(live.error||(!active?'방송을 시작하면 스푼의 실제 통계를 표시합니다.':live.updatedAt?'스푼 조회 · '+new Date(live.updatedAt).toLocaleTimeString('ko-KR')+' 갱신 · 5초마다 확인':'스푼의 실제 통계를 확인하고 있습니다.'))}</p>${bank?`<div class="shield-dashboard"><span>방송 실드</span><strong>${num(bank.shieldCount??0)}개</strong><span class="muted">통장 메뉴 연동</span><a href="/bot/manager.html?page=shield">실드 관리 →</a></div>`:''}</section>`);
  put(root.querySelector('#manager-stats'),bank?stat('통장 이용 청취자',bank.totalUsers,'명')+stat('전체 통장 잔액',bank.totalBalance,'스푼')+stat('애청지수 등록',bot.activityUsers,'명')+stat('확인할 일',bot.pendingCount??bot.pending.length,'건'):'<p class="muted">기록을 가져오거나 새로 시작하면 통장과 관리 현황을 표시합니다.</p>');
  pendingRows(bot,false);
  put(root.querySelector('#recent-logs'),bot.logs.slice(0,12).map(x=>`<div class="log-row"><span class="muted">${new Date(x.at).toLocaleTimeString('ko-KR')}</span> ${e(logText(x))}</div>`).join('')||'<p class="empty">아직 실행 기록이 없습니다.</p>');
 }
 // 봇 프로그램: 방송 현황은 스푼 API 기준, 나머지(통장 현황·확인할 처리·봇이 한 일)는 위와 같다.
 function renderOpen(data){
  const live=data.live||{},bot=data.bot,bank=data.bank,shields=Number(bank?.shieldCount)||0;
  document.body.dataset.live=openKey(live)==='live'?'on':'off';
  const overview=root.querySelector('#live-overview');
  // 실드는 있을 때만 보인다(없는 것을 방송 중에 볼 까닭이 없다). 단추는 이 창 안에서 실드 관리로 간다.
  if(put(overview,openLiveHtml(live,bot,{escape:e,num}).replace(/<\/section>$/,(shields?`<div class="shield-dashboard"><span>방송 실드</span><strong>${num(shields)}개</strong><button type="button" data-dash-go="shield">실드 관리 →</button></div>`:'')+'</section>')))
   overview.querySelectorAll('[data-dash-go]').forEach(b=>b.addEventListener('click',()=>{if(typeof navigate==='function')void navigate(b.dataset.dashGo);}));
  put(root.querySelector('#manager-stats'),bank?stat('통장 이용 청취자',bank.totalUsers,'명')+stat('전체 통장 잔액',bank.totalBalance,'스푼')+stat('애청지수 등록',bot.activityUsers,'명')+stat('확인할 일',bot.pendingCount??bot.pending.length,'건'):'<p class="muted">기록을 시작하면 통장과 청취자 현황을 보여 줘요.</p>');
  pendingRows(bot,true);
  put(root.querySelector('#recent-logs'),dashLogs(bot.logs).map(x=>`<div class="log-row"><span class="muted">${clock(x.at)}</span> ${e(logText(x))}</div>`).join('')||'<p class="empty mk-art mk-art-sleep">아직 봇이 한 일이 없어요.</p>');
 }
 // 엔진에 두 번 잇달아 닿지 못함(봇 프로그램): 머리 아래 알림 띠가 이미 알리므로 이 칸은 마지막 숫자를 흐리게만 한다.
 function paintDown(down){
  const overview=root.querySelector('#live-overview');if(!overview?.dataset)return;
  if(down)overview.dataset.down='1';else delete overview.dataset.down;
 }
 // 창이 가려져 있으면 묻지 않는다(다시 보이면 바로 한 번 묻는다).
 const hidden=()=>typeof document!=='undefined'&&document.visibilityState==='hidden';
 async function refresh(){
  if(stopped||busy||!isCurrent()||!root.querySelector('#live-overview'))return;
  if(hidden())return;
  busy=true;const requestEpoch=epoch;
  try{const data=await api('dashboard?'+history.params());fails=0;if(requestEpoch===epoch&&!stopped&&isCurrent()&&root.querySelector('#live-overview')){if(openBot)paintDown(false);render(data);}}
  // 한 번 놓친 것은 그대로 두고(화면이 깜박이지 않게), 두 번 잇달아 못 받으면 알린다. 아래 숫자는 마지막으로 받은 값이다.
  // 봇 프로그램은 머리 아래 알림 띠가 같은 말을 하므로 숫자만 흐리게 한다(예전 통합판은 칸에 그 말을 적는다).
  catch{history.error();if(++fails>=2&&!stopped&&isCurrent()&&root.querySelector('#live-overview')){if(openBot)paintDown(true);else put(root.querySelector('#live-overview'),`<section class="panel"><p class="error">${DOWN_TEXT}</p></section>`);}}
  finally{busy=false;if(!stopped&&isCurrent()){timer=setTimeout(refresh,rerun?0:5000);rerun=false;}}
 }
 const onVisible=()=>{if(!hidden()&&!stopped&&!busy){clearTimeout(timer);void refresh();}};
 document.addEventListener?.('visibilitychange',onVisible);
 void refresh();return()=>{stopped=true;history.dispose();clearTimeout(timer);document.removeEventListener?.('visibilitychange',onVisible);};
}
