// 먼치킨 봇의 방송 중 화면에서 무무와 다른 칸(2026-12-23 — 시안 뼈대 0-shape.js 와 같은 자리 · 이름).
//  왼쪽 ‘방금 한 일’, 지금 곡 줄, 아래 줄(봇 소리 · 노래 소리 · 최초 박제판 · 방송에서 나가기). 나머지는 bbang/screens/live.js 를 그대로 써요.
import {ico} from '/bot/v/476f00c527e3/bbang/icons.js';
import {$,ask,dialog,esc,notify} from '/bot/v/476f00c527e3/bbang/ui/common.js';
import {api} from '/bot/v/476f00c527e3/bbang/api.js';
import {mountQuotaChoice} from '/bot/v/476f00c527e3/quota-choice-ui.js';
import {cat,node,put,scene,spoonDialog,watchRoom} from './parts.js';
import {syncNotices} from './sync.js';
import {mountTimers} from './timers.js';
import {mountRoutine} from './routine.js';
import {windowButton} from './windows.js';

const n=v=>Number(v||0).toLocaleString('ko-KR');
const who=r=>r.name?r.name+'님':'청취자';
// 몰려온 분들께 한 글로 인사하면 첫 분 이름과 사람 수가 와요
const whom=r=>who(r)+(r.name&&r.n>1?` 외 ${n(r.n-1)}명`:'');
// 엔진이 결과를 확인하고 센 일(bot-face-live.mjs doings)을 글로 바꿔요.
const WORDS={
  greet:r=>['UserRound',`${whom(r)}께 인사했어요`,'들어왔어요'],
  bye:r=>['UserRound',`${whom(r)}께 잘 가라고 했어요`,'나갔어요'],
  thanks:r=>['Gift',`${who(r)}께 감사했어요`,r.count?`${n(r.count)}스푼`:'후원'],
  cheer:r=>r.kind==='follow'?['Sparkles',`${who(r)}께 감사했어요`,'팔로우']:['Heart',`${who(r)} 좋아요에 답했어요`,r.count>1?`${n(r.count)}개`:'좋아요'],
  reply:r=>/^!신청곡/.test(r.command)?['Music2',`${who(r)} 신청곡에 답했어요`,r.command]:!r.name?['MessageCircle','누르신 일을 했어요',r.command||'채팅']:['MessageCircle',`${who(r)}께 답했어요`,r.command||'채팅'],
  bank:r=>['Wallet',r.name?`${who(r)} 통장에 넣었어요`:'통장에 넣었어요',`${n(r.n)}스푼`],
  games:()=>['Trophy','놀이를 시작했어요','놀이'],
  recovered:r=>['Search','놓친 후원을 채워 넣었어요',`${n(r.n)}건`],
  bakje:r=>['Images',r.name?`${who(r)}을 박제했어요`:'최초 박제판을 채웠어요','최초 박제판']
};
const ago=at=>{const s=Math.max(0,Math.floor((Date.now()-at)/1000));return s<60?'방금':s<3600?Math.floor(s/60)+'분 전':Math.floor(s/3600)+'시간 전';};

export function mountLive(ctx,{liveId,accountId,run,songs}){
  const {root,active}=ctx,now=()=>ctx.current();
  // 왼쪽 칸
  const did=$('#v13',root);
  did.classList.add('mkDid');did.setAttribute('aria-label','방금 한 일');
  $('.liveGrid',root).classList.add('mkGrid');
  $('.vActions',did).remove();
  did.prepend(node(`<div class="mkRoom">${scene}${cat('peek')}<p><b></b><small></small></p></div>`),node('<h2 class="mkDidHead">방금 한 일</h2>'),node('<ul class="mkDidList"></ul>'));
  did.append(node(`<div class="row vActions"><button type="button" class="primary" id="vSnap">${ico('MessageCircle')}봇 반응 확인</button><button type="button" id="vAccount">${ico('Settings')}<span>봇 설정</span></button></div>`));
  $('.liveInfo',root).append(node(cat('peek')));
  $('#vAccount',root).onclick=()=>ctx.navigate('bot');
  $('#vSnap',root).onclick=()=>{
    const box=dialog('봇 반응 확인','<div class="mkLog" tabindex="0">불러오는 중이에요…</div>','mkDialog');
    api('/api/bot/reaction-log').then(({rows})=>{
      if(!box.open)return;
      $('.mkLog',box).innerHTML=rows.slice(0,100).map(r=>`<section><b>${esc(r.name)} ${esc(r.text)}</b>${(r.steps||[]).map(x=>`<p>${esc(x.title)} ${esc(x.result)}</p>`).join('')}</section>`).join('')||'<p class="quiet">아직 반응한 것이 없어요.</p>';
    }).catch(e=>{if(box.open)$('.mkLog',box).textContent=e.message;});
  };
  $('#signal',root).title='봇 연결 확인하고 다시 연결하기';
  $('#signal',root).onclick=()=>spoonDialog({name:now().state.bridge.account?.nickname,live:true});

  // 아래 줄
  root.append(node(`<footer class="row mkFoot"><button type="button" class="channel" id="mkSound" role="switch" aria-checked="true" title="효과음과 읽어 주는 소리를 켜고 꺼요">${ico('Volume2')}<span class="micLabel">봇 소리</span><i class="micDot"></i><b class="micState">켜짐</b></button>
    <button type="button" class="channel" id="mkSong" title="신청곡 소리 크기를 바꿔요">${ico('Music2')}<span class="micLabel">노래 소리</span><b class="micState">—</b></button><div class="grow"></div>
    <button type="button" class="soft" id="mkBoard">${ico('Images')}최초 박제판</button>
    <button type="button" class="soft" id="end">${ico('Square')}<span>방송에서 나가기</span></button></footer>`));
  $('#mkBoard',root).onclick=()=>ctx.navigate('play','firstboard');
  $('#mkSound',root).onclick=()=>run('botSound',async()=>{
    const r=await api('/api/live-bot/sound',{accountId,on:now().bot.soundOn===false});
    now().bot.soundOn=r.on;paintSound();notify(r.on?'봇 소리를 켰어요.':'봇 소리를 껐어요. 채팅 답은 그대로 해요.');
  });
  function paintSound(){
    const on=now().bot.soundOn!==false,b=$('#mkSound',root);
    b.setAttribute('aria-checked',String(on));b.classList.toggle('off',!on);put($('.micState',b),on?'켜짐':'꺼짐');
  }
  let volume=null;
  $('#mkSong',root).onclick=()=>{
    if(volume==null)return notify('신청곡을 켜면 소리 크기를 바꿀 수 있어요. 놀이 → 신청곡에서 켜 주세요.');
    const box=dialog('노래 소리',`<label class="mkVolume"><input type="range" min="0" max="100" step="1" value="${volume}" aria-label="노래 소리 크기"><b>${volume}%</b></label><p class="quiet">다음 곡도 이 크기로 나와요.</p>`,'mkDialog'),bar=$('input',box);
    let sending=false,want=null;
    async function send(){
      if(sending)return;sending=true;
      while(want!=null){const v=want;want=null;try{await api(`/api/bot/f/songs/yt/volume?dj=${accountId}&room=${liveId}`,{volume:v});if(!active())break;volume=v;put($('#mkSong .micState',root),v+'%');}catch(e){notify(e.message);bar.value=volume;put($('b',box),volume+'%');}}
      sending=false;
    }
    bar.oninput=()=>{put($('b',box),bar.value+'%');want=Number(bar.value);void send();};
  };

  // 이번 방송에서만 나가기 · 다시 들어오기. 엔진이 정말 나간 것을 확인한 뒤에만 화면이 바뀌어요.
  let going=false;
  $('#end',root).onclick=async()=>{
    if(going)return;
    const leave=!now().state.broadcast.left;
    going=true;
    try{
      if(leave&&!await ask('방송에서 나가기','먼치킨이 이번 방송에서 나갈까요?\n하던 놀이가 있으면 끝나요.\n다음 방송에는 다시 들어와요.','나가기'))return;
      if(!active())return;
      paintEnd(leave?'나가는 중…':'들어가는 중…');
      const r=await api('/api/live-bot/leave',{accountId,liveId,leave});
      notify(r.left?'이번 방송에서 나왔어요. 다음 방송에는 다시 들어와요.':'방송에 다시 들어왔어요.');
    }catch(e){if(active())notify(e.message);}
    finally{going=false;if(active())await ctx.refresh().catch(e=>notify(e.message));if(active())paintEnd();}
  };
  function paintEnd(text){
    const left=!!now().state.broadcast.left,b=$('#end',root);
    put($('span',b),text||(left?'다시 들어오기':'방송에서 나가기'));
    b.classList.toggle('primary',left);b.classList.toggle('soft',!left);b.disabled=going;
  }

  const offs=[syncNotices($('#warnings',root))]; // 화면을 떠날 때 풀 것
  // 놀이 칸이 열려도 '바로 하기'가 밀리지 않게, 놀이 칸은 바로 하기 아래에 둬요(시안).
  $('#quick14',root).after($('#game',root));
  // 왼쪽 칸 맨 아래. 왼쪽 칸이 없는 좁은 창과 휴대폰에서는 바로 하기 아래에 보여요(home.css).
  for(const host of [$('.mkDidList',root),$('.jobGrid',root)])offs.push(mountRoutine(host,{accountId,liveId,active}));
  queueMicrotask(()=>windowButton($('.chatHeadTools',root))); // 채팅 칸은 이 함수 바로 뒤에 그려져요

  // 도는 타이머는 신청곡 칸 맨 위. 도는 것이 없으면 자리도 없어요.
  const timerBox=node('<div class="mkTimerAt"></div>');$('#nowSong',root).parentElement.prepend(timerBox);
  const timers=mountTimers(timerBox,{accountId,liveId,active});
  const quota=mountQuotaChoice({host:$('#warnings',root),save:v=>api('/api/open-room/quota-choice',v),refresh:async()=>quota.update((await api('/api/open-room')).quota),toast:notify});
  const look=watchRoom(ctx,r=>quota.update(r.quota));
  let seen='';
  function paintDid(){
    const d=now().bot.did,b=now().state.broadcast,ok=now().bot.connected;
    put($('.mkRoom b',root),b.left?'방송에서 나왔어요':ok?'먼치킨이 듣고 있어요':'방송에 연결하고 있어요');
    put($('.mkRoom small',root),b.left?'다음 방송에는 들어와요':`답 ${n(d?.replies)}개 · 놀이 ${n(d?.games)}판`);
    const rows=(d?.rows||[]).filter(r=>WORDS[r.key]),key=rows.map(r=>r.seq+ago(r.at)).join();
    if(key===seen&&did.dataset.painted)return;
    seen=key;did.dataset.painted='1';
    $('.mkDidList',root).innerHTML=rows.map(r=>{const [icon,title,small]=WORDS[r.key](r);return `<li data-key="${r.key}">${ico(icon)}<div><b title="${esc(title)}">${esc(title)}</b><small>${esc(small)}</small></div><time>${ago(r.at)}</time></li>`;}).join('')||'<li class="mkNone"><div><small>먼치킨이 한 일이 여기에 보여요</small></div></li>';
  }
  return {
    update(){paintDid();paintSound();if(!going)paintEnd();timers.update();void look();},
    // 나가 있는 동안은 방송 이름만 남기고 숫자를 비워요.
    phase:()=>now().state.broadcast.left?'방송에서 나왔어요':'',
    signal(trouble){if(!trouble)put($('#signal small',root),now().state.broadcast.left?'나와 있어요':'봇 연결 좋음');},
    sound(){if(now().bot.soundOn===false)throw Error('봇 소리가 꺼져 있어요. 아래 ‘봇 소리’를 켠 뒤 눌러 주세요.');},
    // 지금 곡 한 줄(시안 .mkSong). 단추 이름표(songPause · nextSong)가 무무와 같아서 누르는 일도 같아요.
    song(data,{control,paused,status}){
      volume=Number.isFinite(data.yt?.volume)?data.yt.volume:null;
      put($('#mkSong .micState',root),volume==null?'꺼짐':volume+'%');
      const p=data.playing;if(!p)return;
      const t=data.yt?.now,far=t?.dur>0?Math.min(100,t.pos/t.dur*100):0,by=p.rest?p.artist:(p.nickname?p.nickname+'님 신청':p.artist||'');
      $('#nowSong',root).innerHTML=`<div class="mkSong"><span class="mkDisc">${ico('Music2')}</span><div><b class="cut" title="${esc(p.title)}">${esc(p.title)}</b><small class="cut">${esc(status==='지금 곡'||status==='재생 중'?by:status+' · '+by)}</small></div>${control?`<button type="button" class="icon" id="songPause" aria-pressed="${paused}" aria-label="${paused?'다시 틀기':'멈추기'}">${ico(paused?'Play':'Pause')}</button>`:''}<button type="button" class="icon" id="nextSong" aria-label="다음 곡">${ico('SkipForward')}</button></div>${far?`<i class="mkBar"><i style="width:${far.toFixed(1)}%"></i></i>`:''}`;
    },
    // 메모: 봇에는 메모 창이 없어서 이 자리에서 적어요. 적는 대로 봇 기록 폴더에 남고 백업에 들어가요(/api/live-bot/memo).
    //  예전에 화면에만 적어 둔 메모가 있으면 처음 열 때 한 번 옮기고, 옮긴 것을 확인한 뒤에 화면 것을 지워요.
    async memo(){
      const key='munchkin.memo.'+accountId;let before='',now;try{before=localStorage.getItem(key)||'';}catch{}
      try{
        now=await api('/api/live-bot/memo');
        if(before){if(!now.saved)now=await api('/api/live-bot/memo',{accountId,text:before,carry:true});if(now.text===before)try{localStorage.removeItem(key);}catch{}}
      }catch(e){notify(e.message);return;}
      // 이미 열려 있으면 그 창을 써요(단추와 단축키를 잇따라 눌러도 창이 둘이 되지 않게).
      const opened=document.querySelector('dialog[open] .mkMemo');if(opened){opened.focus();return;}
      const box=dialog('메모','<textarea class="mkMemo" rows="9" maxlength="5000" aria-label="메모" placeholder="방송하면서 기억할 것을 적어요"></textarea><small role="status"></small>','mkDialog'),t=$('textarea',box);
      t.value=now.text;t.focus();
      // 적는 동안은 잠깐 모아서 한 번에 저장하고, 창을 닫으면 남은 글을 바로 저장해요. 저장은 한 번에 하나씩이라 순서가 바뀌지 않아요.
      let kept=now.text,timer=0,job=Promise.resolve();const say=text=>put($('small[role]',box),text);
      const save=()=>{clearTimeout(timer);job=job.then(async()=>{
        const text=t.value;if(text===kept)return;
        try{await api('/api/live-bot/memo',{accountId,text});kept=text;say(t.value===text?'저장했어요':'');}
        catch(e){say('저장하지 못했어요. 글을 복사해 두세요.');if(!box.open)notify(e.message);}
      });};
      t.oninput=()=>{say('');clearTimeout(timer);timer=setTimeout(save,500);};
      box.addEventListener('close',save,{once:true});
    },
    dispose(){for(const off of offs)off();}
  };
}
