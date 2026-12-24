// 통장 · 메뉴판 화면이 진짜 기록을 읽고 저장하는 길. 그리는 것은 bank.js · menu.js, 여는 것은 pages.js 가 맡아요.
//  스푼 주기 · 거래: /api/live-records(청취자 화면과 같은 길) · 설정: modules/bank, modules/roulette, settings · 신청: f/shop · 목소리: f/voice
//  저장은 한 줄로: 바꾼 칸만 모아 보내고, 다른 곳에서 먼저 바꿨으면(번호가 다르면) 새로 읽은 뒤 그 칸이 그대로일 때만 다시 보내요.
import {tierRows,sortTiers,legacyTierKeys} from '../../../bank-tiers.js';

const clone=v=>structuredClone(v),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const parse=v=>{try{const a=JSON.parse(v||'[]');return Array.isArray(a)?a:[];}catch{return[];}};
export function money({id,account,api,bot,alive,problem,note,changed}){
 const people=(action,body={})=>api('/api/live-records?action='+action+'&account='+account,body);
 // 놀이 화면과 같은 주소. 계정이나 방송이 바뀐 뒤의 부탁은 엔진이 막아요.
 const call=(path,body)=>api('/api/bot/'+path+'?dj='+account+'&room='+(bot()?.liveId||0),body);
 const docs={},patches={},options={rows:[],logs:[],tiers:[],todo:[],roulettes:[],fundings:[],get gifts(){return bot()?.pendingGifts||[];}};
 let book=null,timer=null,line=Promise.resolve(),reading=false,voiceSeen='';

 const readers={
  async bank(){const d=await call('modules/bank');return{revision:d.revision??null,value:d.config||{}};},
  async roulette(){const d=await call('modules/roulette');return{revision:d.revision??null,value:d.config||{}};},
  async settings(){return call('settings');}
 };
 const groups=['voiceSettings','pickSettings'];
 // 설정 묶음은 한 번에 읽고, 저장은 묶음마다 해요
 async function read(name){
  if(!groups.includes(name)){docs[name]=await readers[name]();return;}
  const d=await readers.settings();
  for(const g of groups)docs[g]={revision:d.groupRevisions?.[g],value:{...d.defaults?.[g],...d.settings?.[g]}};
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
 }
 // 새로 읽은 설정을 화면이 보는 자리에 옮겨요
 function fresh(){
  options.voice=docs.voiceSettings?.value;
  if(id==='bank'){options.tiers=tierRows(docs.bank.value);const d=options.direct;if(d){d.switches.roulette=docs.roulette.value.bankSpinEnabled!==false;d.roulette.price=docs.roulette.value.bankSpinPrice||d.roulette.price;d.pick=docs.pickSettings.value.bankPay!==false;}}
 }
 // 아직 무무에 오지 않은 봇 청취자의 통장(guests)은 보기만 해요. 번호는 그 사람 열쇠에서 만들어 목록이 바뀌어도 같아요.
 const install=d=>{book=d;options.rows=d.rows;options.logs=d.logs;options.guests=(d.guests||[]).filter(g=>g.balance>0).map(g=>({number:-1-parseInt(g.key.slice(0,12),16),nickname:g.nickname,tag:g.tag,balance:g.balance,guest:true}));};
 async function direct(){const d=await call('bank/direct');options.direct={...d,pick:docs.pickSettings.value.bankPay!==false};}
 async function load(){
  if(id==='bank'){
   await read('pickSettings');// 봇 설정을 처음 여는 계정이면 이것이 먼저예요
   const [d]=await Promise.all([people('directory'),read('bank'),read('roulette')]);
   install(d);await direct();
  }else{
   await read('voiceSettings');
   const [wheels]=await Promise.all([call('rewards/options').catch(()=>({})),read('bank'),live()]);
   options.roulettes=wheels.roulettes||[];
  }
  fresh();
 }
 // 방송 중에 저절로 바뀌는 것: 거래 · 신청 · 목소리
 async function live(){
  if(id==='bank')return install(await people('directory'));
  const [shop,voice]=await Promise.all([call('f/shop/state').catch(()=>null),call('f/voice/state').catch(()=>null)]);
  if(shop){options.todo=shop.todo||[];options.todoError=shop.todoError||'';}
  options.voiceState=voice;
 }
 async function poll(){
  if(reading)return;reading=true;
  try{await live();if(alive())changed();}catch{/* 다음 차례에 다시 읽어요 */}finally{reading=false;}
 }
 // 스푼 주기: 청취자 화면과 같은 길이에요. 요청 번호가 같으면 엔진이 한 번만 바꿔요.
 async function grant(slip){
  const body={generation:book.generation,liveId:book.liveId,kind:'grant',unit:1,...slip};
  try{const d=await people('editPerson',body);install(d);return d.warning||'';}
  catch(e){
   try{install(await people('directory'));}catch{throw e;}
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
  set('bank',key,value);
 }
 // 놀이 켜기. 통장에서 쓰기를 켰는데 그 놀이가 꺼져 있으면 같이 켜요.
 async function channel(game){options.channels=(await call('play-channel',{id:game,on:true})).channels;}
 return {options,call,channel,load,poll,change,grant,flush,parse,get config(){return docs.bank?.value||{};},
  dispose(){if(timer)void flush();}};
}
