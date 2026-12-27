// 거래 목록은 최근 줄만 먼저 받고, 한 사람을 열면 그 사람의 옛 거래까지 이어 받아요(2026-12-24). 청취자 화면과 통장 화면이 같이 써요.
export const RECENT=1000;
// 거래에는 번호가 있어요. 번호가 없는 줄(고침 · 다른 기기에서 온 후원)은 내용으로 봐요.
const name=r=>r.tx||JSON.stringify([r.at,r.unit,r.field,r.amount,r.before,r.after,r.reason,r.type]);
export function joinLogs(a,b){
 if(!b.length)return a;
 const got=new Set(a.map(name)),more=b.filter(r=>!got.has(name(r)));
 return more.length?[...a,...more].sort((x,y)=>(y.at||0)-(x.at||0)):a;
}
/** ask({number,unit,after}) → {logs,next}. 한 번에 한 쪽씩, 같은 쪽을 겹쳐 부르지 않아요. */
export function oldTrades(ask){
 const kept=new Map();let turn=0,fed=[];
 const key=(number,unit)=>number+':'+(unit??''),mine=k=>fed.filter(r=>(k.number===undefined||r.number===k.number)&&(k.unit===undefined||r.unit===k.unit));
 return {
  clear(){turn++;kept.clear();},
  // 최근 목록이 새로 올 때마다 불러요. 받은 옛 줄에 이어 둬요. 그사이 거래가 너무 많아 앞 목록의 맨 위 줄이 새 목록에 없으면
  // 가운데가 비는 것이라 받은 것을 버리고 false 를 돌려줘요(다시 받으면 모두 나와요). more: 이 목록 말고 옛 거래가 더 있어요.
  feed(logs,more){
   const top=fed.find(r=>r.tx)?.tx,gap=!!more&&!!top&&!logs.some(r=>r.tx===top);
   fed=logs;if(gap){this.clear();return false;}
   for(const k of kept.values())if(k.logs)k.logs=joinLogs(k.logs,mine(k));
   return true;
  },
  // 받은 옛 줄과 목록에 새로 온 줄을 합쳐요
  rows(number,unit,recent){return joinLogs(kept.get(key(number,unit))?.logs||[],recent);},
  opened(number,unit){return !!kept.get(key(number,unit))?.logs;},
  ended(number,unit){const k=kept.get(key(number,unit));return !!k?.logs&&!k.next;},
  load(number,unit){
   const id=key(number,unit),now=turn;let k=kept.get(id);
   if(!k)kept.set(id,k={number,unit});
   if(k.busy)return k.busy;
   if(k.logs&&!k.next)return Promise.resolve(false);
   return k.busy=ask({number,...(unit===undefined?{}:{unit}),...(k.next?{after:k.next}:{})}).then(d=>{
    if(now!==turn)return false; // 그사이 목록이 바뀌었어요
    k.logs=joinLogs(joinLogs(k.logs||[],d.logs),mine(k));k.next=d.next;return true;
   }).finally(()=>{k.busy=null;});
  }
 };
}
/** 내역 창. 가진 줄을 바로 보이고, 옛 거래가 더 있으면(more) 이어서 채워요. */
export function tradeBox({box,trades,number,unit,recent,pick,more,row,none,button,fail}){
 const host=document.createElement('div');box.append(host);
 const draw=()=>{
  const list=trades.rows(number,unit,recent()).filter(pick);
  host.innerHTML=list.map(row).join('')||(more&&!trades.opened(number,unit)?'<p class="pEmpty" data-late>불러오는 중…</p>':none);
  if(more&&trades.opened(number,unit)&&!trades.ended(number,unit))host.insertAdjacentHTML('beforeend',button);
 };
 // 받는 사이 목록이 새로 와서 버려졌으면 한 번 더 받아요
 const next=again=>trades.load(number,unit).then(()=>{if(!box.isConnected)return;if(!again&&!trades.opened(number,unit))return next(true);draw();}).catch(e=>{if(!box.isConnected)return;host.querySelector('[data-late]')?.remove();host.insertAdjacentHTML('beforeend','<p class="pEmpty" data-failed>옛 기록을 받지 못했어요. 더 보기를 누르면 다시 받아요.</p>'+button);fail(e);});
 host.addEventListener('click',e=>{const b=e.target.closest('[data-older]');if(b){b.remove();host.querySelector('[data-failed]')?.remove();void next(false);}});
 draw();if(more)void next(false);
 return box;
}
/** 지난 목록이 있으면 old 로 먼저 알려 주고, 새 목록을 돌려줘요. */
export async function readBook({last,key,get,old}){
 if(!last)return get();
 let now;const {dropped}=await last.open(key,get,(d,how)=>{if(how.old)old(d);else now=d;});
 return dropped||!now?get():now;
}
/** 다시 그리기 전에 부르고, 그린 뒤에 돌려받은 것을 불러요: 스크롤과 찾기 칸의 커서가 남아요. */
export function keepPlace(root){
 const tops=['.pList','.pDetail'].map(s=>[s,root.querySelector(s)?.scrollTop||0]),i=root.querySelector('input[type=search]'),at=i&&i===document.activeElement?[i.selectionStart,i.selectionEnd]:null;
 return()=>{
  for(const [s,top] of tops){const el=root.querySelector(s);if(el&&top)el.scrollTop=top;}
  if(at){const n=root.querySelector('input[type=search]');n?.focus();n?.setSelectionRange(...at);}
 };
}
