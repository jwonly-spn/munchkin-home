import {look,named,has} from '../look-name.js';
import {api,patient,request as transfer} from '../api.js';
import {ico} from '../icons.js';
import {$,esc,dialog,notify} from '../ui/common.js';
import {recoverBot} from '../auto-import.js';
import {showRecordGuide,recordGuideShown} from './record-guide.js';
import {reviewHotkeys} from '../../hotkey-preview.js';
import {mountRecordFinder} from '../../record-finder.js';
import {watchAsks} from './import-asks.js';
const my=look.name,moveName=`먼치킨 봇 기록 ${named('로')} 옮겨 오기`;

const names={guni:'구니',edibot:'에디봇',edinyang:'에디냥',zizi:'ZIZI'};
const labels={commands:'명령어',hotkeys:'단축 명령어',autoSettings:'자동 반응',joinMsgs:'입장 인사',leaveMsgs:'퇴장 인사',
 greetingRules:'조건별 인사',thankSettings:'감사 인사',actSettings:'애청지수 설정',shieldCount:'실드',fundings:'펀딩',fundingOptions:'펀딩 설정',
 bankBalanceSpoons:'통장 잔액',pointBalance:'포인트',wheel:'룰렛',activity:'애청지수',kiugi:'키우기',title:'칭호',stock:'주식',life:'인생게임',lifeLink:'인생게임 연결',entry:'입장 효과음',manager:'매니저',
 rouletteDefinitions:'룰렛 설정',songSettings:'신청곡',rpsSettings:'가위바위보',miscSettings:'기타 설정'};
const problems={missing:'이 PC에서 먼치킨 봇 기록을 찾지 못했어요.',different:'다른 DJ의 기록은 가져올 수 없어요.',
 unknown:'기록의 주인을 확인할 수 없어요.',busy:'먼치킨 봇이 켜져 있어요. 먼치킨 봇을 닫고 다시 눌러 주세요.',
 unreadable:'봇 기록을 읽을 수 없어요. 전체 백업을 골라 주세요.'};
const number=n=>Number(n).toLocaleString('ko-KR');
const button=(id,name,kind='soft')=>`<button data-do="${id}" class="${kind}">${name}</button>`;
const row=(label,value,note='')=>`<div class="moveRow"><div><h3>${esc(label)}</h3>${note?`<small>${esc(note)}</small>`:''}</div>${value}</div>`;
function totals(t){
 const extra=Object.entries({shield:'실드',fundings:'펀딩',fundingOptions:'펀딩 설정',activitySettings:'애청지수 설정',roulettes:'룰렛 설정',keeps:'룰렛 보관함'})
  .filter(([key])=>t[key]!=null).map(([key,label])=>row(label,number(t[key])+'개')).join('');
 return `<div class="moveStats">${row('통장',number(t.users)+'명')+row('룰렛권',number(t.tickets)+'장')+
  row('반응 문구',number(t.reactions)+'개')+row('명령어',number(t.commands)+'개')+row('청취자 기록',number(t.people)+'명')+
  row('잔액 합계',number(t.balance)+'스푼')+row('포인트 합계',number(t.points||0)+'점')+extra}</div>`;
}
const select=(key,label,items)=>`<label class="moveRow">${esc(label)}<select data-key="${esc(key)}" required>${items.map(([v,t])=>
 `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
const sides=[['live','현재 기록 유지'],['bot','가져올 기록 사용']];
const labelFor=k=>labels[k.split('.').at(-1)]||k;
const person=p=>`#${p.number} ${p.nickname||''}${p.tag?' @'+p.tag:''}`;
const rights=r=>[r.balance!=null&&number(r.balance)+'스푼',r.points!=null&&number(r.points)+'포인트',
 r.lotto!=null&&'복권 '+number(r.lotto)+'장',r.level!=null&&'애청지수 레벨 '+number(r.level),r.tickets!=null&&'룰렛권 '+number(r.tickets)+'장',
 r.keeps>0&&'룰렛 킵 '+number(r.keeps)+'개',r.manager&&'매니저 권한'].filter(Boolean).join(' · ');

function filesOf(box,limit){
 const files=[...$('input[type=file]',box).files];
 if(!files.length)throw Error('가져올 파일을 골라 주세요.');
 if(files.some(f=>!f.size))throw Error('빈 파일이에요. 원본을 다시 골라 주세요.');
 if(files.reduce((n,f)=>n+f.size,0)>limit*1024*1024)throw Error('파일이 너무 커요. '+limit+'MB 이하로 골라 주세요.');
 return files;
}
async function vendorInput(box,kind){
 if(kind==='guni'){
  const rows=reviewHotkeys($('textarea',box).value);
  if(!rows.length)throw Error('명령어와 답장을 붙여 넣어 주세요.');
  const bad=rows.find(r=>r.reason);
  if(bad)throw Error(bad.line+'번째 줄을 확인해 주세요. '+bad.reason);
  return {kind,rows:rows.map(({trigger,response})=>({trigger,response}))};
 }
 if(kind==='edinyang')return {kind,text:await filesOf(box,20)[0].text()};
 const files=await Promise.all(filesOf(box,150).map(f=>new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve({name:f.name,bytes:reader.result.split(',')[1]});
  reader.onerror=()=>reject(Error('파일을 다시 골라 주세요.'));
  reader.readAsDataURL(f);
 })));
 return {kind,files};
}

const laterKey=id=>'jun.bbang.bot-later.'+id;
export async function pendingReminder(ctx,container){
 try{
  const {pending}=await recordCalls(ctx.bot.accountId).call('status');
  if(!ctx.active()||!pending||!container.isConnected||$('[data-do=reviewBot]',container))return;
  container.insertAdjacentHTML('beforeend',button('reviewBot','청취자 연결 · '+number(pending)+'명'));
  $('[data-do=reviewBot]',container).onclick=()=>ctx.navigate('import','pending');
 }catch{/* 저장 중이어도 방송 준비를 막지 않는다. */}
}
export function botReminder(ctx,container){
 const key=laterKey(ctx.bot.accountId);
 if(localStorage.getItem(key)!=='1')return;
 container.insertAdjacentHTML('beforeend',button('continueBot','먼치킨 봇 기록 이어서 쓰기','soft'));
 $('[data-do=continueBot]',container).onclick=()=>ctx.navigate('import','find');
}
function recordCalls(account){
 const url=action=>'/api/live-records?account='+account+'&action='+action;
 const call=async(action,data={})=>{
  const result=await api(url(action),data);
  if(result.phase==='saving')throw Error('기록을 저장하고 있어요. 잠시 뒤 다시 확인해 주세요.');
  return result;
 };
 return {url,call};
}

const choicesOf=body=>Object.fromEntries([...body.querySelectorAll('select[data-key]')].map(el=>[el.dataset.key,el.value]));
const acceptImport=(call,preview,body)=>call('import',{ticket:preview.ticket,settingsChoices:choicesOf(body),addManagers:!!$('[data-managers]',body)?.checked,removeManagers:!!$('[data-remove-managers]',body)?.checked,confirmBackup:!!preview.fallback,confirmOwner:preview.verifiedBot===true});
function managerChoice(e){
 return [[e.managerCandidates,'managers','추가'],[e.managerRemoved,'remove-managers','해제']].map(([people,key,label])=>!people?.length?'':
  '<div class="managerChoice"><label><input type="checkbox" data-'+key+'>매니저 권한 '+label+' · '+number(people.length)+'명</label>'+
  '<div tabindex="0">'+people.map(p=>esc(person(p))).join(' · ')+'</div></div>').join('');
}
function changes(e){
 return e.changes?.length?'<div class="botChanges" tabindex="0">'+e.changes.map(esc).join('<br>')+'</div>':'';
}
const stillPending=n=>number(n)+'명은 아직 안 합쳐졌어요.';
function bankNote({waitingBank:w}){
 return w?.count?'연결 대기 통장 '+number(w.count)+'개'+(w.balance==null?'':' · '+number(w.balance)+'스푼'):'';
}
const botTag=r=>'@'+esc(r.tag)+(r.botNumber&&r.botNumber!==r.tag?' · '+esc(r.botNumber):'');
function pendingNote(rows){
 const waiting=rows.filter(r=>r.reasons?.person==='unlinked'&&!r.sides),rest=rows.length-waiting.length;
 const sum=key=>number(waiting.reduce((n,r)=>n+(r[key]||0),0));
 return [waiting.length?'연결 대기 '+number(waiting.length)+'명 · '+sum('points')+'점 · '+sum('balance')+'스푼 · 룰렛권 '+sum('tickets')+'장':'',
  rest?'따로 확인할 기록 '+number(rest)+'건':''].filter(Boolean).join(' / ');
}
function botChoices(report){
 const fields=report.expected.settingsConflicts.map(k=>select(k,labelFor(k),[['bot','먼치킨 봇 설정 (추천)'],['live',`${my} 설정 유지`]]));
 return '<div class="botChoices"><p></p>'+managerChoice(report.expected)+changes(report.expected)+(fields.length?
  '<details><summary>설정 자세히 고르기</summary><div>'+fields.join('')+'</div></details>':'')+'</div>';
}
// 방송 중이면 옮기는 동안 소리가 잠깐 비고, 새 기록은 저절로 열린다(live-bot.mjs rebind).
const onAir=ctx=>{const state=(ctx.current?.()||ctx).state?.broadcast?.state;return !!state&&state!=='idle';};
const reopenText=ctx=>onAir(ctx)?'기록을 저장했어요. 다시 열리면 봇이 저절로 답해요.':`기록을 저장했어요. ${named('를')} 다시 열어 주세요.`;
function explainChoices(body,ctx){
 const summary=$('.botChoices p',body);
 if(!summary)return;
 const values=Object.values(choicesOf(body));
 const useBot=values.filter(v=>v==='bot').length;
 summary.textContent='확인된 기록을 합치고 '+(useBot===values.length?'먼치킨 봇 설정을 써요.':
  useBot?'항목별로 고른 설정을 써요.':`겹치는 설정은 ${my} 설정을 유지해요.`)+
  (onAir(ctx)?' 방송은 끊기지 않아요. 기록이 많으면 가져오는 동안 소리가 십몇 초쯤 안 나갈 수 있어요.':'');
}

// 첫 안내에서도 설정 화면과 같은 원본 검사, 미리보기 표, 세대 전환을 거친다.
export async function offerBot(ctx,valid,completed){
 const id=ctx.bot.accountId,key=laterKey(id),{call}=recordCalls(id);
 // 이전 안내를 넘겼거나 미리보기에서 멈춘 경우도 새 자동 이전 대상이다.
 const once='jun.bbang.auto-import.1.'+id;
 // 연결을 기다리는 예전 기록이 있으면 작은 알림 대신 큰 설명서 창을 띄워요.
 const guide=async()=>{
  if(recordGuideShown(id))return true;
  try{const {pending}=await call('status');return valid()&&showRecordGuide(ctx,pending,valid);}
  catch{return false;}
 };
 if(localStorage.getItem(once)==='done'){await guide();return true;}
 let result=await recoverBot(call,valid);
 for(const delay of [1500,4500,12000]){
  if(result.kind!=='busy'||!valid())break;
  await new Promise(resolve=>setTimeout(resolve,delay));
  result=await recoverBot(call,valid);
 }
 if(!valid()||result.kind==='cancelled')return false;
 if(['duplicate','imported','reopen'].includes(result.kind)){
  localStorage.setItem(once,'done');
  localStorage.setItem(key,'done');
  $('#prepare [data-do=continueBot]')?.remove();
  if(result.kind==='reopen'){notify(reopenText(ctx));return true;}
  if(result.kind==='imported'){
   await ctx.refresh();
   if(!valid())return false;
   const container=$('#prepare .prep12');
   if(result.pending&&container)await pendingReminder({...ctx,active:valid},container);
   if(!valid())return false;
   if(!result.pending||!showRecordGuide(ctx,result.pending,valid))
    notify('먼치킨 봇 기록을 옮겨 왔어요. '+(result.pending?number(result.pending)+'명은 청취자 연결에서 확인해 주세요.':'원본도 그대로 남아 있어요.'));
  }
  return true;
 }
 if(result.kind==='none')return true;
 if(result.kind==='busy'||localStorage.getItem(key)){
  localStorage.setItem(key,'1');
  if(result.kind!=='busy'&&await guide())return true;
  notify(result.kind==='busy'?`먼치킨 봇을 닫은 뒤 ${named('를')} 다시 열면 기록을 확인해요.`:`설정 → 데이터와 백업 → ${moveName}에서 방송 계정과 기록을 확인해 주세요.`);
  return true;
 }
 let bot,live;
 try{({bot,live}=await call('find'));}catch{bot={status:'busy'};}
 if(!valid())return false;
 if(!bot||['different','missing'].includes(bot.status))return true;
 if(bot.duplicate){localStorage.setItem(key,'done');return true;}
 const t=bot.totals,match=bot.status==='match'&&!bot.fallback;
 if(match&&![t.people,t.points,t.gifts,t.rooms,t.tickets,t.users,t.balance].some(Boolean))return true;
 if(completed){localStorage.setItem(key,'1');return true;}
 let preview,problem;
 if(match){
  try{
   preview=await call('preview');
   if(preview.ticket&&!preview.roomsOnly&&preview.expected.settingsConflicts.length){
    const {settingsConflicts}=preview.expected;
    const settingsChoices=Object.fromEntries(settingsConflicts.map(k=>[k,'bot']));
    preview.expected={...await call('forecast',{ticket:preview.ticket,settingsChoices}),settingsConflicts};
   }
  }catch(err){problem=err.message;preview=null;}
  if(!valid())return false;
 }
 const ready=preview?.ticket&&!preview.fallback&&preview.fingerprint===bot.fingerprint;
 const title='먼치킨 봇 기록 이어서 쓰기';
 function stats(e){
  const waiting=new Set(e.pending.filter(p=>p.current).map(p=>p.candidate));
  const matched=preview.roomsOnly?0:preview.rows.filter(p=>!waiting.has(p.candidate)).length;
  const points=preview.roomsOnly?0:e.points-(live.totals.points||0);
  const count=!matched&&waiting.size?['보관할 청취자',waiting.size,'명']:['바로 쓸 청취자',matched,'명'];
  return '<div class="botTotals">'+[count,['추가 포인트',points,'점'],['후원 기록',preview.roomsOnly?0:t.gifts,'건'],['지난 방송',t.rooms,'회']]
   .map(([label,n,unit])=>'<div>'+label+'<strong>'+number(n||0)+unit+'</strong></div>').join('')+'</div>';
 }
 const box=dialog(title,'<article><img src="'+look.art.face+'" alt=""><h2>'+title+'</h2>'+(ready?stats(preview.expected):'')+
  (ready&&!preview.roomsOnly?botChoices(preview):'')+
  '<p role="status"></p><button class="soft" data-do="pending" hidden>대기 기록 보기</button>'+button('take',ready?'기록 옮겨 오기':'다시 확인하기','primary')+
  button('later','나중에','plain')+'</article>','sSetup botGuide');
 const note=$('[role=status]',box),take=$('[data-do=take]',box),body=$('article',box);
 explainChoices(body,ctx);
 const explainPending=e=>e.pending.length?pendingNote(e.pending)+' · 기록은 보관하고 방송 후에 연결해도 돼요.':'봇 원본은 그대로 둬요.';
 body.onchange=async event=>{
  if(!event.target.matches('select')||busy)return;
  busy=true;body.inert=true;
  try{
   const e=await call('forecast',{ticket:preview.ticket,settingsChoices:choicesOf(body)});
   if(!valid())return;
   $('.botTotals',body).outerHTML=stats(e);
   $('.botChanges',body)?.remove();
   $('.botChoices p',body).insertAdjacentHTML('afterend',changes(e));
   note.textContent=explainPending(e);
   explainChoices(body,ctx);
  }catch(err){note.textContent=err.message;recheck=true;take.textContent='다시 확인하기';}
  finally{busy=false;body.inert=false;}
 };
 note.textContent=ready?(preview.roomsOnly?'이미 옮겨 온 기록에 지난 방송만 더해요.':explainPending(preview.expected)):
  match?problem||'봇 기록이 바뀌었어요. 다시 확인해 주세요.':problems[bot.status]||'백업 날짜를 확인한 뒤 가져올 수 있어요.';
 let busy=false,accepted=false,recheck=!ready;
 box.oncancel=e=>{e.preventDefault();if(!busy)box.close('later');};
 body.onclick=async e=>{
  const action=e.target.closest('button')?.dataset.do;
  if(!action||busy||!valid())return;
  if(action==='pending'&&accepted)return box.close('pending');
  if(action==='later'||accepted)return box.close('later');
  if(recheck)return box.close('find');
  busy=true;body.inert=true;note.textContent='기록을 확인하고 있어요.';
  try{
   const result=await acceptImport(call,preview,body);
   if(result.reopenRequired)throw Error(reopenText(ctx));
   if(!valid()||!box.open)return;
   localStorage.setItem(key,'done');
   accepted=true;
   $('.botChoices',body)?.remove();
   await ctx.refresh();
   if(!result.status?.pending)return box.close('next');
   note.textContent=stillPending(result.status.pending)+' '+bankNote(result.status);
   $('[data-do=pending]',body).hidden=false;
   const labels=$('.botTotals',body);
   labels.firstElementChild.firstChild.textContent=labels.firstElementChild.firstChild.textContent==='보관할 청취자'?'보관한 청취자':'바로 쓸 청취자';
   take.textContent=result.status.totals.people?'다음':'방송 준비로';$('[data-do=later]',box).hidden=true;
  }catch(err){note.textContent=err.message;recheck=true;take.textContent='다시 확인하기';}
  finally{busy=false;body.inert=false;}
 };
 return new Promise(resolve=>box.addEventListener('close',()=>{
  if(box.returnValue&&!accepted)localStorage.setItem(key,'1');
  if(['find','pending'].includes(box.returnValue)&&valid())ctx.navigate('import',box.returnValue);
  resolve(['later','next'].includes(box.returnValue));
 },{once:true}));
}

export function recordImport(ctx){
 const {root,active}=ctx,account=ctx.bot.accountId;
 const {url,call}=recordCalls(account);
 let revision=0;
 root.id='recordImport';
 const keys='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8"/></svg>';
 root.innerHTML=`<div class="between"><h1>설정</h1><div class="row"><label class="row field">${ico('Search')}<input type="search" placeholder="설정 검색" aria-label="설정 검색"></label>
  <button data-do="settings" aria-label="설정 더 보기" class="icon">•••</button></div></div>
  <div class="between moveBar"><div class="row"><button data-do="account" class="plain">${look.title} ${ico('ChevronDown')}</button>세부 설정</div>
  <div class="row"><small id="moveSaved"></small><button data-do="undo" disabled>↶　되돌리기</button></div></div>
  <div class="moveColumns"><div class="pane moveNav" role="navigation" aria-label="세부 설정">
   ${button('account',ico('Users')+(has.air?'계정과 부계정':'스푼 계정'),'plain')+button('audio',ico('Mic')+'소리','plain')+button('hotkeys',keys+'단축키','plain')+
     button('phone',ico('Smartphone')+'휴대폰 연결','plain')}
   <button data-do="data" aria-current="page">${ico('Folder')}데이터와 백업</button>
   ${button('settings',ico('ChevronDown')+'더 보기')}
  </div><section class="pane moveData" aria-labelledby="moveTitle"><h2 tabindex="-1" id="moveTitle">데이터와 백업</h2>
  <h3>기록 옮기기</h3><div class="moveGroup">
  ${row(moveName,button('find',ico('Import')+'옮겨 오기','primary'),`이 PC의 먼치킨 봇 기록과 예전 ${my} 기록을 함께 찾아요.`)}
  <div class="row" hidden id="moveActions"></div>
  ${row('다른 봇 기록 옮겨 오기',button('other','옮겨 오기'),'구니, 에디봇, 에디냥, ZIZI')}
  ${row(`${my} 설정을 먼치킨 봇으로 보내기`,button('return','보내기'),'로그인 정보는 옮기지 않아요.')}
 </div><h3>백업과 복구</h3><div class="moveGroup">
  ${row('이 PC에 설정 백업','<div class="row">'+button('save','백업 만들기')+button('restore','되돌리기')+'</div>')}
 </div><p role="status"></p></section></div>`;
 const search=$('input[type=search]',root);
 search.oninput=()=>{
  const term=search.value.trim().toLowerCase();
  for(const item of root.querySelectorAll('.moveNav button,.moveGroup>.moveRow')){
   item.hidden=!item.textContent.toLowerCase().includes(term)&&!(item.closest('.moveGroup')&&
    ($('#moveTitle',root).textContent+item.parentElement.previousElementSibling.textContent).includes(term));
  }
  for(const group of root.querySelectorAll('.moveGroup')){
   group.hidden=group.previousElementSibling.hidden=!$('.moveRow:not([hidden])',group);
  }
 };
 function update(s){
  revision++;
  // 켤 때 저절로 가져오는 중 · 저절로 가져오지 못한 까닭 한 줄
  $('[role=status]',root).textContent=s.phase==='saving'?'먼치킨 봇 기록을 가져오고 있어요.':s.sync?.why?'먼치킨 봇 기록을 아직 못 가져왔어요. '+s.sync.why:s.sync?.skipped?'봇에 읽을 수 없는 룰렛 기록이 '+number(s.sync.skipped)+'줄 있어 그 줄만 빼고 가져왔어요.':s.sync?.wheels?.length?'봇에 새로 생긴 룰렛 '+number(s.sync.wheels.length)+`개를 ${my}에도 넣었어요: `+s.sync.wheels.join(', '):'';
  if(s.phase==='saving'){setTimeout(()=>{if(active())refresh();},1500);return;}
  const actions=$('#moveActions',root);
  $('#moveSaved',root).textContent='자동 저장됨';
  $('[data-do=undo]',root).disabled=!s.canUndo;
  actions.innerHTML=s.pending?'<small>'+bankNote(s)+'</small>'+button('pending','대기 기록 보기 · '+number(s.pending)+'명'):'';
  // 방송 중에 저절로 이은 사람: 누구를 왜 이었는지 보고 한 명씩 되돌린다.
  if(s.joins)actions.insertAdjacentHTML('beforeend',button('joined','저절로 이은 사람 · '+number(s.joins)+'명'));
  actions.hidden=!actions.children.length;
 }
 function refresh(){
  const request=++revision;
  call('status').then(s=>{if(active()&&revision===request)update(s);})
   .catch(e=>{if(active()&&revision===request)$('[role=status]',root).textContent=e.message;});
 }
 refresh();
 if(['find','pending'].includes(ctx.target))open(ctx.target);
 root.onclick=event=>{
  const id=event.target.closest('button')?.dataset.do;
  if(!id||$('dialog[open]')||!active())return;
  if(id==='account')return $('#rmProfile').click();
  if(['audio','hotkeys','phone','settings'].includes(id))return ctx.navigate('settings',String({audio:1,hotkeys:2,phone:3,settings:0}[id]));
  if(id==='data'){
   search.value='';search.oninput();
   $('.moveData',root).scrollTop=0;$('#moveTitle',root).focus();return;
  }
  open(id);
 };

 function open(id){
  const titles={find:moveName,other:'다른 봇 기록 옮겨 오기',return:`${my} 설정을 먼치킨 봇으로 보내기`,
   pending:'청취자 기록 확인',joined:'방송 중에 저절로 이은 사람',undo:'옮겨 오기를 취소할까요?',save:'이 PC에 설정 백업',restore:'백업과 복구'};
  const box=dialog(titles[id],'<section tabindex="-1"></section><p role="status"></p>','moveDialog');
  if(id==='pending'&&ctx.target==='pending')box.addEventListener('close',()=>{if(active())ctx.navigate('studio');},{once:true});
  const body=$('section',box),notice=$('[role=status]',box),valid=()=>active()&&box.open;
  let busy=false,kind='guni',vendorLabel,preview,live,rows,index=0,people,visitors=[],recentOnly=false,listing=false,sureDone=false;
  let bankOnly=false,searchText='';
  const chosen=new Map();
  let joinId;
  function showJoined(joins){
   const when=at=>new Date(at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'});
   paint(joins.length?'<div class="reunion"><div class="pairList">'+joins.map(j=>'<div class="between"><p>'+esc(j.nickname)+' <small>#'+number(j.number)+' · '+when(j.at)+' · '+(j.why==='live:tag'?'고유닉 일치':'닉네임 일치')+'</small></p>'+
    (j.undone?'<small>되돌렸어요</small>':`<button data-do="undoJoin" data-id="${esc(j.id)}" class="soft" aria-label="${esc(j.nickname)} 되돌리기">되돌리기</button>`)+'</div>').join('')+'</div></div>':'<p>저절로 이은 사람이 없어요.</p>');
  }
  let autoNote=null;
  // 방송 중 !기록찾기 신청·취소·연결이 오면 열어 둔 목록만 다시 받아요(./import-asks.js, 2026-12-22 지원 님 "고쳐 줘").
  const askWatch=watchAsks({ctx,box,body,notice,call,valid,view:{get rows(){return rows;},get visitors(){return visitors;},chosen,
   get busy(){return busy;},set busy(on){busy=on;},showList:()=>showList(),empty:()=>paint('<p>확인할 기록이 없어요.</p>'),
   update(pending,found){rows=pending.rows;people=found;visitors=pending.visitors||[];index=Math.min(index,Math.max(0,rows.length-1));}}});
  function paint(html){
   askWatch.list(false);
   body.innerHTML=html;
   box.scrollTop=0;
   body.focus({preventScroll:true});
  }
  function showVendor(){
   vendorLabel=null;
   const tips={edinyang:'에디냥에서 내보낸 설정 파일(.json)',edibot:'act_data.json과 함께 config.json, roulette_history.json 또는 data.json과 won-config.json',
    zizi:'통합 번들팩의 storage.db와 storage.json'};
   paint(`<div class="moveTabs">${Object.entries(names).map(([key,name])=>
    `<button data-do="${key}" aria-pressed="${key===kind}">${name}</button>`).join('')}</div>`+
    (kind==='guni'?`<label>구니 명령어와 답장을 한 줄씩 붙여 넣어 주세요. 청취자 기록은 아래에서 자동으로 찾을 수 있어요.<textarea rows="6" aria-label="명령어와 답장"></textarea></label>`:
    `<label>${tips[kind]}<input type="file" ${kind==='edinyang'?'accept=".json"':'multiple accept=".json,.db,.db-wal"'}></label>`)+
    button('vendor','가져올 내용 확인','primary')+'<div data-record-finder></div>');
   mountRecordFinder($('[data-record-finder]',body),async info=>{
    if(!valid()||busy)return;
    const data=info.kind==='edinyang'?{kind:info.kind,text:info.text}:{kind:info.kind,files:info.files};
    data.sections=info.sections;
    vendorLabel=info.format==='CSV'?'청취자 CSV':info.kind==='zizi'?'구니 (ZIZI)':names[info.kind];
    try{await run('vendor',data);}finally{vendorLabel=null;}
   });
  }
  const backup=()=>`<details ${preview?.ticket?'':'open'}><summary>전체 백업 파일에서 가져오기</summary>
   <input type="file" accept=".munchkin,.json" aria-label="먼치킨 전체 백업">${button('file','가져올 내용 확인')}</details>`;
  function showPreview(report,selected={}){
   preview=report;
   if(!report.ticket){
    if(report.status==='unknown'&&report.localOwner){
     paint('<h3>이 PC에서 내 방송 확인하기</h3>'+
      '<p>먼치킨 봇에 DJ 번호가 아직 없어요. '+(report.fromFile?'선택한 파일은 적용하지 않았어요. ':'')+'</p>'+
      `<p>이 PC에 있는 봇의 최근 방송과 ${my}의 방송 계정을 대조해요. 필요하면 스푼에 방송 번호로 DJ를 확인해요.</p>`+
      '<small>봇을 사용한 PC에서 진행해 주세요. 확인 후 옮길 내용을 먼저 보여 드려요.</small>'+
      button('verifyBot','내 방송 확인하기','primary')+backup());
     return;
    }
    paint(`<p>${esc(problems[report.status]||'원본을 확인해 주세요.')}</p><h3>예전 ${my} 기록</h3>${totals(live.totals)}${backup()}${button('find','다시 찾기')}`);
    return;
   }
   const {expected:e,totals:t,fallback,duplicate}=report;
   if(report.roomsOnly){
    paint('<p>이미 옮겨 온 기록에 지난 방송 '+number(t.rooms)+'회의 요약과 남아 있는 시간대별 통계를 추가해요.</p>'+
     button('confirm','지난 방송 옮겨 오기','primary'));
    return;
   }
   const title=report.verifiedBot?report.djName+' 님의 방송을 확인했어요. 이 PC의 먼치킨 봇 기록이에요.':id==='other'?(vendorLabel||names[kind])+'에서 가져올 내용':fallback?'지금 기록을 읽을 수 없어요.':
    report.localBot?`${named('와')} 먼치킨 봇 기록을 확인했어요.`:`예전 ${my} 기록과 먼치킨 봇 기록을 확인했어요.`;
   const date=fallback&&report.createdAt?new Date(report.createdAt).toLocaleString('ko-KR'):'날짜 미상';
   const expanded=$('.botChoices details',body)?.open;
   const grant=$('[data-managers]',body)?.checked;
   const conflicts=report.localBot?botChoices(report):e.settingsConflicts.map(k=>select(k,labelFor(k),report.vendorKey&&k!=='settings.shieldCount'?[sides[1],sides[0]]:sides)).join('');
   const current=e.pending.filter(r=>r.current),older=e.pending.filter(r=>!r.current);
   const waiting=new Set(current.map(r=>r.candidate));
   const matched=report.rows.filter(r=>!waiting.has(r.candidate));
   const list=(title,items)=>`<div>${title} · ${number(items.length)}명${items.length?
    `<ul tabindex="0" aria-label="${title}">${items.map(r=>`<li>${esc(r.nickname)} @${esc(r.tag)} ${esc(rights(r))}</li>`).join('')}</ul>`:''}</div>`;
   paint(`<p>${title}</p>${fallback?`<small>마지막 정상 백업 · ${esc(date)}<br>${esc(report.missing)}. 이후 받은 선물과 지급 내역은 빠질 수 있어요.</small>`:''}
    ${report.verifiedBot?'<small>원본은 그대로 남아요. 연결 대기 중인 청취자는 아래 예상 합계에 포함되지 않아요.</small>':''}${totals(t)}${(report.warnings||[]).map(w=>`<small>${esc(w)}</small>`).join('')}
    ${duplicate?'<p>이미 받아온 기록이에요.</p>':`<div class="movePair">${list('저절로 맞은 사람',matched)}${list('확인할 사람',current)}
     ${older.length?list('이전 기록에서 보류한 사람',older):''}
     ${e.managerAdded?.length?list('매니저 권한 추가',e.managerAdded):''}
     </div>
     ${row('받아온 뒤 청취자',number(e.people)+'명')}
     ${row('잔액 합계',number(live.totals.balance)+' → '+number(e.balance)+'스푼')}
     ${row('포인트 합계',number(live.totals.points||0)+' → '+number(e.points||0)+'점')}
     ${e.pending.length?'<small>'+pendingNote(e.pending)+'</small>':''}
     ${report.localBot?'':managerChoice(e)+changes(e)}
     ${report.localBot?conflicts:conflicts?'<h3>서로 다른 설정</h3>'+conflicts:''}
     ${button('confirm',ico('Import')+(report.verifiedBot?'내 계정으로 옮겨 오기':fallback?'백업에서 옮겨 오기':'확인하고 옮겨 오기'),'primary')}`}
     ${id==='other'?button('other','다시 고르기','plain'):backup()}`);
   if(grant&&$('[data-managers]',body))$('[data-managers]',body).checked=true;
   for(const field of body.querySelectorAll('select[data-key]')){
    if(selected[field.dataset.key])field.value=selected[field.dataset.key];
    field.onchange=()=>{explainChoices(body,ctx);void run('forecast');};
   }
   explainChoices(body,ctx);
   const details=$('.botChoices details',body);
   if(expanded&&details){
    details.open=true;
    details.scrollIntoView({block:'nearest'});
   }
  }
  const requestNote='<small>청취자가 직접 신청했어요. 아직 본인 확인을 마치지 않았어요. 같은 사람인지 확인한 뒤 연결해 주세요.</small>';
  function showList(){
   const recent=rows.filter(r=>r.recent),asks=visitors.filter(p=>p.requested);
   const banks=r=> r.sides||[r];
   const largest=r=>Math.max(0,...banks(r).map(s=>s.balance||0));
   const funded=rows.filter(largest).length;
   const note=autoNote?.count?'<p class="moveNote">기다리던 '+number(autoNote.count)+'명을 저절로 이었어요.<br>설정의 되돌리기로 한 번에 되돌릴 수 있어요.</p>':'';
   paint(`<div class="reunion">
    <div class="between"><h3>다시 만난 후보 ${number(recent.length)}명</h3><small>직접 신청 ${number(asks.length)}명</small></div>
    <p>${esc(pendingNote(rows))}</p>${note}
    ${sureRows().length?button('sure','확실한 짝 '+number(sureRows().length)+'명 한 번에 연결','primary'):''}
    ${asks.length?requestNote:'<small>닉네임만 같으면 다른 사람일 수 있어요. 후보를 눌러 같은 사람인지 확인한 짝만 골라 주세요.</small>'}
    ${asks.length?'<details><summary>신청한 청취자 보기</summary>'+asks.map(p=>'<p>'+esc(person(p))+'</p>').join('')+'</details>':''}
    <div class="moveTabs"><button data-do="recent">최근 방송</button><button data-do="allRows">대기 전체 ${number(rows.length)}</button><button data-do="funded">잔액 있음 ${number(funded)}</button></div>
    <input type="search" aria-label="봇 기록 검색" placeholder="닉네임, 고유닉, 봇 번호 또는 잔액 검색">
    <label class="pickAll"><input type="checkbox" data-pickall> <span></span></label>
    <div class="pairList"></div>
    <small>방송 중 봇이 켜져 있으면 청취자가 !기록찾기 또는 !기록찾기 예전닉네임으로 신청할 수 있어요.</small>
    ${button('batch','선택한 사람 연결','primary')}
   </div>`);
   askWatch.list(true);
   const list=$('.pairList',body),search=$('input[type=search]',body),save=$('[data-do=batch]',body),all=$('[data-pickall]',body);
   search.value=searchText;
   let visible=[];
   const single=()=>visible.filter(({r})=>r.selectable);
   const takenBy=n=>[...chosen].find(([,to])=>to===n)?.[0];
   const updateCount=()=>{
    save.disabled=!chosen.size;
    save.textContent=chosen.size?number(chosen.size)+'명 연결하기':'선택한 사람 연결';
    const one=single();
    all.closest('label').hidden=!one.length;
    all.checked=one.length>0&&one.every(({i})=>chosen.has(i));
    $('span',all.closest('label')).textContent='후보가 한 명인 '+number(one.length)+'명 모두 선택';
   };
   function render(){
    searchText=search.value;
    const query=searchText.trim().toLowerCase();
    const amount=query.replace(/[,\s]/g,'').replace(/스푼$/,'');
    visible=rows.map((r,i)=>({r,i})).filter(({r})=>(!recentOnly||r.recent)&&(!bankOnly||largest(r))&&
     (!query||banks(r).some(s=>s.balance!=null&&String(s.balance)===amount)||
      [r.nickname,r.tag,'@'+r.tag,r.botNumber,...r.matches.flatMap(p=>[p.nickname,p.tag,'#'+p.number])].some(v=>String(v||'').toLowerCase().includes(query))));
    if(bankOnly)visible.sort((a,b)=>largest(b.r)-largest(a.r));
    const mode=recentOnly?'recent':bankOnly?'funded':'allRows';
    for(const b of body.querySelectorAll('.moveTabs button'))b.setAttribute('aria-pressed',String(b.dataset.do===mode));
    list.innerHTML=visible.map(({r,i})=>{
     const p=r.matches[0],who=r.nickname||'이름 없음';
     const hint=r.sure?(r.requested?'직접 신청 · 확실한 짝':'확실한 짝'):r.requested?'직접 신청 · 본인 미확인':r.recent?'최근 방문':r.number?'항목 확인':'';
     // 후보가 여럿이면 목록에서 바로 한 명을 눌러 골라요. 고른 사람은 다른 줄에서 고를 수 없어요.
     const chips=r.pickable&&!r.sure?'<span class="pickChips">'+r.matches.filter(m=>!m.assigned).slice(0,4).map(m=>{
      const other=takenBy(m.number),on=chosen.get(i)===m.number;
      return '<button class="soft" data-choose="'+i+'" data-to="'+m.number+'" aria-pressed="'+on+'"'+(other!=null&&other!==i?' disabled':'')+'>'+esc(person(m))+'</button>';
     }).join('')+'</span>':'';
     const sureTo=r.sure&&(r.matches.find(m=>m.number===r.sure.to)||people?.find(m=>m.number===r.sure.to)||{number:r.sure.to});
     const dest=sureTo?person(sureTo):r.pickable?'':r.matches.length>1?'후보 '+number(r.matches.length)+'명 · 상세에서 확인':p?person(p):'상세에서 직접 찾기';
     return `<div class="pairLine">
      <label>${r.selectable?'<input type="checkbox" data-pick="'+i+'" '+(chosen.has(i)?'checked':'')+'>':''}
       <span><b>${esc(who)} ${botTag(r)}</b> ${hint?'<em>'+hint+'</em>':''}
       <small>${r.sides?r.sides.map(s=>'@'+esc(s.tag)+' · '+esc(rights(s))).join('<br>'):esc(rights(r))}</small>${dest?'→ '+esc(dest):'→ 같은 사람을 눌러 주세요'}
       ${p&&r.matches.length===1&&!r.pickable?`<small>${my} · `+esc(rights(p)||'기록 없음')+'</small>':''}</span></label>
      ${chips}<button class="soft" data-do="inspect" data-index="${i}">상세</button></div>`;
    }).join('')||'<p>'+(recentOnly||bankOnly?'이 목록에는 없어요. 대기 전체에서도 확인해 주세요.':query?`검색 결과가 없어요. 봇 원본과 ${my} 통장을 확인한 뒤 연결해 주세요.`:'확인할 사람이 없어요.')+'</p>';
    updateCount();
   }
   list.onchange=e=>{
    const i=Number(e.target.dataset.pick);
    if(!Number.isInteger(i))return;
    if(e.target.checked&&takenBy(rows[i].matches[0].number)==null)chosen.set(i,rows[i].matches[0].number);else chosen.delete(i);
    render();
   };
   list.addEventListener('click',e=>{
    const chip=e.target.closest('[data-choose]');
    if(!chip)return;
    e.preventDefault();e.stopPropagation();
    const i=Number(chip.dataset.choose),to=Number(chip.dataset.to);
    if(chosen.get(i)===to)chosen.delete(i);else if(takenBy(to)==null)chosen.set(i,to);
    render();
   },true);
   all.onchange=()=>{
    for(const {r,i} of single()){
     if(all.checked){if(takenBy(r.matches[0].number)==null)chosen.set(i,r.matches[0].number);}
     else chosen.delete(i);
    }
    render();
   };
   search.oninput=render;
   render();
  }
  // 후원 기록이나 고유닉이 똑같이 맞는 짝만 서버가 골라요. 누르기 전에는 아무것도 잇지 않아요.
  function sureRows(){return (rows||[]).filter(r=>r.sure);}
  function reviewSure(){
   const sure=sureRows();
   if(!sure.length)return;
   const target=n=>people?.find(p=>p.number===n)||{number:n};
   paint('<h3>'+number(sure.length)+'명을 이어요.</h3><p>후원 기록이나 고유닉이 똑같이 맞는 사람만이에요.<br>한 번에 되돌릴 수 있어요.</p>'+
    '<details><summary>명단 보기</summary><div class="pairList">'+sure.map(r=>
     '<p>'+esc(r.nickname)+' @'+esc(r.tag)+' → '+esc(person(target(r.sure.to)))+' <small>'+(r.sure.why==='sure:gift'?'후원 기록 일치':'고유닉 일치')+'</small></p>').join('')+
    '</div></details>'+button('backList','그만두기')+button('commitSure','연결','primary'));
  }
  function reviewPairs(){
   const requested=[...chosen.keys()].some(i=>rows[i].requested);
   if(!chosen.size)return;
   paint('<h3>선택한 '+number(chosen.size)+'명을 연결할까요?</h3>'+(requested?requestNote:'')+'<div class="pairList">'+[...chosen].map(([i,to])=>{
    const r=rows[i];
    return '<p>'+esc(r.nickname)+' '+botTag(r)+' → '+esc(person(r.matches.find(p=>p.number===to)||{number:to}))+'<small>'+esc(rights(r))+'</small></p>';
   }).join('')+'</div><small>양쪽에 다른 수량이 있으면 그 항목은 따로 확인해요.</small>'+
    button('backList','다시 선택')+button('commitPairs','확인하고 연결하기','primary'));
  }
  function showCandidate(){
   const r=rows[index],reason=r.reasons.person;
   const blocked={'split-uncertain':'후원 영수증과 현재 잔액으로 주인을 확정할 수 없어 연결을 보류했어요.','split-held':'후원은 영수증별로 연결했어요. 나머지 기록은 주인을 확인할 수 없어 보류했어요.',ambiguous:'원본에서 같은 사람의 기록이 겹쳐요.',erased:'지운 기록은 다시 연결할 수 없어요.',changed:'이미 다른 번호와 연결됐어요.'}[reason]||
    (Object.values(r.reasons).includes('pending')?'처리 중인 구매나 포인트 거래가 있어요. 원본과 현재 통장에서 거래를 완료하거나 취소한 뒤 최신 기록을 다시 받아 주세요.':
     r.reasons.wheel==='differentDefinition'?'같은 번호의 룰렛 내용이 달라요. 기존 룰렛권을 보관했어요.':
     r.reasons.wheel==='sharedWallet'?'같은 통장을 쓰는 다른 청취자의 룰렛권이 있어요. 두 기록을 따로 보관했어요.':
     r.reasons.wheel==='missingDefinition'?'이 권리를 쓸 룰렛이 없어요. 해당 룰렛 설정이 있는 원본을 다시 가져와 룰렛 설정에서 가져올 기록 사용을 선택해 주세요.':'');
   const options=r.number?r.matches:[...new Map([...r.matches,...visitors,...people].map(p=>[p.number,p])).values()];
   const origins=[['','선택해 주세요'],['official','공식 번호'],['old','이전 고유닉']];
   const split=r.sides?select('split','사용할 원본',[...origins,['combine','두 기록 합치기']])+'<div id="moveSplit"></div>':'';
   paint(`${listing?button('backList','목록으로','plain'):''}<div class="between">${button('prev','이전','plain')}${index+1} / ${rows.length}${button('next','다음','plain')}</div>
    <h3>${esc(r.nickname)} ${botTag(r)}</h3><small>${rights(r)}</small>
    ${r.sides?.map(s=>row('@'+s.tag,rights(s))).join('')||''}
    ${blocked||!options.length?`<p>${blocked||'연결할 청취자가 없어요.'}</p>`:
     (options.length>1?`<input type="search" aria-label="${my} 청취자 검색" placeholder="${my} 닉네임 또는 번호 검색">`:'')+
     select('to','연결할 청취자',[['','번호를 선택해 주세요'],...options.map(p=>[p.number,person(p)+(visitors.some(v=>v.number===p.number&&v.requested)?' · 직접 신청 · 본인 미확인':'')])])+
     '<small id="moveCurrent"></small>'+(r.requested||options.some(p=>visitors.some(v=>v.number===p.number&&v.requested))?requestNote:'')+split+Object.keys(r.reasons).filter(k=>k!=='person').map(k=>select(k,labelFor(k),
      r.proposals?.[k]!=null?[...sides,['delta',`봇 기록에 이후 ${my} 거래 반영 · `+number(r.proposals[k])]]:sides)).join('')+
     button('merge','확인하고 연결하기','primary')}`);
   $('[data-do=prev]',body).disabled=index===0;
   $('[data-do=next]',body).disabled=index===rows.length-1;
   const to=$('[data-key=to]',body);
   if(to){
    to.onchange=()=>$('#moveCurrent',body).textContent=to.value?'현재 · '+rights(options.find(p=>p.number===+to.value)):'';
    if(r.number){to.value=String(r.number);to.onchange();}
   }
   const filter=$('input[type=search]',body);
   if(filter)filter.oninput=()=>{
    const q=filter.value.trim().toLowerCase();
    to.value='';to.onchange();
    for(const opt of to.options)opt.hidden=!!opt.value&&!opt.text.toLowerCase().includes(q);
   };
   const origin=$('[data-key=split]',body);
   if(origin)origin.onchange=()=>$('#moveSplit',body).innerHTML=origin.value==='combine'?
    r.splitConflicts.map(k=>select(k,labelFor(k),origins)).join(''):'';
  }
  const choices=()=>choicesOf(body);
  async function request(action,picked){
   if(action==='forecast'){
    const selected=choices(),ticket=preview.ticket;
    $('[data-do=confirm]',body).disabled=true;
    const expected=await call('forecast',{ticket,settingsChoices:selected});
    if(valid())showPreview({...preview,expected:{...expected,settingsConflicts:preview.expected.settingsConflicts}},selected);
    return;
   }
   if(Object.hasOwn(names,action)){kind=action;showVendor();return;}
   if(action==='other'){showVendor();return;}
   if(action==='prev'||action==='next'){index+=action==='prev'?-1:1;showCandidate();return;}
   if(['backList','recent','allRows','funded'].includes(action)){
    if(action!=='backList'){recentOnly=action==='recent';bankOnly=action==='funded';}
    showList();return;
   }
   if(action==='inspect'){showCandidate();return;}
   if(action==='batch'){reviewPairs();return;}
   if(action==='sure'){reviewSure();return;}
   if(action==='commitSure'){
    const sure=sureRows();
    if(!sure.length)return;
    const result=await call('merge',{generation:sure[0].generation,sure:true,pairs:sure.map(r=>({candidate:r.candidate,to:r.sure.to}))});
    if(!valid())return;
    sureDone=true;
    if(result.reopenRequired){paint('<p>'+reopenText(ctx)+'</p>');return;}
    update(result.status);
    paint('<h3>'+number(result.connected)+'명을 연결했어요.</h3>'+
     (result.reviewCount?'<p>'+number(result.reviewCount)+'명은 양쪽 기록이 달라 확인할 항목이 남았어요.</p>':'')+
     button('undo','한 번에 되돌리기')+
     (result.status.pending?button('pending','남은 기록 확인 · '+number(result.status.pending)+'명'):'')+button('done','확인','primary'));
    return;
   }
   if(action==='commitPairs'){
    const pairs=[...chosen].map(([i,to])=>({candidate:rows[i].candidate,to}));
    const result=await call('merge',{generation:rows[0].generation,pairs});
    if(!valid())return;
    sureDone=true;
    if(result.reopenRequired){paint('<p>'+reopenText(ctx)+'</p>');return;}
    update(result.status);
    paint('<h3>'+number(result.connected)+'명을 연결했어요.</h3>'+
     (result.reviewCount?'<p>'+number(result.reviewCount)+'명은 양쪽 기록이 달라 확인할 항목이 남았어요.</p>':'')+
     button('undo','한 번에 되돌리기')+
     (result.status.pending?button('pending','남은 기록 확인 · '+number(result.status.pending)+'명'):'')+button('done','확인','primary'));
    return;
   }
   if(action==='restore'){
    live=await call('status');
    if(valid())paint(backup());
   }else if(action==='find'){
    const found=await call('find');
    if(!valid())return;
    live=found.live;update(live);
    const report=found.bot.status==='match'?await call('preview'):found.bot;
    if(!valid())return;
    showPreview({...report,localBot:true});
    if(report.expected?.settingsConflicts?.length&&!report.duplicate&&!report.roomsOnly)await request('forecast');
   }else if(action==='verifyBot'){
    const report=await call('verifyBot');
    if(!valid())return;
    showPreview({...report,localBot:true});
    if(report.expected?.settingsConflicts?.length&&!report.duplicate)await request('forecast');
  }else if(action==='file'){
    const file=filesOf(body,Infinity)[0];if(file.size>4*1024**3)throw Error('이사 파일이 너무 커요(4GB까지).');
    const report=await patient(()=>transfer(url('preview')+'&file=1',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:file}));
    if(valid())showPreview({...report,fromFile:true});
   }else if(action==='vendor'){
    const data=picked||await vendorInput(body,kind);
    if(!valid())return;
    live=await call('status');
    if(!valid())return;
    const report=await call('vendor',data);
    if(valid()){
     showPreview(report);
     if(report.expected?.settingsConflicts?.length&&!report.duplicate)await request('forecast');
    }
   }else if(action==='joined'||action==='undoJoin'){
    if(action==='undoJoin'){await call('undoJoin',{id:joinId});if(!valid())return;refresh();}
    const {joins=[]}=await call('pending');
    if(valid())showJoined(joins);
   }else if(action==='pending'){
    const pending=await call('pending');
    if(!valid())return;
    rows=pending.rows;askWatch.loaded(pending);
    if(!rows.length){paint('<p>확인할 기록이 없어요.</p>');return;}
    index=Math.min(index,rows.length-1);
    people=(await call('people')).rows;
    if(!valid())return;
    visitors=pending.visitors||[];chosen.clear();autoNote=pending.autoNote||null;
    recentOnly=false;bankOnly=false;searchText='';
    listing=rows.some(r=>r.official)&&(rows.length>1||recentOnly||!people.length||rows[0].selectable||rows[0].pickable||rows.some(r=>r.sure));
    if(listing)showList();else showCandidate();
   }else if(action==='return'||action==='undo'||action==='save'){
    live=await call('status');
    if(!valid())return;
    paint(totals(live.totals)+(action==='undo'?button('revert','취소하기','primary'):action==='save'?button('backup','백업 만들기','primary'):
     `<p>먼치킨 봇의 백업에서 이 파일을 불러와 복원해 주세요.</p><small>로그인 정보는 옮기지 않아요.</small>${button('export','복구 사본 준비','primary')}`));
   }else if(action==='export'||action==='backup'){
    let blob;
    try{blob=await transfer(url(action),{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({generation:live.recovery,defenseChoice:choices().defenseChoice})},true);
    }catch(error){
     if(error.code!=='DEFENSE_CHOICE')throw error;
     const problem=error.problem;
     const options=[['','선택해 주세요'],['bot','봇 수량 유지'],['live',`${my} 수량 사용`]];
     if(problem.combined>=0)options.push(['combine',`봇 수량에 ${my}에서 바뀐 만큼 더하기 · `+number(problem.combined)+'개']);
     if(valid())paint(`<p>${esc(problem.error)}</p>`+select('defenseChoice','룰렛 방어권',options)+button('export','복구 사본 준비','primary'));
     return;
    }
    if(!valid())return;
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);link.download=`${look.file}.munchkin`;link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    box.close();
   }else{
    let result;
    if(action==='confirm')result=await acceptImport(call,preview,body);
    else if(action==='revert')result=await call('undo',{generation:live.recovery});
    else if(action==='merge'){
     const {to,...fields}=choices(),r=rows[index];
     result=await call('merge',{candidate:r.candidate,generation:r.generation,to:+to,choices:fields});
    }else return;
    if(action==='confirm'&&preview.localBot&&!result.review)localStorage.setItem(laterKey(account),'done');
    if(!valid()){if(active())refresh();return;}
    if(result.review){paint('<p>이후에 달라진 기록이 있어 취소하지 않았어요. 잔액과 내역을 확인해 주세요.</p>');return;}
    const status=result.status||await call('status');
    if(!valid())return;
    update(status);
    // 방금 되돌린 것이 확실한 짝 묶음일 때만 그 문구를 써요.
    const undidSure=action==='revert'&&sureDone;
    sureDone=false;
    if(result.reopenRequired){
     paint('<p>'+(onAir(ctx)?reopenText(ctx):'기록은 저장했지만 다시 열지 못했어요. 앱을 재시작해 저장된 기록을 확인해 주세요.')+'</p>'+button('done','확인','primary'));
     return;
    }
    if(action==='merge'&&status.pending)return request('pending');
    const title=action==='revert'?(undidSure?'연결을 한 번에 되돌렸어요.':'옮겨 오기를 취소했어요.'):action==='merge'?'연결했어요.':'내 기록을 옮겨 왔어요.';
    const waiting=bankNote(status);
    paint(`<p>${title}</p>${status.pending?`<div class="moveWaiting"><b>${stillPending(status.pending)}</b>
     ${waiting?'<strong>'+waiting+`</strong><small>이 금액은 아래 ${my} 잔액에 포함되지 않아요.</small>`:''}
     ${button('pending','대기 기록 보기','primary')}</div>`:''}
     <h3>현재 ${my} 기록</h3>${totals(status.totals)}${button('done','닫기',status.pending?'soft':'primary')}`);
   }
  }
  async function run(action,picked){
   if(!valid()||busy)return;
   if(action==='done'){box.close();return;}
   if(action==='merge')for(const field of body.querySelectorAll('select'))if(!field.reportValidity())return;
   busy=true;
   body.inert=true;notice.textContent=action==='verifyBot'?'지난 방송의 DJ를 확인하고 있어요.':'기록을 확인하고 있어요.';
   try{await request(action,picked);if(valid())notice.textContent='';}
   catch(e){if(valid()){notice.textContent=e.message||'기록을 확인하지 못했어요. 다시 시도해 주세요.';notice.scrollIntoView({block:'nearest'});}}
   finally{busy=false;body.inert=false;if(valid()&&!body.contains(document.activeElement))body.focus({preventScroll:true});}
  }
  box.onclick=e=>{
   const target=e.target.closest('button'),action=target?.dataset.do;
   if(action==='inspect'&&!busy)index=Number(target.dataset.index);
   if(action==='undoJoin'&&!busy)joinId=target.dataset.id;
   if(action)void run(action);
  };
  void run(id);
 }
}
