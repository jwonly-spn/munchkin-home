// 캐치마인드 그림판 옆 채팅 칸(2026-10-09 사용자 "그림 그릴 때 채팅이 잘 안 보여, 채팅도 보이게"):
// 그림판 창은 송출 창 전체를 덮는(모달) 창이라 DJ 채팅 칸이 가려진다 → 창 안에 같은 채팅 줄(chat-feed.js)을 함께 보여 준다.
//  - 새 줄이 오면 맨 아래로 따라 내려간다(위로 올려 읽는 중이면 "새 채팅 ↓" 단추만).
//  - 정답이 들어 있는 채팅(정답 칸에 적은 글과 봇·송출 엔진의 정답 비교 규칙이 같다)은 초록색, 정답자가 나오면 맨 위 띠와 그 줄에 표시.
//  - 아래 칸에서 바로 채팅을 보낼 수 있다(송출 DJ 채팅과 같은 길 — 예: "준비만 하기" 뒤 !캐치마인드).
// 정답 비교는 src/bot/catch-mind.mjs 와 같아야 한다(tests/split/catch-draw.test.mjs 가 같은 결과인지 본다).
export const normalizeAnswer=s=>String(s??'').normalize('NFC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
export function isAnswer(text,answer){
 const want=normalizeAnswer(answer);if(!want)return false;
 if(normalizeAnswer(text)===want)return true;
 return String(text).split(/[\s\p{P}\p{S}]+/u).some(w=>normalizeAnswer(w)===want);
}
// 채팅 줄 하나가 정답 표시를 받는가: DJ 본인 줄·알림 줄(좋아요·후원)은 빼고, 정답과 맞으면.
export const answerRow=(row,answer)=>Boolean(row&&!row.mine&&!row.activity&&isAnswer(row.text,answer));
// 정답자 줄 하나: 정답자 닉네임의 정답 줄 가운데 판이 시작된 뒤(2초 여유) 첫 줄. 시작 시각을 모르면 그 사람의 마지막 정답 줄. 없으면 -1.
// (시작 전에 미리 맞혀 본 줄에는 정답자 표시를 하지 않는다.)
export function winnerRowIndex(rows,round,answer){
 const name=round?.winner?.nickname;if(!name||!Array.isArray(rows))return -1;
 const hits=rows.map((r,i)=>r?.nickname===name&&answerRow(r,answer)?i:-1).filter(i=>i>=0);
 if(!hits.length)return -1;
 const start=Number(round.startedAt);
 if(Number.isFinite(start)){const after=hits.find(i=>Number.isFinite(rows[i].at)&&rows[i].at>=start-2000);if(after!==undefined)return after;}
 return hits.at(-1);
}
export const PANE_MAX=120;
const EMPTY='방송 중 채팅이 여기에 함께 보여요.';

export function createCatchChat({feed,getAnswer=()=>'',max=PANE_MAX}){
 const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
 const el=node('section','catch-chat');el.setAttribute('aria-label','실시간 채팅');
 const head=node('div','catch-chat-head');head.append(node('strong','','실시간 채팅'),node('span','catch-chat-tip','정답이 들어간 채팅은 초록색'));
 const winner=node('p','catch-chat-winner');winner.setAttribute('role','status');winner.hidden=true;
 const list=node('div','catch-chat-list');list.setAttribute('role','log');list.setAttribute('aria-label','채팅 메시지');list.setAttribute('aria-live','polite');list.tabIndex=0;
 const empty=node('p','catch-chat-empty',EMPTY);
 const jump=node('button','catch-chat-jump small','새 채팅 ↓');jump.type='button';jump.hidden=true;
 const wrap=node('div','catch-chat-body');wrap.append(list,empty,jump);
 const form=node('div','catch-chat-send');
 const input=node('input');input.type='text';input.maxLength=200;input.placeholder='채팅 보내기 (예: 힌트)';input.setAttribute('aria-label','채팅 보내기');
 const send=node('button','small','보내기');send.type='button';
 const said=node('p','catch-chat-said');said.setAttribute('role','status');said.hidden=true;
 form.append(input,send);
 el.append(head,winner,wrap,form,said);
 let round=null;
 const atBottom=()=>list.scrollHeight-list.scrollTop-list.clientHeight<40;
 const mark=(row,data)=>{row.classList.toggle('is-answer',answerRow(data,getAnswer()));};
 const paintWinner=()=>{const rows=[...list.children],at=winnerRowIndex(rows.map(r=>r.data),round,getAnswer()||round?.answer||'');rows.forEach((row,i)=>row.classList.toggle('is-winner',i===at));};
 const rowOf=data=>{
  const row=node('div','catch-chat-row');if(data.mine)row.classList.add('mine');if(data.activity)row.classList.add('activity');
  const name=node('strong','catch-chat-name',data.mine?`${data.nickname||'DJ'} (나)`:String(data.nickname||''));
  row.append(name,node('span','catch-chat-text',String(data.text||'')));
  row.data=data;mark(row,data);return row;
 };
 const paintEmpty=()=>{empty.hidden=list.childElementCount>0;};
 // 맨 아래를 보고 있었는가(위로 올려 읽는 중이면 false). 창 크기가 바뀌어 칸이 줄어도 맨 아래를 지킨다.
 let stick=true;
 const add=data=>{
  const follow=stick||atBottom();list.append(rowOf(data));
  while(list.childElementCount>max)list.firstElementChild.remove();
  if(follow){list.scrollTop=list.scrollHeight;jump.hidden=true;}else jump.hidden=false;
  if(round?.winner)paintWinner();
  paintEmpty();
 };
 const reload=()=>{list.replaceChildren(...feed.recent().slice(-max).map(rowOf));list.scrollTop=list.scrollHeight;jump.hidden=true;paintWinner();paintEmpty();};
 feed.subscribe((type,data)=>{if(type==='add')add(data);else if(type==='clear'){list.replaceChildren();stick=true;jump.hidden=true;paintEmpty();}});
 const toEnd=()=>{stick=true;list.scrollTop=list.scrollHeight;jump.hidden=true;};
 jump.addEventListener('click',toEnd);
 list.addEventListener('scroll',()=>{stick=atBottom();if(stick)jump.hidden=true;});
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(stick)list.scrollTop=list.scrollHeight;}).observe(list);
 let sending=false;
 const submit=async()=>{
  const text=input.value.trim();if(!text||sending)return;
  sending=true;send.disabled=true;said.hidden=true;
  const ok=await feed.send(text);
  sending=false;send.disabled=false;
  if(ok){if(input.value.trim()===text)input.value='';}
  else{said.textContent='보내지 못했어요. 방송 중이고 DJ 채팅이 연결됐는지 확인해 주세요.';said.hidden=false;}
 };
 send.addEventListener('click',()=>void submit());
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault?.();void submit();}});
 reload();
 return{
  el,
  // 정답 칸이 바뀌면 초록 표시를 다시 맞춘다.
  refresh(){for(const row of list.children)if(row.data)mark(row,row.data);paintWinner();},
  // GET /api/bot/catchmind 의 round(없으면 null): 정답자가 나오면 맨 위 띠와 그 줄(판이 시작된 뒤 그 사람이 맞힌 줄).
  setRound(next){
   round=next&&typeof next==='object'?next:null;
   const name=round?.winner?.nickname?String(round.winner.nickname):'';
   paintWinner();
   winner.hidden=!name;winner.textContent=name?`🎉 정답자: ${name}${round?.answer?` · 정답 "${round.answer}"`:''}`:'';
  },
  scrollToEnd:toEnd
 };
}
