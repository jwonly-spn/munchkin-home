// 먼치킨 화면의 같이 쓰는 조각(2026-12-23): 고양이 · 얼굴 · 휴대폰 틀(위 이름줄, 아래 메뉴) · 스푼 연결 창 · 매니저 안내.
//  봇에서만 읽어요(bbang/screens 의 ready-bot · live · chat · live-storage). 자리 이름(mk…)은 시안 뼈대와 같고, 색과 모양은 munchkin/looks 가 정해요.
import {ico} from '/bot/v/272eaa8106c4/bbang/icons.js';
import {$,ask,dialog,errorText,esc,notify} from '/bot/v/272eaa8106c4/bbang/ui/common.js';
import {api} from '/bot/v/272eaa8106c4/bbang/api.js';
import {has} from '/bot/v/272eaa8106c4/bbang/look-name.js';
import {chatAgain} from './again.js';
import {MANAGER_WHY,managerHow} from '/bot/v/272eaa8106c4/manager-note.js';

export const face='<svg class="mkFace" viewBox="0 0 64 60" aria-hidden="true"><path class="mkHead" d="M12 29 L14 14 L26 22Z M52 29 L50 14 L38 22Z M6 40C6 27 18 21 32 21S58 27 58 40C58 50 49 54 32 54S6 50 6 40Z"/><ellipse class="mkEye" cx="23" cy="39" rx="2.9" ry="2.9"/><ellipse class="mkEye" cx="41" cy="39" rx="2.9" ry="2.9"/></svg>';
export const cat=pose=>`<i class="mkCat ${pose}" aria-hidden="true"></i>`;
export const scene='<i class="mkScene" aria-hidden="true"></i>';
export const node=html=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild;};
export const put=(el,text)=>{if(el&&el.textContent!==text)el.textContent=text;};

if(!document.querySelector('link[data-mk-home]')){
  const css=document.createElement('link');css.rel='stylesheet';css.href='/bot/v/272eaa8106c4/munchkin/home/home.css';css.dataset.mkHome='';
  document.head.append(css);
}

// 셸은 화면을 바꿀 때 이 모양 파일들을 껐다 켜요. 크롬은 link.disabled 를 다시 켤 때마다 파일을 새로 받아서,
// 연결이 끊긴 사이에 홈으로 가면 모양 없이 글만 쏟아졌어요. 한 번 받은 모양은 들고 있고 켜고 끄기만 해요.
const native=Object.getOwnPropertyDescriptor(HTMLLinkElement.prototype,'disabled');
for(const id of ['liveStyle','playStyle','peopleStyle']){
  const link=document.getElementById(id);if(!link)continue;
  let off=native.get.call(link);
  const apply=()=>{if(link.sheet)link.sheet.disabled=off;};
  link.addEventListener('load',apply);
  if(off)native.set.call(link,false);
  Object.defineProperty(link,'disabled',{configurable:true,get:()=>off,set(v){off=!!v;apply();}});
  apply();
}

// 휴대폰 틀. 메뉴는 왼쪽 줄의 단추를 대신 눌러서, 옮기는 규칙(저장 기다리기 · 방송 중 막기)이 PC와 똑같아요.
// [전체]는 네 칸 그림이에요(bbang/icons.js 에 없는 그림이라 여기에 두어요).
const GRID='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/></svg>';
const TABS=[['studio','House','홈'],['bot','Bot','봇'],['play','Trophy','놀이'],['bank','Wallet','통장'],['people','Users','청취자'],['all','','전체']];
// [전체]를 누르면 열리는 칸. 아래 메뉴에 없는 곳은 모두 여기에 있어서 어디든 두 번 안에 가요. 이름은 왼쪽 줄과 같아요.
const MORE=[['menu','Utensils','메뉴판'],['records','History','기록'],['album','Images','추억앨범'],['kiugi','Cat','키우기'],['botGear','Gear','설정'],['majorNotices','Board','주요공지'],['rmProfile','Users','내 계정'],['find','Search','메뉴 찾기'],['muChatbot','','도움']];
function openAll(){
  if($('dialog.mkAll[open]'))return;
  const box=dialog('전체 메뉴',`<div class="mkAllGrid">${MORE.filter(([id])=>{const b=document.getElementById(id);return b&&!b.hidden;}).map(([id,icon,name])=>`<button type="button" class="soft" data-go="${id}"${document.getElementById(id).getAttribute('aria-current')==='page'?' aria-current="page"':''}>${icon?ico(icon):face}<span>${name}</span></button>`).join('')}</div>`,'mkAll');
  box.onclick=e=>{
    if(e.target===box)return box.close();
    const b=e.target.closest('[data-go]');if(!b)return;
    // 도움 창은 열린 창 안에 얹혀 있어서, 이 창이 다 닫힌 다음에 눌러요.
    box.addEventListener('close',()=>document.getElementById(b.dataset.go)?.click(),{once:true});box.close();
  };
}
function frame(){
  watchFloats();
  const app=$('#app');if(!app)return;
  // PC 왼쪽 메뉴의 홈 그림은 집이에요(무무의 스튜디오는 전파 그대로). 표시는 빈 글로 두지 않아요. 안 바꾼 것으로 읽혀 화면을 쉬지 않고 다시 그려요.
  const home=$('#studio svg',app);
  if(home&&!home.parentElement.dataset.mkHouse){home.parentElement.dataset.mkHouse='1';home.outerHTML=ico('House');}
  // 따로 띄운 창(piece.js)은 메뉴 없이 좁은 폭 모양만 써요
  if(document.documentElement.classList.contains('mkPiece'))return document.documentElement.classList.toggle('mkNarrow',innerWidth<600);
  const narrow=innerWidth<600&&!!$('#studio',app)&&!$('.rmFirst',app);
  let nav=$('.mkTabs',app),top=$('.mkTop',app);
  document.documentElement.classList.toggle('mkNarrow',narrow);
  if(!narrow){$('dialog.mkAll[open]')?.close();nav?.remove();top?.remove();return;}
  if(!nav){
    nav=node(`<nav class="mkTabs" aria-label="메뉴">${TABS.map(([id,icon,name])=>`<button type="button" data-tab-to="${id}">${icon?ico(icon):GRID}<span>${name}</span></button>`).join('')}</nav>`);
    nav.onclick=e=>{const b=e.target.closest('[data-tab-to]');if(!b)return;if(b.dataset.tabTo==='all')openAll();else document.getElementById(b.dataset.tabTo)?.click();};
    app.append(nav);
  }
  if(!top){
    top=node(`<header class="mkTop"><div class="mkBrand">${face}<span class="mkWord"><b>먼치킨</b><small>BOT</small></span></div><button type="button" class="mkHelp">${face}<span>도움</span></button></header>`);
    $('.mkHelp',top).onclick=()=>$('#muChatbot')?.click();
    app.prepend(top);
  }
  for(const b of nav.children){
    const at=id=>document.getElementById(id)?.getAttribute('aria-current')==='page';
    const on=b.dataset.tabTo==='all'?MORE.some(([id])=>at(id)):at(b.dataset.tabTo);
    if(b.classList.contains('current')!==on){b.classList.toggle('current',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
  }
}
// 떠 있는 두 창(놀이 작은 창 · 보스전)의 높이를 적어 두면 home.css 가 서로 겹치지 않게 쌓고 본문 아래를 비워요. 크기가 바뀔 때만 다시 재요.
const floats=new Map([['gamePip','--mk-pip'],['kh-pip','--mk-boss']]);
const sizes=new ResizeObserver(rows=>{for(const {target} of rows)for(const [name,key] of floats)if(target.classList.contains(name)){const h=target.dataset.free==='true'?0:target.offsetHeight;document.documentElement.style.setProperty(key,(h?h+8:0)+'px');}});
const watched=new WeakSet();
function watchFloats(){for(const name of floats.keys())for(const el of document.getElementsByClassName(name))if(!watched.has(el)){watched.add(el);sizes.observe(el);}}
let framing=0;
const later=()=>{framing||=requestAnimationFrame(()=>{framing=0;frame();});};
new MutationObserver(later).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-current']});
addEventListener('resize',later);later();

/** 스푼 연결 창: 지금 연결된 계정을 보여 주고, 누르면 브라우저에서 스푼 로그인을 다시 해요. now 면 열자마자 시작해요. */
export function spoonDialog({name='',linked=!!name,live=false,now=false}={}){
  const link=window.studioWindow?.spoonLink;
  const box=dialog('스푼 연결',`<p class="mkLinkNow">${!linked?'스푼 계정을 연결해 주세요.':name?`지금 <b>${esc(name)}</b> 계정에 연결돼 있어요.`:'스푼 계정에 연결돼 있어요.'}</p>
    <p class="quiet">봇이 조용하거나 다른 계정으로 바꿀 때 다시 연결해요.</p><p class="mkLinkSay" role="status"></p>
    <div class="buttons row">${linked&&link?'<button class="plain" data-unlink>연결 끊기</button>':''}${live?'<button class="soft" data-chat>채팅만 다시 연결</button>':''}<button class="primary" data-link>스푼 ${linked?'다시 ':''}연결</button></div>`,'mkDialog');
  const say=text=>put($('.mkLinkSay',box),text),go=$('[data-link]',box),chat=$('[data-chat]',box);
  if(chat)chat.onclick=async()=>{
    chat.disabled=true;
    try{say(await chatAgain(api,has.mobile));}
    catch(e){say(e.message);}
    finally{setTimeout(()=>{chat.disabled=false;},3000);}
  };
  go.onclick=async()=>{
    if(!link)return say('프로그램을 다시 켠 뒤 눌러 주세요.');
    go.disabled=true;
    try{
      let s=await link('connect');
      if(s?.error)throw Error(s.error);
      say('브라우저에서 스푼 로그인을 마쳐 주세요. 이 창은 열어 두세요.');
      for(let i=0;i<200&&box.open&&s?.connecting;i++){await new Promise(r=>setTimeout(r,1500));s=await link('status');}
      if(!box.open)return;
      if(s?.linked&&!s.relink&&!s.error){if(!s.enabled)await link('on');say('연결했어요.');notify('스푼을 연결했어요.');}
      else say(s?.error||'연결을 마치지 못했어요. 다시 눌러 주세요.');
    }catch(e){say(errorText(e.message));}
    finally{go.disabled=false;}
  };
  const cut=$('[data-unlink]',box);
  if(cut)cut.onclick=async()=>{
    if(!await ask('스푼 연결 끊기','연결을 끊으면 봇이 방송에 들어오지 않아요.\n기록과 설정은 그대로 남아요.\n언제든 다시 연결할 수 있어요.','연결 끊기','취소',true)||!box.open)return;
    cut.disabled=true;
    try{const s=await link('unlink');if(s?.error)throw Error(s.error);notify('스푼 연결을 끊었어요.');box.close();}
    catch(e){say(errorText(e.message));cut.disabled=false;}
  };
  if(now)void go.onclick();
  return box;
}

// 매니저가 됐는지는 입장 알림이 오는지로만 알 수 있어요. 방송 중에 한 번 확인하면 기억해 두고, 다시 안 오면 지워요.
const mgrKey=id=>'munchkin.manager.'+id;
export const managerSeen=id=>{try{return localStorage.getItem(mgrKey(id))==='1';}catch{return false;}};
export function noteManager(id,room){
  try{if(room?.joinSeen===true)localStorage.setItem(mgrKey(id),'1');else if(room?.joinWarning)localStorage.removeItem(mgrKey(id));}catch{}
}
export function managerDialog(room,seen){
  const how=managerHow(room?.ids?.botName,room?.follow),lines=(Array.isArray(how)?how:String(how).split('\n')).filter(Boolean);
  return dialog('매니저 지정',`<p><b>${seen?'봇이 매니저예요. 더 하실 것이 없어요.':'스푼 앱에서 봇을 매니저로 지정해 주세요.'}</b></p>
    ${seen?'':`<ol class="mkSteps"><li>스푼 앱에서 방송을 켜요.</li><li>청취자 목록에서 먼치킨을 눌러요.</li><li>매니저로 지정해요.</li></ol>`}<p class="quiet">${esc(MANAGER_WHY)}</p>
    <details><summary>자세히</summary>${lines.map(x=>`<p class="quiet">${esc(x)}</p>`).join('')}</details>`,'mkDialog');
}
/** 봇 방 상태(하루 채팅 한도 · 매니저)를 5초마다 봐요. 화면이 바뀌면 멈춰요. */
export function watchRoom(ctx,see){
  let at=0,busy=false;
  return async()=>{
    if(busy||Date.now()<at)return;
    busy=true;
    try{const r=await api('/api/open-room');if(ctx.active()){noteManager(ctx.current?.().bot?.accountId??ctx.bot?.accountId,r);see(r);}}
    catch{}finally{busy=false;at=Date.now()+5000;}
  };
}
