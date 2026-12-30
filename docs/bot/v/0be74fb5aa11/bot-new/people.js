import {nyangOpen} from '../season-kind.js';
import {btn,esc,fmt,icon,selected,friendly} from './ui.js';
import {focusStore,matchTags,starButton} from '../focused-chat.js';
import {cardStar,inlineErase} from '../people-ui.js';
import {openGiveMenu} from '../give-menu.js';

const who=r=>'<span class="uFace">'+esc(Array.from(r.nickname||r.tag)[0])+'</span>';
const small=r=>[r.actualTag||r.tag,r.subscriber?.plan?'구독 '+r.subscriber.plan+'단계':r.present?'듣는 중':''].filter(Boolean).map(esc).join('　·　');
const num=(v,u)=>v==null?'—':fmt(v)+'<small> '+u+'</small>';
const metric=(name,n,u)=>'<div class="panel"><small>'+name+'</small><strong>'+num(n,u)+'</strong></div>';
const row=(name,html)=>'<div class="between uRow"><span>'+name+'</span><span>'+html+'</span></div>';
const marked=r=>matchTags(focusStore().marks(),{tag:r.actualTag||r.tag,aka:[r.tag]}).length>0;
export function filterPeople(rows,filter,favorite=marked){
 return rows.filter(r=>!filter||(filter===1?r.present:filter===2?favorite(r):r.subscriber?.plan));
}
export const memoKey=(account,tag)=>account&&tag?'jun.bot.memo.'+account+'.'+tag:null;
export const batch=(picks,amount,memo)=>[...picks.keys()].map(id=>({id,amount,memo,mode:'add'}));

export async function mountPeople(ctx){
 const {view,host,navigate,api,toast,tools,editBalance,isCurrent,renderRecordLinks,kind}=ctx;
 const $=q=>view.querySelector(q),picks=new Map();
 const light=document.createElement('div');
 light.className='crowdForm pp-scope';host.host.append(light);
 let total=0,offset=0,waiting=false,owner=statusOwner(ctx),rows=[],filter=0,card,pet,mode='card',request=0,seq=0,account,stop,timer,guard;
 view.innerHTML='<div class="grow uGrid"><section class="panel col uList"><div class="field row">'+icon('Search')+'<input class="grow" type="search" id="peopleQ" placeholder="닉네임이나 청취자 번호로 찾기" aria-label="청취자 찾기"></div><div class="choices"></div><div class="col grow" id="peopleRows"></div><div class="between" id="peopleFoot"></div></section><section class="panel uBody" id="personBody"></section></div>';
 const body=$('#personBody');
 const sameOwner=()=>isCurrent()&&owner===statusOwner(ctx);
 const chosen=tag=>sameOwner()&&!waiting&&card?.tag===tag&&filterPeople(rows,filter).some(r=>r.tag===tag);
 const actionKind=['profile','money','missing','erase'].includes(kind)?kind:null;
 let requested=actionKind;
 function invalidate(){
  ++seq;card=null;pet=null;rows=[];total=0;waiting=true;
  if(mode!=='bulk'){reset('card');body.textContent='청취자 목록을 불러오고 있어요.';}
  else{paintPicks();list();}
 }
 const firstList=()=>!filter&&!offset&&!total&&!$('#peopleQ').value.trim();
 function list(){
  $('.choices').innerHTML=['전체','듣는 중','단골','구독자'].map((s,j)=>selected('filter:'+j,s,filter===j)).join('');
  const bulk=mode==='bulk',visible=filterPeople(rows,filter);
  $('#peopleRows').innerHTML=visible.map(r=>btn('person:'+r.tag,who(r)+'<b class="grow">'+esc(r.nickname)+'</b>'+
   (bulk?icon(picks.has(r.tag)?'Check':'Circle'):(marked(r)?'<span class="accent">★</span>':'')+'<small>'+small(r)+'</small>'),'','row uPerson '+((bulk?picks.has(r.tag):r.tag===card?.tag)?'soft':''))
  ).join('')||(waiting?'<small>검색 중이에요.</small>':firstList()?'<small>아직 청취자 기록이 없어요.</small>':'<small>일치하는 청취자가 없어요.</small>');
  if(!waiting&&(offset||total>visible.length))$('#peopleRows').insertAdjacentHTML('beforeend','<div class="row wrap">'+
   (offset?btn('prev','이전','','plain'):'')+'<small>'+fmt(offset+1)+'–'+fmt(offset+visible.length)+' / '+fmt(total)+'</small>'+
   (offset+rows.length<total?btn('more','더 보기','','plain'):'')+'</div>');
  $('#peopleFoot').innerHTML=bulk?btn('all','현재 '+fmt(visible.length)+'명 선택','List','plain',visible.length?'':'disabled')+btn('back','취소','','plain'):
   btn('bulk','여러 명에게 지급','Users','plain')+btn('requests','삭제 요청 '+fmt(guard?.requests?.length),'','plain');
 }
 async function search(next=0){
  const n=++request;clearTimeout(timer);offset=next;invalidate();
  try{
   const params=new URLSearchParams({plans:'1',q:$('#peopleQ').value,offset:String(offset),view:['','present','favorite','subscriber'][filter]});
   if(filter===2)params.set('marks',focusStore().marks().tags.join(','));
   const data=await api('f/people/list?'+params);
   if(n!==request||!isCurrent())return;
   if(!sameOwner())throw Error('방송 계정이 바뀌었어요. 청취자 메뉴를 다시 열어 주세요.');
   waiting=false;rows=data.rows;total=data.total??rows.length;
   if(offset>=total&&offset)return await search(Math.max(0,Math.floor((total-1)/100)*100));
   if(mode==='bulk'){list();paintPicks();}else draw();
   $('#peopleRows').scrollTop=0;
  }catch(e){if(n===request&&isCurrent()){waiting=false;list();toast(friendly(e,'청취자 목록을 읽지 못했어요.','[다시 시도]를 눌러 주세요.'));if(mode!=='bulk')body.innerHTML='<p>목록을 읽지 못했어요.</p>'+btn('retry','다시 시도');else $('#peopleRows').innerHTML=btn('retry','목록 다시 읽기');}}
 }
 function reset(next){
  stop?.();stop=null;mode=next;
  $('#peopleQ').disabled=next==='profile';
  $('.choices').inert=next==='profile';light.replaceChildren();body.scrollTop=0;
  body.innerHTML='';list();
 }
 function header(label){
  return '<div class="between"><h2>'+label+'</h2>'+btn('back','돌아가기','ChevronLeft','plain')+'</div>';
 }
 const identity=()=>'<div class="row uWho">'+who(card)+'<div class="grow"><div class="row"><h1>'+esc(card.nickname)+'</h1><span id="star"></span></div><small>'+small(card)+(card.activity?'　·　Lv. '+fmt(card.activity.level):'')+'</small></div>'+
  (mode==='card'?btn('money','스푼 지급·잔액 수정','PencilLine','primary'):'')+'</div>';
 const memo=()=>{try{return account?localStorage.getItem(memoKey(account,card.tag))||'':'';}catch{return '';}};
 function draw(){
  reset('card');
  if(!card){body.innerHTML='<p role="status">'+(rows.length?'목록에서 청취자를 직접 선택해 주세요.':waiting?'청취자 목록을 불러오고 있어요.':firstList()?'방송에 청취자가 들어오면 이곳에서 이름과 기록을 볼 수 있어요.':'검색어나 필터를 바꿔 보세요.')+'</p>'+btn('links','옛 기록 합치기','Link','plain');return;}
  const {bank,activity:a,thisLive:l}=card;
  body.innerHTML=identity()+'<div class="uMetrics">'+metric('통장 잔액',bank?.points,'스푼')+metric('포인트',bank?bank.rewardPoints||0:null,'점')+(nyangOpen()?metric('냥',pet?.nyang,'냥'):'')+
   metric('몬스터',pet?.count,'마리')+metric('복권',a?.lotto,'장')+metric('경험치',a?.exp,'')+'</div>'+
   '<div class="row wrap">'+btn('ledger','거래 내역','History','plain')+btn('missing','빠진 후원 넣기','Plus','plain')+btn('give','포인트·복권 등 지급','Gift','plain')+'</div>'+
   '<div class="between uDivider"><h2>이번 방송</h2>'+btn('thanklist','후원 감사 목록','ChevronRight','plain')+'</div>'+
   row('후원',num(l?.spoon,'스푼'))+row('출석',a?a.attendedToday?'오늘 완료':'오늘 아직':'—')+row('채팅 · 하트',l?num(l.chat,'회')+'　·　'+num(l.like+l.paidHeart,'개'):'—')+
   '<div class="between uDivider"><h2>메모</h2>'+btn('profile','고치기','PencilLine','plain')+'</div><p class="uMemo">'+esc(memo()||'이 PC에 남긴 메모가 없어요.')+'</p>'+
   '<div class="between uBottom">'+btn('links','옛 기록 합치기','Link','plain')+(card.isDj?'':btn('erase','기록 지우기','Trash2','plain'))+'</div>';
  $('#star').append(starButton(cardStar(card),{onChange:()=>filter===2?void search(offset):list(),onError:toast}));
 }
 async function load(tag){
  if(waiting||!sameOwner()||!filterPeople(rows,filter).some(r=>r.tag===tag))return;
  card=null;pet=null;
  const n=++seq,q=encodeURIComponent(tag);
  reset('loading');body.textContent='기록을 불러오고 있어요.';
  try{
   const pets=api('f/kiugi/people?q='+q).catch(()=>null);
   const c=await api('f/people/card?tag='+q);
   if(n!==seq||!sameOwner())return;
   if(c.tag!==tag)throw Error('청취자 번호가 바뀌었어요. 다시 검색해 주세요.');
   card=c;draw();
   void pets.then(p=>{
    if(n!==seq||!chosen(tag)||mode!=='card')return;
    pet=p?.rows?.find(r=>r.tag===c.tag||c.actualTags?.includes(r.actualTag));
    if(pet){const values=$('.uMetrics').querySelectorAll('strong');if(values.length>5)values[2].innerHTML=num(pet.nyang,'냥');values[values.length-3].innerHTML=num(pet.count,'마리');}
   });
   if(requested){const next=requested;requested=null;await open(next);}
  }catch(e){if(n===seq&&isCurrent()){card=null;draw();toast(friendly(e,'청취자 카드를 열지 못했어요.'));}}
 }
 function amountInput(){
  return '<label class="uField">스푼<input type="number" min="1" max="1000000000" id="quantity" required></label>';
 }
 async function open(action){
  ++seq;
  if(action==='back'){picks.clear();draw();return;}
  if(action==='requests')return navigate('people',{classic:true});
  if(action==='bulk'){
   card=null;pet=null;requested=null;
   reset('bulk');body.innerHTML=header('여러 명에게 지급')+'<div id="pickNames"></div>'+amountInput()+'<label class="uField">거래 메모<input id="note" maxlength="100"></label><p>통장에 넣을 금액을 한 사람씩 확인하고 저장해요.</p>'+btn('queue','한 명씩 확인하기','Check','primary');
   return paintPicks();
  }
  if(action==='links'){
   reset('links');body.innerHTML=header('옛 기록 합치기')+'<p>같은 청취자의 예전 기록과 지금 기록을 합쳐요. 두 청취자 번호와 수량을 먼저 확인해 주세요.</p><slot></slot>';
   const visit=seq,current=()=>isCurrent()&&mode==='links'&&seq===visit;
   const off=await renderRecordLinks({root:light,api,escape:esc,head:()=>'',toast,isCurrent:current,tab:card?.link.request?'requests':'helper',filter:card?.nickname||''});
   if(current())stop=off;else off?.();return;
  }
  if(!card||!chosen(card.tag))return;
  const {tag,nickname}=card;
  if(action==='erase'){
   reset(action);
   body.innerHTML=header('기록 지우기')+identity()+'<slot></slot>';
   inlineErase(light,{api,toast,card,status:guard,onCancel:draw,onChange:r=>{
    if(!r.ok)return;
    if(account)try{localStorage.removeItem(memoKey(account,tag));}catch{}
    if(!isCurrent())return;
    if(card?.tag===tag){card=null;draw();}
    void search();
   }});
   return;
  }
  if(action==='ledger')return tools.show('ledger',tag);
  if(action==='thanklist')return navigate(action);
  if(action==='give'){
   const actual=card.actualTags.find(t=>/^jl-\d+$/.test(t))||tag;
   return openGiveMenu({api,toast,valid:id=>chosen(tag)&&id===actual,row:{nickname,tag:actual},openCard:()=>window.junApp.openCard(tag)});
  }
  if(action==='profile'){
   if(!account)return toast('방송 계정을 확인한 뒤 다시 열어 주세요.');
   reset(action);body.innerHTML=header('메모')+identity()+'<label class="col uNote">이 PC에 남길 메모<div class="field"><textarea rows="5" id="memo">'+esc(memo())+'</textarea></div></label>'+btn('saveMemo','저장','Check','primary');
   $('#memo').focus();return;
  }
  if(action==='saveMemo'){localStorage.setItem(memoKey(account,tag),$('#memo').value);ctx.setClean();draw();return;}
  if(action==='review')return navigate('bank',{kind:'balances'});
  if(action==='missing'){
   reset(action);body.innerHTML=header('빠진 후원 넣기')+identity()+btn('review','통장에 적립을 기다리는 후원 확인','ChevronRight','plain')+'<p>대기 목록과 거래 내역에 없는 후원만 DJ 채팅에서 아래 명령으로 넣어 주세요. 두 번 보내면 두 번 적립돼요. 잘못 넣은 것은 !후원지급 취소 로 되돌려요.</p>'+amountInput()+'<p id="manual"></p><div class="row">'+btn('copy','명령어 복사','Copy','primary')+btn('ledger','거래 내역','History','plain')+'</div>';return;
  }
  if(action==='copy'){
   if(!$('#quantity').reportValidity())return;
   await navigator.clipboard.writeText($('#manual').textContent);return toast('명령어를 복사했어요.');
  }
  if(action==='money'){
   reset(action);body.innerHTML=header('스푼 지급·잔액 수정')+identity()+'<slot></slot>'+btn('give','포인트·복권·룰렛권 지급','Gift','plain');
   if(!card.bank){light.textContent='아직 통장 기록이 없어요.';return;}
   light.innerHTML='<table><tbody></tbody></table>';
   editBalance({id:tag,nickname,balance:card.bank.points},null,{root:light.querySelector('tbody'),valid:id=>mode==='money'&&chosen(id),saving:on=>{host.host.toggleAttribute('data-bot-saving',on);view.inert=on;light.inert=on;},close:draw,done:()=>{if(isCurrent()&&mode==='money'&&card?.tag===tag)void load(tag);}});
  }
 }
 function paintPicks(){
  const box=$('#pickNames');
  box.innerHTML='<b>'+fmt(picks.size)+'명 선택</b><div class="row wrap">'+[...picks].map(([id,name])=>btn('unpick:'+id,esc(name)+' ('+esc(id)+')','X','soft','aria-label="'+esc(name)+' '+esc(id)+' 선택 해제"')).join('')+'</div>';
  $('[data-a=queue]').disabled=!picks.size||waiting;
 }
 view.oninput=e=>{
  if(e.target.id==='memo')ctx.changed();
  if(e.target.id==='peopleQ'){clearTimeout(timer);request++;offset=0;invalidate();timer=setTimeout(()=>void search(),180);}
  if(e.target.id==='quantity'&&mode==='missing')$('#manual').textContent='!후원지급 '+(card.actualTags.find(x=>/^jl-\d+$/.test(x))||card.tag)+' '+e.target.value;
 };
 view.onclick=async e=>{
  const a=e.target.closest('[data-a]')?.dataset.a;
  if(!a||host.host.hasAttribute('data-bot-saving'))return;
  try{
   if(!sameOwner())return toast('계정을 확인하고 청취자 메뉴를 다시 열어 주세요.');
   if(mode==='profile'&&(a.startsWith('filter:')||['prev','more','retry'].includes(a)))return;
   if(a.startsWith('filter:')){filter=Number(a.slice(7));return await search();}
   if(waiting)return;
   if(a==='retry'||a==='more'||a==='prev')return await search(a==='more'?offset+rows.length:a==='prev'?Math.max(0,offset-100):0);
   if(mode==='bulk'&&a.startsWith('unpick:')){picks.delete(a.slice(7));list();paintPicks();return;}
   if(a==='queue'){
    if(mode!=='bulk'||waiting)return;
    if(!picks.size)return toast('청취자를 골라 주세요.');
    if(!$('#quantity').reportValidity())return;
    return await window.junApp.editBalance(batch(picks,Number($('#quantity').value),$('#note').value));
   }
   if(a==='all'){for(const r of filterPeople(rows,filter))picks.set(r.tag,r.nickname);list();paintPicks();return;}
   if(mode==='profile'&&(a==='back'||a.startsWith('person:')||a==='bulk')){
    if(!await ctx.leaveGuard()||!isCurrent())return;
    ctx.setClean();
   }
   if(a.startsWith('person:')){
    const tag=a.slice(7);
    if(mode==='bulk'){
     if(picks.has(tag))picks.delete(tag);else picks.set(tag,rows.find(r=>r.tag===tag).nickname);
     list();paintPicks();return;
    }
    return await load(tag);
   }
   await open(a);
  }catch(err){toast(friendly(err));}
 };
 const cleanup=()=>{clearTimeout(timer);stop?.();};
 const [board,info]=await Promise.all([api('board'),api('f/guard/status').catch(()=>null),search()]);
 if(!isCurrent())return;
 account=board.scope?.accountId||statusOwner(ctx);guard=info;
 list();
 if(isCurrent()&&['bulk','requests','links'].includes(kind))await open(kind);
 return cleanup;
}
function statusOwner(ctx){return ctx.status()?.ownerId;}
