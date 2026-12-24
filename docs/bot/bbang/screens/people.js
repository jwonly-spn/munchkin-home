import {look,has} from '../look-name.js';
import {giftReviewList} from '../../gift-review-ui.js';
import {api} from '../api.js';
import {ico} from '../icons.js';
import {ask,dialog,esc,label,notify,toggle,shortNote} from '../ui/common.js';
import {newTier,sortTiers} from '../../bank-tiers.js';
import {scoresForm,num,area,field} from './people-scores.js';
import {mountSpoonRanks} from './spoon-ranks.js';
import {date,own,sorts,visit,filtersOf,hm,indexPeople,findPeople,joins,joinNote,key,match,mates,reasons} from './people-find.js';
export {indexPeople,findPeople,btn};
import {face,guestDetail,guestName,guestRows,guestsFor} from './people-guests.js';
import {excludePerson} from './people-exclude.js';
import {asksHtml,eraseDialog,findAsked,dropAsk,GUARD_ROUTES} from './people-erase.js';

const units=['포인트','통장 스푼','복권','애청지수'],suffix=[' P','스푼','장','점'];
const fields=['points','balance','lotto','total'];
const filters=['지금 듣는 중','전체','단골','오랜만'];
// 4번 ‘스푼 후원 순위’는 스푼이 주는 후원 순위예요(2026-12-21). 봇 점수 ‘순위’ 바로 옆에 보여요.
const tabs=['청취자 목록','순위','지급 기록','통장 설정','스푼 후원 순위'],tabOrder=[0,1,4,2,3];
const fmt=n=>Number.isFinite(n)?n.toLocaleString('ko-KR'):'—';
const names=p=>esc(p.nickname||p.tag||'청취자');
const title=p=>`${names(p)} <small>#${p.number}</small>`;
const recipient=p=>(p.nickname||'청취자')+' #'+p.number+(p.tag?' · @'+p.tag:'');
const btn=(op,text,style='soft',attr='')=>`<button type="button" class="${style}" data-do="${esc(op)}" ${attr}>${text}</button>`;
const linkBtn=p=>joins(p)?btn('link','옛 기록 합치기','soft','title="닉네임을 바꾸기 전 같은 사람의 기록을 한 사람으로 합쳐요."'):'';
const empty=text=>`<p class="pEmpty">${text}</p>`;
const search=hint=>`<label class="field row">${ico('Search')}<input type="search" placeholder="${hint}" aria-label="청취자 찾기"></label>`;
const SWITCHES=['ptAttendOn','ptAttendNotice','autoAttendEnabled','ptChatOn','ptLikeOn','ptStreakOn','lvUpLottoEnabled','autoRegisterChat'];
const buttons=(list,op,value)=>list.map((s,i)=>btn(op+':'+i,s,'',`aria-pressed="${value===i}"`)).join('');

const pendingGrants=new Map();
export function people(ctx){
 const {root,active}=ctx,account=ctx.state.bridge.account.id;
 const request=(action,body={})=>api('/api/live-records?action='+action+'&account='+account,body);
 const live=ctx.state.broadcast.state==='streaming';
 const $=s=>root.querySelector(s);
 let requestedGift=null;
 let data,rows=[],guests=[],byNumber,mode=0,filter=live?0:1,unit=0,sort='number',q='',selected,more=!!has.mobile,multi=false;
 let spoonRanks,busy=false,serial=0,fixedIds,livePage,managerChange,permissionChange,roomPeople=[],current=[],undo;
 const chosen=new Set();
 // 기록 삭제 요청(!기록삭제요청) — people-erase.js
 let asks=[];
 const guard=(route,body)=>api(GUARD_ROUTES[route]+'?people='+account,body);
 root.id='audience';
 const imageError=e=>{if(e.target.matches?.('#audience .avatar img,.pDialog .avatar img'))e.target.remove();};
 document.addEventListener('error',imageError,true);
 function install(value){
  data=value;
  const present=new Map(roomPeople.map(p=>[p.id,p]));
   const receipts=new Set((value.logs||[]).map(r=>r.receipt).filter(Boolean));
   for(const [key,request] of pendingGrants)if(receipts.has('studio:'+request.requestId))pendingGrants.delete(key);
  rows=indexPeople(value.rows);
  for(const p of rows){
   const guest=(p.ids||[p.id]).map(id=>present.get(id)).find(Boolean);
   p.present=!!guest;
   p.profileUrl=guest?.profileUrl||p.profileUrl;
   p.spoonManager=live?guest?.isManager:fixedIds?.has(p.id);
   p.presentId=guest?.id;
  }
  guests=guestRows(value.guests);
  byNumber=new Map([...rows,...guests].map(p=>[p.number,p]));
 }
 async function listeners(){
  let page=await api('/api/live-dashboard?kind=listeners'),list=page.rows.slice();
  const seen=new Set();
  while(active()&&page.next&&!seen.has(page.next)){
   seen.add(page.next);
   const next=await api('/api/live-dashboard?kind=listeners&cursor='+encodeURIComponent(page.next));
   if(page.token!==next.token)throw Error('방송이 바뀌었어요.');
   list.push(...next.rows);page=next;
  }
  if(page.accountId!==account||page.liveId!==ctx.state.broadcast.liveId)throw Error('방송이 바뀌었어요.');
  return {page,list};
 }
 own?.useRegulars(account);
 async function load(){
  const ticket=++serial;
  try{
   const present=live?await listeners():null;
   if(!active()||ticket!==serial)return;
   const [result,fixed,shield]=await Promise.all([request('directory'),live||!has.moderate?null:api('/api/managers',{}).catch(()=>null),guard('status').catch(()=>null)]);
   asks=Array.isArray(shield?.requests)?shield.requests:[];
   if(!active()||ticket!==serial)return;
   fixedIds=Array.isArray(fixed?.managers)?new Set(fixed.managers.map(m=>m.id)):undefined;
   livePage=present?.page;roomPeople=present?.list||[];
   install(result);render();return true;
  }catch(e){
   if(active()&&ticket===serial)root.innerHTML=empty(esc(e.message))+btn('reload','다시 불러오기');
  }
 }
 function render(){
  root.innerHTML=`<header class="between"><div><h1>청취자</h1><p>방문 기록을 보고 인사와 보상을 챙겨요.</p></div>
   <div class="row">${btn('managers',ico('Users')+'매니저')}${btn('multi',ico('Users')+(multi?'선택 끝내기':'여러 명 선택'))}</div></header>
   <div class="between pTabs"><div class="row">${tabOrder.map(i=>btn('mode:'+i,tabs[i],'',`aria-pressed="${mode===i}"`)).join('')}${btn('tools',ico('ChevronDown')+'청취자 도구','plain')}</div>
   <div class="row">${undo?btn('undo','↶　되돌리기','plain'):''}${btn('reload',ico('Refresh13'),'plain icon','aria-label="새로고침"')}</div></div>
   ${mode===0?asksHtml(asks,btn):''}${mode===0?`<div class="pPair"><section class="pane pRail">${search('닉네임, 고유닉, 번호')}<div class="row pFilters">${buttons(filtersOf(data,filters),'filter',filter)}</div>
    <div class="pCountPeople" role="status"></div><div class="pList"></div></section><section class="pane pDetail"></section></div>`:
   mode===4?'<section class="pane pRanks pSpoon"></section>':mode===3?settings():`<section class="pane pRanks"><div class="between"><h2>${units[unit]} ${mode===1?'순위':'기록'}</h2>${search('청취자 검색')}</div>
   <div class="row pFilters">${buttons(units,'unit',unit)}</div><div class="pList"></div></section>`}`;
  spoonRanks?.dispose();spoonRanks=null;
  if(mode===4){spoonRanks=mountSpoonRanks($('.pSpoon'),{active,current:ctx.current});return;}
  if(mode===3){
   const wipe=$('#wipe'),vip=$('#useVip'),interest=$('#interest');
   let v=data.bank.preferredVip??data.bank.vipEnabled,i=data.bank.preferredInterest??data.bank.interestEnabled;
   wipe.onchange=()=>{
    if(wipe.checked&&!vip.disabled){v=vip.checked;i=interest.checked;}
    vip.disabled=interest.disabled=wipe.checked;
    vip.checked=!wipe.checked&&v;interest.checked=!wipe.checked&&i;
    vip.defaultChecked=v;interest.defaultChecked=i;
   };
   if(wipe.checked){vip.disabled=interest.disabled=true;}
   wipe.onchange();
   const target=$('#directUse');
   feature('direct',null,target).catch(e=>{if(active()&&target.isConnected)target.textContent=e.message;});
   return;
  }
  const input=$('input[type=search]');input.value=q;
  input.oninput=()=>{q=input.value;list();};
  list();
 }
 function logRow(r){
  const p=byNumber.get(r.number);
  const when=r.at?date(r.at)+' '+hm(r.at):'';
  if(r.field)return `<div class="row pLog">${face(p)}<div class="grow"><b>${title(p)}　${esc(r.reason)}</b><small>${when}</small></div><b>${fmt(r.before)} → ${fmt(r.after)}</b></div>`;
  return `<div class="row pLog">${face(p)}<div class="grow"><b>${title(p)}　${esc(r.reason||reasons[r.type]||'거래')}</b>
   <small>${when} ${Number.isFinite(r.after)?' · 잔액 '+(Number.isFinite(r.before)?fmt(r.before)+' → ':'')+fmt(r.after)+suffix[r.unit]:''}</small></div>${own?.tradeButton(r.tx)||''}
   <b class="accent">${r.amount>0?'+':''}${fmt(r.amount)}${suffix[r.unit]}</b></div>`;
 }
 function list(keep=false){
  const box=$('.pList'),top=keep?box.scrollTop:0;
  if(mode===2){
   const query=key(q);
   current=data.logs.filter(r=>r.unit===unit&&(match(byNumber.get(r.number),query)||key(r.reason).includes(query)));
  }else if(mode===1){
   const query=key(q);
   current=findPeople(rows,'',1,fields[unit]).map((p,i)=>({...p,rank:i+1})).filter(p=>match(p,query)).concat(guestsFor(guests,q,fields[unit]));
  }else{
   current=findPeople(rows,q,filter,sort);
   if(filter===1&&!multi&&requestedGift===null)current.push(...guestsFor(guests,q));
   $('.pCountPeople').textContent=filters[filter]+' '+fmt(current.length)+'명'+(multi?' · 선택 '+chosen.size+'명':'');
   if(!current.some(p=>p.number===selected))selected=current[0]?.number;
   detail();
  }
  let count=0;
  function append(){
   const slice=current.slice(count,count+60);
   count+=slice.length;
   box.insertAdjacentHTML('beforeend',slice.map(p=>{
    if(mode===2)return logRow(p);
    const right=multi?(chosen.has(p.number)?ico('CircleCheck'):'○'):`<small>${fmt(p[fields[mode?unit:0]])}${suffix[mode?unit:0]}</small>`;
    return btn('person:'+p.number,`${mode?'<small>'+(p.rank||'')+'</small>':''}${face(p)}<div class="grow"><b>${p.guest?guestName(p):title(p)}</b>
     ${p.tag?'<small class="personTag">@'+esc(p.tag)+'</small>':''}
     ${p.guest?'<small>들어오면 저절로 이어져요</small>':mode?'':'<small>'+(p.present?'지금 듣는 중':visit(data,'마지막 방문　'+date(p.last)))+'</small>'}</div>${right}${mode?ico('ChevronRight'):''}`,'pPerson',
     mode?'':`aria-pressed="${multi?chosen.has(p.number):selected===p.number}"`);
   }).join(''));
  }
  const limited=mode===0&&filter!==1;
  box.innerHTML=current.length?'':empty(key(q)?'검색 결과가 없어요.':limited?'이 조건에 맞는 청취자가 없어요.':mode===2?'아직 지급 기록이 없어요.':'아직 방문한 청취자가 없어요.')+
   (limited?btn('broaden','전체에서 찾기'):key(q)?btn('resetQuery','검색 지우기'):'');
  do{append();}while(count<current.length&&box.scrollHeight<top+box.clientHeight+100);
  box.scrollTop=top;
  box.onscroll=()=>{if(count<current.length&&box.scrollTop+box.clientHeight>box.scrollHeight-200)append();};
 }
 function detail(){
  const panel=$('.pDetail'),p=byNumber.get(selected);
  if(requestedGift!==null){
   panel.innerHTML='<h2 data-gift="'+requestedGift+'">'+(requestedGift===3?'룰렛권':units[requestedGift])+' 주기</h2>'+empty('왼쪽에서 받을 사람을 골라 주세요.');
   return;
  }
  if(multi){
   panel.innerHTML=`<h2>함께 주기　<small>${chosen.size}명 선택</small></h2><div class="row pWrap">${[...chosen].map(n=>btn('person:'+n,esc(recipient(byNumber.get(n)))+ico('X'),'','aria-label="'+esc(recipient(byNumber.get(n)))+' 선택 해제"')).join('')||empty('왼쪽에서 받을 사람을 골라 주세요.')}</div>
    <div class="row pFilters">${buttons(units.slice(0,3),'unit',unit)}</div>${btn('batch','수량 확인','primary',chosen.size?'':'disabled')}${own?btn('eraseMany','기록 지우기','plain',chosen.size?'':'disabled'):''}`;
   return;
  }
  if(!p){
   panel.innerHTML=`<div class="pGuide"><img src="${look.art.face}" width="54" height="54" alt="">
     <h2>${rows.length?'청취자를 선택해 주세요':'첫 방문을 기다리고 있어요'}</h2>
     <p>${rows.length?'왼쪽에서 이름을 고르면 잔액과 최근 기록이 보여요.':'청취자가 방문하면 포인트와 통장 내역을 여기서 볼 수 있어요.'}</p></div>`;
   return;
  }
  if(p.guest){panel.innerHTML=guestDetail(p);return;}
  const history=data.logs.filter(r=>r.number===p.number);
  panel.innerHTML=`<div class="row pHead">${face(p)}<div class="grow"><h2>${title(p)}${[1,2,3].includes(p.plan)?'<small>　구독 '+p.plan+'단계</small>':''}</h2>
    ${p.tag||has.air?'<small>고유닉　'+(p.tag?'@'+esc(p.tag):'—')+'</small>':''}${visit(data,`<small>${p.first?date(p.first)+'부터　방문 '+fmt(p.days)+'회':'방문 기록 없음'}</small>`)}</div>
    ${visit(data,`<small>마지막 방문　${date(p.last)}</small>`)}</div>
   <div class="pWallet" role="group" aria-label="항목별 내역">${units.map((text,i)=>btn('ledger:'+i,
     '<small>'+text+ico('ChevronRight')+'</small><strong>'+fmt(p[fields[i]])+suffix[i]+'</strong>','walletEntry',
     'aria-label="'+text+' '+fmt(p[fields[i]])+suffix[i]+' 내역 보기"')).join('')}</div>
   ${p.editable?`<div class="row pWrap">${btn('pay:0',ico('Gift')+'포인트 주기','primary')}${btn('note',ico('NotebookPen')+'메모')}${btn('greet',ico('Enter')+'지정 인사 '+label('PLUS'))}${own?own.regularButton(p,btn):''}</div>`:''}
   <div class="pNote"><h3>메모</h3><p>${esc(p.note||'남긴 메모가 없어요.')}</p></div>
   ${btn('more',ico('ChevronDown')+(more?'접기':'더 보기'),'plain',`aria-expanded="${more}"`)}
   ${more?`<div class="pExtra"><h3>통장 등급　${esc(p.grade)}　·　Lv.${p.level}</h3>
    <div class="row pWrap">${p.editable?btn('profile','기록 · 등급 수정')+btn('pay:1','통장 스푼 주기')+btn('pay:2','복권 주기')+btn('roulette','룰렛권 지급 · 회수')+btn('pay:3','애청지수 더하기')+btn('balance','통장 잔액 수정')+btn('clear','잔액 초기화')+linkBtn(p)+(p.unlink?btn('unlink',names(p)+'님과 합친 기록 풀기','soft','title="합친 기록을 다시 따로 나눠요."'):'')+btn('benefits','구독자 혜택')+btn('gifts','선물 적립 확인')+btn('journal','지급 · 회수')+btn('xp','애청지수 내역')+(p.tag||has.air?btn('copy','고유닉 복사'):'')+btn('exclude','통계에서 빼기','soft','title="이 청취자를 방송 통계에서 빼거나 다시 넣어요."')+btn('erase','기록 지우기','soft eraseRecord'):''}${btn('managers','매니저')}</div>
    ${(p.accounts||[p]).map((a,i)=>`<div class="between"><span>봇 매니저　${p.accounts?.length>1?'@'+esc(a.tag)+' ':''}${a.manager?'지정됨':'미지정'}</span>${p.editable&&a.tag?btn(i?'appoint:'+a.id:'appoint',a.manager?'해제':'지정'):''}${!i?btn('delegate','권한 보기'):''}</div>`).join('')}
    ${has.moderate?`<div class="between"><span>스푼 매니저　${p.spoonManager==null?'미확인':p.spoonManager?'지정됨':'미지정'}</span>${btn('spoon','확인 · 변경')}</div>`:''}
    ${visit(data,`<small>최근 방문　${date(p.last)}　지난 방문　${date(p.previous)}</small>`)}
    ${p.history.map(h=>`<small>${esc(h.nickname)} ${h.tag?'@'+esc(h.tag):''}</small>`).join('')}</div>`:''}
   <h3>최근 기록</h3><div>${history.slice(0,30).map(logRow).join('')||empty('아직 기록이 없어요.')}</div>`;
 }
 function tier(t){
  return `<div class="pTier" data-id="${esc(t.id)}">${field('name','이름',t.name)}${field('emoji','그림',t.emoji)}
   ${field('threshold','시작 잔액',t.threshold,true)}${field('rate','이율 %',t.rate,true).replace('required','step="any" required')}
   <label class="switch"><input type="checkbox" aria-label="등급 사용" ${t.enabled?'checked':''}></label>
   ${btn('removeTier',ico('X'),'plain icon','aria-label="등급 빼기"')}</div>`;
 }
 function settings(){
  const cfg=data.bank,a=data.scores,sw=data.switches||{},tx=data.texts||{};
  return `<div class="pPair pSettings"><form class="pane" id="tiers"><h2>통장 설정</h2>
   ${toggle('useBank','통장 쓰기',cfg.enabled)}${toggle('wipe','당일 만료',cfg.dailyWipe)}${toggle('useVip','등급 표시',cfg.vipEnabled)}${toggle('interest','주간 이자',cfg.interestEnabled)}
   <h3>통장 등급</h3><small>시작 잔액을 넘으면 해당 등급의 주간 이율을 적용해요.</small>
   <div id="gradeRows">${cfg.tiers.map(tier).join('')}</div><div class="between">${btn('addTier',ico('Plus')+'등급 추가')}<button class="primary">저장</button></div></form>
   <div class="pCol"><div class="pane"><h2>청취자가 명령어로 직접 쓰기 ${label('PLUS')}</h2><section id="directUse"></section></div>
   ${scoresForm(a,sw,tx,data)}
   <button class="primary">저장</button><div class="row pWrap">${btn('bonus','통장 더 넣기')}${btn('gifts','선물 적립 확인')}</div></form></div></div>`;
 }
 function readTiers(){
  return [...root.querySelectorAll('.pTier')].map(row=>{
   const [name,emoji,threshold,rate,enabled]=row.querySelectorAll('input');
   return {id:row.dataset.id,name:name.value,emoji:emoji.value,threshold:+threshold.value,rate:+rate.value,enabled:enabled.checked};
  });
 }
 async function save(kind,body,p){
  const result=await request('editPerson',{generation:data.generation,liveId:data.liveId,kind,...body,
   ...(p?{number:p.number,id:p.id}:{})});
  if(active())install(result);
  return result;
 }
 async function run(work,box){
  if(busy)return;
  busy=true;
  try{await work();}
  catch(e){
   if(!active())return;
   const error=box?.open&&box.querySelector('[role=alert]');
   if(error)error.textContent=e.message;
   else notify(e.message);
  }finally{busy=false;}
 }
 root.onsubmit=e=>{
  e.preventDefault();
  const form=e.target;
  run(async()=>{
   if(form.id==='tiers')await save('tiers',{tiers:sortTiers(readTiers()),revision:data.bank.revision,
    enabled:$('#useBank').checked,dailyWipe:$('#wipe').checked,
    vipEnabled:$('#wipe').checked?$('#useVip').defaultChecked:$('#useVip').checked,
    interestEnabled:$('#wipe').checked?$('#interest').defaultChecked:$('#interest').checked});
   else{
    const named=[...form.querySelectorAll('[name]')],texts=Object.fromEntries(named.filter(e=>e.type!=='number'&&e.name!=='grantTags').map(e=>[e.name,e.value]));
    await save('scores',{scores:Object.fromEntries(named.filter(e=>e.type==='number').map(e=>[e.name,+e.value])),texts,grantTags:form.elements.grantTags.value,
     switches:Object.fromEntries(SWITCHES.map(k=>[k,$('#'+k).checked]))});
   }
   if(!active())return;
   if(form.id==='tiers')render();
   notify('저장했어요.');
  });
 };
 function formDialog(text,html,submit,work){
  const box=dialog(text,`<form>${html}<p role="alert"></p><div class="buttons row"><button class="primary">${submit}</button></div></form>`,'pDialog');
  const form=box.querySelector('form');
  form.onsubmit=e=>{
   e.preventDefault();
   run(async()=>{
    const values=Object.fromEntries(new FormData(form));
    if(await work(values,box)===false||!active())return;
    box.close();render();notify(box.warning||'저장했어요.');
   },box);
  };
  form.querySelector('input,textarea')?.focus();
  return box;
 }
 async function grant(p,unit,amount,mode,memo,gradeId){
  const key=JSON.stringify([account,data.generation,p.number,p.id,unit,amount,mode,memo,gradeId]);
  const body=pendingGrants.get(key)||{unit,amount,mode,memo,gradeId,requestId:crypto.randomUUID(),expected:p.balance};
  pendingGrants.set(key,body);
  try{
   const result=await save('grant',body,p);
   pendingGrants.delete(key);
   return result.warning;
  }catch(e){
   if(e.code==='BALANCE_CHANGED')pendingGrants.delete(key);
   throw e;
  }
 }
 async function adjustBalance(p,amount,reason,box,gradeId){
  if(!await ask(reason,recipient(p)+'　'+fmt(p.balance)+' → '+fmt(amount)+'스푼','확인')||!active()||box&&!box.open)return;
  const warning=await grant(p,1,amount,'set',reason,gradeId);
  if(!active())return;
  undo=null;
  if(box){
   const current=byNumber.get(p.number);
   box.querySelector('.currentGrade').textContent=current.grade+' · '+fmt(current.balance)+'스푼';
   p.balance=current.balance;p.grade=current.grade;
  }
  render();notify(warning||'저장했어요.');
 }
 function pay(group,k,adjust=false){
  if(group.some(v=>!v?.editable))return notify('고유닉을 먼저 확인해 주세요.');
  const box=formDialog(adjust?'통장 잔액 수정':units[k]+' 주기',
   `<div class="row pWrap recipients">${group.map(v=>`<span>${esc(recipient(v))}</span>`).join('')}</div>
    ${adjust?`<p>현재 잔액　${fmt(group[0].balance)}스푼</p><label>수정 방법<select name="mode"><option value="add">더하기</option><option value="sub">빼기</option><option value="set">맞추기</option></select></label>`:''}
    ${field('amount',group.length>1?'한 명당 수량':'수량','',true)}${field('memo','이유')}<p class="pSum" role="status"></p>`,
   '수량 확인',async({amount,memo,mode='add'})=>{
    const p=group[0],n=Number(amount),after=mode==='set'?n:mode==='add'?p.balance+n:p.balance-n;
    if(!String(amount??'').trim()||!Number.isSafeInteger(n)||n<0||(!n&&mode!=='set')||n>(k===1?1e9:100000)||after<0)throw Error('수량과 잔액을 확인해 주세요.');
    const summary=group.length===1?recipient(p)+' · '+units[k]+' '+(adjust?fmt(p.balance)+' → '+fmt(after):fmt(n))+suffix[k]:
     group.length+'명에게 '+units[k]+' '+fmt(n)+suffix[k]+'씩 · 총 '+fmt(n*group.length)+suffix[k]+'\n'+
      group.slice(0,5).map(recipient).join(', ')+(group.length>5?' 외 '+(group.length-5)+'명':'');
    if(!await ask('수량 확인',summary,'확인')||!active()||!box.open)return false;
    let done=0;
    try{
     while(group.length){
      if(!active()||!box.open)return false;
      const v=group[0];
      const warning=await grant(v,k,n,mode,memo);
      chosen.delete(v.number);group.shift();done++;
      if(warning){
       box.warning=warning;
       if(group.length)throw Error(warning);
      }
     }
    }catch(e){
     if(done&&active()){
      render();
      box.querySelector('.recipients').innerHTML=group.map(v=>'<span>'+esc(recipient(v))+'</span>').join('');
      box.oninput();
     }
     if(done)throw Error(done+'명 지급 완료. '+e.message);
     throw e;
    }
    multi=false;chosen.clear();undo=null;
   });
  box.oninput=()=>{
   const raw=box.querySelector('[name=amount]').value.trim(),n=Number(raw);
   const op=box.querySelector('[name=mode]')?.value||'add',sum=box.querySelector('.pSum');
   const prev=group[0]?.[fields[k]],next=op==='set'?n:op==='sub'?prev-n:prev+n;
   const invalid=!Number.isSafeInteger(n)||n<0||(!n&&op!=='set')||n>(k===1?1e9:100000)||next<0;
   sum.textContent=!raw?'':invalid?'수량과 잔액을 확인해 주세요.':group.length===1&&Number.isFinite(prev)
    ?units[k]+'  '+fmt(prev)+suffix[k]+' → '+fmt(next)+suffix[k]
    :group.length+'명에게 총 '+fmt(n*group.length)+suffix[k];
  };
 }
 const bot=(route,body)=>api('/api/bot/'+route+'?people='+account,body);
 const checked=(box,key)=>box.querySelector('#'+key).checked;
 const choices=(name,list,value)=>`<select name="${name}">${Object.entries(list).map(([id,v])=>`<option value="${esc(id)}" ${value===id?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
 async function gifts(){
  const result=await api('/api/live-bot');
  if(!active()||result.accountId!==account)return;
  const box=dialog('선물 적립 확인','<div class="pOptions"></div><p role="alert"></p>','pDialog');
  const report=msg=>box.querySelector('[role=alert]').textContent=msg;
  const draw=rows=>{
   const list=box.querySelector('.pOptions');
   if(!rows.length){list.innerHTML=empty('확인할 선물이 없어요.');return;}
   list.replaceChildren(...giftReviewList(document,rows,async(g,duplicate,candidate)=>{
    if(!await ask('선물 적립 확인',duplicate?'이미 적립된 후원으로 표시할까요?':fmt(g.count)+'스푼을 적립할까요?','확인')||!active()||!box.open)return;
    const next=await api('/api/live-credit',{accountId:account,receipt:g.receipt,duplicate,candidate});
    if(active()){report('');draw(next.pendingGifts);await load();}
   },report));
  };
  draw(result.pendingGifts);
 }
 async function shop(){
  const [state,bank]=await Promise.all([bot('f/shop/state'),bot('modules/bank')]);
  if(!active())return;
  const items=JSON.parse(bank.config.menuDefinitions||'[]');
  const row=(m,i)=>`<div class="pItem">${field('name'+i,'메뉴',m.name)}${field('price'+i,'가격',m.price,true)}${toggle('menu'+i,'사용',m.enabled!==false)}</div>`;
  const box=formDialog('메뉴판 신청',`<h3>신청 목록</h3><div class="pOptions"></div><h3>메뉴판</h3><div class="pItems">${items.map(row).join('')}</div>${btn('new','메뉴 추가')}`,'저장',async(values,box)=>{
   const next=items.map((m,i)=>{
    const name=values['name'+i].trim(),price=+values['price'+i];
    if(!name||!Number.isSafeInteger(price)||price<0)throw Error('메뉴와 가격을 확인해 주세요.');
    return {...m,name,price,enabled:checked(box,'menu'+i)};
   });
   await bot('modules/bank',{revision:bank.revision,config:{...bank.config,menuDefinitions:JSON.stringify(next)}});
   if(active())await load();
  });
  box.querySelector('[data-do=new]').onclick=()=>{
   const m={id:crypto.randomUUID(),type:'reaction',amount:0,order:items.length,name:'',price:''};
   box.querySelector('.pItems').insertAdjacentHTML('beforeend',row(m,items.length));items.push(m);
   box.querySelector('.pItem:last-child input').focus();
  };
  function draw(list){
   const target=box.querySelector('.pOptions');
   target.innerHTML=list?.map((m,i)=>`<div class="between"><span>${esc(m.nickname)} · ${esc(m.itemName)} × ${fmt(m.quantity)}</span>${btn('order:'+i,m.handled?'되돌리기':'완료')}</div>`).join('')||empty(esc(state.todoError||'신청이 없어요.'));
   target.onclick=e=>{
    const op=e.target.closest('[data-do]')?.dataset.do;
    if(!op)return;
    const item=list[+op.split(':')[1]];
    run(async()=>{
     const result=await bot('f/shop/todo',{id:item.id,done:!item.handled});
     if(active()&&box.open)draw(result.todo);
    },box);
   };
  }
  draw(state.todo);
 }
 async function feature(name,p,target){
  const liveBot=await api('/api/live-bot');
  if(!active()||liveBot.accountId!==account)return;
  if(liveBot.plus===false&&!['shop','exclude'].includes(name))throw Error('PLUS 이용권이 있으면 쓸 수 있어요. 설정 → 이용권에서 볼 수 있어요.');
  if(name==='shop')return shop();
  if(name==='bonus')return bonus();
  const {settings,defaults,groupRevisions}=await bot('settings');
  if(!active())return;
  const change=(group,value)=>bot('settings',{group,value,groupRevisions:{[group]:groupRevisions[group]}});
  if(name==='exclude')return excludePerson(p,{config:settings.miscSettings||{},active,save:v=>change('miscSettings',v)});
  if(name==='delegate'){
   const {settings:s,log}=await bot('f/managers/log');
   if(!active())return;
   const a=s.actions,limited={points:'포인트',lotto:'복권'},simple={games:'게임',songs:'신청곡',events:'이벤트'};
   const cmds={helpCmd:'매니저 안내',pointsCmd:'포인트 지급',lottoCmd:'복권 지급'};
   const box=formDialog('매니저 권한',`${toggle('on','매니저에게 맡기기',s.managersOn)}
    ${Object.entries(simple).map(([k,v])=>toggle(k,v,a[k])).join('')}
    ${Object.entries(limited).map(([k,v])=>toggle(k,v,a[k].enabled)+'<div class="pFields">'+field(k+'Once','한 번에',a[k].maxPerCommand,true)+field(k+'Live','한 방송에',a[k].maxPerLivePerManager,true)+'</div>').join('')}
    <h3>명령 이름</h3>${Object.entries(cmds).map(([k,v])=>field(k,v,s[k])).join('')}
    <h3>지급 기록</h3><div class="pOptions">${log.map((r,i)=>`<div>${esc(r.managerNickname)} → ${esc(r.targetNickname)}　${limited[r.action]} ${fmt(r.amount)} ${r.status==='pending'?btn('retry:'+i,'다시 확인'):r.status==='done'?'완료':'실패'}</div>`).join('')||empty('지급 기록이 없어요.')}</div>`,'저장',async(v,box)=>{
    const actions={...a};
    for(const k in simple)actions[k]=checked(box,k);
    for(const k in limited)actions[k]={enabled:checked(box,k),maxPerCommand:+v[k+'Once'],maxPerLivePerManager:+v[k+'Live']};
    await change('managerSettings',{...s,actions,managersOn:checked(box,'on'),...Object.fromEntries(Object.keys(cmds).map(k=>[k,v[k]]))});
   });
   box.querySelector('.pOptions').onclick=e=>{
    const op=e.target.closest('[data-do]')?.dataset.do;
    if(op)run(async()=>{
     const r=await bot('f/managers/retry',{receipt:log[+op.split(':')[1]].receipt});
     if(!r.ok)throw Error(r.message);
     if(active()&&box.open){box.close();await feature(name);}
    },box);
   };
   return;
  }
  if(name==='benefits'){
   const {byPlan}=await bot('f/subscriber/state');
   if(!active())return;
   const cfg=settings.subscriberSettings||defaults.subscriberSettings,plans={...defaults.subscriberSettings.plans,...cfg.plans};
   const kinds={none:'없음',points:'포인트',lotto:'복권',roulette:'룰렛권',nyang:'냥'};
   // 룰렛권 보상은 번호를 직접 쓰지 않고 내 룰렛 이름에서 골라요
   const {roulettes=[]}=await bot('rewards/options').catch(()=>({}));
   if(!active())return;
   const wheels=r=>{const now=r.reward.rouletteId||r.reward.text||'',rows=[['',roulettes.length?'룰렛권일 때 골라요':'룰렛이 없어요. 먼저 룰렛을 만들어 주세요.'],...roulettes.map(x=>[String(x.id),x.name])];
    if(now&&!rows.some(([id])=>id===String(now)))rows.push([String(now),'지금 고른 룰렛']);
    return '<select name="t'+r.key+'">'+rows.map(([id,v])=>'<option value="'+esc(id)+'"'+(id===String(now)?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select>';};
   formDialog('구독자 혜택',toggle('on','구독 인사',cfg.enabled)+Object.entries(plans).map(([k,r])=>
    `<h3>${k}단계　${fmt(byPlan[k])}명</h3>${field('g'+k,'인사',r.greet)}<div class="pFields"><label>보상${choices('kind'+k,kinds,r.reward.kind)}</label>${field('n'+k,'수량',r.reward.amount,true)}<label>룰렛${wheels({...r,key:k})}</label></div>`).join(''),'저장',async(v,box)=>{
    for(const k in plans)plans[k]={greet:v['g'+k],reward:{kind:v['kind'+k],amount:+v['n'+k],text:v['t'+k],rouletteId:v['t'+k]}};
    await change('subscriberSettings',{...cfg,enabled:checked(box,'on'),plans});
   });
   return;
  }
  const [bank,wheel]=await Promise.all([bot('modules/bank'),bot('modules/roulette')]);
  if(!active())return;
  const pick={...defaults.pickSettings,...settings.pickSettings},bankKeys={directShield:'실드',directFunding:'펀딩',fundingMinus:'펀딩 빼기'};
  if(!target?.isConnected)return;
  target.innerHTML=toggle('spin','룰렛',wheel.config.bankSpinEnabled!==false)+
   Object.entries(bankKeys).map(([k,v])=>toggle(k,v,bank.config[k]!==false)).join('')+
   toggle('directMenu','메뉴판 신청',JSON.parse(bank.config.menuDefinitions||'[]').some(item=>item.enabled!==false))+
   toggle('pick','추억의 뽑기판',pick.bankPay!==false)+'<button type="button" class="primary">저장</button>';
  // 쓰는 메뉴가 하나라도 있으면 열린다. 개별 선택은 그대로 둔다.
  target.querySelector('#directMenu').onclick=e=>{e.preventDefault();run(shop);};
  target.querySelector('button').onclick=()=>run(async()=>{
    const box=target;
    const patch=Object.fromEntries(Object.keys(bankKeys).map(k=>[k,checked(box,k)]));
    if(Object.keys(patch).some(k=>patch[k]!== (bank.config[k]!==false)))await bot('modules/bank',{revision:bank.revision,config:{...bank.config,...patch}});
    if(!active())return;
    if(checked(box,'spin')!==(wheel.config.bankSpinEnabled!==false))await bot('modules/roulette',{revision:wheel.revision,config:{...wheel.config,bankSpinEnabled:checked(box,'spin')}});
    if(!active())return;
    if(checked(box,'pick')!==(pick.bankPay!==false))await change('pickSettings',{...pick,bankPay:checked(box,'pick')});
    if(active()){await load();notify('저장했어요.');}
   });
 }
 async function bonus(){
  const {settings,groupRevision,catalog}=await bot('f/sticker/book');
  if(!active())return;
  const stickers=new Map(settings.rules.map(r=>[r.code,r]));
  for(const c of catalog?.categories||[])for(const s of c.stickers)if(s.state==='selling')stickers.set(s.code,s);
  if(!stickers.size)throw Error('적립할 스티커가 없어요.');
  const list=[...stickers.values()],box=formDialog('통장 더 넣기',toggle('on','스티커 보상',settings.enabled)+
   `<label>스티커${choices('item',Object.fromEntries(list.map((s,i)=>[i,s.label||s.title])), '0')}</label>${field('pct','추가 적립 %',0,true)}<p class="pSum"></p>`,'저장',async(v,box)=>{
    const s=list[v.item],rules=settings.rules.slice(),i=rules.findIndex(r=>r.code===s.code);
    if(i>=0)rules[i]={...rules[i],bankPct:+v.pct};
    else if(+v.pct)rules.push({code:s.code,price:s.price,title:s.label,on:true,bankPct:+v.pct});
    await bot('settings',{group:'stickerSettings',value:{...settings,enabled:checked(box,'on'),rules},groupRevisions:{stickerSettings:groupRevision}});
   });
  const select=box.querySelector('select'),pct=box.querySelector('[name=pct]');
  pct.max=100;
  pct.oninput=()=>{
   const base=list[select.value].price;
   box.querySelector('.pSum').textContent='기본 '+fmt(base)+'스푼 · 추가 '+fmt(+pct.value?Math.max(1,Math.floor(base*Number(pct.value)/100)):0)+'스푼';
  };
  select.onchange=()=>{pct.value=settings.rules.find(r=>r.code===list[select.value].code)?.bankPct||0;pct.oninput();};
  select.onchange();
 }
 function tools(){
  const box=dialog('청취자 도구',`<label>정렬<select>${sorts(sort,data)}</select></label>
    ${btn('balance','통장 잔액 수정')}${btn('profile','기록 · 등급 수정')}${btn('managers','매니저')}${linkBtn(byNumber?.get(selected))}${own?own.joinTool(rows):''}${btn('botLinks','먼치킨 봇 기록 잇기')}
    ${btn('shop','메뉴판 신청')}${btn('gifts','선물 적립 확인')}${btn('delegate','매니저 권한 '+label('PLUS'))}${btn('benefits','구독자 혜택 '+label('PLUS'))}`,'pDialog');
  box.querySelector('select').onchange=e=>{sort=e.target.value;mode=0;box.close();render();};
  box.onclick=e=>{
   const op=e.target.closest('[data-do]')?.dataset.do;
   if(op){box.close();run(()=>act(op));}
  };
 }
 function erase(p){
  eraseDialog(p,{live,title,request,run,active,done:async()=>{own?.forgetRegular(p);asks=asks.filter(x=>x.tag!==p.tag);selected=undefined;more=!!has.mobile;await load();}});
 }
 function link(p){
  const box=dialog('예전 기록과 잇기',search('예전 이름 검색')+'<div class="pOptions"></div><p role="alert"></p>','pDialog');
  const input=box.querySelector('input'),list=box.querySelector('.pOptions');
  input.oninput=()=>{
   list.innerHTML=findPeople(rows,input.value,1,'number').filter(x=>mates(p,x)&&x.number!==p.number).slice(0,60)
    .map(x=>btn(x.number,title(x)+(x.tag?' @'+esc(x.tag):''))).join('')||empty('연결할 기록이 없어요.');
  };
  list.onclick=e=>{
   const n=Number(e.target.closest('button')?.dataset.do);
   if(n)run(async()=>{
    if(!await ask('옛 기록 합치기',recipient(byNumber.get(n))+' → '+recipient(p)+joinNote,'합치기')||!active())return;
    await request('merge',{from:n,to:p.number,generation:data.generation});
    if(active()){box.close();await load();}
   },box);
  };
  input.oninput();input.focus();
 }
 // 봇에는 스푼 매니저 지정이 없다
 function managers(target,botFirst=!has.moderate){
  const box=dialog(has.moderate?'매니저':'봇 매니저',`${has.moderate?`<div class="row pFilters">${buttons([live?'방송 매니저':'고정 매니저','봇 매니저 '+label('PRO')],'list',Number(botFirst))}</div>`:''}
   ${search('닉네임, 고유닉, 번호')}<div class="pOptions"></div><p role="alert"></p>`,'pDialog');
  if(!has.air)import('/bot/munchkin/invite.js').then(m=>m.managerInvite(box,ctx));
  const list=box.querySelector('.pOptions'),input=box.querySelector('input'),error=box.querySelector('[role=alert]');
  let bot=botFirst,managers=[],found=[],version=0,changing=false,fixed;
  if(target)input.value=target.tag||target.nickname;
  const fixedList=()=>fixed??=api('/api/managers',{}).then(result=>{
   if(!Array.isArray(result.managers))throw Error('매니저 목록을 확인해 주세요.');
   if(active()&&box.open)updateFixed(result.managers);
  }).catch(e=>{fixed=null;throw e;});
  function updateFixed(list){
   managers=list||[];
   fixedIds=list?new Set(list.map(m=>m.id)):undefined;
   for(const p of rows)p.spoonManager=fixedIds?.has(p.id);
   if(!mode&&more&&!multi)detail();
  }
  const valid=n=>active()&&box.open&&version===n;
  function draw(){
   if(!bot&&!live&&!fixedIds){
    list.innerHTML=btn('retry','미확인 · 다시 조회');
    return;
   }
   const text=key(input.value),ids=numberOwners();
   const items=bot?rows.filter(p=>p.editable&&(!text||match(p,text)))
     .flatMap(p=>(p.accounts||[p]).filter(a=>a.tag&&(text||a.manager)).map(a=>({...p,...a}))):live?roomPeople.filter(p=>ids?ids.includes(p.id):!text||key(p.nickname+' '+p.tag).includes(text)):text?found:managers;
   list.innerHTML=items.slice(0,100).map(p=>{
    const on=bot?p.manager:live?p.isManager:fixedIds.has(p.id);
    return `<div class="between"><span>${bot?title(p):names(p)} <small>${esc(p.tag)}</small></span>${on==null?btn('retry','미확인 · 다시 조회'):btn((on?'remove:':'add:')+p.id,on?'해제':'지정')}</div>`;
   }).join('')||empty(text?'찾는 사람이 없어요.':'지정한 매니저가 없어요.');
  }
  async function refreshLive(n){
   const pending=managerChange;
   if(pending)await pending.catch(()=>{});
   if(!valid(n))return;
   const next=await listeners();
   if(!valid(n)||pending!==managerChange)return;
   livePage=next.page;roomPeople=next.list;managerChange=null;
   install(data);render();
  }
  function numberOwners(){
   const text=input.value.trim();
   if(!/^#?\d+$/.test(text))return;
   const number=Number(text.replace('#','')),owner=rows.find(p=>(p.numbers||[p.number]).includes(number));
   if(owner)return owner.ids||[owner.id];
   if(text.startsWith('#'))return [];
  }
  async function lookup(){
   const n=++version;
   error.textContent='';list.innerHTML=empty('불러오는 중…');
   try{
    if(permissionChange){
     await permissionChange.catch(()=>{});
     if(!valid(n))return;
     fixed=null;
    }
    if(!bot&&live&&managerChange)await refreshLive(n);
    if(!bot&&!live){
     const ids=numberOwners();
     const queries=ids?rows.flatMap(p=>p.accounts||[p]).filter(a=>ids.includes(a.id)).map(a=>a.tag||a.nickname).filter(Boolean):[input.value.trim()].filter(Boolean);
     const [, ...results]=await Promise.all([fixedList(),...new Set(queries)].map((q,i)=>i?api('/api/managers/search',{query:q}):q));
     if(valid(n))found=[...new Map(results.flatMap(r=>r.followers).filter(p=>!ids||ids.includes(p.id)).map(p=>[p.id,p])).values()];
    }
    if(valid(n))draw();
   }catch(e){if(valid(n)){error.textContent=e.message;list.innerHTML=btn('retry','다시 불러오기');}}
  }
  input.oninput=lookup;
  box.onclick=async e=>{
   const op=e.target.closest('[data-do]')?.dataset.do;
   if(!op||changing)return;
   const [action,value]=op.split(':'),id=Number(value);
   if(action==='list'){
    bot=!!id;input.value='';
    box.querySelectorAll('.pFilters button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===id)));
    return lookup();
   }
   if(action==='retry'&&!live){fixed=null;return lookup();}
   const n=++version;
   changing=true;input.disabled=true;error.textContent='';
   try{
    if(bot){
     permissionChange=save('manager',{managerId:id,on:action==='add'},rows.find(p=>p.id===id||p.ids?.includes(id)));
     await permissionChange;
     if(active())render();
    }else if(live){
     let failure;
     if(action!=='retry'){
      try{
       const guest=roomPeople.find(v=>v.id===id);
       if(guest)guest.isManager=null;
       managerChange=api('/api/live-action',{token:livePage.token,liveId:livePage.liveId,userId:id,action:action+'Manager',requestId:crypto.randomUUID()});
       install(data);render();
       const result=await managerChange;
       if(!result.success||result.userId!==id)throw Error('매니저 목록을 확인해 주세요.');
      }catch(e){failure=e;}
      if(!valid(n))return;
     }
     // 변경은 반영됐지만 응답 또는 뒤이은 목록 조회만 실패할 수 있다.
     try{
      await refreshLive(n);
      if(!valid(n))return;
     }catch(e){
      if(!valid(n))return;
      const guest=roomPeople.find(v=>v.id===id);
      if(guest)guest.isManager=null;
      install(data);render();
      failure=e;
     }
     if(failure)throw failure;
     if(action!=='retry'&&roomPeople.find(v=>v.id===id)?.isManager!==(action==='add'))throw Error('변경 결과를 확인하지 못했어요. 다시 불러와 주세요.');
    }else{
     // 창을 닫아 응답을 놓치더라도 변경 전 목록으로 권한을 표시하지 않는다.
     fixed=null;
     updateFixed(null);
     try{
      permissionChange=api('/api/managers/'+action,{userId:id});
      const result=await permissionChange;
      if(!valid(n))return;
      if(!Array.isArray(result.managers)||result.managers.some(m=>m.id===id)!==(action==='add'))throw Error('변경 결과를 확인하지 못했어요. 다시 불러와 주세요.');
      updateFixed(result.managers);
      fixed=Promise.resolve();
     }catch(e){
      if(!valid(n))return;
      if(e.code!=='MANAGER_LIST_FAILED')await fixedList();
      throw e;
     }
    }
    if(valid(n)){input.value='';draw();}
   }catch(e){if(valid(n)){error.textContent=e.message;draw();}}
   finally{permissionChange=null;changing=false;input.disabled=false;}
  };
  lookup();input.focus();
 }
 async function act(op,button){
  const [name,v]=op.split(':'),i=Number(v),p=byNumber?.get(selected);
  switch(name){
   case 'appoint':{
    const member=(p.accounts||[p]).find(a=>a.id===(i||p.id));
    if(member)await save('manager',{managerId:member.id,on:!member.manager},p);
    break;
   }
   case 'spoon':return managers(p);
   case 'tag':filter=1;selected=rows.find(p=>p.tag===v)?.number;break;
   case 'broaden':case 'resetQuery':
    if(name==='broaden')filter=1;else q='';
    render();$('input[type=search]').focus();return;
   case 'ledger':{
    if(!p||mode!==0||multi||requestedGift!==null)return;
    const logs=data.logs.filter(r=>r.number===p.number&&r.unit===i);
    return dialog(units[i]+' 내역','<div class="between walletOwner"><span>'+title(p)+'</span><b>'+fmt(p[fields[i]])+suffix[i]+'</b></div>'+
     (logs.map(logRow).join('')||empty('이 항목에 남은 기록이 없어요.')),'pDialog');
   }
   case 'journal':case 'xp':{
    const logs=data.logs.filter(r=>r.number===p.number&&(name==='xp'?r.unit===3:r.unit!=null&&r.unit!==3));
    return dialog(name==='xp'?'애청지수 내역':'지급 · 회수','<p>'+title(p)+'</p>'+logs.map(logRow).join('')+(logs.length?'':empty('아직 기록이 없어요.')),'pDialog');
   }
   case 'clear':return adjustBalance(p,0,'잔액 초기화');
   case 'unlink':{
    if(!await ask('합친 기록 풀기','#'+p.unlink+' 기록과 합친 것을 풀까요?'+(p.unlinkNote?'\n'+p.unlinkNote:''),'풀기')||!active())return;
    const result=await request('undo',{unlink:true,from:p.unlink,to:p.number,generation:data.generation});
    if(result.review)throw Error('합친 뒤 바뀐 기록이 있어요. 확인해 주세요.');
    if(active())await load();
    if(result.short&&active())notify(shortNote(result.short,fmt));
    return;
   }
   case 'gifts':return gifts();
   case 'roulette':{
    const {roulettes}=await bot('rewards/options');
    if(!active())return;
    if(!roulettes.length)throw Error('사용 중인 룰렛이 없어요.');
    const requestId=crypto.randomUUID();
    const names=Object.fromEntries(roulettes.map(r=>[r.id,r.name+'　'+fmt(p.tickets[r.id]||0)+'장']));
    formDialog('룰렛권 지급 · 회수','<p>'+esc(recipient(p))+'</p><label>룰렛'+choices('roulette',names,roulettes[0].id)+'</label>'+
     '<label>수정 방법'+choices('mode',{add:'지급',sub:'회수'},'add')+'</label>'+field('amount','수량',1,true),'확인',async({roulette,mode,amount},box)=>{
      const expected=p.tickets[roulette]||0,after=expected+(mode==='sub'?-1:1)*Number(amount);
      if(!Number.isSafeInteger(+amount)||+amount<=0||!Number.isSafeInteger(after)||after<0)throw Error('수량을 확인해 주세요.');
      if(!await ask('수량 확인',recipient(p)+'　'+names[roulette]+' → '+fmt(after)+'장','확인')||!active()||!box.open)return false;
      await save('roulette',{roulette,expected,mode,amount:+amount,requestId},p);
     });
    return;
   }
   case 'copy':await navigator.clipboard.writeText(p.tag);if(active())notify('고유닉을 복사했어요.');return;
   case 'shop':case 'bonus':case 'benefits':case 'delegate':case 'exclude':return feature(name,p);
   case 'star':own.toggleRegular(p);list(true);return;
   case 'reload':await load();return;
   case 'botManagers':managers(null,true);return;
   case 'managers':managers();return;
   case 'tools':tools();return;
   case 'joinMany':return own.joinMany({request,active,done:load});
   case 'botLinks':return ctx.navigate('import','pending');
   case 'askSee':case 'askErase':{
    const who=findAsked(rows,v);
    if(name==='askErase')return who?.editable?erase(who):notify('청취자 목록에서 찾지 못했어요. 요청만 지울 수 있어요.');
    if(!who)return notify('청취자 목록에서 찾지 못했어요.');
    mode=0;filter=1;q='';multi=false;requestedGift=null;selected=who.number;render();return;
   }
   case 'askDrop':if(await dropAsk(asks.find(x=>x.tag===v),guard,active)){asks=asks.filter(x=>x.tag!==v);render();}return;
   case 'give':
    requestedGift=i;mode=0;multi=false;chosen.clear();render();
    $('input[type=search]').focus();return;
   case 'mode':requestedGift=null;mode=i;multi=false;chosen.clear();q='';unit=0;more=!!has.mobile;break;
   case 'multi':requestedGift=null;mode=0;unit=0;multi=!multi;chosen.clear();break;
   case 'filter':filter=i;break;
   case 'unit':unit=i;break;
   case 'person':
    if(multi){
     if(chosen.has(i))chosen.delete(i);else chosen.add(i);
    }else selected=i;
    if(mode===1){mode=0;filter=1;q='';break;}
    root.querySelectorAll('.pPerson').forEach(b=>{
     const n=Number(b.dataset.do.split(':')[1]);
     b.setAttribute('aria-pressed',String(multi?chosen.has(n):selected===n));

    });
    if(multi){list(true);$('.pPerson[data-do="person:'+i+'"]')?.focus();}else detail();
    $('.pDetail').scrollTop=0;
    if(requestedGift!==null){
     if(!byNumber.get(i)?.editable)return notify('고유닉이 확인된 청취자를 선택해 주세요.');
     const gift=requestedGift;requestedGift=null;detail();
     return act(gift===3?'roulette':'pay:'+gift);
    }
    return;
   case 'more':more=!more;detail();$('[data-do=more]').focus();return;
   case 'eraseMany':own?.eraseMany([...chosen].map(n=>byNumber.get(n)),{live,request,run,active,done:()=>{chosen.clear();multi=false;return load();}});return;
   case 'batch':pay([...chosen].map(n=>byNumber.get(n)),unit);return;
   case 'addTier':
    $('#gradeRows').insertAdjacentHTML('beforeend',tier(newTier(readTiers())));
    $('.pTier:last-child input').focus();return;
   case 'removeTier':button.closest('.pTier').remove();$('[data-do=addTier]').focus();return;
   case 'undo':
    if(undo&&await ask('되돌리기','직전 수정을 되돌릴까요?','되돌리기')&&active()){
     const {kind,body,person}=undo;
     await save(kind,body,person);undo=null;
    }
    break;
   default:
    if(!p?.editable)return notify('고유닉이 확인된 청취자를 선택해 주세요.');
    if(name==='link')link(p);
    if(name==='erase')erase(p);
    if(name==='pay'||name==='balance')pay([p],name==='pay'?i:1,name==='balance');
    if(name==='note'||name==='greet'){
     const note=name==='note';
     formDialog(note?'메모':'지정 인사',`<p>${title(p)}</p><textarea name="text" rows="5" aria-label="${note?'메모':'지정 인사'}">${esc(note?p.note:p.greeting)}</textarea>`,'저장',async({text})=>{
      await save(name,{text,previous:p.note},p);
      undo=note?{kind:name,body:{text:p.note,previous:text},person:p}:null;
     });
    }
    if(name==='profile'){
     const edits={level:'레벨',exp:'경험치',lotto:'복권',lp:'복권 게이지',chat:'채팅',heart:'하트',paidHeart:'하트 지원'};
     const previous=Object.fromEntries(Object.keys(edits).map(k=>[k,p[k]??0]));
     const grades=data.bank.tiers.filter(t=>t.enabled&&data.bank.tiers.findLast(x=>x.enabled&&x.threshold<=t.threshold)===t);
     const box=formDialog('기록 · 등급 수정',`<p>${title(p)}　<span class="currentGrade">${esc(p.grade)} · ${fmt(p.balance)}스푼</span></p>
      ${grades.length?`<small>통장 등급은 잔액 구간으로 정해져요. 등급을 변경하면 잔액을 해당 구간의 시작 금액으로 맞춰요.</small>
      <div class="row"><select aria-label="통장 등급">${grades.map(t=>`<option value="${t.threshold}" ${p.grade===t.name?'selected':''}>${esc(t.name)} · ${fmt(t.threshold)}스푼</option>`).join('')}</select>${btn('grade','등급 변경')}</div>`:''}<div class="pFields">${Object.entries(edits).map(([k,v])=>field(k,v,previous[k],true)).join('')}</div>`,'저장',async values=>{
      const next=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,+v]));
      await save('profile',{...next,previous},p);
      undo={kind:'profile',body:{...previous,previous:next},person:p};
     });
     const grade=box.querySelector('[data-do=grade]');
     if(grade)grade.onclick=()=>run(()=>{
      const chosen=grades[box.querySelector('select').selectedIndex];
      if(!chosen)throw Error('등급 구간을 확인해 주세요.');
      return adjustBalance(p,chosen.threshold,'통장 등급 변경',box,chosen.id);
     },box);
    }
    return;
  }
  if(active()){
   render();
   if(button)[...root.querySelectorAll('[data-do]')].find(b=>b.dataset.do===op)?.focus();
  }
 }
 root.onclick=e=>{
  const b=e.target.closest('button[data-do]');
  if(b)run(()=>act(b.dataset.do,b));
 };
 root.innerHTML=empty('불러오는 중…');
 load().then(ok=>{if(ok&&active()&&ctx.target)run(()=>act(ctx.target));});
 return {dispose(){serial++;spoonRanks?.dispose();document.removeEventListener('error',imageError,true);}};
}
