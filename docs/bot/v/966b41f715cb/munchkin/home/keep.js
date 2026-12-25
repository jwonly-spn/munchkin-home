// 먼치킨 봇의 '저장한 방송 설정'과 '되돌리기'(2026-12-23). 무무의 ui/bundles.js 와 같은 창 · 같은 차례예요.
//  봇은 소리 장치 · 배경 · 마이크가 없어서 봇과 놀이 설정만 담아요. 저장은 모두 엔진이 해요(기록 폴더에 남고 백업에 들어가요).
//  저장 · 불러오기: /api/bot/contents(놀이의 설정 묶음과 같은 것) · 되돌리기: /api/live-bot/history
import {$,ask,dialog,esc,notify,toggle} from '/bot/v/966b41f715cb/bbang/ui/common.js';
import {api} from '/bot/v/966b41f715cb/bbang/api.js';

export function mountKeep({root,id,changed,room=()=>0}){
  // 엔진은 지금 방송 번호가 다르면 받지 않아요. 휴대폰 화면은 방송 중에도 이 창을 열어서, 누를 때의 번호를 보내요.
  const where=()=>'/api/bot/contents?dj='+encodeURIComponent(id)+'&room='+(room()||0);
  const read=()=>api(where()),send=body=>api(where(),body);
  // 한 창에서 한 번에 한 가지만. 안 되면 까닭을 말하고 창은 그대로 둬요.
  const once=box=>{let busy=false;return async(b,task)=>{
    if(busy)return;busy=true;if(b)b.disabled=true;
    try{await task();}catch(e){notify(e.message);}finally{busy=false;if(b?.isConnected)b.disabled=false;}
  };};
  async function packs(){
    const list=(await read()).profiles;
    const box=dialog('저장한 방송 설정','<p>인사와 답, 놀이 설정을 함께 저장하고 한 번에 불러와요. 통장과 청취자 기록은 바뀌지 않아요.</p>'+
      list.map(p=>`<div class="easeItem"><b>${esc(p.name)}${p.active?'<small>지금 쓰고 있어요</small>':''}</b>${p.active?'':`<button class="soft" data-load="${esc(p.id)}">불러오기</button><button class="plain" aria-label="${esc(p.name)} 지우기" data-forget="${esc(p.id)}">빼기</button>`}</div>`).join('')+
      `<details ${list.length?'':'open'}><summary>지금 설정 저장</summary><label>이름<input maxlength="20" placeholder="예) 밤 음악 방송"></label><div class="buttons row"><button id="savePack" class="primary">저장</button></div></details>`,'easeBox');
    const input=$('input',box),run=once(box),find=key=>list.find(p=>p.id===key);
    box.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.load)void run(b,async()=>{
        const p=find(b.dataset.load);
        if(!await ask(p.name+' 설정을 불러올까요?','인사와 답, 놀이 설정이 저장한 때로 바뀌어요.\n지금 설정은 쓰던 이름에 저장해 둬요.','불러오기'))return;
        await send({action:'switch',id:p.id});box.close();changed();notify(p.name+' 설정을 불러왔어요.');
      });
      else if(b.dataset.forget)void run(b,async()=>{
        const p=find(b.dataset.forget);
        if(!await ask(p.name+' 설정을 뺄까요?','저장해 둔 이 설정이 지워져요. 지금 쓰는 설정은 그대로예요.','빼기','취소',true))return;
        await send({action:'delete',id:p.id});box.close();await packs();
      });
      else if(b.id==='savePack')void run(b,async()=>{
        const name=input.value.trim();if(!name){input.focus();throw Error('이름을 적어 주세요.');}
        const old=list.find(p=>p.name===name);
        if(old?.active)throw Error('지금 쓰고 있는 이름이에요. 바꾼 설정은 저절로 이 이름에 남아요.');
        if(old){
          if(!await ask('같은 이름에 저장할까요?',name+'에 있던 설정이 지금 설정으로 바뀌어요.','저장'))return;
          await send({action:'delete',id:old.id});
        }
        await send({action:'create',name});box.close();notify(name+' 설정을 저장했어요.');
      });
    };
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('#savePack',box).click();}};
  }
  async function history(){
    const data=await api('/api/live-bot/history');
    const box=dialog('설정 변경 이력','<p>인사와 답, 놀이 설정의 최근 변경 30개를 보관해요. 통장과 청취자 기록은 되돌리지 않아요.</p>'+toggle('mkKeepOn','변경 이력 남기기',data.on)+
      (data.rows.map(r=>`<div class="easeItem"><span>${esc(r.fields.join(' · '))}<small>${new Date(r.at).toLocaleString('ko-KR')}</small></span><button class="soft" data-undo="${esc(r.id)}">되돌리기</button></div>`).join('')||'<p>아직 바꾼 설정이 없어요.</p>'),'easeBox');
    const run=once(box);
    $('#mkKeepOn',box).onchange=e=>{const on=e.target.checked;void run(null,async()=>{try{await api('/api/live-bot/history',{accountId:id,on});}catch(error){e.target.checked=!on;throw error;}});};
    box.onclick=e=>{
      const b=e.target.closest('[data-undo]');if(!b)return;
      void run(b,async()=>{
        const row=data.rows.find(r=>r.id===b.dataset.undo);
        if(!await ask('이렇게 되돌릴까요?',row.lines.join('\n'),'되돌리기'))return;
        await api('/api/live-bot/history',{accountId:id,undo:row.id});box.close();changed();notify('설정을 되돌렸어요.');
      });
    };
  }
  const open=task=>()=>{void task().catch(e=>notify(e.message));};
  $('#pack',root).onclick=open(packs);$('#easeHistory',root).onclick=open(history);
}
