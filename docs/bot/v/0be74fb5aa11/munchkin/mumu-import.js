// 먼치킨 봇의 설정 → 데이터와 백업 → 기록 옮기기(2026-12-23 지원 님 "ㅇㅇ" — 무무가 봇 기록을 가져오는 길의 반대 방향).
//  [다른 PC로 옮기기](./move-pc.js) · [무무 기록 · 설정 가져오기] · [한 번에 되돌리기] · [다른 봇 기록 옮겨 오기](./other-bots.js). 무무에는 넣지 않아요.
//  고르기와 셈은 엔진(src/engine/mumu-import*.mjs)이 해요. 여기서는 보여 주고 고른 것만 보내요.
import {api} from '../bbang/api.js';
import {ico} from '../bbang/icons.js';
import {$,ask,dialog,errorText,esc,notify} from '../bbang/ui/common.js';
import {mountPc} from './move-pc.js';
import {nyangOpen} from '../season-kind.js';

const URL_='/api/bot/mumu-import',TITLE='무무 기록 · 설정 가져오기';
export const num=n=>Number(n||0).toLocaleString('ko-KR');
export const button=(op,text,style='soft',attr='')=>`<button type="button" class="${style}" data-mm="${esc(op)}" ${attr}>${text}</button>`;
export const line=(name,note,action)=>`<div class="between sRow"><div class="grow"><b>${esc(name)}</b>${note?`<small>${esc(note)}</small>`:''}</div>${action}</div>`;
const when=at=>new Date(at).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'numeric',minute:'2-digit'});

export function style(doc=document){
 if(doc.getElementById('mumuImportStyle'))return;
 const link=doc.createElement('link');
 link.id='mumuImportStyle';link.rel='stylesheet';link.href=new URL('./mumu-import.css',import.meta.url).href;
 doc.head.append(link);
}

// 수량 이름 → [고르는 항목, 이름, 단위]
const AMOUNTS={spoons:['bank','통장','스푼'],points:['bank','포인트','점'],tickets:['wheel','룰렛권','장'],keeps:['wheel','룰렛 킵','개'],
 level:['activity','애청지수 레벨',''],lotto:['activity','복권','장'],nyang:['kiugi','키우기','냥'],money:['life','인생게임','원']};
const PARTS={settings:'설정',bank:'통장',wheel:'룰렛권과 킵',activity:'애청지수와 복권',kiugi:'키우기',life:'인생게임과 주식',rooms:'지난 방송',memo:'방송 메모'};
const MODES=[['add','더하기'],['bot','봇 수량'],['mumu','무무 수량']];
const HOW={add:'봇과 무무에서 각각 새로 쌓인 만큼만 더해요. 같은 기록이 두 번 더해지지 않아요.',bot:'두 곳에 다 있는 청취자는 봇 수량을 그대로 둬요.',mumu:'두 곳에 다 있는 청취자는 무무 수량으로 바꿔요.'};
const NAMES={greetings:'입장 인사',joinMsgs:'입장 인사',greetingRules:'입장 인사',leaveMsgs:'퇴장 인사',hotkeys:'내 명령어',commands:'내 명령어',autoSettings:'자동 반응',thankSettings:'후원 감사',
 actSettings:'애청지수',shieldCount:'실드',fundings:'펀딩',fundingOptions:'펀딩',kiugiSettings:'키우기',playroomSettings:'놀이',rpsSettings:'놀이',gaugeSettings:'놀이',flowSettings:'방송 순서',
 donationTtsSettings:'후원 글 읽기',songSettings:'신청곡',shopSettings:'가게',stickerSoundSettings:'스티커 효과음',moodSettings:'방송 분위기',rouletteDefinitions:'룰렛'};
const MODULES={bank:'통장',roulette:'룰렛',walk:'산책',fortune:'운세'};
const ETC='그 밖의 설정';
export const settingName=id=>{const [group,key]=id.split('.');return MODULES[group]||NAMES[key]||ETC;};
/** 겹치는 설정을 DJ가 아는 이름으로 묶는다: 이름 → {ids, ask} */
export function settingGroups(rows){
 const out=new Map();
 for(const r of rows){const name=settingName(r.id),g=out.get(name)||{name,ids:[],ask:false};g.ids.push(r.id);g.ask||=!!r.ask;out.set(name,g);}
 return [...out.values()].sort((a,b)=>(a.name===ETC)-(b.name===ETC));
}
const differs=(p,parts)=>Object.keys(p.mumu).filter(k=>(p.bot[k]||0)!==p.mumu[k]&&AMOUNTS[k]&&(k!=='nyang'||nyangOpen())&&parts.has(AMOUNTS[k][0]));
const personName=p=>(p.nickname||'이름 없음')+(p.tag?' @'+p.tag:'');
const WHY={twice:'같은 사람으로 보이는 기록이 둘이에요',check:'같은 사람인지 확실하지 않아요',part:'일부 기록만 확실하지 않아 그 몫은 두고 와요',erased:'지운 청취자예요'};

function partNote(view,part){
 const t=view.totals,c=t.count||{};
 return {settings:settingGroups(view.settings).map(g=>g.name).join(' · '),bank:num(c.bank)+'명 · '+num(t.spoons)+'스푼 · '+num(t.points)+'점',
  wheel:num(c.wheel)+'명 · 룰렛권 '+num(t.tickets)+'장 · 킵 '+num(t.keeps)+'개',activity:num(c.activity)+'명 · 복권 '+num(t.lotto)+'장',
  kiugi:num(c.kiugi)+'명'+(nyangOpen()?' · '+num(t.nyang)+'냥':''),life:num(c.life)+'명 · '+num(t.money)+'원',
  rooms:num(view.rooms.total)+'개'+(view.rooms.fresh<view.rooms.total?' · 봇에 없는 방송 '+num(view.rooms.fresh)+'개':''),
  memo:view.memo&&num(view.memo.lines)+'줄'+(view.memo.mine?' · 봇 메모 뒤에 이어 적어요':'')+(view.memo.left?' · '+num(view.memo.left)+'줄은 자리가 모자라 두고 와요':'')}[part];
}
export const doneText=r=>[r.only&&'새 청취자 '+num(r.only)+'명',r.people&&'청취자 '+num(r.people)+'명',r.settings?.length&&'설정 '+num(new Set(r.settings.map(settingName)).size)+'가지',r.rooms&&'지난 방송 '+num(r.rooms)+'개',r.memo&&'메모 '+num(r.memo)+'줄',r.memoLeft&&'자리가 모자라 두고 온 메모 '+num(r.memoLeft)+'줄'].filter(Boolean).join(' · ');

function openMumu({ctx,active,changed}){
 const box=dialog(TITLE,'<section tabindex="-1" aria-live="polite"></section><p role="status"></p>','moveDialog mumuMove'),body=$('section',box),status=$('[role=status]',box);
 const valid=()=>active()&&box.open;
 let view,busy=false,parts,mode,people,settings,term='';
 const wait=text=>{body.innerHTML=`<p class="mmWait"><span class="mmSpin" aria-hidden="true"></span>${esc(text)}</p>`;};

 async function load(){
  wait('무무 기록을 읽고 있어요. 기록이 많으면 조금 걸려요.');status.textContent='';
  try{
   view=await api(URL_+'/preview',{});
   if(!valid())return;
   parts=new Set(view.parts);mode='add';people={};settings=Object.fromEntries(view.settings.map(r=>[r.id,'mumu']));term='';
   show();
  }catch(e){if(valid())body.innerHTML=`<p class="mmText">${esc(errorText(e.message))}</p>${button('again','다시 확인하기','primary')}`;}
 }
 function show(){
  if(!view.parts.length){body.innerHTML='<p>무무에 새로 가져올 기록이 없어요.</p>'+button('close','확인','primary');return;}
  const groups=settingGroups(view.settings).filter(g=>g.ask);
  body.innerHTML=(view.askOwner?`<label class="mmPick mmOwner"><input type="checkbox" data-owner><span><b>${esc(view.names.mumu||'이름을 알 수 없는 DJ')} 님의 무무 기록이에요. 내 기록이 맞아요.</b></span></label>`:'')+
   (view.again?`<p class="moveNote">${esc(when(view.again.at))}에 가져온 기록과 같아요. 다시 가져와도 두 번 더해지지 않아요.</p>`:'')+
   `<div class="between mmHead"><h3>가져올 것</h3>${view.parts.length>1&&view.parts.includes('rooms')?button('rooms','지난 방송만','soft','aria-pressed="false"'):''}</div>
   <div class="mmList">${view.parts.map(k=>`<label class="mmPick"><input type="checkbox" data-part="${k}" checked><span><b>${PARTS[k]}</b><small>${esc(partNote(view,k))}</small></span></label>`).join('')}</div>
   <div data-amounts></div>
   ${groups.length?`<div data-same><h3>서로 다른 설정</h3><div class="mmList">${groups.map((g,i)=>`<div class="mmLine"><b>${esc(g.name)}</b><div class="mmChips" role="group" aria-label="${esc(g.name)}">${button('set:mumu:'+i,'무무 설정','','aria-pressed="true"')+button('set:bot:'+i,'지금 설정','','aria-pressed="false"')}</div></div>`).join('')}</div></div>`:''}
   ${view.later.length?`<details><summary>아직 가져오지 않는 청취자 ${num(view.later.length)}명</summary><div class="mmList mmScroll">${view.later.slice(0,200).map(p=>`<div class="mmLine"><span><b>${esc(personName(p))}</b><small>${WHY[p.why]||WHY.check}</small></span></div>`).join('')}</div></details>`:''}
   ${view.memoMixed?'<p class="mmText">이 PC에서 여러 DJ가 무무를 썼어요. 누구 메모인지 알 수 없어 방송 메모는 가져오지 않아요.</p>':''}
   ${view.waiting?`<p class="mmText">무무에서 처리 중인 주문 ${num(view.waiting)}건은 무무에 남겨 둬요.</p>`:''}
   <p class="mmText">가져오기 전에 봇 기록을 저절로 백업해요. 무무 기록은 바뀌지 않아요.</p>
   <div class="mmFoot">${button('apply','가져오기','primary')}</div>`;
  body.groups=groups;amounts();ready();
 }
 function amounts(){
  const slot=$('[data-amounts]',body),rows=view.people.filter(p=>differs(p,parts).length);
  if(!rows.length){slot.innerHTML='';return;}
  slot.innerHTML=`<h3>수량이 다른 청취자 ${num(rows.length)}명</h3><div class="moveTabs">${MODES.map(([k,t])=>button('mode:'+k,t+(k==='add'?' (추천)':''),'',`aria-pressed="${k===mode}"`)).join('')}</div>
   <p class="mmText" data-how></p><details><summary>한 명씩 고르기</summary>${rows.length>8?'<input type="search" placeholder="닉네임이나 고유닉으로 찾기" aria-label="청취자 찾기">':''}<div class="mmList mmScroll" data-people></div></details>`;
  const find=$('input[type=search]',slot);
  if(find){find.value=term;find.oninput=()=>{term=find.value;list(rows);};}
  list(rows);
 }
 function list(rows){
  const q=term.trim().replace(/^@/,'').toLowerCase(),hits=q?rows.filter(p=>personName(p).toLowerCase().includes(q)):rows,shown=hits.slice(0,50);
  $('[data-how]',body).textContent=HOW[mode];
  $('[data-people]',body).innerHTML=shown.map(p=>{
   const now=people[p.key]||mode;
   return `<div class="mmLine"><span><b>${esc(personName(p))}</b>${differs(p,parts).map(k=>{const [,name,unit]=AMOUNTS[k];return `<small>${name} 봇 ${num(p.bot[k])} · 무무 ${num(p.mumu[k])} · 더하면 ${num(p.both[k])}${unit}</small>`;}).join('')}</span>
    <div class="mmChips" role="group" aria-label="${esc(personName(p))}">${MODES.map(([k,t])=>button('one:'+k,t.replace(' 수량',''),'',`data-key="${esc(p.key)}" aria-pressed="${k===now}"`)).join('')}</div></div>`;
  }).join('')+(hits.length>shown.length?`<p class="mmText">${num(hits.length-shown.length)}명이 더 있어요. 이름으로 찾아 주세요.</p>`:hits.length?'':'<p class="mmText">찾는 청취자가 없어요.</p>');
 }
 function ready(){
  const owner=$('[data-owner]',body),go=$('[data-mm=apply]',body);
  go.disabled=!parts.size||!!owner&&!owner.checked;
  const same=$('[data-same]',body);if(same)same.hidden=!parts.has('settings');
  const rooms=$('[data-mm=rooms]',body);if(rooms)rooms.setAttribute('aria-pressed',String(parts.size===1&&parts.has('rooms')));
 }
 async function apply(){
  const choice={ticket:view.ticket,parts:view.parts.filter(k=>parts.has(k)),mode,people,settings,confirmOwner:!!$('[data-owner]',body)?.checked};
  busy=true;body.inert=true;status.textContent='봇 기록을 백업하고 가져오고 있어요. 창을 닫아도 계속해요.';
  try{
   const {result}=await api(URL_+'/apply',choice),text=doneText(result);
   changed();
   if(!valid()){notify('무무 기록을 가져왔어요.');return;}
   status.textContent='';
   body.innerHTML=`<p class="mmDone">${ico('CircleCheck')}<b>무무 기록을 가져왔어요.</b></p>${text?`<p>${esc(text)}</p>`:''}
    <div class="buttons row">${button('undo','한 번에 되돌리기')+button('close','확인','primary')}</div>`;
   body.focus();
  }catch(e){
   if(!valid())return notify(e.message);
   if(e.code==='PREVIEW_AGAIN'){await load();if(valid())status.textContent=errorText(e.message);return;}
   status.textContent=errorText(e.message);
  }finally{busy=false;body.inert=false;}
 }
 box.onclick=async event=>{
  const b=event.target.closest('[data-mm]');if(!b||busy)return;
  const [op,k,i]=b.dataset.mm.split(':');
  if(op==='close')return box.close();
  if(op==='again')return load();
  if(op==='apply')return apply();
  if(op==='undo'){if(await undo({active,changed}))box.close();return;}
  if(op==='rooms'){
   const only=parts.size===1&&parts.has('rooms');parts=new Set(only?view.parts:['rooms']);
   for(const el of body.querySelectorAll('[data-part]'))el.checked=parts.has(el.dataset.part);
   amounts();ready();
  }
  if(op==='mode'){mode=k;press(b);list(view.people.filter(p=>differs(p,parts).length));}
  if(op==='one'){people[b.dataset.key]=k;press(b);}
  if(op==='set'){for(const id of body.groups[i].ids)settings[id]=k;press(b);}
 };
 box.onchange=event=>{
  const part=event.target.dataset.part;
  if(part){parts[event.target.checked?'add':'delete'](part);amounts();}
  if(part||'owner' in event.target.dataset)ready();
 };
 void load();
}
const press=b=>{for(const x of b.parentElement.children)x.setAttribute('aria-pressed',String(x===b));};

let undoing=false;
async function undo({active,changed}){
 if(undoing||!await ask('가져오기를 되돌릴까요?','무무 기록을 가져오기 전의 봇 기록으로 돌아가요.\n가져온 뒤에 봇에 쌓인 기록도 함께 되돌아가요.\n지금 기록은 저절로 백업해 둬요.','되돌리기')||!active())return false;
 undoing=true;notify('되돌리고 있어요.');
 try{await api(URL_+'/undo',{});notify('가져오기 전으로 되돌렸어요.');changed();return true;}
 catch(e){notify(e.message);return false;}
 finally{undoing=false;}
}

/** 설정 화면의 '기록 옮기기' 칸을 그려요. 무무 기록이 이 PC에 없으면 무무 줄은 없어요. */
export async function mountMove({root,ctx,active}){
 style();
 const other=line('다른 봇 기록 옮겨 오기','구니, 에디봇, 에디냥, ZIZI',button('other','옮겨 오기'));
 const box=root;box.innerHTML='<div data-pc></div><div data-other></div>';
 mountPc({root:box.firstElementChild,ctx,active});
 root=box.lastElementChild;root.innerHTML=other;
 const live=()=>active()&&root.isConnected;
 async function draw(){
  let s;try{s=await api(URL_);}catch(e){s={state:'error',text:errorText(e.message)};}
  if(!live())return;
  const off=['other','unlinked','error'].includes(s.state);
  root.innerHTML=(s.state==='none'?'':line(TITLE,s.text.replace(/\n/g,' ')||'이 PC에 있는 무무의 설정과 청취자 기록을 가져와요.',button('open',ico('Import')+'가져오기','primary',off?'disabled':'')))+
   (s.undo?line('한 번에 되돌리기',when(s.undo.at)+'에 가져온 무무 기록을 되돌려요.',button('undo','되돌리기')):'')+other;
 }
 const changed=()=>{void ctx.refresh?.();if(live())void draw();};
 root.onclick=async event=>{
  const op=event.target.closest('[data-mm]')?.dataset.mm;if(!op||!live())return;
  if(op==='open')openMumu({ctx,active,changed});
  if(op==='undo')await undo({active,changed});
  if(op==='other'){const m=await import('./other-bots.js');if(live())m.openOther({ctx,active,changed});}
 };
 await draw();
}
