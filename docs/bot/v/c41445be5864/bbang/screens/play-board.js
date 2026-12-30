import {ask,esc,notify} from '../ui/common.js';
import {FONT_LABEL,loadImage,renderBoard,fileName} from '../../firstboard-draw.js';
import {runAlbumJob,runBackgroundJob} from '../../firstboard-agent.js';
import {api} from '../api.js';
import {makeSeason,phoneBoard} from './stage/firstboard-make.js';

// 1회 작업 수신부터 그림 반환까지 같은 방송인지 확인해요.
let running=false,last=0;
export async function checkBoard(ctx){
 const account=ctx.bot.accountId,room=ctx.bot.liveId||0;
 if(running||!account||!ctx.bot.settings||!ctx.connected||Date.now()-last<2000)return;
 last=Date.now();running=true;
 const call=(path,data)=>{
  if(!ctx.connected||ctx.bot.accountId!==account||(ctx.bot.liveId||0)!==room)throw Error('방송이 바뀌었어요.');
  return api('/api/bot/'+path+(path.includes('?')?'&':'?')+'dj='+account+'&room='+room,data);
 };
 try{
  const answer=await call('f/firstboard/job');
  if(answer?.job)await runBackgroundJob(call,{answer,tall:(b,f)=>phoneBoard(call,b,f)});
  if(answer?.album)await runAlbumJob(call,answer.album);
  // 새로 나온 스푼 카테고리의 박제판. 못 만들면 엔진이 1분 뒤 다시 내줘요.
  if(answer?.make)await makeSeason(call,answer.make).catch(()=>{});
 }catch(e){if(ctx.bot.accountId===account&&ctx.connected&&ctx.state.broadcast.state==='streaming'&&e.message.includes('그림'))notify(e.message);}
 finally{running=false;}
}

export async function editBoard({b,f,fills,input,button,check,panel,done}){
 const {data}=await f('art?id='+encodeURIComponent(b.id)),image=await loadImage(data);
 const rows=structuredClone(b.slots),st=b.style,fonts={...FONT_LABEL};
 if(!fonts[st.font])fonts[st.font]=st.font.slice(4);
 function row(s,i){
  const pct=k=>Number((s[k]*100).toFixed(3));
  return '<details data-slot="'+i+'"><summary>'+(i+1)+'번 칸 · '+esc(fills[s.id]?.name||'빈 칸')+'</summary><div class="pFields">'+
   input('amount'+i,'수량',s.amount??'','number')+check('heart'+i,'하찌로 받기',s.unit==='heart')+input('sticker'+i,'스티커 이름',s.sticker||'')+
   ['x','y','w','h'].map((k,j)=>input(k+i,['왼쪽','위','너비','높이'][j]+' (%)',pct(k),'number')).join('')+
   button('drop-'+i,'칸 빼기')+'</div></details>';
 }
 const box=panel('박제판 꾸미기','<div data-picture></div>'+input('title','판 이름',b.title)+'<div class="pFields">'+
  input('color','글자색',st.color,'color')+input('stroke','테두리 색',st.stroke,'color')+input('strokeW','테두리 두께',st.strokeW,'number')+
  check('bold','굵은 글씨',st.bold)+'<label class="pField">글꼴<select name="font">'+Object.entries(fonts).map(([k,t])=>'<option value="'+esc(k)+'" '+(st.font===k?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label></div>'+
  '<div data-rows>'+rows.map(row).join('')+'</div>'+button('add','칸 추가')+button('download','그림 저장')+button('save','판 저장'),async(k,v,y,d)=>{
    if(k==='add'){
     const s={x:.1,y:.4,w:.8,h:.12};
     d.querySelector('[data-rows]').insertAdjacentHTML('beforeend',row(s,rows.push(s)-1));
     d.querySelector('[data-slot]:last-child').open=true;return preview();
    }
    if(k.startsWith('drop-')){
     const i=k.slice(5);
     if(fills[rows[i].id]&&!await ask('채워진 칸을 뺄까요?','판 저장을 누르면 이 칸의 이름도 사라져요.','빼기'))return;
     d.querySelector('[data-slot="'+i+'"]').remove();return preview();
    }
    const board=read();
    if(k==='download'){
     const canvas=await renderBoard({board,image,fills});
     const a=document.createElement('a');a.href=canvas.toDataURL();a.download=fileName(board.title);a.click();return;
    }
    await f('save',{board});await done(d);
  });
 const get=k=>box.querySelector('[name="'+k+'"]');
 const val=k=>get(k).value;
 function read(){
  const slots=[...box.querySelectorAll('[data-slot]')].map(el=>{
   const i=el.dataset.slot;
   return {...rows[i],amount:val('amount'+i)||null,unit:get('heart'+i).checked?'heart':'spoon',sticker:val('sticker'+i),
    ...Object.fromEntries(['x','y','w','h'].map(k=>[k,Number(val(k+i))/100]))};
  });
  return {...b,title:val('title'),slots,style:{...st,font:val('font'),bold:get('bold').checked,color:val('color'),stroke:val('stroke'),strokeW:Number(val('strokeW'))}};
 }
 let seq=0;
 async function preview(){
  const id=++seq,board=read();
  if(board.slots.some(s=>s.w<=0||s.h<=0||s.w>1||s.h>1))return;
  const canvas=await renderBoard({image,board,fills,maxSide:850,guide:true});
  if(id!==seq||!box.open)return;
  canvas.style.cssText='display:block;max-width:100%;max-height:32vh;margin:auto';
  box.querySelector('[data-picture]').replaceChildren(canvas);
 }
 box.oninput=()=>void preview().catch(e=>{box.querySelector('[role=alert]').textContent=e.message;});
 await preview();
}
