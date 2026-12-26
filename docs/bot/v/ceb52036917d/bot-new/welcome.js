import {enterKey} from '../calm-ui.js';
import {ROUTINE_KEY,readRoutine} from '../routine-ui.js';
import {game,picks,storageKey} from './catalog.js';
import {btn,icon,esc} from './ui.js';

const welcomeGames=['chosung','ox','balance','roulette','rps','gauge','dice','fish','kiugi','auction','funding','fortune'];
const welcomeTones=['다정하게','담백하게','신나게'],welcomeSounds=['소리 없이','짜잔','환호']
const welcomeJobs=['들어오면 인사','후원하면 감사','좋아요 감사','출석과 포인트','신청곡 받기','놀이 방법 알려 주기']
const jobIcons=['LogIn','Gift','Heart','Coins','Music2','Megaphone']
const welcomeDefaults=()=>({tone:0,jobs:welcomeJobs.map(()=>true),games:welcomeGames.slice(0,3),sound:1,vol:15,keep:true})
const welcomeSay=s=>s.replaceAll('{nickname}','{닉네임}').replaceAll('{count}','90').replaceAll('{스푼}','90')

export const readyForWelcome=(status,spoon,room)=>!!(status?.imported&&spoon?.linked&&spoon.enabled&&spoon.available!==false&&!room?.wrongAccount&&!room?.ownerMismatch&&room?.state!=='owner');
const draftKey='jun.bot.welcome';
const readDraft=()=>{try{return JSON.parse(localStorage.getItem(draftKey));}catch{return null;}};

// 저장 공간이 모자라면 엔진에 보내기 전에 멈춘다. 요청이 거절되면 이 PC의 화면 값도 되돌린다.
export async function saveWelcome(api,w,revision,blank,storage=localStorage){
 const {games,...answers}=w.choice,undo=[],id=crypto.randomUUID();
 let sent=false;
 function put(k,v){undo.push([k,storage.getItem(k)]);storage.setItem(k,JSON.stringify(v));}
 try{
  if(!w.again||games.join()!==w.was.games.join())put(storageKey,games);
  if(!w.again&&!blank){
   const r=readRoutine();r.opening.greet.on=false;
   put(ROUTINE_KEY,{v:1,...r});
  }
  const welcome={...answers,revision,profile:w.profile,id};sent=true;
  const result=await (w.again?api('recommended',{overwrite:!answers.keep,welcome}):api('first-choice',{choice:blank?'blank':'recommended',welcome}));
  if(!result?.ok||result.already)throw Error('다른 창에서 설정을 마쳤어요. 다시 확인해 주세요.');
 }catch(err){
  // 응답만 끊긴 경우 같은 선택을 또 적용하지 않는다.
  if(sent&&!err.status){
   try{if((await api('first-choice?welcome=1')).receipt===id)return;}catch{}
  }
  for(const [k,v] of undo.reverse())if(v===null)storage.removeItem(k);else storage.setItem(k,v);
  throw err;
 }
}

export function installWelcome({api,toast,onApplied,shell,status,navigate},root){
 const style=document.createElement('link');style.rel='stylesheet';style.href='/bot/v/ceb52036917d/bot-new/welcome.css';
 const welcomeDialog=document.createElement('dialog');
 welcomeDialog.id='welcome';welcomeDialog.setAttribute('aria-labelledby','wTitle');
 root.append(style,welcomeDialog);
 let wizard,wTimer,voice,busy=false,info,welcomeText;
 const stillW=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 const hush=()=>{voice?.pause();voice=null;};
 window.addEventListener('bot-clip-stop',hush);
 const owner=()=>status()?.ownerId??null;
 const sameRecord=(d,state)=>d?.profile===state.profile&&(d.owner==null||d.owner===owner());
 function remember(){
  const data={profile:info.profile,owner:wizard.owner,revision:info.revision,wizard};
  try{localStorage.setItem(draftKey,JSON.stringify(data));}catch{toast('다음 실행까지 선택을 저장할 공간이 부족해요.');}
 }
 const ready=()=>readyForWelcome(status(),shell.spoon,shell.room);
 // 처음 묻는 일은 처음 안내(munchkin/guide)가 맡아요. 여기는 [기본 설정 다시 고르기]로만 열려요
 async function open(){
  if(wizard||busy)return;
  if(!ready()){toast('스푼을 연결하고 봇을 켠 뒤 설정해 주세요.');return;}
  if(window.junHasUnsavedChanges?.()){toast('편집 중인 내용을 먼저 저장해 주세요.');return;}
  try{
   const state=await api('first-choice?welcome=1');
   if(wizard||!ready())return;
   const resume=readDraft();
   info=state;welcomeText=info.tones;
   const again=!info.ask,was={...info.current,games:picks()};
   wizard=resume?.wizard&&sameRecord(resume,state)&&resume.revision===info.revision&&resume.wizard.again===again?structuredClone(resume.wizard):
    {again,step:1,was,choice:again?structuredClone(was):welcomeDefaults()};
   wizard.profile=state.profile;wizard.owner=owner();
   wizard.tonePicked??=wizard.step>1;
   wizard.skip=false;
   window.dispatchEvent(new Event('bot-clip-stop'));
   welcomeDialog.showModal();paintWelcome();
   root.host.setAttribute('role','dialog');root.host.setAttribute('aria-modal','true');
  }catch(err){wizard=null;toast(err.message);}
 }
 function closeWelcome(done=false){
  if(busy||!wizard)return;
  clearTimeout(wTimer);hush();
  if(!done){wizard.skip=false;remember();}
  root.host.removeAttribute('role');root.host.removeAttribute('aria-modal');
  welcomeDialog.close();welcomeDialog.innerHTML='';wizard=null;
 }
 async function welcomeCommit(blank=false){
  if(!ready()){toast('스푼 연결과 기록 주인을 확인해 주세요.');return;}
  busy=true;hush();welcomeDialog.inert=true;
  try{
   const state=await api('first-choice?welcome=1');
   if(!ready()||!sameRecord(wizard,state))throw Error('연결한 계정이 바뀌었어요. 창을 닫고 기록 주인을 확인해 주세요.');
   if(state.revision!==info.revision)throw Error('설정이 바뀌었어요. 창을 다시 열어 확인해 주세요.');
   await saveWelcome(api,wizard,info.revision,blank);
  }catch(err){
   welcomeDialog.querySelector('#wError').textContent=err.message||'저장하지 못했어요. 다시 눌러 주세요.';
   return;
  }finally{busy=false;welcomeDialog.inert=false;}
  try{localStorage.removeItem(draftKey);}catch{}
  closeWelcome(true);onApplied();
 }
function wButton(key,text,cls='',extra=''){return '<button type="button" data-w="'+key+'" class="'+cls+'" '+extra+'>'+text+'</button>'}
const wCheck=()=>'<span class="wCheck">'+icon('Check')+'</span>'
const wPick=(k,on,label)=>wButton(k,label+wCheck(),'wPick','aria-pressed="'+on+'"')
const wBubble=(text,i=0)=>'<span class="wBubble" style="--delay:'+i*260+'ms">'+esc(text)+'</span>'
function welcomeChoices(s,x){
 if(s===1)return welcomeTones.map((name,i)=>wPick('tone'+i,wizard.tonePicked&&i===x.tone,'<strong>'+name+'</strong>'+wBubble(welcomeSay(welcomeText[i].join))+wBubble(welcomeSay(welcomeText[i].gift)))).join('')
 if(s===2)return welcomeJobs.map((name,i)=>wPick('job'+i,x.jobs[i],icon(jobIcons[i])+name)).join('')
 if(s===3)return welcomeGames.map((id,i)=>wPick('play'+i,x.games.includes(id),icon(game(id).image)+game(id).name)).join('')
 return [1,2,0].map(i=>wPick('snd'+i,x.sound===i,icon(['VolumeX','Sparkles','AudioLines'][i])+'<strong>'+welcomeSounds[i]+(i?icon('CirclePlay'):'')+'</strong>')).join('')+
 '<label class="wVolume">'+icon('Volume2')+'음량<input id="wVol" type="range" min="0" max="100" aria-label="후원 소리 음량" value="'+x.vol+'" style="--wVol:'+x.vol+'%"><output>'+x.vol+'</output></label>'
}
function wFinished(w){
 const x=w.choice,prev=w.was,msgs=[];
 for(const [k,j] of [['join',0],['gift',1],['like',2],['leave',-1],['repeat',5]]){
  const old=info.text[k];
  if(j<0?w.again&&!old.on:!x.jobs[j])continue;
  const keep=w.again&&x.keep&&(old.own||x.tone===prev.tone);
  const text=keep&&old.text||welcomeText[x.tone][k]||old.text||'📋 이렇게 놀아요';
  msgs.push(welcomeSay(text));
  if(msgs.length===2)break;
 }
 const pick=x.games.find(id=>welcomeGames.includes(id));
 if(pick)msgs.push(({chosung:'초성퀴즈 시작!\n1/5 ㄱㅈㅌㄱ',ox:'OX 서바이벌 시작!',balance:'밸런스 게임 시작!'})[pick]||game(pick).name);
 const audioLabel=v=>v.jobs[1]&&v.sound?(welcomeSounds[v.sound]||'내 소리')+' · '+v.vol:'소리 없이'
 const gameLabel=v=>{
  let list=v.games
  return list.length>3?game(list[0]).name+' 외 '+(list.length-1)+'개':list.map(i=>game(i).name).join(' · ')||'선택 안 함'
 }
 const desc=v=>[welcomeTones[v.tone],v.jobs.filter(Boolean).length+'개',gameLabel(v),audioLabel(v)]
 const old=desc(prev),now=desc(x)
 let rows=['말투','맡긴 일','내 놀이','후원 소리'].map((t,i)=>{
  let val=esc(now[i])
  if(w.again){
   if(i===1){
    let deltas=x.jobs.flatMap((v,j)=>v===prev.jobs[j]?[]:[welcomeJobs[j]+' '+(v?'끔 → 켬':'켬 → 끔')])
    if(!deltas.length)return ''
    val=deltas.length>2?old[i]+' → '+now[i]+' ('+deltas.length+'개 변경)':deltas.join(' · ')
   }else if(!i&&!x.keep)val='기존 글 → '+val
   else if(i===2&&old[i]===now[i]&&prev.games.join()!==x.games.join())val='기존 목록 → '+now[i]
   else if(old[i]===now[i])return ''
   else val=esc(old[i])+' → '+val
  }
  return wButton('edit'+(i+1),'<small>'+t+'</small><span>'+val+'</span>'+icon('ChevronRight'),'wLine')
 }).join('')
 if(!rows)rows='<div class="wSame">바뀌는 설정이 없어요.</div>'
 if(w.again)rows+=wButton('keep',wCheck()+'내 글 그대로 두기','wKeep','aria-pressed="'+x.keep+'"')
 return '<div class="wChat"><div>'+icon('Bot')+' 먼치킨</div><section aria-live="polite">'+(msgs.map(wBubble).join('')||'<small>자동으로 보낼 말이 없어요.</small>')+'</section></div><div class="wReview">'+rows+'</div>'
}
function paintWelcome(focus){
 let w=wizard,s=w.step,x=w.choice,d=welcomeDialog
 if(w.tonePicked&&!w.skip)remember()
 if(w.skip){
  d.className='wSkip'
  d.innerHTML='<div class="between"><h2 id="wTitle">추천대로 바로 시작할까요?</h2>'+wButton('backSkip',icon('X'),'icon','aria-label="이전으로"')+'</div><div class="wSkipActions">'+wButton('blank','빈 상태로 시작','soft')+wButton('recommend','추천대로 시작','primary')+'</div><small id="wError" role="alert"></small>'
  d.querySelector('[data-w=recommend]').focus();return
 }
 d.className='wStep wStep'+s
 const head=['','봇이 어떻게 말할까요?','봇에게 맡길 일','같이 할 놀이를 골라요','후원이 오면 어떤 소리?','준비 끝!'][s]
 let dots=s<5?'<div class="wDots" role="img" aria-label="4단계 중 '+s+'단계">'+[1,2,3,4].map(i=>'<i class="'+(i===s?'wNow':'')+'"></i>').join('')+'</div>':''
 let controls=s===5||w.again?'':wButton('skip','건너뛰기','plain')
 let title='<div class="wHeading"><h2 id="wTitle" aria-live="polite">'+head+'</h2>'+([1,5].includes(s)?'<img alt="" src="/bot/mascot/peek-happy.webp">':'')+'</div>'
 let content='<div class="wContent">'+(s===5?wFinished(w):welcomeChoices(s,x))+'</div>'
 let left=s===1?'<span></span>':wButton('back',icon('ChevronLeft')+'이전','plain')
 let foot=s===1&&!w.tonePicked?'':'<div class="wFooter">'+left+'<small id="wError" role="status"></small>'+wButton(s===5?'finish':'next',s===5?'방송하러 가기':(w.edit?'확인':'다음')+icon('ChevronRight'),'primary')+'</div>'
 d.innerHTML='<div class="wTop">'+dots+controls+wButton('close',icon('X'),'icon','aria-label="닫고 나중에 이어 하기"')+'</div>'+title+content+foot
 let select=focus&&d.querySelector('[data-w="'+focus+'"]')||d.querySelector('.wPick[aria-pressed=true],.wPick')||d.querySelector('[data-w=finish]')
 select.focus({preventScroll:true})
}
function wMove(s){clearTimeout(wTimer);wizard.step=s;paintWelcome()}
function wAdvance(){
 let w=wizard
 if(w.step===4)hush()
 let step=w.step===3&&!w.choice.jobs[1]?5:w.step+1
 if(w.edit){step=w.step===2&&w.choice.jobs[1]&&!w.hadGift?4:5;w.edit=step!==5}
 wMove(step)
}
function wAction(key){
 if(busy||!wizard)return;
 const w=wizard,x=w.choice,n=Number(key.match(/\d+$/)?.[0])
 clearTimeout(wTimer)
 if(key==='close')return closeWelcome()
 if(key==='backSkip'||key==='skip'){hush();w.skip=!w.skip;return paintWelcome()}
 if(key==='finish')return welcomeCommit()
 if(key==='blank'||key==='recommend'){
  w.choice=welcomeDefaults()
  if(key==='blank')Object.assign(w.choice,{jobs:welcomeJobs.map(()=>false),games:[],sound:0})
  return welcomeCommit(key==='blank')
 }
 if(key==='back'){w.edit=false;hush();return wMove(w.step===5&&!x.jobs[1]?3:w.step-1)}
 if(key==='next')return wAdvance()
 if(key.startsWith('edit')){w.edit=true;w.hadGift=x.jobs[1];return wMove(n===4&&!x.jobs[1]?2:n)}
 if(key==='keep')x.keep=!x.keep
 if(key.startsWith('job'))x.jobs[n]=!x.jobs[n]
 if(key.startsWith('play'))x.games=x.games.includes(welcomeGames[n])?x.games.filter(i=>i!==welcomeGames[n]):[...x.games,welcomeGames[n]]
 if(key.startsWith('snd')){
  hush();x.sound=n
  if(n){
   voice=new Audio('/sounds/donation-'+(n===1?10:100)+'.mp3');
   voice.volume=Math.min(x.vol,20)/100;
   voice.play().catch(()=>toast('소리를 재생하지 못했어요.'));
  }
  return paintWelcome(key)
 }
 if(key.startsWith('tone')){
  x.tone=n;w.tonePicked=true;remember()
  for(const b of welcomeDialog.querySelectorAll('.wPick'))b.setAttribute('aria-pressed',String(b.dataset.w===key))
  if(stillW())wAdvance();else wTimer=setTimeout(wAdvance,245)
  return
 }
 paintWelcome(key)
}
welcomeDialog.addEventListener('click',e=>{let b=e.target.closest('[data-w]');if(b)wAction(b.dataset.w)})
welcomeDialog.addEventListener('input',e=>{
 if(e.target.id!=='wVol')return
 clearTimeout(wTimer);let x=wizard.choice;x.vol=+e.target.value
 remember()
 e.target.style.setProperty('--wVol',x.vol+'%');e.target.nextElementSibling.value=x.vol
 if(voice)voice.volume=Math.min(x.vol,20)/100
})
welcomeDialog.addEventListener('cancel',e=>{e.preventDefault();closeWelcome()})
window.addEventListener('keydown',e=>{
 if(!wizard||!welcomeDialog.open)return
 e.stopPropagation()
 if(busy||enterKey(e)&&e.repeat){e.preventDefault();return}
 if(e.key==='Escape'){e.preventDefault();return closeWelcome()}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'||/^F[1-8]$/.test(e.key)){e.preventDefault();return}
 let all=[...welcomeDialog.querySelectorAll('button,input')],el=root.activeElement,i=all.indexOf(el)
 if(e.key==='Tab'){e.preventDefault();all[(i+all.length+(e.shiftKey?-1:1))%all.length].focus();return}
 if(enterKey(e)&&el.id==='wVol'){e.preventDefault();return wAdvance()}
 if(!/^Arrow/.test(e.key)||el.id==='wVol'&&['ArrowRight','ArrowLeft'].includes(e.key))return
 e.preventDefault()
 let stride=!wizard.skip&&el.classList.contains('wPick')&&/Up|Down/.test(e.key)?[1,3,2,4,3][wizard.step]:1
 let j=i+(/Right|Down/.test(e.key)?stride:-stride)
 all[(j+all.length)%all.length].focus()
},true)
window.addEventListener('pagehide',()=>{if(wizard&&!busy)remember()})
return {open};
}
