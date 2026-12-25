import {pollJson} from './poll-json.js';
// 송출 창 "봇" 칸(2026-10-10 전에는 "방송 이벤트" 칸) 진행 탭의 미니게임 단추(2026-10-09 사용자 "송출 프로그램도 같이 쓰는 사람은 미니게임 업다운이나 초성퀴즈도 송출 프로그램에서 클릭으로 바로").
// 같은 PC 의 먼치킨(봇)이 방송에 붙어 일할 때: [초성퀴즈] [업다운]. 한 번 누르면 바로 시작한다(사용자 "바로바로 클릭으로").
//  문제 수·단어 묶음·숫자 범위·보상은 먼치킨 미니게임 화면에 저장한 그대로다.
// 진행 중이면 그 판의 줄(초성퀴즈 2/5 · ㄱㅇㅇ · 0:42 남음)과 [힌트] [넘기기] [끝내기](끝내기도 두 번). 정답·숫자는 송출 창에 오지 않는다(먼치킨 미니게임 화면에서 본다).
// 가위바위보는 따로 시작하지 않는다(켜 두면 청취자가 채팅으로 언제든) → 켜짐·꺼짐만 보인다.
// GET·POST /api/bot/studio/games: 송출 프로그램은 송출 엔진이 로컬 연결로 먼치킨에 넘기고(봇 src/bot/studio-games.mjs — 봇 화면과 같은 길·같은 검사),
//  통합판은 같은 엔진이 바로 받는다. 화면이 보일 때 진행 중이면 2초, 아니면 4초마다 다시 읽는다.
// 맨 위에서는 아무것도 실행하지 않는다(시험에서 그냥 불러올 수 있게).
import {showToast,tellBotOffline} from './studio-program.js';

export const GAMES_IDLE_TEXT='먼치킨 BOT이 켜져 있고 방송 중일 때 쓸 수 있어요.';
export const START_ASK='한 번 더 누르면 시작해요';
export const STOP_ASK='한 번 더 누르면 끝나요';
export const ARM_MS=4000;
export const GAME_KEYS=Object.freeze(['chosung','updown']);
const TITLES=Object.freeze({chosung:'초성퀴즈',updown:'업다운'});
const START_TITLE='문제 수·단어 묶음·숫자 범위·보상은 먼치킨 미니게임 화면에 저장한 그대로예요. 두 번 눌러야 시작해요.';
export const clock=s=>s==null||!Number.isFinite(Number(s))?'':`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;

// 단추 아래 한 줄: 왜 지금 시작할 수 없는지(시작할 수 있으면 빈 글)
function noteOf(r){
 if(r.outdated===true)return String(r.notice||'').trim();
 if(r.linked===false||r.available!==true){const why=['old','mismatch'].includes(r.peerState)?String(r.notice||'').trim():'';return why||GAMES_IDLE_TEXT;}
 return String(r.reason||'').trim();
}
// /api/bot/studio/games 의 답 → 화면이 쓰는 모양. 통합판(연결 없이 바로 받음)의 답에는 linked 가 없다.
export function gamesView(raw){
 const r=raw&&typeof raw==='object'?raw:{},list=Array.isArray(r.games)?r.games.filter(g=>g&&typeof g.key==='string'):[];
 const linked=r.linked!==false&&r.available===true;
 return{linked,outdated:r.outdated===true,ready:linked&&r.outdated!==true&&r.ready===true,running:r.running===true,enabled:r.enabled===true,
  busy:r.busy&&typeof r.busy==='object'?r.busy:null,active:r.active&&typeof r.active==='object'&&GAME_KEYS.includes(r.active.kind)?r.active:null,
  rps:linked?list.find(g=>g.key==='rps')||null:null,note:noteOf(r)};
}
// 진행 중인 판 한 줄(정답·숫자는 없다) → {k,v,t} | null
export function liveLine(a){
 if(!a)return null;
 if(a.kind==='chosung'){const asking=a.phase==='ask';return{k:`초성퀴즈 ${a.round}/${a.rounds}`,v:asking?String(a.hint||a.question||''):'다음 문제 준비 중',t:asking?(a.secondsLeft!=null?clock(a.secondsLeft)+' 남음':''):a.nextIn!=null?`${a.nextIn}초 뒤 다음 문제`:''};}
 if(a.kind==='updown')return{k:'업다운',v:a.lo===a.hi?`${a.lo}만 남음`:`${a.lo} ~ ${a.hi}`,t:`추측 ${Number(a.tries)||0}번${a.secondsLeft!=null?' · '+clock(a.secondsLeft)+' 남음':''}`};
 return null;
}
export const rpsText=rps=>rps?`가위바위보 ${rps.on?'켜짐':'꺼짐'}`:'';
export const rpsTitle=rps=>`가위바위보는 따로 시작하지 않아요. 켜 두면 청취자가 채팅으로 ${rps?.cmd||'!가위바위보'} 하고 언제든 해요. 켜고 끄기·보상은 먼치킨 미니게임 화면에서 정해요.`;

async function call(body){
 const r=await pollJson('/api/bot/studio/games',body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const d=await r.json().catch(()=>({}));
 if(!r.ok)throw Object.assign(Error(d.error||'요청이 실패했어요.'),{status:r.status,code:d.code});
 return d;
}
function node(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;}
function button(text,className='secondary small'){const b=node('button',className,text);b.type='button';return b;}

// 단추 묶음을 만든다(붙이는 곳은 부른 쪽 — studio-bot-panel.js 가 "봇" 칸의 진행 탭에 둔다).
// poll:false(2026-10-10): 스스로 묻지 않고 "봇" 칸이 한 번에 받아 온 상태(studio/panel 의 games)를 feed() 로 받는다(연결로 오가는 요청을 줄인다).
//  켜져 있는 먼치킨이 "봇" 칸을 모르는 예전 판이면 칸이 setPolling(true) 로 다시 스스로 묻게 한다. 누른 뒤에는 늘 한 번 직접 다시 묻는다.
export function setupStudioGames({intervalMs=2000,idleMs=4000,toast=showToast,now=()=>Date.now(),poll=true}={}){
 let view=gamesView(null),acting=false,lastAt=0,liveId='',loading=false,polling=poll!==false;
 const el=node('div','studio-games');el.setAttribute('role','group');el.setAttribute('aria-label','미니게임');
 const row=node('div','studio-games-row');
 const starts=new Map(GAME_KEYS.map(key=>{const b=button(TITLES[key]);b.dataset.game=key;b.title=START_TITLE;b.disabled=true;return[key,b];}));
 const rps=node('span','studio-games-rps');rps.hidden=true;
 row.append(node('span','studio-games-k','🎮 미니게임'),...starts.values(),rps);
 const live=node('div','studio-games-live');live.hidden=true;live.setAttribute('aria-live','polite');
 const k=node('b','studio-games-lk'),v=node('span','studio-games-lv'),t=node('span','studio-games-lt');
 const hint=button('힌트'),skip=button('넘기기'),stop=button('끝내기');
 hint.title='채팅에 힌트를 한 글자 더 줘요';skip.title='이 문제를 넘기고 다음 문제를 내요';stop.title='게임을 끝내요(한 번 더 눌러야 끝나요)';
 const acts=node('span','studio-games-acts');acts.append(hint,skip,stop);live.append(k,v,t,acts);
 const note=node('p','hint studio-games-note');note.setAttribute('role','status');note.hidden=true;
 el.append(row,live,note);

 // 두 번 누르기: 처음 누르면 글자가 바뀌고 4초 뒤 되돌아간다(상황판 "바로 시작"·진행 중 칸 "끝내기"와 같다)
 const disarm=b=>{clearTimeout(b._sgTimer);if(!b.dataset.armed)return;delete b.dataset.armed;b.classList.remove('studio-games-confirm');paint();};
 const arm=(b,text)=>{for(const other of [...starts.values(),stop])if(other!==b)disarm(other);b.dataset.armed='1';b.classList.add('studio-games-confirm');b.textContent=text;clearTimeout(b._sgTimer);b._sgTimer=setTimeout(()=>disarm(b),ARM_MS);};
 function paint(){
  const a=view.active;
  for(const [key,b] of starts){
   const off=acting||!view.ready;if(off&&b.dataset.armed){clearTimeout(b._sgTimer);delete b.dataset.armed;b.classList.remove('studio-games-confirm');}
   b.disabled=off;b.textContent=b.dataset.armed?START_ASK:TITLES[key];
  }
  rps.hidden=!view.rps;if(view.rps){rps.textContent=rpsText(view.rps);rps.title=rpsTitle(view.rps);rps.dataset.on=view.rps.on?'1':'0';}
  const line=liveLine(a),id=a?`${a.kind}:${a.id||''}`:'';
  if(id!==liveId){liveId=id;if(stop.dataset.armed){clearTimeout(stop._sgTimer);delete stop.dataset.armed;stop.classList.remove('studio-games-confirm');}}
  live.hidden=!line;
  if(line){
   k.textContent=line.k;v.textContent=line.v;t.textContent=line.t;
   const quiz=a.kind==='chosung',asking=quiz&&a.phase==='ask';
   hint.hidden=skip.hidden=!quiz;hint.disabled=acting||!asking||Number(a.hints)>=Number(a.maxHints);skip.disabled=acting;
   stop.disabled=acting;stop.textContent=stop.dataset.armed?STOP_ASK:'끝내기';
  }
  const text=a?'':view.note;note.hidden=!text;note.textContent=text;
  el.dataset.state=a?'live':view.ready?'ready':'off';
 }
 async function refresh(){
  if(loading)return view;loading=true;
  try{view=gamesView(await call());}catch{view=gamesView(null);}
  finally{loading=false;lastAt=now();}
  paint();return view;
 }
 async function act(body,fallback){
  if(acting)return;acting=true;paint();
  try{const r=await call(body);view=gamesView(r);if(r.text)toast(r.text);}
  catch(error){if(!tellBotOffline(error))toast(error.message||fallback);}
  finally{acting=false;}
  paint();await refresh();
 }
 // 시작은 한 번 누르면 바로(2026-10-09 사용자 "바로바로 클릭으로") — 끝내기만 두 번(진행 중인 판을 실수로 끝내지 않게)
 for(const [key,b] of starts)b.addEventListener('click',()=>{
  if(b.disabled)return;
  return act({action:'start',game:key},'시작하지 못했어요.');
 });
 hint.addEventListener('click',()=>hint.disabled?undefined:act({action:'hint'},'힌트를 주지 못했어요.'));
 skip.addEventListener('click',()=>skip.disabled?undefined:act({action:'skip'},'넘기지 못했어요.'));
 stop.addEventListener('click',()=>{
  if(stop.disabled)return;
  if(!stop.dataset.armed){arm(stop,STOP_ASK);return;}
  clearTimeout(stop._sgTimer);delete stop.dataset.armed;stop.classList.remove('studio-games-confirm');
  return act({action:'stop',game:view.active?.kind},'끝내지 못했어요.');
 });
 // 화면이 보일 때만 읽는다. 진행 중이면 2초, 아니면 4초마다.
 const tick=()=>{if(!polling||document.visibilityState==='hidden'||acting)return;if(!view.active&&now()-lastAt<idleMs-50)return;void refresh();};
 const timer=setInterval(tick,intervalMs);
 paint();if(polling)void refresh();
 // 다른 곳(봇 칸)이 받아 온 상태를 넣는다. 누르는 중이면 그 답을 기다린다.
 const feed=raw=>{if(acting)return view;view=gamesView(raw);lastAt=now();paint();return view;};
 // el._sg: 묶음을 붙인 쪽·시험이 다시 읽기(refresh)를 부를 수 있게(상황판 칸의 el._gm 과 같은 방식)
 const api={el,refresh,paint,tick,feed,setPolling(on){const was=polling;polling=on!==false;if(polling&&!was)void refresh();},get polling(){return polling;},get view(){return view;},dispose(){clearInterval(timer);for(const b of [...starts.values(),stop])clearTimeout(b._sgTimer);}};
 el._sg=api;return api;
}
