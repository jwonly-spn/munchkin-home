import {variables} from '../ui/name-tags.js';
import {has,look} from '../look-name.js';
import {motion,locate,saved} from '../ui/motion.js';
import {api} from '../api.js';
import {enterKey} from '../../calm-ui.js';
import {rewardChoices} from '../../season-kind.js';
import {search} from './find.js';
import {allowed} from './play-catalog.js';
import {ico} from '../icons.js';
import {bindRow,canPick,engineTag,nameTag,ownsRow,rowKey,rowPerson} from '../ui/person-key.js';
import {$,esc,ask,dialog,label,notify} from '../ui/common.js';
import {THANK_DEFAULTS,written,thanksReady} from '../thank-defaults.js';
import {commands, flows, tone, effects, stickers, misc, board} from './bot-editors.js';

const own=has.air?null:await import('/bot/v/1e0044e06d98/munchkin/home/remind.js');
const plus=label('PLUS');
const pages={
 greet:['인사','Enter'], gift:['후원 감사','Gift'], heart:['좋아요와 팔로우','Heart'],
 stickers:['스티커','Sticker'], effects:['효과음','Audio'], repeat:['예약 메시지','Clock'],
 commands:['내 명령어','NotebookPen'], named:['지정 인사','Star',true], flows:['자동화','Flow',true],
 tone:['봇 말투','Chat'], misc:['기타 명령','Clock'], board:['상황판','Monitor']
};
const menuGroups=[
 ['인사와 감사',['greet','named','gift','heart']],
 ['메시지와 명령',['commands','repeat','misc','flows','board']],
 ['표현과 소리',['stickers','effects','tone']]
];
const examples={greet:'입장 · 퇴장',gift:'후원 수량 · 조건',heart:'팔로우 · 구독',repeat:'반복 · 시각 예약',commands:'채팅에 답하기',
 named:'사람마다 다른 인사',flows:'여러 동작 연결',effects:'후원 소리 · 글 읽기',stickers:'스티커 보상',tone:'문장과 말투',misc:'주사위 · 타이머',board:'봇 인사 · 놓친 질문 · 감사 목록'};
const tabs={greet:{join:'들어올 때',leave:'나갈 때',first:'처음 온 분',again:'다시 온 분',regular:'단골'},
 gift:{gift:'후원 감사',donor:'수량별',condition:'세부 조건'},heart:{like:'좋아요',heart:'하트지원',follow:'팔로우',plan:'플랜 감사'},
 repeat:{repeat:'반복 메시지',at:'시각을 정해 예약하기'}};
if(!has.greetKinds){for(const k of ['first','again','regular'])delete tabs.greet[k];delete tabs.heart.plan;}
const icons={Pencil:'M14 5l5 5M3 21l5-1L21 7q2-2-2-5-1-1-3 0L4 15z',Clock:'M12 6v6l4 2 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',Audio:'M2 10v4M6 6v12M10 2v20M14 8v8M18 5v14M22 10v4',
 Sticker:'M9 4H6q-3 0-3 3v11q0 3 3 3h9l6-6V7q0-3-3-3h-3l-3 5zM15 21v-6h6M8 12h.1M16 12h.1',
 Chat:'M21 12A9 9 0 1 1 5 6a9 9 0 0 1 16 6M6 19l-4 2 1-5',Flow:'M3 3h7v7H3zM14 14h7v7h-7zM6 10v5q0 3 3 3h5',
 Play:'M5 4q0-2 2-1l14 9-14 9q-2 1-2-1z',Undo:'M9 14l-6-6 6-6M3 8h12a6 6 0 0 1 0 12h-4',Activity:'M2 12h5l3-9 5 18 3-9h4'};
const icon=n=>icons[n]?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[n]+'"/></svg>':ico(n);
const normalize=t=>t.replaceAll('{이름}','{nickname}').replaceAll('{수량}','{count}');
const chips=(text,countLabel)=>esc(text).replace(/\{(nickname|user|유저|tag|number|title|count|amount|host_nickname|choice_rank|like_rank|planLevel|result|content|date|min)\}/g,(_,key)=>'<span>['+(key==='count'&&countLabel||variables[key])+']</span>');
const condition=r=>r.giftSticker||r.giftQuantity||r.giftCombo||r.giftSpoons;
const plain=r=>!r.tag&&!r.planLevel&&!condition(r);
const enabled=r=>r.enabled!==false;
const pending=new Map();
// 화면이 저절로 바뀌는 바람에(물음 창이 닫힘 등) 저장하지 못한 묶음: 계정 → {묶음: {value, version}}. 봇 화면을 다시 열면 이어서 저장하고, 부딪히면 다시 물어요.
const unsaved=new Map();

// 편집 화면을 다시 열기 전에 이전 화면에서 보낸 마지막 저장까지 기다린다.
function prepare({settings:s,defaults},quick,plus){
 for(const k of ['autoSettings','thankSettings','flowSettings','toneSettings','stickerSettings','soundShopSettings','miscSettings','boardSettings','voiceSettings']){
  s[k]={...defaults[k],...s[k]};
 }
 const a=s.autoSettings,h=s.thankSettings;
 for(const k of ['hotkeys','joinMsgs','leaveMsgs','greetingRules','stickerSoundSettings'])s[k]??=[];
 for(const k of ['join','leave','repeat'])a[k]??=[];
 for(const k of ['gift','like','heart','follow','plan'])h[k]??=structuredClone(a[k==='heart'?'like':k]||[]);
 for(const [k,text] of Object.entries(THANK_DEFAULTS))if(!written(h[k]))h[k]=[{text,enabled:thanksReady(quick)}];
 for(const [rows,on,value] of [[a.join,quick.greeting,quick.first],[h.gift,quick.thanks,quick.thank]]){
  const projected=row=>(row.text??row.response??'').trim().replace(/\{(?:nickname|user|유저)\}/g,'{이름}').replace(/\{(?:count|amount)\}/g,'{수량}');
  const simple=x=>plain(x)&&projected(x)&&projected(x).length<=200;
  const row=rows.find(x=>simple(x)&&enabled(x))||(on?undefined:rows.find(simple));
  const detailed=quick.autoGroups?.includes(rows===a.join?'autoSettings':'thankSettings');
  if(!on&&detailed&&rows.some(plain)){for(const x of rows.filter(simple))x.enabled=false;continue;}
  if(!row&&(on||!rows.some(plain)))rows.unshift({text:normalize(value),enabled:on});
  else if(on){
   if(projected(row)!==value)row.text=normalize(value);
   row.enabled=true;
  }
  else for(const x of rows.filter(plain))x.enabled=false;
 }
 a.visits={...Object.fromEntries(['first','again','regular'].map(k=>[k,{text:normalize(quick[k]),enabled:plus&&k!=='first'&&quick.greeting&&quick[k]!==quick.first}])),...a.visits};
 s.donationTtsSettings={minSpoons:1,volume:80,rate:0,...s.donationTtsSettings};
 return s;
}

export function bot(ctx){
 const {root,active}=ctx, accountId=ctx.bot.accountId;
 root.className='botDesk';
 const key='jun.bbang.bot.'+accountId;
 let menu=[...Object.keys(pages).slice(0,7),'board'];
 try{menu=JSON.parse(localStorage.getItem(key))?.filter(k=>Object.hasOwn(pages,k))||menu;}catch{}
 // 12/19 상황판을 새로 넣었어요. 예전에 메뉴를 정해 둔 분도 한 번은 메뉴에 보이게 해요(숨기면 그대로 숨겨요).
 try{if(!localStorage.getItem(key+'.board')){if(localStorage.getItem(key)&&!menu.includes('board')){menu.push('board');localStorage.setItem(key,JSON.stringify(menu));}localStorage.setItem(key+'.board','1');}}catch{}
 const ui={page:menu.find(k=>ctx.bot.plus!==false||!pages[k][2])||'greet',plus:ctx.bot.plus!==false,people:[],person:null,index:0,sub:'',open:false};
 let cfg,versions,dirty=new Set(),saving=false,timer,undo,latest=0,previewTimer,player,view=0;
 const q=s=>$(s,root);
 const status=()=>{
  const el=q('#botSave');
  if(!el)return;
  el.textContent=failed.size?'다시 저장':saving||dirty.size?'저장 중…':'';
  if(el.textContent)q('.muSaved')?.remove();
  el.disabled=!failed.size;
  q('#botUndo').disabled=!undo;
 };
 // 못 저장한 묶음 → 값이 늘 거절되는 까닭(엔진이 SETTING_REFUSED 를 붙인 것과 너무 큰 소리 파일). 다른 곳에서 먼저 바꿈 · 연결 끊김 · 백업 중 · 계정 바뀜은 빈 글이고, 화면이 바뀌어도 들고 가요.
 const failed=new Map();
 const carried=new Set(); // 앞 화면에서 들고 온 묶음
 const free=new Set(); // 못 저장했어도 다른 메뉴로 나갈 수 있는 묶음
 const TOO_BIG=['PAYLOAD_TOO_LARGE','too-big']; // PC · 휴대폰 서버
 const letGo=why=>notify(why+' 저장하지 못한 봇 설정은 저장돼 있던 값으로 돌아갔어요.');
 // 물음을 그냥 닫은 묶음: 고친 값은 화면에 두고 [다시 저장]을 누를 때만 다시 저장하고 물어요.
 const shelved=new Set();
 let gone=false;
 function leaveBehind(){
  const keep=[...failed].filter(([,why])=>!why),why=[...failed.values()].find(Boolean);
  if(keep.length)unsaved.set(accountId,Object.fromEntries(keep.map(([k])=>[k,{value:cfg[k],version:versions[k]}])));
  if(why)letGo(why);
 }
 function pickUp(){
  const left=unsaved.get(accountId);unsaved.delete(accountId);
  for(const [k,{value,version}] of Object.entries(left||{})){cfg[k]=value;versions[k]=version;dirty.add(k);carried.add(k);}
 }
 // 여기서 고칠 수 없는데 늘 거절되는 값은 놓아요. 남겨 두면 다른 메뉴로 나갈 수 없어요.
 async function release(k,why){
  const data=await api('/api/bot/settings').catch(()=>null);
  if(!data)return notify(why);
  if(!active()||data.accountId!==accountId||dirty.has(k))return;
  failed.delete(k);carried.delete(k);take(k,data);letGo(why);
 }
 // 다른 화면(PC·휴대폰)이 같은 묶음을 먼저 저장했어요. 지금 저장된 값을 받아 온 뒤 DJ가 고르게 해요. 그냥 닫으면 [다시 저장]이 남아요.
 //  true 를 돌려주면 받아 오는 사이 다른 묶음을 고친 것이라, 그것부터 저장하고 다시 물어요.
 async function clash(k){
  const data=await api('/api/bot/settings');
  if(!active()||data.accountId!==accountId)return;
  if([...dirty].some(x=>x!==k))return true;
  const box=dialog('다른 곳에서 먼저 바꿨어요','<p>같은 설정이 다른 화면에서 저장됐어요.</p><p>내 것으로 저장하면 그 화면에서 바꾼 값은 사라져요.</p><p>저장된 값을 보면 여기서 바꾼 값은 사라져요.</p><div class="buttons row"><button class="soft">저장된 값 보기</button><button class="primary">내 것으로 저장</button></div>');
  $('.soft',box).onclick=()=>box.close('theirs');
  $('.primary',box).onclick=()=>box.close('mine');
  const pick=await new Promise(done=>box.addEventListener('close',()=>done(box.returnValue),{once:true}));
  dirty.delete(k);
  if(!pick)return void(active()&&shelved.add(k));
  failed.delete(k);
  if(pick==='mine'){versions[k]=data.groupRevisions[k];dirty.add(k);return;}
  carried.delete(k);take(k,data);
 }
 // 저장된 값을 화면에 받아요.
 function take(k,data){
  versions[k]=data.groupRevisions[k];
  const before=cfg[k];cfg[k]=prepare(data,data.quick,ui.plus)[k];undo=null;
  if(!active())return;
  // 열기만 하고 안 바꾼 줄은 버리고 새 값을 보여 줘요. 남겨 두면 [저장]이 다른 화면에서 고친 줄을 옛 값으로 되돌려요.
  const page={commands:'hotkeys',flows:'flowSettings'}[ui.page],old=page===k&&ui.draft?(before.rules||before)[ui.index]:null;
  const flat=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a<b?-1:1)):x);
  const untouched=old&&flat({...ui.draft,id:old.id})===flat(ui.page==='flows'?{on:true,...old}:old);
  // 아직 저장하지 않은 새 글(쓰다 만 명령어·자동화·효과음)은 지우지 않아요. 고치던 줄이 새 목록에 없으면 새 줄로 저장돼요.
  if(!ui.draft||ui.page==='commands'&&!edited.has(ui.draft))Object.assign(ui,{index:0,draft:null});
  else if(ui.page==='commands'&&k==='hotkeys'||ui.page==='flows'&&k==='flowSettings'){
   const rows=v=>v.rules||v,mark=x=>x.id??x.trigger,was=rows(before)[ui.index],at=was?rows(cfg[k]).findIndex(x=>mark(x)===mark(was)):-1;
   ui.index=at<0?untouched?0:rows(cfg[k]).length:at;
   if(untouched)ui.draft=null;
  }
  ui.catalog=null;draw();
 }
 async function flush(){
  clearTimeout(timer);
  saving=true;
  // 부딪힌 묶음은 맨 뒤에 물어요. 물음 창이 떠 있는 동안 다른 묶음의 저장이 기다리지 않게요.
  const clashed=new Set();
  while(dirty.size||clashed.size){
   if(!dirty.size){
    const [k]=clashed;clashed.delete(k);
    if(active())await clash(k).then(again=>{if(again)clashed.add(k);}).catch(err=>{if(active())notify(err.message);});
    continue;
   }
   const [k]=dirty;
   dirty.delete(k);
   if(shelved.has(k))continue;
   try{
    const res=await api('/api/bot/settings',{accountId,changes:{[k]:cfg[k]},groupRevisions:versions});
    versions[k]=res.groupRevisions[k];
    failed.delete(k);carried.delete(k);
   }catch(e){
    const moved=/다른 곳에서 변경/.test(e.message);
    const big=TOO_BIG.includes(e.code);
    failed.set(k,big||e.code==='SETTING_REFUSED'?e.message:'');
    // 휴대폰에서 PC가 봇을 맡은 동안(pc-owner)은 여기서 풀 길이 없어요. 글은 들고 나가요.
    if(big||e.code==='pc-owner')free.add(k);else free.delete(k);
    if(moved)clashed.add(k);
    else if(active()&&failed.get(k)&&(carried.has(k)||!ui.plus&&k==='flowSettings'))await release(k,e.message);
    else if(active())notify(e.message);
   }
  }
  saving=false;if(gone)leaveBehind();
  status();
  if(active()&&!failed.size&&q('#botSave')){
   q('.muSaved')?.remove();
   const note=document.createElement('small');
   note.className='muSaved';
   note.setAttribute('role','status');
   q('#botSave').before(note);
   saved(note);
   setTimeout(()=>note.remove(),2300);
  }
 }
 function save(){
  if(saving)return pending.get(accountId);
  if(!dirty.size)return;
  const task=flush();
  pending.set(accountId,task);
  task.finally(()=>{if(pending.get(accountId)===task)pending.delete(accountId);});
  return task;
 }
 function retry(){
  shelved.clear();
  for(const k of failed.keys())dirty.add(k);
  return save();
 }
 const edited=new WeakSet();
 function markDraft(){
  if(ui.page==='commands'&&ui.draft)edited.add(ui.draft);
 }
 function change(keys,fn,paint=true){
  if(!Array.isArray(keys))keys=[keys];
  if(paint||undo?.field!==document.activeElement||!undo?.field){
   undo={values:structuredClone(Object.fromEntries(keys.map(k=>[k,cfg[k]]))),field:paint?null:document.activeElement};
  }
  fn();
  keys.forEach(k=>{dirty.add(k);carried.delete(k);});
  clearTimeout(timer);
  if(paint){draw();save();}else{status();dots();preview();timer=setTimeout(save,260);}
 }
 function revert(){
  if(!undo)return;
  Object.assign(cfg,undo.values);
  Object.keys(undo.values).forEach(k=>dirty.add(k));
    const fields=()=>[...root.querySelectorAll('input,textarea,select')];
    const index=fields().indexOf(undo.field);
  undo=null;ui.index=0;ui.draft=null;draw();save();
    if(index>=0)locate(fields()[index]);
 }
 function go(page,sub='',index=0){
  if(pages[page][2]&&!ui.plus)return notify('PLUS 이용권이 있으면 쓸 수 있어요. 설정 → 이용권에서 볼 수 있어요.');
  if(!menu.includes(page)){menu.push(page);localStorage.setItem(key,JSON.stringify(menu));}
  Object.assign(ui,{page,sub,index,open:false,search:'',draft:null,requests:{}});
  if(page==='commands')ui.catalog=null;
  draw(true);
 }
 function manage(all=false){
  const box=dialog(all?'기능 관리':'기능 더하기','<div class="botStack"></div>','botBox');
  for(const [id,[name,ic,paid]] of Object.entries(pages)){
   if(!all&&menu.includes(id))continue;
   const button=document.createElement('button');
   button.className='soft';
   button.innerHTML=icon(ic)+'<span class="grow">'+name+(paid?plus:'')+'<small class="botExplain">'+examples[id]+'</small></span>'+(menu.includes(id)?'숨기기':'메뉴에 추가');
   button.onclick=()=>{
    box.close();
    if(!all||!menu.includes(id))return go(id);
    menu=menu.filter(k=>k!==id);localStorage.setItem(key,JSON.stringify(menu));
    if(ui.page===id&&menu.length)go(menu[0]);else draw();
   };
   $('.botStack',box).append(button);
  }
  if(!$('.botStack',box).childElementCount){box.close();manage(true);}
 }
 function pick(fn){
  const box=dialog('청취자 선택','<input aria-label="청취자 검색" placeholder="닉네임이나 번호 검색"><div class="botStack"></div>','botBox');
  const field=$('input',box),list=$('.botStack',box);
  field.oninput=()=>{
   list.replaceChildren();
   for(const p of ui.people.filter(p=>[p.nickname,p.tag,'#'+p.number].join(' ').toLowerCase().includes(field.value.trim().toLowerCase()))){
    const button=document.createElement('button');button.className='soft';
    button.textContent=[p.nickname,'#'+p.number].join(' ');
    button.onclick=()=>{box.close();fn(p);};list.append(button);
   }
   if(!list.childElementCount)list.textContent=ui.peopleError||'청취자가 없어요.';
  };
  field.oninput();field.focus();
 }
 function showLog(){
  const box=dialog('봇 반응 확인','<div class="botStack"><span data-late>불러오는 중…</span></div>','botBox');
  api('/api/bot/reaction-log').then(({rows})=>{
   if(!active()||!box.open)return;
   $('.botStack',box).innerHTML=rows.map(r=>'<section><b>'+esc(r.name)+' '+esc(r.text)+'</b>'+
    (r.steps||[]).map(x=>'<p>'+esc(x.title)+' '+esc(x.result)+'</p>').join('')+'</section>').join('')||'아직 반응 기록이 없어요.';
  }).catch(e=>{if(box.open)$('.botStack',box).textContent=e.message;});
 }
 const actions=[];
 function bind(fn){return ' data-act="'+(actions.push(fn)-1)+'"';}
 const btn=(name,fn,cl='soft',attr='')=>'<button class="'+cl+'"'+bind(fn)+' '+attr+'>'+name+'</button>';
 const field=(name,row,k,group,opt={})=>{
  const {options,min,max,maxlength,type=options?'select':min!=null?'number':'text',redraw=false}=opt;
  const attr=' aria-label="'+esc(name)+'" data-key="'+k+'"'+bind(el=>{
   if(!el.checkValidity()){el.reportValidity();return;}
   const value=type==='number'?Number(el.value):el.value;
   if(row[k]===value)return;
   if(!group){markDraft();row[k]=value;if(redraw)draw();else preview();return;}
   change(group,()=>{row[k]=value;opt.onChange?.(value);},redraw);
  });
  const input=options?'<select'+attr+'>'+Object.entries(options).map(([v,n])=>'<option value="'+esc(v)+'" '+(String(row[k])===v?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>':
   '<input type="'+type+'"'+attr+' value="'+esc(row[k])+'" '+(maxlength?'maxlength="'+maxlength+'" ':'')+(type==='time'||type==='date'?'required':min!=null?'required min="'+min+'" max="'+max+'"':'')+'>';
  return '<label class="botField"><span>'+name+'</span>'+input+'</label>';
 };
 const sw=(name,row,k,group,def=true)=>btn(name+'<i></i>',()=>change(group,()=>row[k]=!(row[k]??def)),'botSwitch','role="switch" aria-checked="'+!!(row[k]??def)+'"');
 const bar=(items,current,fn,paid=[])=>'<div class="botBar">'+Object.entries(items).map(([k,n])=>
  btn(esc(n)+(paid.includes(k)?plus:''),()=>paid.includes(k)&&!ui.plus?notify('PLUS 이용권이 있으면 쓸 수 있어요. 설정 → 이용권에서 볼 수 있어요.'):fn(k),'','data-tab="'+k+'" aria-pressed="'+(current===k)+'"')).join('')+'</div>';
 const remove=(name,fn)=>btn(name,async()=>{if(await ask(name+' 할까요?','',name,'취소',true)&&active())fn();},'plain');
 const stop=()=>{player?.pause();player=null;};
 async function wave(data){
  const canvas=q('.botWave');
  if(!canvas)return;
  try{
   const bytes=Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0));
   const decoder=new OfflineAudioContext(1,1,12000);
   const buffer=await decoder.decodeAudioData(bytes.buffer);
   if(!active()||!canvas.isConnected)return;
   const samples=buffer.getChannelData(0),pen=canvas.getContext('2d');
   const bars=Array.from({length:73},(_,i)=>{
    let peak=0;
    for(let j=Math.floor(samples.length*i/73);j<samples.length*(i+1)/73;j++)peak=Math.max(peak,Math.abs(samples[j]));
    return peak;
   });
   const scale=92/Math.max(.001,...bars);
   canvas.paint=progress=>{
    pen.clearRect(0,0,730,200);
    bars.forEach((peak,i)=>{
     pen.fillStyle=i/73<progress?'#edb888':'#aeb2ba';
     const h=3+scale*peak;
     pen.fillRect(i*10+2,100-h,6,2*h);
    });
   };
   canvas.paint(0);
   canvas.nextElementSibling.textContent=Math.floor(buffer.duration/60)+':'+String(Math.floor(buffer.duration%60)).padStart(2,'0');
  }catch{canvas.hidden=true;}
 }
 function audio(row,group,onRemove,onPick){
  const file=bind(async el=>{
   const f=el.files[0];if(!f)return;
   if(!f.type.startsWith('audio/')||f.size>18*1024*1024)throw Error('18MB 이하의 소리 파일을 골라 주세요.');
   const reader=new FileReader();
   const audioData=await new Promise((resolve,reject)=>{
    reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('파일을 읽지 못했어요.'));reader.readAsDataURL(f);
   });
   if(!active()||!el.isConnected)return;
   put(audioData,f.name);
  });
  function put(audioData,fileName){
   const set=()=>{Object.assign(row,{audioData,fileName,volume:row.volume??100});onPick?.();};
   if(group)change(group,set);else{markDraft();set();draw();}
  }
  // 직접 녹음은 봇에만 있어요(무무에는 녹음이 따로 있어요)
  const speak=async el=>{
   stop();const {record}=await import('/bot/v/1e0044e06d98/munchkin/record.js'),got=await record({live:ctx.state.broadcast.state!=='idle'});
   if(got&&active()&&el.isConnected)put(got.audioData,got.fileName);
  };
  const play=async button=>{
   if(player&&!player.paused){stop();button.textContent='미리 듣기';return;}
   player=new Audio(row.audioData);player.volume=(row.volume??100)/100;
   const canvas=button.closest('.botAudio').querySelector('canvas');
   player.ontimeupdate=e=>canvas?.paint?.(e.target.currentTime/e.target.duration);
   player.onended=()=>{button.textContent='미리 듣기';canvas?.paint?.(0);};
   try{await player.play();button.textContent='정지';}
   catch{stop();button.textContent='미리 듣기';throw Error('효과음을 재생하지 못했어요. 파일을 확인해 주세요.');}
  };
  const large=ui.page==='effects'&&row.audioData;
  if(large)queueMicrotask(()=>wave(row.audioData));
  return '<div class="botAudio"><input hidden type="file" accept="audio/*"'+file+'>'+
   (large?'<div class="botListen"><canvas class="botWave" width="730" height="200"></canvas><small></small>'+btn('미리 듣기',play,'primary')+'</div>':
    row.audioData?'<div class="cut">'+esc(row.fileName||'효과음')+'</div>'+btn('미리 듣기',play):'')+
   btn(row.audioData?'교체':'소리 파일 선택',el=>el.parentElement.querySelector("input[type=file]").click())+(has.air?'':btn('직접 녹음',speak))+
   (row.audioData?remove('빼기',()=>{
    const clear=()=>{delete row.audioData;delete row.fileName;onRemove?.();};
    if(group)change(group,clear);else{markDraft();clear();draw();}
   })+field('음량 (%)',row,'volume',group,{min:0,max:100}):'')+'</div>';
 }
 // 이번 달 순위는 스푼 웹에서 받아요. 스푼 웹이 없는 봇은 순위 알림을 켰을 때만 받아요.
 const ranked=()=>has.spoon||cfg.playroomSettings?.on?.rank===true;
 // 봇의 새 DJ 는 순위 알림에서 내 이름을 한 번 골라야 숫자를 알 수 있다(stage/rank.js)
 const rankLost=()=>!has.spoon&&!cfg.playroomSettings?.me&&!ctx.current().state.bridge.account?.nickname;
 const rankHint=text=>ranked()&&!rankLost()||!/\{(?:choice_|like_|time_)?rank\}/.test(text)?'':ranked()?'<p>놀이의 순위 알림에서 내 이름을 고르면 숫자가 나가요</p>':'<p>순위 알림을 켜면 숫자가 나가요</p>';
 function message(row,group,k='text',short=false){
  const text=row[k]??row.response??'';
  const countLabel=ui.sub==='like'?'좋아요 수':ui.sub==='heart'?'개수':variables.count;
  const insert=key=>btn('['+(key==='count'?countLabel:variables[key])+']',el=>{
   const area=el.closest('.botMessage').querySelector('textarea');
   area.focus();area.setRangeText('{'+key+'}',area.selectionStart,area.selectionEnd,'end');
   area.dispatchEvent(new Event('input',{bubbles:true}));
  });
  const tokens=ui.page==='misc'?['nickname',...({diceMsg:['result'],timerSetMsg:['min','content'],timerAlertMsg:['content'],ddaySetMsg:['date','content']}[k]||[])]:ui.page==='repeat'?[]:short?['nickname']:['nickname','number','title'];
  if(['commands','repeat'].includes(ui.page))tokens.push('host_nickname',...(ranked()?['choice_rank','like_rank']:[]));
  if(['gift','stickers'].includes(ui.page)||['like','heart'].includes(ui.sub))tokens.push('count');
  if(ui.sub==='plan')tokens.push('planLevel');
  // 보이는 이름표 [닉네임]을 손으로 쳐도 끼워 넣기 단추와 같게 바꿔요(봇만). 치던 자리는 그대로예요.
  const typed=text=>look.id==='munchkin'?tokens.reduce((t,key)=>t.replaceAll('['+(key==='count'?countLabel:variables[key])+']','{'+key+'}'),text):text;
  const oninput=el=>{
   const text=typed(el.value);
   if(text!==el.value){const at=typed(el.value.slice(0,el.selectionEnd)).length;el.value=text;el.setSelectionRange(at,at);}
   if(row[k]===text)return;
   if(ui.page==='named')ui.preview=row;
   if(group)change(group,()=>{row[k]=text;},false);else{markDraft();row[k]=text;preview();}
   el.nextElementSibling.innerHTML=chips(text,countLabel);
   const hint=el.closest('.botMessage').querySelector('.botRankHint');
   if(hint)hint.innerHTML=rankHint(text);
   const count=el.closest('.botMessage').querySelector('small');
   if(count)count.textContent=text.length+'자';
  };
  return '<div class="botMessage'+(short?' short':'')+'">'+(short?'':'<div class="between"><h3>봇이 이렇게 말해요</h3><small>'+text.length+'자</small></div>')+
   '<div class="botPills"><textarea aria-label="봇이 이렇게 말해요"'+(ui.page==='misc'?' data-key="'+k+'"':'')+bind(oninput)+'>'+esc(text)+'</textarea><div aria-hidden="true">'+chips(text,countLabel)+'</div></div>'+
   '<div class="botInsert">'+(short?'':'끼워 넣기')+tokens.map(insert).join('')+'</div>'+(has.spoon?'':'<div class="botRankHint">'+rankHint(text)+'</div>')+'</div>';
 }
 function preview(immediate=false){
  const el=q('#botText');clearTimeout(previewTimer);
  const ticket=++latest;
  if(!el)return;
  const row=ui.preview||{},person=ui.page==='repeat'?null:ui.target||ui.person;
  const nickname=person?.nickname||'청취자',count=row.giftSpoons||row.minSpoons||1;
  const text=row.text??row.response??'';
  if(ui.page==='commands'||ui.page==='misc'){
   const trigger=q('.botTrigger');
   if(trigger)trigger.textContent=row.trigger||'';
   const actions=q('.botDraft');
   if(actions)actions.hidden=!!cfg.hotkeys[ui.index]&&!edited.has(ui.draft);
  }
  q('.botChat>.primary').disabled=!row.builtin&&!text.trim();
  if(row.builtin?!immediate&&row.diceDraft===undefined:!text){el.textContent='';return;}
  previewTimer=setTimeout(async()=>{
   try{
    const result=await api('/api/live-bot/preview',{accountId,text,builtin:row.builtin,diceDraft:row.diceDraft,nickname,tag:engineTag(person)||'',planLevel:row.planLevel||person?.planLevel,count,toneSettings:cfg.toneSettings});
    if(active()&&ticket===latest){
     el.textContent=result.text;
          if(immediate){
            const scene=q('.botBubble>.muJoin');
            if(scene)motion(scene,{translate:['0 4px','0 0']},120);
            motion(el,{translate:['0 8px','0 0']},200,scene?90:0);
          }
    }
   }catch(e){if(active()&&ticket===latest)el.textContent=e.message;}
  },immediate?0:130);
 }
 function sample(){
  if(ui.page==='tone')return '<section class="botChat botToneChat"><h2>채팅에서 이렇게 보여요</h2>'+
   btn('<span class="row"><i>'+icon('Cat')+`</i><span class="grow"><b>${look.mascot}</b> <small>봇　`+new Date().toTimeString().slice(0,5)+'</small><span id="botText" aria-live="polite"></span></span></span>',
    ()=>preview(true),'primary botBubble','aria-label="시험해 보기" aria-describedby="botText"')+'</section>';
  const name=esc(ui.target?.nickname||ui.person?.nickname||'청취자');
  const join=['greet','named'].includes(ui.page)&&ui.sub!=='leave';
  const situation=join?name+'님이 들어왔어요':ui.sub==='leave'?name+'님이 나갔어요':esc(ui.preview?.trigger||tabs[ui.page]?.[ui.sub]||pages[ui.page][0]);
  const command=ui.page==='commands'||ui.page==='misc',scene=command?
   '<div class="row botInputChat"><i>'+icon('Users')+'</i><div class="grow"><b>'+name+'</b> <small>'+new Date().toTimeString().slice(0,5)+'</small><p class="botTrigger"></p></div></div>':
   '<small class="row '+(join?'muJoin':'')+'">'+icon(pages[ui.page][1])+situation+'</small>';
  return '<section class="botChat"><div class="between"><h2>채팅에서 이렇게 보여요</h2>'+
   btn(icon('Users')+'<span class="cut">'+name+'</span>'+icon('ChevronDown'),()=>pick(p=>{ui.person=p;if(ui.target&&[...cfg.joinMsgs,...cfg.leaveMsgs,...cfg.greetingRules.filter(x=>x.category==='specified')].some(r=>ownsRow(p,r)))ui.target=p;draw();}),'plain','aria-label="미리보기 청취자"')+
   '</div>'+(ui.responseOn===false?'<div class="botMuted">이 문구는 꺼져 있어요. 적용하려면 ‘쓰기’를 선택하세요.</div>':'')+'<div class="botBubble">'+scene+'<div class="row"><i>'+icon('Cat')+`</i><div class="grow"><b>${look.mascot}</b> <small>봇　`+new Date().toTimeString().slice(0,5)+'</small><div id="botText"></div></div></div></div>'+
   btn(icon('Play')+(join?'입장 인사 미리 보기':command?'가짜 채팅 시험하기':'시험해 보기'),()=>preview(true),'primary')+'<small>방송에는 나가지 않아요.</small></section>';
 }
 function reaction(){
  const {page,sub}=ui,a=cfg.autoSettings,visit=['first','again','regular'].includes(sub),range=sub==='donor';
  const group=range?'greetingRules':['greet','repeat'].includes(page)?'autoSettings':'thankSettings';
  const all=range?cfg.greetingRules:visit?[a.visits[sub]]:cfg[group][page==='gift'?'gift':page==='repeat'?'repeat':sub];
  const rows=all.filter(r=>range?r.category==='donor':page==='gift'?(sub==='condition'?!plain(r):plain(r)):page==='repeat'?(sub==='at')===!!r.at:true);
  const empty=()=>({text:'',enabled:false,delay:page==='repeat'?600:0,...(page==='repeat'?{id:crypto.randomUUID(),...(sub==='at'?{at:'12:00'}:{})}:range?{category:'donor',minSpoons:1}:sub==='condition'?{giftSpoons:1}:{})});
  const row=rows[ui.index]||rows[0]||empty();
  // 빈 줄은 입력하거나 켤 때만 저장한다.
  if(!rows.length){rows.push(row);all.push(row);}
  ui.index=rows.indexOf(row);ui.preview=row;
  const on=enabled(row)&&(sub!=='leave'||a.leaveOn!==false);
  const flags=[false,true].map(v=>btn(v?'쓰기':'안 쓰기',()=>change(group,()=>{
   row.enabled=v;if(v&&sub==='leave')a.leaveOn=true;
  }),'','aria-pressed="'+(on===v)+'"')).join('');
  const num=(n,k,min=0,max=100000000)=>field(n,row,k,group,{min,max});
  ui.responseOn=on;
  const details=bar(tabs[page],sub,k=>go(page,k),['first','again','regular','condition','donor'])+
   '<div class="between"><h2>'+tabs[page][sub]+'</h2><div class="botFlags">'+flags+'</div></div>'+
   (row.tag||row.planLevel?'<small>'+esc([row.tag&&nameTag({tag:row.tag},'@'),row.planLevel&&'플랜 '+row.planLevel].filter(Boolean).join(' · '))+'</small>':'')+
   (range?num('최소 스푼','minSpoons',1)+num('최대 스푼','maxSpoons',1):'')+
   (sub==='condition'?field('스티커',row,'giftSticker',group)+num('최소 스푼','giftSpoons')+num('최소 수량','giftQuantity')+num('최소 콤보','giftCombo'):'')+
   (sub==='repeat'?num('반복 간격 (초)','delay',5,86400):sub==='at'?field('예약 시각',row,'at',group,{type:'time'}):'')+
   message(row,group);
  const more='<details '+(ui.open?'open':'')+'><summary>'+icon('ChevronDown')+(page==='repeat'?' 메시지 세부 설정':sub==='follow'?' 팔로우 보상과 효과음':sub==='join'?' 인사 간격과 효과음':' 시간과 효과음')+'</summary><div class="botStack">'+
   (page!=='repeat'?num('몇 초 뒤에','delay',0,86400)+
    (sub==='join'?field('재입장 인사 간격 (초)',a,'reentryCooldownSec',group,{min:0,max:86400}):'')+
    (page==='greet'&&!ui.plus?'':audio(row,group))+(has.mobile?'':btn('효과음',()=>go('effects'))):extras(row,group))+
    (page==='gift'?btn('스티커별',()=>go('stickers')):'')+
    (sub==='follow'?followReward():'')+'</div></details>';
  return details+(visit?'':'<div class="botNumbers">'+rows.map((x,i)=>btn(i+1,()=>{ui.index=i;draw();},'soft','aria-pressed="'+(row===x)+'"')).join('')+
   btn(icon('X'),()=>change(group,()=>{
    all.splice(all.indexOf(row),1);ui.index=0;
    // 다 빼면 조용해야 한다. 빈 칸은 기본 글로 답하므로 꺼 둔 줄을 남긴다.
    if(THANK_DEFAULTS[sub]&&group==='thankSettings'&&!written(all))all.splice(0,all.length,{text:THANK_DEFAULTS[sub],enabled:false});
   }),'soft','aria-label="문구 빼기"')+
   btn(icon('Plus')+' 문구 추가',()=>{all.push(empty());ui.index=rows.length;draw();q("textarea").focus();},'plain')+'</div>'+
   (page==='repeat'?'':'<small>위에서부터 한 문구씩 돌아가며 보내요.</small>'))+more+(page==='gift'&&sub==='gift'?rush():'');
 }
 // 후원이 몰릴 때(봇 감사인사 › 스푼 후원 탭의 thankSettings.rush — 차례·최소 스푼은 봇 › 상황판의 후원 감사 카드에 쓴다).
 function rush(){
  const h=cfg.thankSettings,value={order:'rush',cardMin:0,oneChat:'rush',...h.rush};
  const options={rush:'몰릴 때만 한 채팅으로',always:'늘 한 채팅으로',off:'따로따로 보내기'};
  return '<details data-rush '+(ui.rushOpen?'open':'')+'><summary>'+icon('ChevronDown')+' 후원이 몰릴 때</summary><div class="botStack">'+
   '<small>1분 안에 후원이 5번 넘게 오면 ‘후원 폭주 모드’가 켜져요.<br>3번 아래로 줄면 꺼져요.</small>'+
   field('상황판 카드 차례',value,'order','thankSettings',{options:{rush:'몰릴 때만 큰 후원부터',big:'늘 큰 후원부터',recent:'늘 온 차례대로'},onChange:()=>{h.rush=value;}})+
   field('카드로 띄울 최소 스푼',value,'cardMin','thankSettings',{min:0,max:100000000,onChange:()=>{h.rush=value;}})+
   '<small>0이면 모두 카드로 띄워요.<br>최소 스푼보다 작은 후원은 카드 없이 감사 목록에만 남아요.</small>'+
   field('후원 글 모으기',value,'oneChat','thankSettings',{options,onChange:()=>{h.rush=value;}})+
   '<small>한 채팅으로 모으면 한 후원에서 나온 감사·통장·복권 글이 한 번에 나가요.<br>길면 이어서 나눠 보내요.</small></div></details>';
 }
 function followReward(){
  const h=cfg.thankSettings,g='thankSettings',reward=h.followReward??={kind:'none'};
  const options=rewardChoices({none:'없음',lotto:'복권',points:'포인트',roulette:'룰렛권',nyang:'냥',custom:'기타'},reward.kind==='nyang');
  const max=reward.kind==='points'?100000:1000;
  return field('팔로우 보상',reward,'kind',g,{options,onChange:v=>{
   if(v==='nyang')reward.amount=ui.followNyang;
   else if(['lotto','points','roulette'].includes(v))reward.amount=1;
   // 빈 글은 엔진이 받지 않아서 봇에서는 처음 글을 채워 둬요(quiz-kit.js giftTo 와 같아요).
   else if(v==='custom'&&look.id==='munchkin'&&!reward.text?.trim())reward.text='노래 한 곡';
  },redraw:true})+(reward.kind==='custom'?field('보상 내용',reward,'text',g):
   reward.kind==='nyang'?'<small>'+esc(reward.amount)+'냥</small>':reward.kind!=='none'?field('수량',reward,'amount',g,{min:1,max}):'');
 }
 function extras(row,group){
  const list=row.extraMsgs??=[];
  const update=fn=>group?change(group,fn):(markDraft(),fn(),draw());
  return list.map((x,i)=>message(x,group,'text',true)+field('몇 초 뒤에',x,'delay',group,{min:0,max:86400})+
   btn('빼기',()=>update(()=>list.splice(i,1)))).join('')+btn('이어서 올리기',()=>update(()=>list.push({text:'',delay:0})));
 }
 function named(){
  const joins=[...cfg.joinMsgs,...cfg.greetingRules.filter(x=>x.category==='specified')];
  const resolve=row=>ui.people.find(p=>ownsRow(p,row))||rowPerson(row);
  const id=p=>p.number?'#'+p.number:'@'+p.tag;
  const people=new Map([...joins,...cfg.leaveMsgs].map(r=>{const p=resolve(r);return [id(p),p];}));
  const select=p=>{ui.target=p;ui.person=p;draw();};
  ui.target=people.get(ui.target&&id(ui.target))||people.values().next().value;
  const key=ui.target&&id(ui.target);
  const add=()=>pick(p=>{
   if(people.has(id(p)))return select(p);
   ui.target=p;ui.person=p;
   change(['joinMsgs','leaveMsgs'],()=>{
    for(const k of ['joinMsgs','leaveMsgs']){
     if(has.air)for(const row of cfg[k])row.tag=resolve(row).tag;
     cfg[k].push({...rowKey(p),text:'',enabled:false});
    }
   });
  });
  const header='<div class="between"><h2>지정 인사 '+plus+'</h2>'+btn(icon('Users')+' 사람 추가',add)+'</div>';
  if(!people.size)return header;
  return header+'<div class="botWrap">'+[...people].map(([k,p])=>btn(esc(p.nickname),()=>select(p),'soft','aria-pressed="'+(k===key)+'"')).join('')+'</div>'+
   ['joinMsgs','leaveMsgs'].flatMap((k,i)=>{
    const list=i?cfg.leaveMsgs:joins;
    const matches=list.filter(r=>id(resolve(r))===key);
    if(!matches.length){const row={text:'',enabled:false};cfg[k].push(row);matches.push(row);}
    return matches.map((row,index)=>{
     bindRow(row,ui.target);
     const group=cfg.greetingRules.includes(row)?'greetingRules':k;
     if(!i&&!index)ui.preview=row;
     const toggle=i&&cfg.autoSettings.leaveOn===false?
      btn('나갈 때<i></i>',()=>change(['autoSettings',group],()=>{cfg.autoSettings.leaveOn=true;row.enabled=true;}),'botSwitch','role="switch" aria-checked="false"'):
      sw(i?'나갈 때':'들어올 때',row,'enabled',group);
     return '<section class="botNamed">'+toggle+message(row,group,'text',true)+
      '<details><summary>조건 설정</summary>'+field('몇 초 뒤에',row,'delay',group,{min:0,max:86400})+audio(row,group)+'</details></section>';
    });
   }).join('')+remove('사람 빼기',()=>change(['joinMsgs','leaveMsgs','greetingRules'],()=>{
    for(const k of ['joinMsgs','leaveMsgs','greetingRules'])cfg[k]=cfg[k].filter(x=>k==='greetingRules'&&x.category!=='specified'||id(resolve(x))!==key);
   }));
 }
 function dots(){
  const a=cfg.autoSettings,h=cfg.thankSettings;
  const on={greet:[...a.join,...a.leave,...Object.values(a.visits)],gift:h.gift,heart:[...h.like,...h.heart,...h.follow,...h.plan],repeat:a.repeat,
   misc:[cfg.miscSettings],named:[...cfg.joinMsgs,...cfg.leaveMsgs,...cfg.greetingRules.filter(x=>x.category==='specified')],commands:cfg.hotkeys,effects:ctx.current().bot?.untouched?[]:cfg.stickerSoundSettings};
  for(const el of root.querySelectorAll('[data-page]')){
   const k=el.dataset.page;
   const yes=on[k]?.some(enabled)??(k==='flows'?cfg.flowSettings.enabled&&cfg.flowSettings.rules.some(x=>x.on!==false):k==='stickers'?cfg.stickerSettings.enabled:true);
   // 12/19 지원 님 "동그라미 … 디자인 존나 별로야 저거 지워": 메뉴 오른쪽 점 대신 이름 옆 켜짐/꺼짐 글자로만 알려요.
   const word=el.querySelector('[data-on]');
   if(word)word.textContent=k==='tone'||k==='board'?'':yes?'켜짐':'꺼짐';
  }
 }
 // 봇 머리 단추: 봇이 어느 계정으로 채팅에 답하는지(설정 → 계정과 부계정의 '누가 채팅에 답할까요?'와 같은 값)
 function replyMode(){const r=ctx.current().bot?.settings?.reply;return r==='off'?'off':r==='secondary'?'secondary':'main';}
 function replyName(){return {main:'답하는 계정: 내 계정',secondary:'답하는 계정: 부계정',off:'봇 답장 꺼짐'}[replyMode()];}
 async function replyAccount(){
  const nick=ctx.state.bridge.account?.nickname;
  const text={main:'지금은 '+(nick?nick+' 님의 ':'')+'내 계정으로 답해요.',secondary:'지금은 부계정으로 답해요.',off:'지금은 봇이 채팅에 답하지 않아요.'}[replyMode()];
  if(await ask('봇이 답하는 계정',text,'바꾸러 가기','닫기'))ctx.navigate('settings','0');
 }
 function bindMenuSearch(){
  const input=q('#reactionQuery');
  if(!input)return;
  const results=q('.reactionResults'),list=q('.reactionList');
  const drawResults=()=>{
   const term=input.value.trim();
   results.hidden=!term;list.hidden=!!term;
   if(!term){results.replaceChildren();return;}
   const matches=search(term).filter(x=>x.page==='bot'&&x.target);
   results.innerHTML=matches.map(({name,target,tier})=>{
    const [id,sub]=target.split(':');
    // 띄어 쓴 이름은 그 칸 이름이에요(예: 후원이 몰릴 때). 붙여 쓴 찾기 낱말만 탭 이름으로 보여요.
    const title=name.includes(' ')?name:tabs[id]?.[sub]||name;
    return '<button type="button" data-reaction="'+target+'"><span>'+esc(title)+' '+label(tier)+'</span><small>'+
     pages[id][0]+(menu.includes(id)?'':' · 열면 메뉴에 추가')+'</small></button>';
   }).join('')||'<p>일치하는 기능이 없어요.</p><button type="button" data-reset>전체 목록으로</button>';
  };
  function reset(){input.value='';drawResults();input.focus();}
  results.onclick=e=>{
   const b=e.target.closest('button');
   if(!b)return;
   if(!b.dataset.reaction)return reset();
   const hit=search(input.value.trim()).find(x=>x.page==='bot'&&x.target===b.dataset.reaction);
   if(!hit)return;
   if(!allowed(hit,ctx.current().bot))return notify(hit.tier+' 이용권이 있으면 쓸 수 있어요. 설정 → 이용권에서 볼 수 있어요.');
   go(...hit.target.split(':'));
   q('.botEdit textarea,.botWide [data-back],.botCommands input')?.focus({preventScroll:true});
  };
  input.oninput=drawResults;
  input.onkeydown=e=>{
   if(e.isComposing||!input.value)return;
   if(e.key==='Escape'){e.preventDefault();reset();}
   if(enterKey(e)){e.preventDefault();results.querySelector('[data-reaction]')?.click();}
  };
 }
 function draw(reset=false){
  if(!active())return;
  const focused=document.activeElement;
  const prev=reset?null:[...root.querySelectorAll('[data-act]')].indexOf(focused);
  // 긴 넓은 칸(후원 글 읽기)도 다시 그릴 때 보던 자리를 지킨다
  const scroller=()=>q('.botEdit')||q('.botTts');
  const scroll=reset?0:scroller()?.scrollTop||0;
  const railTop=q('.reactionList')?.scrollTop||0;
  stop();actions.length=0;const stamp=++view;
  const page=ui.page;
  ui.responseOn=null;ui.preview=null;if(page!=='named')ui.target=null;
  if(!ui.sub&&tabs[page])ui.sub=Object.keys(tabs[page])[0];
  const wide=['stickers','effects','flows','board'].includes(page);
  const menuHtml='<section class="botMenu reactions"><label class="row botLookup">'+ico('Search')+'<input id="reactionQuery" type="search" placeholder="팔로우, 예약…" aria-label="숨긴 기능까지 봇에서 찾기"></label>'+
   '<div class="reactionList">'+menuGroups.map(([title,ids])=>{
    const rows=menu.filter(k=>ids.includes(k)).map(k=>{
     const [name,ic,paid]=pages[k];
     return btn(icon(ic)+'<span class="grow">'+name+' <small data-on></small></span>'+(paid?plus:''),()=>go(k),'botItem','data-page="'+k+'" aria-current="'+(page===k)+'"');
    }).join('');
    return rows?'<h3>'+title+'</h3>'+rows:'';
   }).join('')+'</div><div class="reactionResults" hidden></div>'+btn(icon('Plus')+'기능 더하기',()=>manage())+'</section>';
  const separate=page==='commands'||page==='tone'||page==='misc';
  const state='<button id="botSave" class="plain" role="status"'+bind(retry)+'></button>'+
   btn(icon('Undo')+'되돌리기',revert,'plain','id="botUndo"');
  const toolbar=separate?'<div class="between botCommandBar"><div class="row">'+
   btn('←　봇',()=>go('greet'),'plain','data-back')+btn(icon('ChevronDown')+'기능 관리',()=>manage(true),'plain')+
   '</div><div class="row">'+state+'</div></div>':'';
  const top='<header class="between"><div><h1>'+(wide?pages[page][0]+(pages[page][2]?' '+plus:''):'봇')+'</h1></div><div class="row">'+
   (separate?'':state)+
   (has.air?btn('<i'+(replyMode()==='off'?'':' class="lit"')+'></i> '+replyName(),replyAccount,'soft'):'')+   // 방송을 직접 켜지 않는 쪽은 늘 봇 계정으로 답해요
   btn(icon('Activity')+' 봇 반응 확인',showLog)+btn(icon('Ellipsis'),()=>manage(true),'plain icon','aria-label="기능 관리"')+'</div></header>';
  const requests=ui.requests??={};
  ui.rail=null;
  // mount(fn): 그린 뒤 화면 칸에 도구를 붙일 때(후원 글 읽기의 봇 TTS 도구). fn(root)
  const mounts=[];
  const kit={preview,chips,bind,ui,cfg,go,draw,change,btn,field,sw,bar,remove,audio,message,extras,icon,mount:fn=>mounts.push(fn),valid:()=>active()&&stamp===view,now:()=>active()?cfg:null,
   fetchPage:async(path,k)=>{
    try{const result=await api('/api/bot/'+path);if(active()&&requests===ui.requests){ui[k]=result;draw();}}
    catch(e){if(active()&&requests===ui.requests){ui[k+'Error']=e.message;draw();}}
   }};
  const editor=({commands,flows,tone,effects,stickers,misc,named,board}[page]||reaction)(kit);
  root.innerHTML=top+toolbar+(wide?editor:'<div class="botGrid">'+(ui.rail||menuHtml)+'<section class="botEdit">'+editor+'</section>'+sample()+'</div>');
  bindMenuSearch();
  if(own&&page==='repeat')mounts.push(r=>own.mountRemind(r.querySelector('.botEdit')));
  for(const fn of mounts)fn(root);
  const rail=q('.reactionList');
  if(rail){
   rail.scrollTop=railTop;
   const current=rail.querySelector('[aria-current=true]');
   if(current&&reset)current.scrollIntoView({block:'nearest'});
  }
  for(const img of root.querySelectorAll('.stickerGrid img')){
   img.onerror=()=>{img.hidden=true;};
   if(img.complete&&!img.naturalWidth)img.hidden=true;
  }
  if(separate&&ui.search){
   const search=q('.botSearch');search.value=ui.search;
   search.dispatchEvent(new Event('input',{bubbles:true}));
  }
  if(scroller())scroller().scrollTop=scroll;
  if(page==='commands')q('.botCommands button[aria-current=true]')?.scrollIntoView({block:'nearest'});
  if(prev>=0&&prev!=null)root.querySelectorAll('[data-act]')[prev]?.focus({preventScroll:true});
  if(reset&&wide)q('button[data-back]')?.focus();
  status();dots();preview();
 }
 function dispatch(e){
  const input=e.target;
  if(input.matches('.botSearch')&&e.type==='input'){
   if(ui.page==='commands'||ui.page==='tone')ui.search=input.value;
   for(const item of root.querySelectorAll('[data-filter]'))item.hidden=!item.textContent.toLowerCase().includes(input.value.trim().toLowerCase());
   return;
  }
  if(e.type==='input'&&ui.draft&&input.matches('[data-step],[data-start]')){
   const {step,start,key}=input.dataset;
   const target=step!==undefined?ui.draft.do[step]:[ui.draft.when,...ui.draft.also||[]][start];
   if(input.type==='checkbox'&&!input.checked||!input.value&&!['textarea','text'].includes(input.type))delete target[key];
   else target[key]=input.type==='checkbox'?input.checked:input.type==='number'?input.valueAsNumber:input.value;
   if(key==='match')draw();
   return;
  }
  const el=e.target.closest('[data-act]');
  if(!el||!root.contains(el))return;
  const type=el.matches('button')?'click':el.matches('select,[type=file],[type=number],[type=time]')?'change':'input';
  if(type!==e.type||e.isComposing)return;
  try{Promise.resolve(actions[el.dataset.act](el)).catch(err=>{if(active())notify(err.message);});}
  catch(err){notify(err.message);}
 }
 for(const event of ['click','input','change'])root.addEventListener(event,dispatch);
 // 한글 확정 때 마지막 input도 조합 중으로 오는 Chromium 버전을 포함한다.
 root.addEventListener('compositionend',e=>{
  if(e.target.matches('textarea,input[type=text]'))e.target.dispatchEvent(new Event('input',{bubbles:true}));
 });
 root.addEventListener('toggle',e=>{
  if(e.target.matches('.botEdit>details[data-rush]'))ui.rushOpen=e.target.open;
  else if(e.target.matches('.botEdit>details'))ui.open=e.target.open;
 },true);
 // 놀이와 같은 주소로 물어요(휴대폰은 같은 주소의 답을 다시 안 받아요). 주소의 dj · room 은 엔진이 맞는지 보는 데만 쓰고 답은 같아요(놀이용 channels 만 비어요).
 // 방송이 막 바뀐 때는 전처럼 물어요. 무무는 봇을 준비하기 전의 답이 달라서 그대로 둬요.
 const settingsNow=()=>has.spoon?api('/api/bot/settings'):api('/api/bot/settings?dj='+accountId+'&room='+(ctx.current().bot.liveId||0)).catch(e=>{if(e.code==='LIVE_CHANGED')return api('/api/bot/settings');throw e;});
 async function load(){
  root.innerHTML='<p data-late>불러오는 중…</p>';
  try{
   await pending.get(accountId);
   if(!active())return;
   const data=await settingsNow();
   if(!active()||data.accountId!==accountId)return;
   ui.followNyang=data.followNyang;cfg=prepare(data,data.quick,ui.plus);versions=data.groupRevisions;
   pickUp();draw();save();
   if(ctx.target==='diagnosis')showLog();
   else if(ctx.target)go(...ctx.target.split(':'));
   try{
    const url='/api/live-records?action=people&account='+accountId,get=()=>api(url,{}).then(d=>({rows:d.rows.filter(canPick).map(({id,number,nickname,tag})=>({id,number,nickname,tag}))}));// 고를 때 쓰는 칸만 담아요
    const got=(people,{same}={})=>{
     if(!active()||same)return;
     ui.people=people.rows;
     ui.person=ui.person&&ui.people.find(p=>p.id===ui.person.id)||ui.person||ui.people[0];
     if(!root.contains(document.activeElement))draw();
    };
    if(!ctx.last)got(await get());
    else if((await ctx.last.open(url,get,got)).dropped&&active())got(await get());
   }catch(e){ui.peopleError=e.message;}
  }catch(e){
   if(!active())return;
   root.innerHTML='<div class="row">'+esc(e.message)+'<button class="soft">다시 시도</button></div>';
   q('button').onclick=load;
  }
 }
 void load();
 return {async leave(){
   const told=saving||dirty.size; // 방금 보낸 저장이 안 되면 그 까닭을 이미 알려요
   await save();
   const clear=[...failed.keys()].every(k=>free.has(k))&&!dirty.size&&!saving;
   if(!clear&&(!told||shelved.size))notify('저장하지 못한 설정이 있어요. [다시 저장]을 눌러 주세요.');
   return clear;},
  dispose(){gone=true;clearTimeout(previewTimer);stop();if(dirty.size)save();else if(!saving)leaveBehind();},
  update(state,bot){if(cfg&&ui.plus!==(bot.plus!==false)){ui.plus=bot.plus!==false;go('greet');}}};
}
