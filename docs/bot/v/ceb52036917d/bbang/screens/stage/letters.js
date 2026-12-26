// 추억앨범 편지함: 고른 봉투에서 편지가 나와요.
// 편지는 엔진이 아니라 letters 다리(window.studioWindow)로 읽고 써요. album.js · album-letters-ui.js 와 같은 부름이에요.
import {pane,word,choose,paint,wire,button,empty,ico,esc,num} from './kit.js';
import {mailbox,envelopeArt,emptyEnvelope} from './letters-art.js';
import {activeAlbum} from '../../ui/album-live.js';
import {punyHost,whoText} from '../../../album-letters-ui.js';
import {motion} from '../../ui/motion.js';
import {has,look} from '../../look-name.js';

const EVERY=30000;
const papers=new Set(['cream','rose','sky','lilac','mint']);
const paperOf=l=>papers.has(l.paper)?l.paper:'cream';
const ago=at=>{const m=Math.floor((Date.now()-at)/60000);return !(m>=0)?'':m<1?'방금':m<60?m+'분 전':Math.floor(m/60)+'시간 전';};

const envelope=(l,i)=>{
 const who=whoText(l),fresh=l.state==='new';
 return `<button type="button" class="env ${paperOf(l)}${fresh?' new':''}" data-do="open:${esc(l.id)}" aria-label="${esc(who.name)}님의 편지${fresh?', 안 읽음':''}">
  ${envelopeArt(fresh)}
  ${fresh?'<i class="seal"></i>':`<q>${esc(l.text||'사진만 보냈어요')}</q>`}
  ${l.photo?.url?`<img class="stamp" alt="" loading="lazy" referrerpolicy="no-referrer" src="${esc(l.photo.url)}">`:''}
  <span><b>${esc(who.name)}</b><small>${ago(l.at)}</small></span></button>`;
};

export function mount(box,kit){
 const bridge=window.studioWindow;
 let phase='loading',why='',album='',host='',letters=[],settings={on:true,mode:'member'},blocked=0,full=false,openId='',busy=false,wasOn=null,cache={},temp=null,expired=false;
 box.innerHTML='<div class="top"><div class="scene"></div><div class="wall"></div></div><div class="under"><div class="how"></div><div class="rules"></div></div>';
 const [scene,wall,how,rules]=['.scene','.wall','.how','.rules'].map(s=>box.querySelector(s));
 const url=()=>'https://'+punyHost(host)+'/?letter';
 const letterOf=id=>letters.find(l=>l.id===id);
 const onAir=()=>kit.app?.broadcast?.state==='streaming';
 const channel=()=>kit.model?.channels?.includes('letters');
 async function ask(action,data={}){
  const r=await bridge.letters(action,{album,...data});
  // 봇: 로그아웃하거나 계정을 바꾸면 앞 계정의 편지를 바로 치우고 다시 확인해요.
  if(!has.air&&phase==='ready'&&(r?.loggedOut||r?.status===403)){letters=[];cache={};album='';openId='';blocked=0;phase='loading';update();void load();}
  if(r?.status===404&&data.id){letters=letters.filter(l=>l.id!==data.id);openId='';update();throw Error('이미 지워진 편지예요.');}
  if(!r?.ok)throw Error(r?.error||'지금은 하지 못했어요. 잠깐 뒤 다시 눌러 주세요.');
  return r;
 }
 async function load(){
  if(phase!=='ready'){
   const bill=await bridge?.account?.('billing').catch(()=>null);
   if(!kit.alive())return;
   album=activeAlbum(bill);
   const row=(bill?.albums||[]).find(a=>a.id===album);
   try{host=row?.host||new URL(row.site).host;}catch{host='';}
   if(!album||!host){phase='none';why=bill?.loggedOut?'먼치킨 계정으로 로그인하면 편지함이 열려요.':!bill||!has.air&&!Array.isArray(bill.albums)?'편지함을 불러오지 못했어요.':'추억앨범을 만들면 편지를 받을 수 있어요.';return update();}
  }
  const [r,gate]=await Promise.all([ask('list').catch(e=>{if(phase!=='ready'){phase='none';why=e.message;}}),ask('box').catch(()=>null)]);
  if(!kit.alive())return;
  if(r){phase='ready';letters=r.letters||[];settings={...settings,...r.settings};blocked=Number(r.blocked)||0;full=r.full===true;expired=gate?.open===false&&settings.on!==false;if(!letterOf(openId))openId='';}
  update();
 }
 async function put(change){
  const next={on:settings.on!==false,mode:settings.mode,...change};
  await ask('settings',next);settings={...settings,...next};
  if(kit.alive())update(true);
 }
 async function pages(l){ // 배경으로 띄우고 저장하는 그림은 사이트와 같은 letter-draw.js 로 그려요.
  if(cache.id===l.id)return cache.pages;
  if(!globalThis.LetterDraw)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='/bot/v/ceb52036917d/letter-draw.js';s.onload=ok;s.onerror=()=>no(Error('편지 그림을 만들지 못했어요.'));document.head.append(s);});
  let photo=null;
  if(l.photo?.url){const p=await ask('photo',{url:l.photo.url});
   // index.html 의 connect-src 가 data: 주소를 막아 fetch 로는 사진을 못 읽어요. 봇은 바로 풀어요(무무도 같은 줄이라 확인이 필요해요).
   photo=await createImageBitmap(has.air?await (await fetch('data:image/jpeg;base64,'+p.base64)).blob():new Blob([Uint8Array.from(atob(p.base64),c=>c.charCodeAt(0))],{type:'image/jpeg'}));}
  const drawn=await LetterDraw.draw(l,{photo,fonts:{pen:'JunPen',body:'Pretendard'}}),out=[];
  for(const p of drawn){
   const bytes=new Uint8Array(await (await LetterDraw.toJpeg(p.canvas)).arrayBuffer());let text='';
   for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode(...bytes.subarray(i,i+32768));
   out.push(btoa(text));
  }
  cache={id:l.id,pages:out};return out;
 }
 const used=l=>{if(l.state!=='used'){l.state='used';void ask('mark',{id:l.id,state:'used'}).catch(()=>{});}};
 async function work(fn){if(busy)return;busy=true;update();try{await fn();}finally{busy=false;if(kit.alive())update();}}

 function opened(l){
  const who=whoText(l),many=temp?.id===l.id&&temp.page+1<temp.count;
  return `<div class="letter">${l.photo?.url?`<figure><img alt="보낸 사진" referrerpolicy="no-referrer" src="${esc(l.photo.url)}"></figure>`:''}
   <div class="sheet ${paperOf(l)}"><p class="from"><b>${esc(who.name)}</b>${who.tag==='✓'?'<i title="먼치킨 닉네임">✓</i>':who.tag?`<small>${esc(who.tag)}</small>`:''}<small>${ago(l.at)}</small></p><p class="text" tabindex="0">${esc(l.text||'')}</p></div></div>
   <div class="row acts">${!has.backgrounds?'':button(many?'다음 장 띄우기':'방송 화면에 띄우기',{run:'show:'+l.id,kind:'primary',icon:'Monitor',disabled:busy||!onAir(),title:onAir()?null:'방송 중에 할 수 있어요.'})+(temp||kit.app?.broadcast?.currentBackground?.temporary?button('원래 배경으로',{run:'back'}):'')}${button('사진으로 저장',{run:'save:'+l.id,disabled:busy})}<span class="grow"></span>${button('이 사람 막기',{run:'block:'+l.id,kind:'plain'})}${button('지우기',{run:'remove:'+l.id,kind:'plain'})}</div>`;
 }
 function update(force=false){
  const on=channel();
  // 맨 윗줄 스위치 하나로 채팅의 !편지 와 편지 받기를 같이 켜고 꺼요.
  if(wasOn!==null&&on!==undefined&&on!==wasOn&&phase==='ready'&&(settings.on!==false)!==on)void put({on}).catch(e=>kit.problem(e.message));
  wasOn=on??wasOn;
  const ready=phase==='ready',open=ready&&settings.on!==false&&on!==false&&!expired,fresh=letters.filter(l=>l.state==='new'),l=letterOf(openId);
  const title=!ready?(phase==='loading'?'':look.id!=='munchkin'?'편지함':/못했/.test(why)?'':'아직 열기 전이에요'):expired?'지금은 닫혀 있어요':!open?'닫혀 있어요':fresh.length?fresh.length+'통':letters.length?'다 읽었어요':'텅 비었어요';
  paint(scene,`<section class="mail${open?'':' shut'}"><div class="say"><b>${ready&&open&&fresh.length?'안 읽은 편지':'편지함'}</b><h2>${esc(title)}</h2></div>${mailbox(l,l?whoText(l).name:'',l?paperOf(l):'cream')}
   <div class="go">${!ready?'':expired?button('이용권 보기',{run:'album',kind:'primary'}):!open?button('편지함 열기',{...(on===false?{act:'channel'}:{run:'openBox'}),kind:'primary'}):fresh.length?button(l?'다음 편지 열기':'편지 열기',{run:'open:'+fresh[0].id,kind:l?'soft':'primary'}):button('청취자에게 알리기',{run:'tell',kind:'primary'})}</div></section>`);
  if(!ready)paint(wall,pane('받은 편지',phase==='loading'?empty('불러오는 중…'):empty(why,button(/로그인/.test(why)?'로그인하기':/못했/.test(why)?'다시 불러오기':'이용권 보기',{run:/로그인/.test(why)?'login':/못했/.test(why)?'again':'album',kind:'primary'}))));
  else if(l)paint(wall,pane('',opened(l),`<button type="button" class="plain" data-do="close"><span aria-hidden="true">←</span> 받은 편지</button>`+(letters.length>1?`<span class="row"><button type="button" class="plain icon" data-do="step:-1" aria-label="앞 편지">‹</button><small>${letters.indexOf(l)+1} / ${letters.length}</small><button type="button" class="plain icon" data-do="step:1" aria-label="다음 편지">›</button></span>`:''),'openPane'));
  else paint(wall,pane('받은 편지',letters.length?`<div class="envs">${letters.map(envelope).join('')}</div>`
    :`<div class="ghosts" aria-hidden="true">${emptyEnvelope.repeat(6)}</div>`,`<small>${full?'가득 찼어요. 지우면 다시 받아요.':'방송이 끝나면 지워져요'}</small>`));
  paint(how,pane('청취자는 이렇게 보내요',`<ol class="steps"><li>${word('!편지')}<small>채팅에 쳐요</small></li><li><span class="link">${esc(host||'앨범 주소')}/?letter</span><small>나온 주소를 눌러요</small></li><li><span class="pen">${ico('Pencil')}<i></i></span><small>사진 한 장과 글을 보내요</small></li></ol>`));
  paint(rules,pane('보낼 수 있는 사람',choose('mode',settings.mode==='anyone'?'anyone':'member',[['member','로그인한 사람'],['anyone','누구나']],'보낼 수 있는 사람')
   +`<div class="between line"><span>편지함 주소</span>${button('주소 복사',{run:'copy',icon:'Copy',disabled:!ready})}</div><div class="between line"><span>막은 사람 <b>${num(blocked)}명</b></span>${blocked?button('모두 풀기',{run:'unblock'}):''}</div>`),force);
 }
 async function open(id){
  const l=letterOf(id);if(!l||openId===id)return;
  openId=id;
  if(l.state==='new'){l.state='read';void ask('mark',{id,state:'read'}).catch(()=>{});}
  update();
  motion(scene.querySelector('.cover'),{scale:['1 1','1 0']},240);
  motion(scene.querySelector('.lid'),{scale:['1 0','1 1']},220,220);
  motion(scene.querySelector('.note'),{translate:['0 92%','0 0'],opacity:[0,1,1]},540,405);
  motion(wall.querySelector('.letter .sheet'),{translate:['0 12px','0 0'],opacity:[0,1]},340,480);
 }
 wire(box,kit,{
  open,close(){openId='';update();},
  step(by){const i=letters.findIndex(l=>l.id===openId);return open(letters[(i+Number(by)+letters.length)%letters.length].id);},
  openBox:()=>put({on:true}),
  mode:mode=>put({mode}),
  tell(){if(onAir())kit.go('studio','letterNotice');else void navigator.clipboard.writeText(url()).then(()=>kit.notify('주소를 복사했어요. 방송 공지에 붙여 넣으면 돼요.'),()=>kit.notify('복사하지 못했어요.'));},
  copy(){void navigator.clipboard.writeText(url()).then(()=>kit.notify('주소를 복사했어요.'),()=>kit.notify('복사하지 못했어요.'));},
  show:id=>work(async()=>{
   const l=letterOf(id),all=await pages(l),page=temp?.id===id&&temp.page+1<all.length?temp.page+1:0;
   const r=await fetch('/api/backgrounds/temporary',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({base64:all[page],label:'편지 · '+whoText(l).name})});
   if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'배경을 바꾸지 못했어요.');
   temp={id,page,count:all.length};used(l);kit.notify('방송 화면에 띄웠어요.');
  }),
  back:()=>work(async()=>{const r=await fetch('/api/backgrounds/restore',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(!r.ok)throw Error('원래 배경으로 돌리지 못했어요.');temp=null;}),
  save:id=>work(async()=>{const l=letterOf(id);for(const base64 of await pages(l))await ask('save',{name:whoText(l).name,base64});used(l);kit.notify(has.backgrounds?'배경 폴더 안 ‘편지’에 저장했어요.':'사진을 내려받았어요.');}),
  async block(id){if(!await kit.ask('이 사람의 편지를 막을까요?','언제든 ‘모두 풀기’로 풀 수 있어요.','막기'))return;await ask('block',{id});await load();},
  async remove(id){if(!await kit.ask('이 편지를 지울까요?','되돌릴 수 없어요.','지우기'))return;await ask('remove',{id});letters=letters.filter(l=>l.id!==id);openId='';update();},
  async unblock(){if(!await kit.ask('막은 사람을 모두 풀까요?','','모두 풀기'))return;await ask('unblock-all');blocked=0;update();},
  again(){phase='loading';update();void load();},login(){kit.go('settings','0');},album(){kit.go('settings','5');}
 });
 void load();
 // 이 화면은 엔진이 아니라 앨범에서 읽으니, 새 편지는 여기서 30초마다 살펴요.
 const timer=setInterval(()=>{if(kit.alive()&&!document.hidden&&phase==='ready'&&!busy)void load();},EVERY);
 return {update:()=>update(),dispose(){clearInterval(timer);}};
}
