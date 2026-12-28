// 놀이 작은 창(2026-12-22 지원 님 "PIP는 항상 방송중에 띄워놔 갑자기 생기는게 아니고"): 방송 내내 떠 있고 방송이 끝나면 사라져요.
//  보여 줄 차례: ① 도는 판 ② 청취자 명령어로 방금 나온 결과(온 차례대로 하나씩) ③ 열려 있는 뽑기판 ④ 쉬는 모습.
//  ①이 도는 동안 ②는 그림 아래 한 줄 글로만 알려요. 닫기는 없고 접기만 있어요.
//  무엇이 도는지는 1초마다 받는 봇 상태의 pip(engine/play-pip.mjs)로 알아요. 도는 판이 있을 때만 그 판 하나를 더 물어요.
//  그림은 play-scenes/, 글과 단추는 game-pip-view.js, 차례는 game-pip-line.js 에 있어요. 그림을 못 읽으면 글로 보여요.
//  아무 데나 잡아 옮기고 가장자리를 끌어 크기를 바꿔요(pip-size.js). 핀볼 룰렛은 세로로 긴 판이라 창이 저절로 그 크기가 되고, 바꾼 크기도 따로 기억해요.
//  키우기 보스전 작은 창(/kiugi-home/pip.js)과 자리 셈이 같고, 둘이 겹치면 이 창이 비켜요.
import {request,READ_TIMEOUT} from '../api.js';
import {esc,notify} from './common.js';
import {gamePic} from './game-pics.js';
import {GAMES} from './game-pip-view.js';
import {scenes,pickScene,quickSteps} from './game-pip-scene.js';
import {QUICK,newsLine,say} from './game-pip-line.js';
import {addWords} from './game-pip-words.js';
import {playScenes,sceneTheme} from './play-scenes.js';
import {pageHidden} from '../../board-kit.js';
import {pipDrag} from '../../pip-size.js';
import {look as wear} from '../look-name.js';
import {botActions,botAct,botLead,botInfo} from './game-pip-bot.js';

export {GAMES};
export const DONE_MS=8000,LINGER_MS=2500,LINE_MS=2600,SURE_MS=3000,PRESS_MS=700;
const PLACE_KEY='jun.mumu.game-pip',OFF_KEY='jun.mumu.game-pip.off',EDGE=8,GAP=10,LOOK_MS=400,RETRY_MS=3000,NARROW=1180,SHORT=768;
// 핀볼 판이 저절로 뜨는 크기: 화면 높이와 폭에서 이만큼까지, 너무 크지는 않게
const PIN_TALL=.72,PIN_WIDE=.62,PIN_MOST=1.25;
const NAMES={...Object.fromEntries([...Object.entries(GAMES),...Object.entries(QUICK)].map(([id,g])=>[id,g.name]))};

const saved=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const keep=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{/* 이번에 켜 둔 동안만 기억해요. */}};
// 놀이마다 끄기. 처음엔 모두 켜져 있어요.
let off=null;
const offList=()=>off??=(list=>Array.isArray(list)?list.filter(id=>Object.hasOwn(NAMES,id)):[])(saved(OFF_KEY,[]));
export const pipOn=id=>!offList().includes(id);
export function setPip(id,on){off=offList().filter(x=>x!==id);if(!on)off.push(id);keep(OFF_KEY,off);}

// 창 크기가 바뀌어도 밖으로 나가지 않게 오른쪽·아래 거리로 재요(보스전 작은 창과 같은 셈).
export function inside({right,bottom},{w,h,W,H}){
 const clamp=(v,max)=>Math.min(Math.max(EDGE,Number.isFinite(v)?v:EDGE),Math.max(EDGE,max));
 return {right:clamp(right,W-w-EDGE),bottom:clamp(bottom,H-h-EDGE)};
}
// 보스전 작은 창과 겹치면 가장 가까운 빈자리로 비켜요. 빈자리가 없으면 가장 덜 겹치는 곳이에요.
export function beside(at,wall,other){
 const p=inside(at,wall);
 if(!other)return p;
 const over=q=>Math.max(0,Math.min(q.right+wall.w,other.right+other.w)-Math.max(q.right,other.right))*Math.max(0,Math.min(q.bottom+wall.h,other.bottom+other.h)-Math.max(q.bottom,other.bottom));
 if(!over(p))return p;
 const far=q=>Math.abs(q.right-p.right)+Math.abs(q.bottom-p.bottom);
 return [{right:p.right,bottom:other.bottom+other.h+GAP},{right:p.right,bottom:other.bottom-wall.h-GAP},{right:other.right+other.w+GAP,bottom:p.bottom},{right:other.right-wall.w-GAP,bottom:p.bottom}]
  .map(q=>inside(q,wall)).sort((a,b)=>over(a)-over(b)||far(a)-far(b))[0];
}

/** items(): 엔진이 준 pip. isLive(): 방송 중인지. isLost(): 프로그램과 연결이 잠깐 끊겼는지(보이던 것을 그대로 둬요).
 *  call(path,body): 엔진 부르기. open(id): 놀이 화면 열기. art(): 그림 읽기. */
export function mountGamePip({doc=document,items,isLive=()=>true,isLost=()=>false,call,open=()=>{},isHidden=pageHidden,now=()=>Date.now(),problem=notify,bottom=76,art=playScenes,bot=wear.id==='munchkin'}){
 const win=doc.defaultView,host=doc.createElement('section');
 host.className=bot?'gamePip gpBot':'gamePip';host.hidden=true;host.setAttribute('aria-label','놀이 작은 창');
 host.innerHTML=`<header><b class="gpName"></b><span class="gpPhase"></span><button type="button" class="plain icon" data-gp="fold"></button><button type="button" class="plain icon" data-gp="open" aria-label="놀이 화면 열기" title="놀이 화면 열기">${svg('M14 5h5v5M19 5l-8 8M10 5H5v14h14v-5')}</button></header>
  <nav class="gpTabs" aria-label="지금 도는 놀이" hidden></nav>
  <div class="gpBody"><div class="gpScene" aria-hidden="true"><div class="gpStage"></div><div class="gpBoard"></div><div class="gpStill" hidden></div><p class="gpLine" hidden></p></div><div class="gpInfo"></div><footer class="gpActs"></footer><button type="button" class="plain gpMute" data-gp="mute"></button></div>`;
 const $=q=>host.querySelector(q),head=$('header'),scene=$('.gpStage'),still=$('.gpStill');
 const place=saved(PLACE_KEY,{});
 let at={right:Number.isFinite(place?.right)?place.right:null,bottom:Number.isFinite(place?.bottom)?place.bottom:null},folded=typeof place?.folded==='boolean'?place.folded:null;
 const size0=v=>Number.isFinite(v)&&v>0?v:null;
 // size: 창 배율 · pin: 핀볼 판일 때의 배율(없으면 저절로) · free: 직접 옮기거나 크기를 바꾼 창. 휴대폰에서도 아래 줄에 붙지 않아요
 let scale={size:size0(place?.size),pin:size0(place?.pin)},free=place?.free===true,k=1,apart=false;
 // 방송 중에는 늘 펼친 채로 떠 있어요. DJ가 접은 것만 기억하고, 작은 화면에서는 창을 작게 띄워요.
 // 놀이 목록에서도 작게 떠요(도는 중에는 창이 커져 [시작] 단추를 가려요). 직접 옮긴 창은 그대로예요.
 const isSmall=()=>win.innerWidth<=NARROW||win.innerHeight<=SHORT||at.right==null&&!!doc.querySelector('main .plTabs');
 // 봇: ‘바로 하기’ 여섯 단추를 가릴 만큼 자리가 모자라면 단추를 옆에 붙인 낮은 모양으로 떠요. 직접 옮긴 창은 그대로예요.
 //  놀이가 둘 넘게 돌면 고르는 줄(40)만큼 더 높아요.
 const isShort=(many=false)=>{
  if(!bot||win.innerWidth<=600||at.right!=null)return false;
  if(win.innerHeight<=SHORT)return true;
  const grid=doc.querySelector('#quick14 .jobGrid');if(!grid?.getClientRects().length)return false;
  let low=grid.getBoundingClientRect().bottom;for(let e=grid.parentElement;e;e=e.parentElement)low+=e.scrollTop||0;
  return low>win.innerHeight-(bottom+(many?246:206))*zoom();
 };
 // 그 놀이의 큰 화면을 보는 동안만 제목 줄로 접혀요(다른 판이 돌면 그대로). 거기서 직접 펼치면 그 화면을 떠날 때까지 펼친 채예요.
 let peek='';
 const viewing=()=>{const id=doc.querySelector('.gpSwitch')?.dataset.game||'';if(peek!==id)peek='';return id;};
 const isAuto=()=>{const id=viewing(),busyWith=shown&&(shown.r||shown.id==='pick'&&!quick)?shown.id:'';return !!id&&!peek&&(!busyWith||busyWith===id);};
 // 봇: 좁은 창에서 보스전 창까지 뜨면 제목 줄로 접어요(둘이 쌓여 채팅 적는 칸을 가려요). DJ가 직접 펼치면 펼친 채예요.
 const isTight=()=>bot&&folded==null&&win.innerWidth>620&&win.innerWidth<=NARROW&&!!doc.querySelector('.kh-pip:not([hidden])');
 const isFolded=()=>folded===true||isAuto()||isTight();
 // PC 모드는 <html data-pc-mode> 하나만 봐요. best 가 아니면 움직임 없이 마지막 모습만 보여요.
 const mode=()=>doc.documentElement.dataset.pcMode||'best';
 const askMs=()=>['light','ultra'].includes(mode())?2000:1000;
 const rounds=new Map(); // 놀이 id → 지금 판
 const news=newsLine();
 let order=0,picked='',shown=null,busy=false,acting=false,sure=null,stopped=false,from=false,pin=null,pinArt=null,pinLate=0;
 let pip=null,quick=null,line=null,last=null,stage=null,loading=false,artAt=0,sceneSeen='',snapshot=true,wake=0;

 const finish=(r,key)=>{r.on=false;r.doneKey=key;r.doneAt=now();r.fetchAt=0;r.stamp++;};
 // 엔진이 준 줄로 판을 맞춰요. 같은 판이 끝나면 결과로 이어져요.
 function sync(){
  if(!isLive()){rounds.clear();news.reset();pip=quick=line=last=null;return;}
  if(isLost()){news.skip();quick=line=null;snapshot=true;return;}
  pip=items()||null;if(!pip)return;
  const list=(pip.games||[]).filter(x=>x&&Object.hasOwn(GAMES,x.id)),here=new Set(list.map(x=>x.id));
  for(const {id,key,on,step,v} of list){
   const r=rounds.get(id);
   if(on?r?.on&&r.key===key:r&&!r.on&&r.doneKey===key){
    r.v=v;
    // 단계가 넘어가면 기다리지 않고 바로 새로 물어요.
    if(r.step!==step){r.step=step;if(on)r.fetchAt=0;}
    continue;
   }
   if(!on&&r?.on){finish(r,key);r.v=v;continue;}
   const next={id,key,on,step,v,order:++order,view:null,state:null,memo:{fresh:!r&&snapshot},until:0,fetchAt:0,fails:0,stamp:0,doneAt:0,doneKey:null};
   if(!on)finish(next,key);
   rounds.set(id,next);
  }
  // 결과 없이 사라진 판(취소·중단)은 바로 빼고, 결과는 정한 만큼 보여 줘요.
  for(const [id,r] of rounds)if(!here.has(id)&&(r.on||now()-r.doneAt>=DONE_MS)){if(id==='reaction'&&r.view)last={name:NAMES[id],text:r.view.main};rounds.delete(id);}
 }
 // ① 도는 판과 방금 끝난 판. 뽑기판은 늘 열려 있을 수 있어 ③ 에서 따로 봐요.
 const list=()=>[...rounds.values()].filter(r=>r.id!=='pick'&&pipOn(r.id)&&(r.on||now()-r.doneAt<DONE_MS)).sort((a,b)=>b.on-a.on||b.order-a.order);
 const current=rows=>rows.find(r=>r.id===picked)||rows[0]||null;
 // 이름이 길면 이름만 줄고 결과는 남아요.
 const lineOf=row=>{const text=say(row),what=QUICK[row.game].say(row.v);return {text,what,who:text.slice(0,text.length-what.length-1)};};
 const later=ms=>{clearTimeout(wake);wake=setTimeout(look,Math.max(20,ms));};
 // ② 청취자 명령어. 도는 판이 있거나 접혀 있으면 글로만 지나가요.
 function turn(busyRound){
  const asText=busyRound||isFolded(),row=pip&&news.take(pip,now(),{asText,want:pipOn});
  if(row)last={name:NAMES[row.game],text:say(row)};
  if(asText&&quick){line??={...lineOf(quick.row),until:now()+LINE_MS};quick=null;}
  if(quick&&(quick.endedAt!=null&&(news.waiting||now()-quick.endedAt>=LINGER_MS)||now()>=quick.deadline))quick=null;
  while(!asText&&!quick&&news.waiting){
   const q=news.next(now()),board=rounds.get('pick')?.v;
   if(!q)break;
   if(q.row.game==='pick'&&(!board||rounds.get('pick').key!==q.row.v.board))continue;
   const steps=quickSteps(q,board);
   quick={...q,steps,at:now(),step:-1,endedAt:null,deadline:now()+steps.at(-1).at+9000};
  }
  if(line&&now()>=line.until)line=null;
  if(!line){const next=news.nextLine(now());if(next)line={...lineOf(next.row),until:now()+(next.left>3?900:LINE_MS)};}
 }

 async function read(r){
  busy=true;const stamp=r.stamp,game=GAMES[r.id],same=()=>!stopped&&rounds.get(r.id)===r&&r.stamp===stamp;
  try{
   const got=await call(game.path+(game.ask?.(r.state)||''));
   if(!same())return;
   const state=game.keep?.(got,r.state)||got,view=game.read(state);
   r.fails=0;r.fetchAt=r.on?now()+askMs():Infinity;
   if(view){if(!r.on&&view.main)last={name:NAMES[r.id],text:view.main};r.view=view;r.state=state;r.stateAt=performance.now();r.until=view.left==null?0:now()+view.left*1000;}
  }catch{if(same()){r.fails++;r.fetchAt=now()+RETRY_MS;}}
  finally{busy=false;}
 }

 const put=(el,html)=>{
  if(el.gpLast===html)return;
  const kept=el.contains(doc.activeElement)?doc.activeElement.dataset.gp:'';
  el.innerHTML=el.gpLast=html;
  if(kept)[...el.querySelectorAll('[data-gp]')].find(b=>b.dataset.gp===kept)?.focus({preventScroll:true});
 };
 const text=(cls,value,tag='p')=>value?`<${tag} class="${cls}" title="${esc(value)}">${esc(value)}</${tag}>`:'';
 function dropStage(){try{stage?.dispose();}catch{}stage=null;sceneSeen='';scene.replaceChildren();}
 // 안 보이는 동안은 화면에서 아예 빼요.
 function hide(){if(host.hidden)return;host.hidden=true;shown=null;drag.stop();from=false;dropPin();quick=line=null;snapshot=true;dropStage();host.remove();makeRoom();}
 // 그림은 한 번만 읽고 창에 하나만 둬요. 못 읽으면 글로 보여 주다가 30초 뒤에 다시 읽어 봐요.
 function ready(){
  if(stage)return true;
  if(!loading&&now()>=artAt){
   loading=true;
   art().then(addWords).then(P=>{
    if(stopped||host.hidden)return;
    stage=P.mount(scene,{theme:sceneTheme(),calm:calm()});snapshot=true;
    stage.on('end',id=>{if(quick?.id===id&&quick.endedAt==null){quick.endedAt=now();look();}});
   }).catch(()=>{artAt=now()+30000;}).finally(()=>{loading=false;if(!stopped)look();});
  }
  return false;
 }
 function dropPin(){pin?.dispose();pin=null;}
 // 핀볼 판은 그림이 아니라 진짜 판이에요. 처음 뜰 때 한 번만 읽어요
 function drawPin(r){
  if(!r?.state)return false;
  if(!pinArt){
   if(now()>=pinLate){pinLate=now()+30000;import('./game-pip-pinball.js').then(m=>{pinArt=m;if(!stopped)look();}).catch(()=>{});}
   return false;
  }
  pin||=pinArt.pinScene($('.gpBoard'));pin.update(r.state,r.stateAt);return true;
 }
 const calm=()=>mode()!=='best'||win.matchMedia?.('(prefers-reduced-motion:reduce)').matches===true;
 function draw(data){
  if(!data&&!stage)return false;
  if(!ready())return false;
  const look=JSON.stringify([sceneTheme(),calm(),isFolded()]);
  if(stage.look!==look){stage.look=look;stage.set({theme:sceneTheme(),calm:calm(),hidden:isFolded()});}
  if(!data)return false;
  const seen=JSON.stringify(data);
  if(seen===sceneSeen)return true;
  try{stage.update(snapshot?{...data,snapshot:true}:data);sceneSeen=seen;snapshot=false;return true;}
  catch{dropStage();artAt=now()+30000;return false;}
 }
 // 지금 보여 줄 것: {id, 이름, 상태 글, 글 내용 v, 그림 값 data}
 function pickOne(){
  const rows=list(),r=current(rows);
  if(r?.id!==picked&&!rows.some(x=>x.id===picked))picked='';
  turn(!!r?.on);
  if(r&&(r.on||!quick)){
   const game=GAMES[r.id];
   if(!game.path)return {rows,r,id:r.id,v:r.v,left:r.v?.until?Math.max(0,Math.ceil((r.v.until-now())/1000)):null,data:{game:'words',id:r.id+':'+r.key,step:'show',pic:r.id,title:game.name,main:r.v?.main,sub:r.v?.sub}};
   let data=null;
   if(r.state)try{data=scenes[r.id]?.(r.state,r.memo,now());r.memo.fresh=false;}catch{/* 그림 값을 못 만들면 글로 보여요. */}
   // 장면이 결과를 다 보여 주기 전에는 위쪽 상태 글도 앞의 것을 그대로 둬요.
   const early=r.memo.until>now()&&!isFolded();
   if(r.memo.until>now())later(r.memo.until-now());
   if(!early)r.said=r.view?.phase;
   if(!early)r.saidMain=r.view?.main;
   return {rows,r,id:r.id,v:early?{...r.view,phase:r.said??''}:r.view,wait:early?r.saidMain||'':null,left:!early&&r.on&&r.until?Math.max(0,Math.ceil((r.until-now())/1000)):null,data:data&&{game:r.id,id:r.id+':'+r.key,...data}};
  }
  if(quick){
   const spent=now()-quick.at,i=quick.steps.findLastIndex(s=>s.at<=spent),next=quick.steps[i+1];
   if(next)later(next.at-spent);
   // 그림이 없으면 끝났다는 알림도 안 와요. 글로 읽을 만큼만 두고 넘어가요.
   if(!stage&&quick.endedAt==null&&spent>=(quick.fast?700:2300))quick.endedAt=now();
   return {rows,id:quick.row.game,v:{phase:'',main:say(quick.row)},wait:stage&&next?lineOf(quick.row).who:null,data:quick.steps[i].data};
  }
  const p=rounds.get('pick');
  if(p?.v&&pipOn('pick')&&(p.on||now()-p.doneAt<DONE_MS))
   return {rows,id:'pick',v:{phase:p.on?`${p.v.openedCount} / ${p.v.cells}칸`:'끝났어요',main:p.v.title},data:{game:'pick',id:'pick:'+p.key,...pickScene(p.v),...(p.on?{}:{step:'done'})}};
  return {rows,id:'',v:{phase:'쉬는 중',main:last?last.text:'놀이를 기다려요',sub:last?last.name:(pip?.commands||[]).join('  ')},data:{game:'idle',id:'idle',commands:pip?.commands||[],...(last?{last}:{})}};
 }
 function paint(){
  if(!isLive()){hide();return null;}
  if(!host.isConnected)doc.body.append(host);
  host.hidden=false;
  const {rows,r,id,v,left,data,wait=null}=pickOne();
  if(shown?.r!==r||shown?.id!==id){sure=null;}
  shown={r,id};
  const small=isFolded();
  // 달라졌을 때만 적어요. 0.4초마다 같은 값을 다시 적으면 화면이 쉬지 못해요
  const mark=(k,v)=>{if(host.dataset[k]!==v)host.dataset[k]=v;},veil=(el,v)=>{if(el.hidden!==v)el.hidden=v;};
  mark('game',id||'idle');mark('done',String(!!r&&!r.on));mark('folded',String(small));mark('small',String(isSmall()&&id!=='pinball'));
  const board=id==='pinball'&&!small;if(!board)dropPin();mark('free',String(free||board));
  const short=!board&&isShort(rows.length>1);if(bot)mark('short',String(short));
  if($('.gpName').textContent!==(NAMES[id]||'놀이'))$('.gpName').textContent=NAMES[id]||'놀이';
  const state=isLost()||r?.fails>2?'연결을 확인하고 있어요':(v?.phase??(r?.on?'불러오는 중':'끝났어요'))+(left==null?'':`${v?.phase?' · ':''}${left}초`);
  const phase=small?line?.text||(id===''&&last?last.text:state)||v?.main||'':state;
  if($('.gpPhase').textContent!==phase)$('.gpPhase').textContent=$('.gpPhase').title=phase;
  const fold=$('[data-gp=fold]'),name=small?'펼치기':'접기';
  if(fold.title!==name){fold.title=name;fold.setAttribute('aria-label',name);fold.innerHTML=svg(small?'m6 15 6-6 6 6':'m6 9 6 6 6-6');}
  if(fold.getAttribute('aria-expanded')!==String(!small))fold.setAttribute('aria-expanded',String(!small));
  veil($('.gpBody'),small);
  const tabs=$('.gpTabs');veil(tabs,rows.length<2);
  // 단추 자리가 바뀌지 않게 시작한 차례로 둬요.
  put(tabs,rows.length<2?'':[...rows].sort((a,b)=>a.order-b.order).map(x=>`<button type="button" data-gp="tab:${x.id}" aria-pressed="${x===r}">${esc(NAMES[x.id])}</button>`).join(''));
  // 그림이 있으면 그림이 다 말해 줘요. 못 읽었거나 그림이 없는 놀이는 글로 보여요.
  // 봇의 글 놀이는 시안처럼 큰 글자만 보여요(제목과 그림을 창 안에서 한 번 더 보이지 않아요).
  const words=bot&&!!r&&!GAMES[r.id].path,drawn=words||(board?drawPin(r):draw(small?null:data));
  if(bot)mark('words',String(words));
  const lead0=bot&&r?botLead(r.id,v,r.on):null;
  mark('art',String(drawn));mark('calm',String(calm()));
  // 처음 그림을 읽는 잠깐은 비워 둬요(글이 번쩍 지나가지 않게).
  const soon=!drawn&&loading;
  veil(scene,!drawn||words);veil(still,drawn||soon);
  if(!still.hidden)put(still,gamePic(id));
  put($('.gpInfo'),bot&&(drawn||soon)&&!small&&!board?botInfo({id,v,wait,words,lead:short?lead0:null,left,total:r&&left!=null?r.total=r.totalStep===r.step?Math.max(r.total||0,left):(r.totalStep=r.step,left):0}):drawn||soon?'':v?text('gpMain',v.main)+text('gpSub',v.sub)
   +(v.sides?`<div class="gpSides">${v.sides.map(s=>`<div${s.win?' data-win':''}><span>${esc(s.name)}</span><b title="${esc(s.value)}">${esc(s.value)}</b></div>`).join('')}</div>`:'')
   +(v.rows?.length?`<ul>${v.rows.map(x=>`<li${x.out?' data-out':''}${x.win?' data-win':''}><span title="${esc(x.name)}">${esc(x.name)}</span>${x.value?`<b title="${esc(x.value)}">${esc(x.value)}</b>`:''}</li>`).join('')}</ul>`:'')
   +text('gpMore',v.more):'<p class="gpSub">잠깐만 기다려 주세요</p>');
  const note=$('.gpLine');veil(note,!line);if(line&&note.title!==line.text){note.title=line.text;put(note,`<span>${esc(line.who)}</span> <b>${esc(line.what)}</b>`);}
  if(sure&&now()>=sure.until)sure=null;
  const acts=(bot&&r?botActions(r.id,GAMES[r.id].path?r.view:r.v,r.on):r&&v?.actions)||[],lead=short?null:lead0;
  put($('.gpActs'),(lead?`<span class="gpLead" title="${esc((lead.who+' '+lead.what).trim())}">${lead.who?`<i>${esc(lead.who)}</i> `:''}<b>${esc(lead.what)}</b></span>`:'')+acts.map(a=>`<button type="button" class="${a.main?'primary':'soft'}" data-gp="act:${esc(a.op)}"${a.off||acting?' disabled':''}>${esc(sure?.op===a.op?'정말 끝낼까요?':a.label)}</button>`).join(''));
  veil($('.gpActs'),!acts.length&&!lead);
  const mute=$('.gpMute');veil(mute,bot||!r&&id!=='pick');if(!mute.hidden)put(mute,esc(NAMES[id])+' 작은 창 끄기');
  lay();
  return r;
 }
 // 화면 크게 보기 배율. 창을 직접 늘린 배율(k)은 빼고 재요
 const zoom=()=>host.offsetWidth?host.getBoundingClientRect().width/host.offsetWidth/k||1:1;
 function wall(){const z=zoom();return {w:host.offsetWidth*k,h:host.offsetHeight*k,W:win.innerWidth/z,H:win.innerHeight/z,z};}
 // 지금 무엇을 보여 주는지에 맞는 배율로. 화면이 좁아졌으면 들어가는 만큼만
 const onPin=()=>host.dataset.game==='pinball'&&!isFolded();
 function fit(){
  const {w,h,W,H}=wall(),w1=w/k,h1=h/k,most=Math.min((W-EDGE*2)/w1,(H-EDGE*2)/h1);
  const want=Math.min(most,onPin()?scale.pin??Math.min(PIN_MOST,H*PIN_TALL/h1,W*PIN_WIDE/w1):scale.size??1);
  if(want>0&&Math.abs(want-k)>.002){k=want;host.style.zoom=k===1?'':k;pin?.redraw();}
  return wall();
 }
 // 직접 놓은 자리는 보스전 창이 사라질 때까지 그대로 둬요
 function away(size){const other=boss(size);if(!other)apart=false;return from||apart?null:other;}
 function boss(size){
  const el=doc.querySelector('.kh-pip');if(!el||el.hidden)return null;
  const b=el.getBoundingClientRect(),{z,W,H}=size;
  return b.width?{right:W-b.right/z,bottom:H-b.bottom/z,w:b.width/z,h:b.height/z}:null;
 }
 function lay(){
  if(host.hidden)return;
  const size=fit(),other=away(size),want={right:at.right??(win.innerWidth<=1320?22:34),bottom:at.bottom??(win.innerWidth<=600?bottom+78:bottom)};let p=beside(want,size,other);
  if(bot&&other&&at.right==null&&p.bottom<bottom)p=inside({right:p.right,bottom:other.bottom+other.h+GAP},size); // 봇: 보스전 창 밑으로 비키면 아래 줄의 [방송에서 나가기]를 가려요
  host.style.right=p.right/k+'px';host.style.bottom=p.bottom/k+'px';
  if(!from)makeRoom();
 }
 // 창 밑에 깔린 단추를 굴려서 꺼낼 수 있게, 굴러가는 칸의 아래를 창 높이만큼 늘려요. 직접 옮긴 자리는 고른 그대로 둬요.
 let roomFor='',roomy=[];
 function makeRoom(){
  const mine=host.hidden||at.right!=null?null:host.getBoundingClientRect(),side=doc.querySelector('#side'),page=doc.querySelector('main');
  const boxes=[side,page,page?.firstElementChild,page?.querySelector('.stg')].filter(Boolean),key=mine?[mine.left,mine.top,mine.right,win.innerWidth,win.innerHeight,...boxes.map(b=>b.clientHeight+'.'+b.className+b.id)].join():'';
  if(key===roomFor&&roomy.every(b=>b.isConnected&&b.classList.contains('gpRoom')))return;
  roomFor=key;
  for(const b of roomy)b.classList.remove('gpRoom','gpEnd');
  // 놀이 목록: 펼친 창이 기본 자리에 있으면 아래 스위치 칸들이 창 왼쪽까지만 서요(한 칸도 안 남는 좁은 창은 그대로).
  const list=page?.querySelector('.plTabs')?.closest('.plist'),edge=list&&list.getBoundingClientRect(),pad=list?parseFloat(win.getComputedStyle(list).paddingRight)*zoom():0;
  const aside=mine&&list&&!isFolded()?edge.left+list.clientWidth*zoom()-pad-mine.left+16:0;
  const tight=aside>0&&mine.left-edge.left-pad-16>=360*zoom();
  page?.classList.toggle('gpAside',tight);if(tight)page.style.setProperty('--gp-aside',Math.ceil(aside/zoom())+'px');
  roomy=mine?boxes.filter(b=>{
   if(!/auto|scroll/.test(win.getComputedStyle(b).overflowY))return false;
   const r=b.getBoundingClientRect(),need=r.bottom-mine.top+12;
   if(mine.right<=r.left||mine.left>=r.right||need<=12||need>r.height*.75)return false;
   // 아래를 늘렸을 때 안쪽이 찌그러지는 칸(높이를 꽉 채운 화면)은 배치를 안 건드리는 빈 자리를 맨 아래에 붙여요.
   const inner=[...b.children].flatMap(c=>[c,...c.children]),tall=inner.map(c=>c.offsetHeight);
   b.style.setProperty('--gp-room',Math.ceil(need/zoom())+'px');b.classList.add('gpRoom');
   if(inner.every((c,i)=>!(c.offsetHeight<tall[i]-2)))return true;
   b.classList.remove('gpRoom');b.style.setProperty('--gp-end',b.scrollHeight+'px');b.classList.add('gpRoom','gpEnd');return true;
  }):[];
  if(mine)roomFor=[mine.left,mine.top,mine.right,win.innerWidth,win.innerHeight,...boxes.map(b=>b.clientHeight+'.'+b.className+b.id)].join();
 }
 function look(){
  if(stopped)return;
  // 시즌3 폭탄 투표와 구슬 획득 그림이 뜬 동안에는 자리를 비켜요
  if(doc.hidden===true||isHidden()===true||doc.querySelector('.kh-pip[data-s3]')){news.skip();hide();return;}
  sync();
  const r=paint();
  if(r&&GAMES[r.id].path&&!busy&&!acting&&now()>=r.fetchAt)void read(r).then(()=>{if(!stopped&&!host.hidden)paint();});
 }

 async function act(op){
  const r=shown?.r,a=(bot&&r?botActions(r.id,GAMES[r.id].path?r.view:r.v,r.on):r?.view?.actions)?.find(x=>x.op===op);
  if(!a||a.off||acting)return;
  // 끝내기는 한 번 더 물어요. 빠르게 두 번 누른 것은 한 번으로 봐요.
  if(a.sure&&sure?.op!==op){sure={op,at:now(),until:now()+SURE_MS};paint();return;}
  if(a.sure&&now()-sure.at<PRESS_MS)return;
  sure=null;acting=true;r.stamp++;paint();
  const [path,body]=bot&&botAct(r.id,op)||GAMES[r.id].act(op,r.state),wait=new Promise(done=>setTimeout(done,PRESS_MS));
  try{
   const answer=await call(path+'?pip='+encodeURIComponent(JSON.stringify([r.id,r.on?r.key:r.doneKey,a.now?(GAMES[r.id].path?r.view:r).step:null])),body);
   // 못 한 까닭만 알려요. 잘된 것은 창에 바로 보여요.
   if(answer?.message&&!/^(타자 대결|게임 종료|오늘의 리액션|러시안 룰렛 (시작|중단))/.test(answer.message)&&r.id!=='reaction')problem(answer.message);
  }catch(e){problem(e.message);}
  // 바뀐 모습을 읽은 뒤에야 단추를 다시 열어요.
  await wait;
  if(!stopped&&GAMES[r.id].path)await read(r);
  acting=false;if(!stopped)look();
 }
 host.addEventListener('click',e=>{
  const [op,...rest]=(e.target.closest('[data-gp]')?.dataset.gp||'').split(':'),id=shown?.id;
  if(!op||!shown)return;
  if(op==='act')return void act(rest.join(':'));
  if(op==='tab')picked=rest[0];
  if(op==='fold'){
   const id=viewing();
   if(isFolded()){folded=false;peek=id;}else if(peek)peek='';else folded=true;
   snapshot=true;sceneSeen='';remember();
  }
  if(op==='open')return open(id);
  if(op==='mute'){setPip(id,false);problem(`${NAMES[id]} 작은 창을 껐어요. 놀이 화면의 ‘작은 창’에서 다시 켤 수 있어요.`);}
  look();
 });
 const remember=()=>keep(PLACE_KEY,{...at,...(folded==null?{}:{folded}),...(scale.size?{size:scale.size}:{}),...(scale.pin?{pin:scale.pin}:{}),...(free?{free}:{})});
 // 잡고 옮기기 · 가장자리로 크기 바꾸기
 const spot=()=>{const size=wall(),b=host.getBoundingClientRect();return {...size,k,right:size.W-b.right/size.z,bottom:size.H-b.bottom/size.z};};
 const resize=v=>{scale[onPin()?'pin':'size']=k=v;host.style.zoom=k;pin?.redraw();};
 const drag=pipDrag({doc,root:host,grab:[head,$('.gpScene'),$('.gpInfo')],measure:spot,
  start(kind){
   const was=spot();from=free=true;at={right:was.right,bottom:was.bottom};paint();
   // 자리를 정하면 창 모양이 조금 달라질 수 있어요. 크기를 바꿀 때는 보이던 폭에서 이어 가요
   if(kind==='size')resize(k*was.w/wall().w);
  },
  move(to){at=inside(to,wall());lay();},
  size(v){resize(v);return wall();},
  end(){from=false;apart=true;remember();lay();}
 });
 const timer=setInterval(look,LOOK_MS);
 win.addEventListener('resize',lay);win.addEventListener('focus',look);doc.addEventListener('visibilitychange',look);doc.addEventListener('kh-pip',look);
 look();
 return {look,dispose(){
  host.hidden=true;makeRoom();stopped=true;drag.dispose();dropPin();clearInterval(timer);clearTimeout(wake);dropStage();
  win.removeEventListener('resize',lay);win.removeEventListener('focus',look);doc.removeEventListener('visibilitychange',look);doc.removeEventListener('kh-pip',look);host.remove();
 }};
}
function svg(d){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;}

// 청취자 대결과 럭키 드로우는 방 대항전·추첨 화면 하나로 합쳐져 있어요.
const same={fan:'battle',lucky:'draw'};
function style(file='./game-pip.css'){
 const link=document.createElement('link');
 link.rel='stylesheet';link.href=new URL(file,import.meta.url).href;
 document.head.append(link);
}
// 앱이 켜져 있는 동안 shell 이 한 번만 걸어요.
export function startGamePip(ctx){
 style();if(wear.id==='munchkin')style('../../munchkin/game-pip.css');
 return mountGamePip({
  items:()=>ctx.bot.pip,isLive:()=>!!ctx.bot.accountId&&ctx.state?.broadcast.state==='streaming'&&!ctx.state.broadcast.left,isLost:()=>ctx.statusFailed===true||!ctx.connected,
  open:id=>ctx.navigate('play',id||undefined),
  // 답이 안 오면 10초에 끊어요. 누른 것은 이미 됐을 수 있어 다시 보내지 않고, 지금 모습을 읽어 보여 줘요.
  call:(path,body)=>request('/api/bot/'+path+(path.includes('?')?'&':'?')+'dj='+ctx.bot.accountId+'&room='+(ctx.bot.liveId||0),{
   signal:AbortSignal.timeout(READ_TIMEOUT),...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  }).catch(e=>{throw body!==undefined&&e.cause?.name==='TimeoutError'?Error('답이 늦어요. 지금 모습을 보고 다시 눌러 주세요.'):e;})
 });
}
// 놀이 화면 맨 윗줄의 [작은 창] 단추. 끈 놀이를 여기서 다시 켜요.
export function pipSwitch(row,item){
 const id=same[item]||item;
 if(!row||!Object.hasOwn(NAMES,id))return;
 const b=document.createElement('button');
 b.type='button';b.className='plain gpSwitch';b.dataset.game=id;b.innerHTML=svg('M4 5h16v14H4zM12 12h5v4h-5z')+'<span>작은 창</span>';
 const mark=()=>{const on=pipOn(id);b.setAttribute('aria-pressed',String(on));b.title=on?'방송 중 작은 창에 보여요':'작은 창에 안 보여요';};
 b.onclick=()=>{setPip(id,!pipOn(id));mark();};
 mark();row.prepend(b);
}
