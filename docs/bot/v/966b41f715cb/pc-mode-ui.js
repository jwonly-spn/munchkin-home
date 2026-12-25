// 2026-11-20 PC 모드 8 — 봇 화면에서 PC 모드를 보고 고르는 곳.
//  · ⋯ 메뉴의 "PC 모드 · {지금 모드}" 줄(paintModeItem) → 누르면 모드 목록(openModeList): 네 줄(이름 · 꺼지는 것 · 까닭 · 이 PC 추천 표시 · 지금 모드 표시)
//    + 사양 줄 + (추천이 최고가 아닌 PC 만) 크롬·엣지 경고 + [다시 진단하기].
//  · 처음 켤 때 진단 안내(maybeNotice): 추천이 최고사양이 아닌 PC 에 한 번. [○○으로 쓰기] / [지금 그대로](Esc 도 같다) — 추천만 한다, 누르지 않으면 모드는 그대로.
//    송출이 저절로 맞춘 뒤(2026-12-19 — status.notice.applied, 본체 pc-mode-side.cjs autoCheck)에는 같은 창이 "이 PC 사양에 맞춰 ○○으로 맞췄어요"로 뜬다:
//    [○○으로 되돌리기](앞 단계로 — DJ 가 고른 것이 된다) · [다른 단계 고르기](모드 목록) · [좋아요](Esc 도 같다 — 닫기만).
//  · 송출(2026-11-21 PC 모드 10a): 윗줄 "모드: {이름}" 단추(studio-mode.js)가 같은 목록·같은 진단 안내를 쓴다(program 'studio' — 송출 글).
//    송출에서 초경량을 고르면 한 번 더 묻는다(confirmUltra — 목록 · 진단 안내 · 바쁨 띠 어디서든 chooseMode/needsConfirm). 취소면 아무것도 안 바뀐다. 봇 프로그램은 묻지 않는다.
//  · installPcModeUi: 위 둘을 봇 틀에 붙인다 — 진단 안내는 start() 뒤(업데이트 소식 차례가 끝난 뒤), 방송 중이 아니고 다른 큰 창이 없을 때만.
//  글은 모두 본체가 준 status.copy·specLine·recommendLine 에서만 가져온다(여기에 화면 글을 적지 않는다 — tests/split/pc-mode-ui.test.mjs 가 지킨다).
//  모양은 봇의 묻는 창(.ask-dialog) 그대로 + pc-mode-ui.css(기준값 tokens.css 의 이름만).
// 송출 한 창(2026-12-05 — 설계 5.13): 봇의 진단 안내는 송출 화면이 이어져 있는 동안 송출 안 먼치킨 화면이 띄운다(띄우기 전에 엔진에 묻는다 — big-window-owner.js)
import {bigWindowHere,startupRun} from './big-window-owner.js';
const MODES=Object.freeze(['best','balanced','light','ultra']);
// 다른 큰 창(묻는 창 · 업데이트 소식 · 시즌 포스터 · 매니저 안내)이 떠 있나
const BIG_WINDOWS='dialog[open],.wn-back,.s2p-back,.mgp-back,[role="dialog"][aria-modal="true"]';
const CSS_HREF='/bot/v/966b41f715cb/pc-mode-ui.css';
const svg=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const ICON=Object.freeze({check:svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),warn:svg('<path d="M12 4 2.8 19.5h18.4Z"/><path d="M12 10v4.5M12 17.4v.1"/>')});

// ── 무엇을 보일까(문서 없이 — 시험이 부른다) ──
const programOf=(status,program)=>(status?.program||program)==='studio'?'studio':'bot';
// 지금 모드가 무료 고급 음성을 끄는 모드인가(가벼움·초경량) — "음성 없음" 줄은 이때만 뜻이 있다.
const liteVoice=status=>status?.effects?.supertonic===false;
// ⋯ 메뉴 줄: 본체 답을 받기 전에는 숨긴다.
export function itemView(status){
 const c=status?.copy,value=c?.label?.[status?.mode];
 return c?.menu&&value?{hidden:false,title:c.menu,value}:{hidden:true,title:'',value:''};
}
// 모드 목록. 진단 전(spec 없음)이면 사양 줄·추천 표시·경고를 비운다(지어내지 않는다). 경고는 추천이 최고가 아닌 PC 만.
export function listView(status,{program,noVoice=false}={}){
 const c=status.copy,prog=programOf(status,program),rec=status.spec?status.recommend:null;
 return{title:c.menu,specLine:status.spec?status.specLine||'':'',
  rows:MODES.map(mode=>({mode,label:c.label[mode],off:c.off[prog][mode],why:c.why[mode],star:rec===mode?c.star:'',current:status.mode===mode})),
  warning:rec&&rec!=='best'?c.warning:'',noVoice:noVoice===true&&prog==='bot'&&liteVoice(status)?c.noVoice:'',again:c.again,close:c.close};
}
// 진단 안내 창. 띄울 것이 없으면 null(강한 PC · 이미 알림 · 방송 중이라 본체가 미룸 · 진단 전).
//  저절로 맞춘 뒤면 applied 모양(kind 'applied' — title·undo 에 단계 이름을 넣고, from = 되돌릴 단계).
const named=(text,name)=>String(text||'').replace('{name}',name||'');
export function noticeView(status,{program}={}){
 const c=status?.copy,mode=status?.recommend;
 if(!c||status.notice?.show!==true||!MODES.includes(mode))return null;
 const prog=programOf(status,program),a=status.notice.applied;
 if(a&&MODES.includes(a.from)&&MODES.includes(a.to)&&c.applied){
  return{kind:'applied',mode:a.to,from:a.from,title:named(c.applied.title,c.label[a.to]),specLine:status.specLine||'',lead:c.label[a.to]+c.at,off:c.off[prog][a.to],whyLabel:c.whyLabel,why:c.why[a.to],
   warning:a.to!=='best'?c.warning:'',undo:named(c.applied.undo,c.label[a.from]),other:c.applied.other,ok:c.applied.ok,where:c.where[prog]};
 }
 return{kind:'recommend',mode,title:c.title,specLine:status.specLine||'',recommendLine:status.recommendLine||'',lead:c.label[mode]+c.at,off:c.off[prog][mode],whyLabel:c.whyLabel,why:c.why[mode],
  warning:mode!=='best'?c.warning:'',use:c.use[mode],keep:c.keep,where:c.where[prog]};
}

// ── 화면 ──
function ensureCss(doc){
 try{if(!doc?.head||doc.getElementById('pcm-css'))return;const link=doc.createElement('link');link.id='pcm-css';link.rel='stylesheet';link.href=CSS_HREF;doc.head.append(link);}catch{/* 모양 파일을 못 붙여도 창은 뜬다 */}
}
const make=(doc,tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const button=(doc,cls,text)=>{const b=make(doc,'button',cls,text);b.type='button';return b;};
// 긴 글 한 칸. 가운뎃점으로 붙여 쓴 낱말은 줄 끝에서 갈라지지 않게 묶는다(.pcm-nb — 읽는 글은 그대로, 띄어 쓴 " · "은 건드리지 않는다).
const JOINED=/([^\s·]+(?:·[^\s·]+)+)/;
function prose(doc,tag,cls,text){
 const s=String(text??''),parts=s.split(JOINED);
 if(parts.length<2)return make(doc,tag,cls,s);
 const e=make(doc,tag,cls);
 parts.forEach((part,i)=>{if(part)e.append(make(doc,'span',i%2?'pcm-nb':'',part));});
 return e;
}
// 그림 글자(⚠ 등) 대신 그림 + 글: 읽어 주는 도구는 글만 읽는다.
function warnBox(doc){const box=make(doc,'p','pcm-warn'),mark=make(doc,'span','pcm-warn-mark'),text=make(doc,'span','pcm-warn-text');mark.setAttribute('aria-hidden','true');mark.innerHTML=ICON.warn;box.append(mark,text);return{box,text};}
const say=(toast,error)=>{try{toast?.(error?.message||String(error));}catch{}};

// 초경량을 한 번 더 물을까: 송출(통합판 포함 — 본체가 program 'studio' 라 답한다)에서, 지금 초경량이 아닌데 초경량으로 갈 때만.
export const needsConfirm=(status,program,mode)=>mode==='ultra'&&status?.mode!=='ultra'&&programOf(status,program)==='studio';
// 초경량 확인 창 → 쓰기로 했는가. [취소]·Esc = false. 첫 초점은 [취소](Enter 한 번에 화면이 크게 바뀌지 않게). 닫히면 back(누른 곳)으로 초점을 돌려준다.
export function confirmUltra({doc=globalThis.document,copy,back=null}={}){
 if(!doc?.body||!copy?.ultraConfirm)return Promise.resolve(false);
 ensureCss(doc);
 const d=make(doc,'dialog','ask-dialog pcm pcm-confirm');d.setAttribute('role','alertdialog');d.setAttribute('aria-labelledby','pcm-confirm-title');d.setAttribute('aria-describedby','pcm-confirm-body');
 const title=make(doc,'h2','',copy.label.ultra+copy.at);title.id='pcm-confirm-title';
 const body=make(doc,'p','pcm-confirm-body',copy.ultraConfirm);body.id='pcm-confirm-body';
 const acts=make(doc,'div','ask-actions pcm-acts'),cancel=button(doc,'',copy.cancel),use=button(doc,'primary',copy.use.ultra);
 acts.append(cancel,use);d.append(title,body,acts);
 return new Promise(resolve=>{
  let answer=false;
  use.addEventListener('click',()=>{answer=true;d.close();});
  cancel.addEventListener('click',()=>d.close());
  d.addEventListener('cancel',()=>{answer=false;});
  d.addEventListener('close',()=>{d.remove();try{back?.focus?.();}catch{}resolve(answer);});
  doc.body.append(d);d.showModal();cancel.focus();
 });
}
// 모드를 바꾼다(물어야 하면 먼저 묻는다) → 바뀐 status, 취소면 null. 본체가 거절하면 던진다.
export async function chooseMode({api,doc=globalThis.document,program,status,mode,back=null}={}){
 if(needsConfirm(status,program,mode)&&!(await confirmUltra({doc,copy:status.copy,back})))return null;
 return api.pcMode('set',mode);
}

export function paintModeItem(el,status){
 if(!el)return;
 const v=itemView(status),title=el.querySelector?.('.wg-mi-t'),value=el.querySelector?.('small');
 if(title&&title.textContent!==v.title)title.textContent=v.title;
 if(value&&value.textContent!==v.value)value.textContent=v.value;
 if(el.hidden!==v.hidden)el.hidden=v.hidden;
}

// 모드 목록 창. 닫히면 풀린다. 줄을 누르면 그 모드로 바꾸고 창은 그대로 둔다(고른 표시가 옮겨 간다).
//  noVoice: async () => 이 PC 가 "한국어 Windows 음성이 없어 고급 음성을 그대로 쓰는" 경우인가(봇 틀이 넘긴다 — 없으면 줄을 안 보인다).
export async function openModeList({api,doc=globalThis.document,program,noVoice=null,toast=null}={}){
 if(typeof api?.pcMode!=='function'||!doc?.body)return;
 let status;
 try{status=await api.pcMode('status');}catch(error){say(toast,error);return;}
 if(!status?.copy)return;
 ensureCss(doc);
 let voiceless=false,voiceAsked=false,busy=false;
 const first=listView(status,{program});
 const d=make(doc,'dialog','ask-dialog pcm pcm-list');d.setAttribute('aria-labelledby','pcm-list-title');
 const title=make(doc,'h2','',first.title);title.id='pcm-list-title';
 // 사양 줄: [다시 진단하기] 뒤 바뀐 값을 읽어 준다
 const spec=make(doc,'p','pcm-spec');spec.setAttribute('role','status');
 const list=make(doc,'div','pcm-rows');list.setAttribute('role','group');list.setAttribute('aria-labelledby','pcm-list-title');
 const rows=first.rows.map(r=>{
  const row=button(doc,'pcm-row'),main=make(doc,'span','pcm-row-main'),head=make(doc,'span','pcm-row-head'),star=make(doc,'span','pcm-star'),check=make(doc,'span','pcm-check');
  row.dataset.mode=r.mode;check.setAttribute('aria-hidden','true');check.innerHTML=ICON.check;
  head.append(make(doc,'b','pcm-name',r.label),star);main.append(head,prose(doc,'span','pcm-off',r.off),prose(doc,'span','pcm-why',r.why));row.append(main,check);
  row.addEventListener('click',async()=>{
   if(busy||status.mode===r.mode)return;
   busy=true;
   // DJ 가 직접 골랐으니 진단 안내는 다시 띄우지 않는다(알렸다고 적는다 — 못 적어도 모드는 바뀐 그대로)
   //  송출에서 초경량은 한 번 더 묻는다 — 취소면 아무것도 바꾸지 않는다(알렸다고도 적지 않는다)
   try{
    const set=await chooseMode({api,doc,program,status,mode:r.mode,back:row});
    if(set){status=set;try{const next=await api.pcMode('noticed');if(next?.copy)status=next;}catch{}}
   }catch(error){say(toast,error);}
   busy=false;paint();void askVoice();
  });
  list.append(row);return{row,star};
 });
 const warn=warnBox(doc),voice=make(doc,'p','pcm-note');
 const acts=make(doc,'div','ask-actions pcm-acts'),again=button(doc,'pcm-again',first.again),close=button(doc,'',first.close);
 acts.append(again,close);d.append(title,spec,list,warn.box,voice,acts);
 function paint(){
  const v=listView(status,{program,noVoice:voiceless});
  if(spec.textContent!==v.specLine)spec.textContent=v.specLine;
  v.rows.forEach((r,i)=>{const{row,star}=rows[i];row.setAttribute('aria-pressed',String(r.current));star.textContent=r.star;star.hidden=!r.star;});
  warn.text.textContent=v.warning;warn.box.hidden=!v.warning;
  voice.textContent=v.noVoice;voice.hidden=!v.noVoice;
 }
 async function askVoice(){
  // 고급 음성을 끄는 모드일 때만 묻는다(물으면 엔진이 PowerShell 을 띄운다) — 창을 연 동안 한 번
  if(typeof noVoice!=='function'||voiceAsked||!liteVoice(status))return;
  voiceAsked=true;
  let next=false;try{next=await noVoice()===true;}catch{next=false;}
  if(next!==voiceless){voiceless=next;paint();}
 }
 again.addEventListener('click',async()=>{
  if(again.disabled)return;
  again.disabled=true;again.setAttribute('aria-busy','true');
  try{status=await api.pcMode('diagnose');}catch(error){say(toast,error);}
  again.disabled=false;again.removeAttribute('aria-busy');paint();void askVoice();
  if(d.open)again.focus();
 });
 close.addEventListener('click',()=>d.close());
 // 열려 있는 동안 본체 알림(늦게 끝난 진단 · 다른 창에서 바꾼 모드)을 따라 그린다
 const off=typeof api.onPcMode==='function'?api.onPcMode(next=>{if(next?.copy&&!busy){status=next;paint();void askVoice();}}):null;
 return new Promise(resolve=>{
  d.addEventListener('close',()=>{try{off?.();}catch{}d.remove();resolve();});
  paint();doc.body.append(d);d.showModal();
  (rows.find(x=>x.row.dataset.mode===status.mode)||rows[0]).row.focus();
  void askVoice();
 });
}

// 진단 안내 창. status.notice.show 이고 방송 중이 아니면 띄운다 → 띄웠는가(닫힌 뒤에 풀린다).
//  창이 보이는 순간 알렸다고 적는다(pcMode('noticed')). [쓰기]는 추천 모드로 바꾸고 닫고(송출의 초경량은 확인 창을 거쳐), [지금 그대로]·Esc 는 닫기만. 첫 초점은 제목(단추가 아니다).
export async function maybeNotice({api,doc=globalThis.document,program,live=()=>false,status=null,toast=null}={}){
 if(typeof api?.pcMode!=='function'||!doc?.body||live())return false;
 if(!status){try{status=await api.pcMode('status');}catch{return false;}}
 const v=noticeView(status,{program});
 if(!v||live())return false;
 ensureCss(doc);
 const d=make(doc,'dialog','ask-dialog pcm pcm-notice');d.setAttribute('aria-labelledby','pcm-notice-title');d.setAttribute('aria-describedby','pcm-notice-body');
 const title=make(doc,'h2','',v.title);title.id='pcm-notice-title';title.setAttribute('tabindex','-1');
 const spec=make(doc,'p','pcm-spec',v.specLine);
 const card=make(doc,'div','pcm-card');card.id='pcm-notice-body';
 const dl=make(doc,'dl','pcm-dl');dl.append(make(doc,'dt','',v.lead),prose(doc,'dd','',v.off),make(doc,'dt','',v.whyLabel),prose(doc,'dd','',v.why));
 card.append(...(v.kind==='applied'?[]:[make(doc,'p','pcm-rec',v.recommendLine)]),dl);
 const warn=warnBox(doc);warn.text.textContent=v.warning;warn.box.hidden=!v.warning;
 // 읽어 주는 도구가 창을 열 때 추천 칸에 이어 경고도 읽게
 if(v.warning){warn.box.id='pcm-notice-warn';d.setAttribute('aria-describedby','pcm-notice-body pcm-notice-warn');}
 if(v.kind==='applied')return appliedNotice({api,doc,program,status,toast,v,d,title,spec,card,warn});
 const acts=make(doc,'div','ask-actions pcm-acts'),keep=button(doc,'',v.keep),use=button(doc,'primary',v.use);
 acts.append(keep,use);
 d.append(title,spec,card,warn.box,acts,make(doc,'p','pcm-where',v.where));
 return new Promise(resolve=>{
  let closing=false;
  async function finish(change){
   if(closing)return;
   closing=true;keep.disabled=use.disabled=true;
   // 모드를 못 바꿨으면 창을 그대로 둔다
   //  송출에서 추천이 초경량이면 한 번 더 묻는다 — 취소면 이 창으로 돌아온다(모드는 그대로)
   if(change){
    let set=null;
    try{set=await chooseMode({api,doc,program,status,mode:v.mode});}catch(error){say(toast,error);}
    //  단추를 살린 뒤에 초점을 돌려준다(잠긴 단추는 초점을 못 받는다)
    if(!set){closing=false;keep.disabled=use.disabled=false;try{if(d.open)use.focus();}catch{}return;}
   }
   d.close();
  }
  use.addEventListener('click',()=>void finish(true));
  keep.addEventListener('click',()=>void finish(false));
  d.addEventListener('cancel',()=>void finish(false));
  d.addEventListener('close',()=>{d.remove();resolve(true);});
  // 첫 초점은 제목: 이 창은 DJ 가 부르지 않은 때에 뜬다 — 채팅을 치던 Enter·Space 가 [쓰기]를 눌러 모드가 바뀌면 안 된다(추천만). Tab 한 번이면 단추로 간다.
  doc.body.append(d);d.showModal();title.focus();
  // 보이는 순간 알렸다고 적는다(사용자 11/21 — 자동 진단은 한 번만): 단추를 안 누르고 프로그램을 꺼도 다음에 다시 뜨지 않는다. 못 적으면 다음에 켤 때 한 번 더 뜬다.
  Promise.resolve().then(()=>api.pcMode('noticed')).catch(()=>{});
 });
}

// 저절로 맞춘 뒤 안내(송출 — 2026-12-19 사용자 "클릭하면 자동으로 자동박제 꺼진다거나 그런거"). 창 틀(제목·사양·꺼지는 것·경고)은 maybeNotice 가 만든 그대로.
//  [되돌리기] = 앞 단계로 바꾸고 닫는다(못 바꾸면 창을 그대로 두고 알림) · [다른 단계 고르기] = 닫고 모드 목록 · [좋아요]·Esc = 닫기만.
//  보이는 순간 알렸다고 적는다(다음에 켤 때 다시 뜨지 않게 — 추천 안내와 같다).
function appliedNotice({api,doc,program,status,toast,v,d,title,warn,spec,card}){
 d.className+=' pcm-applied';
 const acts=make(doc,'div','ask-actions pcm-acts'),undo=button(doc,'pcm-undo',v.undo),other=button(doc,'',v.other),ok=button(doc,'primary',v.ok);
 acts.append(undo,other,ok);
 d.append(title,spec,card,warn.box,acts,make(doc,'p','pcm-where',v.where));
 const all=[undo,other,ok];
 return new Promise(resolve=>{
  let closing=false,next=null;
  const lock=on=>{for(const b of all)b.disabled=on;};
  undo.addEventListener('click',async()=>{
   if(closing)return;
   closing=true;lock(true);
   let set=null;
   try{set=await chooseMode({api,doc,program,status,mode:v.from});}catch(error){say(toast,error);}
   if(!set){closing=false;lock(false);try{if(d.open)undo.focus();}catch{}return;}
   d.close();
  });
  other.addEventListener('click',()=>{if(closing)return;closing=true;next='list';d.close();});
  ok.addEventListener('click',()=>{if(closing)return;closing=true;d.close();});
  d.addEventListener('close',()=>{
   d.remove();
   if(next==='list'){openModeList({api,doc,program,toast}).catch(()=>{}).then(()=>resolve(true));return;}
   resolve(true);
  });
  // 첫 초점은 제목(DJ 가 부르지 않은 때 뜬다 — 치던 Enter 가 [되돌리기]를 누르지 않게)
  doc.body.append(d);d.showModal();title.focus();
  Promise.resolve().then(()=>api.pcMode('noticed')).catch(()=>{});
 });
}

// 봇 틀에 붙인다. item = ⋯ 메뉴의 PC 모드 줄(없어도 된다).
//  start(): 이제 진단 안내를 띄워도 된다(업데이트 소식 차례가 끝난 뒤 manager.js 가 부른다) · tick(): 봇 틀이 방 상태를 새로 받을 때마다(5초).
//  진단 안내는 이번에 켠 동안 한 번. 본체에는 필요한 때만 묻는다: 띄울지 아직 모를 때(방송 중이라 미뤄 둠 · 다른 큰 창이 떠 있음)만 다음 차례에 다시,
//  진단이 아직이면 본체가 끝났다고 알려 줄 때(onPcMode)까지 기다린다.
//  here(): 지금 이 화면이 진단 안내를 띄울 곳인가 — 봇(program 'bot')은 엔진에 묻고, 송출은 늘 그렇다. 아니면 이번 차례는 띄우지 않는다(본체에 알렸다고 적지 않음 — 다음 차례에 다시).
//  startup(송출 한 창 9 고치기 2 — 2026-12-06 조정자 판정 R29): 이 화면의 켤 때 표시 — 봇만(송출 프로그램은 null). 같은 실행에 다른 화면이 켤 때 차례를 이미 돌렸으면(송출 안 화면만) 이번 실행에는 띄우지 않고
//   본체에 알렸다고도 적지 않는다(다음에 켤 때). 띄우면 돌렸다고 적는다.
export function installPcModeUi({api,doc=globalThis.document,program,live=()=>false,noVoice=null,toast=null,item=null,onClosed=null,here=program==='bot'?()=>bigWindowHere():async()=>true,startup=program==='bot'?startupRun:null}={}){
 const open=()=>openModeList({api,doc,program,noVoice,toast}).then(()=>{try{onClosed?.();}catch{}});
 if(typeof api?.pcMode!=='function')return{start(){},tick(){},stop(){},open:async()=>{}};
 let started=false,done=false,busy=false,waiting=false,stopped=false;
 const paint=status=>{if(status?.copy)paintModeItem(item,status);};
 const blocked=()=>live()||Boolean(doc.querySelector?.(BIG_WINDOWS));
 const mine=async()=>{try{return (await here())===true;}catch{return false;}};
 async function attempt(){
  if(!started||done||busy||stopped||blocked())return;
  busy=true;
  try{
   const status=await api.pcMode('status');paint(status);
   if(!status?.spec){waiting=true;return;}
   waiting=false;
   if(status.notice?.show===true){
    let skip=false;try{skip=(await startup?.skip?.())===true;}catch{}
    if(skip){done=true;return;}
    if(!blocked()&&await mine()&&!blocked()&&noticeView(status,{program})){try{startup?.mark?.();}catch{}if(await maybeNotice({api,doc,program,live,status,toast}))done=true;}
    return;
   }
   if(status.notice?.held!==true)done=true;
  }catch{/* 본체가 답하지 않으면 다음 차례에 */}
  finally{busy=false;}
 }
 let off=null;
 try{off=api.onPcMode?.(status=>{paint(status);waiting=false;void attempt();});}catch{}
 Promise.resolve().then(()=>api.pcMode('status')).then(paint,()=>{});
 const onItem=()=>void open();
 item?.addEventListener?.('click',onItem);
 return{open,
  start(){started=true;void attempt();},
  tick(){if(!waiting)void attempt();},
  stop(){stopped=true;try{off?.();}catch{}item?.removeEventListener?.('click',onItem);}};
}
