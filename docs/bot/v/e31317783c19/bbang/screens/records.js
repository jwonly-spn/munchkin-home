import {has,look,named} from '../look-name.js';
import {botReminder} from './import.js';
import {settle,locate} from '../ui/motion.js';
import {api} from '../api.js';
import {ico} from '../icons.js';
import {$,esc,label,avatar,dialog,ask,notify} from '../ui/common.js';
import {media,clock,date,selectReplay} from './replay.js';
import {draftFor,saveDraft} from './draft.js';

const own=has.air?null:await import('/bot/v/e31317783c19/munchkin/home/moments.js');
const num=n=>Number(n).toLocaleString('ko-KR');
const duration=ms=>ms>=3600000?Math.floor(ms/3600000)+'시간 '+Math.floor(ms/60000%60)+'분':clock(ms);
const search=(id,text)=>`<label class="row recInput">${ico('Search')}<input id="${id}" aria-label="${text}" placeholder="${text}"></label>`;
const tabs=['요약','채팅 되짚기','같은 시간 비교','설정 묶음'];

export function records(ctx){
  const {root,active}=ctx, accountId=ctx.bot.accountId;
  let observer,plus=ctx.bot.plus,rooms=[],recordings=[],room,tab=plus?({replay:1,gifts:1,compare:2}[ctx.target]||0):0,revision=0,timer,changed=false,loading=false;
  let jumpToGifts=plus&&ctx.target==='gifts';
  root.id='history';
  root.innerHTML=`<header class="between"><h1>기록</h1><div class="row">
    <button id="toReplay" class="soft" hidden>▷　${look.name} 녹방으로 틀기 ${label('PLUS')}</button>
    <button id="recMore" aria-label="기록 더보기">⋯</button></div></header>
    <div class="row recTabs">${tabs.map((t,i)=>`<button data-tab="${i}">${t} ${i?label('PLUS'):''}</button>`).join('')}
    <button id="moreHistory">${ico('ChevronDown')}더 보기</button></div>
    <div class="recGrid"><section class="pane">${search('findRoom','제목이나 날짜 검색')}<div id="roomMatches" role="status"></div><div id="rooms"></div></section>
    <section id="recDetail" aria-live="polite" class="pane"></section></div>`;
  const detail=$('#recDetail'),list=$('#rooms'),play=$('#toReplay');
  const current=n=>active()&&revision===n;
  const query=body=>api('/api/live-history',{action:'records',accountId,...body});
  const recording=id=>recordings.find(r=>r.id===id&&!r.live);
  const photo=r=>recording(r.id)?.cover?'<img alt="" src="'+media(recording(r.id).cover)+'?thumb=1">':'<span class="recFallback">'+ico('History')+'</span>';
  const heading=r=>`<div class="row recTitle">${photo(r)}<div class="cut"><h2 class="cut">${esc(r.title)}</h2><small>${date(r.started)}　${duration(r.length)}</small></div></div>`;
  function paint(){
    const normalize=s=>s.trim().toLowerCase().replace(/[.\s/-]/g,'');
    const q=normalize($('#findRoom').value);
    const matches=rooms.filter(r=>normalize(r.title+' '+date(r.started)).includes(q));
    $('#roomMatches').textContent=q?'검색 결과 '+matches.length+'건'+(room&&!matches.includes(room)?' · 선택한 방송은 목록 밖에 있어요.':''):'';
    list.innerHTML=matches.map(r=>
      `<button data-room="${r.id}" aria-pressed="${r.id===room?.id}">${photo(r)}<span class="cut"><small>${date(r.started)}</small><b class="cut">${esc(r.title)}</b><small>${duration(r.length)}${r.bot?' · 먼치킨 봇에서 가져옴':''}${recording(r.id)?' · 녹방 있음':''}</small></span></button>`).join('')||(q?'<button id="clearRoom" class="soft">검색 지우기</button>':'<p>방송 기록이 없어요.</p>');
    for(const b of root.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',+b.dataset.tab===tab);
    play.hidden=!recording(room?.id);
  }
  async function load(){
    const n=++revision;loading=true;
    clearInterval(timer);detail.innerHTML='<span data-late>불러오는 중…</span>';play.hidden=true;
    try{
      const [data,recs]=await Promise.all([query({}),plus?api('/api/recordings').catch(()=>null):null]);
      if(!current(n))return;
      loading=false;
      rooms=data.rooms||[];recordings=recs?.recordings||[];
      if(plus&&!recs)notify('녹방 목록을 불러오지 못했어요.');
      room=rooms.find(r=>r.id===room?.id)||rooms[0];
      const gifts=jumpToGifts&&plus&&!!room;
      jumpToGifts=false;
      if(gifts)tab=1;
      void render(undefined,gifts);
    }catch(e){
      if(!current(n))return;
      loading=!rooms.length;
      detail.innerHTML=esc(e.message)+' <button class="soft">다시 시도</button>';
      $('button',detail).onclick=load;
    }
  }
  async function render(days,giftOnly=false){
    // 목록을 아직 읽는 중이면 고른 탭만 표시해요. 다 읽으면 load가 그 탭으로 그려요(먼저 그리면 ‘기록이 없어요’에 멈춰요)
    if(loading){for(const b of root.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',+b.dataset.tab===tab);return;}
    const n=++revision;
    observer?.disconnect();clearInterval(timer);paint();detail.scrollTop=0;
    detail.classList.toggle('chatRecord',tab===1&&!room?.bot);
    detail.innerHTML='<span data-late>불러오는 중…</span>';
    try{
      if(tab===3)return await sets(n);
      if(!room){
        detail.innerHTML='<div class="historyEmpty">'+ico('History')+'<h2>아직 방송 기록이 없어요.</h2><p>'+(tab===1?'채팅 보관을 켜고 다음 방송을 마치면 저장한 채팅을 볼 수 있어요.':tab===2?`${look.name}에서 방송을 두 번 이상 마치면 같은 시점의 통계를 비교할 수 있어요.`:'다음 방송을 마치면 청취자 수와 후원 합계를 볼 수 있어요.')+'</p><button class="soft">'+(has.air?'방송 준비로 이동':'홈으로 가기')+'</button></div>';
        $('button',detail).onclick=()=>ctx.navigate('studio');
        botReminder(ctx,$('.historyEmpty',detail));return;
      }
      if(room.bot){
        if(tab===0)return botSummary();
        if(tab===2&&!room.comparable)return missingBot();
      }
      if(tab===2)return await compare(n);
      const data=await query({id:room.id,replay:tab===1,days});
      if(!current(n))return;
      if(tab===1){
        if(room.bot&&!data.chat?.length)return missingBot(data);
        detail.classList.add('chatRecord');
        chat(data,n,giftOnly);
      }
      else{
        const entry=recording(room.id)?await api('/api/recordings/'+room.id).catch(()=>null):null;
        if(current(n)){summary(data,entry,n);own?.endingButton($('.recTitle',detail),room.id,()=>current(n));}
      }
    }catch(e){
      if(!current(n))return;
      detail.innerHTML=esc(e.message)+' <button class="soft">다시 시도</button>';
      $('button',detail).onclick=()=>render();
    }
  }
  const value=(n,unit)=>n==null?'—':num(n)+unit;
  function botSummary(){
    const metrics=[['방송 시간',duration(room.length)],['후원',value(room.spoons,'스푼')],
      ['채팅',value(room.chats,'개')],['좋아요',value(room.hearts,'개')],['최고 청취자',value(room.peak,'명')]];
    detail.innerHTML=heading(room)+'<h2 class="recSentence">먼치킨 봇 방송 요약</h2>'+
      '<div class="recTotals botSummary">'+metrics.map(([name,v])=>'<span>'+name+'<b>'+v+'</b></span>').join('')+'</div>'+
      (metrics.some(([,v])=>v==='—')?`<p>이 방송에 남아 있지 않은 항목은 —로 표시해요.<br>다음 방송을 ${look.name}에서 마치면 새로 기록한 통계를 볼 수 있어요.</p>`:'');
  }
  function missingBot(data={}){
    const chatTab=tab===1;
    const next=rooms.find(r=>!r.bot);
    const path=chatTab?'채팅·선물 다시보기':'같은 시간 비교';
    let title='이 방송은 시간대별 기록이 부족해요.';
    let hint=`${look.name}에서 방송을 두 번 이상 마치면 같은 시점의 통계를 비교할 수 있어요.`;
    if(chatTab){
      title=data.unavailable?'봇의 채팅 기록을 열지 못했어요.':data.expired?'이 방송의 채팅 보관 기간이 지났어요.':'이 방송에 남아 있는 채팅이 없어요.';
      hint=data.unavailable?'먼치킨 봇에서 다시보기를 확인해 주세요.':
        (data.days===0?'봇에서 채팅 보관이 꺼져 있어요. ':'')+'채팅 보관을 켜고 다음 방송을 마치면 그때부터 저장한 채팅을 볼 수 있어요.';
    }
    detail.innerHTML=heading(room)+'<div class="historyEmpty"><h2>'+title+'</h2><p>'+hint+
      '</p>'+(data.expired?'':'<small>먼치킨 봇 → 기록 → 방송 → '+path+'</small>')+'<button class="soft" data-history-target>'+
      (next?`최근 ${look.name} 방송 열기`:'이 방송 요약 보기')+'</button></div>';
    $('[data-history-target]',detail).onclick=()=>{
      if(next){room=next;$('#findRoom').value='';}
      else tab=0;
      void render();
      $('[data-room="'+room.id+'"]',list)?.focus();
    };
  }
  const seenPeaks=new Set();
  function summary({room:r,samples,thanks,gifts,games=[],gone={}},entry,n){
    const prev=rooms.slice(rooms.indexOf(room)+1,rooms.indexOf(room)+3).filter(x=>!x.partial);
    const diff=r.people-Math.round(prev.reduce((s,x)=>s+x.people,0)/(prev.length||1));
    const sentence=r.partial||r.delegated?'확인된 방송 기록이에요.':prev.length?
      '지난 '+prev.length+'회 평균'+(!diff?'과 같았어요.':'보다 '+num(Math.abs(diff))+'명이 '+(diff>0?'더':'덜')+' 왔어요.'):num(r.people)+'명이 다녀갔어요.';
    const high=samples.reduce((best,s)=>!best||s.listeners>best.listeners?s:best,null);
    const peak=high?.listeners||0;
    const x=t=>Math.min(1,Math.max(0,(t-r.started)/(r.length||1)));
    const points=samples.map(p=>x(p.at)*700+','+(145-140*p.listeners/(peak||1))).join(' ');
    const markers=[...games.map(g=>[g.at,'놀이 시작','▷']),...gifts.map(g=>[g.at,'후원 '+num(g.n)+'스푼','♢']),...(entry?.events||[]).map(m=>[m.at??r.started+m.t,'배경 변경','▧']),...(entry?.steps||[]).map(m=>[m.at??r.started+m.t,m.title,'◇'])];
    detail.innerHTML=heading(r)+`<h2 class="recSentence">${sentence}</h2><div class="recTotals row">
      <span>다녀간 사람<b>${num(r.people)}명</b></span>
      ${plus?'<button data-review="chat">':'<span>'}채팅<b>${num(r.chats)}개 ${plus?ico('ChevronRight'):''}</b>${plus?'</button>':'</span>'}
      <span>좋아요<b>${num(r.hearts)}개</b></span>
      ${plus?'<button data-review="gift" aria-label="채팅에서 후원만 보기">':'<span>'}후원<b>${num(r.spoons)}스푼 ${plus?ico('ChevronRight'):''}</b>${plus?'</button>':'</span>'}</div>
      <div class="recChart"><div class="between"><h3>듣는 사람 흐름</h3>${high&&peak?
       (plus?'<button class="plain" data-peak title="이 시각의 채팅 보기">':'<small>')+'최다 '+peak+'명 · '+clock(high.at-r.started)+(plus?ico('ChevronRight')+'</button>':'</small>'):''}</div>
      ${samples.length||markers.length?`<div class="plot"><svg viewBox="0 0 700 150" preserveAspectRatio="none" role="img" aria-label="듣는 사람 수">
        <polyline points="${points}" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
        ${samples.length===1?'<circle cx="'+x(samples[0].at)*700+'" cy="5" r="4" fill="currentColor"/>':''}</svg>
      ${peak?'<i class="muPeak" aria-hidden="true" style="left:'+100*x(high.at)+'%"></i>':''}
        <div class="recPins"></div></div>
        ${scale(r.length)}<small>♢　후원　　 ▷　놀이 시작　　 ▧　배경 변경　　 ◇　콘텐츠 단계</small>`:gone.flow?'<p>오래된 방송이라<br>듣는 사람 흐름은 남아 있지 않아요.</p>':'<p>아직 청취자 기록이 부족해요. 다음 방송을 마치면 새로 기록한 청취자 수를 볼 수 있어요.</p>'}</div>
      <div class="recBottom"><section><h3>고마운 분들</h3>${thanks.map(t=>`<div class="row">${avatar()}<b class="cut">${esc(t.name||'청취자')}</b>
        <small>${num(t.spoons)}스푼${t.chats==null?'':' · 채팅 '+num(t.chats)}${t.hearts==null?'':' · 좋아요 '+num(t.hearts)}</small></div>`).join('')||(gone.thanks?'<p>석 달이 지난 방송이라<br>후원 기록은 남아 있지 않아요.</p>':'<p>아직 참여 기록이 없어요. 다음 방송에서 채팅이나 후원이 있으면 여기에 표시해요.</p>')}</section>
        <section><div class="between"><h3>박제한 장면</h3><button data-album>추억앨범 ${label('PRO')}</button></div><div id="recScenes"></div></section></div>`;
    $('[data-album]',detail).onclick=album;
    if(peak&&!seenPeaks.has(r.started)){
      seenPeaks.add(r.started);
      settle($('.muPeak',detail),240);
    }
    function jump([at,title]){
      if(!plus)return notify(clock(at-r.started)+' '+title);
      tab=1;void render().then(()=>{
        const bar=$('#chatPosition',detail);
        if(bar&&current(n+1)){bar.value=at-r.started;bar.oninput();bar.focus();locate($('#recChat [aria-current]',detail));}
      });
    }
    for(const b of detail.querySelectorAll('[data-review]'))b.onclick=()=>{
      if(!current(n)||!plus)return;
      const gift=b.dataset.review==='gift';
      tab=1;
      void render(undefined,gift).then(()=>{
        if(current(n+1))$(gift?'#onlyGift':'#findChat',detail)?.focus();
      });
    };
    const point=$('[data-peak]',detail);
    if(point)point.onclick=()=>jump([high.at,'청취자가 가장 많을 때']);
    const pins=$('.recPins',detail);
    if(pins){
      markers.sort((a,b)=>a[0]-b[0]);
      const describe=([at,title])=>clock(at-r.started)+' '+title;
      function draw(){
        if(!current(n))return;
        const groups=[];
        for(const m of markers){
          const last=groups.at(-1);
          if(last&&(x(m[0])-x(last[0][0]))*pins.clientWidth<30)last.push(m);
          else groups.push([m]);
        }
        pins.replaceChildren();
        for(const group of groups){
          const [at,,symbol]=group[0];
          const button=document.createElement('button');
          button.title=group.map(describe).join('\n');
          button.setAttribute('aria-label',button.title);
          button.style.left=100*x(at)+'%';
          const nearest=samples.reduce((a,p)=>!a||Math.abs(p.at-at)<Math.abs(a.at-at)?p:a,null);
          button.style.top=nearest?(90-80*nearest.listeners/(peak||1))+'%':'50%';
          button.textContent=group.length===1?symbol:'⋯';
          button.onclick=()=>{
            if(group.length===1)return jump(group[0]);
            const box=dialog(clock(at-r.started),group.map((m,i)=>'<button class="soft" data-pin="'+i+'">'+esc(describe(m))+'</button>').join(''));
            for(const b of box.querySelectorAll('[data-pin]'))b.onclick=()=>{box.close();jump(group[b.dataset.pin]);};
          };
          pins.append(button);
        }
      }
      observer=new ResizeObserver(draw);observer.observe(pins);
    }
    void scenes(r,n);
  }
  function scale(len){return '<div class="between">'+[0,1,2,3,4].map(i=>'<time>'+clock(len*i/4)+'</time>').join('')+'</div>';}
  async function scenes(r,n){
    const container=$('#recScenes'),capture=window.studioWindow?.capture;
    try{
      const sessions=(await capture?.('status'))?.sessions?.filter(s=>s.liveId?s.liveId===r.id:Date.parse(s.at)>=r.started&&Date.parse(s.at)<=r.ended)||[];
      if(!current(n))return;
      if(!sessions.length)container.textContent='박제한 장면이 없어요. 방송 중에 장면을 저장하면 여기에 표시해요.';
      for(const {at,id} of sessions){
        if(!current(n))return;
        const frame=(await capture('frames',{id,offset:0,limit:1,preview:true})).frames[0];
        if(!frame?.thumb||!current(n))continue;
        const b=document.createElement('button');
        b.innerHTML='<img alt="박제한 장면" src="'+esc(frame.thumb)+'"><time>'+clock(Date.parse(at)-r.started)+'</time>';
        container.append(b);
        b.onclick=async()=>{
          try{
            const {dataUrl}=await capture('frame',{id,index:frame.index});
            if(current(n))dialog('박제한 장면','<img class="sceneFull" alt="장면" src="'+esc(dataUrl)+'">');
          }catch(e){if(current(n))notify(e.message);}
        };
      }
    }catch{if(current(n))container.textContent='장면을 불러오지 못했어요.';}
  }
  const album=()=>ctx.navigate('album');
  function chat({chat,days},n,giftOnly){
    detail.innerHTML=heading(room)+`<div class="row recFilter">${search('findChat','이름이나 채팅 검색')}
      <button class="soft" aria-pressed="false" id="onlyGift">후원만</button><select aria-label="채팅 보관 기간">${[0,1,7,14,30].map(d=>'<option value="'+d+'" '+(days===d?'selected':'')+'>'+(d?d+'일 보관':'보관 안 함')+'</option>').join('')}</select></div>
      <div id="recChat"></div><div class="row recTransport"><button class="primary" id="chatPlay" aria-label="채팅 재생">▷</button>
      <time>00:00</time><input type="range" aria-label="채팅 위치" id="chatPosition" min="0" max="${room.length}" value="0"><time>${clock(room.length)}</time><button class="soft" id="chatSpeed">1배</button></div>`;
    const bar=$('#chatPosition'),rows=$('#recChat'),gift=$('#onlyGift'),select=$('select',detail);
    if(room.bot)select.replaceWith(Object.assign(document.createElement('small'),{textContent:'봇 다시보기'}));
    let gifts=giftOnly,playing=false,speed=1,last=-1,filtered=[];
    own?.moment($('.recTransport',detail),room,()=>({items:filtered.filter(c=>c.at<=room.started+ +bar.value),at:+bar.value}));
    gift.setAttribute('aria-pressed',String(gifts));
    const seek=()=>{
      const t=+bar.value;
      $('.recTransport time',detail).textContent=clock(t);
      let i=filtered.findIndex(c=>c.at>room.started+t);
      i=i<0?filtered.length-1:i-1;
      if(i===last)return;
      rows.children[last]?.removeAttribute('aria-current');last=i;
      const row=rows.children[i];
      if(row){row.setAttribute('aria-current','true');row.scrollIntoView({block:'nearest'});}
    };
    let searchTimer;
    function filter(){
      clearTimeout(searchTimer);
      if(!current(n)||!rows.isConnected)return;
      const q=$('#findChat').value.toLowerCase();
      filtered=chat.filter(c=>(!gifts||c.gift)&&[c.name,c.message,c.gift].join(' ').toLowerCase().includes(q));
      rows.innerHTML=filtered.map(c=>`<button data-ms="${c.at-room.started}"><time>${clock(c.at-room.started)}</time>${avatar()}<b>${esc(c.name)}</b><span>${c.gift?num(c.gift)+'스푼':esc(c.message)}</span></button>`).join('')||'<p>채팅 기록이 없어요.</p>';
      if(!filtered.length){
        rows.innerHTML='<div class="historyEmpty"><p>'+(!chat.length?(days===0?'채팅 보관이 꺼져 있어요. 보관 기간을 고르면 다음 방송부터 채팅을 저장해요.':'남아 있는 채팅이 없어요. 다음 방송을 마치면 새로 저장한 채팅을 볼 수 있어요.'):gifts&&!q?'보관된 채팅에 후원 메시지가 없어요.':'검색 조건에 맞는 채팅이 없어요.')+'</p>'+
         (chat.length?'<button id="clearChat" class="soft">전체 채팅 보기</button>':'')+'</div>';
      }
      last=-1;seek();
    }
    rows.onclick=e=>{
      if(e.target.closest('#clearChat')){
        gifts=false;gift.setAttribute('aria-pressed','false');$('#findChat').value='';filter();$('#findChat').focus();return;
      }
      const b=e.target.closest('[data-ms]');if(b){bar.value=b.dataset.ms;seek();}};
    select.onchange=async()=>{
      const next=+select.value;select.value=days;
      if(next<days&&!await ask('채팅 보관 기간을 줄일까요?','기간이 지난 채팅은 다시 볼 수 없어요.','변경'))return;
      if(current(n))void render(next);
    };
    gift.onclick=()=>{gift.setAttribute('aria-pressed',gifts=!gifts);filter();};
    $('#findChat').oninput=()=>{
      clearTimeout(searchTimer);
      searchTimer=setTimeout(filter,180);
    };
    $('#chatSpeed').onclick=e=>{speed=speed===4?1:speed*2;e.currentTarget.textContent=speed+'배';};
    bar.oninput=seek;
    const start=$('#chatPlay');
    start.onclick=()=>{
      playing=!playing;start.textContent=playing?'Ⅱ':'▷';
      clearInterval(timer);
      if(!playing)return;
      if(+bar.value>=room.length)bar.value=0;
      timer=setInterval(()=>{bar.value=+bar.value+100*speed;seek();if(+bar.value>=room.length)start.click();},100);
    };
    filter();
  }
  async function compare(n){
    const bot=!!room.bot;
    const length=bot?room.compareLength:room.length;
    const step=bot?60000:1,max=Math.floor(length/step)*step;
    const initial=bot&&room.tenMinute&&max>=600000?Math.min(1200000,Math.floor(max/600000)*600000):Math.min(max,1200000);
    detail.innerHTML=heading(room)+`<h2 class="recSentence">방송을 시작하고 <span class="accent"></span> 지났을 때</h2>
      <input aria-label="비교 시점" type="range" min="0" max="${max}" step="${step}" value="${initial}">${scale(max)}
      <p class="compareHint" role="status"></p>
      <table><thead><tr><th>방송일</th><th>청취자</th><th>채팅</th><th>좋아요</th><th>후원</th></tr></thead><tbody></tbody></table>
      ${bot?'<p>봇에서 가져온 방송끼리 비교해요. 청취자는 해당 시점의 인원이고, 나머지는 그때까지의 합계예요.<br>10분 단위로 기록한 방송은 10분마다 합계를 볼 수 있어요. 확인할 수 없는 값은 —로 표시해요.</p>':''}`;
    const bar=$('input',detail),hint=$('.compareHint',detail),table=$('table',detail);
    let seq=0;
    async function update(){
      const ms=+bar.value,k=++seq;
      $('.accent',detail).textContent=clock(ms);
      try{
        const data=await query(bot?{ms,botCompare:true}:{ms});
        if(!current(n)||seq!==k)return;
        const rows=data.rooms.filter(r=>r.length>=ms);
        const usable=rows.filter(r=>[r.people,r.chats,r.hearts,r.spoons].some(v=>v!=null));
        hint.textContent=!usable.some(r=>r.id===room.id)?(bot&&room.tenMinute?'이 시점에는 기록이 부족해요. 10분 단위로 옮겨 보세요.':'이 시점에는 기록이 부족해요. 다른 시점을 선택해 주세요.'):
          usable.length<2?(rooms.filter(r=>bot?r.comparable:!r.bot).length>1?
          '이 시점까지 기록된 방송이 한 편뿐이에요. 더 이른 시점을 선택해 보세요.':
          '아직 비교할 방송이 부족해요. '+(bot?`다음 방송을 봇으로 기록한 뒤 ${named('로')} 옮겨 오면`:`${look.name}에서 다음 방송을 마치면`)+' 두 방송을 비교할 수 있어요.'):'';
        hint.hidden=!hint.textContent;
        table.hidden=!rows.length;
        $('tbody',detail).innerHTML=rows.map(r=>`<tr aria-current="${room.id===r.id}"><td>${date(r.started)}</td>
          <td>${value(r.people,'명')}</td><td>${value(r.chats,'개')}</td><td>${value(r.hearts,'개')}</td><td>${value(r.spoons,'스푼')}</td></tr>`).join('');
      }catch(e){if(current(n)&&seq===k){table.hidden=true;hint.hidden=false;hint.textContent=e.message;}}
    }
    bar.oninput=()=>{seq++;clearTimeout(timer);timer=setTimeout(update,100);};
    await update();
  }
  async function sets(n){
    const send=body=>api('/api/live-sets',{accountId,liveId:null,...body});
    const data=await send({action:'list'});
    if(!current(n))return;
    detail.innerHTML='<h2>설정 묶음</h2><div class="row recFilter"><input class="recInput" aria-label="묶음 이름" placeholder="묶음 이름"><button data-op="save" class="soft">지금 설정 저장</button></div>'+
      data.items.map((s,i)=>'<div class="between"><span class="cut">'+esc(s.name)+'　'+esc(s.scene.title)+'</span><button data-op="apply" data-i="'+i+'">적용</button></div>').join('')+
      (data.undo?'<button data-op="undo">↶ 되돌리기</button>':'');
    for(const b of detail.querySelectorAll('[data-op]'))b.onclick=async()=>{
      if(changed)return;
      changed=true;
      try{
        const action=b.dataset.op,target=action==='undo'?data.undo:data.items[b.dataset.i];
        if(target&&!await ask(target.name,target.changes.join(' · ')||target.scene.title,b.textContent))return;
        if(!current(n))return;
        const draft=draftFor(accountId);
        const res=await send({action,id:target?.id,name:$('input',detail).value,revision:data.revision,scene:{title:draft.title,notice:draft.notice}});
        if(target){
          Object.assign(draft,{title:target.scene.title,notice:target.scene.notice??draft.notice});
          if(!saveDraft(accountId,draft))notify('저장하지 못했어요. 한 번 더 해 주세요.');
          sessionStorage.setItem('jun.bbang.return.'+accountId,JSON.stringify(draft));
        }
        if(res.warnings?.length)notify(res.warnings.join(' · '));
        if(current(n))void render();
      }catch(e){if(active())notify(e.message);}finally{changed=false;}
    };
  }
  list.onclick=e=>{
    if(e.target.closest('#clearRoom')){$('#findRoom').value='';paint();$('#findRoom').focus();return;}
    const b=e.target.closest('[data-room]');
    if(!b)return;
    room=rooms.find(r=>r.id===+b.dataset.room);
    if(tab===3)tab=0;
    void render();
    $('[data-room="'+room.id+'"]',list).focus();
  };
  $('#findRoom').oninput=paint;
  for(const b of root.querySelectorAll('[data-tab]'))b.onclick=()=>{
    if(!plus&&+b.dataset.tab)return notify('PLUS 이용권이 있으면 쓸 수 있어요. 설정 → 이용권에서 볼 수 있어요.');
    tab=+b.dataset.tab;void render();
  };
  play.onclick=()=>selectReplay(ctx,room.id);
  $('#recMore').onclick=$('#moreHistory').onclick=()=>{
    const box=dialog('기록','<button data-reload>새로고침</button><button data-album>추억앨범 '+label('PRO')+'</button>'+(plus?`<button data-keep>${look.name} 녹방</button>`:''));
    $('[data-reload]',box).onclick=()=>{box.close();void load();};
    $('[data-album]',box).onclick=()=>{box.close();void album();};
    const keep=$('[data-keep]',box);
    if(keep)keep.onclick=()=>{box.close();selectReplay(ctx,room?.id||-1);};
  };
  void load();
  return {update(state,bot){if(plus!==bot.plus){plus=bot.plus;rooms=[];recordings=[];room=null;tab=0;paint();void load();}},
    dispose(){revision++;observer?.disconnect();clearInterval(timer);}};
}
