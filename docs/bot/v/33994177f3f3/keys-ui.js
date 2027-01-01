// 단축키 화면(2026-12-12 대격변 묶음 1 — 원칙 "방송 중엔 한 손, 한 눈" · 키는 DJ 가 바꿀 수 있게).
// 여는 곳: ⋯ 더보기 [단축키] · 찾기 "단축키" · 단축키(처음 Ctrl+/). 봇·웹봇·송출 한 창 안 먼치킨 칸에서 같은 화면.
// 줄마다 [바꾸기](누르고 싶은 키를 누르면 끝 · Esc 취소) · [처음 키로] · [안 씀]. 겹치면 그 줄 아래에 "○○과 겹쳐요" + [그쪽 키 끄기].
// 다른 프로그램 키(사운드덱·윈도우·브라우저)는 경고만 — 그래도 쓸 수 있다(시키지 않은 제한을 만들지 않기).
import {KEY_ACTIONS,globalKeyOk,actionById,actionsFor,currentApp,eventKey,findConflicts,globalKeyFailures,keyLabel,keyOf,keyWarnings,onGlobalKeyFailures,onKeysChange,pauseKeys,resetAllKeys,resetKey,setKey} from './keymap.js';
import {isEmbed} from './embed-mode.js';
import {confirmBox} from './calm-ui.js';

export const KEYS_TEXT=Object.freeze({
 title:'단축키',
 lead:'줄마다 [바꾸기]를 누르고 쓰고 싶은 키를 누르면 바로 바뀌어요. 이 PC에만 저장돼요.',
 web:'먼치킨 모바일에서는 이 창(브라우저 탭)을 보고 있을 때만 단축키가 돼요.',
 recording:'쓰고 싶은 키를 누르세요… (Esc 취소)',
 fixed:'바꿀 수 없어요',
 none:'안 씀',
 change:'바꾸기',reset:'처음 키로',off:'안 씀',
 allReset:'모두 처음 키로',close:'닫기',
 allResetAsk:'단축키를 모두 처음 키로 되돌릴까요?\n바꾼 키가 모두 처음 키로 돌아가요.',
 clash:name=>`'${name}'과 겹쳐요.`,
 clashFix:'그쪽 키 끄기',
 failed:'다른 프로그램이 이 키를 쓰고 있어 받지 못해요. 다른 키로 바꿔 주세요.',
 global:'다른 창을 보고 있어도 돼요',
 saved:k=>`${k}로 바꿨어요.`,
 needMod:'다른 창을 보고 있을 때도 받는 키라 Ctrl 이나 Alt 를 함께 눌러 주세요.',
 offDone:'이 단축키는 안 써요.',
 resetDone:'처음 키로 되돌렸어요.',
 allResetDone:'모두 처음 키로 되돌렸어요.',
 studioHead:'송출 창 키',
 studioHere:'송출 창 키는 송출 창 ⋯ 메뉴 › [단축키]에서 바꿔요.',
});

const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const btn=(label,cls,fn)=>{const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;};

let openDialog=null;
// 단축키 창을 연다(이미 열려 있으면 그 창으로).
export function openKeysDialog({toast=()=>{}}={}){
 if(openDialog?.isConnected){openDialog.querySelector('button')?.focus();return openDialog;}
 const app=currentApp();
 // 송출 한 창 안 먼치킨 칸이면 송출 창 키도 아래에 안내로(바꾸는 것은 묶음 3·6)
 const extraStudio=app==='bot'&&isEmbed();
 const d=el('dialog','ask-dialog mk-keys');d.setAttribute('aria-labelledby','mk-keys-title');
 const h=el('h2',null,KEYS_TEXT.title);h.id='mk-keys-title';
 const lead=el('p','mk-keys-lead',KEYS_TEXT.lead);
 const list=el('div','mk-keys-list');
 const foot=el('div','ask-actions mk-keys-foot');
 let recording=null; // {id, row, chip, stop}
 const stopRecording=()=>{if(!recording)return;const r=recording;recording=null;r.stop();pauseKeys(false);paint();};
 const onRecordKey=e=>{
  if(!recording)return;
  e.preventDefault();e.stopPropagation();
  if(e.key==='Escape'&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){stopRecording();return;}
  const k=eventKey(e);if(!k)return; // 수식키만 눌렀으면 더 기다린다
  const {id}=recording;stopRecording();
  if(actionById(id)?.scope==='global'&&!globalKeyOk(k)){toast(KEYS_TEXT.needMod);return;}
  if(setKey(id,k))toast(KEYS_TEXT.saved(keyLabel(k)));
 };
 function startRecording(id,row,chip){
  stopRecording();
  pauseKeys(true);chip.textContent=KEYS_TEXT.recording;chip.classList.add('is-recording');row.classList.add('is-recording');
  addEventListener('keydown',onRecordKey,true);
  const blur=()=>stopRecording();d.addEventListener('close',blur,{once:true});
  recording={id,row,chip,stop:()=>{removeEventListener('keydown',onRecordKey,true);chip.classList.remove('is-recording');row.classList.remove('is-recording');}};
 }
 // readOnly(대격변 묶음 6): 송출 한 창 안 먼치킨 칸의 "송출 창 키" 줄 — 송출 창과 주소가 달라 여기서 바꾸면 송출 창이 모른다 → 처음 키만 보이고 바꾸는 곳을 알려 준다
 function row(a,{readOnly=false}={}){
  const r=el('div','mk-key-row');r.dataset.keyId=a.id;
  const name=el('span','mk-key-name',a.label);
  const key=readOnly?a.key:keyOf(a.id);
  const chip=el('kbd','mk-key-chip'+(key?'':' is-off'),key?keyLabel(key):KEYS_TEXT.none);
  const acts=el('span','mk-key-acts');
  if(a.scope==='fixed'||readOnly)acts.append(el('span','mk-key-fixed',a.scope==='fixed'?KEYS_TEXT.fixed:''));
  else{
   acts.append(btn(KEYS_TEXT.change,'mk-key-btn',()=>startRecording(a.id,r,chip)));
   if(key!==a.key)acts.append(btn(KEYS_TEXT.reset,'mk-key-btn ghost',()=>{resetKey(a.id);toast(KEYS_TEXT.resetDone);}));
   if(key)acts.append(btn(KEYS_TEXT.off,'mk-key-btn ghost',()=>{setKey(a.id,'');toast(KEYS_TEXT.offDone);}));
  }
  r.append(name,chip,acts);
  const notes=el('div','mk-key-notes');
  if(a.scope==='global'&&app!=='web')notes.append(el('span','mk-key-global',KEYS_TEXT.global));
  if(globalKeyFailures().includes(a.id))notes.append(el('span','mk-key-warn',KEYS_TEXT.failed));
  // 경고는 DJ 가 바꾼 키에만(처음 키는 일부러 고른 것 — 겁주지 않게)
  if(key&&a.scope!=='fixed'&&key!==a.key)for(const w of keyWarnings(key,app))notes.append(el('span','mk-key-warn',w));
  if(notes.childNodes.length)r.append(notes);
  return r;
 }
 function paint(){
  if(recording)return;
  list.textContent='';
  const conflicts=findConflicts(app);
  const groups=new Map();
  for(const a of actionsFor(app))(groups.get(a.group)||groups.set(a.group,[]).get(a.group)).push(a);
  for(const [g,rows] of groups){
   const sec=el('section','mk-keys-group');sec.append(el('h3',null,g));
   for(const a of rows){
    const r=row(a);
    const clash=conflicts.find(c=>c.ids.includes(a.id)&&a.scope!=='fixed');
    if(clash){
     for(const other of clash.ids.filter(x=>x!==a.id)){
      const o=actionById(other);const line=el('div','mk-key-clash');line.append(el('span',null,KEYS_TEXT.clash(o.label)));
      if(o.scope!=='fixed')line.append(btn(KEYS_TEXT.clashFix,'mk-key-btn ghost',()=>{setKey(other,'');}));
      r.append(line);
     }
    }
    sec.append(r);
   }
   list.append(sec);
  }
  if(extraStudio){
   const sec=el('section','mk-keys-group');sec.append(el('h3',null,KEYS_TEXT.studioHead));
   sec.append(el('p','mk-keys-lead',KEYS_TEXT.studioHere));
   for(const a of actionsFor('studio'))sec.append(row(a,{readOnly:true}));
   list.append(sec);
  }
 }
 foot.append(btn(KEYS_TEXT.allReset,'ghost',async()=>{if(await confirmBox(KEYS_TEXT.allResetAsk,KEYS_TEXT.allReset)){resetAllKeys();toast(KEYS_TEXT.allResetDone);}}),btn(KEYS_TEXT.close,'primary',()=>d.close()));
 d.append(h,lead);
 if(app==='web')d.append(el('p','mk-keys-lead',KEYS_TEXT.web));
 d.append(list,foot);
 const offKeys=onKeysChange(paint),offFail=onGlobalKeyFailures(paint);
 d.addEventListener('cancel',e=>{if(recording){e.preventDefault();stopRecording();}});
 d.addEventListener('close',()=>{stopRecording();offKeys();offFail();d.remove();if(openDialog===d)openDialog=null;});
 paint();
 document.body.append(d);openDialog=d;
 try{d.showModal();}catch{d.setAttribute('open','');}
 return d;
}
// 시험용: 지도에 있는 모든 줄(준비 안 된 것 포함)
export const allKeyRows=()=>KEY_ACTIONS.map(a=>({id:a.id,label:a.label,key:a.key,ready:a.ready,bundle:a.bundle}));
