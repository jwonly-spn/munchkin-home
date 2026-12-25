// PC 출력 전용. 창이 가려져도 구간 끝과 페이드는 오디오 시계가 맡는다.
export function scheduleClip(context,buffer,clip,volume){
 let start=Math.max(0,clip.start),end=Math.min(buffer.duration,clip.end??buffer.duration);
 if(!(end>start))throw Error('소리 구간이 원본 길이를 벗어났어요.');
 // 초 단위 뺄셈의 오차 때문에 끝에 한 샘플이 더 붙지 않게 원본 프레임으로 길이를 구한다.
 const rate=buffer.sampleRate;
 let length=end-start;
 if(rate){
  const first=Math.min(buffer.length-1,Math.round(start*rate));
  const last=Math.min(buffer.length,Math.max(first+1,Math.round(end*rate)));
  start=first/rate;
  length=(last-first)/rate;
 }
 const node=context.createBufferSource(),level=context.createGain(),edge=context.createGain();
 node.buffer=buffer;
 level.gain.value=Math.min(1,Math.max(0,volume));
 node.connect(level).connect(edge).connect(context.destination);
 const at=context.currentTime;
 if(clip.fade){
  const ramp=Math.min(.12,length/3);
  edge.gain.setValueAtTime(0,at);
  edge.gain.linearRampToValueAtTime(1,at+ramp);
  edge.gain.setValueAtTime(1,at+length-ramp);
  edge.gain.linearRampToValueAtTime(0,at+length);
 }
 node.start(at,start,length);
 return {node,level,at,length};
}

let output;
export async function playClip(event,active,context=output??=new AudioContext()){
 // 미리 읽는 동안의 정지까지 포함한다. 기존 대기열은 Audio와 같은 ended/pause를 쓴다.
 const handle=new EventTarget(),controller=new AbortController();
 let node,timer,rejectStart;
 const done=()=>{
  if(handle.ended)return;
  handle.ended=true;
  active.delete(handle);
  node?.disconnect();
  handle.dispatchEvent(new Event('ended'));
 };
 handle.pause=()=>{
  if(handle.ended)return;
  controller.abort();
  rejectStart?.(new DOMException('재생 취소','AbortError'));
  node?.stop();
  done();
 };
 active.add(handle);
 try{
  const cancelled=new Promise((_,reject)=>{
   rejectStart=reject;
   timer=setTimeout(()=>reject(Error('소리 재생 준비가 너무 오래 걸렸어요.')),15000);
  });
  const decoded=fetch(event.source,{signal:controller.signal}).then(r=>r.arrayBuffer()).then(bytes=>context.decodeAudioData(bytes));
  const [buffer]=await Promise.race([Promise.all([decoded,context.resume()]),cancelled]);
  if(handle.ended)throw new DOMException('재생 취소','AbortError');
  node=scheduleClip(context,buffer,event.audioClip,event.volume).node;
  node.onended=done;
  return handle;
 }catch(error){handle.pause();throw error;}
 finally{clearTimeout(timer);rejectStart=null;}
}
