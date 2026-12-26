// 스티커 박제판 그리기: 정사각형 배경 · 큰 제목 · 칸 틀 · 진짜 스푼 스티커 · 이름 띠.
// 엔진(features/firstboard.mjs)은 그림을 못 그려서, 무무 화면이 그린 뒤 넘겨요(auto-save). 이름은 그림에 넣지 않고 칸 위에 따로 적어요.
import {loadImage,readyFont,drawNames,STYLE_DEFAULTS} from '../../../firstboard-draw.js';
import {LOOKS,SIDE,seasonLook,spark} from './firstboard-art.js';
export {LOOKS,seasonLook,lookThumb} from './firstboard-art.js';

const S=SIDE,TALL=1920,r5=v=>Math.round(v*1e5)/1e5,FONT="JunSans,Pretendard,'Malgun Gothic',sans-serif";
export const newSlotId=()=>'k'+Math.random().toString(36).slice(2,11);
export const lookOf=k=>LOOKS[k]||LOOKS[seasonLook()];
// 판에 어울리는 이름 글자
export const lookStyle=k=>({...STYLE_DEFAULTS,color:lookOf(k).ink,stroke:'#ffffff',strokeW:14});
// 칸 수에 맞는 가로·세로(10개 → 4×3, 16개 → 4×4, 33개 → 6×6)
export const gridFor=n=>{const cols=Math.min(10,Math.max(2,Math.ceil(Math.sqrt(n))));return{cols,rows:Math.max(1,Math.ceil(n/cols))};};
// 칸마다 자리: 칸 네모 + 이름 자리(둘 다 1080 기준). 마지막 줄이 덜 차면 가운데로
export function places(n,cols,rows){
 const x0=58,x1=S-58,top=236,bottom=S-58,gap=Math.max(6,18-cols*1.4),w=(x1-x0-gap*(cols-1))/cols,h=(bottom-top-gap*(rows-1))/rows;
 return Array.from({length:n},(_,i)=>{const row=Math.floor(i/cols),left=Math.min(cols,n-row*cols),x=(S-left*w-(left-1)*gap)/2+(i%cols)*(w+gap),y=top+row*(h+gap),strip=Math.min(h*.27,w*.26);
  return{x,y,w,h,strip,name:{x:r5((x+w*.02)/S),y:r5((y+h-strip*1.16)/S),w:r5(w*.96/S),h:r5(strip*1.2/S)}};});
}
export const placeSlots=(slots,cols,rows)=>{const p=places(slots.length,cols,rows);return slots.map((s,i)=>({...s,...p[i].name}));};
// DJ 배경 사진: W×H 를 꽉 채워요. spot 은 DJ가 맞춘 자리(x·y 0~100)와 크기(zoom 100~300)
const cover=(g,img,W,H,{x=50,y=50,zoom=100}={})=>{const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height,k=Math.max(W/w,H/h)*zoom/100;g.drawImage(img,(W-w*k)*x/100,(H-h*k)*y/100,w*k,h*k);};
let backAt='',backImg=null;
const backImage=data=>{if(backAt!==data){backAt=data;backImg=loadImage(data);backImg.catch(()=>{backAt='';});}return backImg;};
// 판에서 사진을 끌 때: 화면에서 움직인 만큼(판 폭의 비율)을 자리로 바꿔요
export async function dragSpot(back,spot,dx,dy){
 const img=await backImage(back),w=img.naturalWidth,h=img.naturalHeight,z=(spot.zoom||100)/100,m=Math.min(w,h),go=(at,d,side)=>{const room=side/m*z-1;return room<.001?at:Math.min(100,Math.max(0,at-d/room*100));};
 return{x:Math.round(go(spot.x??50,dx,w)),y:Math.round(go(spot.y??50,dy,h)),zoom:spot.zoom||100};
}
function type(g,text,x,y,px,max,fill,halo,hw=.2){
 let size=px;do{g.font=`800 ${size}px ${FONT}`;size-=2;}while(g.measureText(text).width>max&&size>10);
 g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';if(halo){g.lineWidth=size*hw;g.strokeStyle=halo;g.strokeText(text,x,y);}g.fillStyle=fill;g.fillText(text,x,y);
}
// 칸 틀: 모서리를 파낸 두 줄 테두리
function notch(g,x,y,w,h,q){g.beginPath();g.moveTo(x+q,y);g.lineTo(x+w-q,y);g.arc(x+w,y,q,Math.PI,Math.PI/2,true);g.lineTo(x+w,y+h-q);g.arc(x+w,y+h,q,-Math.PI/2,Math.PI,true);g.lineTo(x+q,y+h);g.arc(x,y+h,q,0,-Math.PI/2,true);g.lineTo(x,y+q);g.arc(x,y,q,Math.PI/2,0,true);g.closePath();}
function frame(g,c,line,cell){
 const q=Math.min(c.w,c.h)*.085;notch(g,c.x,c.y,c.w,c.h,q);g.fillStyle=cell;g.fill();
 g.strokeStyle=line;g.lineWidth=Math.max(2,c.w*.014);g.stroke();const i=Math.max(4,c.w*.028);notch(g,c.x+i,c.y+i,c.w-i*2,c.h-i*2,q);g.globalAlpha=.55;g.lineWidth=Math.max(1,c.w*.006);g.stroke();g.globalAlpha=1;
 for(const [a,b]of [[c.x,c.y],[c.x+c.w,c.y],[c.x,c.y+c.h],[c.x+c.w,c.y+c.h]]){g.fillStyle=line;g.beginPath();g.arc(a,b,q*.3,0,7);g.fill();}
 const m=c.x+c.w/2,z=q*.62;g.fillStyle=line;g.beginPath();g.moveTo(m,c.y-z);g.lineTo(m+z*1.3,c.y);g.lineTo(m,c.y+z);g.lineTo(m-z*1.3,c.y);g.fill();
 g.save();notch(g,c.x+i,c.y+i,c.w-i*2,c.h-i*2,q);g.clip();const r=n=>{const v=Math.sin(n*99.7+c.x*.31+c.y*.17)*1e4;return v-Math.floor(v);};for(let n=0;n<9;n++){g.globalAlpha=.25+r(n)*.5;spark(g,c.x+r(n+20)*c.w,c.y+r(n+40)*c.h*.72,c.w*(.012+r(n+60)*.03),line);}g.restore();g.globalAlpha=1;
}
function ribbon(g,y,text,strip,ink){
 g.font=`800 32px ${FONT}`;const w=g.measureText(text).width+92,x=(S-w)/2,h=50;
 g.fillStyle=ink;for(const f of [-1,1]){const a=f<0?x+16:x+w-16;g.beginPath();g.moveTo(a,y+12);g.lineTo(a+f*52,y+12);g.lineTo(a+f*36,y+h/2+12);g.lineTo(a+f*52,y+h+12);g.lineTo(a,y+h+12);g.fill();}
 g.fillStyle=strip;g.beginPath();g.roundRect(x,y,w,h,10);g.fill();g.strokeStyle=ink;g.lineWidth=2.5;g.beginPath();g.roundRect(x+5,y+5,w-10,h-10,6);g.stroke();type(g,text,S/2,y+h/2+1,30,w-40,ink,null);
}
// {title,slots,auto:{look,line,strip,dim,cols,rows,spot},back,pics,tall} → canvas. tall 이면 휴대폰 크기(1080×1920) 전체에 배경을 깔고 판을 가운데 놓아요. back 은 DJ 그림, pics 는 스티커 번호 → 그림
export async function drawBoard({title,slots,auto={},back=null,pics={},tall=false}){
 const L=lookOf(auto.look),line=auto.line||L.line,strip=auto.strip||L.strip;await readyFont(STYLE_DEFAULTS,(title||'')+'최초 박제판x0123456789,스푼하찌'+slots.map(s=>s.sticker||'').join(''));
 const canvas=document.createElement('canvas');canvas.width=S;const H=canvas.height=tall?TALL:S;const g=canvas.getContext('2d');g.imageSmoothingQuality='high';
 if(back)cover(g,await backImage(back),S,H,auto.spot);else{const k=H/S;g.save();g.translate((S-S*k)/2,0);g.scale(k,k);L.paint(g);g.restore();}
 if(auto.dim>0){g.fillStyle=`rgba(0,0,0,${auto.dim/100})`;g.fillRect(0,0,S,H);}
 g.translate(0,(H-S)/2);
 const c=g.createLinearGradient(0,40,0,160);c.addColorStop(0,L.title[0]);c.addColorStop(1,L.title[1]);
 g.save();g.shadowColor='#0008';g.shadowBlur=18;g.shadowOffsetY=6;type(g,title||'최초 박제판',S/2,98,112,title?.length>9?760:640,c,L.halo,.24);g.restore();type(g,title||'최초 박제판',S/2,98,112,title?.length>9?760:640,c,null);
 if(title)ribbon(g,162,'최초 박제판',strip,L.halo);
 const p=places(slots.length,auto.cols||4,auto.rows||4),imgs=await Promise.all(slots.map(s=>pics[s.code]?loadImage(pics[s.code]).catch(()=>null):null));
 slots.forEach((s,i)=>{
  const q=p[i],img=imgs[i],pad=q.w*.05,room=q.h-q.strip*.98-q.h*.04;
  if(line!=='none')frame(g,q,line,L.cell);
  const sy=q.y+q.h-q.strip*1.06;
  if(img){const w=img.naturalWidth,h=img.naturalHeight,k=Math.min((q.w-pad)/w,room/h);g.save();g.shadowColor='#0007';g.shadowBlur=14;g.shadowOffsetY=4;g.drawImage(img,q.x+(q.w-w*k)/2,q.y+q.h*.04+(room-h*k)/2,w*k,h*k);g.restore();}
  else if(s.sticker||s.amount){const u=s.unit==='heart'?'하찌':'스푼',big=Number(s.amount||0).toLocaleString('ko-KR')+u;if(s.sticker)type(g,s.sticker,q.x+q.w/2,q.y+room*.4,q.h*.15,q.w*.84,'#fff',L.halo);if(s.amount)type(g,big,q.x+q.w/2,q.y+room*(s.sticker?.68:.52),q.h*(s.sticker?.12:.2),q.w*.84,'#fff',L.halo);}
  g.fillStyle=strip;g.globalAlpha=.94;g.beginPath();g.roundRect(q.x+q.w*.04,sy,q.w*.92,q.strip*.9,q.strip*.4);g.fill();g.globalAlpha=1;g.strokeStyle=line==='none'?'#ffffff':line;g.lineWidth=Math.max(1.5,q.w*.009);g.stroke();
  if(s.n>1){g.textAlign='right';const t='x'+s.n.toLocaleString('ko-KR'),px=q.h*.15;g.font=`800 ${px}px ${FONT}`;g.textBaseline='alphabetic';g.lineJoin='round';g.lineWidth=px*.28;g.strokeStyle='#1c1433';g.strokeText(t,q.x+q.w*.94,sy-px*.3);g.fillStyle='#fff';g.fillText(t,q.x+q.w*.94,sy-px*.3);}
 });
 return canvas;
}
// DJ 배경 사진은 자르지 않고 크기만 줄여 둬요(자리 · 크기를 다시 맞추고, 휴대폰 세로 배경에도 써요)
export async function fitBack(data){
 const img=await loadImage(data),w=img.naturalWidth,h=img.naturalHeight,k=Math.min(1,TALL/Math.min(w,h),2560/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
 const g=c.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.88);
}
// 휴대폰 방송 배경: 배경은 화면 전체에, 판은 가운데. 스티커 판이 아니면 null
export async function phoneBoard(call,board,fills){
 if(!board.auto)return null;
 const [pics,back]=await Promise.all([stickerPics(call,board.slots.map(s=>s.code)),board.auto.pic?call('f/firstboard/back?id='+encodeURIComponent(board.id)).then(r=>r.data):null]);
 const canvas=await drawBoard({title:board.title,slots:board.slots,auto:board.auto,back,pics,tall:true});
 await readyFont(board.style,Object.values(fills||{}).map(x=>x?.name||'').join(''));drawNames(canvas.getContext('2d'),board,fills,{W:S,H:S});return canvas;
}
// 스티커 그림(엔진이 스푼에서 받아 data 로 줘요 — 주소 그림을 그대로 그리면 저장이 막혀요). 못 받은 것은 1분 뒤 다시 물어요
const got=new Map(),missed=new Map();
export async function stickerPics(call,codes){
 const want=[...new Set(codes)].filter(c=>c&&!got.has(c)&&!(Date.now()-(missed.get(c)||0)<60000));
 for(let i=0;i<want.length;i+=20){const part=want.slice(i,i+20),r=await call('f/firstboard/pics',{codes:part}).catch(()=>({}));for(const c of part)if(r?.pics?.[c])got.set(c,r.pics[c]);else missed.set(c,Date.now());}
 return Object.fromEntries(codes.filter(c=>got.has(c)).map(c=>[c,got.get(c)]));
}
// 판 저장: 그리고 → 넘기기
export async function saveKit(call,{id=null,key=null,title,slots,auto,style,back=null,own=false,was}){
 const placed=placeSlots(slots,auto.cols,auto.rows),pics=await stickerPics(call,placed.map(s=>s.code)),canvas=await drawBoard({title,slots:placed,auto,back,pics});
 const miss=placed.some(s=>s.code&&!pics[s.code]);
 return call('f/firstboard/auto-save',{...(id?{id}:{}),...(key?{key}:{}),own,miss,auto,...(was===undefined?{}:{was}),board:{title,w:S,h:S,slots:placed,style},art:canvas.toDataURL('image/jpeg',.93),...(back?{back}:{})});
}
// 새 스푼이 나온 카테고리의 판 만들기 · 새로 나온 스티커 칸 더하기 · 못 받았던 그림 다시 넣기
let busy=null;
export function makeSeason(call,key){
 const run=async()=>{
  const p=await call('f/firstboard/auto?key='+encodeURIComponent(key)),old=p.board,slots=[...(old?.slots||[])];
  for(const s of p.stickers)if(slots.length<80&&!slots.some(x=>x.code===s.code))slots.push({id:newSlotId(),code:s.code,sticker:s.title,amount:s.price});
  if(!old)slots.sort((a,b)=>a.amount-b.amount);
  if(old&&slots.length===old.slots.length){const pics=await stickerPics(call,slots.map(s=>s.code));if(slots.some(s=>s.code&&!pics[s.code]))return{id:old.id};}
  const auto=old?{...old.auto}:{look:seasonLook(p.title),dim:0};
  if(!old||slots.length>auto.cols*auto.rows)Object.assign(auto,gridFor(slots.length));
  return saveKit(call,{id:old?.id,key,title:p.title,slots,auto,style:old?.style||lookStyle(auto.look),back:p.back,...(old?{was:old.art}:{})});
 };
 const mine=(busy||Promise.resolve()).catch(()=>{}).then(run);busy=mine;return mine;
}
