// 최초 박제판: 정사각형 판에 진짜 스푼 스티커가 들어가요(스티커 판). 완성된 그림 위에 칸을 그리는 예전 판(그림 판)도 그대로 돼요.
// 왼쪽은 판 그림, 오른쪽은 칸과 이름 · 최근 후원 · 채팅 · 설정이에요.
// 새 스푼이 나오면 카테고리마다 판이 저절로 생겨요(그리기는 firstboard-make.js, 넣기는 엔진 features/firstboard.mjs).
import {pane,word,button,toggle,stepper,field,choose,empty,paint,wire,esc,ico,num} from './kit.js';
import {drawNames,renderBoard,toBlob,fileName,loadImage,readyFont,loadBoardFont,slotNumbers,fontLabel,FONT_LABEL,FONT_FAMILY,SYS_FONT_RE,STYLE_DEFAULTS} from '../../../firstboard-draw.js';
import {loadPcFonts,readArt,gridSlots,parseAmountUnits,amountLabel,ddayText,endsDate} from '../../../firstboard-ui.js';
import {LOOKS,lookOf,lookStyle,lookThumb,makeSeason,saveKit,dragSpot,drawBoard,stickerPics,fitBack,places,placeSlots,gridFor,newSlotId,seasonLook} from './firstboard-make.js';

const UNDO_MS=5000,SAMPLE=['별사탕','고래밥','새벽두시','말랑콩','우주먼지'];
const INKS=['#17171a','#ffffff','#7b3fc6','#d1386b','#e5484d','#f07a1a','#f2b705','#2f9e5b','#1a9aa8','#2f6fed','#17355f','#6e4326'];
// 한 번에 고르는 글자 모양
const STYLES=[['기본',{color:'#7b3fc6',stroke:'#ffffff',strokeW:18}],['검정',{color:'#17171a',stroke:'#ffffff',strokeW:0}],['흰 글자',{color:'#ffffff',stroke:'#17171a',strokeW:16}],['금색',{color:'#f2b705',stroke:'#6e4326',strokeW:14}],['분홍',{color:'#ffffff',stroke:'#d1386b',strokeW:18}],['파랑',{color:'#2f6fed',stroke:'#ffffff',strokeW:20}]];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),r5=v=>Math.round(v*1e5)/1e5;
const newId=()=>Math.random().toString(36).slice(2,10);
const ago=ms=>ms<60000?'방금':ms<3600000?Math.floor(ms/60000)+'분 전':Math.floor(ms/3600000)+'시간 전';

export function mount(box,kit){
 let sel=null,picked=null,undo=null,skipped='',mode='names',side='names',draft=null,edited=false,drag=null,img=null,imgKey='',inked='',making=false,fileFor='new',gone=false,seen='',work='';
 const grid={cols:2,rows:4,on:false,step:1,first:null,ghost:null},fonts={open:false,find:'',list:[],error:''},images=new Map(),shop={list:null,cat:'',find:'',sort:'low',all:false};
 box.innerHTML='<div class="shelf"></div><div class="bench"><section class="wall"></section><div class="side"><div class="ask"></div><div class="panel"></div></div></div><div class="fresh"></div><input type="file" accept="image/png,image/jpeg,image/webp" hidden>';
 const $=s=>box.querySelector(s),file=$('input[type=file]'),bench=$('.bench');
 const S=()=>kit.state||{},boards=()=>S().boards||[],seasons=()=>S().seasons||[];
 const board=()=>draft||boards().find(b=>b.id===sel)||null,fills=()=>S().fills?.[board()?.id]||{};
 const on=()=>board()?.id===S().active,editing=()=>mode!=='names';
 const slotOf=id=>board()?.slots.find(s=>s.id===id);
 const ordered=b=>{const n=slotNumbers(b.slots);return [...b.slots].sort((x,y)=>n.get(x.id)-n.get(y.id));};
 const nameOf=s=>s.sticker&&s.code?s.sticker+(s.n>1?' x'+num(s.n):''):slotNumbers(board().slots).get(s.id)+'번 칸';
 const isKit=b=>!!b?.auto;
 // 스티커 그림: 화면에서는 번호로 바로 보여요. 못 받으면 이름과 스푼 수가 보여요
 const spot=b=>({x:50,y:50,zoom:100,...b.auto.spot});
 const pic=(s,big)=>`<span class="pic${big?' big':''}">${s.code?`<img loading="lazy" alt="" src="${esc(shop.list?.find(x=>x.code===s.code)?.thumb||'/api/live-bot/sticker-thumbnail?code='+encodeURIComponent(s.code))}">`:''}<i>${s.code?esc((s.sticker||s.title||'').slice(0,6)):s.id?slotNumbers(board().slots).get(s.id):''}</i></span>`;
 const loadShop=async()=>{if(!shop.list?.length)shop.list=(await kit.call('f/firstboard/stickers')).list||[];};
 const send=async(path,body)=>{const r=await kit.call('f/firstboard/'+path,body);if(kit.alive()){await kit.refresh();update(true);}return r;};
 const quiet=fn=>Promise.resolve().then(fn).catch(e=>{if(kit.alive())kit.problem(e.message);});

 // ── 윗줄: 판 고르기 ──
 function paintShelf(){
  paint($('.shelf'),boards().map(b=>{
   const n=Object.keys(S().fills?.[b.id]||{}).length;
   return `<button type="button" class="tag" data-do="board:${esc(b.id)}" aria-pressed="${b.id===sel&&!making}"><b>${esc(b.title||'최초 박제판')}</b><span>${n}/${b.slots.length}</span>${b.ends?`<span>${ddayText(b.left)}</span>`:''}${b.id===S().active?'<em>방송용</em>':''}</button>`;
  }).join('')+(boards().length?`<button type="button" class="tag add" data-do="fresh" aria-pressed="${making}">${ico('Plus')}새 박제판</button>`:''));
 }

 // ── 큰 판 ──
 async function picture(b){
  if(isKit(b)&&draft)return drawBoard({title:b.title,slots:placeSlots(b.slots,b.auto.cols,b.auto.rows),auto:b.auto,back:b.back,pics:await stickerPics(kit.call,b.slots.map(s=>s.code))});
  if(b.newArt)return loadImage(b.newArt);
  const key=b.id+':'+b.art;
  if(!images.has(key))images.set(key,await loadImage((await kit.call('f/firstboard/art?id='+encodeURIComponent(b.id))).data));
  return images.get(key);
 }
 function paintWall(){
  const b=board(),edit=mode==='slots',key=[b.id,edit,isKit(b)].join('|'),wall=$('.wall');
  if(wall.dataset.key!==key){
   wall.dataset.key=key;imgKey='';
   wall.innerHTML=`<div class="bar"></div><div class="frame"><div class="sheet" style="aspect-ratio:${b.w}/${b.h};--r:${b.w/b.h}"><img alt="${esc(b.title||'최초 박제판')} 그림" draggable="false"><canvas></canvas><div class="boxes${edit?' edit':''}"></div></div></div><p class="tip" role="status"></p><div class="acts"></div>`;
   if(edit)bindDraw($('.boxes'));
   new ResizeObserver(draw).observe($('.sheet'));
  }
  const at=isKit(b)&&draft?'draft'+JSON.stringify([b.title,b.slots.map(s=>[s.code,s.n,s.amount,s.unit,s.sticker]),b.auto,b.back?.length]):b.newArt?'new'+b.newArt.length:b.id+':'+b.art;
  if(imgKey!==at){imgKey=at;quiet(async()=>{const made=await picture(b);await readyFont(b.style);if(gone||imgKey!==at)return;img=made;$('.sheet img').src=img.src||img.toDataURL('image/jpeg',.92);draw();});}
  else draw();
  paint($('.bar'),choose('mode',mode,isKit(b)?[['names','이름 넣기'],['stickers','스티커'],['back','배경'],['look','글자 모양']]:[['names','이름 넣기'],['slots','칸 고치기'],['look','글자 모양'],['back','배경']],'할 일')+(b.id&&!editing()?`<label class="until"><span>${b.ends?`<b>${ddayText(b.left)}</b> ${esc(endsDate(b.ends))} 종료`:'종료 날짜'}</span><input type="date" data-ends aria-label="종료 날짜" value="${esc(b.ends||'')}"></label>`:''));
  paintBoxes();paintActs();
 }
 function draw(){
  const c=$('.sheet canvas'),b=board();if(!c||!b)return;
  const W=c.clientWidth,H=c.clientHeight,k=Math.min(3,devicePixelRatio||1);if(!W||!H)return;
  c.width=Math.round(W*k);c.height=Math.round(H*k);const g=c.getContext('2d');g.setTransform(k,0,0,k,0,0);
  const names={...fills()};if(undo&&on())names[undo.slot]={name:undo.name};
  if(mode==='look')ordered(b).forEach((s,i)=>{names[s.id]??={name:SAMPLE[i%SAMPLE.length]};});
  const words=Object.values(names).map(x=>x.name).join(''),key=b.style.font+words;if(inked!==key){inked=key;void readyFont(b.style,words).then(()=>{if(!gone&&inked===key)draw();});}
  drawNames(g,b,names,{W,H,guide:mode==='slots'?true:mode==='names'&&!isKit(b)?'light':false});
 }
 // 눌러야 할 칸: 고르는 중이면 후보 칸 모두, 아니면 지금 보고 있는 칸 하나
 const asking=()=>on()&&S().ask&&S().ask.recent!==skipped?S().ask:null;
 function paintBoxes(){
  const b=board(),f=fills(),edit=mode==='slots',ask=asking(),n=slotNumbers(b.slots);
  const place=s=>`left:${s.x*100}%;top:${s.y*100}%;width:${s.w*100}%;height:${s.h*100}%`;
  const cells=isKit(b)?places(b.slots.length,b.auto.cols,b.auto.rows):null,whole=s=>{if(!cells)return place(s);const q=cells[b.slots.indexOf(s)];return `left:${q.x/10.8}%;top:${q.y/10.8}%;width:${q.w/10.8}%;height:${q.h/10.8}%`;};
  const ghosts=!grid.on?[]:grid.step===2&&grid.first?grid.ghost?gridSlots(grid.first,grid.ghost,grid.cols,grid.rows):[grid.first]:grid.ghost?[grid.ghost]:[];
  paint($('.boxes'),edit
   ?b.slots.map(s=>`<div class="spot${s.id===picked?' on':''}" data-slot="${esc(s.id)}" style="${place(s)}"><i data-size></i></div>`).join('')+ghosts.map(s=>`<div class="spot ghost" style="${place(s)}"></div>`).join('')
   :mode==='stickers'?b.slots.map(s=>`<button type="button" class="spot${s.id===picked?' on':''}${s.code||s.amount?'':' blank'}" data-do="cell:${esc(s.id)}" aria-label="${esc(s.code||s.amount?nameOf(s)+' 바꾸기':'빈칸에 스티커 넣기')}" style="${whole(s)}">${s.code||s.amount?'':ico('Plus')}</button>`).join('')
   :mode!=='names'?'':b.slots.map(s=>`<button type="button" class="spot${f[s.id]?' full':''}${ask?.slots.includes(s.id)?' lit':s.id===picked?' on':''}" data-do="slot:${esc(s.id)}" aria-label="${esc([nameOf(s),s.code?'':s.sticker,amountLabel(s),f[s.id]?.name||'빈칸'].filter(Boolean).join(' · '))}" title="${esc([nameOf(s),s.code?'':s.sticker,amountLabel(s)].filter(Boolean).join(' · '))}" style="${whole(s)}">${cells?'':`<i class="no">${n.get(s.id)}</i>`}</button>`).join(''),true);
  $('.boxes').classList.toggle('many',b.slots.length>20);
  const tip=mode==='stickers'?(picked?'오른쪽에서 스티커를 고르면 들어가요':'바꿀 칸을 눌러요'):mode==='back'?(b.back?'판에서 사진을 끌면 자리가 바뀌어요':''):mode==='look'?'빈칸의 이름은 보기예요':!edit?'':grid.on?grid.step===1?'왼쪽 위 첫 칸을 끌어서 그려요':'오른쪽 아래 마지막 칸을 끌어서 그려요':b.slots.length?'빈 곳을 끌면 새 칸, 칸을 끌면 옮겨져요':'그림 위를 끌어서 이름 칸을 그려요';
  $('.tip').textContent=tip;$('.tip').hidden=!tip;
 }
 function paintActs(){
  const s=S(),bg=s.bg||{},wait=['queued','working'].includes(bg.state);
  if(editing()){paint($('.acts'),'');return;}
  paint($('.acts'),button('배경 바꾸기',{run:'mode:back',icon:'Images'})+button('그림 저장',{run:'png',icon:'Import'})+button(wait?'올리는 중…':'배사로 올리기',{run:'bg:show',icon:'Image',kind:'primary',disabled:!s.studio||!kit.live||!on()||wait,title:!kit.live?'방송 중에 올릴 수 있어요':!on()?'방송용 판만 올릴 수 있어요':null})+button('원래 배경으로',{run:'bg:restore',disabled:!s.studio||!kit.live})+(bg.state==='error'?`<p role="alert">${esc(bg.error)}</p>`:''));
 }

 // ── 오른쪽 위: 어느 칸 묻기 · 되돌리기 · 방송용이 아닌 판 · 저장 줄 ──
 function paintAsk(){
  const b=board(),n=slotNumbers(b.slots),ask=asking();let html='';
  if(editing())html=pane('',`<div class="saveBar"><b>${edited?'아직 저장 안 했어요':'고친 것 없음'}</b><span>${button(edited?'버리기':'닫기',{run:'discard',kind:'plain'})}${button('저장',{run:'saveBoard',kind:'primary',disabled:!edited})}</span></div>`);
  else if(!on())html=pane('',`<div class="saveBar"><b>방송용 판이 아니에요</b>${button('방송용으로',{run:'use'})}</div>`);
  else if(undo)html=pane('',`<div class="saveBar"><b>${esc(undo.name)}님을 ${esc(nameOf(slotOf(undo.slot)))}에 넣었어요</b>${button('되돌리기',{run:'undo'})}</div>`,'','hot');
  else if(ask)html=pane('',`<h2>${esc(ask.nickname)}님 ${esc(ask.sticker||amountLabel(ask))} — 어느 칸인가요?</h2><div class="row wrap">${ask.slots.map(id=>button(slotOf(id)?.code?nameOf(slotOf(id)):n.get(id)+'번 칸',{run:'answer:'+id})).join('')}${button('넘기기',{run:'skip',kind:'plain'})}</div>`,'','hot');
  paint($('.ask'),html,editing());
 }
 function paintPanel(force){
  const b=board(),f=fills(),rows=on()?S().recent||[]:[];
  if(editing()){paintEdit(force);return;}
  const tabs=choose('side',side,[['names',`칸과 이름 ${Object.keys(f).length}/${b.slots.length}`],['recent','최근 후원'+(rows.length?' '+rows.length:'')],['chat','채팅'],['set','설정']],'오른쪽');
  const body=side==='names'?namesHtml(b,f):side==='recent'?recentHtml(b,rows):side==='chat'?chatHtml(b):setHtml(b,f);
  if($('.panel').dataset.at!==side+b.id){$('.panel').dataset.at=side+b.id;force=true;}
  paint($('.panel'),pane('',tabs+body,'','fill'),force);
 }
 function namesHtml(b,f){
  if(!b.slots.length)return empty('아직 이름 칸이 없어요',button('칸 만들기',{run:'mode:slots',icon:'Plus'}));
  const n=slotNumbers(b.slots),ask=asking();
  return `<ol class="roll">${ordered(b).map(s=>{const v=f[s.id];return `<li class="${v?'in':''}${s.id===picked||ask?.slots.includes(s.id)?' on':''}" data-row="${esc(s.id)}">${isKit(b)?pic(s):`<i class="no">${n.get(s.id)}</i>`}<span class="amt${s.unit==='heart'?' heart':''}">${s.code?`<b>${esc(nameOf(s))}</b>`:`<b>${esc(amountLabel(s)||(isKit(b)?'빈칸':'—'))}</b>${s.sticker?`<small>${esc(s.sticker)}</small>`:''}`}</span><input data-name="${esc(s.id)}" maxlength="40" autocomplete="off" placeholder="이름 적기" aria-label="${esc(nameOf(s))} 이름" value="${esc(v?.name||'')}">${v&&v.by!=='dj'?`<em>${v.by==='auto'?'자동':'골라'}</em>`:''}${v?`<button type="button" class="plain icon" data-do="wipe:${esc(s.id)}" aria-label="${esc(v.name)} 지우기" title="지우기">${ico('X')}</button>`:'<span></span>'}</li>`;}).join('')}</ol>`;
 }
 function recentHtml(b,rows){
  if(!on())return empty('방송용 판에서 보여요');
  const s=slotOf(picked);
  return (rows.length?`<p class="to">${s?`넣을 칸 <b>${esc([nameOf(s),amountLabel(s)].filter(Boolean).join(' · '))}</b>`:'판에서 넣을 칸을 먼저 눌러요'}</p>`:'')+(rows.length?`<ul class="come">${rows.map(r=>`<li><span class="grow"><b>${esc(r.nickname)}</b><small>${esc([amountLabel(r),r.sticker,ago(r.ago)].filter(Boolean).join(' · '))}</small></span>${button('넣기',{run:'place:'+r.id,'aria-label':r.nickname+' 넣기',disabled:!s})}</li>`).join('')}</ul>`:empty(kit.live?'아직 후원이 없어요':'방송을 켜면 여기에 보여요'));
 }
 function chatHtml(b){
  const parts=b.chat||[];if(!b.slots.length)return empty('칸을 만들면 보낼 수 있어요');
  return `<div class="says">${parts.map((p,i)=>`<div class="bubble"><p>${esc(p)}</p>${button('복사',{run:'copy:'+i,kind:'plain',icon:'Copy'})}</div>`).join('')}</div>${stepper('chatMax','보낼 칸 수 (0은 모두)',kit.config.chatMax||0,{max:80})}${button('채팅으로 보내기',{run:'chat',icon:'SendHorizontal',kind:'primary',disabled:!kit.live,title:kit.live?null:'방송 중에 보낼 수 있어요'})}`;
 }
 const marks=()=>toggle('marks','이름에 특수문자 넣기',kit.config.marks!==false,{line:kit.config.marks!==false?'★별사탕★ 그대로':'★별사탕★ → 별사탕'});
 function setHtml(b,f){
  const c=kit.config,s=S(),a=s.album,mine=a?.boards?.[b.id]||{},some=Object.keys(f).length>0;
  const line=!a?'':a.text||(mine.gone?a.goneText:!some?'이름이 하나라도 있으면 올라가요':mine.pending?'바뀐 이름을 곧 올려요':mine.post?'올렸어요':'');
  return toggle('autoMake','새 스푼이 나오면 판 만들기',c.autoMake!==false,{line:'스푼 카테고리마다 하나씩'})
   +toggle('autoFill','쏜 사람 이름 넣기',c.autoFill!==false&&!s.autoFillLocked,{line:s.autoFillLocked?'PLUS에서 돼요':'',disabled:!!s.autoFillLocked})+marks()
   +toggle('announce','최초 박제를 채팅에 알리기',c.announce!==false)+toggle('autoBg','칸이 채워지면 배사도 바꾸기',c.autoBg===true)
   +(a?toggle('album',(a.name||'추억앨범')+'에 올리기',c.album!==false,{line})+(c.album!==false&&a.host?word(a.host):'')+(c.album!==false&&some?button('추억앨범에 지금 올리기',{run:'album',icon:'Images'}):''):'')
   +(globalThis.__munchkinBoardAlbum&&some?button('추억앨범에 올리기',{run:'albumWeb',icon:'Images'}):'') // 휴대폰만(web/screen/m/album-board.js)
   +`<div class="ends">${b.ends?button('종료 날짜 지우기',{run:'noend'}):''}${button('이름 모두 지우기',{run:'clear',disabled:!some})}${button('박제판 지우기',{run:'remove',icon:'Trash2'})}</div>`;
 }

 // ── 새 박제판: 지금 나온 스푼 카테고리 · 내 그림 ──
 function paintFresh(force){
  const list=seasons().filter(g=>!boards().some(b=>b.auto?.key===g.key)),auto=kit.config.autoMake!==false;
  paint($('.fresh'),pane('',`<div class="hello"><div class="mine"><button type="button" class="drop" data-do="upload:back">${ico('Images')}<b>배경 사진 넣기</b><small>스티커와 이름은 저절로 들어가요</small></button>
   ${toggle('autoMake','새 스푼이 나오면 저절로 만들기',auto,{line:'스푼 카테고리마다 하나씩'})}
   <div class="row wrap">${button('스티커까지 그려진 그림이 있어요',{run:'upload:new',kind:'plain'})}${boards().length?button('취소',{run:'nofresh',kind:'plain'}):''}</div></div>
   <div class="begin"><h2>기본 배경으로 시작하기</h2><div class="looks">${Object.entries(LOOKS).map(([k,l])=>`<button type="button" class="plain" data-do="start:${k}"><img alt="" src="${lookThumb(k)}">${l.name}</button>`).join('')}</div>
   ${list.length?`<h2>지금 나온 스푼</h2><ul class="come">${list.map(g=>`<li><span class="grow"><b>${esc(g.title)}</b><small>스티커 ${num(g.count)}개${g.ends?' · '+esc(endsDate(g.ends))+'까지':''}</small></span>${button(work===g.key?'만드는 중…':'판 만들기',{run:'season:'+g.key,disabled:!!work})}</li>`).join('')}</ul>`:''}</div></div>`),force);
 }
 // 스티커로 채우기: 고른 묶음과 차례대로 칸 수만큼. 같은 스티커 칸은 적힌 이름을 그대로 둬요
 const cats=()=>{const m=new Map();for(const x of shop.list||[]){const c=m.get(x.cat)||{name:x.cat,season:true,start:0};c.season&&=!!x.season;c.start=Math.max(c.start,x.start||0);m.set(x.cat,c);}return [...m.values()].sort((a,b)=>Number(b.season)-Number(a.season)||b.start-a.start);};
 const shown=()=>{const q=shop.find.trim().toLowerCase(),l=(shop.list||[]).filter(x=>(q||!shop.cat||x.cat===shop.cat)&&(!q||x.title.toLowerCase().includes(q)||String(x.price)===q));return [...l].sort((a,b)=>shop.sort==='new'?(b.start||0)-(a.start||0)||a.price-b.price:shop.sort==='high'?b.price-a.price:a.price-b.price);};
 const cell=(x,id)=>({id:id||newSlotId(),amount:x?.price??null,...(x?{code:x.code,sticker:x.title}:{})});
 function fill(d){const l=shown(),n=d.auto.cols*d.auto.rows,old=new Map(d.slots.filter(s=>s.code&&!s.n).map(s=>[s.code,s.id]));d.slots=Array.from({length:n},(_,i)=>cell(l[i],l[i]&&old.get(l[i].code)));picked=d.slots.find(s=>!s.code)?.id||null;}
 function resize(d){const n=d.auto.cols*d.auto.rows;while(d.slots.length>n){const i=d.slots.findLastIndex(s=>!s.code&&!s.amount);d.slots.splice(i<0?d.slots.length-1:i,1);}while(d.slots.length<n)d.slots.push(cell());}
 async function begin(look,back=null){
  await loadShop();const first=cats()[0];shop.cat=first?.season?first.name:'';shop.find='';shop.sort='low';
  draft={id:null,title:shop.cat,w:1080,h:1080,art:0,ends:'',slots:[],auto:{look,dim:back?20:0,cols:4,rows:4,...(back?{pic:true}:{})},back,style:lookStyle(look)};
  fill(draft);picked=null;making=false;edited=true;mode='stickers';$('.wall').dataset.key='';update(true);
 }

 // ── 고치기 ──
 let from=[];// 고치기 시작할 때의 칸
 const make=()=>{if(!draft){const b=boards().find(x=>x.id===sel);draft={...structuredClone(b),style:{...STYLE_DEFAULTS,...b.style},newArt:null,back:backs.get(b.id+':'+b.art)||null};from=b.slots;}return draft;};
 // DJ 배경 그림은 꾸미기를 열 때 한 번 받아요
 const backs=new Map(),ready=async()=>{const b=boards().find(x=>x.id===sel);if(isKit(b)&&b.auto.pic&&!backs.has(b.id+':'+b.art))backs.set(b.id+':'+b.art,(await kit.call('f/firstboard/back?id='+encodeURIComponent(b.id))).data);};
 const touch=()=>{edited=true;if(isKit(draft))paintWall();else{paintBoxes();draw();}paintAsk();};
 const inks=(k,cur,none)=>`<div class="inks">${none?`<button type="button" class="plain off" data-do="ink:${k}:none" aria-label="없음" title="없음" aria-pressed="${cur==='none'}">${ico('X')}</button>`:''}${INKS.map(c=>`<button type="button" class="plain" data-do="ink:${k}:${c}" aria-label="${c}" aria-pressed="${c===cur}" style="--c:${c}"></button>`).join('')}<label title="다른 색"${INKS.includes(cur)||cur==='none'?'':' class="now"'}><input type="color" data-style="${k}" value="${esc(cur==='none'?'#ffffff':cur)}" aria-label="다른 색"></label></div>`;
 function paintEdit(force){
  const b=make(),n=slotNumbers(b.slots),s=slotOf(picked),st=b.style;
  const L=isKit(b)?lookOf(b.auto.look):null;
  const html=mode==='stickers'?stickersHtml(b,s):mode==='slots'
   ?(s?`<h2>${n.get(s.id)}번 칸</h2>${stepper('','받을 수',s.amount??'',{run:'amount',min:1,max:10000000})}${choose('unit',s.unit==='heart'?'heart':'spoon',[['spoon','스푼'],['heart','하찌']],'단위')}${s.sticker?`<div class="between"><span>스티커 <b>${esc(s.sticker)}</b></span>${s.code?'':button('잊기',{run:'forget',kind:'plain'})}</div>`:''}<div class="row">${button('복사',{run:'dup',icon:'Copy'})}${button('지우기',{run:'drop',icon:'Trash2'})}</div><hr>`:'')
    +`<h2>격자로 칸 만들기</h2><div class="gridder"><div class="cells" style="--c:${grid.cols}">${'<i></i>'.repeat(Math.min(80,grid.cols*grid.rows))}</div><div>${stepper('','가로',grid.cols,{run:'cols',min:1,max:20})}${stepper('','세로',grid.rows,{run:'rows',min:1,max:20})}</div></div>${grid.on?button('그만두기',{run:'gridStop'}):button('판에 그리기',{run:'gridStart',icon:'Pencil'})}${b.slots.length?`<h2>스푼·하찌 수 한 번에 적기</h2><div class="row amounts"><input data-set="many" aria-label="칸마다 받을 수" value="${esc(ordered(b).map(v=>v.amount?v.amount+(v.unit==='heart'?'하찌':''):'-').join(' '))}">${button('넣기',{run:'many'})}</div><small>1번 칸부터 띄어 써요. 비울 칸은 -</small>${button('칸 모두 지우기',{run:'dropAll',kind:'plain',icon:'Trash2'})}`:''}`
   :mode==='look'
   ?`<div class="styles">${STYLES.map(([t,v],i)=>`<button type="button" class="plain" data-do="style:${i}" aria-pressed="${Object.keys(v).every(k=>v[k]===st[k])}"><b style="color:${v.color};-webkit-text-stroke:${v.strokeW/3.2}px ${v.stroke};paint-order:stroke fill">별사탕</b><small>${t}</small></button>`).join('')}</div>
    <h2>글꼴</h2>${fonts.open?`<input type="search" data-set="find" value="${esc(fonts.find)}" placeholder="글꼴 이름 찾기" aria-label="글꼴 찾기">`:''}<div class="faces">${faces(st.font)}</div>${fonts.open?'':button(fonts.wait?'불러오는 중…':'이 PC 글꼴 더 보기',{run:'fonts',icon:'Plus',disabled:!!fonts.wait})}${fonts.error?`<small role="alert">${esc(fonts.error)}</small>`:''}
    <h2>글자색</h2>${inks('color',st.color)}<h2>외곽선</h2>${inks('stroke',st.stroke)}
    <label class="slide"><b>외곽선 두께</b><input type="range" min="0" max="40" data-style="strokeW" value="${st.strokeW}"></label><label class="slide"><b>글자 크기</b><input type="range" min="50" max="100" data-style="size" value="${st.size||100}"></label>
    ${toggle('','굵게',st.bold!==false,{run:'bold'})}${toggle('','기울임',st.italic===true,{run:'italic'})}${toggle('','그림자',st.shadow===true,{run:'shadow'})}${marks()}`
   :!L?`${button('배경 사진 바꾸기',{run:'upload:swap',icon:'Images',kind:'primary'})}${field('','판 이름',b.title||'',{run:'name',max:20,placeholder:'크리스마스'})}`
   :`<button type="button" class="drop small" data-do="upload:back" aria-pressed="${!!b.back}">${b.back?`<img alt="" src="${b.back}">`:ico('Images')}<b>${b.back?'배경 사진 바꾸기':'배경 사진 넣기'}</b></button>
    ${b.back?`${[['zoom','사진 크기',100,300],['x','왼쪽 오른쪽',0,100],['y','위 아래',0,100]].map(([k,t,lo,hi])=>`<label class="slide"><b>${t}</b><input type="range" min="${lo}" max="${hi}" data-spot="${k}" value="${spot(b)[k]}"></label>`).join('')}${button('사진 빼기',{run:'noback',kind:'plain',icon:'Trash2'})}`:''}
    <div class="looks">${Object.entries(LOOKS).map(([k,l])=>`<button type="button" class="plain" data-do="back:${k}" aria-pressed="${!b.back&&L===l}"><img alt="" src="${lookThumb(k)}">${l.name}</button>`).join('')}</div>
    ${field('','판 이름',b.title||'',{run:'name',max:20,placeholder:'크리스마스'})}
    <label class="slide"><b>배경 어둡게</b><input type="range" min="0" max="80" data-style="dim" value="${b.auto.dim||0}"></label>
    <h2>칸 틀</h2>${inks('line',b.auto.line||L.line,true)}<h2>이름 띠</h2>${inks('strip',b.auto.strip||L.strip)}`;
  if($('.panel').dataset.at!==mode){$('.panel').dataset.at=mode;force=true;}
  paint($('.panel'),pane('',html,'','fill'),force);
 }
 // 칸을 누르고 스티커를 고르면 바로 들어가고 다음 빈칸으로 넘어가요
 function stickersHtml(b,s){
  const l=shown(),cut=shop.all?l:l.slice(0,60),used=new Set(b.slots.map(x=>x.code));
  return `<div class="fillup">${button('스티커로 채우기',{run:'fill',kind:'primary',icon:'Sparkles',disabled:!l.length})}<div class="size">${stepper('','가로',b.auto.cols,{run:'cols',min:1,max:10})}${stepper('','세로',b.auto.rows,{run:'rows',min:1,max:10})}</div></div>
   ${s?`<div class="now">${pic(s,true)}${s.code?`<b>${esc(s.sticker)}</b>${stepper('','개수',s.n||1,{run:'count',min:1,max:100000})}`:`${choose('unit',s.unit==='heart'?'heart':'spoon',[['spoon','스푼'],['heart','하찌']],'단위')}${stepper('','받을 수',s.amount??'',{run:'amount',min:1,max:10000000})}`}${s.code||s.amount?button('비우기',{run:'empty',kind:'plain'}):''}</div>`:''}
   <div class="seek"><input type="search" data-set="seek" value="${esc(shop.find)}" placeholder="스티커 찾기" aria-label="스티커 찾기"><select data-set="cat" aria-label="묶음"><option value="">모두</option>${cats().map(c=>`<option ${c.name===shop.cat?'selected':''}>${esc(c.name)}</option>`).join('')}</select><select data-set="sort" aria-label="차례">${[['low','낮은 값부터'],['high','높은 값부터'],['new','새로 나온 것부터']].map(([k,t])=>`<option value="${k}" ${k===shop.sort?'selected':''}>${t}</option>`).join('')}</select></div>
   <div class="shop">${shopHtml(cut,used)}</div>${l.length>cut.length?button(`${num(l.length-cut.length)}개 더 보기`,{run:'more',kind:'plain'}):''}`;
 }
 const shopHtml=(l,used)=>shop.list===null?empty('스티커를 불러오고 있어요'):l.map(x=>`<button type="button" class="plain${used.has(x.code)?' used':''}" data-do="take:${esc(x.code)}" title="${esc(x.title)}">${pic(x,true)}<b>${esc(x.title)}</b><small>${num(x.price)}스푼</small></button>`).join('')||empty(shop.list.length?'찾는 스티커가 없어요':'스푼에서 스티커를 아직 못 받았어요');
 function faces(cur){
  const find=fonts.find.trim().toLowerCase(),keys=[...Object.keys(FONT_LABEL),...(fonts.open?fonts.list.map(f=>'sys:'+f):[])].filter(k=>!find||fontLabel(k).toLowerCase().includes(find));
  if(SYS_FONT_RE.test(cur||'')&&!keys.includes(cur)&&!find)keys.push(cur);
  for(const k of ['jua','pen'])void loadBoardFont(k);
  return keys.slice(0,160).map(k=>`<button type="button" class="plain" data-do="font:${esc(k)}" aria-pressed="${k===cur}"><b style="font-family:${esc(SYS_FONT_RE.test(k)?`"${k.slice(4)}",sans-serif`:FONT_FAMILY[k])}">별사탕</b><small>${esc(fontLabel(k))}</small></button>`).join('');
 }
 function bindDraw(el){
  const at=e=>{const r=el.getBoundingClientRect();return{x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height)};};
  el.onpointerdown=e=>{
   if(e.button)return;e.preventDefault();const hit=e.target.closest('[data-slot]'),p=at(e),d=make();el.setPointerCapture?.(e.pointerId);
   if(grid.on){drag={kind:'grid',from:p};grid.ghost={x:p.x,y:p.y,w:0,h:0};return;}
   if(hit){const s=slotOf(hit.dataset.slot);picked=s.id;drag={kind:e.target.matches('[data-size]')?'size':'move',id:s.id,from:p,old:{...s}};paintBoxes();return;}
   const s={id:newId(),amount:null,x:p.x,y:p.y,w:0,h:0};d.slots.push(s);picked=s.id;drag={kind:'new',id:s.id,from:p,old:{...s}};
  };
  el.onpointermove=e=>{
   if(!drag)return;const p=at(e),a=drag.from;
   if(drag.kind==='grid'){
    const b={x:r5(Math.min(a.x,p.x)),y:r5(Math.min(a.y,p.y)),w:r5(Math.abs(p.x-a.x)),h:r5(Math.abs(p.y-a.y))},f=grid.first;
    grid.ghost=grid.step===1?b:{x:r5(clamp(b.x+b.w/2-f.w/2,0,1-f.w)),y:r5(clamp(b.y+b.h/2-f.h/2,0,1-f.h)),w:f.w,h:f.h};paintBoxes();return;
   }
   const s=slotOf(drag.id),o=drag.old,dx=p.x-a.x,dy=p.y-a.y;if(!s)return;
   if(drag.kind==='new')Object.assign(s,{x:r5(Math.min(p.x,a.x)),y:r5(Math.min(p.y,a.y)),w:r5(Math.abs(dx)),h:r5(Math.abs(dy))});
   else if(drag.kind==='move')Object.assign(s,{x:r5(clamp(o.x+dx,0,1-o.w)),y:r5(clamp(o.y+dy,0,1-o.h))});
   else Object.assign(s,{w:r5(clamp(o.w+dx,.01,1-o.x)),h:r5(clamp(o.h+dy,.01,1-o.y))});
   drag.moved=true;touch();
  };
  el.onpointerup=el.onpointercancel=()=>{
   const d=drag;drag=null;if(!d)return;
   if(d.kind==='grid'){gridDone();return;}
   const s=slotOf(d.id);if(d.kind==='new'&&s&&(s.w<.01||s.h<.008)){draft.slots=draft.slots.filter(x=>x!==s);picked=null;}
   paintBoxes();draw();paintEdit(true);
  };
 }
 function gridDone(){
  const g=grid.ghost;grid.ghost=null;
  if(grid.step===1){if(!g||g.w<.01||g.h<.008){paintBoxes();return;}grid.first=g;if(grid.cols*grid.rows>1){grid.step=2;paintBoxes();return;}}
  if(!g)return;
  const made=gridSlots(grid.first,g,grid.cols,grid.rows).map(s=>({id:newId(),amount:null,...s}));
  Object.assign(grid,{on:false,step:1,first:null});
  if(draft.slots.length+made.length>80)kit.notify('칸은 80개까지 만들 수 있어요.');else draft.slots.push(...made);
  touch();paintEdit(true);
 }

 function update(force=false){
  if(gone)return;
  if(!draft&&!boards().some(b=>b.id===sel))sel=S().active||boards()[0]?.id||null;
  const start=!board()||making;
  box.dataset.view=start?'fresh':mode;
  paintShelf();
  if(start){paintFresh(force);return;}
  bench.dataset.shape=board().w>board().h*1.05?'wide':'tall';bench.dataset.kit=isKit(board())?'1':'';
  // 3초마다 오는 새로고침에 고치던 것이 바뀌지 않게, 고치는 중에는 처음 한 번만 그려요.
  if(editing()){if(force||seen!==mode){seen=mode;make();paintWall();paintAsk();paintPanel(force);}else draw();return;}
  if(isKit(board())&&!shop.list&&!shop.wait){shop.wait=true;quiet(async()=>{try{await loadShop();update(true);}finally{shop.wait=false;}});}
  seen='';paintWall();paintAsk();paintPanel(force);
 }

 // ── 누르기 ──
 const leave=async()=>!edited||await kit.ask('고친 판을 버릴까요?','저장하지 않은 칸과 글자 모양이 사라져요.','버리기');
 const saveDraft=async()=>{
  if(isKit(draft)){
   const key=l=>JSON.stringify(l.map(s=>[s.code,s.n,s.amount])),was=boards().find(b=>b.id===draft.id),own=!!was&&key(from)!==key(draft.slots);
   // 고치는 사이 새 스푼이 나와 저절로 더해진 칸도 같이 저장해요
   if(was&&!own)for(const s of was.slots)if(!from.some(x=>x.id===s.id)&&draft.slots.length<80)draft.slots.push(s);
   if(draft.slots.length>draft.auto.cols*draft.auto.rows)Object.assign(draft.auto,gridFor(draft.slots.length));
   const {id,title,slots,auto,style,back}=draft,r=await saveKit(kit.call,{id,title,slots,auto,style,back,own});
   sel=r.id;images.clear();imgKey='';await kit.refresh();return;
  }
  const {id,title,w,h,slots,style,newArt}=draft,r=await kit.call('f/firstboard/save',{board:{...(id?{id}:{}),title,w,h,slots,style},...(newArt?{art:newArt}:{})});sel=r.id;images.clear();imgKey='';await kit.refresh();};
 const closeEdit=()=>{draft=null;edited=false;mode='names';picked=null;Object.assign(grid,{on:false,step:1,first:null,ghost:null});if(!boards().some(b=>b.id===sel))sel=null;update(true);};
 function put(slot,recent){
  picked=null;undo={slot,name:recent.nickname,recent:recent.id};
  const mine=undo;undo.timer=setTimeout(()=>{if(undo===mine)quiet(async()=>{try{await send('pick',{slot,recent:mine.recent});}finally{if(undo===mine)undo=null;update(true);}});},UNDO_MS);
  update(true);
 }
 wire(box,kit,{
  async board(id){if(!await leave())return;making=false;draft=null;edited=false;mode='names';picked=null;sel=id;update(true);},
  async fresh(){if(!await leave())return;draft=null;edited=false;mode='names';making=true;update(true);},
  nofresh(){making=false;update(true);},
  async mode(v){if(v===mode)return;if(v==='names'){if(await leave())closeEdit();return;}await ready();if(v==='stickers')await loadShop();make();if(v==='stickers'&&mode!=='stickers'&&!shop.cat&&!shop.find)shop.cat=cats().find(c=>c.name===draft.title)?.name||cats().find(c=>c.season)?.name||'';mode=v;Object.assign(grid,{on:false,step:1,first:null,ghost:null});picked=null;update(true);},
  side(v){side=v;update(true);},
  // 카테고리 판 만들기
  async season(key){work=key;update(true);try{const r=await makeSeason(kit.call,key);sel=r.id;making=false;await kit.refresh();}finally{work='';if(!gone)update(true);}},
  start:k=>begin(k),
  back(k){const d=make(),was=lookOf(d.auto.look);if(d.style.color===was.ink)d.style.color=LOOKS[k].ink;Object.assign(d.auto,{look:k,dim:d.back?0:d.auto.dim});delete d.auto.line;delete d.auto.strip;delete d.auto.pic;delete d.auto.spot;d.back=null;touch();paintEdit(true);},
  noback(){const d=make();d.back=null;d.auto.dim=0;delete d.auto.pic;delete d.auto.spot;touch();paintEdit(true);},
  upload(v){fileFor=v;file.value='';file.click();},
  cell(id){picked=picked===id?null:id;paintBoxes();paintEdit(true);},
  take(code){const x=shop.list.find(v=>v.code===code),d=make(),i=Math.max(0,d.slots.findIndex(s=>picked?s.id===picked:!s.code&&!s.amount)),was=d.slots[i],full=!picked&&(was.code||was.amount);if(full)return kit.notify('바꿀 칸을 먼저 눌러 주세요.');
   d.slots[i]=cell(x,was.code||was.amount?'':was.id);picked=(d.slots.slice(i+1).find(s=>!s.code&&!s.amount)||d.slots.find(s=>!s.code&&!s.amount)||d.slots[i]).id;touch();paintEdit(true);},
  async fill(){if(draft?.id&&Object.keys(fills()).length&&!await kit.ask('스티커로 다시 채울까요?','빠지는 스티커 칸에 적힌 이름은 저장하면 사라져요.','채우기'))return;fill(make());touch();paintEdit(true);},
  empty(){const i=draft.slots.findIndex(s=>s.id===picked);draft.slots[i]=cell();picked=draft.slots[i].id;touch();paintEdit(true);},
  more(){shop.all=true;paintEdit(true);},
  slot(id){
   const ask=asking();
   if(ask&&ask.slots.includes(id))return put(id,{id:ask.recent,nickname:ask.nickname});
   picked=id;if(side!=='recent')side='names';update(true);
   const row=$(`[data-row="${CSS.escape(id)}"]`);row?.scrollIntoView({block:'nearest'});row?.querySelector('input')?.focus({preventScroll:true});
  },
  answer(id){const a=asking();if(a)put(id,{id:a.recent,nickname:a.nickname});},
  skip(){skipped=S().ask?.recent;update(true);},
  place(id){const r=S().recent.find(x=>x.id===id);if(picked&&r)put(picked,r);},
  undo(){clearTimeout(undo?.timer);undo=null;update(true);},
  wipe:id=>send('fill',{board:sel,slot:id,name:''}),
  use:()=>send('activate',{id:sel}),
  bg:action=>send('bg',{action}),
  async png(){const b=board(),c=await renderBoard({image:await picture(b),board:b,fills:fills()}),url=URL.createObjectURL(await toBlob(c)),a=document.createElement('a');a.href=url;a.download=fileName(b.title);a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);},
  async chat(){const r=await send('chat',{board:sel});kit.notify(r.sent>1?`채팅에 ${r.sent}번으로 나눠 보냈어요.`:'채팅에 보냈어요.');},
  copy:i=>navigator.clipboard.writeText(board().chat[Number(i)]||'').then(()=>kit.notify('복사했어요.')),
  async albumWeb(){const b=board(),f=fills();kit.notify('추억앨범에 올리고 있어요.');kit.notify(await globalThis.__munchkinBoardAlbum({canvas:await renderBoard({image:await picture(b),board:b,fills:f}),board:b}));},
  async album(){await send('album',{board:sel});kit.notify('곧 추억앨범에 올려요.');},
  noend:()=>send('ends',{board:sel,ends:''}),
  async clear(){if(await kit.ask('이름을 모두 지울까요?','판과 칸은 그대로 남아요.','지우기','취소',true))await send('clear',{board:sel});},
  async remove(){if(!await kit.ask('이 판을 지울까요?','판과 적힌 이름이 사라져요. 추억앨범에 올린 글은 남아요.','지우기','취소',true))return;await kit.call('f/firstboard/remove',{id:sel});sel=null;closeEdit();await kit.refresh();update(true);},
  async discard(){if(await leave())closeEdit();},
  async saveBoard(){if(work)return;work='save';try{await saveDraft();}finally{work='';}closeEdit();kit.notify('저장했어요.');},
  ink(v){const [k,c]=v.split(':');if(k==='line'||k==='strip'){make().auto[k]=c;touch();paintEdit(true);return;}make().style[k]=c;if(k==='stroke'&&!draft.style.strokeW)draft.style.strokeW=16;touch();paintEdit(true);},
  style(i){Object.assign(make().style,STYLES[Number(i)][1]);touch();paintEdit(true);},
  gridStart(){make();Object.assign(grid,{on:true,step:1,first:null,ghost:null});picked=null;paintBoxes();paintEdit(true);},
  gridStop(){Object.assign(grid,{on:false,step:1,first:null,ghost:null});paintBoxes();paintEdit(true);},
  many(){
   const list=parseAmountUnits($('[data-set=many]').value),n=slotNumbers(draft.slots),bad=list.findIndex(v=>v===undefined);
   if(bad>=0)return kit.notify(bad+1+'번째 수를 확인해 주세요.');
   [...draft.slots].sort((a,b)=>n.get(a.id)-n.get(b.id)).forEach((s,i)=>{if(i>=list.length)return;s.amount=list[i]?.amount??null;if(list[i]?.unit==='heart'){s.unit='heart';delete s.sticker;}else if(list[i])delete s.unit;});
   touch();paintEdit(true);
  },
  async dropAll(){if(!await kit.ask('칸을 모두 지울까요?','저장하면 적힌 이름도 같이 사라져요.','지우기','취소',true))return;draft.slots=[];picked=null;touch();paintEdit(true);},
  unit(v){const s=slotOf(picked);if(v==='heart'){s.unit='heart';delete s.sticker;}else delete s.unit;touch();paintEdit(true);},
  forget(){slotOf(picked).sticker='';touch();paintEdit(true);},
  dup(){const s=slotOf(picked),c={...s,id:newId(),x:r5(clamp(s.x+.02,0,1-s.w)),y:r5(clamp(s.y+s.h+.01,0,1-s.h))};delete c.sticker;draft.slots.push(c);picked=c.id;touch();paintEdit(true);},
  drop(){draft.slots=draft.slots.filter(s=>s.id!==picked);picked=null;touch();paintEdit(true);},
  font(k){draft.style.font=k;void readyFont(draft.style).then(draw);touch();paintEdit(true);},
  async fonts(){fonts.wait=true;fonts.error='';paintEdit(true);try{fonts.list=await loadPcFonts();fonts.open=true;}catch(e){fonts.error=e.message;}fonts.wait=false;if(!gone&&mode==='look')paintEdit(true);}
 });
 // 못 받은 스티커 그림은 빼고 이름을 보여요
 box.addEventListener('error',e=>{if(e.target.matches?.('.pic img'))e.target.remove();},true);
 // 이름은 적는 대로 저장돼요
 box.addEventListener('keydown',e=>{if(e.target.dataset?.name&&e.key==='Enter'&&!e.isComposing){e.preventDefault();e.target.blur();}});
 box.addEventListener('focusin',e=>{const id=e.target.dataset?.name;if(id&&picked!==id&&mode==='names'){picked=id;paintBoxes();for(const li of box.querySelectorAll('[data-row]'))li.classList.toggle('on',li.dataset.row===id);}});
 box.addEventListener('input',e=>{
  const k=e.target.dataset.set,v=e.target.value,st=e.target.dataset.style,at=e.target.dataset.spot;
  if(at){make().auto.spot={...spot(draft),[at]:Number(v)};touch();return;}
  if(st==='dim'){make().auto.dim=Number(v);touch();}
  else if(st==='line'||st==='strip'){make().auto[st]=v;touch();}
  else if(st){const d=make().style;if(st==='size'){if(Number(v)<100)d.size=Number(v);else delete d.size;}else d[st]=st==='strokeW'?Number(v):v;touch();}
  else if(k==='name'){make().title=v.slice(0,20);edited=true;if(isKit(draft))paintWall();paintAsk();}
  else if(['bold','italic','shadow'].includes(k)){const d=make().style;if(e.target.checked||k==='bold')d[k]=e.target.checked;else delete d[k];touch();}
  else if((k==='cols'||k==='rows')&&isKit(make())){draft.auto[k]=clamp(Math.round(Number(v))||1,1,Math.min(10,Math.floor(80/draft.auto[k==='cols'?'rows':'cols'])));resize(draft);if(!slotOf(picked))picked=null;touch();}
  else if(k==='count'){const s=slotOf(picked),x=shop.list?.find(q=>q.code===s.code),one=x?.price||s.amount/(s.n||1),c=clamp(Math.round(Number(v))||1,1,Math.min(1e5,Math.floor(1e7/one)));if(c>1)s.n=c;else delete s.n;s.amount=one*c;touch();}
  else if(k==='seek'){shop.find=v;$('.shop').innerHTML=shopHtml(shown().slice(0,60),new Set(draft.slots.map(x=>x.code)));}
  else if(k==='cols'||k==='rows'){grid[k]=clamp(Math.round(Number(v))||1,1,20);const c=$('.cells');c.style.setProperty('--c',grid.cols);c.innerHTML='<i></i>'.repeat(Math.min(80,grid.cols*grid.rows));}
  else if(k==='amount'){slotOf(picked).amount=v===''?null:clamp(Math.round(Number(v))||1,1,1e7);touch();}
  else if(k==='find'){fonts.find=v;$('.faces').innerHTML=faces(draft.style.font);}
 });
 box.addEventListener('change',e=>{const id=e.target.dataset.name,k=e.target.dataset.set;if(k==='cat'||k==='sort'){shop[k]=e.target.value;shop.all=false;if(k==='cat')shop.find='';paintEdit(true);return;}if(e.target.matches('[data-ends]'))quiet(()=>send('ends',{board:sel,ends:e.target.value}));else if(id){const name=e.target.value.trim();if(name!==(fills()[id]?.name||''))quiet(()=>send('fill',{board:sel,slot:id,name}));}});
 file.addEventListener('change',()=>quiet(async()=>{
  const f=file.files?.[0];if(!f)return;const art=await readArt(f);if(gone)return;
  if(fileFor==='back'){
   const back=await fitBack(art.data);if(making||!board())return begin(seasonLook(),back);
   Object.assign(make(),{back});delete draft.auto.spot;Object.assign(draft.auto,{pic:true,dim:draft.auto.dim||20});touch();paintEdit(true);return;
  }
  if(fileFor==='swap')Object.assign(make(),{newArt:art.data,w:art.w,h:art.h});
  else draft={id:null,title:'',w:art.w,h:art.h,art:0,slots:[],style:{...STYLE_DEFAULTS},newArt:art.data};
  making=false;edited=true;if(fileFor==='new'){mode='slots';picked=null;}$('.wall').dataset.key='';update(true);
 }));
 // 배경 탭에서는 판 위 사진을 끌어서 옮겨요
 let pull=null;
 box.addEventListener('pointerdown',e=>{const el=e.target.closest?.('.sheet');if(!el||e.button||mode!=='back'||!draft?.back||!isKit(draft))return;e.preventDefault();const r=el.getBoundingClientRect();pull={x:e.clientX,y:e.clientY,w:r.width,from:spot(draft),wait:false};el.setPointerCapture?.(e.pointerId);});
 box.addEventListener('pointermove',e=>{const p=pull;if(!p)return;p.at=[(e.clientX-p.x)/p.w,(e.clientY-p.y)/p.w];if(p.wait)return;p.wait=true;setTimeout(()=>quiet(async()=>{p.wait=false;const d=draft;if(gone||!d?.back)return;const s=await dragSpot(d.back,p.from,...p.at);if(gone||draft!==d||!d.back)return;d.auto.spot=s;touch();for(const i of box.querySelectorAll('[data-spot]'))i.value=s[i.dataset.spot];}),40);});
 for(const t of ['pointerup','pointercancel'])box.addEventListener(t,()=>{pull=null;});
 const key=e=>{if(mode==='slots'&&picked&&e.key==='Delete'&&!e.target.closest?.('input')){draft.slots=draft.slots.filter(s=>s.id!==picked);picked=null;touch();paintEdit(true);}};
 window.addEventListener('keydown',key);
 return {update,leave,dispose(){gone=true;clearTimeout(undo?.timer);window.removeEventListener('keydown',key);}};
}
