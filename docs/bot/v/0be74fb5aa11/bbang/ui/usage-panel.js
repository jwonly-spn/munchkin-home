import {look} from '../look-name.js';
import {topics,match,suggest,explain} from './usage-match.js';
import {recentMenus} from './usage-recent.js';

const journey=['스푼 로그인','방송제목','방송주제','공개범위','마이크 테스트','방송 시작','방송 종료','지난 방송'];
const troubleshooting=['소리 전체 점검','지급을 잘못했어요','방송 시작이 안 돼요','PC 음악이 안 들려요','마이크가 안 들려요','소리가 끊겨요','소리가 두 번 들려요','방송 중 튕겼어요','봇이 답하지 않아요','업데이트 실패','오류 보내기'];
const extension={
 ...recentMenus,
 '입장 인사 끄기':'입장인사','라콜 방송':'스튜디오','콘텐츠 방송':'스튜디오','목소리 효과':'소리',
 '처음 시작하기':'스튜디오','스푼 로그인':'계정과 부계정','방송 시작':'스튜디오','방송 종료':'스튜디오','방송 시작이 안 돼요':'스튜디오',
 '마이크 테스트':'소리','마이크가 안 들려요':'소리','PC 음악이 안 들려요':'소리','소리가 두 번 들려요':'소리',
 '기록 가져오기':'데이터와 백업','봇 매니저 해제':'봇 매니저','매니저 목록':'봇 매니저','매니저 검색':'봇 매니저',
 '재입장 인사 간격':'입장인사','입장 인사가 안 나와요':'입장인사','인사 문구 추가':'입장인사','문구 미리 보기':'입장인사','문구에 이름 넣기':'입장인사',
 '업데이트 실패':'프로그램 정보','다음 곡으로 넘기기':'신청곡','지급을 잘못했어요':'지급기록','봇이 답하지 않아요':'계정과 부계정',
 '스푼 매니저 해제':'스푼매니저','궁합 보기':'운세'
};
const links=[
 ['봇 매니저','매니저 검색','매니저권한','봇 매니저 해제','매니저 목록'],
 ['스푼매니저','스푼 매니저 해제','매니저 차이','봇 매니저'],
 ['입장인사','재입장 인사 간격','입장 인사가 안 나와요','인사 문구 추가','문구에 이름 넣기','문구 미리 보기','입장 인사 끄기'],
 ['반복메시지','예약메시지','방송공지'],['신청곡','다음 곡으로 넘기기','PC 음악이 안 들려요'],
 ['후원감사','수량별감사','세부조건','후원 글 읽기'],['기록 가져오기','데이터와 백업','기록 서버 보관'],
 ['포인트 주기','지급기록','지급을 잘못했어요','매니저권한'],['방송 시작','방송 시작이 안 돼요','방송 종료','라콜 방송','콘텐츠 방송'],
 ['소리','마이크 테스트','마이크가 안 들려요','PC 음악이 안 들려요','소리가 끊겨요'],
 ['오류 보내기','소리가 끊겨요','방송 중 튕겼어요','업데이트 실패']
];
const choices={'소리 선택':['마이크가 안 들려요','PC 음악이 안 들려요','소리 전체 점검','소리가 끊겨요'],'매니저 선택':['봇 매니저','스푼매니저','매니저 차이'],'해제 선택':['봇 매니저 해제','스푼 매니저 해제']};
const menuNames={'봇 매니저':'봇 매니저 지정','스푼매니저':'스푼 매니저 지정','입장인사':'입장 인사','퇴장인사':'퇴장 인사','마이크 테스트':'마이크 테스트','매니저권한':'매니저 권한과 지급 한도','방송제목':'방송 제목','방송주제':'방송 주제','공개범위':'공개 범위','반복메시지':'반복 메시지','통장설정':'통장 설정','봇말투':'봇 말투','지급기록':'지급 기록'};
const label=n=>menuNames[n]||n;
function add(root,tag,text,cls){
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(text)el.textContent=text;
 root.append(el);return el;
}
function button(root,title,action,cls){
 const b=add(root,'button',title,cls);b.type='button';b.onclick=action;return b;
}
export function mountUsage(host){
 const pane=add(host.launcher.parentElement,'aside','','muGuide');pane.id='helper';
 pane.setAttribute('aria-label',look.chatbot);
 const head=add(pane,'div','','ugHead');
 const logo=add(head,'img');logo.src=look.icon;logo.alt='';
 add(head,'h2',look.chatbot);
 const stack=[];
 const current=()=>stack.at(-1)?.name||'';
 const back=button(head,'‹',()=>{stack.pop();render()});
 const hide=button(head,'−',()=>collapse(true));
 const close=button(head,'×',()=>{host.close();host.launcher.focus({preventScroll:true})});
 for(const [b,title] of [[back,'이전 답변'],[hide,'사용법 접기'],[close,'사용법 닫기']]){b.setAttribute('aria-label',title);b.title=title}
 const body=add(pane,'div','','ugBody');body.setAttribute('aria-live','polite');
 const foot=add(pane,'div','','ugFoot');
 const pred=add(foot,'div','','ugSuggest');
 const form=add(foot,'form');
 const input=add(form,'input');input.type='text';input.maxLength=160;input.placeholder=`${look.name} 사용법 물어보기`;
 input.setAttribute('aria-label','사용법 질문');input.autocomplete='off';input.spellcheck=false;
 const submit=add(form,'button','↑');submit.type='submit';submit.setAttribute('aria-label','질문하기');
 add(foot,'small','질문은 외부로 자동 전송되지 않아요.');
 host.launcher.setAttribute('aria-controls',pane.id);
 function collapse(on){
  pane.hidden=on;
  host.launcher.setAttribute('aria-expanded',String(!on));
  if(on)host.launcher.focus({preventScroll:true});
  else {
   const draft=input.value;
   render();
   if(draft){input.value=draft;input.oninput()}
  }
 }
 function open(name,question=name,typed=false){
  stack.push({name,question,typed});
  if(stack.length>32)stack.shift();
  render();
 }
 function select(parent,names,q){
  for(const name of new Set(names)){
   const b=button(parent,label(name),()=>open(name,q,!!q),'ugChoice');
   b.dataset.topic=name;
  }
 }
 function catalog(){
  const detail=add(body,'details','','ugCatalog');
  add(detail,'summary','기능별로 찾아보기');
  const groups=new Map();
  for(const {name} of topics){
   const group=host.menu(name)?.page||'사용 중 막혔을 때';
   if(!groups.has(group))groups.set(group,[]);
   groups.get(group).push(name);
  }
  for(const [title,names] of groups){
   const list=add(detail,'details');add(list,'summary',title+'　'+names.length);
   list.ontoggle=()=>{if(list.open&&!list.querySelector('button'))select(list,names)};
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
   kakao.textContent='카카오톡 연결 불가';
   if(discord.disabled)say('지금 앱에서 열 수 없어요. 먼치킨.com의 문의 안내를 이용해 주세요.');
  });
  if(question){
   note.textContent='질문만 복사해 채팅창에 붙여 넣을 수 있어요. 보내기 전에 개인정보는 빼 주세요.';
   const copy=button(area,'질문 복사',async()=>{
    try{
     await navigator.clipboard.writeText(question);
     say('질문만 복사했어요. 채팅창에서 확인하고 직접 보내 주세요.');
    }catch{
     const range=document.createRange();range.selectNodeContents(body.querySelector('.ugQuestion'));
     window.getSelection().removeAllRanges();window.getSelection().addRange(range);
     say('질문을 선택했어요. Ctrl+C로 복사해 주세요.');
    }
   },'ugCopy');
   copy.setAttribute('aria-label','지금 질문만 복사');
  }
 }
 function chatLink(question){
  button(body,'AI 챗봇에 더 물어보기',()=>open('AI 상담',question||'AI 챗봇에 물어보기',!!question),'ugAsk');
 }
 function reportLink(){
  if(host.issue)button(body,'오류 알리기 열기',()=>{collapse(true);host.issue()},'ugLink');
 }
 function render(){
  body.replaceChildren();input.value='';pred.replaceChildren();back.disabled=!stack.length;
  const entry=stack.at(-1),name=current(),status=host.status();
  if(!entry){
   add(body,'h3','어디서 막혔나요?');
   add(body,'p',status.note||'화면에 보이는 말이나 하고 싶은 일을 적어 주세요.','ugSub');
   button(body,'첫 방송 순서 보기',()=>open('처음 시작하기'),'ugAction');
   add(body,'h4',status.live?'방송 중 자주 찾는 도움말':status.connected?'바로 물어보기':'처음 연결할 때');
   select(body,status.live?['소리가 끊겨요','신청곡','봇 매니저','방송 종료']:
    status.connected?['봇 매니저','입장인사','마이크 테스트','기록 가져오기']:['스푼 로그인','기록 가져오기','업데이트 실패']);
   const problems=add(body,'details','','ugCatalog');add(problems,'summary','문제 해결');select(problems,troubleshooting);
   catalog();chatLink();
  }else{
   add(body,'div',entry.question,'ugQuestion');
   if(name==='AI 상담'){
    add(body,'h3','AI 챗봇에 물어보세요');
    add(body,'p','방송에 맞는 설정을 추천받거나 문구를 함께 다듬고 싶을 때 좋아요.','ugSub');
    chatOptions(entry.typed?entry.question:'');
    add(body,'h4',`${look.name}에서 바로 해결하려면`);
    catalog();reportLink();
   }else if(choices[name]){
    add(body,'h3',name==='소리 선택'?'어떤 소리가 안 들리나요?':'어떤 매니저인가요?');
    select(body,choices[name]);if(name==='소리 선택')reportLink();
   }else if(!name){
    const candidates=suggest(entry.question).slice(0,4).map(r=>r.name);
    add(body,'h3',candidates.length?'이 중에 찾는 기능이 있나요?':'어떤 화면에서 막혔나요?');
    add(body,'p','예를 들어 “음악만 안 들려요”처럼 대상과 증상을 함께 적어 보세요.','ugSub');
    select(body,candidates,entry.question);
    button(body,'질문 고치기',()=>{input.value=entry.question;input.focus();input.select()},'ugLink');
    add(body,'h4','AI 챗봇에 이어서 물어보기');
    chatOptions(entry.question);catalog();reportLink();
   }else{
    const menu=host.menu(extension[name]||name);
    if(menu&&status.connected)add(body,'div',menu.page+(menu.name!==menu.page?'  ›  '+label(menu.name):'')+(menu.tier?' · '+menu.tier:''),'ugPath');
    add(body,'h3',label(name));
    if(!status.connected&&!['스푼 로그인','처음 시작하기','오류 보내기','업데이트 실패','방송 중 튕겼어요'].includes(name)){
     add(body,'p','먼저 스푼 계정을 연결해야 메뉴를 열 수 있어요.','ugNote');select(body,['스푼 로그인']);
    }else if(status.live&&name==='방송 시작')add(body,'p','이미 방송 중이에요. 추가로 시작하지 마세요.','ugNote');
    else if(status.live&&menu&&!menu.target?.startsWith('ease-')&&['기록','스튜디오','설정'].includes(menu.page)&&name!=='방송 종료')add(body,'p','방송 중이에요. 준비 설정 변경이나 기록 확인은 종료한 뒤 해 주세요.','ugNote');
    const ol=add(body,'ol');for(const line of explain(name,entry.question))add(ol,'li',line);
    if(menu?.page==='놀이'&&!['먼치킨가게','방송설정묶음'].includes(name)){
     add(body,'p','채팅 명령은 기본값이에요. 바꾼 경우 화면의 명령을 써 주세요.'+(!status.live?' 방송 전 시작을 누르면 다음 방송에 예약될 수 있어요.':''),'ugNote');
    }
    if(name==='도움·문의')chatOptions(entry.typed?entry.question:'');
    const action=name!=='도움·문의'&&host.action(name,menu);
    const help=host.assist?.(name);
    if(help)button(body,help.title,()=>help.run(()=>collapse(true)),'ugAction');
    if(action)button(body,action.title,()=>action.run(()=>collapse(true)),'ugAction');
    const next=name==='처음 시작하기'||journey.includes(name)?journey[journey.indexOf(name)+1]:null;
    if(name==='처음 시작하기'||journey.includes(name)&&next){
     const step=journey.indexOf(name)+2;
     button(body,step+' / '+journey.length+'　'+label(next)+' 보기  ›',()=>open(next),'ugNext');
    }
    if(troubleshooting.includes(name)||name==='도움·문의')reportLink();
    const related=links.find(set=>set.includes(name))?.filter(x=>x!==name&&x!==next)||[];
    if(related.length){add(body,'h4','이어서 물어보기');select(body,related)}
    if(!troubleshooting.includes(name)&&name!=='도움·문의')chatLink(entry.typed?entry.question:'');
   }
   button(body,'처음으로',()=>{stack.length=0;render()},'ugLink ugHome');
  }
  body.scrollTop=0;input.focus({preventScroll:true});
 }
 form.onsubmit=e=>{
  e.preventDefault();const q=input.value.trim();
  if(q)open(match(q,current()),q,true);
 };
 input.oninput=()=>{
  const q=input.value.trim();pred.replaceChildren();if(q.length<2)return;
  const result=match(q,current());
  if(choices[result]||result==='AI 상담')return;
  // 액션이 반대인 추천은 함께 띄우지 않고 입력한 단위와 문맥을 유지한다.
  select(pred,result?[result]:suggest(q).slice(0,3).map(r=>r.name),q);
 };
 pane.addEventListener('keydown',e=>{
  if(e.isComposing||e.keyCode===229){if(e.key==='Enter')e.preventDefault();return}
  if(e.key==='Escape'){e.stopPropagation();if(pred.childElementCount)pred.replaceChildren();else collapse(true)}
 });
 collapse(false);
 return {open:()=>collapse(false),toggle:()=>collapse(!pane.hidden),remove:()=>{
  host.launcher.setAttribute('aria-expanded','false');
  host.launcher.removeAttribute('aria-controls');
  pane.remove();
 }};
}
