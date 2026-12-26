// 5초 되돌리기(2026-12-12 대격변 묶음 3 — 먼치킨 원칙 6 "실수해도 괜찮다"): 지급·회수 · 박제 칸 · 게임 끝내기를 누르면
//  진짜 일을 5초 미루고 화면 아래에 [되돌리기] 띠를 띄운다. 그 사이 [되돌리기]나 Ctrl+Z(글 칸 밖 — keymap 'bot.undo')를 누르면 아예 하지 않는다.
//  이미 스푼 채팅으로 나간 글은 되돌릴 수 없어서 "보내기 전에 미루는" 방식이다. 창을 닫거나 새로 고치면 미뤄 둔 일은 하지 않은 채 사라진다.
//  띠의 줄어드는 막대는 움직임 줄이기(prefers-reduced-motion · html[data-motion=reduce])면 움직이지 않는다(글 "n초"만 바뀐다).
//  진짜 일의 5초 시계는 창을 내려도 그대로 간다(DJ 가 누른 일이 창을 내렸다고 멈추면 안 된다) — 띠의 글 시계만 창이 가려진 동안 쉰다.
import {josa} from './josa.js';
export const UNDO_MS=5000;
// 띠 말투(2026-12-12 사용성 점검 12번 — "… · 5초 뒤에 해요 [되돌리기]"는 이미 바뀐 건지 곧 바뀌는 건지 헷갈렸음): "○○을 5초 뒤에 적용해요 [취소]" 하나로.
export const UNDO_TEXT=Object.freeze({undo:'취소',undone:'취소했어요. 아무것도 바꾸지 않았어요.',left:s=>`${s}초 뒤에 적용해요`,more:n=>` 외 ${n}개`,changed:'상황이 바뀌어 하지 않았어요.',dup:'이미 5초 뒤에 적용해요.'});
// 띠 첫머리: "게임 끝내기" → "게임 끝내기를" (받침 보고 을/를)
export const bandLabel=(label,more=0)=>{const t=String(label||'')+(more>0?UNDO_TEXT.more(more):'');return t+josa(t,'을','를');};

// 되돌릴 수 있게 미룰 상황판 단추(board-cards.mjs 의 단추): 최초 박제판 "어느 칸?"(s0~s2) · 끝내기·취소·낙찰(stop·end·cancel). → 띠에 붙일 말('' = 미루지 않음)
//  소리 칸의 [소리 정지](sound:stop)는 늦게 멈추면 안 되는 일이라 늘 바로 한다(묶음 3 검토 — 5초 늦게 멈추던 것).
export function undoableAct(key,act){
 const k=String(key||''),a=String(act||'');
 if(k==='sound')return '';
 if(k==='firstboard'&&/^s\d$/.test(a))return '박제 칸에 넣기';
 if(a==='stop'||a==='end')return '끝내기';
 if(a==='cancel')return '취소';
 return '';
}

const pending=[];let seq=0,band=null,tick=0,delay=UNDO_MS;
// 시험용: 미루는 시간을 바꾼다(0 이면 바로 다음 차례에)
export const setUndoMs=ms=>{delay=Math.max(0,Number(ms)||0);};
const docOf=()=>{try{return typeof document!=='undefined'?document:null;}catch{return null;}};
function paint(){try{draw();}catch{/* 띠를 못 그려도 미룬 일·되돌리기는 그대로 */}}
function draw(){
 const doc=docOf();if(!doc?.body||typeof doc.createElement!=='function')return;
 clearTimeout(tick);
 const top=pending.at(-1);
 if(!top){band?.remove();band=null;return;}
 if(!band){
  band=doc.createElement('div');band.className='ub-band';band.setAttribute('role','status');band.setAttribute('aria-live','polite');
  band.innerHTML='<span class="ub-words"><b data-ub-label></b><span data-ub-left></span></span><button type="button" class="ub-undo" data-ub-undo></button><i class="ub-bar" aria-hidden="true"></i>';
  band.addEventListener('click',e=>{if(e.target.closest?.('[data-ub-undo]'))undoLatest();});
  doc.body.append(band);
 }
 const left=Math.max(0,Math.ceil((top.at+top.ms-Date.now())/1000));
 const label=band.querySelector('[data-ub-label]'),leftEl=band.querySelector('[data-ub-left]'),btn=band.querySelector('[data-ub-undo]'),bar=band.querySelector('.ub-bar');
 const text=bandLabel(top.label,pending.length-1);
 if(label.textContent!==text)label.textContent=text;
 const lt=' '+UNDO_TEXT.left(left);if(leftEl.textContent!==lt)leftEl.textContent=lt;
 const bt=UNDO_TEXT.undo;if(btn.textContent!==bt){btn.textContent=bt;}
 btn.setAttribute('aria-keyshortcuts','Control+Z');
 if(bar.dataset.id!==String(top.id)){bar.dataset.id=String(top.id);bar.style.setProperty('--ub-ms',top.ms+'ms');bar.classList.remove('ub-run');void bar.offsetWidth;bar.classList.add('ub-run');}
 // 글 시계: 창이 가려진 동안은 쉰다(보일 때 다시 그린다)
 if(!doc.hidden)tick=setTimeout(paint,250);
}
try{docOf()?.addEventListener?.('visibilitychange',()=>{if(!docOf()?.hidden&&pending.length)paint();});}catch{}

// 일 하나를 미룬다. run = 진짜 할 일(5초 뒤 한 번 — 결과·오류는 받는 쪽이 then/catch 로)
//  key   = 같은 일 표시(예: 'games:stop'). 같은 key 가 이미 기다리는 중이면 새로 미루지 않고 {dup:true}(같은 단추를 연달아 눌러 띠가 여러 줄 서던 것)
//  check = 하기 바로 전에 지금 상황이 누를 때와 같은지 보는 함수(→ true/false · Promise 도 됨). 거짓이면 하지 않고 {changed:true}
// → Promise<{undone:true}|{undone:false,dup:true}|{undone:false,changed:true}|{undone:false,value}>
export function later({label,run,ms=delay,key='',check=null}={}){
 if(typeof run!=='function')return Promise.reject(Error('할 일이 없어요.'));
 const k=String(key||'');
 if(k&&pending.some(p=>p.key===k))return Promise.resolve({undone:false,dup:true});
 return new Promise((resolve,reject)=>{
  const item={id:++seq,key:k,label:String(label||'').slice(0,80)||'누른 일',ms,at:Date.now(),timer:0,cancel:null};
  item.cancel=()=>{clearTimeout(item.timer);drop(item);resolve({undone:true});};
  item.timer=setTimeout(async()=>{drop(item);try{if(typeof check==='function'&&!(await check())){resolve({undone:false,changed:true});return;}resolve({undone:false,value:await run()});}catch(e){reject(e);}},ms);
  pending.push(item);paint();
 });
}
function drop(item){const i=pending.indexOf(item);if(i>=0)pending.splice(i,1);paint();}
// 가장 나중에 누른 일을 하지 않는다. → 되돌렸는가
export function undoLatest(){const top=pending.at(-1);if(!top)return false;top.cancel();return true;}
export const pendingCount=()=>pending.length;

// 미뤄서 하고 결과를 알린다(되돌리면 "되돌렸어요"). toast 로 알리고 끝난 글을 돌려준다(되돌렸으면 '').
export async function laterToast({label,run,toast=()=>{},done=v=>v,ms=delay,key='',check=null}={}){
 try{
  const r=await later({label,run,ms,key,check});
  if(r.undone){toast(UNDO_TEXT.undone);return '';}
  if(r.dup){toast(UNDO_TEXT.dup);return '';}
  if(r.changed){toast(UNDO_TEXT.changed);return '';}
  const text=done(r.value);if(text)toast(text);return text||'';
 }catch(e){toast(e?.message||'하지 못했어요. 다시 눌러 주세요.');return '';}
}
// 상황판 단추 한 번: 되돌릴 수 있는 단추면 5초 미루고, 아니면 바로. → 엔진 답(되돌렸으면 null · 이미 기다리는 중이면 {done:'이미 5초 뒤에 해요.',dup:true})
//  subject = 누를 때 본 그 칸의 대상(엔진 칸의 subject — 묻는 후원 · 그 게임 번호). 넘기면 엔진이 할 때 지금 대상과 견줘 다르면
//  "상황이 바뀌어 하지 않았어요."(409)로 하지 않는다(5초 사이 묻는 후원자가 바뀌거나 그 게임이 끝나고 새 게임이 열린 때).
export async function cardActLater(api,{key,act,name='',subject},{ms=delay}={}){
 const body=typeof subject==='string'?{key,act,subject}:{key,act};
 const what=undoableAct(key,act),go=()=>api('cards/act',body);
 if(!what)return go();
 const r=await later({label:(name?name+' ':'')+what,run:go,ms,key:`card:${key}:${act}`});
 if(r.dup)return{done:UNDO_TEXT.dup,dup:true};
 return r.undone?null:r.value;
}
export const __test={reset(){for(const p of pending.splice(0))clearTimeout(p.timer);band?.remove?.();band=null;clearTimeout(tick);}};
