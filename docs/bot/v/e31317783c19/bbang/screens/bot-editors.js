import {showTags,readTags} from '../ui/name-tags.js';
import {cells,boardAction} from './board-layout.js';
import {api} from '../api.js';
import {esc,notify,label,$,dialog} from '../ui/common.js';
import {has} from '../look-name.js';
import {engineTag} from '../ui/person-key.js';
import {actions,actionDefaults,recipes,fromLine} from '../../flow-recipes.js';
import {stepFields,startFields,spoonRests} from '../../flow-fields.js';
import {installTtsTools,watchAudio} from '../../tts-ui.js';

const own=has.air?null:await import('/bot/v/e31317783c19/munchkin/home/bot-more.js');
const plus=label('PLUS'),permissions={all:'모두',manager:'DJ와 매니저',dj:'DJ'};
const name=x=>'!'+x.trigger.trim().replace(/^!/,'');
const number=(min,max)=>({min,max});
// 봇 효과음·TTS 화면(core-editor.js)이 채우는 기본값과 같다.
const TTS_SCREEN_DEFAULTS={enabled:false,minSpoons:10,volume:80,rate:0,text:'{nickname}님, {count}스푼 후원 감사합니다.',readChat:true,chatWaitSec:30,chatText:'{message}',provider:'windows',voice:'ko-KR-SunHiNeural',stVoice:'F2'};
function search(hint){
 return '<input class="botSearch" placeholder="'+hint+'" aria-label="'+hint+'">';
}
function fetchList({ui,fetchPage,btn},key,path){
 if(ui[key])return '';
 const load=()=>{delete ui[key+'Error'];return fetchPage(path,key);};
 if(ui[key+'Error'])return esc(ui[key+'Error'])+btn('다시 시도',load);
 const requests=ui.requests;
 if(!requests[key]){
  requests[key]=load().finally(()=>delete requests[key]);
 }
 return '<small data-late>불러오는 중…</small>';
}
export function commands(kit){
 const {ui,cfg,btn,bar,go,draw,field,change,message,extras,remove,audio,icon}=kit;
 const rows=cfg.hotkeys,mode=ui.sub||'mine',basic=mode==='base';
 const waiting=fetchList(kit,'catalog','command-help');
 const list=ui.catalog?.rows||[],builtins=list.filter(r=>r.page!=='hotkeys'&&!r.reserved);
 const items=basic?builtins:rows;
 const select=i=>{ui.sub=basic?'base':'mine';ui.index=i;ui.draft=null;draw();};
 const create=()=>{
  ui.sub='mine';ui.index=rows.length;
  ui.draft={trigger:'!',response:'',enabled:true,perm:'all',cooldown:0};draw();
  $('.botEdit [data-key=trigger]').focus();
 };
 const entries=items.map((x,i)=>btn(icon('NotebookPen')+'<span class="grow"><span class="between"><b class="cut">'+esc(basic?x.name:name(x))+
  '</b>'+label(x.tier)+(!x.locked&&x.enabled===false?'<small>꺼짐</small>':'')+'</span><small class="cut">'+esc(basic?x.preview:x.response||x.fileName)+'</small></span>',
  ()=>select(i),'botItem','data-filter aria-current="'+(i===ui.index)+'"')).join('');
 ui.rail='<section class="botMenu botCommands">'+bar({mine:'내 명령어',base:'기본 명령어'},basic?'base':'mine',k=>go('commands',k))+
  '<div class="botFind">'+icon('Search')+search('명령어 검색')+'</div><div>'+entries+'</div>'+btn(icon('NotebookPen')+'명령어 모음',()=>go('commands','all'),'plain')+
  btn(icon('Flow')+'자동화 '+plus,()=>go('flows'),'plain')+'</section>';
 const head='<div class="between"><h2>'+(basic?'기본 명령어':'내 명령어')+' <small>'+items.length+'개</small></h2>'+(own?'<div class="row">'+btn('여러 줄 붙여넣기',()=>own.pasteCommands(kit)):'')+btn(icon('Plus')+'명령어 만들기',create,'primary')+(own?'</div>':'')+'</div>';
 if(mode==='all'){
  const manual=()=>[...rows.filter(r=>r.enabled!==false).map(x=>name(x)+' '+(x.response||x.fileName)),...builtins.filter(r=>r.enabled&&!r.locked).map(r=>r.name+' '+r.preview)].join('\n');
  return '<h2>명령어 모음</h2>'+(waiting||'<div class="botWrap">'+
   btn('공지 복사',async()=>{await navigator.clipboard.writeText(manual());notify('복사했어요.');})+btn('파일 저장',()=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([manual()],{type:'text/plain'}));a.download='명령어.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
   })+'</div><p class="botManual">'+esc(manual())+'</p>');
 }
 if(basic){
  const x=items[ui.index];
  if(!x)return head+(waiting||'<small>기본 명령어가 없어요.</small>');
  ui.preview={trigger:x.name,builtin:x.page==='misc'?x.name:undefined};
  const source=x.page==='misc'&&Object.keys(cfg.miscSettings).find(key=>key.endsWith('Cmd')&&cfg.miscSettings[key]===x.name);
  return head+'<div class="between"><h2>'+esc(x.name)+' '+label(x.tier)+'</h2><small>'+(x.locked?'이용권이 있으면 써요':x.enabled?'사용 중':'꺼짐')+'</small></div>'+
   '<p>'+esc(x.preview)+'</p><small>'+esc(x.source)+' / '+esc(x.permission)+'</small>'+
   (source?btn('기능 설정 보기',()=>go('misc',source.replace(/(?:Del|Reset)?Cmd$/,''))):'');
 }
 const existing=rows[ui.index];
 if(!existing&&!ui.draft)return head+waiting+'<small>내 명령어가 없어요.</small>';
 ui.draft??=structuredClone(existing);
 {
  const row=ui.draft;ui.preview=row;
  const save=()=>{
   const cmd=name(row);
   if(!/^![^!\s]+$/.test(cmd))return notify('명령어를 확인해 주세요.');
   if(rows.some((r,i)=>i!==ui.index&&name(r)===cmd)||list.some(r=>r.page!=='hotkeys'&&r.name===cmd&&(r.enabled||r.reserved)))return notify('같은 명령어가 있어요.');
   if(!row.response?.trim()&&!row.audioData)return notify('답장이나 효과음을 넣어 주세요.');
   row.trigger=cmd;
   change('hotkeys',()=>{rows[ui.index]=row;ui.draft=null;});
  };
  const move=step=>change('hotkeys',()=>{
   const [item]=rows.splice(ui.index,1);
   ui.index+=step;rows.splice(ui.index,0,item);
  });
  const flags=[false,true].map(v=>btn(v?'쓰기':'안 쓰기',()=>{
   row.enabled=v;
   if(existing)change('hotkeys',()=>existing.enabled=v);else draw();
  },'','aria-pressed="'+((row.enabled!==false)===v)+'"')).join('');
  return head+'<div class="between"><h2>명령어 사용</h2><div class="botFlags">'+flags+'</div></div>'+
   field('채팅에 이렇게 치면',row,'trigger')+message(row,null,'response')+
   '<details '+(ui.open?'open':'')+'><summary>더 보기</summary><div class="botStack">'+
   field('권한',row,'perm',null,{options:permissions})+field('쉬는 시간 (초)',row,'cooldown',null,number(0,86400))+
   audio(row)+extras(row)+'</div></details>'+
   waiting+'<div class="row botMove">'+(existing?btn('↑',()=>move(-1),'plain','aria-label="위로" '+(!ui.index?'disabled':''))+
   btn('↓',()=>move(1),'plain','aria-label="아래로" '+(ui.index+1===rows.length?'disabled':''))+
   remove('명령어 지우기',()=>change('hotkeys',()=>{rows.splice(ui.index,1);ui.index=0;ui.draft=null;})):'')+
   '<span class="row botDraft">'+btn('취소',()=>existing?select(ui.index):go('commands'))+btn('저장',save,'primary',waiting?'disabled':'')+'</span></div>';
 }
}

function toneMessages(cfg){
 if(!cfg)return [];
 const a=cfg.autoSettings,h=cfg.thankSettings;
 const messages=[];
 function collect(group,title,list,paid=false){
  for(const row of list)for(const x of [row,...(row.extraMsgs||[])])
   messages.push({title:row.trigger||title,x,group,paid});
 }
 collect('autoSettings','들어올 때',a.join);
 collect('autoSettings','나갈 때',a.leave);
 for(const [key,title] of Object.entries({first:'처음 온 분',again:'다시 온 분',regular:'단골'}))
  collect('autoSettings',title,[a.visits[key]],true);
 collect('joinMsgs','지정 인사',cfg.joinMsgs,true);
 for(const x of cfg.greetingRules){
  const title={specified:'지정 인사',donor:'수량별',subscriber:'구독자'}[x.category];
  if(title)collect('greetingRules',title,[x],true);
 }
 collect('leaveMsgs','지정 퇴장',cfg.leaveMsgs,true);
 for(const [key,title] of Object.entries({gift:'후원 감사',like:'좋아요',heart:'하트지원',follow:'팔로우',plan:'플랜 감사'}))
  collect('thankSettings',title,h[key]);
 collect('autoSettings','예약 메시지',a.repeat);
 collect('hotkeys','내 명령어',cfg.hotkeys);
 return messages;
}
export function tone({ui,cfg,change,icon,field,btn,remove,preview,draw,chips,now}){
 const g='toneSettings',s=cfg[g],rows=s.words;
 const a=cfg.autoSettings,messages=toneMessages(cfg);
 // 창을 열어 둔 사이 설정을 새로 받았으면, 글이 그대로인 같은 줄을 찾아 저장해요. 없으면 창과 적은 글을 그대로 두고 알려요.
 const lineNow=({title,x,group},key,was)=>{
  const rows=toneMessages(now()),same=rows.filter(m=>m.group===group&&m.title===title&&m.x[key]===was);
  return (rows.find(m=>m.x===x)||(same.length===1?same[0]:null))?.x;
 };
 function editLine({title,x,group}){
  const key=x.text!=null?'text':'response',was=x[key];
  const box=dialog(title,'<textarea aria-label="봇이 이렇게 말해요"></textarea><div class="row"><button class="soft">취소</button><button class="primary">저장</button></div>','botBox botTextBox');
  const input=$('textarea',box);
  // 봇: 다른 칸처럼 {nickname} 대신 [닉네임]으로 보여 주고, 저장할 때 원래 표시로 돌려요. 무무는 전과 같아요.
  const tags=!has.air,countLabel=title==='좋아요'?'좋아요 수':title==='하트지원'?'개수':'';
  const read=()=>tags?readTags(input.value,x[key],countLabel):input.value;
  input.value=tags?showTags(x[key],countLabel):x[key];input.focus();
  input.oninput=()=>{$('.primary',box).disabled=!input.value.trim();};
  $('.soft',box).onclick=()=>box.close();
  $('.primary',box).onclick=()=>{
   const text=read(),row=lineNow({title,x,group},key,was);
   if(!row)return notify('다른 화면에서 바꾼 글이에요. 적은 글을 복사해 두고, 창을 닫은 뒤 다시 고쳐 주세요.');
   box.close();
   if(text!==row[key])change(group,()=>{row[key]=text;ui.toneRow=row;});
  };
 }
 ui.preview=messages.some(({x})=>x===ui.toneRow)?ui.toneRow:a.join[0];
 ui.rail='<section class="botMenu botTones"><h2>말투 고르기</h2><div>'+
  Object.entries({base:'기본',cute:'귀엽게',plain:'담백하게',casual:'반말'}).map(([k,title])=>
   btn(icon('Chat')+title,()=>change(g,()=>s.tone=k),'botItem','data-tab="'+k+'" aria-current="'+(s.tone===k)+'"')).join('')+'</div></section>';
 const word=ui.word;
 const pair=(x,group)=>field('원래 말',x,'from',group)+'→'+field('바꿀 말',x,'to',group);
 const add=()=>{
  ui.word??={from:'',to:''};draw();
  $('.botPair.new [data-key=from]').focus();
 };
 const save=()=>{
  if(!word.from.trim()||rows.some(x=>x.from.trim()===word.from.trim()))return notify('원래 말을 확인해 주세요.');
  change(g,()=>{rows.push(word);ui.word=null;});
 };
 return '<div class="between"><h2>낱말 바꾸기</h2>'+btn(icon('Plus')+'낱말 추가',add)+'</div>'+
  rows.map((x,i)=>'<div class="botPair">'+pair(x,g)+remove('빼기',()=>change(g,()=>rows.splice(i,1)))+'</div>').join('')+
  (word?'<div class="botPair new">'+pair(word)+btn('저장',save,'primary')+btn('취소',()=>{ui.word=null;draw();},'plain')+'</div>':'')+
  '<details class="botTone" open><summary>말투별 문구</summary><div class="botFind">'+icon('Search')+search('문구 검색')+'</div>'+
  messages.filter(({x})=>(x.text??x.response)?.trim()).map(item=>{
   const {title,x,paid}=item;
   return '<div class="row botToneLine" data-filter>'+
    btn('<span>'+chips(x.text??x.response,title==='좋아요'?'좋아요 수':title==='하트지원'?'개수':'')+'</span><small>'+esc(title)+'</small>',()=>{ui.preview=ui.toneRow=x;preview(true);},'botItem')+
    (paid&&!ui.plus?'':btn(icon('Pencil'),()=>editLine(item),'plain icon','aria-label="'+esc(title)+' 문구 고치기"'))+'</div>';
  }).join('')+'</details>';
}

// 타이머 알림 소리: 봇은 miscSettings.timerAlarmAudioData·timerAlarmFileName·timerAlarmVolume 에 둔다.
// audio() 는 audioData·fileName·volume 칸을 쓰므로 같은 저장 칸으로 이어 준다.
// 빼기는 봇과 같이 빈 글자로 남긴다(봇 core-editor.js 도 소리를 빼면 '' 로 저장한다).
const alarmKeys={audioData:'timerAlarmAudioData',fileName:'timerAlarmFileName',volume:'timerAlarmVolume'};
function alarm(s){
 return new Proxy(s,{
  get:(t,k)=>t[alarmKeys[k]??k],
  set:(t,k,v)=>{t[alarmKeys[k]??k]=v;return true;},
  deleteProperty:(t,k)=>{if(alarmKeys[k])t[alarmKeys[k]]='';else delete t[k];return true;}
 });
}
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
// 메모·디데이 목록(봇 misc-editor.js 의 표와 같은 값). 빈 줄은 입력할 때 저장한다.
function rowsOf(kit,s,g,k){
 const {field,btn,remove,change,draw}=kit,list=s[k];
 const memo=k==='memos';
 return '<h3>'+(memo?'메모 목록':'디데이 목록')+'</h3>'+(list.length?'':'<small>'+(memo?'적어 둔 메모가 없어요.':'더한 디데이가 없어요.')+'</small>')+
  list.map((row,i)=>'<div class="botNamed">'+(memo?'':field('디데이 날짜 '+(i+1),row,'date',g,{type:'date'}))+
   field((memo?'메모 ':'디데이 내용 ')+(i+1),row,'content',g,{maxlength:memo?2000:300})+remove(memo?'메모 빼기':'디데이 빼기',()=>change(g,()=>list.splice(i,1)))+'</div>').join('')+
  (list.length>=(memo?1000:500)?'<small>더 넣을 수 없어요.</small>':btn(kit.icon('Plus')+(memo?' 메모 추가':' 디데이 추가'),()=>{list.push(memo?{content:''}:{date:today(),content:''});draw();},'plain'));
}
const miscHints={
 timer:'DJ·매니저가 ‘명령어 분 내용’으로 맞춰요. 예: !타이머 3 상담 끝',
 dday:'DJ·매니저가 ‘명령어 날짜 내용’으로 더해요. 예: !디데이 2026-12-25 크리스마스 방송',
 pick:'DJ·매니저만 써요. 지금 방에 있는 청취자 가운데 한 명을 뽑아요.',
 memo:'메모 보기·더하기·지우기는 DJ·매니저만 할 수 있어요.'
};
export function misc(kit){
 const {cfg,field,ui,go,change,btn,icon,message,chips,audio}=kit;
 const g='miscSettings',s=cfg[g],k=ui.sub||'dice';
 const labels={dice:'주사위',timer:'타이머',dday:'디데이',pick:'청취자 추첨',memo:'메모'};
 s.enabled??=true;
 // 예전 메모는 글자만 들어 있다(봇 core-editor.js 와 같은 모양으로 읽는다).
 if(!Array.isArray(s.memos))s.memos=[];
 if(s.memos.some(r=>typeof r!=='object'||r?.content===undefined))s.memos=s.memos.map(r=>typeof r==='string'?{content:r}:{...r,content:r?.content??r?.text??''});
 s.ddays=Array.isArray(s.ddays)?s.ddays:[];
 ui.preview={
  get trigger(){return s[k+'Cmd'];},
  get builtin(){return this.trigger||undefined;},
  get diceDraft(){return k==='dice'?s.diceMsg:undefined;}
 };
 ui.rail='<section class="botMenu botCommands botMisc"><h2>기타 기능</h2><div>'+Object.entries(labels).map(([id,label])=>
  btn(icon(id==='memo'?'NotebookPen':id==='pick'?'Users':'Clock')+'<span class="grow"><span class="between"><b>'+label+
   '</b>'+(s.enabled?'':'<small>꺼짐</small>')+'</span><small class="cut">'+chips(s[id+'Msg']||s[id+'SetMsg']||s[id+'Cmd'])+'</small></span>',
   ()=>go('misc',id),'botItem','data-tab="'+id+'" aria-current="'+(id===k)+'"')).join('')+'</div></section>';
 const flags=[false,true].map(v=>btn(v?'쓰기':'안 쓰기',()=>change(g,()=>{s.enabled=v;}),'','aria-pressed="'+(s.enabled===v)+'"')).join('');
 return '<div class="between"><h2>'+labels[k]+(k==='pick'?' '+plus:'')+'</h2><div class="botFlags" role="group" aria-label="기타 명령 사용">'+flags+'</div></div>'+
  (miscHints[k]?'<small>'+miscHints[k]+'</small>':'')+
  Object.keys(s).filter(id=>id.startsWith(k)&&/(Cmd|Msg)$/.test(id)).map(id=>{
   if(id.endsWith('Msg')&&id!=='timerAlertMsg')return message(s,g,id);
   return field(({memoDelCmd:'메모 삭제',memoResetCmd:'메모 초기화',timerAlertMsg:'알림 문구'})[id]||'채팅에 이렇게 치면',s,id,g);
  }).join('')+
  (k==='timer'?'<h3>시간이 됐을 때 알림 소리</h3>'+audio(alarm(s),g):'')+
  (k==='dday'?rowsOf(kit,s,g,'ddays'):'')+
  (k==='memo'?rowsOf(kit,s,g,'memos'):'');
}

const starts={join:'입장',gift:'후원',message:'채팅',like:'좋아요',follow:'팔로우',timer:'시간',sticker:'스티커',manual:'직접 실행'};
const steps={chat:'채팅',sound:'효과음',lotto:'복권',roulette:'룰렛권',board:'상황판 알림',...actions};
// 봇이 스푼 공식 연결로 할 수 없는 자동화 단계와 조건은 지우지 않고 한 줄로 알려요
const restStep=a=>!has.air&&spoonRests(a)?'<p class="botRest">이 단계부터는 봇에서는 쉬어요.</p>':'';
const restStart=w=>!has.air&&w.role==='fan'?'<p class="botRest">봇에서는 이번 방송에 팔로우한 분에게만 해요.</p>':'';
export function flows(kit){
 const {btn,bar,ui,cfg,change,field,sw,go,draw,remove,audio,valid,icon}=kit;
 const g='flowSettings',s=cfg[g],rows=s.rules;
 const edit=(r,i=rows.length)=>{
  ui.index=i;ui.draft={id:crypto.randomUUID(),on:true,...structuredClone(r)};draw();
 };
 const view=body=>wide(kit,{mine:'내 자동화',records:'최근 기록',old:'기존 반응'},ui.sub||'mine',body);
 if(ui.sub==='records')return view('<section class="botStack">'+(fetchList(kit,'records','reaction-log')||ui.records.rows.map(x=>'<section class="botList">'+esc(x.text)+'<p>'+esc((x.steps||[]).map(y=>y.title+' '+y.result).join('\n'))+'</p></section>').join('')||'<small>아직 반응 기록이 없어요.</small>')+'</section>');
 if(ui.sub==='old')return view('<section class="botStack">'+btn('인사',()=>go('greet'))+btn('후원 감사',()=>go('gift'))+btn('내 명령어',()=>go('commands'))+btn('예약 메시지',()=>go('repeat'))+'</section>');
 const line=ui.line??={text:''};
 const create=()=>edit({when:{type:'timer',interval:300},do:[{type:'chat',text:''}]});
 const sidebar='<section class="botMenu"><div class="between"><h2>자동화</h2><small>'+rows.length+'개</small></div>'+search('자동화 검색')+
  '<div>'+rows.map((x,i)=>btn(icon('Flow')+'<span class="grow">'+esc(x.title||starts[x.when.type])+'<small>'+starts[x.when.type]+' → '+x.do.map(a=>esc(steps[a.type])).join(' → ')+'</small></span>'+(x.on!==false?'':'<small>꺼짐</small>'),()=>{ui.index=i;ui.draft=null;draw();},'botItem botList','data-filter aria-current="'+(ui.index===i)+'"')).join('')+'</div>'+
  sw('자동화',s,'enabled',g)+btn(icon('Plus')+'자동화 만들기',create,'primary')+'</section>';
 const starters='<details><summary>말로 만들기</summary>'+field('할 일',line,'text')+btn('만들기',()=>{const rule=fromLine(line.text);if(rule?.when)edit(rule);else notify('시작 조건을 확인해 주세요.');})+'</details>'+
  '<details><summary>틀로 시작하기</summary>'+recipes().map(x=>btn(esc(x.title),()=>edit(x))).join('')+'</details>';
 const r=ui.draft||rows[ui.index];
 const cols=(middle,right='')=>view('<div class="botGrid botFlows">'+sidebar+'<section class="botEdit">'+middle+'</section><section class="botChat">'+right+'</section></div>');
 if(!r)return cols(starters,'<h2>시험해 보기</h2><div class="botBubble">아직 자동화가 없어요.</div>');
 const sample=ui.flowSample??={count:1,chat:''};
 const test='<h2>시험해 보기</h2>'+(['gift','sticker'].includes(r.when.type)?field('후원 스푼',sample,'count',null,number(1,100000000)):r.when.type==='message'?field('채팅',sample,'chat'):'')+
  '<div class="botBubble" id="botResult" aria-live="polite">'+r.do.map(a=>'<p>'+esc(steps[a.type])+'</p>').join('')+'</div>'+
  btn(icon('Play')+'시험해 보기',el=>check(el,false),'primary')+'<small>방송에는 나가지 않아요.</small>';
 const select=(name,choices,selected,fn)=>'<label class="botField">'+name+'<select '+kit.bind(el=>{fn(el.value);draw();})+'>'+Object.entries(choices).map(([k,n])=>'<option value="'+k+'" '+(k===selected?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
 const begin=(w,i)=>{
  const pick=type=>{const next={type,...({timer:{interval:300},gift:{minSpoons:1},message:{text:''}})[type]};if(i)r.also[i-1]=next;else r.when=next;};
  const book=w.type==='sticker'?fetchList(kit,'book','f/sticker/book'):'';
  const all=ui.book?.catalog?.categories.flatMap(c=>c.stickers)||[];
  return select('시작',starts,w.type,pick)+(w.type==='sticker'?(book||select('스티커',{'':'고르기',...Object.fromEntries(all.map((x,j)=>['s'+j,esc(x.label)]))},w.code?'s'+all.findIndex(x=>x.code===w.code):'',j=>{
   const x=j&&all[j.slice(1)];if(x)Object.assign(w,{code:x.code,title:x.label,price:x.price});
   else{delete w.code;delete w.title;delete w.price;}
  })): '')+startFields(w,i,esc,has.air)+restStart(w)+(i?btn('시작 빼기',()=>{r.also.splice(i-1,1);draw();}):'');
 };
 const action=type=>({type,...structuredClone(actionDefaults[type]||{}),...(['lotto','roulette'].includes(type)?{amount:1}:{})});
 const block=(a,i)=>'<section class="botList">'+select('동작',steps,a.type,k=>r.do[i]=action(k))+
  (a.type==='sound'?audio(a):['lotto','roulette'].includes(a.type)?field('수량',a,'amount',null,number(1,100)):['chat','board'].includes(a.type)?field('보낼 글',a,'text'):stepFields(a,i,esc,has.air)+restStep(a))+
  '<div class="botWrap">'+(i?btn('위로',()=>{r.do.splice(i-1,0,...r.do.splice(i,1));draw();}):'')+btn('복사',()=>{r.do.splice(i,0,structuredClone(a));draw();})+btn('빼기',()=>{r.do.splice(i,1);draw();})+'</div></section>';
 const check=async(el,save)=>{
  if(!r.do.length)return notify('동작을 골라 주세요.');
  if([r.when,...r.also||[]].some(w=>['timer','manual'].includes(w.type))&&r.do.some(a=>['lotto','roulette'].includes(a.type)))
   return notify('수동 실행과 예약에는 지급 대상이 없어요. 청취자가 있는 시작 조건을 골라 주세요.');
  el.disabled=true;
  try{
   const result=await api('/api/bot/f/flows/try',{rule:r,enabled:s.enabled,sample:{...sample,nickname:ui.person?.nickname||'청취자',tag:engineTag(ui.person)}});
   if(!valid())return;
   if(save)change(g,()=>{rows[ui.index]=r;ui.draft=null;});
   else{$('#botResult').innerText=result.steps.map(x=>x.title+' '+x.result).join('\n');}
  }finally{el.disabled=false;}
 };
 if(!ui.draft){
  const summary='<div class="between"><h2>'+esc(r.title||starts[r.when.type])+'</h2>'+sw('쓰기',r,'on',g)+'</div>'+
   '<h3>어떤 일이 생기면</h3>'+[r.when,...r.also||[]].map(w=>'<div class="botList">'+starts[w.type]+' '+esc(w.at||w.text||w.title||(w.interval?w.interval+'초':''))+restStart(w)+'</div>').join('')+
   '<h3>이렇게 해요</h3>'+r.do.map((a,i)=>'<section class="botList">'+(i+1)+'　'+esc(steps[a.type])+'<p>'+esc(a.text||a.fileName)+'</p>'+restStep(a)+'</section>').join('')+
   '<div class="botWrap">'+btn('고치기',()=>edit(r,ui.index))+btn('복사',()=>edit({...r,id:crypto.randomUUID()}))+
   remove('지우기',()=>change(g,()=>{rows.splice(ui.index,1);ui.index=0;}))+
   ([r.when,...r.also||[]].some(w=>w.type==='manual')?btn('실행',async el=>{
     el.disabled=true;
     try{const done=await api('/api/bot/f/flows/run',{id:r.id});if(valid())notify(done.skipped?'하지 않았어요. '+done.reason:'실행했어요.');}
     finally{el.disabled=false;}
    }):'')+'</div>';
  return cols(summary+starters,test);
 }
 return cols(field('자동화 이름',r,'title')+[r.when,...r.also||[]].map(begin).join('')+btn('시작 추가',()=>{(r.also??=[]).push({type:'join'});draw();})+
  field('쉬는 시간 (초)',r,'cooldownSec',null,number(0,86400))+r.do.map(block).join('')+btn(icon('Plus')+'동작 추가',()=>{r.do.push(action('chat'));draw();})+
  '<div class="botWrap">'+btn('취소',()=>go('flows'))+btn('시험해 보기',el=>check(el,false))+btn('저장',el=>check(el,true),'primary')+'</div>',test);
}

function wide(kit,tabs,tab,body){
 const {btn,icon,go,bar,ui}=kit;
 return '<div class="botWide"><div class="row">'+btn('← 봇',()=>go('greet'),'plain','data-back')+bar(tabs,tab,k=>{if(k==='records')ui.records=null;go(ui.page,k);},['entries','effects','join'])+'</div>'+body+'</div>';
}
export function stickers(kit){
 const {ui,cfg,btn,draw,field,change,message,sw,audio,icon,go}=kit;
 const waiting=fetchList(kit,'book','f/sticker/book'),s=cfg.stickerSettings,g='stickerSettings';
 const groups=ui.book?.catalog?.categories.filter(c=>c.stickers.length)||[];
 const group=groups[ui.category]||groups[0];
 const cats='<section><h2>카테고리</h2>'+groups.map((c,i)=>btn(esc(c.title)+'<small>'+c.stickers.length+'</small>',()=>{ui.category=i;ui.index=0;draw();},'botItem','aria-current="'+(group===c)+'"')).join('')+'</section>';
 const x=group?.stickers[ui.index]||group?.stickers[0];
 const art=st=>st.thumb?'<img loading="lazy" alt="" src="/api/live-bot/sticker-thumbnail?code='+encodeURIComponent(st.code)+'">'+icon('Sticker'):icon('Sticker');
 const grid='<section>'+search('이름이나 스푼 수 검색')+'<div class="botTiles">'+(group?.stickers||[]).map((st,i)=>
  btn(art(st)+esc(st.label)+'<small>'+Number(st.price)+'스푼</small>',()=>{ui.index=i;draw();},'botItem','data-filter aria-current="'+(x===st)+'"')).join('')+'</div>'+
  (waiting||(!x?btn('목록 다시 받기',()=>{ui.book=null;draw();}):''))+'</section>';
 let panel='';
 if(x){
  const rule=s.rules.find(r=>r.code===x.code)||{code:x.code,title:x.label,price:x.price,on:true};
  const reward=(k,title,init,content)=>{
   const on=!!rule[k];
   return '<section class="botReward">'+btn(title+'<i></i>',()=>change(g,()=>{
    if(!s.rules.includes(rule))s.rules.push(rule);
    if(on)delete rule[k];else rule[k]=init;
   }),'botSwitch','role="switch" aria-checked="'+on+'"')+(on?content():'')+'</section>';
  };
  const fundings=ui.book.fundings||[];
  const list=cfg.thankSettings.gift;
  const row=list.find(r=>(r.giftSticker===x.code||r.giftSticker===x.label)&&!r.giftQuantity&&!r.giftCombo&&!r.giftSpoons&&!r.tag&&!r.planLevel)||{giftSticker:x.code,text:'',enabled:false};
  // 사용하지 않은 스티커를 둘러보기만 해도 저장 목록이 늘어나지 않게 한다.
  const attach=()=>{if(!list.includes(row))list.push(row);};
  panel='<h2 class="row">'+art(x)+esc(x.label)+' <small>'+Number(x.price)+'스푼</small></h2><h3>받으면 할 일 '+plus+'</h3>'+
   (ui.plus?sw('스티커 보상',s,'enabled',g)+
    (s.rules.includes(rule)?sw('이 스티커',rule,'on',g):'')+
    reward('bankPct','통장 % 더',1,()=>field('%',rule,'bankPct',g,number(1,100)))+
    reward('roulette','룰렛권',{amount:1},()=>field('장',rule.roulette,'amount',g,number(1,1000)))+
    reward('lotto','복권',{amount:1},()=>field('장',rule.lotto,'amount',g,number(1,1000)))+
    reward('direct','펀딩 / 마실',{target:'masil',pct:1,...(fundings.length?{fundingId:fundings[0].id}:{})},()=>
     field('종류',rule.direct,'target',g,{options:{masil:'마실',...(fundings.length?{funding:'펀딩'}:{})},onChange:v=>{if(v==='funding'&&!fundings.some(f=>f.id===rule.direct.fundingId))rule.direct.fundingId=fundings[0].id;},redraw:true})+
     (rule.direct.target==='funding'?field('펀딩',rule.direct,'fundingId',g,{options:Object.fromEntries(fundings.map(f=>[f.id,f.title]))}):'')+field('%',rule.direct,'pct',g,number(1,100)))+
    reward('coupon','쿠폰',{pct:1},()=>field('%',rule.coupon,'pct',g,number(1,100)))+
    '<details '+(list.includes(row)?'open':'')+'><summary>후원 감사 세부 조건</summary>'+
    (list.includes(row)?sw('쓰기',row,'enabled','thankSettings')+message(row,'thankSettings','text',true)+audio(row,'thankSettings'):
      btn('반응 추가',()=>change('thankSettings',()=>{attach();row.enabled=true;})))+'</details>':'')+
    btn('후원 감사 설정',()=>go('gift'));
 }
 return wide(kit,{book:'스티커 앨범'},'book','<div class="botGrid stickerGrid">'+cats+grid+'<section class="botStack">'+panel+'</section></div>');
}
export function effects(kit){
 const {ui,cfg,btn,field,sw,audio,icon,draw,change,go,remove}=kit;
 const tab=ui.sub||'gift',favorites=tab==='stars',shop=['entries','effects'].includes(tab),tts=tab==='tts',s=cfg.soundShopSettings;
 const g=shop?'soundShopSettings':tab==='join'?'autoSettings':'stickerSoundSettings';
 const rows=shop?s[tab]:tab==='join'?cfg.autoSettings.join:cfg.stickerSoundSettings;
 const view=body=>wide(kit,{gift:'효과음',entries:'입장 효과음',stars:'즐겨찾기',effects:'효과음 상점',join:'인사 문구별 소리',tts:'후원 글 읽기'},tab,body);
 if(tts){
  // 후원 글 읽기(12/19 지원 님 "먼치킨 LIVE와 기능 전부 똑같이"): 봇 효과음·TTS 화면(core-editor.js 'tts'·'voice' 탭)과 같은 칸.
  //  시험 재생 · Windows 목소리 확인 · 고급 목소리(Supertonic) 받기 · Azure 키는 봇 화면 도구(tts-ui.js installTtsTools)를 그대로 함께 쓴다.
  //  기본값도 봇 화면과 같다(text·readChat·chatText 는 엔진이 쓰지 않는 예전 값 — app/src/bot/tts.mjs 머리말).
  const k='donationTtsSettings',t=cfg[k];
  for(const [n,v] of Object.entries(TTS_SCREEN_DEFAULTS))t[n]??=v;
  const folds={supertonic:['고급 목소리','Supertonic 3','tts-supertonic'],azure:['Azure 목소리','키가 있어야 해요','tts-azure']};
  kit.mount?.(root=>{
   const box=root.querySelector('.botTts');if(!box)return;
   const bot=(p,body)=>api('/api/bot/'+p,body);
   const tools=installTtsTools({root:box,api:bot,getSettings:()=>structuredClone(cfg[k]),refresh:()=>watch.now(),here:true});
   const watch=watchAudio({api:bot,alive:kit.valid,wanted:()=>Boolean(box.querySelector('#tts-ready')),every:()=>tools.busy()?1000:3000,paint:(d,e)=>tools.paint(d,e)});
   // 고른 목소리(Azure·고급 목소리 칸 안의 data-setting 고르기)는 봇과 같은 donationTtsSettings 에 저장한다.
   box.addEventListener('change',e=>{
    // 목소리 종류를 바꾸면 다시 그리지 않고(보던 자리 그대로) 그 목소리의 칸만 펼친다 — 봇 화면과 같다
    if(e.target.dataset?.key==='provider'){
     for(const d of box.querySelectorAll('details[data-fold]')){const on=d.dataset.fold===e.target.value;if(on)d.open=true;d.querySelector('summary small').textContent=on?'지금 쓰는 목소리':folds[d.dataset.fold][1];}
     return;
    }
    const path=e.target.dataset?.setting||'';if(!path.startsWith(k+'.'))return;
    const name=path.slice(k.length+1),value=e.target.value;
    if(cfg[k][name]!==value)change(k,()=>{cfg[k][name]=value;},false);
   });
  });
  return view('<section class="botStack botTts">'+sw('후원 글 읽기',t,'enabled',k,false)+
   field('시작 스푼',t,'minSpoons',k,number(1,1000000000))+field('음량',t,'volume',k,number(1,100))+field('빠르기',t,'rate',k,number(-5,5))+
   field('채팅 대기 시간 (초)',t,'chatWaitSec',k,number(5,120))+
   '<small>후원한 청취자가 정한 시간 안에 처음 친 채팅(명령어는 빼고)만 그대로 읽어요. 닉네임이나 감사 글은 붙이지 않고, 채팅이 없으면 읽지 않아요. 300자까지 읽어요.</small>'+
   '<div id="tts-tools"></div><h3>목소리</h3>'+
   field('목소리 종류',t,'provider',k,{options:{windows:'Windows 기본 목소리',supertonic:'고급 목소리 (한 번 받기 필요)',azure:'Azure 목소리 (키가 있어야 해요)'}})+
   '<small>고른 목소리를 쓸 수 없으면 Windows 목소리로 읽어요.</small><div id="tts-voice-tools"></div>'+
   Object.entries(folds).map(([id,[title,sub,box]])=>'<details data-fold="'+id+'"'+(t.provider===id?' open':'')+'><summary>'+title+' <small>'+(t.provider===id?'지금 쓰는 목소리':sub)+'</small></summary><div id="'+box+'"></div></details>').join('')+
   '</section>');
 }
 const listed=rows.filter(x=>!favorites||x.favorite);
 const row=ui.draft||listed[ui.index]||listed[0];
 const add=()=>{ui.draft=shop?{id:crypto.randomUUID(),price:1,enabled:true}:{enabled:true,spoonAmount:1,matchMode:'gte'};draw();};
 const list='<section>'+search('효과음 검색')+listed.map((x,i)=>btn(icon('Audio')+'<span class="cut">'+esc(x.name||x.fileName||x.text||'소리 파일 선택')+'</span>'+(x.favorite?icon('Star'):''),()=>{ui.index=i;ui.draft=null;draw();},'botItem','data-filter aria-current="'+(x===row)+'"')).join('')+
  (favorites?'':tab==='join'?btn('인사 설정',()=>go('greet')):btn(icon('Plus')+'효과음 추가',add))+(own?btn('바로 버튼 키 바꾸기',()=>own.quickKeys(),'plain'):'')+'</section>';
 const commit=()=>{
  if(!row.audioData||shop&&(!row.name||tab==='effects'&&!row.cmd))return notify('효과음 설정을 확인해 주세요.');
  change(g,()=>{rows.push(row);ui.index=rows.length-1;ui.draft=null;});
 };
 const drop=()=>{if(!ui.draft&&tab!=='join'){rows.splice(rows.indexOf(row),1);ui.index=0;}};
 const k=ui.draft?null:g;
 const edit=!row?(favorites?'<small>별을 눌러 즐겨찾기에 넣어 주세요.</small>':btn('효과음 추가',add)):
  '<div class="between"><h2>'+esc(row.fileName||row.name||'효과음')+'</h2>'+
   (g==='stickerSoundSettings'&&!ui.draft?btn(icon('Star')+(row.favorite?'즐겨찾는 중':'즐겨찾기'),()=>change(g,()=>row.favorite=!row.favorite),'soft','aria-pressed="'+!!row.favorite+'"'):'')+'</div>'+
  (shop?field('이름',row,'name',k)+field('포인트',row,'price',k,number(1,1000000))+
   (tab==='effects'?field('효과음 명령어',row,'cmd',k)+field('같은 사람 쉬는 시간 (초)',row,'personSec',k,number(0,3600))+field('방 전체 쉬는 시간 (초)',row,'roomSec',k,number(0,600)):''):'')+
  audio(row,k,drop)+(g==='stickerSoundSettings'?'<h3>후원 효과음</h3><small>한 번에 받은 스푼에 맞춰 가장 높은 기준의 소리를 하나만 재생해요.</small>'+
   field('기준 스푼',row,'spoonAmount',k,number(1,100000000))+field('조건',row,'matchMode',k,{options:{gte:'이상',eq:'정확히'}})+btn('후원 감사 설정',()=>go('gift')):'')+
  (ui.draft?btn('저장',commit,'primary'):tab==='join'?'':sw('효과음 쓰기',row,'enabled',g)+(row.audioData?'':remove('지우기',()=>change(g,drop))));
 return view('<div class="botGrid soundGrid">'+list+'<section class="botStack">'+(shop?sw('효과음 상점',s,'enabled',g)+sw(tab==='entries'?'입장 효과음':'효과음',s,tab==='entries'?'entryOn':'effectsOn',g)+field('목록 명령어',s,tab==='entries'?'entryCmd':'listCmd',g)+
   // 봇 효과음 상점(soundshop-ui.js)과 같은 칸: 산 뒤 알림 · 입장 효과음 쉬는 시간과 간격
   (tab==='effects'?sw('산 뒤 채팅으로 알리기',s,'effectNotice',g):
    field('다시 들어왔을 때 쉬는 시간 (초)',s,'entryReentrySec',g,number(0,3600))+field('여럿이 들어올 때 소리 간격 (초)',s,'entryGapSec',g,number(1,30))):'')+edit+(has.voice&&tab==='effects'?voice(kit):'')+'</section></div>');
}
// 청취자 목소리 변조(봇 voice-shop-ui.js · 엔진 features/voice.mjs): 효과음 상점 탭 맨 아래, 저장은 voiceSettings 하나만.
//  범위는 엔진 validateVoice 와 같다(값 1~1,000,000 · 바뀌는 시간 5~600초 · 쉬는 시간 0~3600초).
function voice({cfg,field,sw}){
 const g='voiceSettings',v=cfg[g];
 // 명령어를 치는 동안 다시 그리지 않고(커서 유지) 아래 안내 글만 바꾼다
 const hint=()=>{const c=esc(v.cmd||'!변조');return '메뉴판에서 번호로 사고, !로봇처럼 답하면 바뀌어요.<br>'+c+' 로 목소리 목록을, '+c+' 로봇 으로 바로 살 수도 있어요.';};
 const keep=()=>{const h=document.querySelector('.botVoice [data-voice-hint]');if(h)h.innerHTML=hint();};
 return '<section class="botStack botVoice"><h3>청취자 목소리 변조 '+plus+'</h3>'+
  '<small>청취자가 통장 스푼을 내면 DJ 목소리를 정한 시간 동안 바꿔요.<br>송출이 "하나로 받기"면 바뀌지 않고 스푼을 돌려줘요.</small>'+
  sw('목소리 변조',v,'enabled',g,false)+
  field('값 (통장 스푼)',v,'price',g,number(1,1000000))+
  field('바뀌는 시간 (초)',v,'seconds',g,number(5,600))+
  field('쉬는 시간 (초)',v,'cooldownSec',g,number(0,3600))+
  field('목록 명령어',v,'cmd',g,{maxlength:20,onChange:keep})+
  '<small data-voice-hint>'+hint()+'</small></section>';
}
// 설정을 쓰는 도중에 방송 상태가 바뀌어도 입력과 커서는 유지해요.
export function board({btn,go,field,bind,change,cfg,mount,valid}){
 const group='boardSettings',c=cfg[group];
 const lines=(k,name)=>'<label class="botField">'+name+'<textarea data-key="'+k+'" rows="4"'+
  bind(el=>change(group,()=>{c[k]=el.value.split('\n').map(v=>v.trim()).filter(Boolean);},false))+'>'+esc(c[k].join('\n'))+'</textarea></label>';
 mount(root=>{
  const status=$('[data-board-live]',root);
  let request=0;
  const action=(op,id,t)=>'<button class="soft" data-do="'+op+'" data-id="'+esc(id)+'">'+t+'</button>';
  const row=(title,items,html)=>'<h3>'+title+' · '+items.length+'</h3>'+items.map(x=>'<div class="row"><b>'+esc(x.nickname)+'</b>'+html(x)+'</div>').join('');
  async function update(){
   const stamp=++request;
   try{
    const {features,cards={}}=await api('/api/bot/board');
    if(!valid()||stamp!==request)return;
    const b=features.board||{};
    const html='<div class="between"><h2>'+esc(b.live?.title||'방송 대기 중')+'</h2>'+action('reload','','새로고침')+'</div>'+
     (b.countOnly?'<p>켜 둔 봇 답장이 없어서 숫자만 세고 있어요.<br>입장 인사·질문·후원 감사 목록은 답장을 하나라도 켜면 모여요.</p>':'')+
     cells(b.layout,{nums:'<p>청취자 '+(b.listeners?.now||0)+'명 · 하트 '+(b.totals?.hearts||0)+' · 스푼 '+(b.totals?.spoon||0)+'</p>',
     joins:row('입장 인사',b.joins||[],x=>action('greeted',x.id,x.greeted?'표시 취소':'인사함')+(!x.botGreeted&&b.greet?.available?action('greet',x.id,'봇 인사'):'')),
     miss:has.mobile?null:row('놓친 질문',b.questions||[],x=>'<span>'+esc(x.text)+'</span>'+action('answered',x.id,'답함')+action('dismiss',x.id,'숨기기')),
     thanks:row('후원 감사',features.thanks?.rows||[],x=>esc(x.amountText)+action('suggest',x.key,'문구 보기')+action(x.thanked?'uncheck':'check',x.key,x.thanked?'표시 취소':'감사함')),
     notices:'<h3>기다리는 일</h3><p>'+(has.mobile?'':'답하지 않은 질문 '+(b.questionCount||0)+'개 · ')+'감사 대기 '+(features.thanks?.rows||[]).filter(x=>!x.thanked).length+'건</p>'
    },cards);
    if(status.dataset.last!==html){status.innerHTML=html;status.dataset.last=html;}
    status.greeted=new Set(b.joins?.filter(x=>x.greeted).map(x=>x.id));
   }catch(e){if(valid())status.textContent=e.message;}
  }
  status.onclick=async e=>{
   const el=e.target.closest('[data-do]');if(!el||!valid())return;
   el.disabled=true;
   const {do:op,id}=el.dataset;
   try{
    if(['scene','card','layout'].includes(op))await boardAction(el,valid,update);
    else if(op==='suggest'){const r=await api('/api/bot/f/thanks/suggest',{key:id});if(valid())dialog('감사 문구',r.lines.map(t=>'<p>'+esc(t)+'</p>').join(''));}
    else if(['check','uncheck'].includes(op))await api('/api/bot/f/thanks/'+op,{key:id});
    else if(op!=='reload')await api('/api/bot/f/board/action',{action:op,id,on:!status.greeted.has(id)});
    if(valid())await update();
   }catch(err){notify(err.message);}finally{el.disabled=false;}
  };
  async function tick(){if(!valid())return;await update();if(valid())setTimeout(tick,4000);}
  void tick();
 });
 return '<div class="botWide"><div class="row">'+btn('← 봇',()=>go('greet'),'plain','data-back')+'</div><section class="muBoard">'+
  '<div class="botStack" data-board-live>방송을 확인하고 있어요.</div><div class="botStack"><h2>상황판 설정</h2>'+
  field('봇 인사 문구',c,'greetText',group,{maxlength:200})+field('1분에 보낼 인사 (0은 끄기)',c,'greetPerMin',group,{min:0,max:3})+
  lines('questionWords','질문으로 볼 말 · 한 줄에 하나씩')+lines('thankTemplates','감사 문구 · 한 줄에 하나씩')+'</div></section></div>';
}
