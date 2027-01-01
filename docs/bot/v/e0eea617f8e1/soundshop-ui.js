// 효과음 상점 화면(방송 관리 → 게임·이벤트 → 효과음 상점, 2026-10-22 사용자 요청 "포인트로 사는 소리 두 가지").
// 화면 순서: (머리줄 스위치 "효과음 상점 쓰기") → 오늘 판매 → 효과음(명령어로 소리 내기) → 입장 효과음(들어올 때 울리는 소리) → 입장 효과음을 산 사람 → 청취자가 쓰는 명령어.
// 소리 파일은 효과음 화면처럼 data:audio 로 설정에 넣는다(한 파일 2MB까지). 듣기는 이 창에서만 나고 방송에는 나가지 않는다.
// render(ctx) ctx = {root,api,escape,head,toast,isCurrent,changed?,saved?}
import {nyangOpen} from './season-kind.js';
import {switchHtml as headSwitchHtml,paintSwitch,dockSwitch} from './board-kit.js';
import {lidHtml} from './listener-id.js';
import {foldHtml,tipHtml,wireCalm} from './calm-ui.js';
import {headTip} from './games-ui.js';
// 2026-11-07 화면 정리: 위 = 오늘 판매 한 줄 → 입장 효과음을 산 사람(방송 중에 빼기) → "⚙ 효과음 설정" 접는 칸(작은 탭: 효과음 · 입장 효과음 · 명령어 이름) → 명령어 접는 칸.
//  소리 하나는 한 줄(이름·명령어·값·소리 파일·듣기·팔기), 음량·쉬는 시간·순서·지우기는 그 줄 아래 작은 접는 칸. 저장 줄은 바꿨을 때만.
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>Number(v||0).toLocaleString('ko-KR');
const num=v=>{const x=Number(v);return Number.isFinite(x)?Math.trunc(x):NaN;};
const when=t=>t?new Date(t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}):'';
export const FILE_MAX=2*1024*1024;
const MIME={mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',m4a:'audio/mp4',aac:'audio/aac',flac:'audio/flac'};
// 소리 파일 → data:audio(효과음 화면 core-editor.js 와 같은 규칙)
export function audioMime(file){return file?.type?.startsWith('audio/')?file.type:MIME[String(file?.name||'').split('.').pop().toLowerCase()]||'';}
const CSS=`
.ss-ui{max-width:980px;font-size:15px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word}
.ss-ui .panel{margin-bottom:12px}
.ss-ui .vs-hint{font-weight:500;font-size:13px;color:var(--muted)}
.ss-ui .vs-acts{display:flex;justify-content:flex-end;margin-top:10px}
.ss-ui .vs-cmds{margin:12px 0 0;padding-left:20px;line-height:1.8;color:var(--ink)}
.ss-ui .vs-note{margin-top:10px}
.ss-ui .vs-route{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px;padding:10px 14px;border-radius:10px;background:color-mix(in srgb,#f59e0b 12%,transparent);border:1px solid color-mix(in srgb,#f59e0b 40%,transparent);color:var(--ink)}
.ss-ui .vs-route p{margin:0;flex:1 1 280px;font-weight:600;line-height:1.5}
.ss-ui .ss-today-line{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px}
.ss-ui .ss-today-line h2{flex:none}
.ss-ui .ss-today-line .ss-sub{margin:0;flex:1 1 260px}
.ss-ui [hidden]{display:none!important}
.ss-ui .ss-fields>.ss-check{white-space:normal;min-width:0}
.ss-ui .ss-check input{flex:none}
.ss-ui .ss-tabs-pane{display:grid;gap:10px}
.ss-ui .ss-tabs-pane>.ss-fields{margin-top:0}
.ss-ui .ss-addrow{display:flex;justify-content:flex-start}
.ss-ui .ss-item-head .ss-cmd{flex:0 1 130px;width:auto;min-width:96px}
.ss-ui .ss-item-head .ss-mini{display:inline-flex;align-items:center;gap:6px;font-weight:600;font-size:14px;color:var(--muted);white-space:nowrap}
.ss-ui .ss-item-head .ss-mini input{width:96px}
.ss-ui .ss-item-head .ss-pick{min-height:40px;padding:6px 12px;font-size:14px}
.ss-ui .ss-item-head .ss-fname{font-size:13px;color:var(--muted);max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ss-ui details.ss-more{margin:6px 0 0}
.ss-ui details.ss-more>summary{min-height:28px;font-size:13px}
.ss-ui details.ss-more .ss-fields{margin-top:6px}
.ss-ui details.ss-more .ss-acts{margin-top:8px}
.ss-ui h2{margin:0;font-size:18px;font-weight:800;display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.ss-ui .ss-sub{color:var(--muted);font-size:15px;margin:6px 0 0;line-height:1.6}
.ss-ui .ss-head{display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px}
.ss-ui .ss-head>div{flex:1;min-width:220px}
.ss-ui button{min-height:40px;font-size:15px;padding:8px 14px}
.ss-ui .ss-big{min-height:44px;padding:10px 20px;font-size:16px;font-weight:700}
.ss-ui .ss-count{background:var(--soft);color:var(--muted);border-radius:999px;padding:0 10px;font-size:15px;font-weight:700}
.ss-ui .ss-pill{display:inline-flex;align-items:center;border-radius:999px;padding:3px 11px;font-size:15px;font-weight:700;background:var(--soft);color:var(--muted);white-space:nowrap}
.ss-ui .ss-pill.on{background:var(--blue-soft);color:var(--accent)}
.ss-ui .ss-stats{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.ss-ui .ss-stat{display:inline-flex;align-items:baseline;gap:6px;background:var(--soft);border-radius:10px;padding:6px 12px;font-size:14px;color:var(--muted)}
.ss-ui .ss-stat b{font-size:17px;color:var(--ink)}
.ss-ui .ss-item{border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin-top:8px;background:var(--surface)}
.ss-ui .ss-item.off{opacity:.7}
.ss-ui .ss-item-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.ss-ui .ss-item-head .ss-name{flex:1 1 140px;min-width:120px;font-size:16px;font-weight:700;width:auto}
.ss-ui .ss-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:12px;margin-top:12px}
.ss-ui .ss-f{display:grid;gap:6px;font-weight:700;font-size:15px;min-width:0;align-content:start}
.ss-ui input:not([type=checkbox]):not([type=file]),.ss-ui select{font-size:16px;min-height:44px;width:100%;box-sizing:border-box}
.ss-ui .ss-check{display:inline-flex;align-items:center;gap:8px;font-weight:700;white-space:nowrap}
.ss-ui .ss-file{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px}
.ss-ui .ss-pick{display:inline-flex;align-items:center;min-height:40px;padding:8px 14px;border:1px solid var(--line);border-radius:10px;background:var(--surface);font-weight:700;cursor:pointer}
.ss-ui .ss-pick{position:relative}
.ss-ui .ss-pick input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.ss-ui .ss-pick:focus-within{outline:2px solid var(--accent)}
.ss-ui .ss-file .ss-fname{color:var(--muted);font-size:15px}
.ss-ui .ss-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.ss-ui .ss-rows{list-style:none;margin:10px 0 0;padding:0}
.ss-ui .ss-rows li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:8px 4px;border-bottom:1px solid var(--line)}
.ss-ui .ss-rows li>div:first-child{display:flex;flex-wrap:wrap;align-items:center;gap:2px 12px;min-width:0}
.ss-ui .ss-rows li:last-child{border-bottom:0}
.ss-ui .ss-rows .n{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:16px;font-weight:700}
.ss-ui .ss-rows .c{font-size:14px;color:var(--muted)}
.ss-ui .ss-quiet{color:var(--muted);text-align:center;padding:14px 0;margin:0}
.ss-ui code{font-family:inherit;font-weight:800;background:var(--soft);border:1px solid var(--line);border-radius:6px;padding:0 6px}
.ss-ui details:not(.calm-fold){margin-top:12px}
.ss-ui details:not(.calm-fold)>summary{cursor:pointer;font-weight:700;font-size:15px;color:var(--muted);min-height:32px}
.ss-ui>.calm-fold{margin-bottom:12px}
`;
function ensureStyle(){if(typeof document==='undefined'||document.getElementById('soundshop-ui-css'))return;const s=document.createElement('style');s.id='soundshop-ui-css';s.textContent=CSS;document.head.append(s);}

export async function render({root,api,escape=esc,head,toast=()=>{},isCurrent=()=>true,changed,saved:savedHook,onSaved}){
 ensureStyle();const e=escape,afterSave=typeof savedHook==='function'?savedHook:typeof onSaved==='function'?onSaved:null,hooks=typeof changed==='function'&&!!afterSave;
 root.innerHTML=(head?head('효과음 상점'):'<h1>효과음 상점</h1>')+'<div class="ss-ui"><section class="panel"><p class="ss-quiet">불러오는 중이에요.</p></section></div>';
 // 2026-11-28: 키우기 시즌 2(12월 1일)부터는 냥을 받지 않는다(포인트만 — 엔진 state.nyangClosed). 늘 보이는 글은 포인트로 적고, 냥 이야기는 "냥으로도 사기" 칸에만.
 headTip(root,'청취자가 포인트로 소리를 사요. 명령어로 바로 내는 효과음과, 방송에 들어올 때 울리는 입장 효과음이 있어요.');
 const wrap=root.querySelector('.ss-ui');
 let saved=null,model=null,revisions=null,live=null,dirty=false,timer=null,stopped=false,confirming='',player=null;
 const alive=()=>!stopped&&isCurrent()&&wrap.isConnected;
 async function loadSettings(){const d=await api('settings');revisions=d.groupRevisions;saved={...(d.defaults?.soundShopSettings||{}),...(d.settings?.soundShopSettings||{})};for(const k of ['effects','entries'])if(!Array.isArray(saved[k]))saved[k]=[];model=structuredClone(saved);dirty=false;}
 async function loadLive(){try{live=await api('f/soundshop/state');}catch(err){live={error:err.message};}}
 try{await Promise.all([loadSettings(),loadLive()]);}
 catch(err){if(alive())wrap.innerHTML=`<section class="panel"><p class="ss-quiet">${e(err.message)}</p></section>`;return()=>{stopped=true;};}
 if(!alive())return()=>{stopped=true;};

 let ssTab='fx';try{const t=localStorage.getItem('jun-soundshop-tab');if(['fx','en','cmd'].includes(t))ssTab=t;}catch{}
 wrap.innerHTML=`<section class="panel" id="ss-today"></section>
  <section class="panel" id="ss-owners"></section>
  ${foldHtml('⚙ 효과음 설정',`<div class="calm-tabs" role="tablist" aria-label="효과음 설정">${[['fx','효과음 <span class="ss-count" id="ss-fx-n"></span>'],['en','입장 효과음 <span class="ss-count" id="ss-en-n"></span>'],['cmd','명령어 이름']].map(([k,l])=>`<button type="button" role="tab" data-ss-tab="${k}" aria-selected="${k===ssTab}">${l}</button>`).join('')}</div>
   <div class="ss-tabs-pane" data-ss-pane="fx">
    <p class="calm-note">청취자가 명령어(예: <code>!박수</code>)를 치면 포인트${live?.nyangClosed===true?'':'(모자라면 냥)'}를 쓰고 방송에 소리가 나요. 소리를 내지 못하면 낸 것을 돌려줘요. DJ는 값 없이 시험할 수 있어요.</p>
    <div class="ss-fields"><label class="ss-check"><input type="checkbox" id="ss-effectsOn"> 효과음 팔기</label><label class="ss-check"><input type="checkbox" id="ss-effectNotice"> 산 뒤 채팅으로 알리기</label>${!nyangOpen()?'<input type="checkbox" id="ss-nyangOn" hidden disabled>':live?.nyangClosed===true?`<label class="ss-check off"><input type="checkbox" id="ss-nyangOn" disabled> 냥으로 사기 — 키우기 시즌 2(12월 1일)부터는 포인트로만 팔아요 ${tipHtml('시즌 2부터 냥은 키우기(몬스터 훈련·영지전)에만 써요. 효과음은 포인트(통장)로만 팔아요.','냥으로 사기 설명')}</label>`:`<label class="ss-check"><input type="checkbox" id="ss-nyangOn"> 포인트가 모자라면 냥으로도 사기 (DJ 키우기) ${tipHtml('포인트를 먼저 쓰고, 모자라면 같은 수의 냥으로 내요(섞어 내지 않아요). 키우기가 꺼져 있으면 포인트만. 키우기 시즌 2(12월 1일)부터는 포인트로만 팔아요.','냥으로 사기 설명')}</label>`}</div>
    <div id="ss-fx"></div>
    <div class="ss-addrow"><button type="button" id="ss-fx-add">+ 효과음 추가</button></div>
   </div>
   <div class="ss-tabs-pane" data-ss-pane="en">
    <p class="calm-note">청취자가 <code id="ss-en-example"></code>처럼 사면, 그 사람이 방송에 들어올 때마다 그 소리가 울려요. 한 사람에 하나이고, 다시 사면 바뀌어요.</p>
    <div class="ss-fields"><label class="ss-check"><input type="checkbox" id="ss-entryOn"> 입장 효과음 팔기</label>
     <label class="ss-f">다시 들어왔을 때 쉬는 시간(초)<input id="ss-entryReentrySec" type="number" min="0" max="3600" step="1"></label>
     <label class="ss-f">여럿이 들어올 때 소리 간격(초)<input id="ss-entryGapSec" type="number" min="1" max="30" step="1"></label></div>
    <div id="ss-en"></div>
    <div class="ss-addrow"><button type="button" id="ss-en-add">+ 입장 효과음 추가</button></div>
   </div>
   <div class="ss-tabs-pane" data-ss-pane="cmd">
    <div class="ss-fields"><label class="ss-f">효과음 목록 보기<input id="ss-listCmd" maxlength="20"></label><label class="ss-f">입장 효과음<input id="ss-entryCmd" maxlength="20"></label></div>
   </div>`,{key:'soundshop-settings',sub:'파는 소리 · 값 · 소리 파일 · 명령어 이름'})}
  <div class="ss-savebar cg-savebar" data-savebar hidden><span id="ss-dirty"></span><button type="button" id="ss-save" class="primary ss-big">저장</button></div>
  ${foldHtml('청취자가 쓰는 명령어',`<div class="cg-cmds" id="ss-cmds"></div>`,{key:'soundshop-cmds',plain:true})}`;
 wireCalm(wrap);
 // 설정 칸의 작은 탭(이 PC 에 기억)
 const paintSsTab=()=>{for(const b of wrap.querySelectorAll('[data-ss-tab]'))b.setAttribute('aria-selected',String(b.dataset.ssTab===ssTab));for(const p of wrap.querySelectorAll('[data-ss-pane]'))p.hidden=p.dataset.ssPane!==ssTab;};
 for(const b of wrap.querySelectorAll('[data-ss-tab]'))b.onclick=()=>{ssTab=b.dataset.ssTab;try{localStorage.setItem('jun-soundshop-tab',ssTab);}catch{}paintSsTab();};
 paintSsTab();
 const $=s=>wrap.querySelector(s);
 const holder=document.createElement('span');holder.innerHTML=headSwitchHtml('효과음 상점 쓰기',false,{attrs:'id="ss-toggle"',hint:`켜면 청취자가 ${live?.nyangClosed===true?'포인트':'포인트·냥'}으로 효과음·입장 효과음을 살 수 있어요. 누르면 바로 저장돼요.`});
 const sw=holder.firstElementChild;dockSwitch(root,sw);if(!sw.parentElement||sw.parentElement===holder)wrap.prepend(sw);
 const toggle=sw.querySelector('#ss-toggle');
 const markDirty=()=>{const first=!dirty;dirty=true;$('#ss-dirty').textContent='저장하지 않은 변경이 있어요.';$('[data-savebar]').hidden=false;if(first&&hooks)changed();};

 let playing=null;
 function stopPlayer(){try{player?.pause();}catch{}player=null;playing=null;for(const b of wrap.querySelectorAll('[data-listen]'))b.textContent='▶ 듣기';}
 function listen(row,button){
  if(!row?.audioData){toast('소리 파일을 먼저 넣어 주세요.');return;}
  const was=player&&playing===button;stopPlayer();if(was)return;
  const a=new Audio(row.audioData);a.volume=Math.max(0,Math.min(1,Number(row.volume??100)/100));a.onended=()=>{if(player===a)stopPlayer();};
  player=a;playing=button;
  a.play().then(()=>{if(player===a)button.textContent='■ 멈춤';}).catch(()=>{if(player===a)stopPlayer();toast('이 소리 파일을 틀지 못했어요.');});
 }
 async function readFile(input,row){
  const file=input.files?.[0];if(!file)return;
  try{
   if(file.size>FILE_MAX)throw Error('소리 파일은 2MB까지 넣을 수 있어요. 짧은 소리로 바꿔 주세요.');
   const mime=audioMime(file);if(!mime)throw Error('MP3·WAV 같은 소리 파일을 골라 주세요.');
   input.disabled=true;
   const source=await new Promise((resolve,reject)=>{const r=new FileReader();r.onerror=()=>reject(Error('소리 파일을 읽지 못했어요.'));r.onload=()=>resolve(String(r.result));r.readAsDataURL(file);});
   row.audioData=source.replace(/^data:[^;]*;/,'data:'+mime+';');row.fileName=file.name;row.volume??=100;
   if(!String(row.name||'').trim())row.name=file.name.replace(/\.[A-Za-z0-9]{2,5}$/,'').slice(0,20);
   markDirty();paintLists();
  }catch(err){toast(err.message);}finally{input.disabled=false;}
 }
 // 소리 칸 하나(효과음·입장 효과음 같은 모양)
 function rowHtml(kind,it,i,count){
  const on=it.enabled!==false,key=kind+':'+i;
  const cool=kind==='fx'?`<label class="ss-f">같은 사람 쉬는 시간(초)<input data-f="personSec" type="number" min="0" max="3600" step="1" value="${e(it.personSec??60)}"></label><label class="ss-f">방 전체 쉬는 시간(초)<input data-f="roomSec" type="number" min="0" max="600" step="1" value="${e(it.roomSec??5)}"></label>`:'';
  const extra=kind==='fx'?`<input class="ss-cmd" data-f="cmd" maxlength="20" value="${e(it.cmd||'')}" placeholder="명령어 (예: !박수)" aria-label="명령어">`:'';
  // 한 줄: 이름 · 명령어 · 값 · 소리 파일 · 듣기 · 팔기 / 그 아래 접는 칸: 음량 · 쉬는 시간 · 순서 · 지우기
  return`<div class="ss-item${on?'':' off'}" data-kind="${kind}" data-i="${i}"><div class="ss-item-head"><input class="ss-name" data-f="name" maxlength="20" value="${e(it.name||'')}" placeholder="이름 (예: 박수)" aria-label="이름">${extra}<label class="ss-mini" title="포인트">값<input data-f="price" type="number" min="1" max="1000000" step="1" value="${e(it.price??'')}" aria-label="값 (포인트)"></label><label class="ss-pick" title="${it.audioData?e(it.fileName||'소리 파일'):'아직 소리 파일이 없어요'}">${it.audioData?'소리 바꾸기':'소리 파일 고르기'}<input type="file" accept="audio/*" data-file></label>${it.audioData?`<span class="ss-fname">${e(it.fileName||'소리 파일')}</span>`:'<span class="calm-tag warn">소리 없음</span>'}<button type="button" data-listen>▶ 듣기</button><label class="ss-check"><input type="checkbox" data-f="enabled"${on?' checked':''}> 팔기</label></div>
   <details class="ss-more calm-fold plain" data-item-more="${key}"${openMore.has(key)||confirming===key?' open':''}><summary>음량 ${fmt(it.volume??100)}${kind==='fx'?` · 쉬는 시간 ${fmt(it.personSec??60)}초/${fmt(it.roomSec??5)}초`:''} · 순서 · 지우기</summary><div class="calm-fold-body">
   <div class="ss-fields"><label class="ss-f">음량 (0~100)<input data-f="volume" type="number" min="0" max="100" step="1" value="${e(it.volume??100)}"></label>${cool}</div>
   <div class="ss-acts"><button type="button" data-move="-1"${i?'':' disabled'}>위로</button><button type="button" data-move="1"${i<count-1?'':' disabled'}>아래로</button>${confirming===key?'<button type="button" class="ss-danger" data-del="yes">정말 지우기</button><button type="button" data-del="no">취소</button>':'<button type="button" data-del="ask">지우기</button>'}</div></div></details></div>`;
 }
 function bindList(kind,list){
  for(const box of wrap.querySelectorAll(`.ss-item[data-kind="${kind}"]`)){
   const i=Number(box.dataset.i),get=()=>model[list][i];
   for(const input of box.querySelectorAll('[data-f]'))input.addEventListener(input.type==='checkbox'?'change':'input',()=>{const it=get();if(!it)return;const f=input.dataset.f;it[f]=input.type==='checkbox'?input.checked:input.type==='number'?num(input.value):input.value;markDirty();if(f==='enabled')paintLists();});
   box.querySelector('[data-file]').onchange=ev=>{const it=get();if(it)readFile(ev.target,it);};
   const b=box.querySelector('[data-listen]');b.onclick=()=>listen(get(),b);
   for(const m of box.querySelectorAll('[data-move]'))m.onclick=()=>{const j=i+Number(m.dataset.move),arr=model[list];if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];confirming='';markDirty();paintLists();};
   for(const d of box.querySelectorAll('[data-del]'))d.onclick=()=>{if(d.dataset.del==='ask')confirming=kind+':'+i;else{if(d.dataset.del==='yes'){model[list].splice(i,1);markDirty();}confirming='';}paintLists();};
  }
 }
 // 소리 줄의 접는 칸(음량·순서·지우기)을 펼쳐 둔 줄은 다시 그려도 펼친 채로
 const openMore=new Set();
 function paintLists(){
  for(const d of wrap.querySelectorAll('details[data-item-more]'))if(d.open)openMore.add(d.dataset.itemMore);else openMore.delete(d.dataset.itemMore);
  stopPlayer();
  $('#ss-fx-n').textContent=String(model.effects.length);$('#ss-en-n').textContent=String(model.entries.length);
  $('#ss-fx').innerHTML=model.effects.length?model.effects.map((it,i)=>rowHtml('fx',it,i,model.effects.length)).join(''):'<p class="ss-quiet">아직 효과음이 없어요. "효과음 추가"를 눌러 소리 파일을 넣어 주세요.</p>';
  $('#ss-en').innerHTML=model.entries.length?model.entries.map((it,i)=>rowHtml('en',it,i,model.entries.length)).join(''):'<p class="ss-quiet">아직 입장 효과음이 없어요. "입장 효과음 추가"를 눌러 소리 파일을 넣어 주세요.</p>';
  bindList('fx','effects');bindList('en','entries');
 }
 function paintMore(){
  // 시즌 2 부터 "냥으로도 사기" 칸은 꺼진 채 잠근다(저장된 값은 그대로 둔다 — 엔진이 시즌 2 에는 읽지 않는다)
  for(const key of ['effectsOn','entryOn','effectNotice','nyangOn']){const box=$('#ss-'+key);if(key==='nyangOn'&&live?.nyangClosed===true){box.checked=false;box.disabled=true;box.onchange=null;continue;}box.checked=model[key]!==false;box.onchange=()=>{model[key]=box.checked;markDirty();};}
  for(const key of ['entryReentrySec','entryGapSec','listCmd','entryCmd']){const input=$('#ss-'+key);input.value=model[key]??'';input.oninput=()=>{model[key]=input.type==='number'?num(input.value):input.value.trim();markDirty();};}
 }
 function paintTop(){const on=saved.enabled===true;paintSwitch(toggle,on);$('#ss-en-example').textContent=`${saved.entryCmd||'!입장효과음'} 사기 번호`;}
 function paintToday(){
  const t=live?.today||{},box=$('#ss-today');
  if(live?.error){box.innerHTML=`<p class="ss-quiet">${e(live.error)}</p>`;return;}
  const shut=live?.nyangClosed===true;
  const state=saved.enabled===true?(live?.running!==true?'켜져 있어요. 방송을 켜고 봇이 들어가면 청취자가 살 수 있어요.':live?.bank===false&&live?.nyang!==true?(shut?'켜져 있지만 통장(포인트)이 꺼져 있어 팔 수 없어요.':'켜져 있지만 통장(포인트)과 키우기(냥)가 꺼져 있어 팔 수 없어요.'):'청취자가 채팅으로 소리를 살 수 있어요.'):'오른쪽 위 "효과음 상점 쓰기"를 켜면 청취자가 소리를 살 수 있어요.';
  box.innerHTML=`<div class="ss-today-line"><h2>오늘 판매 <span class="ss-pill${saved.enabled===true?' on':''}">${saved.enabled===true?'켜짐':'꺼짐'}</span></h2><p class="ss-sub">${e(state)}</p></div><div class="ss-stats"><div class="ss-stat">효과음<b>${fmt(t.effects)}번</b></div><div class="ss-stat">입장 효과음<b>${fmt(t.entry)}개</b></div><div class="ss-stat">쓴 포인트<b>${fmt(t.points)}</b></div>${shut&&!t.nyang||!nyangOpen()?'':`<div class="ss-stat">쓴 냥<b>${fmt(t.nyang)}</b></div>`}</div>`;
 }
 function paintOwners(){
  const rows=live?.owners||[],box=$('#ss-owners');
  box.innerHTML=`<h2>입장 효과음을 산 사람 <span class="ss-count">${fmt(live?.ownerCount??rows.length)}</span> ${rows.length?tipHtml('지우면 그 사람이 들어와도 소리가 나지 않아요. 쓴 포인트는 돌려주지 않아요.','지우기 설명'):''}</h2>${rows.length?`<ul class="ss-rows">${rows.slice(0,200).map(r=>`<li data-tag="${e(r.tag)}"><div><div class="n">${e(r.nickname)} <span class="ss-pill${r.gone?'':' on'}">${e(r.soundName)}${r.gone?' (팔지 않음)':''}</span></div><div class="c">${lidHtml(r.tag,{escape:e})} · ${e(when(r.at))} · 값 ${fmt(r.price)}</div></div><div class="ss-acts" style="margin:0">${confirming==='owner:'+r.tag?'<button type="button" class="ss-danger" data-owner="yes">정말 지우기</button><button type="button" data-owner="no">취소</button>':'<button type="button" data-owner="ask">지우기</button>'}</div></li>`).join('')}</ul>`:'<p class="calm-note">아직 없어요. 청취자가 입장 효과음을 사면 여기에 모여요.</p>'}`;
  wireCalm(box);
  for(const b of box.querySelectorAll('[data-owner]'))b.onclick=async()=>{const tag=b.closest('li').dataset.tag;if(b.dataset.owner==='ask'){confirming='owner:'+tag;paintOwners();return;}if(b.dataset.owner==='no'){confirming='';paintOwners();return;}b.disabled=true;try{live=await api('f/soundshop/owner',{tag});confirming='';toast('입장 효과음을 지웠어요.');paintOwners();paintToday();}catch(err){toast(err.message);b.disabled=false;}};
 }
 function paintCmds(){
  const c=saved,fx=(c.effects||[]).filter(f=>f.enabled!==false&&f.cmd),shut=live?.nyangClosed===true;
  $('#ss-cmds').innerHTML=`<ul><li><code>${e(c.listCmd)}</code> 효과음 목록을 봐요 · <code>${e(c.listCmd)} 2</code> 다음 쪽</li>${fx.slice(0,10).map(f=>`<li><code>${e(f.cmd)}</code> ${e(f.name)} 소리를 내요 (${fmt(f.price)}${shut?'포인트':'포인트/냥'})</li>`).join('')}<li><code>${e(c.entryCmd)}</code> 입장 효과음 목록 · <code>${e(c.entryCmd)} 2</code> 다음 쪽 · <code>${e(c.entryCmd)} 사기 번호</code>(또는 <code>${e(c.entryCmd)} 이름</code>) 사기 · <code>${e(c.entryCmd)} 끄기</code> 끄기</li></ul><p class="ss-sub">포인트는 채팅·출석·좋아요로 저절로 쌓이고(애청지수 › 점수 · 명령어 설정), DJ 가 게임·이벤트 보상을 "포인트"로 고르거나 <code>!포인트지급</code> 으로 줄 때도 모여요(통장 스푼과 따로). ${!nyangOpen()?'':shut?'키우기 시즌 2(12월 1일)부터는 냥으로 낼 수 없어요.':'포인트가 모자라면 DJ 키우기 냥(채팅·좋아요·후원으로 저절로 모임)으로 낼 수 있어요(키우기 시즌 2 전까지).'} 현금·스푼으로 바꿀 수 없어요.</p>`;
 }
 function paintAll(){paintTop();paintToday();paintLists();paintMore();paintOwners();paintCmds();$('#ss-dirty').textContent='';$('[data-savebar]').hidden=!dirty;}
 let painted='';
 async function refresh(force=false){
  clearTimeout(timer);if(!alive())return;
  if(force||!document.hidden){await loadLive();if(!alive())return;}
  const now=JSON.stringify(live);
  if(now!==painted&&(force||!$('#ss-owners')?.matches(':hover'))){painted=now;paintToday();paintOwners();}
  timer=setTimeout(()=>refresh(),5000);
 }
 async function save(value,okText){const r=await api('settings',{group:'soundShopSettings',value,groupRevisions:revisions});revisions=r.groupRevisions||revisions;await loadSettings();toast(okText);}
 toggle.onclick=async()=>{toggle.disabled=true;try{const unsaved=dirty?model:null,opening=saved.enabled!==true;await save({...saved,enabled:opening},opening?'효과음 상점을 켰어요.':'효과음 상점을 껐어요.');if(unsaved){model={...unsaved,enabled:saved.enabled};dirty=true;}if(!alive())return;paintTop();paintToday();paintCmds();$('#ss-dirty').textContent=dirty?'저장하지 않은 변경이 있어요.':'';$('[data-savebar]').hidden=!dirty;}catch(err){toast(err.message);}finally{toggle.disabled=false;}};
 $('#ss-fx-add').onclick=()=>{if(model.effects.length>=20){toast('효과음은 20개까지 둘 수 있어요.');return;}model.effects.push({name:'',cmd:'',price:100,volume:100,personSec:60,roomSec:5,enabled:true});markDirty();paintLists();[...wrap.querySelectorAll('.ss-item[data-kind="fx"] .ss-name')].at(-1)?.focus();};
 $('#ss-en-add').onclick=()=>{if(model.entries.length>=20){toast('입장 효과음은 20개까지 둘 수 있어요.');return;}model.entries.push({name:'',price:500,volume:100,enabled:true});markDirty();paintLists();};
 $('#ss-save').onclick=async()=>{
  const b=$('#ss-save'),all=[...model.effects.map(x=>['효과음',x]),...model.entries.map(x=>['입장 효과음',x])];
  const blank=all.find(([,x])=>!String(x.name||'').trim());if(blank){toast(`${blank[0]} 이름을 적어 주세요.`);return;}
  const silent=all.find(([,x])=>!x.audioData);if(silent){toast(`'${silent[1].name}'에 소리 파일을 넣어 주세요.`);return;}
  const nocmd=model.effects.find(x=>!String(x.cmd||'').replace(/^!/,'').trim());if(nocmd){toast(`'${nocmd.name}' 효과음의 명령어를 적어 주세요.`);return;}
  b.disabled=true;try{await save(structuredClone(model),'저장했어요.');if(hooks)afterSave();await loadLive();if(alive())paintAll();}catch(err){toast(err.message);}finally{b.disabled=false;}
 };
 painted=JSON.stringify(live);paintAll();timer=setTimeout(()=>refresh(),5000);
 // 청취자 목소리 변조 설정 칸(2026-12-12 대격변 묶음 7 — voice-shop-ui.js): 이 화면 맨 아래. 못 불러와도 효과음 상점은 그대로.
 void import('./voice-shop-ui.js').then(m=>{if(alive())return m.mountVoiceShop(wrap,{api,toast,escape:e,alive});}).catch(()=>{});
 return()=>{stopped=true;clearTimeout(timer);stopPlayer();};
}
