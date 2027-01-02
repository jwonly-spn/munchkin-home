// 키우기 시즌3 참가하기(2026-12-29 지원 님 "안내팝업에 바로 참가하기"): 안내 창과 참가 보내기.
//  안내 창은 bbang/ui/after-update.js 가 띄우고, 키우기 홈의 [참가하기]도 이름을 정해야 할 때 같은 창을 연다.
//  참가는 엔진이 서버로 보내고(kiugi/season3.mjs requestJoin) 여기서는 답이 올 때까지 상태를 본다.
import {esc,shell} from './util.js';
import {orbs} from './moon.js';

const STEP_MS=700,WAIT_MS=40000;
export const nameOk=name=>name!=='DJ'&&/^[가-힣a-zA-Z0-9]{1,8}$/.test(name||'');
export const failText=e=>{const t=String(e?.message||'');return /[가-힣]/.test(t)?t:'참가하지 못했어요. 잠시 뒤 다시 눌러 주세요.';};

// 이름을 저장하고(키우기가 꺼져 있으면 함께 켠다) 참가한다 → 참가한 상태. 안 되면 까닭을 담아 던진다
export async function joinSeason3({api,state,name=state.name,wait=ms=>new Promise(r=>setTimeout(r,ms))}){
 if(!nameOk(name))throw Error('이름은 띄어쓰기 없이 한글, 영문, 숫자 8자까지 적어 주세요.');
 if(name!==state.name||!state.enabled)await api('POST','settings',{group:'kiugiSettings',value:{...state.settings,enabled:true,character:{...state.settings?.character,name}},groupRevisions:{kiugiSettings:state.version}});
 let now=await api('POST','f/kiugi/season3/join');
 // 휴대폰은 방금 받은 답을 잠깐 다시 써서, 누르기 전 상태가 올 수 있다. 참가했거나 까닭이 올 때까지 본다
 //  앞에 누른 것의 까닭(번호 no 가 더 작다)은 이번 답이 아니다
 const no=now.season3?.join?.no||0,waiting=x=>x&&!x.entered&&(x.join?.busy||!x.join?.error||(x.join.no||0)<no);
 for(let left=WAIT_MS;waiting(now.season3)&&left>0;left-=STEP_MS){await wait(STEP_MS);now=await api('GET','f/kiugi/state');}
 if(now.season3?.entered)return now;
 throw Error(now.season3?.join?.error||'서버 답을 받지 못했어요. 잠시 뒤 다시 눌러 주세요.');
}

export const FRAME=`dialog.s3Invite{position:fixed!important;inset:0!important;margin:auto!important;padding:0!important;border:0!important;width:min(480px,calc(100% - 24px))!important;height:fit-content!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:calc(100dvh - 32px)!important;border-radius:24px!important;background:#061822!important;box-shadow:0 0 0 1px #d9b67299,0 30px 90px #03121ab3!important;overflow:auto!important;opacity:1!important;transform:none!important}
dialog.s3Invite>:not(.s3InviteBody){display:none!important}
dialog.s3Invite::backdrop{background:#030c12b8!important}`;
export const CSS=`.moon{height:auto;container-type:inline-size;text-align:center}.moon>*{--s:calc(100cqw/800);--cx:662;--cy:92}
.moon .art{position:relative;inset:auto;height:calc(520*var(--s))}.moon .art:after{background:linear-gradient(#06182200 70%,#061822)}
.x{position:absolute;z-index:3;right:10px;top:10px;width:44px;height:44px;min-height:0;padding:0;border:0;border-radius:50%;background:#061822b3;color:#fff4dc}
.moon form{position:relative;z-index:2;display:grid;gap:12px;padding:0 24px 24px}.moon h2{font-size:clamp(31px,9.4cqw,43px);font-weight:900;line-height:1.2}
.moon p{color:#f3e6c9;font-size:16px;line-height:1.55}.kicker{color:#ffd98d!important;font-weight:750;margin-bottom:-10px}
label{display:grid;gap:7px;text-align:left;font-weight:700;color:#fff4dc;margin-top:4px}
.moon input{background:#0a2430;color:#fff6e2;border-color:#d9b672;min-height:50px;font-size:17px}
.moon .hint{font-size:14px;color:#cbbf9f;text-align:left;margin-top:-5px}.moon .bad{color:#ffb4a0;font-weight:700;text-align:left}
.moon .gold,.moon .later{min-height:54px;border:0;border-radius:14px;font-size:18px;font-weight:800;width:100%}.moon .later{background:none;color:#e8dcc0;min-height:44px;font-size:16px;font-weight:650;margin-top:-6px}`;

// 창을 연다. 다른 창이 떠 있으면 null. 참가되면 onDone(상태). 이미 참가했거나 끝난 뒤에는(설정의 다시 보기) 안내만 보여 준다.
export function openInvite({doc=document,api,state,error='',onDone=()=>{}}){
 if(doc.querySelector('dialog[open]'))return null;
 const box=doc.createElement('dialog'),css=doc.createElement('style'),body=doc.createElement('div');
 box.className='s3Invite';box.setAttribute('aria-label',state.season3?.entered?'키우기 시즌 3 안내':'키우기 시즌 3 참가하기');body.className='s3InviteBody';css.textContent=FRAME;box.append(css,body);
 const {root,box:view}=shell(body,doc),own=doc.createElement('style');own.textContent=CSS;root.append(own);
 const read=state.season3?.entered===true||state.season3?.over===true;
 let now=state,busy=false,done=false,typed=nameOk(state.name)?state.name:'';
 view.className='kh';
 const draw=()=>{
  view.innerHTML=`<section class="moon"><div class="art" aria-hidden="true"><i class="sky"></i>${orbs(7)}<img class="chest" src="/bot/kiugi-home/s3/najeon.webp" alt="" draggable="false"></div>
<button type="button" class="x" aria-label="닫기"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>
<form>${read?`<p class="kicker">키우기 시즌 3</p><h2>드래곤볼 모으기</h2><p>청취자와 세배하고 복주머니를 열어<br>우리 방 드래곤볼을 모아요.</p><p>1월 30일까지 모으고<br>31일 저녁에 키우기.com에서 발표해요.</p><button type="submit" class="gold">확인했어요</button>`:done?`<h2>참가했어요</h2><p>청취자가 방송 채팅에 <b style="color:#ffd98d">!세배</b>를 치면 시작해요.</p>${now.season3?.name?`<p>다른 방에는 <b style="color:#ffd98d">${esc(now.season3.name)}</b> 방으로 보여요.</p>`:''}<button type="submit" class="gold">확인했어요</button>`
 :`<p class="kicker">키우기 시즌 3</p><h2>드래곤볼 모으기</h2><p>청취자와 세배하고 복주머니를 열어<br>우리 방 드래곤볼을 모아요.</p>
<label>다른 방에 보일 이름<input maxlength="8" autocomplete="off" value="${esc(typed)}" ${busy?'disabled':''}></label><p class="hint">참가한 뒤에는 이름을 바꿀 수 없어요.${now.enabled?'':'<br>참가하면 키우기도 같이 켜져요.'}</p>
${error?`<p class="bad" role="alert">${esc(error)}</p>`:''}<button type="submit" class="gold" ${busy?'disabled':''}>${busy?'참가하는 중이에요':'참가하기'}</button><button type="button" class="later">나중에</button>`}</form></section>`;
 };
 const send=async()=>{
  if(busy)return;typed=view.querySelector('input').value.trim();busy=true;error='';draw();
  try{
   // 창을 열어 둔 사이 바뀐 설정을 덮지 않게 지금 상태를 다시 읽는다
   now=await joinSeason3({api,state:await api('GET','f/kiugi/state'),name:typed});done=true;onDone(now);
  }catch(e){error=failText(e);}
  busy=false;if(!box.isConnected)return;
  draw();view.querySelector(done||nameOk(typed)?'.gold':'input').focus();
 };
 view.addEventListener('submit',e=>{e.preventDefault();if(done||read)box.close();else void send();});
 view.addEventListener('click',e=>{if(e.target.closest('.x,.later'))box.close();});
 box.addEventListener('close',()=>box.remove(),{once:true});
 draw();doc.body.append(box);
 try{box.showModal();}catch(e){box.remove();throw e;}
 return box;
}
