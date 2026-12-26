// LIVE 종료 요약·청취자 화면과 BOT 통장이 같은 후보와 선택을 보여 준다.
const clock=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'});
const description=g=>(g.nickname|| (g.source==='bot'?'BOT':'LIVE')+' 청취자 (이름 확인 필요)')+' · '+g.count.toLocaleString('ko-KR')+'스푼 · '+clock.format(g.at);
export function giftReviewRow(doc,g,choose,report){
 const make=(tag,cls,text='')=>{
  const el=doc.createElement(tag);el.className=cls;el.textContent=text;return el;
 };
 const row=make('div','gift-decision toolbar'),info=make('div','gift-info');
 const title=make('div','gift-title');
 title.append(make('span','gift-flag','확인 대기'),make('b','',description(g)));
 const line=make('div','gift-similar');
 const options=g.creditBlocked?[]:g.similar||[];
 let candidate=options[0]?.receipt;
 line.append(make('span','',g.creditBlocked?'같은 사건 번호로 이미 적립했어요.':'비슷한 적립 기록'));
 if(options.length>1){
  const select=make('select','');
  select.setAttribute('aria-label','비슷한 적립 기록');
  options.forEach((x,i)=>{
   const o=make('option','',description(x)+'  ('+(i+1)+'/'+options.length+')');
   o.value=x.receipt;select.append(o);
  });
  select.onchange=()=>{candidate=select.value;};
  line.append(select);
 }else if(!g.creditBlocked)line.append(make('span','',options.length?description(options[0]):'없음'));
 info.append(title,line);
 const told=g.creditBlocked||g.botStarted||(g.combo>1||g.twin)&&g.prior?.length; // 까닭이 아래에 따로 나오는 것
 if(!told)info.append(make('div','gift-similar gift-reason',g.combo>1?'콤보 후원은 수가 맞는지 한 번 확인하고 넣어요.':g.byHand?'이 청취자에게 같은 수량을 직접 넣어 주신 기록이 있어요. 같은 후원인지 봐 주세요.':options.length?'비슷한 적립 기록이 있어요. 같은 후원인지 봐 주세요.':'저절로 넣어도 되는지 확실하지 않아 멈춰 뒀어요.'));
 if(g.botStarted)info.append(make('div','gift-similar gift-reason','봇으로 시작한 방송이라 한 번 확인하고 넣어요.'));
 // 무무 콤보 후원: 낱개×콤보와 바로 앞 후원을 보여 줘, 앞 후원까지 더해져 다시 온 수인지 DJ 가 알아보게 한다.
 if(g.combo>1)title.append(make('b','gift-combo',(g.count/g.combo).toLocaleString('ko-KR')+'스푼 × 콤보 '+g.combo));
 if(g.combo>1||g.twin){
  const prior=make('div','gift-similar gift-prior');
  prior.append(make('span','','바로 앞 후원'),make('span','',g.prior?.length?g.prior.map(x=>x.count.toLocaleString('ko-KR')+'스푼'+(x.combo>1?' (콤보 '+x.combo+')':'')+' · '+clock.format(x.at)+' · '+(x.paid?'적립함':'적립 전')).join(' / '):'없음'));
  if(g.prior?.length)prior.append(make('span','',g.twin?'같은 때에 하나 더 왔어요. 정말 두 번 보냈는지 봐 주세요.':'앞 후원까지 더해진 수일 수 있어요. 스푼 화면의 수와 견줘 주세요.'));
  info.append(prior);
 }
 const actions=make('div','gift-actions');
 for(const duplicate of [false,true]){
  const button=make('button','btn sm'+(duplicate?'':' primary'),duplicate?'이미 적립된 거예요':'새 후원이에요 · 적립');
  button.type='button';
  if(!duplicate&&g.creditBlocked){
   button.textContent='이미 적립됨';button.disabled=true;actions.append(button);continue;
  }
  button.onclick=async()=>{
   const controls=row.querySelectorAll('button:enabled,select:enabled');
   for(const c of controls)c.disabled=true;
   try{await choose(duplicate,candidate,button);}
   catch(error){report(error.message);}
   finally{for(const c of controls)c.disabled=false;}
  };
  actions.append(button);
 }
 row.append(info,actions);
 return row;
}

// 같은 닉네임만으로 합치지 않는다. 묶음 안에서도 영수증 선택과 적립은 한 건씩 한다.
const expanded=new Set();
export function giftReviewList(doc,rows,choose,report){
 const groups=new Map();
 for(const g of rows){
  const key=g.listener?JSON.stringify([g.source,g.liveId,g.listener,g.count]):g.receipt;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(g);
 }
 for(const key of expanded)if(!groups.has(key))expanded.delete(key);
 const render=g=>giftReviewRow(doc,g,(duplicate,candidate)=>choose(g,duplicate,candidate),report);
 return Array.from(groups,([key,items])=>{
  const first=items[0];
  if(items.length===1)return render(first);
  const group=doc.createElement('details'),title=doc.createElement('summary');
  group.className='gift-group';
  title.textContent=(first.nickname||'청취자')+' · '+first.count.toLocaleString('ko-KR')+'스푼씩 · 확인 대기 '+items.length+'건';
  group.append(title);
  const show=()=>{
   if(group.open){
    expanded.add(key);
    if(group.childElementCount===1)group.append(...items.map(render));
   }else expanded.delete(key);
  };
  group.open=expanded.has(key);
  group.ontoggle=show;
  if(group.open)show();
  return group;
 });
}
