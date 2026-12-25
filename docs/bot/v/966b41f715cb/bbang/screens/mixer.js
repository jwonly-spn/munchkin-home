import {mountCare} from '../ui/voice-care.js';
import {motion,accepted} from '../ui/motion.js';
import {api} from '../api.js';
import {ico} from '../icons.js';
import {$,notify,dialog,toggle} from '../ui/common.js';
import {onKeyAction,paintKeyHints} from '../../keymap.js';
import {voices} from './audio.js';
import {openMic} from './auto-relive.js';

const channels=[['mic','마이크','Mic'],['pc','PC 소리','Monitor'],['effect','효과음','AudioLines']];
const echoes=[['off','끄기'],['soft','약하게'],['karaoke','노래방']];
const choices=(id,list)=>list.map(([value,name])=>`<button data-fx="${id}" data-choice="${value}">${name}</button>`).join('');
// 목소리 효과 판(2026-12-22 시안 B): 에코 · 목소리 바꾸기 · 노래 박자 맞추기를 한 판에 큰 단추로. 아래 줄에는 [목소리 효과] 한 단추.
const voiceChoices=voices.map(([k,n])=>[k,k==='off'?'그대로':n]);
const fxRow=(name,help,body)=>`<div class="fxRow"><div class="fxName">${name}<small>${help}</small></div><div class="fxPills">${body}</div></div>`;
const strip=([id,name],i)=>`<div class="strip"><div class="between"><button id="${id}Muted" data-mute="${i}" aria-label="${name} 음소거"></button><output for="${id}Volume"></output></div>
  <input type="range" aria-label="${name} 크기" id="${id}Volume" data-level="${i}" min="0" max="100">
  <div class="meter"><i></i></div><small></small><div class="db"><span>−60</span><span>−36</span><span>−18</span><span>−6</span><span>0 dB</span></div></div>`;

import {openCapture} from './capture.js';
import {openDrawing} from './drawing.js';

export function mixer(ctx) {
  const {root}=ctx;
  const sw=window.studioWindow;
  const buttons=channels.map(([,name],i)=>`<button class="channel icon" aria-label="${name} 크기" title="${name}" data-volume="${i}"></button>`);
  const isCall=ctx.state.broadcast.mode==='livecall';
  const bar=(button,name,id)=>`<div class="callLevel">${button}<label><span>${name}<output></output></span><input id="bar-${id}" aria-label="${name} 음량" type="range" min="0" max="100"></label></div>`;
  if(isCall)channels.forEach(([id,name],i)=>{buttons[i]=bar(buttons[i],name,id);});
  if(isCall)buttons.push(bar(ico('Users'),'라이브콜','call'));
  root.insertAdjacentHTML('beforeend',`<section class="pane mixerPanel" id="mixer" hidden>
    <div class="between"><h2>소리 믹서</h2><button class="plain" id="monitor">입력 점검 · 모니터</button><button class="icon" id="closeMix" aria-label="믹서 닫기">${ico('X')}</button></div>
    <div class="mixGrid">${channels.map(strip).join('')}</div></section>
    <section class="pane mixerPanel" id="fxPanel" hidden aria-label="목소리 효과">
    <div class="between"><h2>목소리 효과</h2><kbd data-key-hint="studio.voice"></kbd><button class="line" aria-label="목소리 효과 닫기" id="closeFX">닫기</button></div>
    <p hidden>목소리 효과는 방송 전에 방송모드에서 ‘마이크만’, ‘마이크 + PC’ 또는 ‘마이크 + 앱’을 고르면 쓸 수 있어요. 방송을 마친 뒤 바꿔 주세요.</p>
    ${fxRow('에코','목소리 울림',choices('echo',echoes))}
    ${fxRow('목소리 바꾸기','재미있는 목소리',choices('voice',voiceChoices))}
    ${fxRow('노래 박자 맞추기','노래와 내 목소리가<br>어긋날 때',`<button id="offSync">끄기</button><button id="autoSync">자동</button><button id="manualSync">직접 맞추기</button>
      <span class="row fxMs"><button id="decrease" aria-label="0.01초 줄이기">−</button><b id="msNum"></b><button id="increase" aria-label="0.01초 늘리기">+</button></span>`)}</section>
    <footer class="row ${isCall?'callBar':''}">${buttons[0]}<button id="voiceFx" class="voiceFx" aria-controls="fxPanel" aria-expanded="false"><span class="l1">${ico('Sparkles')}목소리 효과${ico('ChevronUp')}</span><span class="l2"></span></button>
    ${(isCall?buttons.slice(1):[buttons[1]]).join('')}<div class="grow"></div>
    <button class="soft" id="catch12" aria-label="캐치마인드" title="캐치마인드(PLUS)">${ico('Pencil')}캐치마인드</button>
    <button class="soft" id="auto12" title="장면 자동 찍기(자동 박제) 켜기·끄기">${ico('Camera')}장면 자동 찍기<i class="dot" aria-hidden="true"></i><small></small></button>
    <button class="soft" id="cap12" title="찍은 장면 보기·저장, 자동 찍기 설정">${ico('Images')}찍은 장면</button>
    <button class="soft" id="mixButton" title="믹서(마이크·PC 소리·효과음 크기)" aria-label="믹서" aria-controls="mixer" aria-expanded="false">${ico('SlidersHorizontal')}믹서</button>
    <button class="soft" id="end">${ico('Square')}<span>방송 종료</span></button></footer>`);
  const care=mountCare(ctx);
  paintKeyHints(root);
  let state=ctx.state,working=false,changes=[],capture,checking=false,checkAt=0;
  const all=q=>root.querySelectorAll(q);
  const livecall=()=>state.broadcast.mode==='livecall';
  const split=()=>state.inputMixer.settings.mode==='split'||livecall();
  const group=$('#bar-call');
  let callGains,callGuests=[],groupBusy=false;
  let draining, micJob, callMuted, callSeq=0;
  let micReview=false;
  function drawSlash(button){
    const slash=button.querySelector('path[d="m2 2 20 20"]');
    motion(slash,{strokeDasharray:['0 32','32 32']},150);
  }
  function receiveCall(view){
    const snap=view?.snapshot;
    callGains=view?.phase==='live'&&!view.stale&&snap?.liveId===state.broadcast.liveId?view.gains:null;
    callGuests=view?.phase==='live'&&!view.stale&&snap?.liveId===state.broadcast.liveId?snap.guests??[]:[];
    callMuted=view?.armed&&view.page&&!view.stale&&view.phase==='live'&&snap?.liveId===state.broadcast.liveId
      &&typeof snap.me?.muted==='boolean'?snap.me.muted:undefined;
  }
  async function readCall(){
    const seq=++callSeq;
    let result;
    try{result=await window.studio?.livecall?.('state');}catch{result=null;}
    if(seq!==callSeq||!ctx.active()||!livecall())return;
    receiveCall(result?.ok?result.view:null);
    paint();
  }
  const stopCall=window.studio?.onLivecall?.(view=>{
    if(!ctx.active()||!livecall())return;
    ++callSeq;receiveCall(view);paint();
  });
  async function toggleCall(){
    try{
      const result=await window.studio.livecall('my-mic',{on:callMuted});
      if(!result?.ok)throw Error();
    }catch{if(ctx.active())notify('라콜 마이크를 바꾸지 못했어요.');}
    finally{
      await readCall();
      micJob=null;
      if(ctx.active())paint();
    }
  }
  function paint(){
    const {inputMixer:m,voiceEcho:e,voiceChange:v,effectMixer:fx}=state;
    const cfg=m.settings;
    channels.forEach(([id,name,icon],i)=>{
      const effect=i===2,call=!effect&&livecall();
      const available=effect?!!fx:call?Number.isFinite(callGains?.[id]):split()&&(i!==1||cfg.pcEnabled);
      const muted=effect?fx?.muted:call?i===0&&callMuted:cfg[id+'Muted']||(!i&&(m.pressMuted||m.micQuiet)),volume=effect?fx?.volume:call?Math.round(100*(callGains?.[id]??0)):cfg[id+'Volume'];
      const channel=$('[data-volume="'+i+'"]')||document.createElement('button'),mute=$('#'+id+'Muted'),input=$('#'+id+'Volume');
      const panel=mute.closest('.strip');
      input.disabled=!available;
      mute.disabled=call?i!==0||callMuted==null||!!micJob:!available;
      const newlyMuted=!call&&!i&&available&&muted&&mute.getAttribute('aria-pressed')==='false';
      mute.setAttribute('aria-pressed',String(!!muted));
      const iconName=muted?i?'VolumeX':'MicOff':icon,glyph=ico(iconName);
      const compact=panel.classList.contains('compact');
      const caption=compact?(muted?'음소거 해제':'음소거'):name;
      if(mute.dataset.face!==iconName+caption){
        mute.dataset.face=iconName+caption;
        mute.innerHTML=glyph+caption;
        if(newlyMuted)drawSlash(mute);
      }
      mute.setAttribute('aria-label',name+(muted?' 음소거 해제':' 음소거'));
      if(!input.matches(':active'))input.value=volume??0;
      $('output',panel).textContent=available?input.value+'%':'—';
      const bar=$('#bar-'+id);
      if(bar){
        bar.disabled=!available;
        if(!bar.matches(':active'))bar.value=input.value;
        $('output',bar.parentElement).textContent=available?bar.value+'%':'—';
      }
      const measured=!effect&&!call&&available&&m.active&&!m[id+'Missing']&&Number.isFinite(m[id+'Peak']);
      const peak=measured&&!muted?m[id+'Peak']:0;
      $('.meter',panel).hidden=$('.db',panel).hidden=!measured;
      const width=(peak>0?Math.min(100,Math.max(0,(20*Math.log10(peak)+60)/.6)):0)+'%';
      $('.meter i',panel).style.width=width;
      $('small',panel).textContent=call?(!available?'라콜 · 상태 확인 필요':muted?'라콜 · 음소거 중':'라콜')
        :!available?i===1&&!cfg.pcEnabled?'PC 소리 꺼짐':effect?'효과음 설정 확인':'따로 받기 필요'
        :muted?'음소거':effect?'PC 재생':m[id+'Missing']?'입력 끊김':peak>0?(20*Math.log10(peak)).toFixed(1)+' dB':'소리 없음';
      const tag=!call&&!i&&available?(micReview?'확인 필요':muted?'음소거':''):'';
      // 아래 줄(시안 B): [마이크 ● 켜짐](누르면 바로 켜짐/꺼짐) · [PC 소리 80%](누르면 크기). 라콜은 예전 그대로예요.
      const face=isCall?'':!i?(tag==='확인 필요'?tag:!available?'확인':muted?'꺼짐':'켜짐'):(!available?(i===1&&!cfg.pcEnabled?'꺼짐':'—'):muted?'음소거':volume+'%');
      if(channel.dataset.face!==iconName+tag+face){
        channel.dataset.face=iconName+tag+face;
        channel.innerHTML=isCall?glyph+'<i><b></b></i>'+(tag?'<span class="muMute">'+tag+'</span>':'')
          :glyph+'<span class="micLabel">'+name+'</span>'+(!i?'<i class="micDot" data-on="'+(face==='켜짐')+'"><b></b></i>':'')+'<b class="micState">'+face+'</b>';
        if(newlyMuted)drawSlash(channel);
      }
      const level=$('i b',channel);if(level)level.style.width=width;
      if(tag==='확인 필요')$('small',panel).textContent=tag;
      channel.title=name+' · '+($('output',panel).textContent)+(tag?' · '+tag:muted?' · 음소거':'');
      channel.setAttribute('aria-label',name+' 크기'+(tag?' · '+tag:''));
    });
    if(group&&!groupBusy&&!group.matches(':active')){
      const values=callGuests.map(g=>g.volume).filter(Number.isFinite);
      const mixed=new Set(values).size>1;
      group.disabled=!callGuests.length;
      group.value=values.length?Math.round(values.reduce((a,b)=>a+b)/values.length):0;
      const text=values.length!==callGuests.length?'확인 불가':mixed?'혼합':values.length?group.value+'%':'—';
      group.setAttribute('aria-valuetext',text);
      $('output',group.parentElement).textContent=text;
    }
    const check=$('#monitorInput');
    if(check){
      for(const [id,voice] of [['echo',e],['voice',v]]){
        const input=$('#monitor'+id,check);
        input.disabled=state.broadcast.mode!=='livecall';
        input.checked=!input.disabled&&!!voice.monitor;
      }
      $('#monitorHelp',check).hidden=state.broadcast.mode==='livecall';
      $('p',check).textContent=channels.slice(0,2).map(([id,name])=>name+' · '+$('#'+id+'Muted').closest('.strip').querySelector('small').textContent).join('　');
    }
    const target=v.now??v.temp?.voice??(v.on?v.voice:'off');
    const voice=v.applied??target;
    const echoStatus=state.broadcast.mode==='livecall'?e.livecall:e;
    const voiceName=id=>voices.find(([k])=>id===k)?.[1]||'꺼짐';
    const voiceText=v.failed?'적용 실패':v.applied==null&&'applied' in v&&target!=='off'?'확인 중':(v.temp&&voice===target?'임시 ':'')+voiceName(voice);
    const delay=echoStatus?.syncFailed?'적용 실패':!e.sync?'꺼짐':e.syncMs==null?'자동':e.syncMs/1000+'초';
    {
      const echoName=echoStatus?.failed?'적용 실패':echoes.find(([k])=>e.level===k)?.[1]||'끄기';
      const summary=split()?['에코 '+echoName,'목소리 '+(['꺼짐','끄기'].includes(voiceText)?'그대로':voiceText),'박자 '+(delay==='꺼짐'?'끄기':delay)].join(' · '):'지금 방송모드에선 못 써요';
      const fxButton=$('#voiceFx');
      $('.l2',fxButton).textContent=summary;
      fxButton.title=split()?'에코 · 목소리 바꾸기 · 노래 박자 맞추기':'누르면 왜 못 쓰는지 알려 줘요';
      fxButton.classList.toggle('accent',split()&&(echoName!=='끄기'||!['꺼짐','끄기'].includes(voiceText)));
    }
    for(const button of all('[data-fx]'))button.setAttribute('aria-pressed',button.dataset.choice===(button.dataset.fx==='echo'?(echoStatus?.failed?'off':e.level):(v.failed&&!v.applied?'off':voice)));
    $('#msNum').textContent=delay;
    $('#autoSync').setAttribute('aria-pressed',e.sync&&e.syncMs==null);
    $('#offSync').setAttribute('aria-pressed',!e.sync);
    $('#manualSync').setAttribute('aria-pressed',!!e.sync&&e.syncMs!=null);
    $('.fxMs').classList.toggle('dim',!(e.sync&&e.syncMs!=null));
    $('#decrease').disabled=!e.sync||!e.syncMs;
    $('#increase').disabled=e.sync&&e.syncMs===1000;
    $('#fxPanel p').hidden=split();
    for(const row of all('.fxRow'))row.hidden=!split();
  }
  // 자리 비움 등 다른 요청에서 저장한 값을 지키도록 조작한 항목만 보낸다.
  function change(path,patch,key,micToggle=false){
    if(!split()&&path.startsWith('/api/voice'))return open('fxPanel');
    const pending={path,patch,key,micToggle};
    if(key&&changes.at(-1)?.key===key)changes[changes.length-1]=pending;
    else changes.push(pending);
    if(!working)draining=drain();
    return draining;
  }
  async function drain(){
    working=true;
    try{
      do{
        while(changes.length&&ctx.active()){
          const job=changes.shift();
          const slow=job.micToggle&&setTimeout(()=>{
            if(ctx.active()){micReview=true;paint();}
          },1200);
          try{
            state=await api(job.path,job.patch(state));
            if(job.micToggle)micReview=false;
            if(ctx.active()&&!changes.length)paint();
          }catch(error){
            if(job.micToggle)micReview=true;
            if(ctx.active()){notify(error.message);paint();}
          }finally{if(slow)clearTimeout(slow);}
        }
        if(ctx.active())await ctx.refresh().catch(error=>notify(error.message));
      }while(changes.length&&ctx.active());
    }finally{working=false;}
  }
  function open(id,channel){
    const mix=$('#mixer'),fx=$('#fxPanel');
    const compact=channel!=null;
    if(compact&&mix.dataset.single===String(channel)){open('');return;}
    if(compact){
      mix.dataset.single=channel;
      mix.style.left=($('[data-volume="'+channel+'"]').getBoundingClientRect().left-8)+'px';
    }else delete mix.dataset.single;
    for(const [i,panel] of [...all('.strip')].entries()){
      panel.hidden=compact&&i!==channel;
      panel.classList.toggle('compact',compact&&i===channel);
    }
    $('h2',mix).textContent=compact?channels[channel][1]:'소리 믹서';
    mix.hidden=id!=='mixer';fx.hidden=id!=='fxPanel';
    paint();
    root.classList.toggle('expanded',id==='mixer'&&!compact);
    root.classList.toggle('fxOpen',id==='fxPanel');
    $('#mixButton').setAttribute('aria-expanded',!mix.hidden&&!compact);
    $('#voiceFx').setAttribute('aria-expanded',!fx.hidden);
    if(compact){
      const level=$('[data-level="'+channel+'"]'),mute=$('[data-mute="'+channel+'"]');
      (level.disabled?mute:level).focus();
    }else if(id)$('#'+id+' button').focus();
  }
  $('#monitor').onclick=()=>{
    const box=dialog('입력 점검 · 모니터','<div id="monitorInput"><p></p><p id="monitorHelp">일반 방송 중에는 내 소리를 들을 수 없어요. 방송 전 ‘마이크 + PC’의 입력 점검이나 라콜 방송에서 쓸 수 있어요.</p>'+toggle('monitorecho','내 울림 듣기',false)+toggle('monitorvoice','변조 목소리 듣기',false)+'</div>');
    paint();
    box.onchange=({target})=>{
      const monitor=target.checked;
      change(target.id==='monitorecho'?'/api/voice-echo':'/api/voice-change',()=>({monitor}));
    };
  };
  function outside(event){
    if(ctx.active()&&$('#mixer[data-single]')&&!event.target.closest('#mixer,[data-volume]'))open('');
  }
  document.addEventListener('click',outside,true);
  $('#mixButton').onclick=()=>open($('#mixer').hidden||$('#mixer[data-single]')?'mixer':'');
  $('#closeMix').onclick=()=>{open('');$('#mixButton').focus();};
  $('#closeFX').onclick=()=>{open('');$('#voiceFx').focus();};
  root.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||e.isComposing)return;
    const compact=$('#mixer[data-single]');
    if(compact){const i=compact.dataset.single;open('');$('[data-volume="'+i+'"]').focus();return;}
    if(root.classList.contains('expanded')||root.classList.contains('fxOpen'))$('#'+($('#mixer').hidden?'closeFX':'closeMix')).click();
  });
  if(group){
    group.title='현재 게스트 전체 소리 크기';
    group.setAttribute('aria-label',group.title);
    group.oninput=()=>{
      group.setAttribute('aria-valuetext',group.value+'%');
      $('output',group.parentElement).textContent=group.value+'%';
    };
    group.onchange=async()=>{
      if(groupBusy||!ctx.active())return;
      const liveId=state.broadcast.liveId,volume=+group.value;
      groupBusy=group.disabled=true;
      try{
        for(const {id:userId} of callGuests){
          if(!ctx.active()||state.broadcast.liveId!==liveId)return;
          const r=await window.studio.livecall('guest-volume',{liveId,userId,volume});
          if(!r?.ok)throw Error();
        }
      }catch{if(ctx.active())notify('게스트별 소리 크기를 확인해 주세요.');}
      finally{groupBusy=false;if(ctx.active())await readCall();}
    };
  }
  channels.forEach(([id],i)=>{
    const input=$('#'+id+'Volume');
    const channelButton=$('[data-volume="'+i+'"]');
    // 마이크는 누르면 바로 켜짐/꺼짐(시안 B). 크기는 [믹서]에서 바꿔요. 라콜은 예전처럼 작은 막대 창을 열어요.
    // 바로 켜고 끌 수 없을 때(기본 입력 등으로 #micMuted 잠김)도 예전처럼 작은 창을 열어 줘요(12/22).
    if(channelButton)channelButton.onclick=()=>!i&&state.inputMixer.micQuiet?void openMic(state).catch(e=>notify(e.message)):!i&&!livecall()&&!$('#micMuted').disabled?$('#micMuted').click():open('mixer',i);
    const gain=async volume=>{
      try{
        const r=await window.studio.livecall('gain',{liveId:state.broadcast.liveId,channel:id,volume});
        if(!r?.ok)throw Error();
        if(ctx.active()&&r.view){receiveCall(r.view);paint();}
      }catch{if(ctx.active()){notify('라콜 음량을 확인해 주세요.');void readCall();}}
    };
    const set=value=>livecall()&&i<2&&value!=null?gain(value):i===2?change('/api/effect-mixer',s=>({...s.effectMixer,...(value==null?{muted:!s.effectMixer.muted}:{volume:value})}),value==null?null:id)
      :change('/api/input-mixer',s=>{
        const cfg=s.inputMixer.settings;
        return {forLive:ctx.state.broadcast.liveId,requireSplit:true,...(value==null?{[id+'Muted']:!cfg[id+'Muted']}:{[id+'Volume']:value})};
      },value==null?null:id,i===0&&value==null);
    $('#'+id+'Muted').onclick=()=>{
      if(!i&&state.inputMixer.micQuiet)return void openMic(state).catch(e=>notify(e.message)); // 자동 리방이 끈 마이크
      if(i===2||!livecall())return set();
      if(i===0&&callMuted!=null&&!micJob){micJob=toggleCall();paint();}
    };
    const bar=$('#bar-'+id);
    if(bar){
      bar.oninput=()=>{$('output',bar.parentElement).textContent=bar.value+'%';input.value=bar.value;input.oninput();};
      bar.onchange=()=>{input.value=bar.value;input.onchange();};
    }
    let last;
    input.oninput=()=>{if(input.disabled)return;last=input.value;$('output',input.closest('.strip')).textContent=last+'%';set(Number(last));};
    input.onchange=()=>{if(!input.disabled&&last!==input.value)set(Number(input.value));last=null;};
  });
  const echo=fn=>change('/api/voice-echo',s=>fn(s.voiceEcho));
  $('#voiceFx').onclick=()=>open($('#fxPanel').hidden?'fxPanel':'');
  for(const button of all('[data-fx]'))button.onclick=()=>{
    const {fx,choice}=button.dataset;
    if(fx==='voice')void change('/api/voice-change',()=>choice==='off'?{on:false}:{on:true,voice:choice});
    else void echo(()=>({level:choice}));
  };
  for(const [id,n] of [['increase',10],['decrease',-10]])$('#'+id).onclick=()=>echo(e=>({sync:true,syncMs:Math.max(0,Math.min(1000,(e.sync?e.syncMs??0:0)+n))}));
  $('#autoSync').onclick=()=>echo(()=>({sync:true,syncMs:null}));
  $('#manualSync').onclick=()=>echo(e=>({sync:true,syncMs:e.sync&&e.syncMs!=null?e.syncMs:100}));
  $('#offSync').onclick=()=>echo(()=>({sync:false}));
  document.body.dataset.program='studio';
  // 목소리 바꾸기 단축키: 켜고 끄기(예전 [변조] 단추와 같아요)
  const off=onKeyAction('studio.voice',()=>{
    if(split())accepted($('#voiceFx'));
    change('/api/voice-change',s=>({on:!s.voiceChange.on}));
  });
  $('#catch12').onclick=()=>openDrawing(ctx);
  $('#cap12').onclick=()=>openCapture(ctx);
  async function auto(toggle){
    if(checking||!sw?.capture)return;
    checking=true;
    $('#auto12').disabled=true;
    try{
      if(toggle&&capture&&!capture.locked)await sw.capture('settings',{enabled:!capture.settings.enabled});
      const data=await sw.capture('status');
      if(!ctx.active())return;
      capture=data;
      const frames=data.sessions.reduce((n,x)=>n+x.frames,0);
      $('#auto12 small').className='plusLabel';$('#auto12 small').textContent='PLUS';
      $('#auto12').title=data.locked?'장면 자동 찍기는 PLUS 기능이에요. 누르면 설정이 열려요.':(data.settings.enabled?'켜짐':'꺼짐')+' · 이번 방송 '+frames+'장 · 누르면 '+(data.settings.enabled?'꺼요':'켜요');
      $('#auto12').setAttribute('aria-pressed',!data.locked&&data.settings.enabled);
    }catch(error){if(ctx.active()&&toggle)notify(error.message);}
    finally{checking=false;if(ctx.active())$('#auto12').disabled=false;}
  }
  $('#auto12').onclick=()=>!capture||capture.locked?openCapture(ctx):auto(true);
  return {async leave(){
    while(working||micJob)await Promise.all([draining,micJob]);
  },dispose(){care.dispose();stopCall?.();off();document.removeEventListener('click',outside,true);},update(next){
    care.update(next);
    if(!working){
      state=next;
      if(typeof next.inputMixer?.settings?.micMuted==='boolean')micReview=false;
      if(livecall())void readCall();else callMuted=undefined;
      paint();
    }
    if(Date.now()>=checkAt){checkAt=Date.now()+5000;void auto(false);}
  }};
}
