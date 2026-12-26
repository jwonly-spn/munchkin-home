// 바로 버튼 키 바꾸기(2026-12-23). 저장하는 곳은 옛 봇 화면의 단축키(keymap.js quick.1~8 · jun-keys)와 같아서 바꿔 둔 키가 그대로 이어져요.
//  키를 받아서 누르는 일은 bbang/screens/live-shortcuts.js 가 해요.
import {KEY_ACTIONS,RESERVED_KEYS,actionsFor,eventKey,globalKeyOk,keyLabel,keyOf,pauseKeys,setKey,toAccelerator} from '/bot/v/e31317783c19/keymap.js';
import {$,dialog,notify} from '/bot/v/e31317783c19/bbang/ui/common.js';

const IDS=Array.from({length:8},(_,i)=>'quick.'+(i+1));
export const quickLabel=i=>keyLabel(keyOf(IDS[i]));
/** 다른 창에서도 받을 키. 글자 하나짜리는 다른 프로그램에서 글을 못 쓰게 되니 먼치킨 창에서만 받아요. */
export const globalQuick=()=>IDS.map(id=>({id,key:keyOf(id)})).filter(x=>x.key&&globalKeyOk(x.key)).map(x=>({id:x.id,accelerator:toAccelerator(x.key)}));
/** 누른 키가 몇 번 단추인지(0부터). 없으면 -1. everywhere 면 다른 창에서도 받는 키는 저쪽이 이미 받았어요. */
export function quickOf(e,everywhere){const k=eventKey(e);return k&&!(everywhere&&globalKeyOk(k))?IDS.findIndex(id=>keyOf(id)===k):-1;}

// 봇이 받는 다른 키(오프닝 · 창 · 음성 명령)와도 겹치지 않게
const MORE=['bot.opening','bot.closing','bot.pip','bot.miniBar','bot.passThrough',...[1,2,3,4,5].map(i=>'bot.scene'+i),'bot.voiceCommand'];
function taken(id,k){
  const at=IDS.findIndex(x=>x!==id&&keyOf(x)===k);
  if(at>=0)return `${at+1}번 단추가 쓰는 키예요.`;
  const mine=MORE.find(x=>x!==id&&keyOf(x)===k);
  if(mine)return `‘${KEY_ACTIONS.find(a=>a.id===mine).label}’에 쓰는 키예요.`;
  const other=actionsFor('studio').find(a=>keyOf(a.id)===k);
  if(other)return `‘${other.label}’에 쓰는 키예요.`;
  return k==='Ctrl+K'||RESERVED_KEYS.some(r=>!r.web&&r.key===k)?'프로그램이나 Windows가 쓰는 키예요.':'';
}
const choose=(i,done)=>chooseKey(IDS[i],(i+1)+'번 단추의 키','F'+(i+1),done);
/** 키 하나 바꾸는 창. first: 처음 키('' 면 처음부터 없음) */
export function chooseKey(id,title,first,done){
  const box=dialog(title,`<p role="status">새 키를 눌러 주세요.<br>F1~F24나 Ctrl · Alt와 함께 누르는 키를 쓸 수 있어요.</p><div class="buttons row">${first?'<button class="soft" data-first>처음 키로</button>':''}<button class="soft" data-none>안 씀</button></div>`,'mkDialog');
  const say=text=>{$('p',box).textContent=text;};
  const save=k=>{
    const why=k&&(!globalKeyOk(k)?'F키를 누르거나 Ctrl · Alt와 함께 눌러 주세요.':taken(id,k));
    if(why)return say(why);
    if(!setKey(id,k)||keyOf(id)!==k)return say('키를 저장하지 못했어요. 다시 눌러 주세요.');
    box.close();done();notify(k?`${keyLabel(k)} 키로 바꿨어요.`:'이제 키를 쓰지 않아요.');
  };
  pauseKeys(true);box.addEventListener('close',()=>pauseKeys(false),{once:true});
  box.onkeydown=e=>{if(['Escape','Tab'].includes(e.key)||e.isComposing||['Enter',' '].includes(e.key)&&e.target.matches('button'))return;e.preventDefault();e.stopPropagation();const k=eventKey(e);if(k)save(k);};
  if(first)$('[data-first]',box).onclick=()=>save(first);$('[data-none]',box).onclick=()=>save('');
}
/** 여덟 단추의 키를 보여 주고 바꾸는 창 */
export function quickKeys(closed){
  const box=dialog('바로 버튼 키','<p>방송 중에 이 키를 누르면 바로 버튼 판의 단추가 눌려요.</p><div class="mkKeys"></div>','mkDialog'),list=$('.mkKeys',box);
  const draw=()=>{list.innerHTML=IDS.map((id,i)=>`<div class="between"><b>${i+1}번</b><button type="button" class="soft" data-n="${i}" aria-label="${i+1}번 키 바꾸기"><kbd>${quickLabel(i)}</kbd>바꾸기</button></div>`).join('');};
  draw();
  list.onclick=e=>{const b=e.target.closest('[data-n]');if(b)choose(Number(b.dataset.n),()=>{if(box.open){draw();$(`[data-n="${b.dataset.n}"]`,list)?.focus();}});};
  if(closed)box.addEventListener('close',closed,{once:true});
}
