export function setupLiveGames({api}) {
  // 2026-10-09: studio-layout 이 먼저 화면을 짜면 도구 줄이 .chat-panel 밖으로 옮겨져 panel 안에서 못 찾고 TypeError 가 났다
  // (그러면 app.js 의 나머지 — 캐치마인드·박제·업데이트 설정 — 가 실행되지 않음). 문서 전체에서 찾고, 없으면 채팅 칸 맨 앞에 둔다.
  const panel=document.querySelector('.chat-panel'),toolbar=document.querySelector('.chat-toolbar');
  const tray=document.createElement('div');tray.className='game-tray';tray.hidden=true;
  if(toolbar)toolbar.after(tray);else if(panel)panel.prepend(tray);else document.body.append(tray);
  const dialog=document.createElement('dialog');dialog.className='studio-dialog game-dialog';dialog.setAttribute('aria-label','럭키박스·퀴즈');document.body.append(dialog);
  let snapshot=null,selected=null,reading=false,busy=false,renderKey='';
  const label=item=>item.kind==='quiz'?'퀴즈':'럭키박스';
  // 큰 알림 카드(2026-10-25 사용자 "럭키박스나 퀴즈 들어왔을 때 여는 버튼을 사람들이 잘 못 찾더라 — 잘 보이게"): 열어야 하거나 답을 골라야 하는 것이 오면
  // DJ 채팅 칸 맨 위(시청 화면과 겹치지 않는 자리)에 크게 띄운다. [열기] 한 번이면 바로 열고 고르는 창을 보인다. [나중에]는 그 건만 접는다(아래 줄 단추는 그대로).
  const alertBox=document.createElement('div');alertBox.className='game-alert';alertBox.setAttribute('role','alert');alertBox.hidden=true;
  const later=new Set(),needs=item=>item.phase==='received'||item.phase==='accepted';
  const icon=item=>item.kind==='quiz'?'❓':'🎁';
  function placeAlert(){
    const chat=document.querySelector('.chat-panel'),host=chat&&chat.offsetParent!==null?chat:tray.parentElement||document.body;
    if(alertBox.parentElement!==host)host.prepend(alertBox);
  }
  function openItem(item,accept){
    selected=item.id;details();if(!dialog.open)dialog.showModal();
    if(accept&&item.phase==='received')void act(item,'accept');
  }
  function paintAlert(items){
    const item=[...items].reverse().find(i=>needs(i)&&!later.has(i.id+':'+i.phase));
    if(!item){alertBox.hidden=true;alertBox.replaceChildren();return;}
    placeAlert();alertBox.hidden=false;alertBox.dataset.kind=item.kind==='quiz'?'quiz':'lucky';
    const mark=node('span',icon(item));mark.className='ga-icon';mark.setAttribute('aria-hidden','true');
    const text=node('div','');text.className='ga-text';
    text.append(node('strong',item.phase==='received'?`${label(item)}가 왔어요!`:`${label(item)}: 하나를 골라 주세요`),node('span',`${item.nickname} · ${item.amount??'미확인'} 스푼${item.phase==='accepted'&&item.expirationTime!==null?` · 마감 ${new Date(item.expirationTime).toLocaleTimeString('ko-KR')}`:''}`));
    const go=node('button',item.phase==='received'?'열기':'답 고르기');go.type='button';go.className='primary ga-open';go.disabled=!snapshot?.ready||busy;go.onclick=()=>openItem(item,true);
    const no=node('button','나중에');no.type='button';no.className='secondary small ga-later';no.onclick=()=>{later.add(item.id+':'+item.phase);paintAlert(snapshot?.items||[]);};
    alertBox.replaceChildren(mark,text,go,no);
  }
  const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el;};
  const button=(text,fn)=>{const el=node('button',text);el.className='small secondary';el.onclick=fn;return el;};
  function details(){
    const item=snapshot?.items.find(i=>i.id===selected);
    if(!item){if(dialog.open)dialog.close();return;}
    const h=node('h2',label(item));const close=button('닫기',()=>dialog.close());
    const head=node('div','');head.className='section-heading';head.append(h,close);
    dialog.replaceChildren(head,node('p',`${item.nickname} · ${item.amount??'미확인'} 스푼`));
    if(item.message)dialog.append(node('p',item.message));
    if(item.phase==='received')dialog.append(button('열기',()=>act(item,'accept')));
    else if(item.phase==='accepted'){
      if(item.expirationTime!==null)dialog.append(node('p',`응답 마감 ${new Date(item.expirationTime).toLocaleTimeString('ko-KR')}`));
      if(!item.choices?.length)dialog.append(node('p','선택 정보를 확인하지 못했어요. 스푼 화면을 확인해 주세요.'));
      for(const [index,choice] of (item.choices||[]).entries()){
        const b=button(choice,()=>act(item,'select',index));b.disabled=!snapshot.ready||busy||(item.expirationTime!==null&&Date.now()>=item.expirationTime);dialog.append(b);
      }
    }else if(item.phase==='result')dialog.append(node('p',`결과: ${item.isSuccess===true?'성공':item.isSuccess===false?'아쉬워요':'확인 필요'} · 받은 스푼 ${item.executionAmount??'미확인'}`));
    else dialog.append(node('p',item.error||'스푼에서 처리 결과를 기다리고 있어요.'));
    if(!snapshot.ready)dialog.append(node('p','방송 연결을 확인해 주세요.'));
  }
  function render(){
    const signature=JSON.stringify(snapshot);
    if(signature!==renderKey){
      renderKey=signature;tray.replaceChildren();
      const items=snapshot?.items||[];tray.hidden=!items.length;
      for(const item of items){const b=button(`${icon(item)} ${label(item)} · ${item.nickname}${item.phase==='result'?' · 결과':needs(item)?(item.phase==='received'?' · 열기':' · 답 고르기'):''}`,()=>openItem(item,false));if(needs(item)){b.classList.remove('secondary');b.classList.add('primary','game-need');}tray.append(b);}
      paintAlert(items);
      if(dialog.open)details();
    }
    if(dialog.open)for(const b of dialog.querySelectorAll('button')){
      // Selection is checked again on the server; expiry never chooses automatically.
      const item=snapshot?.items.find(i=>i.id===selected);
      if(item?.phase==='accepted'&&item.expirationTime!==null&&Date.now()>=item.expirationTime&&b.textContent!=='닫기')b.disabled=true;
    }
  }
  async function act(item,action,selectedNumber){
    if(busy||!snapshot?.ready)return;busy=true;
    for(const b of dialog.querySelectorAll('button'))if(b.textContent!=='닫기')b.disabled=true;
    const request={token:snapshot.token,liveId:snapshot.liveId,donationId:item.id,action,...(action==='select'?{selectedNumber}:{})};
    try{snapshot=await api('/api/live-games/action',{method:'POST',body:JSON.stringify(request)});}
    catch(error){document.getElementById('chatFeedback').textContent=`${label(item)} 처리 확인 실패: ${error.message}`;}
    finally{busy=false;renderKey='';await poll();render();}
  }
  async function poll(){if(reading||busy)return;reading=true;try{snapshot=await api('/api/live-games');render();}catch{if(snapshot){snapshot={...snapshot,ready:false};render();}}finally{reading=false;}}
  // 창이 작업 표시줄로 내려가 있으면 5초에 한 번만(묶음 9 — 화면에 보일 것만 묻는 길이라 다시 띄우면 1초 안에 따라온다. 누르는 일은 이 확인과 따로 바로 간다)
  let hiddenTick=0;
  setInterval(()=>{if((()=>{try{return document.visibilityState==='hidden'||globalThis.window?.studioWindow?.windowHidden?.()===true;}catch{return false;}})()&&++hiddenTick%5)return;hiddenTick=0;void poll();},1000);void poll();
}
