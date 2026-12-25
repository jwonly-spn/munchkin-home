// 먼치킨 봇의 홈(2026-12-23 — 시안 뼈대 0-shape.js 와 같은 자리 · 차례 · 이름). 방송은 스푼에서 켜고, 봇은 저절로 들어가요.
import {ico} from '/bot/v/5b9e5a7f8311/bbang/icons.js';
import {$,esc,notify} from '/bot/v/5b9e5a7f8311/bbang/ui/common.js';
import {api} from '/bot/v/5b9e5a7f8311/bbang/api.js';
import {gamePic} from '/bot/v/5b9e5a7f8311/bbang/ui/game-pics.js';
import {withJosa} from '/bot/v/5b9e5a7f8311/bbang/look-name.js';
import {allowed,catalog,games} from '/bot/v/5b9e5a7f8311/bbang/screens/play-catalog.js';
import {canSchedule,nativeStart,scheduled,setStart} from '/bot/v/5b9e5a7f8311/bbang/screens/play-start.js';
import {paintStorage} from '/bot/v/5b9e5a7f8311/bbang/screens/live-storage.js';
import {mountQuotaChoice} from '/bot/v/5b9e5a7f8311/quota-choice-ui.js';
import {cat,face,managerDialog,managerSeen,put,scene,spoonDialog,watchRoom} from './parts.js';
import {JOBS,isOn,change} from './switches.js';
import {syncNotices} from './sync.js';
import {mountKeep} from './keep.js';

const FIVE=['chosung','roulette','updown','balance','ox'];
const template=()=>`<div class="setup prepB mkHome"><section>
  <div class="between prep12"><h1>방송 준비</h1><div class="row prepTools"><button type="button" id="pack" class="plain">저장한 방송 설정</button><button type="button" id="easeHistory" class="plain">되돌리기</button></div></div>
  <div id="warnings"></div>
  <div id="modes" class="mkReady" role="group" aria-label="준비한 것">
    ${[['Smartphone','스푼 연결'],['Bot','먼치킨 봇'],['Users','매니저 지정']].map(([icon,name],i)=>`<button type="button" id="mode${i}">${ico(icon)}<span><b>${name}</b><small></small></span><i class="mkOk"></i></button>`).join('')}
  </div>
  <div class="pane prepCard formBody mkPlays">
    <div class="between bgHeading"><h3>오늘 할 놀이</h3><button type="button" id="openGallery" class="plain">${ico('Image')}<span>전체 보기 · ${catalog.length}개</span></button></div>
    <div class="backdrops" role="group" aria-label="오늘 할 놀이 고르기"></div>
  </div>
  <div class="pane prepCard" id="takeCard"><div class="between takeHead"><h3>먼치킨이 할 일<small>켜 두면 저절로 해요</small></h3>
    <button type="button" id="more" class="plain">봇 설정 더 보기${ico('ChevronDown')}</button></div>
    <div class="takeGrid">${JOBS.map(j=>`<label class="switch mkDo">${ico(j.icon)}<span>${j.name}</span><input type="checkbox" data-do="${j.id}" disabled></label>`).join('')}</div></div>
</section>
<section id="preview"><h2>청취자에게 이렇게 보여요</h2>
  <div class="previewStage">${scene}
  <div class="phone" role="group" aria-label="방송에서 먼치킨이 하는 말">
    <div class="phoneTop"><div class="row"><span class="avatar dj" aria-hidden="true">${ico('Cat')}</span><span class="host cut"></span></div><div id="showTitle">오늘도 같이 놀아요</div><span class="scope">4명이 듣고 있어요</span></div>
    <div class="phoneBottom"><div class="mkTalk" aria-live="polite"></div><div class="row phoneTools"><span>채팅 입력</span>${ico('Heart')}${ico('Gift')}</div></div>
  </div></div>
  <div class="ready pane">
    <div class="between titleHead"><label>먼치킨 봇</label><small class="mkState"><i></i><span></span></small></div>
    <p id="titleNeed" class="need" role="status">${ico('Signal')}<span></span></p>
    <button type="button" class="primary" id="start">${ico('Play')}<span>지금 방송에 들어가기</span></button></div>
  ${cat('sit')}
</section></div>`;

export function homeScreen(ctx){
  const {root,active}=ctx,id=ctx.bot.accountId,busy=new Set();
  root.id='prepare';root.innerHTML=template();
  let data=null,room=null,talkKey='',talkAt=0,reads=0;
  const now=()=>ctx.current?.()??ctx;
  let savedKey=JSON.stringify(now().bot.settings);
  async function once(key,button,task){
    if(busy.has(key))return;
    busy.add(key);if(button)button.disabled=true;
    try{await task();}catch(e){if(active())notify(e.message);}
    finally{busy.delete(key);if(button?.isConnected)button.disabled=false;}
  }

  // ── 준비 세 칸 ──
  function ready(i,on,text){
    const b=$('#mode'+i,root);
    if(b.classList.contains('on')!==on)b.classList.toggle('on',on);
    put($('small',b),text);
  }
  // 이름은 첫 방송 때 알게 되고, 연결을 끊어도 남아요. 그래서 이어졌는지는 봇에게 물어요.
  const joined=(bot,name)=>(bot.linked??!!name)&&bot.trouble?.fix!=='link';
  $('#mode0',root).onclick=()=>{const {state,bot}=now(),name=state.bridge.account?.nickname;spoonDialog({name,linked:joined(bot,name)});};
  $('#mode1',root).onclick=e=>{
    if(now().bot.trouble?.kind!=='off')return ctx.navigate('bot');
    void once('wake',e.currentTarget,async()=>{await api('/api/live-bot',{accountId:id,wake:true});notify('봇을 켰어요. 전에 쓰던 인사와 명령어를 그대로 써요.');await ctx.refresh();});
  };
  $('#mode2',root).onclick=()=>managerDialog(room,managerSeen(id));

  // ── 오늘 할 놀이: 고른 놀이는 방송이 켜지면 저절로 시작해요 ──
  const plays=$('.backdrops',root);
  const chosen=g=>nativeStart(g)?data?.settings[g.group]?.autoStart===true&&data.settings[g.group]?.enabled!==false:canSchedule(g)?scheduled(id).includes(g):g.id==='roulette'&&data?.quick?.roulette===true;
  let order=null;
  function paintPlays(){
    // 이미 골라 둔 놀이가 다섯 칸에 없으면 앞에 넣어요. 누르는 동안에는 자리가 움직이지 않아요.
    order||=[...new Set([...games.filter(g=>canSchedule(g)&&chosen(g)).map(g=>g.id).filter(x=>!FIVE.includes(x)),...FIVE])].slice(0,5);
    if(!plays.childElementCount||plays.dataset.order!==order.join()){
      plays.dataset.order=order.join();
      plays.innerHTML=order.map((x,i)=>{const g=games.find(v=>v.id===x);return `<button type="button" class="mkPlay" data-play="${x}"><span class="mkPic">${gamePic(x,'h'+i)||''}</span><b>${esc(g.name)}</b></button>`;}).join('');
    }
    for(const b of plays.children){
      const g=games.find(v=>v.id===b.dataset.play),on=chosen(g);
      b.classList.toggle('on',on);
      if(canSchedule(g)){b.setAttribute('aria-pressed',String(on));b.title=on?'방송이 켜지면 저절로 시작해요. 누르면 빼요.':'누르면 방송이 켜질 때 저절로 시작해요.';}
      else b.title='누르면 놀이 설정을 열어요.';
    }
  }
  plays.onclick=e=>{
    const b=e.target.closest('[data-play]');if(!b)return;
    const g=games.find(v=>v.id===b.dataset.play);
    if(!canSchedule(g))return ctx.navigate('play',g.id);
    if(!data)return notify('봇 설정을 불러오는 중이에요. 잠깐 뒤 다시 눌러 주세요.');
    void once('play',null,async()=>{
      const on=!chosen(g);
      if(on&&!allowed(g,now().bot))throw Error(`${withJosa(g.name,'는')} ${g.tier} 이용권에서 쓸 수 있어요.`);
      if(nativeStart(g))data=await change(id,data,{[g.group]:{...data.settings[g.group],autoStart:on,...(on?{enabled:true}:{})}});
      else setStart(id,g,on);
      paintPlays();
      notify(on?`방송이 켜지면 ${g.name}부터 시작해요.`:`${withJosa(g.name,'는')} 저절로 시작하지 않아요.`);
    });
  };
  $('#openGallery',root).onclick=()=>ctx.navigate('play');
  $('#more',root).onclick=()=>ctx.navigate('bot');

  // ── 먼치킨이 할 일 ──
  const box=job=>$(`[data-do="${job.id}"]`,root);
  function paintJobs(){
    for(const j of JOBS){
      const b=box(j),on=j.id==='sound'?now().bot.soundOn!==false:!!data&&isOn(j,data);
      if(busy.has('do:'+j.id))continue;
      b.disabled=j.id!=='sound'&&!data;
      if(b.checked!==on)b.checked=on;
    }
  }
  $('.takeGrid',root).onchange=e=>{
    const b=e.target.closest('[data-do]'),j=JOBS.find(x=>x.id===b?.dataset.do);if(!j)return;
    const on=b.checked;
    if(!busy.has('do:'+j.id))void once('do:'+j.id,b,async()=>{
      try{
        if(j.id==='sound'){const r=await api('/api/live-bot/sound',{accountId:id,on});now().bot.soundOn=r.on;}
        else{data=await j.set(id,data,on);reads++;}
        talkAt=0;void talk();
      }catch(error){b.checked=!on;if(j.id!=='sound')void load();throw error;}
    }).then(()=>active()&&paintJobs());
  };
  async function load(){
    if(!now().bot.settings)return; // 새 PC에서 기록을 만드는 사이예요. 만들어지면 update 가 다시 불러요
    try{
      const turn=++reads,next=await api('/api/bot/settings?dj='+id);
      if(!active()||!next.settings||turn!==reads)return; // 읽는 사이 누른 스위치가 이겨요
      data=next;paintJobs();paintPlays();
    }catch(e){if(active())notify(e.message);}
  }

  // ── 미리 보기: 지금 설정으로 실제 나갈 글을 엔진에서 받아요 ──
  async function talk(){
    if(busy.has('talk')||Date.now()<talkAt)return;
    busy.add('talk');talkAt=Date.now()+15000;
    try{
      const t=await api('/api/live-bot/home');if(!active())return;
      const key=JSON.stringify(t);if(key===talkKey)return;talkKey=key;
      const say=(list,none)=>list.length?list.map(x=>`<div class="mkSay">${face}<div><b>먼치킨</b><p>${esc(x).replaceAll('\n','<br>')}</p></div></div>`).join(''):`<p class="mkQuiet">${none}</p>`;
      $('.mkTalk',root).innerHTML=`<div class="mkEvent">별사탕님이 들어왔어요</div>${say(t.join,'들어온 분께 인사하기가 꺼져 있어요')}<div class="mkEvent">고래밥님이 ${t.giftCount}스푼을 보냈어요</div>${say(t.gift,'후원 감사가 꺼져 있어요')}`;
    }catch{talkAt=Date.now()+5000;}
    finally{busy.delete('talk');}
  }

  // ── 지금 들어가기 ──
  $('#start',root).onclick=e=>void once('start',e.currentTarget,async()=>{
    const off=now().bot.trouble?.kind==='off';
    const bot=await api('/api/live-bot',{accountId:id,...(off?{wake:true}:{recheck:true})});
    if(!active())return;
    if(!bot.liveId&&!bot.trouble)notify('아직 켜진 방송이 없어요. 스푼에서 방송을 켜면 저절로 들어가요.');
    else if(bot.trouble)notify(bot.trouble.text);
    await ctx.refresh();
  });

  const offSync=syncNotices($('#warnings',root));
  const quota=mountQuotaChoice({host:$('#warnings',root),save:v=>api('/api/open-room/quota-choice',v),refresh:async()=>{room=await api('/api/open-room');quota.update(room.quota);},toast:notify});
  const look=watchRoom(ctx,r=>{room=r;quota.update(r.quota);});
  const floor=()=>{const c=$('.mkCat.sit',root),p=$('#preview',root),s=$('.previewStage',root);if(c)c.style.setProperty('--floor',(p.clientHeight-s.offsetTop-s.offsetHeight)+'px');};
  const size=new ResizeObserver(floor);size.observe($('#preview',root));size.observe($('.previewStage',root));
  // 휴대폰에서는 [지금 방송에 들어가기]가 준비 세 칸 바로 아래에 있어요.
  const narrow=matchMedia('(max-width:599px)');
  function place(){const r=$('.ready',root);if(narrow.matches)$('#modes',root).after(r);else $('.previewStage',root).after(r);floor();}
  narrow.addEventListener('change',place);place();
  mountKeep({root,id,room:()=>ctx.current().bot.liveId,changed(){if(!active())return;void load();talkAt=0;void talk();}});
  paintPlays();void load();void talk();
  if(['pack','easeHistory'].includes(ctx.target))$('#'+ctx.target,root).click();

  return {active,dispose(){offSync();size.disconnect();narrow.removeEventListener('change',place);quota.close?.();},update(state,bot){
    const name=state.bridge.account?.nickname||'',off=bot.trouble?.kind==='off',none=!bot.settings;
    const spoon=joined(bot,name);ready(0,spoon,!spoon?'눌러서 연결해요':name?`${name} 계정이에요`:'연결돼 있어요');
    ready(1,!off&&!none,none?'기록을 먼저 만들어요':off?'꺼져 있어요':'켜져 있어요');
    const seen=managerSeen(id);ready(2,seen,seen?'지정했어요':'첫 방송 뒤에 해요');
    put($('.host',root),name);
    const rest=state.updateReserved||bot.trouble;
    put($('.mkState span',root),state.updateReserved?'업데이트를 기다려요':off?'꺼져 있어요':rest?'쉬고 있어요':'방송을 기다려요');
    $('.mkState',root).classList.toggle('rest',!!rest);
    put($('#titleNeed span',root),off?'봇을 켜면 방송에 저절로 들어가요':'스푼에서 방송을 켜면 저절로 들어가요');
    put($('#start span',root),off?'봇 켜고 들어가기':'지금 방송에 들어가기');
    paintStorage(root,bot,{name});
    // 처음 안내나 다른 창에서 설정이 바뀌면 켜진 표시와 미리 보기를 다시 읽어요
    const saved=JSON.stringify(bot.settings);if(saved!==savedKey){savedKey=saved;talkAt=0;void load();}
    paintJobs();void look();void talk();
  }};
}
