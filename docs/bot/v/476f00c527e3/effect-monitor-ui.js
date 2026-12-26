export async function playPcEffect(event,AudioType=globalThis.Audio,active=new Set()){
 if(event.audioClip){
  // 모듈을 처음 불러오는 순간에도 정지를 놓치지 않는다.
  const pending={pause:()=>active.delete(pending)};
  active.add(pending);
  try{
   const {playClip}=await import('./pc-clip.js');
   if(!active.has(pending))throw new DOMException('재생 취소','AbortError');
   return playClip(event,active);
  }finally{active.delete(pending);}
 }
 const audio=new AudioType(event.source);audio.preload='auto';audio.volume=Math.max(0,Math.min(1,Number(event.volume)||0));active.add(audio);
 const cleanup=()=>active.delete(audio);audio.addEventListener('ended',cleanup,{once:true});audio.addEventListener('error',cleanup,{once:true});let timer;
 try{
  // A decoder or output device that never starts must not block every later TTS.
  await Promise.race([audio.play(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('소리 재생 준비가 너무 오래 걸렸어요.')),15000);})]);
  return audio;
 }catch(error){cleanup();try{audio.pause?.();audio.removeAttribute?.('src');audio.load?.();}catch{}throw error;}
 finally{clearTimeout(timer);}
}
// (window.effectPlayOnly: 위 재생 함수만 쓰는 페이지 — 송출의 숨은 소리 창(라콜 방송 중 봇 소리를 대신 트는 창, 2026-11-28). 그 페이지에서는 아래 받기가 돌지 않는다.)
if(typeof window!=='undefined'&&(location.pathname==='/effect-player.html'||!window.studioWindow&&new URLSearchParams(location.search).get('chatOnly')!=='1'&&!window.effectPlayOnly)){
 let owner=crypto.randomUUID();let lastContact=Date.now();
 const active=new Set(),queue=[];let closed=false,controller,generation=null,busy=false,finishCurrent,playEpoch=0,queuedChars=0;
 const hint=document.createElement('span');hint.setAttribute('role','status');hint.className='hint';document.getElementById('audioCheckText')?.after(hint);
 const stopButton=document.createElement('button');stopButton.className='secondary';stopButton.textContent='TTS·효과음 정지';hint.after(stopButton);
 const stop=()=>{playEpoch++;queue.length=0;queuedChars=0;for(const a of active){a.pause();a.removeAttribute?.('src');a.load?.();}active.clear();finishCurrent?.('stopped');};
 const ack=(event,status)=>fetch('/api/effect-monitor/ack',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(3000),body:JSON.stringify({id:event.id,status,generation:event.generation,owner})}).then(async r=>r.ok&&(await r.json()).ok===true).catch(()=>false);
 stopButton.onclick=async()=>{stop();await fetch('/api/bot/sounds/stop',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});};
 async function drain(){if(busy)return;busy=true;try{while(queue.length&&!closed){const event=queue.shift();queuedChars-=event.source.length;if(event.generation!==generation)continue;if(Date.now()-event.at>60000){await ack(event,'failed');hint.textContent='효과음이 1분 넘게 기다려 건너뛰었어요.';continue;}const epoch=playEpoch;try{
  const audio=await playPcEffect(event,Audio,active);if(event.generation!==generation||epoch!==playEpoch){audio.pause();active.delete(audio);continue;}if(!await ack(event,'started')){audio.pause();active.delete(audio);continue;}if(epoch!==playEpoch||event.generation!==generation){audio.pause();active.delete(audio);continue;}hint.textContent='효과음 PC 재생 중 · 대기 '+queue.length+'개';
  const result=await new Promise(resolve=>{let done=false;const timer=setTimeout(()=>end('failed'),600000);function end(status){if(done)return;done=true;clearTimeout(timer);resolve(status);}finishCurrent=end;audio.addEventListener('ended',()=>end('ended'),{once:true});audio.addEventListener('error',()=>end('failed'),{once:true});if(audio.ended)end('ended');else if(audio.error)end('failed');});finishCurrent=null;audio.pause();active.delete(audio);if(result!=='stopped')await ack(event,result);if(result==='failed')hint.textContent='효과음 재생 실패 · 음원 또는 출력 장치를 확인하세요.';
 }catch{if(epoch!==playEpoch)continue;await ack(event,'failed');hint.textContent='효과음 재생 실패 · 음원 또는 출력 장치를 확인하세요.';}}}finally{busy=false;}}
 const watchdog=setInterval(()=>{if(Date.now()-lastContact>=25000){const lostOwner=owner;owner=crypto.randomUUID();lastContact=Date.now();stop();controller?.abort();navigator.sendBeacon('/api/effect-monitor/release',JSON.stringify({owner:lostOwner}));}},1000);
 window.addEventListener('beforeunload',()=>{closed=true;clearInterval(watchdog);controller?.abort();stop();navigator.sendBeacon('/api/effect-monitor/release',JSON.stringify({owner}));},{once:true});
 void(async()=>{while(!closed){try{controller=new AbortController();const requestedOwner=owner;const response=await fetch('/api/effect-monitor/poll?wait=20000&owner='+encodeURIComponent(requestedOwner),{cache:'no-store',signal:controller.signal});if(!response.ok)throw Error();const data=await response.json();if(closed)return;if(requestedOwner!==owner)continue;lastContact=Date.now();if(data.ownsPlayback===false){stop();await new Promise(r=>setTimeout(r,1000));continue;}if(generation!==null&&generation!==data.generation)stop();generation=data.generation;
 for(const row of data.events||[]){const event={...row,generation};if(queue.length>=32||queuedChars+event.source.length>48*1024*1024){await ack(event,'failed');hint.textContent='기다리는 효과음이 많아 몇 개는 건너뛰었어요.';}else{queuedChars+=event.source.length;queue.push(event);}}if(data.dropped||data.failed)hint.textContent=`효과음 확인 필요 · 누락 ${data.dropped} · 재생 실패 ${data.failed}`;void drain();
 }catch(error){if(closed)return;hint.textContent='효과음 연결을 다시 확인하고 있어요.';await new Promise(r=>setTimeout(r,1000));}}})();
}
