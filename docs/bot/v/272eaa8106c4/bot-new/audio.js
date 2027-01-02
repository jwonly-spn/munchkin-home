import {btn,esc,icon} from './ui.js';
import {createSoundEditor} from './sound.js';
import {badge} from '../plan-ui.js';
import {readPads,savePads,padMarkup,padWave} from './pads.js';

// 원본 소리와 반응별 자르기·음량을 한 쌍으로 보여 준다. 보관함용 사본을 따로 저장하지 않는다.
export function savedSounds(settings){
 const rows=[];
 for(const [key,title] of Object.entries({autoSettings:'인사·반복',thankSettings:'감사',greetingRules:'지정 인사',joinMsgs:'지정 입장',leaveMsgs:'지정 퇴장',stickerSoundSettings:'후원 효과음',hotkeys:'내 명령어'})){
  function collect(x){
   if(!x||typeof x!=='object')return;
   if(x.audioData)rows.push({title,row:x});
   else for(const child of Object.values(x))collect(child);
  }
  collect(settings[key]);
 }
 return rows;
}
export async function audio(ctx){
 const {frame,form,links,key,kind,render,host,navigate,api,isCurrent,toast,$,watch,stops}=ctx;
 const part=key==='quickdeck'?'quickdeck':kind||'fx';
 const items=[['quickdeck','효과음판'],['library','내 소리 보관함'],['fx','후원 효과음'],['tts','후원 읽어 주기'],['voice','목소리'],['soundshop','효과음 상점','PLUS']];
 if(key==='quickdeck'||part==='library'){
  const library=part==='library';
  frame('<div class="between"><h2>'+(library?'내 소리 보관함':'효과음판')+'</h2>'+btn('soundshop','효과음 상점'+badge(),'ChevronRight','plain')+'</div>'+
   (library?'<div id="soundFiles"></div>':'<div id="soundPads"></div><label class="row padMaster">전체 크기<input id="master" type="range" min="0" max="100"><b></b></label>')+
   '<div class="padLinks">'+links(items.filter(([a])=>a!==part&&a!=='soundshop').map(x=>x[0]==='library'?['openLibrary',x[1]]:x),part)+'</div>',
   '<div class="between"><h2 id="padTitle"></h2><span class="grow"></span>'+btn('listenPad','미리 듣기','Volume2','plain','disabled')+''+btn('savePad','저장','','primary','disabled')+'</div><p class="padHint">칸을 누르면 편집해요. 저장한 소리는 F1~F8 키를 누르면 이 PC에서 재생돼요.</p><div id="padEdit"></div>'+
   (library?'':'<details class="padActions"><summary>바로 버튼 판 · 오프닝과 클로징</summary><p>소리를 넣은 키는 이 PC에서 바로 버튼 대신 효과음을 재생해요. 없음으로 저장하면 원래 단추를 써요.</p><slot></slot></details>'),'audioGrid');
  const [{settings},defaults,{profile,deck}]=await Promise.all([api('settings'),api('sounds/defaults'),readPads(api)]);
  if(!isCurrent())return;
  const rows=defaults.rows.map(row=>({row,title:'기본 소리'})).concat(savedSounds(settings),
   deck.pads.flatMap((row,i)=>row?.audioData?[{title:'F'+(i+1),row}]:[]));
  let index=0,revision=0;
  const save=$('[data-a=savePad]');
  const change=row=>{
   if(row)deck.pads[index]=row.audioData?row:null;
   revision++;ctx.changed();save.disabled=false;paint();
  };
  const editor=createSoundEditor({root:host,defaults:defaults.rows,draft:settings,kindOf:()=>2,rowOf:()=>deck.pads[index]||{},change,tell:toast,liveNow:()=>!!ctx.shell.room?.liveId});
  stops.push(()=>editor.close());
  $('.uBody').classList.add('editor');
  function paint(){
   $('[data-a=listenPad]').disabled=!deck.pads[index]?.audioData;
   $('#padTitle').textContent='F'+(index+1)+' 편집';
   if(!library){
    $('#soundPads').innerHTML=padMarkup(deck,index);
    for(const pad of $('#soundPads').children){
     const path=pad.querySelector('.padWave path');
     if(!path)continue;
     const row=deck.pads[Number(pad.dataset.a.slice(4))];
     editor.decode(row).then(buffer=>{
      if(path.isConnected)path.setAttribute('d',padWave(buffer,row.audioClip));
     }).catch(()=>{if(path.isConnected)toast('효과음 파일을 읽지 못했어요.');});
    }
   }
   else $('#padSlots').innerHTML=deck.pads.map((_,i)=>btn('pad:'+i,'F'+(i+1),'',i===index?'selected':'','aria-pressed="'+(i===index)+'"')).join('');
  }
  function open(){
   editor.reset();
   $('#padEdit').innerHTML=(library?'<div id="padSlots" class="choices"></div>':'')+editor.open();
   paint();editor.syncAudio();
  }
  if(library){
   $('#soundFiles').innerHTML=rows.map(({row,title},i)=>'<div class="row uRow"><div class="grow"><b>'+esc(row.fileName||'내 소리')+'</b><small>'+title+' · '+esc(row.volume??100)+'%</small></div>'+btn('play:'+i,'듣기','Play','plain')+btn('assign:'+i,'넣기','Plus','plain')+'</div>').join('')+btn('thanks','후원 소리 편집','PencilLine','plain');
  }else{
   const range=$('#master'),label=range.nextElementSibling;
   range.value=deck.master;label.textContent=deck.master+'%';
   range.oninput=()=>{deck.master=Number(range.value);label.textContent=deck.master+'%';revision++;ctx.changed();save.disabled=false;};
   const more=$('.padActions');let loaded=false;
   more.ontoggle=async()=>{
    if(!more.open||loaded||!isCurrent())return;
    loaded=true;
    try{await render();}catch(e){loaded=false;toast(e.message);}
   };
  }
  open();
  return async a=>{
   if(a==='listenPad'){
    const pad=deck.pads[index];
    if(pad?.audioData&&!editor.recording())void editor.preview({...pad,volume:(pad.volume??15)*deck.master/100});
   }else if(a==='savePad'){
    if(editor.recording()){toast('녹음을 마치고 저장해 주세요.');return true;}
    const rev=revision;save.disabled=true;host.host.dataset.botSaving='';host.host.inert=true;
    try{await savePads(profile,deck);}
    catch(e){save.disabled=false;throw e;}
    finally{delete host.host.dataset.botSaving;host.host.inert=false;}
    if(isCurrent()&&rev===revision){ctx.setClean();toast('효과음판을 저장했어요.');}
   }else if(a.startsWith('pad:')||a.startsWith('assign:')){
    if(editor.recording()){toast('녹음을 먼저 마쳐 주세요.');return true;}
    const [op,n]=a.split(':');
    if(op==='pad')index=Number(n);
    else{
     const {audioData,fileName,volume,audioClip}=rows[n].row;
     change({audioData,fileName,volume,audioClip});
    }
    open();
    if(op==='pad'){
     $('[data-a="'+a+'"]').focus({preventScroll:true});
     // 칸을 고를 때는 편집만 해요. 소리는 미리 듣기나 F키를 눌러야 나요.
    }
   }else if(a.startsWith('play:')){window.dispatchEvent(new Event('bot-clip-stop'));void editor.preview(rows[+a.slice(5)].row);}
   else if(['openLibrary','fx','tts','voice'].includes(a))void navigate('sound',{kind:a==='openLibrary'?'library':a});
   else if(editor.action(a))return true;
   else return false;
   return true;
  };
 }
 frame(links(items,part),'<slot></slot>','soundGrid');
 if(!await render())return;
 const tab=a=>form.querySelector('[data-tab="'+a+'"]');
 if(['tts','voice'].includes(part))tab(part)?.click();
 watch(form,()=>{
  const current=form.querySelector('[data-tab].active')?.dataset.tab;
  for(const b of $('.uRail').querySelectorAll('button')){
   const on=b.dataset.a===current;
   b.classList.toggle('accent',on);b.classList.toggle('soft',on);b.setAttribute('aria-pressed',String(on));
  }
 });
 return a=>{
  if(a==='library')void navigate('sound',{kind:a});
  else if(['fx','tts','voice'].includes(a))tab(a)?.click();
  else return false;
  return true;
 };
}
