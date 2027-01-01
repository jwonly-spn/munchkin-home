// 인생게임: 다섯 층 회사 건물에 청취자가 자기 직급 층에 서 있어요. 사람을 누르면 그 사람이 자세히 보여요.
// 목록은 f/life/people(이 PC 기록)에서 읽어요. 모르는 값(here:null 등)은 그 자리를 숨겨요.
import {pane,empty,fold,stepper,field,facts,choose,paint,wire,num,esc,ico} from './kit.js';
import {motion} from '../../ui/motion.js';
import {RANKS,NEEDS,FLOORS,SHOP,floorOf,badge,person,room,roof,sky} from './life-art.js';

const SOON=3000,LATER=10000;                       // 놀이가 이어질 때 다시 읽는 간격 · 그 밖에
const ON_FLOOR=5;
const won=n=>{                                     // 엔진 목록의 재산 글과 같은 모양(큰 단위 두 개까지)
 const cut=n>=1e12?1e8:n>=1e8?1e4:1,out=[];let v=Math.max(0,Math.floor((Number(n)||0)/cut)*cut);
 for(const [unit,size]of [['조',1e12],['억',1e8],['만',1e4],['',1]]){const q=Math.floor(v/size);if(q){out.push(num(q)+unit);v-=q*size;}}
 return (out.join(' ')||'0')+'원';
};
// 왜 느린지와 언제 풀리는지 한 줄
const slowText=p=>{
 const rest=p.level==='rest',at=p.resetAt?new Date(p.resetAt).getHours():null,left=n=>n==null?'얼마 안':Math.round(n)+'%';
 const why=p.cause==='room'?'방송 채팅이 몰려서':p.cause==='save'?'호출 줄이기를 골라서':p.cause==='app'?`먼치킨 전체 채팅 몫이 ${left(p.appLeftPct)} 남아서`:`내 채팅 몫이 ${left(p.djLeftPct)} 남아서`;
 return why+(rest?' 인생게임이 잠시 쉬어요.':' 결과를 천천히 보내요.')+(rest&&p.cause!=='save'&&at!=null?` ${at?at+'시':'밤 12시'}에 다시 시작해요.`:'');
};
const ago=at=>{const m=Math.floor((Date.now()-at)/60000);return m<1?'방금':m<60?m+'분 전':Math.floor(m/60)+'시간 전';};
const ready=r=>!r.guest&&r.promo&&!r.promo.need.works&&!r.promo.need.money;
const doing=r=>[r.rankName,ready(r)?'승진할 수 있어요':r.did?.text].filter(Boolean).join(' · ');
const say=(cmd,what,cls='')=>`<button type="button" class="say ${cls}" data-copy="${esc(cmd)}" title="복사"><b>${esc(cmd)}</b><span>${esc(what)}</span></button>`;
const bar=(name,have,need,text)=>`<div class="bar"><p><span>${esc(name)}</span><b>${esc(text)}</b></p><i><u style="width:${need>0?Math.min(100,Math.max(have>0?3:0,Math.floor(have/need*100))):100}%"></u></i></div>`;
const LISTS=[['workCmds','일하기'],['playerCmds','바카라 플레이어'],['bankerCmds','바카라 뱅커'],['tieCmds','바카라 타이']];
const SINGLES=[['promoteCmd','승진 심사'],['infoCmd','내 인생 보기'],['shopCmd','쇼핑 목록'],['buyCmd','물건 사기'],['loanCmd','대출 받기'],['repayCmd','대출 갚기'],['nameCmd','이름 바꾸기'],['linkCmd','계정 잇기']];
const SPEED={ok:'보통',slow:'조금 느리게',slower:'많이 느리게',rest:'잠시 쉼'},SERVER={ok:'정상',down:'잠깐 닿지 않아요. 저절로 다시 이어요',off:'쉬는 중'};

let kept=null;                                     // 즐겨찾기를 누르면 틀이 화면을 새로 그려요. 보던 자리를 바로 이어요.
export function mount(box,kit){
 box.innerHTML=`<div class="slow" role="status" hidden></div><div class="stgTop"><div class="town"></div><section class="stgPane folks">
   <div class="all"><header class="between"><h2>부자 순위</h2><span class="who-n"></span></header><div class="pick"></div><label class="find" hidden>${ico('Search')}<input type="search" aria-label="닉네임으로 찾기" placeholder="닉네임으로 찾기"></label><div class="rows"></div><div class="pager between" hidden></div></div>
   <div class="one" hidden></div></section></div>
  <div class="stgGrid"><div class="up"></div><div class="bet"></div><div class="shop"></div></div><div class="ladder"></div><div class="set"></div><div class="pace"></div>`;
 const at=s=>box.querySelector(s),input=at('.find input');
 let data=null,town=null,open=null,here=null,page=1,asked=0,readAt=0,seen,typing,failed='';
 if(kept&&Date.now()-kept.at<500){({data,town,open,here,page}=kept);input.value=kept.q;}
 kept=null;
 const cmd=(k,d)=>{const v=kit.config[k];return (Array.isArray(v)?v[0]:v)||d;};
 const on=()=>kit.config.enabled===true;
 const rows=()=>data?.rows||[],known=()=>[...rows(),...(town?.floors||[]).flat()];

 async function load(){
  const ask=++asked;readAt=Date.now();
  const get=only=>kit.call('f/life/people?q='+encodeURIComponent(input.value.trim())+'&page='+page+(only?'&here=1':'')),only=kit.live&&here!==false;
  try{
   let next=await get(only);
   if(ask!==asked||!kit.alive())return;
   // 아직 고르기 전(null): 방에 놀던 사람이 있으면 ‘지금 방’, 아무도 없으면 ‘모두’부터 보여요. 순위가 텅 비어 보이지 않게요.
   if(only&&here===null&&next.here!=null&&next.people){here=next.here>0;if(!here){next=await get(false);if(ask!==asked||!kit.alive())return;}}
   data=next;page=next.page||1;failed='';
   town=next;
   if(open)open=known().find(r=>r.tag===open.tag)||open;
  }catch(e){if(ask!==asked||!kit.alive())return;failed=e.message;seen=null;}
  draw();
 }
 // 건물은 한 번만 그리고 글과 사람만 바꿔요.
 at('.town').innerHTML=`<section class="stgHero"><div class="stgArt">${sky}<div class="tower">${roof}${[4,3,2,1,0].map(f=>`<div class="floor f${f}"><div class="lift"></div><div class="room">${room(f)}<div class="crowd"></div></div></div>`).join('')}</div></div><div class="stgSay"></div><div class="stgGo row"></div></section>`;
 const cash=new Map();
 let lastPromo;
 function drawTown(){
  const people=(town?.floors||[]).flat(),counts=town?.ranks;
  const promo=kit.state.promos?.[0],lit=on()&&Number.isInteger(promo?.to)&&promo.to>=0&&promo.to<RANKS.length?floorOf(promo.to):-1;
  const key=lit>=0?[promo.tag,promo.at,promo.to].join(':'):null;
  for(let f=0;f<5;f++){
   const mine=town?.floors?.[f]||[],n=counts?counts.slice(f*4,f*4+4).reduce((a,b)=>a+b,0):0,shown=mine.slice(0,n>ON_FLOOR?ON_FLOOR-1:ON_FLOOR),more=n-shown.length,floor=at('.floor.f'+f);
   floor.classList.toggle('lit',f===lit);
   if(f===lit&&lastPromo!==key)motion(floor,{scale:['.98','1.025','1'],opacity:[.6,1,1]},520);
   paint(floor.querySelector('.lift'),`<b>${FLOORS[f]}</b>${n?`<small>${num(n)}명</small>`:''}`);
   paint(floor.querySelector('.crowd'),shown.map(r=>`<button type="button" class="man" data-do="see:${esc(r.tag)}" aria-pressed="${open?.tag===r.tag}" aria-label="${esc(r.nickname+' '+r.rankName+' '+r.moneyText)}">${ready(r)?'<em>승진 가능</em>':''}${person(r.tag,r.rank)}<span>${esc(r.nickname)}</span></button>`).join('')+(more>0?`<span class="rest">+${num(more)}</span>`:''));
  }
  lastPromo=key;
  // 방금 벌거나 잃은 돈이 그 사람 머리 위로 올라와요.
  for(const r of people){
   const was=cash.get(r.tag);cash.set(r.tag,r.money);
   if(was==null||was===r.money)continue;
   const man=at(`.man[data-do="see:${CSS.escape(r.tag)}"]`);if(!man)continue;
   const pop=document.createElement('i');pop.className='coin';pop.textContent=(r.money>was?'+':'−')+won(Math.abs(r.money-was));man.append(pop);motion(pop,{translate:['-50% 12px','-50% 0','-50% -10px'],opacity:[0,1,0]},1800);setTimeout(()=>pop.remove(),1800);
  }
  const top=people.reduce((a,b)=>!a||b.money>a.money?b:a,null),t=kit.state.today||{},c=cmd('workCmds','!일');
  const head=!on()?['쉬는 중','문을 닫았어요','맨 위 스위치를 켜면 청취자가 일하러 와요']
   :top?[here&&kit.live&&town.here!=null?'지금 방에서 가장 부자':'가장 부자',top.nickname,top.moneyText]
   :town?.here===0&&here&&kit.live&&town.people?['지금 방','아직 아무도 출근 전이에요',`채팅에 ${c} 을 치면 자기 층에 나타나요`]
   :[kit.live?'방송 중':'방송 전','첫 출근을 기다려요',`채팅에 ${c} 을 치면 편의점에서 일을 시작해요`];
  const rich=on()&&top;
  at('.stgHero').classList.toggle('off',!on());at('.stgSay').classList.toggle('wait',!rich);
  paint(at('.stgSay'),`<b class="stgNow">${esc(head[0])}</b><h2>${esc(head[1])}</h2><p>${esc(head[2])}</p>${rich?`<div class="top">${badge(top.rank)}<b>${esc(top.rankName)}</b></div>`:''}`);
  paint(at('.stgGo'),`${rich&&t.plays?`<p class="today">오늘 ${num(t.people)}명이 ${num(t.plays)}번 놀았어요</p>`:''}${say(c,`돈 벌기 · ${num(kit.config.coolSec||3)}초마다`,'big')}${say(cmd('promoteCmd','!승진'),'한 직급 위로')}${say(cmd('infoCmd','!내인생'),'내 직급과 돈')}`);
 }
 function drawList(){
  const asking=!!input.value.trim(),live=kit.live&&data?.here!=null;
  at('.who-n').textContent=data?.people&&!live?num(data.people)+'명':'';
  paint(at('.pick'),live&&data.people?choose('here',here?'now':'all',[['now','지금 방 '+num(data.here)],['all','모두 '+num(data.people)]],'보여 줄 사람'):'');
  at('.find').hidden=!data||!asking&&data.people<=8;
  paint(at('.rows'),rows().length?`<ol class="stgPeople">${rows().map((r,i)=>{const n=asking?r.place:r.rank!=null?(page-1)*25+i+1:'';return `<li><button type="button" class="plain line" data-do="see:${esc(r.tag)}"><i class="stgRank">${n===1?ico('Crown'):n??''}</i>${r.rank!=null?badge(r.rank):`<span class="stgFace">${esc(r.nickname.slice(0,1))}</span>`}<span class="grow"><b>${esc(r.nickname)}</b><small${ready(r)?' class="can"':''}>${esc(r.guest?[r.rankName,'들어오면 저절로 이어져요'].filter(Boolean).join(' · '):r.linked&&r.rank==null?'계정 연결':doing(r))}</small></span>${r.moneyText?`<strong>${esc(r.moneyText)}</strong>`:''}</button></li>`;}).join('')}</ol>${data.hidden&&!asking?`<p class="note">계정을 이은 ${num(data.hidden)}명의 직급과 돈은 먼치킨.com에 있어요.</p>`:''}${data.waiting&&!asking?`<p class="note">봇에 ${num(data.waiting)}명이 더 있어요. 곧 넘어와요.</p>`:''}`
   :failed&&!data?empty('목록을 불러오지 못했어요.',`<button type="button" class="soft" data-do="again">${ico('Refresh13')}다시 시도</button>`)
   :!data?''
   :asking||data.people?empty(asking?'찾는 청취자가 없어요.':'지금 방에는 아직 없어요.')
   :`<p class="note">${data.waiting?`봇에서 ${num(data.waiting)}명이 넘어오고 있어요`:'아직 아무도 없어요'}</p><h3>처음 다섯 번 승진하려면</h3><ol class="stgPeople first">${[1,2,3,4,5].map(r=>`<li>${badge(r)}<b class="grow">${RANKS[r]}</b><span>일 ${num(NEEDS[r-1][0])}번</span><strong>${won(NEEDS[r-1][1])}</strong></li>`).join('')}</ol>`);
  const pager=at('.pager');pager.hidden=!(data?.pages>1);
  if(data)paint(pager,`<button type="button" class="soft" data-do="go:-1"${page<=1?' disabled':''}>이전</button><span>${num(page)} / ${num(data.pages)}</span><button type="button" class="soft" data-do="go:1"${page>=data.pages?' disabled':''}>다음</button>`);
 }
 function drawOne(){
  at('.all').hidden=!!open;at('.one').hidden=!open;
  if(!open)return;
  const r=open,p=r.promo,next=RANKS[r.rank+1];
  const need=p&&{works:p.need.works?r.rankWorks+p.need.works:r.rankWorks,money:p.cost};
  paint(at('.one'),`<button type="button" class="plain backTo" data-do="close">${ico('ChevronRight')}부자 순위</button>
   <div class="face">${r.rank!=null?badge(r.rank):''}<div><h2>${esc(r.nickname)}</h2><p>${esc([r.rankName,r.place?'전체 '+num(r.place)+'등':'',r.gameName&&r.gameName!==r.nickname?'게임 이름 '+r.gameName:''].filter(Boolean).join(' · ')||'계정 연결')}</p></div></div>
   ${r.moneyText?`<strong class="cash">${esc(r.moneyText)}</strong>`:'<p class="note">직급과 돈은 먼치킨.com에 있어요.</p>'}
   ${r.guest?'<p class="note">봇에 있는 기록이에요. 방송에 들어오면 저절로 이어져요.</p>':''}${r.did?`<div class="did"><span>${esc(r.did.emoji)}</span><b>${esc(r.did.text)}</b><em>${r.did.delta?(r.did.delta<0?'−':'+')+esc(won(Math.abs(r.did.delta))):''}</em><small>${ago(r.did.at)}</small></div>`:''}
   ${p?`<div class="climb"><div class="between"><h3>${esc(next)}까지</h3>${badge(r.rank+1)}</div>${bar('일한 횟수',r.rankWorks,need.works,p.need.works?num(p.need.works)+'번 더':'다 채웠어요')}${bar('승진 비용',Math.min(r.money,need.money),need.money,p.need.money?won(p.need.money)+' 더':'다 모았어요')}${ready(r)?`<p class="canUp">지금 ${esc(cmd('promoteCmd','!승진'))} 을 치면 ${Math.round(p.chance*100)}%로 붙어요</p>`:''}</div>`:r.top?'<p class="canUp">가장 높은 직급이에요</p>':''}
   ${r.titles?.length?`<div class="own"><h3>칭호</h3><div>${r.titles.map(t=>`<span>${esc(t)}</span>`).join('')}</div></div>`:''}
   ${r.works!=null?`<dl class="tally">${[['모두 일한 횟수',num(r.works)+'번'],r.rec&&['바카라',r.rec.bets?`${num(r.rec.bets)}판 ${num(r.rec.wins)}승`:'안 했어요'],r.rec&&['대박',num(r.rec.jackpots)+'번']].filter(Boolean).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`:''}`);
 }
 function folded(s,html){const was=at(s+' details')?.open;if(paint(at(s),html)&&was)at(s+' details').open=true;}
 function drawRest(){
  const c=kit.config,s=kit.state,pc=s.pace,slow=pc?.level&&pc.level!=='ok',ranks=town?.ranks;
  const warn=!on()?'':s.server==='down'?'인생게임 서버에 잠깐 닿지 않아요. 저절로 다시 이어요.':slow?slowText(pc):'';
  at('.slow').hidden=!warn;at('.slow').textContent=warn;
  const known=Array.isArray(s.promos);at('.up').hidden=!known;at('.stgGrid').classList.toggle('two',!known);
  paint(at('.up'),pane('오늘 승진',s.promos?.length?`<ol class="ups">${s.promos.map(x=>`<li><button type="button" class="plain" data-do="see:${esc(x.tag)}">${badge(x.from)}<i>${ico('ArrowRight')}</i>${badge(x.to)}<span class="grow"><b>${esc(x.nickname)}</b><small>${esc(RANKS[x.to])}</small></span><small>${ago(x.at)}</small></button></li>`).join('')}</ol>`:`<div class="first-up">${badge(0)}<i>${ico('ArrowRight')}</i>${badge(1)}<p>오늘은 아직 없어요</p></div>`));
  paint(at('.ladder'),pane('직급',`<ol class="ranks">${RANKS.map((name,r)=>`<li>${badge(r)}${ranks?.[r]?`<em>${num(ranks[r])}명</em>`:''}<b>${name}</b>${r?`<small>일 ${num(NEEDS[r-1][0])}번<br>${won(NEEDS[r-1][1])}</small>`:''}</li>`).join('')}</ol>`,'<small class="key">승진에 필요한 일과 돈</small>'));
  paint(at('.bet'),pane('바카라',`<div class="felt">${[['playerCmds','!플','1000','플레이어','1배','p'],['tieCmds','!타이','10%','타이','8배','t'],['bankerCmds','!뱅','전부','뱅커','0.95배','b']].map(([k,d,n,side,pay,cls])=>`<button type="button" class="${cls}" data-copy="${esc(cmd(k,d)+' '+n)}" title="복사"><span>${side}</span><strong>${pay}</strong><b>${esc(cmd(k,d)+' '+n)}</b></button>`).join('')}</div><h2 class="also">이름과 계정</h2><div class="says">${say(cmd('nameCmd','!이름')+' 고등어왕','캐릭터 이름')}${say(cmd('linkCmd','!연결')+' 번호','번호는 먼치킨.com/life')}</div>`));
  paint(at('.shop'),pane('쇼핑과 대출',`<ul class="goods">${SHOP.map(([e,name],i)=>`<li><i>${e}</i><b>${name}</b><small>${i+1}번</small></li>`).join('')}</ul><div class="says">${say(cmd('shopCmd','!쇼핑'),'내 아이템 목록')}${say(cmd('buyCmd','!구매')+' 1','일급 아이템 사기')}${say(cmd('buyCmd','!구매')+' 전부','싼 것부터 사기')}${say(cmd('loanCmd','!대출')+' 전부','빌리기')}${say(cmd('repayCmd','!상환')+' 전부','갚기')}</div>`));
  folded('.set',fold('기다리는 시간과 명령어 이름',`${stepper('coolSec','한 사람이 다시 할 때까지',c.coolSec??3,{min:3,max:3600,unit:'초'})}<div class="names">${LISTS.map(([k,name])=>field(k,name+' (쉼표로 여러 개)',(c[k]||[]).join(', '),{max:60,run:'list:'+k})).join('')}${SINGLES.map(([k,name])=>field(k,name,c[k]||'',{max:20})).join('')}</div>`));
  const pct=v=>v==null?null:Math.round(v)+'%';
  folded('.pace',fold('채팅 속도와 서버',facts([['지금 속도',SPEED[pc?.level]||'보통'],['인생게임 서버',SERVER[s.server]||'확인하는 중'],pct(pc?.djLeftPct)&&['오늘 내 채팅 몫',pct(pc.djLeftPct)+' 남음'],pct(pc?.appLeftPct)&&['먼치킨 전체 몫',pct(pc.appLeftPct)+' 남음'],slow&&pc.gapMs>0&&['게임 글 간격',Math.round(pc.gapMs/100)/10+'초'],pc?.waiting>0&&['보낼 결과',num(pc.waiting)+'줄'],pc?.sent!=null&&['보낸 결과',num(pc.sent)+'줄'],pc?.dropped>0&&['늦어서 버린 결과',num(pc.dropped)+'줄']])));
 }
 function draw(){drawTown();drawList();drawOne();drawRest();}
 wire(box,kit,{
  see(tag){open=known().find(r=>r.tag===tag)||null;if(!open){input.value=kit.state.promos?.find(x=>x.tag===tag)?.nickname||'';page=1;here=false;return load();}draw();at('.backTo')?.focus({preventScroll:true});},
  close(){open=null;draw();},
  here(v){here=v==='now';page=1;return load();},
  go(n){page+=Number(n);at('.rows').scrollTop=0;return load();},
  again:load
 });
 input.addEventListener('input',e=>{e.stopPropagation();clearTimeout(typing);typing=setTimeout(()=>{page=1;void load();},200);});
 box.addEventListener('change',e=>{
  const k=e.target.dataset?.set?.split(':')[1];if(!k)return;
  kit.change(k,e.target.value.split(/[\s,]+/).filter(Boolean));
 });
 function update(){
  const t=kit.state.today||{},now=[t.plays,t.people,t.linked,t.temps,kit.live,on()].join();
  if(!readAt||Date.now()-readAt>=(now===seen?LATER:SOON)){seen=now;void load();}
  else draw();
 }
 draw();
 return {update,dispose(){clearTimeout(typing);kept={at:Date.now(),data,town,open,here,page,q:input.value};}};
}
