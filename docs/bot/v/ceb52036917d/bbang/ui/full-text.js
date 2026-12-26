// 줄여서(…) 보이는 글자는 마우스를 올리거나 칸을 고르면 풍선말로 전체를 보여 줘요. 화면마다 title 을 따로 달지 않아도 돼요.
const ours=new WeakMap();
const cutText=n=>{
  if(n.tagName==='SELECT'){const text=n.selectedOptions[0]?.textContent.trim()||'';if(!text)return '';
    const s=getComputedStyle(n),c=document.createElement('canvas').getContext('2d');c.font=`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; // s.font 은 비어 있을 때가 있어요
   
    return c.measureText(text).width>n.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)?text:'';}
  return n.scrollWidth>n.clientWidth&&getComputedStyle(n).textOverflow==='ellipsis'?n.textContent.trim():'';
};
export function showFullText(target){
  for(let n=target,i=0;n?.nodeType===1&&i<4;n=n.parentElement,i++){
    // 화면이 직접 단 풍선말은 건드리지 않아요
    if(n.title&&ours.get(n)!==n.title)return;
    const text=cutText(n);
    if(text){ours.set(n,text);n.title=text;return;}
    if(ours.has(n)){ours.delete(n);n.removeAttribute('title');}
  }
}
export function fullText(root=document){
  const on=e=>showFullText(e.target);
  root.addEventListener('pointerover',on,{passive:true});root.addEventListener('focusin',on);
}
