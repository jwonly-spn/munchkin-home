// 무무 사용법 00b5d595의 질문·상담 화면. 봇 설치판에서는 bbang 폴더가 제외된다.
import {enterKey} from '../calm-ui.js';
import {topics,match,steps} from './guide-topics.js';
import {canAsk,kakaoReady,openWay} from '../support-choice.js';
import {visibleTips} from '../help-bot.js';
import {botWords} from '../help-bot-data.js';
import {destinationFor,isLocked,openDestination} from './find.js';

const journey=['start-records','spoon-link','broadcast','fixed-manager'];
const label=id=>topics.get(id)?.title||'';
const problems=['bot-not-joining','wrong-account','greeting-late','grant-mistake','update','report-file'];
function add(root,tag,text,cls){
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(text)el.textContent=text;
 root.append(el);return el;
}
function button(root,title,action,cls){
 const b=add(root,'button',title,cls);b.type='button';b.onclick=action;return b;
}

export function mountGuide(ctx,closeGuide,help){
 const host={close:closeGuide,chat:{discord:canAsk(),kakaoReady,open:(way,notify)=>openWay(way,{notify})}};
  const pane=add(help.dock,'div','','botGuide');pane.id='bot-guide';pane.setAttribute('role','dialog');
 pane.setAttribute('aria-label','사용법 물어보기');
 const head=add(pane,'div','','ugHead');
 const logo=add(head,'img');logo.src='/bot/mascot/peek-happy.webp';logo.width=35;logo.height=35;logo.alt='';
 add(head,'h2','사용법 물어보기');
 const stack=[];
 const current=()=>stack.at(-1)?.name||'';
 const back=button(head,'‹',()=>{stack.pop();render()});
 const hide=button(head,'−',()=>collapse(true));
 const close=button(head,'×',()=>{host.close()});
 for(const [b,title] of [[back,'이전 답변'],[hide,'사용법 접기'],[close,'대화 끝내기']]){b.setAttribute('aria-label',title);b.title=title}
 const body=add(pane,'div','','ugBody');body.setAttribute('aria-live','polite');
 const foot=add(pane,'div','','ugFoot');
 const pred=add(foot,'div','','ugSuggest');
 const form=add(foot,'form');
 const input=add(form,'input');input.type='text';input.maxLength=200;input.placeholder='궁금한 것을 적어 주세요';
 input.setAttribute('aria-label','사용법 질문');input.autocomplete='off';input.spellcheck=false;
 const submit=add(form,'button','↑');submit.type='submit';submit.setAttribute('aria-label','질문하기');
 add(foot,'small','질문은 외부로 자동 전송되지 않아요.');
 let drawn=false;
 function collapse(on,refresh=false){
  pane.classList.toggle('ugSmall',on);
  help.expanded(!on,on);
  if(on){reset();clearTimeout(timer);return;}
  // 접었다 펴는 동안 입력칸과 답변, 스크롤을 그대로 둬요.
  if(!drawn||refresh){drawn=true;render();}
  else input.focus({preventScroll:true});
 }

 let drag;
 head.onpointerdown=e=>{
  if(e.target.closest('button')||e.button!==0)return;
  const r=pane.getBoundingClientRect();
  drag={x:e.clientX-r.left,y:e.clientY-r.top,height:r.height};
  head.setPointerCapture(e.pointerId);
 };
 head.onpointermove=e=>{
  if(!drag)return;
  const r=pane.getBoundingClientRect(),z=document.body.currentCSSZoom||1;
  const x=Math.max(0,Math.min(innerWidth-r.width,e.clientX-drag.x));
  const y=Math.max(0,Math.min(innerHeight-drag.height,e.clientY-drag.y));
  pane.style.inset=y/z+'px auto auto '+x/z+'px';pane.style.height=drag.height/z+'px';
 };
 head.onlostpointercapture=()=>{drag=null};
 const reset=()=>{pane.style.inset='';pane.style.height=''};
 window.addEventListener('resize',reset);
 function open(name,question=label(name),typed=false,candidates=[]){
  stack.push({name,question,typed,candidates});
  if(stack.length>32)stack.shift();
  collapse(false,true);
 }
 function select(parent,ids,q){
  for(const id of new Set(ids)){
   if(!topics.has(id))continue;
   const b=button(parent,label(id),()=>open(id,q,!!q),'ugChoice');b.dataset.topic=id;
  }
 }
 function catalog(){
  const detail=add(body,'details','','ugCatalog');add(detail,'summary','기능별로 찾아보기');
  const groups=new Map();
  for(const {id,row} of topics.values()){
   const title=row?.[4]?.split(' → ')[0]||'기타';
   if(!groups.has(title))groups.set(title,[]);
   groups.get(title).push(id);
  }
  for(const [title,ids] of groups){
   const list=add(detail,'details');add(list,'summary',title+'　'+ids.length);
   list.ontoggle=()=>{if(list.open&&!list.querySelector('button'))select(list,ids)};
  }
 }
  function chatOptions(question){
  const area=add(body,'div','','ugChat');
  const note=add(area,'p','질문과 진단 자료는 자동으로 전송되지 않아요.','ugSub');
  const actions=add(area,'div','','ugChannels');
  const result=add(area,'p','','ugStatus');
  result.setAttribute('role','status');
  const say=message=>{result.textContent=message};
  let busy=false;
  function channel(way,title){
   const b=button(actions,title,async()=>{
    if(busy||b.disabled)return;
    busy=true;
    say('여는 중이에요…');
    try{await host.chat.open(way,say)}
    catch{say('열지 못했어요. 잠시 뒤 다시 시도해 주세요.')}
    finally{busy=false}
   },'ugChannel');
   b.dataset.way=way;
   return b;
  }
  const kakao=channel('kakao','카카오톡 ↗');
  const discord=channel('discord','디스코드 ↗');
  discord.disabled=!host.chat?.discord;
  kakao.disabled=true;
  Promise.resolve().then(()=>host.chat?.kakaoReady()).catch(()=>false).then(ready=>{
   if(!area.isConnected)return;
   kakao.disabled=!ready;
   if(ready)return;
   kakao.textContent='카카오톡 준비 중';
   if(discord.disabled)say('지금 앱에서 열 수 없어요. 먼치킨.com의 문의 안내를 이용해 주세요.');
  });
  if(question){
   note.textContent='질문만 복사해 채팅창에 붙여 넣을 수 있어요. 보내기 전에 개인정보는 빼 주세요.';
   const copy=button(area,'질문 복사',async()=>{
    try{
     await navigator.clipboard.writeText(question);
     say('질문만 복사했어요. 채팅창에서 확인하고 직접 보내 주세요.');
    }catch{
     if(!area.isConnected)return;const range=document.createRange();range.selectNodeContents(body.querySelector('.ugQuestion'));
     window.getSelection().removeAllRanges();window.getSelection().addRange(range);
     say('질문을 선택했어요. Ctrl+C로 복사해 주세요.');
    }
   },'ugCopy');
   copy.setAttribute('aria-label','지금 질문만 복사');
  }
 }
 function chatLink(question){
  button(body,'AI 챗봇에 더 물어보기',()=>open('ai',question||'AI 챗봇에 물어보기',!!question),'ugAsk');
 }

 function reportLink(){button(body,'오류 확인과 문제 보고',()=>open('report-file'),'ugLink')}
 function action(entry){
  const {row}=entry;
  if(!row)return;
  const d=destinationFor(row);
  // ‘바로 실행’은 전달하지 않는다. 검색 자체가 상태를 바꾸는 항목도 제외한다.
  if(!d.page&&!d.tool||['quiet','theme'].includes(row[2]))return;
  if(!ctx.status()?.imported&&!['setup-checklist','start-records'].includes(entry.id)){
   add(body,'p','먼저 기록을 준비하면 이 메뉴를 열 수 있어요.','ugNote');
   select(body,['start-records']);return;
  }
  const target=({'bot-manager-appoint':'매니저 지정 화면','manager-remove':'매니저 목록','report-file':'도움과 업데이트','grant-mistake':'청취자 목록','give-quick':'지급 대상 찾기','bank-balance-edit':'청취자 목록','setup-checklist':'처음 연결하기','tutorial-help':'처음 쓰는 분 안내'})[entry.id]||d.name;
  const title=isLocked(d,ctx.status()?.plan)?d.tier+' 이용권 안내 보기':target+' 열기';
  button(body,title,async()=>{
   collapse(true);
   try{await openDestination(ctx,row)}catch{ctx.toast('해당 메뉴를 열지 못했어요. 잠시 뒤 다시 시도해 주세요.')}
  },'ugAction');
 }
 function answer(entry,question,typed){
  const {id,row,see=[],cmds=[]}=entry;
  if(row?.[4])add(body,'div',row[4],'ugPath');
  add(body,'h3',entry.title);
  const ol=add(body,'ol');for(const line of steps(entry,question))add(ol,'li',line);
  const state=Object.fromEntries((ctx.status()?.features?.features||[]).map(f=>[f.name,f.enabled!==false]));
  for(const tip of visibleTips(entry,state))add(body,'p',botWords(tip.text,true),'ugNote');
  action(entry);
  const next=id==='setup-checklist'?journey[0]:journey.includes(id)?journey[journey.indexOf(id)+1]:null;
  if(next)button(body,(journey.indexOf(next)+1)+' / '+journey.length+'　'+label(next)+' 보기  ›',()=>open(next),'ugNext');
  if(cmds.length){
   add(body,'h4','명령어를 누르면 복사돼요');
   for(const [cmd,description] of cmds)button(body,cmd+'　'+description,async()=>{
    try{await navigator.clipboard.writeText(cmd);ctx.toast('명령어를 복사했어요.')}catch{ctx.toast('명령어를 복사하지 못했어요.')}
   },'ugCmd');
  }
  const related=see.filter(k=>k!==id&&k!==next&&topics.has(k)).slice(0,4);
  if(related.length){add(body,'h4','이어서 물어보기');select(body,related)}
  if(id==='support')chatOptions(typed?question:'');
  else chatLink(typed?question:'');
  if(problems.includes(id)&&id!=='report-file')reportLink();
 }
 // 사용법을 그리다 실패하면 빈 창 대신 다음 할 일을 보여 준다(12/18 봇-화면 9).
 function render(){
  try{draw()}catch{
   body.replaceChildren();pred.replaceChildren();
   add(body,'p','지금 사용법을 열지 못했어요. 잠시 뒤 다시 눌러 주세요.','ugNote').setAttribute('role','alert');
   button(body,'다시 열기',()=>{stack.length=0;render()},'ugAction').focus({preventScroll:true});
  }
 }
 function draw(){
  clearTimeout(timer);body.replaceChildren();input.value='';pred.replaceChildren();back.disabled=!stack.length;
  const item=stack.at(-1);
  if(!item){
   add(body,'h3','어디서 막혔나요?');
   add(body,'p','궁금한 기능이나 하고 싶은 일을 적어 주세요.','ugSub');
   button(body,'첫 방송 준비 순서 보기',()=>open('setup-checklist'),'ugAction');
   const live=ctx.shell.room?.state==='live';
   add(body,'h4',live?'방송 중 자주 찾는 도움말':'바로 물어보기');
   select(body,live?['give-quick','songs','bot-manager-appoint','repeat-message']:['bot-manager-appoint','entry-greeting','roulette-setup','bot-not-joining']);
   const issues=add(body,'details','','ugCatalog');add(issues,'summary','문제 해결');select(issues,problems);
   catalog();chatLink();
  }else{
   const {name,question,typed,candidates}=item;
   add(body,'div',question,'ugQuestion');
   if(name==='ai'){
    add(body,'h3','AI 챗봇에 물어보세요');
    add(body,'p','방송에 맞는 설정을 추천받거나 인사 문구를 함께 다듬을 수 있어요.','ugSub');
    chatOptions(typed?question:'');catalog();reportLink();
   }else if(name==='managers'){
    add(body,'h3','어떤 매니저인가요?');
    add(body,'p','청취자에게 봇 명령을 맡기려면 봇 매니저를, 입장 알림을 받으려면 스푼 고정 매니저를 선택해요.','ugSub');
    select(body,['bot-manager-appoint','fixed-manager','manager-remove','manager-commands']);
   }else if(!name){
    add(body,'h3',candidates.length?'이 중에 찾는 기능이 있나요?':'어떤 화면에서 막혔나요?');
    add(body,'p','예를 들어 “봇이 방송에 안 들어와요”처럼 상황을 알려 주세요.','ugSub');
    select(body,candidates,question);
    button(body,'질문 고치기',()=>{input.value=question;input.focus();input.select()},'ugLink');
    add(body,'h4','AI 챗봇에 이어서 물어보기');chatOptions(question);catalog();reportLink();
   }else answer(topics.get(name),question,typed);
   button(body,'처음으로',()=>{stack.length=0;render()},'ugLink ugHome');
  }
  body.scrollTop=0;input.focus({preventScroll:true});
 }
 function ask(text){
  const q=String(text??'').trim().slice(0,200);
  if(!q)return collapse(false);
  const {id,candidates}=match(q,current());open(id,q,true,candidates);
 }
 form.onsubmit=e=>{e.preventDefault();ask(input.value)};
 let timer;
 input.oninput=()=>{
  clearTimeout(timer);pred.replaceChildren();
  const q=input.value.trim();if(q.length<2)return;
  timer=setTimeout(()=>{
   if(input.value.trim()!==q)return;
   const {id,candidates}=match(q,current());select(pred,id?[id]:candidates||[],q);
  },120);
 };
 pane.addEventListener('keydown',e=>{
  if(e.isComposing||e.keyCode===229){if(e.key==='Enter')e.preventDefault();return}
  if(e.target===input&&enterKey(e)){
   e.preventDefault();if(!e.repeat)form.requestSubmit();return;
  }
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(pred.childElementCount)pred.replaceChildren();else collapse(true)}
 });
 return {open:ask,expanded:()=>!pane.classList.contains('ugSmall'),remove(){
  clearTimeout(timer);window.removeEventListener('resize',reset);pane.remove();
 }};
}
