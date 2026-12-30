// 키우기 화면의 글 조각. 받은 자료만 그리고, 없는 자료는 지어내지 않아요.
import {fanpageStatusView,fightSiteText} from '../kiugi-ui.js';
import {tick,esc,fmt,TYPES,CHAIN,typeTag,clockText,whenText,dayText,dayKey,leftText,pctText,signPct,monImg,monBox,monName,bossOf,bossArt,chatParts} from './util.js';
import {moonHome} from './moon.js';
import {todayLand,mapNews} from './map.js';

export const PLACES=Object.freeze([['home','홈'],['boss','보스 토벌'],['war','영지전'],['land','영토 지도'],['pets','몬스터'],['log','기록'],['cmd','명령어'],['set','설정']]);
// 시즌3(1월)에는 쉬는 시즌2 탭을 접어 둔다. 기록은 그대로 남아 있다.
//  몬스터 자리에는 청취자별 드래곤볼, 복주머니와 세뱃돈이 나온다.
//  duel(봇·모바일): 방 대항전은 시즌과 상관없이 하니 영지전 자리에 남겨 둔다(무무는 놀이에 따로 있다).
export const placesOf=(s,duel=false)=>s?.season3?PLACES.filter(([k])=>['home','pets','cmd','set'].includes(k)||duel&&k==='war').map(([k,t])=>[k,k==='pets'?'청취자':k==='war'?'방 대항전':t]):PLACES;
export const MODES=Object.freeze({dj:'DJ끼리',fan:'청취자끼리'});
const HANDS=[['0','Scissors','가위'],['1','HandFist','바위'],['2','Hand','보']];
const hand=h=>HANDS[Number(h)]?.[2]||'?';
const BUFF={1:'영웅 출현',2:'삼위일체',3:'삼위일체',4:'오성진',5:'오성진',6:'북두칠성',7:'북두칠성',8:'십시일반',9:'십시일반'};
const RES={win:'성공',lose:'실패',fled:'지나감'},VS={win:'이김',lose:'짐',draw:'비김',cancel:'그만둠'};
const tone=r=>r==='win'?'win':r==='lose'?'lose':'mut';
const GAME={rps:'가위바위보',one:'하나빼기',mon:'몬스터 대전'};
// 1월 1일부터 응원은 인생게임의 돈(원)으로 한다
const unit=x=>x?.won||x?.unit==='원'?'원':'냥',coin=x=>unit(x)==='원'?'돈':'냥';
const minutes=s=>s>=60&&s%60===0?`${fmt(s/60)}분`:`${fmt(s)}초`;

// ic = 앱이 준 아이콘 함수
export const btn=(ic,a,text,{icon='',after='',cls='',attrs=''}={})=>`<button type="button" class="${cls}" data-a="${esc(a)}" ${attrs}>${icon?ic(icon):''}${text}${after?ic(after):''}</button>`;
const more=(ic,a,text)=>btn(ic,a,text,{after:'ChevronRight',cls:'sm bare'});
const none=(text,extra='')=>`<div class="none"><p>${text}</p>${extra}</div>`;

export function seasonLine(s){
 if(!s)return '';
 if(s.season3)return `시즌 3 드래곤볼 모으기 · ${s.season3.over?'31일 저녁에 발표해요':'1월 30일까지'}`;
 if(s.paused||!s.season)return s.upcoming?`${s.upcoming.name} 시즌은 ${dayText(s.upcoming.startsAt)}에 시작해요`:'다음 시즌을 준비하고 있어요';
 const no=/^s(\d+)$/.exec(s.season.id||'')?.[1],end=s.season.extended?'다음 시즌 전까지':`${dayText(s.season.endsAt-1)}까지`;
 return `${no?`시즌 ${no} `:''}${s.season.name} · ${end}`;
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
 if(!s.enabled)return line('키우기가 꺼져 있어요. 켜면 청취자가 산책하고 보스가 나와요.',btn(ic,'enable','키우기 켜기',{cls:'sm go'}));
 if(place==='boss'&&fightSiteText(site?.fight))return line(`보스전 생중계를 키우기.com에 올리지 못했어요. ${site.fight.stopped===true?'다음 보스부터 다시 올려요.':'잠시 뒤에 다시 올려요.'}`,'','warn');
 const m=s.map||{};
 if(!s.paused&&m.on&&!m.closed&&m.answer!=='join')return line('영토 지도에 참가하면 보스를 잡을 때 땅이 넓어지고 자동 영지전도 열려요. 지도에는 방송 이름과 땅 크기만 보여요.',
  btn(ic,'map:join','참가하기',{cls:'sm go'})+(m.ask?btn(ic,'map:later','나중에',{cls:'sm'}):''));
 if(m.answer==='join'&&m.error)return line(esc(m.error),'','warn');
 return '';
}

// ── 시즌3 홈 ──
export const s3Home=(ic,d)=>moonHome(btn,ic,d);

// ── 홈 ──
export function sceneHome(ic,d){
 const {state:s,people,now}=d,b=s.boss||{},live=s.running,cat=s.catalog;
 const at=b.next?.at,left=at?at-now:0;
 const say=s.paused?['시즌 준비 중','곧 다시 만나요',esc(seasonLine(s))]
  :!s.enabled?['키우기 꺼짐','잠시 쉬는 중','켜면 다시 보스가 나와요.']
  :b.open?[b.open.phase==='join'?'보스가 나왔어요':'보스와 싸우는 중',esc(b.open.boss?.name||'보스'),b.open.phase==='join'?tick(`참전 ${fmt(b.open.joined)}명. 채팅에 !참전 을 치면 돼요.`):'지금 싸움을 볼 수 있어요.']
  :at?['다음 보스까지',tick(left>0?leftText(left):'곧 나와요'),`${esc(clockText(at))}에 나와요.`]
  :live?['보스 토벌','시간 맞추는 중','다음 보스 시간을 확인하고 있어요.']
  :['방송 전','오늘도 준비 끝',`방송을 켜면 ${fmt(b.rules?.firstMin??30)}분 뒤 첫 보스가 나와요.`];
 const top=(people?.rows||[]).filter(p=>p.lead).slice(0,3);
 const spots=top.length===1?[66]:top.length===2?[55,80]:[45,66,87];
 const go=!live&&!b.open?btn(ic,'go:war','대표팀 고르기',{after:'ArrowRight',cls:'act'}):btn(ic,'go:boss','보스 화면 보기',{after:'ArrowRight',cls:'act'});
 return `<div class="veil"></div><div class="say"><b>${say[0]}</b><div class="big">${say[1]}</div><p>${say[2]}</p></div>${top.map((p,i)=>`<span class="hero" style="left:${spots[i]}%">${monImg(cat,p.lead,{alt:monName(cat,p.lead)})}<span class="nm">${esc(p.nickname)}</span></span>`).join('')}${go}`;
}
export function doHome(ic,d){
 const {state:s,battle:b,auto}=d;
 const copy=(title,sub,cls='')=>btn(ic,'copysite',`<span>${title}<small>${sub}</small></span>`,{icon:'Copy',cls});
 const picked=(auto?.team||[]).filter(x=>x.picked).length,size=auto?.size||5;
 if(!s.running){
  const team=!auto?.monsters?.length?'청취자가 몬스터를 만나면 고를 수 있어요':picked>=size?`${size}마리를 모두 골랐어요`:picked?`${picked}마리 골랐어요. ${size-picked}마리 더 고를 수 있어요`:'고르지 않으면 센 몬스터가 나가요';
  return `<h2>방송 전에 해 두기</h2>${copy('공지에 넣을 주소 복사','청취자가 지도와 몬스터를 봐요','go')}${btn(ic,'go:war',`<span>영지전 대표팀 정하기<small>${team}</small></span>`,{icon:'Swords'})}${btn(ic,'go:cmd','<span>청취자 명령어 보기<small>처음 온 청취자에게는 !산책</small></span>',{icon:'MessageCircle'})}`;
 }
 const rooms=(b?.rooms?.list||[]).filter(r=>!r.busy&&!r.full).length;
 const duel=!b?.joined?'참가하면 다른 방과 겨룰 수 있어요':rooms?`방송 중인 방 ${fmt(rooms)}곳`:'직접 대결할 방을 찾아요';
 const next=auto?.map?.on&&!auto.map.joined?'지도에 참가하면 열려요':!auto?.monsters?.length?'청취자가 몬스터를 만나면 고를 수 있어요':auto?.nextMin!=null?`${fmt(auto.nextMin)}분 뒤 자동 영지전에 나가요`:'자동 영지전에 나갈 몬스터예요';
 return `<h2>지금 하기</h2>${btn(ic,'go:war',`<span>영지전 상대 찾기<small>${tick(duel)}</small></span>`,{icon:'Swords',cls:'go'})}${btn(ic,'go:war',`<span>대표팀 고르기<small>${tick(next)}</small></span>`,{icon:'Users'})}${copy('키우기.com 주소 복사','방송 공지에 붙여 넣어요')}`;
}
export function landHome(ic,d){
 const m=d.state.map||{},pct=d.mine?.pct??m.pct,today=todayLand(d.mine);
 return m.answer!=='join'?'<span class="s mut">아직 지도에 참가하지 않았어요</span>'
  :Number.isFinite(pct)?`<span class="num">${pctText(pct)}</span><span class="s ${today?.tone||'mut'}">${today?.short||''}</span>`:`<span class="s mut">${m.joined?'땅 크기를 확인하고 있어요':'지도에 참가하는 중이에요'}</span>`;
}
const mark=list=>`${list.filter(x=>x==='win').length}승 ${list.filter(x=>x==='lose').length}패`;
// 방송 전: 3시간 넘게 비지 않고 이어진 마지막 기록들을 지난 방송으로 본다
export function lastRun(times,gapMs=3*3600000){
 const t=times.map(Number).filter(x=>x>0).sort((a,b)=>b-a);if(!t.length)return null;
 let from=t[0];for(const x of t){if(from-x>gapMs)break;from=x;}
 return from;
}
export function todayHome(ic,d){
 const {state:s,auto,now}=d,today=dayKey(now),log=s.boss?.log||[],from=s.running?null:lastRun([...log,...(auto?.log||[])].map(x=>x.at));
 const inRun=x=>from?x.at>=from:dayKey(x.at)===today,mine=log.filter(x=>inRun(x)&&x.result!=='fled'),won=mine.filter(x=>x.result==='win').length;
 // 엔진은 최근 다섯 번만 알려 준다. 다섯 번이 모두 오늘이면 더 있을 수 있어 "최근"이라고 적는다.
 const full=log.length>=5&&inRun(log.at(-1));
 const boss=!mine.length?'아직 없어요':full?`최근 ${mine.length}번 중 ${won}번 성공`:`${won}번 성공`;
 const duel=(auto?.log||[]).filter(inRun).map(x=>x.result);
 const every=auto?.everyMin&&auto.everyMin!==60?`${fmt(auto.everyMin)}분`:'1시간',soon=s.running&&auto?.nextMin!=null;
 const next=auto?.map?.on&&!auto.map.joined?'지도 참가 뒤':soon?`${fmt(auto.nextMin)}분`:`방송 중 ${every}마다`;
 return `<div class="r b"><h2>${from?'지난 방송':'오늘 방송'}</h2>${more(ic,'go:log','기록 보기')}</div><ul class="rows g fill"><li><span>보스 토벌</span><b class="end">${boss}</b></li><li><span>자동 영지전</span><b class="end">${duel.length?mark(duel):'아직 없어요'}</b></li><li><span>${soon?'다음 영지전까지':'다음 영지전'}</span><b class="end">${tick(next)}</b></li><li><span>몬스터 키우는 청취자</span><b class="end">${fmt(s.stats?.active)}명</b></li></ul>`;
}
export function strongHome(ic,d){
 const cat=d.state.catalog,rows=(d.people?.rows||[]).filter(p=>p.lead).slice(0,4);
 return `<div class="r b"><h2>힘이 센 몬스터</h2>${more(ic,'go:pets','모두 보기')}</div>${rows.length?`<ul class="rows g scroll tight">${rows.map(p=>`<li>${monBox(cat,p.lead)}<div class="cut"><b>${esc(p.nickname)}</b><div class="xs mut">${esc(monName(cat,p.lead))}</div></div><b class="end">Lv. ${fmt(p.lead.lv)}</b></li>`).join('')}</ul>`:none(d.people?'아직 몬스터가 없어요.<br>청취자가 !산책 을 치면 만나요.':'불러오고 있어요.')}`;
}

// ── 보스 ──
export function idleBoss(ic,d){
 const {state:s,people,now}=d,b=s.boss||{},at=b.next?.at,cat=s.catalog;
 const [top,sub]=s.paused||!b.on?['지금은 보스가 없어요',esc(seasonLine(s))]:!s.enabled?['키우기가 꺼져 있어요','키우기를 켜면 보스가 나와요.']
  :b.open?[`${esc(b.open.boss?.name||'보스')} ${b.open.phase==='join'?'등장':'토벌 중'}`,tick(`참전 ${fmt(b.open.joined)}명`)]
  :at?[tick(at>now?`다음 보스까지 ${leftText(at-now)}`:'보스가 곧 나와요'),`${esc(clockText(at))}에 나오면 여기에서 바로 볼 수 있어요.`]
  :s.running?['다음 보스 시간을 확인하고 있어요','잠시만 기다려 주세요.']:['방송을 켜면 보스가 나와요',`방송 시작 ${fmt(b.rules?.firstMin??30)}분 뒤부터 ${fmt(b.rules?.everyMin??30)}분마다 나와요.`];
 const team=(people?.rows||[]).filter(p=>p.lead).slice(0,5),spots=[[14,11],[30,25],[47,11],[64,25],[81,11]],shift=(5-team.length)*8;
 return `<div class="veil"></div><div class="say"><b class="mid">${top}</b><div>${sub}</div></div>${team.map((p,i)=>`<span class="hero small" style="left:${spots[i][0]+shift}%;bottom:${spots[i][1]}%">${monImg(cat,p.lead)}<span class="nm">${esc(p.nickname)}</span></span>`).join('')}`;
}
export function relayView(ic,d){
 const b=d.state.boss||{},cur=Number(b.relay)||3,levels=[...(b.levels||[])].sort((x,y)=>x.level-y.level),p=d.preview,l=levels.find(x=>x.level===cur);
 if(!levels.length)return `<h2>채팅 중계</h2>${none('시즌이 시작되면 중계를 고를 수 있어요.')}`;
 const talk=!p?none(d.previewError?esc(d.previewError):'미리 보기를 불러오고 있어요.',d.previewError?btn(ic,'preview','다시 보기',{cls:'sm'}):'')
  :[...chatParts(p.intro),...(p.lines||[]).flatMap(chatParts),(p.result||[]).join('\n'),...(p.share||[]).flatMap(chatParts)].filter(Boolean).map(t=>`<p>${esc(t)}</p>`).join('');
 return `<h2>채팅 중계</h2><p class="s mut">누르면 바로 바뀌어요. 싸움 결과는 같아요.</p><div class="lv" role="group" aria-label="채팅 중계 단계">${levels.map(x=>`<button type="button" data-a="relay:${x.level}" class="${x.level===cur?'on':''}" aria-pressed="${x.level===cur}"><b>${x.level}단계</b><span class="xs ${x.level===3?'':'mut'}">${x.level===3?'추천':`${fmt(x.lines)}줄`}</span></button>`).join('')}</div><div class="r b lvname"><b>${esc(l?.name||'')}</b><span class="s mut">한 판에 최대 ${fmt(l?.lines)}줄</span></div><div class="chat g scroll" tabindex="0" role="group" aria-label="${cur}단계 미리 보기">${talk}</div>`;
}
export function todayBoss(ic,d){
 const b=d.state.boss||{},R=b.rules||{},joined=d.state.map?.answer==='join'&&!d.state.map?.closed;
 const next=d.state.paused?'다음 시즌에':b.open?'지금 나왔어요':b.next?.at?esc(whenText(b.next.at,d.now)):d.state.running?'확인 중':`방송 ${fmt(R.firstMin??30)}분 뒤`;
 return `<h2>오늘 보스</h2><ul class="rows g fill"><li>다음 보스<b class="end">${next}</b></li><li>이기면<b class="end">경험치 +${fmt(R.winExp)}${joined?' · 땅 넓어짐':''}</b></li><li>지면<b class="end">경험치 +${fmt(R.loseExp)}</b></li></ul>`;
}
export function recentBoss(ic,d){
 const cat=d.state.catalog,log=(d.state.boss?.log||[]).slice(0,3);
 return `<div class="r b"><h2>최근 보스</h2>${more(ic,'go:log','모두 보기')}</div>${log.length?`<ul class="rows g scroll tight">${log.map(x=>`<li><span class="mon">${bossArt(cat,x.boss)?`<img src="${bossArt(cat,x.boss)}" alt="">`:''}</span><div class="cut"><b>${esc(bossOf(cat,x.boss)?.name||'보스')}</b><div class="xs mut">${esc(whenText(x.at,d.now))}</div></div><b class="end ${tone(x.result)}">${RES[x.result]||''}</b></li>`).join('')}</ul>`:none('아직 만난 보스가 없어요.')}`;
}

// ── 영지전 ──
// 고른 순서대로 놓고 빈칸은 앞쪽(센) 몬스터로 채운다(엔진 자동 영지전과 같은 규칙)
export function teamSlots(auto,picks){
 const mons=auto?.monsters||[],size=auto?.size||5,by=new Map(mons.map(m=>[m.key,m]));
 const out=picks.map(k=>by.get(k)).filter(Boolean).slice(0,size).map(m=>({...m,auto:false})),used=new Set(out.map(m=>m.key));
 for(const m of mons){if(out.length>=size)break;if(!used.has(m.key))out.push({...m,auto:true});}
 return out;
}
export function teamView(ic,d){
 const {auto:a,state:s,picks}=d,cat=s.catalog;
 const head=(sub,b='')=>`<div class="r wrap"><h2>자동 영지전 대표팀</h2><span class="s mut">${tick(sub)}</span>${b}</div>`;
 if(!a)return head('불러오고 있어요.');
 if(!a.war)return head('이번 시즌에는 자동 영지전이 없어요.');
 const needMap=a.map?.on===true&&a.map.joined!==true&&a.map.closed!==true;
 const when=needMap?'지도에 참가하면 열려요.':a.map?.closed?'이번 시즌 영지전은 끝났어요.':!a.kiugi?'키우기를 켜면 저절로 참가해요.':!a.running?'방송 중 1시간마다 저절로 열려요. 져도 잃는 건 없어요.':a.nextMin!=null?`다음 판까지 ${fmt(a.nextMin)}분. 져도 잃는 건 없어요.`:'곧 열려요. 져도 잃는 건 없어요.';
 const slots=teamSlots(a,picks),size=a.size||5;
 if(!slots.length)return head(when)+none('대표팀에 넣을 몬스터가 아직 없어요. 청취자가 !산책 을 치면 몬스터를 만나요.');
 return head(when,btn(ic,'team:reset','센 순서로 채우기',{cls:'sm end',attrs:picks.length?'':'disabled'}))+`<div class="slots">${Array.from({length:size},(_,i)=>{
  const m=slots[i];
  if(!m)return `<div class="slot auto empty"><em>${i+1}</em><span class="xs mut">${(i%slots.length)+1}번 몬스터가<br>다시 나가요</span></div>`;
  return `<div class="slot ${m.auto?'auto':''}"><em>${i+1}</em>${m.auto?'':btn(ic,'team:out:'+m.key,'✕',{cls:'x bare',attrs:`aria-label="${esc(monName(cat,m))} 빼기"`})}${monImg(cat,m)}<div class="cut"><b>${esc(monName(cat,m))}</b> Lv. ${fmt(m.lv)}</div><div class="xs mut cut">${m.auto?'자동으로 나가요':esc(m.nickname||'청취자')}</div></div>`;}).join('')}</div>`;
}
export function chipsView(ic,d){
 const all=d.auto?.monsters||[];
 return [['all','전체'],...Object.entries(TYPES).map(([k,v])=>[k,v[0]])].map(([k,t])=>btn(ic,'filter:'+k,`${t} ${fmt(k==='all'?all.length:all.filter(m=>m.type===k).length)}`,{cls:d.filter===k?'on':'',attrs:`aria-pressed="${d.filter===k}"`})).join('');
}
export function pickView(ic,d){
 const all=(d.auto?.monsters||[]).filter(m=>d.filter==='all'||m.type===d.filter),list=all.slice(0,d.pickMax),cat=d.state.catalog;
 if(!list.length)return `<li class="wide">${none(d.auto?'이 속성 몬스터는 아직 없어요.':'불러오고 있어요.')}</li>`;
 return list.map(m=>{const at=d.picks.indexOf(m.key);return `<li>${monBox(cat,m)}<div class="cut"><b>${esc(monName(cat,m))}</b> <span class="s">Lv. ${fmt(m.lv)}</span><div class="xs mut cut">${esc(m.nickname||'청취자')}</div></div>${btn(ic,(at>=0?'team:out:':'team:in:')+m.key,at>=0?`${at+1}번 빼기`:'넣기',{cls:'sm'})}</li>`;}).join('')
  +(all.length>list.length?`<li class="wide">${btn(ic,'pickmore',`${fmt(all.length-list.length)}마리 더 보기`,{cls:'sm'})}</li>`:'');
}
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
  case 'two':return {sec:m.handLeft,sub:'안에 골라요',title:m.thrown?'두 손을 냈어요. 상대 방을 기다려요':dj?'손 두 개를 골라요':`${who}두 손을 낼 차례예요`,hint:'채팅에 !가위 바위 처럼 쳐도 돼요'};
  case 'drop':return {sec:m.handLeft,sub:'안에 골라요',title:m.thrown?'뺐어요. 상대 방을 기다려요':dj?'어떤 손을 뺄까요?':`${who}뺄 손을 고를 차례예요`,hint:`우리 ${(m.two||[]).map(hand).join(', ')} · 상대 ${(m.theirTwo||[]).map(hand).join(', ')}`};
  case 'mon':{const o=m.mon||{};return {sec:o.left??null,sub:o.left==null?'상대 방을 기다려요':'안에 정해요',title:o.step==='pick'?'몬스터 대전에 나갈 청취자를 정해요':o.step==='go'?`${o.rep||''}님이 몬스터를 내보낼 차례예요`:o.sent?`${o.sent.name} Lv. ${fmt(o.sent.lv)} 출전`:'출전했어요',hint:o.step==='pick'?'DJ가 채팅에 !닉네임 을 쳐요':o.step==='go'?'채팅에 !출전 몬스터이름 을 쳐요':'결과를 기다려요'};}
  default:return {sec:null,sub:'결과 확인 중',title:'결과를 알리는 중이에요',hint:''};
 }
}
export function duelScene(ic,d){
 const m=d.battle.match,cat=d.state.catalog,x=matchNow(m),lead=(d.people?.rows||[]).find(p=>p.lead)?.lead;
 const pot=(t,v)=>v==null?'<p>&nbsp;</p>':`<p>${tick(`${t} ${fmt(v)}${unit(m)}`)}</p>`;
 // 상대 방 몬스터는 서버가 알려 주지 않아 그림자로만 보여 준다
 return `<div class="shade"></div><div class="stopper">${d.armed(ic,'duel:stop','대결 그만두기','한 번 더 누르면 그만둬요','sm')}</div><div class="vs"><div>${lead?monImg(cat,lead):''}<h2 class="cut">${esc(d.battle.name||'우리')}님 방</h2>${pot('우리 방',m.pot)}</div><div><div class="big">${tick(x.sec==null?'대결':`${fmt(x.sec)}초`)}</div><p>${tick(esc(x.sub))}</p></div><div>${lead?`<span class="shadowmon">${monImg(cat,lead)}</span>`:''}<h2 class="cut">${esc(m.them)}님 방</h2>${pot('상대 방',m.themPot)}</div></div>`;
}
// 그만두기·거두기는 지금 보고 있는 그 판이라고 함께 보낸다(그사이 다른 판이 되었으면 엔진이 막는다)
export function cancelBody(b){const t=b?.match||b?.local;return t?{mode:t.mode,match:t.id}:{};}
export function duelHands(ic,d){
 const m=d.battle.match,x=matchNow(m),wait=d.battle.pending,two=d.two;
 const tags=[MODES[m.mode],GAME[m.game]||'',m.stake!=null?`${fmt(m.stake)}${unit(m)}씩 걸었어요`:'',m.round>1?`${m.round}번째 판`:''].filter(Boolean).join(' · ');
 const head=`<div class="r b wrap duelhead"><h2>${tick(esc(x.title))}</h2><span class="s mut">${tick(esc(x.hint).replace(/!(?=[가-힣])/g,'!\u2060'))}</span></div>`;
 let body='';
 if(m.mode==='dj'&&m.phase==='hand')body=`<div class="hands">${HANDS.map(([v,i,t])=>btn(ic,'hand:'+v,t,{icon:i,attrs:m.canThrow&&!wait?'':'disabled'})).join('')}</div>`;
 else if(m.mode==='dj'&&m.phase==='two')body=`<div class="hands">${HANDS.map(([v,i,t])=>{const n=two.filter(z=>z===Number(v)).length;return btn(ic,'two:'+v,`${t}${n>1?' ×2':''}`,{icon:i,cls:n?'on':'',attrs:m.canTwo&&!wait&&two.length<2?'':'disabled'});}).join('')}</div><div class="r twos">${btn(ic,'twosend',two.length?`${two.map(hand).join(', ')} 내기`:'두 손 내기',{cls:'go',attrs:m.canTwo&&!wait&&two.length===2?'':'disabled'})}${btn(ic,'tworeset','다시 고르기',{attrs:two.length?'':'disabled'})}</div>`;
 else if(m.mode==='dj'&&m.phase==='drop')body=`<div class="hands half">${(m.two||[]).map(h=>btn(ic,'drop:'+h,`${hand(h)} 빼기`,{icon:HANDS[h]?.[1],attrs:m.canDrop&&!wait?'':'disabled'})).join('')}</div>`;
 else if(m.canFold)body=btn(ic,'fold','더 걸지 않고 그대로 겨루기',{cls:'go',attrs:wait?'disabled':''});
 else body='<p class="mut">지금은 누를 것이 없어요. 차례가 되면 여기에 단추가 나와요.</p>';
 return head+body+`<p class="xs mut tags">${esc(tags)}</p>`;
}

// ── 영토 지도 ──
export function landNow(ic,d){
 const m=d.state.map||{},pct=d.mine?.pct??m.pct,today=todayLand(d.mine);
 if(m.answer!=='join')return `<h2>우리 땅</h2><p>지도에 참가하면 땅이 생겨요. 방송 이름과 땅 크기만 보여요.</p>${m.closed||!m.on?'<p class="mut">지금은 지도에 참가할 수 없어요.</p>':btn(ic,'map:join','지도에 참가하기',{cls:'go'})}`;
 return `<h2>우리 땅</h2>${Number.isFinite(pct)?`<span class="num huge">${pctText(pct)}</span><span class="s ${today?.tone||'mut'}">${today?.text||''}</span>`:`<p>${m.joined?'땅 크기를 확인하고 있어요.':'지도에 참가하는 중이에요.'}</p>`}`;
}
export function landRows(d){
 const {auto,battle,map,mine}=d,at=[],ok=x=>x.land?.kind==='colony'&&Number(x.land.pct);
 for(const x of auto?.log||[])if(ok(x)&&x.result==='win')at.push({at:x.at,text:`${x.them}님 방에 승리`,pct:Math.abs(x.land.pct)});
 for(const x of auto?.def||[])if(ok(x)&&!x.win)at.push({at:x.at,text:`${x.from}님 방이 쳐들어옴`,pct:-Math.abs(x.land.pct)});
 for(const x of battle?.log||[])if(ok(x))at.push({at:x.at,text:x.result==='win'?`${x.them}님 방에 승리`:`${x.them}님 방에 짐`,pct:(x.result==='win'?1:-1)*Math.abs(x.land.pct)});
 return [...mapNews(map,mine?.name),...at.sort((a,b)=>b.at-a.at)];
}
export function landLog(ic,d){
 const rows=landRows(d).slice(0,12);
 return `<h2>최근 땅 변화</h2>${rows.length?`<ul class="rows scroll">${rows.map(x=>`<li><div class="cut"><b>${esc(x.text)}</b><div class="xs mut">${x.at?esc(whenText(x.at,d.now)):'최근 지도 소식'}</div></div><b class="end ${x.pct>0?'win':'lose'}">${signPct(x.pct)}</b></li>`).join('')}</ul>`:none('아직 땅이 바뀐 기록이 없어요.')}`;
}

// ── 몬스터 ──
export function peopleBar(ic,d){
 return `<span class="s mut">${d.list.total?`${fmt(d.list.total)}명`:''}</span><div class="seg" role="group" aria-label="차례">${[['power','힘 순'],['coin','냥 순']].map(([k,t])=>btn(ic,'sort:'+k,t,{cls:d.sort===k?'on':'',attrs:`aria-pressed="${d.sort===k}"`})).join('')}</div>`;
}
export function peopleList(ic,d){
 const cat=d.state.catalog,L=d.list;
 if(L.error)return none(esc(L.error),btn(ic,'people:retry','다시 불러오기',{cls:'sm'}));
 if(!L.rows.length)return none(L.busy?'불러오고 있어요.':d.q?'찾는 청취자가 없어요.':'아직 몬스터를 만난 청취자가 없어요.<br>청취자가 !산책 을 치면 여기에 나와요.');
 return L.rows.map(p=>`<button type="button" data-a="who:${esc(p.tag)}" class="${p.tag===d.who?'on':''}" aria-pressed="${p.tag===d.who}">${p.lead?monBox(cat,p.lead):'<span class="mon"></span>'}<b class="cut">${esc(p.nickname)}</b><span class="cut">${p.guest?'아직 안 왔어요 · ':''}${p.lead?`${esc(monName(cat,p.lead))} Lv. ${fmt(p.lead.lv)}`:'아직 없어요'}</span><span>${fmt(p.count)}마리</span><span class="rt">${fmt(p.nyang)}</span></button>`).join('')
  +(L.more?`<div class="morerow">${btn(ic,'people:more',L.busy?'불러오는 중':'더 보기',{cls:'sm',attrs:L.busy?'disabled':''})}</div>`:'');
}
export function personView(ic,d){
 const cat=d.state.catalog,p=d.list.rows.find(x=>x.tag===d.who),L=p?.lead;
 if(!p)return none('청취자를 고르면 몬스터를 볼 수 있어요.');
 return `<div class="r b"><h2 class="who cut">${esc(p.nickname)}</h2>${p.guest?'':btn(ic,'person:'+p.tag,'청취자 정보',{icon:'UserRound',cls:'sm'})}</div>${L?`<div class="show">${monImg(cat,L,{alt:monName(cat,L)})}</div><div class="r b"><div><b class="name">${esc(monName(cat,L))}</b> ${typeTag(L.type)}</div><span>Lv. <b>${fmt(L.lv)}</b> · 힘 <b>${fmt(L.power)}</b></span></div><div class="own">${(p.monsters||[]).map(m=>`<div>${monImg(cat,m)}${esc(monName(cat,m))}<br><span class="mut">Lv. ${fmt(m.lv)}</span></div>`).join('')}</div>`:none('아직 몬스터를 만나지 않았어요.')}
 <ul class="rows"><li>가진 냥<b class="end">${fmt(p.nyang)}냥</b></li><li>산책<b class="end">${fmt(p.walks)}번</b></li><li>키우기.com 아이디<b class="end cut">${p.siteId?esc(p.siteId):'없음'}</b></li></ul>
 ${p.guest?'<p class="mut">먼치킨 봇에 있던 기록이에요.<br>방송에 들어오면 저절로 이어져요.</p>':`<div class="r wrap low">${p.siteId?d.armed(ic,'forgetid:'+p.tag,'아이디 지우기','한 번 더 누르면 지워요','sm'):''}${d.armed(ic,'forget:'+p.tag,'키우기 기록 지우기','한 번 더 누르면 지워요','sm bad')}</div>`}`;
}
export const chainView=ic=>`<b>왼쪽이 오른쪽을 이겨요</b>${CHAIN.map(typeTag).join(ic('ChevronRight'))}`;
export function dexView(ic,d){
 const cat=d.state.catalog;
 return (cat?.monsters||[]).map(m=>`<li><div class="r b">${typeTag(m.type)}${m.rare?'<span class="xs mut">드물게 만나요</span>':''}</div><div class="st">${[1,2,3].map(s=>`<div>${monImg(cat,{sp:m.id,type:m.type,stage:s})}${esc(m.stageNames?.[s-1]||m.name)}</div>`).join('')}</div></li>`).join('')||`<li class="wide">${none('도감을 불러오지 못했어요.')}</li>`;
}

// ── 기록 ──
export function logRows(d){
 const {state:s,auto,battle}=d,cat=s.catalog,out=[],land=(x,win)=>x?.kind==='colony'&&Number(x.pct)?signPct(win?Math.abs(x.pct):-Math.abs(x.pct)):'';
 const team=x=>x?`대표팀 ${fmt(x.me)} 대 ${fmt(x.them)}`:'대표팀 대결';
 for(const x of s.boss?.log||[])out.push({at:x.at,kind:'보스',title:bossOf(cat,x.boss)?.name||'보스',sub:x.n?`참전 ${fmt(x.n)}명${BUFF[x.buff]?` · ${BUFF[x.buff]}`:''}`:'아무도 참전하지 않았어요',res:RES[x.result]||'',tone:tone(x.result),land:'',img:bossArt(cat,x.boss)});
 for(const x of auto?.log||[])out.push({at:x.at,kind:'영지전',title:`${x.them}님 방에 도전`,sub:team(x.score),res:VS[x.result]||'',tone:tone(x.result),land:x.result==='win'?land(x.land,true):'',icon:'Swords'});
 for(const x of auto?.def||[])out.push({at:x.at,kind:'영지전',title:`${x.from}님 방이 쳐들어옴`,sub:team(x.score),res:x.win?'막음':'못 막음',tone:x.win?'win':'lose',land:x.win?'':land(x.land,false),icon:'Swords'});
 for(const x of battle?.log||[])out.push({at:x.at,kind:'직접 대결',title:`${x.them||'상대'}님 방과 ${GAME[x.game]||'대결'}`,sub:x.stake?`판돈 ${fmt(x.stake)}${unit(x)}씩`:x.pot?`우리 방 ${fmt(x.pot)}${unit(x)}`:MODES[x.mode]||'',res:VS[x.result]||'',tone:tone(x.result),land:land(x.land,x.result==='win'),icon:'HandFist'});
 return out.sort((a,b)=>b.at-a.at);
}
export function sumView(ic,d){
 const {state:s,auto,battle}=d,boss=s.boss?.log||[],duel=battle?.log||[],n=r=>duel.filter(x=>x.result===r).length,pct=d.mine?.pct??s.map?.pct;
 const all=[...(auto?.log||[]).map(x=>x.result),...(auto?.def||[]).map(x=>x.win?'win':'lose')];
 return [[boss.length?`최근 보스 ${boss.length}번`:'최근 보스',boss.length?`${boss.filter(x=>x.result==='win').length}번 성공`:'아직 없어요'],
  ['최근 자동 영지전',all.length?mark(all):'아직 없어요'],['최근 직접 대결',duel.length?`${n('win')}승 ${n('lose')}패${n('draw')?` ${n('draw')}무`:''}`:'아직 없어요'],
  ['우리 땅',Number.isFinite(pct)&&s.map?.answer==='join'?pctText(pct):'지도 참가 전']].map(x=>`<section class="box"><span class="s mut">${x[0]}</span><div><b>${x[1]}</b></div></section>`).join('');
}
export const logChips=(ic,d)=>['전체','보스','영지전','직접 대결'].map(k=>btn(ic,'log:'+k,k,{cls:d.logKind===k?'on':'',attrs:`aria-pressed="${d.logKind===k}"`})).join('');
export function logView(ic,d){
 const rows=logRows(d).filter(x=>d.logKind==='전체'||x.kind===d.logKind);
 if(!rows.length)return none('아직 남은 기록이 없어요. 보스를 만나거나 다른 방과 겨루면 여기에 남아요.');
 let day='',html='';
 for(const x of rows){
  const k=dayText(x.at,d.now);
  if(k!==day){html+=`${day?'</ul>':''}<div class="day">${esc(k)}</div><ul class="rows">`;day=k;}
  html+=`<li><span class="mon">${x.img?`<img src="${esc(x.img)}" alt="">`:ic(x.icon||'Swords')}</span><div class="cut grow"><b>${esc(x.title)}</b><div class="xs mut">${esc(x.kind)} · ${esc(x.sub)}</div></div><span class="res ${x.tone}">${esc(x.res)}</span><span class="lnd">${x.land?'땅 '+x.land:''}</span><span class="mut s tm">${esc(clockText(x.at))}</span></li>`;
 }
 return html+'</ul>';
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
  return [group('DJ가 처음 한 번',['!시즌3참가']),group('복주머니 받기',['!세배','!소원','!아이템']),group('복주머니 열기',['!복주머니','!황금구매','!황금복주머니']),group('폭탄 돌리기',['!키우기','!고','!스톱'],'s3')].filter(([,rows])=>rows.length);
 }
 const r=s?.rules||{},walk=s?.walk!==false,name=(s?.catalog?.monsters||[])[0]?.stageNames?.[0]||'홍룡이',join=r.boss?.joinSec??60;
 return [['처음 온 청취자',[...(walk?[['!산책',`몬스터를 만나고 키워요. ${minutes(r.walk?.cooldownSec??600)}에 한 번이에요.`]]:[]),['!몬스터','내 몬스터와 레벨을 봐요.'],['!냥','내가 가진 냥을 봐요.']]],
  ['보스와 영지전',[['!참전',`보스가 나오면 ${fmt(join)}초 안에 쳐요.`],['!응원 100','영지전에서 우리 방에 냥을 걸어요.'],['!올인','가진 냥을 모두 걸어요.']]],
  ['몬스터 키우기',[['!훈련 500','냥 500을 써서 경험치 500을 줘요.'],[`!대표 ${name}`,'싸움에 나갈 몬스터를 바꿔요.'],...(walk?[['!산책 불','불 몬스터를 더 자주 만나요.']]:[])],'kiugi'],
  ['키우기.com 아이디',[['!아이디 밤톨','아이디를 만들어요.'],['!아이디변경 별','아이디를 바꿔요.'],['!아이디 삭제','아이디를 지워요.']]],
  ['직접 대결할 때',[['!가위','손을 내요. !바위 !보 도 있어요.'],['!다이','더 걸지 않고 그대로 겨뤄요.'],[`!출전 ${name}`,'몬스터 대전에 내보내요.']],'war'],
  ['DJ만 써요',[['!수락','온 대결 신청을 받아요.'],['!거절','온 대결 신청을 거절해요.']]]];
}
export function cmdView(ic,d){
 return commandGroups(d.state).map(([t,rows,rule])=>`<section class="box"><div class="r b"><h2>${t}</h2>${rule?btn(ic,'rules:'+rule,'규칙 보기',{cls:'sm bare rulebtn'}):''}</div><ul class="rows">${rows.map(([c,x])=>`<li><code>${esc(c)}</code><p>${esc(x)}</p>${btn(ic,'copy:'+c,'',{icon:'Copy',cls:'sm bare',attrs:`aria-label="${esc(c)} 복사"`})}</li>`).join('')}</ul></section>`).join('');
}
export function rulesView(kind,d){
 const R=d.state?.rules||{},B=R.boss||{},M=R.monster||{},r=d.battle?.rules||{};
 const list=x=>`<ul class="rules">${x.map(t=>`<li>${t}</li>`).join('')}</ul>`;
 if(kind==='s3')return ['폭탄 돌리기 규칙',list([
  '방송 시간이 30분 쌓일 때마다 폭탄이 나와요. 2분 동안 !고 또는 !스톱으로 투표해요.',
  '표가 같으면 DJ가 10초 안에 골라요. 고르지 않으면 스톱이에요.',
  '<b>고</b>에 성공하면 폭탄이 다른 방으로 넘어가요. 터지면 방 구슬 1개와 각자 기준액의 20%를 잃어요.',
  '<b>스톱</b>은 폭탄을 끝내요. 각자 기준액의 10%를 잃어요.',
  '오늘 5번째 폭탄부터는 고 성공과 폭발이 반반이에요. 성공할 때마다 구슬 1개를 쌓아 두고, 스톱하면 모두 받아요. 터지면 쌓아 둔 구슬이 모두 사라져요.',
  '기준액은 가진 세뱃돈과 황금 복주머니 값을 더한 금액이에요.'])];
 if(kind==='kiugi')return ['키우기 규칙',list([
  `산책은 한 사람이 ${minutes(R.walk?.cooldownSec??600)}에 한 번 할 수 있어요. 첫 산책은 꼭 몬스터를 만나요.`,
  `산책하다 고를 일이 생기면 ${minutes(R.walk?.choiceSec??60)} 안에 !산책 1 또는 !산책 2 를 쳐요.`,
  '!산책 불 처럼 속성을 붙이면 그 속성 몬스터를 자주 만나요.',
  '훈련은 냥 1이 경험치 1이에요. !훈련 불 500 처럼 몬스터를 골라도 돼요.',
  `경험치 ${fmt(M.stageExp?.[1]??4500)}에 2단계, ${fmt(M.stageExp?.[2]??14000)}에 3단계가 돼요.`,
  `보스는 방송 시작 ${fmt(B.firstMin??30)}분 뒤부터 ${fmt(B.everyMin??30)}분마다 나와요. 사람이 적으면 힘을 더해 줘요. 아무도 참전하지 않으면 보스가 그냥 지나가요.`,
  '강한 속성으로 공격하면 1.5배, 약한 속성이면 0.75배예요.',
  '냥은 채팅, 좋아요, 출석, 후원, 하트지원으로 모아요. 현금이나 스푼으로 바꿀 수 없어요.',
  '키우기.com에는 청취자가 만든 아이디와 몬스터만 올라가요. 스푼 닉네임은 올라가지 않아요.'])];
 if(d.battle?.unit==='원')return ['방 대항전 규칙',list([
  `신청한 방끼리 겨뤄요. ${fmt(r.betSec||60)}초 동안 청취자와 DJ가 !응원 1000 처럼 인생게임 돈을 걸어요. ${fmt(r.min||10)}원부터 걸 수 있고, 한 판에 자기 직급의 !일 20번어치까지 걸어요. 무료 방은 응원 없이 DJ끼리만 겨뤄요.`,
  '!올인 은 걸 수 있는 만큼 모두 걸어요. 인생게임을 켜 두어야 걸 수 있어요.',
  `두 방이 건 돈이 다르면 적은 방이 ${fmt(r.callSec||20)}초 동안 더 걸지 정해요. !다이 를 치면 그대로 겨뤄요. 넘친 돈은 끝나면 돌려받아요.`,
  'DJ끼리는 DJ가 손을 내고, 청취자끼리는 돈을 가장 많이 건 사람이 대표로 내요.',
  `${fmt(r.handSec||30)}초 안에 내지 않으면 아무 손이나 나가요. 비기면 ${fmt(r.rounds||3)}번까지 다시 해요.`,
  '이긴 방은 진 방의 돈을 건 만큼 나눠 가져요. 비기거나 그만두면 모두 돌려받아요.',
  '다른 방에는 방송 이름, 건 돈의 합계, 낸 손만 보내요. 청취자 닉네임은 보내지 않아요.'])];
 return ['영지전 규칙',list([
  '<b>자동 영지전</b>은 방송 중 1시간마다 저절로 열려요. 대표팀 5마리가 다섯 판을 겨루고 세 판을 먼저 이기면 승리예요. 이기면 상대 땅 일부를 가져오고, 져도 잃는 건 없어요.',
  `<b>직접 대결</b>은 신청한 방끼리 겨뤄요. ${fmt(r.betSec||60)}초 동안 청취자와 DJ가 !응원 100 처럼 냥을 걸어요. ${fmt(r.min||10)}냥부터 걸 수 있어요.`,
  `!올인 은 ${fmt(r.allinMin||10000)}냥 이상 있을 때 쓸 수 있어요.`,
  `두 방이 건 냥이 다르면 적은 방이 ${fmt(r.callSec||20)}초 동안 더 걸지 정해요. !다이 를 치면 그대로 겨뤄요. 넘친 냥은 바로 돌려받아요.`,
  'DJ끼리는 DJ가 손을 내고, 청취자끼리는 냥을 가장 많이 건 사람이 대표로 내요.',
  `${fmt(r.handSec||30)}초 안에 내지 않으면 아무 손이나 나가요. 비기면 ${fmt(r.rounds||3)}번까지 다시 해요.`,
  '<b>하나빼기</b>는 !가위 바위 처럼 두 손을 낸 뒤 !빼기 바위 처럼 한 손을 빼요.',
  '<b>몬스터 대전</b>은 DJ가 !닉네임 으로 대표를 정하고, 대표가 !출전 몬스터이름 을 쳐요. 3번 중 2번 먼저 이기면 승리예요.',
  '이긴 방은 진 방의 냥을 건 만큼 나눠 가져요. 비기거나 그만두면 모두 돌려받아요.',
  '다른 방에는 방송 이름, 건 냥의 합계, 낸 손, 몬스터만 보내요. 청취자 닉네임은 보내지 않아요.'])];
}

// ── 설정 ──
const sw=(a,title,sub,on)=>`<div class="line"><div><b>${title}</b><div class="s mut">${sub}</div></div><button type="button" class="sw ${on?'on':''}" role="switch" aria-checked="${!!on}" aria-label="${title}" data-a="${a}"></button></div>`;
export function setBasic(ic,d){
 if(d.state.season3)return `<h2>기본</h2>${sw('enable','키우기 쓰기','꺼도 기록은 그대로예요.',d.state.enabled)}<div class="line"><div><b>시즌 3 안내</b><div class="s mut">시작할 때 뜨는 안내 창이에요.</div></div>${btn(ic,'s3guide','다시 보기',{cls:'sm'})}</div>`;
 const s=d.state,m=s.map||{},l=s.boss?.levels?.find(x=>x.level===s.boss.relay);
 return `<h2>기본</h2>${sw('enable','키우기 쓰기','꺼도 기록은 그대로예요.',s.enabled)}<div class="line"><div><b>영토 지도</b><div class="s mut">${m.closed?'이번 시즌 지도는 끝났어요.':m.answer==='join'?(m.joined?'참가하고 있어요.':'참가하는 중이에요.'):'아직 참가하지 않았어요.'}</div></div>${m.answer==='join'||m.closed||!m.on?btn(ic,'go:land','지도 보기',{cls:'sm'}):btn(ic,'map:join','참가하기',{cls:'sm'})}</div><div class="line"><div><b>보스 채팅 중계</b><div class="s mut">${l?`${l.level}단계 · ${esc(l.name)}`:'시즌이 시작되면 고를 수 있어요.'}</div></div>${btn(ic,'go:boss','바꾸기',{cls:'sm'})}</div>`;
}
export function setSite(ic,d){
 if(d.state.season3)return `<h2>키우기.com</h2><div class="line"><div><b>시즌 3 드래곤볼 모으기</b><div class="s mut">순위와 청취자가 남긴 소원이 나와요.</div></div>${btn(ic,'site','열기',{icon:'ExternalLink',cls:'sm'})}</div><p class="s mut">소원을 남긴 청취자는 스푼 닉네임도 함께 보여요.</p>`;
 const s=d.site,bad=s?.state==='error',when=Number(s?.lastAt)>0?`${whenText(s.lastAt,d.now)}에 올렸어요.`:'';
 const [t,x]=!s?['저절로 올라가요','청취자가 만든 아이디와 몬스터가 나와요.']:s.available===false?['준비하고 있어요',esc(s.message||'')]:bad?['올리지 못했어요',esc(s.message||'잠시 뒤 다시 올려요.')]:s.state==='off'?['지금은 내려 있어요',esc(s.message||when)]:['잘 올라가고 있어요',esc(when||s.message||'')];
 const mine=fanpageStatusView(s),lost=fightSiteText(s?.fight);
 return `<h2>키우기.com</h2><div class="line"><div><b class="${bad?'lose':''}">${t}</b><div class="s mut">${x}</div></div>${btn(ic,'site','열기',{icon:'ExternalLink',cls:'sm'})}</div>${lost?`<p class="s lose">${esc(lost)}</p>`:''}${mine.url&&s.state!=='off'?`<div class="line"><div class="cut"><b>우리 방 주소</b><div class="s mut cut">${esc(mine.display.replace(/^https?:\/\/(?:www\.)?/,''))}</div></div>${btn(ic,'copymine','복사',{icon:'Copy',cls:'sm'})}</div>`:''}${d.siteMain?sw('sitemain','첫 화면에 우리 방 보이기','키우기.com 첫 화면에 나와요.',d.state.settings?.fanpage?.main!==false):''}<div class="line"><div><b>시즌 안내</b><div class="s mut">${esc(seasonLine(d.state))}</div></div>${btn(ic,'season','보기',{cls:'sm'})}</div><p class="s mut">스푼 닉네임은 올라가지 않아요.</p>`;
}
export function setWords(ic,d){
 const w=d.state.settings?.fanpage?.bannedWords||[];
 return w.length?w.map((x,i)=>btn(ic,'wordout:'+i,`${esc(x)} ✕`,{attrs:`aria-label="${esc(x)} 빼기"`})).join(''):'<span class="s mut">직접 넣은 말이 없어요.</span>';
}
