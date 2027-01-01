// 핀볼 룰렛: 방에 있는 사람이 구슬이 되어 굴러가고, 먼저 골인한(또는 끝까지 남은) 한 명이나 정한 등수의 사람들이 당첨이에요(2026-12-28 지원 님).
// 판은 /pinball.js 하나로 그려요. 누가 이기는지는 엔진(features/pinball.mjs)이 정한 씨앗으로 굴러가고, 청취자 페이지도 같은 씨앗을 받아요.
// 시작 = 청취자 링크 열기, 굴리기 = 정말 굴리기. 무무는 공지에(shell.js 의 pinNotice), 먼치킨 봇 · 모바일은 채팅에 링크가 올라가요.
import {CAP,COLORS,KINDS,LOOK,mount as board,parsePlaces} from '../../../pinball.js';
import {pane,toggle,choose,button,paint,wire,num,esc,ico} from './kit.js';

const kinds=[['none','없음'],['custom','선물'],['lotto','복권'],['roulette','룰렛권'],['points','포인트']];
const SAMPLE=['먼치','밤톨','여름밤','모카','별사탕'].map(name=>({name,n:1}));
const SHOWN=10,DOUBLE_MS=600,CHIPS=10;

export function mount(box,kit){
 box.innerHTML=`<div class="stgTop"><section class="stgHero pin"><div class="pinBoard"><canvas role="img" aria-label="핀볼 판"></canvas></div><div class="pinSide"><h2 role="status"></h2><div class="pinRows"></div><div class="pinKinds" role="group" aria-label="판 고르기"></div><div class="pinGo"></div></div></section><div class="side"></div></div>`;
 const q=s=>box.querySelector(s),side=q('.side');
 const c=()=>kit.config,s=()=>kit.state;
 let round=null,win='',wins=[],top='',at=0,out=[],ready='',gift='',busy=false,openedAt=0,cleared='',asking=false;
 const game=board(q('canvas'),{
  onOut:list=>{out=list;rows();},
  onLead:(name,place)=>{top=name;at=place;headline();},
  onWin:(name,list)=>{win=name;wins=list;top='';headline();rows();go();}
 });
 // 저장이 겹치면 '다른 곳에서 바뀌었어요'로 막혀요. 앞의 저장이 끝난 뒤에 이어서 저장해요.
 let saving=Promise.resolve();
 const save=()=>{const turn=saving.then(()=>kit.alive()?kit.save():undefined);saving=turn.catch(()=>{});return turn;};
 const phase=()=>round?win?'done':'roll':s().status==='wait'?'wait':'idle';
 const typed=()=>c().range==='typed';
 const places=x=>Array.isArray(x?.places)?x.places:[];
 const spots=list=>(list.length>6?list.slice(0,5).join(' · ')+'등 외 '+(list.length-5)+'개':list.join(' · ')+'등');

 function headline(){
  const p=phase(),n=round?round.names.reduce((x,r)=>x+r.n,0):s().count||0;
  const mine=round||c(),want=places(mine),who=want.length?want.length>1?want.length+'명이 당첨':want[0]+'등이 당첨':(mine.last?'끝까지 남은':'가장 먼저 골인한')+' 한 명';
  const text=(win&&places(round).length?wins.length>1?`당첨 ${wins.length}명`:`${wins[0].place}등 ${win}`:win)||(p==='roll'&&top?`${round.last?'지금 꼴찌':`지금 ${at||1}등`} ${top}`:n?`${num(n)}${typed()?'개':'명'} 중 ${who}`:typed()?'굴릴 이름을 적어 주세요':!kit.live?'방송을 켜면 방에 있는 사람이 구슬이 돼요':c().fresh?'남은 사람이 없어요':c().range==='chat'?'아직 채팅한 사람이 없어요':'뽑을 사람이 없어요');
  const h=q('.pinSide h2');if(h.textContent!==text)h.textContent=text;h.classList.toggle('won',!!win);
 }
 // 골인한 차례대로 위로. 이름이 같은 구슬이 여럿이면 개수만 옆에 적어요.
 function rows(){
  const list=round?round.names:s().people||[],color=new Map(list.map((r,i)=>[r.name,COLORS[i%COLORS.length]])),many=list.some(r=>r.n>1);
  const inn=many?[]:out,done=new Set(inn.map(o=>o.name));
  const won=new Map(wins.map(w=>[w.name,w.place]));
  const all=[...inn.map(o=>({name:o.name,place:o.rank+'등'})),...list.filter(r=>!done.has(r.name)).map(r=>({name:r.name,place:r.n>1?num(r.n)+'개':''}))];
  // 등수를 정한 판은 당첨된 사람을 모두 맨 위에, 등수를 붙여서
  if(places(round).length&&wins.length)all.unshift(...wins.map(w=>{const i=all.findIndex(r=>r.name===w.name);if(i>=0)all.splice(i,1);return{name:w.name,place:w.place+'등'};}));
  else if(win){const i=all.findIndex(r=>r.name===win);if(i>=SHOWN)all.unshift(...all.splice(i,1));}
  paint(q('.pinRows'),`<ol>${all.slice(0,Math.max(SHOWN,wins.length)).map(r=>`<li${won.has(r.name)?' class="won"':''}><i style="background:${color.get(r.name)||COLORS[0]}"></i><b>${esc(r.name)}</b><span>${r.place}</span></li>`).join('')}</ol>`);
 }
 function go(){
  const p=phase(),n=s().count||0,off=busy||p==='roll'||!kit.live||p!=='done'&&!n;
  paint(q('.pinGo'),button({idle:'시작',wait:'굴리기',roll:'굴러가는 중',done:'다시 하기'}[p],{run:p==='wait'?'roll':'start',kind:'big',disabled:off})+(s().open?button('끝내기',{run:'stop',kind:'plain'}):''));
 }
 // 화면을 다시 그리면 명단 없이 온 판을 처음부터 다시 받아요(물을 때 이미 받은 판이면 엔진이 명단을 빼요)
 function again(){
  if(asking)return;asking=true;
  kit.call('f/pinball/state').then(next=>{if(kit.alive()){Object.assign(kit.state,next);asking=false;update();}}).catch(()=>{}).finally(()=>{asking=false;});
 }
 // 굴러가는 판이 있으면 그 판을 지금 장면부터, 없으면 지금 고른 사람들을 출발선에
 function stage(){
  const r=s().round?.id===cleared?null:s().round;
  if(r&&!r.names&&r.id!==round?.id)return again();
  if(r?.names&&r.id!==round?.id){
   round=r;win=top=ready='';wins=[];out=[];
   game.reset(r.names,r.seed,r.kind,r.last,places(r));game.play(r.ago);
  }else if(!r){
   round=null;win=top='';wins=[];out=[];
   const list=s().people?.length?s().people.slice(0,60):SAMPLE,key=JSON.stringify([list,c().kind,c().last,places(c())]);
   if(key!==ready){ready=key;game.reset(list,7,c().kind,c().last===true,places(c()));}
  }
 }
 function boards(){
  const now=(round||c()).kind,lock=phase()==='roll';
  paint(q('.pinKinds'),KINDS.map(([id,full,short])=>{const l=LOOK[id];return `<button type="button" class="plain" data-do="kind:${id}" aria-pressed="${id===now}" aria-label="${full}"${lock?' disabled':''}><span style="--b:${l.bg};--l:${l.line};--d:${l.spin}"><i></i></span>${short}</button>`;}).join(''));
 }
 function prize(){
  const r=c().reward||{kind:'none'},k=gift||r.kind,wheels=kit.options.roulettes||[],types=(typed()?kinds.slice(0,2):kinds),shown=types.some(([x])=>x===k)?k:'none';
  return `<div class="gift"><b>상품</b><span><select data-set="gift" aria-label="상품 종류">${types.map(([x,t])=>`<option value="${x}"${x===shown?' selected':''}>${t}</option>`).join('')}</select>${shown==='custom'?`<input data-set="giftText" maxlength="60" placeholder="상품 이름" aria-label="상품 이름" value="${esc(r.text||'')}">`:''}${shown==='roulette'&&wheels.length>1?`<select data-set="wheel" aria-label="룰렛">${wheels.map(w=>`<option value="${esc(w.id)}"${w.id===r.rouletteId?' selected':''}>${esc(w.name||w.id)}</option>`).join('')}</select>`:''}${['lotto','roulette','points'].includes(shown)?`<input type="number" min="1" data-set="amount" aria-label="상품 수" value="${esc(r.amount||1)}"><em>${shown==='points'?'P':'장'}</em>`:''}</span></div>`;
 }
 // 몇 등이 당첨인지: 10등까지는 눌러서, 그 뒤는 적어서 더해요
 function ranks(){
  const want=places(c());if(!want.length)return '';
  const n=s().names||0,chips=[...Array.from({length:CHIPS},(_,i)=>i+1),...want.filter(x=>x>CHIPS)],far=n?want.filter(x=>x>n):[];
  return `<div class="pinRanks"><div role="group" aria-label="당첨 등수">${chips.map(x=>`<button type="button" class="plain" data-do="place:${x}" aria-pressed="${want.includes(x)}">${x}등</button>`).join('')}</div><label><span>다른 등수</span><input data-set="more" inputmode="numeric" maxlength="40" placeholder="예: 15, 20" aria-label="더할 등수"><button type="button" class="soft" data-do="more">더하기</button></label>${far.length?`<small class="far">지금은 ${num(n)}명이라 ${spots(far)}은 빼고 뽑아요.</small>`:'<small>여러 등수를 같이 눌러도 돼요. 상품은 한 사람에 하나씩 줘요.</small>'}</div>`;
 }
 function watch(){
  const x=s(),air=x.notice===true,place=air?'공지사항':'채팅';
  if(x.failed)return '<p>링크를 만들지 못했어요. 판은 그대로 굴릴 수 있어요.</p>';
  if(!x.link)return `<p>시작하면 ${place}에 실시간 링크가 올라가요</p>`;
  return `<div class="pinLink"><div><b>${ico('Check')}${air?'링크를 열었어요':x.told===false?'채팅에 링크를 올리는 중이에요':'채팅에 링크를 올렸어요'}</b><span>${esc(x.link)}</span>${air?'<small>공지사항에 올라가고, 끝나면 원래 공지로 돌아가요</small>':''}</div><button type="button" class="soft" data-copy="${esc(x.link)}">${ico('Copy')}링크 복사</button></div>`;
 }
 function settings(force){
  const x=c(),owed=s().rewardErrors||[];
  paint(side,(owed.length?pane('직접 전해 주세요',`<ul class="owed">${owed.map(e=>`<li><b>${esc(e.nickname)}</b> ${esc(e.reward)}</li>`).join('')}</ul>`):'')+
   `<section class="stgPane set"><h2>누가 당첨될까요</h2>${choose('last',places(x).length?'places':x.last===true?'last':'first',[['first','먼저 도착'],['last','꼴찌 도착'],['places','등수 정하기']],'당첨되는 사람')}${ranks()}${prize()}<hr>
   <h2>누구 중에서 뽑을까요</h2>${choose('range',x.range,[['all','방에 있는 모두'],['chat','채팅한 사람만'],['typed','직접 쓰기']],'뽑을 사람')}
   ${typed()?`<label class="pinText"><textarea data-set="text" maxlength="20000" rows="4" placeholder="먼치, 밤톨x3" aria-label="굴릴 이름">${esc(x.text||'')}</textarea><small>쉼표로 나눠요. 밤톨x50처럼 쓰면 50개예요.</small></label>`:toggle('fresh','뽑힌 사람은 빼기',x.fresh===true)+toggle('excludeManagers','매니저 빼기',x.excludeManagers===true)}<hr>
   <h2>청취자도 같이 보기</h2><div class="pinWatch"></div></section>`,force);
  const w=side.querySelector('.pinWatch');if(w)paint(w,watch());
 }
 function update(){stage();headline();rows();boards();go();settings();}

 // 엔진이 켜면서 바꾼 설정(켜짐)을 화면 사본에 맞춰요. 안 맞추면 다음 저장이 '설정이 바뀌었어요'로 막혀요.
 async function sync(){
  const fresh=await kit.call('settings');if(!kit.alive())return;
  Object.assign(kit.model,fresh);
  if(fresh.settings?.pinballSettings)c().enabled=fresh.settings.pinballSettings.enabled;
 }
 async function send(op){
  if(busy)return;busy=true;go();
  try{
   kit.problem('');await save();
   const next=await kit.call('f/pinball/'+op,{});
   if(!kit.alive())return;
   for(const k of Object.keys(kit.state))delete kit.state[k];
   Object.assign(kit.state,next);
   if(op==='start'){openedAt=Date.now();await sync();}
  }finally{busy=false;if(kit.alive())update();}
 }
 const pickKind=async(key,v)=>{if(phase()==='roll')return;if(key==='win'){kit.change('last',v==='last');kit.change('places',Array.isArray(v)?v:[]);}else kit.change(key,v);if(key==='range')gift='';ready='';if(phase()==='done'){if(s().open)await send('start');else cleared=round.id;}update();if(key==='range'||key==='win')settings(true);await save();await kit.refresh();};
 wire(box,kit,{
  start:()=>send('start'),
  roll(){if(Date.now()-openedAt<DOUBLE_MS)return;return send('roll');}, // 시작을 두 번 눌러도 바로 굴러가지 않게
  stop:()=>send('stop'),
  kind:v=>pickKind('kind',v),
  last:v=>{if(v==='places'){if(!places(c()).length)return pickKind('win',[1]);return;}return pickKind('win',v);},
  // 하나는 남겨 둬요
  place:v=>{const n=Number(v),now=places(c()),next=now.includes(n)?now.filter(x=>x!==n):[...now,n].sort((a,b)=>a-b);if(next.length)return pickKind('win',next);},
  more(){const box=side.querySelector('[data-set=more]'),add=parsePlaces(box?.value||'');if(!add.length){kit.problem('더할 등수를 숫자로 적어 주세요.');box?.focus();return;}kit.problem('');return pickKind('win',[...new Set([...places(c()),...add])].sort((a,b)=>a-b).slice(0,CAP));},
  range:v=>pickKind('range',v)
 });
 box.addEventListener('input',e=>{
  const t=e.target,k=t.dataset.set,r={...(c().reward||{})};
  if(!k)return;
  if(k==='text')return kit.change('text',t.value);
  if(k==='gift'){
   gift=t.value;
   // 이름 없는 선물은 저장하지 못해요. 이름을 쓸 때까지는 상품 없음이에요(예전 상품이 나가면 안 돼요).
   kit.change('reward',gift==='custom'||gift==='none'?{kind:'none',amount:0,text:''}:{kind:gift,amount:1,text:'',...(gift==='roulette'?{rouletteId:kit.options.roulettes?.[0]?.id||'basic'}:{})});
   settings(true);side.querySelector('[data-set=giftText]')?.focus();return;
  }
  if(k==='giftText')kit.change('reward',t.value.trim()?{kind:'custom',amount:0,text:t.value}:{kind:'none',amount:0,text:''});
  if(k==='amount')kit.change('reward',{...r,amount:Math.max(1,Number(t.value)||1)});
  if(k==='wheel')kit.change('reward',{...r,rouletteId:t.value});
 });
 box.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset?.set==='more'&&!e.isComposing){e.preventDefault();side.querySelector('[data-do=more]')?.click();}});
 // 이름을 다 적으면 출발선도 바꿔요
 box.addEventListener('change',e=>{if(e.target.dataset.set==='text')void save().then(()=>kit.refresh()).catch(err=>{if(kit.alive())kit.problem(err.message);});});
 return {update,dispose(){game.destroy();}};
}
