// 오늘 카드 키우기(2026-12-12 대격변 묶음 3 — 기획서 "이미 있는 '오늘 먼치킨이 한 일' 카드에 방송 시간·박제 수·게임 판 수를 보기 좋게 담고 저장해요. 청취자별 기록은 안 남겨요").
// 방송이 끝나면 뜨는 카드(care-ui.js)의 큰 숫자 칸(tilesOf)과 [사진으로 저장](PNG — 화면 안 캔버스로 그려 이 PC 에 내려받기, 송출 안 먼치킨 화면은 내려받기가 막혀 있어 [사진 복사]).
// 담는 것은 그 방송의 합계뿐: 방송 시간 · 최초 박제 칸 수 · 미니게임 판 수 · 받은 스푼 · 봇이 한 일 줄 · 채팅·하트 수. 닉네임·청취자 번호·순위는 없다(자료에도 없다).
// 위쪽(tilesOf·restLines·cardFileName·durationText)은 문서 없이 돈다(노드 시험에서 바로 부른다). 그리기(drawCard·saveCard)는 캔버스가 있는 화면에서만.

const num=v=>Number(v||0).toLocaleString('ko-KR');
// 분 → "2시간 10분"·"45분"
export function durationText(min){const m=Math.max(1,Math.round(Number(min)||0)),h=Math.floor(m/60);return h?`${h}시간${m%60?` ${m%60}분`:''}`:`${m}분`;}
// 큰 숫자 칸: 방송 시간(방송 기록이 없으면 먼치킨이 함께한 시간)은 늘, 나머지는 0 이 아닐 때만 · 차례 그대로
export function tilesOf(view){
 const c=view?.card;if(!c)return[];
 const w=view.watched||{},n=c.counts||{};
 const live=Number(w.liveMin)>0?Number(w.liveMin):Number(c.runMin)||0;
 const tiles=[{key:'time',label:'방송 시간',value:durationText(live),unit:''}];
 if(Number(n.bakje)>0)tiles.push({key:'bakje',label:'최초 박제',value:num(n.bakje),unit:'칸'});
 if(Number(n.games)>0)tiles.push({key:'games',label:'미니게임',value:num(n.games),unit:'판'});
 if(Number(w.spoon)>0)tiles.push({key:'spoon',label:'받은 스푼',value:num(w.spoon),unit:'스푼'});
 return tiles;
}
// 큰 칸에 이미 나온 줄(박제·미니게임)은 아래 목록에서 뺀다
export function restLines(view){return(Array.isArray(view?.card?.lines)?view.card.lines:[]).filter(l=>l.key!=='bakje'&&l.key!=='games');}
// 함께 본 것(합계): 채팅·하트·가장 많을 때 청취자 수
export function seenChips(view){const w=view?.watched||{};return[w.chat>0?`채팅 ${num(w.chat)}개`:'',w.hearts>0?`하트 ${num(w.hearts)}개`:'',w.peak>0?`가장 많을 때 ${num(w.peak)}명`:''].filter(Boolean);}
export const dayOf=at=>{const d=new Date(at);return Number.isFinite(d.getTime())?`${d.getMonth()+1}월 ${d.getDate()}일`:'';};
export function cardFileName(view){const day=dayOf(view?.card?.endedAt);return `먼치킨 오늘 카드${day?' '+day:''}.png`;}

// ── 그리기 ──
// 색: 지금 화면(밝게·어둡게)의 기준값을 읽는다. 없으면 밝은 값
function palette(doc){
 const css=(()=>{try{return getComputedStyle(doc.body);}catch{return null;}})();
 const v=(k,d)=>{const x=css?.getPropertyValue?.(k)?.trim();return x||d;};
 return{bg:v('--surface','#ffffff'),ink:v('--ink','#16171a'),muted:v('--muted','#5c6068'),line:v('--line','#e6e5e1'),soft:v('--soft','#f1f1ef'),accent:v('--acc-ink',v('--accent','#6B46E5'))};
}
const FONT='"Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
function round(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
// 카드 한 장(1080×1350)을 캔버스에 그린다 → canvas
// light: 화면 색을 읽지 않고 밝은 값으로(새 화면 — 어두운 옷에서도 그림은 같게)
export async function drawCard(view,{doc=document,light=false}={}){
 try{await doc.fonts?.ready;}catch{}
 const W=1080,H=1350,P=80,c=doc.createElement('canvas');c.width=W;c.height=H;
 const ctx=c.getContext('2d'),col=palette(light?null:doc),card=view.card,tiles=tilesOf(view),all=restLines(view),chips=seenChips(view);
 ctx.fillStyle=col.bg;ctx.fillRect(0,0,W,H);
 ctx.textBaseline='alphabetic';
 // 머리: 먼치킨 · 날짜
 ctx.fillStyle=col.accent;ctx.font=`700 30px ${FONT}`;ctx.fillText('먼치킨',P,P+30);
 const day=dayOf(card.endedAt);ctx.fillStyle=col.muted;ctx.font=`500 30px ${FONT}`;ctx.textAlign='right';ctx.fillText(day?day+' 방송':'지난 방송',W-P,P+30);ctx.textAlign='left';
 ctx.fillStyle=col.ink;ctx.font=`800 68px ${FONT}`;ctx.fillText('오늘 먼치킨이 한 일',P,P+140);
 ctx.fillStyle=col.muted;ctx.font=`500 34px ${FONT}`;ctx.fillText(`먼치킨이 ${durationText(card.runMin)} 동안 함께했어요`,P,P+200);
 // 큰 숫자 칸(2칸씩)
 let y=P+260;const gap=24,tw=(W-P*2-gap)/2,th=170;
 tiles.forEach((t,i)=>{
  const x=P+(i%2)*(tw+gap),ty=y+Math.floor(i/2)*(th+gap);
  ctx.fillStyle=col.soft;round(ctx,x,ty,tw,th,28);ctx.fill();
  ctx.fillStyle=col.muted;ctx.font=`600 30px ${FONT}`;ctx.fillText(t.label,x+36,ty+58);
  ctx.fillStyle=col.ink;ctx.font=`800 ${t.value.length>8?56:72}px ${FONT}`;ctx.fillText(t.value,x+36,ty+136);
  if(t.unit){const vw=ctx.measureText(t.value).width;ctx.fillStyle=col.muted;ctx.font=`700 34px ${FONT}`;ctx.fillText(t.unit,x+36+vw+10,ty+136);}
 });
 y+=Math.ceil(tiles.length/2)*(th+gap)+24;
 // 한 일 줄(바닥 글 위까지 들어가는 만큼)
 const LH=84,lines=all.slice(0,Math.max(0,Math.floor((H-P-130-y)/LH)));
 for(const l of lines){
  ctx.strokeStyle=col.line;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(P,y);ctx.lineTo(W-P,y);ctx.stroke();
  ctx.fillStyle=col.ink;ctx.font=`500 34px ${FONT}`;ctx.fillText(`${l.icon}  ${l.label}`,P+4,y+56);
  ctx.textAlign='right';ctx.font=`800 38px ${FONT}`;ctx.fillText(`${num(l.value)}${l.unit}`,W-P-4,y+56);ctx.textAlign='left';
  y+=LH;
 }
 if(lines.length){ctx.strokeStyle=col.line;ctx.beginPath();ctx.moveTo(P,y);ctx.lineTo(W-P,y);ctx.stroke();}
 // 함께 본 것(합계)
 if(chips.length){ctx.fillStyle=col.muted;ctx.font=`500 30px ${FONT}`;ctx.fillText('함께 본 것 · '+chips.join(' · '),P,Math.min(H-P-60,y+64));}
 // 바닥
 ctx.fillStyle=col.muted;ctx.font=`500 26px ${FONT}`;ctx.fillText('청취자별 기록은 담지 않아요',P,H-P);
 ctx.textAlign='right';ctx.fillStyle=col.accent;ctx.font=`700 26px ${FONT}`;ctx.fillText('먼치킨.com',W-P,H-P);ctx.textAlign='left';
 return c;
}
const toBlob=c=>new Promise((res,rej)=>{try{c.toBlob(b=>b?res(b):rej(Error('사진을 만들지 못했어요.')),'image/png');}catch(e){rej(e);}});
// 저장: 보통은 PNG 내려받기(저장할 곳을 묻는 창). copy=true(송출 안 먼치킨 화면 — 내려받기가 막힘)면 클립보드에 사진 복사. → 알릴 글
export async function saveCard(view,{doc=document,copy=false,light=false}={}){
 const blob=await toBlob(await drawCard(view,{doc,light}));
 if(copy){
  if(typeof ClipboardItem!=='function'||!navigator.clipboard?.write)throw Error('이 화면에서는 사진을 복사할 수 없어요. 먼치킨 창에서 저장해 주세요.');
  await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);return '사진을 복사했어요. 붙여 넣어 쓰세요.';
 }
 const url=URL.createObjectURL(blob),a=doc.createElement('a');a.href=url;a.download=cardFileName(view);doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 return '사진을 저장해요. 저장할 곳을 골라 주세요.';
}
