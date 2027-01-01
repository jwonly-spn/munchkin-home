// 캐치마인드 그림판의 계산만 모은 곳(화면·DOM 없음, 2026-10-09): 도형 모양(끌어 그린 칸 → 꼭짓점), 채우기(같은 색 이어진 칸 칠하기), 되돌리기 칸.
// 그리는 화면은 catch-board.js 가 맡는다. 시험은 tests/split/catch-draw.test.mjs.

// 도구: 펜·지우개·도형 다섯·채우기. 단축키는 KeyboardEvent.code(한글 입력 중에도 같은 자리).
export const TOOLS=Object.freeze([
 {id:'pen',label:'펜',key:'KeyB',keyLabel:'B'},
 {id:'eraser',label:'지우개',key:'KeyE',keyLabel:'E'},
 {id:'circle',label:'동그라미',key:'KeyO',keyLabel:'O',shape:true},
 {id:'triangle',label:'세모',key:'KeyT',keyLabel:'T',shape:true},
 {id:'rect',label:'네모',key:'KeyR',keyLabel:'R',shape:true},
 {id:'diamond',label:'다이아몬드',key:'KeyD',keyLabel:'D',shape:true},
 {id:'star',label:'별',key:'KeyS',keyLabel:'S',shape:true},
 {id:'fill',label:'채우기',key:'KeyF',keyLabel:'F'}
].map(t=>Object.freeze(t)));
export const SHAPES=Object.freeze(TOOLS.filter(t=>t.shape).map(t=>t.id));
export const isShape=id=>SHAPES.includes(id);

// 별(꼭짓점 다섯): 안쪽 꼭짓점 반지름 비율(정오각별), 꼭짓점이 맨 위.
export const STAR_INNER=Math.sin(Math.PI/10)/Math.sin(3*Math.PI/10);
const STAR_UNIT=Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?STAR_INNER:1;return[r*Math.cos(a),r*Math.sin(a)];});
const STAR_MIN_X=Math.min(...STAR_UNIT.map(p=>p[0])),STAR_MAX_X=Math.max(...STAR_UNIT.map(p=>p[0]));
const STAR_MIN_Y=Math.min(...STAR_UNIT.map(p=>p[1])),STAR_MAX_Y=Math.max(...STAR_UNIT.map(p=>p[1]));
// 정오각별을 감싸는 칸의 가로:세로(약 1.05). Shift 로 끌면 이 비율을 지켜 찌그러지지 않는다.
export const STAR_ASPECT=(STAR_MAX_X-STAR_MIN_X)/(STAR_MAX_Y-STAR_MIN_Y);
export const shapeAspect=kind=>kind==='star'?STAR_ASPECT:1;

// 끌기 시작점 start → 지금 점 end 로 도형 칸 {x,y,w,h}(w·h ≥ 0). keep(Shift): 가로:세로를 aspect 로 지킨다
// (동그라미 = 정원, 네모 = 정사각형, 별 = 정오각별). 끈 방향(왼쪽·위로 끌기)은 그대로 둔다.
export function shapeBox(start,end,keep=false,aspect=1){
 const dx=end.x-start.x,dy=end.y-start.y;
 if(!keep)return{x:Math.min(start.x,end.x),y:Math.min(start.y,end.y),w:Math.abs(dx),h:Math.abs(dy)};
 const a=aspect>0?aspect:1,w=Math.max(Math.abs(dx),Math.abs(dy)*a),h=w/a;
 return{x:dx<0?start.x-w:start.x,y:dy<0?start.y-h:start.y,w,h};
}
// 너무 작게 끈 것(그냥 누른 것)은 도형으로 남기지 않는다.
export const MIN_SHAPE=3;
export const shapeTooSmall=box=>!box||Math.max(box.w,box.h)<MIN_SHAPE;

// 도형 칸 → 그릴 모양. 동그라미는 {type:'ellipse',cx,cy,rx,ry}, 나머지는 {type:'poly',points:[[x,y]…]}(닫힌 다각형).
export function shapePath(kind,box){
 const {x,y,w,h}=box,cx=x+w/2,cy=y+h/2;
 switch(kind){
  case 'circle':return{type:'ellipse',cx,cy,rx:w/2,ry:h/2};
  case 'rect':return{type:'poly',points:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]};
  case 'triangle':return{type:'poly',points:[[cx,y],[x+w,y+h],[x,y+h]]};
  case 'diamond':return{type:'poly',points:[[cx,y],[x+w,cy],[cx,y+h],[x,cy]]};
  case 'star':return{type:'poly',points:STAR_UNIT.map(([ux,uy])=>[x+(ux-STAR_MIN_X)/(STAR_MAX_X-STAR_MIN_X)*w,y+(uy-STAR_MIN_Y)/(STAR_MAX_Y-STAR_MIN_Y)*h])};
  default:throw Error('모르는 도형: '+kind);
 }
}
// 2D 그림판(ctx)에 도형을 그린다. 미리 보기(겹친 칸)와 확정(그림 칸)이 같은 함수를 써서 보이던 그대로 남는다.
// filled: 안을 칠하고 같은 색·굵기로 테두리도 그린다(모서리까지 꽉 차게).
export function paintShape(ctx,kind,box,{color='#111111',size=10,filled=false}={}){
 const p=shapePath(kind,box);
 ctx.save();
 ctx.lineWidth=size;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=color;ctx.fillStyle=color;
 ctx.beginPath();
 if(p.type==='ellipse')ctx.ellipse(p.cx,p.cy,Math.max(p.rx,0.01),Math.max(p.ry,0.01),0,0,Math.PI*2);
 else{ctx.moveTo(p.points[0][0],p.points[0][1]);for(const [px,py] of p.points.slice(1))ctx.lineTo(px,py);}
 ctx.closePath();
 if(filled)ctx.fill();
 ctx.stroke();
 ctx.restore();
}

// '#rrggbb'(또는 '#rgb') → [r,g,b,255]. 모르는 글이면 null.
export function hexToRgba(hex){
 const s=String(hex||'').trim().replace(/^#/,'');
 const full=/^[0-9a-f]{3}$/i.test(s)?s.replace(/./g,c=>c+c):s;
 if(!/^[0-9a-f]{6}$/i.test(full))return null;
 return[parseInt(full.slice(0,2),16),parseInt(full.slice(2,4),16),parseInt(full.slice(4,6),16),255];
}

// 채우기: 누른 칸과 같은 색(채널마다 tolerance 이내)으로 이어진 칸(위·아래·왼쪽·오른쪽)을 rgba 로 칠한다(한 줄씩 훑는 방식, 그림 한 장을 한 번만 읽는다).
// 선 가장자리의 반쯤 섞인 픽셀(안티에일리어싱)이 흰 테두리로 남지 않게, 칠한 칸 바로 옆 1px 가운데 누른 색과 edge 이내로 비슷한 픽셀도 함께 칠한다
// (선 아래로 1px 파고든다). 진한 선 픽셀(edge 보다 다름)은 그대로 둔다 — 여러 번 채워도 선이 가늘어지지 않는다.
// image: {width,height,data(Uint8ClampedArray RGBA)} — 그 자리에서 바꾼다. → 칠한 픽셀 수(0이면 바뀐 것 없음).
export const FILL_TOLERANCE=40;
export const FILL_EDGE=150;
export function floodFill(image,x,y,rgba,{tolerance=FILL_TOLERANCE,edge=FILL_EDGE}={}){
 const w=image?.width|0,h=image?.height|0,data=image?.data;
 if(!w||!h||!data||data.length<w*h*4||!Array.isArray(rgba)&&!ArrayBuffer.isView(rgba))return 0;
 x=Math.floor(x);y=Math.floor(y);
 if(!(x>=0&&y>=0&&x<w&&y<h))return 0;
 const i0=(y*w+x)*4,sr=data[i0],sg=data[i0+1],sb=data[i0+2],sa=data[i0+3];
 const fr=rgba[0]|0,fg=rgba[1]|0,fb=rgba[2]|0,fa=rgba.length>3?rgba[3]|0:255;
 if(sr===fr&&sg===fg&&sb===fb&&sa===fa)return 0;
 const near=(p,t)=>{const i=p*4;return Math.abs(data[i]-sr)<=t&&Math.abs(data[i+1]-sg)<=t&&Math.abs(data[i+2]-sb)<=t&&Math.abs(data[i+3]-sa)<=t;};
 const mask=new Uint8Array(w*h),open=p=>mask[p]===0&&near(p,tolerance);
 const stack=[x,y];let count=0;
 while(stack.length){
  const cy=stack.pop(),cx=stack.pop(),row=cy*w;
  if(!open(row+cx))continue;
  let lx=cx,rx=cx;
  while(lx>0&&open(row+lx-1))lx--;
  while(rx<w-1&&open(row+rx+1))rx++;
  for(let i=lx;i<=rx;i++)mask[row+i]=1;
  count+=rx-lx+1;
  for(const ny of [cy-1,cy+1]){
   if(ny<0||ny>=h)continue;
   const nrow=ny*w;let inSpan=false;
   for(let i=lx;i<=rx;i++){
    const ok=open(nrow+i);
    if(ok&&!inSpan){stack.push(i,ny);inSpan=true;}else if(!ok)inSpan=false;
   }
  }
 }
 // 가장자리 1px(대각선 포함): 아직 안 칠했고 누른 색과 edge 이내로 비슷한 픽셀
 if(edge>tolerance){
  for(let py=0;py<h;py++)for(let px=0;px<w;px++){
   const p=py*w+px;if(mask[p]!==1)continue;
   for(let oy=-1;oy<=1;oy++){const ny=py+oy;if(ny<0||ny>=h)continue;
    for(let ox=-1;ox<=1;ox++){const nx=px+ox;if((!ox&&!oy)||nx<0||nx>=w)continue;
     const q=ny*w+nx;if(mask[q]===0&&near(q,edge)){mask[q]=2;count++;}}}
  }
 }
 for(let p=0;p<mask.length;p++)if(mask[p]){const i=p*4;data[i]=fr;data[i+1]=fg;data[i+2]=fb;data[i+3]=fa;}
 return count;
}

// 되돌리기·다시 하기 칸. 칸 하나 = {kind,image}: 그 일(펜·지우개·도형·채우기·전부 지우기)을 하기 전 그림.
// push: 새 일을 하기 직전 그림을 넣는다(다시 하기 칸은 비운다). undo(지금 그림): 되돌릴 칸을 꺼내 주고 지금 그림을 다시 하기 칸에 넣는다.
// 그림 한 장이 커서(900×900 = 약 3MB) 모두 합쳐 limit 장 남짓만 둔다.
export class UndoStack{
 constructor(limit=25){this.limit=Math.max(1,limit|0);this.undos=[];this.redos=[];}
 push(entry){this.undos.push(entry);while(this.undos.length>this.limit)this.undos.shift();this.redos.length=0;}
 undo(current){const e=this.undos.pop();if(!e)return null;this.redos.push({kind:e.kind,image:current});return e;}
 redo(current){const e=this.redos.pop();if(!e)return null;this.undos.push({kind:e.kind,image:current});while(this.undos.length>this.limit)this.undos.shift();return e;}
 get canUndo(){return this.undos.length>0;}
 get canRedo(){return this.redos.length>0;}
 clear(){this.undos.length=0;this.redos.length=0;}
}
