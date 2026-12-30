// 청취자 화면에서 누른 일이 누른 그 사람에게만 가게(2026-12-25). 번호는 기록을 되돌리거나 다시 가져오면 다른 사람 것이 될 수 있어서 사람은 id 로 봐요. people.js 가 불러요.
const who=p=>p?.id??p?.key??null;
// 고른 사람에게 하는 일. 나머지(설정 · 도구 · 매니저 창)는 고른 사람과 상관없어요
const WHOSE=new Set('appoint spoon ledger journal xp clear unlink roulette copy exclude link erase pay balance note greet profile'.split(' '));
// 보기만 하는 누름. 새 목록을 기다리지 않아요
export const looks=op=>{const [name,v]=op.split(':');return name==='mode'&&v!=='3'||['person','filter','unit','sort','more','older','reload'].includes(name);};
/** 누가 받을 일인가. 사람과 상관없으면 null. picking: ‘주기’를 먼저 누르고 받을 사람을 고르는 중 */
export function targets(op,{people,selected,chosen,picking}){
 const [name,v]=op.split(':'),of=n=>who(people?.get(n));
 return name==='batch'?[...chosen].map(of):name==='person'&&picking?[of(Number(v))]:WHOSE.has(name)?[of(selected)]:null;
}
/** 새 목록에서도 고른 사람(selected)과 함께 주려고 고른 사람들(chosen)이 그대로이게 번호를 다시 찾아요. 없어진 사람은 빼요. */
export function follow(old,now,selected,chosen){
 if(!old||selected===undefined&&!chosen.size)return selected;
 const at=new Map([...now.values()].flatMap(p=>(p.ids||[who(p)]).map(id=>[id,p.number]))),to=n=>at.get(who(old.get(n)));
 const next=[...chosen].map(to).filter(n=>n!==undefined);
 chosen.clear();for(const n of next)chosen.add(n);
 return to(selected);
}
/** 이미 받은 사람(p)을 고른 데서 빼요. 주는 사이 번호가 바뀌었을 수 있어 번호가 아니라 사람으로 봐요. people: 지금 목록 */
export function unpick(chosen,people,p){
 const id=who(p);
 for(const n of [...chosen]){const now=people.get(n);if(now&&(who(now)===id||now.ids?.includes(id)))chosen.delete(n);}
}
/** 지난 목록을 보고 눌렀으면 새 목록이 온 뒤에 해요. 기다리는 동안 알려 주고, 그사이 다른 것을 누르면 앞의 누름은 버려요. */
export function presser({active,waiting,caughtUp,target,notify,go}){
 let last=0;
 return async(op,button)=>{
  const turn=++last,was=target(op);
  if(waiting()&&(was||!looks(op))){
   const say=setTimeout(()=>{if(active()&&turn===last)notify('새 목록을 받고 있어요. 받으면 바로 열려요.');},400);
   try{await caughtUp();}catch(e){if(active()&&turn===last)notify(e.message);return;}finally{clearTimeout(say);}
   if(!active()||turn!==last)return;
   if(was&&JSON.stringify(target(op))!==JSON.stringify(was))return notify('청취자 목록이 바뀌었어요. 다시 골라 주세요.');
  }
  return go(op,button);
 };
}
