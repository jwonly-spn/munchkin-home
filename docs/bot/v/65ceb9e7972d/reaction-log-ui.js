const time=ms=>new Date(ms).toLocaleTimeString('ko-KR',{hour12:false});
const escape=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function contents(row){
 const steps=row.steps;
 return `<div class="pr-main"><b>${escape(row.name)}　${escape(row.text)}</b>${steps.map(s=>`<div class="pr-cmd"><small>${time(s.at)}</small><div><b>${escape(s.title)}</b>　${escape(String(s.result).replaceAll('전송 대기열에 추가','보낼 차례를 기다려요').replaceAll('전송 대기열에서 거절','지금은 보낼 수 없어요').replaceAll('전송 생략','보내지 않았어요'))}${s.before!=null?'<small class="fl-change">'+escape(s.before)+' → '+escape(s.after)+'</small>':''}</div></div>`).join('')||'<p>처리 결과가 아직 없어요.</p>'}</div>`;
}
export async function explainLine(doc,r){
 const dialog=doc.createElement('dialog');
 dialog.className='reaction-log';
 dialog.innerHTML='<div class="pr-top"><b>봇 반응 진단</b><button type="button">닫기</button></div><div data-result>확인 중이에요.</div>';
 doc.body.append(dialog);dialog.querySelector('button').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.showModal();
 const box=dialog.querySelector('[data-result]');
 try{
  const res=await fetch('/api/bot/reaction-log'),{rows}=await res.json();
  const raw=r.receivedAt||r.at,at=raw<1e12?raw*1000:raw;
  const text=r.kind==='gift'||r.kind==='spoon'?'후원 '+(r.amount??r.count)+'스푼':String(r.text||'').slice(0,200);
  const matches=rows.filter(x=>x.name===r.nickname&&x.text===text);
  const hit=matches.sort((a,b)=>Math.abs(a.at-at)-Math.abs(b.at-at))[0];
  if(hit&&(!at||Math.abs(hit.at-at)<5000))box.innerHTML=contents(hit);
  else box.textContent='이 줄의 처리 기록이 없어요. 봇 연결과 최근 반응을 확인해 주세요.';
 }catch{box.textContent='진단 기록을 불러오지 못했어요.';}
}
export async function render({plan,preview,root,api,head,isCurrent,toast}){
 root.innerHTML=head(globalThis.document?.body?.classList?.contains('bot-new')?'봇 반응 점검':'봇 반응 진단')+`<div class="reaction-log"><div class="pr-top"><span>${plan?.plus===false?'오늘 방송의 반응을 확인해요. <button data-past>지난 방송 · 잠김</button>':'지난 방송까지 이 PC에 최근 1,000줄을 보관해요.'}</span><select aria-label="방송 선택"></select>${globalThis.document?.body?.classList?.contains('bot-new')?'':'<span>무료</span>'}<button data-load>새로 고침</button></div><div class="pr-layout"><div class="pr-list"><input type="search" placeholder="채팅이나 이름 찾기" aria-label="채팅이나 이름 찾기"><div data-rows></div></div><div data-steps></div></div></div>`;
 const box=root.querySelector('.reaction-log'),list=box.querySelector('[data-rows]'),details=box.querySelector('[data-steps]'),q=box.querySelector('input');
 const room=box.querySelector('select');room.onchange=()=>draw();
 let rows=[],chosen;
 function draw(){
  const filtered=rows.filter(r=>(!room.value||String(r.room)===room.value)&&(r.name+' '+r.text).includes(q.value.trim()));
  if(!filtered.includes(chosen))chosen=filtered[0];
  list.innerHTML=filtered.map((r,i)=>`<button data-row="${i}" aria-pressed="${chosen===r}"><small> ${new Date(r.at).toLocaleDateString('ko-KR')} ${time(r.at)}　${escape(r.name)}</small><b>${escape(r.text)}</b></button>`).join('');
  list.onclick=ev=>{const b=ev.target.closest('[data-row]');if(b){chosen=filtered[b.dataset.row];draw();}};
  details.innerHTML=chosen?contents(chosen):'<div class="pr-main">채팅이나 입장, 후원이 들어오면 줄을 골라 처리 결과를 볼 수 있어요.</div>';
 }
 async function load(){
  try{const data=await api('reaction-log');if(!isCurrent())return;rows=data.rows;const past=root.querySelector("[data-past]");if(past)past.onclick=()=>preview("diagnosis");const prev=room.value;
   const rooms=new Map();for(const r of rows)if(r.room&&!rooms.has(r.room))rooms.set(r.room,new Date(r.at).toLocaleDateString('ko-KR'));
   room.innerHTML='<option value="">전체 방송</option>'+Array.from(rooms,([id,date])=>'<option value="'+escape(id)+'">'+date+' #'+escape(id)+'</option>').join('');
   if(prev){if(![...rooms.keys()].some(id=>String(id)===prev))room.add(new Option('선택한 방송 · 반응 기록 없음',prev));room.value=prev;}draw();}catch(err){toast(err.message);}
 }
 q.oninput=draw;box.querySelector('[data-load]').onclick=load;await load();
}
