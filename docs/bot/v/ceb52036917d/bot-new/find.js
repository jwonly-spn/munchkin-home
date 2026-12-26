import {MunchkinFinder as finder} from './finder.js';
import {game,blocked} from './catalog.js';
import {btn,esc,icon} from './ui.js';
import {pageFor} from './rows.js';
import {onKeyAction} from '../keymap.js';
import {actionFor} from '../search-actions.js';
import {badge,locked,preview,plusPages} from '../plan-ui.js';
import {enterKey} from '../calm-ui.js';
import {MANAGER_FIXED_NOTE} from '../manager-note.js';

// 고정 시안의 놀이 번호와 실제 앱의 놀이 이름을 한 곳에서 맞춘다.
const ids='chosung updown ox balance rps lucky teams battle auto roulette pick lotto auction soundshop shield funding gauge firstboard sticker activity stock life fortune russian fish typing bid reaction unused dice draw clock kiugi music'.split(' ');
const pages={
 commands:['hotkeys','manual','managers','hotkeys'],
 prefs:['spoonlink','spoonlink','spoonlink','tone','device','@feel','contents','@backups','@move','home','device','@account','device','@help','phoneremote','toolbox','@keys','device','@account'],
 sounds:['quickdeck','sound','sound'],first:['spoonlink','spoonlink','home','@setup'],
 history:['report','diagnosis','report','report','report','report'],
 flows:['flows','flows','flows','flows','diagnosis'],album:Array(4).fill('album')
};
const people={
 fixed:'managers',roles:'managers',addManager:'managers',limits:'managers',log:'managers',
 link:'people',helper:'people',thanks:'thanklist',orders:'shop',card:'people',erase:'people',
 bank:'bank',cmd:'bank',money:'people',missing:'people',tiers:'bank',menu:'bank',subs:'subscriber',
 profile:'people',bulk:'people',history:'bank',requests:'people'
};
const simple={home:'home',arcade:'play',all5:'play',playlist:'songs',pause:'home',chat:'home',quiet:'home',theme:'home',
 commands:'hotkeys',prefs:'device',flows:'flows',sounds:'sound',history:'report',album:'album',pets:'kiugi',edit:'entry',tier1:'thanks'};
const special={
 'menu-chatbot':'@helpbot','menu-bank':'bank',
 'recommended-setup':'@recommend','tutorial-help':'@help','command-search':'@commands','op-messages':'@opmsgs',
 'report-file':'@health',mood:'mood',remind:'device',store:'mkshop',support:'device','pc-phone-sync':'spoonlink',vault:'report','disk-full':'device','chat-paint':'device',rank:'device',
 'setup-checklist':'spoonlink','start-records':'spoonlink','import-other-bot':'device','follow-thanks':'thanks','activity-lotto-give':'people',points:'people',
 'give-quick':'people','board-scenes':'board','thanks-one':'thanklist','mobile-bot':'@account'
};
const paid={gift:'thanks',visit:'entry',entry:'entry',sticker:'sticker',firstboard:'firstboard',menuPay:'bank',shield:'shield',fund:'funding',roulette:'roulette',battle:'battle'};
const selector={
 giftSound:'#sound',entrySound:'#sound',entryDetail:'.options',rec5:'[data-a="record"]',closeSongs:'[data-sg-open]',track5:'[data-a="next"]',confirm5:'[data-a^="done:"]',
 newCommand:'[data-add=hotkeys]',addItem:'#add-menu',turn5:'[data-a="spin"]',playlist:'[data-a="auto"]',chat:'#write input'
};
export function destinationFor(row){
 const [id,name,a,,,plan]=row,[op,k,sub,n]=finder.route5(a).split(':');
 let page=special[id],kind,tab,focus=selector[a],click,classic=false;
 if(op==='g'){
  const g=game(ids[k]);page=g.page;kind=g.id;tab=sub;
  // 키우기와 영지전은 새 탭 자리로 바로 연다
  if(kind==='battle')kind='pet:'+({log:'log',commands:'cmd'}[tab]||'war');
  else if(kind==='roulette'&&tab==='log')click='edit:records';
  else if(kind==='kiugi')kind='pet:'+({mon:'pets',coin:'pets',season:'land',setup:'set',log:'log',commands:'cmd'}[tab]||'home');
  else if(tab==='commands')click='commands';
  else if(tab&&tab!=='log'){
   const edit=({setup:'settings',items:'items',tickets:'records',bonus:'bonus',quiz:'quiz',reward:'reward'})[tab];
   if(edit&&(kind==='roulette'||edit==='settings'||edit==='quiz'&&['chosung','ox','balance'].includes(kind)||edit==='reward'&&['games','teams','ox','lucky','gauge'].includes(page)))click='edit:'+edit;
   else classic=true;
  }
 }else if(op==='kind10'){
  kind=11;page=pageFor(kind);focus='#time';
 }else if(op.startsWith('kind')||op==='tier1'){
  // 시안의 하트·팔로우 번호가 앱의 탭 순서와 반대다.
  kind=({kind8:9,kind9:8,tier1:2})[op]??Number(op.slice(4));page=pageFor(kind);
  if(a==='entryDetail'||id==='repeat-split')click='detail';
  if(op==='tier1')click='tier:medium';
 }else if(op==='paid'){
  page=paid[k];kind=page==='entry'?0:page==='thanks'?2:undefined;
  if(k==='battle')kind='pet:war';
  if(k==='entry')focus='#sound';
  if(['gift','visit'].includes(k))click='detail';
 }else if(op==='u'){
  page??=people[sub];
  if(page==='people')tab=['link','helper'].includes(sub)?'links':sub;
  if(page==='managers')tab=id==='manager-invite'?'invite':sub;
  if(page==='bank'){
   focus??=({'bank-direct':'#bank-direct','bank-donation-notice':'#field-donationNotice','bank-daily-wipe':'#field-dailyWipe'})[id]??({bank:'#field-enabled',money:'#balance-search',missing:'#balance-search',tiers:'#add-tier'})[sub];
   tab=sub==='history'?'ledger':sub==='menu'?'menus':sub==='bank'?'settings':sub==='cmd'||sub==='tiers'?sub:'balances';
  }
 }else if(op==='c'){
  page??=k==='rank'?'device':pages[sub]?.[n];
  if(sub==='history'&&page==='report')tab=['summary',null,'card','moments','compare','replay'][n];
  if(sub==='album'&&(id==='album-mail'||n==='1'))tab='mail';
  if(sub==='sounds'&&n==='1')tab='library';
  if(sub==='sounds'&&n==='2')tab=id==='free-voice'||name==='목소리'?'voice':'tts';
  if(id==='spoon-relink')focus='#sl-reconnect';
  if(sub==='prefs'&&n==='1')focus='#sl-names-save';
  if(sub==='flows')tab=['list','recipe','draft','blocks'][n];
  if(sub==='flows')focus=['.fl-list','[data-act=more]','[data-prompt]','.fl-block'][n];
  if(sub==='commands'&&n==='3'){focus='.hk-import';tab='import';}
 }else page??=simple[op];
 if(op==='all5')kind='all';
 if(page==='device')tab=({'menu-voice':'voice','menu-help':'help','menu-phone':'phone','menu-view':'view',remind:'remind',rank:'rank','chat-paint':'paint',support:'help','import-other-bot':'migration','disk-full':'backup',update:'update'})[id]||'view';
 if(['points','activity-lotto-give','give-quick'].includes(id)){tab='money';focus='[data-a=give]';}
 if(id==='vault'||id==='c:jump:prefs:10'){page='report';tab='vault';}
 if(id==='menu-bank')tab='balances';
 if(id==='c:jump:prefs:6'){page='device';tab='voice';click='presets';}
 if(id==='c:jump:prefs:16'){page='device';tab='phone';}
 if(id==='c:jump:prefs:2')tab='steps';
 if(id==='c:jump:prefs:7'&&name==='백업과 옮기기'){page='device';tab='backup';}
 if(id==='c:jump:prefs:9'){page='device';tab='migration';}
 if(id==='c:jump:prefs:13'){page='device';tab='help';focus='[data-a=support]';}
 if(id==='sounds'&&name==='전체 효과음 크기'){page='device';tab='view';focus='[data-set-feel=volume]';}
 if(id==='pc-phone-sync')tab='sync';
 if(id==='start-records'||id==='setup-checklist')tab='steps';
 if(id==='test-profile')focus='#sl-test';
 if(id==='simple-mode')focus='[data-set-press=simple-toggle]';
 if(id==='support')focus='[data-a=support]';
 if(id==='update')focus='.prefUpdate';
 if(id==='board-scenes'||page==='home'&&op==='u')classic=true;
 if(a==='pause')page='spoonlink';
 const tool=page?.startsWith('@')?page.slice(1):null;
 if(!tab)focus??=({auction:'#item',bid:'#auctionTitle',typing:'#phrase'})[kind];
 if(id==='kiugi-boss')kind='pet:boss';
 const tier=page==='managers'&&tab==='fixed'?'':page==='album'||plan==='PRO'?'PRO':plan==='PLUS'||op==='paid'||op==='tier1'||plusPages[page]||page==='flows'||game(kind)?.paid?'PLUS':'';
 return {page:tool?null:page,tool,kind,tab,focus,click,classic,tier,name:id==='recommended-setup'?'기본 설정 다시 고르기':name};
}
const frequent=['chosung-quiz','donation-sound','bank-balance-edit','songs','report'];
const recentKey='jun.bot.find.recent';
export function matches(raw){
 const q=raw.trim();
 if(!q){
  let recent=[];try{recent=JSON.parse(localStorage.getItem(recentKey))||[];}catch{}
  const rows=(recent.length?recent:frequent).map(id=>finder.entries.find(r=>r[0]===id)).filter(Boolean);
  return {rows,title:recent.length?'최근에 쓴 기능':'자주 쓰는 기능'};
 }
 const {kind,rows}=finder.lookup(q,finder.entries);
 if(/^(처음설정|기본설정|뭐부터|기본설정다시고르기)$/.test(q.replace(/\s/g,'')))return {rows:[finder.entries.find(r=>r[0]==='recommended-setup'),...rows.filter(r=>r[0]!=='recommended-setup')]};
 return {rows,title:kind==='similar'?'비슷한 기능':rows.length?'':'찾지 못했어요'};
}
export function planKey(d){
 if(d.click==='presets')return 'presets';
 if(d.page==='report'){
  if(d.tab==='moments')return 'replay';
  if(['compare','replay','vault'].includes(d.tab))return d.tab;
 }
 if(d.page==='managers'&&d.tier==='PRO')return d.tab==='invite'?'manager-invite':'manager-appoint';
 if(d.tier==='PRO'&&d.tool==='account')return 'mobile-bot';
 return d.tier&&d.page==='battle'?'fan':d.page;
}
export const isLocked=(d,plan)=>!!d.tier&&locked(plan,planKey(d));
export function quickFor(row,d,state){
 const [id,,a]=row,g=game(d.kind);
 if(d.tool||d.tab&&a!=='addItem'||d.classic||d.click||a.startsWith('paid:'))return;
 if(a==='theme'||a==='quiet'||a==='pause')return {label:a==='theme'?'바꾸기':a==='quiet'?'멈추기':'봇 켜기·멈추기',action:a};
 if(a==='newCommand'||a==='addItem'||a==='closeSongs')return {label:a==='closeSongs'?'접수 전환':a==='newCommand'?'만들기':'추가',press:true};
 if(a==='turn5')return {label:'돌려 보기',action:'spin'};
 if(g&&/^g:\d+$/.test(a)){
  const label=({auction:'물건 입력',bid:'경매 제목 입력',typing:'문장 입력',russian:'참가자 확인'})[g.id];
  if(label)return {label};
  if(state?.pages?.[g.page]?.enabled!==false)return;
 }
 if(!state||d.focus&&a!=='playlist'||g&&['auto','rps','lotto','draw','dice'].includes(g.id))return;
 if(!g&&!['entry-greeting','thanks-greeting','songs','mood'].includes(id))return;
 const command=g?.page==='playroom'?state.commands.find(c=>c.kind===g.id):undefined;
 const act=actionFor({page:d.page,command},state,row[1]);
 if(act.run)return {label:act.action,run:act.run};
}

function waitFor(root,selector){
 const found=root.querySelector(selector);
 if(found)return Promise.resolve(found);
 return new Promise(resolve=>{
  const finish=el=>{observer.disconnect();clearTimeout(timer);resolve(el);};
  const observer=new MutationObserver(()=>{const el=root.querySelector(selector);if(el)finish(el);});
  const timer=setTimeout(()=>finish(null),2000);
  observer.observe(root,{childList:true,subtree:true});
 });
}
export async function openDestination(ctx,row,quick,fromSearch){
 const {navigate,tools,status,toast,api}=ctx,d=destinationFor(row);
 const {page,kind,classic,tool,tab,click,focus}=d;
 if(isLocked(d,status()?.plan)||game(kind)&&blocked(game(kind),status()?.plan))return preview(planKey(d));
 if(page==='managers'&&tab==='fixed'&&locked(status()?.plan,page)){
  const dialog=document.createElement('dialog');
  dialog.className='calm-confirm';
  dialog.setAttribute('aria-labelledby','fixed-manager-title');
  dialog.innerHTML='<h2 id="fixed-manager-title">고정 매니저 안내</h2><p>봇이 매니저가 아니면 입장 인사가 늦게 나갈 수 있어요.</p><p>'+esc(MANAGER_FIXED_NOTE)+'</p><form method="dialog"><button class="primary">닫기</button></form>';
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);dialog.showModal();return;
 }
 if(tool)return tools.show(tool);
 if(quick?.run){
  if(window.junHasUnsavedChanges?.())return toast('편집 중인 내용을 먼저 저장해 주세요.');
  toast(await quick.run(api));window.dispatchEvent(new Event('jun-settings-saved'));
 }
 const a=quick?.action||row[2];
 if(['setup-checklist','start-records'].includes(row[0])&&!status()?.imported)return window.junApp.showSetup();
 if(a==='pause'&&!quick)return navigate(page,{fromSearch});
 if(['theme','quiet','pause'].includes(a)){
  const head=document.getElementById('bot-heading').shadowRoot;
  if(a==='pause'&&!head.querySelector('[data-a="pause"]'))return navigate('spoonlink',{fromSearch});
  document.getElementById(a==='theme'?'bot-rail':'bot-heading').shadowRoot.querySelector('[data-a="'+a+'"]')?.click();
  return;
 }
 let targetKind=['bank','people','managers','report','album','sound','flows','hotkeys','device','spoonlink'].includes(page)&&tab!=='ledger'?tab:kind;
 const currentPage=document.body.dataset.workspacePage;
 if(['report','diagnosis'].includes(page)&&['report','diagnosis'].includes(currentPage)){
  const live=document.querySelector('#content .sectionForm[data-screen="'+currentPage+'"]')?.dataset.reportLive;
  if(live)targetKind=(tab||(page==='diagnosis'?'diagnosis':'summary'))+':'+live;
 }
 await navigate(page,{fromSearch,kind:targetKind,classic});
 if(document.body.dataset.workspacePage!==page)return;
 const content=document.getElementById('content');
 const root=content.querySelector('[id^="bot-"]')?.shadowRoot||content;
 if(page==='bank'&&tab==='ledger')return tools.show('ledger');
 const act=quick?.action||click;
 if(act){
  const b=await waitFor(root,'[data-a="'+act+'"]');
  if(b&&!b.disabled)b.click();
  else if(quick)toast('방송 연결과 놀이 설정을 확인해 주세요.');
  else if(document.body.dataset.workspacePage===page)toast(d.name+' 항목을 열지 못했어요. 화면을 확인한 뒤 다시 시도해 주세요.');
 }
 if(row[2]==='chat'&&!root.querySelector('#write input'))return ctx.shell.chat?.focusInput?.();
 const el=focus&&(root.querySelector(focus)||content.querySelector(focus))||[...root.querySelectorAll('h2,h3,summary,label')].find(e=>e.textContent.trim()===d.name);
 if(el){
  if(quick?.press&&focus&&el.matches(focus)){el.click();return;}
  for(let node=el;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;
  el.scrollIntoView({block:'nearest'});el.focus({preventScroll:true});
  if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
   el.animate([{outline:'2px solid #8566ef'},{outline:'2px solid transparent'}],{duration:1050});
 }
}

export function installFinder(ctx,root){
 const dialog=document.createElement('dialog');dialog.className='search';dialog.setAttribute('aria-label','무엇을 할까요?');
 dialog.innerHTML='<div class="field row">'+icon('Search')+'<input class="grow" placeholder="무엇을 할까요?" aria-label="찾을 말">'+btn('close','','X','icon','aria-label="닫기"')+'</div><div class="results"></div>';
 root.append(dialog);
 const input=dialog.querySelector('input'),out=dialog.querySelector('.results');
 let state,items=[],at=-1;
 function paint(){
  const {rows,title}=matches(input.value);
  items=rows.filter(row=>row[0]!=='plan-demo').map(row=>{
   const d=destinationFor(row);
   return {row,d,quick:quickFor(row,d,state)};
  }).filter(({d})=>d.tool||Object.hasOwn(ctx.names,d.page));
  at=-1;
  out.innerHTML=(title?'<h3>'+title+'</h3>':'')+items.map(({row,d,quick},i)=>{
   const lock=isLocked(d,ctx.status()?.plan);
   const right=lock?icon('Lock'):quick?btn('run:'+i,quick.label,'','soft'):'<span class="open5">열기</span>';
   return '<div class="row hit5" data-entry="'+esc(row[0])+'">'+btn('open:'+i,'<span>'+esc(d.name)+(d.tier?' '+badge(d.tier):'')+'<small>'+esc(row[4])+'</small></span>','','grow')+right+'</div>';
  }).join('')+(!items.length?btn('help','문의하기','MessageCircle','soft'):'');
  out.scrollTop=0;
 }
 async function choose(action){
  const [key,i]=action.split(':'),hit=items[i];
  const saved={query:input.value,scroll:out.scrollTop};
  dialog.close();
  if(key==='help')return ctx.tools.show('help');
  if(!hit)return;
  try{
   const recent=JSON.parse(localStorage.getItem(recentKey))||[];
   localStorage.setItem(recentKey,JSON.stringify([hit.row[0],...recent.filter(id=>id!==hit.row[0])].slice(0,5)));
  }catch{}
  try{await openDestination(ctx,hit.row,key==='run'?hit.quick:null,saved);}catch(e){ctx.toast(e.message);}
 }
 let generation=0;
 function open(saved){
  if(dialog.open||root.querySelector('#welcome[open]')||document.querySelector('dialog[open]'))return;
  const turn=++generation;
  input.value=saved?.query??'';state=null;paint();dialog.showModal();input.focus();out.scrollTop=saved?.scroll??0;
  ctx.api('search-state').then(s=>{if(turn!==generation||!dialog.open)return;const scroll=out.scrollTop;state=s;paint();out.scrollTop=scroll;}).catch(()=>{});
 }
 dialog.onclick=e=>{const action=e.target.closest('[data-a]')?.dataset.a;if(action)void choose(action);};
 input.oninput=paint;
 input.onkeydown=e=>{
  if(e.isComposing)return;
  if(enterKey(e)){e.preventDefault();if(items.length)void choose('open:'+Math.max(0,at));}
  else if(items.length&&['ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();at=(at+(e.key==='ArrowDown'?1:at<0?0:-1)+items.length)%items.length;
   out.querySelector('.selected')?.classList.remove('selected');
   const b=out.querySelector('[data-a="open:'+at+'"]');b.classList.add('selected');b.scrollIntoView({block:'nearest'});
  }
 };
 onKeyAction('bot.search',open,{first:true});
 return open;
}
