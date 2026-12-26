// 로그인한 방송 계정의 파일 선택·미리 보기·되돌리기. 파일 안의 문구는 텍스트로만 표시한다.
export function transferUI({node,click,modal,api,current,done,alertUser}){
 const count=(n,unit='')=>n.toLocaleString('ko-KR')+unit;
 const time=value=>value?new Date(value).toLocaleString('ko-KR',{year:'numeric',month:'long',day:'numeric',
  hour:'numeric',minute:'2-digit',timeZone:'Asia/Seoul'}):'기록 없음';
 const who=()=>current().accountId;
 const send=(id,action,data={})=>{
  if(!id||id!==who())throw Error('연결한 계정을 다시 확인해 주세요.');
  return api('/api/live-transfer?account='+id+'&action='+action,{method:'POST',
   ...(action==='preview'?{headers:{'Content-Type':'application/octet-stream'},body:data}:{body:JSON.stringify(data)})});
 };
 function panel(title,wide=false){
  const m=modal(title),dlg=m.body.parentElement;
  dlg.classList.add('transfer');if(wide)dlg.classList.add('compare-files');
  return {...m,dlg};
 }
 function intro(m,title,desc,art='mascot/peek-happy.webp'){
  const row=node('div','row nowrap transfer-note'),copy=node('div','fill'),img=node('img');
  img.src=art;img.alt='';copy.append(node('h3','',title),node('p','',desc));row.append(copy,img);m.body.append(row);
 }
 function table(m,cols,rows){
  const grid=node('div','copy-grid');
  for(const v of cols)grid.append(node('b','mut',v));
  for(const [label,a,b] of rows){
   const first=node('span','',a),last=node('span',a!==b?'accent':'',b);
   first.title=a;last.title=b;grid.append(node('b','',label),first,last);
  }
  m.body.append(grid);
 }
 function settings(a,b){
  return [['첫 입장',a.first,b.first],['후원 감사',a.thank,b.thank],
   ['내 명령어',count(a.commands,'개'),count(b.commands,'개')],
   ['소리 · 게임 설정',count(a.audio,'개')+' · '+count(a.games,'개'),count(b.audio,'개')+' · '+count(b.games,'개')]];
 }
 function metrics(a,b){
  return [['통장 잔액',count(a.balance,'스푼'),count(b.balance,'스푼')],
   ['룰렛권 · 키우기',count(a.tickets,'장')+' · '+count(a.progress,'명'),count(b.tickets,'장')+' · '+count(b.progress,'명')],
   ['통장 거래 · 보상 영수증',count(a.transactions,'건')+' · '+count(a.receipts,'건'),count(b.transactions,'건')+' · '+count(b.receipts,'건')]];
 }
 function pending(m,list){
  if(!list?.length)return;
  const box=node('details','pending'),label=node('summary','accent','확인 필요 '+count(list.length,'명')+'　·　연결하지 않은 기록 보기');
  box.append(label,node('small','','고유닉을 확인할 수 없거나 연결이 겹쳐 따로 보관해요. 닉네임만 같아도 잔액은 옮기지 않아요.'));
  for(const row of list){
   const line=node('div','between');
   line.append(node('span','',(row.nickname||'청취자')+'　@'+row.tag),node('b','',count(row.balance,'스푼')));
   box.append(line);
  }
  m.body.append(box);
 }
 function choices(m,items,value,change){
  const bar=node('div','copy-options');
  for(const [key,title,desc] of items){
   const button=node('button');button.dataset.choice=key;button.ariaPressed=String(key===value);
   button.append(node('b','',title),node('small','',desc));click(button,()=>change(key));bar.append(button);
  }
  m.body.append(bar);
 }
 function actions(m){
  const bar=node('div','row transfer-actions');m.body.append(bar);
  return (label,fn,primary=false)=>{
   const b=node('button','btn'+(primary?' primary':''),label);
   click(b,async()=>{b.disabled=true;try{await fn();}finally{b.disabled=false;}});
   bar.append(b);return b;
  };
 }
 function pick(){
  const id=who(),m=panel('BOT 기록 가져오기');
  intro(m,'먼치킨 BOT에서 만든 백업을 골라 주세요.','BOT이 없는 PC에서도 가져올 수 있어요.');
  const file=node('input');file.type='file';file.accept='.munchkin,.json';file.hidden=true;
  const hint=node('small','copy-hint','PC 옮기기용 .munchkin 파일과 예전 JSON 파일을 읽을 수 있어요.');
  const choose=m.button('백업 파일 선택',()=>file.click(),true);
  m.body.append(file,hint,node('div','line'),node('small','','로그인 정보와 BOT 연결값은 가져오지 않아요. LIVE의 장치, 배경, 창 배치는 그대로 유지돼요.'));
  file.onchange=async()=>{
   const item=file.files[0];if(!item)return;
   choose.disabled=true;hint.textContent='파일과 기록 주인을 확인하고 있어요…';
   try{
    const a=await send(id,'preview',item);
    if(m.dlg.open)preview(id,a);
    else if(id===who())await send(id,'cancel',{ticket:a.ticket});
   }catch(e){hint.textContent=e.message;hint.classList.add('accent');choose.disabled=false;file.value='';}
  };
 }
 function preview(id,a){
  const {info:i,before,after,prior,ticket}=a;
  const m=panel('BOT 기록 가져오기',true),ok=i.status==='match';
  let scope='settings',source=a.hasLive?null:'bot',committed=false;
  m.dlg.addEventListener('close',()=>{if(!committed&&who()===id)void send(id,'cancel',{ticket}).catch(()=>{});});
  if(!ok){
   intro(m,'기록 주인 확인이 필요해요.',i.status==='different'?'연결한 스푼 계정과 백업의 DJ 번호가 달라요.':'이 백업에는 확인된 DJ 번호가 없어요.');
   m.body.append(node('p','','백업을 만든 날　'+time(i.createdAt)),node('p','',i.status==='different'?'백업의 DJ 계정으로 스푼에 연결하고 다시 열어 주세요.':'BOT에서 기록 주인을 먼저 확인한 뒤 새 백업을 만들어 주세요.'));
   const button=actions(m);button('닫기',m.close);button('다른 파일 선택',pick,true);return;
  }
  if(prior?.scope==='settings'){
   scope='records';
   intro(m,'설정은 이미 가져왔어요.','이 백업에서 청취자와 통장 기록까지 가져올 수 있어요.');
  }else if(prior){
   intro(m,'이미 확인한 백업이에요.',time(prior.at)+'에 '+(prior.scope==='settings'?'설정만':'설정과 기록을')+' 가져왔어요. 한 번 더 적용하지 않아요.');
   table(m,['기록','현재 LIVE','당시 적용 결과'],metrics(before,prior.stats));
   const button=actions(m);button('닫기',m.close);button('백업과 복구',review,true);return;
  }
  const meta=node('div','copy-meta');
  for(const [name,value] of [['만든 날',time(i.createdAt)],['기록 주인',current().name+' · 확인됨'],
   ['청취자',count(i.people,'명')+(i.pending?' + 확인 필요 '+count(i.pending,'명'):'')],['마지막 방송',time(i.last)],
   ['통장',count(i.users,'개')+' · '+count(i.balance,'스푼')],['후원 영수증',count(i.gifts,'건')]]){
   const item=node('div');item.append(node('small','',name),node('b','',value));meta.append(item);
  }
  m.body.append(meta);
  const render=()=>{
   while(meta.nextSibling)meta.nextSibling.remove();
   if(!prior)choices(m,[['settings','설정만','문구, 명령어, 소리와 게임 설정'],['records','기록까지','청취자, 통장, 룰렛권, 게임 진행과 영수증']],scope,k=>{scope=k;render();});
   if(scope==='settings'){
    table(m,['가져올 설정','현재 LIVE','BOT 백업'],settings(before,after));
    m.body.append(node('small','','현재 통장과 청취자 기록은 그대로 써요. 소리와 게임 설정은 사본에 보관해요.'));
    if(!current().plus&&after.commands>10)m.body.append(node('small','','명령어는 모두 보관하고 무료 이용 중에는 앞 10개만 답해요.'));
   }else{
    table(m,['사용할 기록','현재 LIVE','연결 가능한 BOT 기록'],metrics(before,after));
    pending(m,a.pending);
    if(a.hasLive)choices(m,[['live','LIVE 기록 사용','BOT 기록은 별도 사본에 보관'],['bot','BOT 기록 사용','지금 LIVE 기록은 별도 사본에 보관']],source,k=>{source=k;render();});
    m.body.append(node('small','','설정도 함께 가져와요. 두 통장의 잔액은 더하지 않아요.'));
   }
   const button=actions(m);button('다른 파일 선택',pick);
   const apply=button(scope==='settings'?'설정 가져오기':'선택한 기록 적용',async()=>{
    const r=await send(id,'apply',{scope,source,ticket});committed=true;
    m.close();done(r.view,r.result.duplicate?'이미 가져온 백업이에요.':'가져온 설정을 사용 중이에요.');
   },true);
   apply.disabled=scope==='records'&&!source;
  };
  render();
 }
 async function review(position){
  const id=who(),data=await send(id,'review',{position:Number.isInteger(position)?position:undefined});
  if(who()!==id)return;
  const m=panel('백업과 복구',true),last=data.history[data.position];
  if(!last){intro(m,'가져온 기록이 아직 없어요.','기록을 가져오면 이전 상태를 여기에 보관해요.');m.button('BOT 기록 가져오기',pick,true);return;}
  if(data.history.length>1){
   const select=node('select','field copy-history');select.ariaLabel='백업 시점';
   for(let i=data.history.length-1;i>=0;i--){
    const row=data.history[i],kind=row.scope==='restore'?'사본 전환':row.scope==='settings'?'설정 가져오기':'기록 가져오기';
    const item=node('option','',time(row.at)+'　·　'+kind+'　#'+(i+1));
    item.value=String(i);item.selected=i===data.position;select.append(item);
   }
   select.onchange=()=>review(Number(select.value)).catch(e=>{select.value=String(data.position);alertUser(e.message);});
   m.body.append(select);
  }
  intro(m,(data.position===data.history.length-1?'마지막 변경　':'선택한 시점　')+time(last.at),'설정이나 잔액이 달라졌는지 확인해 주세요. 지금 기록도 별도 사본으로 남겨요.');
  table(m,['기록','변경 직후','현재 LIVE'],[...settings(last.stats,data.current),...metrics(last.stats,data.current)]);
  pending(m,data.pending);
  const button=actions(m);
  if(data.retainedStats)button('보관한 BOT 기록 보기',()=>confirm('retained',data.retainedStats));
  button('이전 사본 보기',()=>confirm('backup',data.prior),true);
  function confirm(source,next){
   const retained=source==='retained';
   const sub=panel(retained?'보관한 BOT 기록 사용':'가져오기 전으로 되돌리기',true);
   intro(sub,retained?'보관 중인 BOT 기록으로 바꿀까요?':time(last.at)+' 직전으로 되돌릴까요?',
    !retained&&!data.priorSetup?'처음 설정을 선택하는 화면으로 돌아가요.':'현재 사본의 새 거래는 바꾼 사본에 더하지 않아요.');
   table(sub,['기록','현재 LIVE',retained?'보관한 BOT 기록':'이전 LIVE 사본'],[...settings(data.current,next),...metrics(data.current,next)]);
   const buttons=actions(sub);buttons('이전',()=>review(data.position));
   buttons(retained?'이 기록 사용':'되돌리기',async()=>{
    const r=await send(id,'restore',{stamp:data.stamp,source,position:data.position});sub.close();done(r.view,'선택한 사본으로 바꿨어요.');
   },true);
  }
 }
 function handoff(){
  const {owner,error,connected}=current();
  const m=panel('자동 답장 상태'),bot=owner==='bot',waiting=owner==='checking';
  const status=bot?'중복 답장을 막고 있어요':waiting?'담당 확인 중':owner==='off'?'자동 답장이 꺼져 있어요':'LIVE 봇이 답하고 있어요';
  intro(m,status,bot||waiting?'송출과 직접 채팅은 계속할 수 있어요.':'현재 방송에서 새로 들어오는 소식부터 처리해요.','feel/art/cat-wave.webp');
  if(error)m.body.append(node('small','accent',error));
  if(bot)m.body.append(node('p','','다른 곳에서 처리한 채팅과 후원에는 다시 답하거나 적립하지 않아요.'));
  const button=actions(m);button('봇 반응 · 명령어',current().reactions);
  if(!connected)button('다시 잇기',async()=>{await current().connect();m.close();});
  button('다시 확인',async()=>{await current().check();if(m.dlg.open)handoff();},true);
 }
 return {pick,review,handoff};
}
