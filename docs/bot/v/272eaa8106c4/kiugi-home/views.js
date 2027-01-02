// 키우기 화면의 글 조각. 받은 자료만 그리고, 없는 자료는 지어내지 않아요.
import {tick,esc,fmt,dayText} from './util.js';
import {moonHome} from './moon.js';

export const PLACES=Object.freeze([['home','홈'],['war','방 대항전'],['pets','청취자'],['cmd','명령어'],['set','설정']]);
// 청취자 탭은 시즌 3 동안에만 있다(청취자별 드래곤볼, 복주머니와 세뱃돈).
//  duel(봇·모바일): 방 대항전은 시즌과 상관없이 하니 탭으로 둔다(무무는 놀이에 따로 있다).
export const placesOf=(s,duel=false)=>PLACES.filter(([k])=>k==='war'?duel:k!=='pets'||Boolean(s?.season3));
export const MODES=Object.freeze({dj:'DJ끼리',fan:'청취자끼리'});
const HANDS=[['0','Scissors','가위'],['1','HandFist','바위'],['2','Hand','보']];
const GAME={rps:'가위바위보'};
// 1월 1일부터 응원은 인생게임의 돈(원)으로 한다
const unit=x=>x?.won||x?.unit==='원'?'원':'냥',coin=x=>unit(x)==='원'?'돈':'냥';

// ic = 앱이 준 아이콘 함수
export const btn=(ic,a,text,{icon='',after='',cls='',attrs=''}={})=>`<button type="button" class="${cls}" data-a="${esc(a)}" ${attrs}>${icon?ic(icon):''}${text}${after?ic(after):''}</button>`;
const none=(text,extra='')=>`<div class="none"><p>${text}</p>${extra}</div>`;

export function seasonLine(s){
 if(!s)return '';
 if(s.season3)return `시즌 3 드래곤볼 모으기 · ${s.season3.over?'31일 저녁에 발표해요':'1월 30일까지'}`;
 return s.upcoming?`${s.upcoming.name} 시즌은 ${dayText(s.upcoming.startsAt)}에 시작해요`:'다음 시즌을 준비하고 있어요';
}

// ── 맨 위 알림 한 줄(가장 급한 것 하나) ──
export function noticeView(ic,d){
 const {state:s,battle:b,site,place}=d,line=(text,acts,cls='')=>`<div class="note ${cls}" role="status"><span>${text}</span><span class="r">${acts}</span></div>`;
 if(!s)return '';
 if(s.season3&&!(b?.match&&place!=='war')&&(b?.match||!b?.incoming?.length))return !s.enabled?line('키우기가 꺼져 있어요. 켜면 청취자가 세배하고 드래곤볼을 모아요.',btn(ic,'enable','키우기 켜기',{cls:'sm go'})):place!=='home'&&!s.season3.over&&!s.season3.entered&&(s.season3.joined===false||!s.running)?line('아직 시즌 3에 참가하지 않았어요.',btn(ic,'s3join','참가하기',{cls:'sm go'})):s.season3.problem?line(esc(s.season3.problem),'','warn'):'';
 const c=b?.incoming?.[0];
 if(b?.match&&place!=='war')return line(`<b>${esc(b.match.them)}님 방</b>과 대결하고 있어요.`,btn(ic,'go:war','대결 보기',{cls:'sm go'}));
 if(c&&!b.match){
  const why=!b.running?'봇이 방송에서 일할 때 받을 수 있어요.':b.busy?`${b.busy.title} 중이에요. 끝나면 받을 수 있어요.`:b.local?.phase&&b.local.phase!=='idle'?'상대 찾기를 멈춘 뒤에 받을 수 있어요.':'';
  return line(`<b>${esc(c.from)}님 방</b>이 ${esc(MODES[c.mode]||'')} 대결을 신청했어요. ${why?esc(why):tick(`${fmt(c.left)}초 안에 받아요.`)}`,btn(ic,`answer:${c.id}:1`,'받기',{cls:'sm go',attrs:why||b.pending?'disabled':''})+btn(ic,`answer:${c.id}:0`,'거절',{cls:'sm'}));
 }
 if(site?.state==='error'&&site.conflict)return line(`키우기 이름 <b>${esc(site.name||s.name)}</b>은 다른 방송이 쓰고 있어요. 이름을 바꾸면 키우기.com에 다시 올라가요.`,place==='set'?'':btn(ic,'go:set','이름 바꾸기',{cls:'sm go'}),'warn');
 if(!s.enabled)return line('키우기가 꺼져 있어요.',btn(ic,'enable','키우기 켜기',{cls:'sm go'}));
 return '';
}

// ── 시즌3 홈 ──
export const s3Home=(ic,d)=>moonHome(btn,ic,d);

// ── 쉬는 동안의 홈(시즌이 없을 때) ──
export const restHome=()=>none('다음 시즌을 준비하고 있어요.');

// ── 방 대항전 ──
export function duelBox(ic,d){
 const b=d.battle,mode=d.mode,seg=`<div class="seg" role="group" aria-label="대결 방식">${Object.entries(MODES).map(([k,t])=>btn(ic,'mode:'+k,t,{cls:mode===k?'on':'',attrs:`aria-pressed="${mode===k}"`})).join('')}</div>`;
 const head=x=>`<div class="r b"><h2>${b?.unit==='원'?'방 대항전':'직접 대결'}</h2>${x}</div>`,foot=(x='')=>`<div class="r b"><p class="xs mut">지면 건 ${coin(b)}을 잃어요.</p><span class="r near">${btn(ic,'rules:war','규칙 보기',{cls:'sm bare'})}${x}</span></div>`;
 if(!b)return head('')+none('불러오고 있어요.');
 if(!b.available)return head('')+none('직접 대결은 봇 프로그램에서 할 수 있어요.');
 if(b.blocked)return head('')+none('운영자가 이 방의 직접 대결을 막아 두었어요. 문의하기로 물어봐 주세요.');
 const rest=b.running||!d.rest?'':`<div class="note flat"><span>${esc(d.rest.text)}</span>${d.rest.resume?btn(ic,'resume','봇 다시 켜기',{cls:'sm'}):''}</div>`;
 if(!b.joined)return head('')+`<div class="none g"><p>참가하면 방송 중인 다른 방에 <b>${esc(b.name||'우리')}님 방</b>으로 보여요.<br>서로 신청하고 ${coin(b)}을 걸고 겨뤄요.</p>${btn(ic,'duel:join','직접 대결 참가하기',{cls:'go',attrs:!b.running||b.pending?'disabled':''})}</div>${rest}${foot()}`;
 const l=b.local||{};
 if(l.phase==='finding'||l.phase==='challenging')return head('')+`<div class="none g"><div class="num">${tick(`${fmt(l.left)}초`)}</div><p>${l.phase==='finding'?`${esc(MODES[l.mode]||'')} 겨룰 방을 찾고 있어요.`:`${esc(l.to||'상대')}님 방의 답을 기다려요.`}</p>${btn(ic,'duel:cancel',l.phase==='finding'?'찾기 멈추기':'신청 거두기')}</div>${foot()}`;
 const why=!b.running?'':!b.kiugi?'키우기를 켜야 냥을 걸 수 있어요.':b.busy?`${b.busy.title} 중이에요. 끝나면 할 수 있어요.`:b.others||(b.unit==='원'&&b.cheer===false&&mode==='fan'?'인생게임을 켜야 돈을 걸 수 있어요.':''),off=!b.canPlay||why||b.pending?'disabled':'';
 const rooms=b.rooms?.list||[];
 const list=!b.running?`<div class="g">${rest}</div>`:rooms.length?`<ul class="rows scroll g">${rooms.map(r=>`<li><div class="cut"><b>${esc(r.name)}님 방</b><div class="xs mut">${r.busy?'대결 중':r.waiting?`${esc(MODES[r.waiting]||'')} 상대를 찾는 중`:'방송 중'}${r.today?` · 오늘 ${fmt(r.today)}번 겨룸`:''}${b.war&&!r.war?' · 가위바위보만':''}</div></div>${btn(ic,'duel:ask:'+r.rid,r.full?'내일 다시':'신청',{cls:'sm end',attrs:off||r.busy||r.full?'disabled':''})}</li>`).join('')}</ul>`:none('지금 방송 중인 다른 방이 없어요.');
 return head(seg)+(why?`<p class="s lose">${esc(why)}</p>`:'')+btn(ic,'duel:find','아무 방이나 찾기',{icon:'Shuffle',cls:'go',attrs:off})+list+foot(d.armed(ic,'duel:leave','참가 취소','한 번 더 누르면 취소해요','sm bare'));
}
// 지금 대결의 남은 초와 할 일 한 줄
export function matchNow(m){
 if(m.cheer===false&&['betting','call','locked'].includes(m.phase))return {sec:m.betLeft??m.callLeft??null,sub:'대결 준비 중',title:'상대 방을 기다려요',hint:'이번 판은 더 걸 수 없어요'};
 const dj=m.mode==='dj',who=m.rep?`${m.rep.nickname}님이 `:'';
 switch(m.phase){
  case 'betting':return {sec:m.betLeft,sub:'응원 받는 중',title:'우리 방을 응원해 주세요',hint:unit(m)==='원'?'청취자가 채팅에 !응원 1000 처럼 돈을 걸어요':'청취자가 채팅에 !응원 100 처럼 냥을 걸어요'};
  case 'locked':return {sec:null,sub:`건 ${coin(m)} 확인 중`,title:m.stake==null?'상대 방을 기다려요':'곧 손을 내요',hint:`많이 건 쪽은 넘친 ${coin(m)}을 돌려받아요`};
  case 'call':return {sec:m.callLeft,sub:'안에 정해요',title:`상대 방보다 ${fmt(Math.max(0,(m.themPot||0)-(m.pot||0)))}${unit(m)} 적어요`,hint:m.canFold?'더 걸려면 채팅에 !응원, 그대로 겨루려면 아래를 눌러요':m.folder?`${m.folder}이 !다이 를 치면 그대로 겨뤄요`:'더 걸려면 채팅에 !응원'};
  case 'wait':return {sec:null,sub:'상대 방 차례',title:'상대 방이 더 걸지 고민하고 있어요',hint:'잠시만 기다려 주세요'};
  case 'hand':return {sec:m.handLeft,sub:'안에 골라요',title:m.thrown?'냈어요. 상대 방을 기다려요':dj?'무엇을 낼까요?':`${who}낼 차례예요`,hint:dj?'채팅에 !가위 !바위 !보 를 쳐도 돼요':'대표가 채팅에 !가위 !바위 !보 를 쳐요'};
  default:return {sec:null,sub:'결과 확인 중',title:'결과를 알리는 중이에요',hint:''};
 }
}
export function duelScene(ic,d){
 const m=d.battle.match,x=matchNow(m);
 const pot=(t,v)=>v==null?'<p>&nbsp;</p>':`<p>${tick(`${t} ${fmt(v)}${unit(m)}`)}</p>`;
 return `<div class="shade"></div><div class="stopper">${d.armed(ic,'duel:stop','대결 그만두기','한 번 더 누르면 그만둬요','sm')}</div><div class="vs"><div><h2 class="cut">${esc(d.battle.name||'우리')}님 방</h2>${pot('우리 방',m.pot)}</div><div><div class="big">${tick(x.sec==null?'대결':`${fmt(x.sec)}초`)}</div><p>${tick(esc(x.sub))}</p></div><div><h2 class="cut">${esc(m.them)}님 방</h2>${pot('상대 방',m.themPot)}</div></div>`;
}
// 그만두기·거두기는 지금 보고 있는 그 판이라고 함께 보낸다(그사이 다른 판이 되었으면 엔진이 막는다)
export function cancelBody(b){const t=b?.match||b?.local;return t?{mode:t.mode,match:t.id}:{};}
export function duelHands(ic,d){
 const m=d.battle.match,x=matchNow(m),wait=d.battle.pending;
 const tags=[MODES[m.mode],GAME[m.game]||'',m.stake!=null?`${fmt(m.stake)}${unit(m)}씩 걸었어요`:'',m.round>1?`${m.round}번째 판`:''].filter(Boolean).join(' · ');
 const head=`<div class="r b wrap duelhead"><h2>${tick(esc(x.title))}</h2><span class="s mut">${tick(esc(x.hint).replace(/!(?=[가-힣])/g,'!\u2060'))}</span></div>`;
 let body='';
 if(m.mode==='dj'&&m.phase==='hand')body=`<div class="hands">${HANDS.map(([v,i,t])=>btn(ic,'hand:'+v,t,{icon:i,attrs:m.canThrow&&!wait?'':'disabled'})).join('')}</div>`;
 else if(m.canFold)body=btn(ic,'fold','더 걸지 않고 그대로 겨루기',{cls:'go',attrs:wait?'disabled':''});
 else body='<p class="mut">지금은 누를 것이 없어요. 차례가 되면 여기에 단추가 나와요.</p>';
 return head+body+`<p class="xs mut tags">${esc(tags)}</p>`;
}

// ── 시즌3 청취자별 가진 것 ──
export function walletList(ic,d){
 const w=d.wallets,q=String(d.q||'').toLowerCase(),rows=(w?.rows||[]).filter(p=>p.nickname.toLowerCase().includes(q));
 if(!w||w.busy)return none('불러오고 있어요.');
 if(!w.rows.length)return none(w.error?esc(w.error):'아직 세배한 청취자가 없어요.<br>청취자가 !세배 를 치면 여기에 나와요.');
 if(!rows.length)return none('찾는 청취자가 없어요.');
 return (w.error?`<p class="s lose wait3">${esc(w.error)}</p>`:'')+`<ul>${rows.map(p=>`<li><b class="cut">${esc(p.nickname)}</b><span>${fmt(p.balls)}개</span><span>${fmt(p.bags)}개</span><span>${fmt(p.gold)}개</span><b>${fmt(p.money)}원</b></li>`).join('')}</ul>`;
}

// ── 명령어 ──
export function commandGroups(s){
 if(s?.season3){
  const all=Object.fromEntries(s.season3.commands.map(c=>[c.name,c.preview])),group=(t,names,rule)=>[t,names.filter(n=>all[n]).map(n=>[n,all[n]]),rule];
  return [group('DJ가 처음 한 번',['!시즌3참가']),group('복주머니 받기',['!세배','!소원','!아이템']),group('복주머니 열기',['!복주머니','!황금구매','!황금복주머니']),group('폭탄 고스톱',['!키우기','!고','!스톱'],'s3')].filter(([,rows])=>rows.length);
 }
 return [['키우기.com 아이디',[['!아이디 밤톨','아이디를 만들어요.'],['!아이디변경 별','아이디를 바꿔요.'],['!아이디 삭제','아이디를 지워요.']]],
  ['방 대항전을 할 때',[['!응원 1000','우리 방에 돈을 걸어요.'],['!가위','손을 내요. !바위 !보 도 있어요.'],['!다이','더 걸지 않고 그대로 겨뤄요.']],'war'],
  ['DJ만 써요',[['!수락','온 대결 신청을 받아요.'],['!거절','온 대결 신청을 거절해요.']]]];
}
export function cmdView(ic,d){
 return commandGroups(d.state).map(([t,rows,rule])=>`<section class="box"><div class="r b"><h2>${t}</h2>${rule?btn(ic,'rules:'+rule,'규칙 보기',{cls:'sm bare rulebtn'}):''}</div><ul class="rows">${rows.map(([c,x])=>`<li><code>${esc(c)}</code><p>${esc(x)}</p>${btn(ic,'copy:'+c,'',{icon:'Copy',cls:'sm bare',attrs:`aria-label="${esc(c)} 복사"`})}</li>`).join('')}</ul></section>`).join('');
}
export function rulesView(kind,d){
 const r=d.battle?.rules||{};
 const list=x=>`<ul class="rules">${x.map(t=>`<li>${t}</li>`).join('')}</ul>`;
 if(kind==='s3')return ['폭탄 고스톱 규칙',list([
  '방송 30분마다 우리 방에 폭탄이 와요. 우리 방에서만 하고 다른 방으로 넘어가지 않아요.',
  '!고 또는 !스톱으로 투표해요. 첫 투표는 2분, 다음 투표부터는 1분이에요.',
  '표가 같으면 DJ가 10초 안에 골라요. 고르지 않거나 표가 없으면 스톱이에요.',
  '<b>!고</b>에 성공하면 드래곤볼이 1개 쌓이고 바로 다음 투표가 열려요. 터질 확률은 처음에 10%이고, 성공할 때마다 10%씩 올라요.',
  '폭탄이 터지면 쌓인 드래곤볼을 모두 잃고 우리 방 드래곤볼도 2개 줄어요. 0개 밑으로는 내려가지 않아요.',
  '<b>!스톱</b>을 하면 쌓인 드래곤볼을 모두 받고 끝나요. 잃는 것은 없어요.',
  '어느 쪽이든 세뱃돈은 그대로예요.'])];
 return ['방 대항전 규칙',list([
  `신청한 방끼리 겨뤄요. ${fmt(r.betSec||60)}초 동안 청취자와 DJ가 !응원 1000 처럼 인생게임 돈을 걸어요. ${fmt(r.min||10)}원부터 걸 수 있고, 한 판에 자기 직급의 !일 20번어치까지 걸어요. 무료 방은 응원 없이 DJ끼리만 겨뤄요.`,
  '!올인 은 걸 수 있는 만큼 모두 걸어요. 인생게임을 켜 두어야 걸 수 있어요.',
  `두 방이 건 돈이 다르면 적은 방이 ${fmt(r.callSec||20)}초 동안 더 걸지 정해요. !다이 를 치면 그대로 겨뤄요. 넘친 돈은 끝나면 돌려받아요.`,
  'DJ끼리는 DJ가 손을 내고, 청취자끼리는 돈을 가장 많이 건 사람이 대표로 내요.',
  `${fmt(r.handSec||30)}초 안에 내지 않으면 아무 손이나 나가요. 비기면 ${fmt(r.rounds||3)}번까지 다시 해요.`,
  '이긴 방은 진 방의 돈을 건 만큼 나눠 가져요. 비기거나 그만두면 모두 돌려받아요.',
  '다른 방에는 방송 이름, 건 돈의 합계, 낸 손만 보내요. 청취자 닉네임은 보내지 않아요.'])];
}

// ── 설정 ──
const sw=(a,title,sub,on)=>`<div class="line"><div><b>${title}</b><div class="s mut">${sub}</div></div><button type="button" class="sw ${on?'on':''}" role="switch" aria-checked="${!!on}" aria-label="${title}" data-a="${a}"></button></div>`;
export function setBasic(ic,d){
 if(d.state.season3)return `<h2>기본</h2>${sw('enable','키우기 쓰기','꺼도 기록은 그대로예요.',d.state.enabled)}<div class="line"><div><b>시즌 3 안내</b><div class="s mut">시작할 때 뜨는 안내 창이에요.</div></div>${btn(ic,'s3guide','다시 보기',{cls:'sm'})}</div>`;
 return `<h2>기본</h2>${sw('enable','키우기 쓰기','꺼도 기록은 그대로예요.',d.state.enabled)}`;
}
export function setBow(ic,d){
 const b=d.state.season3?.bow;
 return b?sw('bow','!세배 받기','끄면 !세배에 답하지 않고 명령어 목록에서도 빠져요.',b.enabled):'';
}
export function setSite(ic,d){
 if(d.state.season3)return `<h2>키우기.com</h2><div class="line"><div><b>시즌 3 드래곤볼 모으기</b><div class="s mut">순위와 청취자가 남긴 소원이 나와요.</div></div>${btn(ic,'site','열기',{icon:'ExternalLink',cls:'sm'})}</div><p class="s mut">소원을 남긴 청취자는 스푼 닉네임도 함께 보여요.</p>`;
 return `<h2>키우기.com</h2><div class="line"><div><b>${esc(seasonLine(d.state))}</b></div>${btn(ic,'site','열기',{icon:'ExternalLink',cls:'sm'})}</div>`;
}
export function setWords(ic,d){
 const w=d.state.settings?.fanpage?.bannedWords||[];
 return w.length?w.map((x,i)=>btn(ic,'wordout:'+i,`${esc(x)} ✕`,{attrs:`aria-label="${esc(x)} 빼기"`})).join(''):'<span class="s mut">직접 넣은 말이 없어요.</span>';
}
