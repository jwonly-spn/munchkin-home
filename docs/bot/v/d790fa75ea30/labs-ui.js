// 실험실 창(2026-12-12 대격변 묶음 5 — 기획서 "새 기능을 먼저 켜 보는 칸이에요"). 목록·저장은 labs.js.
// ⋯ 메뉴 › 실험실 · 찾기 "실험실". 켜고 끄면 바로 저장되고(이 PC 만), 끄면 바로 원래대로.
import {labStates,setLab} from './labs.js';
import {onPhone} from './where-saved.js';
import {josa} from './josa.js';

export const LABS_TEXT=Object.freeze({
 title:'실험실',sub:'아직 다듬고 있는 새 기능을 먼저 켜 볼 수 있어요. 끄면 바로 원래대로 돌아가요.',
 soon:'준비 중',on:'켜짐',off:'꺼짐',close:'닫기',where:'쓰는 곳',
 turnedOn:t=>`${t}${josa(t,'을','를')} 켰어요.`,turnedOff:t=>`${t}${josa(t,'을','를')} 껐어요.`,
});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// 목록 HTML(문서 없이 — 시험에서 그대로)
// 휴대폰(먼치킨 모바일)엔 키보드·PC 마이크 듣기가 없다 — 음성 명령 칸은 빼고 보여 준다(2026-12-12 사용성 점검 3번)
//  그래픽 카드로 목소리 바꾸기(송출 프로그램 소리 — 그래픽 카드)도 휴대폰과 상관없어 뺀다(2026-12-12 모바일 정리)
const PC_ONLY_LABS=new Set(['voiceCommand','voiceAi']);
// 휴대폰에서 효과음 이야기만 빼고 남기는 실험(2026-12-12 지원 님 — 가게는 남기고 효과음 부분만 뺀다)
export const PHONE_LAB_DESC=Object.freeze({shopUpload:'내 테마·배치 묶음을 다른 DJ와 나눠요. 올리기는 먼치킨 회원만 할 수 있어요. 받기는 실험실 없이도 누구나 돼요.'});
export function labsListHtml(states=labStates(),{phone=onPhone()}={}){
 const list=phone?states.filter(l=>!PC_ONLY_LABS.has(l.key)).map(l=>PHONE_LAB_DESC[l.key]?{...l,desc:PHONE_LAB_DESC[l.key]}:l):states;
 return `<ul class="lab-list">${list.map(l=>`<li class="lab-item${l.ready?'':' lab-soon'}"><div class="lab-words"><b>${esc(l.title)}${l.ready?'':` <span class="lab-tag">${esc(LABS_TEXT.soon)}</span>`}</b><span>${esc(l.desc)}</span><small>${esc(LABS_TEXT.where)} · ${esc(l.where)}</small></div>${l.ready?`<label class="lab-switch"><input type="checkbox" class="bd-switch" role="switch" data-lab="${esc(l.key)}"${l.on?' checked':''} aria-label="${esc(l.title)}"><span>${l.on?LABS_TEXT.on:LABS_TEXT.off}</span></label>`:''}</li>`).join('')}</ul>`;
}

let open=null;
export function openLabs({toast=()=>{}}={}){
 if(open?.isConnected){open.querySelector('input,button')?.focus();return open;}
 const d=document.createElement('dialog');d.className='ask-dialog mk-feel wd-dialog lab-dialog';d.setAttribute('aria-labelledby','lab-title');
 d.innerHTML=`<h2 id="lab-title">${esc(LABS_TEXT.title)}</h2><p class="muted lab-sub">${esc(LABS_TEXT.sub)}</p><div class="lab-body">${labsListHtml()}</div><div class="ask-actions"><button type="button" class="primary" data-lab-close>${esc(LABS_TEXT.close)}</button></div>`;
 d.addEventListener('close',()=>{d.remove();if(open===d)open=null;});
 d.addEventListener('change',e=>{
  const box=e.target?.closest?.('[data-lab]');if(!box)return;
  const lab=labStates().find(l=>l.key===box.dataset.lab);if(!lab)return;
  if(!setLab(lab.key,box.checked)){box.checked=!box.checked;toast('저장하지 못했어요. 다시 눌러 주세요.');return;}
  const word=box.parentElement?.querySelector('span');if(word)word.textContent=box.checked?LABS_TEXT.on:LABS_TEXT.off;
  toast(box.checked?LABS_TEXT.turnedOn(lab.title):LABS_TEXT.turnedOff(lab.title));
 });
 d.addEventListener('click',e=>{if(e.target?.closest?.('[data-lab-close]'))d.close();});
 document.body.append(d);open=d;
 try{d.showModal();}catch{d.setAttribute('open','');}
 d.querySelector('[data-lab]')?.focus();
 return d;
}
