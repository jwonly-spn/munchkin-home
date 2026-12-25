import {plusPages} from './plan-ui.js';
import {applyScene,ECHO_NAMES} from './studio-scenes.js';

const benefits={
 sets:['방송 묶음','방송 제목과 공지, 배경, 소리를 봇 설정과 함께 저장해요.','수다에서 신청곡으로 바꿀 때 달라질 항목을 먼저 봐요.','버튼 한 번으로 바꾸고 직전 설정으로 돌아가요.'],
 report:['지난 방송과 비교하기','저장한 묶음별로 지난 방송을 찾아요.','두 방송의 시작부터 같은 시간까지 비교해요.','채팅과 하트, 후원, 참여한 청취자 수를 함께 봐요.'],
 hotkeys:['내 명령어 더 만들기','열한 번째 명령어부터 개수 제한 없이 추가해요.','기존 열 개의 명령어를 그대로 써요.','방송 묶음에 코너별 명령어를 저장해요.'],
 flows:['자동화','첫 팔로우에 복권과 룰렛권을 함께 줘요.','후원 수량에 따라 다른 효과음을 틀어요.','특정 스티커가 오면 화면에 알려 줘요.'],
 album:['추억앨범','최초 박제판을 앨범에 올려요.','앨범 링크로 추억 사진을 나눠요.','편지함에서 사진과 사연을 받아요.'],
 recording:['녹화·재방송','방송 배경이 바뀌는 시각을 기록해요.','녹화본과 배경이 바뀌는 시각을 맞춰요.','재방송할 때 원래 순서대로 배경을 바꿔요.']
};
const examples=[
 {title:'밤의 수다',label:'수다',people:24,chats:152,hearts:430,spoons:12},
 {title:'오늘의 신청곡',label:'노래',people:38,chats:246,hearts:812,spoons:10},
 {title:'먼치와 퀴즈 한 판',label:'게임',people:32,chats:308,hearts:670,spoons:16}
];
const samples={
 hotkeys:['!안녕','!오늘곡','!다음곡소개'],flows:['첫 팔로우','복권 한 장','룰렛권 한 장'],
 recording:['00:00　작은 무대','12:30　별빛','28:20　노을'],album:['먼치의 한 장','첫 후원','사진 편지']
};
const flagNames={greeting:'입장 인사',thanks:'후원 감사',songs:'신청곡',games:'미니게임'};
const metrics={people:'참여 청취자',chats:'채팅',hearts:'하트',spoons:'후원'};
const day=ms=>new Date(ms).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
const shortDay=ms=>new Date(ms).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const amount=n=>n==null?'—':n.toLocaleString('ko-KR');
const duration=ms=>ms<60000?Math.floor(ms/1000)+'초':Math.floor(ms/60000)+'분';
const locked=(bot,key)=>key==='album'?bot.plan?.album===false:!bot.plus;

export function planIntro(now=Date.now()){
 return now<Date.parse('2027-01-01T00:00:00+09:00')
  ?'12월 31일까지 모든 기능 무료, 2027년 1월 1일부터 PLUS·PRO'
  :'무료·PLUS·PRO 중에서 골라 쓸 수 있어요.';
}

export function liveNext({d,node,input,click,current,settings,onAir,state,bg,title,setTitle,notice,setNotice,post,api,refreshStatus,update,paint,alertUser,layout}){
 const busy=()=>onAir()||!!current().remote||state().startInProgress;
 const tip=text=>node('small','mut',text);
 function button(text,fn,cls=''){
  const b=node('button','btn '+cls,text);b.type='button';click(b,fn);return b;
 }
 // 맨 위 창만 닫는다. 밑의 명령어 편집기와 채팅 스크롤은 그대로 둔다.
 function panel(name,help=false){
  d.querySelector('dialog.next[open]')?.close();
  const dialog=node('dialog','next'+(help?' benefit':'')),box=node('div','stack'),head=node('div','row between');
  const close=()=>dialog.close();
  const x=button('✕',close,'next-close');x.ariaLabel='닫기';
  head.append(node('h2','',name),x);box.append(head);dialog.append(box);dialog.ariaLabel=name;
  dialog.onclose=()=>{dialog.remove();layout();};
  d.body.append(dialog);dialog.showModal();layout();
  return {box,close,dialog};
 }
 function line(parent,...items){
  const row=node('div','next-line');
  for(const value of items)row.append(typeof value==='string'?node('span','',value):value);
  parent.append(row);return row;
 }
 function foot(m,actions){
  const tail=node('div','row next-foot');
  tail.append(...actions);m.box.append(tail);
 }
 function safety(sw,review){
  const m=panel('업데이트 · 백업과 복구');
  const head=node('div','row between'),message=tip('업데이트 상태를 확인하고 있어요.');
  const tag=node('span','next-tag','먼치킨 LIVE '+(state().appVersion||''));
  const controls=node('div','next-options'),list=node('div','next-list');
  const latest=node('b','','안전 백업'),note=node('div','next-note','복구 화면에서 백업 시점을 골라요. 복원 전 기록은 별도로 보관해요.');
  head.append(tag);m.box.append(head,message,controls,latest,list,note);
  let pending=false,revision=0;
  const held=()=>busy()||state().liveBotBusy;
  const guard=async fn=>{
   if(pending)return;
   if(held())return alertUser('방송과 기록 저장이 끝난 뒤 다시 해 주세요.');
   pending=true;
   try{await fn();}finally{pending=false;}
  };
  function paintUpdate(s){
   controls.replaceChildren();
   message.textContent=s.message;
   if(s.rollbackVersion&&!held()&&!s.busy){
    const back=button('이전 판으로 돌아가기',()=>guard(async()=>{
     back.disabled=true;message.textContent='지금 기록을 백업하고 이전 판을 확인해요.';
     try{const result=await sw.update('rollback');message.textContent=result.message;}
     finally{back.disabled=false;}
    }));
    back.title=s.rollbackVersion+' 설치 전 지금 기록을 백업해요.';
    back.disabled=!!s.busy||['checking','downloading','installing'].includes(s.phase);
    controls.append(back);
   }
   if(s.phase==='manual'||s.phase==='disabled'){controls.hidden=!s.rollbackVersion;return;}
   controls.hidden=false;
   const ready=['ready','countdown'].includes(s.phase);
   const b=button(ready?'새 버전 설치':'업데이트 확인',()=>guard(async()=>{
    b.disabled=true;
    try{await sw.update(ready?'install':'check');}finally{await refresh();}
   }));
   b.disabled=!!s.busy||['checking','downloading','installing'].includes(s.phase);
   controls.append(b);
   if(s.busy)controls.append(button('상태 다시 확인',loadStatus));
   if(s.phase==='countdown')controls.append(button('나중에',async()=>{await sw.update('later');await refresh();}));
  }
  async function refresh(){
   const id=++revision,s=await sw.update('status');
   if(m.dialog.open&&id===revision)paintUpdate(s);
  }
  const backup=button('지금 백업',()=>guard(async()=>{
   backup.disabled=true;backup.textContent='백업 확인 중…';
   try{
    await sw.dataSafety('backup');
    await showRecords();
    note.textContent='백업을 마쳤어요. 복구 화면에서 이 시점으로 돌아갈 수 있어요.';
   }finally{backup.disabled=false;backup.textContent='지금 백업';}
  }),'primary');
  const recover=button('복구 화면 열기',()=>guard(()=>sw.dataSafety('recover')));
  recover.disabled=true;
  async function showRecords(){
   const rows=(await sw.dataSafety('status')).rows;
   recover.disabled=!rows.length;
   latest.textContent='안전 백업 · '+rows.length+'개';
   list.replaceChildren();
   if(!rows.length)list.append(tip('아직 백업이 없어요. 지금 첫 백업을 만들어 두세요.'));
   for(const r of rows){
    const line=node('div','row between');
    line.append(node('span','',r.label+(r.liveVersion?' · '+r.liveVersion:'')),tip(new Date(r.createdAt).toLocaleString('ko-KR')));
    list.append(line);
   }
  }
  const actions=node('div','next-options');
  actions.append(backup,recover,button('백업 폴더 열기',()=>sw.dataSafety('folder')));
  m.box.append(actions);
  foot(m,[button('가져온 BOT 기록 되돌리기',async()=>{m.close();await review();})]);
  const loadStatus=()=>refresh().catch(e=>alertUser(e.message));
  const off=sw.onUpdate?.(loadStatus);
  m.dialog.addEventListener('close',()=>off?.(),{once:true});
  return Promise.all([showRecords(),refresh()]);
 }
 function plans(){
  if(busy())return;
  const m=panel('이용권 비교',true),p=current().plan;
  const active=p?.paid&&p.hasAlbum?'PRO':p?.paid?'PLUS':p?.hasAlbum?'PLUS 추억앨범':p?.trial?'연말 체험':p?'무료':'';
  m.box.append(node('div','next-note',planIntro()));
  const tiers=[
   ['무료','0원','PC 송출·라이브콜·제목·공지·배경 변경, 기본 입장 인사와 후원 감사 각 1개, 명령어 10개, 명령어 옮기기, 오늘 방송 요약과 반응 진단, 직접 박제. 초성퀴즈·OX·밸런스·룰렛·주사위·키우기 시즌 2·펀딩·순위 알림, 통장 전체(포인트·잔액·이자·실드).'],
   ['PLUS','월 3,000원','무료 기능에 캐치마인드·인생게임·러시안 룰렛·추억의 뽑기판 등 나머지 게임, 낚시·타자 대결·예약·반복·리액션 뽑기·배경 슬라이드·후원 경매. 첫 방문·재방문·단골 인사, 후원 감사 세부 조건, 자동화(틀·말로 만들기·블록), 명령어 무제한, 지난 방송 통계와 진단, 같은 시간 비교, 다시보기, 녹화·재방송, 묶음 저장, 서버 보관, 자동 박제, 사운드덱.'],
   ['PLUS 추억앨범','월 3,000원','무료 기능에 추억앨범만 더해요.'],
   ['PRO','월 5,000원','PLUS 기능과 추억앨범 · 휴대폰 먼치킨']
  ];
  for(const [label,price,copy] of tiers){
   const row=node('div','tier'),top=node('div','row');
   top.append(node('b','',label));
   if(active===label)top.append(node('span','next-tag','이용 중'));
   top.append(node('b','end',price));row.append(top,tip(copy));
   if(label==='PLUS')row.append(tip('서버에는 통계·묶음 설정·건수만, 채팅 원문은 PC에만 보관해요.'));
   m.box.append(row);
  }
  m.box.append(tip('같은 시간 비교와 다시보기, 기록 서버 보관은 통계에서 열어요.'));
  if(active==='PLUS')m.box.append(tip('PRO는 월 2,000원을 더해 추억앨범과 휴대폰 먼치킨도 함께 써요.'));
  foot(m,[button('원래 화면으로',m.close,'primary')]);
 }
 function table(parent,left,right,rows){
  const box=node('div','next-grid');
  line(box,tip('항목'),node('b','',left),node('b','accent',right));
  for(const row of rows)line(box,...row);
  parent.append(box);
 }
 function example(key){
  if(busy())return alertUser('잠긴 기능이에요. 설정은 그대로 남아 있어요.');
  const [name,...items]=benefits[key]||[plusPages[key]||'미니게임','원하는 기능을 켜고 설정해요.','청취자와 채팅으로 함께해요.','저장한 설정을 다시 쓸 수 있어요.'],m=panel(name,true);
  m.box.append(node('span','next-tag',key==='album'?'PLUS 추억앨범 · PRO':'PLUS'));
  if(key==='report')compare(m,examples,true);
  else if(key==='sets')table(m.box,'수다','신청곡',[
   ['방송 제목','밤의 수다','오늘의 신청곡'],['배경','달빛 창가','작은 무대'],['PC 소리','30%','56%'],['신청곡','꺼짐','켜짐']
  ]);
  else{
   const blurred=node('div','sample-blur');
   for(const text of samples[key]||[name,'설정','먼치'])blurred.append(node('span','',text));
   m.box.append(blurred);
  }
  if(key==='sets'||key==='report')m.box.querySelector('.next-grid')?.style.setProperty('filter','blur(3px)');
  m.box.append(tip('예시 화면이에요. 내 방송과 편집 중인 내용은 바뀌지 않아요.'));
  for(const text of items){
   const row=node('div','row next-perk');row.append(node('b','ok','✓'),node('span','',text));m.box.append(row);
  }
  foot(m,[button('나중에',m.close),button('이용권 보기',plans,'primary')]);
 }
 function compare(m,rows,demo=false){
  const pick=node('div','next-picks'),body=node('div','stack');
  m.box.append(pick,body);
  const options=rows.map(x=>(demo?'':shortDay(x.started)+'　')+(x.label?x.label+' · ':'')+x.title);
  const selectors=['기준 방송','비교할 방송'].map((label,index)=>{
   const s=node('select','field');s.ariaLabel=label;
   for(const [i,text] of options.entries()){
    const o=node('option','',text);o.value=i;s.append(o);
   }
   s.value=demo?index:1-index;pick.append(s);return s;
  });
  let version=0;
  async function draw(changed){
   const stamp=++version;
   if(changed!=null&&selectors[0].value===selectors[1].value)selectors[1-changed].value=selectors[changed].dataset.previous;
   selectors.forEach(s=>s.dataset.previous=s.value);
   const pair=selectors.map(s=>rows[s.value]);
   try{
    const result=demo?{duration:3600000,rows:pair}:await history(pair.map(r=>r.id));
    if(version!==stamp||!body.isConnected)return;
    const [a,b]=result.rows;
    body.replaceChildren(tip('방송 시작부터 '+duration(result.duration)+'까지'+(demo?' · 예시':'')));
    table(body,a.title,b.title,Object.entries(metrics).map(([k,label])=>[label,amount(a[k]),amount(b[k])]));
    if(a.partial||b.partial||a.delegated||b.delegated)body.append(tip('LIVE가 연결된 동안만 집계했어요. BOT 담당 구간은 제외하고 확인할 수 없는 값은 —로 표시해요.'));
   }catch(e){if(version===stamp)body.replaceChildren(tip(e.message));}
  }
  selectors.forEach((s,i)=>s.onchange=()=>draw(i));void draw();
 }
 const history=ids=>post('/api/live-history',{accountId:current().accountId,ids});
 async function reports(){
  if(!current().plus)return example('report');
  const accountId=current().accountId;
  const data=await history();
  if(current().accountId!==accountId||!current().plus)return;
  const m=panel('지난 방송과 비교하기');
  if(data.length<2)m.box.append(tip('마친 방송이 두 개 이상이면 같은 시간까지 비교할 수 있어요.'));
  else compare(m,data);
  const list=node('div','next-list');
  for(const r of data){
   const item=node('div','row');
   item.append(tip(day(r.started)),node('b','fill',r.title),tip(r.label||'기본'),tip(duration(r.ended-r.started)));
   list.append(item);
  }
  if(data.length)m.box.append(node('h3','','지난 방송'),list);
  foot(m,[button('돌아가기',m.close)]);
 }

 function scene(){
  const s=state(),mix=s.inputMixer?.settings,split=mix?.mode==='split'&&s.inputMixer.available;
  return {title:title(),notice:notice(),bg:bg()?.id||null,pc:split?mix.pcVolume:null,mic:split?mix.micVolume:null,echo:s.voiceEcho?.level||null};
 }
 function diff(target,before){
  const out=[],after=target.scene;
  const image=id=>state().backgrounds?.find(b=>b.id===id)?.name||(id?'찾을 수 없는 사진':'없음');
  const percent=v=>v==null?'—':v+'%';
  for(const [key,label,fmt] of [['title','제목',v=>v||'제목 없음'],['notice','공지',v=>v||'공지 없음'],['bg','배경',image],['mic','마이크',percent],['pc','PC 소리',percent],['echo','에코',v=>ECHO_NAMES[v]||'—']]){
   if(after[key]!=null&&before[key]!==after[key])out.push([label,fmt(before[key]),fmt(after[key])]);
  }
  for(const [k,label] of Object.entries(flagNames)){
   if(target.flags[k]!==settings()[k])out.push([label,settings()[k]?'켜짐':'꺼짐',target.flags[k]?'켜짐':'꺼짐']);
  }
  for(const label of target.changes)out.push([label,'현재 설정','저장한 설정']);
  return out;
 }
 async function sets(){
  if(!current().plus)return example('sets');
  const {accountId,liveId}=current();
  const request=(action,extra)=>post('/api/live-sets',{accountId,liveId,action,...extra});
  const data=await request('list'),before=scene();
  if(!current().plus)return;
  const valid=()=>accountId===current().accountId&&current().liveId===liveId&&(state().broadcast.liveId??null)===liveId;
  if(!valid())throw Error('방송 상태가 바뀌었어요.');
  const m=panel('방송 묶음'),name=input('','묶음 이름을 적어 주세요');
  m.box.append(tip('제목과 공지, 배경, 소리와 봇 설정을 함께 저장해요. 청취자 기록은 그대로 남아요.'));
  const form=node('div','row nowrap');
  const save=button('함께 저장',async b=>{
   b.disabled=true;
   try{
    if(!valid())throw Error('방송 상태가 바뀌었어요.');
    await request('save',{name:name.value,scene:scene(),revision:data.revision});
    await sets();alertUser('방송 묶음을 저장했어요.');
   }finally{b.disabled=false;}
  },'primary');
  form.append(name,save);m.box.append(form);
  if(!data.items.length){
   m.box.append(node('div','next-note','예를 들어 수다와 신청곡을 각각 저장하면 다음에 달라지는 것만 보고 바꿀 수 있어요.'));
   return;
  }
  const list=node('div','next-options'),preview=node('div','stack');
  m.box.append(list,preview);
  function choose(target,undo=false){
   for(const b of list.children)b.classList.toggle('chosen',b.value===target.id);
   preview.replaceChildren();
   const rows=diff(target,before);
   if(rows.length)table(preview,'지금',target.name,rows);
   else preview.append(tip('지금 설정과 같아요.'));
   const apply=button(undo?'직전 설정으로 돌리기':'이 묶음으로 바꾸기',async()=>{
    if(!valid()||JSON.stringify(before)!==JSON.stringify(scene()))throw Error('장면이 바뀌었어요. 묶음을 다시 열어 주세요.');
    if(!current().plus)return example('sets');
    if(target.scene.bg&&!state().backgrounds.some(x=>x.id===target.scene.bg))throw Error('저장한 배경을 찾지 못했어요.');
    const onCancel=e=>e.preventDefault();
    m.dialog.oncancel=onCancel;
    m.box.inert=true;
    const use=async value=>{
     const guarded=(path,body)=>{
      if(!valid())throw Error('방송 상태가 바뀌었어요.');
      return post(path,body);
     };
     const result=await applyScene({...value,title:liveId?value.title:null},{state:state(),api,post:guarded});
     if(liveId&&typeof value.notice==='string'){
      await guarded('/api/notice',{notice:value.notice});
     }
     await refreshStatus();
     if(result.skipped.length||result.failed.length)throw Error([...result.skipped,...result.failed].join(' · '));
    };
    let response;
    try{
     await use(target.scene);
     if(!valid())throw Error('방송 상태가 바뀌었어요.');
     response=await request(undo?'undo':'apply',{id:target.id,revision:data.revision,scene:before});
    }catch(error){
     if(valid()){
      try{await use(before);}catch{throw Error('장면을 전부 되돌리지 못했어요. 제목과 소리, 배경을 확인해 주세요.');}
     }
     throw error;
    }finally{m.box.inert=false;m.dialog.oncancel=null;}
    if(typeof target.scene.notice==='string')setNotice(target.scene.notice);
    if(!liveId||target.scene.title)setTitle(target.scene.title);m.close();await update();paint();
    alertUser(response.warnings?.[0]||'방송 묶음을 바꿨어요.');
   },'primary');
   apply.disabled=!rows.length&&target.name===data.active&&!undo;
   const buttons=node('div','row next-foot');
   buttons.append(button('닫기',m.close),apply);preview.append(buttons);
  }
  for(const item of data.items){
   const b=button(item.name,()=>choose(item),'sm');b.value=item.id;list.append(b);
  }
  if(data.undo){
   const back=button('↶ 직전 설정',()=>choose(data.undo,true),'sm');
   data.undo.id='undo';back.value='undo';list.append(back);
  }
  choose(data.items.find(x=>x.name!==data.active)||data.items[0]);
 }
 return {sets,plans,reports,safety,example,locked:key=>locked(current(),key),busy};
}
