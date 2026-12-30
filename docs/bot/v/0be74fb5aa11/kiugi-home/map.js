// 영토 지도: 키우기.com이 쓰는 공개 지도 파일을 그대로 읽고, 같은 그리기 코드로 그려요. 지도에는 방송 이름과 땅 크기만 있어요.
import {parseMap,labelsOf,colorGap} from './map-core.js';
import {MapStage,loadMapArt} from './map-draw.js';
import {pctText,signPct} from './util.js';

export const MAP_URL='https://aksegkhhugqvvaidgvro.supabase.co/storage/v1/object/public/tr-snap/map.json';
const ART=new URL('/bot/kiugi-home/map/',import.meta.url).href,FRESH_MS=60000,MINE=[116,82,232];
let saved=null,task=null;
export async function readMap({fetcher=(...a)=>fetch(...a),now=Date.now(),limitMs=10000}={}){
 if(saved&&now-saved.at<FRESH_MS)return saved.map;
 if(!task){
  const stop=new AbortController();let timer;
  const late=new Promise((_,no)=>{timer=setTimeout(()=>{no(Error('지도가 늦게 와서 멈췄어요.'));stop.abort();},limitMs);});
  task=Promise.race([late,(async()=>{
  const r=await fetcher(MAP_URL,{signal:stop.signal,cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer'});
  if(!r.ok)throw Error('지도를 불러오지 못했어요.');
  const map=parseMap(await r.json());
  if(!map)throw Error('지도를 불러오지 못했어요.');
  saved={at:now,map};return map;
 })()]).finally(()=>{clearTimeout(timer);task=null;});
 }
 return task;
}
// 지도에는 이름만 있다. 키우기 이름이나 DJ 닉네임이 같은 방을 찾고, 여럿이면 땅 크기가 가까운 방을 고른다.
export function mineOf(map,{names=[],pct=null}={}){
 const want=names.map(x=>String(x||'').trim()).filter(Boolean);
 const list=(map?.djs||[]).filter(d=>want.includes(d.name));
 if(list.length<2)return list[0]||null;
 if(!Number.isFinite(pct))return null;
 return [...list].sort((a,b)=>Math.abs(a.pct-pct)-Math.abs(b.pct-pct))[0];
}
// 우리 땅만 보라색으로: 다른 방의 보라 계열은 쓰지 않은 색으로 바꾸고, 점령지 빗금은 빼서 땅 주인 색만 보인다(자세한 지도는 키우기.com)
const SWAP=[[214,138,58],[94,160,104],[204,92,86],[184,160,56],[72,150,146],[146,108,72],[126,160,54],[196,112,96],[66,122,92],[160,146,122],[222,176,108],[150,190,120]];
export function isPurple([r,g,b]){
 const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo;if(!hi||d/hi<.12)return false;
 const h=(hi===r?(g-b)/d:hi===g?(b-r)/d+2:(r-g)/d+4)*60,hue=(h+360)%360;
 return hue>=225&&hue<=338;
}
export function paintMine(map,mine){
 if(!mine)return map;
 const used=map.djs.filter(d=>d.key!==mine.key&&!isPurple(d.rgb)).map(d=>d.rgb);
 const djs=map.djs.map(d=>{
  if(d.key===mine.key)return {...d,rgb:MINE};
  if(!isPurple(d.rgb))return d;
  const far=c=>used.reduce((m,u)=>Math.min(m,colorGap(c,u)),Infinity),rgb=[...SWAP].sort((a,b)=>far(b)-far(a))[0];
  used.push(rgb);return {...d,rgb};
 });
 return {...map,djs,col:new Int16Array(map.N||0).fill(-1),mineKey:mine.key};
}
// 지도 소식 가운데 우리 방의 땅 변화(지도 파일은 소식마다 시각을 주지 않는다)
export function mapNews(map,name){
 if(!name)return [];
 return (map?.feed||[]).flatMap(f=>{
  const [who,what='',land='']=String(f.text).split(' · ').map(x=>x.trim());
  const m=/^땅\s*([+−-])\s*([\d.]+)%/.exec(land);
  return who===name&&m?[{text:what,pct:(m[1]==='+'?1:-1)*Number(m[2])}]:[];
 });
}
export function todayLand(mine){
 if(!mine||mine.dayDelta==null||!Number.isFinite(Number(mine.dayDelta)))return null;
 const d=Number(mine.dayDelta);
 return Math.abs(d)<0.005?{text:'오늘은 그대로예요',short:'오늘 그대로',tone:'mut'}
  :{text:`오늘 ${pctText(d)} ${d>0?'넓어졌어요':'줄었어요'}`,short:`오늘 ${signPct(d)}`,tone:d>0?'win':'lose'};
}
// 겹치지 않는 이름표만 고른다. 우리 방은 늘 첫 번째로 놓는다.
export function choosePins(labels,{mine=null,w=0,h=0,max=14}={}){
 const placed=[],out=[];
 const list=[...labels].sort((a,b)=>(b.key===mine)-(a.key===mine)||b.cells-a.cells);
 for(const l of list){
  if(out.length>=max)break;
  const me=l.key===mine,half=([...l.name].length*(me?16:14)+(me?80:22))/2,x=l.x*w,y=l.y*h,r={l:x-half,r:x+half,t:y-18,b:y+18};
  if(!me&&(r.l<0||r.r>w||placed.some(p=>r.l<p.r&&r.r>p.l&&r.t<p.b&&r.b>p.t)))continue;
  placed.push(r);out.push({...l,me,half});
 }
 return out;
}
// 칸(box)을 꽉 채우는 지도 한 장. zoom 배로 키우고 우리 땅을 가운데로 옮긴다. drag 면 끌거나 화살표로 둘러본다.
export function mountMap(box,{zoom=1,pins=true,drag=false,label='영토 지도'}={}){
 const doc=box.ownerDocument,stage=doc.createElement('div'),tags=doc.createElement('div');
 stage.className='mapin';tags.className='pins';box.replaceChildren(stage);
 let ms=null,gone=false,labels=[],mine=null,at={x:.5,y:.5},moved=false,size={w:0,h:0},W=0,H=0;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 function lay(){
  W=box.clientWidth;H=box.clientHeight;if(!W||!H)return;
  size.w=Math.max(W,H*1.6)*zoom;size.h=size.w/1.6;
  const left=clamp(at.x*size.w-W/2,0,Math.max(0,size.w-W)),top=clamp(at.y*size.h-H/2,0,Math.max(0,size.h-H));
  Object.assign(stage.style,{width:size.w+'px',height:size.h+'px',left:-left+'px',top:-top+'px'});
  // 가장자리에 걸려 글자가 잘리는 이름표는 숨긴다(끌어서 옮기면 다시 보인다)
  for(const el of tags.children){const x=el._x*size.w-left,y=el._y*size.h-top,half=el._half;el.style.visibility=x-half<0||x+half>W||y<18||y>H-18?'hidden':'';}
 }
 function drawTags(){
  if(!pins||!size.w)return;
  tags.replaceChildren(...choosePins(labels,{mine:mine?.key,w:size.w,h:size.h}).map(l=>{
   const el=doc.createElement('span');el.className='pin'+(l.me?' me':'');
   el.textContent=l.me?`${l.name} ${pctText(l.pct)}`:l.name;el.title=`${l.name} ${pctText(l.pct)}`;
   Object.assign(el,{_x:l.x,_y:l.y,_half:l.half});
   el.style.left=l.x*100+'%';el.style.top=l.y*100+'%';return el;
  }));
  lay();
 }
 const watch=typeof ResizeObserver==='function'?new ResizeObserver(()=>{lay();drawTags();}):null;watch?.observe(box);
 if(drag){
  box.tabIndex=0;box.setAttribute('role','group');box.setAttribute('aria-label',label+'. 끌거나 화살표 키로 둘러볼 수 있어요.');
  let from=null;
  const move=(dx,dy)=>{moved=true;const cx=clamp(at.x*size.w,W/2,Math.max(W/2,size.w-W/2)),cy=clamp(at.y*size.h,H/2,Math.max(H/2,size.h-H/2));at={x:(cx+dx)/size.w,y:(cy+dy)/size.h};lay();};
  box.onpointerdown=e=>{if(e.button)return;from={x:e.clientX,y:e.clientY};box.setPointerCapture?.(e.pointerId);box.classList.add('drag');};
  box.onpointermove=e=>{if(!from)return;move(from.x-e.clientX,from.y-e.clientY);from={x:e.clientX,y:e.clientY};};
  box.onpointerup=box.onpointercancel=()=>{from=null;box.classList.remove('drag');};
  box.onkeydown=e=>{const d={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-60],ArrowDown:[0,60]}[e.key];if(d){e.preventDefault();move(...d);}};
 }
 return {
  async set(map,own){
   mine=own||null;
   if(!ms){
    const art=await loadMapArt(ART);if(gone)return;
    if(!ms){ms=new MapStage(stage,{art});stage.append(tags);}
   }
   // 우리 땅은 늘 보라색으로 그려 한눈에 찾게 한다
   const shown=paintMine(map,mine);
   lay();await ms.setMap(shown,{animate:false});if(gone)return;
   ms.setLabel(label);
   labels=labelsOf(ms.view||map);
   const l=mine&&labels.find(x=>x.key===mine.key);
   if(l&&!moved){at={x:l.x,y:l.y};lay();}
   drawTags();
  },
  dispose(){gone=true;watch?.disconnect();ms?.destroy();box.replaceChildren();}
 };
}
