// 화면 사이를 잇는 움직임(2026-12-22 · 0.1.24 다듬기). 온 곳에서 나오고, 기다리게 하지 않고, 한 번에 하나만 움직여요.
import {MOVE,canMove,motion,resultStar,settle} from './motion.js';

const move=(el,frames,kind)=>motion(el,frames,MOVE[kind][0],0,MOVE[kind][1]);
const shown=rect=>rect?.width>0&&rect.height>0;

/** 고른 표시가 앞 칸(또는 미리 재 둔 앞 칸의 자리)에서 새 칸으로 미끄러져요. */
export function glide(prev,next){
  if(!prev||!next||prev===next||!canMove())return;
  const from=prev.getBoundingClientRect?.()||prev,to=next.getBoundingClientRect();
  if(!shown(from)||!shown(to))return;
  next.querySelector(':scope>.muGlide')?.remove();
  const mark=document.createElement('span');
  mark.className='muGlide';mark.setAttribute('aria-hidden','true');
  const look=getComputedStyle(next);
  mark.style.background=look.backgroundColor;mark.style.boxShadow=look.boxShadow;
  next.append(mark);next.classList.add('muGliding');
  const end=()=>{mark.remove();next.classList.remove('muGliding');};
  const run=move(mark,{translate:[`${from.left-to.left}px ${from.top-to.top}px`,'0px 0px']},'in');
  if(!run)return end();
  run.onfinish=run.oncancel=end;
}

/** 하나만 고르는 단추 줄: 고른 바탕이 앞 칸에서 새 칸으로 미끄러져요. 여러 개를 켜는 줄은 건드리지 않아요. 누르면 줄 안을 다시 그리는 곳도 있어서 앞 칸은 자리만 재 둬요. */
export function pills(doc=document){
  const chosen=line=>[...line.children].filter(b=>b.matches('button[aria-pressed=true],button[aria-selected=true]'));
  const plain=/^(transparent|rgba\(.*, 0\))$/;
  doc.addEventListener('click',event=>{
    const button=event.target.closest?.('button[aria-pressed],button[role=tab]'),line=button?.parentElement;
    if(!line||!canMove())return;
    const before=chosen(line);
    if(before.length!==1||before[0]===button)return;
    const from=before[0].getBoundingClientRect(),place=[...line.children].indexOf(button);
    let left=6;
    const seek=()=>{
      if(!line.isConnected)return;
      const now=chosen(line);
      if(now.length===1&&now[0]===line.children[place]){
        const look=getComputedStyle(now[0]);
        if(/static|relative/.test(look.position)&&!plain.test(look.backgroundColor))glide(from,now[0]);
      }else if(--left)requestAnimationFrame(seek);
    };
    requestAnimationFrame(seek);
  },true);
}

/** 새 화면은 메뉴를 옮긴 쪽에서 살짝 올라오거나 내려와요. 화면에 붙박인 것(fixed)은 자리가 흔들리지 않게 두어요. */
export function screenIn(root,down=true){
  if(!canMove())return;
  // 방송 화면만 아래 줄이 화면에 붙박여 있어서 칸마다 따로 움직여요.
  const parts=root.querySelector('#onAir')||root.id==='onAir'?[...root.children].filter(el=>getComputedStyle(el).position!=='fixed'):[root];
  for(const el of parts){
    move(el,{translate:[`0px ${down?12:-12}px`,'0px 0px'],opacity:[.35,1]},'in');
  }
}

/** 앞 화면의 그림이 커지며(작아지며) 새 화면의 같은 그림이 돼요. */
export function growFrom(from,el){
  const to=el?.getBoundingClientRect();
  if(!shown(from)||!shown(to))return;
  const size=Math.max(.05,Math.min(4,from.width/to.width));
  const x=from.left+from.width/2-to.left-to.width/2,y=from.top+from.height/2-to.top-to.height/2;
  return move(el,{translate:[`${x}px ${y}px`,'0px 0px'],scale:[String(size),'1'],opacity:[.6,1]},'grow');
}

/** 놀이 목록에서 고른 그림이 놀이 화면으로 커져요. 돌아오면 그 칸이 살짝 자리를 잡아요. */
export function playDoors(root){
  let from=null,id='',until=0;
  root.addEventListener('click',event=>{
    const tile=event.target.closest?.('[data-act^="open:"]');
    if(!tile||!root.contains(tile))return;
    from=(tile.querySelector('.gamePic,img')||tile).getBoundingClientRect();id=tile.dataset.act;until=Date.now()+1500;
  },true);
  let inside=!!root.querySelector('.stg');
  const watch=new MutationObserver(()=>{
    const stage=root.querySelector('.stg');
    if(!!stage===inside)return;
    if(stage){
      if(!stage.getBoundingClientRect().height)return;
      if(Date.now()<until)growFrom(from,stage);
    }else{
      const tile=id&&root.querySelector(`[data-act="${CSS.escape(id)}"]`);
      if(!tile)return;
      settle(tile.querySelector('.gamePic,img')||tile,MOVE.in[0]);
    }
    inside=!!stage;
  });
  watch.observe(root,{childList:true,subtree:true});
  return()=>watch.disconnect();
}

/** 방송이 켜진 순간: 준비 화면의 휴대폰이 방송 화면의 휴대폰 자리로 옮겨 가고, 방송 중 글자에 별이 한 번 떠요. */
export function onAirMoment(from,root){
  // 휴대폰 자리가 정해지는 것은 한두 프레임 뒤예요.
  let left=20;
  const place=()=>{
    const phone=root.querySelector('#v13 .phone');
    if(!root.isConnected||!canMove())return;
    const run=growFrom(from,phone);
    if(!run){if(--left)requestAnimationFrame(place);return;}
    // 옮겨 가는 동안만 휴대폰이 채팅 칸 위로 지나가요.
    const box=phone.closest('#v13');box.classList.add('muLift');
    run.onfinish=run.oncancel=()=>box.classList.remove('muLift');
  };
  place();
  const sign=root.querySelector('#phase');
  if(!sign||!canMove())return;
  resultStar(sign);
  setTimeout(()=>sign.querySelector(':scope>.muTick')?.remove(),1600);
}
