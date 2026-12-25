// 추첨: 방에 있는 사람 중에서 뽑아요. 방법은 셋이에요(12/22 지원 님 "합치기" — 추첨과 럭키 드로우를 한 화면으로).
// one = 통이 돌고 한 명이 바로 나와요(f/lucky/run) · first = 무대에서 한 명씩 뽑혀요 · last = 끝까지 남은 한 명이 당첨.
// 엔진과 저장된 설정은 features/lucky.mjs 하나예요. !추첨 명령어와 채팅 말만 예전처럼 miscSettings 에 있어요.
// lucky.js 도 이 화면을 써요. 그때는 무대가 먼저 열려요.
import {pane,word,words,stepper,toggle,choose,field,fold,facts,empty,button,paint,wire,num,esc} from './kit.js';
import {machine,shuffle,star,starBall} from './draw-drum.js';
import {once as fresh,spark,timed} from './once.js';
import {motion} from '../../ui/motion.js';

// 사람 한 명 = 번호 공 하나. 뽑힌 사람은 별 공이에요.
const ink=['#f2c46d','#e88f7e','#69b9e6','#6cc9ab'];
const person=i=>`<i class="num" style="--c:${ink[i%4]}">${i+1}</i>`;
const prizeBall=`<svg class="gold" viewBox="-50 -50 100 100" aria-hidden="true"><path d="${star}" fill="#8a500c"/></svg>`;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const SHOWN=30;
const kinds=[['none','없음'],['custom','선물'],['lotto','복권'],['roulette','룰렛권'],['points','포인트']];

export function mount(box,kit,{how:opened='one'}={}){
 let seen='',kind='',spin=false;
 box.classList.add('stg-draw');
 box.innerHTML='<div class="stgTop"><section class="stgHero hall"></section><div class="side"></div></div><div class="stgGrid low"><div class="today"></div><div class="past"></div><div class="told"></div></div><div class="extra"></div>';
 const [hall,side,today,past,told,extra]=['hall','side','today','past','told','extra'].map(c=>box.querySelector('.'+c));
 const c=()=>kit.config,mode=()=>(kit.draft['@how']??opened)==='one'?'one':c().mode==='last'?'last':'first';
 // 채팅으로 여러 명 뽑기를 시작했으면 '한 명 바로'를 골라 두었어도 무대를 보여 줘요.
 const drum=()=>spin||mode()==='one'&&!kit.state.active;
 const last=()=>{const l=kit.state.last;return l&&['done','empty','stop'].includes(l.reason)&&seen!==String(l.endedAt)&&l.one===(mode()==='one')?l:null;};
 // 객석. rows: [{name,out}] 또는 사람 수
 function crowd(rows,total=rows.length){
  // 다 못 그릴 만큼 많으면 남은 사람부터 그리고, + 숫자도 남은 사람만 세요
  const left=rows.filter(r=>!r.out),many=rows.length>SHOWN&&left.length<rows.length;
  const show=(many?[...left,...rows.filter(r=>r.out)]:rows).slice(0,SHOWN),rest=many?left.length-SHOWN:total-show.length;
  return `<div class="crowd${rows.some(r=>r.name)?'':' plain'}">${show.map((r,i)=>`<span class="${r.out?'out':''}">${person(r.i??i)}${r.name?`<small>${esc(r.name)}</small>`:''}</span>`).join('')}${rest>0?`<b class="rest">+${num(rest)}</b>`:''}</div>`;
 }
 const misc=(k,def)=>kit.model.settings?.miscSettings?.[k]||def;
 const none=()=>c().fresh?'남은 사람이 없어요':c().range==='chat'?'아직 채팅한 사람이 없어요':'뽑을 사람이 없어요';
 const won=r=>r.winnerTotal??r.winners.length;
 const blank=n=>Array.from({length:Math.max(0,n)},(_,i)=>({i}));
 const winner=(name,big)=>`<div class="spot on${big?' big':''}">${prizeBall}<b>${esc(name)}</b></div>`;
 const hidden=(label='')=>`<div class="spot"><i>?</i>${label?`<b>${esc(label)}</b>`:''}</div>`;
 function seats(names,target){
  const size=Math.max(names.length+(target?0:1),target||0);
  if(size===1&&names.length)return `<div class="spots">${winner(names[0],true)}</div>`;
  const from=Math.max(0,Math.min(names.length-(names.length===size?5:4),size-5)),cells=[];
  for(let i=from;i<Math.min(size,from+5);i++)cells.push(names[i]?winner(names[i]):hidden(target||i>=names.length?`${i+1}번째`:''));
  return `<div class="spots">${cells.join('')}</div>`;
 }
 function paintDrum(){
  const l=spin?null:last(),won=l?.winners[0]||'',n=kit.live?kit.state.room||0:0;
  const title=won?`${num(l.pool)}명 중 한 명`:spin?`${num(n)}명 추첨 중`:n?`${num(n)}명 중 한 명`:kit.live?none():'방송을 켜면 방에 있는 사람이 통에 들어와요';
  hall.dataset.phase=spin?'spin':won?'won':'';
  // 통은 따로 두어요. 사람 수가 바뀌어도 튀는 공이 끊기지 않아요.
  if(!hall.querySelector('.glass'))paint(hall,'<h2></h2><div class="glass"></div><div class="foot"></div>');
  hall.querySelector('h2').textContent=title;
  const glass=hall.querySelector('.glass');
  if(!spin||!glass.firstChild)paint(glass,machine(won?l.pool-1:n)+(won?`<div class="winner">${prizeBall}<b class="${[...won].length>6?'long':''}">${esc(won)}</b><span>${l.reward&&l.reward!=='없음'?esc(l.reward)+' 당첨':'당첨'}</span></div>`:''));
  if(fresh('draw-win',won?String(l.endedAt):'')&&won)reveal(glass);
  paint(hall.querySelector('.foot'),`<div class="act"><div class="cmd">${word(misc('pickCmd','!추첨'))}<small>DJ와 매니저만</small></div>${button(won?'한 명 더 뽑기':spin?'두근두근':'뽑기',{run:'draw',kind:'big',disabled:!n||spin})}</div>`);
 }
 // 별 공이 튀어나온 뒤 이름이 열려요. 움직임을 끈 PC에서는 이름만 바로 보여요.
 function reveal(glass){
  const win=glass.querySelector('.winner');
  glass.insertAdjacentHTML('beforeend',starBall);
  const pop=glass.lastElementChild,go=timed(pop,[{transform:'translateY(40%) scale(.12)'},{transform:'translateY(-7%) scale(1.06)',offset:.4},{transform:'none',offset:.55},{transform:'none',opacity:1,offset:.86},{transform:'scale(1.12)',opacity:0}],700);
  if(!go)return pop.remove();
  go.finished.then(()=>pop.remove(),()=>pop.remove());
  motion(win,{opacity:['0','1'],transform:['scale(.86)','none']},220,560);spark(win,600);
 }
 function paintHall(){
  const look='stgHero '+(drum()?'room':'hall');
  if(hall.className!==look){hall.className=look;hall.textContent='';delete hall.dataset.phase;}
  if(drum())return paintDrum();
  const s=kit.state,a=s.active,l=last();
  if(a){
   const first=a.mode==='first',rows=a.people?a.people.map((p,i)=>({...p,i})):blank(a.remain);
   const title=first?(a.target?`${num(a.target)}명 중 ${num(won(a))}명 나왔어요`:`${num(won(a))}명 뽑았어요`):`${num(a.remain)}명 남았어요`;
   paint(hall,`<h2>${title}</h2>${first?seats(a.winners,a.target):`<div class="spots">${hidden('마지막 한 명')}</div>`}
    ${crowd(rows,Math.max(rows.length,a.remain))}<div class="act">${button(first?'다음 당첨자':'다음 탈락',{run:'next',kind:'big',disabled:a.auto})}<button type="button" class="auto" role="switch" aria-checked="${!!a.auto}" data-do="auto"><i></i>${a.auto&&a.nextIn!=null?`${num(a.nextIn)}초 뒤 다음`:'저절로 넘기기'}</button>${button('끝내기',{run:'finish',kind:'line'})}</div>`);
  }else if(l){
   paint(hall,`<h2>${l.winners.length?l.mode==='last'?`${num(l.pool)}명 중 마지막 한 명`:`${num(l.pool)}명 중 ${num(won(l))}명 당첨`:'당첨자 없이 끝났어요'}</h2>${l.winners.length?`<div class="spots${l.winners.length>5?' many':''}">${l.winners.map(n=>winner(n,l.winners.length===1)).join('')}</div>`:''}
    ${crowd(blank(Math.min(12,l.pool-won(l))))}<div class="act">${button('다시 하기',{run:'again',kind:'big'})}</div>`);
  }else{
   const n=kit.live?s.room||0:0,rows=n?(s.people?s.people.map((p,i)=>({...p,i})):blank(n)):[];
   paint(hall,`<h2>${n===1&&mode()==='last'?'두 명부터 할 수 있어요':n?`지금 ${num(n)}명이 모였어요`:kit.live?none():'방송을 켜면 사람들이 모여요'}</h2>${mode()==='first'?seats([],c().winMode==='open'?0:c().winners||1):`<div class="spots">${hidden('마지막 한 명')}</div>`}
    ${n?crowd(rows,n):'<div class="crowd plain ghost">'+blank(10).map((_,i)=>`<span>${person(i)}</span>`).join('')+'</div>'}<div class="act">${button('시작하기',{run:'begin',kind:'big',disabled:!n||s.busy||mode()==='last'&&n<2})}</div>`);
  }
 }
 // ── 옆 ──
 const dot=(x,y,r,i,o=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${ink[i]}" opacity="${o}"/>`,win=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#e2a53e"/><path transform="translate(${x} ${y}) scale(${r/62})" d="${star}" fill="#fff"/>`;
 const how=[['one','한 명 바로',`<svg viewBox="0 0 122 62" aria-hidden="true"><circle cx="61" cy="29" r="27" fill="#1c4249" stroke="#4fae9b" stroke-width="3"/>${dot(47,20,6,0)}${dot(75,20,6,1)}${dot(44,37,6,2)}${dot(78,37,6,3)}${win(61,30,11)}<rect x="40" y="55" width="42" height="6" rx="3" fill="#4a737b"/></svg>`],['first','여러 명 하나씩',`<svg viewBox="0 0 122 62" aria-hidden="true">${win(25,31,15)}${win(61,31,15)}${dot(97,31,15,2,.45)}</svg>`],['last','마지막 한 명',`<svg viewBox="0 0 122 62" aria-hidden="true">${dot(25,31,15,1,.4)}${dot(61,31,15,2,.4)}${win(97,31,15)}<path d="M14 20l22 22M36 20 14 42M50 20l22 22M72 20 50 42" stroke="#e2473d" stroke-width="4" stroke-linecap="round"/></svg>`]];
 const prize=()=>mode()==='one'?'oneReward':'reward';
 function gift(){
  const r=c()[prize()]||{kind:'none'},k=kind||r.kind,wheels=kit.options.roulettes||[],types=kinds.some(([x])=>x===k)?kinds:[...kinds,[k,'냥']];
  return `<div class="gift"><b>상품</b><span><select data-set="kind" aria-label="상품 종류">${types.map(([x,t])=>`<option value="${x}"${x===k?' selected':''}>${t}</option>`).join('')}</select>${k==='custom'?`<input data-set="text" maxlength="60" placeholder="상품 이름" aria-label="상품 이름" value="${esc(r.text||'')}">`:''}${k==='roulette'&&wheels.length>1?`<select data-set="wheel" aria-label="룰렛">${wheels.map(w=>`<option value="${esc(w.id)}"${w.id===r.rouletteId?' selected':''}>${esc(w.name||w.id)}</option>`).join('')}</select>`:''}${['lotto','roulette','points'].includes(k)?`<input type="number" min="1" data-set="amount" aria-label="상품 수" value="${esc(r.amount||1)}"><em>${k==='points'?'P':'장'}</em>`:''}</span></div>`;
 }
 function paintSide(force){
  const s=kit.state,a=spin?null:s.active,l=drum()?null:last(),x=c(),m=mode();
  const owed=(s.rewardErrors||[]).length?pane('직접 전해 주세요',`<ul class="owed">${s.rewardErrors.map(e=>`<li><b>${esc(e.nickname)}</b> ${esc(e.reward)}</li>`).join('')}</ul>`):'';
  if(a||l){
   const r=a||l,falling=a?.mode==='last',rows=falling?(a.lastShown?.names||[]):r.winners;
   return paint(side,owed+pane(falling?'방금 떨어진 사람':'당첨자',rows.length?`<ol class="won">${rows.map((n,i)=>`<li>${falling?'':`<i>${num(won(r)-rows.length+i+1)}</i>`}<b>${esc(n)}</b></li>`).join('')}</ol>`:empty('아직 없어요'),r.reward&&r.reward!=='없음'?`<span class="prize">${esc(r.reward)}</span>`:'','winners'),force);
  }
  paint(side,owed+`<section class="stgPane set"><h2>어떻게 뽑을까요</h2><div class="how">${how.map(([id,text,art])=>`<button type="button" data-do="mode:${id}" aria-pressed="${id===mode()}">${art}<b>${text}</b></button>`).join('')}</div>
   ${m==='one'?'':m==='first'?(x.winMode==='open'?'':stepper('winners','당첨자',x.winners||1,{min:1,max:50,unit:'명'}))+toggle('','그만할 때까지 계속 뽑기',x.winMode==='open',{run:'open'}):toggle('','여러 명씩 떨어뜨리기',x.dropMode!=='one',{run:'batch',line:'다섯 명 남으면 한 명씩'})}
   ${gift()}
   <h3>누구 중에서 뽑을까요</h3>${choose('range',x.range==='chat'?'chat':'all',[['all','방에 있는 모두'],['chat','채팅한 사람만']],'뽑을 사람')}${toggle('fresh','뽑힌 사람은 빼기',x.fresh===true)}${toggle('excludeManagers','매니저 빼기',x.excludeManagers===true)}</section>`,force);
 }
 let switched=kit.model.channels?.includes('draw');
 function update(){
  // 맨 윗줄 스위치는 럭키 드로우 켜짐도 같이 바꿔요. 바뀐 설정을 읽어 와야 다음 저장이 막히지 않아요.
  const on=kit.model.channels?.includes('draw');
  if(on!==switched){switched=on;void sync().catch(()=>{});}
  const x=c(),old=(kit.state.history||[]).slice(0,5);
  paintHall();paintSide();
  const rows=kit.state.winners||[],count=kit.state.winnerCount||rows.length;
  paint(today,pane('이번 방송에서 뽑힌 사람',rows.length?`<ol class="stgPeople">${rows.slice(0,5).map((w,i)=>`<li><i class="ball">${num(count-i)}</i><span class="grow"><b>${esc(w.name)}</b></span><small>${new Date(w.at).toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'})}</small></li>`).join('')}</ol>`:empty('아직 없어요')));
  paint(past,pane('지난 판',old.length?facts(old.map(h=>[new Date(h.at).toLocaleDateString('ko-KR',{month:'long',day:'numeric'})+(h.reward&&h.reward!=='없음'?' · '+h.reward:''),`${num(h.pool)}명 중 ${num(h.winners)}명 당첨`])):empty('아직 없어요')));
  paint(told,pane('DJ와 매니저 명령어',words(mode()==='one'?[misc('pickCmd','!추첨')]:[x.cmd||'!럭키드로우',x.nextCmd||'!다음',x.autoCmd||'!자동',x.stopCmd||'!멈춤',(x.cmd||'!럭키드로우')+' 3명',(x.cmd||'!럭키드로우')+' 마지막',(x.cmd||'!럭키드로우')+' 끝'])));
  if(!extra.firstChild)extra.innerHTML=fold('더 바꾸기','');
  paint(extra.querySelector('.stgFold>div'),`${stepper('autoSec','저절로 넘길 때',x.autoSec||5,{min:3,max:30,unit:'초마다'})}<div class="stgGrid two">${field('','한 명 바로 명령어',misc('pickCmd','!추첨'),{max:20,run:'pickCmd'})}${field('','한 명 바로 채팅 말',misc('pickMsg','🎉 {nickname}님 당첨!'),{max:300,run:'pickMsg'})}${field('cmd','여러 명 뽑기 명령어',x.cmd||'!럭키드로우',{max:20})}${field('nextCmd','다음 명령어',x.nextCmd||'!다음',{max:20})}${field('autoCmd','저절로 넘기기 명령어',x.autoCmd||'!자동',{max:20})}${field('stopCmd','멈춤 명령어',x.stopCmd||'!멈춤',{max:20})}</div>${kit.auto?.()||''}<small>{nickname} 자리에 뽑힌 사람 이름이 들어가요</small>`);
 }
 // 봇이 켜면서 바꾼 설정(켜짐)을 화면 사본에 맞춰요. 안 맞추면 다음 저장이 '설정이 바뀌었어요'로 막혀요.
 async function sync(){
  const fresh=await kit.call('settings');
  if(!kit.alive())return;
  Object.assign(kit.model,fresh);
  if(fresh.settings?.luckySettings)c().enabled=fresh.settings.luckySettings.enabled;
 }
 async function send(op,body={}){
  await kit.save();
  // 추첨을 꺼 두었으면 뽑기를 누를 때 켜요. 누른 사람이 DJ예요.
  if(kit.id==='draw'&&kit.model.channels&&!kit.model.channels.includes('draw'))kit.model.channels=(await kit.call('play-channel',{id:'draw',on:true})).channels;
  const next=await kit.call('f/lucky/'+op,body);
  // 엔진이 돌려준 새 상태를 바로 그려요(다른 조회가 도는 중이면 refresh 는 아무것도 안 해요).
  if(kit.alive()){Object.assign(kit.state,next);update();}
  if(op==='start'||op==='run')await sync();
  return next;
 }
 // 같은 단추는 두 번 눌러도 한 번만. 앞 일이 끝나야 다음을 받아요.
 const once=fn=>{
  let doing=false;
  return async()=>{
   if(doing)return;
   doing=true;
   try{kit.problem('');await fn();}finally{doing=false;}
  };
 };
 // 켜고 끄는 단추는 저장하는 사이에 한 번 더 누르면 끝난 뒤 다시 바꿔요(보이는 것과 다르게 멈춰 있지 않게).
 const turning=fn=>{
  let doing=false,more=false;
  return async()=>{
   if(doing){more=!more;return;}
   doing=true;
   try{kit.problem('');do{more=false;await fn();}while(more&&kit.alive());}finally{doing=more=false;}
  };
 };
 // !추첨 명령어와 채팅 말은 다른 묶음(miscSettings)이라 따로 저장해요. 그 묶음의 메모 같은 것은 그대로 둬요.
 // 두 칸을 잇달아 고쳐도 하나가 빠지지 않게 차례로 저장해요.
 let line=Promise.resolve();
 const saveMisc=(key,value)=>line=line.catch(()=>{}).then(()=>saveOne(key,value));
 async function saveOne(key,value){
  if(!value||value===misc(key,''))return;
  await kit.save();
  const m=await kit.call('settings'),miscSettings={...m.settings.miscSettings,[key]:value};
  const saved=await kit.call('settings',{accountId:kit.bot.accountId,revision:m.revision,groupRevisions:m.groupRevisions,changes:{miscSettings}});
  if(!kit.alive())return;
  m.settings.miscSettings=miscSettings;Object.assign(kit.model,m,saved);
  kit.notify('저장했어요.');update();
 }
 wire(box,kit,{
  async range(v){if(spin)return;kit.change('range',v);update();await kit.save();await kit.refresh();},
  mode(v){if(spin)return;kit.change('@how',v==='one'?'one':'stage');if(v!=='one'){kit.change('mode',v);if(kit.model.channels?.includes('draw')&&!c().enabled)kit.change('enabled',true);}kind='';seen=String(kit.state.last?.endedAt);update();},
  async draw(){
   if(spin)return;
   kit.problem('');seen=String(kit.state.last?.endedAt);
   spin=true;update();shuffle(hall,1700);
   try{
    const key=crypto.randomUUID();
    await pause(1600);
    // 화면을 옮겨 가면 뽑지 않아요. 통이 멈춘 뒤에 뽑아야 채팅이 화면보다 먼저 알려 주지 않아요.
    if(!kit.alive())return;
    await send('run',{key});
    if(kit.alive())await kit.refresh();
   }finally{spin=false;if(kit.alive())update();}
  },
  begin:once(async()=>{await send('start');await kit.refresh();}),
  async finish(){if(await kit.ask('여기서 끝낼까요?',kit.state.active?.winners.length?'지금까지 뽑힌 사람이 당첨이에요.':'당첨자 없이 끝나요.','끝내기','취소',true)){if(kit.state.active)await send('stop');await kit.refresh();}},
  next:once(async()=>{await send('next');await kit.refresh();}),
  auto:turning(async()=>{await send('auto',{on:!kit.state.active?.auto});await kit.refresh();}),
  again(){seen=String(kit.state.last?.endedAt);update();}
 });
 box.addEventListener('input',e=>{
  const t=e.target,k=t.dataset.set,r={...(c()[prize()]||{})};
  if(!k)return;
  if(k==='open'){kit.change('winMode',t.checked?'open':'count');update();return;}
  if(k==='batch'){kit.change('dropMode',t.checked?'batch':'one');return;}
  if(k==='kind'){
   kind=t.value;
   // 이름 없는 선물은 저장하지 못해요. 이름을 쓸 때까지는 상품 없음이에요(예전 상품이 나가면 안 돼요).
   kit.change(prize(),kind==='custom'?{kind:'none',amount:0,text:''}:{kind,amount:kind==='none'?0:1,text:'',...(kind==='roulette'?{rouletteId:kit.options.roulettes?.[0]?.id||'basic'}:{})});
   paintSide(true);side.querySelector('[data-set=text]')?.focus();return;
  }
  if(k==='text')kit.change(prize(),t.value.trim()?{kind:'custom',amount:0,text:t.value}:{kind:'none',amount:0,text:''});
  if(k==='amount')kit.change(prize(),{...r,amount:Math.max(1,Number(t.value)||1)});
  if(k==='wheel')kit.change(prize(),{...r,rouletteId:t.value});
 });
 box.addEventListener('change',e=>{
  const k=e.target.dataset.set;
  if(k==='pickCmd'||k==='pickMsg')void saveMisc(k,e.target.value.trim()).catch(err=>{if(kit.alive())kit.problem(err.message);});
 });
 return {update};
}
