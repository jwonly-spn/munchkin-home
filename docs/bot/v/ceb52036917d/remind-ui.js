// 예약 알림 화면(2026-12-12 대격변 묶음 3 — remind-store.js 에 저장). 먼치킨 본 창 머리줄 [알림] 단추 → 작은 칸:
//  글(예: 퀴즈 시작) + 빠른 시간 [5분 뒤]·[10분 뒤]·[30분 뒤] 또는 "n분 뒤 [더하기]" · 기다리는 알림 목록(남은 시간·울릴 시각·[지우기]).
// 시간이 되면 DJ 화면 오른쪽 아래에 알림 카드(채팅에는 보내지 않음) — [확인] · [5분 뒤 다시]. 소리는 먼치킨 소리 세트의 '창이 뜸'(mk-sound.js — 방송 중·꺼 둠이면 안 남).
//  자리: 오른쪽 아래(5초 되돌리기 띠는 가운데 아래 — 띠가 떠 있으면 그 위로 올라감 · 창 메뉴는 오른쪽 위). 미니 바(따로 창)는 울린 알림을 자기 줄에 보여 준다(mini.js).
// 시계: 기다리는 동안은 다음 마감까지 타이머 하나(창을 내려도 그대로 — 브라우저가 늦추면 보일 때 바로 다시 본다). 남은 시간 글은 칸이 열려 있고 창이 보일 때만 1초마다.
//  PC 가 잠자기에서 깨면 긴 타이머가 늦게 울릴 수 있어(묶음 3 검토) 30초마다 가벼운 점검 하나 — 기다리는 알림이 있고 마감이 지났을 때만 바로 울린다. 창에 다시 들어올 때(focus)도 본다.
// 머리줄 단추는 시계 그림 + 기다리는 수 점만(글자 없음 — 화면 검토). 화면 읽기 프로그램에는 "예약 알림 n개".
import {QUICK_MINUTES,REMIND_EXAMPLES,REMIND_TEXT_MAX,readReminders,readFired,addReminder,removeReminder,takeDue,ackFired,nextDueIn,leftText,clockText} from './remind-store.js';

export const REMIND_TEXT=Object.freeze({button:'알림',title:'예약 알림',sub:'DJ 화면에만 떠요. 채팅에는 안 나가요.',textLabel:'알림 글',placeholder:'예: 퀴즈 시작',
 after:m=>`${m}분 뒤`,custom:'분 뒤',add:'더하기',empty:'기다리는 알림이 없어요.',remove:'지우기',ok:'확인',snooze:'5분 뒤 다시',left:t=>`${t} 남음`,alertHead:'예약 알림',added:(t,m)=>`${m}분 뒤에 "${t}" 알림을 띄울게요.`});
const MAX_WAIT=2**31-1;
export const REMIND_GUARD_MS=30000;
export const remindAria=n=>n>0?`예약 알림 ${n}개`:'예약 알림';
const ICON='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="7.5"/><path d="M12 9v4.2l2.6 1.6M5 4.5 2.8 6.7M19 4.5l2.2 2.2"/></svg>';

export function mountRemind({toast=()=>{},doc=document,storage=globalThis.localStorage,now=()=>Date.now(),guardMs=REMIND_GUARD_MS,sound=name=>{void import('./mk-sound.js').then(m=>m.playSound?.(name)).catch(()=>{});}}={}){
 const actions=doc.querySelector('.header-actions');if(!actions||doc.getElementById('rm-open'))return null;
 const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const btn=(label,cls,fn)=>{const b=el('button',cls,label);b.type='button';if(fn)b.addEventListener('click',fn);return b;};
 // 머리줄 단추([창] 앞)
 const open=btn('','rm-open');open.id='rm-open';open.setAttribute('aria-haspopup','true');open.setAttribute('aria-expanded','false');open.setAttribute('aria-controls','rm-menu');
 open.innerHTML=ICON+`<b class="rm-count" hidden aria-hidden="true"></b>`;open.setAttribute('aria-label',remindAria(0));
 const before=doc.getElementById('wd-open')||doc.getElementById('more-toggle');actions.insertBefore(open,before||null);
 // 칸 (글 칸·분 칸에서 Enter = 적어 둔 분으로 [더하기])
 const menu=el('div','rm-menu');menu.id='rm-menu';menu.hidden=true;menu.setAttribute('role','dialog');menu.setAttribute('aria-label',REMIND_TEXT.title);
 const head=el('div','rm-head');head.append(el('b',null,REMIND_TEXT.title),el('span',null,REMIND_TEXT.sub));
 const label=el('label','rm-label',REMIND_TEXT.textLabel),input=el('input','rm-input');input.type='text';input.id='rm-text';label.htmlFor=input.id;input.maxLength=REMIND_TEXT_MAX;input.placeholder=REMIND_TEXT.placeholder;
 const ex=el('div','rm-examples');for(const t of REMIND_EXAMPLES)ex.append(btn(t,'rm-chip',()=>{input.value=t;input.focus();}));
 const quick=el('div','rm-quick');for(const m of QUICK_MINUTES)quick.append(btn(REMIND_TEXT.after(m),'rm-btn rm-q',()=>add(m)));
 const custom=el('div','rm-custom'),mins=el('input','rm-mins');mins.type='number';mins.min='1';mins.max='1440';mins.step='1';mins.value='15';mins.setAttribute('aria-label','몇 분 뒤');
 custom.append(mins,el('span',null,REMIND_TEXT.custom),btn(REMIND_TEXT.add,'rm-btn',()=>add(mins.value)));
 const list=el('ul','rm-list');list.setAttribute('aria-label','기다리는 알림');
 menu.append(head,label,input,ex,quick,custom,el('hr'),list);doc.body.append(menu);
 // 알림 카드 자리(오른쪽 아래)
 const stack=el('div','rm-alerts');stack.setAttribute('aria-live','assertive');doc.body.append(stack);

 let timer=0,tick=0;
 function add(minutes){
  try{const r=addReminder(storage,{text:input.value,minutes},now());toast(REMIND_TEXT.added(r.text,Math.round((r.at-r.made)/60000)));input.value='';paint();schedule();}
  catch(e){toast(e?.message||'알림을 더하지 못했어요.');}
 }
 for(const f of [input,mins])f.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();add(mins.value);}});
 function paint(){
  const rows=readReminders(storage),t=now();
  const count=open.querySelector('.rm-count');count.hidden=!rows.length;count.textContent=String(rows.length);open.setAttribute('aria-label',remindAria(rows.length));
  open.title=rows.length?`다음 알림: ${rows[0].text} · ${leftText(rows[0].at-t)} 남음`:'예약 알림 — DJ 화면에만 떠요';
  if(menu.hidden)return;
  const keep=doc.activeElement&&list.contains(doc.activeElement)?doc.activeElement.dataset.rmId:'';
  list.replaceChildren();
  if(!rows.length){list.append(el('li','rm-empty',REMIND_TEXT.empty));return;}
  for(const r of rows){
   const li=el('li','rm-row'),words=el('div','rm-words');
   words.append(el('b',null,r.text),el('span',null,`${REMIND_TEXT.left(leftText(r.at-t))} · ${clockText(r.at)}`));
   const x=btn(REMIND_TEXT.remove,'rm-btn rm-x',()=>{removeReminder(storage,r.id);paint();schedule();});x.dataset.rmId=r.id;x.setAttribute('aria-label',`${r.text} 알림 지우기`);
   li.append(words,x);list.append(li);
  }
  if(keep)list.querySelector(`[data-rm-id="${keep}"]`)?.focus();
 }
 // 남은 시간 글: 칸이 열려 있고 창이 보일 때만 1초마다
 function clock(){clearTimeout(tick);if(!menu.hidden&&!doc.hidden){paint();tick=setTimeout(clock,1000);}}
 function schedule(){
  clearTimeout(timer);
  const fired=takeDue(storage,now());for(const r of fired)showAlert(r,true);
  if(fired.length)paint();
  const wait=nextDueIn(storage,now());if(wait!==null)timer=setTimeout(schedule,Math.min(MAX_WAIT,wait+50));
 }
 // 잠자기 뒤 안전 점검(30초마다 · 기다리는 알림이 있고 마감이 지났을 때만 schedule — 읽기 한 번뿐이라 가볍다)
 function guard(){const wait=nextDueIn(storage,now());if(wait!==null&&wait<=0)schedule();}
 const guardTimer=guardMs>0?setInterval(guard,guardMs):0;
 function showAlert(r,fresh){
  if(stack.querySelector(`[data-rm-alert="${r.id}"]`))return;
  const card=el('div','rm-alert');card.dataset.rmAlert=r.id;card.setAttribute('role','alert');
  const top=el('div','rm-alert-top');top.innerHTML=ICON;top.append(el('span',null,`${REMIND_TEXT.alertHead} · ${clockText(r.at)}`));
  const acts=el('div','rm-alert-acts');
  const done=()=>{ackFired(storage,r.id,now());card.remove();};
  acts.append(btn(REMIND_TEXT.snooze,'rm-btn',()=>{done();try{addReminder(storage,{text:r.text,minutes:5},now());}catch(e){toast(e.message);}paint();schedule();}),btn(REMIND_TEXT.ok,'rm-btn rm-primary',done));
  card.append(top,el('p','rm-alert-text',r.text),acts);stack.append(card);
  if(fresh)sound('pop');
 }
 function closeMenu(){if(menu.hidden)return;menu.hidden=true;open.setAttribute('aria-expanded','false');clearTimeout(tick);}
 function place(){const r=open.getBoundingClientRect();menu.style.top=Math.round(r.bottom+8)+'px';menu.style.right=Math.max(8,Math.round((doc.defaultView?.innerWidth||0)-r.right))+'px';}
 open.addEventListener('click',()=>{if(!menu.hidden){closeMenu();return;}menu.hidden=false;open.setAttribute('aria-expanded','true');place();paint();clock();input.focus();});
 doc.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!open.contains(e.target))closeMenu();});
 doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){closeMenu();open.focus();}});
 doc.addEventListener('visibilitychange',()=>{if(!doc.hidden){schedule();clock();}});
 doc.defaultView?.addEventListener?.('resize',()=>{if(!menu.hidden)place();});
 doc.defaultView?.addEventListener?.('focus',guard);
 // 다른 창(미니 바 등)이 [확인]하면 카드도 닫는다 · 다른 곳에서 더한 알림도 시계에 넣는다
 doc.defaultView?.addEventListener?.('storage',e=>{
  if(e.key==='jun-reminders-fired'){const ids=new Set(readFired(storage,now()).map(r=>r.id));for(const c of stack.querySelectorAll('[data-rm-alert]'))if(!ids.has(c.dataset.rmAlert))c.remove();}
  if(e.key==='jun-reminders'||e.key===null){paint();schedule();}
 });
 // 켤 때: 아직 [확인] 안 한 울린 알림을 다시 보여 주고(소리는 없이), 지난 시각의 알림은 바로 울린다
 for(const r of readFired(storage,now()).reverse())showAlert(r,false);
 paint();schedule();
 return{paint,schedule,guard,menu,stack,button:open,stop(){clearTimeout(timer);clearTimeout(tick);clearInterval(guardTimer);}};
}
