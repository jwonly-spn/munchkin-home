// 먼치킨 봇의 채팅 줄(2026-12-23): 봇이 한 말은 고양이 얼굴, 후원은 한 줄 알림으로 보여요.
import {ico} from '/bot/v/476f00c527e3/bbang/icons.js';
import {face} from './parts.js';
export const botFace=face;
export function giftLine(row,name,esc){
  const heart=row.kind==='paid-heart',count=Number(row.count);
  const text=Number.isFinite(count)&&count>0?`${name}님이 ${count.toLocaleString('ko-KR')}${heart?'하트를':'스푼을'} 보냈어요`:`${name}님 ${esc(row.text)}`;
  return `<article class="message mkGift" data-seq="${row.seq}"${Number.isSafeInteger(row.userId)?` data-user="${row.userId}"`:''}>${ico(heart?'Heart':'Gift')}<b>${text}</b></article>`;
}
