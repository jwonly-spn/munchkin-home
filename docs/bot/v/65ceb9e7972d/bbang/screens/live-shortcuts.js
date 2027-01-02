import {look,has} from '../look-name.js';
import {onKeysChange,onKeyAction,onGlobalKeyFailures,setGlobalFixed} from '../../keymap.js';
import {QUICK_ACTIONS as ALL_ACTIONS,QUICK_RECOMMENDED} from '../../board-scenes.js';
import {api} from '../api.js';
import {ask,dialog,esc,notify} from '../ui/common.js';
import {games} from './play-catalog.js';
// 봇은 키를 바꿀 수 있어요(munchkin/home/keys.js). 무무는 F1~F8 그대로예요
const own=has.air?null:await import('/bot/v/65ceb9e7972d/munchkin/home/keys.js');

// 키우기에 이제 없는 대결은 고르는 목록에서 뺀다(엔진 목록과 시즌 1 기록은 그대로).
const QUICK_ACTIONS=ALL_ACTIONS.filter(([page,act])=>!(page==='kiugi'&&act==='bet'));

// 고르기 칸 안에는 그림 이름표를 못 넣어서 글로 적어요.
const tierOf=([page,act])=>{const tier=games.find(g=>g.id===(page==='games'?act:page))?.tier;return tier?' · '+tier:'';};

function endpoint(ctx){
 const account=ctx.bot.accountId,room=ctx.bot.liveId||0;
 return (path,body)=>{
  if(!ctx.connected||account!==ctx.bot.accountId||room!==(ctx.bot.liveId||0))throw Error('방송이 바뀌었어요. 다시 열어 주세요.');
  return api('/api/bot/'+path+'?dj='+account+'&room='+room,body);
 };
}
let pressing=false;
async function press(call,index,keyboard){
 if(pressing)return;
 pressing=true;
 try{
  const {layout}=await call('f/board/layout');
  if(keyboard&&layout.hotkeys==='off')return;
  const slot=layout.quick[index];
  if(!slot)return notify('놀이 → 바로 버튼 판에서 동작을 골라 주세요.');
  const [key,act]=slot;
  const {cards}=await call('board');
  const option=cards[key]?.acts?.find(a=>a.id===act);
  if(!option)throw Error('지금은 이 동작을 할 수 없어요.');
  if(option.confirm&&!await ask('바로 실행할까요?',String(option.confirm),'실행'))return;
  const r=await call('cards/act',{key,act,subject:cards[key].subject});
  notify(r.done||'실행했어요.');
 }catch(e){notify(e.message);}
 finally{pressing=false;}
}
let current='',globalMode=false;
// 봇은 어디서나 받는 키를 봇의 전역 단축키(keymap.js → desktop/global-keys.cjs)로 걸어요. 무무는 studio:hotkeys 그대로예요
const botKeys={hotkeys:async mode=>{setGlobalFixed(mode==='global'?own.globalQuick():[]);return {ok:true};}};
export async function syncShortcuts(ctx,reset=false){
 const bridge=has.air?window.studioWindow:window.studioWindow&&botKeys;
 if(!bridge?.hotkeys)return;
 const id=ctx.connected&&ctx.bot.settings&&ctx.bot.liveId&&ctx.state?.broadcast?.state==='streaming'?ctx.bot.accountId+'-'+ctx.bot.liveId:'';
 if(!reset&&id===current)return;
 current=id;
 if(globalMode){globalMode=false;await bridge.hotkeys('focus').catch(()=>{});}
 if(!id)return;
 try{
  const {layout}=await endpoint(ctx)('f/board/layout');
  if(id!==current||layout.hotkeys!=='global')return;
  globalMode=true;
  const r=await bridge.hotkeys('global');
  if(!r.ok)notify('다른 프로그램이 쓰는 키를 확인해 주세요. '+(r.failed||[]).join(' · '));
 }catch(e){if(id===current){current='';globalMode=false;notify(e.message);}}
}
export function installShortcuts(ctx){
 const pressed=n=>{
  if(!globalMode||!ctx.connected||!ctx.bot.liveId||ctx.state?.broadcast?.state!=='streaming'||document.querySelector('dialog[open]'))return;
  void press(endpoint(ctx),n-1,true);
 };
 if(has.air)window.studioWindow?.onHotkey?.(pressed);
 else{
  for(let n=1;n<=8;n++)onKeyAction('quick.'+n,()=>pressed(n));
  onKeysChange(()=>{if(globalMode)void syncShortcuts(ctx,true);});
  onGlobalKeyFailures(ids=>{const lost=own.globalQuick().filter(k=>ids.includes(k.id)).map(k=>k.accelerator);if(globalMode&&lost.length)notify('다른 프로그램이 쓰는 키를 확인해 주세요. '+lost.join(' · '));});
 }
 document.addEventListener('keydown',e=>{
  if(e.repeat||e.isComposing)return;
  const at=own?own.quickOf(e,globalMode):globalMode||e.altKey||e.shiftKey||e.ctrlKey||e.metaKey||!/^F[1-8]$/.test(e.key)?-1:Number(e.key.slice(1))-1;
  if(at<0)return;
  if(!ctx.connected||!ctx.bot.liveId||ctx.state?.broadcast?.state!=='streaming'||document.querySelector('dialog[open]')||
    e.target?.closest('input,textarea,select,[contenteditable=true]'))return;
  e.preventDefault();
  void press(endpoint(ctx),at,true);
 });
}
export async function shortcuts(ctx){
 const call=endpoint(ctx);
 const {layout}=await call('f/board/layout');
 const box=dialog('바로 버튼 판',`<div class="pFields"></div><div class="pRow"><label class="pField">${own?'바로 버튼 키':'F1~F8 키'}<select name="mode"><option value="focus">${look.name} 창이 앞에 있을 때</option><option value="off">사용 안 함</option></select></label>`+(own?'<button class="soft" data-keys>키 바꾸기</button>':'')+
 '<button class="soft" data-recommend>추천으로 채우기</button><button class="primary" data-save>저장하기</button></div>','pEditor');
 const mode=box.querySelector('[name=mode]');
 mode.add(new Option('방송 중 다른 창에서도 받기','global'));
 mode.value=layout.hotkeys;
 const draw=slots=>{
  box.querySelector('.pFields').innerHTML=Array.from({length:8},(_,i)=>'<label class="pField">'+(own?'<span data-key>'+own.quickLabel(i)+'</span>':'F'+(i+1))+
   '<select data-slot><option value="">비우기</option>'+QUICK_ACTIONS.map(([k,a,t],n)=>'<option value="'+n+'" '+(slots[i]?.[0]===k&&slots[i]?.[1]===a?'selected':'')+'>'+esc(t)+tierOf([k,a])+'</option>').join('')+'</select>'+
   '<button class="soft" data-run="'+i+'">실행</button></label>').join('');
 };
 draw(layout.quick);
 const save=async()=>{
  const quick=[...box.querySelectorAll('[data-slot]')].map(s=>s.value===''?null:QUICK_ACTIONS[s.value].slice(0,2));
  const slots=quick.filter(Boolean).map(s=>s.join(':'));
  if(new Set(slots).size!==slots.length)throw Error('같은 동작은 한 곳에만 넣어 주세요.');
  const fresh=await call('f/board/layout');
  await call('f/board/layout',{layout:{...fresh.layout,quick,hotkeys:mode.value}});
  await syncShortcuts(ctx,true);
 };
 box.onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-keys'))return own.quickKeys(()=>box.querySelectorAll('[data-key]').forEach((k,i)=>{k.textContent=own.quickLabel(i);}));
  if(b.hasAttribute('data-recommend'))return draw(QUICK_RECOMMENDED);
  if(!b.matches('[data-save],[data-run]'))return;
  b.disabled=true;
  try{await save();if(b.hasAttribute('data-save')){box.close();notify('저장했어요.');}else await press(call,Number(b.dataset.run),false);}
  catch(err){notify(err.message);}finally{b.disabled=false;}
 };
}
