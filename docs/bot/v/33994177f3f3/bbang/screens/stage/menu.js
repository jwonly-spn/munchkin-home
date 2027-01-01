// 메뉴판: 카페 칠판에 적힌 메뉴와 주방 주문표예요. 칠판의 줄을 누르면 그 자리에서 고쳐요. 목소리 변조는 같은 화면 안에서 크게 열려요.
// 읽는 것(money.js 가 채워요) — kit.config: 통장 설정(menuDefinitions 글) · kit.options: {todo}(f/shop/state) {roulettes} {fundings} {voice}(voiceSettings) {voiceState}(f/voice/state)
//  목소리 변조는 메뉴 목록에 적지 않고 voiceSettings 에만 둬요(menuName 이름 · menuOrder 자리). 옛 판이 0스푼 메뉴로 읽을 일이 없어요.
//          kit.app.voiceChange.route: 'split'(따로 받기) | 'livecall' | 'single'(하나로 받기) · .temp: 지금 나가는 청취자 목소리
import {has,look} from '../../look-name.js';
import {esc,num,pane,button,stepper,field,word,paint,wire,choose} from './kit.js';
import {sheet} from './index.js';
import {mountPointShop} from './pointshop.js';
import {art} from './bank-art.js';
import {label} from '../../ui/common.js';

export const power=false; // 메뉴마다 켜고 꺼서 화면 전체 스위치가 없어요.
// 무엇을 주는 메뉴인지: [그림, 이름, 단위]. 이름은 통장 엔진 menuTypeLabel 과 같은 뜻이에요.
const kinds={
 reaction:['star','내가 해 주기',''],voice:['mic','목소리 변조',''],roulette_ticket:['ticket','룰렛권','장'],edibot_lotto:['lotto','복권','장'],
 shield_plus:['shield','실드 더하기','개'],shield_minus:['crack','실드 빼기','개'],funding_plus:['targetPlus','펀딩 더하기','스푼'],funding_minus:['targetMinus','펀딩 빼기','스푼']
};
const starts={reaction:'노래 한 곡',voice:'목소리 변조',roulette_ticket:'룰렛권',edibot_lotto:'복권',shield_plus:'실드 더하기',shield_minus:'실드 빼기',funding_plus:'펀딩 더하기',funding_minus:'펀딩 빼기'};
// 목소리 얼굴. 차례와 이름은 voice-change-rules.cjs 와 같아요.
const head='<circle cx="32" cy="33" r="21" fill="var(--f)"/>',eyes='<circle cx="25" cy="31" r="2.6"/><circle cx="39" cy="31" r="2.6"/>';
const face=(c,body)=>`<svg viewBox="0 0 64 64" aria-hidden="true" style="--f:${c}">${body}</svg>`;
const smile='<path d="M25 40c3.5 4 10.5 4 14 0" fill="none" stroke="#2a2320" stroke-width="2.6" stroke-linecap="round"/>';
const voices=[
 ['robot','로봇','🤖',face('#9fb8c8','<path d="M32 6v8" stroke="#5d7685" stroke-width="3"/><circle cx="32" cy="6" r="3.5" fill="#e2574c"/><rect x="12" y="14" width="40" height="38" rx="9" fill="var(--f)"/><rect x="19" y="24" width="10" height="10" rx="3" fill="#1d2b33"/><rect x="35" y="24" width="10" height="10" rx="3" fill="#1d2b33"/><path d="M21 43h22" stroke="#1d2b33" stroke-width="4" stroke-dasharray="4 2.5"/>')],
 ['criminal','범죄자','🕵',face('#e8c39e',head+'<rect x="10" y="26" width="44" height="11" fill="#17171a"/>'+'<path d="M26 45h12" stroke="#2a2320" stroke-width="2.6" stroke-linecap="round"/>')],
 ['male','남자','🧔',face('#e8c39e',head+'<path d="M11 31C11 16 20 10 32 10s21 6 21 21c-5-3-6-9-6-9-8 3-22 3-30 0 0 0-1 6-6 9Z" fill="#4a3427"/><g fill="#2a2320">'+eyes+'</g><path d="M17 40c3 11 9 14 15 14s12-3 15-14c-6 2-9-2-15-2s-9 4-15 2Z" fill="#4a3427"/><path d="M27 44h10" stroke="#e8c39e" stroke-width="2.6" stroke-linecap="round"/>')],
 ['female','여자','👩',face('#f0cba8','<path d="M9 54C6 24 16 8 32 8s26 16 23 46Z" fill="#7a4a35"/>'+head.replace('21','18')+'<path d="M14 31c8-1 14-6 17-13 3 6 11 12 19 13C49 19 42 13 32 13S15 19 14 31Z" fill="#7a4a35"/><g fill="#2a2320"><circle cx="25" cy="34" r="2.5"/><circle cx="39" cy="34" r="2.5"/></g>'+smile)],
 ['helium','헬륨','🎈',face('#ee6a5f','<path d="M32 50v10" stroke="#8b8b8b" stroke-width="2"/><ellipse cx="32" cy="27" rx="20" ry="23" fill="var(--f)"/><path d="m28 54 4-5 4 5Z" fill="var(--f)"/><path d="M20 20c1-5 4-8 8-9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/><g fill="#2a2320"><circle cx="25" cy="27" r="2.6"/><circle cx="39" cy="27" r="2.6"/><ellipse cx="32" cy="36" rx="3.5" ry="4"/></g>')],
 ['phone','전화기','☎',face('#5aa878','<path d="M10 24c0-14 44-14 44 0v6H42v-6c-6-3-14-3-20 0v6H10Z" fill="#33694b"/><path d="M20 30h24l8 22H12Z" fill="var(--f)"/><circle cx="32" cy="41" r="7.5" fill="#fff"/><circle cx="32" cy="41" r="2.5" fill="#33694b"/>')],
 ['radio','무전기','📻',face('#4b5a49','<path d="M21 4v16" stroke="#2e382d" stroke-width="4" stroke-linecap="round"/><rect x="15" y="16" width="34" height="44" rx="6" fill="var(--f)"/><rect x="21" y="22" width="22" height="11" rx="2" fill="#bfe08a"/><path d="M22 40h20M22 46h20M22 52h20" stroke="#222a21" stroke-width="3" stroke-linecap="round"/>')],
 ['cave','동굴','🦇',face('#8d7b6c','<path d="M4 56C4 24 16 8 32 8s28 16 28 48Z" fill="var(--f)"/><path d="M15 56c0-20 6-31 17-31s17 11 17 31Z" fill="#26201c"/><path d="M32 41c-2-4-6-4-9-3 2 1 2 4 4 5 2-1 3 1 5 3 2-2 3-4 5-3 2-1 2-4 4-5-3-1-7-1-9 3Z" fill="#b9a5d8"/>')],
 ['monster','괴물','👹',face('#8b6bb8','<path d="M14 24 9 7l14 9ZM50 24l5-17-14 9Z" fill="#f0e2bd"/>'+head+'<path d="m19 25 10 5M45 25l-10 5" stroke="#2a2320" stroke-width="3" stroke-linecap="round"/><g fill="#ffe36a"><circle cx="25" cy="33" r="3.5"/><circle cx="39" cy="33" r="3.5"/></g><path d="M21 42h22l-3 5-3-5-3 5-3-5-3 5-3-5Z" fill="#fff"/>')]
];
const wave=n=>`<span class="wave" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i style="--h:${[5,9,14,8,18,11,22,13,7,16,20,10,6,15][i%14]}px;--d:${-(i%7)*.13}s"></i>`).join('')}</span>`;

export function mount(box,kit){
 void sheet('pointshop');
 const head=box.closest('.playPage')?.querySelector('.stgHead>.row');
 const tabs=document.createElement('div'),bank=document.createElement('div'),points=document.createElement('div');
 tabs.className='stg-menuTabs';
 tabs.innerHTML=choose('menuTab','bank',[['bank','통장 메뉴판'],['points','포인트 상점']],'메뉴판');
 (head||box).append(tabs);
 points.hidden=true;
 box.append(bank,points);
 const menu=mountBankMenu(bank,kit);
 let shop;
 wire(tabs,kit,{menuTab(id,el){
  if(el.getAttribute('aria-pressed')==='true')return;
  for(const tab of tabs.querySelectorAll('button'))tab.setAttribute('aria-pressed',String(tab===el));
  bank.hidden=id!=='bank';points.hidden=!bank.hidden;
  if(bank.hidden){shop??=mountPointShop(points,kit);void kit.options.readPoints();}
  (bank.hidden?shop:menu).update();
  box.closest('.pBody')?.scrollTo(0,0);
 }});
 return {update(force){if(!bank.hidden||force)menu.update(force);if(bank.hidden||force)shop?.update(force);},
  dispose(){shop?.dispose();tabs.remove();}};
}

function mountBankMenu(box,kit){
 let editing=null,adding=false,page=kit.target==='voice'&&has.voice?'voice':'board',removed=null,items=[],drag=null,hear='robot',direct=null;
 const o=()=>kit.options,voice=()=>({enabled:false,price:100,seconds:30,cooldownSec:60,off:[],menuName:starts.voice,menuOrder:null,...o().voice});
 // 엔진 menuDefinitions 와 같은 차례(자리가 같으면 목소리 변조가 뒤)
 function read(){
  let a;try{a=JSON.parse(kit.config.menuDefinitions||'[]');}catch{a=[];}
  const list=(Array.isArray(a)?a:[]).filter(m=>m&&m.type!=='voice').map(m=>({...m})),v=voice();
  if(has.voice&&(v.enabled||v.menuOrder!=null))list.push({id:'voice',type:'voice',name:v.menuName,order:v.menuOrder??Infinity});
  return list.sort((x,y)=>(x.order??0)-(y.order??0)||0);
 }
 const isVoice=m=>m.type==='voice',on=m=>isVoice(m)?voice().enabled:m.enabled!==false,price=m=>isVoice(m)?voice().price:m.price;
 const wheel=m=>{const all=o().roulettes||[];return all.find(r=>String(r.id)===String(m.targetRouletteId||'basic'))||(!m.targetRouletteId&&all.length===1?all[0]:undefined);},fund=m=>(o().fundings||[]).find(f=>f.id===m.targetFundingId);
 const broken=m=>m.type==='roulette_ticket'&&!wheel(m)?'룰렛을 골라 주세요':/^funding/.test(m.type)&&!fund(m)?'펀딩을 골라 주세요':'';
 const gives=m=>{const [,name,unit]=kinds[m.type]||kinds.reaction;
  return isVoice(m)?voice().seconds+'초':m.type==='reaction'?m.description||'':m.type==='roulette_ticket'?`${wheel(m)?.name||''} ${num(m.amount)}장`:`${m.name===name?'':name+' '}${num(m.amount)}${unit}`;};
 // 이름이 빈 메뉴가 있으면 다 적을 때까지 저장을 미뤄요(엔진이 받지 않아요).
 const save=()=>{
  if(items.some(m=>!isVoice(m)&&!String(m.name).trim()))return;
  items.forEach((m,i)=>m.order=i);
  // 채팅 메뉴판은 저장한 룰렛 이름을 써요. 비어 있으면 ‘basic 이용권’으로 나가요(먼치킨 봇).
  if(look.id==='munchkin')for(const m of items)if(m.type==='roulette_ticket')m.targetRouletteName=wheel(m)?.name||'';
  const list=JSON.stringify(items.filter(m=>!isVoice(m))),at=items.findIndex(isVoice);
  if(list!==kit.config.menuDefinitions)kit.change('menuDefinitions',list);
  if(at>=0&&voice().menuOrder!==at)setVoice('menuOrder',at);
 };
 // 청취자가 치는 번호: 켜진 메뉴만 위에서부터 세요(엔진 activeMenus 와 같아요).
 const sold=()=>items.filter(m=>on(m)&&!(m.type==='roulette_ticket'&&!wheel(m)));
 const route=()=>kit.app?.voiceChange?.route||'single',split=()=>route()!=='single';
 box.innerHTML='<div class="shop"><section class="wall"></section><div class="side"><section class="orders"></section><section class="preview"></section></div></div><div class="voice" hidden></div>';
 const [shop,wall,orders,preview,talk]=['.shop','.wall','.orders','.preview','.voice'].map(s=>box.querySelector(s));

 // 메뉴판에 안 넣어도 통장에서 바로 쓰는 것(12/22). 켜짐은 통장 화면 ‘모은 스푼은 여기에 써요’와 같은 기준이에요.
 function already(){
  const s=direct?.switches,open=id=>!o().channels||o().channels.includes(id);if(!s)return'';
  const state=(name,on)=>`<span class="${on?'on':'off'}">${name} <b>${on?'켜짐':'꺼짐'}</b></span>`;
  return `<div class="already"><p>실드 · 펀딩 더하기와 빼기, 기본 룰렛은 여기에 안 넣어도 돼요.<br>통장에서 켜 두면 청취자가 채팅으로 바로 써요.</p><div class="alreadyRow">${state('실드',s.shield&&open('shield'))}${state('펀딩',s.funding&&open('funding'))}${state('룰렛',s.roulette&&open('roulette'))}<button type="button" class="chalk" data-do="bank">통장에서 바꾸기</button></div></div>`;
 }
 function drawWall(force){
  let no=0;const live=new Set(sold());
  const line=(m,i)=>{
   const n=live.has(m)?++no:0,open=editing===m.id,bad=broken(m);
   const [icon]=kinds[m.type]||kinds.reaction;
   return `<li class="dish${on(m)?'':' off'}${open?' open':''}" data-i="${i}"${open?'':' draggable="true"'}>
    <div class="dishLine"><span class="no">${n||'—'}</span><button type="button" class="dishName" data-do="${isVoice(m)?'voice':'edit:'+esc(m.id)}" aria-expanded="${open}"><span class="ic">${art[icon]}</span><b>${esc(m.name||'이름 없음')}</b><small${bad?' class="bad"':''}>${esc(bad||gives(m))}</small><i class="dots"></i><strong>${num(price(m))}<em>스푼</em></strong></button>
    <label class="sw"><input type="checkbox" data-on="${i}"${on(m)?' checked':''} aria-label="${esc(m.name)} 팔기"><i></i></label></div>${open?editor(m,i):''}</li>`;
  };
  const kindsHere=Object.entries(kinds).filter(([t])=>t!=='voice'||has.voice&&!items.some(isVoice)).filter(([t])=>t!=='roulette_ticket'||(o().roulettes||[]).length).filter(([t])=>!/^funding/.test(t)||(o().fundings||[]).length);
  paint(wall,`<div class="frame"><div class="slate"><header><span class="rules"></span><h2>${esc(kit.bot.nickname?kit.bot.nickname+'의 메뉴판':'메뉴판')}</h2><span class="rules"></span></header>
   ${adding?`<div class="choose"><h3>무엇을 팔까요? ${label('PLUS')}</h3>${already()}<div class="kindGrid">${kindsHere.map(([t,[icon,name]])=>`<button type="button" data-do="new:${t}">${art[icon]}<b>${name}</b></button>`).join('')}</div><button type="button" class="chalk" data-do="cancel">그만두기</button></div>`
   :`${items.length?`<ol class="dishes">${items.map(line).join('')}</ol>`:'<div class="blank"><span class="cup"><svg viewBox="0 0 120 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M24 44h60v22a22 22 0 0 1-22 22H46a22 22 0 0 1-22-22ZM84 50h8a10 10 0 0 1 0 20h-9M16 95h78"/><path d="M42 32c-6-7 6-11 0-19M58 32c-6-7 6-11 0-19M74 32c-6-7 6-11 0-19"/></svg></span><p>첫 메뉴를 적어 볼까요?</p><button type="button" class="addMenu" data-do="add">+ 메뉴 더하기</button></div>'}
   <footer>${removed?`<button type="button" class="chalk" data-do="restore">‘${esc(removed.item.name)}’ 되돌리기</button>`:''}${items.length&&!editing?'<button type="button" class="addMenu" data-do="add">+ 메뉴 더하기</button>':''}</footer>`}</div><div class="ledge"><i></i><i></i><i></i></div></div>`,force);
 }
 function editor(m,i){
  const [,,unit]=kinds[m.type]||kinds.reaction,pick=(key,list,value,hint)=>`<label class="stgField"><b>${hint}</b><select data-m="${key}">${value&&list.some(x=>String(x.id)===String(value))?'':'<option value="">골라 주세요</option>'}${list.map(x=>`<option value="${esc(x.id)}"${String(x.id)===String(value)?' selected':''}>${esc(x.name||x.title)}</option>`).join('')}</select></label>`;
  return `<div class="edit" data-id="${esc(m.id)}"><label class="stgField"><b>이름</b><input data-m="name" value="${esc(m.name)}" maxlength="80"></label>${stepper('','값',m.price,{max:1000000,step:10,unit:'스푼',run:'price'})}
   ${m.type==='reaction'?'':stepper('','주는 수',m.amount||1,{min:1,max:1000,unit,run:'amount'})}${m.type==='roulette_ticket'?pick('targetRouletteId',o().roulettes||[],m.targetRouletteId,'어느 룰렛'):''}${/^funding/.test(m.type)?pick('targetFundingId',o().fundings||[],m.targetFundingId,'어느 펀딩'):''}
   <label class="stgField wide"><b>덧붙일 말</b><input data-m="description" value="${esc(m.description||'')}" maxlength="120" placeholder="안 써도 돼요"></label>
   <div class="editGo"><button type="button" class="chalk" data-do="up:${i}"${i?'':' disabled'}>↑ 위로</button><button type="button" class="chalk" data-do="down:${i}"${i<items.length-1?'':' disabled'}>↓ 아래로</button><button type="button" class="chalk" data-do="remove:${i}">지우기</button><span class="grow"></span><button type="button" class="addMenu" data-do="done">다 됐어요</button></div></div>`;
 }
 const face4=id=>voices.find(v=>v[0]===id);
 const ago=t=>{const m=Math.floor(((o().now||Date.now())-t)/6e4);return m<1?'방금':m<60?m+'분 전':Math.floor(m/60)+'시간 전';};
 function drawOrders(){
  const todo=o().todo||[],wait=todo.filter(t=>!t.handled),done=todo.filter(t=>t.handled);
  const checks=o().voiceState?.checks||[];
  paint(orders,`${checks.length?`<header class="between"><h2>확인할 것</h2><span class="count">${checks.length}</span></header><div class="tickets ask">${checks.map(c=>`<article class="tk"><div><b>${esc(face4(c.voice)?.[1]||'')} 목소리로 바뀌었나요?</b><span>${esc(c.nickname)} · ${num(c.price)}${c.unit==='points'?'포인트':'스푼'} · ${ago(c.at)}</span></div><div class="row"><button type="button" class="soft" data-do="check:done:${esc(c.id)}">바뀌었어요</button><button type="button" class="primary" data-do="check:refund:${esc(c.id)}">돌려주기</button></div></article>`).join('')}</div>`:''}<header class="between"><h2>들어온 신청</h2>${wait.length?`<span class="count">${wait.length}</span>`:''}</header><div class="rail"><i></i></div>
   <div class="tickets">${wait.map((t,i)=>`<article class="tk" style="--r:${[-.7,.5,-.3,.8][i%4]}deg"><div><b>${esc(t.itemName)}${t.quantity>1&&!/×\d+$/.test(t.itemName)?' ×'+t.quantity:''}</b><span>${esc(t.nickname)} · ${ago(t.at)}</span></div><button type="button" class="primary" data-do="did:${esc(t.id)}">다 했어요</button></article>`).join('')}
   ${done.map(t=>`<article class="tk past"><div><b>${esc(t.itemName)}</b><span>${esc(t.nickname)}</span></div><button type="button" class="plain" data-do="redo:${esc(t.id)}">되돌리기</button></article>`).join('')}
   ${todo.length?'':`<p class="quiet">${esc(o().todoError||'아직 신청이 없어요')}</p>`}</div>`);
 }
 // 봇이 실제로 보내는 글과 같은 모양(통장 엔진 menuPages · features/voice.mjs)
 // 먼치킨 봇: 받는 것(엔진 menuTypeLabel)과 설명까지 채팅에 나가는 그대로
 const sent=m=>{const n=Math.max(1,Math.floor(Number(m.amount))||0),mark=/_minus$/.test(m.type)?'-':'+';
  return [m.type==='roulette_ticket'?`${m.targetRouletteName||m.targetRouletteId||'기본 룰렛'} 이용권 ${n}장`:m.type==='edibot_lotto'?`복권 ${n}장`:/^shield/.test(m.type)?'실드 '+mark+n:/^funding/.test(m.type)?'펀딩 '+mark+n:'',m.description||''];};
 function chatBoard(){
  const rows=sold().map((m,i)=>`${i+1}. ${m.name} (${look.id==='munchkin'?[num(price(m))+'스푼',...sent(m)].filter(Boolean).join(', '):[num(price(m))+'스푼',isVoice(m)?'DJ 목소리 '+gives(m):m.type!=='reaction'?gives(m):'',m.type==='reaction'?m.description:''].filter(Boolean).join(', ')})`);
  if(!rows.length)return '🍽 아직 메뉴가 없어요.';
  const pages=[[]];let len=80;for(const r of rows){if(len+r.length>185&&pages.at(-1).length){pages.push([]);len=80;}pages.at(-1).push(r);len+=r.length+1;}
  return [`🍽 ${look.id==='munchkin'?'':'원 '}통장 메뉴판 1/${pages.length}`,...pages[0],'👉 !메뉴 번호 [개수] → 구매','🏦 내 통장 1,240스푼'].join('\n');
 }
 const said=(who,text,me=false)=>`<p class="${me?'ask':'bot'}"><b>${esc(who)}</b><span>${esc(text)}</span></p>`;
 function drawPreview(){paint(preview,pane('채팅에서는',`<div class="chat">${said('별사탕','!메뉴판',true)}${said(look.mascot,chatBoard())}</div>`,word('!메뉴판'))+(kit.bot.plus===false?`<div class="plusNote row"><p>청취자가 사는 것은 PLUS 이용권이 있을 때 돼요</p>${button('이용권 보기',{run:'plan',kind:'soft'})}</div>`:''));}

 // 목소리 변조
 function drawVoice(force){
  const v=voice(),row=items.find(isVoice),n=row&&v.enabled?sold().indexOf(row)+1:0,using=voices.filter(([id])=>!v.off.includes(id));
  const pick=using.find(([id])=>id===hear)||using[0],cmd='!메뉴 '+(n||'번호');
  const temp=kit.app?.voiceChange?.temp,wait=o().voiceState?.choosing||[];
  paint(talk,`<div class="booth"><header><div class="row"><button type="button" class="soft" data-do="board">← 메뉴판</button><h2>목소리 변조</h2></div><label class="sell"><b>메뉴판에 넣기</b><input type="checkbox" data-voice="enabled"${v.enabled?' checked':''}><i></i></label></header>
    <div class="route ${split()?'ok':'warn'}"><span class="lamp"></span><p><b>${split()?route()==='livecall'?'라이브콜 방송이라 쓸 수 있어요':'지금 따로 받기예요':'지금 하나로 받기예요'}</b><small>마이크와 PC 소리를 따로 받기로 한 방송에서만 돼요</small></p>${split()?'':button('따로 받기로 바꾸러 가기',{run:'sound',kind:'primary'})}</div>
    ${temp?`<div class="airing">${wave(14)}<b>${esc(voices.find(([id])=>id===temp.voice)?.[1]||'')} 목소리가 나가는 중이에요</b><strong>${Math.max(0,Math.ceil((temp.until-(o().now||Date.now()))/1000))}초</strong></div>`:''}${wait.length?`<p class="picking">${wait.map(w=>`${esc(w.nickname)}님이 고르는 중 · ${w.left}초`).join('<br>')}</p>`:''}
    <div class="dials">${stepper('','한 번 사는 값',v.price,{min:1,max:1000000,step:10,unit:'스푼',run:'price'})}${stepper('','바뀌는 시간',v.seconds,{min:5,max:600,step:5,unit:'초',run:'seconds'})}${stepper('','다음 사람까지 쉬기',v.cooldownSec,{min:0,max:3600,step:10,unit:'초',run:'cooldownSec'})}</div>
    <label class="stgField"><b>메뉴판에 적을 이름</b><input data-voice-name value="${esc(v.menuName)}" maxlength="80"></label>
    <div class="faces">${voices.map(([id,name,,svg])=>`<label class="fc${v.off.includes(id)?' off':''}"><input type="checkbox" data-face="${id}"${v.off.includes(id)?'':' checked'}><span class="pic">${svg}</span><b>${name}</b><i></i></label>`).join('')}</div></div>
   <div class="menuTalk"><header><h2>청취자는 이렇게 써요</h2></header><div class="chat">${said('별사탕',cmd,true)}
    ${!split()?said(look.mascot,`🎙 지금 방송에서는 목소리 바꾸기를 쓸 수 없어요\n🏦 스푼은 그대로예요`):said(look.mascot,`🎙 별사탕님, 어떤 목소리로 바꿀까요?\n${using.map(([,name,e])=>e+' !'+name).reduce((a,x,i)=>a+(i?i%3?'  ':'\n':'')+x,'')}\n⏳ 2분 안에 골라 주세요`)}
    ${split()&&pick?said('별사탕','!'+pick[1],true)+said(look.mascot,`🎙 별사탕님 목소리 변조\n${pick[2]} DJ 목소리 ${pick[1]} ${num(v.seconds)}초\n💸 통장 ${num(v.price)}스푼 사용\n🏦 남은 스푼 1,240`)+`<div class="onair"><span class="pic">${pick[3]}</span><div><b>${pick[1]} 목소리</b>${wave(22)}</div><strong>${num(v.seconds)}초</strong></div><p class="over">끝나면 원래 목소리로 돌아와요</p><h3>2분 안에 안 고르면</h3>`+said(look.mascot,`🎙 별사탕님, 고르지 않아서 돌려줬어요\n🏦 ${num(v.price)}스푼 돌려줬어요`):''}</div></div>`,force);
 }
 function update(force){
  if(force){editing=null;removed=null;adding=false;}
  shop.hidden=page!=='board';talk.hidden=page!=='voice';
  if(page==='board'){if(editing==null)items=read();drawWall(force);drawOrders();drawPreview();}else drawVoice(force);
 }
 const find=el=>items.find(m=>m.id===el.closest('.edit').dataset.id);
 const order=async(id,done)=>{o().todo=(await kit.call('f/shop/todo',{id,done})).todo;drawOrders();};
 const move=(from,to)=>{if(to<0||to>=items.length||from===to)return;const [m]=items.splice(from,1);items.splice(to,0,m);save();drawWall(true);drawPreview();};
 const setVoice=(key,value)=>kit.change('@voiceSettings.'+key,value);
 wire(box,kit,{
  edit(id){editing=editing===id?null:id;drawWall(true);if(editing)wall.querySelector('.edit input')?.focus();},
  done(){editing=null;drawWall(true);},
  add(){
   adding=true;editing=null;drawWall(true);
   // 통장 화면에서 바꾸고 돌아와도 지금 값이 보이게 열 때마다 읽어요. 못 읽으면 안내만 빼요.
   void kit.call('bank/direct').then(d=>{direct=d;if(adding&&kit.alive())drawWall();}).catch(()=>{});
  },
  bank(){kit.go('bank');},cancel(){adding=false;drawWall(true);},
  new(type){
   adding=false;
   if(type==='voice'){items.push({id:'voice',type,name:voice().menuName});setVoice('enabled',true);save();page='voice';return update();}
   const m={id:crypto.randomUUID(),type,name:starts[type],price:100,amount:type==='reaction'?0:1,description:'',enabled:true,order:items.length};
   if(type==='roulette_ticket')m.targetRouletteId=o().roulettes?.[0]?.id;if(/^funding/.test(type))m.targetFundingId=o().fundings?.[0]?.id||'';
   items.push(m);save();
   editing=m.id;update();const el=wall.querySelector('.edit input');el?.focus();el?.select();
  },
  up(i){move(+i,+i-1);},down(i){move(+i,+i+1);},
  remove(i){removed={item:items[+i],at:+i};items.splice(+i,1);editing=null;if(isVoice(removed.item)){setVoice('enabled',false);setVoice('menuOrder',null);}save();drawWall(true);drawPreview();},
  restore(){items.splice(removed.at,0,removed.item);if(isVoice(removed.item))setVoice('enabled',true);removed=null;save();drawWall(true);drawPreview();},
  voice(){page='voice';update();box.closest('.pBody')?.scrollTo(0,0);},board(){page='board';update();},
  sound(){kit.go('settings','1:mode');},
  plan(){kit.go('settings','5');},
  did:id=>order(id,true),redo:id=>order(id,false),
  async check(what,el){
   const [act,...id]=what.split(':');if(act==='refund')el.disabled=true;
   try{o().voiceState=await kit.call('f/voice/check',{id:id.join(':'),act});}finally{el.disabled=false;}
   drawOrders();
  }
 });
 box.addEventListener('input',e=>{const k=e.target.dataset.m;if(!k)return;const m=find(e.target);if(!m)return;m[k]=e.target.value;save();drawPreview();});
 box.addEventListener('change',e=>{
  const t=e.target,d=t.dataset;
  if(d.set&&(!Number.isInteger(t.valueAsNumber)||t.valueAsNumber<Number(t.min)||t.valueAsNumber>Number(t.max))){t.value=t.defaultValue;return kit.notify('쓸 수 있는 수로 적어 주세요.');}
  if(d.m==='name'&&!t.value.trim()){const m=find(t);t.value=m.name=starts[m.type];save();return drawPreview();}
  if('voiceName' in d){const name=t.value.trim()||starts.voice;t.value=name;setVoice('menuName',name);const m=items.find(isVoice);if(m)m.name=name;return;}
  if(d.on!=null){const m=items[+d.on];if(isVoice(m))setVoice('enabled',t.checked);else m.enabled=t.checked;save();drawWall(true);drawPreview();}
  else if(d.set&&t.closest('.edit')){find(t)[d.set]=Number(t.value);save();drawPreview();}
  else if(d.set&&t.closest('.booth')){setVoice(d.set,Number(t.value));drawVoice(true);}
  else if(d.voice){
   if(t.checked&&!items.some(isVoice))items.push({id:'voice',type:'voice',name:voice().menuName});
   setVoice('enabled',t.checked);save();drawVoice(true);
  }
  else if(d.face){const off=new Set(voice().off);t.checked?off.delete(d.face):off.add(d.face);if(off.size===voices.length){t.checked=true;return kit.notify('목소리 하나는 켜 두어야 해요.');}if(t.checked)hear=d.face;setVoice('off',[...off]);drawVoice(true);}
 });
 // 끌어서 차례 바꾸기
 box.addEventListener('dragstart',e=>{const li=e.target.closest?.('.dish');if(li){drag=+li.dataset.i;e.dataTransfer.effectAllowed='move';}});
 box.addEventListener('dragover',e=>{if(drag!=null&&e.target.closest?.('.dish'))e.preventDefault();});
 box.addEventListener('drop',e=>{const li=e.target.closest?.('.dish');if(li&&drag!=null){e.preventDefault();move(drag,+li.dataset.i);}drag=null;});
 return {update};
}
