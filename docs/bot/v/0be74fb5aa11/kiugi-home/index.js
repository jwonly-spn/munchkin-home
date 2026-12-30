// 키우기 화면(홈 · 보스 토벌 · 영지전 · 영토 지도 · 몬스터 · 기록 · 명령어 · 설정).
// 먼치킨 봇과 무무스튜디오가 이 폴더를 똑같이 써요. 앱마다 다른 점은 모두 인자와 CSS 변수(--kh-*)로 받아요.
//  api(method, path, body)  /api/bot 아래 경로를 부르고 답을 돌려준다
//  icon(name)               Lucide 이름 → SVG 글
//  toast(text) · copy(text) · openPerson(tag) · openSite()
//  isCurrent()              이 화면을 아직 보고 있는지 · place / onPlace(place) 지금 탭
//  bossExtra(el)            있으면 보스 장면 바로 아래 한 줄을 만들고 부른다. 돌려준 함수는 정리할 때 부른다
//  onState(state)           키우기 상태를 읽을 때마다 부른다(제목 옆 시즌 글 등). views.js seasonLine 과 함께 쓴다
//  isHidden()               창이 숨었는지. 참이면 묻기와 장면을 모두 쉬고 돌아오면 바로 읽는다(안 주면 board-kit.js pageHidden)
//  duel                     1월(시즌3)에도 방 대항전 탭을 둔다(봇·모바일. 무무는 놀이에 있다)
//  siteMain                 있으면 설정에 "첫 화면에 우리 방 보이기"를 둔다
import {fightWatch,fightQuality,fanpageStatusView,KIUGI_SITE_TEXT} from '../kiugi-ui.js';
import {pcEffects} from '../pc-mode.js';
import {restNote,resumeBot,pageHidden} from '../board-kit.js';
import {recordTagOf} from '../listener-id.js';
import {mapJoinText} from '../map-join-text.js';
import {esc,put,shell,freshFight,twoTap,gather} from './util.js';
import {readMap,mineOf,mountMap} from './map.js';
import {loadScene} from './scene.js';
import * as V from './views.js';
export {mountBossPip} from './pip.js';
export {PLACES} from './views.js';

const FIRST_LIST=60,LATE=new Set(['map','site']);
const say=e=>{const t=String(e?.message||'').trim();return /[가-힣]/.test(t)?t:'하던 일을 끝내지 못했어요. 잠시 뒤 한 번 더 해 주세요.';};
const bridge=()=>{
 for(const get of [()=>window,()=>window.parent]){try{const f=get()?.studioWindow?.kiugiFanpage;if(typeof f==='function')return f;}catch{}}
 return null;
};

// 탭마다 바뀌지 않는 뼈대. data-p 칸만 자료가 바뀔 때 다시 그린다.
const FRAME={
 home:()=>`<section class="scene forest" data-p="scene"></section><section class="box c do" data-p="do"></section><div class="three"><section class="box c lands"><div class="r b"><h2>우리 땅</h2><button type="button" class="sm bare" data-a="go:land">지도 보기<i data-ic="ChevronRight"></i></button></div><div class="mini g" data-map="mini"></div><div class="r b" data-p="land"></div></section><section class="box c" data-p="today"></section></div><section class="box c" data-p="strong"></section>`,
 boss:()=>`<div class="stagecol"><section class="scene sea" aria-label="보스 장면"><div class="kg-fight" hidden></div><div class="idle" data-p="idle"></div></section><div class="under" hidden><slot name="boss-extra"></slot></div></div><section class="box c relay" data-p="relay"></section><div class="three wide2"><section class="box c" data-p="todayBoss"></section><section class="box c" data-p="recent"></section></div>`,
 war:()=>`<section class="box team" data-p="team"></section><section class="box c gap"><div class="chips" data-p="chips"></div><ul class="pick scroll" data-p="pick"></ul></section><section class="box c gap" data-p="duel"></section>`,
 duel:()=>`<section class="scene canyon" data-p="arena" aria-live="polite"></section><section class="box" data-p="hands"></section>`,
 land:()=>`<section class="map" data-map="big"><p class="mapwait">지도를 불러오고 있어요.</p></section><div class="c side"><section class="box c" data-p="landNow"></section><section class="box c g" data-p="landLog"></section><button type="button" class="go" data-a="site"><i data-ic="ExternalLink"></i>키우기.com에서 크게 보기</button><button type="button" data-a="copysite"><i data-ic="Copy"></i>청취자에게 알릴 주소 복사</button></div>`,
 pets:()=>`<div class="r bar">${segment('people')}<div class="r end"><span class="r" data-p="peopleBar"></span><input type="search" data-in="q" placeholder="닉네임으로 찾기" aria-label="청취자 찾기"></div></div><section class="box c list"><div class="head"><span></span><span>청취자</span><span>대표 몬스터</span><span>가진 수</span><span class="rt">냥</span></div><div class="scroll g" data-p="people"></div></section><section class="box c scroll person" data-p="person"></section>`,
 dex:()=>`<div class="r b">${segment('dex')}<span class="s mut" data-p="dexCount"></span></div><section class="box chain" data-p="chain"></section><ul class="dexg scroll" data-p="dex"></ul>`,
 log:()=>`<div class="sum" data-p="sum"></div><section class="box c"><div class="chips" data-p="logChips"></div><div class="scroll g" data-p="logs"></div></section>`,
 cmd:()=>'',
 s3duel:()=>`<section class="box c gap" data-p="duel"></section>`,
 s3:()=>`<section class="moon" data-p="scene"></section>`,
 s3people:()=>`<div class="r bar"><input type="search" data-in="q" placeholder="닉네임으로 찾기" aria-label="청취자 찾기"></div><section class="box c list"><div class="head"><span>청취자</span><span>드래곤볼</span><span>복주머니</span><span>황금</span><span>세뱃돈</span></div><div class="scroll g" data-p="wallets"></div></section>`,
 set:()=>`<section class="box" data-p="setBasic"></section><section class="box"><h2>키우기 이름</h2><form class="r" data-form="name"><input data-in="name" maxlength="8" autocomplete="off" aria-label="키우기 이름"><button type="submit">저장</button></form><div class="chat"><span class="s mut">청취자에게 이렇게 보여요</span><p data-name></p></div></section><section class="box" data-p="setSite"></section><section class="box"><h2>아이디 금지어</h2><p class="s mut">나쁜 말은 이미 막고 있어요. 더 막을 말만 넣어 주세요.</p><form class="r" data-form="word"><input data-in="word" maxlength="20" autocomplete="off" placeholder="막을 말" aria-label="막을 말"><button type="submit">넣기</button></form><div class="words" data-p="words"></div></section>`
};
const segment=on=>`<div class="seg" role="group" aria-label="몬스터 보기">${[['people','청취자별'],['dex','몬스터 도감']].map(([k,t])=>`<button type="button" data-a="pets:${k}" class="${k===on?'on':''}" aria-pressed="${k===on}">${t}</button>`).join('')}</div>`;
const PARTS={
 home:{scene:V.sceneHome,do:V.doHome,land:V.landHome,today:V.todayHome,strong:V.strongHome},
 boss:{idle:V.idleBoss,relay:V.relayView,todayBoss:V.todayBoss,recent:V.recentBoss},
 war:{team:V.teamView,chips:V.chipsView,pick:V.pickView,duel:V.duelBox},
 duel:{arena:V.duelScene,hands:V.duelHands},
 land:{landNow:V.landNow,landLog:V.landLog},
 pets:{peopleBar:V.peopleBar,people:V.peopleList,person:V.personView},
 dex:{dexCount:(ic,d)=>`${d.state.catalog?.monsters?.length||0}마리`,chain:V.chainView,dex:V.dexView},
 log:{sum:V.sumView,logChips:V.logChips,logs:V.logView},
 cmd:{},s3duel:{duel:V.duelBox},s3:{scene:V.s3Home},s3people:{wallets:V.walletList},set:{setBasic:V.setBasic,setSite:V.setSite,words:V.setWords}
};

// 청취자 기록을 보고 돌아오면 고르던 명단(찾던 말·순서·고른 사람·펼친 만큼)을 그대로 연다
let back=null;
export function mountKiugiHome({root,api,icon,go=()=>{},toast=()=>{},confirm,openPerson=()=>{},openSite,copy,isCurrent=()=>true,place='home',onPlace=()=>{},onState=()=>{},bossExtra,siteMain=false,duel=false,isHidden=pageHidden}){
 const doc=root.ownerDocument,win=doc.defaultView||window,{root:shade,box,ready}=shell(root,doc);
 const old=(path,body)=>api(body===undefined?'GET':'POST',path,body);
 box.className='kh';
 box.innerHTML='<nav class="tabs" role="tablist" aria-label="키우기 메뉴"></nav><div data-notice></div><div class="view" role="tabpanel"></div><dialog class="rulebox" aria-labelledby="kh-rule-title"><div class="r b"><h2 id="kh-rule-title"></h2><button type="button" class="sm" data-a="closerules">닫기</button></div><div data-rules></div></dialog>';
 const $=q=>box.querySelector(q),view=$('.view'),tabs=$('.tabs'),dialog=$('dialog');
 const known=p=>V.PLACES.some(x=>x[0]===p),places=()=>V.placesOf(d?.state,duel);
 let [here,sub]=String(place||'home').split(':');if(!known(here))here='home';
 const d={state:null,battle:null,auto:null,people:null,map:null,mine:null,site:null,preview:null,previewError:'',rest:null,picks:[],filter:'all',pickMax:FIRST_LIST,mode:'dj',two:[],
  list:{rows:[],total:0,more:false,busy:false,error:''},sort:'power',q:'',who:'',petView:sub==='dex'?'dex':'people',logKind:'전체',siteMain,now:Date.now(),place:here,armed};
 if(back&&here==='pets'&&sub!=='dex'&&Date.now()-back.at<600000)Object.assign(d,{sort:back.sort,q:back.q,who:back.who});else back=null;
 let stopped=false,busy=false,shown='',failed='',maps=[],fight=null,extraOff=null,extraEl=null,noticeId=null,saving=0,away=false,armTimer=null,pages=back?.pages||1,searchTimer=null,previewLevel=0,listTurn=0,typed=false;
 const at={state:0,battle:0,rooms:0,auto:0,people:0,map:0,site:0,list:0,wallets:0},running={};
 back=null;
 const tap=twoTap();
 const alive=()=>!stopped&&isCurrent()&&root.isConnected!==false;

 function armed(ic,action,label,text,cls=''){const on=tap.on(action);return V.btn(ic,action,on?text:label,{cls:cls+(on?' armed':'')});}
 // 되돌리기 어려운 단추는 4초 안에 두 번 눌러야 한다(더블 클릭은 한 번으로 친다)
 function twice(action){
  if(tap.press(action))return true;
  clearTimeout(armTimer);armTimer=setTimeout(paint,4050);paint();return false;
 }

 // ── 그리기 ──
 const screen=()=>here==='war'&&d.battle?.match?'duel':d.state?.season3&&here==='war'?'s3duel':d.state?.season3&&here==='pets'?'s3people':here==='pets'&&d.petView==='dex'?'dex':d.state?.season3&&here==='home'?'s3':here;
 function paintTabs(){
  put(tabs,places().map(([k,t])=>`<button type="button" role="tab" data-a="go:${k}" aria-selected="${k===here}" tabindex="${k===here?0:-1}" class="${k===here?'on':''}">${t}</button>`).join(''));
 }
 function clearView(){
  for(const m of maps)m.dispose();maps=[];
  fight?.stop();fight=null;
  try{extraOff?.();}catch{}extraOff=null;extraEl?.remove();extraEl=null;
 }
 function build(){
  const name=screen();if(shown===name)return;
  clearView();shown=name;view.className='view '+name;view.getRootNode?.().host?.closest('.kiugiPage')?.classList.toggle('moonPage',name==='s3');view.scrollTop=0;typed=false;
  view.innerHTML=(FRAME[name]||(()=>''))();view._kh=undefined;
  for(const i of view.querySelectorAll('[data-ic]'))i.outerHTML=icon(i.dataset.ic);
  if(name==='boss')buildBoss();
  if(name==='set'&&d.state.season3)for(const el of [view.querySelector('[data-p=words]').parentElement,view.querySelector('.chat .s')])el.hidden=true;
  if(name==='pets'||name==='s3people')view.querySelector('[data-in=q]').value=d.q;
  for(const el of view.querySelectorAll('[data-map]'))maps.push(Object.assign(mountMap(el,el.dataset.map==='mini'?{zoom:2.1,pins:false,label:'우리 땅 둘레 지도'}:{zoom:1.3,drag:true}),{big:el.dataset.map==='big',el}));
  if(maps.length)void drawMaps();
 }
 function buildBoss(){
  const stage=view.querySelector('.kg-fight'),scene=stage.parentElement;
  fight=fightWatch({box:stage,doc,load:loadScene(scene),isCurrent:()=>alive()&&shown==='boss',
   api:async()=>freshFight(await api('GET','f/kiugi/fight/local'),{keepMs:60000}),
   avail:()=>scene.clientHeight||Infinity,auto:()=>pcEffects()?.bossAutoplay!==false,quality:()=>fightQuality(pcEffects())});
  if(!away)void fight.start();
  if(typeof bossExtra==='function'){
   extraEl=doc.createElement('div');extraEl.slot='boss-extra';root.append(extraEl);view.querySelector('.under').hidden=false;
   try{extraOff=bossExtra(extraEl)||null;}catch{}
  }
 }
 function paint(){
  if(stopped)return;
  if(!places().some(x=>x[0]===here))here='home';
  d.now=Date.now();d.place=here;paintTabs();
  if(!d.state){
   put($('[data-notice]'),'');shown='';clearView();view.className='view wait';
   put(view,failed?`<div class="none"><p>${esc(failed)}</p><button type="button" data-a="reload">다시 불러오기</button></div>`:'<p class="mut" role="status">키우기를 불러오고 있어요.</p>');return;
  }
  try{d.rest=restNote();}catch{d.rest=null;}
  put($('[data-notice]'),V.noticeView(icon,d));
  build();
  if(shown==='cmd')put(view,V.cmdView(icon,d));
  for(const [k,fn] of Object.entries(PARTS[shown]||{}))put(view.querySelector(`[data-p="${k}"]`),fn(icon,d));
  if(shown==='set')paintName();
 }
 function paintName(){
  const input=view.querySelector('[data-in=name]'),p=view.querySelector('[data-name]');
  if(!typed&&shade.activeElement!==input&&input.value!==d.state.name)input.value=d.state.name||'';
  const own=(input.value.trim()||d.state.name||'').slice(0,8),t=d.state.season3?`시즌3 방 이름: ${d.state.season3.name||own} (참가한 뒤에는 바뀌지 않아요)`:`밤톨#${own}`;if(p.textContent!==t)p.textContent=t;
 }
 async function drawMaps(){
  const list=maps,own=d.mine?.key;
  if(d.map&&list.some(m=>m.failed)){shown='';paint();return;}
  if(!d.map){for(const m of list)if(m.big&&d.mapError){m.el.innerHTML=`<div class="mapwait"><p>${esc(d.mapError)}</p><button type="button" class="sm" data-a="mapretry">다시 불러오기</button></div>`;m.failed=true;}return;}
  for(const m of list){
   if(m.failed||m.map===d.map&&m.own===own)continue;m.map=d.map;m.own=own;
   m.el.querySelector('.mapwait')?.remove();
   try{await m.set(d.map,d.mine);}catch(e){try{console.warn('[키우기] 지도를 그리지 못했어요:',e);}catch{}}
  }
 }

 // ── 불러오기 ──
 async function once(key,fn){if(running[key])return running[key];running[key]=(async()=>{at[key]=Date.now();try{return await fn();}finally{running[key]=null;}})();return running[key];}
 const setMine=()=>{const s=d.state;d.mine=d.map&&s?.map?.answer==='join'?mineOf(d.map,{names:[s.name,d.battle?.name],pct:s.map?.pct}):null;};
 const load={
  state:()=>once('state',async()=>{const s=await api('GET','f/kiugi/state');if(stopped)return;d.state=s;failed='';setMine();onState(s);}),
  battle:()=>once('battle',async()=>{
   const b=d.battle,ask=['home','war'].includes(here)&&b?.joined&&b.running&&!b.match&&Date.now()-at.rooms>(here==='war'?15000:60000);
   if(ask)at.rooms=Date.now();
   const next=await (ask?api('POST','f/battle/rooms',{}):api('GET','f/battle/state'));if(stopped)return;setBattle(next);
  }),
  auto:()=>once('auto',async()=>{const v=await api('GET','f/battle/auto');if(!stopped&&!saving)setAuto(v);}),
  wallets:()=>once('wallets',async()=>{const v=await api('POST','f/kiugi/season3/people',{});if(!stopped)d.wallets=v;}),
  people:()=>once('people',async()=>{const v=await api('GET','f/kiugi/people?page=1');if(!stopped)d.people=v;}),
  map:()=>once('map',async()=>{try{d.map=await readMap();d.mapError='';}catch{if(!d.map)d.mapError='지도를 불러오지 못했어요.';}if(stopped)return;setMine();await drawMaps();}),
  site:()=>once('site',async()=>{const f=bridge();if(!f)return;try{const s=await f('status');if(!stopped)d.site=s;}catch{}})
 };
 function setBattle(b){
  if(d.battle?.match?.id!==b?.match?.id)tap.clear();
  d.battle=b;if(!b?.match||b.match.phase!=='two')d.two=[];
  const n=b?.notice;if(noticeId===null)noticeId=n?.id||0;else if(n&&n.id>noticeId){noticeId=n.id;toast(n.text);}
 }
 function setAuto(v){d.auto=v;d.picks=(v?.team||[]).filter(x=>x.picked).map(x=>x.key);}
 // 청취자 목록: 힘 순은 엔진 차례 그대로 이어 받고, 냥 순은 모두 받은 뒤 화면에서 줄을 세운다
 async function loadList({quiet=false}={}){
  const turn=++listTurn,L=d.list,q=encodeURIComponent(recordTagOf(d.q)),coin=d.sort==='coin';
  at.list=Date.now();L.busy=true;if(!quiet){L.error='';paint();}
  try{
   const got=await gather(p=>api('GET',`f/kiugi/people?q=${q}&page=${p}`),{want:pages,all:coin,ok:()=>!stopped&&turn===listTurn});
   if(!got)return;const {rows,total,more}=got;
   if(coin)rows.sort((a,b)=>(b.nyang||0)-(a.nyang||0));
   Object.assign(L,{rows,total,more,error:''});
   if(!rows.some(r=>r.tag===d.who))d.who=rows[0]?.tag||'';
  }catch(e){if(turn===listTurn&&!quiet)L.error=say(e);}
  finally{if(turn===listTurn){L.busy=false;paint();}}
 }
 async function loadPreview(level){
  if(previewLevel===level)return;previewLevel=level;d.preview=null;d.previewError='';paint();
  try{const p=await api('POST','f/kiugi/boss/preview',{level});if(previewLevel===level)d.preview=p;}
  catch(e){if(previewLevel===level)d.previewError=say(e);}
  paint();
 }
 // 냥 순은 모두 받아야 줄을 세울 수 있어, 화면을 새로 열거나 직접 누를 때만 받는다
 const listDue=(now,force)=>d.sort==='coin'?!at.list:force||now-at.list>=30000;
 // 지금 탭에 필요한 것만, 정해 둔 간격이 지났을 때만 읽는다
 async function pull(force=false){
  if(stopped)return;
  const now=Date.now(),due=(k,ms)=>force||now-at[k]>=ms,jobs=[],add=(k,ms)=>{
   if(!due(k,ms))return;
   // 온 것부터 그린다. 인터넷에서 받는 지도와 사이트 상태는 아무도 기다리지 않는다
   const job=load[k]().then(()=>true,e=>{if(k==='state'&&!d.state)failed=say(e);}).then(()=>{if(stopped)return;setMine();paint();if(d.map)void drawMaps();});
   if(!LATE.has(k))jobs.push(job);
  };
  if(d.state?.season3){
   add('state',d.state.season3.vote?1000:5000);add('site',30000);
   if(duel)add('battle',here==='war'||d.battle?.match?1000:5000);
   if(here==='pets')add('wallets',d.wallets?.busy?1000:5000);
   if(jobs.length)await Promise.all(jobs);
   if(!stopped)paint();return;
  }
  add('state',5000);add('battle',here==='war'||d.battle?.match?1000:5000);add('site',30000);
  if(['home','war','land','log'].includes(here))add('auto',15000);
  if(['home','boss','war'].includes(here))add('people',30000);
  if(['home','land','log'].includes(here))add('map',60000);
  if(here==='pets'&&d.petView==='people'&&!d.list.busy&&listDue(now,force)&&!d.list.error)void loadList({quiet:d.list.rows.length>0});
  if(jobs.length)await Promise.all(jobs);
  if(stopped)return;
  if(here==='boss'&&d.state?.boss?.on)void loadPreview(Number(d.state.boss.relay)||3);
  setMine();paint();
 }

 // ── 누르기 ──
 function show(next,view2){
  if(!known(next))return;
  const moved=next!==here;here=next;if(view2)d.petView=view2;
  if(moved){tap.clear();at.list=0;onPlace(here);}
  paint();void pull(moved);
 }
 async function save(patch){
  await api('POST','settings',{group:'kiugiSettings',value:{...d.state.settings,...patch},groupRevisions:{kiugiSettings:d.state.version}});
  at.state=0;await running.state;await load.state();
 }
 async function battle(path,body={}){setBattle(await api('POST','f/battle/'+path,body));}
 async function pick(next){
  d.picks=next;saving++;paint();
  try{const v=await api('POST','f/battle/auto-team',{picks:next});saving--;if(!saving)setAuto(v);}
  catch(e){saving--;await load.auto().catch(()=>{});throw e;}
 }
 const copied=async(text,done)=>{
  if(copy)await copy(text);else await navigator.clipboard.writeText(text);
  toast(done);
 };
 const ACTS={
  go:p=>show(p),
  reload:()=>pull(true),
  mapretry:()=>{d.mapError='';at.map=0;shown='';paint();return load.map();},
  pets:v=>{d.petView=v;paint();return pull();},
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
  season:async()=>{const m=await import('../s2-poster.js');await m.showS2Poster({openKiugi:typeof openSite==='function'?openSite:null});},
  enable:async()=>{const on=!d.state.enabled;await save({enabled:on});toast(on?'키우기를 켰어요.':'키우기를 껐어요. 기록은 그대로예요.');},
  sitemain:async()=>{const f=d.state.settings?.fanpage||{},on=f.main===false;await save({fanpage:{...f,main:on}});void bridge()?.('sync')?.catch?.(()=>{});toast(on?'키우기.com 첫 화면에 보여요.':'키우기.com 첫 화면에서 뺐어요.');},
  map:async answer=>{d.state=await api('POST','f/kiugi/map',{answer});at.auto=0;toast(answer==='join'?mapJoinText(d.state?.map):'나중에 영토 지도에서 참가할 수 있어요.');},
  relay:async v=>{const level=Number(v);if(level===Number(d.state.boss?.relay))return;await save({boss:{...(d.state.settings?.boss||{}),relay:level}});toast(`채팅 중계를 ${level}단계로 바꿨어요.`);await loadPreview(level);},
  preview:()=>{previewLevel=0;return loadPreview(Number(d.state.boss?.relay)||3);},
  filter:v=>{d.filter=v;d.pickMax=FIRST_LIST;},
  pickmore:()=>{d.pickMax+=FIRST_LIST;},
  team:(kind,...rest)=>{
   const key=rest.join(':'),size=d.auto?.size||5;
   if(kind==='reset')return pick([]);
   if(kind==='out')return pick(d.picks.filter(k=>k!==key));
   if(d.picks.length>=size)return toast(`대표팀은 ${size}마리까지예요. 먼저 한 마리를 빼 주세요.`);
   return pick([...d.picks,key]);
  },
  mode:v=>{d.mode=v;},
  duel:(kind,...rest)=>{
   if(kind==='leave')return twice('duel:leave')&&battle('leave');
   if(kind==='stop')return twice('duel:stop')&&battle('cancel',V.cancelBody(d.battle));
   if(kind==='ask')return battle('challenge',{to:rest.join(':'),mode:d.mode});
   if(kind==='join'){at.rooms=0;return battle('join');}
   return battle(kind,kind==='find'?{mode:d.mode}:kind==='cancel'?V.cancelBody(d.battle):{});
  },
  answer:async(...x)=>{const accept=x.pop()==='1';await battle('answer',{match:x.join(':'),accept});if(accept&&d.battle?.match)show('war');},
  hand:v=>battle('hand',{hand:Number(v)}),drop:v=>battle('drop',{hand:Number(v)}),fold:()=>battle('fold'),
  two:v=>{if(d.two.length<2)d.two=[...d.two,Number(v)];},tworeset:()=>{d.two=[];},
  twosend:()=>{const hands=d.two;d.two=[];return battle('two',{hands});},
  resume:async()=>{await resumeBot({api:old,toast});await pull(true);},
  sort:v=>{d.sort=v;pages=1;d.who='';d.list.rows=[];return loadList();},
  people:v=>{if(v==='more')pages++;return loadList();},
  who:(...x)=>{d.who=x.join(':');const el=view.querySelector('.person');if(el)el.scrollTop=0;},
  person:(...x)=>{back={sort:d.sort,q:d.q,who:d.who,pages,at:Date.now()};openPerson(x.join(':'));},
  forgetid:async(...x)=>{const tag=x.join(':');if(!twice('forgetid:'+tag))return;await api('POST','f/kiugi/forget-id',{tag});toast('아이디를 지웠어요.');await loadList({quiet:true});},
  forget:async(...x)=>{const tag=x.join(':');if(!twice('forget:'+tag))return;await api('POST','f/kiugi/forget',{tag,confirm:'지우기'});toast('키우기 기록을 지웠어요.');at.people=0;await loadList({quiet:true});},
  log:v=>{d.logKind=v;},
  rules:kind=>{const [title,html]=V.rulesView(kind,d);$('#kh-rule-title').textContent=title;$('[data-rules]').innerHTML=html;dialog.showModal();},
  closerules:()=>dialog.close(),
  wordout:async i=>{const f=d.state.settings?.fanpage||{},w=[...(f.bannedWords||[])],[gone]=w.splice(Number(i),1);await save({fanpage:{...f,bannedWords:w}});toast(`‘${gone}’ 을 뺐어요.`);}
 };
 // 바로 바뀌어야 하는 고르기는 다른 일을 기다리지 않는다
 const FREE=new Set(['go','pets','filter','pickmore','mode','two','tworeset','who','log','rules','closerules','sort','people','team','preview']);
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
  if(k==='q'&&d.state.season3){d.q=e.target.value.trim();paint();}
  else if(k==='q'){d.q=e.target.value.trim();clearTimeout(searchTimer);searchTimer=setTimeout(()=>{pages=1;d.who='';void loadList();},250);}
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
  if(away)fight?.stop();else if(alive()){void fight?.start();void pull(true);}
 }
 doc.addEventListener('visibilitychange',look);win.addEventListener('focus',look);
 const timer=setInterval(()=>{
  if(!alive()){if(root.isConnected===false)dispose();return;}
  look();if(!away)void pull();
 },1000);
 function dispose(){
  if(stopped)return;stopped=true;clearInterval(timer);clearTimeout(armTimer);clearTimeout(searchTimer);clearView();
  doc.removeEventListener('visibilitychange',look);win.removeEventListener('focus',look);if(dialog.open)dialog.close();
 }
 paint();void ready.then(()=>{if(!stopped){for(const m of maps)m.map=null;void drawMaps();}});void pull(true);
 return {dispose,refresh:()=>pull(true),show,ready};
}
