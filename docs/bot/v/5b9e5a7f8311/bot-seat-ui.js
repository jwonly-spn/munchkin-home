// 한 번 만든 단추를 그대로 둔다. 상태를 다시 읽는 중에도 키보드 초점과 전환 중 표시를 유지한다.
export function seatNotice(doc,transfer){
 const node=tag=>doc.createElement(tag);
 const box=node('section'),copy=node('div'),title=node('strong'),text=node('p'),button=node('button');
 box.className='seat-notice';box.setAttribute('role','status');
 button.type='button';copy.append(title,text);box.append(copy,button);
 let hint='',label='';
 button.onclick=async()=>{
  if(button.disabled)return;
  button.disabled=true;button.textContent='저장하는 중…';
  try{
   const result=await transfer();
   if(result.owned)box.remove();
   else text.textContent=result.error||hint;
  }catch{text.textContent='연결을 확인하고 다시 눌러 주세요.';}
  finally{button.disabled=false;button.textContent=label;}
 };
 return (seat,place=doc.body)=>{
  if(!seat?.blocked){box.remove();return;}
  if(!box.isConnected||box.parentElement!==place||button.hidden!==!!seat.legacy){
   button.hidden=!!seat.legacy;
   if(seat.legacy){
    title.textContent='먼치킨 BOT 이 켜져 있어요';
    text.textContent='BOT 을 끄거나 업데이트해 주세요';
    place.append(box);return;
   }
   const live=seat.peer==='bot';
   title.textContent=live?'먼치킨 BOT 이 켜져 있어요.':'MUMU Studio 에서 봇이 켜져 있어요.';
   hint=live?'LIVE 에서 봇을 쓰려면 BOT 을 꺼 주세요.':'BOT 에서 쓰려면 LIVE 봇을 꺼 주세요. 송출은 계속돼요.';
   label=live?'BOT 끄고 LIVE 로 쓰기':'LIVE 봇 끄고 BOT 으로 쓰기';
   text.textContent=seat.error||hint;button.textContent=label;
   place.append(box);
  }
 };
}
