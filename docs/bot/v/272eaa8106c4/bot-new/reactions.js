import {reactions,groupOf,groupOn,focusOf,on,switches,namedRows,newNamed} from './groups.js';
import {remember} from './navigation.js';
import {pageHidden,onReturn,btn,esc,icon,paint,sw,selected,fmt,friendly,lockBtn} from './ui.js';
import {readReactionSettings,saveReactionSettings,LEAVE_QUOTA_HINT} from '../core-editor.js';
import {displayPhrase,storedPhrase} from '../phrase-example.js';
import {locked,badge,preview} from '../plan-ui.js';
import {labels,pageFor,category,rowsFor,active,append,separateHeart,giftSound,tierOf,summaryText,textOf,matchesGift,plainRow,basicRow as available} from './rows.js';
import {createSoundEditor} from './sound.js';

const tiers={small:'100스푼 이하',medium:'1,000스푼 이하',custom:'직접 설정'};
const sub=['1~100','101~1,000','내가 정한 개수'];
const range=r=>{
 const min=r.giftSpoons||r.minSpoons||1,max=r.giftMax??r.maxSpoons;
 return (r.giftSticker?r.giftSticker+' · ':'')+(min===max?fmt(min)+'스푼':max?fmt(min)+'~'+fmt(max)+'스푼':fmt(min)+'스푼 이상')+(r.giftCombo?' · '+r.giftCombo+'콤보':'')+(r.giftQuantity?' · '+r.giftQuantity+'개':'');
};
const field=(key,label,value,min=0,max=86400)=>'<label class="between opt">'+label+'<input type="number" class="numIn" data-field="'+key+'" min="'+min+'" max="'+max+'" value="'+esc(value)+'"></label>';

export async function mountReactions({root,host,view,shell,key,kind,api,isCurrent,status,toast,changed,setClean,navigate}){
 const [doc,defaults]=await Promise.all([readReactionSettings(api),api('sounds/defaults')]);
 if(!isCurrent())return;
 const {draft}=doc,$=s=>view.querySelector(s),groups=new Set();
 let previewOpen=false;
 let i=kind??({entry:0,greetings:5,thanks:2})[key],tier='small',selectedRow,detail=false,amount=100,busy=false,latest,closed=false;
 const free=()=>locked(status().plan,'greetings');
 const state=switches(doc,status().ownerId,free());
 const tags=()=>[...new Set(rowsFor(draft,5).map(x=>x.row.tag).filter(Boolean))];
 let person=tags()[0],adding=false,schedules=[],searchSeq=0;
 const portraits=new Map(),nicknames=new Map();
 let loadedNames=false;
 const away=()=>namedRows(draft,person,true)[0];
 const all=()=>rowsFor(draft,i);
 const list=()=>i===5?namedRows(draft,person):all().filter(x=>i!==2||tierOf(x.row)===tier||x.row===selectedRow);
 const item=()=>list().find(x=>x.row===selectedRow)||list()[0];
 const current=()=>item()?.row||{};
 const legacy=()=>navigate(pageFor(i),{classic:true,kind:i});
 function choose(){
  selectedRow=null;detail=false;
  if(i!==2)return;
  if(free()){tier='small';amount=100;selectedRow=matching()[0]?.row||list().find(x=>available(x.row))?.row;return;}
  tier=all().some(x=>tierOf(x.row)==='small')?'small':all().length?tierOf(all()[0].row):'small';
  amount=tier==='custom'?(current().giftSpoons||current().minSpoons||1001):tier==='medium'?500:100;
 }
 choose();
 const save=document.createElement('button');
 save.type='button';save.id='save';save.hidden=true;root.append(save);
 function mark(group){
  groups.add(group);changed();refresh();
 }
 function change(values){
  // 예전 하트 감사는 좋아요를 함께 읽었다. 첫 수정부터 별도 줄로 저장한다.
  if(i===3&&item()?.group==='autoSettings'&&separateHeart(draft))groups.add('thankSettings');
  if(i===9&&item()?.group==='autoSettings'){
   const at=item().index;
   separateHeart(draft);
   selectedRow=draft.thankSettings.heart[at];
  }
  const x=item()||(i===5?newNamed(draft,person):append(draft,i,tier));
  selectedRow=x.row;
  if((i===6||i===7)&&x.row.enabled===false)Object.assign(x.row,{enabled:true,talk:true});
  Object.assign(x.row,values);mark(x.group);
 }
 const sound=createSoundEditor({root:host,defaults:defaults.rows,draft,kindOf:()=>i,rowOf:current,change,tell:toast,liveNow:()=>!!shell.room?.liveId});
 const restricted=()=>free()&&(i===5||item()&&!available(current())||i===2&&tier!=='small');
 function selectRow(idx){
  selectedRow=list()[idx]?.row;detail=false;
  if(i===2&&tier==='custom')amount=current().giftSpoons||current().minSpoons||1001;
  render();
 }
 function summary(x){
  const r=x.row;
  const name=i===2?range(r):category[r.category]||(x.group==='leaveMsgs'?'지정 퇴장':x.group==='joinMsgs'?'지정 입장':'');
  return [r.enabled===false?'꺼짐':'',name,r.tag,displayPhrase(summaryText(r))||r.fileName].filter(Boolean).join(' · ');
 }
 function selector(){
  const rows=list(),custom=i===2&&tier==='custom';
  if(!custom&&rows.length<2){
   return i===2&&rows.length&&all().length>1?'<div class="between opt">이 구간 사용'+sw('enable:0','이 구간 사용',current().enabled!==false)+'</div>':'';
  }
  return '<div class="custom">'+(custom?'<div class="between"><span></span>'+btn('add','조건 추가','Plus','plain')+'</div>':'')+
   rows.map((x,n)=>'<div class="row rule">'+btn('row:'+n,(n+1)+'　'+esc(summary(x)||'새 문구'),'', 'grow ruleLine '+(current()===x.row?'accent soft':''))+sw('enable:'+n,'이 줄 사용',x.row.enabled!==false)+'</div>').join('')+'</div>';
 }
 function personLabel(tag){
  const name=nicknames.get(tag)||tag;
  const same=[...nicknames].some(([other,n])=>other!==tag&&n===name);
  const photo=portraits.get(tag);
  return '<span class="uFace">'+esc(Array.from(name)[0])+(photo?'<img alt="" referrerpolicy="no-referrer" src="'+esc(photo)+'">':'')+'</span><span>'+esc(name)+(same?' · '+esc(tag):'')+'</span>';
 }
 function choices(pool){
  return '<summary class="row"><span class="grow">청취자</span>'+(person?personLabel(person):'고르기')+icon('ChevronDown')+'</summary><div class="col">'+pool.map(t=>btn('pick:'+t,personLabel(t),'','row')).join('')+'</div>';
 }
 function picker(){
  const pool=tags();
  if(person&&!pool.includes(person))pool.push(person);
  return '<div class="row rxPicker"><details class="grow soft" id="rxPerson">'+choices(pool)+'</details>'+btn('addPerson','사람 더하기','Plus','plain')+'</div>'+
   (adding||!person?'<div class="field"><input id="rxQuery" placeholder="닉네임이나 청취자 번호로 찾기" aria-label="청취자 찾기"></div><div class="col" id="rxPeople"></div>':'');
 }
 async function findPeople(q){
  loadedNames=true;
  const seq=++searchSeq;
  try{
   const data=await api('f/people/list?q='+encodeURIComponent(q));
   if(seq!==searchSeq||!isCurrent())return;
   for(const r of data.rows){nicknames.set(r.tag,r.nickname);
    const photo=r.profileImageUrl||shell.chat.feed?.rows?.find(x=>x.tag===r.tag&&x.profileImageUrl)?.profileImageUrl;
    if(photo)portraits.set(r.tag,photo);}
   if(i!==5)return;
   paint($('#rxPerson'),choices([...new Set([...tags(),person].filter(Boolean))]));
   refresh();
   if(!$('#rxPeople'))return;
   paint($('#rxPeople'),data.rows.map(r=>btn('pick:'+r.tag,personLabel(r.tag),'','plain')).join('')||'<small>일치하는 청취자가 없어요.</small>');
  }catch(e){toast(friendly(e,'청취자를 찾지 못했어요.'));}
 }
 function choosePart(){
  const g=groupOf(i);
  if(!g.tabs)return '';
  return '<div class="row rxChoose"><div class="choices grow">'+g.ids.map((k,j)=>selected('part:'+k,g.tabs[j],k===i)).join('')+'</div>'+sw('single:'+i,labels[i],on(draft,i,free()))+'</div>';
 }
 function leaveEditor(){
  const r=away()?.row;
  return '<section><div class="between"><h3>나갈 때</h3>'+sw('away','나갈 때',r&&r.enabled!==false)+'</div><div class="field"><textarea id="awayText" rows="2" aria-label="나갈 때" placeholder="나갈 때 보낼 말">'+esc(displayPhrase(textOf(r)))+'</textarea></div>'+
   btn('awayNick','닉네임','Plus','plain')+(r?.fileName?'<small>'+esc(r.fileName)+'</small>':'')+'</section>';
 }
 function clockEditor(){
  return choosePart()+'<label class="between opt">보낼 시각<input type="time" id="time"></label><h3>봇이 할 말</h3><div class="field"><textarea id="scheduled" rows="3" placeholder="보낼 글"></textarea></div>'+btn('schedule','예약하기','AlarmClock','primary')+
   '<div id="reservations">'+schedules.map(r=>'<div class="between opt"><span>'+esc(r.label+'　'+r.message)+'</span>'+btn('cancelJob:'+r.id,'예약 취소','','plain')+'</div>').join('')+'</div>';
 }
 function when(){
  const r=current(),donor=r.category==='donor';
  const gifts=i!==2?'':'<div class="choices bands">'+Object.keys(tiers).map((k,n)=>selected('tier:'+k,'<span>'+(free()&&n===0?'기본 감사':tiers[k])+(n>0?badge():'')+'</span>'+'<small>'+(n===0&&(free()||all().some(x=>plainRow(x.row)))?'모든 금액':sub[n])+'</small>',tier===k)).join('')+'</div>';
  const custom=i===2&&tier==='custom'&&item()&&!free();
  return '<section id="when">'+(i===5?picker():choosePart())+gifts+selector()+
   (custom?'<div class="row bounds">'+field(donor?'minSpoons':'giftSpoons','최소 스푼',r.minSpoons??r.giftSpoons??1,donor?1:0,100000000)+field(donor?'maxSpoons':'giftMax','최대',r.maxSpoons??r.giftMax??'',1,100000000)+'<small>비우면 이상</small></div>':'')+
   (i===4?'<div class="row rxInterval">반복 간격'+field('minute','분',Math.floor((r.delay??600)/60),0,1440)+field('second','초',(r.delay??600)%60,0,59)+'</div>':'')+'</section>';
 }
 function details(){
  const r=current(),a=draft.autoSettings||{};
  const input=(key,label)=>'<label class="pair between">'+label+'<input data-field="'+key+'" value="'+esc(r[key])+'"></label>';
  const visits=(draft.greetingRules||[]).filter(x=>['first','returning','longAbsent'].includes(x.category));
  return '<div class="options">'+(i===1?'<p>'+LEAVE_QUOTA_HINT+'</p><div class="between">퇴장 인사 전체'+sw('leaveOn','퇴장 인사 전체',a.leaveOn!==false)+'</div>':'')+
   (![4,6,7].includes(i)?field('delay','보내기 전 기다리는 시간 (초)',r.delay??0):'')+
   (![4,5,6,7].includes(i)&&!free()&&r.category!=='donor'?input('tag','이 사람에게만'):'')+
   (i===0?field('auto.joinSoundCooldownSec','입장 소리 쉬는 시간 (초)',a.joinSoundCooldownSec??0)+field('auto.reentryCooldownSec','재입장 인사 간격 (초)',a.reentryCooldownSec??60)+visits.map(v=>'<p>'+category[v.category]+' (꺼 둠)　'+esc(displayPhrase(textOf(v)))+'</p>').join(''):'')+
   (i===5?'<div class="between">입장 채팅'+sw('talk','입장 채팅',r.talk!==false)+'</div>'+field('auto.greetingSoundCooldownSec','지정 인사 소리 쉬는 시간 (초)',a.greetingSoundCooldownSec??0):'')+
   (i===2&&!r.giftTier&&r.category!=='donor'&&!free()?input('giftSticker','스티커')+field('giftQuantity','수량',r.giftQuantity??0,0,1e8)+field('giftCombo','연속 선물 수(콤보)',r.giftCombo??0,0,1e8):'')+
   (i===4?(r.extraMsgs||[]).map((x,n)=>'<div class="field"><textarea data-extra="'+n+'">'+esc(displayPhrase(x.text))+'</textarea></div>'+field('extra.'+n,'이어서 보낼 때까지 (초)',x.delay??0)).join('')+btn('split','이어서 올릴 채팅','Plus','soft'):'')+
   (i===6?btn('songs','신청곡 사용·명령어 설정','ChevronRight','plain'):i===7?btn('activity','출석·애청지수 설정','ChevronRight','plain'):'')+
   btn('classic','설정 더 보기','ChevronRight','plain')+
   (i===0?btn('greetings','지정 인사·구독자 인사'+badge(),'ChevronRight','plain'):'')+
   (i===2?btn('sound','후원 소리·읽어 주기','ChevronRight','plain'):'')+'</div>';
 }
 function editor(){
  if(i===11)return clockEditor();
  const r=current(),reply=i===6||i===7,talk=r.talk!==false||reply&&r.enabled===false;
  let body=when();
  if(i===5&&!person)return body+btn('classic','지정 인사·구독자 인사','ChevronRight','plain');
  if(restricted())return body+btn('unlock','이용권 보기','Lock','soft');
  if(i===2&&tier==='custom'&&!item())return body;
  const note=reply&&(!textOf(r)||r.enabled===false)?'비워 두면 봇이 기본 답장을 보내요':i!==2&&list().length>1?'줄마다 따로 보내요':'';
  if(i===6&&!draft.songSettings?.enabled||i===7&&draft.actSettings?.enabled===false)body+=btn(i===6?'songs':'activity',labels[i]+' 기능이 꺼져 있어요. 설정 열기','ChevronRight','soft');
  return body+'<section id="say"><div class="between"><h3>'+(i===5?'들어올 때':'봇이 할 말')+'</h3><div class="row"><small>'+note+'</small>'+(i===5?sw('arrive','들어올 때',item()&&r.enabled!==false):sw('talk','봇이 할 말',talk))+'</div></div>'+
   (talk||i===5?'<div class="field"><textarea id="phrase" rows="2" aria-label="봇이 할 말" placeholder="봇이 채팅에 올릴 말">'+esc(displayPhrase(textOf(r)))+'</textarea></div><div class="row insert">'+
   (i!==4?btn('insert:nickname','닉네임','Plus','plain'):'')+(i===2?btn('insert:count','스푼 수','Plus','plain'):'')+
   (i===6?btn('insert:song','신청곡','Plus','plain'):'')+
   '<div class="grow"></div>'+(![6,7].includes(i)&&i!==2?btn('add','문구 추가'+(i===5?badge():''),'Plus','plain'):'')+'</div>':'')+'</section>'+
   (i===5?leaveEditor():'')+
   (i===0&&free()?btn('entrySound','입장 효과음'+badge(),'Lock','soft'):sound.open())+btn('detail','자세히 '+icon(detail?'ChevronDown':'ChevronRight'),'','detail','aria-expanded="'+detail+'"')+(detail?details():'');
 }
 function matching(){return i===2?matchesGift(all(),amount,free()):[6,7].includes(i)?active(draft,i)?[{row:current().enabled===false?{}:current()}]:[]:item()?[item()]:[];}
 function refresh(){
  paint($('.kinds'),'<h2>반응 목록 <span class="num">'+reactions.filter(g=>groupOn(draft,g,free())).length+'개 켜짐</span></h2>'+
   reactions.map(g=>'<div class="kind row '+(g.ids.includes(i)?'active':'')+'">'+btn('kind:'+g.ids[0],g.name+(g.ids[0]===5?badge():''))+
    (g.ids[0]===5&&free()?lockBtn('unlock',g.name):sw('toggle:'+g.ids[0],g.name,groupOn(draft,g,free())))+'</div>').join(''));
  paint($('#actions'),groups.size?btn('undo','되돌리기','Undo2','plain')+btn('save','저장','','primary'):'');
  const group=groupOf(i);
  paint($('#groupState'),!groupOn(draft,group,free())?'<span class="small">'+group.name+' 꺼짐 · 아래 설정은 켜야 적용돼요.</span>'+btn('toggle:'+group.ids[0],'켜기','','soft'):'<span class="ok">'+group.name+' 켜짐</span>');
  const matched=matching();
  for(const key of ['arrive','away']){
   const row=key==='arrive'?item():away();
   $('[data-a='+key+']')?.setAttribute('aria-checked',String(!!row&&row.row.enabled!==false));
  }
  if(i===2){
   const gaps=free()?0:all().filter(x=>x.row.giftTier&&matchesGift([x],amount).length).length;
   paint($('#overlap'),gaps>1?'금액 범위가 겹쳐요. 목록에서 위에 있는 줄이 먼저 쓰여요.':'');
  }
  if(i===2){
   const r=giftSound(draft,matched,amount);
   const soundName=r?.audioData?(defaults.rows[0]?.audioData===r.audioData?'짜잔':defaults.rows[1]?.audioData===r.audioData?'환호':r.fileName||'내 소리')+' '+(r.volume??100):'';
   paint($('#matched'),esc(soundName));
  }
  if(i===5&&away())matched.push(away());
  const recent=(shell.chat.feed?.rows||[]).filter(r=>r.kind!=='bot').slice(-4);
  const nick=i===5?nicknames.get(person):(i===2?latest?.nickname:null)||recent.filter(r=>r.kind==='listener'||r.kind==='gift').at(-1)?.nickname;
  const preview=matched.map(({row:r})=>r.enabled===false?'꺼짐':r.talk===false?'채팅을 보내지 않아요':displayPhrase(textOf(r).replaceAll('{nickname}',()=>nick||'{닉네임}').replaceAll('{count}',String(amount)))||([6,7].includes(i)?'봇의 기본 안내를 보내요':'')).filter(Boolean);
  paint($('#phonechat'),recent.map(r=>'<div class="msg"><span class="avatar">'+esc(Array.from(r.nickname||'')[0])+'</span><div><b>'+esc(r.nickname)+'</b><p>'+esc(r.text||(r.amount?fmt(r.amount)+'스푼':''))+'</p></div></div>').join('')+
   (preview.length?'<div class="msg botline">'+icon('Bot')+'<div><b>먼치킨</b><p>'+esc(preview.join('\n'))+'</p></div></div>':'<small>미리 볼 문구가 없어요.</small>'));
  $('#phonechat').scrollTop=$('#phonechat').scrollHeight;
 }
 function render(){
  sound.reset();
  const y=$('.kinds')?.scrollTop||0;
  view.innerHTML='<div id="giftNotice"></div><div class="grow reactions'+(previewOpen?' previewOpen':'')+'"><section class="panel kinds"></section><div class="panel editor"><div class="between editorhead"><h2>'+groupOf(i).name+'</h2><div class="row">'+btn('openPreview','미리보기','Eye','soft compactPreview')+'<div id="actions" class="row"></div></div></div><div class="row wrap" role="status" id="groupState"></div>'+editor()+
   '</div><section class="preview col"><div class="between phoneTitle"><h2>채팅 미리보기</h2>'+btn('closePreview','편집으로','ChevronLeft','plain compactPreview')+'</div>'+
   (i===2?'<div class="testGift"><small id="overlap" class="warn"></small><label class="between opt">몇 스푼 받으면?<input type="number" min="1" class="numIn" id="amount" value="'+amount+'"></label><div class="between"><div class="small" id="matched"></div>'+btn('testSound','','Volume2','icon','aria-label="해당 개수의 소리 듣기"')+'</div></div>':'')+
   '<div class="phone col"><div class="between bar small">'+new Date().toTimeString().slice(0,5)+'<span class="flex">'+icon('ChartNoAxesColumn')+icon('Wifi')+icon('BatteryFull')+'</span></div><h3>'+esc(shell.room?.title||'방송 전')+'</h3><div class="chat grow" id="phonechat"></div><div class="field small between">채팅을 입력해 주세요'+icon('SendHorizontal')+'</div></div></section></div>';
  if($('#rxQuery')||i===5&&!loadedNames)void findPeople('');
  if(i===11)void loadJobs();
  refresh();$('.kinds').scrollTop=y;sound.syncAudio();notice();
 }
 async function loadJobs(){
  try{
   schedules=(await api('f/playroom/state')).schedules;
   if(i===11&&isCurrent())paint($('#reservations'),schedules.map(r=>'<div class="between opt"><span>'+esc(r.label+'　'+r.message)+'</span>'+btn('cancelJob:'+r.id,'예약 취소','','plain')+'</div>').join(''));
   return schedules;
  }catch(e){toast(friendly(e,'예약 목록을 읽지 못했어요.'));return null;}
 }
 function notice(){
  paint($('#giftNotice'),latest?'<div class="row notice">'+icon('Gift')+'<b>'+esc(latest.nickname)+'님 '+esc(latest.amountText)+'</b> '+esc(latest.note)+btn('check','확인했어요','Check','soft')+'</div>':'');
 }
 let pollId=0,applied=0,pollFailed=false;
 async function poll(){
  if(closed||!isCurrent()||document.hidden)return;
  const id=++pollId;
  try{
   const f=shell.room?.liveId?(await api('board')).features:null;
   if(closed||!isCurrent()||id<applied)return;
   applied=id;pollFailed=false;
   latest=f?.thanks?.rows?.find(r=>!r.thanked&&!r.below);notice();refresh();
  }catch{
   if(closed||!isCurrent()||id<applied)return;
   applied=id;
   if(!pollFailed)toast('후원 내역을 불러오지 못했어요. 다시 확인할게요.');
   pollFailed=true;
  }
 }
 save.onclick=async()=>{
  if(busy||!groups.size)return;
  if(sound.recording())return toast('녹음을 끝내거나 취소한 뒤 저장해 주세요.');
  const invalid=view.querySelector('input:invalid');
  if(invalid){invalid.reportValidity();return;}
  busy=save.disabled=view.inert=true;host.host.dataset.botSaving='';
  try{
   if(groups.has('playroomSettings')&&!active(draft,11)&&(await loadJobs())?.length!==0)return toast('진행 중인 예약을 확인해 주세요. 예약이 있으면 끌 수 없어요.');
   const result=await saveReactionSettings(api,doc.response,draft,[...groups]);
   if(!isCurrent())return;
   // 바꾸지 않은 묶음의 버전은 읽었을 때 그대로 둔다. 다른 창의 수정을 덮지 않는다.
   for(const group of groups)doc.response.groupRevisions[group]=result.groupRevisions[group];
   state.commit();groups.clear();setClean();toast('저장했어요.');
   window.dispatchEvent(new CustomEvent('jun-settings-saved'));refresh();
  }catch(err){toast(friendly(err,'저장하지 못했어요.','한 번 더 해 주세요.'));}
  finally{delete host.host.dataset.botSaving;busy=save.disabled=view.inert=false;}
 };
 view.addEventListener('error',e=>{if(e.target.matches?.('#rxPerson img,#rxPeople img'))e.target.hidden=true;},true);
 view.oninput=e=>{
  const el=e.target,k=el.dataset.field;
  if(el.id==='rxQuery')return void findPeople(el.value);
  if(el.id==='awayText'){
   const x=away()||newNamed(draft,person,true);
   x.row[Object.hasOwn(x.row,'response')&&!Object.hasOwn(x.row,'text')?'response':'text']=storedPhrase(el.value,textOf(x.row));mark(x.group);
  }else if(k==='minute'||k==='second')change({delay:Number($('[data-field=minute]').value)*60+Number($('[data-field=second]').value)});
  else if(el.id==='phrase')change({[Object.hasOwn(current(),'response')&&!Object.hasOwn(current(),'text')?'response':'text']:storedPhrase(el.value,textOf(current()))});
  else if(el.id==='amount'){amount=Number(el.value);refresh();}
  else if(el.dataset.extra!=null){const x=current().extraMsgs[+el.dataset.extra];x.text=storedPhrase(el.value,x.text);mark(item().group);}
  else if(k){
   const value=el.type==='number'?Number(el.value):el.value;
   if(k.startsWith('auto.')){(draft.autoSettings??={})[k.slice(5)]=value;mark('autoSettings');}
   else if(k.startsWith('extra.')){current().extraMsgs[+k.slice(6)].delay=value;mark(item().group);}
   else if(['maxSpoons','giftMax'].includes(k)&&!el.value){if(k==='maxSpoons')change({maxSpoons:null});else{delete current().giftMax;mark(item().group);}}
   else change({[k]:value});
  }
 };
 view.onclick=async e=>{
  const a=e.target.closest('[data-a]')?.dataset.a;
  if(!a||busy||sound.action(a))return;
  const [op,id]=a.split(':'),n=Number(id);
  if(op==='openPreview'||op==='closePreview'){
   previewOpen=op==='openPreview';
   $('.reactions').classList.toggle('previewOpen',previewOpen);
   $(previewOpen?'[data-a=closePreview]':'[data-a=openPreview]').focus();
   return;
  }
  if(op==='unlock'||op==='entrySound')return preview(op==='unlock'?'greetings':op);
  if(op==='save')return save.click();
  if(op==='undo'){setClean();return navigate(key,{kind:i});}
  if(op==='classic')return legacy();
  if(op==='check'&&latest){try{await api('f/thanks/check',{key:latest.key});await poll();}catch(err){toast(friendly(err,'확인 표시를 하지 못했어요.'));}return;}
  if(op==='testSound')return sound.preview(giftSound(draft,matching(),amount)||{});
  if(op==='insert'){
   const t=$('#phrase');t.setRangeText(displayPhrase('{'+id+'}'),t.selectionStart,t.selectionEnd,'end');t.focus();t.dispatchEvent(new Event('input',{bubbles:true}));return;
  }
  if(op==='schedule'||op==='cancelJob'){
   if(!active(draft,11)||groups.has('playroomSettings'))return toast('시각 정해 보내기를 켜고 저장해 주세요.');
   const time=$('#time').value,text=$('#scheduled').value.trim();
   if(op==='schedule'&&(!time||!text))return toast('시각과 보낼 글을 적어 주세요.');
   busy=view.inert=true;
   try{
    const {message}=await api('f/playroom/run',{name:'!예약',input:op==='schedule'?time+' '+text:'취소 '+n});
    toast(message);await loadJobs();
   }catch(err){toast(friendly(err,'예약을 바꾸지 못했어요.'));}finally{busy=view.inert=false;}
   return;
  }
  if(op==='awayNick'){
   const t=$('#awayText');t.setRangeText('{닉네임}',t.selectionStart,t.selectionEnd,'end');t.focus();t.dispatchEvent(new Event('input',{bubbles:true}));return;
  }
  if(op==='addPerson')adding=!adding;
  else if(op==='pick'){person=a.slice(5);adding=false;choose();}
  else if(op==='away'){
   const old=away(),x=old||newNamed(draft,person,true);
   x.row.enabled=!old||x.row.enabled===false;mark(x.group);
  }else if(op==='arrive')change({enabled:!item()||current().enabled===false});
  else if(['kind','part','single','toggle'].includes(op)){
   if(n===5&&free())return preview('greetings');
   const g=groupOf(n);
   i=op==='part'||op==='single'?n:g.ids.includes(i)?i:focusOf(draft,g,free());
   remember(pageFor(i),i);choose();
   if(op==='toggle'||op==='single'){
    if(op==='single'&&(n===6&&!draft.songSettings?.enabled||n===7&&draft.actSettings?.enabled===false))return navigate(n===6?'songs':'activity');
    if(op==='toggle'&&n===6&&!draft.songSettings?.enabled&&draft.actSettings?.enabled===false)return navigate('songs');
    if(n===5&&!rowsFor(draft,5).length)adding=true;
    else for(const group of state.toggle(g,op==='single'?n:null))mark(group);
    choose();
   }
  }else if(op==='tier'){if(free()&&id!=='small')return preview('greetings');selectedRow=null;tier=id;amount=id==='small'?100:id==='medium'?500:1001;return selectRow(0);}
  else if(op==='row')return selectRow(n);
  else if(op==='enable'){const x=list()[n];if(free()&&!available(x.row))return preview('greetings');if([3,9].includes(i)&&x.group==='autoSettings'){selectedRow=x.row;change({enabled:x.row.enabled===false});}else{x.row.enabled=x.row.enabled===false;mark(x.group);}}
  else if(op==='add'){
   if(free()&&[2,5].includes(i))return preview('greetings');
   if(i===3&&item()?.group==='autoSettings'&&separateHeart(draft))groups.add('thankSettings');
   const x=i===5?newNamed(draft,person):append(draft,i,tier);selectedRow=x.row;mark(x.group);
  }else if(op==='talk')change({talk:current().talk===false&&!([6,7].includes(i)&&current().enabled===false)});
  else if(op==='leaveOn'){(draft.autoSettings??={}).leaveOn=draft.autoSettings.leaveOn===false;mark('autoSettings');}
  else if(op==='split')change({extraMsgs:[...(current().extraMsgs||[]),{text:'',delay:0}]});
  else if(op==='detail')detail=!detail;
  else return navigate(op);
  render();
  if(detail)$('.options')?.scrollIntoView({block:'nearest'});
 };
 render();void poll();const unhide=onReturn(poll),timer=setInterval(()=>{if(!pageHidden())void poll();},3000);
 return ()=>{closed=true;unhide();clearInterval(timer);sound.close();};
}
