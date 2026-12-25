import {$,dialog,esc,notify} from '../ui/common.js';
import {micRow,faultText} from '../../livecall-prep.js';
import {ico} from '../icons.js';

const send=async(name,args)=>{
  const r=await window.studio?.livecall(name,args);
  if(!r?.ok)throw Error(name==='guest-volume'?'게스트의 개별 소리 장치를 찾지 못했어요.':name==='arm'?faultText(r?.error):'라콜 상태를 확인하고 다시 시도해 주세요.');
  return r;
};
// 라콜은 PC 소리를 본체가 저절로 잡고, 끊기면 저절로 다시 잡는다(루프백 장치를 고를 일이 없다 — 골랐으면 오히려 겹친다)
export function loopback(view){
  const mic=view?.snapshot?.mic;
  const label=mic?.list.find(d=>d.id===mic.selected)?.label||'';
  if(!mic?.enabled)return '라콜 마이크를 확인해 주세요.';
  if(['lost','fail'].includes(view.health?.pc))return 'PC 소리가 끊겼어요. 다시 연결하고 있어요.';
  if(view.health?.mix==='mic-only')return '목소리만 나가요. 노래와 효과음은 방송에 안 들어가요.';
  if(['suspended','closed','interrupted'].includes(view.health?.ctx))return '방송 소리가 멈췄어요. 다시 켜고 있어요.';
  if(/loopback|루프백|스테레오 믹스|stereo mix|wave out mix|what u hear|cable output|voicemeeter|^streaming\b/i.test(label))
    return '루프백 장치가 선택됐어요. PC 소리가 겹치지 않게 확인해 주세요.';
  if(view.health?.pc==='ok'&&view.health.mix==='ok'&&view.health.ctx==='running')return 'PC 소리 연결됨';
  return 'PC 소리 연결 확인 중';
}
// 비상구(늘 보인다): 무대나 엔진이 멈춰도 스푼 화면을 열어 게스트를 받고 방송을 끝낼 수 있다 — 라콜 알림 글이 모두 이 단추를 말한다
const SPOON='<button class="soft" data-spoon>스푼 화면 열기</button>';

let queue=Promise.resolve();
export function callPrep(ctx,changed){
  $('#mic').insertAdjacentHTML('afterend','<div id="callMic" class="pane" hidden><label class="between">라콜 마이크<select></select></label><small></small><button class="soft" hidden>다시 시도</button></div>');
  const host=$('#callMic'),select=$('select',host),retry=$('button',host);
  let wanted=false,view,pending=false,error='',rev=0,key;
  const valid=()=>!pending&&!error&&view?.armed&&!view.stale&&micRow(view).ok;
  function paint(){
    if(!wanted||!ctx.active())return;
    const mic=view?.snapshot?.mic, options=JSON.stringify(mic?.list);
    if(key!==options){key=options;select.innerHTML=(mic?.list||[]).map(m=>`<option value="${esc(m.id)}">${esc(m.label)}</option>`).join('');}
    if(mic)select.value=mic.selected;
    select.disabled=pending||!mic?.list.length;
    $('small',host).textContent=error||(pending?'마이크 연결 중':loopback(view));
    retry.hidden=pending||valid();
    changed();
  }
  const off=window.studio?.onLivecall?.(v=>{if(wanted){view=v;paint();}});
  function run(name,args){
    const seq=++rev;
    pending=true;error='';paint();
    queue=queue.then(async()=>{
      if(seq!==rev)return;
      try{
        const r=await send(name,args);
        if(name!=='disarm'&&seq===rev)view=r.view||(await send('state')).view;
      }catch(e){if(seq===rev)error=e.message;}
      finally{if(seq===rev){pending=false;paint();if(ctx.active())changed();}}
    });
  }
  retry.onclick=()=>run('arm');
  select.onchange=()=>run('mic-set',{deviceId:select.value});
  return {valid,pending:()=>pending,paint,mode(on){
    $('#mic').hidden=on;
    if($('#sound'))$('#sound').hidden=on;
    host.hidden=!on;
    if(on!==wanted){wanted=on;view=null;run(on?'arm':'disarm');}
  },dispose(started){off?.();if(wanted&&!started){wanted=false;run('disarm');}}};
}

export function liveCall(ctx){
  const grid=$('.liveGrid'),room=ctx.state.broadcast.liveId;
  if(ctx.state.broadcast.mode!=='livecall')return;
  grid.classList.add('withCall');
  $('#progress').insertAdjacentHTML('beforebegin','<section class="pane" id="callStage" aria-label="라콜 무대"></section>');
  const host=$('#callStage');
  let view,key,drag,busy=false,dead=false,version=0;
  const valid=()=>ctx.active()&&!dead;
  const ready=()=>view?.armed&&view.page&&!view.stale&&view.phase==='live'&&room&&view.snapshot?.liveId===room;
  async function act(name,data={},done){
    if(!valid()||busy||!ready())return;
    busy=true;host.setAttribute('aria-busy','true');
    try{
      const r=await send(name,{...data,liveId:room});
      if(!valid())return;
      if(r.view)update(r.view);
      done?.(r);
    }catch(e){if(valid())notify(e.message);}
    finally{busy=false;host.removeAttribute('aria-busy');}
  }
  const person=(g,zone)=>`<button class="guest" draggable="true" data-zone="${zone}" data-id="${esc(g.id)}" title="${esc(g.name)}">
    ${g.pic?`<img src="${esc(g.pic)}" alt="">`:ico('Users')}<span class="cut">${esc(g.name)}</span>${zone==='ask'?'↑':''}</button>`;
  function update(v){
    if(!valid())return;
    version++;view=v;
    if(!ready()){drag=null;host.classList.remove('dragGuest');if(key!=='wait'){key='wait';host.innerHTML='<div class="between"><span>라콜 연결 확인 중</span>'+SPOON+'</div>';}return;}
    const {guests,asks,invites}=v.snapshot;
    const dj=ctx.current().state.bridge.account;
    const speaking=(p,level)=>!p?.muted&&level>0;
    const light=(el,on)=>{if(el){el.classList.toggle('speaking',on);el.setAttribute('aria-description',on?'발언 중':'');}};
    const lights=()=>{light($('.djSeat',host),speaking(v.snapshot.me,v.snapshot.mic?.level));for(const el of host.querySelectorAll('.guest[data-id]')){
      const row=guests.find(g=>g.id===el.dataset.id);light(el,speaking(row,row?.level));
    }};
    const now=JSON.stringify([guests.map(({level,volume,...g})=>g),asks,invites,v.snapshot.me,dj?.nickname,loopback(v)]);
    if(now===key||drag){lights();return;}
    key=now;
    const focus=host.contains(document.activeElement)?document.activeElement.dataset.id:null;
    host.innerHTML=`<div class="between"><h3>라콜 무대 <small>${guests.length} / 8</small></h3><button id="inviteGuest" ${guests.length>=8?'disabled':''}>초대하기</button></div>
      <div class="guestRow" data-to="stage"><div class="guest djSeat">${dj?.profile_url?`<img src="${esc(dj.profile_url)}" alt="">`:ico(v.snapshot.me?.muted?'MicOff':'Mic')}<b>DJ</b><span class="cut">${esc(dj?.nickname||'DJ')}</span></div>${guests.filter(g=>!g.muted).map(g=>person(g,'stage')).join('')||'<small>빈자리</small>'}</div>
      <div class="guestRow" data-to="mute">마이크 꺼짐 ${guests.filter(g=>g.muted).map(g=>person(g,'mute')).join('')}</div>
      <div class="guestRow asks"><b>신청 · ${asks.length}</b>${asks.map(g=>person(g,'ask')).join('')}${invites.map(g=>`<button data-cancel="${g.id}">${esc(g.name)} 초대 취소</button>`).join('')}</div>
      <div class="between"><small>${esc(loopback(v))}</small>${SPOON}</div>
      <div class="dropKick" data-to="kick">내리기</div>`;
    lights();
    if(focus)host.querySelector('[data-id="'+focus+'"]')?.focus();
  }
  function options(id){
    const {guests,asks}=view.snapshot,g=guests.find(g=>g.id===id),ask=asks.find(g=>g.id===id);
    if(!g&&!ask)return;
    if(!g&&guests.length<8)return act('accept',{userId:id});
    const box=dialog((g||ask).name,`<div class="s3stack">${g?`<label>소리 크기 <output>${g.volume==null?'확인 불가':g.volume+'%'}</output><input type="range" value="${g.volume??0}" aria-valuetext="${g.volume==null?'확인 불가':g.volume+'%'}" aria-label="소리 크기"></label>
      <button class="soft" id="guestMute" ${g.muted?'disabled':''}>음소거</button><button class="soft" id="guestKick">내리기</button>`:''}
      ${guests.filter(o=>o.id!==id&&(!g||!!o.muted===!!g.muted)).map(o=>`<button class="soft" data-seat="${o.id}">${esc(o.name)} · 자리 바꾸기</button>`).join('')}<small role="alert"></small></div>`);
    box.onclick=e=>{
      const b=e.target.closest('button');
      if(!b||busy)return;
      if(b.dataset.seat)act(g?'seat':'swap',{[g?'userId':'askId']:id,targetId:b.dataset.seat},()=>box.close());
      if(['guestMute','guestKick'].includes(b.id))act(b.id==='guestMute'?'mute':'kick',{userId:id},()=>box.close());
    };
    const range=$('input',box);
    if(range){
      const display=v=>{const text=v==null?'확인 불가':v+'%';range.setAttribute('aria-valuetext',text);$('output',box).textContent=text;};
      range.oninput=()=>display(range.value);
      range.onchange=async()=>{
        const volume=+range.value;
        range.disabled=true;
        await act('guest-volume',{userId:id,volume},()=>{g.volume=volume;});
        range.disabled=false;range.value=g.volume??0;display(g.volume);
        $('[role=alert]',box).textContent=volume===g.volume?'':'개별 소리 장치를 확인해 주세요.';
      };
    }
  }
  host.onclick=e=>{
    const b=e.target.closest('button');
    if(b&&'spoon' in b.dataset){send('show-spoon').catch(()=>{if(valid())notify('스푼 화면을 열지 못했어요.');});return;}
    if(!b||busy||!ready())return;
    if(b.dataset.id)options(b.dataset.id);
    if(b.dataset.cancel)act('cancel-invite',{userId:b.dataset.cancel});
    if(b.id==='inviteGuest')act('invitable',{},({list})=>{
      const box=dialog('초대하기',list.map(g=>`<button class="soft" data-invite="${g.id}">${esc(g.name)}</button>`).join('')||'초대할 청취자가 없어요.');
      box.onclick=e=>{if(e.target.dataset.invite)act('invite',{userId:e.target.dataset.invite},()=>box.close());};
    });
  };
  host.ondragstart=e=>{drag=e.target.closest('[data-id]')?.dataset;host.classList.toggle('dragGuest',!!drag&&drag.zone!=='ask');e.dataTransfer.setData('text/plain',drag?.id||'');};
  host.ondragend=()=>{drag=null;host.classList.remove('dragGuest');};
  host.ondragover=e=>{if(drag)e.preventDefault();};
  host.ondrop=e=>{
    e.preventDefault();
    host.classList.remove('dragGuest');
    if(!drag||!ready()){drag=null;return;}
    const {zone,id}=drag,to=e.target.closest('[data-to]')?.dataset.to,targetId=e.target.closest('[data-id]')?.dataset.id;
    drag=null;
    if(zone==='ask'&&to==='stage'){
      if(view.snapshot.guests.length<8)act('accept',{userId:id});
      else if(targetId)act('swap',{askId:id,targetId});
      else options(id);
    }else if(zone!=='ask'&&(to==='kick'||zone==='stage'&&to==='mute'&&!targetId))act(to,{userId:id});
    else if(zone!=='ask'&&zone===to&&targetId&&targetId!==id)act('seat',{userId:id,targetId});
  };
  const off=window.studio?.onLivecall?.(update);
  send('state').then(r=>{if(!version)update(r.view);}).catch(e=>{if(valid()&&!version)host.textContent=e.message;});
  return ()=>{dead=true;off?.();};
}
