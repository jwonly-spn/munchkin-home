import {look} from '../look-name.js';
import {enterKey} from '../../calm-ui.js';
import {KEY_ACTIONS,keyOf} from '../../keymap.js';
import {api,request} from '../api.js';
import {$,ask,dialog,esc,notify,select,toggle} from './common.js';
import {readEase,saveEase,preferences,patchPrefs} from './ease-store.js';

const taken=key=>key&&KEY_ACTIONS.some(a=>keyOf(a.id)===key);
const liveInput=s=>s.broadcast?.mode!=='livecall'&&s.inputMixer?.settings?.mode==='split';
export function mutedReminder(m,previous=0){
 return m?.active&&!m.micMissing&&(m.settings?.micMuted||m.micQuiet)&&!m.pressMuted&&m.micPeak>=0.04?previous+1:0;
}
export function returnPlan(saved,current){
 return {restoreNotice:saved.published&&saved.message===current.notice,restoreMic:!saved.muted};
}
const activeAway=ctx=>{
 const item=readEase(ctx,'away',null);
 return item?.id&&item.id===ctx.state?.broadcast?.liveId?item:null;
};
const splitMessage='일반 방송에서 마이크와 PC 소리를 따로 받으면 쓸 수 있어요.';
export function voiceOptions(ctx,focus){
 const p=preferences(ctx),state=ctx.state;
 const box=dialog('마이크와 자리 비움',`
  <p class="easeHint">마이크를 따로 받으면 음악을 계속 틀면서 목소리만 끌 수 있어요.</p>
  ${toggle('warnMuted','마이크를 끄고 말할 때 나에게 알리기',p.warnMuted)}
  ${toggle('lockMic','고른 마이크만 사용',state.inputMixer.settings.lockMic)}
  <small>연결이 끊겨도 다른 마이크로 바꾸지 않아요. 이름이 같은 장치는 구별하기 어려워요.</small>
  ${select('holdKey','누르는 동안 마이크 끄기',[['','사용 안 함'],['F9','F9'],['F10','F10']])}
  <small>${look.name} 창에서 키를 놓으면 원래대로 돌아와요. 다른 창으로 옮기면 음소거가 유지돼요. 믹서에서 ‘잠깐 끄기 해제’를 눌러 주세요.</small>
  ${toggle('awayPost','자리를 비울 때 공지 바꾸기',p.awayPost)}
  <label>자리 비움 공지<input id="awayText" maxlength="100" value="${esc(p.awayText)}"></label>
  ${select('takeSeconds','미리 듣는 시간',[['3','3초'],['5','5초'],['10','10초']])}
  <div class="buttons row"><button class="primary" id="voiceSave">저장</button></div>`,'easeBox');
 $('#holdKey',box).value=p.holdKey;$('#takeSeconds',box).value=p.takeSeconds;
 const text=$('#awayText',box),post=$('#awayPost',box);
 post.onchange=()=>text.disabled=!post.checked;post.onchange();
 const key={8:'warnMuted',9:'awayPost',11:'lockMic',13:'takeSeconds',23:'holdKey'}[focus];
 if(key)$('#'+key,box).focus();
 $('#voiceSave',box).onclick=async e=>{
   const button=e.currentTarget;
   if(taken($('#holdKey',box).value))return notify('이미 쓰는 단축키예요. 다른 키를 골라 주세요.');
   if(post.checked&&!text.value.trim()){text.focus();return notify('자리를 비울 때 보여 줄 말을 적어 주세요.');}
   button.disabled=true;
   try{
     const lockMic=$('#lockMic',box).checked;
     if(lockMic!==!!state.inputMixer.settings.lockMic)await api('/api/input-mixer',{lockMic});
     patchPrefs(ctx,{warnMuted:$('#warnMuted',box).checked,holdKey:$('#holdKey',box).value,awayPost:post.checked,awayText:text.value.trim(),takeSeconds:+$('#takeSeconds',box).value});
     box.close();notify('마이크 설정을 저장했어요.');await ctx.refresh();
   }catch(err){button.disabled=false;notify(err.message);}
 };
 return box;
}

export function listen(ctx,draft,lock){
 const secs=preferences(ctx).takeSeconds;
 const box=dialog('방송 소리 미리 듣기',`
   <p>목소리와 지금 내보낼 PC 소리를 함께 확인해요. 실제 방송은 시작하지 않아요.</p>
   <p class="easeHint">음악이나 효과음을 들으려면 선택한 소리에서 재생해 주세요. 창을 닫으면 녹음은 사라져요.</p>
   ${select('seconds','길이',[['3','3초'],['5','5초'],['10','10초']])}
   <p role="status"></p><audio controls hidden></audio>
   <div class="buttons row"><button class="primary" id="sampleGo">녹음 시작</button></div>`,'easeBox');
 const length=$('#seconds',box),note=$('[role=status]',box),start=$('#sampleGo',box),player=$('audio',box);
 length.value=secs;
 let url,abort,timer;
 const clear=()=>{clearInterval(timer);player.pause();player.removeAttribute('src');player.hidden=true;if(url)URL.revokeObjectURL(url);url=null;};
 box.addEventListener('close',()=>{abort?.abort();clear();},{once:true});
 start.onclick=async()=>{
   if(!draft.device){note.textContent='먼저 마이크를 골라 주세요.';return;}
   clear();start.disabled=length.disabled=true;lock(true);
   try{
     if(!liveInput(ctx.current().state)){
       if(draft.mode===1)throw Error('라콜은 스푼에서 소리를 보내요. 일반 방송에서 확인해 주세요.');
       if(!await ask('소리를 따로 받을까요?','마이크와 PC 소리를 따로 받기로 바꿔야 함께 녹음할 수 있어요.','바꾸고 녹음'))return;
       await api('/api/input-mixer',{mode:'split'});
       await ctx.refresh();
     }
     if(!box.open||!ctx.active())return;
     const previewSeconds=+length.value;
     patchPrefs(ctx,{takeSeconds:previewSeconds});
     abort=new AbortController();
     let left=previewSeconds;
     note.textContent='마이크를 여는 중이에요. 준비되면 말해 주세요.';
     let started=false;
     timer=setInterval(()=>{
       if(!started&&!ctx.current().state.inputMixer.active)return;
       started=true;note.textContent=left>0?'지금 말해 보세요. 약 '+left--+'초 남았어요.':'소리를 담고 있어요.';
     },1000);
     const blob=await request('/api/input-check',{method:'POST',headers:{'Content-Type':'application/json'},signal:abort.signal,body:JSON.stringify({device:draft.device,previewSeconds})},true);
     if(!box.open||!ctx.active())return;
     if(blob.type!=='audio/wav')throw Error('소리를 담지 못했어요. 한 번 더 눌러 주세요.');
     url=URL.createObjectURL(blob);player.src=url;player.hidden=false;
     note.textContent='재생을 눌러 목소리와 음악 크기를 확인해 보세요.';
     start.textContent='다시 녹음';
   }catch(e){if(box.open)note.textContent=e.message;}
   finally{clearInterval(timer);start.disabled=length.disabled=false;lock(false);if(ctx.active())void ctx.refresh().catch(()=>{});}
 };
 return box;
}

let pending=false;
async function toggleAway(ctx){
 if(pending)return;
 const {broadcast:b,inputMixer:m}=ctx.state;
 if(!liveInput(ctx.state)||!m.active||b.state!=='streaming')return notify(splitMessage);
 const id=b.liveId,existing=activeAway(ctx),prefs=preferences(ctx);
 const ensure=async()=>{
   const now=await api('/api/status');
   if(now.broadcast.liveId!==id||now.broadcast.state!=='streaming'||!liveInput(now))throw Error('방송이 바뀌었어요.');
   return now;
 };
 pending=true;
 try{
   const now=await ensure();
   if(!existing){
     const save={id,muted:now.inputMixer.settings.micMuted,notice:ctx.pinNotice?.original(now.broadcast.notice??'')??now.broadcast.notice??'',published:false,message:prefs.awayText};
     saveEase(ctx,'away',save);
     try{await api('/api/input-mixer',{forLive:id,requireSplit:true,micMuted:true});}
     catch(error){saveEase(ctx,'away',null);throw error;}
     if(prefs.awayPost&&save.message){
       try{await api('/api/notice',{liveId:id,notice:save.message});saveEase(ctx,'away',{...save,published:true});}
       catch{notify('마이크를 껐어요. 자리 비움 공지는 확인해 주세요.');return;}
     }
     notify('자리를 비웠어요. 마이크를 껐어요.');
   }else{
     const restore=returnPlan(existing,now.broadcast);
     // 자리 비움 공지 위에 핀볼 룰렛 링크 공지가 올라가 있으면, 링크를 내린 뒤 자리 비움 전의 글로 돌아가게 한다.
     if(existing.published)ctx.pinNotice?.replaceUnder(now.broadcast.notice??'',existing.message,existing.notice);
     if(restore.restoreNotice)await api('/api/notice',{liveId:id,notice:existing.notice});
     const muted=!restore.restoreMic;
     if(muted!==now.inputMixer.settings.micMuted)
       await api('/api/input-mixer',{forLive:id,requireSplit:true,micMuted:muted});
     const mixer=(await ensure()).inputMixer;
     saveEase(ctx,'away',null);
     notify(!mixer.active||mixer.micMissing?'돌아왔어요. 마이크 연결을 확인해 주세요.':
       mixer.settings.micMuted||mixer.micQuiet||mixer.pressMuted||mixer.settings.micVolume===0?
         '돌아왔어요. 마이크가 음소거 상태예요.':'돌아왔어요. 마이크가 켜져 있어요.');
   }
 }catch(err){notify(err.message);}
 finally{pending=false;await ctx.refresh().catch(()=>{});}
}

export function mountCare(ctx){
 const mixer=$('#mixer',ctx.root),id=ctx.state.broadcast.liveId;
 mixer.querySelector('h2').insertAdjacentHTML('afterend','<div class="row careTools"><button class="soft" id="awayNow">자리 비움</button><button class="soft" id="pressMute">꾹 눌러 끄기</button><button class="plain" id="voiceOptions">마이크 설정</button></div>');
 const away=$('#awayNow',mixer),press=$('#pressMute',mixer);
 away.onclick=()=>toggleAway(ctx.current());
 $('#voiceOptions',mixer).onclick=()=>voiceOptions(ctx.current());
 const keys=new Set();
 let held=false,pointer=null,unlockPointer=null,latched=!!ctx.state.inputMixer.pressMuted,queue=Promise.resolve();
 function change(on,force=false){
   if(held===on&&!force)return;
   held=on;press.classList.toggle('active',on);
   queue=queue.then(async()=>{
     if(on&&!held)return;
     await api('/api/input-mixer',{liveId:id,pressMute:on});
     if(ctx.active())await ctx.refresh();
   }).catch(e=>{if(ctx.active())notify(e.message);});
 }
 function start(e){
   if(pointer!==null||!liveInput(ctx.current().state)||e.button!==0)return;
   if(latched){unlockPointer=e.pointerId;return;}
   e.preventDefault();press.setPointerCapture(e.pointerId);pointer=e.pointerId;change(true);
 }
 // 다른 창으로 옮기면 키를 놓은 시점을 알 수 없다. 늦게 온 해제 신호로 마이크를 켜지 않는다.
 function keepMuted(){
   unlockPointer=null;
   if(!held)return;
   keys.clear();pointer=null;latched=true;
   press.textContent='잠깐 끄기 해제';
 }
 press.onpointerdown=start;
 press.onpointerup=e=>{
   if(pointer!==e.pointerId)return;
   pointer=null;if(!keys.size)change(false);
 };
 press.onlostpointercapture=e=>{if(pointer===e.pointerId)keepMuted();};
 press.onpointercancel=e=>{unlockPointer=null;press.onlostpointercapture(e);};
 press.onclick=e=>{
   // 전환 직전 눌렀던 버튼의 늦은 click은 무시한다. 새로 누르거나 키보드로 실행해야 한다.
   const deliberate=!e?.detail||unlockPointer!==null&&(e.pointerId==null||e.pointerId===unlockPointer);
   unlockPointer=null;
   if((latched&&deliberate)||(!latched&&!held&&ctx.current().state.inputMixer.pressMuted&&!e?.detail)){
     latched=false;change(false,true);
   }
 };
 function down(e){
   if(e.repeat&&(keys.has(e.key)||latched&&e.target===press)){e.preventDefault();e.stopImmediatePropagation();return;}
   if(latched||press.disabled||e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||!ctx.active()||!liveInput(ctx.current().state)||$('dialog[open]'))return;
   if(e.target===press&&(e.key===' '||enterKey(e))||
      e.key===preferences(ctx).holdKey&&!taken(e.key)&&!e.target.closest?.('input,select,textarea,[contenteditable=true]')){
     e.preventDefault();e.stopImmediatePropagation();keys.add(e.key);change(true);
   }
 }
 const up=e=>{if(keys.delete(e.key)){e.preventDefault();if(!keys.size&&pointer===null)change(false);}};
 window.addEventListener('keydown',down,true);window.addEventListener('keyup',up,true);window.addEventListener('blur',keepMuted);
 return {update(s){
   const previous=activeAway(ctx.current()),ok=liveInput(s)&&s.broadcast.state==='streaming';
   away.disabled=!ok||!s.inputMixer.active;press.disabled=!ok||!s.inputMixer.active;
   away.title=press.title=ok?'':splitMessage;
   away.textContent=previous?'돌아오기':'자리 비움';
   press.textContent=s.inputMixer.pressMuted?(held&&!latched?'마이크 꺼짐':'잠깐 끄기 해제'):'꾹 눌러 끄기';
   const main=$('#mixButton');
   if(main)main.dataset.away=previous?'yes':'no';
 },dispose(){
   window.removeEventListener('keydown',down,true);window.removeEventListener('keyup',up,true);window.removeEventListener('blur',keepMuted);
 }};
}

let lastId,consecutive=0,nextReminder=0;
export function syncCare(ctx){
 const s=ctx.state,b=s.broadcast,away=activeAway(ctx);
 const rail=$('#railFoot');if(!rail)return;
 let back=$('#fromBreak');
 if(away&&b.state==='streaming'){
   if(!back){back=document.createElement('button');back.id='fromBreak';back.className='primary';back.textContent='돌아오기';rail.prepend(back);}
   back.onclick=()=>toggleAway(ctx);
   back.title='자리 비움 끝내기';
 }else back?.remove();
 if(lastId!==b.liveId){lastId=b.liveId;consecutive=nextReminder=0;}
 consecutive=b.state==='streaming'&&liveInput(s)&&!away&&preferences(ctx).warnMuted?mutedReminder(s.inputMixer,consecutive):0;
 if(consecutive>=2&&Date.now()>=nextReminder){
   notify('마이크가 꺼져 있어요. 말하려면 믹서에서 마이크를 켜 주세요.');
   nextReminder=Date.now()+30000;
 }
}
