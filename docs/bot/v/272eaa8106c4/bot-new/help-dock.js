// 메뉴를 바꿔도 같은 버튼과 질문 창을 유지해요. 실제 질문 자료는 처음 누를 때 불러와요.
const hints={
 home:'처음이라면 챗봇에서 ‘첫 방송 준비’를 선택해 보세요.',
 bot:'설정을 바꾸기 전에 켜짐 상태와 미리보기를 확인하세요.',
 fun:'놀이를 찾으려면 이름을 검색하거나 전체 놀이를 열어 보세요.',
 pets:'청취자는 채팅에 !아이디 로 키우기 아이디를 만들어요.',
 album:'편지 주소를 복사해 방송 공지에 넣어 보세요.',
 crowd:'이름이 같은 청취자는 청취자 번호로 구분해요.',
 records:'다른 방송을 보려면 방송 요약에서 날짜를 골라요.',
 prefs:'설정 찾기에 바꾸고 싶은 기능을 입력해 보세요.'
};
export function installHelpDock(open){
 const dock=document.createElement('div');
 dock.id='bot-help-dock';
 dock.innerHTML='<span class="helpHint"></span><button type="button" aria-haspopup="dialog" aria-expanded="false" aria-label="챗봇 · 사용법 물어보기"><img alt="" src="/bot/mascot/peek-happy.webp">챗봇</button>';
 const launch=dock.querySelector('button'),hint=dock.firstChild;
 document.body.append(dock);
 launch.onclick=()=>open();
 const stack=[];
 const slot=document.createElement('slot');slot.name='bot-guide-dock';
 const restore=new MutationObserver(()=>{
  if(!dock.isConnected||dock.slot&&!slot.isConnected)sync();
 });
 function place(e){
  if(e.target.localName!=='dialog')return;
  const at=stack.indexOf(e.target);
  if(at>=0)stack.splice(at,1);
  if(e.target.matches(':modal'))stack.push(e.target);
  sync();
 }
 function sync(){
  // 닫자마자 DOM에서 빠진 확인 창에는 close가 전달되지 않을 수 있어요.
  for(let i=stack.length-1;i>=0;i--)if(!stack[i].isConnected||!stack[i].matches(':modal'))stack.splice(i,1);
  const parent=stack.at(-1);
  const host=parent?.getRootNode().host;
  const target=host||parent||document.body;
  if(dock.parentNode===target&&(!host||slot.parentNode===parent)&&(!parent||dock.matches(':popover-open')))return;
  restore.disconnect();
  const focus=document.activeElement;
  if(dock.matches(':popover-open'))dock.hidePopover();
  slot.remove();dock.removeAttribute('slot');dock.removeAttribute('popover');
  if(host){parent.append(slot);dock.slot=slot.name;}
  target.append(dock);
  if(parent){
   dock.popover='manual';dock.showPopover();
   restore.observe(parent,{childList:true});
   if(host)restore.observe(host.shadowRoot,{childList:true,subtree:true});
   restore.observe(document.body,{childList:true,subtree:true});
  }
  if(dock.contains(focus))focus.focus({preventScroll:true});
 }
 // 검색과 첫 설정은 별도의 열린 Shadow DOM에 있어요.
 const watched=new WeakSet();
 function watch(root){
  if(!root||watched.has(root))return;
  watched.add(root);
  for(const type of ['toggle','close'])root.addEventListener(type,place,true);
  for(const el of root.querySelectorAll('dialog:modal'))place({target:el});
 }
 watch(document);
 // 청취자 카드처럼 나중에 붙는 패널도 열리자마자 연결해요.
 new MutationObserver(records=>{
  for(const record of records)for(const el of record.addedNodes)watch(el.shadowRoot);
 }).observe(document.body,{childList:true});
 for(const el of document.querySelectorAll('#bot-heading,#bot-rail,#bot-drawer,#content > *'))watch(el.shadowRoot);
 for(const type of ['click','input','submit','keydown'])dock.addEventListener(type,e=>e.stopPropagation());
 return {dock,launch,update(group){
  const text=hints[group]||hints.home;
  if(hint.textContent!==text)hint.textContent=text;
  for(const el of document.querySelectorAll('#content > *'))watch(el.shadowRoot);
 },expanded(on,focus=false){
  dock.classList.toggle('asking',on);
  launch.setAttribute('aria-expanded',String(on));
  if(focus&&!on)launch.focus({preventScroll:true});
 }};
}
