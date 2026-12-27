// 추억앨범 화면(2026-12-21): 왼쪽 메뉴에 따로 있고 방송 중에도 열린다. 내 앨범 열기 · 편지함 설정 · 받은 편지를 한곳에서 본다.
//  앨범은 먼치킨 계정의 이용권 정보(account 'billing'), 편지는 letters 다리로만 읽고 쓴다(엔진을 거치지 않는다).
import {$,dialog,esc,notify} from '../ui/common.js';
import {ico} from '../icons.js';
import {activeAlbum} from '../ui/album-live.js';
import {punyHost} from '../../album-letters-ui.js';
import {has} from '../look-name.js';

const EVERY=30000;
const siteOf=a=>a.site?.startsWith('https://')?a.site:a.host?'https://'+a.host+'/':'';
const hostOf=a=>{if(a.host)return a.host;try{return new URL(a.site).host;}catch{return '';}};

export function album(ctx){
  const root=ctx.root,bridge=window.studioWindow,live=()=>ctx.current().state.broadcast.state==='streaming';
  root.className=has.air?'albumPage':'albumPage alStack'; // alStack: 봇의 좁은 창과 휴대폰에서 칸이 겹치지 않아요
  root.innerHTML=`<header class="between"><h1>추억앨범</h1><span class="onAirPill" role="status"></span></header>
    <div class="alGrid"><div class="alSide"><section class="alBox" id="alMine" aria-label="내 앨범"></section><section class="alBox" id="alSet" aria-label="편지함 설정" hidden></section></div>
    <section class="alBox" id="alLetters" aria-label="받은 편지"></section></div>`;
  const mine=$('#alMine',root),set=$('#alSet',root),box=$('#alLetters',root),pill=$('.onAirPill',root);
  let albums=[],id='',letters=[],settings={},seen=0,timer,shown='',onAir=null,plan=planOf();
  const active=n=>ctx.active()&&n===seen;
  function planOf(){const p=ctx.current().bot.plan;return !p||p.album===true||p.pro===true;}

  function empty(text,action=''){
    box.innerHTML='<h2>받은 편지</h2><p class="alEmpty">'+esc(text)+'</p>'+action;
    for(const b of box.querySelectorAll('[data-go]'))b.onclick=()=>b.dataset.go==='again'?void load():ctx.navigate('settings',b.dataset.go);
  }
  const go=(target,text)=>'<button class="soft" data-go="'+target+'">'+text+'</button>';
  function drawMine(message=''){
    mine.innerHTML='<h2>내 앨범</h2>'+(albums.map((a,i)=>`<div class="alMine row"><span class="alFace"><img src="/bot/mascot/peek-happy.webp" alt=""></span>
        <div><b>${esc(a.name||'내 추억앨범')}</b><small>${esc(hostOf(a))}</small></div></div>
      <button class="primary" data-open="${i}">${ico('ExternalLink')}앨범 열기</button>
      <button class="soft" data-copy="${i}">${ico('Copy')}주소 복사</button>`).join('')||'<p class="alEmpty">'+esc(message)+'</p>');
    for(const b of mine.querySelectorAll('[data-open]'))b.onclick=async()=>{
      b.disabled=true;
      try{
        const r=await bridge.account('open',{url:siteOf(albums[b.dataset.open])});
        if(r?.ok===false)throw Error(r.error||'앨범을 열지 못했어요. 잠깐 뒤 다시 눌러 주세요.');
      }catch(e){if(ctx.active())notify(e.message);}
      finally{b.disabled=false;}
    };
    for(const b of mine.querySelectorAll('[data-copy]'))b.onclick=async()=>{
      const u=new URL(siteOf(albums[b.dataset.copy]));
      try{await navigator.clipboard.writeText('https://'+punyHost(u.hostname)+u.pathname);notify('주소를 복사했어요.');}
      catch{notify('주소를 복사하지 못했어요.');}
    };
  }
  function drawSettings(){
    const row=(key,on,name,text)=>`<div class="between alLine"><div><b>${name}</b><small>${text}</small></div>
      <button class="alSwitch" role="switch" data-set="${key}" aria-checked="${on}" aria-label="${name}"></button></div>`;
    set.hidden=!id;
    set.innerHTML='<h2>편지함 설정</h2>'+row('on',settings.on!==false,'편지 받기','방송 중에 받을 수 있어요.')+
      row('only',settings.mode!=='anyone','로그인한 사람만','끄면 누구나 보내요.');
    for(const b of set.querySelectorAll('[data-set]'))b.onclick=async()=>{
      const next=b.getAttribute('aria-checked')!=='true',key=b.dataset.set;
      b.disabled=true;
      try{
        // 두 값을 늘 함께 보낸다(예전 창과 같은 부름).
        const on=key==='on'?next:settings.on!==false,mode=(key==='only'?next:settings.mode!=='anyone')?'member':'anyone';
        const r=await bridge.letters('settings',{album:id,on,mode});
        if(!r?.ok)throw Error(r?.error||'저장하지 못했어요. 잠깐 뒤 다시 눌러 주세요.');
        settings={...settings,on,mode};
        if(ctx.active())notify('저장했어요.');
      }catch(e){if(ctx.active())notify(e.message);}
      if(ctx.active()){drawSettings();$('[data-set="'+key+'"]',set)?.focus({preventScroll:true});}
    };
  }
  function drawLetters(){
    const fresh=letters.filter(l=>l.state==='new').length,mark=JSON.stringify([letters,id]);
    if(mark===shown)return;
    const focus=box.contains(document.activeElement)?document.activeElement.dataset.letter:null,top=$('.alList',box)?.scrollTop||0;
    shown=mark;
    if(!letters.length)return empty('아직 받은 편지가 없어요. 방송 중 '+(has.edit?'채팅 위의':'화면 제목 옆의')+' ‘추억앨범 편지함 열기’를 누르면 청취자에게 편지 쓰기 링크를 알릴 수 있어요.');
    box.innerHTML=`<div class="between"><h2>받은 편지</h2><small>${fresh?'안 읽은 편지 '+fresh+'통':'모두 읽었어요'}</small></div>
      <ul class="alList" tabindex="0" aria-label="편지 목록">${letters.map((l,i)=>`<li><div><b>${esc(l.kind==='anon'?'익명':l.name||'익명')}</b>${l.state==='new'?'<em>새 편지</em>':''}
        <p>${esc(l.text||l.body||'')}</p></div><span class="row">${l.photo?.url?`<button class="soft" data-letter="photo:${i}">사진 보기</button>`:''}
        ${l.state==='used'?'<small>사용했어요</small>':l.state==='new'?`<button class="soft" data-letter="read:${i}">읽음</button>`:`<button class="soft" data-letter="used:${i}">사용 표시</button>`}</span></li>`).join('')}</ul>`;
    $('.alList',box).scrollTop=top;
    if(focus)$('[data-letter$=":'+focus.split(':')[1]+'"]',box)?.focus({preventScroll:true});
    for(const b of box.querySelectorAll('[data-letter]'))b.onclick=()=>void act(b);
  }
  async function act(b){
    const [state,i]=b.dataset.letter.split(':'),letter=letters[i];
    b.disabled=true;
    try{
      if(state==='photo'){
        const pic=await bridge.letters('photo',{url:letter.photo.url});
        if(!pic?.ok)throw Error(pic?.error||'사진을 열지 못했어요.');
        if(!ctx.active())return;
        const d=dialog('편지 사진','<img alt="편지 사진" class="alPhoto">');
        $('.alPhoto',d).src='data:image/jpeg;base64,'+pic.base64;
        return;
      }
      const r=await bridge.letters('mark',{album:id,id:letter.id,state});
      if(!r?.ok)throw Error(r?.error||'저장하지 못했어요. 잠깐 뒤 다시 눌러 주세요.');
      letter.state=state;
      if(ctx.active())drawLetters();
    }catch(e){if(ctx.active())notify(e.message);}
    finally{b.disabled=false;}
  }
  async function readLetters(n,quiet=false){
    const r=await bridge.letters('list',{album:id}).catch(()=>null);
    if(!active(n))return;
    if(!has.air&&quiet&&(r?.loggedOut||r?.status===403))return void load();   // 로그아웃하거나 계정을 바꾸면 앞 계정의 편지를 바로 치워요
    if(!r?.ok){if(!quiet){shown='';empty(r?.error||'편지를 불러오지 못했어요.',go('again','다시 불러오기'));}return;}
    letters=r.letters||[];
    const next=r.settings||{};
    if(set.hidden||next.on!==settings.on||next.mode!==settings.mode){settings=next;drawSettings();}
    drawLetters();
  }
  async function load(){
    const n=++seen;
    clearInterval(timer);shown='';id='';albums=[];letters=[];set.hidden=true;
    const wall=()=>{
      drawMine('PRO 이용권이 있으면 추억앨범을 쓸 수 있어요.');
      return empty('PRO 이용권에는 추억앨범과 편지함이 들어 있어요.',go('5','이용권 보기'));
    };
    if(!plan&&has.air)return wall();
    mine.innerHTML='<h2>내 앨범</h2><p class="alEmpty" data-late>불러오고 있어요.</p>';empty('불러오고 있어요.');
    let bill;
    try{bill=await bridge?.account?.('billing');}catch{bill=null;}
    if(!active(n))return;
    if(bill?.loggedOut){drawMine('먼치킨 계정으로 로그인하면 내 앨범이 나와요.');return empty('로그인하면 받은 편지를 볼 수 있어요.',go('0',has.air?'계정 설정 열기':'로그인하기'));}
    if(!plan)return wall();   // 봇은 로그인 전이면 이용권보다 로그인을 먼저 권해요
    if(!Array.isArray(bill?.albums)){drawMine('앨범을 불러오지 못했어요.');return empty(bill?.error||'인터넷 연결을 확인하고 다시 불러와 주세요.',go('again','다시 불러오기'));}
    albums=bill.albums.filter(siteOf);
    id=activeAlbum(bill);
    drawMine('아직 연결된 추억앨범이 없어요.');
    if(!id||!bridge.letters)return empty(albums.length?'지금 쓸 수 있는 편지함이 없어요. 추억앨범 이용 기간을 확인해 주세요.':'추억앨범을 만들면 청취자 편지를 여기에서 볼 수 있어요.',go('5','이용권 보기'));
    await readLetters(n);
    if(active(n))timer=setInterval(()=>{if(live()&&!document.hidden)void readLetters(n,true);},EVERY);
  }
  void load();
  return {update(){
    if(live()!==onAir){onAir=live();pill.innerHTML='<i class="'+(onAir?'on':'')+'"></i>'+(onAir?'방송 중':'방송 전');}
    if(planOf()!==plan){plan=planOf();void load();}
  },dispose(){seen++;clearInterval(timer);}};
}
