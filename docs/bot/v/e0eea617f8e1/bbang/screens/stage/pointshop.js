// 포인트 상점. 설정의 줄과 서버가 계산한 판매 정보(값·이유)를 섞어서 저장하지 않아요.
import {esc,num,ico,button,choose,stepper,pane,paint,wire} from './kit.js';

const catalog={
 voice:{name:'목소리 변조',icon:'Mic',price:300},
 effect:{name:'효과음 틀기',icon:'Volume2',line:'청취자가 소리를 골라요',tab:'effects'},
 entry:{name:'입장 효과음',icon:'Bell',line:'들어올 때마다 내 소리가 나와요',tab:'entries'},
 boost:{name:'신청곡 앞당기기',icon:'Music2',line:'내 신청곡을 앞으로 옮겨요'},
 song:{name:'신청곡 한 곡 더',icon:'ListMusic',line:'곡 수를 다 써도 한 곡 더 넣어요',price:200},
 lotto:{name:'복권 1장',icon:'Gift',line:'경험치가 걸린 복권이에요',price:150},
 reaction:{name:'리액션 뽑기',icon:'Shuffle',line:'내가 적어 둔 것 중 하나를 해요',price:300},
 title:{name:'칭호',icon:'Crown',line:'입장 인사에 이름과 같이 나와요',price:500},
 custom:{icon:'Sparkles',line:'DJ가 직접 해 줘요',price:500}
};
const groups=[['소리와 목소리',['voice','effect','entry']],['신청곡',['boost','song']],['뽑기',['lotto','reaction']],['이름 꾸미기',['title']],['내가 적은 것',['custom']]];
const web=()=>document.documentElement.hasAttribute('data-web')||document.body.dataset.web==='1'||(!window.studioWindow&&location.pathname.startsWith('/bot/'));
const visible=it=>!!it&&Object.hasOwn(catalog,it.kind)&&(!web()||!groups[0][1].includes(it.kind));
const itemRows=o=>Array.isArray(o.pointShop.items)?o.pointShop.items:[];
const nameOf=it=>it.name||catalog[it.kind].name;
const describe=(o,it)=>it.kind==='voice'?`DJ 목소리를 ${o.voice?.seconds??30}초 바꿔요`:catalog[it.kind].line;
const offer=(o,it)=>o.pointState?.items?.find(row=>row.id===it.id);
function priceOf(o,it){
 const tab=catalog[it.kind].tab;
 if(!tab&&it.kind!=='boost')return it.price;
 const state=offer(o,it);
 if(state?.price!=null)return state.price;
 if(!tab)return o.songs?.boostPrice??100;
 const prices=(o.sounds?.[tab]||[]).filter(r=>r.enabled!==false).map(r=>r.price);
 return prices.length?Math.min(...prices):tab==='effects'?50:200;
}
function newItem(kind){
 const id=crypto.randomUUID?.()??'p-'+crypto.getRandomValues(new Uint32Array(2)).join('-');
 const item={id,kind,enabled:true},price=catalog[kind].price;
 if(price)item.price=price;
 if(kind==='lotto')item.perDay=0;
 if(kind==='title')item.titles=[];
 return item;
}
const priceField=it=>stepper('','값',it.price,{min:1,max:1000000,step:10,unit:'포인트',run:'price'});
// −와 +는 여러 칸씩 움직여도 숫자는 1 단위로 적을 수 있어요.
function allowWholeNumbers(box){
 for(const field of box.querySelectorAll('.stgStep input'))field.step='1';
}
const titles=it=>`<label class="psTitles"><b>칭호를 한 줄에 하나씩 적어요</b><textarea data-set="titles" rows="3" placeholder="예) 아침 요정">${esc((it.titles||[]).join('\n'))}</textarea></label>`;
const link=kind=>button(kind==='boost'?'신청곡에서 값 정하기':'소리마다 값 정하기',{run:'link:'+kind,kind:'soft psLink'});
function navigate(kit,kind){
 if(kind==='boost')kit.go('play','songs');
 else kit.go('bot','effects:'+catalog[kind].tab);
}
function valueOf(input){
 const key=input.dataset.set;
 input.setCustomValidity('');
 if(key==='titles'){
  const rows=input.value.split('\n').map(t=>t.trim()).filter(Boolean);
  if(rows.length>30)input.setCustomValidity('칭호는 30개까지 적을 수 있어요.');
  else if(rows.some(t=>t.length>20||/[{}]/.test(t)))input.setCustomValidity('칭호는 중괄호 없이 20자까지 적어 주세요.');
  else if(new Set(rows).size!==rows.length)input.setCustomValidity('같은 칭호는 한 번만 적어 주세요.');
  return rows;
 }
 const n=input.valueAsNumber;
 if(!Number.isInteger(n)||n<+input.min||n>+input.max)input.setCustomValidity(`${num(input.min)}부터 ${num(input.max)}까지 숫자로 적어 주세요.`);
 return n;
}

function editor(o,it){
 const {kind}=it;
 let fields=catalog[kind].price?priceField(it):link(kind);
 if(kind==='voice'){
  fields+=stepper('','바뀌는 시간',o.voice?.seconds??30,{min:5,max:600,step:5,unit:'초',run:'seconds'})
   +stepper('','다음 사람까지 쉬기',o.voice?.cooldownSec??60,{max:3600,step:10,unit:'초',run:'cooldownSec'});
 }
 if(kind==='lotto'){
  const limited=(it.perDay??0)>0;
  fields+=`<div class="psLimit"><b>하루에 살 수 있는 장수</b>${choose('limit',limited?'yes':'no',[['no','제한 없음'],['yes','장수 정하기']],'복권 하루 제한')}</div>`;
  if(limited)fields+=stepper('','하루에 한 사람당',it.perDay,{min:1,max:1000,unit:'장',run:'perDay'});
 }
 if(kind==='title')fields+=titles(it);
 return `<div class="edit">${fields}</div>`;
}
const sw=(id,label,on)=>`<label class="sw"><input type="checkbox" role="switch" data-sell="${id}" aria-label="${esc(label)}"${on?' checked':''}><i></i></label>`;
function board(o,rows,editing){
 const open=!!o.pointShop.enabled;
 const dishes=rows.map(({it,why,number,price})=>{
  const {id,kind}=it,name=nameOf(it),active=id===editing,on=it.enabled!==false;
  return `<li data-id="${id}" data-kind="${kind}" class="dish${number?'':' off'}${active?' open':''}">
   <div class="dishLine"><span class="no">${number||'·'}</span>
    <button type="button" class="dishName" data-do="edit:${id}" aria-expanded="${active}">
     <span class="ic">${ico(catalog[kind].icon)}</span><b>${esc(name)}</b><small>${esc(describe(o,it))}</small><i class="dots"></i>
     <strong>${num(price)}<em>포인트${catalog[kind].tab?'부터':''}</em></strong>
    </button>${sw(id,name+' 팔기',on)}
   </div>${why?`<div class="psWhy">${esc(why)}</div>`:''}${active?editor(o,it):''}</li>`;
 }).join('');
 return `<div class="frame"><div class="slate">
  <header><h2>포인트 상점</h2><span class="rules"></span><b>상점 열기</b>${sw('','상점 열기',open)}</header>
  ${dishes?`<ol class="dishes">${dishes}</ol>`:'<p class="psEmpty">청취자가 포인트로 살 수 있는 걸 넣어 보세요.</p>'}
  <footer>${button('+ 내가 해 줄 것 넣기',{run:'pick',kind:'addMenu'})}</footer>
 </div><div class="ledge" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
}

// 실제 !포인트와 같이 채팅 한 번에 185자까지 보여 줘요.
function chatList(rows,have){
 const top=`💎 먼치님의 포인트\n💰 ${num(have)}포인트\n\n🛒 포인트 상점`,foot='👉 !포인트 번호 → 사기';
 const lines=rows.map(({it,price,number,from})=>`${number}. ${nameOf(it)} ${num(price)}${from?'부터':''}`);
 const all=[top,...lines,foot].join('\n');
 if(all.length<=185)return all;
 const room=185-(top+' 99/99\n👉 !포인트 99쪽 → 더 보기\n'+foot).length-1;
 const pages=[''];
 for(const line of lines){
  const last=pages.length-1;
  if(pages[last].length+line.length+1>room)pages.push(line);
  else pages[last]+=(pages[last]?'\n':'')+line;
 }
 return `${top} 1/${pages.length}\n${pages[0]}\n👉 !포인트 2쪽 → 더 보기\n${foot}`;
}
function preview(o,rows){
 const say=(who,line)=>`<div class="psSay${who?' me':''}"><b>${who||'먼치킨'}</b><div>${esc(line)}</div></div>`;
 const list=rows.filter(r=>r.number),first=list[0];
 const why=!o.pointShop.enabled?'상점을 열면 채팅에 나올 모습을 볼 수 있어요.':o.pointState?.bank===false?'통장을 켜면 포인트로 살 수 있어요.':!first?'파는 게 있으면 여기에 보여요.':'';
 if(why)return pane('청취자는 이렇게 써요',`<p>${why}</p>`);
 const {it,price}=first,have=Math.max(1240,price),used=`\n💸 ${num(price)}포인트 사용\n💎 남은 포인트 ${num(have-price)}`;
 const reply={
  voice:'🎙 먼치님, 어떤 목소리로 바꿀까요?\n🤖 !로봇 👿 !범죄자 👱 !남자 …\n⏳ 2분 안에 골라 주세요\n💎 안 고르면 포인트를 돌려줘요',
  boost:'🎵 먼치님 신청곡을 앞당겼어요'+used,
  song:`🎵 먼치님, 한 곡 더 신청할 수 있어요\n👉 ${o.songs?.cmd||'!신청곡'} 가수-제목`+used,
  lotto:'🎟 먼치님 복권 1장을 받았어요'+used,
  title:`🏷 어떤 칭호를 달까요?\n${(it.titles||[]).map((t,i)=>(i+1)+'. '+t).join('\n')}\n👉 !포인트 ${first.number} 번호 → 달기`,
  reaction:'🎲 먼치님이 뽑은 리액션\n손 하트 해 주기'+used,
  effect:'🔊 효과음을 골라 주세요',entry:'🔔 입장 효과음을 골라 주세요',
  custom:'🎁 먼치님이 샀어요\n'+nameOf(it)+used
 }[it.kind];
 return pane('청취자는 이렇게 써요',say('먼치','!포인트')+say('',chatList(list,have))+say('먼치','!포인트 '+first.number)+say('',reply)
  +say('달토끼','!포인트 '+first.number)+say('',`💎 포인트가 부족해요\n가진 포인트 ${Math.min(40,price-1)}\n필요한 포인트 ${num(price)}`));
}

function orders(o,busy){
 const {todo=[],waiting=0}=o.pointState||{};
 const rows=todo.map(r=>{
  const action=(text,op,kind='soft')=>button(text,{kind,run:op+':'+r.id,disabled:busy});
  const controls=r.back?'<b>포인트를 돌려줬어요</b>':r.kind==='song'&&r.done?'<b>신청했어요</b>':
   r.done?action('되돌리기','undo'):action('포인트 돌려주기','back')+(r.kind==='song'?'':action('해 줬어요','done','primary'));
  return `<article><div><b>${esc(r.text)}</b><small>${esc(r.nickname)} · ${num(r.price)}포인트</small></div><div class="psActions">${controls}</div></article>`;
 }).join('');
 const info=o.pointError?`<p role="alert">${esc(o.pointError)} ${button('다시 불러오기',{run:'retry'})}</p>`:
  !o.pointState?'<p>불러오고 있어요.</p>':waiting?`<p>${num(waiting)}건을 확인하고 있어요.</p>`:!rows?'<p>아직 산 게 없어요.</p>':'';
 return pane('산 것',info+rows);
}

// 웹에서 보이지 않는 물건은 원래 설정 그대로, 같은 자리에 두어요.
// 숨은 물건 앞에서 뺀 줄은 끈 채로 남겨서 뒤쪽의 자리가 바뀌지 않아요.
function combine(original,chosen){
 const last=original.findLastIndex(it=>!visible(it));
 if(last<0)return chosen;
 const kept=new Map(chosen.map(it=>[it.id,it]));
 const prefix=original.slice(0,last+1).map(it=>{
  if(!visible(it))return it;
  const row=kept.get(it.id);
  kept.delete(it.id);
  return row||{...it,enabled:false};
 });
 return prefix.concat([...kept.values()]);
}

function picker(kit,save){
 const o=kit.options,base=itemRows(o);
 // 후보도 원래의 순서대로 두고, 새로 고르는 것만 뒤에 붙여요.
 const draft=base.filter(visible).map(it=>({...it}));
 const selected=new Set(draft.filter(it=>it.enabled!==false).map(it=>it.id));
 for(const kind of Object.keys(catalog)){
  if(kind!=='custom'&&visible({kind})&&!draft.some(it=>it.kind===kind))draft.push(newItem(kind));
 }
 const dialog=kit.dialog('넣을 것 고르기',`<div class="psScroll">
  <div class="psOwn"><h3>직접 적기</h3><div>
   <input aria-label="직접 적을 이름" maxlength="40" placeholder="예) 성대모사 해 주기">
   <input aria-label="직접 적을 값" type="number" min="1" max="1000000" inputmode="numeric" placeholder="값(포인트)" value="500">
   ${button('넣기',{run:'own',kind:'primary'})}
  </div></div><div class="psGroups"></div></div>
  <footer><b aria-live="polite"></b>${button('상점에 넣기',{run:'apply',kind:'primary'})}</footer>`,'stg-pointPick');
 const list=dialog.querySelector('.psGroups'),count=dialog.querySelector('footer b');
 const [name,cost]=dialog.querySelectorAll('.psOwn input');
 function card(it){
  const {kind,id}=it,on=selected.has(id),p=num(priceOf(o,it))+'포인트'+(catalog[kind].tab?'부터':'');
  const value=!on?`<div class="psSuggest">${p}</div>`:catalog[kind].price?priceField(it):
   `<div class="psLinked"><b>${p}</b>${link(kind)}</div>`;
  return `<div class="psCard" data-id="${id}" data-kind="${kind}">
   <button type="button" data-do="select:${id}" aria-pressed="${on}" class="psHit">
    ${ico(catalog[kind].icon)}<span><b>${esc(nameOf(it))}</b><small>${esc(describe(o,it))}</small></span><i aria-hidden="true">${on?ico('Check'):''}</i>
   </button>${value}${on&&kind==='title'?titles(it):''}</div>`;
 }
 function draw(){
  list.innerHTML=groups.map(([label,kinds])=>{
   const cards=kinds.flatMap(k=>draft.filter(it=>it.kind===k)).map(card).join('');
   return cards?`<section><h3>${label}</h3><div class="psGrid">${cards}</div></section>`:'';
  }).join('');
  allowWholeNumbers(list);
  count.textContent=num(selected.size)+'개 골랐어요';
 }
 function read(){
  for(const input of list.querySelectorAll('[data-set]')){
   const value=valueOf(input);
   if(input.validity.customError){input.reportValidity();return false;}
   draft.find(it=>it.id===input.closest('[data-id]').dataset.id)[input.dataset.set]=value;
  }
  return true;
 }
 function apply(){
  if(!read())return false;
  const chosen=draft.filter(it=>selected.has(it.id)||it.enabled===false);
  const items=combine(base,chosen);
  if(items.length>30){kit.notify('상점에는 30개까지 넣을 수 있어요.');return false;}
  if(JSON.stringify(base)!==JSON.stringify(items))save(items);
  dialog.close();
  return true;
 }
 dialog.addEventListener('input',e=>e.target.setCustomValidity(''));
 wire(dialog,kit,{
  select(id){
   if(!read())return;
   const it=draft.find(it=>it.id===id);
   if(selected.has(id))selected.delete(id);
   else{selected.add(id);it.enabled=true;}
   draw();
   list.querySelector(`[data-do="select:${id}"]`).focus({preventScroll:true});
  },
  own(){
   if(!name.value.trim()){name.setCustomValidity('이름을 적어 주세요.');name.reportValidity();return;}
   if(!cost.value||!cost.checkValidity()){cost.setCustomValidity('1부터 1,000,000까지 숫자로 적어 주세요.');cost.reportValidity();return;}
   if(!read())return;
   const it={...newItem('custom'),name:name.value.trim(),price:cost.valueAsNumber};
   draft.push(it);selected.add(it.id);draw();
   name.value='';cost.value='500';
   const hit=list.querySelector(`[data-do="select:${it.id}"]`);
   hit.focus({preventScroll:true});hit.closest('.psCard').scrollIntoView({block:'nearest'});
  },
  apply,
  async link(kind){
   if(!read())return;
   if(await kit.ask('값을 정하러 갈까요?','고른 것을 상점에 넣고 이동해요.','넣고 이동하기')&&kit.alive()&&apply())navigate(kit,kind);
  }
 });
 draw();
 return dialog;
}

export function mountPointShop(box,kit){
 const o=kit.options;
 let editing=null,busy=false,dialog;
 box.className='stg-pointshop';
 box.innerHTML='<div class="psLayout"><div><div class="psBoard"></div><div class="psOrders"></div></div><aside></aside></div>';
 const wall=box.querySelector('.psBoard'),chat=box.querySelector('aside'),purchases=box.querySelector('.psOrders');
 const items=()=>itemRows(o);
 function update(force=false,redraw=false){
  if(force){editing=null;dialog?.close();}
  let n=0;
  // 번호는 켜 둔 차례 그대로예요. 이 기기에서 못 파는 것도 번호를 차지해서 PC와 모바일의 번호가 같아요(pointshop.mjs items()).
  const rows=items().map(it=>{
   const no=it?.enabled!==false?++n:0;
   if(!visible(it))return null;
   const {why,from}=offer(o,it)||{};
   return {it,why,from,number:why?0:no,price:priceOf(o,it)};
  }).filter(Boolean);
  const active=wall.querySelector('[data-sell]:focus');
  if(paint(wall,board(o,rows,editing),force||redraw||!!active)){
   allowWholeNumbers(wall);
   if(active)wall.querySelector(`[data-sell="${active.dataset.sell}"]`)?.focus({preventScroll:true});
  }
  paint(chat,preview(o,rows));
  paint(purchases,orders(o,busy),force);
 }
 function save(list){
  kit.change('@pointShopSettings.items',list);
  update();
 }
 function change(id,key,value){
  save(items().map(it=>it?.id===id?{...it,[key]:value}:it));
 }
 async function order(id,action){
  const row=o.pointState?.todo?.find(r=>r.id===id);
  if(busy||!row||row.back)return;
  busy=true;
  paint(purchases,orders(o,true),true);
  try{
   if(action==='back'&&!await kit.ask('포인트를 돌려줄까요?',`${row.nickname}님에게 ${num(row.price)}포인트를 돌려줘요.`,'돌려주기'))return;
   if(!kit.alive())return;
   const state=action==='back'?await kit.call('f/pointshop/back',{id}):await kit.call('f/pointshop/todo',{id,done:action==='done'});
   if(kit.alive()){o.pointState=state;o.pointError='';}
  }finally{busy=false;if(kit.alive())update();}
 }
 wire(box,kit,{
  edit(id){editing=editing===id?null:id;update(false,true);},
  pick(){dialog=picker(kit,list=>{editing=null;save(list);});},
  link:kind=>navigate(kit,kind),
  limit:value=>change(editing,'perDay',value==='yes'?1:0),
  done:id=>order(id,'done'),undo:id=>order(id,'undo'),back:id=>order(id,'back'),retry:()=>o.readPoints()
 });
 wall.addEventListener('change',e=>{
  const input=e.target,{sell,set}=input.dataset;
  if(sell!==undefined){
   if(sell)kit.change('@pointShopSettings.items',items().map(it=>it?.id===sell?{...it,enabled:input.checked}:it));
   else kit.change('@pointShopSettings.enabled',input.checked);
   update(false,true);
   return;
  }
  if(!set)return;
  const value=valueOf(input);
  if(input.validity.customError){
   kit.notify(input.validationMessage);input.value=input.defaultValue;input.setCustomValidity('');return;
  }
  if(set==='seconds'||set==='cooldownSec'){kit.change('@voiceSettings.'+set,value);update();}
  else change(editing,set,value);
 });
 wall.addEventListener('focusout',()=>{if(kit.alive())queueMicrotask(()=>update());});
 return {update,dispose(){dialog?.close();}};
}
