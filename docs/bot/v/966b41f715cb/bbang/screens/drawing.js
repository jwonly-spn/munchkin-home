import {api} from '../api.js';
import {$,dialog,esc,notify} from '../ui/common.js';
import {createCatchBoard} from '../../catch-board.js';

const path=ctx=>'/api/bot/play-catch?dj='+ctx.bot.accountId+'&room='+ctx.state.broadcast.liveId;
const action=(ctx,action,input)=>api(path(ctx),{action,liveId:ctx.state.broadcast.liveId,...input});
const drawings=new WeakMap();

function keyboard(board){
  const canvas=board.canvas;
  canvas.tabIndex=0;canvas.setAttribute('aria-label','그림판 · 방향키로 이동, 스페이스로 그리기 시작과 끝');
  let x=.5,y=.5,drawing=false;
  function pointer(type){
    const rect=canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type,{pointerId:999,pointerType:'pen',clientX:rect.left+rect.width*x,clientY:rect.top+rect.height*y}));
  }
  canvas.onfocus=()=>pointer('pointermove');
  canvas.onblur=()=>{if(drawing)pointer('pointerup');drawing=false;};
  canvas.onkeydown=e=>{
    if(e.code==='Space'){
      if(!e.repeat){drawing=!drawing;pointer(drawing?'pointerdown':'pointerup');}
    }else if(e.key.startsWith('Arrow')){
      const step=e.shiftKey?.005:.025,clamp=v=>Math.min(1,Math.max(0,v));
      x=clamp(x+step*((e.key==='ArrowRight')-(e.key==='ArrowLeft')));
      y=clamp(y+step*((e.key==='ArrowDown')-(e.key==='ArrowUp')));
      pointer('pointermove');
    }else return;
    e.preventDefault();
  };
}

export function openDrawing(ctx){
  if(!ctx.current().bot.plus)return notify('캐치마인드가 잠겨 있어요.');
  const box=dialog('캐치마인드',`<div class="drawBody"><div class="s3stack">
    <label class="pref">정답<input maxlength="30" id="drawAnswer"></label>
    <label class="pref">힌트<input maxlength="40" id="drawHint"></label>
    <small role="alert"></small><button class="primary" id="drawStart" disabled>시작하기</button>
    <button class="soft" hidden id="drawStop">끝내기</button></div></div>`,'drawDialog');
  const board=createCatchBoard(),start=$('#drawStart',box),stop=$('#drawStop',box),note=$('[role=alert]',box);
  const valid=()=>ctx.active()&&box.open;
  $('.drawBody',box).prepend(board.el);keyboard(board);
  box.onkeydown=e=>{if(board.keydown(e))e.preventDefault();};
  box.onkeyup=board.keyup;
  box.addEventListener('close',()=>board.cancel(),{once:true});
  function status({round,error}){
    if(!valid())return;
    stop.hidden=!round;start.disabled=!!round;
    note.textContent=error||(round?.winner?round.winner.nickname+' 정답 · '+round.answer:round?'진행 중':'');
  }
  api(path(ctx)).then(status).catch(e=>{if(valid())note.textContent=e.message;});
  stop.onclick=async()=>{
    stop.disabled=true;
    try{status(await action(ctx,'stop'));}
    catch(e){note.textContent=e.message;}
    finally{stop.disabled=false;}
  };
  start.onclick=async()=>{
    if(start.disabled||!valid())return;
    const answer=$('#drawAnswer',box).value.trim(),hint=$('#drawHint',box).value.trim();
    if(!answer||!board.canvas.getContext('2d').getImageData(0,0,board.canvas.width,board.canvas.height).data.some(value=>value!==255)){note.textContent='그림과 정답을 확인해 주세요.';return;}
    start.disabled=true;
    const preview=board.canvas.toDataURL('image/png');
    const image=preview.slice(preview.indexOf(',')+1);
    try{
      const state=await action(ctx,'start',{answer,hint,image});
      if(!ctx.active())return;
      drawings.set(ctx.root,{preview});
      box.close();showRound(ctx,state);
    }catch(e){if(valid()){note.textContent=e.message;start.disabled=false;}}
  };
}

function showRound(ctx,{round,error}){
  if(!ctx.active())return;
  const card=$('#drawRound',ctx.root);
  if(!card)return;
  card.hidden=!round;
  if(!round){
    delete card.dataset.key;drawings.delete(ctx.root);
    if(error&&card.dataset.error!==error)notify(error);
    card.dataset.error=error||'';return;
  }
  const d=drawings.get(ctx.root);
  if(card.dataset.key!==String(round.startedAt)){
    $('[data-tab="0"]',ctx.root).click();
    delete card.dataset.error;
    card.dataset.key=String(round.startedAt);
    card.innerHTML=`<div class="between"><h3>캐치마인드</h3><small>진행 중</small></div>
      <p role="status"></p>${d?`<img alt="출제한 그림" src="${d.preview}">`:''}
      <div class="row"><button class="primary">힌트</button><button class="soft">끝내기</button></div>`;
    $('.primary',card).onclick=()=>dialog('힌트','<p>'+esc(round.hint||round.answerLength+'글자')+'</p>');
    $('.soft',card).onclick=async e=>{
      const b=e.currentTarget;b.disabled=true;
      try{showRound(ctx,await action(ctx,'stop'));}
      catch(e){if(ctx.active())notify(e.message);}
      finally{b.disabled=false;}
    };
  }
  $('p',card).textContent=round.winner?round.winner.nickname+' 정답 · '+round.answer:'무엇을 그리고 있을까요?';
}
export function watchDrawing(ctx){
  $('#game',ctx.root).insertAdjacentHTML('afterend','<div id="drawRound" hidden></div>');
  let busy=false,lastError='';
  return async()=>{
    if(busy||!ctx.current().bot.plus||!ctx.current().connected||ctx.current().state.broadcast.state!=='streaming')return;
    busy=true;
    const before=drawings.get(ctx.root);
    try{const state=await api(path(ctx));lastError='';if(before===drawings.get(ctx.root))showRound(ctx,state);}
    catch(e){if(ctx.active()&&before&&lastError!==e.message)notify(e.message);lastError=e.message;}
    finally{busy=false;}
  };
}
