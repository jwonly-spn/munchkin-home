// 방송 중 알림 한 줄(UIUX 고침 4 — 2026-12-12 지원 님 "추천대로", 검토 s7 시안 A): 먼치킨 LIVE(송출)가 켜져 방송 중이면 BOT 홈 맨 위에 한 줄
//  "먼치킨 LIVE 로 방송하고 있어요 [LIVE 로 가기] [이 창에서 계속]". 방송 상황판은 그대로(지원 님: 채팅은 송출 창·스푼 앱에서 봄).
//  아는 길: 엔진 GET /api/bot/studio-together 의 link.online·link.live(송출이 /link/v1/studio-live 로 30초마다 알리는 PC 방송 상태 — 90초가 지나면 믿지 않는다).
//  송출과 잇는 판(features.studioLink)의 본 창에서만 — 송출 안에 끼운 먼치킨 화면(?embed=1)은 이미 LIVE 라 띄우지 않는다.
//  [LIVE 로 가기] = studioWindow.openStudio()(머리줄 [송출(PC 방송)] 단추와 같은 길) · [이 창에서 계속] = 이번 방송 동안 숨김(LIVE 방송이 끝나면 다시 처음부터).
//  청취자 정보는 읽지 않는다. 위쪽(LIVE_NOTE_TEXT·liveNoteState)은 문서 없이 돈다(노드 시험이 부른다).

export const LIVE_NOTE_TEXT=Object.freeze({
 title:'MUMU Studio 로 방송하고 있어요',
 sub:'후원 확인·게임 시작은 LIVE 오른쪽 봇 칸에서 해도 똑같아요. 이 창은 설정을 바꿀 때만 열어도 돼요.',
 go:'LIVE 로 가기',stay:'이 창에서 계속',
 opening:'MUMU Studio 를 앞으로 가져오고 있어요.',failed:'MUMU Studio 를 열지 못했어요.'
});
export const LIVE_NOTE_HIDE_KEY='jun-live-note-hide';

// 띄울지: v = studio-together 답, hidden = 이번 방송에 [이 창에서 계속]을 눌렀나 → 'show' | 'hide' | 'off'(LIVE 방송 아님 — 숨김 기억을 지운다)
export function liveNoteState(v,hidden=false){
 const live=v?.available!==false&&v?.link?.online===true&&v?.link?.live===true;
 if(!live)return'off';
 return hidden?'hide':'show';
}

const store=globalThis.sessionStorage;
const readHide=()=>{try{return store?.getItem(LIVE_NOTE_HIDE_KEY)==='1';}catch{return false;}};
const writeHide=v=>{try{if(v)store?.setItem(LIVE_NOTE_HIDE_KEY,'1');else store?.removeItem(LIVE_NOTE_HIDE_KEY);}catch{}};

// root: 줄을 넣을 자리(#live-note) → 멈추는 함수. read = 상태 읽기(시험·미리 보기가 바꿔 넣는다)
export function mountLiveNote({root,toast=null,isCurrent=()=>true,intervalMs=10000,read=null,win=globalThis.window}={}){
 if(!root||typeof win?.studioWindow?.openStudio!=='function')return()=>{};
 const get=read||(async()=>{const r=await fetch('/api/bot/studio-together',{cache:'no-store'});if(!r.ok)throw Error('studio-together');return r.json();});
 let stopped=false,shown=false;
 const t=LIVE_NOTE_TEXT;
 const paint=state=>{
  if(state==='off')writeHide(false);
  const on=state==='show';
  if(on===shown&&root.childElementCount===(on?1:0))return;shown=on;
  if(!on){root.replaceChildren();root.hidden=true;return;}
  const box=document.createElement('section');box.className='live-note';box.setAttribute('role','status');box.setAttribute('aria-label',t.title);
  const dot=document.createElement('i');dot.className='live-note-dot';dot.setAttribute('aria-hidden','true');
  const words=document.createElement('div');words.className='live-note-words';
  const b=document.createElement('b');b.textContent=t.title;const p=document.createElement('p');p.textContent=t.sub;words.append(b,p);
  const go=document.createElement('button');go.type='button';go.className='primary live-note-go';go.textContent=t.go;
  go.addEventListener('click',async()=>{go.disabled=true;try{await win?.studioWindow?.openStudio?.();toast?.(t.opening);}catch(e){toast?.(e?.message||t.failed);}go.disabled=false;});
  const stay=document.createElement('button');stay.type='button';stay.className='live-note-stay';stay.textContent=t.stay;
  stay.addEventListener('click',()=>{writeHide(true);paint('hide');});
  box.append(dot,words,go,stay);root.replaceChildren(box);root.hidden=false;
 };
 const tick=async()=>{
  if(stopped||!isCurrent())return;
  if(typeof document!=='undefined'&&document.visibilityState==='hidden')return;
  try{const v=await get();if(stopped||!isCurrent())return;paint(liveNoteState(v,readHide()));}catch{}
 };
 root.hidden=true;void tick();
 const timer=setInterval(()=>void tick(),intervalMs);
 return()=>{stopped=true;clearInterval(timer);};
}
