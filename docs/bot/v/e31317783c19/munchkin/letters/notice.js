// 먼치킨 봇의 ‘추억앨범 편지함 열기’(2026-12-23). 무무는 방송 공지에 올리고, 봇은 공지를 바꾸는 공식 길이 없어 채팅으로 알려요.
//  자리 · 이름 · 누르는 횟수는 무무(bbang/screens/letter-notice.js)와 같아요. 채팅에 정말 나온 것을 확인한 뒤에만 보냈다고 해요.
//  스푼 채팅은 글 사이의 주소를 눌러 열 수 없어서(bot/features/letters.mjs) 인사 글과 주소를 두 채팅으로 나눠 보내요.
import {api} from '/bot/v/e31317783c19/bbang/api.js';
import {$,dialog,notify} from '/bot/v/e31317783c19/bbang/ui/common.js';

const MAX=200;   // 채팅 한 줄(엔진 /api/chat/send)
const greeting='추억앨범 편지함이 열렸어요!\n사진이랑 글로 소식을 전해주세요!';

export function mountNotice(ctx,{liveId,canAct,address,envelope}){
  const bridge=window.studioWindow,button=document.createElement('button');
  if(!bridge?.letters)return {update(){},tell(){notify('편지함은 PC의 먼치킨에서 열 수 있어요.');},dispose(){}};
  button.id='letterNotice';button.innerHTML=envelope+'추억앨범 편지함 열기';button.title='편지 쓰기 링크를 채팅으로 알려요.';
  $('#editLive',ctx.root).after(button);
  let box,busy=false;
  const available=()=>canAct()&&ctx.current().state.broadcast.liveId===liveId;
  const update=()=>{button.disabled=busy||!available();};
  update();

  async function open(){
    if(busy||box?.open||!available())return;
    const d=box=dialog('추억앨범 편지함 열기',`
      <p>먼치킨이 채팅에 링크를 올려요. 청취자는 링크를 눌러 사진과 글을 보낼 수 있어요.</p>
      <form class="editBroadcast" hidden>
        <label><span class="between">채팅 문구 <small data-count></small></span>
          <textarea rows="4" aria-describedby="letterLink"></textarea></label>
        <div id="letterLink"><small>이어서 따로 올라가는 링크</small><b></b></div>
        <small>채팅에 ‘!편지’를 쳐도 같은 링크가 나와요.</small>
        <button class="primary">편지함 열고 채팅에 알리기</button>
      </form><p role="status">편지함을 확인하고 있어요.</p>`,'letterEditor');
    const form=$('form',d),input=$('textarea',d),count=$('[data-count]',d),submit=$('.primary',d),status=$('[role=status]',d);
    // 못 여는 까닭 아래에 바로 갈 단추를 둬요: 로그인 전이면 로그인, 이용권이나 앨범이 없으면 이용권.
    function blocked(text,signIn){
      form.hidden=true;status.hidden=false;status.textContent=text;
      const b=document.createElement('button');b.className='primary';b.style.marginTop='14px';b.dataset.go=signIn?'0':'5';b.textContent=signIn?'로그인하기':'이용권 보기';
      b.onclick=()=>{d.close();ctx.navigate('settings',b.dataset.go);};
      status.after(b);
    }
    async function ready(){
      const bill=await bridge.account?.('billing').catch(()=>null);
      if(bill?.loggedOut){blocked('먼치킨 계정으로 로그인하면 편지함이 열려요.',true);return null;}
      if(!Array.isArray(bill?.albums))throw Error('편지함을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.');
      if(ctx.current().bot.plan?.album===false){blocked('추억앨범은 PRO로 쓸 수 있어요.');return null;}
      try{return await address(bridge);}
      catch(error){if(bill.albums.some(a=>a?.state==='active'))throw error;blocked('추억앨범을 만들면 편지를 받을 수 있어요.');return null;}
    }
    let album,url;
    try{
      const found=await ready();
      if(!found||!d.open)return;
      ({album,url}=found);
    }catch(error){status.textContent=error.message;return;}
    input.value=greeting;
    input.oninput=()=>{
      const left=MAX-input.value.trim().length;
      count.textContent=left<0?(-left)+'자 초과':left+'자 남음';
      submit.disabled=left<0||busy;
    };
    $('#letterLink b',d).textContent=url;
    form.hidden=false;status.hidden=true;input.oninput();
    d.oncancel=e=>{if(busy)e.preventDefault();};
    let parts=[];   // 보낸 채팅은 기억해요. 다시 눌러도 이미 나간 것은 또 보내지 않고, 모를 때는 같은 번호라 두 번 나가지 않아요.
    form.onsubmit=async e=>{
      e.preventDefault();
      if(busy||submit.disabled)return;
      const close=$('button[aria-label="닫기"]',d);
      busy=close.disabled=submit.disabled=input.readOnly=true;update();
      status.hidden=false;status.textContent='편지함을 열고 있어요.';
      let opened=false;
      try{
        const letters=async(action,data={})=>{
          if(!available()||!d.open)throw Error('방송 연결을 확인해 주세요.');
          const r=await bridge.letters(action,{album,...data});
          if(r?.loggedOut){blocked('먼치킨 계정으로 로그인하면 편지함이 열려요.',true);throw Error('먼치킨 계정으로 로그인하면 편지함이 열려요.');}
          if(!r?.ok)throw Error(r?.error||'편지함을 확인하지 못했어요.');
          return r;
        };
        const linked=await address(bridge);
        if(linked.album!==album||linked.url!==url)throw Error('연결된 앨범이 바뀌었어요. 창을 닫고 다시 열어 주세요.');
        await letters('live');
        const info=await letters('list');
        if(info.full)throw Error('편지함이 가득 찼어요. 받은 편지를 먼저 정리해 주세요.');
        if(info.settings?.on===false)await letters('settings',{on:true});
        if(!(await letters('box')).open)throw Error('편지함이 닫혀 있어요. 추억앨범 이용 기간을 확인해 주세요.');
        opened=true;
        const {epoch,liveId:now}=await api('/api/chat'),words=[input.value.trim(),url].filter(Boolean);
        if(!available()||now!==liveId)throw Error('방송이 바뀌었어요. 현재 방송을 확인해 주세요.');
        parts=words.map(message=>parts.find(p=>p.message===message)||{message});
        for(const p of parts){
          if(p.done)continue;
          if(p.epoch!==epoch)Object.assign(p,{epoch,clientId:crypto.randomUUID()});
          try{await api('/api/chat/send',{epoch,liveId,message:p.message,clientId:p.clientId});p.done=true;}
          catch(error){if(error.code!=='CHAT_UNCERTAIN'&&!(error instanceof TypeError))p.epoch=null;throw error;}
        }
        d.close();
        if(ctx.active())notify('편지함 링크를 채팅에 알렸어요.');
      }catch(error){status.textContent=(opened?'편지함은 열렸어요. ':'')+error.message;}
      finally{
        busy=close.disabled=input.readOnly=false;
        input.oninput();update();
        if(ctx.active())void ctx.refresh().catch(()=>{});
      }
    };
  }
  button.onclick=()=>void open();
  return {update,tell(){if(available())void open();else notify('방송 연결을 확인한 뒤 다시 눌러 주세요.');},dispose(){box?.close();}};
}
