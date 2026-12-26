import {btn,esc,icon,paint} from './ui.js';
import {badge} from '../plan-ui.js';
import {devicePart,setDevicePart} from '../settings-one.js';
import {openRecord} from '../plus-records.js';
import {recordOptions} from './records.js';

const categories=[
 ['link','스푼 연결','봇 계정 연결 끊기 다시 연결 매니저 처음 설정 시험 연결 문제'],
 ['voice','봇 말투와 분위기','봇 말투 말 낱말 말하기 방송 분위기 방송 종류 방송 묶음 방송 설정 묶음'],
 ['account','내 계정과 이용권','가게 로그인 모바일 요금 PLUS PRO'],
 ['view','화면과 소리','채팅 단어 색칠 화면 크기 글자 간단 모드 밝게 어둡게 움직임 클릭음 볼륨 PC 모드'],
 ['phone','휴대폰과 단축키','리모컨 바로 버튼판 F1 키보드'],
 ['backup','백업과 옮기기','기록 가져오기 다른 봇 복원 내보내기 서버 보관 이사'],
 ['help','도움과 업데이트','문의하기 문제 보고 운영자 메시지 예약 알림 유용한 도구 버전 사용법']
];
const shortcuts=[
 ['tone','말투와 낱말'],['contents','방송 종류별 설정'],['mood','방송 분위기'],['presets','방송 설정 묶음'],
 ['spot:sound','소리와 볼륨','클릭음 효과음 음량'],['spot:view','화면 설정','글자 크기 간단 모드 밝게 어둡게 움직임 PC 모드'],
 ['spot:keys','단축키','F1 키보드'],['phoneremote','휴대폰 리모컨'],['migration','다른 봇 기록 가져오기'],
 ['spot:backup','백업과 복원','옮기기 내보내기 복구'],['spot:update','업데이트 확인','버전'],
 ['paint','채팅 단어 색칠'],['toolbox','유용한 도구'],['mkshop','먼치킨 가게'],['remind','예약 알림'],['@helpbot','사용법 물어보기','챗봇']
];
const pages={spoonlink:'link',tone:'voice',contents:'voice',mood:'voice',phoneremote:'phone',mkshop:'account',toolbox:'help',access:'account'};
export const preferencePages=['device',...Object.keys(pages)];
export function preferenceGroup(key,kind){
 return pages[key]||({migration:'backup',rank:'help',paint:'view',update:'help',remind:'help',live:'link',sound:'view',keys:'phone'})[kind]||
  (categories.some(([id])=>kind===id)?kind:'view');
}
const get=id=>document.getElementById(id);
const captions={
 tone:'인사할 때 쓸 말과 호칭',contents:'방송 종류를 바꿀 때 쓸 설정',mood:'지금 방송에 어울리는 말투와 분위기',presets:'저장한 설정을 한 번에 불러오기',
 migration:'이 PC에서 예전 기록 찾기',sync:'두 기기의 기록을 비교하고 선택'
};
const groupButton=(a,t)=>btn(a,(captions[a]?'<span class="prefCopy">'+t+'<small>'+captions[a]+'</small></span>':t)+icon('ChevronRight'),'','between prefAction');
const toolsFor=items=>'<div class="prefActions">'+items.map(([a,t])=>groupButton(a,t)).join('')+'</div>';

export async function preferences(ctx){
 const {frame,links,$,render,key,kind,form,navigate,stops,watch,toast,isCurrent}=ctx;
 const group=preferenceGroup(key,kind);
 const title=categories.find(([id])=>id===group)[1];
 const rail='<label class="field row">'+icon('Search')+'<input type="search" placeholder="설정 찾기" aria-label="설정 찾기" class="grow"></label><div id="prefMatches" hidden></div>'+
  links(categories.map(([id,t])=>['pref:'+id,t]),'pref:'+group);
 const sub=key!=='device'&&key!=='spoonlink'||['migration','rank','live','paint'].includes(kind);
 let top=sub?btn('pref:'+group,title,'ChevronLeft','plain'):'<h2>'+title+'</h2>',bottom='';
 let parts=[];
 if(!sub){
  if(group==='link'){
   const linked=ctx.shell.spoon?.linked&&!ctx.shell.room?.wrongAccount&&!ctx.shell.room?.ownerMismatch;
   top+='<p class="linkState">'+(linked?'스푼 계정이 연결돼 있어요.':'방송할 DJ의 스푼 계정으로 연결해 주세요.')+'</p>'+
    btn('steps',linked?'연결 상태 확인':'처음 연결하기','Link','primary')+btn('@fix','연결 문제 찾기','CircleHelp','plain')+
    btn('@setup','처음 안내 다시 보기','RotateCcw','plain')+btn('@recommend','기본 설정 다시 고르기','SlidersHorizontal','plain');
  }else if(group==='voice'){
   // 봇 말투·분위기는 스푼 연결 밖 따로 묶음(12/18 봇-화면 10) — 이름만 보고 찾게.
   top+='<p>봇이 채팅에서 쓰는 말과 방송마다 달라지는 설정을 골라요.</p>'+
    toolsFor([['tone','말투와 낱말'],['contents','방송 종류별 설정'],['mood','방송 분위기'],['presets','방송 설정 묶음'+badge()]]);
  }else if(group==='account'){
   top+='<p>먼치킨 계정으로 로그인하면 이용권과 먼치킨 모바일 이용 상태를 확인할 수 있어요.</p>'+
    btn('@account','로그인 · 내 계정과 이용권','UserRound','primary')+
    groupButton('mkshop','먼치킨 가게')+(document.querySelector('#navigation [data-page="access"]')?groupButton('access','사용 승인'):'');
  }else if(group==='view'){
   parts=['view','sound'];
   top+='<p>화면 크기를 고르면 글자와 버튼 크기가 바로 바뀌어요.</p>';
   bottom=toolsFor([['paint','채팅 단어 색칠']]);
  }
  else if(group==='phone'){parts=['keys'];top+='<p id="remoteState" role="status">연결 상태를 확인하고 있어요.</p><p>같은 와이파이에서 휴대폰을 연결해요. 연결된 기기를 보거나 끊으려면 리모컨을 열어 주세요.</p>'+links([['phoneremote','휴대폰 리모컨','PLUS']]);}
  else if(group==='backup'){
   top+='<p id="recentBackup" role="status">최근 백업을 확인하고 있어요.</p>';parts=['backup'];bottom=toolsFor([['migration','다른 봇 기록 가져오기'],['sync','PC와 휴대폰 기록 잇기'+badge()]])+links([['vault','기록 서버 보관','PLUS']]);
  }else{
   top+='<div class="prefUpdate"></div><h3>처음 쓰거나 막혔을 때</h3>'+
    toolsFor([['@help','처음 쓰는 분 안내'],['@helpbot','사용법 물어보기'],['support','문의하기'],['@fix','문제 찾기']])+
    '<details class="supportMore"><summary>문제 보고와 운영자 메시지</summary>'+
    toolsFor([['@opmsgs','운영자 메시지'],['@health','봇이 한 일'],...(!get('problem-report')?.hidden&&get('problem-report')?[['problem','문제 보고 파일']]:[])])+
    '</details><details class="supportMore"><summary>예약 알림과 기타 도구</summary>'+
    toolsFor([['remind','예약 알림'],['toolbox','유용한 도구']])+'</details>';
  }
 }
 frame(rail,top+'<slot></slot>'+bottom,'prefsGrid');
 const input=$('.field input'),matches=$('#prefMatches'),pane=$('.uBody');
 const hint=document.createElement('section');
 hint.className='panel uBody';hint.hidden=true;
 hint.innerHTML='<h2>다른 검색어로 찾아보세요</h2><p>예를 들어 ‘소리’, ‘단축키’, ‘백업’으로 찾을 수 있어요.</p>'+toolsFor([['spot:sound','소리와 볼륨'],['spot:keys','단축키'],['spot:backup','백업과 복원']]);
 pane.after(hint);
 const clean=s=>s.toLowerCase().replace(/\s/g,'');
 input.oninput=()=>{
  const q=clean(input.value);
  const hit=([,title,terms=''])=>clean(title+terms).includes(q);
  const found=categories.filter(hit),items=q?shortcuts.filter(hit):[];
  for(const row of categories)$('[data-a="pref:'+row[0]+'"]').hidden=!found.includes(row);
  const empty=!items.length&&!found.length;
  pane.hidden=empty;pane.inert=empty;hint.hidden=!empty;
  matches.hidden=!q;
  paint(matches,q?'<p role="status">'+(empty?'일치하는 항목이 없어요.':items.length?'바로 가기':'관련 설정')+'</p>'+
   toolsFor(items)+btn('clearPrefs','검색 지우기','X','plain'):'');
 };
 const remote=$('#remoteState');
 if(remote){
  const fallback='휴대폰 리모컨에서 연결 상태를 확인해 주세요.';
  Promise.resolve().then(()=>window.studioWindow?.phoneRemote?.('status')).then(s=>{
   if(!isCurrent())return;
   if(!Array.isArray(s?.paired)){remote.textContent=fallback;return;}
   const last=s.paired.reduce((t,d)=>Number.isFinite(d.last)?Math.max(t,d.last):t,0);
   remote.textContent=(s.enabled?'리모컨 켜짐':'리모컨 꺼짐')+' · 등록한 휴대폰 '+s.paired.length+'대'+
    (last?' · 마지막 사용 '+new Date(last).toLocaleString('ko-KR'):'');
  }).catch(()=>{if(isCurrent())remote.textContent=fallback;});
 }
 if($('#recentBackup')){
  const line=$('#recentBackup'),s=ctx.shell.spoon,room=ctx.shell.room;
  const dj=s?.linked&&!room?.ownerMismatch&&!room?.wrongAccount&&(s.nickname||s.user?.nickname);
  const target=dj?'현재 연결 계정 '+dj:'연결 계정 확인 필요';
  void ctx.api('backups').then(({rows})=>{
   if(!isCurrent())return;
   const times=rows.map(x=>new Date(x.createdAt).getTime()).filter(Number.isFinite);
   line.textContent=target+' · '+(times.length?'최근 백업 '+new Date(Math.max(...times)).toLocaleString('ko-KR'):'아직 백업이 없어요.');
  }).catch(()=>{if(isCurrent())line.textContent=target+' · 최근 백업을 확인하지 못했어요.';});
 }
 const press=id=>{const b=get(id);if(!b||b.hidden||b.disabled)return toast('지금은 사용할 수 없어요.');b.click();};
 const reminder=()=>press('rm-open');
 if(key!=='device'){
  if(!await render())return;
  if(kind==='sync'){
   const sync=form.querySelector('#sl-sync');
   if(sync){
    const hint=document.createElement('p');
    hint.textContent='PC와 휴대폰에서 같은 먼치킨 계정과 스푼 계정으로 연결해 주세요. 기록을 고를 때 두 기록의 차이를 확인해 주세요.';
    sync.before(hint);hint.scrollIntoView({block:'nearest'});
   }
  }
  if(kind==='steps'){
   const checklist=document.createElement('div');form.prepend(checklist);
   await render('checklist',checklist);
  }
 }else if(kind==='migration')await render('migration');
 else if(kind==='rank'){
  form.innerHTML='<h2>순위 알림</h2><p>월간 DJ 순위 알림은 MUMU Studio에서 쓸 수 있어요.</p>';
 }else if(kind==='paint'){
  const panel=document.querySelector('.bc-paint-panel');
  if(panel){
   const place=document.createComment('채팅 색칠 설정 자리'),hidden=panel.hidden;
   panel.before(place);form.append(panel);panel.hidden=false;
   const abort=new AbortController();
   const restore=()=>{abort.abort();panel.hidden=hidden;place.replaceWith(panel);};
   stops.push(restore);
   panel.addEventListener('keydown',e=>{if(e.key==='Escape')void navigate('device',{kind:'help'});},{signal:abort.signal});
  }else form.textContent='방송 채팅을 열면 색칠을 설정할 수 있어요.';
 }else if(group==='help'){
  const panel=get('updatePanel');
  const update=()=>{
   const real=id=>get(id)&&!get(id).hidden&&!panel?.hidden?btn('press:'+id,esc(get(id).textContent),'','plain',get(id).disabled?'disabled':''):'';
   paint($('.prefUpdate'),'<div class="between wrap"><b>먼치킨 봇 버전 '+esc(window.junApp.build?.version)+'</b>'+real('updateCheck')+real('updateInstall')+'</div><small>'+esc(get('updateStatus')?.textContent||'')+'</small>');
  };
  if(panel)watch(panel,update,{childList:true,subtree:true,attributes:true,characterData:true});else update();
  if(kind==='remind')reminder();
 }else{
  if(kind==='live')parts=['live'];
  for(const part of parts){
   const target=document.createElement('div');target.dataset.part=part;form.append(target);
   const prev=devicePart();setDevicePart(part);
   const done=render('device',target);setDevicePart(prev);
   if(!await done)return;
   if(part==='view'){
    const zoom=target.querySelector('[data-set-row=zoom]');
    if(zoom)zoom.parentNode.prepend(zoom);
    const hint=target.querySelector('[data-set-row=simple] small');
    if(hint)hint.textContent='도구의 전체 메뉴를 자주 쓰는 항목으로 줄여요. 숨은 메뉴도 Ctrl+K로 찾아요.';
   }
   if(part==='backup'){
    const backup=target.querySelector('[data-set-row=backups] small'),move=target.querySelector('[data-set-row=move] small');
    if(backup)backup.textContent='이 PC의 기록을 보관하거나 날짜를 골라 복원해요.';
    if(move)move.textContent='이 PC에서 설정 파일을 만들거나 다른 PC에서 만든 파일을 받아요.';
   }
   for(const [id,label] of [['backups','백업 · 복원'],['move','내보내기 · 받기']]){
    const control=target.querySelector('[data-set-tool='+id+']');
    if(control)control.textContent=label;
   }
  }
 }
 const target=form.querySelector('[data-part="'+CSS.escape(String(kind))+'"]')||(kind==='update'?$('.prefUpdate'):null);
 if(target)target.scrollIntoView({block:'nearest'});
 return a=>{
  if(!isCurrent())return true;
  if(a==='clearPrefs'){input.value='';input.oninput();input.focus();return true;}
  if(a.startsWith('spot:')){
   const part=a.slice(5);
   void navigate('device',{kind:part});
   return true;
  }
  if(a.startsWith('pref:')){
   const part=a.slice(5);void navigate(part==='link'?'spoonlink':'device',{kind:part});
  }else if(['rank','migration','paint','live'].includes(a))void navigate('device',{kind:a});
  else if(a==='presets'||a==='vault')openRecord(a,recordOptions(ctx));
  else if(a==='sync')void navigate('spoonlink',{kind:'sync'});
  else if(a==='support')press('support-open');
  else if(a==='problem')press('problem-report');
  else if(a==='steps')void window.junApp.showSetup();
  else if(a==='remind')reminder();
  else if(['press:updateCheck','press:updateInstall'].includes(a))press(a.slice(6));
  else return false;
  return true;
 };
}
