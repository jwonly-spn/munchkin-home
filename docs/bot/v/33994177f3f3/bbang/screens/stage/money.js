// 통장 · 메뉴판 화면이 진짜 기록을 읽고 저장하는 길. 그리는 것은 bank.js · menu.js, 여는 것은 pages.js 가 맡아요.
//  스푼 주기 · 거래: /api/live-records(청취자 화면과 같은 길) · 설정: modules/bank, modules/roulette, settings · 신청: f/shop · 목소리: f/voice
//  저장은 한 줄로: 바꾼 칸만 모아 보내고, 다른 곳에서 먼저 바꿨으면(번호가 다르면) 새로 읽은 뒤 그 칸이 그대로일 때만 다시 보내요.
import {RECENT,oldTrades} from '../../ui/old-trades.js';
import {tierRows,sortTiers,legacyTierKeys} from '../../../bank-tiers.js';

const clone=v=>structuredClone(v),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const parse=v=>{try{const a=JSON.parse(v||'[]');return Array.isArray(a)?a:[];}catch{return[];}};
export function money({id,account,api,last,bot,alive,problem,note,changed}){
 const people=(action,body={})=>api('/api/live-records?action='+action+'&account='+account,body);
 // 놀이 화면과 같은 주소. 계정이나 방송이 바뀐 뒤의 부탁은 엔진이 막아요.
 const call=(path,body)=>api('/api/bot/'+path+'?dj='+account+'&room='+(bot()?.liveId||0),body);
 const docs={},patches={},options={rows:[],logs:[],oldLogs:(number,after)=>people('personLogs',{number,unit:1,generation:book?.generation,...(after?{after}:{})}),tiers:[],todo:[],roulettes:[],fundings:[],get gifts(){return bot()?.pendingGifts||[];}};
 let book=null,settled=Promise.resolve(),shown=false,skipped=0,timer=null,line=Promise.resolve(),reading=false,voiceSeen='';

 const readers={
  async bank(){const d=await call('modules/bank');return{revision:d.revision??null,value:d.config||{}};},
  async roulette(){const d=await call('modules/roulette');return{revision:d.revision??null,value:d.config||{}};},
  async settings(){return call('settings');}
 };
 const groups=['voiceSettings','pickSettings','pointShopSettings'];
 // 설정 묶음은 한 번에 읽고, 저장은 묶음마다 해요
 async function read(name){
  if(!groups.includes(name)){docs[name]=await readers[name]();return;}
  const d=await readers.settings();
  for(const g of groups){
   if(g!==name&&patches[g])continue; // 다른 묶음이 저장을 기다리면 그동안 고친 값도 남겨요.
   docs[g]={revision:d.groupRevisions?.[g],value:{...d.defaults?.[g],...d.settings?.[g]}};
  }
  if(id==='menu'){
   options.songs={...d.defaults?.songSettings,...d.settings?.songSettings};
   options.sounds={...d.defaults?.soundShopSettings,...d.settings?.soundShopSettings};
  }
  options.channels=d.channels||null;// 켜 둔 놀이(룰렛 · 실드 · 펀딩은 놀이가 꺼져 있으면 채팅을 안 들어요)
  options.fundings=(d.settings?.fundings||[]).filter(f=>f&&f.id);
 }
 async function write(name){
  const doc=docs[name],value=doc.value;
  if(groups.includes(name)){const r=await call('settings',{group:name,value,groupRevisions:{[name]:doc.revision}});doc.revision=r.groupRevisions?.[name]??doc.revision;}
  else{const r=await call('modules/'+name,{revision:doc.revision,config:value});doc.revision=r.revision;}
 }
 // patch: {칸: {before, now}} — before 는 고치기 전에 저장돼 있던 값
 function set(name,key,now){
  const doc=docs[name];if(!doc)return;
  const patch=patches[name]||={};
  if(!(key in patch))patch[key]={before:clone(doc.value[key])};
  patch[key].now=now;doc.value[key]=now;
  note('저장 중…');clearTimeout(timer);timer=setTimeout(flush,350);
 }
 function flush(){clearTimeout(timer);timer=null;return line=line.then(send,send);}
 async function send(){
  let bad=null,renew=false;
  const points=!!patches.pointShopSettings;
  const keep=(name,patch)=>{const later=patches[name]||{};patches[name]={...later};for(const [k,p] of Object.entries(patch))patches[name][k]={before:p.before,now:k in later?later[k].now:p.now};};
  for(const name of Object.keys(patches)){
   const patch=patches[name];if(!patch||!Object.keys(patch).length)continue;
   delete patches[name];
   try{await write(name);}
   catch(e){
    // 다른 곳(휴대폰 · 채팅 명령)에서 먼저 바꿨는지 새로 읽어 봐요. 연결이 끊긴 것이면 그대로 두고 다시 저장할 수 있게 해요.
    const old=docs[name];
    try{await read(name);}catch{docs[name]=old;keep(name,patch);bad=e;continue;}
    const doc=docs[name],moved=!same(doc.revision,old.revision),arrived=Object.entries(patch).every(([k,p])=>same(doc.value[k],p.now));
    const later=()=>{for(const [k,p] of Object.entries(patches[name]||{}))doc.value[k]=p.now;};
    if(arrived){later();renew=true;continue;}// 답만 못 받았고 저장은 됐어요. 그사이 고친 칸은 다음 차례에 저장해요
    const clash=moved&&Object.entries(patch).some(([k,p])=>!same(doc.value[k],p.before));
    if(clash){delete patches[name];if(!Object.keys(patches).length){clearTimeout(timer);timer=null;}bad=Error('다른 곳에서 먼저 바꿔서 지금 값으로 다시 보여 드려요. 한 번 더 고쳐 주세요.');bad.shown=true;continue;}
    for(const [k,p] of Object.entries(patch))doc.value[k]=p.now;
    later();
    if(moved)try{await write(name);renew=true;continue;}catch(again){e=again;}
    keep(name,patch);bad=e;
   }
  }
  if(!alive())return;
  if(renew&&!bad?.shown){fresh();changed(false);}// 다른 곳에서 바꾼 칸도 화면에 보여요
  if(bad){note('저장 실패',!bad.shown);problem(bad.message);if(bad.shown){fresh();changed(true);}}
  else if(!Object.keys(patches).length&&!timer){note('');problem('');}
  if(points&&(!bad||bad.shown))void options.readPoints();
 }
 // 새로 읽은 설정을 화면이 보는 자리에 옮겨요
 function fresh(){
  options.voice=docs.voiceSettings?.value;
  options.pointShop=docs.pointShopSettings?.value;
  if(id==='bank'){options.tiers=tierRows(docs.bank.value);const d=options.direct;if(d){d.switches.roulette=docs.roulette.value.bankSpinEnabled!==false;d.roulette.price=docs.roulette.value.bankSpinPrice||d.roulette.price;d.pick=docs.pickSettings.value.bankPay!==false;}}
 }
 // 아직 무무에 오지 않은 봇 청취자의 통장(guests)은 보기만 해요. 번호는 그 사람 열쇠에서 만들어 목록이 바뀌어도 같아요.
 // ‘모두’ 통장에서 ‘더 보기’를 누르면 한 번 길게 받아 두고, 그 뒤 새 목록은 이어 붙여요. 기록이 바뀌거나 가운데가 비면 버려요.
 // 처음 채울 때는 몇 쪽만(few) 받고, 나머지는 ‘더 보기’를 누를 때 받아요.
 let few=0;
 const every=oldTrades(({after})=>{const n=after?0:few;return people('directory',n?{recent:RECENT*n}:undefined).then(d=>({logs:d.logs.filter(r=>r.unit===1&&!r.field),next:n&&d.more?'rest':null}));});
 const install=d=>{
  if(d.generation!==options.records)every.clear();every.feed(d.logs,!!d.more);options.fresh=d.logs;
  book=d;options.rows=d.rows;options.logs=every.rows(undefined,1,d.logs);options.more=!!d.more;options.today=d.today;options.records=d.generation;options.all=every.ended(undefined,1);
  options.guests=(d.guests||[]).filter(g=>g.balance>0).map(g=>({number:-1-parseInt(g.key.slice(0,12),16),nickname:g.nickname,tag:g.tag,balance:g.balance,guest:true}));};
 // 사람과 거래: 전에 연 적이 있으면 지난 목록을 바로 보이고, 새 목록이 오면 바뀐 것을 다시 그려요. settled 는 새 목록이 온 때예요(주기는 그 뒤에만 해요).
 function openBook(){
  const get=()=>people('directory',recent);
  if(!last)return settled=get().then(install);
  let first;const early=new Promise(ok=>{first=ok;});
  settled=last.open('directory/'+account,get,(d,{old,same})=>{if(!same)install(d);first();if(!old&&!same&&shown&&alive())changed();})
   .then(async({dropped})=>{if(dropped&&alive()){install(await get());if(shown&&alive())changed();}});
  settled.catch(e=>{if(shown&&alive())problem(e.message);});
  return Promise.race([early,settled]);
 }
 // 처음에는 최근 거래만 받아요. ‘모두’ 통장에서 끝까지 내려가면 한 번 길게 받아요.
 const recent={recent:RECENT};
 // 새 목록을 못 받았으면 누른 때 한 번 더 받아요. 그래야 단추가 계속 막히지 않아요.
 const renewed=()=>settled.catch(async()=>{const d=await people('directory',recent);install(d);settled=Promise.resolve();if(alive())problem();});
 options.whole=async pages=>{
  await renewed();if(pages&&every.opened(undefined,1))return;
  few=pages||0;const job=every.load(undefined,1);few=0;let got=await job;
  if(!pages&&!every.ended(undefined,1))got=await every.load(undefined,1)||got;// 몇 쪽만 받아 둔 뒤 누르면 나머지를 받아요
  if(got)install(book);
 };
 async function direct(){const d=await call('bank/direct');options.direct={...d,pick:docs.pickSettings.value.bankPay!==false};}
 async function load(){
  if(id==='bank'){
   await read('pickSettings');// 봇 설정을 처음 여는 계정이면 이것이 먼저예요
   await Promise.all([openBook(),read('bank'),read('roulette')]);
   await direct();shown=true;
  }else{
   await read('voiceSettings');
   const [wheels]=await Promise.all([call('rewards/options').catch(()=>({})),read('bank'),live()]);
   options.roulettes=wheels.roulettes||[];
  }
  fresh();
 }
 // 설정에는 원래 줄만 저장해요. 판매 가능 여부와 구매 기록은 상점을 열 때부터 따로 읽어요.
 let pointRequest=0;
 options.readPoints=async(refresh=true)=>{
  const request=++pointRequest,previous=options.pointState;
  const current=()=>alive()&&request===pointRequest&&previous===options.pointState;
  try{
   const state=await call('f/pointshop/state');
   if(!current())return;
   options.pointState=state;options.pointError='';
  }catch(e){if(!current())return;options.pointError=e.message;}
  if(refresh)changed();
 };
 // 방송 중에 저절로 바뀌는 것: 거래 · 신청 · 목소리
 async function live(){
  if(id==='bank'){
   await settled.catch(()=>{});// 처음 부탁한 목록이 늦게 와서 새 목록을 덮지 않게 해요
   // 돈이 그대로면 엔진이 같다고만 답해요. 이름처럼 다른 것이 바뀌었을 수 있어서 1분에 한 번은 다 받아요.
   const tag=++skipped%15?book?.moneyTag:null,d=await people('directory',{...recent,...(tag?{unless:tag}:{})});
   if(d.same){settled=Promise.resolve();return false;}// 가진 목록이 지금 것과 같아요
   install(d);settled=Promise.resolve();return;
  }
  const [shop,voice]=await Promise.all([call('f/shop/state').catch(()=>null),call('f/voice/state').catch(()=>null),pointRequest&&options.readPoints(false)]);
  if(shop){options.todo=shop.todo||[];options.todoError=shop.todoError||'';}
  options.voiceState=voice;
 }
 async function poll(){
  if(reading)return;reading=true;
  try{if(await live()!==false&&alive())changed();}catch{/* 다음 차례에 다시 읽어요 */}finally{reading=false;}
 }
 // 스푼 주기: 청취자 화면과 같은 길이에요. 요청 번호가 같으면 엔진이 한 번만 바꿔요.
 async function grant(slip){
  await renewed();// 지난 목록을 보고 눌렀어도 새 목록으로 처리해요
  if(slip.id!=null&&!options.rows.some(p=>p.id===slip.id&&p.number===slip.number))throw Error('청취자 목록이 바뀌었어요. 다시 골라 주세요.');
  const body={...recent,generation:book.generation,liveId:book.liveId,kind:'grant',unit:1,...slip};
  try{const d=await people('editPerson',body);install(d);return d.warning||'';}
  catch(e){
   try{install(await people('directory',recent));}catch{throw e;}
   if(options.logs.some(r=>r.receipt==='studio:'+slip.requestId))return'';// 답만 못 받았고 스푼은 바뀌었어요
   throw e;
  }
 }
 function change(key,value){
  if(key==='tiers'){const rows=sortTiers(value);options.tiers=rows;for(const [k,v] of Object.entries({...legacyTierKeys(rows,docs.bank.value),tierDefinitions:JSON.stringify(rows)}))set('bank',k,v);return;}
  if(key==='roulette'){options.direct.switches.roulette=value;return set('roulette','bankSpinEnabled',value);}
  if(key==='spinPrice'){options.direct.roulette.price=value;return set('roulette','bankSpinPrice',value);}
  if(key==='pick'){options.direct.pick=value;return set('pickSettings','bankPay',value);}
  if(key.startsWith('@voiceSettings.')){set('voiceSettings',key.slice(15),value);options.voice=docs.voiceSettings.value;return;}
  if(key.startsWith('@pointShopSettings.')){set('pointShopSettings',key.slice('@pointShopSettings.'.length),value);options.pointShop=docs.pointShopSettings.value;return;}
  set('bank',key,value);
 }
 // 놀이 켜기. 통장에서 쓰기를 켰는데 그 놀이가 꺼져 있으면 같이 켜요.
 async function channel(game){options.channels=(await call('play-channel',{id:game,on:true})).channels;}
 return {options,call,channel,load,poll,change,grant,flush,parse,get config(){return docs.bank?.value||{};},
  dispose(){if(timer)void flush();}};
}
