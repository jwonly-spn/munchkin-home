// 다른 PC로 옮기기(2026-12-23): 이 PC의 기록과 설정을 이사 파일 하나로 만들고, 새 PC에서 그 파일을 받아요.
//  여는 곳: 설정 → 데이터와 백업 → 기록 옮기기(mumu-import.js) · 처음 안내 첫 장면의 [다른 PC에서 쓰던 기록이 있어요](guide/bbang.js).
//  저장하는 일은 ../move-file.js, 기록을 바꾸는 일은 엔진(src/bot/backups.mjs)이 해요. 엔진은 바꾸기 전에 지금 기록을 저절로 백업해요.
import {api} from '../bbang/api.js';
import {$,dialog,errorText,esc,notify} from '../bbang/ui/common.js';
import {saveMove,MOVE_SIZE} from '../move-file.js';

const BOT='/api/bot/';
const TEXT={
 making:'이사 파일을 만들고 있어요.\n다 될 때까지 앱을 끄지 마세요.',
 saving:p=>`이사 파일을 저장하고 있어요(${p}%).\n다 될 때까지 앱을 끄지 마세요.`,
 cut:'이사 파일을 다 저장하지 못했어요.\n저장할 곳의 빈 공간을 보고 다시 눌러 주세요.',
 done:'이사 파일을 만들었어요.',
 fresh:'아직 옮길 기록이 없어요.',
 live:'방송 중에는 기록을 바꿀 수 없어요.\n방송이 끝난 뒤에 다시 눌러 주세요.',
 wrong:'먼치킨 이사 파일이 아니에요.\n쓰던 PC에서 [이사 파일 만들기]로 만든 파일을 골라 주세요.',
 big:'이사 파일이 너무 커요. 4GB까지 받을 수 있어요.',
 off:'연결이 끊겨 하지 못했어요. 잠깐 뒤 다시 눌러 주세요.'
};
function style(doc=document){
 if(doc.getElementById('movePcStyle'))return;
 const link=doc.createElement('link');
 link.id='movePcStyle';link.rel='stylesheet';link.href=new URL('./move-pc.css',import.meta.url).href;
 doc.head.append(link);
}
const num=n=>Number(n||0).toLocaleString('ko-KR');
const day=at=>new Date(at).toLocaleString('ko-KR',{year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'});
const status=()=>api(BOT+'status');
const onAir=s=>!!(s.running||s.starting||s.stopping);
// 화면 설정(옷 · 단축키 등)은 이 창에 있어서, 만들기 전에 엔진에 올리고 받은 뒤에는 엔진 것을 불러와요
const flush=()=>import('../ui-preferences.js').then(m=>m.flushPreferences());

async function send(route,options){
 let r;
 try{r=await fetch(BOT+route,{method:'POST',...options});}catch{throw Error(TEXT.off);}
 if(r.ok)return r;
 const said=(await r.json().catch(()=>null))?.error;
 throw Error(typeof said==='string'&&/[가-힣]/.test(said)?said:TEXT.off);
}
const open=id=>send('backups/export-file',{headers:{'Content-Type':'application/json'},body:JSON.stringify({id})});

// 만드는 동안 설정을 다시 그려도(방송이 켜지는 등) 진행 글이 이어지게 여기에 적어 둬요
let making=false,taking=false,progress='',paint=()=>{};
const note=text=>{progress=text;paint();};
export async function makeMove(){
 if(making)return false;
 making=true;
 try{
  // 저장할 곳 고르기는 누른 바로 뒤에만 열려서 다른 일보다 먼저 해요
  const done=await saveMove({text:TEXT,note,open,save:async id=>(await open(id)).blob(),create:async()=>{
   const s=await status();
   if(s.imported===false)throw Error(TEXT.fresh);
   await flush();
   return api(BOT+'backups/create',{move:true,...onAir(s)&&{live:true}});
  }});
  if(done)notify(TEXT.done);
  return done;
 }catch(e){notify(errorText(e.message));return false;}
 finally{making=false;note('');}
}

const pick=()=>new Promise(done=>{
 const input=document.createElement('input');input.type='file';input.accept='.munchkin,.json,application/json';input.hidden=true;input.dataset.movePick='';
 const end=file=>{input.remove();done(file);};
 input.onchange=()=>end(input.files[0]);input.addEventListener('cancel',()=>end(null));
 document.body.append(input);input.click();
});

/** 이사 파일 가져오기. 바꾸기까지 끝나면 true. first: 아직 쓴 적 없는 새 PC(지금 기록이 바뀐다는 글이 필요 없어요) · say: 안 된 까닭을 보일 자리 */
export async function takeMove({first=false,say=notify}={}){
 if(taking)return false;
 taking=true;style();
 let box=null;
 try{
  const file=await pick();
  if(!file)return false;
  if(onAir(await status()))throw Error(TEXT.live);
  if(file.size>MOVE_SIZE)throw Error(TEXT.big);
  box=dialog('이사 파일 가져오기','<section aria-live="polite"><p>파일을 확인하고 있어요.</p></section><p role="status"></p>','moveDialog movePc');
  const body=$('section',box),said=$('[role=status]',box);
  let busy=false,closed=false;
  const gone=new Promise(done=>box.addEventListener('close',()=>{closed=true;done(false);},{once:true}));
  // 기록을 바꾸는 동안에는 닫히지 않아요
  box.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
  let got;
  try{got=await (await send('backups/import-file',{headers:{'Content-Type':'application/octet-stream'},body:file})).json();}
  catch(e){throw /먼치킨 전체 백업 파일을 선택|형식 오류/.test(e.message)?Error(TEXT.wrong):e;}
  if(closed)return false;
  const {id,preview:p}=got;
  body.innerHTML=`<p class="movePcDay">${esc(day(p.createdAt))}에 만든 파일이에요.</p>
   <dl class="movePcSum"><div><dt>청취자</dt><dd>${num(Math.max(Number(p.activityUsers)||0,Number(p.users)||0))}명</dd></div><div><dt>통장 합</dt><dd>${num(p.balance)}스푼</dd></div></dl>
   <p>${first?'이 PC에서 이 기록을 이어서 써요.':'<b>지금 이 PC의 기록과 설정이 이 파일의 것으로 바뀌어요.</b><br>지금 기록은 바꾸기 전에 저절로 백업해 둬요.'}</p>
   <p class="movePcTip">가져온 뒤에는 쓰던 PC의 먼치킨을 켜지 마세요.<br>키우기.com을 쓰셨다면 먼치킨 챗봇에 <span>“PC 옮겼어요”</span>라고 알려 주세요.</p>
   <div class="buttons row"><button type="button" class="soft" data-pc="no">취소</button><button type="button" class="primary" data-pc="yes">${first?'이 기록으로 시작':'이 기록으로 바꾸기'}</button></div>`;
  const yes=$('[data-pc=yes]',box);yes.focus();
  $('[data-pc=no]',box).onclick=()=>{if(!busy)box.close();};
  const turned=new Promise(done=>{yes.onclick=async()=>{
   if(busy)return;
   busy=true;box.inert=true;said.textContent='기록을 바꾸고 있어요.\n다 될 때까지 앱을 끄지 마세요.';
   try{
    if(onAir(await status()))throw Error(TEXT.live);
    await api(BOT+'backups/restore',{id,fingerprint:p.fingerprint});
    done(true);
   }catch(e){said.textContent=errorText(e.message);}
   finally{busy=false;box.inert=false;}
  };});
  const ok=await Promise.race([turned,gone]);
  if(ok&&box.open)box.close();
  return ok;
 }catch(e){if(box?.open)box.close();say(errorText(e.message));return false;}
 finally{taking=false;}
}
/** 바꾼 기록으로 화면을 새로 그려요. 화면 설정도 파일의 것으로 바꿔요(ui-preferences.js 가 받은 뒤 스스로 새로 열어요). */
export async function reopen(){try{await flush();}catch{}location.reload();}

const LINE='<div class="between sRow movePcRow"><div class="grow"><b>다른 PC로 옮기기</b><small data-pc-note>이 PC의 기록과 설정을 파일 하나로 옮겨요.</small></div><div class="row"><button type="button" class="soft" data-pc="make">이사 파일 만들기</button><button type="button" class="soft" data-pc="take">이사 파일 가져오기</button></div></div>';
/** 설정 화면의 '다른 PC로 옮기기' 줄 */
export function mountPc({root,active}){
 style();root.innerHTML=LINE;
 const line=$('[data-pc-note]',root),first=line.textContent,make=$('[data-pc=make]',root),take=$('[data-pc=take]',root);
 paint=()=>{line.textContent=progress||first;make.disabled=take.disabled=making||taking;};
 paint();
 root.onclick=async event=>{
  const op=event.target.closest('[data-pc]')?.dataset.pc;if(!op||!active())return;
  const work=op==='make'?makeMove():takeMove();
  paint();
  const got=await work;
  paint();
  if(op==='take'&&got)await reopen();
 };
}
