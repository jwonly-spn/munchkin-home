// 화이트 갤러리 상황판 무대(2026-11-19 — 봇 프로그램만. 시안: 작업 폴더 기획\갈아엎기-20261119\f2\bot-mini.src.html).
// 방송 상황판을 처음 열면 이 무대 하나만 보인다: 알림 하나만 크게 + 오른쪽 위 [목록 n ›] + 아래 "바로 시작" 줄. 나머지(탭·칸 줄 전부)는 [목록 n ›] 안에 그대로(board-ui.js).
//  · 아무 일 없음: 큰 ON AIR 등(방송 전이면 꺼진 등 "방송 전") · 방송 시간 · 먼치킨
//  · 후원: 먼치킨(뒤) → 접시 → 쿠키(위에 금액) · "별사탕님이 100스푼을 보냈어요" · 한마디 · [감사했어요] · 다음 알림 n
//     [감사했어요] = 후원 감사 칸의 [감사함]과 같은 일(f/thanks/check). 누른 카드는 1초쯤 그대로 두고(감사했다는 표시) 다음 알림으로 넘어간다. 못 했으면 되돌리고 알린다.
//  · 문제: (곤란한 먼치킨) · ⚠ · 무슨 일 · 하는 법 · 단추 하나. 문제가 있는데 후원이 오면 문제는 무대 위 한 줄 띠로 줄고 무대는 후원에게([고치기] → 문제 화면).
//  · 게임(작업 5): 초성퀴즈(초성 칸 · 줄어드는 남은 시간 막대 · [정답][힌트][넘기기] · 끝내기) · 업다운(범위 · 추측 수) · 하트 게이지(% · 막대) · 팀전(팀 칸) —
//     상황판 "진행 중" 칸과 같은 자료·같은 엔진 길(games-ui.js widgetAct). 그 밖의 진행 중 기능(OX·럭키 드로우·밸런스·뽑기판·경매·방 대항전)은 그 화면의 boardWidget 을 무대 틀 안에 그대로 싣는다.
//     아래 줄에서 진행 중인 게임은 눌린 모양 — 후원·문제가 무대에 있어도 그 단추를 누르면 게임을 본다(새 후원이 오면 풀린다).
// 무엇을 올릴지는 board-moment.js(문서 없는 순수 함수)가 고르고, 이 파일은 그리기·움직임·누르기만 맡는다.
// 잘못 누르지 않게: 카드가 막 바뀐 직후(GUARD_MS)의 누름은 받지 않는다 · 떠 있는 알림은 새 후원이 와도 바뀌지 않는다("다음 알림" 수만 오른다) ·
//   떠 있던 알림이 다른 곳에서 없어져도 마우스·키보드 초점이 무대에 있는 동안에는 바꾸지 않는다(나가면 바꾼다).
// 움직임은 후원이 올 때 한 번뿐(계속 도는 것 없음). 창이 가려져 있거나 "움직임 줄이기"면 바로 그린다. 처음 그릴 때 있던 후원은 조용히 그린다.
// 엔진에는 [감사했어요](f/thanks/check)만 보낸다. 바로 시작(data-start)·봇 다시 켜기(data-resume)·다시 연결(data-regrade) 단추는 상황판(board-ui.js)이 이미 가진 듣개가 받는다
//   — 그래서 host 는 상황판(.jb) 안에 있어야 한다. 닉네임·금액·한마디는 상황판이 이미 받은 것만 쓴다(새로 묻지 않고 어디로도 보내지 않는다).
import {pickStage,pickMoment,listCount,amountFit,stamp,giftText,runningGames,GUARD_MS,HOLD_MS} from './board-moment.js';
import {clock,reduceMotion,morph} from './board-kit.js';
import {thanksOne,AUTO_TEXT,autoThanksNow} from './thanks-one.js';
import {keyOf,keyLabel} from './keymap.js';
import {managerHow,BOT_NAME_DEFAULT} from './manager-note.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NONE=new Set();
const PATH={
 check:'<path d="M20 6 9 17l-5-5"/>',
 right:'<path d="m9 18 6-6-6-6"/>',
 alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
 bulb:'<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
 skip:'<path d="M5 4l10 8-10 8z"/><path d="M19 5v14"/>',
 send:'<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>',
 refresh:'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>'
};
const ic=name=>`<svg class="wg-ic" viewBox="0 0 24 24" aria-hidden="true">${PATH[name]}</svg>`;
const pic=(name,cls,style='')=>`<img class="${cls}" src="/bot/mascot/${name}.webp" alt="" draggable="false"${style?` style="${style}"`:''}>`;
// 아래 줄에 보이는 바로 시작 단추 수(나머지는 [모두 보기 ›])
export const STRIP_SHOWN=4;
// 이만큼(스푼) 넘게 보내면 먼치킨이 놀란 얼굴(peek-wow)
const WOW_FROM=1000;

// 문제 글을 제목(첫 문장 — 마침표 뺌)과 덧글(나머지)로. "봇을 멈춰 두었어요. 인사·명령어·포인트가 쉬고 있어요." → ['봇을 멈춰 두었어요','인사·…']
export function splitTitle(text){
 const t=String(text??'').trim(),i=t.indexOf('. ');
 return i<0?[t.replace(/\.$/,''),'']:[t.slice(0,i),t.slice(i+2).trim()];
}

// ── 그리는 글(문서 없이 — 시험에서 그대로 확인) ──
// 아무 일 없음. onAir 면 켜진 ON AIR 등 + 방송 시간(time), 아니면 꺼진 등 + "방송 전"
// check: 방송 전이면 [시작 전 점검] 단추(2026-12-12 대격변 묶음 3 — start-check.js · 봇 프로그램 본 창만)
// 방송을 켜는 곳(2026-12-12 사용성 점검 6번 — "방송은 어떻게 시작해요?"가 어디에도 없고 ON AIR 가 단추처럼 보여 눌러 봤음)
export const START_HOW_TEXT='스푼 앱이나 MUMU Studio에서 방송을 켜면 봇이 저절로 들어와요.';
export function idleHtml(escape,{onAir=false,time='',enter='none',check=false}={}){
 return `<div class="wg-view wg-idle" data-on="${onAir?1:0}" data-enter="${enter}">`
  +`<div class="wg-sign" data-sign role="img" aria-label="${onAir?'방송 중':'방송 전'}"><span class="wg-lit">${onAir?'방송 중':'방송 전'}</span></div>`
  +(onAir?`<div class="wg-clock" data-clock>${escape(time)}</div>`:'<p class="wg-clock wg-off">방송 전</p>')
  +pic('aegyo-1','wg-sit')
  +`<p class="wg-helper">${onAir?'먼치킨이 방송을 듣고 있어요':'방송을 기다리고 있어요'}</p>`
  +(onAir?'':`<p class="wg-how">${escape(START_HOW_TEXT)}</p>`)
  +(check&&!onAir?'<button type="button" class="wg-btn wg-quiet wg-check" data-stage-check>시작 전 점검</button>':'')+'</div>';
}
// 첫 응답을 받기 전(또는 받지 못해 지난 모습도 없을 때)의 조용한 자리: 꺼진 등 + 한 줄. 첫 진짜 모습이 오면 통째로 바뀐다
export const CHECKING_TEXT='상황을 확인하고 있어요';
export function checkingHtml(escape){
 return `<div class="wg-view wg-idle wg-checking" data-on="0" data-enter="none" data-checking><div class="wg-sign" data-sign role="img" aria-label="${escape(CHECKING_TEXT)}"><span class="wg-lit">확인 중</span></div><p class="wg-helper">${escape(CHECKING_TEXT)}</p></div>`;
}
// 다음 알림 수(없으면 숨김)
const nextHtml=(num,rest)=>`<p class="wg-next" data-next${rest>0?'':' hidden'}>다음 알림 <b data-next-n>${rest>0?num(rest):''}</b></p>`;
// 후원. v = {row,rest} · enter: 'arrive'(막 온 후원 — 접시부터 차례로) · 'next'(감사한 뒤 다음 알림 — 쿠키만 통) · 'none'(움직임 없이) · delay 초
//  one(2026-12-12 대격변 묶음 3 "후원 카드 한 번에" — 봇 프로그램만): 카드 하나에서 감사 인사 채팅 · 박제 칸 · 특별 감사 효과음을 한 번에.
//   주 단추 = [감사 인사 보내기](Alt+Enter — 봇 이름으로 채팅 + 감사함 표시 + 고른 칸·효과음) · [감사했어요]는 조용한 단추(표시만, 예전과 같은 길).
//   고르는 줄(보낼 인사·박제 칸·효과음)은 data-one 칸에 따로 그린다(oneHtml — 문구는 그 후원 줄의 f/thanks/suggest 로 받는다).
//  auto(2026-12-12 사용성 점검 5번): 자동 후원 감사가 켜져 있으면 "봇이 자동으로 감사했어요" + 주 단추 [확인했어요] · 작은 [한 번 더 인사] ·
//   꺼짐·못 읽음이면 주 단추 [감사 인사 보내기] · 작은 [보내지 않고 넘기기]. Alt+Enter 는 주 단추(sendNow).
export function giftHtml(escape,num,v,{enter='none',delay=0,one=false,auto=null}={}){
 const r=v.row,amount=String(num(r.amount)),wow=Number(r.amount)>=WOW_FROM&&r.kind!=='paid-heart';
 return `<div class="wg-view wg-gift" data-enter="${enter}" style="--d:${Number(delay)||0}s">`
  +`<div class="wg-dish" aria-hidden="true">${pic(wow?'peek-wow':'peek-happy','wg-peek')}${pic('plate','wg-plate')}`
  +`<div class="wg-big">${pic('cookie-hero','')}<span class="wg-amt" data-fit="${amountFit(amount)}"><i>${escape(amount)}</i></span></div>`
  +pic('cookie-mini-1','wg-c','left:-52px;top:286px;width:76px;height:76px;--o:.5s')+pic('cookie-mini-2','wg-c','left:318px;top:232px;width:64px;height:64px;--o:.58s')+pic('cookie-mini-3','wg-c','left:318px;top:430px;width:84px;height:84px;--o:.66s')
  +`</div><p class="wg-what"><b class="wg-who">${escape(r.nickname)}</b><span>님이 ${escape(giftText(r))} 보냈어요</span></p>`
  +(r.note?`<p class="wg-quote">“${escape(r.note)}”</p>`:'')
  +(auto===true?`<p class="wg-auto" data-stage-auto>${AUTO_TEXT.note}</p>`:'')
  +(one?`<div class="wg-one" data-one></div>`:'')
  +(one?(auto===true
    ?`<div class="wg-act wg-act-one"><button type="button" class="wg-btn wg-primary wg-xl wg-thank" data-stage-thank="${escape(r.key)}">${ic('check')}${AUTO_TEXT.ok}${sendKey(escape)}</button><button type="button" class="wg-btn wg-quiet wg-md wg-send" data-stage-send="${escape(r.key)}">${ic('send')}${AUTO_TEXT.again}</button>${nextHtml(num,v.rest)}</div></div>`
    :`<div class="wg-act wg-act-one"><button type="button" class="wg-btn wg-primary wg-xl wg-send" data-stage-send="${escape(r.key)}">${ic('send')}감사 인사 보내기${sendKey(escape)}</button><button type="button" class="wg-btn wg-quiet wg-md wg-thank" data-stage-thank="${escape(r.key)}">${ic('check')}${AUTO_TEXT.skip}</button>${nextHtml(num,v.rest)}</div></div>`)
   :`<div class="wg-act"><button type="button" class="wg-btn wg-primary wg-xl wg-thank" data-stage-thank="${escape(r.key)}">${ic('check')}${auto===true?AUTO_TEXT.ok:'감사했어요'}</button>${nextHtml(num,v.rest)}</div></div>`);
}
const sendKey=escape=>{let k='';try{k=keyOf('bot.thanks');}catch{}return k?`<kbd class="wg-kbd">${escape(keyLabel(k))}</kbd>`:'';};
// 후원 카드 한 번에: 고르는 줄. o = {lines:[문구], i:지금 문구, loading, slots:[{label}](이 후원자의 "어느 칸?"), slot:고른 칸 번호(-1 없음), sounds:[{id,name}], sound:고른 효과음 id('' 없이)}
export const ONE_TEXT=Object.freeze({line:'보낼 인사',other:'다른 문구',loading:'문구를 불러오고 있어요',none:'설정에 감사 문구가 없어요',slot:'박제 칸',sound:'효과음',soundNone:'없이',sent:'감사 인사를 보냈어요.'});
export function oneHtml(escape,o={}){
 const lines=Array.isArray(o.lines)?o.lines:[],line=lines.length?lines[((Number(o.i)||0)%lines.length+lines.length)%lines.length]:'';
 const slots=Array.isArray(o.slots)?o.slots:[],sounds=Array.isArray(o.sounds)?o.sounds:[],slot=Number.isInteger(o.slot)?o.slot:-1;
 return `<div class="wg-one-row"><span class="wg-one-k">${ONE_TEXT.line}</span><p class="wg-line"${line?'':' data-empty'}>${line?escape(line):o.loading?ONE_TEXT.loading:ONE_TEXT.none}</p>${lines.length>1?`<button type="button" class="wg-text" data-stage-other>${ONE_TEXT.other}</button>`:''}</div>`
  +(slots.length?`<div class="wg-one-row" role="group" aria-label="${ONE_TEXT.slot}"><span class="wg-one-k">${ONE_TEXT.slot}</span><span class="wg-chips">${slots.map((s,i)=>`<button type="button" class="wg-chip" data-stage-slot="${i}" aria-pressed="${slot===i}">${escape(s.label)}</button>`).join('')}</span></div>`:'')
  +(sounds.length?`<div class="wg-one-row"><label class="wg-one-k" for="wg-one-sound">${ONE_TEXT.sound}</label><select id="wg-one-sound" class="wg-select" data-stage-sound><option value="">${ONE_TEXT.soundNone}</option>${sounds.map(x=>`<option value="${escape(x.id)}"${x.id===o.sound?' selected':''}>${escape(x.name)}</option>`).join('')}</select></div>`:'');
}
// 문제. p = boardProblem 의 답 {kind,title,action}. waiting = 기다리는 후원 알림 수([고치기]로 왔을 때 돌아갈 글 단추)
//  picture:false = 곤란한 먼치킨 그림 없이 · howOpen = [하는 법]을 편 채로 · reconnect = 스푼 연결 문제에 [다시 연결]을 붙인다
//  name = 봇 계정 닉네임(모를 때만 '먼치킨') · follow = 방 상태의 follow — 머리줄 알림 띠(bot-shell.js alertFor 'join')와 같은 managerHow(room.botName, room.follow)
const STEPS=name=>['스푼 앱에서 방송 화면 열기',`청취자 목록에서 ‘${name}’ 누르기`,'매니저 지정'];
export function problemHtml(escape,num,p,{waiting=0,picture=true,howOpen=false,reconnect=false,name=BOT_NAME_DEFAULT,follow=null,enter='none'}={}){
 name=String(name??'').trim().slice(0,40)||BOT_NAME_DEFAULT;
 const [head,rest]=splitTitle(p?.title),manager=p?.kind==='manager';
 const act=p?.action==='regrade'?['data-regrade','refresh',manager?'매니저로 지정했어요 · 다시 확인':'다시 연결']
  :p?.action==='resume'?['data-resume','','봇 다시 켜기']
  :p?.kind==='link'&&reconnect?['data-regrade','refresh','다시 연결']:null;
 return `<div class="wg-view wg-trouble" data-problem="${escape(p?.kind||'')}" data-enter="${enter}">`
  +(picture?pic('worried','wg-worry'):'')
  +`<span class="wg-mark">${ic('alert')}<span class="wg-sr">고쳐야 할 일</span></span>`
  +`<h2 class="wg-title">${escape(head)}</h2>`+(rest?`<p class="wg-sub">${escape(rest)}</p>`:'')
  +(manager?`<ol class="wg-steps">${STEPS(name).map((s,i)=>`<li><b>${i+1}</b>${escape(s)}</li>`).join('')}</ol>`:'')
  +(act?`<button type="button" class="wg-btn wg-primary wg-xl" ${act[0]}>${act[1]?ic(act[1]):''}${act[2]}</button>`:'')
  +(manager?`<button type="button" class="wg-text" data-stage-how aria-expanded="${howOpen?'true':'false'}" aria-controls="wg-how">하는 법</button><ol class="wg-how" id="wg-how"${howOpen?'':' hidden'}>${managerHow(name,follow).map(s=>`<li>${escape(s)}</li>`).join('')}</ol>`:'')
  +(waiting>0?`<button type="button" class="wg-text" data-stage-gifts>다음 알림 <b>${num(waiting)}</b> 보기${ic('right')}</button>`:'')
  +'</div>';
}
// 문제가 있는데 후원이 무대에 있을 때의 한 줄 띠: ⚠ + 첫 문장 + [고치기](고칠 단추가 없는 문제면 [보기])
export function bandHtml(escape,p){
 const [head]=splitTitle(p?.title),short=p?.kind==='manager'?head.replace(/^먼치킨이 /,''):head;
 return `<div class="wg-band" role="status">${ic('alert')}<span>${escape(short)}</span><button type="button" data-stage-fix>${p?.action?'고치기':'보기'}</button></div>`;
}
// ── 게임 무대 ──
// 남은 시간 "0:24"
const mmss=s=>{const n=Math.max(0,Math.trunc(Number(s))||0);return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;};
const share=(a,b)=>(Number(b)>0?Math.max(0,Math.min(100,Number(a)*100/Number(b))):0).toFixed(1);
// 큰 칸의 글자 크기 단계: 칸 수(초성) 또는 숫자 자리 수(팀 점수)에 맞춘다
const tileFit=n=>n<=4?'n':n<=6?'m':n<=10?'s':'xs';
const GAME_PARTS=['title','tiles','time','meta','acts','more'];
// 게임 화면의 조각들(조각마다 따로 고쳐 그린다 — 남은 시간·점수가 바뀌어도 단추는 그대로라 "한 번 더"·초점이 풀리지 않는다).
//  v = pickStage 의 {game:{key,title},games} · info = 그 기능의 상황판 자료(features[key] — 상황판 "진행 중" 칸이 받는 것과 같다)
//  left/total = 남은 시간·제한 시간(초 — 없으면 막대 없음) · waiting = 기다리는 후원 알림 수(눌러서 게임을 보는 중일 때) · page/name = 그 화면의 열쇠·이름
//  → {gk,title,tiles,time,meta,acts,more}. gk: chosung|updown|gauge|teams|widget(그 화면의 boardWidget 을 싣는다)|''(자료 없음)
export function gameParts(escape,num,v,{info=null,left=null,total=0,waiting=0,page='',name=''}={}){
 const g=v?.game||{},a=g.key==='games'&&info&&!info.error?info.active:null,others=Math.max(0,(Array.isArray(v?.games)?v.games.length:1)-1);
 const out={gk:'',title:escape(g.title||''),tiles:'',time:'',meta:'',acts:'',more:''};
 const tile=(text,i,cls='')=>`<b aria-hidden="true"${cls?` class="${cls}"`:''} style="--o:${(i*.07).toFixed(2)}s">${escape(text)}</b>`;
 const wait=text=>`<b class="wg-wide wg-wait" style="--o:0s">${escape(text)}</b>`;
 const timeRow=()=>left===null||left===undefined?'':`<span class="wg-bar" aria-hidden="true"><i style="width:${share(left,total||left)}%"></i></span><b><span class="wg-sr">남은 시간 </span>${mmss(left)}</b>`;
 // 단추: 상황판 "진행 중" 칸과 같은 표시(data-gm-w) — games-ui.js 의 widgetAct 가 받는다. 끝내기는 글자뿐(두 번 눌러 끝내기가 글을 바꿨다 되돌린다).
 const act=(w,label,title,{icon='',off=false,end=false}={})=>`<button type="button" class="wg-btn wg-md${end?' wg-quiet wg-end':''}" data-gm-w="${w}" title="${title}"${off?' disabled':''}>${icon?ic(icon):''}${label}</button>`;
 const open=text=>`<button type="button" class="wg-btn wg-md wg-open" data-stage-go="${escape(page||g.key||'')}">${escape(text)}${ic('right')}</button>`;
 if(a?.kind==='chosung'){
  const asking=a.phase==='ask',letters=asking?[...String(a.hint||a.question||'')].filter(c=>c.trim()):[];
  out.gk='chosung';out.title=`초성퀴즈<span>${escape(a.round)}/${escape(a.rounds)}</span>`;
  out.tiles=letters.length?`<span class="wg-sr">초성 ${escape(letters.join(' '))}</span><span class="wg-row" data-fit="${tileFit(letters.length)}">${letters.map((c,i)=>tile(c,i+1)).join('')}</span>`:wait('다음 문제 준비 중');
  out.time=asking?timeRow():'';
  out.acts=act('answer','정답','정답을 나만 잠깐 봐요',{off:!asking})+act('hint','힌트','채팅에 힌트를 한 글자 더 줘요',{icon:'bulb',off:!asking})+act('skip','넘기기','이 문제를 넘기고 다음 문제를 내요',{icon:'skip'})+act('stop','끝내기','게임을 끝내요(한 번 더 눌러야 끝나요)',{end:true});
 }else if(a?.kind==='updown'){
  const between=a.phase==='between',text=a.lo===a.hi?`${a.lo}만 남음`:`${a.lo} ~ ${a.hi}`;
  out.gk='updown';out.title=`업다운${Number(a.rounds)>1?`<span>${escape(a.round)}/${escape(a.rounds)}판</span>`:''}`;
  out.tiles=between?wait('다음 판 준비 중'):`<span class="wg-sr">${a.lo===a.hi?escape(text):`${escape(a.lo)}부터 ${escape(a.hi)} 사이`}</span><span class="wg-row">${tile(text,1,'wg-wide')}</span>`;
  out.time=between?'':timeRow();
  out.meta=between?'':`추측 <b>${escape(num(a.tries))}번</b>`;
  out.acts=act('answer','정답','숫자를 나만 잠깐 봐요')+act('stop','끝내기','게임을 끝내요(한 번 더 눌러야 끝나요)',{end:true});
 }else if(g.key==='gauge'&&info?.active===true){
  const done=info.status==='done',goal=Number(info.goal)||0,p=done?goal:Number(info.progress)||0,pct=done?100:goal>0?Math.max(0,Math.min(100,Math.floor(p*100/goal))):0;
  out.gk='gauge';out.title=`하트 게이지${done?'<span>달성</span>':''}`;
  out.tiles=`<span class="wg-row">${tile(pct+'%',1,'wg-wide')}</span>`;
  out.time=`<span class="wg-bar" role="img" aria-label="하트 게이지 ${done?'달성':pct+'%'}"><i style="width:${share(pct,100)}%"></i></span>`;
  out.meta=`<b>${escape(num(p))}</b> / ${escape(num(goal))}`;
  out.acts=open('하트 게이지 화면 열기');
 }else if(g.key==='teams'&&info?.active===true&&Array.isArray(info.teams)){
  const state=info.status==='paused'?'멈춤':info.status==='settling'?'보상 주는 중':'',digits=Math.max(1,...info.teams.map(t=>String(num(t.score)).replace(/\D/g,'').length));
  out.gk='teams';out.title=`팀전${state?`<span>${state}</span>`:''}`;
  out.tiles=`<span class="wg-row" data-fit="${digits<=3?'n':digits<=5?'m':'s'}" data-teams="${info.teams.length}">${info.teams.map((t,i)=>`<b class="wg-team${t.lead?' wg-lead':''}" style="--o:${((i+1)*.07).toFixed(2)}s"><em>${escape(t.name)}</em><span>${escape(num(t.score))}</span>${t.lead?'<i class="wg-sr">앞서는 중</i>':''}</b>`).join('')}</span>`;
  out.acts=open('팀대항전 화면 열기');
 }else if(g.key&&g.key!=='games'&&info&&!info.error){
  // 그 밖의 진행 중: 그 화면의 boardWidget 을 무대 틀 안에(무대가 그린 뒤에 싣는다) + 그 화면 여는 단추
  out.gk='widget';out.acts=open(`${name||g.title||''} 화면 열기`);
 }
 out.more=(others>0?`<button type="button" class="wg-text" data-stage-list>다른 게임 <b>${escape(num(others))}</b>${ic('right')}</button>`:'')
  +(waiting>0?`<button type="button" class="wg-text" data-stage-gifts>다음 알림 <b>${escape(num(waiting))}</b> 보기${ic('right')}</button>`:'');
 return out;
}
// 조각을 게임 화면 한 장으로. 조각 칸([data-g])은 늘 같은 차례로 있다(비면 숨는다) — 무대가 조각마다 고쳐 그린다.
export function gameWrap(escape,v,p,{enter='none'}={}){
 const key=escape(v?.game?.key||'');
 return `<div class="wg-view wg-game" data-game="${key}" data-gk="${p.gk}" data-enter="${enter}">`
  +`<p class="wg-g-title" data-g="title">${p.title}</p>`
  +(p.gk==='widget'?`<div class="wg-g-card jb-run"><div class="jb-run-in" data-stage-widget="${key}"></div></div>`:`<div class="wg-tiles" data-g="tiles">${p.tiles}</div>`)
  +`<div class="wg-g-time" data-g="time">${p.time}</div><p class="wg-g-meta" data-g="meta">${p.meta}</p>`
  +`<div class="wg-g-acts" data-g="acts">${p.acts}</div><div class="wg-g-more" data-g="more">${p.more}</div></div>`;
}
export const gameHtml=(escape,num,v,opts={})=>gameWrap(escape,v,gameParts(escape,num,v,opts),opts);

// 아래 줄에 놓을 것. starts = 지금 시작할 수 있는 것(collectStarts) · running = runningGames 의 답 · memo = 대기 때 보이던 줄([{id,label}])
//  gameKind = 미니게임의 지금 판(chosung|updown) · featureOf(page) = 그 화면의 기능 열쇠
//  → [{id,label}](시작 단추) · {peek:기능 열쇠,label}(진행 중 — 눌린 모양, 누르면 무대에 그 게임) · {off:true,label}(대기 때 있던 것인데 지금은 시작할 수 없음)
//  게임 중에도 대기 때와 같은 자리: 진행 중인 것만 눌린 모양으로 바뀐다. 대기 때 줄에 없던 진행 중 게임은 맨 앞에 선다.
export function stripItems({starts=[],running=[],memo=[],gameKind='',featureOf=p=>p}={}){
 const now=(Array.isArray(starts)?starts:[]).filter(s=>s&&s.id&&s.label).map(s=>({id:s.id,label:s.label})),run=Array.isArray(running)?running:[];
 if(!run.length)return now.slice(0,STRIP_SHOWN);
 const live=new Map(now.map(s=>[s.id,s])),used=new Set(),out=[];
 const runOf=id=>{const [page,key]=String(id).split(':'),f=featureOf(page)||page,g=run.find(r=>r.key===f);return !g||used.has(f)||(f==='games'&&gameKind&&key!==gameKind)?null:g;};
 for(const s of (Array.isArray(memo)?memo:[]).slice(0,STRIP_SHOWN)){
  const g=runOf(s.id);
  if(g){used.add(g.key);out.push({peek:g.key,label:s.label});}
  else if(live.has(s.id)){out.push(live.get(s.id));live.delete(s.id);}
  else out.push({off:true,label:s.label});
 }
 const front=run.filter(g=>!used.has(g.key)).map(g=>({peek:g.key,label:g.title}));
 const all=[...front,...out,...live.values()];
 // 자리가 모자라면 진행 중이 아닌 것부터 뒤에서 뺀다
 for(let i=all.length-1;i>=0&&all.length>STRIP_SHOWN;i--)if(!all[i].peek)all.splice(i,1);
 return all;
}
// 아래 "바로 시작" 줄: 상황판 바로 시작(collectStarts)의 앞 STRIP_SHOWN 개 + [모두 보기 ›]. 없으면 빈 글.
//  단추 글은 글자뿐(▸ 는 CSS) — 상황판 듣개가 글을 "한 번 더 누르면 시작해요"로 바꿨다 되돌려도 모양이 남게.
//  starts 는 collectStarts 의 답 그대로이거나 stripItems 의 답(진행 중 = 눌린 모양 · 쉬는 것).
// deck: 끝에 [바로 버튼 판 ›](2026-12-12 대격변 묶음 3 — 홈 "바로 시작"을 키운 큰 단추 판 quick-deck.js). 바로 시작 단추가 없어도 이 단추는 보인다.
export const DECK_LABEL='바로 버튼 판';
export function stripHtml(escape,starts,{deck=false}={}){
 const list=(Array.isArray(starts)?starts:[]).filter(s=>s&&s.label&&(s.id||s.peek||s.off)).slice(0,STRIP_SHOWN);
 const deckBtn=deck?`<button type="button" class="wg-btn wg-quiet wg-deck" data-stage-deck>${DECK_LABEL}${ic('right')}</button>`:'';
 if(!list.length)return deckBtn;
 const one=s=>s.peek?`<button type="button" class="wg-btn wg-start wg-on" aria-pressed="true" data-stage-peek="${escape(s.peek)}" title="진행 중이에요. 누르면 여기서 봐요">${escape(s.label)}</button>`
  :s.off?`<button type="button" class="wg-btn wg-start wg-off" aria-disabled="true" data-stage-off title="지금은 시작할 수 없어요">${escape(s.label)}</button>`
  :`<button type="button" class="wg-btn wg-start" data-start="${escape(s.id)}">${escape(s.label)}</button>`;
 return `<span class="wg-lab">바로 시작</span>${list.map(one).join('')}`
  +`<button type="button" class="wg-btn wg-quiet wg-all" data-stage-all>모두 보기${ic('right')}</button>`+deckBtn;
}

// 무대 그림(대기의 앉은 먼치킨 · 문제의 곤란한 먼치킨)을 얼마나 줄일까. box = 그림이 차지하는 높이(위아래 여백 포함), over = 무대에서 넘치는 높이
//  → 1(그대로) · 0.4~1(그 배율로) · 0(가장 작게 줄여도 안 들어간다 — 낮은 창처럼 그림을 뺀다).
export const PIC_MIN=.4;
// 접시(후원)의 가장 작은 배율 = 낮은 창 규칙(board-stage.css max-height:560px)의 접시 크기와 같다. 그래도 넘치면 무대를 굴린다(overflow-y:auto)
export const DISH_MIN=.32;
export function picFit(box,over){
 if(!(box>0)||!(over>0))return 1;
 const z=(box-over-4)/box;
 return z<PIC_MIN?0:Math.round(z*1000)/1000;
}

// 무대 안에서 초점을 받을 수 있는 단추(dataset 이름 → 선택자)
const KEEP=[['stageSend','[data-stage-send]'],['stageThank','[data-stage-thank]'],['stageFix','[data-stage-fix]'],['regrade','[data-regrade]'],['resume','[data-resume]'],['stageHow','[data-stage-how]'],['stageGifts','[data-stage-gifts]'],['stageList','[data-stage-list]'],['stageGo','[data-stage-go]']];
const still=()=>{try{return document.hidden||reduceMotion();}catch{return true;}};
// 마우스가 무대 위에 있거나 키보드 초점이 무대 안에 있는가(그동안은 떠 있는 알림을 바꾸지 않는다). 마우스로 눌러 남은 초점(:focus-visible 아님)은 치지 않는다.
export function stageBusy(el){
 try{
  if(el.matches?.(':hover'))return true;
  const a=typeof document!=='undefined'?document.activeElement:null;
  return Boolean(a&&a!==el&&el.contains(a)&&(typeof a.matches!=='function'||a.matches(':focus-visible')));
 }catch{return false;}
}
function ensureCss(){try{if(document.querySelector('link[href="/bot/v/5b9e5a7f8311/board-stage.css"]'))return;const link=document.createElement('link');link.rel='stylesheet';link.href='/bot/v/5b9e5a7f8311/board-stage.css';document.head.append(link);}catch{/* 모양 파일을 못 붙여도 무대는 돌아야 한다 */}}

// 무대 달기. host = 상황판(.jb) 안의 빈 칸, ctx = {api,toast,navigate,escape,num,refresh,onList(),room(),pages,wctx}
//  pages = 화면 목록(feature-pages.js — 게임 단추의 엔진 길과 그 밖의 진행 중 칸 boardWidget 을 그 화면 파일에서 쓴다) · wctx = 상황판이 칸에 주는 도구(없으면 ctx 의 것으로)
//  room() = 봇 틀이 받은 방 상태({botName,follow,…} — 없으면 null): 매니저 아님 화면의 봇 계정 닉네임·팔로우 줄에 쓴다
//  → {update(board,problem,{starts}?), setActive(on), destroy()}
//  update: board = GET /api/bot/board 응답(못 받았으면 지난 것 그대로 넘긴다) · problem = boardProblem 의 답 · starts = collectStarts 의 답(바로 시작 줄) · catalog = 대기 때의 줄(board-ui.js idleCatalog)
//  setActive(false): 목록 보기로 넘어가 무대가 가려졌다(윗줄 등은 작게) · destroy: 듣개·시계를 푼다
// 바깥(윗줄 — 작업 7)에 알리는 것: body[data-wg-lamp=big|small](큰 등이 무대에 있는가) · body[data-wg-warn](문제가 있는가) · document 의 'wg-flare' 사건(후원이 온 순간 등 반짝).
//   큰 등이 윗자리로 올라갈 때는 문서의 [data-wg-seat](윗줄의 작은 등 자리)를 향한다(없으면 위로 사라진다).
export function mountStage(host,ctx={}){
 const escape=ctx.escape||esc,num=ctx.num||String,one=ctx.one===true;
 let autoOn=null;
 ensureCss();
 host.classList?.add('wg-stagehost');
 host.innerHTML=`<button type="button" class="wg-btn wg-quiet wg-lists" data-stage-list aria-label="목록">목록<b class="wg-cnt" data-list-n></b>${ic('right')}</button>`
  +'<section class="wg-stage" data-stage tabindex="-1" aria-label="지금 알림"></section>'
  +'<p class="wg-sr" data-stage-say aria-live="polite"></p>'
  +'<footer class="wg-strip" data-strip role="group" aria-label="바로 시작" hidden></footer>';
 const stage=host.querySelector('[data-stage]'),sayBox=host.querySelector('[data-stage-say]'),strip=host.querySelector('[data-strip]'),listBtn=host.querySelector('[data-stage-list]'),listN=host.querySelector('[data-list-n]');
 // key: 지금 그린 것 · kind · rowKey: 떠 있는 후원 줄 · at: 그 카드를 그린 시각 · hold: 감사했다는 표시를 보이는 중인 줄 · swapping: 바뀌는 움직임 중(hint = 그 뒤에 그릴 모습)
 const st={board:null,problem:null,starts:null,key:'',kind:'',rowKey:'',lit:false,at:0,hold:'',first:true,pending:false,swapping:false,hint:null,timer:0,holdTimer:0,
  forceProblem:false,howOpen:false,afterThank:false,focusNext:false,focusSel:'',listN:-1,stripKey:null,active:true,dead:false,
  // catalog = 대기 때의 아래 줄(상황판이 넘긴다 — 없으면 memo: 게임이 없을 때 본 줄) · wantStart = DJ 가 아래 줄에서 방금 시작한 것(그 게임이 진행 중으로 오면 무대에 올린다)
  // 게임: gameKey = 무대에 올릴 게임(아래 줄에서 고른 것) · peek = 눌러서 게임을 보는 중(누른 때 감사 전이던 후원 모습들 — 여기 없는 것이 오면 풀린다) · memo = 대기 때의 아래 줄
  // parts = 지금 그린 게임 조각 · qid/end/total = 지금 문제와 끝나는 시각·제한 시간(남은 시간 막대) · pop = 초성 칸이 통 들어온 문제 · tick = 1초 시계
  gameKey:'',peek:null,seenActive:null,memo:[],catalog:null,wantStart:'',parts:null,gv:null,qid:'',end:0,total:0,pop:'',tick:0};
 // done: 방금 무대에서 감사한 줄(엔진이 감사함으로 알려 줄 때까지) · seen: 이미 본 후원 모습 · missing: 불러오지 못한 그림
 const done=new Set(),seen=new Set(),missing=new Set();
 stage.innerHTML=checkingHtml(escape);stage.dataset.kind='checking';
 const body=()=>{try{return document.body;}catch{return null;}};
 const lamp=()=>{const b=body();if(!b?.dataset)return;b.dataset.wgLamp=st.active&&st.kind==='idle'&&st.lit?'big':'small';if(st.problem)b.dataset.wgWarn='1';else delete b.dataset.wgWarn;};
 const flare=()=>{if(still())return;try{ctx.onFlare?.();document.dispatchEvent(new CustomEvent('wg-flare'));}catch{}};
 const say=text=>{if(sayBox.textContent!==text)sayBox.textContent=text;};
 const bump=el=>{if(still())return;try{el.classList.remove('wg-bump');void el.offsetWidth;el.classList.add('wg-bump');}catch{}};

 // 오른쪽 위 [목록 n ›]: n = 기다리는 일(listCount) — 0 이면 수 없이, 늘면 한 번 통 튄다
 function paintList(){
  const n=listCount(st.board),text=n>0?String(num(n)):'';
  if(listN.textContent!==text)listN.textContent=text;
  const label=n>0?`목록 — 기다리는 일 ${num(n)}개`:'목록';if(listBtn.getAttribute('aria-label')!==label)listBtn.setAttribute('aria-label',label);
  if(st.listN>=0&&n>st.listN)bump(listN);
  st.listN=n;
 }
 const pages=()=>Array.isArray(ctx.pages)?ctx.pages:[];
 const pageOf=key=>pages().find(p=>p&&p.feature===key)||null;
 const wctx=()=>({api:ctx.api,escape,num,toast:ctx.toast,navigate:ctx.navigate,refresh:ctx.refresh,...(ctx.wctx&&typeof ctx.wctx==='object'?ctx.wctx:{})});
 const feat=key=>{const f=st.board&&!st.board.error?st.board.features?.[key]:null;return f&&typeof f==='object'?f:null;};
 // 아래 줄: 단추가 그대로면 다시 그리지 않는다("한 번 더" 표시가 풀리지 않게). 게임 중에도 대기 때와 같은 자리 — 진행 중인 것만 눌린 모양.
 function paintStrip(){
  const list=Array.isArray(st.starts)?st.starts:[],running=runningGames(st.board);
  if(!running.length)st.memo=list.slice(0,STRIP_SHOWN).map(s=>({id:s.id,label:s.label}));
  const items=stripItems({starts:list,running,memo:Array.isArray(st.catalog)?st.catalog:st.memo,gameKind:feat('games')?.active?.kind||'',featureOf:page=>pages().find(p=>p&&p.key===page)?.feature||page});
  const key=items.map(s=>(s.peek?'>'+s.peek:s.off?'-':s.id)+'|'+s.label).join('\n');
  if(st.stripKey!==key){st.stripKey=key;strip.innerHTML=stripHtml(escape,items,{deck:ctx.deck===true});}
  const none=!items.length&&ctx.deck!==true;if(strip.hidden!==none)strip.hidden=none;
 }
 // 접시 묶음이 무대 높이에 들어가게(배율 125% · 낮은 창): 넘치면 그만큼 줄인다 · 쿠키 위 금액이 빈 면 안에 들어가게: 넘치면 글자를 줄인다
 function fit(){
  try{
   const dish=stage.querySelector('.wg-dish'),view=stage.querySelector('.wg-view');
   if(dish?.style&&view&&Number.isFinite(view.offsetHeight)){
    dish.style.zoom='';
    if(!matchMedia('(max-height:560px)').matches){
     const band=stage.querySelector('.wg-band'),room=stage.clientHeight-4-(band?.offsetHeight?band.offsetHeight+8:0),over=view.offsetHeight-room,h=dish.offsetHeight;
     if(over>0&&h>0)dish.style.zoom=Math.max(DISH_MIN,(h-over-4)/h).toFixed(3);
    }
   }
   // 대기·문제의 먼치킨 그림도 같은 식으로: 넘치는 만큼 줄이고, 가장 작게 줄여도 안 들어가면 낮은 창처럼 그림을 빼고 글만(단추가 아래 줄 뒤로 숨지 않게)
   const pic=stage.querySelector('img.wg-worry,img.wg-sit');
   if(pic?.style&&view&&Number.isFinite(view.offsetHeight)&&Number.isFinite(pic.offsetHeight)){
    pic.style.zoom='';pic.style.display='';
    if(pic.offsetHeight>0&&!matchMedia('(max-height:560px)').matches){
     const cs=getComputedStyle(pic),box=pic.offsetHeight+(parseFloat(cs.marginTop)||0)+(parseFloat(cs.marginBottom)||0),z=picFit(box,view.offsetHeight-(stage.clientHeight-4));
     if(z===0)pic.style.display='none';else if(z<1)pic.style.zoom=String(z);
    }
   }
   const amt=stage.querySelector('.wg-amt'),inner=amt?.firstElementChild;
   if(amt?.style&&inner){amt.style.fontSize='';const w=inner.offsetWidth,box=amt.clientWidth;if(w>box&&box>0){const base=parseFloat(getComputedStyle(amt).fontSize)||96;amt.style.fontSize=Math.floor(base*box/w)+'px';}}
  }catch{}
 }
 const roomInfo=()=>{let r=null;try{r=ctx.room?.()||null;}catch{}return{name:String(r?.botName||'').trim().slice(0,40)||BOT_NAME_DEFAULT,follow:r?.follow&&typeof r.follow==='object'?r.follow:null};};
 const liveInfo=()=>{const b=st.board&&!st.board.error?st.board.features?.board:null;return b&&!b.error?b:null;};

 // 지금 올릴 것 고르기. → {v,rest,rows,fresh}
 function choose(){
  const data=st.board&&!st.board.error?st.board.features?.thanks:null,rows=Array.isArray(data?.rows)?data.rows:[];
  // 엔진이 감사함으로 알려 준 줄은 잊는다(그 뒤에 목록에서 감사함을 풀면 다시 무대에 오를 수 있게)
  if(done.size&&Array.isArray(data?.rows)){const open=new Set(rows.filter(r=>r&&!r.thanked).map(r=>r.key));for(const k of [...done])if(!open.has(k))done.delete(k);}
  let m=pickMoment(data,NONE,done);
  // 떠 있는 알림은 그대로: 새 후원이 와도 지금 카드가 아직 감사 전이면 그 카드를 둔다("다음 알림" 수만 오른다)
  if(m?.kind==='gift'&&st.rowKey&&m.row.key!==st.rowKey){const mine=rows.find(r=>r&&r.key===st.rowKey&&!r.thanked&&!done.has(r.key));if(mine)m={...m,row:mine};}
  // 새 후원인가: 처음 그릴 때 있던 후원은 반기지 않는다(상황판을 열 때마다 쿠키가 떨어지지 않게)
  let fresh=false;
  if(Array.isArray(data?.rows)){fresh=!st.first&&rows.some(r=>r&&r.key&&!r.thanked&&!seen.has(stamp(r)));for(const r of rows)if(r?.key)seen.add(stamp(r));st.first=false;}
  // 게임: 아래 줄에서 고른 게임을 첫 자리에 · 눌러서 보는 중(peek)은 누른 때에 없던 후원(새 줄·이어 보낸 줄)이 오면 풀린다
  let games=runningGames(st.board);
  // DJ 가 아래 줄에서 방금 시작한 게임이 진행 중으로 왔다: 후원이 무대에 있어도 그 게임을 올린다(눌러서 보기와 같다 — 더 새 후원이 오면 풀린다)
  if(st.wantStart){
   const [page,k]=st.wantStart.split(':'),f=pages().find(p=>p&&p.key===page)?.feature||page;
   if(games.some(g=>g.key===f)&&(f!=='games'||feat('games')?.active?.kind===k)){st.wantStart='';st.gameKey=f;st.forceProblem=false;st.peek=new Set(rows.filter(r=>r&&r.key&&!r.thanked).map(stamp));}
  }
  if(st.gameKey){const i=games.findIndex(g=>g.key===st.gameKey);if(i>0)games=[games[i],...games.filter((_,j)=>j!==i)];else if(i<0){st.gameKey='';st.peek=null;}/* 눌러서 보던 게임이 끝났으면 눌러서 보기도 끝 — 남은 다른 게임에 붙지 않는다 */}
  if(st.peek&&(!games.length||rows.some(r=>r&&r.key&&!r.thanked&&!done.has(r.key)&&!st.peek.has(stamp(r)))))st.peek=null;
  let v=pickStage({board:st.board,problem:st.problem,gift:m,games,peekGame:Boolean(st.peek)});
  // 눌러서 게임을 보는 중: 기다리는 후원으로 돌아갈 글 단추에 그 수를
  if(v?.kind==='game')v={...v,waiting:m?.kind==='gift'?(Number(m.rest)||0)+1:0};
  if(!st.problem)st.forceProblem=false;
  // [고치기]를 눌렀다: 후원이 있어도 문제 화면을 크게(돌아갈 글 단추와 함께)
  if(v&&st.forceProblem&&v.kind==='gift')v={kind:'problem',problem:st.problem,waiting:(Number(v.rest)||0)+1};
  return{v,rows,fresh};
 }
 function keyOf(v){
  if(v.kind==='gift'){const r=v.row;autoOn=ctx.api?autoThanksNow({api:ctx.api,onChange:()=>{if(!st.dead)paint({force:true});}}):null;return `gift|${stamp(r)}|${r.nickname}|${r.amountText}|${r.note||''}|${v.band?v.band.kind+':'+v.band.title:''}|${autoOn}`;}
  if(v.kind==='problem'){const r=v.problem.kind==='manager'?roomInfo():null;return `problem|${v.problem.kind}|${v.problem.title}|${v.problem.action||''}|${v.waiting>0?1:0}|${st.howOpen?1:0}|${missing.has('worried')?0:1}|${r?r.name+'|'+(r.follow?.state||''):''}`;}
  // 게임: 같은 게임이면 조각만 고친다(patchGame). 그 화면의 칸을 실은 것(widget)은 딸린 수가 바뀌면 다시 그린다.
  if(v.kind==='game'){const k=v.game?.key||'',a=k==='games'?feat(k)?.active:null,gk=a?.kind||(k==='gauge'||k==='teams'?k:'widget');return `game|${k}|${gk}|${v.band?v.band.kind+':'+v.band.title:''}${gk==='widget'?`|${v.games?.length||0}|${v.waiting||0}`:''}`;}
  const b=liveInfo();return `idle|${b?.onAir===true?1:0}`;
 }
 function htmlOf(v,enter,delay){
  const b=liveInfo(),band=v.band?bandHtml(escape,v.band):'';
  if(v.kind==='gift')return band+giftHtml(escape,num,v,{enter,delay,one,auto:autoOn});
  if(v.kind==='problem')return problemHtml(escape,num,v.problem,{waiting:v.waiting||0,picture:!missing.has('worried'),howOpen:st.howOpen,reconnect:b?.running===true&&b?.link?.mode==='open',...roomInfo(),enter});
  if(v.kind==='game'){st.gv=v;st.parts=gameParts(escape,num,v,gameOpts(v));return band+gameWrap(escape,v,st.parts,{enter});}
  const onAir=b?.onAir===true,at=Number(b?.live?.startedAt);
  return idleHtml(escape,{onAir,time:onAir&&Number.isFinite(at)?clock(Date.now()-at):'',enter,check:typeof ctx.openCheck==='function'});
 }
 // 게임 화면에 넘길 것: 그 기능의 자료 · 남은 시간(엔진이 준 secondsLeft 를 받은 때부터 스스로 센다 — 다음에 받으면 그 값이 먼저) · 제한 시간(limitSec — 없으면 이 문제에서 본 가장 큰 값)
 function gameOpts(v){
  const key=v.game?.key||'',info=feat(key),p=pageOf(key),a=key==='games'?info?.active:null,sec=Number(a?.secondsLeft);
  let left=null;
  if(a&&a.secondsLeft!==null&&a.secondsLeft!==undefined&&Number.isFinite(sec)){
   const qid=`${a.id}|${a.kind}|${a.round}|${a.phase}`,end=Date.now()+sec*1000;
   if(st.qid!==qid){st.qid=qid;st.total=0;st.end=end;}else if(a!==st.seenActive&&Math.abs(end-st.end)>1500)st.end=end;
   st.seenActive=a;
   left=Math.max(0,Math.ceil((st.end-Date.now())/1000));
   st.total=Number(a.limitSec)>0?Number(a.limitSec):Math.max(st.total,sec,left);
  }else{st.end=0;st.qid='';}
  return{info,left,total:st.total,waiting:v.waiting||0,page:p?.key||key,name:p?.name||''};
 }
 // 그 밖의 진행 중 기능: 그 화면의 boardWidget 을 무대 틀 안 칸에 그대로(상황판 "진행 중" 칸과 같은 자료·같은 도구)
 function hostWidget(v){
  if(st.parts?.gk!=='widget')return;
  const key=v.game?.key||'',p=pageOf(key),el=stage.querySelector('[data-stage-widget]'),info=feat(key);
  if(!el||typeof p?.module?.boardWidget!=='function'||!info)return;
  try{p.module.boardWidget(el,info,{...wctx(),page:p.key,feature:p.feature});}catch{/* 칸을 못 그려도 무대는 선다 */}
 }
 // 남은 시간이 있는 게임이 떠 있는 동안 1초마다 조각을 고친다(줄어드는 막대는 진짜 남은 시간이다)
 function ticker(){
  clearTimeout(st.tick);
  if(st.dead||st.kind!=='game'||!st.end)return;
  st.tick=setTimeout(()=>{if(st.dead)return;if(st.kind==='game'&&st.gv&&!st.hold&&!st.swapping)patchGame(st.gv);else ticker();},1000);
  st.tick?.unref?.();
 }
 // 초성 칸이 새 문제로 바뀌면 칸이 한 번 통 들어온다
 function popTiles(){
  const a=st.gv?.game?.key==='games'?feat('games')?.active:null,q=a&&a.phase!=='between'?`${a.id}|${a.round}`:'';
  if(q&&st.pop&&q!==st.pop&&!still()){const box=stage.querySelector('[data-g="tiles"]');try{box.classList.remove('wg-pop');void box.offsetWidth;box.classList.add('wg-pop');}catch{}}
  if(q)st.pop=q;
 }
 // 같은 게임이 떠 있을 때: 조각마다 글자·속성만 고친다(단추를 새로 만들지 않는다)
 function patchGame(v){
  st.gv=v;const p=gameParts(escape,num,v,gameOpts(v));
  if(p.gk!==st.parts?.gk){st.key='~';return paint({force:true});}
  st.parts=p;
  for(const k of GAME_PARTS){if(k==='tiles'&&p.gk==='widget')continue;const box=stage.querySelector(`[data-g="${k}"]`);if(box)morph(box,p[k]);}
  hostWidget(v);popTiles();ticker();
 }
 // 같은 것이 떠 있을 때: 수만 고친다
 function patch(v,rest){
  if(v.kind==='game'&&rest===undefined){patchGame(v);return;}
  if(v.kind==='gift'&&rest===undefined)paintOne(v.row);
  if(v.kind==='gift'||rest!==undefined){
   const n=rest!==undefined?rest:Number(v.rest)||0,box=stage.querySelector('[data-next]'),b=stage.querySelector('[data-next-n]'),text=n>0?String(num(n)):'';
   if(b&&b.textContent!==text){const grew=Number(b.textContent.replace(/\D/g,''))<n;b.textContent=text;if(grew)bump(b);}
   if(box&&box.hidden!==!text)box.hidden=!text;
  }
 }
 function apply(v,key,enter,delay){
  const rowKey=v.kind==='gift'?v.row.key:'',b=liveInfo();
  // 같은 후원 줄이 그대로면(이어 보낸 횟수·글만 바뀜) 누름 막는 시간을 다시 재지 않는다
  if(st.rowKey!==rowKey||!rowKey)st.at=Date.now();
  st.key=key;st.kind=v.kind;st.rowKey=rowKey;st.lit=v.kind==='idle'&&b?.onAir===true;st.pending=false;st.afterThank=false;
  // 같은 것을 고쳐 그릴 때 키보드 초점이 무대 안 단추에 있었으면 같은 단추로 돌려준다(다시 그리면 초점을 잃는다)
  let keep='';
  try{const a=document.activeElement,d=a&&a!==stage&&stage.contains(a)?a.dataset:null;if(d)keep=KEEP.find(k=>d[k[0]]!==undefined)?.[1]||'';}catch{}
  stage.innerHTML=htmlOf(v,enter,delay);stage.dataset.kind=v.kind;
  lamp();
  // 읽어 주기는 숨긴 한 줄로만(1초마다 바뀌는 시간은 읽지 않는다)
  say(v.kind==='gift'?`${v.row.nickname}님이 ${giftText(v.row)} 보냈어요${v.row.note?'. '+v.row.note:''}`:v.kind==='problem'?String(v.problem.title||''):'');
  if(v.kind==='game'){
   // 조각 칸이 지금 글을 기억하게(다음부터 글자만 고친다) · 그 화면의 칸 싣기 · 남은 시간 시계
   for(const k of GAME_PARTS){const box=stage.querySelector(`[data-g="${k}"]`);if(box)box._jbHtml=st.parts[k];}
   hostWidget(v);st.pop='';popTiles();ticker();
  }else{st.gv=null;st.parts=null;clearTimeout(st.tick);}
  if(v.kind==='gift')paintOne(v.row);
  fit();
  if(st.focusSel){const t=stage.querySelector(st.focusSel);st.focusSel='';try{t?.focus?.({preventScroll:true});}catch{}}
  else if(st.focusNext){const t=v.kind==='idle'||v.kind==='game'?null:stage.querySelector('[data-stage-thank],[data-regrade],[data-resume]');try{(t||stage).focus({preventScroll:true});}catch{}}
  else if(keep){try{stage.querySelector(keep)?.focus?.({preventScroll:true});}catch{}}
  st.focusNext=false;
 }
 // 그리기. force: 사용자가 방금 이 무대에서 한 일 때문에 그린다(마우스가 위에 있어도 바꾼다)
 function paint({force=false}={}){
  if(st.dead)return;
  paintList();paintStrip();
  // 감사했다는 표시를 보이는 동안·바뀌는 움직임 동안에는 그대로 둔다(끝나면 다시 그린다)
  if(st.hold||st.swapping)return;
  const {v,fresh}=choose();
  if(!v){lamp();return;}
  const rowKey=v.kind==='gift'?v.row.key:'';
  // 떠 있던 후원이 없어졌다(다른 곳에서 감사함 등): 마우스·초점이 무대에 있으면 바꾸지 않는다 — 나가면 바꾼다
  if(!force&&st.rowKey&&rowKey!==st.rowKey&&stageBusy(stage)){st.pending=true;patch(v,v.kind==='gift'?(Number(v.rest)||0)+1:0);return;}
  const key=keyOf(v),hint=st.hint;st.hint=null;
  if(key===st.key){patch(v);if(fresh){flare();}lamp();return;}
  const calm=still()||!st.key,sameCard=Boolean(rowKey)&&rowKey===st.rowKey,sameKind=v.kind===st.kind&&v.kind!=='gift';
  // 같은 카드(금액·띠만 바뀜)·같은 종류(글만 바뀜)·처음: 움직임 없이 바로
  if(calm||sameCard||sameKind){apply(v,key,'none',0);if(fresh&&!calm)flare();return;}
  if(hint){apply(v,key,v.kind==='gift'?hint.enter:'soft',hint.delay);return;}
  const enter=v.kind!=='gift'?'soft':fresh&&!st.afterThank?'arrive':'next';
  // 후원이 온 순간: 등이 두 번 반짝 → (큰 등이면 윗자리로 올라가 앉음) → 접시 → 쿠키 → 작은 쿠키 셋 → 먼치킨 → 글·단추
  if(enter==='arrive')flare();
  const old=stage.querySelector('.wg-view'),sign=st.kind==='idle'&&st.lit?stage.querySelector('[data-sign]'):null;
  st.swapping=true;
  const then=(ms,hintNext)=>{clearTimeout(st.timer);st.timer=setTimeout(()=>{st.swapping=false;st.hint=hintNext;paint({force:true});},ms);};
  if(enter==='arrive'&&sign){
   try{sign.classList.add('wg-flare');}catch{}
   clearTimeout(st.timer);st.timer=setTimeout(()=>{
    try{
     const seat=document.querySelector('[data-wg-seat]'),a=sign.getBoundingClientRect?.(),t=seat?.getBoundingClientRect?.();
     if(a&&t){sign.style.setProperty('--sx',(t.left+t.width/2-a.left-a.width/2)+'px');sign.style.setProperty('--sy',(t.top+t.height/2-a.top-a.height/2)+'px');}
     sign.classList.remove('wg-flare');sign.classList.add('wg-to-seat');old?.classList.add('wg-fade');
     const bd=body();if(bd?.dataset)bd.dataset.wgLamp='small';
    }catch{}
    then(340,{enter:'arrive',delay:.1});
   },760);
   return;
  }
  try{old?.classList.add('wg-leave');}catch{}
  then(170,{enter,delay:enter==='arrive'?.3:.05});
 }

 // ── 후원 카드 한 번에(one — 봇 프로그램만): 고르기·보내기는 thanks-one.js(홈 후원 감사 카드와 같은 길 — 문구 f/thanks/suggest · 효과음 sounds/thanks · 박제 칸 5초 되돌리기) ──
 const oneCard=one?thanksOne({api:ctx.api,toast:t=>ctx.toast?.(t),escape,refresh:()=>ctx.refresh?.(),render:o=>oneHtml(escape,o)}):null;
 function paintOne(row){if(!oneCard||!row)return;const box=stage.querySelector('[data-one]');if(box)oneCard.paint(box,row,feat('firstboard')?.ask||null);}
 const sendOne=key=>oneCard.send(key);
 const onChange=e=>{oneCard?.change(e);};
 if(one)host.addEventListener('change',onChange);

 const onClick=async e=>{
  const b=e.target?.closest?.('button');if(!b||(typeof host.contains==='function'&&!host.contains(b)))return;
  const d=b.dataset||{};
  if(d.stageList!==undefined){ctx.onList?.();return;}
  // 모두 보기 ›: 게임·이벤트 화면(왼쪽 "콘텐츠"가 여는 곳 — 시작할 수 있는 것이 모두 있다)
  if(d.stageAll!==undefined){void ctx.navigate?.('events');return;}
  // 바로 버튼 판 · 시작 전 점검(2026-12-12 대격변 묶음 3)
  if(d.stageDeck!==undefined){void ctx.navigate?.('quickdeck');return;}
  if(d.stageCheck!==undefined){ctx.openCheck?.();return;}
  // (눌러서 게임을 보는 중에 기다리는 후원이 있으면 — 게임을 내리는 순간 후원이 무대에 오르므로 — 그때도 문제 화면을 크게)
  if(d.stageFix!==undefined){st.forceProblem=st.kind==='gift'||(st.kind==='game'&&st.gv?.waiting>0);st.peek=null;st.focusNext=true;paint({force:true});return;}
  if(d.stageGifts!==undefined){st.forceProblem=false;st.peek=null;st.focusNext=true;paint({force:true});return;}
  // 아래 줄의 진행 중인 게임(눌린 모양): 후원·문제가 무대에 있어도 그 게임을 본다. 누른 때 감사 전이던 후원 모습을 적어 둔다 — 여기 없는 후원이 오면 풀린다.
  if(d.stagePeek!==undefined){
   const rows=st.board&&!st.board.error&&Array.isArray(st.board.features?.thanks?.rows)?st.board.features.thanks.rows:[];
   st.gameKey=String(d.stagePeek);st.forceProblem=false;st.peek=new Set(rows.filter(r=>r&&r.key&&!r.thanked).map(stamp));
   paint({force:true});return;
  }
  if(d.stageOff!==undefined){ctx.toast?.('지금은 시작할 수 없어요.');return;}
  // 바로 시작: 누르는 일은 상황판 듣개가 그대로 한다(두 번 눌러 시작 — 이 듣개는 가로채지 않는다). 여기서는 두 번째 누름(시작)만 적어 둔다 —
  // 그 게임이 진행 중으로 오면 무대에 올린다. 다른 시작 단추를 누르거나 처음 누름(물어보기)이면 지운다.
  if(d.start){st.wantStart=d.armed?String(d.start):'';return;}
  // 하트 게이지·팀전·그 밖의 진행 중: 그 화면 열기(상황판 칸을 눌렀을 때와 같은 곳)
  if(d.stageGo){void ctx.navigate?.(d.stageGo);return;}
  // 초성퀴즈·업다운의 정답·힌트·넘기기·끝내기: 상황판 "진행 중" 칸의 단추와 같은 함수(games-ui.js widgetAct — 같은 엔진 길, 끝내기는 두 번)
  if(d.gmW){const act=pageOf('games')?.module?.widgetAct;if(typeof act==='function')await act(b,feat('games')?.active?.kind,{...wctx(),gameId:feat('games')?.active?.id??null});return;}
  if(d.stageHow!==undefined){st.howOpen=!st.howOpen;st.focusSel='[data-stage-how]';paint({force:true});return;}
  // 후원 카드 한 번에: 다른 문구 · 박제 칸 고르기(한 번 더 누르면 풀림)
  if(oneCard&&oneCard.handle(b))return;
  const send=d.stageSend,key=send||d.stageThank;if(!key)return;
  // 지금 카드의 단추만, 카드가 바뀐 직후가 아닐 때만(두 번 누르기가 다음 후원에 닿지 않게)
  if(st.hold||st.swapping||key!==st.rowKey||Date.now()-st.at<GUARD_MS)return;
  st.hold=key;const started=Date.now();
  stage.dataset.thanked='1';
  let ok=true;
  try{if(send)await sendOne(key);else await ctx.api('f/thanks/check',{key});}catch(err){ok=false;ctx.toast?.(err.message);}
  // 다시 그리게 한다(지금 그린 것의 열쇠를 지운다 — 빈 글이면 '처음'으로 보여 움직임 없이 그리므로 다른 글로)
  const release=()=>{st.hold='';delete stage.dataset.thanked;if(st.dead)return;st.key='~';paint({force:true});};
  if(!ok){release();return;}
  done.add(key);st.afterThank=true;st.focusNext=true;say(send?ONE_TEXT.sent:autoOn===true?AUTO_TEXT.ok:'감사했어요');ctx.refresh?.();
  clearTimeout(st.holdTimer);st.holdTimer=setTimeout(release,Math.max(0,HOLD_MS-(Date.now()-started)));
 };
 host.addEventListener('click',onClick);
 // 마우스·초점이 무대에서 나가면 그동안 미뤄 둔 모습으로 바꾼다
 stage.addEventListener('pointerleave',()=>{if(!st.hold&&st.pending)paint({force:true});});
 stage.addEventListener('focusout',()=>{setTimeout(()=>{if(!st.hold&&st.pending&&!stageBusy(stage))paint({force:true});},0);});
 // 그림을 불러오지 못하면(곤란한 먼치킨 그림은 아직 없을 수 있다) 그 그림을 숨기고, 다음부터는 그림 없이 그린다(error 는 거품이 없어 capture 로 받는다)
 stage.addEventListener('error',e=>{const t=e.target;if(t?.tagName!=='IMG')return;t.hidden=true;const name=/\/mascot\/([a-z0-9-]+)\.webp/.exec(String(t.getAttribute?.('src')||''))?.[1];if(name)missing.add(name);},true);
 let ro=null;
 // 크기 맞추기는 다음 장에 한 번(2026-11-20): 콜백 안에서 곧바로 접시 크기를 바꾸면 무대 크기가 또 바뀌어 "ResizeObserver loop" 화면 오류(NonError · manager.html:0)가 났다
 const fitSoon=()=>{if(st.dead||st.fitFrame)return;try{st.fitFrame=requestAnimationFrame(()=>{st.fitFrame=0;if(!st.dead)fit();});}catch{fit();}};
 try{if(typeof ResizeObserver==='function'){ro=new ResizeObserver(fitSoon);ro.observe(stage);}}catch{}
 // Jua 는 첫 후원 때 처음 불러온다 — ready 는 그 전에 끝나므로, 글꼴이 실제로 들어올 때마다 금액 맞춤을 다시 잰다
 const onFontLoaded=()=>{if(!st.dead)fit();};
 try{document.fonts?.ready?.then(()=>fit());document.fonts?.addEventListener?.('loadingdone',onFontLoaded);}catch{}

 return{
  update(board,problem=null,extra=null){
   if(board!==undefined&&board!==null)st.board=board;
   st.problem=problem||null;
   if(extra&&Array.isArray(extra.starts))st.starts=extra.starts;
   if(extra&&Array.isArray(extra.catalog))st.catalog=extra.catalog;
   paint();
  },
  setActive(on){st.active=on!==false;lamp();if(st.active)fit();},
  // Alt+Enter(keymap 'bot.thanks'): 떠 있는 후원 카드의 주 단추(자동 감사 켜짐 = [확인했어요] · 아니면 [감사 인사 보내기])를 누른 것과 같다 → 눌렀는가
  sendNow(){const b=st.kind==='gift'&&!st.hold&&!st.swapping?stage.querySelector('.wg-primary:is([data-stage-send],[data-stage-thank])'):null;if(!b||b.disabled)return false;b.click();return true;},
  focusList(){try{listBtn.focus({preventScroll:true});}catch{}},
  destroy(){st.dead=true;oneCard?.destroy();try{host.removeEventListener?.('change',onChange);}catch{}clearTimeout(st.timer);clearTimeout(st.holdTimer);clearTimeout(st.tick);try{if(st.fitFrame)cancelAnimationFrame(st.fitFrame);}catch{}st.fitFrame=0;try{ro?.disconnect();}catch{}try{host.removeEventListener?.('click',onClick);}catch{}try{document.fonts?.removeEventListener?.('loadingdone',onFontLoaded);}catch{}const b=body();if(b?.dataset){delete b.dataset.wgLamp;delete b.dataset.wgWarn;}}
 };
}
