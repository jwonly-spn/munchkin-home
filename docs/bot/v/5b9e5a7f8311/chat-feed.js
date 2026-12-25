// 송출 창 DJ 채팅 줄을 다른 화면 조각과 나눠 보는 작은 통로(2026-10-09, 캐치마인드 그림판 옆 채팅 칸).
// chat-ui.js 가 화면에 채팅 줄을 붙일 때 같은 줄을 여기에도 넣는다 — 새로 묻는 곳(스푼·엔진)은 없다. 화면 메모리에만, 최근 max 줄.
// 줄 모양: {key,nickname,text,mine(DJ 본인),activity(좋아요·후원 알림 줄),at}
// send(글): chat-ui.js 가 맡긴 보내기(송출 DJ 채팅과 같은 길). 맡긴 것이 없으면 false.
export const FEED_MAX=120;
export function createChatFeed(max=FEED_MAX){
 let rows=[],sender=null;const subs=new Set();
 const emit=(type,row)=>{for(const fn of [...subs]){try{fn(type,row);}catch{}}};
 return{
  push(row){if(!row||typeof row!=='object')return;rows.push(row);if(rows.length>max)rows.splice(0,rows.length-max);emit('add',row);},
  clear(){rows=[];emit('clear',null);},
  recent:()=>rows.slice(),
  subscribe(fn){subs.add(fn);return()=>subs.delete(fn);},
  setSender(fn){sender=typeof fn==='function'?fn:null;},
  async send(text){if(!sender)return false;try{return Boolean(await sender(String(text??'')));}catch{return false;}}
 };
}
export const chatFeed=createChatFeed();
