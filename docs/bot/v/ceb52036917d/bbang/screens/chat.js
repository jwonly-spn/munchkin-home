import {has} from '../look-name.js';
import {enabledGuard} from '../ui/guard.js';
import {currentMode} from '../ui/pc-performance.js';
import {motion} from '../ui/motion.js';
import {api} from '../api.js';
import {ico} from '../icons.js';
import {$,dialog,esc,notify} from '../ui/common.js';
import {enterKey} from '../../calm-ui.js';
import {badgesHtml,openPerson,personLookup,photoError,photoHtml} from './chat-person.js';
import {calmBatch,chatRoom,chatTone,entrants,highlighter,loadChatPrefs,noteHtml,TONE_TAGS} from '../ui/chat-ease.js';
import {entryLookup,showReactions} from '../ui/chat-panels.js';
import {chatAudience} from './chat-audience.js';
import {chatSettings} from '../ui/chat-settings.js';

// 먼치킨 봇의 채팅 줄 모양. 봇일 때만 읽어요.
const munchkin=has.air?null:await import('/bot/v/ceb52036917d/munchkin/home/chat.js');
const time=new Intl.DateTimeFormat('ko-KR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const filters=['전체 채팅','채팅만','후원','봇','입장','좋아요'];
const FAST_MS=300;
const category=r=>r.automatic?3:['spoon','paid-heart'].includes(r.kind)?2:r.kind==='enter'?4:r.kind==='like'?5:1;

export function chat(ctx,hooks={}) {
  const liveId=ctx.state.broadcast.liveId, account=ctx.state.bridge.account?.id;
  const host=$('#chat');
  // 시안 B(2026-12-22 지원 님 "채팅창에 답하기랑 읽음은 필요 없어" · "리액션 빼고 청취자 목록 넣어"):
  //  머리 [찾기] [채팅 설정] · 탭 [모든 채팅] [보관한 채팅 N] [청취자 N] · 채팅 줄은 오른쪽 끝 작은 보관 그림 하나만.
  //  ‘채팅 구분’(전체·채팅만·후원…)은 [찾기]를 누르면 검색 칸 옆에 같이 나와요.
  host.innerHTML=`<div class="between chatHead"><div class="chatTitle"><h2>실시간 채팅</h2>
    <label class="field grow row" hidden><input id="query" type="search" placeholder="채팅 검색" aria-label="채팅 검색"></label>
    <select id="filter" aria-label="채팅 구분">${filters.map(f=>'<option>'+f+'</option>').join('')}</select>
    <small id="chatStatus" role="status"></small></div>
    <div class="row chatHeadTools"><button id="searchChat" aria-label="채팅 찾기" aria-expanded="false">${ico('Search')}<span>찾기</span></button>
    <button id="chatOptions" aria-label="채팅 설정">${ico('Settings')}<span>채팅 설정</span></button></div></div>
    <div class="chatTools row" role="tablist" aria-label="채팅 칸">
      <button id="chatAll" role="tab" aria-selected="true">모든 채팅</button>
      <button id="chatSaved" role="tab" aria-selected="false" aria-label="보관한 채팅"></button>
      <button id="chatPeople" role="tab" aria-selected="false">${ico('Users')}청취자 <span class="n"></span></button>
    </div>
    <div id="log" role="log" tabindex="0" aria-label="채팅 내역"></div>
    <section id="chatSavedPane" class="chatPane" hidden aria-label="보관한 채팅"></section>
    <section id="chatPeoplePane" class="chatPane" hidden aria-label="청취자"></section>
    <button id="jump" class="soft" hidden>새 채팅 <span></span> ${ico('ArrowDown')}</button>
    <small id="sendStatus" role="status"></small>
    <div id="quickLines" hidden></div>
    <div class="row compose field"><button id="chatQuick" class="icon" title="자주 쓰는 채팅" aria-label="자주 쓰는 채팅" aria-expanded="false">${ico('MessageCircle')}</button><input id="msg" class="grow" maxlength="200" placeholder="메시지를 입력해 주세요" aria-label="채팅 입력" autocomplete="off">
    <button id="send" aria-label="보내기" disabled>${ico('SendHorizontal')}<span>보내기</span></button></div>`;
  const log=$('#log'),msg=$('#msg'),send=$('#send'),query=$('#query'),filter=$('#filter'),jump=$('#jump');
  const status=$('#chatStatus'),result=$('#sendStatus');
  const room=chatRoom(account,liveId),saved=$('#chatSaved'),allTab=$('#chatAll'),peopleTab=$('#chatPeople');
  const savedPane=$('#chatSavedPane'),peoplePane=$('#chatPeoplePane');
  const quick=$('#chatQuick'),lines=$('#quickLines');
  let prefs=loadChatPrefs(account),paintText,busy=false,reactions,panel;
  let epoch,last=0,reading=false,sending=null,online=false,retryAt=0,frame=0;
  let rows=[],queue=[],uncertain=null,managers=new Set();
  // 청취자 사진·배지(chat-person.js). 사진은 천천히 묻고, 받으면 그 사람의 줄을 모두 고친다.
  const streaming=()=>ctx.active()&&ctx.current().connected&&ctx.current().state.broadcast.state==='streaming'&&
    ctx.current().state.broadcast.liveId===liveId&&ctx.current().state.bridge.account?.id===account;
  const lean=()=>currentMode()==='ultra'||document.documentElement.dataset.guardLite==='true';
  const memos=entryLookup(account,liveId,()=>!!account&&streaming()&&prefs.notes&&!prefs.hideEnter,ids=>{
    for(const row of rows){
      if(row.kind!=='enter'||!entrants(row).some(person=>ids.includes(person.id)))continue;
      const target=log.querySelector('[data-entry="'+row.seq+'"]');
      if(target)target.innerHTML=noteHtml(row,memos.notes);
    }
    if(following)end();
  });
  const lookup=personLookup({valid:streaming}),photos=new Map();
  log.addEventListener('error',photoError,true);
  const listener=row=>!row.automatic&&!row.activity&&Number.isSafeInteger(row.userId)&&row.userId!==account;
  function wantPhoto(row){
    if(listener(row)&&!photos.has(row.userId))lookup.want(row.userId);
  }
  lookup.onResult((userId,result)=>{
    const url=result?.person?.profileUrl;
    if(result?.isManager===true)managers.add(userId);else if(result?.isManager===false)managers.delete(userId);
    if(url){
      photos.set(userId,url);
      if(photos.size>400)photos.delete(photos.keys().next().value);
    }
    for(const r of rows)if(r.userId===userId){
      if(Number.isSafeInteger(result.person?.planLevel))r.planLevel=result.person.planLevel;
      if(typeof result.person?.vipGrade==='string')r.vipGrade=result.person.vipGrade;
    }
    paintPerson(userId);
  });
  const badgeInfo=row=>({dj:row.userId===account&&!row.automatic,manager:managers.has(row.userId),planLevel:row.planLevel,vipGrade:row.vipGrade});
  function paintPerson(userId){
    const row=rows.findLast(r=>r.userId===userId);if(!row)return;
    for(const el of log.querySelectorAll(`.message[data-user="${userId}"]`)){
      const pic=el.querySelector('.avatar');
      if(photos.has(userId)&&!pic.querySelector('img'))pic.innerHTML=photoHtml(photos.get(userId),row.nickname);
      const box=el.querySelector('.chatBadges');if(box)box.innerHTML=badgesHtml(badgeInfo(row));
    }
  }
  const nearEnd=()=>log.scrollHeight-log.clientHeight-log.scrollTop<=3;
  let following=true,height=log.clientHeight,width=log.clientWidth;
  let unread=0;
  const clearUnread=()=>{unread=0;jump.hidden=true;};
  const end=()=>{following=true;log.scrollTop=log.scrollHeight;clearUnread();};
  log.onscroll=()=>{
    // 창이나 믹서 크기를 바꿀 때 브라우저가 먼저 조정한 위치를 위로 읽기로 오인하지 않는다.
    if(following&&(height!==log.clientHeight||width!==log.clientWidth))return;
    following=nearEnd();
    if(following){clearUnread();trimVisible();}
    else if(log.scrollTop<40&&log.firstElementChild){
      // 위로 읽을 때만 앞쪽 50줄을 붙인다. 기준 줄의 화면 위치는 유지한다.
      const anchor=log.firstElementChild,seq=Number(anchor.dataset.seq);
      const old=rows.filter(r=>r.seq<seq&&matches(r)).slice(-50);
      if(old.length){
        // 최근 목록에서 정리된 사진도 지난 채팅을 다시 펼쳤을 때 같은 대기열로 불러온다.
        old.forEach(wantPhoto);
        const top=anchor.getBoundingClientRect().top;
        log.insertAdjacentHTML('afterbegin',old.map(line).join(''));
        log.scrollTop+=anchor.getBoundingClientRect().top-top;
      }
    }
  };
  const resize=new ResizeObserver(()=>{
    height=log.clientHeight;width=log.clientWidth;
    if(following)end();
  });
  resize.observe(log);
  jump.onclick=end;
  const matches=row=>{
    const kind=category(row);
    return !(prefs.calm&&row.folded) && (!filter.selectedIndex || filter.selectedIndex===kind) && !(kind===4&&prefs.hideEnter || kind===5&&prefs.hideLike)
      && (row.nickname+' '+row.text).toLowerCase().includes(query.value.trim().toLowerCase());
  };
  const line=row=>{
    const name=esc(row.nickname||''),bot=row.automatic,donation=category(row)===2;
    if(munchkin&&donation)return munchkin.giftLine(row,name,esc);
    // 색칠은 청취자 줄만(봇 chat-paint.js 와 같다 — 2026-12-22 지원 님 "저 검정선 뭔데": DJ 본인 !명령 줄에도 띠가 그려져 뜻 없는 검정 줄로 보였다)
    const tone=listener(row)&&category(row)===1?chatTone(row.text,prefs):"";
    const person=listener(row),user=Number.isSafeInteger(row.userId)?` data-user="${row.userId}"`:'';
    const pic=bot?munchkin?.botFace??ico('Bot'):photoHtml(photos.get(row.userId),row.nickname);
    // 답하기는 이름을 누르면 뜨는 청취자 창에 있어요. 보관은 글자 없이 작은 그림 하나만 줄 오른쪽 끝에 둬요.
    return `<article class="message${donation?' gift':''}${bot?munchkin?' auto mkBot':' auto':''}${row.levelUp?' up':''}" data-seq="${row.seq}"${user}${tone?` data-tone="${tone}"`:""}>
      ${person?`<button class="avatar" tabindex="-1" data-person="${row.seq}" aria-label="${name}님 메뉴">${pic}</button>`:`<span class="avatar">${pic}</span>`}
      <div class="grow"><div class="row">${person?`<button class="who cut" data-person="${row.seq}" title="눌러서 답하기·포인트${has.moderate?'·매니저·채팅 금지':''}">${name}</button>`:`<b class="cut">${name}</b>`}${bot?'':`<span class="chatBadges">${badgesHtml(badgeInfo(row))}</span>`}
      <time>${row.receivedAt?time.format(row.receivedAt):''}</time>${tone?`<small class="chatTone">${TONE_TAGS[tone]}</small>`:""}</div>
      <p>${paintText(row.text)}</p>
      ${row.kind==='enter'&&prefs.notes?`<div data-entry="${row.seq}">${noteHtml(row,memos.notes)}</div>`:''}
      <small class="chatRepeat">${prefs.calm&&row.repeats>1?'같은 글 '+row.repeats+'번':''}</small>
      </div>${prefs.bookmarks&&!bot?`<button class="keep" tabindex="-1" aria-keyshortcuts="ArrowUp ArrowDown" data-save="${row.seq}" aria-label="채팅 보관" title="보관" aria-pressed="${room.isSaved(row)}">${ico('Bookmark')}</button>`:''}</article>`;
  };
  const visibleLimit=()=>lean()?200:600;
  let cleanAt=0;
  function trimProfiles(){
    // 매번 1,500줄을 훑지 않는다. 채팅 기록과 읽던 줄은 그대로 둔다.
    const now=performance.now();
    if(now<cleanAt)return;
    cleanAt=now+(enabledGuard('trim')?60000:300000);
    const keep=new Set(rows.slice(-visibleLimit()).map(r=>r.userId));
    for(const id of photos.keys())if(!keep.has(id))photos.delete(id);
    lookup.retain(keep);
  }
  function trimVisible(){
    if(!following)return;
    const limit=visibleLimit();
    while(log.childElementCount>limit){
      if(log.firstElementChild.contains(document.activeElement))break;
      log.firstElementChild.remove();
    }
  }
  let compact=lean();
  function paintPhone(){
    $('#phoneChat').innerHTML=rows.filter(r=>!r.activity&&!r.folded).slice(-4)
      .map(r=>`<div class="cut"><b>${esc(r.nickname)}</b> ${esc(r.text)}</div>`).join('');
  }
  function modeChanged(){
    if(compact===lean()||!ctx.active())return;
    compact=lean();
    if(compact){
      trimVisible();
      $('#phoneChat').replaceChildren();
    }else{
      paintPhone();
      if(following)draw();
    }
  }
  window.addEventListener('mumu-pc-mode',modeChanged);
  function draw() {
    cancelAnimationFrame(frame);
    clearUnread();
    queue=rows.filter(matches);
    queue=queue.slice(-visibleLimit());
    queue.forEach(wantPhoto);
    log.replaceChildren();
    flush();
  }
  // 한 프레임에서 전체 기록을 다시 배치하지 않는다. 위를 읽는 중이면 처음 보이던 줄을 유지한다.
  function flush() {
    frame=0;
    if(!ctx.active() || !queue.length)return;
    const follow=nearEnd();
    log.insertAdjacentHTML('beforeend',queue.splice(0,50).map(line).join(''));
    if(follow)trimVisible();
    for(const selector of ['[data-save]']){
      const current=log.querySelector(selector+'[tabindex="0"]');
      if(current===document.activeElement)continue;
      const next=log.lastElementChild.querySelector(selector);
      if(!next)continue;
      if(current)current.tabIndex=-1;
      next.tabIndex=0;
    }
    if(follow)end();
    if(queue.length)frame=requestAnimationFrame(flush);
  }
  function ingest(data) {
    // 스푼 후원 목표·부스터(LiveMetaUpdate): 방송 중 화면(live.js)이 받아 그린다.
    if(data.liveId===liveId&&'meta' in data)try{hooks.meta?.(data.meta);}catch{}
    if(Array.isArray(data.managerIds)){
      const next=new Set(data.managerIds);
      const changed=[...new Set([...managers,...next])].filter(id=>managers.has(id)!==next.has(id));
      managers=next;
      if(data.epoch===epoch)for(const id of changed)paintPerson(id);
    }
    if(data.epoch!==epoch){
      epoch=data.epoch;last=0;rows=[];queue=[];log.replaceChildren();end();photos.clear();
      memos.reset();room.begin(epoch);
      lookup.reset(data.epoch,data.liveId);
      $('#phoneChat').replaceChildren();
    }
    const batch=[];
    const before=unread;
    for(const [i,item] of (data.messages||[]).entries()){
      const seq=Number.isSafeInteger(item.seq)?item.seq:i+1;
      if(seq<=last)continue;
      last=seq;
      batch.push({...item,seq});
    }
    busy=calmBatch(rows,batch,prefs.calm);
    log.classList.toggle('chatBusy',busy);
    if(batch[0]?.folded){
      const prev=rows.findLast(r=>r.seq===batch[0].folded);
      const count=log.querySelector('[data-seq="'+prev.seq+'"] .chatRepeat');
      if(count){count.textContent='같은 글 '+prev.repeats+'번';if(following)end();}
    }
    memos.add(batch);
    let newGift=false;
    for(const row of batch){
      rows.push(row);
      if(prefs.reactions&&category(row)===2){room.gift(row);newGift=true;}
      if(matches(row)){queue.push(row);if(!following)unread++;}
      wantPhoto(row);
    }
    if(newGift){toolbar();if(reactions?.box.open)reactions.paint();}
    if(rows.length>1500){
      const floor=rows.splice(0,rows.length-1500).at(-1).seq;
      queue=queue.filter(r=>r.seq>floor);
      while(log.firstChild && Number(log.firstChild.dataset.seq)<=floor)log.firstChild.remove();
      if(rows[0].folded&&rows[0].folded<=floor){
        const first=rows[0],prior=first.folded;
        first.folded=0;
        for(const r of rows.slice(1)){if(r.folded!==prior)break;r.folded=first.seq;first.repeats++;}
        if(matches(first)&&!log.childElementCount)queue.unshift(first);
      }
    }
    trimProfiles();
    if(unread!==before){
      $('span',jump).textContent=unread>999?'999+':String(unread);
      jump.hidden=false;
      if(!before&&!busy)motion(jump,{translate:['0 4px','0 0']},150);
    }
    if(!frame&&queue.length)frame=requestAnimationFrame(flush);
    if(!lean()&&batch.some(r=>!r.folded&&!r.activity))paintPhone();
  }
  // 봇이 이번 방송에서 나간 때(봇에서만 생겨요): 끊긴 것이 아니라 나온 거예요
  const away=()=>!!munchkin&&!!ctx.current().state.broadcast.left;
  function connection(ok,text=''){
    if(!ok&&away())text='';
    online=ok;
    status.dataset.connected=String(ok);
    const notice=ok?(ctx.current().state.alerts?.active?.find(a=>a.kind==='events')?.title||''):text;
    if(status.textContent!==notice)status.textContent=notice;
    const hint=ok?'메시지를 입력해 주세요':away()?'다시 들어오면 보낼 수 있어요':'다시 연결되면 보낼 수 있어요';
    if(msg.placeholder!==hint)msg.placeholder=hint;
    send.disabled=!!sending||!online;
    lines.inert=send.disabled;
  }
  async function update(state) {
    const valid=streaming;
    if(!valid()||!liveId)return connection(false,'채팅 연결 끊김');
    if(reading){if(online)connection(true);return;}
    reading=true;
    try {
      let data=await api('/api/chat'+(epoch?'?epoch='+encodeURIComponent(epoch)+'&after='+last:''));
      if(!valid())return;
      if(data.liveId===liveId)ingest(data);
      if(data.state!=='connected'){
        connection(false,data.error||'채팅 다시 연결 중');
        // 봇은 방송이 막 끝났으면(셸이 아직 모르는 1초) 방송 번호가 없어요. 다시 연결을 불러도 늘 거절이라 부르지 않아요.
        if(!has.air&&!data.liveId)return;
        if(away()||data.state==='connecting'||Date.now()<retryAt)return;
        retryAt=Date.now()+5000;
        data=await api('/api/chat/connect',{force:false});
        if(!valid())return;
        if(data.liveId===liveId)ingest(data);
      }
      const ok=data.liveId===liveId&&data.state==='connected';
      connection(ok,ok?'':data.error||'채팅 다시 연결 중');
    }catch(error){if(ctx.active())connection(false,error.message);}
    finally{reading=false;}
  }
  function reply(name){
    if(sending)return;
    const prefix='@'+name+' ';
    if(!msg.value.startsWith(prefix))msg.value=prefix+msg.value;
    msg.focus();
  }
  // 각 기능은 Tab 한 번으로 지나가고 위아래 키로 대상을 골라요.
  log.onkeydown=e=>{
    const selector=['[data-save]'].find(s=>e.target.matches(s));
    if(!selector||!['ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    const buttons=[...log.querySelectorAll(selector)];
    const next=buttons[buttons.indexOf(e.target)+(e.key==='ArrowUp'?-1:1)];
    if(!next)return;
    log.querySelector(selector+'[tabindex="0"]')?.setAttribute('tabindex','-1');
    next.tabIndex=0;
    next.focus();
  };
  log.onclick=e=>{
    const action=e.target.closest('[data-save]');
    if(action){
      const row=rows.find(r=>r.seq===Number(action.closest('article').dataset.seq));
      if(!row)return;
      const on=room.save(row);
      if(on===null)return notify('보관함이 가득 찼어요. 다른 글의 보관을 해제해 주세요.');
      action.setAttribute('aria-pressed',String(on));toolbar();
      return;
    }
    const who=e.target.closest('[data-person]');if(!who)return;
    const row=rows.find(r=>r.seq===Number(who.dataset.person));if(!row)return;
    person(row);
  };
  function person(row){
    if(!streaming())return notify('방송 중에만 청취자 메뉴를 열 수 있어요.');
    void openPerson({row,photo:photos.get(row.userId),lookup,manager:managers.has(row.userId),reply,canAct:streaming,
      managerEdit:ctx.current().state.features?.managerEdit!==false,
      hooks:{giveOptions:hooks.giveOptions||(()=>Promise.resolve({ready:false,actions:[]})),give:hooks.give||(()=>{}),
        managerChanged:(id,on)=>{on?managers.add(id):managers.delete(id);paintPerson(id);}}});
  }
  function submit(shortcut){
    const direct=typeof shortcut==='string';
    const message=direct?shortcut:msg.value.trim();
    if(!message){result.textContent='보낼 내용을 입력해 주세요.';msg.focus();return;}
    if(sending||!online||!streaming()||ctx.current().leaving)return;
    sending=transmit(message,direct).finally(()=>{sending=null;});
  }
  async function transmit(message,direct){
    lines.inert=send.disabled=msg.readOnly=true;
    result.textContent='보내는 중';
    const clientId=uncertain?.message===message?uncertain.clientId:crypto.randomUUID();
    try{
      const response=await api('/api/chat/send',{epoch,liveId,message,clientId});
      if(!ctx.active())return;
      if(response.sent!==true)throw Error(response.error||'보내지 못했어요.');
      if(!direct)msg.value='';
      uncertain=null;result.textContent='보냈어요.';
      return true;
    }catch(error){
      if(error.code==='CHAT_UNCERTAIN'||error instanceof TypeError)uncertain={message,clientId};
      if(ctx.active())result.textContent=error.message;
      return false;
    }finally{
      msg.readOnly=false;lines.inert=send.disabled=!online;
      if(ctx.active()&&!$('dialog[open]'))msg.focus();
    }
  }
  send.onclick=submit;
  msg.oninput=()=>{result.textContent='';};
  msg.onkeydown=e=>{if(enterKey(e)){e.preventDefault();if(!e.repeat)void submit();}};
  $('#searchChat').onclick=()=>{
    const open=query.parentElement.hidden;
    query.parentElement.hidden=!open;$('#searchChat').setAttribute('aria-expanded',String(open));
    if(open){show('all');query.focus();}else{query.value='';filter.selectedIndex=0;draw();}
  };
  query.oninput=filter.onchange=draw;
  function toolbar(){
    saved.hidden=!prefs.bookmarks;
    saved.textContent='보관한 채팅 '+room.saved.length;
    if(view==='saved')paintSaved();
  }
  // 탭: 모든 채팅 · 보관한 채팅 · 청취자(채팅 자리에 열려요)
  let view='all';
  function show(next){
    if(next==='saved'&&!prefs.bookmarks)next='all';
    view=next;
    for(const [tab,name] of [[allTab,'all'],[saved,'saved'],[peopleTab,'people']])tab.setAttribute('aria-selected',String(view===name));
    log.hidden=view!=='all';savedPane.hidden=view!=='saved';peoplePane.hidden=view!=='people';
    if(view==='all'){jump.hidden=!unread;if(following)end();}else jump.hidden=true;
    if(view==='saved')paintSaved();
    if(view==='people')audience.open();else audience.close();
  }
  function paintSaved(){
    savedPane.innerHTML=room.saved.map((item,i)=>`<article class="message"><span class="avatar">${esc(Array.from(item.nickname||'♪')[0])}</span>
      <div class="grow"><div class="row"><b class="cut">${esc(item.nickname||'')}</b><time>${item.receivedAt?time.format(item.receivedAt):''}</time></div><p>${esc(item.text||'')}</p></div>
      <button class="keep" data-unsave="${i}" aria-pressed="true" aria-label="보관 풀기" title="보관 풀기">${ico('Bookmark')}</button></article>`).join('')||
      '<p class="chatPaneEmpty">채팅 줄 오른쪽 끝의 보관 그림을 누르면 여기에 모여요.<br>이번 방송에서 나만 봐요.</p>';
  }
  savedPane.onclick=e=>{
    const b=e.target.closest('[data-unsave]');if(!b)return;
    const item=room.saved[Number(b.dataset.unsave)];
    room.saved.splice(Number(b.dataset.unsave),1);
    for(const el of log.querySelectorAll('[data-save][aria-pressed=true]'))el.setAttribute('aria-pressed',String(room.isSaved({seq:Number(el.dataset.save)})));
    toolbar();paintSaved();
    if(item&&!room.saved.length)savedPane.querySelector('p')?.focus?.();
  };
  allTab.onclick=()=>show('all');
  saved.onclick=()=>show(view==='saved'?'all':'saved');
  peopleTab.onclick=()=>show(view==='people'?'all':'people');
  const audience=chatAudience(peoplePane,{active:()=>ctx.active()&&streaming(),current:ctx.current,liveId,
    open:p=>person({userId:p.id,nickname:p.nickname||'청취자',seq:0})});
  const showQuick=on=>{
    lines.hidden=!on;quick.setAttribute('aria-expanded',String(on));
  };
  function options(focus){
    panel=chatSettings(account,next=>{
      if(!ctx.active())return;
      prefs=next;apply();
      if(focus==='quick'&&prefs.shortcuts&&prefs.quick.length)showQuick(true);
      if(!prefs.calm)calmBatch([],rows,false);
      if(prefs.reactions)for(const row of rows)if(category(row)===2)room.gift(row);
      memos.reset();memos.add(rows);toolbar();if(view==='saved'&&!prefs.bookmarks)show('all');draw();
    },focus,prefs.reactions?{count:room.pending(),open:()=>{reactions=showReactions(room,toolbar);panel=reactions.box;}}:null);
  }
  function apply(){
    log.classList.toggle('large',prefs.large);
    log.dataset.color=prefs.color;
    paintText=highlighter(prefs.highlight?prefs.words:[]);
    room.enabled=prefs.reactions;
    quick.hidden=!prefs.shortcuts;
    if(!prefs.shortcuts||!prefs.quick.length)showQuick(false);
    lines.innerHTML=prefs.quick.map((text,i)=>'<button type="button" class="soft cut" data-quick="'+i+'" title="바로 보내기 · '+esc(text)+'">'+esc(text)+'</button>').join('');
    toolbar();
  }
  $('#chatOptions').onclick=()=>options('');
  quick.onclick=()=>prefs.quick.length?showQuick(lines.hidden):options('quick');
  lines.onclick=e=>{
    const button=e.target.closest('[data-quick]');
    if(button&&e.detail<=1)submit(prefs.quick[Number(button.dataset.quick)]);
  };
  apply();
  // 채팅 늦게 뜸 고치기(2026-12-22 지원 님 "채팅창이 좀 느리네" · "늦게 떠"): 예전에는 셸의 1초 상태 묻기가 끝나야 /api/chat 을 따로 물어
  //  최대 1초 넘게 늦었어요. 방송 중·연결됨·화면 보임일 때 0.3초마다 새 줄만(epoch·after) 따로 물어요. 앞 요청 중이면 건너뛰어요.
  let fastTimer=0;
  function fast(){
    fastTimer=setTimeout(async()=>{
      if(!ctx.active())return;
      if(!document.hidden&&online&&!reading&&streaming())await update();
      fast();
    },FAST_MS);
  }
  fast();
  return {update,reply,leave:()=>sending,showPeople:()=>show('people'),totals(t){
    peopleTab.querySelector('.n').textContent=Number.isSafeInteger(t.listeners)?t.listeners.toLocaleString():'';
    audience.totals(t);
  },dispose(){
    clearTimeout(fastTimer);audience.close();
    panel?.close();memos.reset();window.removeEventListener('mumu-pc-mode',modeChanged);
    resize.disconnect();cancelAnimationFrame(frame);lookup.dispose();
  }};
}
