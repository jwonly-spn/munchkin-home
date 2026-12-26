// 이사 파일(.munchkin)을 저장하고 보내는 일(2026-12-23 settings-move-ui.js 에서 꺼냄). 화면이 없는 부품이라 옛 화면과 새 봇 화면(munchkin/move-pc.js)이 같이 써요.
const korean=e=>typeof e?.message==='string'&&/[가-힣]/.test(e.message);
export const MOVE_SIZE=4*1024**3;
export const moveName=(now=new Date())=>`먼치킨 기록 옮기기 ${now.toLocaleDateString('sv-SE')}.munchkin`;
export function saveBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}

// 이사 파일 만들기(2026-12-22 큰 이사 파일): ① 누른 바로 뒤에 저장할 곳을 골라요(showSaveFilePicker — 취소하면 아무것도 만들지 않아요)
//  ② 백업을 만들고 ③ 받은 파일을 그 자리에 흘려 써요(r.body → createWritable). 닫기(close)까지 끝난 뒤에만 true 를 돌려줘요.
//  실패하거나 끊기면 쓰던 것을 버리고(abort) 고른 파일도 지운 뒤 한국어 오류를 던져요. 고르기 창이 없는 곳은 Blob 으로 받아 저장해요.
// create() → {id} · open(id) → Response · save(id) → Blob · note(글) · text {making, saving(p), cut}. 고르기를 닫으면 false.
export async function saveMove({create,open=null,save=null,note=()=>{},text}){
 const name=moveName(),pick=globalThis.window?.showSaveFilePicker;
 let handle=null,writable=null,done=false;
 try{
  if(typeof pick==='function'&&open){
   try{handle=await pick.call(window,{suggestedName:name,types:[{description:'먼치킨 이사 파일',accept:{'application/octet-stream':['.munchkin']}}]});}
   catch(e){if(e?.name==='AbortError')return false;handle=null;}
   // 쓰기 권한은 백업을 만들기 전에 확인해요. 고르기 창이나 쓰기가 막히면(권한 등) 예전 길(Blob)로 저장해요 — 예전보다 나빠지지 않게.
   if(handle){try{writable=await handle.createWritable();}catch{try{if((await handle.getFile()).size===0)await handle.remove?.();}catch{}handle=null;}}
  }
  note(text.making);
  const made=await create();
  if(handle){
   const r=await open(made.id),total=Number(r.headers.get('Content-Length'))||0;
   if(!r.body)throw Error(text.cut);
   let got=0,shown=-1;
   const paint=()=>{const p=total?Math.min(99,Math.floor(got*100/total)):0;if(p!==shown){shown=p;note(text.saving(p));}};
   paint();
   await r.body.pipeThrough(new TransformStream({transform(chunk,c){got+=chunk.byteLength;paint();c.enqueue(chunk);}})).pipeTo(writable,{preventClose:true});
   if(total&&got!==total)throw Error(text.cut);
   await writable.close();writable=null;done=true;
  }else{
   const blob=save?await save(made.id):null;
   if(!blob)throw Error('파일을 받지 못했어요.');
   saveBlob(blob,name);done=true;
  }
  return true;
 }catch(e){
  if(writable){try{await writable.abort();}catch{}}
  // 고를 때 비워 만든 빈 파일만 지워요(쓰던 내용은 abort 로 버려져 원래 파일은 비어 있어요). 비어 있지 않으면 남겨요.
  if(handle&&!done){try{if((await handle.getFile()).size===0)await handle.remove?.();}catch{}}
  throw korean(e)?e:Error(text.cut);
 }
}
