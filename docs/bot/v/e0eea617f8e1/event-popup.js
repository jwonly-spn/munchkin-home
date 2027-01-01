// 이벤트 안내 창(2027-01-01 지원 님 "이벤트 팝업 기존꺼 말고 하나 더 띄우자" · "전에 업뎃 안해도 되게끔 만들었잖아"):
//  서버 안내 창(server-popup.js)의 모양(theme)이 event 면 이 창을 그린다. 글·단추는 표 jl_popups, 그림은 먼치킨.com/event/<그림 이름>.webp 에서 오므로 다음 이벤트는 앱 업데이트 없이 띄운다.
//  points 는 첫 줄이 작은 글, 다음 줄이 크게 보이는 상품이다. 단추 kiugi-join 은 키우기 시즌에 바로 참가한다.
//  모양 event 를 모르는 옛 판은 이 안내를 통째로 건너뛴다.
import {esc,shell} from './kiugi-home/util.js';
import {FRAME,CSS,nameOk,failText,joinSeason3} from './kiugi-home/season3-invite.js';

// 주소는 앱이 정하고 서버는 이름만 고른다
export const eventArt=art=>/^event-[a-z0-9-]{1,24}$/.test(String(art))?'https://xn--s22bu18a0ub.com/event/'+art+'.webp':null;
const OWN=`.moon{display:block;padding:0}.moon .art{order:0;margin:0;overflow:hidden}.moon .art:after{background:linear-gradient(#06182200 86%,#061822)}
.moon .art.none{height:58px}.board{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.moon form{padding:4px clamp(12px,5cqw,24px) 24px}.moon h2{text-wrap:balance;overflow-wrap:anywhere}.moon .lines{font-size:clamp(13.5px,4.3cqw,16px)}
.moon .lines span{display:block;text-wrap:balance}.moon .x{background:#061822}.moon .name{font-size:14px;color:#cbbf9f}.moon .name b{color:#ffd98d}
.moon .prize{color:#fff6e2;font-weight:700}.moon .prize b{display:block;color:#ffd98d;font-size:clamp(25px,7.6cqw,35px);font-weight:900;line-height:1.3;text-wrap:balance;word-break:keep-all}`;

// 창을 연다 → {box, close}. kiugi: {api, state} — kiugi-join 일 때만 쓴다. 정해 둔 이름으로 바로 참가하고, 이름이 없거나 서버가 막으면 여기서 이름을 적는다
//  rest: {label, run} — 켤 때마다 뜨는 안내의 [다시 보지 않기]·[오늘은 그만 보기]
export function renderEvent(popup,{doc=globalThis.document,action='close',act=null,onClose=null,kiugi=null,rest=null,ok='확인'}={}){
 const box=doc.createElement('dialog'),css=doc.createElement('style'),body=doc.createElement('div');
 box.className='s3Invite';box.setAttribute('aria-label',popup.title);body.className='s3InviteBody';css.textContent=FRAME;box.append(css,body);
 const {root,box:view}=shell(body,doc),own=doc.createElement('style');own.textContent=CSS+OWN;root.append(own);
 const join=action==='kiugi-join',src=eventArt(popup.art);
 let now=kiugi?.state,busy=false,done=false,acted=false,error='',typed=nameOk(now?.name)?now.name:'',ask=!typed,noArt=!src;
 const joined=()=>now?.season3?.entered===true;
 // 이 판이 모르는 동작이면 단추 글도 [확인](그 글은 동작을 뜻하므로)
 const label=()=>join?(joined()?'확인했어요':busy?'참가하는 중이에요':popup.button||'참가하기'):busy?'잠시만요…':action==='close'&&popup.action!=='close'?ok:popup.button||ok;
 const nameBox=()=>!join||joined()?'':(ask?`<label>다른 방에 보일 이름<input maxlength="8" autocomplete="off" value="${esc(typed)}" ${busy?'disabled':''}></label><p class="hint">참가한 뒤에는 이름을 바꿀 수 없어요.`:`<p class="name">다른 방에 <b>${esc(typed)}</b> 방으로 보여요.<br>참가한 뒤에는 이름을 바꿀 수 없어요.`)+(now.enabled?'':'<br>참가하면 키우기도 같이 켜져요.')+'</p>';
 const prize=()=>{const [lead,...big]=popup.points||[];return !lead?'':big.length?`<p class="prize">${esc(lead)}${big.map(t=>`<b>${esc(t)}</b>`).join('')}</p>`:`<p class="prize"><b>${esc(lead)}</b></p>`;};
 const lines=()=>{const all=String(popup.body||'').split('\n').map(t=>t.trim()).filter(Boolean);return all.length?`<p class="lines">${all.map(t=>`<span>${esc(t)}</span>`).join('')}</p>`:'';};
 view.className='kh';
 const draw=()=>{
  view.innerHTML=`<section class="moon"><div class="art${noArt?' none':''}" aria-hidden="true">${noArt?'':`<img class="board" src="${esc(src)}" alt="" draggable="false">`}</div>
<button type="button" class="x" aria-label="닫기"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>
<form>${done?`<h2>참가했어요</h2><p>청취자가 방송 채팅에 <b style="color:#ffd98d">!세배</b>를 치면 시작해요.</p>${now.season3?.name?`<p>다른 방에는 <b style="color:#ffd98d">${esc(now.season3.name)}</b> 방으로 보여요.</p>`:''}`
 :`${popup.kicker?`<p class="kicker">${esc(popup.kicker)}</p>`:''}<h2>${esc(popup.title)}</h2>${lines()}${prize()}${nameBox()}${error?`<p class="bad" role="alert">${esc(error)}</p>`:''}`}<button type="submit" class="gold" ${busy?'disabled':''}>${esc(label())}</button>${rest&&!done?`<button type="button" class="later">${esc(rest.label)}</button>`:''}</form></section>`;
  // 그림을 못 받으면 빈 자리를 줄인다
  view.querySelector('.board')?.addEventListener('error',()=>{noArt=true;const a=view.querySelector('.art');a.classList.add('none');a.textContent='';},{once:true});
 };
 const close=()=>box.close();
 const send=async()=>{
  if(busy)return;if(join&&ask)typed=view.querySelector('input').value.trim();busy=true;error='';draw();
  try{
   // 창을 열어 둔 사이 바뀐 설정을 덮지 않게 지금 상태를 다시 읽는다
   if(join){now=await joinSeason3({api:kiugi.api,state:await kiugi.api('GET','f/kiugi/state'),name:typed});done=true;}
   else await act?.(action);
   acted=true;
  }catch(e){error=join?failText(e):String(e?.message||'잘 안 됐어요. 잠시 뒤 다시 눌러 주세요.').slice(0,160);if(join)ask=true;}
  busy=false;if(!box.isConnected)return;
  if(!join&&acted)return close();
  draw();view.querySelector(!join||done||nameOk(typed)?'.gold':'input').focus();
 };
 view.addEventListener('submit',e=>{e.preventDefault();if(action==='close'||join&&joined())close();else void send();});
 view.addEventListener('click',e=>{if(e.target.closest('.x'))close();else if(e.target.closest('.later')){rest.run(popup.id);close();}});
 box.addEventListener('close',()=>{box.remove();onClose?.({acted});},{once:true});
 draw();doc.body.append(box);
 try{box.showModal();}catch(e){box.remove();throw e;}
 return {box,close};
}
