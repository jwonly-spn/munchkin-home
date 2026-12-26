// 청취자에게 직접 주기 · 빼기의 번호표(2026-12-24). 답을 못 받은 일은 엔진이 다시 켜진 뒤에 눌러도 같은 번호표로 보내요. 같은 번호표는 엔진이 한 번만 해요.
//  열쇠에는 사람 id 만 넣어요. 기록 이름(generation)과 줄 번호(number)는 엔진이 다시 켜지면 바뀌어, 이미 들어간 것을 새 번호표로 또 보내게 돼요.
export const ALREADY='앞서 누른 것이 이미 들어가 있어서 또 하지 않았어요. 한 번 더 하려면 다시 눌러 주세요.';
// 엔진이 하지 않은 것이 확실한 답. 다음에는 새 번호표로 보내요.
const REFUSED=new Set(['BALANCE_CHANGED','TICKETS_CHANGED']);
export function makeGive(uuid=()=>crypto.randomUUID()){
 const pending=new Map();
 return {
  // 새로 받은 기록에 영수증이 있으면 이미 들어간 것이에요. 못 했다고 알렸던 일이라, 다시 누르면 한 번은 보내지 않고 알려요.
  settle(logs){
   const got=new Set((logs||[]).map(r=>r.receipt).filter(Boolean));
   for(const [key,row] of pending)if(got.has('studio:'+row.body.requestId)){
    if(row.body.mode==='set')pending.delete(key); // 맞추기는 다시 해도 같은 값이에요
    else row.done=true;
   }
  },
  // post 의 답을 그대로 돌려줘요. 이미 들어간 일이면 보내지 않고 {warning, already} 만 돌려줘요.
  async send(who,body,post){
   const key=JSON.stringify(who),old=pending.get(key);
   if(old?.done){pending.delete(key);return{warning:ALREADY,already:true};}
   const row=old||{body:{...body,requestId:uuid()}};
   if('memo' in body)row.body.memo=body.memo;
   pending.set(key,row);
   try{const result=await post(row.body,!!old);pending.delete(key);return result;}
   catch(e){if(REFUSED.has(e.code))pending.delete(key);throw e;}
  }
 };
}
