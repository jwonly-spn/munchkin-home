const labels={like:'좋아요',spoon:'스푼','paid-heart':'하트 지원',temperature:'애청온도'};
// 표시는 1.5px 단색 선 아이콘(2026-11-17 A6 — 예전 ♡ ✦ ♥ 🌡️ 글자·이모지를 바꿈). 고정 글(SVG)이라 innerHTML 로 넣는다.
const svg=body=>'<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
export const TOAST_ICONS=Object.freeze({
  like:svg('<path d="M8 13.2S2.6 10 2.6 6.3a2.7 2.7 0 0 1 5.4-1 2.7 2.7 0 0 1 5.4 1C13.4 10 8 13.2 8 13.2z"/>'),
  spoon:svg('<rect x="2.5" y="6" width="11" height="7.5" rx="1"/><path d="M2.5 9h11M8 6v7.5M8 6C6.5 3 4 3.5 4.8 5.5M8 6c1.5-3 4-2.5 3.2-.5"/>'),
  'paid-heart':svg('<circle cx="8" cy="8" r="5.75"/><path d="M8 10.6S5.4 9.1 5.4 7.3a1.3 1.3 0 0 1 2.6-.5 1.3 1.3 0 0 1 2.6.5C10.6 9.1 8 10.6 8 10.6z"/>'),
  temperature:svg('<path d="M6.5 9.3V3.5a1.5 1.5 0 0 1 3 0v5.8a2.75 2.75 0 1 1-3 0z"/><path d="M8 7v3.5"/>')
});
// 기다리는 줄(2026-10-11): 모두 12개까지, 그 가운데 애청온도는 3개까지(넘으면 가장 오래된 애청온도부터 뺀다).
// 12개를 넘으면 오래된 좋아요·애청온도부터 빼고, 스푼 후원·하트 지원은 빼지 않는다(예전에는 애청온도가 몰리면 후원 알림이 밀려났다).
export const TOAST_QUEUE_MAX=12,TOAST_TEMP_MAX=3;
const GIFTS=new Set(['spoon','paid-heart']);
export function trimToastQueue(queue,{max=TOAST_QUEUE_MAX,tempMax=TOAST_TEMP_MAX}={}){
  let temps=queue.filter(x=>x.kind==='temperature').length;
  for(let i=0;temps>tempMax&&i<queue.length;)if(queue[i].kind==='temperature'){queue.splice(i,1);temps--;}else i++;
  for(let i=0;queue.length>max&&i<queue.length;)if(!GIFTS.has(queue[i].kind))queue.splice(i,1);else i++;
  return queue;
}
// skip(kind): 팝업 알림(시청 화면 위 큰 알림 — popup-controller.js)으로 받는 종류는 작은 알림을 띄우지 않는다(겹치지 않게). 애청온도는 늘 작은 알림.
export function setupActivityToasts({now=Date.now,skip=()=>false}={}) {
  const lane=document.createElement('div');lane.className='activity-toasts';lane.setAttribute('aria-live','polite');lane.setAttribute('aria-atomic','false');
  document.querySelector('.chat-panel').append(lane);
  const mountedAt=now();let epoch=null,after=0,queue=[],active=[];
  function reset(){queue=[];for(const item of active)clearTimeout(item.timer);active=[];lane.replaceChildren();}
  // 애청온도(2026-10-10): "애청온도 37.0°" 처럼 숫자만(숫자를 모르면 "애청온도 ↑"). 같은 사람 것을 더하지 않는다.
  function text(item) {item.message.textContent=item.kind==='temperature'?`${labels.temperature} ${item.short||'↑'}`:`${labels[item.kind]} +${item.count.toLocaleString('ko-KR')}`;}
  function remove(item){clearTimeout(item.timer);item.node.remove();active=active.filter(x=>x!==item);pump();}
  function pump(){
    while(active.length<2&&queue.length){
      const row=queue.shift();if(now()-row.receivedAt>15000)continue;
      const node=document.createElement('div');node.className=`activity-toast ${row.kind}`;
      const icon=document.createElement('span');icon.className='activity-icon';icon.innerHTML=TOAST_ICONS[row.kind];icon.setAttribute('aria-hidden','true');
      const content=document.createElement('div');content.className='activity-content';
      const name=document.createElement('strong');name.textContent=row.nickname||'청취자';name.title=row.nickname||'';
      const message=document.createElement('span');content.append(name,message);node.append(icon,content);lane.append(node);
      const item={...row,node,message,shownAt:now()};text(item);item.timer=setTimeout(()=>remove(item),row.kind==='temperature'?4500:3200);active.push(item);
    }
  }
  function update(snapshot){
    if(epoch!==snapshot.epoch){reset();epoch=snapshot.epoch;after=0;}
    if(snapshot.state!=='connected'){reset();return;}
    for(const row of snapshot.activities||[]){
      if(!Number.isSafeInteger(row.seq)||row.seq<=after)continue;after=row.seq;
      if(!labels[row.kind]||!Number.isSafeInteger(row.count)||row.count<=0||typeof row.nickname!=='string'||!Number.isFinite(row.receivedAt)||row.receivedAt<mountedAt||now()-row.receivedAt>15000)continue;
      // 축하 순간(대격변 묶음 1): 방금 온 스푼 후원을 mk-feel.js 에 알린다 — 정한 수 이상이면 DJ 화면에만 폭죽(방송 화면·소리엔 안 나감)
      if(row.kind==='spoon'){try{dispatchEvent(new CustomEvent('mk:celebrate',{detail:{count:row.count}}));}catch{}}
      try{if(row.kind!=='temperature'&&skip(row.kind))continue;}catch{}
      if(row.kind==='temperature'){queue.push({...row,short:typeof row.short==='string'?row.short.slice(0,40):''});trimToastQueue(queue);pump();continue;}
      const same=active.find(x=>x.kind===row.kind&&x.userId===row.userId&&now()-x.shownAt<2200);
      if(same){same.count+=row.count;text(same);continue;}
      const waiting=queue.find(x=>x.kind===row.kind&&x.userId===row.userId);
      if(waiting){waiting.count+=row.count;waiting.receivedAt=row.receivedAt;}else queue.push({...row});
      trimToastQueue(queue);pump();
    }
  }
  window.addEventListener('pagehide',reset,{once:true});
  return {update,reset,get after(){return after;}};
}
