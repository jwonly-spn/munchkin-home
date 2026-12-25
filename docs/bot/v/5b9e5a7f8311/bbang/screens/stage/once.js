// 놀이 그림의 움직임은 상태가 바뀐 그때 한 번만. 다시 그려지거나 메뉴에서 돌아와도 되풀이하지 않는다.
import {motion} from '../../ui/motion.js';
const seen=new Map();
export function once(id,key){
 key=String(key);
 const known=seen.has(id),same=seen.get(id)===key;
 seen.set(id,key);
 return known&&!same;
}
// 여러 장면을 정한 시각에 맞춰 보여 줄 때 써요. 전체에 걸리는 빠르기 곡선을 빼서 적은 시각이 그대로 맞아요.
export function timed(el,frames,ms,delay=0){const a=motion(el,frames,ms,delay);a?.effect.updateTiming({easing:'linear'});return a;}
// 결과가 나온 순간 작은 별이 한 번 튀고 사라진다. 움직임을 끈 PC에서는 아무것도 만들지 않는다.
const STAR='<svg viewBox="0 0 20 20"><path fill="currentColor" d="M10 0c.8 6 3.5 9.2 10 10-6.5.8-9.2 4-10 10-.8-6-3.5-9.2-10-10 6.5-.8 9.2-4 10-10Z"/></svg>';
export function spark(host,delay=0,n=14){
 if(!host)return;
 host.querySelector(':scope>.stgSpark')?.remove();
 const box=document.createElement('span');box.className='stgSpark';box.setAttribute('aria-hidden','true');
 box.style.cssText='position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none;z-index:4';
 box.innerHTML=STAR.repeat(n);host.append(box);
 // 상자로 물어봐요. host 에 물으면 host 가 하던 움직임이 끊겨요.
 if(!motion(box,{opacity:['1','1']},1))return box.remove();
 let last;
 [...box.children].forEach((el,i)=>{
  const a=i/n*Math.PI*2+(i%3)*.35,r=80+(i*47%90),x=Math.cos(a)*r,y=Math.sin(a)*r*.8,size=8+i*5%9;
  el.style.cssText=`position:absolute;width:${size}px;height:${size}px;margin:${-size/2}px;opacity:0;color:${i%3?'#fff':'#ffcf86'}`;
  last=motion(el,[{opacity:0,transform:'translate(0,0) scale(.3)'},{opacity:1,transform:`translate(${x*.7}px,${y*.7}px)`,offset:.35},{opacity:0,transform:`translate(${x}px,${y+26}px) scale(.6)`}],760,delay+i%4*30);
 });
 if(last)last.finished.then(()=>box.remove(),()=>box.remove());else box.remove();
}
