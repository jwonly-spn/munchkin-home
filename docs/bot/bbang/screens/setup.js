import {has,look} from '../look-name.js';
import {offerBot} from './import.js';
import {firstLive,newcomer} from './first-live.js';
import {draftFor} from './draft.js';
import {face,nod,settle} from '../ui/motion.js';
import {api,addBackground} from '../api.js';
import {ico} from '../icons.js';
import {dialog,esc,$,label,notify} from '../ui/common.js';
import {allowed,games} from './play-catalog.js';


const titles=['어떤 방송을 하시나요?','봇이 어떻게 말하면 좋을까요?','들어온 분께 이렇게 인사할까요?','함께 할 놀이를 골라 주세요','방송 배경으로 쓸 사진을 넣어 주세요','마이크에 대고 말해 보세요','다 됐어요'];
const tones={base:'기본',cute:'귀엽게',plain:'담백하게',casual:'반말'};
const greetings=[
 ['다정하게','{nickname}님 어서 오세요! 같이 이야기해요!','{nickname}님 {count}스푼 고마워요! 덕분에 힘이 나요.'],
 ['짧게','{nickname}님 반가워요!','{nickname}님 {count}스푼 감사해요!'],
 ['반갑게','{nickname}님 잘 오셨어요! 같이 이야기해요!','{nickname}님 {count}스푼 덕분에 완전 즐거워요!']
];
const choices=['chosung','balance','roulette','songs','ox','dice','funding','kiugi','battle','updown','catchmind'].filter(k=>games.some(g=>g.id===k));
// 처음 설정의 차례. 송출이 없으면 방송 종류 · 배경 · 마이크를 묻지 않아요.
const order=has.air?[0,1,2,3,4,5,6]:[1,2,3,6];
const recommended=[[0,1,2,3],[1,2,5,8],[0,4,1,2]];
const key=id=>'jun.bbang.setup.'+id;
const played=id=>'jun.bbang.play.'+id;
const doneKey='jun.bbang.guide.done';
const seen=new Set();
function completed(){
 if(localStorage.getItem(doneKey))return true;
 // 0.28.4에서 실제로 마친 설정만 승계한다. LIVE 방송 흔적은 완료 표시가 아니다.
 for(const k of Object.keys(localStorage)){
  if(!k.startsWith('jun.bbang.setup.'))continue;
  try{if(JSON.parse(localStorage.getItem(k))?.done){localStorage.setItem(doneKey,'1');return true;}}catch{}
 }
 return false;
}
const complete=id=>{
 localStorage.setItem(key(id),'{"done":true}');
 localStorage.setItem(doneKey,'1');
};
export async function firstSetup(ctx,screen){
 const id=ctx.bot.accountId;
 const valid=()=>screen.active()&&ctx.connected&&ctx.bot.accountId===id&&ctx.state.broadcast.state==='idle'&&
  !ctx.bot.remote&&!ctx.state.startInProgress&&!ctx.starting&&!ctx.leaving;
 if(!id||seen.has(id)||!valid()||$('dialog[open]'))return;
 seen.add(id);
 ctx.setupPending=id;
 let keep=false;
 try{
  const done=completed();
  // 먼치킨 봇은 처음 안내(munchkin/guide)가 같은 것을 물어요. 여기서 또 묻지 않아요.
  if(!has.air){kiugiRestoredNotice(id);keep=true;return;}
  if(await window.studioWindow?.mumuGuide?.()===false||!valid()||$('dialog[open]'))return;
  kiugiRestoredNotice(id);
  if(!await offerBot(ctx,()=>valid()&&(!$('dialog[open]')||!!$('.botGuide[open]')),done)||!valid())return;
  if(done){keep=true;return;}
  if($('dialog[open]'))return;
  let prior;
  try{prior=JSON.parse(localStorage.getItem(key(id)));}catch{}
  // 무무를 처음 쓰는 계정만 로그인 → 마이크 → 방제 → 방송 시작 안내(12/22). 처음 설정을 하던 중이거나 방송한 적이 있으면 지금까지와 같아요.
  if(!prior&&screen.apply&&newcomer(localStorage))firstLive(ctx,screen,{finish:()=>complete(id)});
  else setup(ctx,prior,screen.draft);
  keep=true;
 }finally{
  if(ctx.setupPending===id)ctx.setupPending=null;
  if(!keep)seen.delete(id);
 }
}

const basicRow=x=>!x.tag&&!x.planLevel&&!Object.keys(x).some(k=>k.startsWith('gift')&&x[k]);
export function setup(ctx,prior,draft=draftFor(ctx.bot.accountId)){
 const id=ctx.bot.accountId, global=ctx.current?.()||ctx;
 const box=dialog('처음 설정','<article></article><p role="alert"></p>','sSetup');
 const body=$('article',box),q=s=>$(s,box),valid=()=>box.open&&global.bot.accountId===id;
 const photo=global.state.backgrounds?.find(p=>p.selected)?.id;
 const data={step:0,mode:draft.mode,title:draft.title,tone:'base',greet:0,photos:photo?[photo]:[],pic:0,
  device:draft.device||global.state.inputMixer?.device||'',...prior};
 // 예전 '다음에 이어서 하기'에는 처음 읽은 값이 없으므로 그대로 넘겨도 덮어쓰지 않는다.
 if(data.step>0&&!data.loaded){
  data.originalTone=data.tone;
  data.originalGreet=data.greet;
  data.loaded=true;
 }
 async function currentBot(){
  const result=await api('/api/bot/settings?dj='+id);
  if(!valid()||result.accountId!==id)throw Error('방송 계정이 바뀌었어요.');
  return result;
 }
 async function loadChoices(){
  if(data.loaded)return;
  const {settings,defaults}=await currentBot();
  const row=(group,key)=>(settings[group]?.[key]??defaults[group]?.[key]??[]).find(basicRow);
  const join=row('autoSettings','join'),gift=row('thankSettings','gift');
  const index=greetings.findIndex(([,a,b])=>join?.text===a&&gift?.text===b&&join.enabled!==false&&gift.enabled!==false);
  data.tone=data.originalTone=settings.toneSettings?.tone||defaults.toneSettings?.tone||'base';
  data.greet=data.originalGreet=index>=0?index:join?.enabled===false&&gift?.enabled===false?-1:null;
  data.loaded=true;
 }
 const game=k=>games.find(g=>g.id===k);
 if(!prior){
  const play=JSON.parse(localStorage.getItem(played(id))||'{}');
  if(Array.isArray(play.used))data.used=play.used.filter(k=>choices.includes(k)&&allowed(game(k),global.bot));
 }
 let busy=false,version=0,timer,devices=[],paintMode,test;
 const save=()=>localStorage.setItem(key(id),JSON.stringify(data));
 const error=msg=>q('[role=alert]').textContent=msg;
 box.addEventListener('theme-save-error',e=>{e.stopPropagation();error('화면 색상을 저장하지 못했어요. 다시 골라 주세요.');});
 const button=(action,html,cls='')=>'<button class="'+cls+'" data-action="'+action+'">'+html+'</button>';
 const pick=(action,html,on)=>'<button data-action="'+action+'" aria-pressed="'+on+'">'+html+'<i>'+ico('Check')+'</i></button>';

 const selected=()=>data.used||recommended[data.mode].map(i=>choices[i]);
 function render(){
  clearInterval(timer);
  test=null;
  save();
  const ticket=++version,n=data.step;
  error('');
  let html='',foot=button('next','다음','primary');
  if(n===0){
   html=['일반 방송','라콜 방송','콘텐츠 방송'].map((v,i)=>pick('mode:'+i,ico(['MessageCircle','Headphones','NotebookPen'][i])+v+'<small>'+['혼자 진행','함께 대화','순서대로 진행'][i]+'</small>',i===data.mode)).join('');
   // 첫 장은 계정별 준비 초안만 만든다. 봇 설정은 끝까지 확인한 경우에만 적용한다.
   const nick=global.state.bridge.account?.nickname||'나';
   const descriptions=['혼자 진행하는 일반 방송','최대 8명이 함께 말하는 라콜 방송','준비한 순서대로 진행하는 콘텐츠 방송'];
   body.innerHTML='<div class="debut">'+
    `<div class="recordSleeve">${look.marks.setup}`+
    '<div class="lookPicker"><h3>어떤 화면이 편하세요?</h3><mumu-theme preview></mumu-theme></div>'+
    '<div class="sCaption"><img alt="" src="'+look.art.face+'"><div><span class="cut">'+esc(nick)+'의 방송</span><b></b></div></div></div>'+
    '<div class="pickShow"><header class="between"><small>처음 설정</small>'+button('later','나중에 할게요','plain')+'</header>'+
    '<h2 tabindex="-1">'+titles[0]+'</h2><section class="step0" aria-label="방송 종류">'+html+'</section>'+
    '<p class="formatNote" role="status"></p><label>방송 제목 <small>선택</small><input maxlength="30" aria-label="방송 제목" placeholder="제목을 쓰면 왼쪽에서 볼 수 있어요" value="'+esc(data.title)+'"></label>'+
    '<footer class="row">'+button('next','봇도 설정하기','soft')+button('quick','바로 준비하기 '+ico('ChevronRight'),'primary')+'</footer>'+
    '<small>방송은 준비 화면에서 시작해요.</small></div></div>';
   const paintTitle=()=>q('.sCaption b').textContent=data.title.trim()||['일반 방송','라콜 방송','콘텐츠 방송'][data.mode];
   paintMode=()=>{
    for(const [i,b] of [...q('.step0').children].entries()){
     b.setAttribute('aria-pressed',i===data.mode);
     b.setAttribute('aria-label',descriptions[i]);
    }
    q('.formatNote').textContent=descriptions[data.mode];
    paintTitle();
   };
   q('input').oninput=e=>{data.title=e.target.value;save();paintTitle();};
   paintMode();q('article h2').focus();
   return;
  }else if(n===1){
   html=Object.entries(tones).map(([k,v],i)=>pick('tone:'+k,'<b>'+ico('Cat')+v+'</b><span>'+['어서 오세요! 같이 이야기해요!','어서 오세요! 같이 얘기해용!','어서 오세요. 편하게 이야기해요.','어서 와! 같이 얘기하자!'][i]+'</span>',k===data.tone)).join('');
   foot=button('next','다음','primary');
  }else if(n===2){
   html=greetings.map(([v,a,b],i)=>pick('greet:'+i,'<b>'+v+'</b><span>입장<br>'+a.replace('{nickname}님 ','')+'</span><span>후원<br>'+b.replace('{nickname}님 ','').replace('{count}','50')+'</span>',i===data.greet)).join('');
   foot=button('greet:-1',data.greet===-1?'인사 꺼짐':'안 할래요','plain')+button('next',data.greet===null?'현재 인사 유지':'다음','primary');
  }else if(n===3){
   html=choices.map((k,i)=>pick('game:'+k,ico(['MessageCircle','SlidersHorizontal','Radio','Music2','Check','Square','Heart','Cat','Globe2','ChevronUp','Pencil'][i])+game(k).name+label(game(k).tier),selected().includes(k))).join('');
   foot='<small class="grow">'+selected().length+'개 선택</small>'+foot;
  }else if(n===4){
   const photo=data.photos[data.pic],more=data.photos.length>1;
   const img=photo?'<img alt="배경 사진" src="/api/backgrounds/'+encodeURIComponent(photo)+'/image">':'';
   html='<div class="sDrop"><input type="file" multiple hidden accept="image/*">'+(img||ico('Image')+'사진을 여기에 끌어다 놓으세요')+
    '<div class="row">'+(more?button('prevPic','이전','soft'):'')+button('file',ico('Plus')+'사진 고르기','soft')+(photo?button('remove','빼기','soft'):'')+(more?button('nextPic','다음','soft'):'')+'</div></div><div class="sPhone">'+img+'<b>'+esc(data.title)+'</b><div class="row">'+ico('Heart')+ico('Gift')+'</div></div>';
   foot=button('skip','지금은 건너뛰기','plain')+(photo?foot:'');
  }else if(n===5){
   // 무엇을 할지 두 줄로 먼저 알려요. 소리를 한 번이라도 잘 들은 뒤에만 '완료했어요', 그 전에는 '나중에 확인할게요'(누를 수는 있어요).
   html='<small class="muSteps">① 아래에서 쓰는 마이크를 눌러요<br>② \'아\' 하고 말해 봐요</small><div class="row">'+face+'<meter min="0" max="1" value="0" aria-label="마이크 음량"></meter><small class="muLevel" role="status"></small></div><small>여기서 들리는 소리가 그대로 방송에 나가요.</small><div class="sDevices">장치 찾는 중…</div>';
   foot=button('rescan','다시 찾기','plain')+button('next','나중에 확인할게요','primary');
   discover(ticket);
  }else{
   const g=greetings[data.greet];
   const line=(who,msg)=>'<p>'+ico(who==='먼치'?'Users':'Cat')+'<span><small>'+who+'</small>'+esc(msg.replace('{nickname}','먼치').replace('{count}','50'))+'</span></p>';
   const first=selected().find(k=>allowed(game(k),global.bot));
   html='<div><b class="between">미리보기'+ico('MessageCircle')+'</b>'+line('먼치','먼치님이 들어왔어요.')+
    (g?line(look.name,g[1]):'')+line('먼치','먼치님이 50스푼을 보냈어요.')+(g?line(look.name,g[2]):'')+
    (first?line(look.name,game(first).name+' 시작! 함께 해요!'):'')+'</div>';
   foot=button('finish',has.air?'방송 준비하러 가기':'홈으로 가기','primary')+button('review','고른 것 다시 보기','plain');
  }
  body.innerHTML='<header class="between">'+(n!==order[0]?button('back','‹　뒤로','plain'):'<span></span>')+
   '<div aria-label="'+Math.min(order.indexOf(n)+1,order.length-1)+' / '+(order.length-1)+'">'+order.slice(0,-1).map(i=>'<i class="'+(i===n?'now':i<n?'past':'')+'"></i>').join('')+'</div>'+button('later','나중에 할게요','plain')+'</header><h2 tabindex="-1">'+titles[n]+'</h2><section class="step'+n+'">'+html+'</section><footer class="row">'+foot+'</footer>';
  q('article h2').focus();
  if(n===4){
   q('input').onchange=e=>work(()=>upload(e.target.files));
   q('.sDrop').ondragover=e=>e.preventDefault();
   q('.sDrop').ondrop=e=>{e.preventDefault();work(()=>upload(e.dataTransfer.files));};
  }
 }
 async function upload(files){
  let list=global.state.backgrounds;
  for(const f of files){
   if(f.size>50*1024*1024)throw Error('사진 한 장은 50MB까지 넣을 수 있어요.');
   try{(await createImageBitmap(f)).close();}catch{throw Error('사진을 열 수 없어요. 다른 사진을 골라 주세요.');}
   if(!valid())return;
   const result=await addBackground(f);
   if(!valid())return;
   const added=result.addedId??result.backgrounds.find(p=>!list.some(x=>x.id===p.id))?.id;
   if(!added)throw Error('추가한 사진을 확인할 수 없어요.');
   list=result.backgrounds;data.pic=data.photos.push(added)-1;
   render();
  }
 }
 async function discover(ticket){
  try{
   const res=await api('/api/devices');
   if(!valid()||ticket!==version)return;
   devices=res.devices;
   if(data.device&&!devices.includes(data.device))q('.muLevel').textContent='저장된 마이크 · '+data.device+' (연결 안 됨)';
   q('.sDevices').innerHTML=devices.map((name,i)=>pick('device:'+i,ico('Mic')+esc(name),data.device===name)).join('')||'마이크를 찾지 못했어요.';
   timer=setInterval(()=>{
        const {inputMixer:m,audioCheck:c}=test?.snapshot===global.state?test.result:global.state;
        const split=m.settings.mode==='split',same=test?.device===data.device&&test.split===split;
        const ready=same&&test.accepted&&(split?
          m.active&&!m.preparing&&!m.micMissing&&m.device===data.device&&!m.settings.micMuted:
          c?.device===data.device&&c.state==='done'&&c.checkedAt>=test.start);
        const peak=ready?(split?m.micPeak:Number.isFinite(c.peakDb)?10**(c.peakDb/20):0):0;
        const ok=Number.isFinite(peak)&&peak>.0018&&peak<.98&&(split||c.audible);
        const meter=q('meter'),level=q('.muLevel'),head=q('.muFace');
        const label=ok?'잘 들려요!':peak>=.98?'소리가 너무 커요. 마이크를 조금 멀리 해 주세요':ready?'소리가 안 들려요. 다른 마이크를 눌러 보세요':same&&!test.accepted?'확인 중':'';
        meter.value=Number.isFinite(peak)?peak:0;
        if(level.textContent!==label)level.textContent=label;
        head.classList.toggle('happy',!!ok);
        if(ok&&!test.nodded){test.nodded=true;nod(head);}
        if(ok){const next=q('footer [data-action=next]');if(next&&next.textContent!=='완료했어요')next.textContent='완료했어요';}
   },250);
  }catch(e){if(valid()&&version===ticket)q('.sDevices').textContent=e.message;}
 }
 async function prepare(quick=false){
  const changes={};
  if(data.mode!==draft.mode)changes.mode=data.mode;
  if(data.title.trim()&&data.title.trim()!==draft.title.trim())changes.title=data.title.trim();
  if(!quick&&data.device&&data.device!==draft.device&&data.pickedDevice)changes.device=data.device;
  complete(id);box.close();
  if(Object.keys(changes).length)await global.navigate('studio',{draft:changes,mode:data.mode});
  else await global.navigate('studio');
 }
 async function finish(){
  const result=await currentBot();
  const group=k=>({...result.defaults[k],...result.settings[k]});
  const changes={};
  if(data.tone!==data.originalTone)changes.toneSettings={...group('toneSettings'),tone:data.tone};
  if(data.greet!=null&&data.greet!==data.originalGreet)for(const [k,field,i] of [['autoSettings','join',1],['thankSettings','gift',2]]){
   const config=group(k), rows=[...(config[field]||[])];
   const enabled=data.greet!==-1;
   const row={text:greetings[enabled?data.greet:0][i],enabled};
   const index=rows.findIndex(basicRow);
   if(index<0)rows.unshift(row);else rows[index]={...rows[index],...row};
   changes[k]={...config,[field]:rows};
  }
  if(!data.skip&&data.photos.length&&data.photos[data.pic]!==photo)await api('/api/backgrounds/select',{id:data.photos[data.pic]});
  if(!valid())return;
  if(Object.keys(changes).length)await api('/api/bot/settings',{accountId:id,changes,groupRevisions:result.groupRevisions});
  if(!valid())return;
  if(data.pickedGames){
   const play=JSON.parse(localStorage.getItem(played(id))||'{}');
   play.used=[...new Set([...selected().filter(k=>allowed(game(k),global.bot)),...(play.used||[]).filter(k=>!choices.includes(k)||!allowed(game(k),global.bot))])];
   localStorage.setItem(played(id),JSON.stringify(play));
  }
  await global.refresh();
  if(valid())await prepare();
 }
 async function work(fn){
  if(busy||!valid())return;
  busy=true;body.inert=true;error('');
  try{await fn();}catch(e){if(valid())error(e.message);}
  finally{busy=false;body.inert=false;if(valid()&&!body.contains(document.activeElement))q('article h2')?.focus();}

 }
 function later(){
  // 무엇을 고르는 화면인지 제목이 묻고, 그만둬도 다시 할 곳을 알려요.
  body.innerHTML='<h2>처음 설정을 어떻게 할까요?</h2>'+button('resume','다음에 켤 때 이어서 하기','primary')+button('stop','그만두기','soft')+button('stay','계속 설정하기','plain')+
   '<small>그만둬도 설정 → 처음 설정 다시 하기에서 언제든 할 수 있어요.</small>';
  clearInterval(timer);version++;
 }
 box.oncancel=e=>{e.preventDefault();if(!busy)later();};
 box.onclose=()=>{clearInterval(timer);if(!box.returnValue&&!completed())seen.delete(id);};
 body.onclick=e=>{
  const b=e.target.closest('[data-action]');if(!b)return;
  const [action,k]=b.dataset.action.split(':');
  if(action==='mode'&&!busy){if(data.mode!==+k)settle(b.querySelector('svg'));data.mode=+k;save();paintMode();return;}
  work(async()=>{
   switch(action){
    case 'later':return later();
    case 'resume':save();return box.close('later');
    case 'stop':complete(id);return box.close();
    case 'back':data.step=order[order.indexOf(data.step)-1];break;
    case 'review':data.step=order[0];break;
    case 'quick':{
     if(global.state.broadcast.state!=='idle'||global.saving||global.starting||global.leaving)throw Error('잠시 뒤에 다시 시도해 주세요.');
     return prepare(true);
    }
    case 'tone':data.tone=k;data.step++;break;
    case 'greet':data.greet=+k;data.step++;break;
    case 'game':
     if(!allowed(game(k),global.bot))throw Error((game(k).tier||'PLUS')+' 이용권이 있으면 쓸 수 있어요. 설정 → 이용권에서 볼 수 있어요.');
     data.pickedGames=true;
     data.used=selected().includes(k)?selected().filter(v=>v!==k):[...selected(),k];break;
    case 'file':return q('input').click();
    case 'remove':data.photos.splice(data.pic,1);data.pic=0;break;
    case 'prevPic':case 'nextPic':data.pic=(data.pic+(action==='prevPic'?-1:1)+data.photos.length)%data.photos.length;break;
    case 'skip':data.skip=true;data.step++;break;
    case 'next':if(data.step===0)await loadChoices();if(!valid())return;if(data.step===4)data.skip=false;data.step=order[order.indexOf(data.step)+1];break;
    case 'device':
     data.device=devices[+k];data.pickedDevice=true;save();
     for(const [i,btn] of [...q('.sDevices').children].entries())btn.setAttribute('aria-pressed',i===+k);
          const attempt=test={device:data.device,start:Date.now(),split:global.state.inputMixer.settings.mode==='split'};
          q('.muFace').classList.remove('happy');
          q('.muLevel').textContent='확인 중';
          q('meter').value=0;
          try{
            const result=await api(attempt.split?'/api/input-check':'/api/audio-check',{device:data.device});
            if(result?.inputMixer){attempt.snapshot=global.state;attempt.result=result;}
            attempt.accepted=true;
          }catch(error){test=null;throw error;}
     return;
    case 'finish':return finish();
   }
   render();
  });
 };
 // 첫 장(방송 종류)이 없으면 지금 말투와 인사를 먼저 읽고 둘째 장부터 물어요.
 if(order.includes(data.step))render();
 else void work(async()=>{await loadChoices();if(!valid())return;data.step=order[0];render();});
}

// 예전 기록 합치기에서 사라졌던 키우기를 무무가 켤 때 저절로 되살렸으면 한 번만 알려 준다(2026-12-18). DJ 가 할 일은 없다.
async function kiugiRestoredNotice(account){
 try{
  const {kiugiNotice:n,settingsNotice:filled}=await api('/api/live-records?account='+account+'&action=status',{});
  const f='jun.bbang.settings-filled.'+account;
  if(filled?.names?.length&&localStorage.getItem(f)!==String(filled.at)){
   localStorage.setItem(f,String(filled.at));
   notify('지난번에 빠졌던 먼치킨 봇 설정을 채웠어요. '+filled.names.join(', ')+'. 직접 바꾼 설정은 그대로 뒀어요.');
  }
  const k='jun.bbang.kiugi-restored.'+account;
  if(!n?.people||localStorage.getItem(k)===String(n.at))return;
  localStorage.setItem(k,String(n.at));
  notify('예전 기록을 합칠 때 사라졌던 키우기 기록을 되살렸어요. 청취자 '+n.people+'명'+(n.monsters?' · 몬스터 '+n.monsters+'마리':'')+'. 따로 하실 일은 없어요.');
 }catch{}
}
