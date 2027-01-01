// 신청곡: 지금 나오는 노래가 주인공이고, 그 아래에 줄 선 노래가 있어요.
import {pane,empty,word,choose,toggle,stepper,field,fold,button,paint,wire,num,esc,ico} from './kit.js';
import {icons,tone,picture,cover,record} from './songs-art.js';

const clock=sec=>`${Math.floor(sec/60)}:${String(Math.floor(sec%60)).padStart(2,'0')}`;
// 노래 넣기로 넣은 노래는 신청한 사람을 비웠을 때만 이름이 'DJ'예요.
const byDj=x=>x.dj&&x.nickname==='DJ';

// 다시 그려도 펼쳐 둔 칸은 펼친 채로 둬요.
const draw=(el,html)=>{const open=[...el.querySelectorAll('details')].map(d=>d.open);if(paint(el,html))[...el.querySelectorAll('details')].forEach((d,i)=>{if(open[i])d.open=true;});};
export function mount(box,kit){
 let show=sessionStorage.getItem('jun.bbang.songs.show')==='loop'?'loop':'waiting',find='',busy=false,drag='',loop=null,asking=false,wholeOf='',free=[],lastPer=0;
 sessionStorage.removeItem('jun.bbang.songs.show');
 box.classList.add('stg-songs');
 box.innerHTML=`<section class="stage"><div class="glow"></div><div class="disc"></div><div class="say"><div class="tell"></div><div class="time" hidden><i><b></b></i><span></span></div><div class="keys row"></div></div></section>
  <div class="lower"><section class="stgPane line"><header class="between tabs"></header><div class="look" hidden><input type="search" aria-label="노래나 신청한 사람 찾기" placeholder="노래나 신청한 사람 찾기"></div><div class="loopLink" hidden><label><span>유튜브 링크</span><input type="text" maxlength="60000" autocomplete="off" placeholder="붙여넣으면 바로 들어가요"></label><p role="status"></p></div><div class="loopBar" hidden></div><ol class="songs"></ol></section>
  <aside><div class="ask"></div><div class="rules"></div></aside></div><div class="extra"></div>`;
 const el=Object.fromEntries('stage glow disc tell time keys tabs look loopLink loopBar songs ask rules extra'.split(' ').map(k=>[k,box.querySelector('.'+k)]));
 // 유튜브 그림을 못 받으면 그린 그림이 그대로 보여요.
 box.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.remove();},true);

 // 앞에 누른 것을 저장하는 사이에 다른 것을 누르면 끝난 뒤 차례로 해요(그냥 버리면 눌러도 아무 일이 없어요). 같은 것을 두 번 누른 것은 한 번이에요.
 let doing='';const later=[];
 async function send(path,body={}){
  const what=path+JSON.stringify(body);
  if(busy){if(doing&&what!==doing&&!later.some(x=>x.what===what))later.push({what,path,body});return;}
  busy=true;doing=what;
  try{const r=await kit.call('f/songs/'+path,body);await kit.refresh();if(r?.message)kit.notify(r.message);}
  finally{
   busy=false;doing='';
   if(kit.alive()){update();const then=later.shift();if(then)void send(then.path,then.body).catch(err=>{if(kit.alive())kit.problem(err.message);});}
  }
 }
 // 지금 무슨 일이 있는지 한 줄. do 는 그 자리에서 바로 고치는 단추예요.
 function trouble(st,yt,now){
  if(!st.running)return null;
  if(st.enabled===false)return{text:'신청곡이 꺼져 있어요'};
  if(yt.serverOff)return{text:'지금은 노래를 저절로 틀 수 없어요'};
  if(yt.stuck)return{text:'노래를 틀지 못했어요'};
  if(!yt.on)return{text:'저절로 틀기가 꺼져 있어요',run:'auto',label:'켜기'};
  if(!now&&st.loop?.stuck)return{text:'쉬는 노래를 하나도 틀지 못했어요',run:'loopRetry',label:'다시 틀기'};
  if(now&&['failed','none'].includes(now.yt?.state))return{text:'유튜브에서 못 찾았어요',run:'retry',label:'다시 찾기'};
  if(yt.broken)return{text:'지금은 유튜브에서 노래를 찾기 어려워요'};
  if(yt.playerGone)return{text:'노래 창을 다시 열고 있어요'};
  if(now?.yt?.state==='searching')return{text:'유튜브에서 찾고 있어요'};
  return null;
 }
 function head(st,on){
  // 신청곡이 없을 때 나오는 쉬는 노래
  const rest=!st.playing&&st.loop?.now||null;
  const now=st.playing||rest&&{id:'loop:'+rest.id,title:rest.title||'쉬는 노래',artist:rest.channel,coverId:rest.id,yt:{state:'found',sec:rest.dur,link:true}};
  const yt=st.yt||{},next=st.waiting[0],bad=trouble(st,yt,now),halted=yt.paused||yt.stuck;
  const sings=!!(now&&yt.on&&!halted&&st.running&&now.yt?.state==='found'&&!yt.playerGone);
  const cmd=st.settings.cmd,shut=!on||!st.open;
  el.stage.classList.toggle('sing',sings);el.stage.classList.toggle('off',!on);el.stage.classList.toggle('idle',!now);
  const [a,b]=now?tone(now):['#8d7bff','#3b2a8c'];
  el.stage.style.setProperty('--a',a);el.stage.style.setProperty('--b',b);
  paint(el.glow,now&&picture(now)?`<img alt="" referrerpolicy="no-referrer" src="${picture(now)}">`:'');
  paint(el.disc,now?record()+cover(now,'big'):record());
  el.disc.firstElementChild.classList.toggle('on',sings);
  const bars=`<span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;
  paint(el.tell,now?`<span class="tag">${bars}${halted?'잠깐 멈췄어요':rest?'쉬는 노래':sings?'지금 나오는 노래':st.running?'지금 노래':'방송을 켜면 나와요'}${shut&&on?'<em>신청 마감</em>':''}</span><h2>${esc(now.title)}</h2>
    <p class="who">${now.artist?`<b>${esc(now.artist)}</b>`:''}${rest?'':`<span><i>${esc(String(now.nickname||'?').slice(0,1))}</i>${byDj(now)?'DJ가 넣었어요':esc(now.nickname)+'님이 신청했어요'}</span>`}</p>
    ${bad?`<p class="bad" role="status">${esc(bad.text)}${bad.run?`<button type="button" class="glass" data-do="${bad.run}">${esc(bad.label)}</button>`:''}</p>`:''}`:
   `<h2>${!on?'신청곡이 꺼져 있어요':next?'다음 노래가 기다려요':shut?'신청을 마감했어요':'듣고 싶은 노래를 받아요'}</h2>
    ${on&&!shut&&!next?`<p class="big"><button type="button" data-copy="${esc(cmd+' 가수 - 제목')}" title="복사"><b>${esc(cmd)}</b> 가수 - 제목</button></p>`:next?`<p>${esc(next.title)}</p>`:!on?'<p>오른쪽 위 스위치를 켜면 신청을 받아요</p>':'<p>신청 받기를 켜면 다시 받아요</p>'}
    ${on&&bad?`<p class="bad" role="status">${esc(bad.text)}${bad.run?`<button type="button" class="glass" data-do="${bad.run}">${esc(bad.label)}</button>`:''}</p>`:''}`);
  const len=yt.now?.dur||now?.yt?.sec||0,pos=Math.min(len,(rest||yt.now)?.pos||0);
  el.time.hidden=!(now&&len&&yt.on);
  if(!el.time.hidden){el.time.querySelector('b').style.width=pos/len*100+'%';el.time.querySelector('span').textContent=clock(pos)+' / '+clock(len);}
  const key=(run,name,icon,cls='',off=false)=>`<button type="button" class="key ${cls}" data-do="${run}" aria-label="${name}" title="${name}"${off?' disabled':''}>${icons[icon]}</button>`;
  paint(el.keys,!on?'':(st.playing||!rest&&next?key('back','앞 노래로 되돌리기','back','',!now||!st.canBack&&yt.on)+
    (now?yt.on||yt.stuck?key('pause',halted?'다시 틀기':'잠깐 멈추기',halted?'play':'pause','main',!halted&&['none','failed'].includes(now.yt?.state)):'':key('next','틀기','play','main'))+
    (now?`<button type="button" class="key wide" data-do="next">${icons.next}<span>다음 노래</span></button>`:''):'')+
    (yt.on&&(now||next)?`<label class="sound" title="소리 크기">${icons.sound}<input type="range" min="0" max="100" aria-label="소리 크기" value="${Math.round(yt.volume??0)}" style="--v:${Math.round(yt.volume??0)}%"></label>`:'')+
    (now&&yt.on&&now.yt?.state==='found'&&!now.yt.link?`<button type="button" class="glass other" data-do="other">다른 영상으로</button>`:'')+
    (!st.running?`<button type="button" class="glass go" data-do="go:studio">${ico('Radio')}방송 켜러 가기</button>`:''));
 }
 const tabs=st=>paint(el.tabs,choose('show',show,[['waiting','기다리는 노래 '+st.waiting.length],['history','지난 노래'],st.loop&&['loop','쉬는 노래'+(st.loop.count?' '+st.loop.count:'')]].filter(Boolean),'노래 목록')+(show==='loop'?'':button('노래 넣기',{run:'add',icon:'Plus'})));
 // 쉬는 노래: 목록은 길 수 있어서 이 칸을 볼 때, 바뀐 때만 읽어요.
 async function loadLoop(rev){
  if(asking)return;asking=true;
  try{const got=await kit.call('f/songs/loop');if(got?.list)loop={...got,rev};}
  finally{asking=false;}
  if(kit.alive())update();
 }
 function loopRows(st,on){
  const l=st.loop||{},q=find.trim().toLowerCase();tabs(st);
  if(loop?.rev!==l.rev)void loadLoop(l.rev).catch(()=>{});
  const all=loop?.list||[],list=all.filter(x=>!q||[x.title,x.channel].some(t=>String(t||'').toLowerCase().includes(q))),ready=all.length>0;
  el.look.hidden=all.length<7&&!q;
  paint(el.loopBar,!ready?'':`${on&&st.settings.ytAuto!==true?`<p class="tip" role="status">저절로 틀기를 켜야 나와요 ${button('켜기',{run:'auto'})}</p>`:''}<div class="two">${toggle('','신청곡이 없을 때 틀기',l.on!==false,{run:'on'})}${toggle('','섞어서 틀기',l.shuffle!==false,{run:'shuffle',line:'모두 나오면 다시 섞어요'})}</div>${l.bad?`<p class="tip" role="status">못 트는 노래가 ${l.bad}곡 있어요 ${button('모두 빼기',{run:'loopBad'})}</p>`:''}`);
  const why={embed:'유튜브 밖에서는 못 트는 노래예요',live:'라이브 영상은 틀 수 없어요'};
  const act=(run,name,icon,off)=>`<button type="button" class="plain icon" data-do="${run}" aria-label="${name}" title="${name}"${off?' disabled':''}>${icons[icon]}</button>`;
  paint(el.songs,list.map(x=>{
   const at=all.indexOf(x),off=!!x.why,name=x.title||(x.checked?'제목 없는 노래':'제목을 읽고 있어요');
   return `<li data-row="loop:${esc(x.id)}"${off?' class="cant"':''}>${l.shuffle===false?`<b class="no">${at+1}</b>`:''}${cover({id:x.id,title:x.title||x.id,artist:x.channel,coverId:x.id})}
    <span class="name"><b title="${esc(name)}">${esc(name)}</b><small>${esc(why[x.why]||(x.miss?'지난번에 못 틀었어요':x.channel||''))}</small></span>
    ${l.now?.id===x.id?'<em class="boost">지금</em>':''}${x.sec?`<small class="len">${clock(x.sec)}</small>`:''}
    <span class="acts">${l.shuffle===false&&!q?act('loopMove:'+x.id+':'+(at-1),'위로','up',!at)+act('loopMove:'+x.id+':'+(at+1),'아래로','down',at===all.length-1):''}${act('loopRemove:'+x.id,'빼기','x')}</span></li>`;
  }).join('')||(q?`<li class="none">${empty('찾는 노래가 없어요.',button('모두 보기',{run:'unfind'}))}</li>`:l.count?'<li class="none"><p>노래를 읽고 있어요</p></li>':
   `<li class="none"><div class="ghost">${[1,2,3].map(()=>'<span><i></i><u></u></span>').join('')}</div><p>신청곡이 없을 때 나올 노래를 넣어 두세요</p></li>`));
 }
 // 쉬는 노래 넣기: 링크를 붙여넣으면 단추 없이 바로 넣어요(여러 줄·재생목록도). 손으로 적은 것은 Enter.
 const linkBox=el.loopLink.querySelector('input'),linkSaid=el.loopLink.querySelector('p');
 const loopAdd=()=>linkBox.focus();
 async function putLinks(text,whole=false){
  if(busy||!text.trim())return;
  busy=true;wholeOf='';linkBox.disabled=true;linkSaid.textContent='넣고 있어요…';
  try{
   const r=await kit.call('f/songs/loop/add',{text,whole});
   linkBox.value='';linkSaid.textContent=r?.message||'';
   // 영상 링크에 재생목록이 같이 붙어 있던 때만 단추를 하나 더 보여요
   if(r?.whole){wholeOf=text;linkSaid.insertAdjacentHTML('beforeend',' '+button('재생목록 전부 넣기',{run:'loopWhole'}));}
  }catch(err){linkBox.value=text;linkSaid.textContent=err.message;}
  finally{busy=false;linkBox.disabled=false;}
  // 화면을 새로 읽는 동안에도 방금 뜬 단추가 눌리게, 일은 먼저 끝낸다(2026-12-25)
  try{await kit.refresh();}catch{}
  if(!busy&&kit.alive()){update();if(show==='loop')linkBox.focus();}
 }
 linkBox.addEventListener('paste',e=>{const text=e.clipboardData?.getData('text')||'';if(/youtu\.?be/i.test(text)){e.preventDefault();void putLinks(text);}});
 linkBox.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();void putLinks(linkBox.value);}});

 function rows(st,on){
  el.loopBar.hidden=el.loopLink.hidden=show!=='loop';
  if(show==='loop')return loopRows(st,on);
  const past=show==='history',from=past?st.history:st.waiting,q=find.trim().toLowerCase();
  const list=from.filter(x=>!q||[x.title,x.artist,x.nickname].some(t=>String(t||'').toLowerCase().includes(q)));
  tabs(st);
  el.look.hidden=from.length<7&&!q;
  const act=(run,name,icon,off)=>`<button type="button" class="plain icon" data-do="${run}" aria-label="${name}" title="${name}"${off?' disabled':''}>${icons[icon]}</button>`;
  paint(el.songs,list.map(x=>{
   const who=byDj(x)?'DJ가 넣음':x.nickname,note={skipped:'건너뜀',removed:'뺀 노래',cancelled:'청취자가 취소',cleared:'비움'}[x.status];
   return `<li data-row="${esc(x.id)}"${past?'':' draggable="true" tabindex="0" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"'}>${past?'':`<span class="grip">${icons.grip}</span><b class="no">${x.pos}</b>`}${cover(x)}
    <span class="name"><b>${esc(x.title)}</b><small>${esc([x.artist,who].filter(Boolean).join(' · '))}</small></span>
    ${x.boost?.amount&&!past?`<em class="boost">${num(x.boost.amount)}P로 앞당김</em>`:x.boosting?'<em class="boost">앞당기는 중</em>':''}${past&&note?`<small>${note}</small>`:''}${x.yt?.sec?`<small class="len">${clock(x.yt.sec)}</small>`:''}
    ${past?(x.status==='cancelled'?'':button('다시 넣기',{run:'restore:'+x.id})):`<span class="acts">${act('up:'+x.id,'위로','up',x.pos===1)}${act('down:'+x.id,'아래로','down',x.pos===st.waiting.length)}${act('remove:'+x.id,'빼기','x')}</span>`}</li>`;
  }).join('')||`<li class="none">${q?empty('찾는 노래가 없어요.',button('모두 보기',{run:'unfind'})):past?empty('아직 튼 노래가 없어요.'):`<div class="ghost">${[1,2,3].map(()=>'<span><i></i><u></u></span>').join('')}</div><p>신청한 노래가 여기에 줄을 서요</p>${on?button('내가 먼저 한 곡 넣기',{run:'add',icon:'Plus'}):''}`}</li>`);
 }
 function update(){
  const c=kit.forced?{...kit.config,enabled:true,ytAuto:true}:kit.config,on=c.enabled===true,raw=kit.state||{};
  const st={open:true,running:false,playing:null,waiting:[],history:[],yt:{},...raw,settings:{...raw.settings,...c}};
  const s=st.settings,cmd=s.cmd||'!신청곡';s.cmd=cmd;
  // 소리 막대를 끄는 동안에는 그대로 둬요.
  head(st,on);rows(st,on);
  const open=on&&st.open!==false;
  paint(el.ask,`<button type="button" class="door${open?' open':''}" data-do="open" role="switch" aria-checked="${open}"${on?'':' disabled'}><span><b>${open?'신청 받는 중':'신청 마감'}</b><small>${open?'누르면 마감해요':on?'누르면 다시 받아요':'먼저 신청곡을 켜 주세요'}</small></span><i></i></button>
   <section class="stgPane say2"><h2>청취자가 치는 말</h2><div class="cmds">${[[cmd+' 가수 - 제목',open||!on?'노래 신청':'지금은 마감'],[s.listCmd||'!대기열','줄 선 노래 보기'],[s.cancelCmd||'!신청곡취소','내 신청 취소'],Number(s.boostPrice)>0&&[s.boostCmd||'!앞당기기','내 노래 먼저 듣기']].filter(Boolean).map(([w,t])=>`<div>${word(w)}<small>${t}</small></div>`).join('')}</div></section>`);
  const per=Number(s.perPerson??1),price=Number(s.boostPrice??100);
  paint(el.rules,pane('신청 규칙',toggle('ytAuto','저절로 틀기',s.ytAuto===true,{line:'유튜브에서 찾아 차례대로 틀어요'})+
   `<div class="limit"><b>한 사람당 곡 수</b>${choose('limit',per>0?'on':'off',[['off','제한 없음'],['on','곡 수 정하기']],'한 사람당 곡 수')}</div>`+
   (per===0?'<small class="note">누구나 몇 곡이든 신청할 수 있어요</small>':stepper('perPerson','한 사람당',per,{min:1,max:10,unit:'곡'})+
    `<div class="free"><span><b>제한 없이 신청할 청취자</b><small>${esc(freeLine(s.freeTags))}</small></span>${button(s.freeTags?.length?'바꾸기':'고르기',{run:'free',icon:'Users'})}</div>`)+
   stepper('boostPrice','앞당기는 값',price,{min:0,max:100000,step:10,unit:'P'})+(price===0?'<small class="note">앞당기기를 쓰지 않아요</small>':st.running&&st.bank===false?'<small class="note">통장이 꺼져 있어서 지금은 앞당길 수 없어요</small>':'')));
  const names=[['cmd','신청'],['listCmd','줄 보기'],['cancelCmd','취소'],['boostCmd','앞당기기'],['nextCmd','다음 노래'],['removeCmd','빼기'],['closeCmd','마감'],['openCmd','다시 받기']];
  draw(el.extra,fold('더 정하기',`<div class="stgGrid two sets"><div>${stepper('maxQueue','줄 설 수 있는 노래',s.maxQueue??50,{min:1,max:150,unit:'곡'})}${stepper('ytMaxMin','노래 하나의 길이',s.ytMaxMin??10,{min:3,max:30,unit:'분까지'})}
    ${field('blocked','안 받을 노래나 가수',s.blocked||'',{placeholder:'쉼표로 나눠 적어요',max:500})}</div>
    <div>${toggle('ytLevel','소리 크기 맞추기',s.ytLevel!==false)}${toggle('announceNext','다음 노래를 채팅에 알리기',s.announceNext!==false)}${toggle('refundOnRemove','노래를 빼면 앞당긴 값 돌려주기',s.refundOnRemove!==false)}${toggle('carryOver','다음 방송에도 줄 이어 가기',s.carryOver===true)}</div></div>
    <h2>명령어 이름</h2><div class="names">${names.map(([k,t])=>field(k,t,s[k]||'',{max:20})).join('')}</div>${raw.clash?.length?`<p class="note" role="status">${esc(raw.clash.join(' · ')+' — '+'다른 놀이와 이름이 겹치는 명령어가 있어요')}</p>`:''}
    <div>${button('기다리는 노래 모두 비우기',{run:'clear',icon:'Trash2',disabled:!st.waiting.length})}</div>`));
 }
 // 고른 청취자의 이름은 화면을 열 때와 바꿀 때만 읽어요.
 const freeLine=tags=>{const n=tags?.length||0;if(!n)return '고른 분은 몇 곡이든 신청할 수 있어요';const known=free.filter(p=>tags.includes(p.tag)).map(p=>p.nickname);return known.length?known.slice(0,3).join(', ')+(n>Math.min(3,known.length)?' 외 '+(n-Math.min(3,known.length))+'명':''):n+'명';};
 async function readFree(){const r=await kit.call('f/songs/people');if(!kit.alive())return;free=r.free;update();}
 async function pickFree(){
  let q='',turnNo=0,rows=[],total=0;
  const d=kit.dialog('제한 없이 신청할 청취자','<div class="stg-songsFree"><p>고른 분은 곡 수 제한 없이 신청할 수 있어요.</p><input type="search" placeholder="닉네임이나 번호 찾기" aria-label="청취자 찾기"><div class="found"></div></div>','pDialog'),found=d.querySelector('.found');
  const tags=()=>kit.config.freeTags||[];
  const line=p=>{const on=tags().includes(p.tag);return `<li><span class="stgFace">${esc(Array.from(p.nickname)[0]||'?')}</span><span class="grow"><b>${esc(p.nickname)}</b><small>${[p.number?'#'+p.number:'@'+esc(p.tag),on&&q?'골라 뒀어요':'',p.here?'지금 방에 있어요':''].filter(Boolean).join(' · ')}</small></span><button type="button" class="${on?'soft':'primary'}" data-tag="${esc(p.tag)}" aria-pressed="${on}" aria-label="${esc(p.nickname)} ${on?'빼기':'고르기'}">${on?'빼기':'고르기'}</button></li>`;};
  const show=()=>{const top=found.scrollTop,mine=q?[]:free.filter(p=>tags().includes(p.tag)),rest=rows.filter(p=>q||!tags().includes(p.tag));
   found.innerHTML=(mine.length?`<h3>고른 청취자 ${mine.length}명</h3><ol>${mine.map(line).join('')}</ol>`:'')+(rest.length?`${mine.length?'<h3>다른 청취자</h3>':''}<ol>${rest.map(line).join('')}</ol>${total>rows.length?'<p>더 있어요. 닉네임으로 찾아 주세요.</p>':''}`:mine.length?'':`<p>${q?'찾는 청취자가 없어요.':'아직 방송에 온 청취자가 없어요.'}</p>`);found.scrollTop=top;};
  const load=async()=>{const mine=++turnNo,r=await kit.call('f/songs/people?q='+encodeURIComponent(q));if(mine!==turnNo||!d.isConnected)return;rows=r.rows;total=r.total;for(const p of r.free)if(!free.some(x=>x.tag===p.tag))free.push(p);show();};
  d.querySelector('input').oninput=e=>{q=e.target.value.trim();void load().catch(err=>kit.problem(err.message));};
  found.onclick=e=>{const b=e.target.closest('[data-tag]');if(!b)return;const tag=b.dataset.tag,p=[...rows,...free].find(x=>x.tag===tag);if(p&&!free.some(x=>x.tag===tag))free.push(p);
   kit.change('freeTags',tags().includes(tag)?tags().filter(t=>t!==tag):[...tags(),tag]);show();update();[...found.querySelectorAll('[data-tag]')].find(x=>x.dataset.tag===tag)?.focus({preventScroll:true});};
  await load();
 }
 function add(){
  const d=kit.dialog('노래 넣기',`<form class="pStack"><label class="pField">${kit.config.ytAuto?'노래 제목이나 유튜브 주소':'노래 제목'}<input name="title" required maxlength="200" autofocus></label><label class="pField">가수<input name="artist" maxlength="60"></label><label class="pField">신청한 사람<input name="sender" maxlength="80" placeholder="비우면 DJ"></label><small role="alert"></small><button class="primary">줄에 넣기</button></form>`,'pDialog');
  const form=d.querySelector('form');
  form.onsubmit=async e=>{
   e.preventDefault();if(busy)return;
   const {title,artist,sender}=Object.fromEntries(new FormData(form));busy=true;
   try{await kit.call('f/songs/add',{song:artist.trim()&&!/youtu\.?be/i.test(title)?artist.trim()+' - '+title.trim():title.trim(),nickname:sender});d.close();await kit.refresh();}
   catch(err){form.querySelector('small').textContent=err.message;}
   finally{busy=false;if(kit.alive())update();}
  };
 }
 const now=()=>kit.state.playing,order=()=>(kit.state.waiting||[]).map(x=>x.id);
 wire(box,kit,{
  back:()=>send('back',{id:now()?.id}),next:()=>send('next',{id:now()?.id??null}),
  pause:()=>send('yt/pause',{paused:!kit.state.yt.paused&&!kit.state.yt.stuck}),
  other:()=>send('yt/other',{id:now().id}),retry:()=>send('yt/retry',{id:now().id}),
  auto(){kit.change('ytAuto',true);update();},
  open:()=>send('open',{open:kit.state.open===false}),
  loopAdd,loopWhole:()=>putLinks(wholeOf,true),loopRetry:()=>send('loop/skip'),loopBad:()=>send('loop/remove',{bad:true}),loopRemove:id=>send('loop/remove',{id}),
  loopMove(v){const [id,to]=v.split(':');return send('loop/move',{id,to:Number(to)});},
  up:id=>send('move',{id,dir:-1}),down:id=>send('move',{id,dir:1}),restore:id=>send('restore',{id}),
  async remove(id){const x=kit.state.waiting.find(s=>s.id===id);if(x&&await kit.ask('이 노래를 뺄까요?',x.title+' · '+x.nickname,'빼기','취소',true))await send('status',{id,status:'removed',expectedStatus:'waiting'});},
  async clear(){if(await kit.ask('기다리는 노래를 모두 비울까요?','앞당긴 값은 모두 돌려줘요.','모두 비우기','취소',true))await send('clear',{confirm:true});},
  show(v){show=v;find='';el.look.firstElementChild.value='';el.songs.scrollTop=0;update();if(v==='loop')loopAdd();},
  unfind(){find='';el.look.firstElementChild.value='';update();},
  // 제한을 풀었다가 다시 정하면 앞에 쓰던 곡 수로 돌아와요.
  limit(v){const per=Number(kit.config.perPerson??1);if((v==='off')===(per===0))return;if(v==='off')lastPer=per;kit.change('perPerson',v==='off'?0:lastPer||1);update();},
  free:pickFree,add,go:page=>kit.go(page)
 });
 el.loopBar.addEventListener('change',e=>{const k=e.target.dataset.set;if(k)void send('loop/set',{[k]:e.target.checked}).catch(err=>{kit.problem(err.message);el.loopBar.stgLast='';update();});});
 el.look.oninput=e=>{find=e.target.value;update();};
 el.keys.addEventListener('input',e=>{if(e.target.type==='range')e.target.style.setProperty('--v',e.target.value+'%');});
 el.keys.addEventListener('change',e=>{if(e.target.type==='range'){const volume=Number(e.target.value);e.target.blur();const go=()=>busy?setTimeout(go,120):send('yt/volume',{volume}).catch(err=>kit.problem(err.message));go();}});
 // 끌어서, 또는 Alt + ↑ ↓ 로 순서를 바꿔요.
 const songOf=e=>e.target.closest?.('[data-row]'),clean=()=>el.songs.querySelectorAll('.over,.held').forEach(x=>x.classList.remove('over','held'));
 el.songs.addEventListener('dragstart',e=>{const row=songOf(e);if(show!=='waiting'||!row)return;drag=row.dataset.row;row.classList.add('held');e.dataTransfer.effectAllowed='move';});
 el.songs.addEventListener('dragover',e=>{const row=songOf(e);if(!drag||!row)return;e.preventDefault();if(!row.classList.contains('over')){el.songs.querySelector('.over')?.classList.remove('over');row.classList.add('over');}});
 el.songs.addEventListener('dragend',()=>{drag='';clean();});
 el.songs.addEventListener('drop',e=>{
  const to=songOf(e)?.dataset.row,ids=order(),from=ids.indexOf(drag),at=ids.indexOf(to),moved=drag;
  e.preventDefault();drag='';clean();
  if(from<0||at<0||from===at)return;
  ids.splice(from,1);ids.splice(at,0,moved);void send('reorder',{ids}).catch(err=>kit.problem(err.message));
 });
 el.songs.addEventListener('keydown',e=>{
  const row=songOf(e);if(!row||show!=='waiting'||!e.altKey||!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();const id=row.dataset.row;
  void send('move',{id,dir:e.key==='ArrowUp'?-1:1}).then(()=>el.songs.querySelector(`[data-row="${CSS.escape(id)}"]`)?.focus(),err=>kit.problem(err.message));
 });
 if(kit.config.freeTags?.length)void readFree().catch(()=>{});
 return {update};
}
