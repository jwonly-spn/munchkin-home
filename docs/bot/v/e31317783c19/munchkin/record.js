// 직접 녹음하기(봇에서만). 옛 봇 화면의 녹음(bot-new/sound.js)과 같은 규칙: 60초까지, 이 PC에만 저장, 녹음하는 동안 스피커로 내보내지 않아요.
//  마이크 허락은 data-a="recStart" 단추를 사람이 눌렀을 때만 한 번 열려요(desktop/preload.cjs · reaction-mic.cjs).
import {ico} from '/bot/v/e31317783c19/bbang/icons.js';
import {$,dialog,esc} from '/bot/v/e31317783c19/bbang/ui/common.js';

const MAX=60000;
const WHY={
  NotAllowedError:'마이크 사용을 허락하지 않았어요. Windows 설정의 마이크 접근 권한을 확인해 주세요.',
  NotFoundError:'마이크가 없어요. 연결한 뒤 다시 시도해 주세요.',
  NotReadableError:'다른 프로그램이 마이크를 쓰고 있을 수 있어요. 닫고 다시 시도해 주세요.',
  short:'녹음이 너무 짧아요. 0.3초 이상 녹음해 주세요.',
  silent:'아무 소리도 들어오지 않았어요. 마이크와 음소거 설정을 확인해 주세요.',
  lost:'마이크 연결이 끊겼어요. 다시 연결해 주세요.'
};
const why=name=>WHY[{AbortError:'NotReadableError',OverconstrainedError:'NotFoundError',SecurityError:'NotAllowedError'}[name]||name]||'녹음한 소리를 읽지 못했어요. 다시 녹음해 주세요.';
const asData=blob=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(blob);});
const clock=ms=>'0:'+String(Math.min(60,Math.floor(ms/1000))).padStart(2,'0');
let picked='';   // 고른 마이크(이 창을 다시 열어도 그대로)

/** 녹음 창. [이 소리 쓰기]를 누르면 {audioData,fileName}, 닫으면 null 을 돌려줘요. */
export function record({live=false}={}){
  const box=dialog('직접 녹음하기',`<p class="quiet">녹음은 이 PC에만 저장돼요.<br>60초까지 녹음할 수 있어요.${live?'<br>방송 중에는 녹음하는 목소리가 방송에 들어갈 수 있어요.':''}</p>
    <label class="mkMic" hidden>마이크<select aria-label="마이크"></select></label>
    <div class="mkLevel" aria-hidden="true"><i></i></div><p class="mkRecTime" role="timer">0:00 / 1:00</p>
    <p class="mkRecSay" role="status"></p><div class="buttons row"></div>`,'mkDialog mkRec');
  const say=t=>{$('.mkRecSay',box).textContent=t;},level=$('.mkLevel i',box),time=$('.mkRecTime',box),mics=$('select',box);
  let take=null,sound=null,player=null,given=null;
  const hush=()=>{player?.pause();player=null;};
  function release(t){
    clearInterval(t.timer);
    if(t.rec&&t.rec.state!=='inactive')try{t.rec.stop();}catch{}
    t.stream?.getTracks().forEach(x=>x.stop());
    if(t.context&&t.context.state!=='closed')t.context.close().catch(()=>{});
    level.style.width='0';
  }
  const button=(name,act,cl='soft',icon='')=>`<button type="button" class="${cl}" data-a="${act}">${icon?ico(icon):''}${name}</button>`;
  function draw(){
    const on=take?.stage==='on';
    $('.buttons',box).innerHTML=on?button('녹음 끝내기','recStop','primary','Square'):take?'':sound?
      button('들어 보기','recPlay','soft','Play')+button('다시 녹음','recStart','soft','Mic')+button('이 소리 쓰기','recUse','primary'):button('녹음 시작','recStart','primary','Mic');
    mics.disabled=!!take;
    if(box.open)$('.buttons .primary',box)?.focus({preventScroll:true});
  }
  async function listMics(){
    const list=(await navigator.mediaDevices?.enumerateDevices().catch(()=>[])||[]).filter(d=>d.kind==='audioinput'&&d.deviceId);
    mics.innerHTML=list.map((d,i)=>`<option value="${esc(d.deviceId)}" ${d.deviceId===picked?'selected':''}>${esc(d.label||'마이크 '+(i+1))}</option>`).join('');
    $('.mkMic',box).hidden=list.length<2;
  }
  function fail(t,name){if(take!==t)return;take=null;release(t);if(name==='OverconstrainedError')picked='';say(why(name));draw();void listMics();}
  async function begin(){
    if(take)return;
    hush();
    const t=take={stage:'wait',chunks:[]};say('마이크 허락을 기다려요.');draw();
    try{
      const stream=t.stream=await navigator.mediaDevices.getUserMedia({audio:picked?{deviceId:{exact:picked}}:true,video:false});
      if(take!==t||!box.open)return release(t);
      const track=stream.getAudioTracks()[0];track.onended=()=>{if(t.stage==='on')fail(t,'lost');};
      t.context=new AudioContext();const meter=t.context.createAnalyser();meter.fftSize=2048;t.context.createMediaStreamSource(stream).connect(meter); // 스피커에는 잇지 않아요
      const rec=t.rec=new MediaRecorder(stream,{audioBitsPerSecond:96000}),data=new Float32Array(meter.fftSize);
      rec.ondataavailable=e=>{if(e.data.size)t.chunks.push(e.data);};
      rec.onerror=e=>fail(t,e.error?.name);
      rec.onstop=()=>{if(t.stage==='read')void read(t);else fail(t,'lost');};
      rec.start(200);t.at=performance.now();t.stage='on';sound=null;
      t.timer=setInterval(()=>{
        const ms=performance.now()-t.at;if(ms>=MAX)return end(true);
        meter.getFloatTimeDomainData(data);let peak=0;for(const v of data)peak=Math.max(peak,Math.abs(v));t.peak=Math.max(t.peak||0,peak);
        level.style.width=Math.min(100,Math.sqrt(peak)*140)+'%';time.textContent=clock(ms)+' / 1:00';
      },60);
      say('녹음하고 있어요.');draw();void listMics();
    }catch(e){fail(t,e.name);}
  }
  function end(auto=false){
    const t=take;if(t?.stage!=='on')return;
    t.ms=performance.now()-t.at;t.auto=auto;t.stage='read';release(t);say('소리를 정리하고 있어요.');draw();
  }
  async function read(t){
    if(t.ms<300)return fail(t,'short');
    try{
      const blob=new Blob(t.chunks,{type:t.rec.mimeType.split(';')[0]}),decoder=new OfflineAudioContext(1,1,48000);
      const pcm=await decoder.decodeAudioData(await blob.arrayBuffer());
      if(take!==t)return;
      if(pcm.duration<.3)return fail(t,'short');
      let heard=false;for(let i=0;i<pcm.numberOfChannels&&!heard;i++)heard=pcm.getChannelData(i).some(v=>Math.abs(v)>.0001);
      if(!heard)return fail(t,'silent');
      const audioData=await asData(blob);if(take!==t)return;
      const now=new Date(),two=n=>String(n).padStart(2,'0');
      sound={audioData,fileName:`녹음 ${now.getMonth()+1}월 ${now.getDate()}일 ${two(now.getHours())}:${two(now.getMinutes())}`};
      take=null;time.textContent=clock(pcm.duration*1000)+' 녹음했어요';say(t.auto?'60초가 되어 녹음을 끝냈어요.':'들어 보고 마음에 들면 [이 소리 쓰기]를 눌러 주세요.');draw();
    }catch{fail(t,t.peak>.0001?'decode':'silent');} // 소리가 하나도 안 들어오면 담긴 것이 없어 읽지 못해요
  }
  mics.onchange=()=>{picked=mics.value;};
  box.addEventListener('click',e=>{
    const a=e.target.closest('[data-a]')?.dataset.a;
    if(a==='recStart')void begin();
    else if(a==='recStop')end();
    else if(a==='recUse'){given=sound;box.close();}
    else if(a==='recPlay'){if(player)return hush();player=new Audio(sound.audioData);player.onended=hush;player.play().catch(()=>{hush();say('소리를 재생하지 못했어요.');});}
  });
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)say('이 화면에서는 마이크를 쓸 수 없어요. 녹음한 파일을 골라 주세요.');
  else{draw();void listMics();}
  return new Promise(resolve=>box.addEventListener('close',()=>{const t=take;take=null;if(t)release(t);hush();resolve(given);},{once:true}));
}
