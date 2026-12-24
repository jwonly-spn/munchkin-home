// 최초 박제판 그리기(봇 화면 firstboard-ui.js · 박제판 일꾼 firstboard-agent.js 가 함께 쓴다).
// 박제판 그림 위에 칸마다 이름을 적는다. 칸은 그림의 비율(0~1) 네모라 그림 크기가 달라도 같은 자리에 적힌다.
// 글자는 칸에 들어가는 가장 큰 크기로(긴 닉네임은 작아진다), 테두리(stroke)를 먼저 그리고 그 위에 글자색.
export const FONT_FAMILY=Object.freeze({jun:"JunSans,'Malgun Gothic',sans-serif",malgun:"'Malgun Gothic',sans-serif",gungsuh:"Gungsuh,GungsuhChe,serif",batang:"Batang,BatangChe,serif",jua:"BoardJua,'Malgun Gothic',sans-serif",pen:"BoardPen,'Malgun Gothic',sans-serif",gulim:"Gulim,GulimChe,sans-serif",dotum:"Dotum,DotumChe,sans-serif"});
export const FONT_LABEL=Object.freeze({jun:'프리텐다드',malgun:'맑은 고딕',gungsuh:'궁서',batang:'바탕',jua:'주아',pen:'손글씨',gulim:'굴림',dotum:'돋움'});
// 앱에 들어 있는 글꼴 가운데 화면 css 가 미리 부르지 않는 것 — 처음 쓸 때 한 번 부른다
const FONT_FILE={jun:['JunSans','PretendardVariable.woff2',{weight:'100 900'}],jua:['BoardJua','Jua-Regular.ttf'],pen:['BoardPen','NanumPenScript-Regular.ttf']},fontWait=new Map();
export function loadBoardFont(key){
 const f=FONT_FILE[key];if(!f||typeof FontFace!=='function'||key==='jun'&&[...document.fonts||[]].some(x=>x.family.replace(/["']/g,'')===f[0]))return Promise.resolve();
 if(!fontWait.has(key))fontWait.set(key,new FontFace(f[0],`url(/bot/fonts/${f[1]})`,f[2]||{}).load().then(x=>{document.fonts.add(x);}).catch(()=>{fontWait.delete(key);}));
 return fontWait.get(key);
}
export const STYLE_DEFAULTS=Object.freeze({color:'#7b3fc6',stroke:'#ffffff',strokeW:18,font:'jun',bold:true});
// 배사로 보낼 그림: 송출 임시 배경 한도(4MB — src/link/link.mjs CATCH_IMAGE_MAX)보다 넉넉히 작게
export const BG_MAX_BYTES=3.6*1024*1024,BG_MAX_SIDE=2400;
const style=s=>({...STYLE_DEFAULTS,...(s&&typeof s==='object'?s:{})});
// 이 PC 에 깔린 글꼴(2026-11-03): font = 'sys:<글꼴 이름>' — 없는 PC 에서는 맑은 고딕으로
export const SYS_FONT_RE=/^sys:[^"'`\\;{}<>\u0000-\u001f\u007f]{1,60}$/;
export const fontLabel=f=>SYS_FONT_RE.test(f||'')?f.slice(4):FONT_LABEL[f]||FONT_LABEL.jun;
const familyOf=f=>SYS_FONT_RE.test(f||'')?`"${f.slice(4)}",'Malgun Gothic',sans-serif`:FONT_FAMILY[f]||FONT_FAMILY.jun;
export const fontOf=(s,px)=>`${style(s).italic===true?'italic ':''}${style(s).bold!==false?'800':'500'} ${Math.max(1,Math.round(px))}px ${familyOf(style(s).font)}`;

// 칸 번호(2026-10-27 사용자 "스티커 이름은 적을 필요 없어" — 칸은 번호로 부른다): 그림 위 자리 차례 — 위에서 아래로 줄을 묶고(가운데 높이가
//  칸 높이의 60% 안이면 같은 줄), 줄 안에서는 왼쪽부터. 엔진(채팅 알림·방송판 칸)과 화면이 같은 번호를 쓴다. → Map(칸 번호표 → 번호)
export function slotNumbers(slots){
 const list=(Array.isArray(slots)?slots:[]).map(s=>({id:s.id,cy:s.y+s.h/2,x:s.x,h:s.h})).sort((a,b)=>a.cy-b.cy),rows=[];
 for(const s of list){const r=rows.at(-1);if(r&&s.cy-r.top<Math.max(0.01,Math.min(r.h,s.h)*0.6))r.items.push(s);else rows.push({top:s.cy,h:s.h,items:[s]});}
 const out=new Map();let n=0;for(const r of rows)for(const s of r.items.sort((a,b)=>a.x-b.x))out.set(s.id,++n);
 return out;
}
// 칸(가로 w·세로 h 픽셀)에 들어가는 가장 큰 글자 크기. measure(px) = 그 크기로 잰 글자 너비.
//  세로는 칸의 80%, 가로는 양옆 6%씩 띄운다. 테두리 굵기(strokeW %)만큼 더 작게 잡는다. 8px 보다 작게는 줄이지 않는다.
export function fitSize(measure,w,h,strokeW=0){
 const room=1+Math.max(0,Number(strokeW)||0)/100,maxW=w*0.88,maxH=h*0.8;
 let lo=8,hi=Math.max(8,Math.floor(maxH/room));
 if(measure(hi)*room<=maxW)return hi;
 while(hi-lo>1){const mid=(lo+hi)>>1;if(measure(mid)*room<=maxW)lo=mid;else hi=mid;}
 return lo;
}
// 칸마다 이름 적기. ctx 는 그림 크기(W×H)의 캔버스. fills = {칸 번호: {name}}.
// guide:true(칸 고치기 화면) → 빈 칸은 점선 네모와 칸 번호·스푼 수를 흐리게(그림 저장·배사에는 그리지 않는다).
// guide:'light'(이름 넣기 화면, 2026-11-07 "그림이 글씨로 가득") → 빈 칸은 가는 점선 네모만(번호는 화면이 작은 표로 따로 붙인다).
export function drawNames(ctx,board,fills,{W,H,guide=false,only=null}={}){
 const s=style(board?.style),nums=guide===true?slotNumbers(board?.slots):null;
 for(const slot of board?.slots||[]){
  if(only&&!only.has(slot.id))continue;
  const x=slot.x*W,y=slot.y*H,w=slot.w*W,h=slot.h*H,name=fills?.[slot.id]?.name||'';
  if(!name){
   if(!guide)continue;
   if(guide==='light'){ctx.save();ctx.setLineDash([5,4]);ctx.lineWidth=1.25;ctx.strokeStyle='rgba(98,88,232,.6)';ctx.fillStyle='rgba(98,88,232,.06)';ctx.fillRect(x,y,w,h);ctx.strokeRect(x+.5,y+.5,Math.max(0,w-1),Math.max(0,h-1));ctx.restore();continue;}
   ctx.save();ctx.setLineDash([Math.max(4,h*0.08),Math.max(3,h*0.06)]);ctx.lineWidth=Math.max(1.5,Math.min(w,h)*0.03);ctx.strokeStyle='rgba(98,88,232,.85)';ctx.fillStyle='rgba(98,88,232,.12)';
   ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);ctx.setLineDash([]);
   const label=`${nums.get(slot.id)}번${slot.amount?` · ${Number(slot.amount).toLocaleString('ko-KR')}${slot.unit==='heart'?'하찌':'스푼'}`:''}`;
   if(label){const px=fitSize(p=>{ctx.font=fontOf({...s,bold:true},p);return ctx.measureText(label).width;},w,h*0.7);ctx.font=fontOf({...s,bold:true},px);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='rgba(60,50,170,.75)';ctx.fillText(label,x+w/2,y+h/2);}
   ctx.restore();continue;
  }
  const fit=fitName(ctx,s,name,w,h),lines=fit.lines,px=s.size?Math.max(8,fit.px*s.size/100):fit.px;
  ctx.save();ctx.font=fontOf(s,px);ctx.textAlign='center';ctx.textBaseline='middle';
  const cx=x+w/2,gap=px*1.08,shade=on=>{ctx.shadowColor=on?'rgba(0,0,0,.45)':'transparent';ctx.shadowBlur=on?px*.14:0;ctx.shadowOffsetY=on?px*.07:0;};
  lines.forEach((line,i)=>{
   const cy=y+h/2+(i-(lines.length-1)/2)*gap;
   if(s.strokeW>0){ctx.lineJoin='round';ctx.miterLimit=2;ctx.lineWidth=px*s.strokeW/100*2;ctx.strokeStyle=s.stroke;shade(s.shadow===true);ctx.strokeText(line,cx,cy);}
   shade(s.shadow===true&&!(s.strokeW>0));ctx.fillStyle=s.color;ctx.fillText(line,cx,cy);
  });
  ctx.restore();
 }
}
// 이름 글자 크기·줄: 한 줄로는 칸 높이의 40%보다 작아지는 긴 이름(6글자 이상)은 두 줄로 나눠 더 크게 쓸 수 있으면 두 줄로(띄어쓰기가 가운데 가까우면 거기서).
export function fitName(ctx,s,name,w,h){
 const measure=text=>p=>{ctx.font=fontOf(s,p);return ctx.measureText(text).width;};
 const one=fitSize(measure(name),w,h,s.strokeW),chars=[...name];
 if(one>=h*0.4||chars.length<6)return{px:one,lines:[name]};
 const mid=Math.ceil(chars.length/2),space=name.indexOf(' ',Math.floor(name.length/3));
 const lines=space>0&&space<name.length*2/3?[name.slice(0,space),name.slice(space+1)]:[chars.slice(0,mid).join(''),chars.slice(mid).join('')];
 const wide=lines.reduce((a,b)=>measure(a)(100)>=measure(b)(100)?a:b);
 const two=fitSize(measure(wide),w,h/2.1,s.strokeW);
 return two>one*1.15?{px:two,lines}:{px:one,lines:[name]};
}
// 글꼴이 다 불러와진 뒤에 그린다(처음 그릴 때 기본 글꼴로 그려지지 않게)
//  글꼴이 글자 묶음마다 나뉘어 있어서, 적을 글(text)도 같이 넘겨야 그 글자가 온다
export async function readyFont(s,text=''){try{await loadBoardFont(style(s).font);await document.fonts?.load?.(fontOf(s,40),'가나다ABC'+text);}catch{}}
export function loadImage(src){
 return new Promise((resolve,reject)=>{const img=new Image();img.decoding='async';img.onload=()=>resolve(img);img.onerror=()=>reject(Error('박제판 그림을 읽지 못했어요.'));img.src=src;});
}
// 박제판 한 장(그림 + 이름). maxSide 를 주면 긴 쪽을 그 크기까지 줄인다(배사). 없으면 그림 원래 크기(그림 저장).
export async function renderBoard({image,board,fills,maxSide=0,guide=false}){
 await readyFont(board?.style,Object.values(fills||{}).map(x=>x?.name||'').join(''));
 const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height,k=maxSide&&Math.max(iw,ih)>maxSide?maxSide/Math.max(iw,ih):1;
 const W=Math.max(1,Math.round(iw*k)),H=Math.max(1,Math.round(ih*k)),canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,W,H);
 drawNames(ctx,board,fills,{W,H,guide});
 return canvas;
}
// 휴대폰 방송 배경: 세로 그림(1080×1920) 가운데에 판을 통째로 넣고 위아래는 흐린 배경으로 채운다(세로로 긴 판은 그대로)
export function tallBoard(canvas){
 if(canvas.width/canvas.height<=.62)return canvas;
 const W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.imageSmoothingQuality='high';
 const bh=Math.round(canvas.height*W/canvas.width),y=Math.round((H-bh)/2),edge=Math.max(2,Math.round(canvas.height*.035)),low=canvas.height-edge;
 // 위아래는 판의 맨 위·맨 아래 색만 부드럽게 이어서 채운다(제목이나 이름이 번져 보이지 않게)
 g.filter='blur(60px)';g.drawImage(canvas,0,0,canvas.width,edge,-140,-140,W+280,H/2+140);g.drawImage(canvas,0,low,canvas.width,edge,-140,H/2,W+280,H/2+140);g.filter='none';g.fillStyle='rgba(0,0,0,.38)';g.fillRect(0,0,W,H);g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=50;g.fillRect(0,y,W,bh);g.restore();g.drawImage(canvas,0,y,W,bh);return c;
}
export const toBlob=(canvas,type='image/png',quality)=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('그림을 만들지 못했어요.')),type,quality));
// 배사로 보낼 JPEG(4MB 한도 안으로 — 넘으면 질을 낮추고, 그래도 크면 줄인다) → {base64, format}
export async function backgroundBytes(canvas){
 let c=canvas;
 for(let step=0;step<6;step++){
  for(const q of [0.92,0.85,0.78]){const blob=await toBlob(c,'image/jpeg',q);if(blob.size<=BG_MAX_BYTES)return{base64:await blobBase64(blob),format:'jpeg'};}
  const next=document.createElement('canvas');next.width=Math.max(1,Math.round(c.width*0.8));next.height=Math.max(1,Math.round(c.height*0.8));next.getContext('2d').drawImage(c,0,0,next.width,next.height);c=next;
 }
 throw Error('박제판 그림이 너무 커서 배사로 올리지 못했어요.');
}
export function blobBase64(blob){
 return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>{const s=String(r.result||''),i=s.indexOf(',');resolve(i>=0?s.slice(i+1):'');};r.onerror=()=>reject(Error('그림을 읽지 못했어요.'));r.readAsDataURL(blob);});
}
// 그림 저장 파일 이름: "<시즌 이름> 최초 박제판 <날짜>.png" (파일 이름에 못 쓰는 글자는 뺀다)
export function fileName(title,now=new Date()){
 const season=String(title||'').replace(/[\\/:*?"<>|\u0000-\u001f]+/g,'').replace(/\s+/g,' ').trim().slice(0,20),t=season?season+' 최초 박제판':'최초 박제판',p=v=>String(v).padStart(2,'0');
 return `${t} ${now.getFullYear()}-${p(now.getMonth()+1)}-${p(now.getDate())} ${p(now.getHours())}${p(now.getMinutes())}.png`;
}
