import {confirmAction,askName} from './dialogs.js';
export function setupChatTools({api,getState,sendQuickMessage}) {
  const input=document.getElementById('chatInput'), feedback=document.getElementById('chatFeedback');
  const quick=document.createElement('details');quick.className='quick-messages';
  const title=document.createElement('summary');title.textContent='⚡';title.title='퀵메시지 · 문구를 누르면 바로 전송';title.setAttribute('aria-label','퀵메시지 · 바로 전송');
  const list=document.createElement('div');list.className='quick-list';
  const save=document.createElement('button');save.className='small secondary';save.textContent='현재 입력 문구 저장';
  const edit=document.createElement('button');edit.className='small secondary';edit.textContent='편집';
  let editing=false,key='',items=[],quickBusy=false,lastQuick='',lastQuickAt=0;
  const storageKey=()=>`studio.quick.${getState()?.bridge?.account?.id??'local'}`;
  function read(){key=storageKey();try{const raw=JSON.parse(localStorage.getItem(key)||'[]');items=Array.isArray(raw)?raw.filter(v=>typeof v==='string'&&v.trim()&&v.length<=200).slice(0,20):[];}catch{items=[];}render();}
  function persist(next){try{localStorage.setItem(key,JSON.stringify(next));items=next;render();}catch{feedback.textContent='문구를 저장하지 못했어요. 저장 공간을 확인해 주세요.';}}
  function render(){list.replaceChildren();items.forEach((text,index)=>{
    const ownerKey=key;
    const button=document.createElement('button');button.className='small secondary';button.textContent=text.length>18?text.slice(0,18)+'…':text;button.title=editing?text:`바로 전송: ${text}`;
    button.onclick=async()=>{
      if(ownerKey!==storageKey()||ownerKey!==key){read();return;}
      if(editing){const next=await askName('문구 수정 · 빈칸으로 확인하면 지웁니다.',text);if(next===null||ownerKey!==storageKey()||ownerKey!==key)return;if(next.length>200){feedback.textContent='문구는 200자까지 저장할 수 있어요.';return;}persist(items.flatMap((v,i)=>i===index?next.trim()?[next]:[]:[v]));}
      else{
        if(quickBusy||(lastQuick===text&&Date.now()-lastQuickAt<1000))return;
        quickBusy=true;lastQuick=text;lastQuickAt=Date.now();
        for(const b of list.querySelectorAll('button'))b.disabled=true;
        try{if(await sendQuickMessage(text))quick.open=false;}
        finally{quickBusy=false;for(const b of list.querySelectorAll('button'))b.disabled=false;input.focus();}
      }
    };list.append(button);
  });edit.textContent=editing?'편집 완료':'편집';}
  save.onclick=()=>{if(key!==storageKey())read();const text=input.value.trim();if(!text){feedback.textContent='채팅 입력창에 저장할 문구를 먼저 적어 주세요.';return;}if(items.length>=20){feedback.textContent='문구는 20개까지 저장할 수 있어요.';return;}if(!items.includes(text))persist([...items,text]);};
  edit.onclick=()=>{editing=!editing;render();};const popup=document.createElement('div');popup.className='quick-popup';popup.append(list,save,edit);quick.append(title,popup);input.before(quick);
  window.addEventListener('storage',event=>{if(event.key===key)read();});read();
  const freeze=document.createElement('button');freeze.className='small secondary';freeze.textContent='채팅 얼리기';freeze.disabled=true;
  document.getElementById('chatReconnect').before(freeze);
  let summary=null,busy=false,reading=false;
  async function refresh(){if(key!==storageKey())read();if(reading||busy)return;if(getState()?.broadcast?.state!=='streaming'){summary=null;freeze.disabled=true;freeze.textContent='채팅 얼리기';return;}reading=true;try{summary=await api('/api/live-dashboard?kind=summary');freeze.disabled=typeof summary.frozen!=='boolean';freeze.textContent=summary.frozen?'❄ 얼리기 해제':'채팅 얼리기';freeze.title=freeze.disabled?'스푼에서 얼리기 상태를 확인하지 못했어요.':'';}catch{freeze.disabled=true;}finally{reading=false;}}
  freeze.onclick=async()=>{if(busy||!summary)return;const target=summary;if(!await confirmAction(target.frozen?'청취자가 다시 채팅할 수 있도록 해제할까요?':'청취자 채팅을 얼릴까요?'))return;busy=true;freeze.disabled=true;try{await api('/api/live-action',{method:'POST',body:JSON.stringify({token:target.token,liveId:target.liveId,action:'freeze',freeze:!target.frozen,requestId:crypto.randomUUID()})});feedback.textContent=target.frozen?'채팅 얼리기를 풀었어요.':'채팅을 얼렸어요.';}catch(error){feedback.textContent=error.message;}finally{busy=false;void refresh();}};
  setInterval(refresh,4000);void refresh();
}
