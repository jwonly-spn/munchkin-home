// 시즌3 운영(관리자 키를 넣은 PC의 ‘사용 승인’ 화면): 방별 구슬 고치기 · 연습 추첨 · 최종 추첨.
// 당첨은 서버가 정한다. 화면의 룰렛은 서버가 준 결과를 보여 주기만 한다.
const DRAW_WAIT=6000,SPIN_MS=5200;
const stamp=t=>t?new Date(t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}):'—';
// 구슬 한 개가 한 칸. 0개 이하인 방은 칸이 없다.
export const slotsOf=rooms=>(rooms||[]).filter(r=>r.balls>0).flatMap(r=>Array(r.balls).fill(r.name));
// 돌아가는 동안 보일 이름들. 마지막은 늘 서버가 정한 방이다.
export function spinNames(rooms,winner,rand=Math.random,steps=34){
 const slots=slotsOf(rooms);if(!slots.length||!winner)return [];
 return [...Array.from({length:steps},()=>slots[Math.floor(rand()*slots.length)]),winner];
}
export function mountSeason3Admin({box,api,escape,num,toast,reduced=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches===true}){
 let data=null,armedAt=0,busy=false,shown='',editing='';
 const call=body=>api('access-admin/season3',body),rowOf=id=>data.rooms.find(r=>r.id===id);
 async function run(fn){
  if(busy)return;busy=true;paint();
  try{await fn();}catch(e){toast(e.message);}finally{busy=false;if(box.isConnected)paint();}
 }
 const refresh=async()=>{data=await call({action:'view'});};
 function paint(){
  if(!data)return;
  const off=busy?' disabled':'',armed=Date.now()-armedAt<DRAW_WAIT;
  const rows=data.rooms.map(r=>`<tr><td>${escape(r.name)}</td><td class="numeric">${num(r.balls)}개</td><td class="numeric">${num(r.saved)}개</td><td class="numeric">${num(r.people)}명</td><td>${r.until>data.at?'방송 중':'방송 전'}</td><td>${data.winner?'':`<button type="button" data-s3="edit:${r.id}"${off}>구슬 고치기</button>`}</td></tr>${editing===r.id?`<tr><td colspan="6"><form class="toolbar" data-s3-form="${r.id}"><label>새 구슬 수 <input name="after" type="number" step="1" value="${r.balls}" required style="width:110px"></label><label>까닭 <input name="note" maxlength="100" required placeholder="예: 끊겨서 빠진 구슬"></label><button class="primary"${off}>저장</button><button type="button" data-s3="edit:"${off}>그만두기</button></form></td></tr>`:''}`).join('');
  const total=slotsOf(data.rooms).length;
  box.innerHTML=`<div class="panel-head"><div><h2>시즌3 드래곤볼 모으기</h2><p class="muted">${data.winner?`${escape(stamp(data.drawnAt))}에 추첨했어요. 우승은 <b>${escape(data.winner)}</b> 방이에요.`:data.final?'마지막 폭탄 판정까지 끝났어요. 최종 추첨을 할 수 있어요.':`아직 진행 중이에요. 남은 폭탄 ${num(data.bombs)}개 · 소원 ${num(data.wishes)}개`}</p></div><button type="button" data-s3="refresh"${off}>새로고침</button></div>
   ${shown?`<div class="s3-spin" role="status" style="margin:12px 0;font-size:24px;line-height:1.4">${shown}</div>`:''}
   <div class="toolbar"><button type="button" data-s3="preview"${off||!total?' disabled':''}>연습으로 돌려 보기</button>${data.winner?'':`<button type="button" class="primary" data-s3="draw"${off||!data.final||!total?' disabled':''}>${armed?'한 번 더 누르면 확정돼요':'최종 추첨하기'}</button>`}</div>
   <p class="muted">연습은 저장되지 않아요. 최종 추첨은 한 번만 할 수 있고 되돌릴 수 없어요.</p>
   ${data.rooms.length?`<div class="table-wrap"><table><thead><tr><th>방</th><th>구슬</th><th>스톱하면 받을 구슬</th><th>청취자</th><th>방송</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="empty">아직 참가한 방이 없어요.</p>'}
   ${data.adjusts.length?`<details><summary>고친 기록 ${num(data.adjusts.length)}건</summary><ul>${data.adjusts.map(a=>`<li>${escape(stamp(a.at))} · ${escape(a.name)} · ${num(a.before)}개 → ${num(a.after)}개 · ${escape(a.note)}</li>`).join('')}</ul></details>`:''}`;
 }
 async function spin(r){
  const names=spinNames(r.rooms,r.winner),tag=r.preview?'연습 결과':'우승';
  const put=(name,done)=>{shown=`${done?`<span>${tag}</span> `:''}<b>${escape(name)}</b>${done?' 방이에요':''}`;const el=box.querySelector('.s3-spin');if(el)el.innerHTML=shown;else paint();};
  if(!reduced)for(let i=0;i<names.length-1&&box.isConnected;i++){put(names[i]);await new Promise(ok=>setTimeout(ok,SPIN_MS*2*(i+1)/(names.length*(names.length-1))));}
  put(r.winner,true);
 }
 box.onclick=e=>{
  const [op,arg='']=(e.target.closest('[data-s3]')?.dataset.s3||'').split(':');if(!op)return;
  if(op==='edit'){editing=arg;return paint();}
  if(op==='refresh')return void run(refresh);
  if(op==='preview')return void run(async()=>{const r=await call({action:'preview'});if(!r.winner)throw Error('구슬이 1개 이상인 방이 없어요.');await spin(r);});
  if(op==='draw'){
   // 두 번 눌러야 하고, 잇따라 누른 것은 한 번으로 본다
   const spent=Date.now()-armedAt;
   if(spent>DRAW_WAIT){armedAt=Date.now();setTimeout(()=>{if(box.isConnected&&!busy)paint();},DRAW_WAIT+50);return paint();}
   if(spent<700)return;
   armedAt=0;return void run(async()=>{let r;try{r=await call({action:'draw'});}catch(err){await refresh().catch(()=>{});throw err;}await spin(r);await refresh();});
  }
 };
 box.onsubmit=e=>{
  const id=e.target.dataset.s3Form,r=id&&rowOf(id);if(!r)return;e.preventDefault();
  const after=Number(e.target.after.value),note=e.target.note.value.trim(),before=r.balls;
  void run(async()=>{try{data=await call({action:'adjust',room:id,before,after,note});editing='';toast(`${r.name} 방 구슬을 ${after}개로 고쳤어요.`);}catch(err){await refresh().catch(()=>{});throw err;}});
 };
 box.innerHTML='<p class="muted">시즌3 현황을 불러오는 중…</p>';
 return refresh().then(paint).catch(e=>{if(box.isConnected)box.innerHTML=`<h2>시즌3 드래곤볼 모으기</h2><p class="muted">${escape(e.message)}</p>`;});
}
