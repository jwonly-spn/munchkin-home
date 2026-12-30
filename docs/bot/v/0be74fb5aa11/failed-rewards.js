// 지급 못 한 보상(송출 프로그램이 봇 프로그램에 보내지 못한 것): 다시 보내기·지우기. 송출 창의 봇 연결 창(studio-program.js)이 쓴다.
// rows = [{receipt, body:{nickname, tag, reward, reason}, error, failedAt}]
// (예전에는 사연함 화면 stories-ui.js 에 있었다 — 사연함은 2026-10-08 뺐다.)
import {nyangOpen} from './season-kind.js';
const when=t=>t?new Date(t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'';
export function rewardText(r){
 if(!r||r.kind==='none')return'보상 없음';
 if(r.kind==='lotto')return`복권 ${r.amount||1}장`;
 if(r.kind==='roulette')return`${r.ticketName||'룰렛권'} ${r.amount||1}장`;
 if(r.kind==='points')return`${r.amount||1}포인트`;
 if(r.kind==='nyang')return nyangOpen()?`${r.amount||1}냥`:`${r.amount||1}포인트`;
 if(r.kind==='custom')return r.text||'직접 전달하는 보상';
 return'보상';
}
export function failedRewardList(rows,{retry,dismiss,done=()=>{},toast=()=>{},confirm=message=>Promise.resolve(typeof globalThis.confirm==='function'?globalThis.confirm(message):true)}={}){
 const el=(tag,className,text)=>{const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;};
 const box=el('div','stories failed-rewards');
 for(const row of rows){
  const b=row.body&&typeof row.body==='object'?row.body:{},name=String(b.nickname||'청취자');
  const card=el('div','story-card failed'),body=el('div','story-body'),head=el('div','story-head');
  head.append(el('b','',name));if(b.tag)head.append(el('span','muted',` @${b.tag}`));if(row.failedAt||row.at)head.append(el('span','muted',` ${when(row.failedAt||row.at)}`));
  const bar=el('div','toolbar'),again=el('button','primary','다시 보내기'),drop=el('button','','지우기');again.type=drop.type='button';
  const busy=async(fn,ok)=>{again.disabled=drop.disabled=true;try{if(await fn()!==false&&ok)toast(ok);}catch(e){toast(e.message||'처리하지 못했어요.');}finally{again.disabled=drop.disabled=false;done(row);}};
  const checked=r=>{if(r?.ok===false)throw Error(r.error||'이미 처리된 보상이에요. 목록을 새로 고칠게요.');};
  again.addEventListener('click',()=>busy(async()=>checked(await retry(row.receipt)),'다시 보낼게요. 봇 프로그램이 켜져 있으면 곧 지급돼요.'));
  drop.addEventListener('click',()=>busy(async()=>{if(!await confirm(`${name}님 보상(${rewardText(b.reward)})을 주지 않고 목록에서 지울까요?`))return false;checked(await dismiss(row.receipt));},'목록에서 지웠어요.'));
  bar.append(again,drop);
  body.append(head,el('p','',`${rewardText(b.reward)} · ${b.reason||'보상'}`),el('p','muted',row.error||'지급하지 못했어요.'),bar);
  card.append(body);box.append(card);
 }
 return box;
}
