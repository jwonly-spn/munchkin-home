// 추억의 뽑기판: 번호 칸이 가득한 판이 화면 주인공이에요(시안 03).
// 판이 없으면 같은 자리에 미리 보기 판을 그리고, 옆에서 칸 수와 등수를 정해 바로 만들어요.
// 칸은 채팅(!뽑기 13)으로만 열려요. 이 화면의 칸은 보기만 해요(2026-11-10 "대신 열기 전부 빼기").
import {once as fresh,spark,timed} from './once.js';
import {pane,word,words,stepper,toggle,choose,field,fold,facts,empty,button,paint,wire,num,ico,esc} from './kit.js';

const MIN=9,MAX=100,PRIZES=30;
const cols=n=>Math.max(3,Math.min(10,Math.ceil(Math.sqrt(n))));
const first=()=>({title:'추억의 뽑기판',cells:30,blank:'꽝',prizes:[1,2,3,4].map(n=>({name:n+'등',count:n,reward:{kind:'custom',text:''}}))});
const kinds=[['custom','선물'],['lotto','복권'],['roulette','룰렛권'],['points','포인트']];
const units={lotto:'장',roulette:'장',points:'P'};
const tone=i=>i<0?'x':Math.min(i,4);
const badge=(name,i)=>`<b class="rank r${tone(i)}">${esc(name)}</b>`;
const when=at=>new Date(at).toLocaleDateString('ko-KR',{month:'long',day:'numeric'});

function cell(no,open,at,blank,answer,answerAt){
 if(!open)return `<div class="cell${answer?' seen':''}"><span class="no">${no}</span>${answer?badge(answer,answerAt):''}</div>`;
 const win=open.prize!=null;
 return `<div class="cell torn${win?' win':''}" title="${esc(no+'번 · '+(win?open.prize:blank)+(open.name?' · '+open.name:''))}"><span class="flap">${no}</span>${win?badge(open.prize,at):`<b class="none">${esc(blank)}</b>`}${open.name?`<small>${esc(open.name)}</small>`:''}</div>`;
}
function grid(b,answers){
 const n=cols(b.cells),rows=Math.ceil(b.cells/n),rank=name=>b.prizes.findIndex(p=>p.name===name);
 let html='';
 for(let i=1;i<=b.cells;i++){
  const o=b.opened?.[i],a=answers?.[i-1];
  html+=cell(i,o,o?rank(o.prize):-1,b.blank,a,a?rank(a):-1);
 }
 return `<div class="grid" data-size="${rows>8?'s':rows>6?'m':'l'}" style="--cols:${n}">${html}</div>`;
}

export function mount(box,kit){
 let draft=null,from='',answers=null,answersOf='',show='all',wheels=[],making=false;
 box.innerHTML=`<div class="top"><div class="wall"><section class="shop"><div class="sign"></div><div class="paper"></div><div class="counter"></div></section><section class="stgPane album"></section></div><div class="side"></div></div>
  <div class="stgGrid low"><div class="how"></div><div class="tickets"></div><div class="past"></div></div><div class="rest"></div>`;
 const [sign,paper,counter,album,side,how,tickets,past,rest]=['sign','paper','counter','album','side','how','tickets','past','rest'].map(c=>box.querySelector('.'+c));

 const board=()=>kit.state.board||null;
 const building=()=>!board()||board().state==='ready';
 const used=()=>draft.prizes.reduce((s,p)=>s+(Number(p.count)||0),0);
 const price=()=>kit.config.mode==='free'?(kit.config.freePer>0?`한 사람 ${num(kit.config.freePer)}번`:'누구나 마음껏'):`${num(kit.config.price)}스푼에 한 번`;

 function syncDraft(){
  const b=board(),key=b?b.id+b.state:'none';
  if(draft&&from===key)return;
  from=key;
  draft=b?{title:b.title,cells:b.cells,blank:b.blank,prizes:b.prizes.map(p=>({id:p.id,name:p.name,count:p.count,reward:!p.reward||p.reward.kind==='none'?{kind:'custom',text:''}:structuredClone(p.reward)}))}:structuredClone(first());
  // 고치던 판은 판마다 기억해요(다시 그리거나 화면을 나갔다 와도 그대로예요)
  const kept=kit.draft['@board'];
  if(kept&&building()&&(kept.of||'none')===key){draft=structuredClone(kept);delete draft.of;}
 }
 // ── 판 ──
 function paintBoard(){
  const b=building()?{...draft,opened:{}}:board(),live=board()?.state==='live',done=board()?.state==='done';
  if(answersOf!==board()?.id||!live)answers=null;
  if(building())paint(sign,`<input class="name" data-b="title" maxlength="20" aria-label="판 이름" value="${esc(draft.title)}">`);
  else paint(sign,`<h2>${esc(b.title)}</h2><p>${done?`당첨 <b>${num(b.won)}</b><i></i>꽝 <b>${num(b.openedCount-b.won)}</b>`:`남은 칸 <b>${num(b.left)}</b><i></i>남은 상품 <b>${num(b.prizeLeft)}</b>`}</p>`);
  paint(paper,grid(b,answers));
  const newest=building()?null:Object.entries(b.opened).reduce((x,y)=>!x||y[1].at>x[1].at?y:x,null);
  if(fresh('pick-open',newest?`${b.id}:${newest[0]}:${newest[1].at}`:'')&&newest)reveal(b,...newest);
  const free=n=>n<=b.cells&&!b.opened[n];
  let example=free(13)?13:7;
  if(!free(example)){example=1;while(example<b.cells&&!free(example))example++;}
  const say=`<div class="say">${word((kit.config.cmd||'!뽑기')+' '+example)}<span>${esc(price())}</span></div>`;
  if(building())paint(counter,say);
  else if(live)paint(counter,say+`<div class="row"><button type="button" class="peek" role="switch" aria-checked="${!!answers}" data-do="peek" title="이 화면에만 보여요"><i></i>답 보기</button>${b.canShuffle?button('다시 섞기',{run:'shuffle',icon:'Shuffle',kind:'line'}):''}${button('끝내기',{run:'end',kind:'line'})}${button('채팅에 알리기',{run:'announce',kind:'big',disabled:!kit.live||b.rest===true})}</div>`);
  else paint(counter,`<div class="say"><b class="stamp">끝</b><span>${num(b.openedCount)}칸 뽑았어요</span></div><div class="row">${button('판 지우기',{run:'remove',kind:'line'})}${button('새 판 만들기',{run:'renew',kind:'big'})}</div>`);
 }
 // 방금 열린 칸 하나: 모서리를 들고 한 박자 멈췄다가 뜯고, 무엇이 나왔는지 크게 보여 줘요. 움직임을 끈 PC에서는 열린 칸만 보여요.
 function reveal(b,no,o){
  const cell=paper.querySelector(`.cell:nth-child(${no})`);
  if(!cell)return;
  const peel=document.createElement('div');
  peel.className='peel';peel.setAttribute('aria-hidden','true');peel.textContent=no;
  peel.style.cssText=`left:${cell.offsetLeft}px;top:${cell.offsetTop}px;width:${cell.offsetWidth}px;height:${cell.offsetHeight}px`;
  paper.append(peel);
  const go=timed(peel,[{transform:'none'},{transform:'none',offset:.11,easing:'cubic-bezier(.2,.8,.3,1)'},{transform:'rotate(-7deg) translateY(-3px)',offset:.42},{transform:'rotate(-7deg) translateY(-3px)',offset:.59,easing:'cubic-bezier(.5,0,.8,.5)'},{transform:'translate(-18%,-115%) rotate(-24deg)',opacity:.9,offset:.9},{transform:'translate(-22%,-140%) rotate(-28deg)',opacity:0}],1160);
  if(!go)return peel.remove();
  const clear=el=>()=>el.remove();
  go.finished.then(clear(peel),clear(peel));
  const p=b.prizes.find(x=>x.name===o.prize),what=document.createElement('div');
  what.className='opened';what.setAttribute('aria-hidden','true');
  what.innerHTML=`<span>${esc([o.name,no+'번',p?.name].filter(Boolean).join(' · '))}</span><b>${esc(p?labelOf(p)||p.name:b.blank)}</b>`;
  paper.append(what);
  timed(what,[{opacity:0,transform:'scale(.8)'},{opacity:1,transform:'scale(1.03)',offset:.05},{opacity:1,transform:'none',offset:.08},{opacity:1,transform:'none',offset:.94},{opacity:0,transform:'scale(.97)'}],3800,1080).finished.then(clear(what),clear(what));
  if(p)spark(what,1200);
 }
 // ── 추억앨범 한 줄 ──
 function paintAlbum(){
  const s=kit.state,on=s.albumLinked&&kit.config.album!==false,name=s.album?.host||s.album?.name||'추억앨범';
  const now=!on?'':s.album?.text?.startsWith('⚠')?s.album.text.slice(2):s.album?.hidden?'방송을 켜면 다시 보여요':board()?.state==='live'?`${name}에 보이고 있어요`:`${name}과 연동됐어요`;
  paint(album,`${ico('Images')}<div class="grow"><b>추억앨범과 연동하면 청취자들도 판을 직접 볼 수 있어요</b>${now?`<small>${esc(now)}</small>`:''}</div>${s.albumLinked?`<label class="stgSwitch"><input type="checkbox" data-field="album" aria-label="추억앨범 연동"${on?' checked':''}><i></i></label>`:button('연동하기',{run:'link'})}`);
 }
 // ── 오른쪽 ──
 function giftField(p,i){
  const kind=p.reward.kind,types=kinds.some(([k])=>k===kind)?kinds:[...kinds,[kind,'냥']];
  const select=`<select data-p="${i}:kind" aria-label="${esc(p.name)} 상품 종류">${types.map(([k,t])=>`<option value="${k}"${k===kind?' selected':''}>${t}</option>`).join('')}</select>`;
  if(kind==='custom')return `<div class="gift">${select}<input data-p="${i}:text" maxlength="60" placeholder="상품 이름" aria-label="${esc(p.name)} 상품" value="${esc(p.reward.text||'')}"></div>`;
  const wheel=kind==='roulette'&&wheels.length>1?`<select data-p="${i}:rouletteId" aria-label="룰렛">${wheels.map(w=>`<option value="${esc(w.id)}"${w.id===(p.reward.rouletteId||'basic')?' selected':''}>${esc(w.name||w.id)}</option>`).join('')}</select>`:'';
  return `<div class="gift">${select}${wheel}<input type="number" min="1" data-p="${i}:amount" aria-label="${esc(p.name)} 상품 수" value="${esc(p.reward.amount||1)}"><em>${units[kind]||''}</em></div>`;
 }
 const total=()=>{const left=draft.cells-used();return left<0?`<b class="over">상품이 칸보다 ${num(-left)}개 많아요</b>`:`<b class="rank rx">${esc(draft.blank)}</b><span>남은 ${num(left)}칸</span>`;};
 const payment=()=>{const c=kit.config,free=c.mode==='free';
  return choose('mode',free?'free':'spoon',[['spoon','스푼'],['free','무료']],'뽑는 값')
   +(free?stepper('freePer','한 사람 몇 번',c.freePer,{min:0,max:1000,unit:'번'})+(c.freePer>0?'':'<small>0번이면 마음껏 뽑아요</small>')
    :stepper('price','한 번에',c.price,{min:1,max:10000000,unit:'스푼'})+toggle('bankPay','통장 스푼으로도 뽑기',c.bankPay!==false));};
 const builder=()=>`<section class="stgPane make"><div class="cells"><h2>칸 수</h2>${stepper('','칸 수',draft.cells,{min:MIN,max:MAX,run:'cells'})}</div>
   <div class="quick">${[9,30,50,100].map(n=>`<button type="button" data-do="cells:${n}" aria-pressed="${n===draft.cells}">${n}칸</button>`).join('')}</div>
   <div class="prizeHead"><h2>상품</h2><span>개수</span></div>
   <ol class="prizes">${draft.prizes.map((p,i)=>`<li><input class="rank r${tone(i)}" data-p="${i}:name" maxlength="20" aria-label="등수 이름" value="${esc(p.name)}">${giftField(p,i)}<div class="count"><button type="button" class="plain" data-do="less:${i}" aria-label="${esc(p.name)} 개수 줄이기">−</button><b>${p.count}</b><button type="button" class="plain" data-do="add:${i}" aria-label="${esc(p.name)} 개수 늘리기">+</button></div><button type="button" class="plain drop" data-do="drop:${i}" aria-label="${esc(p.name)} 빼기">×</button></li>`).join('')}</ol>
   ${draft.prizes.length<PRIZES?`<button type="button" class="more" data-do="rank">${ico('Plus')}${draft.prizes.length+1}등 추가</button>`:''}
   <p class="sum">${total()}</p>
   <div class="pay"><h2>뽑는 값</h2>${payment()}</div>
   ${button(making?'만드는 중…':'판 만들기',{run:'make',kind:'primary go',disabled:used()>draft.cells||making})}</section>`;
 const labelOf=p=>p?.label&&p.label!=='없음'?p.label:'';
 const prizes=b=>pane('남은 상품',b.prizes.length?`<ol class="stock">${b.prizes.map((p,i)=>`<li class="${p.left?'':'gone'}">${badge(p.name,i)}<span>${esc(labelOf(p))}</span><strong>${p.left?`${num(p.left)}<small> / ${num(p.count)}</small>`:'다 나왔어요'}</strong></li>`).join('')}</ol>`:empty('모두 꽝인 판이에요'));
 function drawn(b){
  const rank=n=>b.prizes.findIndex(p=>p.name===n),all=Object.entries(b.opened).map(([n,o])=>({n,...o})).sort((x,y)=>y.at-x.at),list=show==='win'?all.filter(o=>o.prize!=null).sort((x,y)=>rank(x.prize)-rank(y.prize)):all;
  const rows=list.map(o=>{const at=rank(o.prize),label=labelOf(b.prizes[at]);
   return `<li>${o.prize!=null?badge(o.prize,at):`<b class="rank rx">${esc(b.blank)}</b>`}<span class="grow"><b>${esc(o.name||'청취자')}</b>${label?`<small>${esc(label)}</small>`:''}</span>${o.pay==='fail'?'<em>직접 전해 주세요</em>':''}<i>${o.n}번</i></li>`;}).join('');
  return pane('누가 뽑았나요',rows?`<ol class="drawn">${rows}</ol>`:empty(all.length?'아직 당첨이 없어요':'아직 아무도 안 뽑았어요'),choose('show',show,[['all','모두'],['win','당첨만']],'보기'),'who');
 }
 function paintSide(force){
  const b=board();
  if(building())return paint(side,builder(),force);
  const failed=(kit.state.rewardErrors||[]).map(e=>`<li><b>${esc(e.nickname)}</b> ${esc(e.reward)}</li>`).join('');
  paint(side,(kit.state.restText?`<section class="stgPane"><b>${esc(kit.state.restText)}</b></section>`:'')+(failed?pane('직접 전해 주세요',`<ul class="owed">${failed}</ul>`):'')+(b.state==='done'?drawn(b)+prizes(b):prizes(b)+drawn(b)),force);
 }
 // ── 아래 ──
 function paintLow(){
  const c=kit.config,b=board(),see=c.boardCmd||'!뽑기판';
  how.hidden=building();
  if(!how.hidden)paint(how,pane('뽑는 값',payment()));
  const have=(b?.tickets||[]).filter(t=>t.have>0);
  paint(tickets,pane('뽑기권 가진 사람',have.length?`<ol class="stgPeople">${have.map(t=>`<li><span class="stgFace">${esc((t.name||'?').slice(0,1))}</span><span class="grow"><b>${esc(t.name||'청취자')}</b></span><strong>${num(t.have)}장</strong></li>`).join('')}</ol>`:empty('아직 없어요')));
  const old=(kit.state.history||[]).slice(0,6);
  paint(past,pane('지난 판',old.length?facts(old.map(h=>[`${when(h.at)} · ${h.cells}칸`,`당첨 ${h.won} / ${h.prizes}`])):empty('아직 끝난 판이 없어요')));
  // 접는 칸은 펼쳐 둔 채로 두려고 안쪽만 다시 그려요.
  if(!rest.firstChild)rest.innerHTML=fold('더 바꾸기','');
  paint(rest.querySelector('.stgFold>div'),`<div class="stgGrid two"><div class="col">${toggle('showNames','추억앨범에 뽑은 사람 이름 보이기',c.showNames!==false)}${toggle('announce','시작과 끝을 채팅에 알리기',c.announce!==false)}${building()?`<label class="stgField"><b>꽝 대신 쓸 말</b><input data-b="blank" maxlength="8" value="${esc(draft.blank)}"></label>`:''}</div>
   <div class="col">${field('cmd','뽑기 명령어',c.cmd||'!뽑기',{max:20})}${field('boardCmd','판 보기 명령어',see,{max:20})}</div></div>
   <div class="dj"><b>DJ와 매니저 명령어</b>${words([see+' 시작',see+' 끝','!뽑기권지급 별사탕 2','!뽑기권회수 별사탕 2'])}</div>`);
 }
 function update(){syncDraft();paintBoard();paintAlbum();paintSide();paintLow();}
 // 판을 고치면 판 그림과 합계는 늘 새로, 상품 줄은 줄이 바뀔 때만 다시 그려요(글을 쓰는 중에 커서가 튀지 않게).
 function touched(rows=false){
  if(building())kit.change('@board',{...structuredClone(draft),of:from});
  paintBoard();
  if(rows)return paintSide(true);
  side.querySelector('.sum').innerHTML=total();side.querySelector('.go').disabled=used()>draft.cells||making;
  for(const b of side.querySelectorAll('.quick button'))b.setAttribute('aria-pressed',b.dataset.do==='cells:'+draft.cells);
 }
 const setCells=n=>{draft.cells=Math.max(MIN,Math.min(MAX,Math.trunc(Number(n))||MIN));};
 const send=async(path,body={})=>{await kit.call('f/pick/'+path,body);if(kit.alive())await kit.refresh();};
 async function peek(){
  if(answers)answers=null;
  else{const s=await kit.call('f/pick/state?reveal=1');answers=s.board?.reveal||null;answersOf=s.board?.id;}
  if(kit.alive())paintBoard();
 }
 // 상품 이름을 비워 두면 보상 없이 등수만 알려요.
 const body=()=>({...draft,prizes:draft.prizes.map(p=>({...p,name:p.name.trim(),reward:p.reward.kind==='custom'&&!p.reward.text?.trim()?{kind:'none'}:p.reward}))});
 async function make(){
  if(making)return;
  making=true;paintSide(true);
  try{
   if(!kit.config.enabled)kit.change('enabled',true);
   await kit.save();
   await kit.call('f/pick/save',{board:body()});
   await send('start');
  }finally{making=false;if(kit.alive())update();}
 }
 wire(box,kit,{
  cells(v){setCells(v);touched(true);},
  add(i){draft.prizes[i].count++;touched(true);},
  less(i){const p=draft.prizes[i];p.count=Math.max(1,p.count-1);touched(true);},
  drop(i){draft.prizes.splice(+i,1);touched(true);},
  rank(){
   const names=new Set(draft.prizes.map(p=>p.name));let n=draft.prizes.length+1;while(names.has(n+'등'))n++;
   draft.prizes.push({name:n+'등',count:1,reward:{kind:'custom',text:''}});touched(true);
   side.querySelector('.prizes li:last-child .gift input')?.focus();
  },
  make,peek,
  async shuffle(){answers=null;await send('shuffle');kit.notify('다시 섞었어요.');},
  async announce(){await kit.call('f/pick/announce',{});kit.notify('채팅에 알렸어요.');},
  async end(){if(await kit.ask('뽑기판을 끝낼까요?','남은 칸은 더 뽑을 수 없어요.','끝내기','취소',true)){show='win';await send('end');}},
  async renew(){show='all';await send('new');},
  async remove(){if(await kit.ask('이 판을 지울까요?','누가 뽑았는지도 함께 지워져요.','지우기','취소',true))await send('remove');},
  show(v){show=v;paintSide(true);},
  mode(v){kit.change('mode',v);update();},
  link(){kit.go('album');}
 });
 box.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.set==='cells'){if(t.value>=MIN&&t.value<=MAX){setCells(t.value);touched();}return;}
  if(t.dataset.b){draft[t.dataset.b]=t.value;touched();return;}
  if(!t.dataset.p)return;
  const [i,key]=t.dataset.p.split(':'),p=draft.prizes[i];
  if(key==='name')p.name=t.value;
  else if(key==='kind'){p.reward=t.value==='custom'?{kind:'custom',text:''}:{kind:t.value,amount:1,...(t.value==='roulette'?{rouletteId:wheels[0]?.id||'basic'}:{})};touched(true);return;}
  else p.reward[key]=key==='amount'?Math.max(1,Number(t.value)||1):t.value;
  touched();
 });
 void kit.call('rewards/options').then(r=>{wheels=r?.roulettes||[];if(kit.alive()&&building())paintSide();}).catch(()=>{});
 if(board()?.state==='done')show='win';
 return {update};
}
