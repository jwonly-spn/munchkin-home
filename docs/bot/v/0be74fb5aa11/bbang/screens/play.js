import {look,has} from '../look-name.js';
import {shortcuts} from './live-shortcuts.js';
import {motion,settle,resultStar,locate,saved as markSaved} from '../ui/motion.js';
import {api} from '../api.js';
import {ico} from '../icons.js';
import {$,dialog,esc,notify,label,ask} from '../ui/common.js';
import {games,catalog,allowed,moved,moveIds} from './play-catalog.js';
import {mountPlayList} from './play-list.js';
import {mountGifts} from './play-gifts.js';
import {fields,newRow,get} from './play-fields.js';
import {canSchedule,nativeStart,scheduled,setStart} from './play-start.js';
import {extraView,extraAction,wheelFields} from './play-tools.js';
import {paths,marks} from './play-art.js';
import {progress,actionOf,commands,examples} from './play-progress.js';
import {songsView,putQueue} from './play-songs.js';
import {stageOf,stageHead,powerSwitch} from './stage/index.js';
import {pipSwitch} from '../ui/game-pip.js';


const symbols={clock:'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',music:'M3 5h14M3 12h10M3 19h8M21 4v13a3 3 0 1 1-3-3h3',start:'M5 4q0-3 3-1l13 8q2 1 0 2L8 21q-3 2-3-1Z',back:'M20 12H4m7-7-7 7 7 7',undo:'M9 4 3 10l6 6M4 10h11a5 5 0 0 1 0 10h-4',pause:'M7 4v16M17 4v16',next:'M4 4v16l13-8ZM20 4v16',up:'M12 20V4m-7 7 7-7 7 7',down:'M12 4v16m-7-7 7 7 7-7'};
function svg(path){return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>`;}
function glyph(key){return symbols[key]?svg(symbols[key]):ico(key);}
function art(g){
 const path=g.id==='songs'?symbols.music:marks[g.id]||paths[g.index];
 return `<span class="pArt color${g.id==='songs'?2:g.index%6}">${path?svg(path):ico(['Bot','Gift','Gamepad2','Heart','Cat','Image'][g.art])}</span>`;
}
function btn(act,text,icon,cls='soft',attrs=''){
 return `<button type="button" class="${cls}" data-act="${act}" ${attrs}>${icon?glyph(icon):''}${text}</button>`;
}
const icon=(act,name,key,attrs='')=>btn(act,'',key,'plain icon',`aria-label="${name}" title="${name}" ${attrs}`);
const byId=id=>games.find(g=>g.id===id);
function put(obj,path,val){
 const keys=path.split('.'),end=keys.pop();
 for(const key of keys)obj=obj[key]??={};
 obj[end]=val;
}
const merge=(a,b)=>Object.fromEntries([...new Set([...Object.keys(a||{}),...Object.keys(b||{})])].map(k=>[k,a?.[k]&&typeof a[k]==='object'&&!Array.isArray(a[k])?merge(a[k],b?.[k]):b?.[k]??a?.[k]]));
const remembered=new Map(),unsaved=new Map();
const prepare={songs:'대기 목록',firstboard:'박제판 관리',auction:'물품 입력',bid:'물품 입력',catchmind:'그림 선택',russian:'참가 모집',pick:'판 선택',pinball:'판 선택',battle:'대결 열기',fan:'대결 열기',roulette:'채팅 설정',letters:'채팅 설정',shield:'채팅 설정',funding:'채팅 설정',slides:'배경 선택'};
export function play(ctx) {
 const {root,bot}=ctx, account=bot.accountId;
 const key='jun.bbang.play.'+account;
 const local={used:['chosung','balance','roulette','songs'],stars:[],draft:{}};
 try{Object.assign(local,JSON.parse(localStorage.getItem(key)));}catch{}
 // 방 대항전 · 추첨 · 방송 화면으로 옮긴 놀이의 예전 즐겨찾기를 새 자리로(12/22)
 for(const k of ['used','stars'])local[k]=moveIds(local[k]);
 const saveLocal=()=>localStorage.setItem(key,JSON.stringify(local));
 saveLocal();
 const auto=new Map();
 // 추첨의 자동 실행은 예전 럭키 드로우 자리에 저장돼 있어요.
 const scheduleOf=g=>g.id==='draw'?byId('lucky'):g;
 const isOn=g=>nativeStart(g)?auto.get(g.id)===true:scheduled(account).includes(g);
 const autoButton=g0=>{const g=scheduleOf(g0);return canSchedule(g)&&allowed(g,ctx.current().bot)?
  btn('schedule:'+g.id,'방송 시작 때 자동 실행 <i></i>','','plain pAuto',
   'role="switch" aria-checked="'+isOn(g)+'" '+(nativeStart(g)&&!auto.has(g.id)?'disabled':'')):'';};
 function reflectAuto(data){
  for(const g of games.filter(nativeStart))auto.set(g.id,data.settings[g.group]?.autoStart===true);
 }
 async function switchStart(g){
  if(!allowed(g,ctx.current().bot))throw Error('이용권을 확인해 주세요.');
  const on=!isOn(g);
  if(nativeStart(g)){
   const data=await call('settings');
   if(!ctx.active())return;
   const value={...data.settings[g.group],autoStart:on};
   if(on)value.enabled=true;
   const result=await call('settings',{accountId:account,group:g.group,value,groupRevisions:data.groupRevisions,revision:data.revision});
   auto.set(g.id,on);
   if(item){Object.assign(model,result);model.settings[g.group]=value;Object.assign(config,value);const f=pick('[data-field="enabled"]');if(f)f.checked=config.enabled;}
   else if(sheet){sheetNo++;Object.assign(sheet,result);sheet.settings[g.group]=value;}
  }else{
   const other=scheduled(account).find(x=>x.id!==g.id&&x.id!=='reaction');
   if(on&&g.id!=='reaction'&&other&&!await ask('같이 진행할 수 없는 놀이예요.',other.name+' 자동 실행을 끄고 '+g.name+' 자동 실행을 켤까요?','바꾸기'))return;
   if(!ctx.active())return;
   // 첫 방송에서도 기존 무무 설정 저장소를 준비해 둔다.
   if(on)await turnOn(g);
   if(!ctx.active())return;
   setStart(account,g,on,live()?ctx.current().bot.liveId:null);
  }
  if(!ctx.active())return;
  if(item)renderState();else list?.update();
  notify((byId(moved[g.id])||g).name+' 자동 실행 '+(on?'ON':'OFF'));
 }
 // 자동 실행을 켜면 그 놀이도 같이 켜요. 꺼져 있으면 방송을 시작할 때 엔진이 시작하지 않아요(추첨 화면에는 이 값을 켜는 칸이 따로 없어요).
 async function turnOn(g){
  sheet=await call('settings');
  if(!ctx.active()||peek(g,switchedOn))return;
  const toggle=peek(g,togglePath);
  if(!toggle)return;
  const top=toggle.split('.')[0],full=peek(g,()=>structuredClone(config));
  put(full,toggle,true);
  const value={...sheet.settings[g.group],[top]:full[top]};
  const result=await call('settings',{accountId:account,group:g.group,value,groupRevisions:sheet.groupRevisions,revision:sheet.revision});
  Object.assign(sheet,result);sheet.settings[g.group]=value;
  if(ctx.active()&&item?.group===g.group){Object.assign(model,result);model.settings[g.group]=value;config[top]=structuredClone(full[top]);}
 }
 const pick=sel=>$(sel,root);
 let timer,ongoing=[],playing=[],lastList=0,list=null,gifts=null,sheet=null,sheetNo=0,place={};
 const editKey=()=>account+':'+item.id;
 // 목록에서도 놀이 화면과 같은 규칙(path · togglePath · hasChannel)으로 봐요. 그 순간만 그 놀이로 바꿔서 물어봐요.
 function peek(g,look){
  const kept=[item,model,config];
  item=g;model=sheet||{settings:{}};config=merge(model.defaults?.[g.group],model.settings[g.group]);
  try{return look();}finally{[item,model,config]=kept;}
 }
 const listOn=id=>sheet?peek(byId(id),()=>togglePath()?!!switchedOn():hasChannel()?model.channels.includes(id):null):null;
 // 놀이 화면 배치(12/22): 바로 시작은 ①(host) 묶음만. 값을 먼저 적어야 하는 놀이는 open()이 알아서 화면만 연다.
 const quickly=id=>live()&&!prepare[id]&&byId(id).host&&!ongoing.includes(id)&&allowed(byId(id),ctx.current().bot);
 const startable=id=>live()&&!ongoing.includes(id)&&allowed(byId(id),ctx.current().bot);
 // ②(청취자가 진행) 칸의 '지금 쓰는 명령어' 글. play-progress.js의 셈과 같다.
 const cmdOf=g=>{
  const c=sheet?.settings[g.group]||{};
  return c[commands[g.id]]||(g.id==='funding'?c.customCmd:g.id==='roulette'?c.rouletteDefinitions?.find(x=>x.active!==false)?.aliases?.[0]:null)||c[g.id]?.cmd||c.cmd||examples[g.id]||'';
 };
 const listData=()=>({games:catalog,used:local.used,stars:local.stars,on:listOn,quick:quickly,start:startable,cmd:id=>cmdOf(byId(id)),allowed:g=>allowed(g,ctx.current().bot),
  playing:playing.map(p=>({...p,left:p.until?Math.max(0,Math.ceil((p.until-Date.now())/1000)):null}))});
 async function refreshList(stamp){
  lastList=Date.now();gifts?.refresh();
  try{
   const {ids}=await call('play-active');
   const rows=await Promise.all(ids.map(async id=>{
    const g=byId(id),url=peek(g,path),s=url?await call(url).catch(()=>null):null;
    const lines=s?peek(g,()=>progress(g,s,config,{})).lines:[],left=s?.active?.secondsLeft??s?.race?.secondsLeft??s?.round?.secondsLeft??(s?.current?.leftMs!=null?s.current.leftMs/1000:null);
    const shown=moved[id]||id;
    return {id,shown,game:byId(shown),text:lines.find(l=>!/초 남음$/.test(l))||'',until:left==null?0:Date.now()+left*1000};
   }));
   if(!active(stamp)||item)return;
   ongoing=ids;playing=rows;list?.update();
  }catch(e){if(active(stamp))problem(e.message);}
 }
 async function loadSheet(){
  const no=++sheetNo,data=await call('settings');
  // 읽는 사이 스위치를 눌렀으면 옛 값으로 덮지 않아요.
  if(!ctx.active()||item||no!==sheetNo)return;
  sheet=data;reflectAuto(data);list?.update();
 }
 // 목록의 켜기 스위치. 놀이 화면의 스위치와 같은 값을 바꿔요.
 async function flip(id){
  const g=byId(id);
  if(!allowed(g,ctx.current().bot))throw Error('이용권을 확인해 주세요.');
  // 화면에 보이던 값의 반대로 바꿔요. 그사이 다른 곳에서 바뀌었어도 누른 뜻대로 돼요.
  const on=!listOn(id);sheetNo++;
  sheet=await call('settings');
  if(!ctx.active())return;
  const toggle=peek(g,togglePath);
  if(toggle){
   const top=toggle.split('.')[0],full=peek(g,()=>structuredClone(config));
   put(full,toggle,on);
   // 같은 저장 묶음의 다른 놀이는 그대로 둬요.
   const value={...sheet.settings[g.group],[top]:full[top]};
   if(on&&g.page==='games')value.enabled=true;
   if(!on&&nativeStart(g))value.autoStart=false;
   const changes={[g.group]:value};
   Object.assign(sheet,await call('settings',{accountId:account,revision:sheet.revision,groupRevisions:sheet.groupRevisions,changes}));
   Object.assign(sheet.settings,changes);reflectAuto(sheet);
  }else sheet.channels=(await call('play-channel',{id,on})).channels;
  list?.update();
 }
 async function finish(id){
  const g=byId(id),read=()=>call(peek(g,path)),state=await read();
  const round=s=>JSON.stringify([s?.active,s?.race,s?.round,s?.current,s?.board].map(x=>x?.id??x?.startedAt??null));
  if(!ctx.active())return;
  if(!peek(g,()=>progress(g,state,config,{})).buttons.some(([op])=>op==='stop')){await refreshList(seq);return notify('놀이가 이미 끝났어요.');}
  if(!await ask('놀이를 끝낼까요?',g.name,'끝내기')||!ctx.active())return;
  // 되묻는 사이 다른 판으로 바뀌었으면 끝내지 않아요.
  if(round(await read())!==round(state)){await refreshList(seq);return notify('그 판은 이미 끝났어요.');}
  if(!ctx.active())return;
  const [url,body]=peek(g,()=>actionOf(g,'stop',config,{},state));
  if(g.page==='games')body.gameId=state.active.id;
  if(g.id==='catchmind')body.liveId=ctx.current().bot.liveId;
  await call(url,body);
  if(ctx.active())await refreshList(seq);
 }
 let item,tab='queue',undo,model,config,state={},draft,dirty={},loading=false,seq=0,reading=false,busy=false,doing='',next='',drag,error='';
  let changedCard,lastGame;
 let stage=null,view=null; // 놀이마다 따로 만든 화면(stage/<놀이>.js)
 const closeView=()=>{const old=view;view=stage=null;old?.dispose?.();};
 const live=()=>ctx.current().state.broadcast.state==='streaming'&&ctx.current().connected;
 const active=stamp=>ctx.active()&&seq===stamp;
 const accountPath=path=>'/api/bot/'+path+(path.includes('?')?'&':'?')+'dj='+account;
 const call=(path,body)=>api(accountPath(path)+'&room='+(ctx.current().bot.liveId||0),body);
 // 하던 판은 PLUS가 끝나도 열어서 끝낼 수 있어요(새로 시작하는 것은 엔진이 막아요)
 const writable=()=>allowed(item,ctx.current().bot)||ongoing.some(id=>(moved[id]||id)===item?.id)||
  !!(state.active||state.current||state.open||state.board?.state==='live'||state.round?.status==='live');
 const remember=()=>{undo=structuredClone(local);};
 const quiz=()=>['chosung','updown'].includes(item?.id);
 const songs=()=>item?.id==='songs'&&!stage; // 새 화면이 있으면 예전 신청곡 화면은 쓰지 않아요.
 root.className='playPage';
 const saved=()=>`<small class="saved" role="status">자동 저장됨</small>${btn('undo','되돌리기','undo','plain',!undo?'disabled':'')}`;
 function header(title,desc,left,right='',end=saved()){
  root.innerHTML=`<header class="between"><div><h1 title="${esc(desc)}">${esc(title)}</h1></div>${right||icon('options','방송 종류별 설정','SlidersHorizontal')}</header>
   <div class="between pTabs"><div class="row">${left}</div><div class="row">${end}</div></div><div class="pProblem" role="alert" hidden></div><div class="pBody"></div>`;
 }
 function problem(msg=''){
  error=msg;
  const box=pick('.pProblem');
  if(box){box.hidden=!msg;box.textContent=msg;}
 }
 let returnTo='';
 function onList(){
  seq++;closeView();item=null;ctx.current().playItem=null;loading=reading=false;dirty={};
  root.innerHTML='<div class="pProblem" role="alert" hidden></div><div></div>';
  list=mountPlayList(root.lastElementChild,{data:listData,place});
  gifts?.dispose();gifts=mountGifts({call,active:()=>ctx.active()&&!item,put:b=>pick('.plFind').before(b)});
  if(returnTo)pick('main [data-act="open:'+CSS.escape(returnTo)+'"]')?.focus({preventScroll:true});
  returnTo='';
  void refreshList(seq);
  void loadSheet().catch(e=>{if(ctx.active()&&!item)problem(e.message);});
 }
 function menu(title,choices){
  const d=dialog(title,`<div class="pStack">${choices.map(([k,v])=>btn(k,v)).join('')}</div>`,'pDialog');
  d.onclick=e=>{const a=e.target.closest('[data-act]');if(a){d.close();run(a.dataset.act);}};
 }
 let options={},moduleDoc;
 function fieldset(){
  return fields(item,config,draft,state,btn,options)+(item.id==='roulette'?wheelFields(config,btn,moduleDoc.schema):'');
 }
 // 새 화면의 틀: 뒤로 · 이름 · 켜기 스위치만 두고, 나머지는 놀이 화면이 직접 그려요.
 function powerButton(){
  const toggle=togglePath(),channel=hasChannel();
  if(stage?.power===false||state.rest||!toggle&&!channel)return '';
  const on=toggle?switchedOn():model.channels.includes(item.id),playing=toggle&&progress(item,state,config,draft).playing;
  return powerSwitch(toggle?'toggle':'channel',item.name,on,{disabled:playing,why:'놀이가 끝나면 끌 수 있어요.'});
 }
 function paintPower(){
  const slot=pick('.stgPowerSlot'),html=powerButton();
  if(!slot||slot.dataset.last===html)return;
  const focused=slot.contains(document.activeElement);
  slot.dataset.last=html;slot.innerHTML=html;
  if(focused)slot.firstElementChild?.focus({preventScroll:true});
 }
 function showStage(){
  view?.dispose?.();view=null; // 즐겨찾기를 누르면 같은 화면을 다시 그려요.
  const star=local.stars.includes(item.id),mine=item,opened=stage;
  root.innerHTML=stageHead(item,{star,tier:label(item.tier)})+`<div class="pProblem" role="alert" hidden></div><div class="pBody"><div class="stg stg-${item.id}"></div></div>`;
  const kit={
   id:item.id,item,
   get config(){return config;},get state(){return state;},get options(){return options;},get draft(){return draft;},get model(){return model;},get module(){return moduleDoc;},
   get forced(){return forcedSongs();},get live(){return live();},get bot(){return ctx.current().bot;},get app(){return ctx.current().state;},
   alive:()=>ctx.active()&&item===mine&&stage===opened,
   call,change,problem,run,save,refresh:()=>read(seq),
   progress:()=>progress(item,state,config,draft),
   go:(page,target)=>ctx.navigate(page,target),
   fields:()=>fieldset(),auto:()=>autoButton(item),
   btn,icon,glyph,esc,ask,dialog,notify,menu
  };
  pipSwitch(pick('.stgPowerSlot')?.parentNode,item.id);
  view=stage.mount(pick('.stg'),kit)||{};
  pick('.stgHead h1').focus({preventScroll:true});
  renderState();
 }
 function detail(){
  if(stage)return showStage();
  header(item.name,item.desc,btn('home','놀이 목록','back','plain'),'', '<small class="saved" role="status">자동 저장됨</small>'+btn('save','저장하기','','primary'));
  const star=local.stars.includes(item.id);
  pick('.pBody').innerHTML=`<section class="pane pStack pSettings">
    <div class="row pInfo">${art(item)}<div class="grow"><h2 tabindex="-1">${item.name} ${label(item.tier)}</h2><small>${item.desc}</small></div>${icon('star:'+item.id,'즐겨찾기','Star',`aria-pressed="${star}"`)}</div>
    <div id="pActions" class="row"></div>
    <div id="pControls">${fieldset()}</div>
    ${item.id==='catchmind'?'<label class="pField">그림<input type="file" accept="image/jpeg,image/png" data-image></label>':''}
    <div id="pExtra"></div>
    <details class="pPreview"><summary>채팅 미리보기</summary><div class="pLog" tabindex="0"></div></details>
   </section>`;
  pick('.pInfo h2').focus();
  renderState();
 }
 function music(){return {pick,header,state,tab,fieldset,btn,icon,glyph};}
 const path=()=>item.id==='pinball'?'f/pinball/state'+(state.round?'?seen='+state.round.id:''):item.id==='shield'?'shield':item.page==='catchmind'?'play-catch':['kiugi','games','balance','ox','lucky','teams','auction','gauge','battle','pick','playroom','songs','stock','life','firstboard'].includes(item.page)?`f/${item.page}/state`:null;
 const hasChannel=()=>model.channels&&['dice','draw','lotto','roulette','fortune','shield','funding','letters'].includes(item.id);
 // 자동 리방의 플리 방송: 꺼 둔 신청곡도 그 방송 동안은 켜져 있다. 끄면 그 방송에서만 꺼진다
 const forcedSongs=()=>item?.id==='songs'&&ctx.current().state?.autoRelive?.songs===true;
 const switchedOn=()=>forcedSongs()||get(config,togglePath())&&(item.page!=='games'||config.enabled!==false);
 // 퀴즈 넷도 맨 위 스위치로 켜요. 초성·업다운은 같은 미니게임 설정(enabled) 하나를 써요. 없으면 꺼진 퀴즈를 켤 곳이 없어요(12/22).
 const togglePath=()=>item.page==='playroom'?'on.'+item.id:item.id==='rps'||item.id==='auto'?item.id+'.enabled':['kiugi','songs','stock','life','pick','lucky','pinball','auction','gauge','teams','chosung','updown','ox','balance'].includes(item.id)?'enabled':null;

 function paintQuiz(sample){
  const log=pick('.pLog');
  if(!log)return;
  log.innerHTML=[sample.question,sample.answer,sample.result].map((s,i)=>`<div class="row"><span class="avatar dj">${ico(i===1?'Users':'Bot')}</span><div><b>${i===1?'나':look.name}</b>　<small>${i===1?'':'봇'}</small><p>${esc(s)}</p></div></div>`).join('');
 }
 async function preview(test){
  const stamp=seq;
  const sample=await call('play-preview',{game:item.id});
  if(!active(stamp))return;
  if(test){
   const d=dialog('실제처럼 테스트해 보기',`<div class="pStack"><p class="pLog">${esc(sample.question)}</p>${btn('reveal','정답 보기','','primary')}</div>`,'pDialog');
   $('[data-act]',d).onclick=e=>{e.currentTarget.remove();$('.pLog',d).textContent+='\n\n'+sample.answer+'\n'+sample.result;};
  }else if(!state.active)paintQuiz(sample);
 }
 function renderState(){
  if(songs()){putQueue(music());return;}
  if(view){paintPower();view.update?.();return;}
  const {buttons,lines,playing}=progress(item,state,config,draft);
    const final=lastGame?.playing&&!playing&&!lastGame.auto&&item.id!=='roulette'&&
      (state.last!==undefined||state.round?.winner||item.page==='battle'&&state.notice?.text);
    lastGame={playing,auto:state.active?.auto||state.auto?.running};
  const log=pick('.pLog'),actions=pick('#pActions');
  if(!log)return;
  const more=extraView(item,state,btn);
  const extra=pick('#pExtra');
  if(extra&&extra.dataset.last!==more){extra.innerHTML=more;extra.dataset.last=more;}
  if(playing&&log.dataset.play!=='yes')log.closest('details').open=true;
  log.dataset.play=playing?'yes':'no';
  const content=[item.name,...lines].join('\n');
  if(log.dataset.last!==content){
   log.dataset.last=content;
   log.innerHTML=`<div class="row"><span class="avatar dj">${ico('Bot')}</span><div><b>${look.mascot}</b>　<small>봇</small><p>${esc(content)}</p></div></div>`;
      if(final&&lines.length){
        const answer=state.last?.answer!=null?'정답　'+state.last.answer:
          state.last?.winners?.[0]?.nickname||state.last?.winners?.[0]||state.round?.winner?.nickname||state.notice?.text;
        if(answer&&lines.includes(answer)){
          const p=log.querySelector('p');
          p.replaceChildren(document.createTextNode(item.name));
          for(const line of lines){
            const row=document.createElement('span');
            row.textContent=line;
            p.append('\n',row);
            if(line===answer)resultStar(row);
          }
        }
      }
  }
  const power=state.rest?'':powerButton();
  const html=power+buttons.map(([op,text])=>btn(op,text,op==='start'?'start':'',op==='stop'?'danger':'primary',op==='start'&&!live()?'disabled title="방송 중에 시작할 수 있어요."':'')).join('')+
   autoButton(item)+(quiz()?btn('preview','테스트해 보기','Gamepad2'):'');
  if(actions.dataset.last!==html){actions.dataset.last=html;actions.innerHTML=html;}
 }
 async function read(stamp){
  const url=path();
  if(!url||reading)return;
  reading=true;
  try{
   const next=await call(url);
   if(active(stamp)){state=next;renderState();if(error.startsWith('불러오기'))problem();}
  }catch(e){if(active(stamp))problem('불러오기 실패 · '+e.message);}
  finally{if(active(stamp))reading=false;}
 }
 async function open(id,quick=false){
  // 자동 미니게임은 방송 화면에서 켜요(12/22). 청취자 대결은 방 대항전 안에 있어요.
  if(id==='auto'){
   if(live())return ctx.navigate('studio','autoGames');
   if(item)onList();
   return notify('방송을 시작하면 방송 화면의 바로 하기에서 자동 미니게임을 켤 수 있어요.');
  }
  if(id==='fan'||id==='lucky')id=moved[id];
  if(!item)place=list.place();
  if(id==='kiugi'){ // 키우기는 왼쪽 메뉴에 화면이 따로 있다. 돌아올 때 보던 목록과 자리를 그대로 연다.
   ctx.current().playPlace={account,place};
   return ctx.navigate('kiugi','','play');
  }
  list=null;
  const stamp=++seq;
  closeView();
  item=byId(id);ctx.current().playItem=id;tab='queue';dirty={};state={};reading=false;loading=true;
    lastGame=null;
  draft=local.draft[id]??={};
  header(item.name,item.desc,btn('home','놀이','back','plain'));
  // 봇의 편지함은 막힌 글만 두지 않고 화면을 열어요: 로그인 전이면 로그인, 아니면 이용권 단추가 나와요(stage/letters.js).
  if(!writable()&&(has.air||id!=='letters')){problem(`${item.tier} 이용권이 필요해요.`);return;}
  pick('.pBody').innerHTML='<span data-late>불러오는 중…</span>';
  try{
   const result=await call('settings');
   if(!active(stamp))return;
   const data=path()?await call(path()):{};
   if(!active(stamp))return;
   model=result;state=data;reflectAuto(result);options={};moduleDoc=null;
   config=merge(model.defaults?.[item.group],model.settings[item.group]);
   if(id==='slides'&&!data.pictures?.length)data.pictures=ctx.current().state.backgrounds||[];
   if(item.page==='games'&&state.chosungPacks&&config.chosung)config.chosung.packs=state.chosungPacks;
   if(item.id==='teams'&&!config.rewards?.length)config.rewards=config.reward?.kind!=='none'&&config.reward?[structuredClone(config.reward)]:[];
   if(item.id==='funding')config={customCmd:'!펀딩',showPercent:true,showDday:true,notifyOnDonation:false,noticeCooldownSec:30,...config,fundings:structuredClone(result.settings.fundings||[])};
   if(item.id==='firstboard')config={...state.options,chatMax:state.chatMax||0};
   if(['roulette','fortune','shield'].includes(id)){
    moduleDoc=await call('modules/'+(id==='shield'?'bank':id));
    config=structuredClone(moduleDoc.config);
    if(id==='shield')config.directShield=config.directShield!==false;
    if(id==='roulette'){
     options=await call('roulette/options');
     config={...options.defaults,...config};
     // 목록 글이 깨져 있어도 화면은 연다. 저장을 누르기 전에는 원본을 그대로 둔다.
     const list=(raw,empty)=>{try{const v=typeof raw==='string'?JSON.parse(raw):raw;return Array.isArray(v)?v:empty;}catch{return empty;}};
     config.rouletteDefinitions=list(config.rouletteDefinitions,[]);
     config.surpriseDefinitions=list(config.surpriseDefinitions,options.surprise||[]);
    }
   }else if(quiz()||['rps','ox','gauge','teams','lucky','draw','pinball','pick'].includes(id))options=await call('rewards/options').catch(()=>({}));
   if(!active(stamp))return;
   const pending=unsaved.get(editKey());
   if(pending)for(const [path,v] of Object.entries(pending)){put(config,path,v);dirty[path]=true;}
   const made=await stageOf(id);
   if(!active(stamp))return;
   stage=made;
   if(songs()){songsView(music());renderState();}
   else detail();
   if(pending){problem("저장하지 못한 변경이 있어요.");const note=pick(".saved");if(note){note.textContent="저장 필요";note.dataset.bad="";}}
   loading=false;
   if(!quick&&quiz()&&!state.active)void preview(false).catch(e=>{if(active(stamp))problem(e.message);});
   if(quick&&!progress(item,state,config,draft).playing){
    if(hasChannel()&&!model.channels.includes(id))await act('channel');
    else if(progress(item,state,config,draft).buttons.some(([op])=>op==='start'))await act('start');
   }
  }catch(e){
   if(active(stamp)){
    problem(e.message);
    if(loading)pick('.pBody').innerHTML=btn('reload','다시 시도','Refresh13');
   }
  }
 }
 async function save(){
  clearTimeout(timer);
  if(!Object.keys(dirty).length)return;
  const stamp=seq,values=dirty,id=editKey(),pending=unsaved.get(id);
  dirty={};
  try{
   let value=structuredClone(config);
   let result;
   if(moduleDoc){
    if(item.id==='roulette')for(const k of ['rouletteDefinitions','surpriseDefinitions'])value[k]=JSON.stringify(value[k]);
    const saved=await call('modules/'+(item.id==='shield'?'bank':item.id),{revision:moduleDoc.revision,config:value});
    moduleDoc.revision=saved.revision;
   }else if(item.id==='firstboard'){
    state=await call('f/firstboard/options',value);
   }else{
    // 같은 저장 묶음의 다른 놀이와 사용자가 지정하지 않은 기본값을 보존해요.
    const touched=new Set(Object.keys(values).map(path=>path.split('.')[0]));
    const changes={};
    if(item.id==='teams'&&touched.has('rewards')){
     value.reward=value.rewards[0]||{kind:'none'};touched.add('reward');
    }
    const prior=model.settings[item.group]||{};
    changes[item.group]={...prior,...Object.fromEntries([...touched].filter(k=>k!=='fundings').map(k=>[k,value[k]]))};
    if(item.id==='funding'){
     if(touched.has('fundings'))changes.fundings=value.fundings;
     if(touched.size===1&&touched.has('fundings'))delete changes[item.group];
    }

    result=await call('settings',{accountId:account,revision:model.revision,groupRevisions:model.groupRevisions,changes});
    Object.assign(model.settings,changes);
   }
   if(unsaved.get(id)===pending)unsaved.delete(id);
   if(!active(stamp))return;
   Object.assign(model,result);
   if(quiz()&&!state.active&&!Object.keys(dirty).length)void preview(false).catch(e=>{if(active(stamp))problem(e.message);});
      const note=pick('.saved');
      if(note){if(Object.keys(dirty).length)note.textContent='저장하기';else markSaved(note);}
  }catch(e){if(active(stamp)){dirty={...values,...dirty};const note=pick('.saved');if(note){note.textContent='저장 실패';note.dataset.bad='';}}throw e;}
 }
 function change(path,value){
  if(path.startsWith('@')){draft[path]=value;try{saveLocal();}catch{problem('이 기기에 입력을 저장하지 못했어요.');}return;}
  if(value===false&&['enabled','ytAuto'].includes(path)&&forcedSongs()){
   ctx.current().state.autoRelive.songs=false;
   void api('/api/auto-relive',{action:'songs-off'}).catch(e=>notify(e.message));
  }
  put(config,path,value);dirty[path]=true;
  unsaved.set(editKey(),{...unsaved.get(editKey()),[path]:value});
  if(pick('.saved')){pick('.saved').textContent='저장 중…';delete pick('.saved').dataset.bad;}
  clearTimeout(timer);
  timer=setTimeout(function flush(){
   if(!ctx.active())return;
   if(busy)timer=setTimeout(flush,100);
   else run('autosave');
  },650);
 }
 function addSong(){
  const d=dialog('신청곡 넣기',`<form class="pStack"><label class="pField">곡 제목<input name="title" required maxlength="60" autofocus></label>
    <label class="pField">가수<input name="artist" maxlength="60"></label><label class="pField">신청자<input name="sender" maxlength="80"></label>
    <small role="alert"></small><button class="primary">넣기</button></form>`,'pDialog');
  const form=$('form',d),stamp=seq;
  form.onsubmit=async e=>{
   e.preventDefault();
   if(!active(stamp)||busy)return;
   const {title,artist,sender}=Object.fromEntries(new FormData(form));
   busy=true;
   try{
    const r=await call('f/songs/add',{song:artist.trim()?artist+' - '+title:title,nickname:sender});
    if(active(stamp)){state=r.state;d.close();renderState();}
   }catch(e){if(active(stamp))$('small',d).textContent=e.message;}
   finally{busy=false;}
  };
 }
 async function songAction(op,id){
  if(op==='tab'){tab=id;songsView(music());renderState();return;}
  if(op==='insert')return addSong();
  if(op==='clearSong'){
   const input=pick('.pMusic input[type=search]');
   input.value='';input.focus();putQueue(music());return;
  }
  if(op==='remove'){
   const song=state.waiting.find(x=>x.id===id);
   if(!song||!await ask('신청곡을 목록에서 뺄까요?',song.pos+'번째 · '+song.title+' · '+song.nickname+'님 신청','지우기','취소',true))return;
  }
  if(!ctx.active())return;
  if(op==='accept'&&!state.enabled){change('enabled',true);await save();if(!ctx.active())return;}
  const order=state.waiting.map(x=>x.id);
    const moving=op==='drop'?drag:['up','down'].includes(op)?id:null;
    const from=order.indexOf(moving);
  if(op==='drop'){
   if(!order.includes(drag)||!order.includes(id))return;
   const to=order.indexOf(id);order.splice(order.indexOf(drag),1);order.splice(to,0,drag);drag=null;
  }
  const [action,body]=({
   back:['back',{id:state.playing?.id}],retry:['yt/retry',{id}],next:['next',{id:state.playing?.id??null}],accept:['open',{open:!state.enabled||!state.open}],
   up:['move',{id,dir:-1}],down:['move',{id,dir:1}],drop:['reorder',{ids:order}],
   remove:['status',{id,status:'removed',expectedStatus:'waiting'}],restore:['restore',{id}],
   pause:['yt/pause',{paused:!state.yt.paused&&!state.yt.stuck}],other:['yt/other',{id}]
  })[op];
  const r=await call('f/songs/'+action,body);
  if(!ctx.active())return;
  state=r.state;renderState();if(r.message)notify(r.message);
    if(moving&&from>=0){
      const to=state.waiting.findIndex(x=>x.id===moving);
      if(to>=0&&from!==to)motion(pick('[data-song="'+CSS.escape(moving)+'"]'),[
        {boxShadow:'inset 3px 0 var(--accent)'},{}
      ],450);
    }
 }

 async function act(op,arg){
  if(!writable())throw Error(item.tier+' 이용권이 필요해요.');
  if(op==='channel'){
   const result=await call('play-channel',{id:item.id,on:!model.channels.includes(item.id)});
   if(ctx.active()){model.channels=result.channels;renderState();}
   return;
  }
  if(op==='toggle'){
   const toggle=togglePath();
   change(toggle,!switchedOn());
   if(get(config,toggle)&&item.page==='games')change('enabled',true);
   await save();renderState();return;
  }
  if(op==='start'&&['bid','auction'].includes(item.id)&&!draft['@item']?.trim())throw Error('경매 물품을 적어 주세요.');
  if(op==='start'&&item.id==='catchmind'&&(!draft['@answer']?.trim()||!remembered.get(key)))throw Error('그림과 정답을 먼저 골라 주세요.');
  if(op==='start'&&!live())throw Error('방송 중에 바로 시작할 수 있어요.');
  const [url,body]=actionOf(item,arg?op+':'+arg:op,config,draft,state);
  if(item.id==='catchmind'){
   body.liveId=ctx.current().bot.liveId;
   if(op==='start'){
    const file=pick('[data-image]')?.files[0]||remembered.get(key);
    if(!file)throw Error('그림을 골라 주세요.');
    body.image=await new Promise((resolve,reject)=>{
     const r=new FileReader();
     r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=()=>reject(Error('그림을 읽지 못했어요.'));r.readAsDataURL(file);
    });
    if(!ctx.active())return;
   }
  }
  if(!ctx.active())return;
  const result=await call(url,body);
  if(!ctx.active())return;
  if(op==='start'&&item.id==='catchmind')remembered.delete(key);
  if(op==='start'&&item.group&&!Object.keys(dirty).length){
   const updated=await call('settings');
   if(!ctx.active())return;
   if(!Object.keys(dirty).length){
    model=updated;
    const current=model.settings[item.group]||{};
    if(Object.hasOwn(current,'enabled')){
     config.enabled=current.enabled;
     const input=pick('[data-field="enabled"]');if(input)input.checked=config.enabled;
    }
    if(item.page==='playroom'&&current.on)config.on=structuredClone(current.on);
   }
  }
  if(result.message&&!(stage&&item?.id==='reaction'))notify(result.message); // 리액션은 화면의 종이가 펼쳐지며 답을 보여 줘요.
  await read(seq);
 }
 async function dispatch(op,id){
  if(op==='autosave')return;
  if(op==='preview')return preview(true);
  if(op==='home'&&item){if(await view?.leave?.()===false)return;returnTo=item.id;onList();return;}
  if(op==='flip')return flip(id);
  if(op==='finish')return finish(id);
  if(op==='options')return menu('방송 종류별 설정',[['deck','바로 버튼 판'],['commands','외부 음악 · 예약 명령'],['tools','유용한 도구'],['sets','설정 묶음 '+label('PLUS')],['shop','먼치킨 가게']]);
  if(op==='sets'&&ctx.current().bot.plus===false)throw Error('PLUS 이용권이 필요해요.');
  if(op==='deck'){await call('settings');if(ctx.active())return shortcuts(ctx.current());return;}
  if(['commands','tools','sets','shop'].includes(op)){await call('settings');if(ctx.active())await extraAction(op,{call,ctx,btn});return;}
  if(op==='schedule')return switchStart(byId(id));
  if(op==='tool'){await extraAction(id,{call,ctx,btn,item,state,config,refresh:()=>read(seq)});return;}
  // 자동 실행 값을 읽기 전에 열면 ‘켜기’라고 보이는데 누르는 순간 꺼질 수 있어요. 읽고 나서 열어요.
  if(op==='more'&&nativeStart(scheduleOf(byId(id)))&&!auto.has(scheduleOf(byId(id)).id)){await loadSheet().catch(()=>{});if(!ctx.active())return;}
  if(op==='more')return menu(byId(id).name,[
   ['open:'+id,'설정'],
   ['fav:'+id,(local.stars.includes(id)||local.used.includes(id))?'내 놀이에서 빼기':'내 놀이에 넣기'],
   // ①(내가 시작하는 놀이)은 그림에 스위치가 없어서 켜기·끄기를 여기에 둬요. 하는 중에는 끌 수 없어요.
   ...(byId(id).host&&listOn(id)!=null&&!playing.some(p=>p.shown===id)&&allowed(byId(id),ctx.current().bot)?[['flip:'+id,listOn(id)?'끄기':'켜기']]:[]),
   ...(local.stars.indexOf(id)>0?[['promote:'+id,'맨 앞으로']]:[]),
   ...(canSchedule(scheduleOf(byId(id)))&&(!nativeStart(scheduleOf(byId(id)))||auto.has(scheduleOf(byId(id)).id))&&allowed(byId(id),ctx.current().bot)?[['schedule:'+scheduleOf(byId(id)).id,'방송 시작 때 자동 실행 '+(isOn(scheduleOf(byId(id)))?'끄기':'켜기')]]:[]),
   ...(undo?[['undo','되돌리기']]:[])]);
  if(['star','hide','fav','promote','undo'].includes(op)){
   if(op==='undo'){Object.assign(local,undo,{draft:local.draft});undo=null;}
   else{
    remember();
        changedCard=id;
    if(op==='fav'){
     // 즐겨찾기 + 내 놀이를 별 하나로 넣고 빼요(12/22 놀이화면-설계).
     const on=!(local.stars.includes(id)||local.used.includes(id));
     for(const arr of [local.stars,local.used]){
      const i=arr.indexOf(id);
      if(on){if(i<0)arr.push(id);}else if(i>=0)arr.splice(i,1);
     }
    }else{
     const arr=op==='hide'?local.used:local.stars;
     if(op==='promote')arr.unshift(...arr.splice(arr.indexOf(id),1));
     else if(arr.includes(id))arr.splice(arr.indexOf(id),1);else arr.push(id);
    }
   }
      saveLocal();if(item)detail();else list.update();
      const card=pick('main [data-act="open:'+CSS.escape(changedCard||id)+'"]');
      const star=pick(item?':is(.pInfo,.stgHead) [data-act^="star:"]':'main [data-act="fav:'+CSS.escape(changedCard||id)+'"],main [data-act="star:'+CSS.escape(changedCard||id)+'"]');
      if(op==='star'||op==='fav'){
        star?.focus({preventScroll:true});
        if(local.stars.includes(id)||local.used.includes(id))settle(star?.querySelector('svg'),180);
      }else if(op==='undo')locate(star||card);
      return;
  }
  // 캐치마인드·경매 등 값을 먼저 적어야 하는 놀이는 [시작]을 눌러도 화면만 열어요(자동 시작 금지).
  if(['open','quick','reload'].includes(op))return open(id||item.id,op==='quick'&&!prepare[id||item.id]);
  if(op==='save'){notify('저장했어요.');return read(seq);}
  if(songs())return songAction(op,id);
  await act(op,id);
 }
 async function run(action){
  if(!ctx.active())return;
  // 놀이 목록에서 앞에 누른 것을 저장하는 사이에 다른 것을 누르면 끝난 뒤 이어서 해요(그냥 버리면 눌러도 아무 일이 없어요). 같은 것을 두 번 누른 것은 한 번이에요.
  if(busy){if(!item&&action!==doing)next=action;return;}
  busy=true;doing=action;root.setAttribute('aria-busy','true');problem();
  seq++;reading=false;
  try{
   try{await save();}catch(e){
    if(action!=='home'||!await ask('저장하지 못했어요.',e.message,'변경 취소','계속 편집'))throw e;
    unsaved.delete(editKey());
   }
   if(ctx.active())await dispatch(...action.split(':'));
  }catch(e){if(ctx.active())problem(e.message);}
  finally{busy=false;doing='';root.setAttribute('aria-busy','false');}
  const then=next;next='';
  if(then&&!item&&ctx.active())return run(then);
 }
 function repaint(){
  if(view){renderState();return;}
  const box=pick('#pControls');if(box)box.innerHTML=fieldset();
 }
 root.onclick=e=>{
  const action=e.target.closest('[data-act]')?.dataset.act;
  if(!action)return;
  const [op,arg]=action.split(':');
  if(['addRow','dropRow','muteRow'].includes(op)){
   const [path,index]=arg.split('-');
   if(op==='muteRow'){
    const rows=structuredClone(config.reactions);delete rows[arg].audioData;delete rows[arg].audioName;change('reactions',rows);
   }else{
    const rows=structuredClone(get(config,path));
    if(op==='addRow')rows.push(newRow(path,item.id));else rows.splice(+index,1);
    change(path,rows);
   }
   repaint();return;
  }
  run(action);
 };
 root.oninput=e=>{
  const t=e.target;
  if(t.id==='gameQuery')return;
  if(t.type==='search'&&songs())return putQueue(music());
  if(t.dataset.field==='endMode'&&item?.id==='ox')pick('[data-ox-count]').hidden=t.value==='last';
  const path=t.dataset.field;if(!path)return;
  let value=t.type==='checkbox'?t.checked:t.type==='number'?Number(t.value):t.value;
  if(t.dataset.lines){
   value=t.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
   if(t.dataset.lines==='numbers')value=value.map(Number);
  }
  if(t.dataset.choice){
   const selected=new Set(get(config,path)||[]);
   if(t.checked)selected.add(t.dataset.choice);else selected.delete(t.dataset.choice);
   value=[...selected];
  }
  if(path.endsWith('.kind')){
   const base=path.slice(0,-5);
   change(base,{kind:value,amount:1,text:''});repaint();return;
  }
  change(path,value);
  if(path==='slides')repaint();
  if(path==='enabled'&&nativeStart(item)&&!value){change('autoStart',false);auto.set(item.id,false);renderState();}
 };
 root.onchange=e=>{
  const path=e.target.dataset.audio;
  if(path&&e.target.files[0]){
   const reader=new FileReader(),id=item.id;
   reader.onload=()=>{if(ctx.active()&&item?.id===id&&e.target.isConnected){change(path+'.audioData',reader.result);repaint();}};
   reader.readAsDataURL(e.target.files[0]);
  }
  if(e.target.hasAttribute('data-image'))remembered.set(key,e.target.files[0]);
 };
 root.onkeydown=e=>{
  const id=e.target.closest('[data-song]')?.dataset.song;
  if(id&&songs()&&tab==='queue'&&e.altKey&&['ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();run((e.key==='ArrowUp'?'up:':'down:')+id);
  }
 };
 root.ondragstart=e=>{if(songs())drag=e.target.closest('[data-song]')?.dataset.song;};
 root.ondragover=e=>{if(drag)e.preventDefault();};
 root.ondrop=e=>{e.preventDefault();const id=e.target.closest('[data-song]')?.dataset.song;if(id&&drag)run('drop:'+id);};
 root.ondragend=()=>drag=null;
 const kept=ctx.current().from==='kiugi'?ctx.current().playPlace:null;
 if(kept?.account===account){
  place=kept.place;returnTo='kiugi';
 }
 onList();
 if(ctx.target)run(['deck','commands','tools','sets','shop'].includes(ctx.target)?ctx.target:'open:'+ctx.target);
 return {update(state,bot){
  if(busy)return;
  if(!item&&list){if(Date.now()-lastList>3000)void refreshList(seq);else if(playing.length)list.update();}
  if(item&&!loading&&writable()&&!drag)void read(seq);
 },async leave(){
  if(await view?.leave?.()===false)return false; // 놀이 화면이 저장 안 된 것을 먼저 물어봐요.
  if(!item||loading||!Object.keys(dirty).length)return true;
  if(busy)return false;
  try{await save();return true;}
  catch(e){problem(e.message);return false;}
 },dispose(){
  closeView();gifts?.dispose();
  clearTimeout(timer);
  if(account===ctx.current().bot.accountId)void save().catch(e=>notify(e.message));
  seq++;
 }};
}
