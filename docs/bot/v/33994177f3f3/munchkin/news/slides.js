import {BOT_NEWS} from './list.js';
import {NEWS} from '../../whats-new-data.js';

// 옛 판의 whats-new 그림은 PC 설치본과 휴대폰 묶음에서 빠져요.
// 설정에서 쓰는 네 장만 원본 그대로 이 폴더에도 둬요.
function picture(version,src){
 const image=src.pathname.split('/').at(-1);
 const item=NEWS.find(r=>r.app==='bot'&&r.version===version)?.items.find(i=>i.image===image);
 return item&&{...item,src};
}
export const slides=[
 ...BOT_NEWS.items.filter(item=>item.on===true&&item.film),
 picture('0.28.48',new URL('/bot/munchkin/news/looks.jpg',import.meta.url)),picture('0.28.48',new URL('/bot/munchkin/news/live.jpg',import.meta.url)),
 picture('0.28.38',new URL('/bot/munchkin/news/home.jpg',import.meta.url)),picture('0.28.38',new URL('/bot/munchkin/news/boss.jpg',import.meta.url))
].filter(Boolean);

export function showSlides(box,items,version){
 const find=s=>box.querySelector(s),next=find('.primary'),canvas=find('canvas'),image=find('img');
 const dots=find('.newsDots'),title=find('h3'),text=find('.newsText');
 find('.edition').textContent=['먼치킨',version,'업데이트 소식'].filter(Boolean).join(' ');
 let index=-1,film;
 function draw(i){
  if(i<0||i>=items.length||i===index)return;
  film?.stop();film=null;
  index=i;
  const item=items[i];
  title.textContent=[item.title,item.badge].filter(Boolean).join(' · ');
  text.textContent=item.text.split('\n').slice(0,2).join('\n');
  canvas.hidden=!item.film;
  image.hidden=!!item.film;
  if(item.film){
   canvas.setAttribute('aria-label',item.title);
   film=item.film(canvas,{still:true,portrait:true});
  }else{
   image.alt=item.alt||item.title;
   image.src=item.src;
  }
  dots.innerHTML=items.map((_,j)=>j===i?'<i class="here"></i>':'<i></i>').join('');
  next.textContent=i===items.length-1?'확인':'다음 ('+(i+1)+'/'+items.length+')';
 }
 next.onclick=()=>index===items.length-1?box.close():draw(index+1);
 box.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  e.preventDefault();draw(index+(e.key==='ArrowLeft'?-1:1));
 });
 box.addEventListener('close',()=>film?.stop(),{once:true});
 draw(0);
}
