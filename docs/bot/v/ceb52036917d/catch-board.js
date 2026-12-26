// 캐치마인드 그림판(2026-10-09 도형·채우기): 펜·지우개·동그라미·세모·네모·다이아몬드·별·채우기, 테두리/채운 도형, 색·굵기, 되돌리기·다시 하기·전부 지우기.
// 그림 칸(.catch-canvas, 900×900)에만 확정된 그림이 남고, 도형을 끄는 동안의 미리 보기·붓 크기 동그라미는 위에 겹친 칸(.catch-overlay)에만 그린다
// → 방송 배경으로 보내는 그림(image())은 그림 칸 그대로(보이던 픽셀 그대로)다. 계산은 catch-draw.js.
// 마우스·펜·터치는 모두 포인터 이벤트로 같게 다룬다(손가락 두 개는 첫 손가락만).
import {TOOLS,isShape,shapeBox,shapeAspect,shapeTooSmall,paintShape,floodFill,hexToRgba,UndoStack} from './catch-draw.js';
export const BOARD_SIZE=900;
export const COLORS=Object.freeze(['#111111','#9e9e9e','#ffffff','#e53935','#ff8fb1','#fb8c00','#fdd835','#43a047','#7ec8ff','#1e88e5','#8e24aa','#6d4c41']);
export const COLOR_NAMES=Object.freeze({'#111111':'검정','#9e9e9e':'회색','#ffffff':'흰색','#e53935':'빨강','#ff8fb1':'분홍','#fb8c00':'주황','#fdd835':'노랑','#43a047':'초록','#7ec8ff':'하늘','#1e88e5':'파랑','#8e24aa':'보라','#6d4c41':'갈색'});
export const SIZES=Object.freeze([[5,'가는 선'],[10,'보통'],[24,'굵은 선']]);
export const ERASER_SCALE=2;
// 도구 그림(선만, 글자색을 따른다).
const ICONS={
 pen:'<path d="M4 20l1.2-4.6L15.6 5a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"/><path d="M13.5 7.1l3.4 3.4"/>',
 eraser:'<path d="M8.5 19.5h11"/><path d="M4.6 14.6l8.9-8.9a2 2 0 0 1 2.8 0l3 3a2 2 0 0 1 0 2.8L12 18.8H8.8z"/><path d="M9.2 10l5.8 5.8"/>',
 circle:'<circle cx="12" cy="12" r="7.5"/>',
 triangle:'<path d="M12 4.5l8 14.5H4z"/>',
 rect:'<rect x="4.5" y="5.5" width="15" height="13" rx="1"/>',
 diamond:'<path d="M12 3.5l8 8.5-8 8.5-8-8.5z"/>',
 star:'<path d="M12 3.8l2.5 5.3 5.7.7-4.2 3.9 1.1 5.7L12 16.6l-5.1 2.8 1.1-5.7-4.2-3.9 5.7-.7z"/>',
 fill:'<path d="M5 11.5l6.5-6.5 7 7-6.5 6.5a2 2 0 0 1-2.8 0L5 14.3a2 2 0 0 1 0-2.8z"/><path d="M5.2 12h13"/><path d="M20 15.5c.9 1.3 1.4 2.2 1.4 2.9a1.4 1.4 0 0 1-2.8 0c0-.7.5-1.6 1.4-2.9z"/>',
 filled:'<rect x="4.5" y="5.5" width="15" height="13" rx="1" fill="currentColor"/>',
 undo:'<path d="M9 7L4.5 11.5 9 16"/><path d="M5 11.5h9.5a5 5 0 0 1 0 10H12"/>',
 redo:'<path d="M15 7l4.5 4.5L15 16"/><path d="M19 11.5H9.5a5 5 0 0 0 0 10H12"/>'
};
const svg=name=>`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

export function createCatchBoard({onChange=()=>{}}={}){
 const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
 const iconButton=(name,label,title,cls='catch-tool')=>{const b=node('button',cls);b.type='button';b.innerHTML=`${svg(name)}<span>${label}</span>`;b.title=title;b.setAttribute('aria-label',label);return b;};
 const S=BOARD_SIZE;
 const el=node('div','catch-main');
 // ── 도구 줄 ──
 const toolbar=node('div','catch-toolbar');toolbar.setAttribute('role','toolbar');toolbar.setAttribute('aria-label','그림 도구');
 const toolGroup=node('div','catch-tool-group');
 const toolButtons=new Map();
 // 채운 도형(테두리만 ↔ 안까지 채움): 도형 다섯 바로 뒤
 const filledButton=iconButton('filled','채운 도형','채운 도형 · 켜면 도형 안을 지금 색으로 채워 그려요(끄면 테두리만)','catch-tool catch-filled');
 filledButton.setAttribute('aria-pressed','false');filledButton.onclick=()=>setFilled(!filled);
 for(const t of TOOLS){
  const tip=t.id==='eraser'?`지우개 (${t.keyLabel}) · 선 굵기의 2배로 지워요`:t.id==='fill'?`채우기 (${t.keyLabel}) · 한 번 누르면 이어진 칸이 지금 색으로 채워져요`:t.shape?`${t.label} (${t.keyLabel}) · 끌어서 크기를 정해요 · Shift 를 누르고 끌면 반듯하게`:`펜 (${t.keyLabel})`;
  const b=iconButton(t.id,t.label,tip);b.dataset.tool=t.id;b.setAttribute('aria-pressed','false');b.onclick=()=>setTool(t.id);toolButtons.set(t.id,b);toolGroup.append(b);
  if(t.id==='star')toolGroup.append(filledButton);
  if(t.id==='eraser'||t.id==='star')toolGroup.append(node('span','catch-sep'));
 }
 const undoButton=iconButton('undo','되돌리기','되돌리기 (Ctrl+Z)','catch-tool catch-history');undoButton.onclick=()=>undo();
 const redoButton=iconButton('redo','다시 하기','다시 하기 (Ctrl+Y)','catch-tool catch-history');redoButton.onclick=()=>redo();
 const historyGroup=node('div','catch-history-group');historyGroup.append(undoButton,redoButton);
 toolGroup.append(historyGroup);
 const optionGroup=node('div','catch-tool-group catch-options');
 const swatches=node('div','swatches');swatches.setAttribute('role','group');swatches.setAttribute('aria-label','색');
 for(const c of COLORS){const b=node('button','swatch');b.type='button';b.dataset.c=c;b.style.background=c;b.title=COLOR_NAMES[c]||c;b.setAttribute('aria-label',`${COLOR_NAMES[c]||c} 색`);b.onclick=()=>setColor(c);swatches.append(b);}
 const custom=node('input','catch-custom-color');custom.type='color';custom.value='#ff5722';custom.title='다른 색 고르기';custom.setAttribute('aria-label','다른 색 고르기');
 custom.addEventListener('input',()=>setColor(custom.value));
 swatches.append(custom);
 const sizes=node('div','sizes');sizes.setAttribute('role','group');sizes.setAttribute('aria-label','선 굵기');
 for(const [s,label] of SIZES){const b=node('button','small secondary catch-size');b.type='button';b.dataset.s=String(s);b.title=`${label} (${s})`;b.innerHTML=`<i style="width:${Math.max(3,Math.round(s/2.4))}px;height:${Math.max(3,Math.round(s/2.4))}px"></i><span>${label}</span>`;b.onclick=()=>setSize(s);sizes.append(b);}
 const clearButton=node('button','small secondary catch-clear','전부 지우기');clearButton.type='button';clearButton.title='그림을 모두 지워요(되돌리기로 되살릴 수 있어요)';clearButton.onclick=()=>clearAll();
 optionGroup.append(swatches,sizes,clearButton);
 toolbar.append(toolGroup,optionGroup);
 // ── 그림 칸 + 겹친 칸 ──
 const board=node('div','catch-board');
 const canvas=node('canvas','catch-canvas');canvas.width=S;canvas.height=S;canvas.setAttribute('aria-label','캐치마인드 그림판');
 const overlay=node('canvas','catch-overlay');overlay.width=S;overlay.height=S;overlay.setAttribute('aria-hidden','true');
 board.append(canvas,overlay);
 el.append(toolbar,board);
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),octx=overlay.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,S,S);ctx.lineCap='round';ctx.lineJoin='round';

 let tool='pen',color='#111111',size=10,filled=false;
 const stack=new UndoStack(25);
 const read=()=>{try{return ctx.getImageData(0,0,S,S);}catch{return null;}};
 const remember=(kind,image=read())=>{if(image)stack.push({kind,image});paintHistory();};
 const paintHistory=()=>{undoButton.disabled=!stack.canUndo;redoButton.disabled=!stack.canRedo;};
 function setTool(id){if(!TOOLS.some(t=>t.id===id))return;cancelGesture();tool=id;board.dataset.tool=id;for(const [k,b] of toolButtons)b.setAttribute('aria-pressed',String(k===id));clearOverlay();}
 function setFilled(on){filled=Boolean(on);filledButton.setAttribute('aria-pressed',String(filled));}
 function setColor(c){color=c;for(const x of swatches.querySelectorAll('.swatch'))x.classList.toggle('on',x.dataset.c===c);custom.classList.toggle('on',!COLORS.includes(c));}
 function setSize(s){size=s;for(const x of sizes.children)x.classList.toggle('on',Number(x.dataset.s)===s);}
 const clearOverlay=()=>octx.clearRect(0,0,S,S);
 function undo(){cancelGesture();const now=read();if(!now)return;const e=stack.undo(now);if(e){ctx.putImageData(e.image,0,0);onChange();}paintHistory();}
 function redo(){cancelGesture();const now=read();if(!now)return;const e=stack.redo(now);if(e){ctx.putImageData(e.image,0,0);onChange();}paintHistory();}
 function clearAll(){cancelGesture();remember('clear');ctx.fillStyle='#fff';ctx.fillRect(0,0,S,S);onChange();}

 // ── 그리기 ──
 const pos=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*S/(r.width||S),y:(e.clientY-r.top)*S/(r.height||S)};};
 const lineWidth=()=>tool==='eraser'?size*ERASER_SCALE:size;
 const ink=()=>tool==='eraser'?'#ffffff':color;
 let active=null; // {id,kind:'line'|'shape',start,last,shift}
 const segment=(a,b)=>{ctx.strokeStyle=ink();ctx.lineWidth=lineWidth();ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();};
 const shapeOf=(g,shift)=>shapeBox(g.start,g.last,shift,shapeAspect(tool));
 const preview=()=>{clearOverlay();if(!active||active.kind!=='shape')return;const box=shapeOf(active,active.shift);if(!shapeTooSmall(box))paintShape(octx,tool,box,{color,size,filled});};
 const brush=p=>{clearOverlay();if(tool!=='pen'&&tool!=='eraser')return;octx.save();octx.lineWidth=1.5;octx.strokeStyle='#5b5f6b';octx.setLineDash?.([4,3]);octx.beginPath();octx.arc(p.x,p.y,Math.max(2,lineWidth()/2),0,Math.PI*2);octx.stroke();octx.restore();};
 function fillAt(p){
  const rgba=hexToRgba(color);const image=read();if(!rgba||!image)return;
  const before=ctx.createImageData?ctx.createImageData(S,S):null;if(!before)return;before.data.set(image.data);
  const changed=floodFill(image,p.x,p.y,rgba);
  if(!changed)return;
  remember('fill',before);ctx.putImageData(image,0,0);onChange();
 }
 function cancelGesture(){if(active?.kind==='shape'){active=null;clearOverlay();}else active=null;}
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0&&e.pointerType==='mouse')return;
  // 다른 손가락은 무시. 같은 포인터가 다시 눌렸다면 떼기를 놓친 것 — 그 동작은 접고 새로 시작한다.
  if(active){if(e.pointerId!==active.id)return;cancelGesture();}
  e.preventDefault?.();
  try{canvas.setPointerCapture(e.pointerId);}catch{}
  const p=pos(e);
  if(tool==='fill'){fillAt(p);return;}
  if(isShape(tool)){active={id:e.pointerId,kind:'shape',start:p,last:p,shift:e.shiftKey,before:read()};preview();return;}
  remember(tool==='eraser'?'eraser':'pen');
  active={id:e.pointerId,kind:'line',last:p};clearOverlay();
  segment(p,{x:p.x+0.1,y:p.y+0.1});onChange();
 });
 canvas.addEventListener('pointermove',e=>{
  if(!active){if(e.pointerType==='mouse'||e.pointerType==='pen')brush(pos(e));return;}
  if(e.pointerId!==active.id)return;
  if(active.kind==='shape'){active.last=pos(e);active.shift=e.shiftKey;preview();return;}
  const points=typeof e.getCoalescedEvents==='function'?e.getCoalescedEvents():[];
  for(const ev of points.length?points:[e]){const p=pos(ev);segment(active.last,p);active.last=p;}
 });
 const finish=e=>{
  if(!active||e.pointerId!==active.id)return;
  const g=active;active=null;
  if(g.kind!=='shape')return;
  if(e.type!=='pointercancel'){g.last=pos(e);g.shift=e.shiftKey;}
  clearOverlay();
  const box=shapeOf(g,g.shift);
  if(e.type==='pointercancel'||shapeTooSmall(box))return;
  remember('shape',g.before);paintShape(ctx,tool,box,{color,size,filled});onChange();
 };
 canvas.addEventListener('pointerup',finish);canvas.addEventListener('pointercancel',finish);
 canvas.addEventListener('lostpointercapture',e=>{if(active&&e.pointerId===active.id)finish({type:'pointercancel',pointerId:e.pointerId});});
 canvas.addEventListener('pointerleave',()=>{if(!active)clearOverlay();});
 // Shift 를 누르거나 떼면 끌던 도형 미리 보기를 바로 맞춘다.
 const shiftKey=e=>{if(e.key==='Shift'&&active?.kind==='shape'){active.shift=e.type==='keydown';preview();}};
 // 단축키(그림판 창 안에서, 글 칸에 쓰는 중이 아닐 때): 도구 글자 · Ctrl+Z 되돌리기 · Ctrl+Y / Ctrl+Shift+Z 다시 하기
 function keydown(e){
  shiftKey(e);
  const t=e.target,typing=t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable);
  if(typing||e.isComposing||e.altKey||e.metaKey)return false;
  if(e.ctrlKey){
   if(e.code==='KeyZ'&&!e.shiftKey){undo();return true;}
   if(e.code==='KeyY'||(e.code==='KeyZ'&&e.shiftKey)){redo();return true;}
   return false;
  }
  if(e.shiftKey)return false;
  const t2=TOOLS.find(x=>x.key===e.code);if(t2){setTool(t2.id);return true;}
  return false;
 }
 setTool('pen');setColor(color);setSize(size);setFilled(false);paintHistory();
 return{
  el,canvas,overlay,
  // 방송 배경으로 보낼 그림(PNG base64, 머리글 없이) — 그림 칸 그대로.
  image:()=>canvas.toDataURL('image/png').replace(/^data:image\/png;base64,/,''),
  setTool,setColor,setSize,setFilled,undo,redo,clearAll,
  keydown,keyup:shiftKey,cancel:cancelGesture,
  state:()=>({tool,color,size,filled,canUndo:stack.canUndo,canRedo:stack.canRedo,history:stack.undos.map(e=>e.kind),redo:stack.redos.map(e=>e.kind)})
 };
}
