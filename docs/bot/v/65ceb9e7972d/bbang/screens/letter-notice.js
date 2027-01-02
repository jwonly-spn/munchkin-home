import {api} from '../api.js';
import {$,dialog,notify} from '../ui/common.js';
import {activeAlbum} from '../ui/album-live.js';
import {normalizeLiveNotice} from '../../notice.js';
import {has} from '../look-name.js';
// 방송 공지를 바꿀 수 없는 봇은 채팅으로 알려요(munchkin/letters/notice.js).
const own=has.edit?null:await import('/bot/v/65ceb9e7972d/munchkin/letters/notice.js').catch(()=>({mountNotice:()=>({update(){},tell(){},dispose(){}})}));

const greeting='추억앨범 편지함이 열렸어요!\n사진이랑 글로 소식을 전해주세요!';
const envelope='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="4"/><path d="m3 6 9 7 9-7"/></svg>';
const undo='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12"/></svg>';

async function albumAddress(bridge){
  const bill=await bridge?.account?.('billing');
  const album=activeAlbum(bill);
  if(!album||!bridge?.letters||bill.loggedOut)throw Error('먼치킨 계정으로 로그인하고 연결된 추억앨범을 확인해 주세요.');
  const row=bill.albums.find(a=>a.id===album&&a.state==='active');
  const {punyHost}=await import('../../album-letters-ui.js');
  try{
    const u=new URL(row.host?'https://'+row.host:row.site);
    if(u.protocol!=='https:'||u.username||u.password||u.port||!u.hostname.includes('.')||u.pathname!=='/'||u.search||u.hash)throw Error();
    return {album,url:'https://'+punyHost(u.hostname)+'/?letter'};
  }catch{throw Error('편지함 주소를 확인하지 못했어요. 추억앨범 연결을 확인해 주세요.');}
}

export function mountLetterNotice(ctx,{liveId,accountId,canAct}){
  if(own)return own.mountNotice(ctx,{liveId,canAct,address:albumAddress,envelope});
  const key='jun.bbang.letter-notice.'+accountId;
  const button=document.createElement('button');
  button.id='letterNotice';
  $('.chatHead',ctx.root).after(button);
  let saved=null,pending=null,box,busy=false;
  const available=()=>!!liveId&&canAct()&&ctx.current().state.broadcast.liveId===liveId;
  function update(){
    button.disabled=busy||!available();
    if(!button.disabled&&pending&&pending.target===ctx.current().state.broadcast.notice){
      saved=pending;pending=null;
      box?.close();paint();
    }
  }
  function paint(){
    button.innerHTML=saved?undo+'공지 되돌리기':envelope+'추억앨범 편지함 열기';
    button.title=saved?'편지함은 열어 두고 이전 공지로 돌아가요.':'편지 쓰기 링크를 방송 공지에 올려요.';
  }
  // 한 계정에 마지막 방송 하나만 기억해요. 빈 공지도 되돌릴 수 있어요.
  try{
    const item=JSON.parse(localStorage.getItem(key));
    if(item?.liveId===liveId&&typeof item.previous==='string'){
      if(item.pending)pending=item;else saved=item;
    }
  }catch{/* 저장 불가 시 공지를 바꾸기 전에 안내해요. */}
  paint();update();

  async function current(){
    const {broadcast:b}=await api('/api/status');
    if(!available()||b.liveId!==liveId||b.state!=='streaming'||(b.accountId!=null&&b.accountId!==accountId))
      throw Error('방송이 바뀌었어요. 현재 방송을 확인해 주세요.');
    return b.notice??'';
  }
  async function apply(notice){
    try{await api('/api/notice',{liveId,notice});}
    catch(error){
      // 스푼 적용 뒤 이어하기 저장만 실패했거나 응답이 끊겼을 수 있어요.
      if(await current().catch(()=>null)!==notice)throw error;
      return error.message;
    }
  }
  async function restore(){
    if(busy||!available())return;
    busy=true;update();
    try{
      await current();
      const warning=await apply(saved.previous);
      saved=null;
      localStorage.removeItem(key);
      if(ctx.active())notify('이전 공지로 되돌렸어요.'+(warning?' '+warning:''));
    }catch(error){if(ctx.active())notify(error.message);}
    finally{busy=false;paint();update();if(ctx.active())void ctx.refresh().catch(()=>{});}
  }

  async function open(){
    if(busy||box?.open||!available())return;
    const d=box=dialog('추억앨범 편지함 열기',`
      <p>청취자가 방송 공지의 링크를 눌러 사진과 글을 보낼 수 있어요.</p>
      <form class="editBroadcast" hidden>
        <label><span class="between">공지 문구 <small data-count></small></span>
          <textarea rows="4" aria-describedby="letterLink"></textarea></label>
        <div id="letterLink"><small>마지막 줄에 자동으로 붙는 링크</small><b></b></div>
        <small>‘공지 되돌리기’를 누르면 이전 공지로 돌아가요. 편지함은 계속 열려 있어요.</small>
        <button class="primary">편지함 열고 공지 올리기</button>
      </form><p role="status">편지함을 확인하고 있어요.</p>`,'letterEditor');
    const form=$('form',d),input=$('textarea',d),count=$('[data-count]',d),submit=$('.primary',d),status=$('[role=status]',d);
    const bridge=window.studioWindow;
    let album,url;
    try{
      ({album,url}=await albumAddress(bridge));
      if(!d.open)return;
    }catch(error){status.textContent=error.message;return;}
    const text=()=>[input.value.trimEnd(),url].filter(Boolean).join('\n');
    input.value=greeting;
    input.oninput=()=>{
      const left=100-text().length;
      count.textContent=left<0?(-left)+'자 초과':left+'자 남음';
      submit.disabled=left<0||busy;
    };
    $('#letterLink b',d).textContent=url;
    form.hidden=false;status.hidden=true;input.oninput();
    d.oncancel=e=>{if(busy)e.preventDefault();};
    form.onsubmit=async e=>{
      e.preventDefault();
      if(busy||submit.disabled)return;
      const close=$('button[aria-label="닫기"]',d);
      busy=close.disabled=submit.disabled=input.readOnly=true;update();
      status.hidden=false;status.textContent='편지함을 열고 있어요.';
      let opened=false;
      try{
        const target=normalizeLiveNotice(text());
        const letters=async(action,data={})=>{
          if(!available()||!d.open)throw Error('방송 연결을 확인해 주세요.');
          const result=await bridge.letters(action,{album,...data});
          if(!result?.ok)throw Error(result?.error||'편지함을 확인하지 못했어요.');
          return result;
        };
        const linked=await albumAddress(bridge);
        if(linked.album!==album||linked.url!==url)throw Error('연결된 앨범이 바뀌었어요. 창을 닫고 다시 열어 주세요.');
        await letters('live');
        const info=await letters('list');
        if(info.full)throw Error('편지함이 가득 찼어요. 받은 편지를 먼저 정리해 주세요.');
        if(info.settings?.on===false)await letters('settings',{on:true});
        if(!(await letters('box')).open)throw Error('편지함이 닫혀 있어요. 추억앨범 이용 기간을 확인해 주세요.');
        opened=true;
        // 핀볼 룰렛 링크 공지가 올라가 있으면 ‘이전 공지’는 링크를 올리기 전의 글이다.
        const now=await current(),before=ctx.current().pinNotice?.original(now)??now;
        const previous=pending?.target===before?pending.previous:before;
        const item={liveId,previous,target,pending:true};
        try{localStorage.setItem(key,JSON.stringify(item));}
        catch{throw Error('이전 공지를 저장할 수 없어 공지를 바꾸지 않았어요.');}
        pending=item;
        const warning=await apply(target);
        saved={liveId,previous};
        pending=null;
        try{localStorage.setItem(key,JSON.stringify(saved));}catch{/* 전송 전에 남긴 값으로 복구해요. */}
        d.close();
        if(ctx.active())notify('편지함 링크를 방송 공지에 올렸어요.'+(warning?' '+warning:''));
      }catch(error){status.textContent=(opened?'편지함은 열렸어요. ':'')+error.message;}
      finally{
        busy=close.disabled=input.readOnly=false;
        input.oninput();paint();update();
        if(ctx.active())void ctx.refresh().catch(()=>{});
      }
    };
  }
  button.onclick=()=>saved?restore():open();
  // 놀이 → 추억앨범 편지함의 ‘청취자에게 알리기’. 이미 올려 둔 공지는 되돌리지 않아요.
  function tell(){
    if(!available())notify('방송 연결을 확인한 뒤 다시 눌러 주세요.');
    else if(saved)notify('편지함 링크가 이미 방송 공지에 올라가 있어요.');
    else void open();
  }
  return {update,tell,dispose(){box?.close();}};
}
