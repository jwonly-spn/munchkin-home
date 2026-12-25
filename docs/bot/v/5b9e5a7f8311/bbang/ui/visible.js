// 화면 전환이 끝난 뒤 콘텐츠를 가리는 투명도만 고친다. 닫은 창이나 접힌 메뉴는 열지 않는다.
export function healScreen(el,read=getComputedStyle){
 if(!el?.isConnected||el.hidden)return false;
 const style=read(el);
 if(style.display==='none'||style.visibility==='hidden'||!(Number(style.opacity)<.99))return false;
 el.style.setProperty('opacity','1','important');
 return true;
}

export function watchScreen(doc){
 let timer,waits=0;
 function check(){
  let repaired=false,moving=false;
  for(const el of doc.querySelectorAll('body,#app,#app>main,#botText,dialog[open]')){
   // 나타나는 움직임 도중이면 잠깐 기다려요. 세 번 봐도 안 끝나면 멈춘 것이라 고쳐요.
   if(waits<3&&el.getAnimations?.().some(a=>a.playState==='running')){moving=true;continue;}
   if(healScreen(el))repaired=true;
  }
  waits=moving?waits+1:0;
  if(moving)schedule();
  if(repaired){
   doc.documentElement.classList.add('bbang-no-motion');
  }
 }
 function schedule(){
  if(!timer)timer=setTimeout(()=>{timer=0;check();},280);
 }
 for(const name of ['click','animationend','animationcancel','transitioncancel','visibilitychange','keydown'])
  doc.addEventListener(name,schedule,true);
 schedule();
 return {schedule};
}
