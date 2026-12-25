// 창(2026-12-23): 지금 화면 따로 띄우기 · 미니 바 · 뒤가 비치는 창 · 창 장면. 창을 여닫고 자리를 기억하는 일은 본체(desktop/bot-side.cjs deskCall)가 해요.
//  장면과 단축키(Ctrl+Shift+P · Ctrl+Alt+1~5 · Ctrl+Alt+M · Ctrl+Alt+T)의 저장은 옛 봇 화면과 같아서, 저장해 둔 장면이 그대로 열려요.
import {globalKeyFailures,keyLabel,keyOf,onBotKey,onGlobalKeyFailures,onKeysChange} from '/bot/v/5b9e5a7f8311/keymap.js';
import {ico} from '/bot/v/5b9e5a7f8311/bbang/icons.js';
import {$,dialog,esc,notify} from '/bot/v/5b9e5a7f8311/bbang/ui/common.js';
import {chooseKey} from './keys.js';
import {pieces} from './pieces.js';
import {node,put} from './parts.js';

const bridge=window.studioWindow,keyText=id=>{const k=keyOf(id);return k?keyLabel(k):'';};
let ctx=null,state={scenes:[],displays:1,pieces:[]},box=null;
const pageNow=()=>{const at=ctx.helpScreen;return ['live','ready'].includes(at)?'studio':at;};
async function desk(action,payload){
  try{const r=await bridge.desk(action,payload);if(r&&typeof r==='object')for(const k of ['scenes','displays','pieces','pass','mini','miniAuto'])if(k in r)state[k]=r[k];paint();return r;}
  catch(e){notify(String(e?.message||'창을 바꾸지 못했어요.').replace(/^Error invoking remote method '[^']+': (Error: )?/,''));return null;}
}
// 뒤가 비치는 창: 켜 두면 작은 창은 누를 수 없어요. 그래서 끄는 길 둘(단축키 · 먼치킨 창의 단추)이 다 있을 때만 켜져요.
//  켠 것은 저장하지 않아요(다시 켜면 꺼진 채). 그 약속은 desktop/card-window.cjs 가 지켜요.
const PASS='bot.passThrough';
const noPassKey=()=>!keyOf(PASS)?'끄는 단축키가 없어요. ‘단축키 바꾸기’에서 먼저 정해 주세요.':globalKeyFailures().includes(PASS)?keyText(PASS)+' 키를 다른 프로그램이 쓰고 있어요. ‘단축키 바꾸기’에서 다른 키로 정해 주세요.':'';
let passBar=null;
async function setPass(on){
  const why=on&&noPassKey();
  if(why){notify(why);return paint();}
  const r=await desk('pass',{on});
  if(on&&r&&!r.pass)notify('먼저 작은 창을 띄워 주세요.');
}
// 미니 바에서 막 껐을 수도 있어 본체에 지금 상태를 물어보고 뒤집어요
const flipPass=async()=>{const now=await desk('state');if(now)await setPass(!now.pass);};
function paintPass(){
  if(state.pass&&noPassKey())return void desk('pass',{on:false}); // 켜 둔 사이 단축키가 없어지면 바로 꺼요
  if(!state.pass){passBar?.remove();return;}
  passBar??=node('<div class="mkPassBar" role="status"><span>작은 창은 지금 눌리지 않아요.<br><small></small></span><button type="button" class="primary">끄기</button></div>');
  put($('small',passBar),keyText(PASS)+' 키로도 꺼요.');
  $('button',passBar).onclick=()=>void setPass(false);
  if(!passBar.isConnected)document.body.append(passBar);
}
export async function popOut(page=pageNow()){
  if(!pieces[page])return notify('이 화면은 따로 띄울 수 없어요. '+Object.values(pieces).slice(0,6).join(' · ')+' 화면에서 눌러 주세요.');
  if(await desk('pip',{page}))notify(pieces[page]+' 화면을 작은 창으로 띄웠어요.');
}
async function openScene(slot,why='menu'){
  const r=await desk('apply',{slot,why});
  if(r?.empty)notify(`장면 ${slot}이 비어 있어요. 창을 놓은 뒤 ‘지금 배치 저장’을 눌러 주세요.`);
}

function sceneRow(s){
  const what=s.empty?'비어 있어요':[s.pieces?`작은 창 ${s.pieces}개`:'먼치킨 창만',s.auto==='one'?'모니터 1대면 저절로':s.auto==='two'?'모니터 2대면 저절로':''].filter(Boolean).join(' · ');
  return `<div class="mkSlot" data-slot="${s.slot}"><div class="between"><div class="cut"><b class="cut">${esc(s.name)}</b><small>${[what,keyText('bot.scene'+s.slot)].filter(Boolean).join(' · ')}</small></div><div class="row">${
    s.empty?'<button type="button" class="soft" data-do="save">지금 배치 저장</button>':`<button type="button" class="primary" data-do="apply">열기</button><button type="button" class="soft" data-do="more" aria-expanded="false" aria-label="${esc(s.name)} 고치기">${ico('Ellipsis')}</button>`}</div></div>${
    s.empty?'':`<div class="mkSlotMore" hidden><label>이름<input maxlength="20" value="${esc(s.name)}" aria-label="장면 이름"></label><label>저절로 열기<select aria-label="저절로 열 때"><option value="">안 함</option><option value="one"${s.auto==='one'?' selected':''}>모니터가 1대가 되면</option><option value="two"${s.auto==='two'?' selected':''}>모니터가 2대가 되면</option></select></label>
      <div class="row"><button type="button" class="soft" data-do="save">지금 배치로 바꾸기</button><button type="button" class="plain" data-do="remove">비우기</button></div></div>`}</div>`;
}
let drawn='';
function paint(){
  paintPass();
  if(!box?.open)return;
  const key=JSON.stringify(state.scenes)+[1,2,3,4,5].map(i=>keyOf('bot.scene'+i)).join();
  if(key!==drawn){
    const opened=$('.mkSlotMore:not([hidden])',box)?.closest('[data-slot]').dataset.slot;
    drawn=key;$('.mkScenes',box).innerHTML=state.scenes.map(sceneRow).join('');
    if(opened)$(`[data-slot="${opened}"] [data-do=more]`,box)?.click();
  }
  $('[data-auto]',box).checked=state.miniAuto!==false;$('[data-pass]',box).checked=state.pass===true;
  for(const b of box.querySelectorAll('[data-key]'))put($('kbd',b),keyText(b.dataset.key)||'없음');
}
/** 창 메뉴 */
export function openWindows(){
  if(box?.open)return;
  const now=pageNow();drawn='';
  box=dialog('창',`<section><h3>따로 띄우기</h3><p class="quiet">화면 하나를 늘 위에 있는 작은 창으로 봐요.</p><div class="mkPieces">${Object.entries(pieces).map(([id,name])=>`<button type="button" class="${id===now?'primary':'soft'}" data-pop="${id}">${name}</button>`).join('')}</div></section>
    <section><h3>미니 바</h3><p class="quiet">먼치킨 창을 내리고 방송 상태만 한 줄로 봐요.</p><button type="button" class="soft" data-mini>미니 바로 바꾸기</button><label class="switch"><span>창을 내리면 저절로 미니 바로</span><input type="checkbox" data-auto></label></section>
    <section><h3>뒤가 비치는 창</h3><p class="quiet">작은 창을 띄워 둔 채로 뒤에 있는 프로그램을 눌러요.<br>진하기는 작은 창 위쪽에서 바꿔요.</p><label class="switch"><span>작은 창에 마우스가 지나가게</span><input type="checkbox" data-pass></label></section>
    <section><h3>장면</h3><p class="quiet">지금 창 배치를 저장해 두고 한 번에 열어요.</p><div class="mkScenes"></div></section>
    <details><summary>단축키 바꾸기</summary><div class="mkKeys">${[['bot.pip','지금 화면 따로 띄우기','Ctrl+Shift+P'],['bot.miniBar','미니 바 켜고 끄기','Ctrl+Alt+M'],['bot.passThrough','뒤가 비치는 창 켜고 끄기','Ctrl+Alt+T'],...[1,2,3,4,5].map(i=>['bot.scene'+i,'장면 '+i+' 열기','Ctrl+Alt+'+i])].map(([id,name,first])=>`<div class="between"><b>${name}</b><button type="button" class="soft" data-key="${id}" data-first="${first}" data-name="${name}"><kbd></kbd>바꾸기</button></div>`).join('')}</div></details>`,'mkDialog mkWindows');
  box.onclick=async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.pop){box.close();return popOut(b.dataset.pop);}
    if(b.dataset.key)return chooseKey(b.dataset.key,b.dataset.name+'의 키',b.dataset.first,paint);
    if('mini' in b.dataset){box.close();return desk('mini',{on:true});}
    const at=b.closest('[data-slot]'),slot=Number(at?.dataset.slot);if(!at)return;
    const what=b.dataset.do;
    if(what==='more'){const more=$('.mkSlotMore',at);more.hidden=!more.hidden;return b.setAttribute('aria-expanded',String(!more.hidden));}
    if(what==='apply'){box.close();return openScene(slot);}
    b.disabled=true;
    const r=await desk(what,what==='save'?{slot,page:pageNow()}:{slot});b.disabled=false;
    if(r)notify(what==='save'?`‘${r.scene.name}’에 지금 배치를 저장했어요.`:'장면을 비웠어요.');
  };
  box.addEventListener('change',e=>{if(e.target.matches('[data-auto]'))return void desk('miniAuto',{on:e.target.checked});if(e.target.matches('[data-pass]'))return void setPass(e.target.checked);const slot=Number(e.target.closest('[data-slot]')?.dataset.slot);if(slot)void(e.target.matches('select')?desk('auto',{slot,auto:e.target.value||null}):desk('rename',{slot,name:e.target.value}));});
  void desk('state');
}

/** 방송 중에는 왼쪽 메뉴가 좁아 채팅 제목 줄에 둬요(live.js) */
export function windowButton(host){
  if(!host||typeof bridge?.desk!=='function'||document.documentElement.classList.contains('mkPiece'))return;
  const b=node(`<button type="button" class="mkWindowOpen" aria-label="창" title="따로 띄우기 · 장면" aria-haspopup="dialog">${ico('Copy')}<span>창</span></button>`);
  b.onclick=openWindows;host.append(b);
}

/** 앱을 켤 때 한 번(munchkin/home/sync.js) */
export function startWindows(c){
  if(ctx||typeof bridge?.desk!=='function')return;ctx=c;
  // 전체 메뉴에서 고른 것(bbang/screens/find.js)
  const go=ctx.navigate,jobs={pip:()=>popOut(),pass:flipPass,mini:()=>desk('mini',{on:true}),open:openWindows};
  ctx.navigate=(name,target='',from='')=>typeof target==='string'&&target.startsWith('mk-window:')?jobs[target.slice(10)]?.():go(name,target,from);
  onBotKey('bot.pip',()=>void popOut());
  onBotKey(PASS,()=>void flipPass());
  onGlobalKeyFailures(paint);
  onBotKey('bot.miniBar',()=>void desk('mini',{on:'toggle'}));
  for(const n of [1,2,3,4,5])onBotKey('bot.scene'+n,()=>void openScene(n,'key'));
  onKeysChange(paint);
  bridge.onDesk?.(s=>{Object.assign(state,s);paint();});
  bridge.onDeskApplied?.(a=>{if(pieces[a.page]&&a.page!==pageNow()&&!(a.page==='records'&&ctx.state?.broadcast?.state!=='idle'))ctx.navigate(a.page);notify(`‘${a.name}’ 장면을 열었어요.`);});
  // 작은 창에서 다른 화면을 열어 달라고 할 때
  new BroadcastChannel('munchkin-piece').onmessage=e=>{const {go:name,target}=e.data||{};if(typeof name==='string')ctx.navigate(name,typeof target==='string'?target:'');};
  const b=node(`<button type="button" class="railItem" id="mkWindow" title="창" aria-label="창" aria-haspopup="dialog">${ico('Copy')}</button>`);
  b.onclick=openWindows;$('.pcFoot')?.append(b);
  void desk('state');
}
