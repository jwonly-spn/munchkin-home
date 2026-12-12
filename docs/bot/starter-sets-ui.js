// 시작 세트 창(2026-12-12 대격변 묶음 5 — 기획서 "'처음 DJ', '노래 DJ', '토크 DJ' 기본 세트를 골라요").
// 세 카드 중 하나를 고르면 → 바뀌는 것 목록(3분 첫 설정과 같은 목록 + 단축 명령어 예시·반복 문구 하나) → [이 세트로 맞추기]
//  → 5초 되돌리기 띠(undo-band.js) 뒤에 저장. 더하기만 하고 지우지 않는다(starter-presets.js starterSetChanges).
// 맞추기 전에 봇이 쉬고 있으면 백업을 하나 만든다(방송·봇 관리 중이면 엔진이 백업을 막으니 그때는 5초 되돌리기만).
// 열기: [도움] › 시작 세트(UIUX 고침 2 — 예전 ⋯ 메뉴) · 찾기 "시작 세트". 방송 중에는 열지 않는다. 청취자 정보는 읽지도 보내지도 않는다.
import {STARTER_SETS,starterSetChanges} from './starter-presets.js';
import {readNow,applyChanges,SETUP_TEXT,changedText} from './first-setup.js';
import {laterToast} from './undo-band.js';

export const SETS_TEXT=Object.freeze({
 title:'시작 세트',sub:'내 방송에 맞는 기본 세트를 골라요. 지금 설정은 지우지 않고 필요한 것만 더해요.',
 sum:'이렇게 바뀌어요',none:'이 세트는 이미 다 맞춰져 있어요.',apply:'이 세트로 맞추기',close:'닫기',back:'다른 세트 보기',
 // 5초 띠·끝 알림 말투는 3분 첫 설정과 같게(사용성 점검 12번)
 rec:'추천',applying:'시작 세트',done:list=>changedText('시작 세트',list),note:'누른 뒤 5초 안에는 취소할 수 있어요. 나중에도 각 화면에서 바꿀 수 있어요.',
});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// 지금 값(3분 첫 설정의 readNow + 단축 명령어·반복 문구)
export async function readSetNow(api){
 const now=await readNow(api),s=now.raw?.settingsDoc?.settings||{};
 return{...now,hotkeys:Array.isArray(s.hotkeys)?s.hotkeys:[],repeat:Array.isArray(s.autoSettings?.repeat)?s.autoSettings.repeat:[]};
}
// 저장: 3분 첫 설정이 아는 것(장면·신청곡·통장·인사)은 그쪽 저장으로, 단축 명령어·반복 문구는 다시 읽은 설정 위에 더한다 → 맞춘 개수
export async function applySet(api,changes){
 const base=changes.filter(c=>['scene','songs','bank','greet'].includes(c.key)),extra=changes.filter(c=>c.key==='hotkeys'||c.key==='repeat');
 let n=base.length?await applyChanges(api,base):0;
 if(extra.length){
  const doc=await api('settings'),cur=doc.settings||{},out={};
  const hk=extra.find(c=>c.key==='hotkeys'),rep=extra.find(c=>c.key==='repeat');
  if(hk){const have=new Set((cur.hotkeys||[]).map(r=>String(r?.trigger??'').replace(/^!/,'')));const add=hk.to.filter(h=>!have.has(h.trigger.replace(/^!/,'')));if(add.length)out.hotkeys=[...(cur.hotkeys||[]),...add];}
  if(rep){const have=new Set((cur.autoSettings?.repeat||[]).map(r=>String(r?.text??'').trim()));const add=rep.to.filter(r=>!have.has(r.text));if(add.length)out.autoSettings={...(cur.autoSettings||{}),repeat:[...(cur.autoSettings?.repeat||[]),...add]};}
  if(Object.keys(out).length){await api('settings',{changes:out,revision:doc.revision,groupRevisions:doc.groupRevisions});n+=Object.keys(out).length;}
 }
 return n;
}

let open=null;
export async function openStarterSets({api,toast=()=>{}}={}){
 if(open?.isConnected){open.querySelector('button')?.focus();return open;}
 const status=globalThis.window?.junApp?.status?.()||null;
 if(status&&status.imported===false){toast(SETUP_TEXT.needRecords);return null;}
 const room=await fetch('/api/open-room',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
 if(room?.state==='live'){toast(SETUP_TEXT.cantLive);return null;}
 let now;try{now=await readSetNow(api);}catch(e){toast(e?.message||'설정을 읽지 못했어요.');return null;}
 let picked=null;
 const d=document.createElement('dialog');d.className='ask-dialog mk-feel wd-dialog fs-dialog ss-dialog';d.setAttribute('aria-labelledby','ss-title');
 d.innerHTML=`<h2 id="ss-title">${esc(SETS_TEXT.title)}</h2><div class="fs-body"></div><div class="ask-actions fs-foot"></div>`;
 d.addEventListener('close',()=>{d.remove();if(open===d)open=null;});
 document.body.append(d);open=d;
 const body=d.querySelector('.fs-body'),foot=d.querySelector('.fs-foot');
 function paint(){
  if(!picked){
   body.innerHTML=`<p class="fs-q"><span>${esc(SETS_TEXT.sub)}</span></p><div class="fs-opts ss-opts">${STARTER_SETS.map(s=>`<button type="button" class="fs-opt" data-set="${esc(s.key)}"><b>${esc(s.label)}${s.recommended?` <span class="fs-rec">${esc(SETS_TEXT.rec)}</span>`:''}</b><span>${esc(s.sub)}</span></button>`).join('')}</div>`;
   foot.innerHTML=`<button type="button" class="primary" data-ss="close">${esc(SETS_TEXT.close)}</button>`;
   body.querySelector('.fs-opt')?.focus();return;
  }
  const set=STARTER_SETS.find(s=>s.key===picked),list=starterSetChanges(picked,now);
  body.innerHTML=`<p class="fs-q"><b>${esc(set.label)} · ${esc(SETS_TEXT.sum)}</b></p>${list.length?`<ul class="fs-sum">${list.map(c=>`<li>${esc(c.label)}</li>`).join('')}</ul><p class="muted fs-note">${esc(SETS_TEXT.note)}</p>`:`<p class="fs-none">${esc(SETS_TEXT.none)}</p>`}`;
  foot.innerHTML=`<button type="button" data-ss="back">${esc(SETS_TEXT.back)}</button>`+(list.length?`<button type="button" class="primary" data-ss="apply">${esc(SETS_TEXT.apply)}</button>`:`<button type="button" class="primary" data-ss="close">${esc(SETS_TEXT.close)}</button>`);
  foot.querySelector('.primary')?.focus();
 }
 d.addEventListener('click',e=>{
  const b=e.target?.closest?.('button');if(!b||!d.contains(b))return;
  if(b.dataset.set){picked=b.dataset.set;paint();return;}
  const a=b.dataset.ss;
  if(a==='close')d.close();
  else if(a==='back'){picked=null;paint();}
  else if(a==='apply'){
   const list=starterSetChanges(picked,now);d.close();
   void laterToast({label:SETS_TEXT.applying,key:'starter-set',toast,run:async()=>{try{await api('backups/create',{});}catch{}return applySet(api,list);},done:()=>SETS_TEXT.done(list)});
  }
 });
 paint();
 try{d.showModal();}catch{d.setAttribute('open','');}
 return d;
}
