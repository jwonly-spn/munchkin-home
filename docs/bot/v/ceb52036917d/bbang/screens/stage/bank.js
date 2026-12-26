// 통장: 책상 위에 펼친 진짜 통장이에요. 왼쪽에서 이름을 누르면 그 사람 통장이 펼쳐지고, 더하기·빼기는 종이 전표를 한 번 거쳐요.
// 읽는 것(money.js 가 채워요) — kit.config: 통장 설정(modules/bank) · kit.options: {rows,logs,guests}(청취자 기록 directory · guests 는 봇에만 있어 보기만 하는 통장) {direct}(bank/direct + pick) {tiers} {gifts}(확인할 후원)
// 바꾸는 것 — kit.grant: 스푼 주기 · kit.change: 설정 저장
import {esc,num,pane,button,toggle,stepper,field,word,paint,wire,fold} from './kit.js';
import {art,kindOf} from './bank-art.js';
import {newTier} from '../../../bank-tiers.js';
import {label} from '../../ui/common.js';
import {oldTrades} from '../../ui/old-trades.js';

const day=t=>new Date(t).toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
// 한국 날짜로 며칠째인지. 거래 1만 줄을 1초마다 견주므로 글자를 만들지 않고 숫자로 봐요(12/24)
export const dayNo=t=>Math.floor((t+32400000)/86400000);
const clock=t=>new Date(t).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hour12:false});
const short=t=>{const [,m,d]=day(t).split('-');return Number(m)+'.'+Number(d);};
const what={spoon:'후원',wheel:'룰렛',pick:'뽑기판',mic:'목소리 변조',menu:'메뉴판',percent:'주간 이자',back:'돌려받음',broom:'당일 만료',hand:'DJ가 고침'};
const say=r=>r.reason||what[kindOf(r)];
const crest='<svg viewBox="0 0 80 80" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="40" cy="40" r="37"/><circle cx="40" cy="40" r="32" stroke-dasharray="1.5 3"/></g><g fill="currentColor"><ellipse cx="40" cy="28" rx="9" ry="11.5"/><rect x="38" y="38" width="4" height="25" rx="2"/></g></svg>';
const max=1e9;
/** 오늘 들어오고 나간 스푼. 엔진이 거래 모두로 센 값을 써요. 화면에 온 줄은 최근 것뿐이라 더하지 않아요(엔진 값이 없거나 날이 바뀌었을 때만 줄로 세요). */
export function daySum(today,now,number,lines){
 if(today&&dayNo(today.from)===now)return number==null?Object.values(today.people).reduce((a,[i,m])=>[a[0]+i,a[1]+m],[0,0]):today.people[number]||[0,0];
 return lines.filter(r=>dayNo(r.at)===now).reduce((a,r)=>[a[0]+Math.max(0,r.amount),a[1]-Math.min(0,r.amount)],[0,0]);
}

export function mount(box,kit){
 let shown=60,people=100,who=null,whoId=null,slip=null,q='',sort='balance',busy=false,last=null,asking=false,asked=null;
 const o=()=>kit.options,rows=()=>o().rows||[],logs=()=>(o().logs||[]).filter(r=>r.unit===1&&!r.field);
 // 한 사람을 열면 그 사람의 옛 거래까지 이어 받아요. 기록이 통째로 바뀌면 받은 것을 버려요.
 const trades=oldTrades(({number,after})=>o().oldLogs(number,after));let records,fresh,filled;
 const older=p=>p&&!p.guest&&o().more&&!trades.ended(p.number,1);
 const fetchOld=p=>trades.load(p.number,1).then(ok=>{if(ok&&!slip&&person()?.number===p.number){const top=book.querySelector('.lb')?.scrollTop||0;drawBook();const lb=book.querySelector('.lb');if(lb)lb.scrollTop=top;}});
 const everyone=()=>[...rows(),...(o().guests||[])],shownRows=()=>asking?rows():everyone();
 const person=()=>everyone().find(p=>p.number===who);
 // 번호는 기록을 되돌리면 다른 사람 것이 될 수 있어요. 열어 둔 사람은 id 로 따라가고, 없어졌으면 적던 주기를 닫아요
 const follow=()=>{
  if(whoId==null||person()?.id===whoId)return;
  const p=rows().find(x=>x.id===whoId);if(p){who=p.number;return;}
  who=whoId=null;if(slip){slip=null;kit.problem('청취자 목록이 바뀌었어요. 다시 골라 주세요.');}
 };
 box.innerHTML='<div class="desk"><section class="names stgPane"></section><section class="book"></section></div><div class="uses"></div><div class="rest"></div>';
 const [names,book,uses,rest]=['.names','.book','.uses','.rest'].map(s=>box.querySelector(s));
 names.innerHTML='<label class="find"><input type="search" placeholder="이름 찾기" aria-label="이름 찾기"></label><div class="sort"></div><div class="list"></div>';
 const [sorts,list]=[names.querySelector('.sort'),names.querySelector('.list')];
 names.querySelector('input').oninput=e=>{q=e.target.value.trim().toLowerCase();people=100;drawNames();};
 const sorted=()=>shownRows().filter(p=>!q||[p.nickname,p.tag,'#'+p.number].some(v=>String(v||'').toLowerCase().includes(q)))
  .sort((a,b)=>sort==='name'?String(a.nickname).localeCompare(String(b.nickname),'ko'):sort==='donated'?(b.donated||0)-(a.donated||0):b.balance-a.balance);
 function drawNames(){
  const all=shownRows();
  names.classList.toggle('asking',asking);
  sorts.hidden=!all.length;
  paint(sorts,`<div class="stgChoose" role="group" aria-label="차례">${[['balance','많은 순'],['donated','후원 순'],['name','이름 순']].map(([id,t])=>`<button type="button" data-do="sort:${id}" aria-pressed="${sort===id}">${t}</button>`).join('')}</div>`);
  const found=sorted(),count=new Map();for(const p of all)count.set(p.nickname,(count.get(p.nickname)||0)+1);
  paint(list,(asking?'<p class="whom">누구에게 줄까요?</p>':'')+(all.length?`<button type="button" class="nameRow all" data-do="all" aria-pressed="${who==null}"><span class="stgFace">${art.spoon}</span><b>모두</b><strong>${num(total())}</strong></button>`:'')
   +found.slice(0,people).map(p=>`<button type="button" class="nameRow" data-do="who:${p.number}" aria-pressed="${who===p.number}"><span class="stgFace">${esc(Array.from(p.nickname||'?')[0])}</span><b>${esc(p.nickname||p.tag||'청취자')}${count.get(p.nickname)>1?` <small>${p.tag?'@'+esc(p.tag):'#'+p.number}</small>`:''}</b><strong>${num(p.balance)}</strong></button>`).join('')
   +(found.length>people?button('더 보기',{run:'morePeople',kind:'plain moreLines'}):'')
   +(all.length&&!found.length?'<p class="none">그런 이름이 없어요</p>':!all.length?'<p class="none">아직 통장이 없어요</p>':''));
 }
 const total=()=>everyone().reduce((n,p)=>n+(p.balance||0),0);
 function drawBook(){
  if(records!==o().records){records=o().records;trades.clear();asked=null;}
  if(fresh!==o().fresh){fresh=o().fresh;if(!trades.feed(fresh||[],o().more))asked=filled=null;}
  const p=person(),near=logs().filter(r=>!p||r.number===p.number),mine=p&&!p.guest?trades.rows(p.number,1,near):near,now=dayNo(o().now||Date.now());
  if(older(p)&&!trades.opened(p.number,1)&&asked!==p.number){asked=p.number;fetchOld(p).catch(()=>{});}
  // 포인트 거래가 많으면 최근 줄에 스푼이 몇 줄뿐이에요. ‘모두’ 통장은 처음 한 번 몇 쪽만 이어 받아 채워요
  const remain=p?older(p):o().more&&!o().all;
  if(!p&&remain&&near.length<shown&&filled!==records){filled=records;o().whole(3).then(()=>{if(!slip&&!person())drawBook();}).catch(()=>{});}
  const [plus,minus]=daySum(o().today,now,p?.number,mine);
  const nick=n=>rows().find(x=>x.number===n)?.nickname||'청취자';
  const lines=mine.slice(0,shown);
  const blank=Math.max(0,8-lines.length);
  const gifts=o().gifts?.length||0;
  const top=`<div class="leaf top"><span class="crest">${crest}</span><div class="owner"><h2>${esc(p?p.nickname:(kit.bot.nickname||'내')+' 방송')} 통장${p&&kit.config.vipEnabled!==false&&kit.config.dailyWipe!==true&&p.grade?` <span class="gradeTag">${esc(p.grade)}</span>`:''}</h2>
    <p class="sum"><strong>${num(p?p.balance:total())}</strong><span>스푼</span></p></div>
   <dl class="today"><div class="in"><dt>오늘 들어왔어요</dt><dd>${plus?'+':''}${num(plus)}</dd></div><div class="out"><dt>오늘 썼어요</dt><dd>${minus?'−':''}${num(minus)}</dd></div></dl></div>`;
  const table=`<div class="leaf lines"><div class="ledger" role="table" aria-label="거래"><div class="lr lh" role="row"><span role="columnheader">${p?'날짜':'시각'}</span>${p?'':'<span role="columnheader">이름</span>'}<span role="columnheader">내용</span><span role="columnheader">들어옴</span><span role="columnheader">나감</span>${p?'<span role="columnheader">남은 스푼</span>':''}</div>
   <div class="lb">${lines.map(r=>`<div class="lr" role="row"><span class="t" role="cell">${dayNo(r.at)===now?clock(r.at):short(r.at)}</span>${p?'':`<button type="button" class="n" data-do="who:${r.number}" role="cell">${esc(nick(r.number))}</button>`}<span class="w" role="cell">${art[kindOf(r)]}<em>${esc(say(r))}</em></span><span class="in" role="cell">${r.amount>0?'+'+num(r.amount):''}</span><span class="out" role="cell">${r.amount<0?'−'+num(-r.amount):''}</span>${p?`<span class="b" role="cell">${num(r.after)}</span>`:''}</div>`).join('')}${mine.length>shown||remain?button('더 보기',{run:'more',kind:'plain moreLines'}):''}${'<div class="lr" aria-hidden="true"></div>'.repeat(blank)}</div>
   ${lines.length?'':remain?'<p class="first">옛 거래는 더 보기를 누르면 나와요</p>':'<p class="first">후원을 받으면 첫 줄이 찍혀요</p>'}</div></div>`;
  const foot=`<div class="foot">${gifts?button(`확인할 후원 ${gifts}건`,{run:'gifts',kind:'soft'}):''}${last&&(!p||p.id===last.person)?`<span class="did">${esc(last.name)} ${last.by>0?'+':'−'}${num(Math.abs(last.by))}</span>${button('되돌리기',{run:'undo',kind:'soft'})}`:''}<span class="grow"></span>${p?.guest?'<span class="did">봇에 있는 통장이에요. 방송에 들어오면 저절로 이어져요.</span>':(p?button('빼기',{run:'slip:sub',kind:'soft big'}):'')+button('스푼 더하기',{run:p?'slip:add':'whom',kind:'primary big',disabled:!rows().length||p&&!p.editable})}</div>`;
  paint(book,`<div class="cover ${p?'one':''}">${top}<i class="fold"></i>${slip&&p?paper(p):table}</div>${slip&&p?'':foot}`,true);
 }
 // 전표: 고르고 → 바뀐 뒤를 보고 → 이름과 숫자가 적힌 단추를 눌러야만 바뀌어요.
 // 엔진에는 전표를 펼쳤을 때의 잔액을 같이 보내요. 그새 바뀌었으면 엔진이 막고, 새 잔액으로 다시 보여 드려요.
 const after=p=>slip.mode==='set'?slip.n:p.balance+(slip.mode==='add'?slip.n:-slip.n);
 function paper(p){
  const next=after(p),bad=next<0||next>max,zero=slip.mode==='set'?next===p.balance:!slip.n;
  const verb={add:'더하기',sub:'빼기',set:'맞추기'}[slip.mode];
  return `<div class="leaf slip ${slip.mode}"><div class="slipHead"><div class="stgChoose" role="group" aria-label="무엇을 할까요">${[['add','더하기'],['sub','빼기'],['set','맞추기']].map(([id,t])=>`<button type="button" data-do="slip:${id}" aria-pressed="${slip.mode===id}">${t}</button>`).join('')}</div><button type="button" class="plain" data-do="close">닫기</button></div>
   <label class="much"><input type="text" inputmode="numeric" data-much aria-label="스푼 수" value="${num(slip.n)}"><span>스푼</span></label>
   <div class="coins">${[10,50,100,500,1000].map(n=>`<button type="button" data-do="coin:${n}"><i>${num(n)}</i></button>`).join('')}<button type="button" class="soft" data-do="zero">0으로</button></div>
   <label class="why"><span>이유</span><input type="text" data-why maxlength="80" value="${esc(slip.why)}" placeholder="안 써도 돼요"></label>
   <div class="turn"><span class="stgFace">${esc(Array.from(p.nickname)[0])}</span><b>${esc(p.nickname)}</b><span class="was">${num(p.balance)}</span><i>→</i><strong>${bad?'—':num(next)}</strong><span>스푼</span></div>
   <button type="button" class="primary sure" data-do="sure"${zero||bad||busy?' disabled':''}>${bad?(next<0?'남은 스푼보다 많아요':'너무 큰 수예요'):zero?'몇 스푼인지 눌러 주세요':`${esc(p.nickname)}님 통장${{add:'에 ',sub:'에서 ',set:'을 '}[slip.mode]}${slip.mode==='set'?num(next)+'스푼으로 맞추기':num(slip.n)+'스푼 '+verb}`}</button></div>`;
 }
 const menus=c=>{try{const a=JSON.parse(c.menuDefinitions||'[]');return Array.isArray(a)?a.filter(m=>m.enabled!==false).sort((x,y)=>(x.order??0)-(y.order??0)):[];}catch{return[];}};
 function drawUses(force){
  const c=kit.config,d=o().direct||{},game=id=>!o().channels||o().channels.includes(id),r=d.roulette||{},f=d.funding||{},items=menus(c);
  const tile=(icon,name,cmd,on,run,extra='')=>`<div class="use${on?'':' off'}"><label><span class="pic">${art[icon]}</span><b>${name} ${label('PLUS')}</b><input type="checkbox" data-set="${run}" aria-label="${name}에 통장 스푼 쓰기"${on?' checked':''}><i></i></label><div class="useMore">${cmd?word(cmd):''}${extra}</div></div>`;
  paint(uses,pane('모은 스푼은 여기에 써요',`<div class="useGrid">${
   tile('wheel','룰렛',r.target?.cmd||'!룰렛',d.switches?.roulette!==false&&game('roulette'),'roulette',stepper('','한 번에',r.price||30,{min:1,max:1000000,step:10,unit:'스푼',run:'spinPrice'}))}${
   tile('shield','실드','!실드 +100',c.directShield!==false&&game('shield'),'directShield')}${
   tile('target','펀딩',(f.cmd||'!펀딩')+' +100',c.directFunding!==false&&game('funding'),'directFunding',`<label class="mini"><input type="checkbox" data-set="fundingMinus"${c.fundingMinus!==false?' checked':''}${c.directFunding===false||!game('funding')?' disabled':''}><i></i>빼기도 돼요</label>`)}${
   tile('pick','뽑기판','!뽑기',d.pick!==false,'pick')}
   <button type="button" class="use go" data-do="menu"><span class="pic">${art.menu}</span><b>메뉴판</b>${items.length?`<ul>${items.slice(0,3).map(m=>`<li>${esc(m.name)}</li>`).join('')}</ul>`:''}<span class="cnt">${items.length?items.length+'가지 고치기':'메뉴 만들기'}</span></button></div>`,word('!내통장'))+(kit.bot.plus===false?`<div class="plusNote row"><p>채팅으로 스푼을 쓰는 것은 PLUS 이용권이 있을 때 돼요</p>${button('이용권 보기',{run:'plan',kind:'soft'})}</div>`:''),force);
 }
 function drawRest(force){
  const c=kit.config,t=o().tiers||[],wipe=c.dailyWipe===true,opened=[...rest.querySelectorAll('details')].map(d=>d.open);
  paint(rest,fold('등급과 이자',`<div class="two">${toggle('vipEnabled','등급 보이기',c.vipEnabled!==false&&!wipe,{disabled:wipe})}${toggle('interestEnabled','일주일마다 이자 주기',c.interestEnabled!==false&&!wipe,{disabled:wipe})}</div>${wipe?'<p class="why">아래 ‘그날 안 쓴 스푼 지우기’를 끄면 켤 수 있어요</p>':''}
    <div class="steps">${t.map((x,i)=>`<div class="step" style="--i:${i}"><input class="emo" data-tier="${i}:emoji" value="${esc(x.emoji)}" aria-label="등급 그림" maxlength="8"><input data-tier="${i}:name" value="${esc(x.name)}" aria-label="등급 이름" maxlength="20">${stepper('','',x.threshold,{max:1e9,step:100,unit:'스푼부터',run:'tier:'+i+':threshold'})}${stepper('','',x.rate,{max:100,step:1,unit:'% 이자',run:'tier:'+i+':rate'})}<label class="mini"><input type="checkbox" data-set="tier:${i}:enabled"${x.enabled!==false?' checked':''} aria-label="${esc(x.name)} 쓰기"><i></i></label><button type="button" class="plain" data-do="dropTier:${i}">빼기</button></div>`).join('')}</div>${button('등급 더하기',{run:'addTier'})}`)
   +fold('그 밖의 설정',`${toggle('donationNotice','후원이 쌓이면 채팅으로 알리기',c.donationNotice!==false)}${toggle('dailyWipe','그날 안 쓴 스푼 지우기',wipe,{line:'방송 날이 바뀌면 모두의 남은 스푼이 0이 돼요'})}
    ${field('djTags','통장을 같이 고칠 사람 (#번호나 닉네임)',c.djTags||'',{placeholder:'예: #2, #5'})}<div class="row">${button('스티커를 받으면 더 넣기',{run:'bonus'})}${button('여러 명에게 주기',{run:'many'})}</div>`),force)&&rest.querySelectorAll('details').forEach((d,i)=>{d.open=opened[i]===true;});
 }
 function update(force){
  follow();drawNames();
  if(!slip)drawBook();
  else if(!busy&&person()&&person().balance!==slip.from){slip.from=person().balance;typed('[data-much]')||typed('[data-why]')||drawBook();}
  drawUses(force);drawRest(force);
 }
 // 전표를 다시 그려도 쓰던 칸에 그대로 있게
 function typed(sel){const i=book.querySelector(sel);if(!i||i!==document.activeElement)return false;const at=i.selectionStart;drawBook();const n=book.querySelector(sel);n.focus();n.setSelectionRange(at,at);return true;}
 const open=(n,mode)=>{shown=60;asked=null;who=n;asking=false;const p=person();whoId=p?.id??null;slip=mode&&p&&!p.guest?{mode,n:mode==='set'?p.balance:0,why:'',from:p.balance,id:crypto.randomUUID()}:null;drawNames();drawBook();};
 // 전표를 고치면 새 요청이에요(같은 요청 번호는 엔진이 한 번만 바꿔요).
 const fix=()=>{if(slip){slip.id=crypto.randomUUID();slip.from=person().balance;}};
 wire(box,kit,{
  sort(v){sort=v;drawNames();},morePeople(){people+=100;drawNames();},async more(){
   const p=person(),had=(p?trades.rows(p.number,1,logs().filter(r=>r.number===p.number)):logs()).length;
   if(had<=shown){if(older(p))await fetchOld(p);else if(!p&&o().more&&!o().all)await o().whole();}
   if(person()?.number!==p?.number||slip)return;
   shown+=100;const top=book.querySelector('.lb').scrollTop;drawBook();book.querySelector('.lb').scrollTop=top;},all(){last=null;open(null);},
  who(n){open(Number(n),asking?'add':null);},
  whom(){asking=true;drawNames();names.querySelector('input').focus();},
  slip(mode){if(slip){slip.mode=mode;slip.n=mode==='set'?person().balance:0;fix();drawBook();}else open(who,mode);},
  close(){slip=null;drawBook();},
  coin(n){slip.n=Math.min(max,(slip.mode==='set'&&slip.n===person().balance?0:slip.n)+Number(n));fix();drawBook();},
  zero(){slip.n=0;fix();drawBook();},
  async sure(){
   const p=person();if(busy||!p||!slip)return;busy=true;drawBook();
   const by=after(p)-p.balance,sent=slip;
   try{
    const warning=await kit.grant({number:p.number,id:p.id,mode:sent.mode,amount:sent.n,memo:sent.why.trim(),requestId:sent.id,expected:sent.from});
    last={person:p.id,name:p.nickname,by};if(slip===sent)slip=null;kit.problem(warning);
   }catch(e){follow();if(slip&&(e.code==='BALANCE_CHANGED'||person()?.balance!==slip.from))fix();throw e;}
   finally{busy=false;if(kit.alive()){drawNames();drawBook();}}
  },
  async undo(){
   const l=last,p=rows().find(x=>x.id===l?.person);if(busy||!l)return;if(!p)throw Error('청취자 목록이 바뀌었어요. 다시 골라 주세요.');busy=true;
   try{const warning=await kit.grant({number:p.number,id:p.id,mode:l.by>0?'sub':'add',amount:Math.abs(l.by),memo:'되돌리기',requestId:l.id||=crypto.randomUUID(),expected:l.from??=p.balance});last=null;kit.problem(warning);}
   catch(e){follow();if(e.code==='BALANCE_CHANGED'){l.id=null;l.from=null;}throw e;}
   finally{busy=false;if(kit.alive()){drawNames();drawBook();}}
  },
  menu(){kit.go('menu');},plan(){kit.go('settings','5');},gifts(){kit.go('people','gifts');},bonus(){kit.go('people','bonus');},many(){kit.go('people','multi');},
  addTier(){const t=o().tiers;kit.change('tiers',[...t,{...newTier(t),emoji:'⭐',name:'새 등급'}]);drawRest(true);},
  dropTier(i){kit.change('tiers',o().tiers.filter((_,n)=>n!==Number(i)));drawRest(true);}
 });
 box.addEventListener('input',e=>{
  if(e.target.matches('[data-much]')){slip.n=Math.min(max,Number(e.target.value.replace(/\D/g,''))||0);fix();drawBook();const i=book.querySelector('[data-much]');i.focus();i.setSelectionRange(i.value.length,i.value.length);}
  if(e.target.matches('[data-why]')){slip.why=e.target.value;fix();}
 });
 box.addEventListener('change',async e=>{
  const t=e.target,key=t.dataset.set||t.dataset.field;
  if(t.dataset.tier){const [i,name]=t.dataset.tier.split(':'),v=t.value.trim();if(name==='name'&&!v){t.value=o().tiers[i].name;return kit.notify('등급 이름을 적어 주세요.');}return tier(i,name,v);}
  if(!key)return;
  const v=t.type==='checkbox'?t.checked:t.type==='number'?(t.value!==''&&t.valueAsNumber>=Number(t.min)&&t.valueAsNumber<=Number(t.max)&&(key.endsWith(':rate')||Number.isInteger(t.valueAsNumber))?t.valueAsNumber:null):t.value;
  if(v===null){t.value=t.defaultValue;return kit.notify('쓸 수 있는 수로 적어 주세요.');}
  if(key.startsWith('tier:')){const [,i,name]=key.split(':');return tier(i,name,v);}
  if(key==='dailyWipe'&&v&&!await kit.ask('그날 안 쓴 스푼 지우기','방송 날이 바뀌면 모두의 남은 스푼이 0이 되고 되돌릴 수 없어요.','켜기')){t.checked=false;return;}
  if(!kit.alive())return;
  const game={roulette:'roulette',directShield:'shield',directFunding:'funding'}[key];
  if(v&&game&&o().channels&&!o().channels.includes(game))try{await kit.channel(game);}catch(e){t.checked=false;return kit.problem(e.message);}
  kit.change(key,v);
  drawUses(true);if(['dailyWipe','vipEnabled','interestEnabled'].includes(key)){drawRest(true);if(!slip)drawBook();}
 });
 function tier(i,name,value){const rows=o().tiers.map((t,n)=>n===Number(i)?{...t,[name]:value}:t),moved=name==='threshold';kit.change('tiers',rows);if(moved)drawRest(true);}
 return {update};
}
