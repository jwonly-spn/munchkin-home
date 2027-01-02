// 키우기 화면(홈 · 방 대항전 · 청취자 · 명령어 · 설정).
// 먼치킨 봇과 무무스튜디오가 이 폴더를 똑같이 써요. 앱마다 다른 점은 모두 인자와 CSS 변수(--kh-*)로 받아요.
//  api(method, path, body)  /api/bot 아래 경로를 부르고 답을 돌려준다
//  icon(name)               Lucide 이름 → SVG 글
//  toast(text) · copy(text) · openSite()
//  isCurrent()              이 화면을 아직 보고 있는지 · place / onPlace(place) 지금 탭
//  onState(state)           키우기 상태를 읽을 때마다 부른다(제목 옆 시즌 글 등). views.js seasonLine 과 함께 쓴다
//  isHidden()               창이 숨었는지. 참이면 묻기와 장면을 모두 쉬고 돌아오면 바로 읽는다(안 주면 board-kit.js pageHidden)
//  duel                     방 대항전 탭을 둔다(봇·모바일. 무무는 놀이에 있다)
//  siteMain                 있으면 설정에 "첫 화면에 우리 방 보이기"를 둔다
import {KIUGI_SITE_TEXT} from '../kiugi-ui.js';
import {restNote,resumeBot,pageHidden} from '../board-kit.js';
import {esc,put,shell,twoTap} from './util.js';
import * as V from './views.js';
export {PLACES} from './views.js';

const LATE=new Set(['site']);
const say=e=>{const t=String(e?.message||'').trim();return /[가-힣]/.test(t)?t:'하던 일을 끝내지 못했어요. 잠시 뒤 한 번 더 해 주세요.';};
const bridge=()=>{
 for(const get of [()=>window,()=>window.parent]){try{const f=get()?.studioWindow?.kiugiFanpage;if(typeof f==='function')return f;}catch{}}
 return null;
};

// 탭마다 바뀌지 않는 뼈대. data-p 칸만 자료가 바뀔 때 다시 그린다.
const FRAME={
 rest:()=>`<section class="box c" data-p="rest"></section>`,
 duel:()=>`<section class="scene canyon" data-p="arena" aria-live="polite"></section><section class="box" data-p="hands"></section>`,
 cmd:()=>'',
 s3duel:()=>`<section class="box c gap" data-p="duel"></section>`,
 s3:()=>`<section class="moon" data-p="scene"></section>`,
 s3people:()=>`<div class="r bar"><input type="search" data-in="q" placeholder="닉네임으로 찾기" aria-label="청취자 찾기"></div><section class="box c list"><div class="head"><span>청취자</span><span>드래곤볼</span><span>복주머니</span><span>황금</span><span>세뱃돈</span></div><div class="scroll g" data-p="wallets"></div></section>`,
 set:()=>`<section class="box" data-p="setBasic"></section><section class="box"><h2>키우기 이름</h2><form class="r" data-form="name"><input data-in="name" maxlength="8" autocomplete="off" aria-label="키우기 이름"><button type="submit">저장</button></form><div class="chat"><span class="s mut">청취자에게 이렇게 보여요</span><p data-name></p></div></section><section class="box" data-bow><h2>세배</h2><div data-p="setBow"></div><form class="r" data-form="bow" novalidate><label for="kh-bow"><b>쉬는 시간</b></label><input id="kh-bow" data-in="bow" type="number" inputmode="numeric" min="0" max="600" step="1"><span>초</span><button type="submit">저장</button></form><p class="s mut">한 사람이 세배한 뒤 다시 할 때까지 기다리는 시간이에요. 1초부터 600초(10분)까지 정해요. 0초면 바로 다시 할 수 있어요.</p></section><section class="box" data-p="setSite"></section><section class="box"><h2>아이디 금지어</h2><p class="s mut">나쁜 말은 이미 막고 있어요. 더 막을 말만 넣어 주세요.</p><form class="r" data-form="word"><input data-in="word" maxlength="20" autocomplete="off" placeholder="막을 말" aria-label="막을 말"><button type="submit">넣기</button></form><div class="words" data-p="words"></div></section>`
};
const PARTS={
 rest:{rest:V.restHome},
 duel:{arena:V.duelScene,hands:V.duelHands},
 cmd:{},s3duel:{duel:V.duelBox},s3:{scene:V.s3Home},s3people:{wallets:V.walletList},set:{setBasic:V.setBasic,setBow:V.setBow,setSite:V.setSite,words:V.setWords}
};

export function mountKiugiHome({root,api,icon,go=()=>{},toast=()=>{},openSite,copy,isCurrent=()=>true,place='home',onPlace=()=>{},onState=()=>{},duel=false,isHidden=pageHidden}){
 const doc=root.ownerDocument,win=doc.defaultView||window,{root:shade,box,ready}=shell(root,doc);
 const old=(path,body)=>api(body===undefined?'GET':'POST',path,body);
 box.className='kh';
 box.innerHTML='<nav class="tabs" role="tablist" aria-label="키우기 메뉴"></nav><div data-notice></div><div class="view" role="tabpanel"></div><dialog class="rulebox" aria-labelledby="kh-rule-title"><div class="r b"><h2 id="kh-rule-title"></h2><button type="button" class="sm" data-a="closerules">닫기</button></div><div data-rules></div></dialog>';
 const $=q=>box.querySelector(q),view=$('.view'),tabs=$('.tabs'),dialog=$('dialog');
 const known=p=>V.PLACES.some(x=>x[0]===p),places=()=>V.placesOf(d?.state,duel);
 let here=String(place||'home').split(':')[0];if(!known(here))here='home';
 const d={state:null,battle:null,site:null,wallets:null,rest:null,mode:'dj',q:'',now:Date.now(),place:here,armed};
 let stopped=false,busy=false,shown='',failed='',noticeId=null,away=false,armTimer=null,typed=false,bowTyped=false;
 const at={state:0,battle:0,rooms:0,site:0,wallets:0},running={};
 const tap=twoTap();
 const alive=()=>!stopped&&isCurrent()&&root.isConnected!==false;

 function armed(ic,action,label,text,cls=''){const on=tap.on(action);return V.btn(ic,action,on?text:label,{cls:cls+(on?' armed':'')});}
 // 되돌리기 어려운 단추는 4초 안에 두 번 눌러야 한다(더블 클릭은 한 번으로 친다)
 function twice(action){
  if(tap.press(action))return true;
  clearTimeout(armTimer);armTimer=setTimeout(paint,4050);paint();return false;
 }

 // ── 그리기 ──
 const screen=()=>here==='war'?(d.battle?.match?'duel':'s3duel'):here==='pets'?'s3people':here==='home'?(d.state?.season3?'s3':'rest'):here;
 function paintTabs(){
  put(tabs,places().map(([k,t])=>`<button type="button" role="tab" data-a="go:${k}" aria-selected="${k===here}" tabindex="${k===here?0:-1}" class="${k===here?'on':''}">${t}</button>`).join(''));
 }
 function build(){
  const name=screen();if(shown===name)return;
  shown=name;view.className='view '+name;view.getRootNode?.().host?.closest('.kiugiPage')?.classList.toggle('moonPage',name==='s3');view.scrollTop=0;typed=bowTyped=false;
  view.innerHTML=(FRAME[name]||(()=>''))();view._kh=undefined;
  for(const i of view.querySelectorAll('[data-ic]'))i.outerHTML=icon(i.dataset.ic);
  if(name==='set'&&d.state.season3)for(const el of [view.querySelector('[data-p=words]').parentElement,view.querySelector('.chat .s')])el.hidden=true;
  if(name==='s3people')view.querySelector('[data-in=q]').value=d.q;
 }
 function paint(){
  if(stopped)return;
  if(!places().some(x=>x[0]===here))here='home';
  d.now=Date.now();d.place=here;paintTabs();
  if(!d.state){
   put($('[data-notice]'),'');shown='';view.className='view wait';
   put(view,failed?`<div class="none"><p>${esc(failed)}</p><button type="button" data-a="reload">다시 불러오기</button></div>`:'<p class="mut" role="status">키우기를 불러오고 있어요.</p>');return;
  }
  try{d.rest=restNote();}catch{d.rest=null;}
  put($('[data-notice]'),V.noticeView(icon,d));
  build();
  if(shown==='cmd')put(view,V.cmdView(icon,d));
  for(const [k,fn] of Object.entries(PARTS[shown]||{}))put(view.querySelector(`[data-p="${k}"]`),fn(icon,d));
  if(shown==='set'){paintName();paintBow();}
 }
 function paintName(){
  const input=view.querySelector('[data-in=name]'),p=view.querySelector('[data-name]');
  if(!typed&&shade.activeElement!==input&&input.value!==d.state.name)input.value=d.state.name||'';
  const own=(input.value.trim()||d.state.name||'').slice(0,8),t=d.state.season3?`시즌3 방 이름: ${d.state.season3.name||own} (참가한 뒤에는 바뀌지 않아요)`:`밤톨#${own}`;if(p.textContent!==t)p.textContent=t;
 }
 function paintBow(){
  const b=d.state.season3?.bow,input=view.querySelector('[data-in=bow]');view.querySelector('[data-bow]').hidden=!b||d.state.season3.over;
  if(b&&!bowTyped&&shade.activeElement!==input&&input.value!==String(b.waitSec))input.value=b.waitSec;
 }
 // ── 불러오기 ──
 async function once(key,fn){if(running[key])return running[key];running[key]=(async()=>{at[key]=Date.now();try{return await fn();}finally{running[key]=null;}})();return running[key];}
 const load={
  state:()=>once('state',async()=>{const s=await api('GET','f/kiugi/state');if(stopped)return;d.state=s;failed='';onState(s);}),
  battle:()=>once('battle',async()=>{
   const b=d.battle,ask=['home','war'].includes(here)&&b?.joined&&b.running&&!b.match&&Date.now()-at.rooms>(here==='war'?15000:60000);
   if(ask)at.rooms=Date.now();
   const next=await (ask?api('POST','f/battle/rooms',{}):api('GET','f/battle/state'));if(stopped)return;setBattle(next);
  }),
  wallets:()=>once('wallets',async()=>{const v=await api('POST','f/kiugi/season3/people',{});if(!stopped)d.wallets=v;}),
  site:()=>once('site',async()=>{const f=bridge();if(!f)return;try{const s=await f('status');if(!stopped)d.site=s;}catch{}})
 };
 function setBattle(b){
  if(d.battle?.match?.id!==b?.match?.id)tap.clear();
  d.battle=b;
  const n=b?.notice;if(noticeId===null)noticeId=n?.id||0;else if(n&&n.id>noticeId){noticeId=n.id;toast(n.text);}
 }
 // 지금 탭에 필요한 것만, 정해 둔 간격이 지났을 때만 읽는다
 async function pull(force=false){
  if(stopped)return;
  const now=Date.now(),due=(k,ms)=>force||now-at[k]>=ms,jobs=[],add=(k,ms)=>{
   if(!due(k,ms))return;
   // 온 것부터 그린다. 사이트 상태는 아무도 기다리지 않는다
   const job=load[k]().then(()=>true,e=>{if(k==='state'&&!d.state)failed=say(e);}).then(()=>{if(!stopped)paint();});
   if(!LATE.has(k))jobs.push(job);
  };
  add('state',d.state?.season3?.vote?1000:5000);add('site',30000);
  if(duel)add('battle',here==='war'||d.battle?.match?1000:5000);
  if(here==='pets'&&d.state?.season3)add('wallets',d.wallets?.busy?1000:5000);
  if(jobs.length)await Promise.all(jobs);
  if(!stopped)paint();
 }

 // ── 누르기 ──
 function show(next){
  if(!known(next))return;
  const moved=next!==here;here=next;
  if(moved){tap.clear();onPlace(here);}
  paint();void pull(moved);
 }
 async function save(patch){
  await api('POST','settings',{group:'kiugiSettings',value:{...d.state.settings,...patch},groupRevisions:{kiugiSettings:d.state.version}});
  at.state=0;await running.state;await load.state();
 }
 async function battle(path,body={}){setBattle(await api('POST','f/battle/'+path,body));}
 const copied=async(text,done)=>{
  if(copy)await copy(text);else await navigator.clipboard.writeText(text);
  toast(done);
 };
 const ACTS={
  go:p=>show(p),
  reload:()=>pull(true),
  // 시즌3 참가: 이름이 있으면 바로, 없거나 안 됐으면 이름 칸이 있는 창에서
  s3join:async()=>{
   const {joinSeason3,nameOk,openInvite}=await import('./season3-invite.js');let error='';
   if(nameOk(d.state.name)){
    const was=d.state;d.state={...was,season3:{...was.season3,join:{busy:true,error:''}}};paint();
    try{d.state=await joinSeason3({api,state:was});toast('시즌 3에 참가했어요.');return;}catch(e){error=say(e);d.state=was;}
   }
   if(!stopped)openInvite({doc,api,state:d.state,error,onDone:s=>{d.state=s;if(!stopped)paint();}});
  },
  s3guide:async()=>{const m=await import('./season3-invite.js');m.openInvite({doc,api,state:d.state,onDone:s=>{d.state=s;if(!stopped)paint();}});},
  copysite:()=>copied(KIUGI_SITE_TEXT,'키우기.com을 복사했어요. 방송 공지에 붙여 넣어 주세요.'),
  copymine:()=>copied(fanpageStatusView(d.site).url,'우리 방 주소를 복사했어요.'),
  copy:(...x)=>copied(x.join(':'),`${x.join(':')} 를 복사했어요.`),
  site:async()=>{if(typeof openSite==='function')await openSite();else await copied(KIUGI_SITE_TEXT,'키우기.com을 복사했어요. 인터넷 주소창에 붙여 넣어 주세요.');},
  enable:async()=>{const on=!d.state.enabled;await save({enabled:on});toast(on?'키우기를 켰어요.':'키우기를 껐어요. 기록은 그대로예요.');},
  bow:async()=>{const on=!d.state.season3.bow.enabled;await save({bow:{...d.state.season3.bow,enabled:on}});toast(on?'!세배를 켰어요.':'!세배를 껐어요. 받은 복주머니는 그대로예요.');},
  mode:v=>{d.mode=v;},
  duel:(kind,...rest)=>{
   if(kind==='leave')return twice('duel:leave')&&battle('leave');
   if(kind==='stop')return twice('duel:stop')&&battle('cancel',V.cancelBody(d.battle));
   if(kind==='ask')return battle('challenge',{to:rest.join(':'),mode:d.mode});
   if(kind==='join'){at.rooms=0;return battle('join');}
   return battle(kind,kind==='find'?{mode:d.mode}:kind==='cancel'?V.cancelBody(d.battle):{});
  },
  answer:async(...x)=>{const accept=x.pop()==='1';await battle('answer',{match:x.join(':'),accept});if(accept&&d.battle?.match)show('war');},
  hand:v=>battle('hand',{hand:Number(v)}),fold:()=>battle('fold'),
  resume:async()=>{await resumeBot({api:old,toast});await pull(true);},
  rules:kind=>{const [title,html]=V.rulesView(kind,d);$('#kh-rule-title').textContent=title;$('[data-rules]').innerHTML=html;dialog.showModal();},
  closerules:()=>dialog.close(),
  wordout:async i=>{const f=d.state.settings?.fanpage||{},w=[...(f.bannedWords||[])],[gone]=w.splice(Number(i),1);await save({fanpage:{...f,bannedWords:w}});toast(`‘${gone}’ 을 뺐어요.`);}
 };
 // 바로 바뀌어야 하는 고르기는 다른 일을 기다리지 않는다
 const FREE=new Set(['go','mode','rules','closerules']);
 async function act(key){
  const [name,...rest]=key.split(':'),fn=ACTS[name];if(!fn)return;
  const free=FREE.has(name);if(!free&&busy)return;if(!free)busy=true;
  try{await fn(...rest);}catch(e){if(!stopped)toast(say(e));}finally{if(!free)busy=false;if(!stopped)paint();}
 }
 const onClick=e=>{
  if(e.target===dialog)return dialog.close();
  const b=e.target.closest?.('[data-a]');if(b&&!b.disabled&&box.contains(b))void act(b.dataset.a);
 };
 const onSubmit=e=>{
  const form=e.target.closest?.('[data-form]');if(!form)return;e.preventDefault();
  const input=form.querySelector('input'),v=input.value.trim();
  if(busy)return;busy=true;
  void (async()=>{
   try{
    if(form.dataset.form==='name'){
     if(!v)throw Error('이름을 적어 주세요.');
     await save({character:{...(d.state.settings?.character||{}),name:v}});typed=false;input.value=d.state.name;
     const s=await bridge()?.('sync')?.catch?.(()=>null);if(s)d.site=s;
     if(s?.state==='error')throw Error('이름은 저장했어요. 키우기.com에는 아직 올리지 못했어요. '+String(s.message||''));
     toast('키우기 이름을 저장했어요.');
    }else if(form.dataset.form==='bow'){
     const sec=Number(v);if(!v||!Number.isInteger(sec)||sec<0||sec>600)throw Error('0초부터 600초까지 숫자로 적어 주세요.');
     await save({bow:{...d.state.season3.bow,waitSec:sec}});bowTyped=false;input.value=sec;
     toast(sec?'세배 쉬는 시간을 저장했어요.':'이제 기다리지 않고 세배할 수 있어요.');
    }else{
     const f=d.state.settings?.fanpage||{},had=f.bannedWords||[],add=v.split(/[\s,，、]+/).filter(x=>x&&!had.includes(x));
     if(!add.length)throw Error(v?'이미 넣은 말이에요.':'막을 말을 적어 주세요.');
     await save({fanpage:{...f,bannedWords:[...had,...add]}});input.value='';toast('금지어를 넣었어요.');
    }
   }catch(err){toast(say(err));}finally{busy=false;paint();}
  })();
 };
 const onInput=e=>{
  const k=e.target.dataset?.in;
  if(k==='name'){typed=e.target.value.trim()!==d.state.name;paintName();}
  if(k==='bow')bowTyped=e.target.value!==String(d.state.season3?.bow?.waitSec);
  if(k==='q'){d.q=e.target.value.trim();paint();}
 };
 const onKey=e=>{
  if(!tabs.contains(e.target)||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();const list=places(),i=list.findIndex(x=>x[0]===here),n=list.length,j=e.key==='Home'?0:e.key==='End'?n-1:(i+(e.key==='ArrowRight'?1:-1)+n)%n;
  show(list[j][0]);tabs.querySelector('[aria-selected=true]')?.focus();
 };
 box.addEventListener('click',onClick);box.addEventListener('submit',onSubmit);box.addEventListener('input',onInput);box.addEventListener('keydown',onKey);
 // 창이 숨으면 묻기와 장면을 멈추고, 돌아오면 바로 읽는다
 function look(){
  const gone=doc.hidden===true||isHidden()===true;if(gone===away)return;away=gone;
  if(!away&&alive())void pull(true);
 }
 doc.addEventListener('visibilitychange',look);win.addEventListener('focus',look);
 const timer=setInterval(()=>{
  if(!alive()){if(root.isConnected===false)dispose();return;}
  look();if(!away)void pull();
 },1000);
 function dispose(){
  if(stopped)return;stopped=true;clearInterval(timer);clearTimeout(armTimer);
  doc.removeEventListener('visibilitychange',look);win.removeEventListener('focus',look);if(dialog.open)dialog.close();
 }
 paint();void pull(true);
 return {dispose,refresh:()=>pull(true),show,ready};
}
