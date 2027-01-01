// 스푼 투표 · 편지함(송출 창 방송 설정). 2026-10-09 고침: 확인 창은 HTML 대화 상자(confirmAction — 예전 confirm() 은 창 전체를 멈췄다),
// 칸이 실제로 보일 때만 8초마다 읽기(예전에는 숨긴 칸도 읽었다), 잠깐 연결이 흔들리면 "연결 확인 중"(목록을 지우지 않는다),
// 투표 종료 결과는 DJ가 닫을 때까지 남긴다, 앞 요청이 늦어도 목록 읽기는 계속한다, 표 수가 숫자가 아니면 "집계 대기".
// 2026-11-17 A5-3: 읽을 때마다 편지 번호를 알린다(jun-spoon-letters — 송출 창 왼쪽 탭 줄 "편지함"의 새 편지 수 배지). 편지함이 열려 있으면
// 칸이 숨어 있어도 30초마다만 다시 읽는다(HIDDEN_READ_MS — 보일 때는 예전처럼 8초마다). 요청은 같은 목록 읽기(/api/spoon-play)뿐.
import {confirmAction} from './dialogs.js';
export const PLAY_TEXT=Object.freeze({idle:'방송을 시작하면 쓸 수 있어요.',checking:'스푼 연결 확인 중… 잠깐 기다려 주세요. (목록은 그대로예요)',loading:'목록을 불러오는 중…'});
// 표 수: 숫자 또는 숫자 글자만(그 밖은 "집계 대기")
export function voteText(v){const n=typeof v==='number'?(Number.isFinite(v)&&v>=0?v:null):typeof v==='string'&&/^\d{1,9}$/.test(v.trim())?Number(v.trim()):null;return n===null?'집계 대기':`${n.toLocaleString('ko-KR')}표`;}
// 편지함이 열려 있고 칸이 숨어 있을 때 다시 읽는 간격(새 편지 수 배지)
export const HIDDEN_READ_MS=30000;
// 칸이 실제로 보이는가(숨긴 탭·접은 칸이면 아니다). 예전 getBoundingClientRect().top<innerHeight 는 숨긴 칸에서도 참이었다.
export function isShown(el){if(!el||el.hidden)return false;if(el.offsetParent===null)return false;const r=el.getClientRects?.();return !r||r.length>0;}
export function setupSpoonPlay(root=document.getElementById('spoonPlay'),{api=defaultApi,ask=confirmAction,win=window,doc=document}={}){
 if(!root)return null;
 root.innerHTML=`<p id="playState" class="hint" role="status">${PLAY_TEXT.idle}</p><fieldset id="playControls" disabled><div class="play-create"><form id="pollForm"><h3>투표 만들기</h3><label>질문<input name="title" maxlength="100" required placeholder="오늘 어떤 이야기를 할까요?"></label><label>선택지 · 한 줄에 하나, 2~5개<textarea name="items" rows="3" required placeholder="고민 상담&#10;음악 이야기"></textarea></label><button type="submit">스푼 투표 시작</button></form><form id="mailForm"><h3>편지함 열기</h3><label>편지 주제<input name="title" maxlength="100" required placeholder="오늘 있었던 일을 보내 주세요"></label><p class="hint">편지는 DJ만 읽어요. ‘방송에 공개’를 눌러야 청취자에게 보여요.</p><button type="submit">스푼 편지함 열기</button></form></div><button id="playRefresh" type="button" class="secondary">목록 새로고침</button><div id="playFinal"></div><div id="playResult"></div></fieldset>`;
 const state=root.querySelector('#playState'),controls=root.querySelector('#playControls'),result=root.querySelector('#playResult'),final=root.querySelector('#playFinal');
 const busy=new Set();let reading=false,liveId=null,ready=false,mailboxOpen=false,lastRead=0;
 // 새 편지 수 배지에 알리기(편지 번호만 — 내용·닉네임은 보내지 않는다)
 const tellLetters=(id,messages=[])=>{try{win.dispatchEvent(new CustomEvent('jun-spoon-letters',{detail:{liveId:id,ids:messages.map(m=>String(m?.id??m?.message_id??'')).filter(Boolean)}}));}catch{}};
 const el=(tag,text)=>{const n=doc.createElement(tag);n.textContent=text;return n;};
 const paintControls=()=>{controls.disabled=!liveId||!ready;for(const b of result.querySelectorAll('button[data-kind]'))b.disabled=busy.has(b.dataset.kind);root.querySelector('#pollForm button').disabled=busy.has('poll');root.querySelector('#mailForm button').disabled=busy.has('mailbox');};
 async function act(body,prompt){
  if(busy.has(body.kind)||!liveId||!ready)return;
  if(prompt&&!await ask(prompt))return;
  busy.add(body.kind);paintControls();
  try{
   const r=await api(body);state.textContent=r.recovered?'투표가 끝난 것을 확인했어요.':'적용했어요.';
   // 종료한 투표 결과는 DJ가 "닫기"를 누를 때까지 위에 남긴다(8초마다 목록을 새로 그려도 지워지지 않게).
   if(body.action==='close'&&body.kind==='poll'&&r.data){const box=el('section','');box.className='play-final';box.append(el('h3','종료한 투표 결과'));renderPoll(box,r.data,false);const close=el('button','닫기');close.type='button';close.className='secondary';close.onclick=()=>box.remove();box.append(close);final.replaceChildren(box);}
   await read();
  }catch(e){state.textContent=e.message+' · 목록을 새로고침해 결과를 확인하세요.';}
  finally{busy.delete(body.kind);paintControls();}
 }
 function button(box,text,body,prompt){const b=el('button',text);b.type='button';b.className='secondary';b.dataset.kind=body.kind;b.disabled=busy.has(body.kind);b.onclick=()=>act(body,prompt);box.append(b);}
 function renderPoll(box,p,active=true){box.append(el('h3',p.title||'투표'));for(const i of (Array.isArray(p.items)?p.items:Array.isArray(p.result)?p.result:[])){box.append(el('p',`${i?.name||i?.title||'선택지'} · ${voteText(i?.count)}`));}if(active)button(box,'투표 종료',{kind:'poll',action:'close',id:p.id},'현재 스푼 투표를 종료할까요?');}
 async function read(){
  if(reading||!liveId||!ready)return;reading=true;lastRead=Date.now();const scope=liveId;
  try{
   const data=await api();if(liveId!==scope)return;
   result.replaceChildren();
   if(data.poll){const box=el('section','');renderPoll(box,data.poll);result.append(box);}
   if(data.mailbox){const box=el('section','');box.append(el('h3',data.mailbox.title||'편지함'));button(box,'편지함 종료',{kind:'mailbox',action:'close',id:data.mailbox.id},'현재 스푼 편지함을 종료할까요?');for(const m of Array.isArray(data.messages)?data.messages:[]){const row=el('article','');row.className='letter-card';row.append(el('strong',m.is_anonymous?'익명':m.nickname||'청취자'),el('p',m.message||''));const id=m.id??m.message_id,current=data.current;const published=current&&(current.id??current.message_id)===id&&current.is_publish===true;button(row,published?'공개 해제':'방송에 공개',{kind:'mailbox',action:'publish',id:data.mailbox.id,messageId:id,publish:!published},published?'이 편지의 공개를 해제할까요?':'이 편지 내용을 방송 청취자에게 공개할까요?');button(row,'편지 지우기',{kind:'mailbox',action:'remove',id:data.mailbox.id,messageId:id},'이 편지를 지울까요?');box.append(row);}if(!data.messages?.length)box.append(el('p','아직 온 편지가 없어요.'));result.append(box);}
   if(!data.poll&&!data.mailbox)result.append(el('p','진행 중인 투표·편지함이 없어요.'));
   mailboxOpen=Boolean(data.mailbox);tellLetters(scope,data.mailbox&&Array.isArray(data.messages)?data.messages:[]);
   state.textContent='스푼과 연결됨 · '+new Date().toLocaleTimeString('ko-KR');
  }catch(e){state.textContent=e.message;}
  finally{reading=false;paintControls();}
 }
 root.querySelector('#pollForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);act({kind:'poll',action:'create',title:f.get('title'),items:String(f.get('items')).split('\n').map(x=>x.trim()).filter(Boolean).map(title=>({title}))});};
 root.querySelector('#mailForm').onsubmit=e=>{e.preventDefault();act({kind:'mailbox',action:'create',title:new FormData(e.target).get('title')});};
 root.querySelector('#playRefresh').onclick=()=>read();
 // 방송 중인지와 스푼 연결(transportReady)을 따로 본다: 방송은 그대로인데 연결만 잠깐 흔들리면 목록을 지우지 않고 "연결 확인 중".
 win.addEventListener('jun-input-status',({detail:s})=>{
  const id=s?.broadcast?.state==='streaming'?s.broadcast.liveId??null:null,nowReady=Boolean(s?.bridge?.transportReady);
  if(id!==liveId){liveId=id;ready=nowReady;mailboxOpen=false;tellLetters(id);result.replaceChildren();final.replaceChildren();state.textContent=!id?PLAY_TEXT.idle:ready?PLAY_TEXT.loading:PLAY_TEXT.checking;paintControls();if(id&&ready)void read();return;}
  if(nowReady!==ready){ready=nowReady;state.textContent=!liveId?PLAY_TEXT.idle:ready?PLAY_TEXT.loading:PLAY_TEXT.checking;paintControls();if(liveId&&ready)void read();}
 });
 const timer=setInterval(()=>{if(!doc.hidden&&liveId&&ready&&(isShown(root)||mailboxOpen&&Date.now()-lastRead>=HIDDEN_READ_MS))void read();},8000);
 return {read,act,stop:()=>clearInterval(timer)};
}
async function defaultApi(body){const r=await fetch('/api/spoon-play',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'스푼 요청 실패');return data;}
if(typeof document!=='undefined'&&document.getElementById('spoonPlay'))setupSpoonPlay();
