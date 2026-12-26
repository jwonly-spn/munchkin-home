import {look} from '../look-name.js';
import {MOVE,canMove,motion} from './motion.js';
import {ico} from '../icons.js';
import {isMuted,muteAlert} from './muted-alerts.js';

export const $ = (s, root = document) => root.querySelector(s);
export const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export const label = tier => ['PLUS','PRO'].includes(tier) ? `<em class="plusLabel">${tier}</em>` : '';
export const avatar = () => `<span class="avatar dj" aria-hidden="true">${ico('Cat')}</span>`;
export const brand = () => `<div class="brand row">${look.marks.rail}</div>`;
export const toggle = (key, name, checked) => `<label class="switch">${name}<input id="${key}" type="checkbox" ${checked?'checked':''}></label>`;
export const select = (key, name, items) => `<label class="pref"><span>${name}</span><div class="selectBox">
  <select id="${key}">${items.map(([id,text])=>`<option value="${esc(id)}">${esc(text)}</option>`).join('')}</select>${ico('ChevronDown')}</div></label>`;

export function errorText(message) {
  const text=String(message ?? '').replace(/^Error invoking remote method '[^']+': (?:Error: )?/, '');
  // 프로그램이 낸 영어 오류(예: Cannot read properties …)는 DJ에게 보이지 않고 기록에만 남긴다.
  if(/[A-Za-z]{2}/.test(text)&&!/[가-힣]/.test(text)){console.warn(`[${look.name}] `+text);return '하던 일을 끝내지 못했어요. 잠깐 뒤 다시 해 주세요.';}
  return text;
}

// mute(2026-12-19 같은 알림 다시 보지 않기): 저절로 뜨는 알림이면 {mute:{kind,title}} — 숨긴 알림이면 띄우지 않고, 띄우면 [다시 보지 않기] 단추를 붙인다.
export function notify(message, {mute=null}={}) {
  if(mute&&isMuted(mute))return;
  const modal=[...document.querySelectorAll('dialog[open]')].at(-1);
  let box=modal?.querySelector('.muNotice')||$('#toast');
  if(modal&&box.id==='toast'){
    box=document.createElement('div');
    box.className='muNotice';
    box.setAttribute('role','status');
    box.hidden=true;
    modal.append(box);
  }
  const enter=box.hidden,text=errorText(message);
  // 같은 알림이 떠 있으면 글을 다시 쓰지 않고 머무는 시간만 늘린다(1초마다 다시 읽히지 않게).
  if(!enter&&box.dataset.text===text&&box.textContent.startsWith(text)){clearTimeout(box.muTimer);box.muTimer=setTimeout(()=>box.hidden=true,5000);return;}
  box.dataset.text=text;
  box.textContent = text;
  if(mute){
    const b=document.createElement('button');
    b.type='button';b.className='plain muMute';b.textContent='다시 보지 않기';
    b.onclick=()=>{muteAlert(mute);box.hidden=true;notify('이 알림은 다시 띄우지 않아요. 설정에서 되돌릴 수 있어요.');};
    box.append(' ',b);
  }
  box.hidden = false;
  if(enter)motion(box,{translate:['0 4px','0 0']},160);
  clearTimeout(box.muTimer);
  box.muTimer=setTimeout(()=>box.hidden=true,mute?8000:5000);
}

// 창이 온 곳: 방금 누른 자리 쪽으로 최대 14px 치우쳐서 나오고 들어가요.
let press=null;const made=new Set();
globalThis.document?.addEventListener?.('pointerdown',e=>{press={x:e.clientX,y:e.clientY,at:Date.now()};},true);
function fromPress(box){
  if(!press||Date.now()-press.at>1000)return;
  const near=v=>Math.max(-14,Math.min(14,v*.04)).toFixed(1)+'px';
  box.style.setProperty('--from-x',near(press.x-innerWidth/2));
  box.style.setProperty('--from-y',near(press.y-innerHeight/2));
}

export function dialog(title, html, style='') {
  // 새 창을 열면 닫히던 창은 바로 치워요. 같은 창을 잇따라 열어도 헷갈리지 않아요.
  for(const old of made)if(!old.open){old.remove();made.delete(old);}
  const box = document.createElement('dialog');
  box.className = style;
  box.setAttribute('aria-label',title);
  box.innerHTML = `<div class="between"><h2>${esc(title)}</h2><button class="plain icon" aria-label="닫기">${ico('X')}</button></div>${html}`;
  $('button',box).onclick = ()=>box.close();
  // 닫히는 모습이 끝난 뒤에 치워요. 움직이지 않는 모드에서는 바로 치워요.
  box.addEventListener('close',()=>{const away=()=>{box.remove();made.delete(box);};if(!canMove())return away();box.inert=true;setTimeout(away,MOVE.out[0]+20);},{once:true});
  document.body.append(box);made.add(box);
  fromPress(box);
  box.showModal();
  return box;
}

export function ask(title, text, action='확인', cancel='취소', danger=false) {
  // 줄바꿈으로 나눈 내용은 한 줄씩 따로 보인다(제목·주제·공개 범위가 붙어 보이지 않게).
  const lines = String(text ?? '').split('\n').map(line=>`<p>${esc(line)}</p>`).join('');
  const box = dialog(title, `${lines}<div class="buttons row"><button class="soft" autofocus>${cancel}</button>
    <button class="${danger?'danger':'primary'}">${action}</button></div>`);
  $('.soft',box).onclick = ()=>box.close();
  $('.buttons button:last-child',box).onclick = ()=>box.close('yes');
  return new Promise(resolve=>box.addEventListener('close',()=>resolve(box.returnValue==='yes'),{once:true}));
}

export function expand(button, panel) {
  panel.hidden = !panel.hidden;
  button.setAttribute('aria-expanded',String(!panel.hidden));
  return !panel.hidden;
}
// 풀었는데 이미 써서 옛 기록에 다 돌려주지 못한 것. people-find.js 에 두면 봇 화면이 서로 기다리다 멈춰요(join-many.js 도 써요)
export const shortNote=(short,fmt)=>{
 const used=[['spoons','','스푼','을'],['points','','포인트','를'],['tickets','룰렛권 ','장','을'],['keeps','보관 보상 ','개','를'],['treasures','보물 ','개','를'],['lotto','복권 ','장','을']].filter(([k])=>short[k]);
 return '옛 기록에서 '+used.map(([k,name,unit])=>name+fmt(short[k])+unit).join(' · ')+used.at(-1)[3]+' 이미 썼어요';
};
