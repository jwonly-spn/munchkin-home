import {btn,esc,paint,friendly} from './ui.js';
import {cardHtml} from '../care-ui.js';
import {saveCard} from '../today-card.js';
import {openRecord} from '../plus-records.js';
import {badge} from '../plan-ui.js';

export function recordOptions({api,status,shell,toast}){
 return {api,toast,plan:status().plan,busy:()=>{
  const s=status();
  return !!(s.running||s.starting||s.stopping||s.connection?.liveId||shell.room?.liveId);
 }};
}
export function mailUrl(site){
 try{const url=new URL(site);return url.protocol==='https:'?url.origin+'/?letter':'';}catch{return '';}
}
async function album({frame,render,watch,form,kind,$,toast,setPlace}){
 frame('<h2>추억앨범</h2>'+btn('mine','내 앨범 · 앨범 신청','BookOpen','plain')+btn('mail','편지 주소','Mail','plain')+
  btn('firstboard','첫 후원자 명단 · 최초 박제판','Image','plain')+btn('@account','내 계정과 이용권','UserRound','plain'),
  '<slot></slot><div id="letters" hidden></div>','albumGrid');
 let mail=kind==='mail';
 function draw(){
  form.hidden=mail;
  $('#letters').hidden=!mail;
  for(const a of ['mine','mail'])$('[data-a='+a+']').classList.toggle('soft',mail===(a==='mail'));
  const sites=[...form.querySelectorAll('.alb-mine [data-alb=open]')];
  paint($('#letters'),'<h2>추억앨범 편지 주소</h2><p>방송 중에 청취자가 <b>!편지</b>를 입력하면 사진과 글을 보낼 주소를 안내해요.</p>'+
   (sites.map((b,i)=>'<div class="between uRow"><b>'+esc(b.closest('.alb-mine').querySelector('h2').textContent)+'</b>'+btn('copy:'+i,'편지 쓰기 주소 복사','Copy','plain')+'</div>').join('')||btn('mine','내 앨범 확인','ChevronRight','plain'))+
   '<p>받은 편지는 MUMU Studio의 편지함·투표에서 확인해요. 방송이 끝나면 편지가 지워져요.</p>');
 }
 if(!await render())return;
 watch(form,draw,{childList:true,subtree:true});
 return async a=>{
  if(a.startsWith('copy:')){
   const url=mailUrl(form.querySelectorAll('.alb-mine [data-alb=open]')[+a.slice(5)]?.dataset.url);
   if(url){await navigator.clipboard.writeText(url);toast('편지 쓰기 주소를 복사했어요.');}
  }else if(['mine','mail'].includes(a)){mail=a==='mail';setPlace?.(mail?'mail':undefined);draw();}
  else return false;
  return true;
 };
}

const menu=[['report','방송 요약'],['diagnosis','봇 반응 점검'],['card','방송 끝 카드'],['moments','후원 순간 저장','PLUS'],['compare','같은 시간 비교','PLUS'],['replay','채팅·선물 다시보기','PLUS']];
export async function records(ctx){
 const {key,kind,frame,render,links,watch,$,form,api,isCurrent,navigate,toast}=ctx;
 if(key==='album')return album(ctx);
 const [part,...rest]=String(kind||'').split(':');
 const live=rest.join(':');
 if(live)form.dataset.reportLive=live;
 let selected;
 const selection=()=>form.dataset.reportLive||undefined;
 const route=a=>(a==='report'?'summary':a)+(selection()?':'+selection():'');
 const go=a=>navigate(a==='diagnosis'?a:'report',{kind:route(a)});
 const active=key==='diagnosis'?key:['card','moments'].includes(part)?part:'report';
 const remember=()=>ctx.onRecordKind?.(route(active));
 const open=(a,moment)=>openRecord(a,{...recordOptions(ctx),liveKey:selection(),moment});
 const picker=()=>form.querySelector('#rp-pick');
 async function action(a){
  if(['report','diagnosis','card','moments'].includes(a))await go(a);
  else if(a==='retryCard')await go('card');
  else if(['compare','replay'].includes(a))open(a);
  else if(a.startsWith('moment:')&&selected)open('replay',{room:selected.room,at:Number(a.slice(7))});
  else if(a.startsWith('history:')){
   const s=picker();
   if(s){s.selectedIndex=Number(a.slice(8));s.dispatchEvent(new Event('change',{bubbles:true}));}
  }else return false;
  return true;
 }
 // 빈 카드나 다시보기에도 어떤 방송을 고른 상태인지 남겨요.
 async function showBasis(){
  if(!live)return;
  try{
   const {rows}=await api('f/report/list');
   const row=rows.find(x=>x.liveKey===live);
   if(row&&isCurrent())$('#recordBasis').textContent=basisLabel(row.startedAt,row.title);
  }catch{ /* 요약 목록이 없어도 카드와 다시보기를 쓸 수 있어요. */ }
 }
 const basisLabel=(start,title)=>'선택한 방송 · '+new Date(start).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+(title?' · '+title:'');
 const basis=live?'<p id="recordBasis"></p>':'';
 if(active==='moments'){
  frame(links(menu,'moments'),'<div class="between wrap"><h2>후원 순간 저장</h2>'+btn('replay','다시보기에서 고르기'+badge(),'Play','plain')+'</div>'+
   basis+'<div id="moments"></div><h3>첫 후원자 명단</h3><p>최초 박제판은 정한 수량만큼 스푼이나 하찌를 처음 보낸 분의 이름을 남기는 판이에요.</p><div class="row wrap">'+btn('firstboard','최초 박제판 열기','Trophy','soft')+btn('album','추억앨범'+badge('PRO'),'BookOpen','soft')+'</div>','recordGrid');
  void showBasis();
  const options=recordOptions(ctx),out=$('#moments');
  if(options.plan?.plus===false){
   out.textContent='후원 내역을 보고 그림으로 저장하려면 PLUS 이용권이 필요해요.'+(options.busy()?' 방송을 마친 뒤 이용권을 확인해 주세요.':'');
  }else{
   try{
    const data=await api('f/report/plus',{action:'replay',liveKey:live||undefined});
    if(!isCurrent())return;
    selected=data.selected;
    const gifts=data.rows.filter(x=>x.gift!=null).slice(-3);
    if(selected){
     form.dataset.reportLive=data.liveKey||live;
     remember();
     if(live&&!$('#recordBasis').textContent)$('#recordBasis').textContent=basisLabel(selected.start,selected.title);
     out.innerHTML=live?'':'<h3>'+esc(basisLabel(selected.start,selected.title))+'</h3>';
     if(gifts.length)out.innerHTML+='<p>최근 후원 세 건까지 보여요. 후원을 누르면 다시보기에서 그림으로 저장할 수 있어요.</p><div class="moments">'+gifts.map(x=>
      btn('moment:'+x.at,'<small>'+esc(new Date(x.at).toLocaleTimeString('ko-KR'))+'</small><b>'+esc(x.name)+'</b><span>'+esc(x.gift)+'스푼</span>','Gift','soft col')).join('')+'</div>';
     else out.innerHTML+='<p>이 방송에 기록된 후원이 없어요.</p>';
    }else out.innerHTML='<p>'+(live?'선택한 방송의 다시보기가 없어요. ':'')+'방송이 끝나면 보관된 다시보기에서 후원을 볼 수 있어요.</p>';
   }catch(err){
    if(!isCurrent())return;
    out.innerHTML='<p role="alert">'+esc(friendly(err,'다시보기를 불러오지 못했어요.','잠시 뒤 다시 시도해 주세요.'))+'</p>'+btn('moments','다시 시도','RotateCcw','soft');
   }
  }
  return action;
 }
 const card=key==='report'&&part==='card';

 frame(links(menu,card?'card':key)+'<div class="col" id="past"></div>',
  card?'<h2>방송 끝 카드</h2>'+basis+'<div id="endCard"></div>':'<slot></slot>','recordGrid');
 if(card){
  void showBasis();
  const out=$('#endCard');
  let data;
  try{data=await api('f/care');}
  catch{
   if(!isCurrent())return;
   out.innerHTML='<p role="alert">방송 끝 카드를 불러오지 못했어요.</p>'+btn('retryCard','다시 시도','RotateCcw','soft');
   return action;
  }
  if(!isCurrent())return;
  if(data.card&&(!live||String(data.card.lk)===live)){
   form.dataset.reportLive=data.card.lk;
   remember();
   out.innerHTML=cardHtml(data);out.querySelector("h2").remove();
   out.querySelector('[data-care=ok]').onclick=async()=>{
    try{await api('f/care/seen',{live:data.card.lk});if(isCurrent())await go('report');}catch(err){toast(friendly(err));}
   };
   out.querySelector('[data-care=report]').onclick=()=>navigate('report',{kind:'summary:'+data.card.lk});
   out.querySelector('[data-care=save]').onclick=async()=>{try{toast(await saveCard(data));}catch(err){toast(friendly(err,'카드를 저장하지 못했어요.','한 번 더 해 주세요.'));}};
  }else out.innerHTML='<p>'+(live?'이 방송에 미확인 카드가 없어요.':'방송이 끝나면 아직 확인하지 않은 카드가 여기에 보여요.')+'</p>'+btn('report','방송 요약 보기','ChevronRight','soft');
 }else if(!await render())return;
 if(key==='diagnosis'){
  const picker=form.querySelector('.reaction-log select');
  const prior=live.split(':');
  const owner=prior.length===2?prior[0]:ctx.status?.()?.ownerId;
  const sync=()=>{
   if(picker.value&&owner)form.dataset.reportLive=owner+':'+picker.value;
   else delete form.dataset.reportLive;
   remember();
  };
  if(picker){
   picker.addEventListener('change',sync);
   if(prior.length===2){
    if(![...picker.options].some(x=>x.value===prior[1]))picker.add(new Option('선택한 방송 · 반응 기록 없음',prior[1]));
    picker.value=prior[1];picker.dispatchEvent(new Event('change'));
   }
  }
 }
 const box=form.querySelector('#rp-root');

 if(box){
  watch(box,()=>{
   remember();
   const s=picker();
   // 기존 시간축과 실제 관측값만 요약 위로 올린다.
   const flow=box.querySelector('details[data-key=flow]'),line=flow?.querySelector('.rp-line');
   if(line){
    const chart=document.createElement('div');chart.className='summaryChart';
    const axis=line.nextElementSibling,key=axis.nextElementSibling;
    chart.append(line.previousElementSibling,line,axis,key);
    box.querySelector('.rp-nums')?.after(chart);
   }
   paint($('#past'),s?'<h3>오늘 · 지난 방송</h3>'+[...s.options].map((x,i)=>x.disabled?'':btn('history:'+i,esc(x.text),'Radio',x.selected?'soft accent':'plain')).join(''):'');
  });
 }
 if(['compare','replay','vault','presets'].includes(part))open(part);
 return action;
}
