// 떠 있는 작은 창(놀이 · 보스전)을 잡아 옮기고, 가장자리를 끌어 크기를 바꿔요(2026-12-28 지원 님 "왼쪽으로 늘리면 위로도 같이 커지게", "창 위치도 자유자재로").
//  크기는 창 전체의 배율(CSS zoom) 하나라 어느 쪽을 끌어도 가로 세로가 같은 비율로 커져요. 끄는 쪽의 맞은편은 그 자리에 있고, 옆만 끌면 아래쪽이 그대로라 위로 자라요.
//  자리와 크기를 기억하고 놓는 것은 부르는 쪽 몫이에요. 여기서는 재고 알려 주기만 해요.
const SIDES=['n','s','w','e','nw','ne','sw','se'],MIN_W=180,EDGE=8,SLIP=4;
const CSS=`.pipGrip{position:absolute;z-index:3;touch-action:none}
.pipGrip[data-side=n]{top:0;left:0;right:0;height:5px;cursor:ns-resize}.pipGrip[data-side=s]{bottom:0;left:0;right:0;height:6px;cursor:ns-resize}
.pipGrip[data-side=w]{left:0;top:0;bottom:0;width:7px;cursor:ew-resize}.pipGrip[data-side=e]{right:0;top:0;bottom:0;width:6px;cursor:ew-resize}
.pipGrip[data-side=nw]{left:0;top:0;width:16px;height:16px;cursor:nwse-resize}.pipGrip[data-side=ne]{right:0;top:0;width:9px;height:9px;cursor:nesw-resize}
.pipGrip[data-side=sw]{left:0;bottom:0;width:14px;height:14px;cursor:nesw-resize}.pipGrip[data-side=se]{right:0;bottom:0;width:14px;height:14px;cursor:nwse-resize}
.pipGrip[data-side=nw]::after{content:'';position:absolute;left:4px;top:4px;width:6px;height:6px;border:solid currentColor;border-width:2px 0 0 2px;border-radius:3px 0 0;opacity:.45}
@media(pointer:coarse){.pipGrip[data-side=nw]{width:26px;height:26px}.pipGrip[data-side=w]{width:12px}.pipGrip[data-side=n]{height:8px}}`;

/** 끄는 쪽과 끈 거리(배율 1의 px)로 새 배율을 셈해요. from: {w,h,k}, room: {W,H} 창이 뜨는 화면. */
export function pullScale(side,dx,dy,{w,h,k},{W,H}){
 const wide=side.includes('w')?(w-dx)/w:side.includes('e')?(w+dx)/w:null,tall=side.includes('n')?(h-dy)/h:side.includes('s')?(h+dy)/h:null;
 // 모서리는 더 많이 끈 쪽을 따라요
 const r=wide==null?tall:tall==null?wide:Math.abs(wide-1)>Math.abs(tall-1)?wide:tall;
 const least=Math.min(k,MIN_W*k/w),most=k*Math.min((W-EDGE*2)/w,(H-EDGE*2)/h);
 return Math.max(Math.min(least,most),Math.min(most,k*r));
}
/** 크기가 바뀐 뒤의 자리: 끄는 쪽의 맞은편을 붙잡아요. */
export function pullPlace(side,{w,h,right,bottom},size){
 return {right:side.includes('e')?right-(size.w-w):right,bottom:side.includes('s')?bottom-(size.h-h):bottom};
}

/** root: 손잡이를 넣을 곳 · grab: 잡고 옮길 곳들. measure(): 지금 {w,h,right,bottom,W,H,k,z}(배율 1의 px, z 는 화면 배율).
 *  start(kind): 잡은 순간 · move(at) · size(k): 배율을 바꾸고 새 크기 {w,h} 를 돌려줘요 · end(kind). → {on(): 끄는 중인지, dispose()} */
export function pipDrag({doc,root,grab,measure,start,move,size,end}){
 const style=doc.createElement('style'),grips=SIDES.map(side=>{const g=doc.createElement('i');g.className='pipGrip';g.dataset.side=side;g.setAttribute('aria-hidden','true');return g;});
 style.textContent=CSS;root.append(style,...grips);
 let from=null;
 const off=new AbortController(),listen=(el,name,fn)=>el.addEventListener(name,fn,{signal:off.signal});
 const down=(el,side)=>e=>{
  if(from||e.button||!side&&e.target.closest('button,a,input,select,textarea,label'))return;
  const m=measure();
  from={side,x:e.clientX/m.z,y:e.clientY/m.z,id:e.pointerId,m,live:false};
  e.preventDefault();
  // 빨리 끌면 첫 움직임부터 얇은 손잡이 밖이라, 누를 때 바로 붙잡아요
  try{el.setPointerCapture(e.pointerId);}catch{}
 };
 const drag=e=>{
  if(!from||e.pointerId!==from.id)return;
  const dx=e.clientX/from.m.z-from.x,dy=e.clientY/from.m.z-from.y;
  if(!from.live){
   // 누르기만 한 것은 옮긴 것이 아니에요
   if(Math.hypot(dx,dy)<SLIP)return;
   from.live=true;
   start(from.side?'size':'move');from.m=measure();
  }
  const {m,side}=from;
  if(!side)return move({right:m.right-dx,bottom:m.bottom-dy});
  move(pullPlace(side,m,size(pullScale(side,dx,dy,m,m))));
 };
 const up=e=>{if(!from||e.pointerId!==from.id)return;const was=from;from=null;if(was.live)end(was.side?'size':'move');};
 for(const [el,side] of [...grab.map(el=>[el,'']),...grips.map(el=>[el,el.dataset.side])]){listen(el,'pointerdown',down(el,side));listen(el,'pointermove',drag);listen(el,'pointerup',up);listen(el,'pointercancel',up);listen(el,'lostpointercapture',up);}
 return {on:()=>!!from?.live,stop(){from=null;},dispose(){off.abort();style.remove();for(const g of grips)g.remove();}};
}
