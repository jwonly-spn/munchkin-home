// 예약 알림(2026-12-23): 정한 시간이 되면 DJ 화면에만 알려요. 채팅에는 나가지 않아요.
//  저장과 셈은 옛 봇 화면과 같은 /remind-store.js 라서, 맞춰 둔 알림이 그대로 이어져요. 울리는 것은 어느 화면에 있어도 돼요.
import {QUICK_MINUTES,REMIND_EXAMPLES,REMIND_TEXT_MAX,ackFired,addReminder,clockText,leftText,nextDueIn,readFired,readReminders,removeReminder,takeDue} from '/bot/v/476f00c527e3/remind-store.js';
import {$,esc,notify} from '/bot/v/476f00c527e3/bbang/ui/common.js';
import {has} from '/bot/v/476f00c527e3/bbang/look-name.js';
import {node,put} from './parts.js';

const store=localStorage,PAINT='munchkin-remind';
let live=()=>false,started=false,timer=0;
const again=()=>dispatchEvent(new Event(PAINT));

const shelf=document.createElement('div');
shelf.className='mkBells';shelf.setAttribute('aria-live','assertive');
// 열린 창이 있으면 그 안에 두어야 보이고 눌려요. 창이 닫히면 화면으로 돌아와요.
function place(){const top=[...document.querySelectorAll('dialog[open]')].at(-1)||document.body;if(shelf.parentElement!==top||!shelf.isConnected)top.append(shelf);}
function ring(r,fresh){
  if($(`[data-bell="${r.id}"]`,shelf))return;
  const card=node(`<section class="mkBell" data-bell="${esc(r.id)}" role="alert"><small>예약 알림 · ${esc(clockText(r.at))}</small><b>${esc(r.text)}</b><div class="row"><button type="button" class="soft">5분 뒤 다시</button><button type="button" class="primary">확인</button></div></section>`);
  const done=()=>{ackFired(store,r.id);card.remove();};
  $('.soft',card).onclick=()=>{done();try{addReminder(store,{text:r.text,minutes:5});}catch(e){notify(e.message);}plan();again();};
  $('.primary',card).onclick=done;
  shelf.append(card);
  if(fresh&&!live()&&has.mobile!==true)import('/bot/v/476f00c527e3/mk-sound.js').then(m=>m.playSound('pop')).catch(()=>{}); // 방송 중에는 소리 없이 떠요
}
function plan(){
  clearTimeout(timer);
  const due=takeDue(store);for(const r of due)ring(r,true);
  if(due.length)again();
  if(shelf.childElementCount)place();
  const wait=nextDueIn(store);if(wait!==null)timer=setTimeout(plan,Math.min(60000,wait+50));
}
/** 앱을 켤 때 한 번(munchkin/home/sync.js) */
export function startRemind(ctx){
  if(started)return;started=true;
  live=()=>ctx.state?.broadcast?.state==='streaming';
  for(const r of readFired(store))ring(r,false);
  plan();
  // 잠자기에서 깨어난 뒤와 창이 열리고 닫힌 뒤에도 놓치지 않아요
  setInterval(()=>{if(shelf.childElementCount)place();const wait=nextDueIn(store);if(wait!==null&&wait<=0)plan();},1000);
  addEventListener('storage',plan);
}

/** 봇 › 예약 메시지 화면 아래 */
// 화면을 다시 그려도 적던 글이 남게 칸은 하나만 만들어 두고 다시 붙여요
let panel;
export function mountRemind(host){host.append(panel||=make());dispatchEvent(new Event(PAINT));}
function make(){
  const box=node(`<section class="mkRemind"><h2>예약 알림</h2><small>DJ님 화면에만 떠요.<br>채팅에는 나가지 않아요.</small>
    <label>알릴 내용<input id="mkRemindText" maxlength="${REMIND_TEXT_MAX}" placeholder="예) ${esc(REMIND_EXAMPLES[0])}" autocomplete="off"></label>
    <div class="mkMoreLine">${QUICK_MINUTES.map(m=>`<button type="button" class="soft" data-min="${m}">${m}분 뒤</button>`).join('')}<label><input type="number" id="mkRemindMin" min="1" max="1440" value="15" aria-label="몇 분 뒤">분 뒤</label><button type="button" class="soft" data-min="">알림 맞추기</button></div><ul></ul></section>`);
  const text=$('#mkRemindText',box),mins=$('#mkRemindMin',box),list=$('ul',box);let shown;
  const add=m=>{try{const r=addReminder(store,{text:text.value,minutes:m});text.value='';notify(`${Math.round((r.at-r.made)/60000)}분 뒤에 알려 드릴게요.`);plan();paint();}catch(e){notify(e.message);}};
  function paint(){
    const rows=readReminders(store),key=rows.map(r=>r.id).join();
    if(key!==shown){
      shown=key;
      list.innerHTML=rows.map(r=>`<li><div><b>${esc(r.text)}</b><small></small></div><button type="button" class="plain" data-drop="${esc(r.id)}" aria-label="${esc(r.text)} 알림 지우기">지우기</button></li>`).join('');
    }
    rows.forEach((r,i)=>put($('small',list.children[i]),`${leftText(r.at-Date.now())} 남음 · ${clockText(r.at)}`));
  }
  box.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.drop){removeReminder(store,b.dataset.drop);plan();paint();}
    else add(b.dataset.min||mins.value);
  };
  for(const f of [text,mins])f.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();add(mins.value);}};
  setInterval(()=>{if(box.isConnected)paint();},1000);
  addEventListener(PAINT,paint);
  return box;
}
