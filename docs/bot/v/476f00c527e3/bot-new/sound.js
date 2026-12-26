import {badge} from '../plan-ui.js';
import {btn,esc,icon,sw,selected} from './ui.js';
import {scheduleClip} from '../pc-clip.js';

const asData=blob=>new Promise((resolve,reject)=>{
 const reader=new FileReader();
 reader.onload=()=>resolve(reader.result);
 reader.onerror=()=>reject(reader.error);
 reader.readAsDataURL(blob);
});
export function createSoundEditor({root,defaults,draft,kindOf,rowOf,change,tell,liveNow}){
 const $=s=>root.querySelector(s),all=s=>Array.from(root.querySelectorAll(s));
 const buffers=new Map(),decoder=new OfflineAudioContext(1,1,44100);
 const switchLine=(a,label,on)=>'<div class="between opt"><span>'+label+'</span>'+sw(a,label,on)+'</div>';
 let own=[],voice,ctx,seq=0,frame=0,dragTime=null,libraryOpen=false,dropOpen=false,cutOpen=false,notice='',kind,c,disposed=false;
 const clip=()=>c,duration=x=>buffers.get(x.id)?.duration||own.find(y=>y.id===x.id)?.duration||0;
 const finishTime=x=>Math.min(x.end??duration(x),duration(x));
 const secs=v=>v.toFixed(v>0&&v<.1?3:1)+'초';
 const builtins=['없음','짜잔 (금관악기)','환호 (오케스트라 징글)'];
 const audioName=id=>builtins[id]||own.find(x=>x.id===id)?.name||'내 소리';
 const libraryItems=()=>own;
 function register(row){
  if(!row?.audioData)return 0;
  const idx=defaults.findIndex(x=>x.audioData===row.audioData);
  if(idx>=0)return idx+1;
  const existing=own.find(x=>x.source===row.audioData&&x.name===row.fileName);
  if(existing)return existing.id;
  const item={id:crypto.randomUUID(),name:row.fileName||'내 소리',source:row.audioData,recording:row.audioClip?.recording};
  own.push(item);return item.id;
 }
 function collect(x){
  if(x&&typeof x==='object'){
   if(x.audioData)register(x);
   else for(const v of Object.values(x))collect(v);
  }
 }
 for(const k of ['autoSettings','thankSettings','greetingRules','joinMsgs','leaveMsgs','stickerSoundSettings','hotkeys'])collect(draft[k]);
 const source=id=>defaults[id-1]?.audioData||own.find(x=>x.id===id)?.source;
 async function audioBuffer(id){
  if(buffers.has(id))return buffers.get(id);
  const data=await (await fetch(source(id))).arrayBuffer();
  const buf=await decoder.decodeAudioData(data);
  if(!buf.duration)throw Error('소리 길이를 확인해 주세요.');
  buffers.set(id,buf);return buf;
 }
 function refresh(){
  const item=own.find(x=>x.id===c.id);
  change({audioData:source(c.id)||'',fileName:item?.name||defaults[c.id-1]?.fileName||'',volume:c.vol,
   audioClip:{start:c.start,end:c.end,fade:c.fade,recording:!!item?.recording}});
 }
 function open(){
  libraryOpen=dropOpen=cutOpen=false;notice='';kind=kindOf();
  const row=rowOf();
  c={id:register(row),start:0,end:null,fade:false,vol:row.volume??(row.audioData?100:15),...row.audioClip};
  return soundEditor();
 }
 function hush(){
  seq++;cancelAnimationFrame(frame);
  if(voice){voice.node.onended=null;voice.node.stop();voice.node.disconnect();voice=null;}
  if(!disposed&&c)syncAudio();
 }
 async function hear(x=c){
  if(take)return tell('녹음을 끝낸 뒤 들어 주세요.');
  if(voice)return hush();
  if(!x.id)return tell('선택한 소리가 없어요.');
  const n=++seq;
  try{
   ctx??=new AudioContext();await ctx.resume();
   const buf=await audioBuffer(x.id);
   if(n!==seq||disposed)return;
   voice=scheduleClip(ctx,buf,x,x.vol/100);
   voice.node.onended=()=>{if(n===seq){voice=null;syncAudio();}};
   function loop(){
    if(!voice||n!==seq)return;
    const bar=$('#cursor');
    if(bar&&x.id===c.id)bar.style.left=100*(x.start+Math.min(voice.length,ctx.currentTime-voice.at))/buf.duration+'%';
    frame=requestAnimationFrame(loop);
   }
   loop();syncAudio();
  }catch{tell('소리 파일과 구간을 확인해 주세요.');}
 }
 async function importAudio(file){
  if(!file)return;
  if(file.size>18*1024*1024)return tell('소리 파일은 18MB까지 넣을 수 있어요.');
  const mime=({mp3:'mpeg',wav:'wav',ogg:'ogg',m4a:'mp4',aac:'aac',flac:'flac'})[file.name.split('.').pop().toLowerCase()];
  if(!mime)return tell('MP3, WAV, OGG, M4A, AAC, FLAC 파일을 골라 주세요.');
  const target=c;
  try{
   const [buf,source]=await Promise.all([file.arrayBuffer().then(b=>decoder.decodeAudioData(b)),asData(file.slice(0,file.size,'audio/'+mime))]);
   if(target!==c||disposed||take)return;
   const item={name:file.name,id:crypto.randomUUID(),source,duration:buf.duration};
   own.push(item);buffers.set(item.id,buf);selectAudio(item.id);cutOpen=true;showCut();
  }catch{tell('소리 파일을 읽지 못했어요. 형식을 확인해 주세요.');}
 }
 function selectAudio(id){
  hush();if(c.id!==id)Object.assign(c,{id,start:0,end:null,fade:false,vol:id===1||id===2?15:c.vol});
  cutOpen=libraryOpen=dropOpen=false;notice='';refresh();
 }
 function showCut(){
  updateSound();
  requestAnimationFrame(()=>{if(cutOpen&&$('.editor'))$('.editor').scrollTop=0;});
 }
 function action(a){
  if(recordingAction(a))return true;
  if(a==='listen'||a==='audition'){void hear();return true;}
  if(a==='file'){$('#audioFile').click();return true;}
  if(a==='library'){libraryOpen=!libraryOpen;notice='';}
  else if(a==='import'){dropOpen=!dropOpen;libraryOpen=false;notice='';}
  else if(/^sound[012]$/.test(a)||a.startsWith('use:'))selectAudio(a.split(':')[1]||+a.slice(5));
  else if(a==='cut'){if(!duration(c))return true;cutOpen=!cutOpen;}
  else if(a==='resetTrim'){hush();c.start=0;c.end=null;refresh();}
  else if(a==='fade'){hush();c.fade=!c.fade;refresh();}
  else return false;
  showCut();return true;
 }
 root.addEventListener('dragover',e=>{if(e.target.closest('#drop'))e.preventDefault();});
 root.addEventListener('drop',e=>{e.preventDefault();if(e.target.closest('#drop'))void importAudio(e.dataTransfer.files[0]);});
 root.addEventListener('input',e=>{
  const f=e.target;
  if(f.id!=='vol'&&f.id!=='volNum')return;
  const v=c.vol=Math.min(100,Math.max(0,Math.round(Number(f.value)||0)));
  if(voice)voice.level.gain.setTargetAtTime(v/100,ctx.currentTime,.01);
  $('#vol').value=v;$('#vol').style.setProperty('--pct',v+'%');
  if(f.id==='vol'||Number(f.value)!==v)$('#volNum').value=v;
  refresh();
 });
 root.addEventListener('change',e=>{
  const f=e.target;
  if(f.id==='audioFile')void importAudio(f.files[0]);
  if(['start','end'].includes(f.id))setTime(f.id,Number.isFinite(+f.value)?+f.value:0);
  if(f.id==='volNum')f.value=c.vol;
 });
 root.addEventListener('keydown',e=>{
  const f=e.target,k=f.dataset.handle||f.id;
  if(['start','end'].includes(k)&&['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault();setTime(k,(f.dataset.handle?(k==='start'?c.start:finishTime(c)):Number(f.value)||0)+(['ArrowUp','ArrowRight'].includes(e.key)?.1:-.1));
  }
 });
 function soundEditor(){
if(take)return recorderView()
const c=clip(),items=libraryItems(),recorded=own.find(x=>x.id===c.id)?.recording
return `<section id="sound"><div class="between"><h3>소리${kind===0?badge():''}</h3>${items.length?btn('library','내 소리 '+items.length+icon(libraryOpen?'ChevronDown':'ChevronRight'),'','plain'):''}</div>
<div class="choices sounds">${(kind===2?['없음','짜잔','환호']:['없음']).map((x,i)=>selected('sound'+i,x,c.id===i)).join('')}${btn('import','내 소리 넣기','Plus','',dropOpen?'aria-expanded="true"':'')}${btn('record','직접 녹음하기','Mic')}</div>
<input type="file" id="audioFile" accept=".mp3,.wav,.ogg,.m4a,.aac,.flac" hidden>
${dropOpen?`<button id="drop" data-a="file"><span>파일을 고르거나 여기로 끌어오세요</span><small>휴대폰 녹음도 돼요 · MP3, WAV, OGG, M4A, AAC, FLAC · 18MB까지</small></button>`:''}
${notice?'<p role="status" class="small warn">'+esc(notice)+'</p>':''}
${libraryOpen?'<div class="library">'+items.map(x=>btn('use:'+x.id,esc(x.name),'Volume2','ruleLine '+(x.id===c.id?'accent':''))).join('')+'</div>':''}
${c.id?`<div class="between clipTitle">${selectedClip(c)}${btn('cut',cutOpen?'편집 닫기':'편집','PencilLine','plain')}</div>
${cutOpen?`<div class="trim"><div id="wave"><svg aria-hidden="true" preserveAspectRatio="none"><path fill="var(--vio)"/></svg><div class="selection"></div><i id="cursor"></i>${['start','end'].map((x,i)=>'<button type="button" data-handle="'+x+'" aria-label="'+(i?'끝':'시작')+' 손잡이" class="handle"></button>').join('')}</div>
<div class="between times"><div class="row"><label>시작 <input id="start" class="numIn" inputmode="decimal" value="${c.start.toFixed(1)}"></label><label>끝 <input id="end" class="numIn" inputmode="decimal" value="${finishTime(c).toFixed(1)}"></label></div><small id="length"></small></div>
<div class="between">${btn('audition','고른 부분 듣기','Play','soft')+btn('resetTrim','처음 길이로','Undo2','plain')}</div>
${switchLine('fade','부드럽게 시작하고 끝내기',c.fade)}${recorded?'<div class="between reTake">'+btn('again','다시 녹음','Mic','plain')+'</div>':''}</div>`:''}
<div class="row volume">${icon(c.vol?'Volume2':'VolumeX')}<input type="range" id="vol" min="0" max="100" value="${c.vol}" aria-label="음량"><input class="numIn" id="volNum" aria-label="음량 숫자" inputmode="numeric" value="${c.vol}">${btn('listen','들어 보기','Play','plain')}</div>`:''}</section>`
}
function updateSound(){
if(!$('#sound'))return
$('#sound').outerHTML=soundEditor();syncAudio()
}
function syncAudio(){

const c=clip()
if(!c||!$('#sound'))return
if($('[data-a=testSound]'))$('[data-a=testSound]').innerHTML=icon(voice?'Square':'Volume2')
for(let a of ['listen','audition']){
let b=$('[data-a='+a+']')
if(b)b.innerHTML=voice?icon('Square')+'멈추기':icon('Play')+(a==='listen'?'들어 보기':'고른 부분 듣기')
}
if($('#duration'))$('#duration').textContent=secs(duration(c))
if($('#vol'))$('#vol').style.setProperty('--pct',c.vol+'%')
if(c.id&&!duration(c)){
 const id=c.id
 audioBuffer(id).then(()=>{if(!disposed&&clip()?.id===id)syncAudio()}).catch(()=>tell('소리 파일을 확인해 주세요.'))
 return
}
if(!$('#wave'))return
$('#cursor').hidden=!voice
renderBounds()
const wave=$('#wave svg')
audioBuffer(c.id).then(buf=>{
 if(!wave.isConnected)return
 const W=wave.clientWidth*2,H=wave.clientHeight*2
 if(!W||!H)return
 const data=buf.getChannelData(0).subarray(0,Math.round(duration(c)*buf.sampleRate))
 const step=Math.max(1,Math.floor(data.length/W*5))
 let path=''
 for(let x=0;x<W;x+=5){
  let peak=0,j=Math.floor(data.length*x/W)
  for(let i=j;i<j+step&&i<data.length;i+=Math.ceil(step/500))peak=Math.max(peak,Math.abs(data[i]))
  const size=Math.max(2,Math.round(H*peak))
  path+='M'+x+' '+(H-size)/2+'h3v'+size+'h-3Z'
 }
 wave.setAttribute('viewBox','0 0 '+W+' '+H)
 wave.firstElementChild.setAttribute('d',path)
}).catch(()=>tell('소리 파일을 확인해 주세요.'))
}
function renderBounds(){
let c=clip(),dur=duration(c)||1,left=c.start/dur*100,right=finishTime(c)/dur*100
$('#wave').style.setProperty('--left',left+'%');$('#wave').style.setProperty('--right',100-right+'%')
$('#length').textContent='선택 '+secs(finishTime(c)-c.start)
}
function setTime(key,x){
let c=clip(),dur=duration(c);if(voice)hush()
let t=Math.round(x*10)/10
if(key==='start')c.start=Math.max(0,Math.min(t,Math.floor((finishTime(c)-.09999)*10)/10))
else c.end=t>=dur?null:Math.min(dur,Math.max(c.start+.1,t))
$('#start').value=c.start.toFixed(1);$('#end').value=finishTime(c).toFixed(1);renderBounds();refresh()
}
function pointerTime(e){
let r=$('#wave').getBoundingClientRect()
setTime(dragTime,(e.clientX-r.left)/r.width*duration(clip()))
}
root.addEventListener('pointerdown',e=>{if(e.target.dataset.handle){dragTime=e.target.dataset.handle;e.target.setPointerCapture(e.pointerId)}})
root.addEventListener('pointermove',e=>{if(dragTime&&$('#wave'))pointerTime(e)})
for(let k of ['pointerup','pointercancel'])root.addEventListener(k,()=>dragTime=null)

 let take=null,preferredMic=""
function selectedClip(c){
 let x=own.find(item=>item.id===c.id)
 let len='<span id="duration">'+secs(duration(c))+'</span>'
 if(!x)return '<span class="small">'+esc(audioName(c.id))+' · '+len+'</span>'
 let name=x.pending&&cutOpen?'<input id="takeName" class="txt grow" aria-label="녹음 이름" value="'+esc(x.name)+'">':'<span>'+esc(x.name)+'</span>'
 return '<div class="chosen row small">'+icon('CircleCheck')+name+len+'</div>'
}
root.addEventListener('input',e=>{
 if(e.target.id!=='takeName')return
 const x=own.find(x=>x.id===clip().id)
 if(x?.pending){x.name=e.target.value.trim()||x.originalName;refresh()}
})
root.addEventListener('change',e=>{
 if(e.target.id==='takeName')e.target.value=audioName(clip().id)
})
function recorderView(){
 const t=take,on=t.stage==='on',ready=t.stage==='ready'
 return '<section id="sound" class="recorder"><div class="between"><h3>직접 녹음하기</h3>'+btn('recCancel','취소','','plain')+'</div>'+
 '<small>녹음은 이 PC에만 저장돼요.'+(liveNow()?' 방송 중에는 녹음 소리가 방송에 들어갈 수 있어요.':'')+'</small>'+
 '<div class="micPick"></div>'+
 '<div class="recCenter"><div class="recClock"><span id="elapsedMic">00:00</span><small> / 01:00</small></div>'+
 '<div id="levels" aria-hidden="true">'+'<i></i>'.repeat(48)+'</div>'+
 (on?btn('recStop','녹음 끝내기','Square','primary big'):ready&&!t.blocked?btn('recStart','녹음 시작','Mic','primary big'):t.blocked?'':('<span role="status">'+(t.stage==='decoding'?'소리를 정리하고 있어요.':'마이크 허락을 기다려요.')+'</span>'))+
 (t.error?'<p role="alert">'+esc(t.error)+'</p>'+btn('recFile','내 소리 넣기','Plus','soft'):'')+'</div></section>'
}
function deviceList(t){
 let el=$('.micPick')
 if(!el||take!==t)return
 let devices=t.inputs
 if(devices.length<2){el.innerHTML='';return}
 let selected=devices.find(d=>d.deviceId===t.actual)||devices.find(d=>d.deviceId===preferredMic)||devices[0]
 const label=d=>esc(d.label||'마이크 '+(devices.indexOf(d)+1))
 el.innerHTML='<details><summary>'+icon('Mic')+'<span>'+label(selected)+'</span>'+icon('ChevronDown')+'</summary>'+
 (t.stage==='on'?'<small>마이크를 바꾸면 지금 녹음은 취소돼요.</small>':'')+
 devices.map((d,i)=>btn('micPick:'+i,label(d),d===selected?'Check':'',d===selected?'accent':'' )).join('')+'</details>'
}
async function listMics(t){
 try{
  const list=await navigator.mediaDevices.enumerateDevices()
  t.inputs=list.filter(d=>d.kind==='audioinput'&&d.deviceId)
  deviceList(t)
  if(t===take&&t.stage==='on')$('[data-a=recStop]')?.scrollIntoView({block:'nearest'})
 }catch{}
}
function release(t){
 clearTimeout(t.limit);cancelAnimationFrame(t.raf)
 if(t.rec&&t.rec.state!=='inactive')try{t.rec.stop()}catch{}
 t.stream?.getTracks().forEach(track=>track.stop())
 t.source?.disconnect();t.analyser?.disconnect()
 if(t.context&&t.context.state!=='closed')t.context.close().catch(()=>{})
 t.stream=t.context=t.source=t.analyser=null
}
function cancelTake(){
 if(!take)return
 const t=take;take=null;release(t)
}
function renderTake(t){
 if(take!==t)return
 updateSound();deviceList(t)
 const b=$('.recCenter button')||$('[data-a=recCancel]')
 b?.focus({preventScroll:true})
 $('#sound')?.scrollIntoView({block:'nearest'})
}
function recError(t,name){
 if(take!==t)return
 release(t)
 const errors={
 NotAllowedError:'마이크 사용을 허락하지 않았어요. Windows 설정의 마이크 접근 권한을 확인해 주세요.',
 NotFoundError:'마이크가 없어요. 연결한 뒤 다시 시도해 주세요.',
 NotReadableError:'다른 프로그램이 마이크를 쓰고 있을 수 있어요. 닫고 다시 시도해 주세요.',
 unsupported:'이 페이지에서 마이크를 쓸 수 없어요. 휴대폰이나 녹음기로 녹음한 파일을 넣어 주세요.',
 short:'녹음이 너무 짧아요. 0.3초 이상 녹음해 주세요.',
 silent:'아무 소리도 들어오지 않았어요. 마이크와 음소거 설정을 확인해 주세요.',
 lost:'마이크 연결이 끊겼어요. 다시 연결해 주세요.'
 }
 if(name==='OverconstrainedError'){preferredMic='';name='NotFoundError'}
 if(name==='AbortError')name='NotReadableError'
 if(name==='SecurityError'||name==='NotSupportedError')name='unsupported'
 take={stage:'ready',inputs:t.inputs,blocked:name==='unsupported',error:errors[name]||'녹음한 소리를 읽지 못했어요. 다시 녹음해 주세요.'}
 renderTake(take);listMics(take)
}
function prepareTake(){
 cancelTake();hush();libraryOpen=dropOpen=false;notice=''
 let t=take={stage:'ready',inputs:[]}
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder||!window.AudioContext)return recError(t,'unsupported')
 renderTake(t);listMics(t)
}
function animateMeter(t){
 const bars=all('#levels i'),data=new Float32Array(t.analyser.fftSize),history=new Float32Array(bars.length)
 let last=-100
 function tick(){
  if(take!==t||t.stage!=='on')return
  let ms=performance.now()-t.at
  if(ms>=60000)return finishTake(t,true)
  if(ms-last>=55){
   last=ms;t.analyser.getFloatTimeDomainData(data)
   let peak=0;for(let v of data)peak=Math.max(peak,Math.abs(v))
   history.copyWithin(0,1);history[history.length-1]=Math.min(1,Math.sqrt(peak)*1.4)
   bars.forEach((bar,i)=>bar.style.height=(5+history[i]*54)+'px')
   $('#elapsedMic').textContent='00:'+String(Math.floor(ms/1000)).padStart(2,'0')
  }
  t.raf=requestAnimationFrame(tick)
 }
 tick()
}
async function beginTake(){
 if(take?.stage!=='ready')return
 hush()
 let t=take={stage:'waiting',inputs:take.inputs,chunks:[]}
 renderTake(t)
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:preferredMic?{deviceId:{exact:preferredMic}}:true,video:false})
  if(take!==t){stream.getTracks().forEach(track=>track.stop());return}
  t.stream=stream
  const track=stream.getAudioTracks()[0]
  if(!track||track.readyState==='ended')return recError(t,'NotFoundError')
  track.onended=()=>{if(t.stage==='on')recError(t,'lost')}
  t.actual=track.getSettings().deviceId
  t.context=new AudioContext()
  t.source=t.context.createMediaStreamSource(stream);t.analyser=t.context.createAnalyser()
  t.analyser.fftSize=2048;t.source.connect(t.analyser) // No output connection.
  const rec=t.rec=new MediaRecorder(stream)
  rec.ondataavailable=e=>{if(t===take&&e.data.size){t.chunks.push(e.data);if(t.stage==='on'&&performance.now()-t.at>=60000)finishTake(t,true)}}
  rec.onerror=e=>recError(t,e.error?.name)
  rec.onstop=()=>{if(t===take){if(t.stage==='decoding')readTake(t);else recError(t,'lost')}}
  rec.start(200);t.at=performance.now();t.stage='on'
  t.limit=setTimeout(()=>finishTake(t,true),60000)
  renderTake(t);listMics(t);animateMeter(t)
 }catch(e){recError(t,e.name)}
}
function finishTake(t,auto=false){
 if(!t||take!==t||t.stage!=='on')return
 t.ms=performance.now()-t.at;t.auto=auto||t.ms>=60000;t.stage='decoding'
 release(t);renderTake(t)
}
async function readTake(t){
 if(t.ms<300)return recError(t,'short')
 try{
  const bytes=await new Blob(t.chunks,{type:t.rec.mimeType}).arrayBuffer()
  const buf=await decoder.decodeAudioData(bytes.slice(0))
  if(take!==t)return
  // Derive duration from decoded PCM, even when WebM has no duration field.
  let length=Math.min(60,buf.length/buf.sampleRate)
  if(length<.3)return recError(t,'short')
  let audible=false
  for(let i=0;i<buf.numberOfChannels&&!audible;i++)audible=buf.getChannelData(i).subarray(0,Math.round(length*buf.sampleRate)).some(v=>Math.abs(v)>.0001)
  if(!audible)return recError(t,'silent')
  let n=1
  while(own.some(x=>x.name==='녹음 '+n))n++
  const x={id:crypto.randomUUID(),name:'녹음 '+n,originalName:'녹음 '+n,recording:true,pending:true,duration:length,source:await asData(new Blob([bytes],{type:t.rec.mimeType.split(";")[0]}))}
  if(take!==t)return
  buffers.set(x.id,buf);own.push(x)
  take=null;selectAudio(x.id);cutOpen=true
  notice=t.auto?'60초가 되어 녹음을 자동으로 끝냈어요.':''
  showCut();$('#takeName')?.focus({preventScroll:true})
 }catch{recError(t,'decode')}
}
function recordingAction(a){
 if(a==='record'||a==='again')prepareTake()
 else if(a==='recStart')beginTake()
 else if(a==='recStop')finishTake(take)
 else if(a==='recCancel'||a==='recFile'){
  cancelTake();if(a==='recFile'){dropOpen=true;cutOpen=false}
  showCut();$(a==='recFile'?'#drop':'[data-a=record]')?.focus()
 }else if(a.startsWith('micPick:')&&take){
  const d=take.inputs[+a.split(':')[1]]
  if(!d)return true
  if(d.deviceId===take.actual){$('.micPick details').open=false;return true}
  preferredMic=d.deviceId
  prepareTake();$('[data-a=recStart]')?.focus()
 }else return false
 return true
}



 const events=new AbortController();
 window.addEventListener('bot-clip-stop',hush,{signal:events.signal});
 const resize=new ResizeObserver(()=>syncAudio());
 resize.observe(root.host);
 const releaseAll=()=>{cancelTake();hush();};
 window.addEventListener('pagehide',releaseAll,{signal:events.signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&take){cancelTake();showCut();}},{signal:events.signal});
 return {open,action,syncAudio,reset(){releaseAll();c=null;dragTime=null;},recording:()=>!!take,
  decode:r=>audioBuffer(register(r)),
  preview:r=>hear({id:register(r),vol:r.volume??100,start:0,end:null,...r.audioClip}),
  close(){disposed=true;resize.disconnect();events.abort();releaseAll();ctx?.close().catch(()=>{});buffers.clear();}
 };
}
