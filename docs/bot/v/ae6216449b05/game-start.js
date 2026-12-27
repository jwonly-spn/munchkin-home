// BOT 콘텐츠 카드와 같은 확인 문구와 대기 시간. 다른 게임을 고르면 이전 선택은 풀린다.
export function startCountdown(button,done){
 const end=Date.now()+4000;
 let timer;
 function tick(){
  const left=Math.ceil((end-Date.now())/1000);
  if(left<=0)return done();
  button.textContent='한 번 더 누르면 시작해요 ('+left+'초)';
  timer=setTimeout(tick,end-Date.now()-(left-1)*1000);
 }
 tick();
 return ()=>clearTimeout(timer);
}

export function confirmGameStart(){
 let pending=null,label='',cancel,until;
 function reset(){
  cancel?.();
  if(pending)pending.textContent=label;
  pending=null;
 }
 return button=>{
  const confirmed=pending===button&&Date.now()<until;
  reset();
  if(confirmed)return true;
  pending=button;
  label=button.textContent;
  until=Date.now()+4000;
  if(label.includes('초성퀴즈'))cancel=startCountdown(button,reset);
  else{
   button.textContent='한 번 더 누르면 시작해요';
   const timer=setTimeout(reset,4000);
   cancel=()=>clearTimeout(timer);
  }
  return false;
 };
}
