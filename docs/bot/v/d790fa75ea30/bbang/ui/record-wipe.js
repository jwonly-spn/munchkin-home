// 청취자 기록 초기화 창(2026-12-29 DJ 요청): 고르기 → 지워지는 것 · 남는 것 확인 → 한 번 더 확인.
//  여는 곳: 봇·무무 설정 → 데이터와 백업 → 청취자 기록 초기화 · 먼치킨 모바일 [전체] → 설정. 지우는 일은 엔진(src/bot/record-reset.mjs)이 해요.
import {$,dialog,errorText,esc,notify} from './common.js';

export const WIPE_NAME='청취자 기록 초기화';
export const WIPE_NOTE='통장과 룰렛만 남기거나, 모두 지울 수 있어요.';
const num=n=>Number(n||0).toLocaleString('ko-KR');
const css=`.wipeBox{width:min(560px,calc(100vw - 32px));max-height:calc(100dvh - 48px);overflow:auto}
.wipeBox .wipePick{display:grid;gap:4px;width:100%;height:auto;min-height:72px;margin-top:10px;padding:14px 16px;text-align:left;justify-items:start;justify-content:start;white-space:normal;border-radius:var(--r-l)}
.wipeBox .wipePick b{font-size:16px;font-weight:650}.wipeBox small{color:var(--sub);font-size:14px;line-height:1.55}
.wipeBox h3{margin:18px 0 6px;font-size:15px;font-weight:650}.wipeBox ul{margin:0;padding-left:20px;line-height:1.65;font-size:15px}
.wipeBox .wipeGone li::marker{color:var(--negative)}.wipeBox .wipeTell{margin:16px 0 0;padding:12px 14px;border-radius:var(--r-m);background:var(--weak);line-height:1.6;white-space:pre-line}
.wipeBox .buttons{margin-top:18px;gap:8px;justify-content:flex-end;flex-wrap:wrap}.wipeBox .buttons button{min-height:44px}
.wipeBox [role=status]{margin:12px 0 0;white-space:pre-line;line-height:1.6}.wipeBox [role=status]:empty{display:none}
@media(max-width:560px){.wipeBox .buttons button{flex:1 1 40%}}`;
function style(){if($('#recordWipeStyle'))return;const s=document.createElement('style');s.id='recordWipeStyle';s.textContent=css;document.head.append(s);}
const items=rows=>`<ul>${rows.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>`;
const when=at=>new Date(at).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'numeric',minute:'2-digit'});
const TELL={
 pc:'지우기 전에 지금 기록을 저절로 백업해요.\n이 창에서 되돌릴 수 있어요.\n저장된 채팅과 후원 글은 되돌릴 수 없어요.\n먼치킨 모바일이나 다른 PC와 이어 쓰면 그쪽 기록도 같이 지워져요.',
 studio:'지우기 전에 지금 기록을 저절로 백업해요.\n이 창에서 되돌릴 수 있어요.\n지난 방송 기록과 저장된 채팅, 후원 글은 되돌릴 수 없어요.\n먼치킨 모바일이나 다른 PC와 이어 쓰면 그쪽 기록도 같이 지워져요.\n먼치킨 봇 프로그램의 기록은 그대로예요.',
 studioAll:'\n봇에서 다시 가져오면 그 기록이 들어와요.',
 phone:'초기화하면 되돌릴 수 없어요.\n이 계정으로 이어 쓰는 PC의 기록도 같이 지워져요.'
};
/** load() → {text,counts,seen,undo?} · send({kind,confirm,seen,who}) → {ok} · undo(id) 되돌리기(PC만) · phone 휴대폰 · done() 끝난 뒤 */
export async function openWipe({load,send,undo=null,phone=false,done=()=>location.reload()}){
 style();
 const box=dialog(WIPE_NAME,'<section aria-live="polite"><p>기록을 확인하고 있어요.</p></section><p role="status"></p>','wipeBox'),body=$('section',box),said=$('[role=status]',box);
 let info,busy=false;
 const live=()=>box.open;
 box.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 const hold=(on,text='')=>{busy=on;box.inert=on;said.textContent=text;};
 const buttons=(...rows)=>`<div class="buttons row">${rows.map(([op,text,look])=>`<button type="button" class="${look}" data-wipe="${op}">${text}</button>`).join('')}</div>`;
 const on=(op,fn)=>{const b=$(`[data-wipe=${op}]`,body);if(b)b.onclick=()=>{if(!busy)fn();};return b;};
 async function read(){
  try{info=await load();if(live())pick();}
  catch(e){if(live()){body.innerHTML=buttons(['again','다시 불러오기','soft']);on('again',()=>{said.textContent='';void read();});said.textContent=errorText(e.message);}}
 }
 function pick(){
  const c=info.counts;said.textContent='';
  body.innerHTML=`<p>지금 청취자 ${num(Math.max(c.activity,c.people))}명의 기록이 있어요.\n어떻게 지울지 골라 주세요.</p>`.replace('\n','<br>')+
   `<button type="button" class="soft wipePick" data-wipe="game"><b>${esc(info.text.game.title)}</b><small>통장 ${num(c.spoons)}스푼, ${num(c.points)}포인트와 룰렛권 · 보관함은 그대로 둬요.</small></button>`+
   `<button type="button" class="soft wipePick" data-wipe="all"><b>${esc(info.text.all.title)}</b><small>통장과 룰렛까지 모두 지워요.<br>DJ 설정과 봇 매니저만 남아요.</small></button>`+
   (undo&&info.undo?`<div class="wipeTell">${esc(when(info.undo.at))}에 초기화했어요.<br>초기화하기 전 기록으로 되돌릴 수 있어요.${buttons(['undo','되돌리기','soft'])}</div>`:'');
  on('game',()=>check('game'));on('all',()=>check('all'));on('undo',askUndo);
 }
 function check(kind){
  const t=info.text[kind],c=info.counts;said.textContent='';
  body.innerHTML=`<p><b>${esc(t.title)}</b></p><h3>지워지는 것</h3><div class="wipeGone">${items(t.wipe)}</div><h3>남는 것</h3>${items(t.keep)}
   <p class="wipeTell">${esc(phone?TELL.phone:info.studio?TELL.studio+(kind==='all'?TELL.studioAll:''):TELL.pc)}</p>${buttons(['back','뒤로','soft'],['next','초기화','danger'])}`;
  box.scrollTop=0;on('back',pick);
  on('next',()=>{
   body.innerHTML=`<p><b>정말 초기화할까요?</b></p><p>${kind==='all'?`통장 ${num(c.spoons)}스푼과 ${num(c.points)}포인트, 룰렛까지 모두 지워요.`:'통장과 룰렛만 남기고 청취자 기록을 지워요.'}</p>${phone?'<p>되돌릴 수 없어요.</p>':''}${buttons(['no','취소','soft'],['yes','지우고 초기화','danger'])}`;
   box.scrollTop=0;on('no',()=>box.close());$('[data-wipe=no]',body).focus();on('yes',()=>void run(kind));
  });
 }
 async function settled(){
  for(let i=0;i<40;i++){
   let now=null;try{now=await load();}catch{}
   if(now&&!now.busy)return now.who===info.who&&now.seen!==info.seen;   // 그 사이 다른 회원으로 바뀌었으면 그 회원의 초기화 때로 성공이라고 하지 않는다
   await new Promise(r=>setTimeout(r,3000));
  }
  return false;
 }
 async function run(kind){
  hold(true,'초기화하고 있어요.\n다 될 때까지 앱을 끄지 마세요.');
  try{
   try{await send({kind,confirm:'초기화',seen:info.seen,who:info.who});}
   catch(e){
    // 답을 잃었을 수 있다: 하던 일이 끝나기를 기다려, 정말 지워졌는지 보고 말한다
    if(e.code&&e.code!=='network')throw e;
    if(await settled()!==true)throw e;
   }
   hold(false);finish(kind==='all'?'모든 청취자 기록을 초기화했어요.':'통장과 룰렛만 남기고 초기화했어요.');
  }catch(e){hold(false,errorText(e.message));if(live()){body.innerHTML=buttons(['again','다시 확인하기','soft']);on('again',()=>{said.textContent='';void read();});}}
 }
 function finish(text){
  if(!live()){notify(text);return done();}
  body.innerHTML=`<p><b>${esc(text)}</b></p>${buttons(['ok','확인','primary'])}`;on('ok',()=>box.close()).focus();
  box.addEventListener('close',()=>done(),{once:true});
 }
 function askUndo(){
  body.innerHTML=`<p><b>초기화하기 전 기록으로 되돌릴까요?</b></p><p>초기화한 뒤에 새로 쌓인 기록은 빠져요.<br>빠진 기록은 백업에 남아요.</p>${buttons(['no','취소','soft'],['yes','되돌리기','primary'])}`;
  on('no',pick);on('yes',async()=>{
   hold(true,'기록을 되돌리고 있어요.\n다 될 때까지 앱을 끄지 마세요.');
   try{await undo(info.undo.id);hold(false);finish('초기화하기 전 기록으로 되돌렸어요.');}catch(e){hold(false,errorText(e.message));}
  });
 }
 void read();
 return box;
}
