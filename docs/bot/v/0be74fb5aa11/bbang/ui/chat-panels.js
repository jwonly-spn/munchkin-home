import {$,dialog,esc} from './common.js';
import {api} from '../api.js';
import {entrants} from './chat-ease.js';

const clock=new Intl.DateTimeFormat('ko-KR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const content=item=>'<div class="between"><b class="cut">'+esc(item.nickname)+'</b><time>'+
 (item.receivedAt?clock.format(item.receivedAt):'')+'</time></div><p>'+esc(item.text)+'</p>';

export function showSaved(room,onChange){
 const box=dialog('중요한 채팅','<small>이번 방송에서 나만 봐요. 100개까지 보관할 수 있어요.</small><section></section>','chatList');
 const list=$('section',box);
 function paint(){
  list.innerHTML=room.saved.map((item,i)=>'<article>'+content(item)+'<button class="soft" data-remove="'+i+'">보관 해제</button></article>').join('')||
   '<p>중요한 채팅에 마우스를 올리고 별을 눌러 보세요.</p>';
 }
 list.onclick=e=>{
  const button=e.target.closest('[data-remove]');
  if(!button)return;
  room.saved.splice(Number(button.dataset.remove),1);paint();onChange();
 };
 paint();return box;
}

export function showReactions(room,onChange){
 const box=dialog('후원 리액션','<small>최근 후원 200건까지 보여요. 감사 인사와 따로 표시해요.</small>'+
  '<select aria-label="리액션 구분"><option>전체</option><option>대기</option><option>보류</option><option>완료</option></select><section></section>','chatList');
 const list=$('section',box),filter=$('select',box);
 function paint(){
  const gifts=room.gifts.filter(r=>!filter.selectedIndex||r.status===filter.value);
  list.innerHTML=gifts.map((item,i)=>'<article>'+content(item)+'<div class="row">'+
   ['대기','완료','보류'].map(status=>'<button class="soft" data-gift="'+i+'" aria-pressed="'+(status===item.status)+'">'+status+'</button>').join('')+
   '</div></article>').join('')||'<p>해당하는 후원이 없어요.</p>';
  list.onclick=e=>{
   const button=e.target.closest('[data-gift]');
   if(!button)return;
   gifts[Number(button.dataset.gift)].status=button.textContent;
   onChange();paint();
  };
 }
 filter.onchange=paint;paint();
 return {box,paint};
}

// 메모는 채팅 원문·폰 미리보기·채팅 전송에 섞지 않아요. 입장 한 묶음은 최대 100명이에요.
export function entryLookup(account,liveId,valid,paint){
 const notes=new Map(),queue=new Set();
 let reading=false,generation=0;
 async function pump(){
  if(reading||!queue.size||!valid())return;
  const ids=[...queue].slice(0,100),start=generation;
  for(const id of ids)queue.delete(id);
  reading=true;
  try{
   const data=await api('/api/live-records?action=entryNotes&account='+account,{liveId,ids});
   if(start!==generation||!valid())return;
   for(const id of ids)notes.delete(id);
   for(const [id,text] of data.notes||[])if(ids.includes(id))notes.set(id,text);
   while(notes.size>200)notes.delete(notes.keys().next().value);
   paint(ids);
  }catch{}finally{reading=false;if(queue.size)void pump();}
 }
 return {notes,reset(){generation++;notes.clear();queue.clear();},
  add(rows){
   if(!valid())return;
   for(const row of rows)for(const {id} of entrants(row)){
    if(!Number.isSafeInteger(id)||id<=0||account===id)continue;
    queue.add(id);
    if(queue.size>400)queue.delete(queue.keys().next().value);
   }
   void pump();
  },
 };
}
