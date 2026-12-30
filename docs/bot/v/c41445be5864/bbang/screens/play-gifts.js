// 전해 줄 선물: DJ가 직접 전해 줘야 하는 선물('직접 쓰기')을 한곳에서 봐요.
// 엔진의 한 목록(rewards/custom)을 그대로 읽고, 놀이 목록과 방송 화면이 같은 단추를 써요.
import {ico} from '../icons.js';
import {dialog,esc,notify} from '../ui/common.js';
import {pressing} from '../ui/pressing.js';

// 봇에서 넘어온 줄에는 까닭이 없을 수 있어요. 그때는 번호 앞 글자로 놀이를 알아봐요.
const from={chosung:'초성퀴즈',updown:'업다운',rps:'가위바위보',catchmind:'캐치마인드',auction:'경매',lucky:'추첨',pinball:'핀볼 룰렛',ox:'OX 서바이벌',pick:'뽑기판',team:'팀 대항전',gauge:'하트 게이지'};
export const whereOf=r=>r.reason||from[/^reward:([a-z]+)/.exec(r.id)?.[1]]||'먼치킨 봇';
export function whenOf(at,now=Date.now()){
 if(!(at>0))return '';
 const d=new Date(at),day=n=>new Date(n).setHours(0,0,0,0),gap=Math.round((day(now)-day(at))/864e5);
 return (gap===0?'오늘':gap===1?'어제':`${d.getMonth()+1}월 ${d.getDate()}일`)+' '+d.toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'});
}
/** 아직 안 전한 것만, 오래 기다린 것부터. 새로 온 줄은 맨 아래라 누르던 줄이 밀리지 않아요. */
export const waiting=rows=>(rows||[]).filter(r=>r&&r.done!==true).sort((a,b)=>(a.at||0)-(b.at||0));
export const giftRow=r=>`<li><div><b>${esc(r.nickname||'이름 없음')}</b><strong>${esc(r.text)}</strong><small>${esc([whereOf(r),whenOf(r.at)].filter(Boolean).join(' · '))}</small></div><button type="button" class="soft" data-gift="${esc(r.id)}">전해 줬어요</button></li>`;

/** call(path,body) · active(): 이 화면이 아직 살아 있나 · put(button): 단추를 화면에 놓기 */
export function mountGifts({call,active,put}){
 let rows=[],given=[],box=null,seq=0,busy=false,readAt=0,dead=false;
 const button=document.createElement('button');
 button.type='button';button.className='giftCall';button.hidden=true;
 button.onclick=()=>{open();void refresh(true);};
 put(button);
 const alive=()=>!dead&&active();
 function paint(){
  button.hidden=!rows.length;
  const html=`${ico('Gift')}<span>전해 줄 선물</span> <b>${rows.length}</b>`;
  if(button.last!==html&&!pressing(button))button.innerHTML=button.last=html;
  if(!box)return;
  const body=box.querySelector('.giftBody'),last=given.at(-1);
  const list=(rows.length?`<ol>${rows.map(giftRow).join('')}</ol>`:'<p>다 전해 줬어요</p>')
   +(last?`<div class="giftUndo"><span>${esc(last.nickname)} · ${esc(last.text)}</span><button type="button" class="plain" data-undo>되돌리기</button></div>`:'');
  if(body.last===list||pressing(body))return;
  const top=body.querySelector('ol')?.scrollTop||0,focus=body.contains(document.activeElement);
  body.innerHTML=body.last=list;
  const ol=body.querySelector('ol');if(ol)ol.scrollTop=top;
  if(focus)(body.querySelector('[data-gift]')||body.querySelector('[data-undo]'))?.focus({preventScroll:true});
 }
 async function refresh(now=false){
  if(busy||!alive()||!now&&Date.now()-readAt<2500)return;
  readAt=Date.now();const id=++seq;
  try{const r=await call('rewards/custom');if(alive()&&id===seq){rows=waiting(r?.rows);paint();}}
  catch{} // 못 읽으면 보던 목록을 그대로 두고 다음 차례에 다시 읽어요.
 }
 async function mark(row,done){
  if(busy||!row||!alive())return;
  busy=true;seq++;
  try{
   const r=await call('rewards/custom',{id:row.id,done});
   if(!alive())return;
   if(done)given.push(row);else given=given.filter(x=>x.id!==row.id);
   rows=waiting(r.rows);paint();
  }catch(e){if(alive())notify(e.message);}
  finally{busy=false;}
 }
 function open(){
  if(box)return;
  given=[];
  box=dialog('전해 줄 선물','<div class="giftBody"></div>','giftBox');
  box.addEventListener('close',()=>{box=null;},{once:true});
  box.addEventListener('click',e=>{
   if(e.detail>1)return; // 두 번 누르면 올라온 다음 줄까지 눌리지 않게 해요.
   const hit=e.target.closest('[data-gift]');
   if(hit)void mark(rows.find(r=>r.id===hit.dataset.gift),true);
   else if(e.target.closest('[data-undo]'))void mark(given.at(-1),false);
  });
  paint();
 }
 return {refresh:()=>void refresh(),dispose(){dead=true;box?.close();button.remove();}};
}
